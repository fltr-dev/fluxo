import { Seg, SegLink } from "@/components/seg"
import { ArrowDownLeft, ArrowLeftRight, ArrowUpRight, ChartColumn, ChevronRight, Download, Landmark, Tags, TrendingUp, Wallet } from "@/components/icons"
import Link from "next/link"
import { CardHead } from "@/app/(app)/investimentos/shared"
import { Bar, Delta, Empty, IconCircle, Money, PageTitle, hide } from "@/components/bits"
import { categoryIcon } from "@/components/category-icon"
import { CompareBars, IncomeExpenseChart, NetWorthChart, StackedCategoryChart } from "@/components/charts"
import { Filters } from "@/components/filters"
import { buttonVariants } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { addMonths, monthCount, monthEnd, monthOf, monthStart, monthsInRange, previousPeriod, samePeriodLastYear } from "@/lib/domain/dates"
import { brl, delta } from "@/lib/format"
import { byCategory, categoryTree, listAccounts, monthlyByCategory, monthlyTotals, netWorth, parseFilters, totals, withParams, type SearchParams } from "@/lib/queries"
import { cn } from "@/lib/utils"

const TABS = [
  ["comparativos", "Comparativos", ChartColumn],
  ["evolucao", "Evolução", TrendingUp],
  ["categorias", "Categorias", Tags],
  ["patrimonio", "Patrimônio", Landmark],
] as const
const REFS = { anterior: "Período anterior", media: "Média de 6 meses", ano: "Ano anterior" } as const
const TYPE_LABEL = { CHECKING: "Corrente", CREDIT_CARD: "Cartão · fatura aberta", SAVINGS_INVESTMENT: "Investimento", CASH: "Dinheiro" }

// Ícone da categoria no quadrado de vidro colorido (o mesmo das listas do Início)
const CatIcon = ({ name, icon, color }: { name?: string | null; icon?: string | null; color: string }) => (
  <IconCircle icon={categoryIcon(name, icon)} color={color} className="size-8 rounded-[10px] [&_svg]:size-4" />
)

function LinkTabs({ items, sp, param, label }: { items: readonly (readonly [string, string, React.ComponentType<{ className?: string }>?])[]; sp: SearchParams; param: string; label: string }) {
  const current = typeof sp[param] === "string" ? sp[param] : items[0][0]
  return (
    <Seg as="nav" className="max-w-full justify-self-start overflow-x-auto" aria-label={label}>
      {items.map(([key, label, Icon]) => (
        <SegLink
          key={key}
          href={withParams(sp, { [param]: key === items[0][0] ? undefined : key })}
          aria-current={current === key ? "page" : undefined}
          className="shrink-0 gap-1.5 whitespace-nowrap"
        >
          {Icon && <Icon className="size-4" />}
          {label}
        </SegLink>
      ))}
    </Seg>
  )
}

export const metadata = { title: "Relatórios" }

export default async function ReportsPage({ searchParams }: PageProps<"/relatorios">) {
  const sp = await searchParams
  const f = parseFilters(sp)
  const tab = (TABS.find(([k]) => k === sp.aba)?.[0] ?? "comparativos") as (typeof TABS)[number][0]

  return (
    <div className="grid gap-5">
      <PageTitle title="Relatórios" description="Compare períodos, acompanhe a evolução e detalhe cada categoria.">
        <a href={`/api/export${withParams(sp, { aba: undefined, ref: undefined })}`} className={buttonVariants({ variant: "outline" })}>
          <Download />
          Exportar CSV
        </a>
      </PageTitle>
      <Filters f={f} sp={sp}>
        {tab !== "comparativos" && <input type="hidden" name="aba" value={tab} />}
      </Filters>
      <LinkTabs items={TABS} sp={sp} param="aba" label="Seções" />
      {tab === "comparativos" && <Comparisons sp={sp} />}
      {tab === "evolucao" && <Evolution sp={sp} />}
      {tab === "categorias" && <Categories sp={sp} />}
      {tab === "patrimonio" && <NetWorthTab sp={sp} />}
    </div>
  )
}

async function Comparisons({ sp }: { sp: SearchParams }) {
  const f = parseFilters(sp)
  const ref = (Object.keys(REFS).find((k) => k === sp.ref) ?? "anterior") as keyof typeof REFS
  const n = monthCount(f)
  const avgWindow = { from: monthStart(addMonths(monthOf(f.from), -6)), to: monthEnd(addMonths(monthOf(f.from), -1)) }
  const refPeriod = ref === "ano" ? samePeriodLastYear(f) : ref === "media" ? avgWindow : previousPeriod(f)
  // A média vira "um período do mesmo tamanho": total dos 6 meses ÷ 6 × meses do período
  const scale = ref === "media" ? n / 6 : 1
  const expense = { ...f, kind: "EXPENSE" as const }
  const [cur, base, cats, refCats] = await Promise.all([totals(f), totals(f, refPeriod), byCategory(expense), byCategory({ ...expense, ...refPeriod })])
  const refBy = new Map(refCats.map((c) => [c.id, c.total * scale]))
  const rows = cats.map((c) => ({ name: c.name ?? "A categorizar", icon: c.icon, color: c.color ?? "#a1a1aa", cur: c.total, prev: refBy.get(c.id) ?? 0 }))
  const refIncome = base.income * scale
  const refExpense = base.expense * scale
  const summary = [
    { label: "Receitas", icon: ArrowDownLeft, color: "var(--income)", cur: cur.income, ref: refIncome, upIsGood: true },
    { label: "Despesas", icon: ArrowUpRight, color: "var(--expense)", cur: cur.expense, ref: refExpense, upIsGood: false },
    { label: "Saldo", icon: Wallet, color: "#0ea5e9", cur: cur.income - cur.expense, ref: refIncome - refExpense, upIsGood: true, signed: true },
  ]
  const refLabel = REFS[ref]

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <span className="text-sm text-muted-foreground">Comparar com</span>
        <LinkTabs items={Object.entries(REFS).map(([k, l]) => [k, l] as const)} sp={sp} param="ref" label="Comparar com" />
      </div>

      {/* faixa de resumo do Grafite (a mesma da carteira): ícone, rótulo mono, valor e a variação em selo */}
      <section aria-label="Resumo do período" className="glass grid grid-cols-2 overflow-hidden rounded-[22px] sm:grid-cols-3">
        {summary.map((s) => (
          <div key={s.label} className={cn("grid content-start gap-2.5 px-4 py-[18px] shadow-[-1px_0_0_var(--glass-b),0_-1px_0_var(--glass-b)] sm:px-5", s.signed && "max-sm:col-span-2")}>
            <span className="flex items-center gap-2.5">
              <IconCircle icon={s.icon} color={s.color} className="size-[34px] rounded-[10px]" />
              <span className="font-mono text-[10.5px] leading-[14px] font-medium tracking-[0.09em] text-muted-foreground uppercase">{s.label}</span>
            </span>
            <span className={cn("num text-xl font-semibold tracking-[-0.03em] sm:text-[23px]", s.signed && (s.cur >= 0 ? "text-income" : "text-expense"))}>{hide(brl(s.cur))}</span>
            <span className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
              <Delta value={delta(s.cur, s.ref)} upIsGood={s.upIsGood} tag />
              vs <span className="num">{hide(brl(s.ref))}</span>
            </span>
          </div>
        ))}
      </section>

      <Card className="gap-4 p-[22px]">
        <CardHead icon={ChartColumn} title="Despesas por Categoria" description={`Período em cor, ${refLabel.toLowerCase()} em cinza`} />
        {rows.length ? <CompareBars data={rows.slice(0, 8)} refLabel={refLabel} /> : <Empty>Sem despesas no período.</Empty>}
      </Card>

      {rows.length > 0 && (
        <Card className="py-0">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-sm">
              <thead className="text-xs text-muted-foreground">
                <tr className="border-b">
                  <th className="h-[42px] px-5 text-left font-medium">Categoria</th>
                  <th className="px-3 text-right font-medium">Período</th>
                  <th className="px-3 text-right font-medium">{refLabel}</th>
                  <th className="px-3 text-right font-medium">Diferença</th>
                  <th className="px-5 text-right font-medium">Variação</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => {
                  const d = delta(r.cur, r.prev)
                  return (
                    <tr key={r.name} className="border-b last:border-0">
                      <td className="h-14 px-5"><span className="flex items-center gap-3 font-medium"><CatIcon name={r.name} icon={r.icon} color={r.color} />{r.name}</span></td>
                      <td className="num px-3 text-right font-semibold">{hide(brl(r.cur))}</td>
                      <td className="num px-3 text-right text-muted-foreground">{hide(brl(r.prev))}</td>
                      <td className={cn("num px-3 text-right", r.cur === r.prev ? "text-muted-foreground" : r.cur > r.prev ? "text-expense" : "text-income")}>{hide(r.cur === r.prev ? "—" : `${r.cur > r.prev ? "+" : "−"}${brl(Math.abs(r.cur - r.prev))}`)}</td>
                      <td className="px-5 text-right">{d == null ? <span className="tag">novo</span> : <Delta value={d} upIsGood={false} tag />}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  )
}

async function Evolution({ sp }: { sp: SearchParams }) {
  const f = parseFilters(sp)
  // O próprio período se tiver 2+ meses; senão os 12 meses até o fim dele
  const series = monthCount(f) >= 2 ? f : { from: monthStart(addMonths(monthOf(f.to), -11)), to: f.to }
  const months = monthsInRange(series.from, series.to)
  const [monthly, monthlyCats] = await Promise.all([monthlyTotals(f, series), monthlyByCategory(f, series)])

  // Barras empilhadas: 6 maiores categorias + "Outras"
  const byKey = new Map<string, { name: string; color: string; total: number }>()
  for (const r of monthlyCats) {
    const key = r.id ? `c${r.id}` : "none"
    const t = byKey.get(key) ?? { name: r.name ?? "A categorizar", color: r.color ?? "#a1a1aa", total: 0 }
    t.total += r.total
    byKey.set(key, t)
  }
  const top = [...byKey].sort((a, b) => b[1].total - a[1].total).slice(0, 6).map(([k]) => k)
  const stacked = months.map((m) => {
    const row: Record<string, string | number> = { month: m }
    for (const r of monthlyCats.filter((x) => x.month === m)) {
      const key = r.id ? `c${r.id}` : "none"
      const k = top.includes(key) ? key : "other"
      row[k] = ((row[k] as number) ?? 0) + r.total
    }
    return row
  })
  const series2 = [
    ...top.map((k) => ({ key: k, name: byKey.get(k)!.name, color: byKey.get(k)!.color })),
    ...(byKey.size > top.length ? [{ key: "other", name: "Outras", color: "#a1a1aa" }] : []),
  ]
  const kind = f.kind === "INCOME" ? "Receitas" : "Despesas"

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card className="gap-4 p-[22px] lg:col-span-2">
        <CardHead icon={ChartColumn} title={`${kind} por Categoria, Mês a Mês`} description="As 6 maiores categorias; toque na legenda para tirar uma da pilha" />
        <StackedCategoryChart data={stacked} series={series2} />
      </Card>
      <Card className="gap-4 p-[22px] lg:col-span-2">
        <CardHead icon={ArrowLeftRight} title="Receitas x Despesas" description="Quanto entrou e quanto saiu em cada mês" />
        <IncomeExpenseChart height={260} data={months.map((m) => ({ month: m, income: monthly.get(m)?.income ?? 0, expense: monthly.get(m)?.expense ?? 0 }))} />
      </Card>
    </div>
  )
}

async function Categories({ sp }: { sp: SearchParams }) {
  const f = parseFilters(sp)
  const tree = await categoryTree(true)
  const parentId = f.categoryId && tree.some((c) => c.id === f.categoryId) ? f.categoryId : undefined
  const parent = tree.find((c) => c.id === parentId)
  const cats = await byCategory(f, parentId)
  const total = cats.reduce((s, c) => s + c.total, 0)
  const max = Math.max(1, ...cats.map((c) => c.total))
  const kind = f.kind === "INCOME" ? "Receitas" : "Despesas"

  return (
    <Card className="gap-4 p-[22px]">
      <div className="grid gap-3">
        {/* trilha só ao detalhar uma categoria: volta para o total de despesas (ou receitas) */}
        {parent && (
          <nav className="flex items-center gap-1.5 text-sm text-muted-foreground" aria-label="Detalhamento">
            <Link href={withParams(sp, { categoria: undefined })} className="hover:text-foreground">{kind}</Link>
            <ChevronRight className="size-3.5" />
            <span className="font-medium text-foreground">{parent.name}</span>
          </nav>
        )}
        <CardHead icon={Tags} title={parent ? parent.name : `${kind} por Categoria`} description={<><span className="num">{hide(brl(total))}</span> no período</>} />
      </div>
      <div className="grid gap-1">
        {cats.length === 0 && <Empty>Sem lançamentos no período.</Empty>}
        {cats.map((c) => {
          const href = !c.id
            ? `/transacoes${withParams(sp, { ver: "uncategorized", categoria: undefined, aba: undefined })}`
            : parent
              ? `/transacoes${withParams(sp, { categoria: c.id, aba: undefined })}`
              : withParams(sp, { categoria: c.id })
          return (
            <Link key={c.id ?? "none"} href={href} className="-mx-2 flex items-center gap-3 rounded-xl px-2 py-2.5 transition-colors hover:bg-foreground/5">
              <CatIcon name={c.name} icon={c.icon} color={c.color ?? "#a1a1aa"} />
              <span className="grid min-w-0 flex-1 gap-2">
                <span className="flex items-center justify-between gap-3 text-sm">
                  <span className="truncate font-medium">{c.name ?? "A categorizar"}</span>
                  <span className="flex items-center gap-3">
                    <span className="num font-semibold">{hide(brl(c.total))}</span>
                    <span className="num w-10 text-right text-xs text-muted-foreground">{total ? Math.round((c.total / total) * 100) : 0}%</span>
                  </span>
                </span>
                <Bar value={c.total / max} color={c.color ?? "#a1a1aa"} />
              </span>
              <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
            </Link>
          )
        })}
      </div>
    </Card>
  )
}

async function NetWorthTab({ sp }: { sp: SearchParams }) {
  const f = parseFilters(sp)
  const months = monthsInRange(monthStart(addMonths(monthOf(f.to), -11)), f.to)
  const [nw, accs] = await Promise.all([netWorth(months), listAccounts()])
  const active = accs.filter((a) => !a.archived)
  const now = active.reduce((s, a) => s + a.balance, 0)
  const assets = active.filter((a) => a.balance > 0).reduce((s, a) => s + a.balance, 0)
  const first = nw.find((p) => p.value)?.value

  return (
    <div className="grid gap-4">
      {/* hero do Grafite, como o patrimônio do Início: escuro nos dois temas, com o valor em destaque */}
      <section className="hero rim grid gap-4 rounded-[26px] px-5 pt-6 pb-[18px] md:px-[26px]" aria-label="Patrimônio Líquido">
        <CardHead icon={Landmark} title="Patrimônio Líquido" description="Contas + investimentos − fatura aberta dos cartões · últimos 12 meses">
          <div className="grid gap-1 sm:justify-items-end">
            <span className="num text-[26px] leading-8 font-semibold tracking-[-0.04em]">{hide(brl(now))}</span>
            {first ? <Delta value={delta(now, first)} tag /> : null}
          </div>
        </CardHead>
        <NetWorthChart data={nw} />
      </section>
      <Card className="py-0">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[520px] text-sm">
            <thead className="text-xs text-muted-foreground">
              <tr className="border-b">
                <th className="h-[42px] px-5 text-left font-medium">Conta</th>
                <th className="px-3 text-left font-medium">Tipo</th>
                <th className="px-3 text-right font-medium">Saldo</th>
                <th className="px-5 text-right font-medium">Participação nos ativos</th>
              </tr>
            </thead>
            <tbody>
              {active.map((a) => (
                <tr key={a.id} className="border-b last:border-0">
                  <td className="h-14 px-5"><span className="grid"><span className="font-medium">{a.name}</span><span className="text-xs text-muted-foreground">{a.institution ?? "Manual"}</span></span></td>
                  <td className="px-3"><span className="tag">{TYPE_LABEL[a.type]}</span></td>
                  <td className="px-3 text-right font-semibold"><Money value={a.balance} /></td>
                  <td className="px-5">
                    <span className="flex items-center justify-end gap-2">
                      <Bar value={a.balance > 0 && assets ? a.balance / assets : 0} className="w-28" />
                      <span className="num w-10 text-right text-xs text-muted-foreground">{a.balance > 0 && assets ? `${Math.round((a.balance / assets) * 100)}%` : "—"}</span>
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  )
}
