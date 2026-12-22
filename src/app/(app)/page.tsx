import { ArrowDownLeft, ArrowUpRight, ChevronRight, CircleCheck, Clock, Coins, Ellipsis, Gauge, HandCoins, Landmark, Plus, Sparkles, Tag, TriangleAlert, Wallet } from "@/components/icons"
import Link from "next/link"
import { auth, ownerName } from "@/auth"
import { Bar, Delta, Empty, IconCircle, Money, PageTitle, hide } from "@/components/bits"
import { CategoryIcon, categoryIcon, GoalIcon } from "@/components/category-icon"
import { CashFlow, ExpenseGauge, NetWorthArea } from "@/components/charts"
import { AllocationCard } from "@/components/investment-charts"
import { Filters } from "@/components/filters"
import { NotificationBell } from "@/components/notification-bell"
import { PrivacyToggle, SyncButton } from "@/components/shell-client"
import { TxOptions, TxSwipe } from "@/components/tx-row"
import { buttonVariants } from "@/components/ui/button"
import { accountLook } from "@/lib/banks"
import { loadDebts } from "@/lib/debts"
import { salaryOn } from "@/lib/domain/debts"
import { CLASS_INFO } from "@/lib/domain/investments"
import { portfolioHistory, portfolioSummary } from "@/lib/investments"
import { listNotifications } from "@/lib/notifications"
import { syncNow } from "./contas/actions"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { goalProgress, limitStatus } from "@/lib/domain/calc"
import { addMonths, daysBetween, monthEnd, monthOf, monthStart, monthsInRange, previousPeriod, today } from "@/lib/domain/dates"
import { ago, brl, dateBR, dayLabel, delta, num1, pct } from "@/lib/format"
import { subcategoryOptions } from "@/lib/ledger"
import {
  byCategory,
  goalsWithProgress,
  limitsWithUsage,
  listAccounts,
  listTransactions,
  monthlyTotals,
  netWorth,
  parseFilters,
  reserveOverview,
  shellStatus,
  totals,
  withParams,
} from "@/lib/queries"
import { cn } from "@/lib/utils"

const GOAL_STATE = { done: ["Concluída", "bg-(--glass-2) text-muted-foreground"], on_track: ["No ritmo", "bg-income/13 text-income"], late: ["Atrasada", "bg-warning/14 text-warning"] } as const
// Cartão de KPI do canvas: vidro que sobe 2px e acende a borda no hover
// @container: o valor do KPI encolhe com o card em vez de cortar com reticências (ver fitValue)
const KPI = "@container gap-3 rounded-[20px] px-5 py-[18px] [--card-spacing:0px] transition-[transform,box-shadow] duration-250 hover:-translate-y-0.5 hover:shadow-[0_0_0_1px_color-mix(in_oklab,var(--primary)_35%,var(--glass-b)),inset_0_1px_0_var(--glass-hi),var(--glass-shadow)]"
/**
 * Tamanho do valor do KPI: até 24px, menor quando o card estreita, para o número caber inteiro (Geist Mono ≈ 0,58em
 * por caractere). `--kpi-icon` desconta o ícone quando ele aparece (card de 13rem para cima).
 */
const fitValue = (text: string) => ({ fontSize: `min(1.5rem, calc((100cqi - var(--kpi-icon, 0px)) / ${(text.length * 0.58).toFixed(2)}))` })
const LNK = "text-[13px] font-medium text-foreground/80 hover:text-foreground"

export const metadata = { title: "Início" }

/** Demonstração: não há banco para sincronizar; o botão só mostra o giro, sem tocar em dados. */
async function demoSync() {
  "use server"
  await new Promise((r) => setTimeout(r, 1200))
}

export default async function Dashboard({ searchParams }: PageProps<"/">) {
  const sp = await searchParams
  const f = parseFilters(sp)
  const now = today()
  const thisMonth = { from: monthStart(monthOf(now)), to: monthEnd(monthOf(now)) }
  const endYm = monthOf(f.to)
  const last12 = monthsInRange(monthStart(addMonths(endYm, -11)), f.to)
  const flowRange = { from: monthStart(addMonths(endYm, -11)), to: monthEnd(endYm) }
  const prevPeriod = previousPeriod(f)
  const expenseOnly = { ...f, kind: "EXPENSE" as const }

  const session = await auth()
  const demo = session?.user?.role === "demo"
  // Saudação pelo primeiro nome: o salvo em Configurações › Conta, senão o usuário de entrada (como na barra lateral)
  const firstName = ((await ownerName()) || session?.user?.name || "").trim().split(/\s+/)[0]
  const [accs, cur, prev, cats, prevCats, flow, nw, limits, goals, reserve, status, recent, options] = await Promise.all([
    listAccounts(),
    totals(f),
    totals(f, prevPeriod),
    byCategory(expenseOnly),
    byCategory({ ...expenseOnly, ...prevPeriod }),
    monthlyTotals(f, flowRange),
    netWorth(last12),
    limitsWithUsage(thisMonth),
    goalsWithProgress(),
    reserveOverview(),
    shellStatus(),
    listTransactions({ ...f, page: 1 }),
    subcategoryOptions(),
  ])
  const [portfolio, history, debtsData] = await Promise.all([
    portfolioSummary().catch(() => null),
    portfolioHistory([addMonths(monthOf(now), -1), monthOf(now)]).catch(() => null),
    loadDebts(),
  ])
  // o layout já gerou os avisos; aqui só a lista do sino (o topo some no Início e o sino vem para o cabeçalho)
  const bell = await listNotifications(15).catch(() => ({ items: [], unread: 0 }))

  const activeAccounts = accs.filter((a) => !a.archived)
  if (activeAccounts.length === 0) {
    return (
      <div className="grid gap-6">
        <PageTitle title="Olá!" description="Vamos começar pelas suas contas." />
        <Empty
          icon={Landmark}
          title="Conecte sua primeira conta"
          action={
            <Link href="/contas" className={buttonVariants()}>
              <Plus />
              Conectar conta
            </Link>
          }
        >
          Conecte o MeuPluggy na sua aplicação da Pluggy e cadastre o Item ID para importar contas e transações automaticamente. Você também pode começar com uma conta manual.
        </Empty>
      </div>
    )
  }

  const netWorthNow = activeAccounts.reduce((s, a) => s + a.balance, 0)
  // partes do patrimônio: saldos positivos viram ativos (reserva, investimentos ou contas); negativos, passivos
  const reserveIds = new Set(reserve.accounts.map((a) => a.id))
  const sumOf = (pick: (a: (typeof activeAccounts)[number]) => boolean) => activeAccounts.filter((a) => a.balance > 0 && pick(a)).reduce((s, a) => s + a.balance, 0)
  const parts = [
    { label: "Contas", value: sumOf((a) => !reserveIds.has(a.id) && a.investmentId == null), href: "/contas", color: "#38bdf8" },
    { label: "Investimentos", value: sumOf((a) => !reserveIds.has(a.id) && a.investmentId != null), href: "/investimentos", color: "#3ddc97" },
    {
      label: "Reserva",
      value: sumOf((a) => reserveIds.has(a.id)),
      href: "/reserva",
      color: "#a78bfa",
      // a reserva de emergência mora aqui: meses cobertos e quanto do alvo já tem
      note: reserve.coverageMonths == null ? `${pct(reserve.pct)} do alvo` : `${num1(reserve.coverageMonths)} meses · ${pct(reserve.pct)} do alvo`,
    },
  ]
  const assets = parts.reduce((s, p) => s + p.value, 0)

  // Livre até o salário: saldo das contas correntes − faturas abertas dos cartões − parcelas que vencem até o salário
  const ym = monthOf(now)
  const thisPay = salaryOn(debtsData.salary, ym)
  const nextPay = debtsData.salary.byMonth.has(ym) || thisPay.date < now ? salaryOn(debtsData.salary, addMonths(ym, 1)) : thisPay
  const lastPay = salaryOn(debtsData.salary, addMonths(monthOf(nextPay.date), -1)).date
  const daysLeft = Math.max(0, daysBetween(now, nextPay.date))
  const checking = parts[0].value
  const cardBills = activeAccounts.filter((a) => a.investmentId == null && a.balance < 0).reduce((s, a) => s - a.balance, 0)
  const dueBeforePay = debtsData.views.flatMap((v) => v.ev.rows).filter((r) => !r.paidOn && r.due && r.due <= nextPay.date).reduce((s, r) => s + r.amount, 0)
  const free = checking - cardBills - dueBeforePay
  const perDay = daysLeft > 0 ? free / daysLeft : free
  const cycle = Math.min(1, Math.max(0, daysBetween(lastPay, now) / Math.max(1, daysBetween(lastPay, nextPay.date))))

  // Limites do mês: os mais usados primeiro
  const limitRows = limits.map((l) => ({ l, s: limitStatus(l.spent, l.limit) })).sort((a, b) => b.s.pct - a.s.pct).slice(0, 4)

  // Alocação da carteira: classes com saldo, na ordem fixa das categorias
  const allocation = (portfolio?.allocation ?? []).filter((a) => a.value > 0).map((a) => ({ key: a.assetClass, label: CLASS_INFO[a.assetClass].label, color: CLASS_INFO[a.assetClass].color, value: a.value }))
  const monthRet = history?.points.at(-1)
  const balance = cur.income - cur.expense
  const prevLabel = "vs período anterior"

  // Gastos por categoria: 5 maiores + "Outras", no meio-donut e no ranking ao lado (que é a legenda)
  const prevByCat = new Map(prevCats.map((c) => [c.id, c.total]))
  const top = cats.slice(0, 5)
  const others = cats.slice(5)
  const rest = others.reduce((s, c) => s + c.total, 0)
  const ICON = "size-[34px] shrink-0 rounded-[11px]"
  const gauge = [
    ...top.map((c) => ({
      name: c.name ?? "A categorizar",
      value: c.total,
      color: c.color ?? "#a1a1aa",
      icon: <IconCircle icon={categoryIcon(c.name, c.icon)} color={c.color ?? "#a1a1aa"} className={ICON} />,
      href: c.id ? `/relatorios${withParams(sp, { aba: "categorias", categoria: c.id })}` : "/transacoes?ver=uncategorized",
      delta: delta(c.total, prevByCat.get(c.id) ?? 0),
    })),
    ...(rest > 0
      ? [{
          name: "Outras",
          value: rest,
          color: "#a1a1aa",
          icon: <IconCircle icon={Ellipsis} color="#a1a1aa" className={ICON} />,
          href: `/relatorios${withParams(sp, { aba: "categorias" })}`,
          delta: delta(rest, others.reduce((s, c) => s + (prevByCat.get(c.id) ?? 0), 0)),
        }]
      : []),
  ]

  // Precisa de atenção: limites ≥ 80%, parcelas atrasadas ou da semana, pendências de categoria e conexões com erro.
  // `sev` ordena (0 vermelho, 1 âmbar, 2 a revisar, 3 técnico) e pinta o contador; `cta` diz o que o toque faz.
  type Alert = { key: string; href: string; icon: typeof Gauge; color: string; sev: number; title: string; desc: React.ReactNode; cta: string }
  const alerts: Alert[] = [
    ...limits
      .map((l) => ({ l, s: limitStatus(l.spent, l.limit) }))
      .filter(({ s }) => s.state !== "ok")
      .sort((a, b) => b.s.pct - a.s.pct)
      .map(({ l, s }) => ({
        key: `l${l.id}`,
        href: "/limites",
        icon: Gauge,
        color: s.state === "over" ? "#ef4444" : "#f59e0b",
        sev: s.state === "over" ? 0 : 1,
        title: s.state === "over" ? `${l.label} passou do limite` : `${l.label} perto do limite`,
        desc: <span className="tabular-nums">{hide(`${brl(l.spent)} de ${brl(l.limit)} · ${pct(s.pct)}`)}</span>,
        cta: "Ajustar",
      })),
    ...debtsData.views.flatMap(({ debt, ev }) => {
      const late = ev.overdue
      const r = late[0] ?? (ev.next?.status === "soon" ? ev.next : null)
      if (!r?.due) return []
      const days = daysBetween(now, r.due)
      return [{
        key: `d${debt.id}`,
        href: "/dividas",
        icon: HandCoins,
        color: late.length ? "#ef4444" : "#f59e0b",
        sev: late.length ? 0 : 1,
        // o prazo vai na segunda linha: o título fica curto ao lado da ação
        title: late.length > 1 ? `${late.length} parcelas de ${debt.creditor}` : `Parcela de ${debt.creditor}`,
        desc: (
          <>
            {late.length ? `atrasada desde ${dateBR(r.due).slice(0, 5)}` : days === 0 ? "vence hoje" : days === 1 ? "vence amanhã" : `vence em ${days} dias`} · <span className="tabular-nums">{hide(brl(late.length ? late.reduce((s, x) => s + x.amount, 0) : r.amount))}</span>
          </>
        ),
        cta: "Ver parcela",
      }]
    }),
    ...(status.uncategorized > 0
      ? [{ key: "uncat", href: "/transacoes?ver=uncategorized&periodo=12m", icon: Tag, color: "#8b5cf6", sev: 2, title: `${status.uncategorized} transações a categorizar`, desc: "Sem categoria, ficam fora dos relatórios", cta: "Categorizar" }]
      : []),
    ...(status.suggested > 0
      ? [{ key: "jev", href: "/transacoes?ver=suggested&periodo=12m", icon: Sparkles, color: "#8b5cf6", sev: 2, title: `${status.suggested} sugestões da IA`, desc: "Categorias sugeridas para confirmar", cta: "Revisar" }]
      : []),
    ...status.connectionErrors.map((c) => ({ key: `c${c.id}`, href: "/contas", icon: Clock, color: "#71717a", sev: 3, title: `Problema na conexão ${c.name}`, desc: c.error ?? "", cta: "Ver conta" })),
  ].sort((a, b) => a.sev - b.sev)
  const worst = alerts[0]?.sev

  // Últimas transações agrupadas por dia, com o saldo de cada dia (sem transferências nem ignoradas)
  const recentDays = new Map<string, typeof recent.rows>()
  for (const r of recent.rows.slice(0, 7)) recentDays.set(r.tx.date, [...(recentDays.get(r.tx.date) ?? []), r])
  const dayNet = (list: typeof recent.rows) => list.filter((r) => r.tx.kind !== "TRANSFER" && !r.tx.ignored).reduce((s, r) => s + r.tx.amount, 0)

  const goalRows = goals
    .map((g) => ({ g, p: goalProgress({ target: g.targetAmount, current: g.current, createdAt: g.createdAt.toISOString().slice(0, 10), deadline: g.deadline, today: now }) }))
    .sort((a, b) => Number(a.p.state === "done") - Number(b.p.state === "done"))
    .slice(0, 3)

  const kpis = [
    { label: "Receitas", value: brl(cur.income), icon: ArrowDownLeft, color: "#22c55e", delta: delta(cur.income, prev.income), upIsGood: true },
    { label: "Despesas", value: brl(cur.expense), icon: ArrowUpRight, color: "#f43f5e", delta: delta(cur.expense, prev.expense), upIsGood: false },
    { label: "Saldo do período", value: `${balance > 0 ? "+" : ""}${brl(balance)}`, valueClass: balance >= 0 ? "text-income" : "text-expense", icon: Wallet, color: "#0ea5e9", delta: delta(balance, prev.income - prev.expense), upIsGood: true },
  ]

  // Cabeçalho do Início (canvas Grafite): status da sincronização com os bancos conectados, saudação e as ações do topo
  const hour = Number(new Intl.DateTimeFormat("pt-BR", { hour: "numeric", hourCycle: "h23", timeZone: "America/Sao_Paulo" }).format(new Date()))
  const greeting = hour >= 5 && hour < 12 ? "Bom dia" : hour >= 12 && hour < 18 ? "Boa tarde" : "Boa noite"
  const banks = [...new Set(activeAccounts.filter((a) => a.investmentId == null && a.institutionId != null).map((a) => accountLook(a).bankName ?? a.institution).filter(Boolean))]
  const banksLabel = banks.length > 3 ? `${banks.slice(0, 3).join(", ")} e mais ${banks.length - 3}` : banks.join(", ")
  const run = status.lastRun
  const syncError = status.connectionErrors.length > 0 || run?.status === "ERROR"
  const synced = `${run?.finishedAt ? `Sincronizado ${ago(run.finishedAt)}` : "Nunca sincronizado"}${banksLabel ? ` · ${banksLabel}` : ""}`

  return (
    <div className="grid gap-4 md:gap-5">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="grid gap-2">
          {syncError ? (
            <Link href="/contas" className="inline-flex w-fit items-center gap-1.5 text-xs font-medium text-expense hover:underline">
              <TriangleAlert className="size-3.5" />
              Erro na sincronização · ver contas
            </Link>
          ) : demo ? (
            <span className="inline-flex items-center gap-2 text-xs text-muted-foreground">
              <span className="live-dot size-[7px] rounded-full bg-income" />
              {synced}
            </span>
          ) : (
            <form action={syncNow}>
              <SyncButton live={synced} />
            </form>
          )}
          <h1 className="text-[26px] leading-8 font-semibold tracking-[-0.035em] text-balance md:text-[32px] md:leading-[38px]">
            {greeting}
            {firstName && <span className="text-muted-foreground">, {firstName}</span>}
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Filters f={f} sp={sp} compact />
          {/* sincronizar de novo com os bancos; no celular, fica na barra do topo. A demonstração só gira o ícone (é somente leitura) */}
          <form action={demo ? demoSync : syncNow} className="max-md:hidden">
            <SyncButton icon />
          </form>
          <PrivacyToggle className="max-md:hidden" />
          <span className="max-md:hidden">
            <NotificationBell items={bell.items.map((n) => ({ id: n.id, kind: n.kind, title: n.title, body: n.body, href: n.href, createdAt: n.createdAt.toISOString(), read: n.readAt != null }))} unread={bell.unread} />
          </span>
          {!demo && (
            <Link href="/transacoes?nova=1" className={buttonVariants({ className: "h-9 rounded-xl px-3.5 max-md:hidden" })}>
              <Plus />
              Nova transação
            </Link>
          )}
        </div>
      </header>

      <section className="hero hero-vivid rim rounded-[26px] px-5 pt-6 pb-5 md:px-7 md:pt-[26px] md:pb-[22px]" aria-label="Patrimônio Líquido">
        <NetWorthArea data={nw} current={netWorthNow} assets={assets} liabilities={assets - netWorthNow} parts={parts} />
      </section>

      <section className="grid grid-cols-2 gap-3 md:grid-cols-[repeat(auto-fit,minmax(220px,1fr))] md:gap-4" aria-label="Indicadores">
        {kpis.map((k) => (
          <Card key={k.label} className={KPI}>
            <CardContent className="flex items-start justify-between gap-2">
              <div className="grid min-w-0 gap-1">
                <span className="text-[13px] text-muted-foreground">{k.label}</span>
                <span className={cn("num font-semibold tracking-[-0.04em] whitespace-nowrap @min-[13rem]:[--kpi-icon:44px]", k.valueClass)} style={fitValue(k.value)}>
                  {hide(k.value)}
                </span>
              </div>
              <IconCircle icon={k.icon} color={k.color} className="hidden size-[34px] shrink-0 rounded-[11px] @min-[13rem]:grid" />
            </CardContent>
            <CardContent className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
              <Delta value={k.delta} upIsGood={k.upIsGood} tag />
              <span className="whitespace-nowrap">{prevLabel}</span>
            </CardContent>
          </Card>
        ))}
        <Card className={KPI} title={`Saldo das contas − faturas abertas dos cartões − parcelas que vencem até o salário (${dateBR(nextPay.date)}${nextPay.expected ? ", previsto" : ""})`}>
          <CardContent className="flex items-start justify-between gap-2">
            <div className="grid min-w-0 gap-1">
              <span className="text-[13px] text-muted-foreground">Livre até o salário</span>
              <span className={cn("num font-semibold tracking-[-0.04em] whitespace-nowrap @min-[13rem]:[--kpi-icon:44px]", free < 0 && "text-expense")} style={fitValue(brl(free))}>
                {hide(brl(free))}
              </span>
            </div>
            <IconCircle icon={Coins} color="#facc15" className="hidden size-[34px] shrink-0 rounded-[11px] @min-[13rem]:grid" />
          </CardContent>
          <CardContent className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            {/* a barra anda com o mês do salário: cheia no dia do próximo */}
            <span className="h-[5px] min-w-0 grow basis-12 overflow-hidden rounded-full bg-foreground/8" role="progressbar" aria-label="Dias do mês do salário já passados" aria-valuenow={Math.round(cycle * 100)} aria-valuemin={0} aria-valuemax={100}>
              <span className="block h-full rounded-full bg-linear-to-r from-income to-primary-2" style={{ width: `${cycle * 100}%` }} />
            </span>
            <span className="num shrink-0 whitespace-nowrap max-sm:font-sans! max-sm:text-[11px]">
              {free > 0 ? hide(`${brl(Math.round(perDay)).replace(/,00$/, "")}/dia`) : "—/dia"} · {daysLeft} {daysLeft === 1 ? "dia" : "dias"}
            </span>
          </CardContent>
        </Card>
      </section>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.9fr)_minmax(0,1fr)]">
        <Card>
          <CardHeader className="flex items-center justify-between gap-3">
            <CardTitle className="font-semibold">Gastos por Categoria</CardTitle>
            <span className="flex items-center gap-3">
              <span className="text-xs text-muted-foreground max-sm:hidden">variação {prevLabel}</span>
              <Link href={`/relatorios${withParams(sp, { aba: "categorias" })}`} className={LNK}>Detalhar</Link>
            </span>
          </CardHeader>
          <CardContent className="@container flex flex-1 flex-col justify-center">
            {gauge.length === 0 ? <p className="py-6 text-center text-sm text-muted-foreground">Sem despesas no período.</p> : <ExpenseGauge data={gauge} total={cur.expense} />}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex items-center justify-between">
            <CardTitle className="font-semibold">Limites do Mês</CardTitle>
            <Link href="/limites" className={LNK}>Ver todos</Link>
          </CardHeader>
          <CardContent className="grid content-start gap-[18px]">
            {limitRows.length === 0 && (
              <p className="py-6 text-center text-sm text-muted-foreground">
                Nenhum limite ainda.{" "}
                <Link href="/limites" className="font-medium text-foreground underline-offset-4 hover:underline">Criar limite</Link>
              </p>
            )}
            {limitRows.map(({ l, s: st }) => (
              <Link key={l.id} href="/limites" className="grid gap-2">
                <span className="flex items-center justify-between gap-2 text-sm">
                  {/* só o ícone, sem a cor da categoria: a cor aqui é do estado do limite */}
                  <span className="flex min-w-0 items-center gap-2">
                    <CategoryIcon name={l.name} icon={l.icon} className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                    <span className="truncate font-medium">{l.label}</span>
                  </span>
                  <span className={cn("num shrink-0 text-xs font-semibold", st.state === "over" ? "text-expense" : st.state === "warn" ? "text-warning" : "text-muted-foreground")}>{pct(st.pct)}</span>
                </span>
                <Bar value={st.pct} state={st.state} />
                <span className="num flex flex-wrap justify-between gap-x-2 text-xs whitespace-nowrap text-muted-foreground">
                  <span>{hide(brl(l.spent))} de {hide(brl(l.limit))}</span>
                  <span className={cn(st.state === "over" && "text-expense")}>{l.spent > l.limit ? "passou " : "resta "}{hide(brl(Math.abs(l.limit - l.spent)))}</span>
                </span>
              </Link>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Fluxo de caixa e alocação da carteira, lado a lado */}
      <div className={cn("grid gap-4", allocation.length > 0 && "lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]")}>
        <Card>
          <CardContent>
            <CashFlow data={monthsInRange(flowRange.from, flowRange.to).map((m) => ({ month: m, income: flow.get(m)?.income ?? 0, expense: flow.get(m)?.expense ?? 0 }))} />
          </CardContent>
        </Card>
        {allocation.length > 0 && portfolio && (
          <Card>
            <CardHeader className="flex items-center justify-between">
              <CardTitle className="font-semibold">Alocação da Carteira</CardTitle>
              <Link href="/investimentos" className={cn(LNK, "inline-flex items-center gap-0.5")}>
                Detalhes
                <ChevronRight className="size-3.5" />
              </Link>
            </CardHeader>
            <CardContent>
              <AllocationCard rows={allocation} total={portfolio.total} count={portfolio.holdings.length} ret={monthRet ? { ret: monthRet.ret, cdi: monthRet.cdi } : undefined} />
            </CardContent>
          </Card>
        )}
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
        {/* Mesmos gestos da lista de Transações: arrastar revela ações, pressionar abre o painel */}
        <Card className="content-start gap-0 overflow-hidden pb-0">
          <CardHeader className="flex items-center justify-between pb-3.5">
            <CardTitle className="font-semibold">Últimas Transações</CardTitle>
            <Link href={`/transacoes${withParams(sp, {})}`} className={LNK}>Ver todas</Link>
          </CardHeader>
          {recent.rows.length === 0 ? (
            <p className="px-6 pb-6 text-center text-sm text-muted-foreground">Nenhuma transação no período.</p>
          ) : (
            <TxOptions options={options}>
              {[...recentDays].map(([day, list]) => {
                const net = dayNet(list)
                return (
                  <section key={day} aria-label={dayLabel(day)} className="border-t">
                    {/* faixa do dia: data e quanto o dia somou, como na lista de Transações */}
                    <div className="flex h-8 items-center justify-between bg-foreground/[0.025] px-5 text-xs font-medium text-muted-foreground md:px-6">
                      <span>{dayLabel(day)}</span>
                      {net ? <Money value={net} signed className="text-xs" /> : <span>—</span>}
                    </div>
                    {list.map((r) => (
                      <TxSwipe key={r.tx.id} item={r} href={`/transacoes?periodo=custom&de=${r.tx.date}&ate=${r.tx.date}&tx=${r.tx.id}`} showAccount />
                    ))}
                  </section>
                )
              })}
            </TxOptions>
          )}
        </Card>

        <div className="grid content-start gap-4">
        <Card>
          <CardHeader className="flex items-center justify-between">
            <CardTitle className="font-semibold">Precisa de Atenção</CardTitle>
            {/* o contador leva a cor do item mais grave */}
            {alerts.length > 0 && (
              <span className={cn("num inline-flex h-[22px] min-w-[22px] items-center justify-center rounded-full px-1.5 text-[11px] font-semibold", worst === 0 ? "bg-expense/14 text-expense" : worst === 1 ? "bg-warning/14 text-warning" : "bg-(--glass-2) text-muted-foreground")}>
                {alerts.length}
              </span>
            )}
          </CardHeader>
          <CardContent className="grid gap-0.5">
            {alerts.length === 0 && (
              <p className="flex items-center gap-3 py-3 text-sm text-muted-foreground">
                <IconCircle icon={CircleCheck} color="#22c55e" className="size-[34px] shrink-0 rounded-[11px]" />
                Tudo em dia: nada passou do limite e não há parcelas para a semana.
              </p>
            )}
            {alerts.map((a) => (
              <Link key={a.key} href={a.href} className="group -mx-2 flex min-h-14 items-center gap-3 rounded-[14px] p-2 transition-colors duration-200 hover:bg-(--glass-2)">
                <IconCircle icon={a.icon} color={a.color} className="size-[34px] shrink-0 rounded-[11px]" />
                <span className="grid min-w-0 flex-1">
                  <span className="truncate text-sm font-medium">{a.title}</span>
                  <span className="truncate text-xs text-muted-foreground">{a.desc}</span>
                </span>
                {/* o que o toque faz, em vez de uma seta genérica */}
                <span className="inline-flex shrink-0 items-center gap-0.5 text-xs font-medium text-muted-foreground transition-colors duration-200 group-hover:text-foreground">
                  {/* no celular sobra só a seta (o verbo continua no nome do link) */}
                  <span className="max-sm:sr-only">{a.cta}</span>
                  <ChevronRight className="size-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
                </span>
              </Link>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex items-center justify-between">
            <CardTitle className="font-semibold">Metas</CardTitle>
            <Link href="/metas" className={LNK}>Ver todas</Link>
          </CardHeader>
          <CardContent className="grid gap-[18px]">
            {goalRows.length === 0 && <p className="py-6 text-center text-sm text-muted-foreground">Nenhuma meta ainda.</p>}
            {goalRows.map(({ g, p }) => {
              const [label, cls] = GOAL_STATE[p.state]
              return (
                <Link key={g.id} href="/metas" className="grid gap-2">
                  <span className="flex items-center justify-between gap-2 text-sm">
                    {/* ícone escolhido no cadastro da meta, neutro como nos limites */}
                    <span className="flex min-w-0 items-center gap-2">
                      <GoalIcon icon={g.icon} className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                      <span className="truncate font-medium">{g.name}</span>
                    </span>
                    <span className={cn("inline-flex h-[22px] shrink-0 items-center rounded-full px-[9px] text-[11px] font-medium", cls)}>{label}</span>
                  </span>
                  <Bar value={p.pct} state={p.state === "late" ? "warn" : "ok"} />
                  <span className="num flex flex-wrap justify-between gap-x-2 text-xs whitespace-nowrap text-muted-foreground">
                    <span>{hide(brl(g.current))} de {hide(brl(g.targetAmount))}</span>
                    {p.state !== "done" && <span>{hide(brl(p.monthlyNeeded))}/mês</span>}
                  </span>
                </Link>
              )
            })}
          </CardContent>
        </Card>
        </div>
      </div>
    </div>
  )
}
