import { DateInput } from "@/components/date-input"
import { ArrowLeftRight, Banknote, Briefcase, ChevronLeft, ChartLine, Coins, Percent, Pencil, Plus, Receipt, Scale, Trash2, TrendingUp, Wallet } from "@/components/icons"
import Link from "next/link"
import { notFound } from "next/navigation"
import { CancelLink, Delta, Field, fieldClass, FormActions, hide, IconCircle } from "@/components/bits"
import { FormSelect } from "@/components/form-select"
import { EvolutionChart } from "@/components/investment-charts"
import { RouteDialog } from "@/components/route-overlay"
import { Button, buttonVariants } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { addMonths, monthOf, today } from "@/lib/domain/dates"
import { CLASS_INFO, CLASS_ORDER, isIncome, positionFromTrades, TRADE_LABEL } from "@/lib/domain/investments"
import { ago, brl, dateBR, signedPct } from "@/lib/format"
import { listHoldings, listTrades, portfolioHistory } from "@/lib/investments"
import { cn } from "@/lib/utils"
import { deleteInvestment, deleteTrade, updateInvestment } from "../../actions"
import { AssetBadge, CardHead, ClassDot, InvestDialogs } from "../../shared"

// rótulo mono em maiúsculas do Grafite (overline) e célula da faixa de resumo (a do Resumo da carteira)
const OVERLINE = "font-mono text-[10.5px] leading-[14px] font-medium tracking-[0.09em] text-muted-foreground uppercase"
const CELL = "grid content-start gap-2 px-4 py-4 shadow-[-1px_0_0_var(--glass-b),0_-1px_0_var(--glass-b)] sm:gap-2.5 sm:px-5 sm:py-[18px]"

const qtyFmt = (n: number) => n.toLocaleString("pt-BR", { maximumFractionDigits: n < 1 ? 8 : 4 })
const price = (n: number | null) => (n == null ? "—" : n.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: n < 1 ? 6 : 2 }))
const pct2 = (n: number) => `${(n * 100).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%`

export async function generateMetadata({ params }: PageProps<"/investimentos/ativos/[id]">) {
  const id = Number((await params).id)
  const h = (await listHoldings()).find((x) => x.id === id)
  return { title: h ? (h.code ?? h.name) : "Ativos" }
}

export default async function AssetPage({ params, searchParams }: PageProps<"/investimentos/ativos/[id]">) {
  const [{ id }, sp] = await Promise.all([params, searchParams])
  const investmentId = Number(id)
  if (!Number.isInteger(investmentId) || investmentId <= 0) notFound()
  const h = (await listHoldings()).find((x) => x.id === investmentId)
  if (!h) notFound()

  const now = today()
  const months: string[] = []
  for (let m = addMonths(monthOf(now), -11); m <= monthOf(now); m = addMonths(m, 1)) months.push(m)
  const [trades, history] = await Promise.all([listTrades({ investmentId }), portfolioHistory(months, investmentId)])
  const path = `/investimentos/ativos/${investmentId}`
  const ops = trades.filter((t) => !isIncome(t.type))
  const income = trades.filter((t) => isIncome(t.type))
  const received = income.filter((t) => t.date <= now)
  const yearAgo = `${addMonths(monthOf(now), -11)}-01`
  const income12 = received.filter((t) => t.date >= yearAgo).reduce((s, t) => s + t.amount, 0)
  const incomeAll = received.reduce((s, t) => s + t.amount, 0)
  const realized = positionFromTrades(trades).realized
  const valuation = h.profit ?? 0
  const totalResult = valuation + incomeAll + realized
  const base = h.invested || null
  const firstBuy = [...ops].reverse().find((t) => t.type === "BUY")?.date
  const info = CLASS_INFO[h.assetClass]

  // faixa de resumo: ícone em cat-icon, rótulo, valor e contexto; `hide`/`hideCtx` marcam o que é dinheiro (modo privado)
  const tone = valuation >= 0 ? "var(--income)" : "var(--expense)"
  const profitCtx = h.profitPct != null ? <><Delta value={h.profitPct} tag />{h.variable && firstBuy ? `desde ${dateBR(firstBuy)}` : null}</> : "—"
  const kpis: { label: string; icon: typeof Coins; color: string; value: React.ReactNode; ctx: React.ReactNode; hide?: boolean; hideCtx?: boolean }[] = h.variable
    ? [
        { label: "Quantidade", icon: Briefcase, color: info.color, value: h.quantity != null ? qtyFmt(h.quantity) : "—", ctx: h.assetClass === "CRIPTO" ? h.code : "cotas" },
        { label: "Preço médio", icon: Receipt, color: "var(--muted-foreground)", value: price(h.avgPrice), ctx: h.invested != null ? `custo total ${brl(h.invested)}` : "—", hide: true, hideCtx: true },
        { label: "Saldo", icon: Wallet, color: "var(--primary)", value: brl(h.value), ctx: `cotação ${price(h.unitPrice)}`, hide: true, hideCtx: true },
        { label: "Valorização", icon: TrendingUp, color: tone, value: <Signed value={valuation} />, ctx: profitCtx, hide: true },
        { label: "Proventos 12M", icon: Coins, color: "var(--primary)", value: brl(income12), ctx: h.invested ? `yield on cost ${pct2(income12 / h.invested)}` : "—", hide: true },
      ]
    : [
        { label: "Taxa", icon: Percent, color: info.color, value: h.rateLabel ?? "—", ctx: h.dueDate ? `vence em ${dateBR(h.dueDate)}` : "sem vencimento informado" },
        { label: "Aplicado", icon: Banknote, color: "var(--muted-foreground)", value: h.invested != null ? brl(h.invested) : "—", ctx: firstBuy ? `desde ${dateBR(firstBuy)}` : "—", hide: true },
        { label: "Saldo bruto", icon: Wallet, color: "var(--primary)", value: brl(h.value), ctx: "antes de IR e IOF", hide: true },
        { label: "Resultado", icon: TrendingUp, color: tone, value: <Signed value={valuation} />, ctx: profitCtx, hide: true },
        { label: "Rentab. 12M", icon: ChartLine, color: "var(--primary)", value: history.accReturn != null ? signedPct(history.accReturn) : "—", ctx: history.pctOfCdi != null ? `${Math.round(history.pctOfCdi * 100)}% do CDI` : "—" },
      ]

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-3.5">
          <AssetBadge code={h.code} name={h.name} assetClass={h.assetClass} size={52} />
          <div className="grid min-w-0 gap-1">
            <h1 className="truncate text-2xl font-semibold tracking-[-0.035em] md:text-[30px] md:leading-9" title={h.code && h.code !== h.name ? `${h.code} · ${h.name}` : h.name}>
              {h.code ?? h.name}
              {h.code && h.code !== h.name && <span className="font-medium text-muted-foreground"> · {h.name}</span>}
            </h1>
            {/* selos de vidro: a classe com o ponto na cor dela (como os chips de Ativos), corretora e origem */}
            <div className="flex flex-wrap gap-1.5">
              <span className="tag gap-1.5 text-foreground"><ClassDot assetClass={h.assetClass} className="size-2 rounded-[2px]" />{info.label}</span>
              {h.broker && <span className="tag">{h.broker}</span>}
              <span className={cn("tag", h.manual && "border-warning/30 bg-warning/10 text-warning")}>{h.manual ? "Lançado à mão" : "Pluggy"}</span>
            </div>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <div className="grid justify-items-end">
            <span className="num text-[28px] leading-9 font-medium sm:text-[32px] sm:leading-10">{hide(h.variable ? price(h.unitPrice) : brl(h.value))}</span>
            <span className="text-xs text-muted-foreground">{h.variable ? "cotação" : "saldo bruto"}{h.priceUpdatedAt ? ` · atualizado ${ago(h.priceUpdatedAt)}` : ""}</span>
          </div>
          {/* voltar como na Conta (detalhe): contorno, ao lado de Editar */}
          <Link href="/investimentos/ativos" className={buttonVariants({ variant: "outline" })}>
            <ChevronLeft />
            Todos os ativos
          </Link>
          <Link href={`${path}?editar=1`} scroll={false} className={buttonVariants({ variant: "outline" })}>
            <Pencil />
            Editar
          </Link>
          <Link href={`${path}?lancar=${h.id}`} scroll={false} className={buttonVariants()}>
            <Plus />
            {h.manual ? "Lançar operação" : "Lançar provento"}
          </Link>
        </div>
      </div>

      {/* faixa de resumo do Grafite, a mesma do Resumo da carteira */}
      <section aria-label="Posição" className="glass grid grid-cols-2 overflow-hidden rounded-[22px] sm:grid-cols-3 xl:grid-cols-5">
        {kpis.map((k, i) => (
          <div key={k.label} className={cn(CELL, i === 0 && "max-sm:col-span-2")}>
            <span className="flex items-center gap-2.5">
              <IconCircle icon={k.icon} color={k.color} className="size-7 shrink-0 rounded-[9px] sm:size-[34px] sm:rounded-[10px] [&_svg]:size-3.5 sm:[&_svg]:size-4" />
              <span className={OVERLINE}>{k.label}</span>
            </span>
            <span className="num text-[19px] font-semibold tracking-[-0.03em] max-[359px]:text-[17px] sm:text-[23px]">{k.hide ? hide(k.value) : k.value}</span>
            <span className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs text-muted-foreground">{k.hideCtx ? hide(k.ctx) : k.ctx}</span>
          </div>
        ))}
      </section>

      <div className="grid items-stretch gap-4 lg:grid-cols-[minmax(0,1.8fr)_minmax(0,1fr)]">
        {/* o momento de destaque da tela, como a Evolução do Resumo de Investimentos */}
        <section className="hero rim grid content-start gap-4 rounded-[26px] p-[22px]" aria-label="Evolução do ativo">
          <CardHead icon={ChartLine} title="Evolução" description="Rentabilidade × índices, ou saldo × valor aplicado, nos últimos 12 meses" />
          <EvolutionChart data={history.points.slice(1)} height={240} />
        </section>
        <Card className="gap-4 p-[22px]">
          <CardHead icon={Scale} title="Resultado" description="Valorização mais o que o ativo pagou" />
          {(valuation > 0 || incomeAll > 0) && (
            <div className="grid gap-2.5">
              {/* uma barra por parte, separadas por 3px, como a composição da carteira em Ativos */}
              <div className="flex h-2.5 gap-[3px]" aria-hidden>
                {valuation > 0 && <span className="bar-fill min-w-1 rounded-full" style={{ width: `${(valuation / (valuation + incomeAll)) * 100}%`, background: info.color }} />}
                {incomeAll > 0 && <span className="bar-fill min-w-1 rounded-full" style={{ width: `${(incomeAll / (Math.max(valuation, 0) + incomeAll)) * 100}%`, background: "var(--inv-inflacao)" }} />}
              </div>
              <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-muted-foreground">
                <span className="flex items-center gap-1.5"><span className="size-2 rounded-[2px]" style={{ background: info.color }} />Valorização</span>
                <span className="flex items-center gap-1.5"><span className="size-2 rounded-[2px] bg-(--inv-inflacao)" />Proventos</span>
              </div>
            </div>
          )}
          <dl className="grid text-sm">
            {(
              [
                ["Valorização", <Signed key="a" value={valuation} />],
                ["Proventos recebidos", <Signed key="b" value={incomeAll} />],
                ...(realized ? [["Lucro em vendas", <Signed key="c" value={realized} />]] : []),
                ["Resultado total", <span key="d"><Signed value={totalResult} />{base ? ` · ${signedPct(totalResult / base)}` : ""}</span>],
                ["CDI em 12 meses", history.cdiReturn != null ? signedPct(history.cdiReturn) : "—"],
              ] as [string, React.ReactNode][]
            ).map(([k, v]) => (
              <div key={k} className="flex items-center justify-between gap-3 border-t py-2.5 first:border-0">
                <dt className="text-muted-foreground">{k}</dt>
                <dd className="num text-right font-semibold">{v}</dd>
              </div>
            ))}
          </dl>
        </Card>
      </div>

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.8fr)_minmax(0,1fr)]">
        <Card className="gap-0 py-0">
          <div className="px-[22px] pt-[22px] pb-4">
            <CardHead icon={ArrowLeftRight} title="Movimentações" description={h.manual ? "Compras, vendas e bonificações lançadas à mão" : "Vindas da corretora pela Pluggy"} />
          </div>
          <div className="overflow-x-auto">
            <div role="table" aria-label="Movimentações" className="min-w-[620px]">
              <div role="row" className={cn(OPS, OVERLINE, "h-9 border-y bg-foreground/[0.03]")}>
                <span>Data</span><span>Operação</span><span className="text-right">Qtd</span><span className="text-right">Preço</span><span className="text-right">Total</span><span className="text-right">Origem</span><span />
              </div>
              {ops.map((t) => (
                <div role="row" key={t.id} className={cn(OPS, "min-h-12 border-t border-border/60 py-2 text-sm")}>
                  <span className="num">{dateBR(t.date)}</span>
                  <span><span className={cn("tag", t.type === "BUY" ? "border-income/30 bg-income/10 text-income" : t.type === "SELL" && "border-expense/30 bg-expense/10 text-expense")}>{TRADE_LABEL[t.type]}</span></span>
                  <span className="num text-right">{t.quantity != null ? `${t.type === "SELL" ? "−" : "+"}${qtyFmt(t.quantity)}` : "—"}</span>
                  <span className="num text-right">{hide(price(t.price))}</span>
                  <b className="num text-right font-semibold whitespace-nowrap">{hide(brl(t.amount))}</b>
                  <span className="text-right"><span className={cn("tag", !t.pluggyId && "border-warning/30 bg-warning/10 text-warning")}>{t.pluggyId ? "Pluggy" : "Manual"}</span></span>
                  <DeleteTrade t={t} path={path} />
                </div>
              ))}
              {ops.length === 0 && <p className="border-t px-5 py-6 text-sm text-muted-foreground">Nenhuma movimentação registrada.</p>}
            </div>
          </div>
        </Card>

        <Card className="gap-3 p-[22px]">
          <CardHead icon={Coins} title="Proventos" description={<>12 meses: <span className="num">{hide(brl(income12))}</span></>}>
            <Link href={`${path}?lancar=${h.id}`} scroll={false} className={buttonVariants({ variant: "ghost", size: "sm" })}>Lançar</Link>
          </CardHead>
          <div className="grid">
            {income.slice(0, 12).map((t) => (
              <div key={t.id} className="flex min-h-11 items-center gap-2.5 border-t py-1.5 first:border-0 text-sm">
                <span className="num w-[84px] shrink-0">{dateBR(t.date)}</span>
                <span className={cn("tag", t.date > now && "border-warning/30 bg-warning/10 text-warning")}>{t.date > now ? `${TRADE_LABEL[t.type]} · a receber` : TRADE_LABEL[t.type]}</span>
                <span className="flex-1" />
                <b className={cn("num font-semibold whitespace-nowrap", t.date <= now && "text-income")}>{hide(t.date <= now ? "+" : "")}{hide(brl(t.amount))}</b>
                <DeleteTrade t={t} path={path} />
              </div>
            ))}
            {income.length === 0 && <p className="py-3 text-sm text-muted-foreground">Nenhum provento registrado.</p>}
          </div>
        </Card>
      </div>

      {sp.editar && (
        <RouteDialog closeHref={path} title="Editar Ativo" description={h.manual ? "Dados do ativo lançado à mão." : "Ativo da Pluggy: dá para mudar o nome e a categoria; o resto vem da corretora."}>
          <form action={updateInvestment} className="grid gap-4">
            <input type="hidden" name="id" value={h.id} />
            <input type="hidden" name="back" value={path} />
            <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)] gap-3">
              <Field label="Ticker / código">
                <input name="code" defaultValue={h.code ?? ""} disabled={!h.manual} maxLength={20} className={cn(fieldClass, "uppercase")} />
              </Field>
              <Field label="Nome">
                <input name="name" defaultValue={h.name} required maxLength={200} className={fieldClass} />
              </Field>
            </div>
            <Field label="Categoria" hint={h.override ? `Detectada automaticamente: ${CLASS_INFO[h.autoClass].label}` : undefined}>
              <FormSelect name="assetClass" defaultValue={h.assetClass} options={CLASS_ORDER.map((c) => ({ value: c, label: CLASS_INFO[c].label, color: CLASS_INFO[c].color }))} aria-label="Categoria" />
            </Field>
            {h.manual && (
              <>
                <Field label="Onde está">
                  <input name="broker" defaultValue={h.broker === "Manual" ? "" : (h.broker ?? "")} maxLength={200} className={fieldClass} />
                </Field>
                {h.variable ? (
                  <Field label="Cotação atual (R$)" hint="A sincronização busca a cotação do dia; use isto se a fonte não tiver o ativo">
                    <input name="unitPrice" type="number" step="any" min="0" defaultValue={h.unitPrice ?? ""} className={fieldClass} />
                  </Field>
                ) : (
                  <>
                    <div className="grid grid-cols-2 gap-3">
                      <Field label="Taxa">
                        <input name="rateLabel" defaultValue={h.rateLabel ?? ""} maxLength={60} className={fieldClass} />
                      </Field>
                      <Field label="Vencimento">
                        <DateInput name="dueDate" defaultValue={h.dueDate ?? ""} />
                      </Field>
                    </div>
                    <Field label="Saldo atual (R$)" hint="Valor bruto que a instituição mostra hoje">
                      <input name="currentValue" type="number" step="0.01" min="0" defaultValue={h.value} className={fieldClass} />
                    </Field>
                  </>
                )}
              </>
            )}
            <FormActions
              start={
                h.manual && (
                  <Button type="submit" form="delete-investment" variant="destructive" size="lg">
                    <Trash2 />
                    Excluir ativo
                  </Button>
                )
              }
            >
              <CancelLink href={path} />
              <Button type="submit" size="lg">Salvar</Button>
            </FormActions>
          </form>
          {h.manual && (
            <form id="delete-investment" action={deleteInvestment}>
              <input type="hidden" name="id" value={h.id} />
            </form>
          )}
        </RouteDialog>
      )}

      <InvestDialogs sp={sp} path={path} />
    </div>
  )
}

const OPS = "grid grid-cols-[96px_minmax(100px,1fr)_minmax(80px,1fr)_minmax(90px,1fr)_minmax(100px,1fr)_72px_36px] items-center gap-3 px-[22px]"

const Signed = ({ value }: { value: number }) => (
  <span className={cn("num", value > 0 ? "text-income" : value < 0 ? "text-expense" : "")}>
    {hide(value > 0 ? "+" : value < 0 ? "−" : "")}
    {hide(brl(Math.abs(value)))}
  </span>
)

function DeleteTrade({ t, path }: { t: { id: number; pluggyId: string | null; type: string }; path: string }) {
  if (t.pluggyId) return <span />
  return (
    <form action={deleteTrade} className="text-right">
      <input type="hidden" name="id" value={t.id} />
      <input type="hidden" name="back" value={path} />
      <Button type="submit" variant="ghost" size="icon-sm" aria-label="Excluir lançamento" className="text-muted-foreground hover:text-destructive">
        <Trash2 />
      </Button>
    </form>
  )
}
