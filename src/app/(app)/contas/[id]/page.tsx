import { ArrowDownLeft, ArrowLeftRight, ArrowUpRight, ChartLine, ChevronLeft, ChevronRight, Info, Pencil, Search, Wallet } from "@/components/icons"
import Link from "next/link"
import { Tip } from "@/components/ui/tooltip"
import { notFound } from "next/navigation"
import { CardHead } from "@/app/(app)/investimentos/shared"
import { AccountAvatar } from "@/components/account-avatar"
import { Empty, fieldClass, IconCircle, Money, PageTitle } from "@/components/bits"
import { BalanceArea } from "@/components/charts"
import { CreditCard } from "@/components/credit-card"
import { PeriodMenu } from "@/components/filters"
import { InlineName } from "@/components/inline-name"
import { TxOptions, TxSwipe } from "@/components/tx-row"
import { buttonVariants } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { ACCOUNT_TYPES, cardUsage } from "@/lib/account-types"
import { accountLook } from "@/lib/banks"
import { monthEnd, monthOf, monthStart, today } from "@/lib/domain/dates"
import { ago, dateBR, dayLabel } from "@/lib/format"
import { subcategoryOptions } from "@/lib/ledger"
import { accountBalanceSeries, listAccounts, listTransactions, PAGE_SIZE, parseFilters, totals, withParams } from "@/lib/queries"
import { cn } from "@/lib/utils"
import { AccountEditSheet } from "../account-edit"
import { renameAccount } from "../actions"

const OVERLINE = "font-mono text-[10.5px] leading-[14px] font-medium tracking-[0.09em] text-muted-foreground uppercase"
// célula da faixa de resumo do Grafite (a de Limites e Relatórios)
const CELL = "grid content-start gap-2 px-4 py-4 shadow-[-1px_0_0_var(--glass-b),0_-1px_0_var(--glass-b)] sm:gap-2.5 sm:px-5 sm:py-[18px]"

export async function generateMetadata({ params }: PageProps<"/contas/[id]">) {
  const id = Number((await params).id)
  return { title: (await listAccounts()).find((a) => a.id === id)?.name ?? "Contas" }
}

export default async function AccountPage({ params, searchParams }: PageProps<"/contas/[id]">) {
  const [{ id }, sp] = await Promise.all([params, searchParams])
  const accountId = Number(id)
  if (!Number.isInteger(accountId) || accountId <= 0) notFound()

  const accs = await listAccounts()
  const acc = accs.find((a) => a.id === accountId)
  if (!acc) notFound()

  // Histórico: últimos 3 meses por padrão; período, busca e página vivem na URL
  const f = parseFilters({ ...sp, periodo: typeof sp.periodo === "string" ? sp.periodo : "3m", conta: String(accountId), categoria: undefined, categorias: undefined, tipo: undefined, ver: undefined })
  const ym = monthOf(today())
  const month = { from: monthStart(ym), to: monthEnd(ym) }
  const [{ rows, count }, flow, series, options] = await Promise.all([
    listTransactions(f),
    totals({ preset: "mes", page: 1, accountId, ...month }),
    accountBalanceSeries(accountId, 12),
    subcategoryOptions(),
  ])

  const look = accountLook({ name: acc.name, bank: acc.bank, color: acc.color, institution: acc.institution })
  const card = acc.type === "CREDIT_CARD"
  const pages = Math.max(1, Math.ceil(count / PAGE_SIZE))
  const days = new Map<string, typeof rows>()
  for (const r of rows) days.set(r.tx.date, [...(days.get(r.tx.date) ?? []), r])
  const dayNet = (list: typeof rows) => list.filter((r) => r.tx.kind !== "TRANSFER" && !r.tx.ignored).reduce((s, r) => s + r.tx.amount, 0)
  // Abre o detalhe na tela de Transações, no dia da transação (a lista de lá já a contém)
  const txHref = (tx: (typeof rows)[number]["tx"]) => `/transacoes?periodo=custom&de=${tx.date}&ate=${tx.date}&conta=${accountId}&tx=${tx.id}`
  const self = `/contas/${accountId}`

  // Cartão: limite, disponível (da Pluggy ou limite − fatura) e vencimento, quando conhecidos
  const usage = cardUsage(acc.balance, acc.creditLimit, acc.availableCreditLimit)
  const cardInfo: [string, React.ReactNode][] = [
    ...(usage
      ? ([
          ["Limite", <Money key="l" value={usage.limit} />],
          ["Disponível", <Money key="d" value={usage.available} />],
        ] as [string, React.ReactNode][])
      : []),
    ...(acc.billDueDate ? ([["Vencimento", dateBR(acc.billDueDate)]] as [string, React.ReactNode][]) : []),
  ]
  const info: [string, React.ReactNode][] = [
    ["Tipo", ACCOUNT_TYPES[acc.type]],
    ["Instituição", acc.institution ?? (acc.source === "MANUAL" ? "Conta manual" : "—")],
    ["Origem", acc.source === "PLUGGY" ? "Importada (Open Finance)" : "Lançamentos manuais"],
    ...(acc.source === "MANUAL" ? ([["Saldo inicial", <Money key="o" value={acc.openingBalance} />]] as [string, React.ReactNode][]) : []),
    ["Reserva de emergência", acc.isEmergencyReserve ? "Compõe a reserva" : "Não"],
    // na conta comum a sincronização aparece no Saldo do resumo; o cartão não tem essa célula
    ...(card ? ([["Última sincronização", acc.source === "PLUGGY" ? (acc.syncedAt ? ago(acc.syncedAt) : "nunca") : "—"], ...cardInfo] as [string, React.ReactNode][]) : []),
  ]

  return (
    <div className="grid gap-5">
      <PageTitle
        title={<InlineName id={acc.id} value={acc.name} action={renameAccount} label="conta" inputClassName="h-9 font-(family-name:--font-heading) text-2xl font-semibold tracking-[-0.035em] md:h-10 md:text-[30px] md:leading-9" />}
        description={
          <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
            {look.bankName ?? ACCOUNT_TYPES[acc.type]}
            {acc.archived && <span className="tag">Arquivada</span>}
          </span>
        }
      >
        <Link href="/contas" className={buttonVariants({ variant: "outline" })}>
          <ChevronLeft />
          Todas as contas
        </Link>
        <Link href={`${self}?editar=1`} className={buttonVariants()}>
          <Pencil />
          Editar
        </Link>
      </PageTitle>

      {/* faixa de resumo do Grafite; no cartão de crédito, o cartão na cor do banco fica ao lado */}
      <section className={cn("grid gap-3 lg:gap-4", card && "lg:grid-cols-[minmax(0,4fr)_minmax(0,9fr)]")} aria-label="Resumo da conta">
        {card && (
          <CreditCard
            look={look}
            name={<span className="truncate">{acc.name}</span>}
            label={acc.name}
            balance={acc.balance}
            creditLimit={acc.creditLimit}
            availableCreditLimit={acc.availableCreditLimit}
            billDueDate={acc.billDueDate}
          />
        )}
        <div className={cn("glass grid grid-cols-2 overflow-hidden rounded-[22px]", card ? "sm:grid-cols-3" : "sm:grid-cols-4")}>
          {!card && (
            <div className={CELL}>
              <span className="flex items-center gap-2.5">
                <AccountAvatar look={look} size={34} className="rounded-[10px] max-sm:size-7! max-sm:rounded-[9px]" />
                <span className={OVERLINE}>Saldo atual</span>
              </span>
              <Money value={acc.balance} className="text-[19px] font-semibold tracking-[-0.03em] max-[359px]:text-[17px] sm:text-[23px]" />
              <span className="text-xs text-muted-foreground">{acc.source === "PLUGGY" ? (acc.syncedAt ? `Sincronizado ${ago(acc.syncedAt)}` : "Nunca sincronizado") : "Conta manual"}</span>
            </div>
          )}
          {[
            { label: "Receitas", value: flow.income, icon: ArrowDownLeft, color: "var(--income)" },
            { label: "Despesas", value: flow.expense, icon: ArrowUpRight, color: "var(--expense)" },
            { label: "Resultado", suffix: "do mês", value: flow.income - flow.expense, icon: Wallet, color: "#0ea5e9", signed: true },
          ].map((k) => (
            <div key={k.label} className={cn(CELL, card && k.signed && "max-sm:col-span-2")}>
              <span className="flex items-center gap-2.5">
                <IconCircle icon={k.icon} color={k.color} className="size-7 shrink-0 rounded-[9px] sm:size-[34px] sm:rounded-[10px] [&_svg]:size-3.5 sm:[&_svg]:size-4" />
                {/* no celular o "no mês" desce para a dica, para o rótulo caber numa linha ao lado do ícone */}
                <span className={OVERLINE}>{k.label}<span className="max-sm:hidden"> {k.suffix ?? "no mês"}</span></span>
              </span>
              <Money value={k.value} signed={k.signed} className="text-[19px] font-semibold tracking-[-0.03em] max-[359px]:text-[17px] sm:text-[23px]" />
              <span className="text-xs text-muted-foreground"><span className="sm:hidden">No mês, sem</span><span className="max-sm:hidden">Sem</span> transferências</span>
            </div>
          ))}
        </div>
      </section>

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
        <Card className="gap-4 p-5">
          <CardHead icon={ChartLine} title="Evolução do Saldo" description="Últimos 12 meses" />
          {series.length >= 2 ? <BalanceArea data={series} color={look.color} /> : <p className="py-10 text-center text-sm text-muted-foreground">O histórico de saldo aparece depois de algumas sincronizações.</p>}
        </Card>
        <Card className="gap-4 p-5">
          <CardHead icon={Info} title="Detalhes" />
          <dl className="grid gap-2.5 text-sm">
            {info.map(([k, v]) => (
              <div key={k} className="flex justify-between gap-4 border-b pb-2.5 last:border-0 last:pb-0">
                <dt className="text-muted-foreground">{k}</dt>
                <dd className="text-right font-medium">{v}</dd>
              </div>
            ))}
          </dl>
        </Card>
      </div>

      <section className="grid gap-3" aria-label="Histórico de transações">
        <CardHead icon={ArrowLeftRight} title="Histórico de Transações" description={`${dateBR(f.from)} a ${dateBR(f.to)}`}>
          <div className="flex items-center gap-2 max-sm:w-full">
            <form method="get" role="search" className="relative min-w-0 flex-1 sm:w-56 sm:flex-none">
              {typeof sp.periodo === "string" && <input type="hidden" name="periodo" value={sp.periodo} />}
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
              <input name="q" defaultValue={f.q} placeholder="Buscar na conta…" aria-label="Buscar transações da conta" className={cn(fieldClass, "h-10 rounded-xl border-(--glass-b) bg-(--glass) pl-9 shadow-none dark:bg-(--glass)")} />
            </form>
            <PeriodMenu f={f} sp={{ ...sp, editar: undefined }} />
          </div>
        </CardHead>

        {rows.length === 0 ? (
          <Empty icon={Search} title="Nada por aqui" action={<Link href={self} className={buttonVariants({ variant: "outline" })}>Limpar filtros</Link>}>
            Nenhuma transação desta conta em {dateBR(f.from)} a {dateBR(f.to)}.
          </Empty>
        ) : (
          <TxOptions options={options}>
            {/* um card só, com a faixa de cada dia (data e quanto o dia somou), como Últimas Transações no Início */}
            <Card className="gap-0 py-0">
              {[...days].map(([day, list]) => {
                const net = dayNet(list)
                return (
                  <section key={day} aria-label={dayLabel(day)} className="border-t first:border-t-0">
                    <div className="flex h-8 items-center justify-between bg-foreground/[0.025] px-5 text-xs font-medium text-muted-foreground md:px-6">
                      <span>{dayLabel(day)}</span>
                      {net ? <Money value={net} signed className="text-xs" /> : <span>—</span>}
                    </div>
                    {list.map((r) => (
                      <TxSwipe key={r.tx.id} item={r} href={txHref(r.tx)} />
                    ))}
                  </section>
                )
              })}
            </Card>
          </TxOptions>
        )}

        {pages > 1 && (
          <nav className="flex items-center justify-between gap-3 text-sm" aria-label="Paginação">
            <span className="text-muted-foreground">Página <span className="num">{f.page}</span> de <span className="num">{pages}</span> · <span className="num">{count}</span> transações</span>
            <div className="flex gap-1">
              <Tip label="Página anterior"><Link aria-disabled={f.page <= 1} href={withParams(sp, { pagina: f.page - 1, editar: undefined })} className={buttonVariants({ variant: "outline", size: "icon", className: f.page <= 1 && "pointer-events-none opacity-50" })} aria-label="Página anterior">
                <ChevronLeft />
              </Link></Tip>
              <Tip label="Próxima página"><Link aria-disabled={f.page >= pages} href={withParams(sp, { pagina: f.page + 1, editar: undefined })} className={buttonVariants({ variant: "outline", size: "icon", className: f.page >= pages && "pointer-events-none opacity-50" })} aria-label="Próxima página">
                <ChevronRight />
              </Link></Tip>
            </div>
          </nav>
        )}
      </section>

      {sp.editar && <AccountEditSheet account={acc} closeHref={self} />}
    </div>
  )
}
