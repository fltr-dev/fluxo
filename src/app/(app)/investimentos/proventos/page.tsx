import { Seg, SegLink } from "@/components/seg"
import { CalendarClock, ChartColumn, Coins, Percent, Trash2, TrendingUp, Trophy } from "@/components/icons"
import Link from "next/link"
import { Bar, Delta, Empty, IconCircle, hide } from "@/components/bits"
import { IncomeChart } from "@/components/investment-charts"
import { Button, buttonVariants } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { CLASS_INFO, TRADE_LABEL, type IncomeType } from "@/lib/domain/investments"
import { brl, monthLabel } from "@/lib/format"
import { incomeOverview, type TradeRow } from "@/lib/investments"
import { cn } from "@/lib/utils"
import { deleteTrade } from "../actions"
import { AssetBadge, CardHead, InvestDialogs, InvestHeader } from "../shared"

const TYPES: { key: IncomeType | "ALL"; label: string }[] = [
  { key: "ALL", label: "Todos" },
  { key: "YIELD", label: "FII" },
  { key: "DIVIDEND", label: "Dividendos" },
  { key: "JCP", label: "JCP" },
  { key: "INTEREST", label: "Juros" },
]
const PAGE = 30
const MONTHS = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"]
const dayMonth = (d: string) => `${+d.slice(8, 10)} ${MONTHS[+d.slice(5, 7) - 1]}`
const pct2 = (n: number) => `${(n * 100).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%`
// rótulo mono em maiúsculas do Grafite (overline): resumo e cabeçalho das colunas
const OVERLINE = "font-mono text-[10.5px] leading-[14px] font-medium tracking-[0.09em] text-muted-foreground uppercase"
const unit = (r: TradeRow) => (r.quantity ? `${(r.amount / r.quantity).toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 4 })} × ${r.quantity.toLocaleString("pt-BR")}` : null)

export const metadata = { title: "Proventos" }

export default async function IncomePage({ searchParams }: PageProps<"/investimentos/proventos">) {
  const sp = await searchParams
  const path = "/investimentos/proventos"
  const type = TYPES.find((t) => t.key === sp.tipo)?.key ?? "ALL"
  const limit = Math.min(500, Math.max(PAGE, Number(sp.mais) || PAGE))
  const inc = await incomeOverview(12)
  const match = (r: TradeRow) => type === "ALL" || r.type === type
  const upcoming = inc.upcoming.filter(match)
  const received = inc.received.filter(match)
  const top = inc.byAsset[0]
  const href = (patch: Record<string, string | undefined>) => {
    const p = new URLSearchParams()
    for (const [k, v] of Object.entries({ tipo: type === "ALL" ? undefined : type, ...patch })) if (v) p.set(k, v)
    return p.size ? `${path}?${p}` : path
  }

  const kpis = [
    // dinheiro que entrou = income; a receber = warning (o mesmo tom do selo dos pagamentos anunciados)
    { icon: Coins, color: "var(--income)", label: "Recebido em 12M", value: brl(inc.total), ctx: inc.growth != null ? <><Delta value={inc.growth} tag /> sobre os 12 meses anteriores</> : "nos últimos 12 meses" },
    { icon: ChartColumn, color: "var(--primary)", label: "Média mensal", value: brl(inc.average), ctx: inc.best.total ? <>maior mês: {monthLabel(inc.best.month)} · <span className="num">{hide(brl(inc.best.total))}</span></> : "—" },
    { icon: Percent, color: "var(--primary)", label: "Yield on cost", value: inc.yieldOnCost != null ? pct2(inc.yieldOnCost) : "—", ctx: inc.payingCost ? <>sobre <span className="num">{hide(brl(inc.payingCost).replace(/,\d\d$/, ""))}</span> aplicados em renda variável</> : "sem renda variável" },
    { icon: CalendarClock, color: "var(--warning)", label: "A receber", value: brl(inc.upcomingTotal), ctx: inc.upcoming.length ? `${inc.upcoming.length} ${inc.upcoming.length === 1 ? "pagamento anunciado" : "pagamentos anunciados"}` : "nada anunciado" },
  ]

  return (
    <div className="grid gap-4">
      <InvestHeader active={path} path={path} />

      {inc.count === 0 ? (
        <Empty icon={Coins} title="Nenhum provento ainda" action={<Link href={`${path}?lancar=1`} scroll={false} className={buttonVariants()}>Lançar provento</Link>}>
          Proventos que caem na conta da corretora com o ticker na descrição (ex.: &quot;RENDIMENTO MXRF11&quot;) entram sozinhos na sincronização. Os outros você lança aqui.
        </Empty>
      ) : (
        <>
          {/* faixa de resumo do Grafite (a da carteira, de Relatórios e de Limites) */}
          <section aria-label="Resumo dos proventos" className="glass grid grid-cols-2 overflow-hidden rounded-[22px] sm:grid-cols-4">
            {kpis.map((k) => (
              <div key={k.label} className="grid content-start gap-2 px-4 py-4 shadow-[-1px_0_0_var(--glass-b),0_-1px_0_var(--glass-b)] sm:gap-2.5 sm:px-5 sm:py-[18px]">
                <span className="flex items-center gap-2.5">
                  <IconCircle icon={k.icon} color={k.color} className="size-7 shrink-0 rounded-[9px] sm:size-[34px] sm:rounded-[10px] [&_svg]:size-3.5 sm:[&_svg]:size-4" />
                  <span className={OVERLINE}>{k.label}</span>
                </span>
                <span className="num text-[19px] font-semibold tracking-[-0.03em] max-[359px]:text-[17px] sm:text-[23px]">{(k.label !== "Yield on cost") ? hide(k.value) : k.value}</span>
                <span className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">{k.ctx}</span>
              </div>
            ))}
          </section>

          <div className="grid items-stretch gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
            <Card className="gap-4 p-[22px]">
              <CardHead icon={ChartColumn} title="Proventos por Mês" description="Últimos 12 meses, por tipo de pagamento" />
              <IncomeChart data={inc.byMonth} />
            </Card>
            <Card className="gap-3 p-[22px]">
              <CardHead icon={Trophy} title="Por Ativo" description="Quem mais pagou em 12 meses" />
              <div className="grid flex-1 content-start">
                {inc.byAsset.slice(0, 8).map((a) => (
                  <Link key={a.id} href={`/investimentos/ativos/${a.id}`} className="flex min-h-11 items-center gap-3 border-t py-1.5 transition-colors duration-200 first:border-0 hover:bg-(--glass-2)">
                    <AssetBadge code={a.code} name={a.name} assetClass={a.assetClass} size={30} />
                    <b className="w-20 shrink-0 truncate text-sm font-semibold" title={a.code ? `${a.code} · ${a.name}` : a.name}>{a.code ?? a.name}</b>
                    {/* decorativa: o valor ao lado já diz quanto pagou; a maior enche a barra */}
                    <span aria-hidden className="min-w-12 flex-1"><Bar value={a.total / top.total} color={CLASS_INFO[a.assetClass].color} /></span>
                    <b className="num w-24 shrink-0 text-right text-sm font-semibold whitespace-nowrap">{hide(brl(a.total))}</b>
                  </Link>
                ))}
                {inc.byAsset.length === 0 && <p className="py-3 text-sm text-muted-foreground">Nada recebido nos últimos 12 meses.</p>}
              </div>
            </Card>
          </div>

          <Card className="gap-0 py-0">
            <div className="flex flex-wrap items-center justify-between gap-3 px-5 pt-5 pb-3">
              <CardHead icon={TrendingUp} title="Pagamentos" description="Anunciados primeiro, depois os já recebidos" />
              {/* segmentado de vidro, o mesmo do período no Resumo */}
              <Seg as="nav" className="max-w-full overflow-x-auto" aria-label="Tipo de provento">
                {TYPES.map((t) => (
                  <SegLink key={t.key} href={href({ tipo: t.key === "ALL" ? undefined : t.key })} scroll={false} aria-current={t.key === type ? "true" : undefined}>
                    {t.label}
                  </SegLink>
                ))}
              </Seg>
            </div>
            {/* Celular: lista empilhada, sem rolagem lateral */}
            <div className="md:hidden">
              {upcoming.length > 0 && <Group label="A receber" count={upcoming.length} upcoming />}
              {upcoming.map((r) => <PaymentItem key={r.id} r={r} upcoming path={path} />)}
              <Group label="Recebidos" count={received.length} />
              {received.slice(0, limit).map((r) => <PaymentItem key={r.id} r={r} path={path} />)}
              {received.length === 0 && <p className="px-4 py-6 text-sm text-muted-foreground">Nenhum pagamento deste tipo.</p>}
            </div>
            <div className="overflow-x-auto max-md:hidden">
              <div role="table" aria-label="Pagamentos de proventos" className="min-w-[760px]">
                <Head />
                {upcoming.length > 0 && <Group label="A receber" count={upcoming.length} upcoming row />}
                {upcoming.map((r) => <PaymentRow key={r.id} r={r} upcoming path={path} />)}
                <Group label="Recebidos" count={received.length} row />
                {received.slice(0, limit).map((r) => <PaymentRow key={r.id} r={r} path={path} />)}
                {received.length === 0 && <p className="px-5 py-6 text-sm text-muted-foreground">Nenhum pagamento deste tipo.</p>}
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 border-t px-5 py-3 text-xs text-muted-foreground">
              <span>JCP já vem com 15% de IR retido na fonte. Valores a receber podem mudar até a data de pagamento.</span>
              {received.length > limit && (
                <Link href={href({ mais: String(limit + PAGE) })} scroll={false} className="font-medium text-primary hover:underline">
                  Ver mais ({received.length - limit})
                </Link>
              )}
            </div>
          </Card>
        </>
      )}

      <InvestDialogs sp={sp} path={path} />
    </div>
  )
}

const COLS = "grid grid-cols-[92px_minmax(200px,2fr)_120px_minmax(150px,1.2fr)_minmax(110px,1fr)_40px] items-center gap-3 px-5"

const Head = () => (
  <div role="row" className={cn(COLS, OVERLINE, "h-9 border-y bg-foreground/[0.03]")}>
    <span>Pagamento</span>
    <span>Ativo</span>
    <span>Tipo</span>
    <span className="text-right">Valor × cotas</span>
    <span className="text-right">Total</span>
    <span />
  </div>
)

// cabeçalho do grupo como o das classes em Ativos: nome e contagem em selo (âmbar enquanto é só anúncio)
const Group = ({ label, count, upcoming, row }: { label: string; count: number; upcoming?: boolean; row?: boolean }) => (
  <div role={row ? "row" : undefined} className="flex min-h-12 items-center gap-2.5 border-t px-4 py-2 md:px-5">
    <b className="text-[15px] font-semibold">{label}</b>
    <span className={cn("tag", upcoming && "border-warning/30 bg-warning/10 text-warning")}>{count}</span>
  </div>
)

function PaymentRow({ r, upcoming, path }: { r: TradeRow; upcoming?: boolean; path: string }) {
  const cls = r.override ?? r.autoClass
  return (
    <div role="row" className={cn(COLS, "min-h-14 border-t border-border/60 py-2 text-sm transition-colors hover:bg-foreground/[0.03]")}>
      <span className="num grid text-xs text-muted-foreground">
        <b className="text-sm font-semibold text-foreground">{dayMonth(r.date)}</b>
        {r.date.slice(0, 4)}
      </span>
      <Link href={`/investimentos/ativos/${r.investmentId}`} className="flex min-w-0 items-center gap-2.5 hover:underline">
        <AssetBadge code={r.code} name={r.name} assetClass={cls} size={32} />
        <span className="grid min-w-0">
          <b className="truncate font-semibold" title={r.code ?? r.name}>{r.code ?? r.name}</b>
          <span className="truncate text-xs text-muted-foreground" title={r.code ? r.name : undefined}>{r.code ? r.name : CLASS_INFO[cls].label}</span>
        </span>
      </Link>
      <span>
        <span className={cn("tag", upcoming && "border-warning/30 bg-warning/10 text-warning")}>{TRADE_LABEL[r.type]}</span>
      </span>
      <span className="num text-right text-xs text-muted-foreground">{hide(unit(r) ?? "—")}</span>
      <b className={cn("num text-right font-semibold whitespace-nowrap", !upcoming && "text-income")}>{hide(upcoming ? "" : "+")}{hide(brl(r.amount))}</b>
      <span className="text-right">{!r.pluggyId && <DeleteIncome r={r} path={path} />}</span>
    </div>
  )
}

const DeleteIncome = ({ r, path }: { r: TradeRow; path: string }) => (
  <form action={deleteTrade}>
    <input type="hidden" name="id" value={r.id} />
    <input type="hidden" name="back" value={path} />
    <Button type="submit" variant="ghost" size="icon-sm" aria-label={`Excluir provento de ${r.code ?? r.name}`} className="text-muted-foreground hover:text-destructive">
      <Trash2 />
    </Button>
  </form>
)

// celular: ativo e total na linha de cima; data, tipo e valor por cota embaixo
function PaymentItem({ r, upcoming, path }: { r: TradeRow; upcoming?: boolean; path: string }) {
  const cls = r.override ?? r.autoClass
  return (
    <div className="flex min-h-16 items-center gap-2 border-t border-border/60 py-2.5 pr-2 pl-4">
      <Link href={`/investimentos/ativos/${r.investmentId}`} className="flex min-w-0 flex-1 items-center gap-3">
        <AssetBadge code={r.code} name={r.name} assetClass={cls} size={32} />
        <span className="grid min-w-0 flex-1 gap-1">
          <span className="flex items-baseline justify-between gap-2">
            <b className="truncate text-sm font-semibold">{r.code ?? r.name}</b>
            <b className={cn("num shrink-0 text-sm font-semibold", !upcoming && "text-income")}>{hide(upcoming ? "" : "+")}{hide(brl(r.amount))}</b>
          </span>
          <span className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
            <span className="flex min-w-0 items-center gap-1.5">
              <span className="num whitespace-nowrap">{dayMonth(r.date)} {r.date.slice(0, 4)}</span>
              <span className={cn("tag", upcoming && "border-warning/30 bg-warning/10 text-warning")}>{TRADE_LABEL[r.type]}</span>
            </span>
            <span className="num truncate">{hide(unit(r) ?? "")}</span>
          </span>
        </span>
      </Link>
      {!r.pluggyId && <DeleteIncome r={r} path={path} />}
    </div>
  )
}
