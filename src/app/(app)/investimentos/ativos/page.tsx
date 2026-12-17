import { Download, Plus, Search, TrendingUp } from "@/components/icons"
import Link from "next/link"
import { Bar, Empty, fieldClass, hide } from "@/components/bits"
import { buttonVariants } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { ASSET_CLASSES, CLASS_INFO, CLASS_ORDER, isVariable, type AssetClass } from "@/lib/domain/investments"
import { brl, dateBR, signedPct } from "@/lib/format"
import { activeHoldings, type Holding } from "@/lib/investments"
import { cn } from "@/lib/utils"
import { AssetBadge, ClassDot, InvestDialogs, InvestHeader } from "../shared"

const qtyFmt = (n: number) => n.toLocaleString("pt-BR", { maximumFractionDigits: n < 1 ? 8 : 4 })
const pct1 = (n: number) => `${(n * 100).toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%`
// preço com mais casas quando é pequeno (cripto fracionado, ações de centavos)
const price = (n: number | null) => (n == null ? "—" : n.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: n < 1 ? 6 : 2 }))

// rótulo mono em maiúsculas do Grafite (overline): composição e cabeçalho das colunas
const OVERLINE = "font-mono text-[10.5px] leading-[14px] font-medium tracking-[0.09em] text-muted-foreground uppercase"

const COLS = "grid grid-cols-[minmax(220px,2.2fr)_repeat(4,minmax(96px,1fr))_minmax(116px,1.1fr)_minmax(124px,1.2fr)_76px] items-center gap-3 px-5"

export const metadata = { title: "Ativos" }

export default async function AssetsPage({ searchParams }: PageProps<"/investimentos/ativos">) {
  const sp = await searchParams
  const path = "/investimentos/ativos"
  const all = await activeHoldings()
  const cat = typeof sp.categoria === "string" && (ASSET_CLASSES as readonly string[]).includes(sp.categoria) ? (sp.categoria as AssetClass) : null
  const q = typeof sp.q === "string" ? sp.q.trim().toLowerCase().slice(0, 60) : ""
  const total = all.reduce((s, h) => s + h.value, 0)
  const invested = all.reduce((s, h) => s + (h.invested ?? h.value), 0)
  const list = all.filter((h) => (!cat || h.assetClass === cat) && (!q || `${h.code ?? ""} ${h.name} ${h.broker ?? ""}`.toLowerCase().includes(q)))
  const groups = CLASS_ORDER.map((c) => ({ c, rows: list.filter((h) => h.assetClass === c) })).filter((g) => g.rows.length)
  const byClass = CLASS_ORDER.map((c) => ({ c, value: all.filter((h) => h.assetClass === c).reduce((s, h) => s + h.value, 0), count: all.filter((h) => h.assetClass === c).length })).filter((x) => x.count)
  const fixedShare = total ? byClass.filter((x) => CLASS_INFO[x.c].fixed).reduce((s, x) => s + x.value, 0) / total : 0
  const href = (patch: Record<string, string | undefined>) => {
    const p = new URLSearchParams()
    const next = { categoria: cat ?? undefined, q: q || undefined, ...patch }
    for (const [k, v] of Object.entries(next)) if (v) p.set(k, v)
    return p.size ? `${path}?${p}` : path
  }

  return (
    <div className="grid gap-4">
      <InvestHeader active={path} path={path}>
        <a href="/api/investimentos/csv" className={buttonVariants({ variant: "ghost", size: "sm" })}>
          <Download />
          Exportar CSV
        </a>
      </InvestHeader>

      {all.length === 0 ? (
        <Empty icon={TrendingUp} title="Nenhum ativo na carteira" action={<Link href={`${path}?novo=1`} className={buttonVariants()}><Plus />Lançar ativo</Link>}>
          Conecte a corretora em Contas ou lance à mão o que não vem pelo Open Finance.
        </Empty>
      ) : (
        <>
          <section aria-label="Composição da carteira" className="glass grid gap-3.5 rounded-[22px] px-5 py-[18px]">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <span className={OVERLINE}>Composição da carteira</span>
              <span className="text-xs text-muted-foreground">Renda fixa <span className="num text-foreground">{pct1(fixedShare)}</span> · Renda variável e outros <span className="num text-foreground">{pct1(1 - fixedShare)}</span></span>
            </div>
            {/* uma barra por classe, separadas por 3px, cada uma com o próprio arredondado */}
            <div className="flex h-2.5 gap-[3px]" role="img" aria-label={byClass.map((x) => `${CLASS_INFO[x.c].label} ${pct1(x.value / total)}`).join(", ")}>
              {byClass.map((x) => <span key={x.c} className="bar-fill min-w-1 rounded-full" style={{ width: `${(x.value / total) * 100}%`, background: CLASS_INFO[x.c].color }} />)}
            </div>
            <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-muted-foreground">
              {byClass.map((x) => (
                <span key={x.c} className="flex items-center gap-1.5"><ClassDot assetClass={x.c} className="size-2 rounded-[2px]" />{CLASS_INFO[x.c].label} <span className="num font-medium text-foreground">{pct1(x.value / total)}</span></span>
              ))}
            </div>
          </section>

          <div className="flex min-w-0 flex-wrap items-center gap-2">
            {/* a mesma busca de vidro de Transações */}
            <form action={path} role="search" className="relative min-w-52 flex-1 max-sm:basis-full sm:max-w-72">
              {cat && <input type="hidden" name="categoria" value={cat} />}
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
              <input type="search" name="q" defaultValue={q} placeholder="Buscar ticker, nome ou corretora" aria-label="Buscar ativo" className={cn(fieldClass, "h-10 rounded-xl border-(--glass-b) bg-(--glass) pl-9 shadow-none dark:bg-(--glass)")} />
            </form>
            {/* no celular os chips rolam de lado numa linha (como as visões de Transações); do sm em diante fluem com a busca */}
            <div className="-mx-4 flex min-w-0 basis-[calc(100%+2rem)] gap-2 overflow-x-auto px-4 sm:contents">
            <Link href={href({ categoria: undefined })} scroll={false} aria-current={!cat ? "true" : undefined} className={chip(!cat)}>
              Todas <span className="num text-[11px] opacity-80">{all.length}</span>
            </Link>
            {byClass.map((x) => (
              <Link key={x.c} href={href({ categoria: cat === x.c ? undefined : x.c })} scroll={false} aria-current={cat === x.c ? "true" : undefined} className={chip(cat === x.c)}>
                <ClassDot assetClass={x.c} className="size-2 rounded-[2px]" />
                {CLASS_INFO[x.c].label} <span className="num text-[11px] opacity-80">{x.count}</span>
              </Link>
            ))}
            </div>
          </div>

          <Card className="gap-0 py-0">
            <div className="overflow-x-auto">
              <div role="table" aria-label="Ativos por categoria" className="min-w-[1040px]">
                {groups.length === 0 && <p className="px-5 py-8 text-center text-sm text-muted-foreground">Nenhum ativo encontrado.</p>}
                {groups.map(({ c, rows }) => {
                  const gTotal = rows.reduce((s, h) => s + h.value, 0)
                  const gInvested = rows.reduce((s, h) => s + (h.invested ?? h.value), 0)
                  const variable = isVariable(c)
                  return (
                    <div key={c} role="rowgroup" className="border-t first:border-0">
                      <div role="row" className={cn(COLS, "min-h-13 py-2")}>
                        <span className="flex items-center gap-2.5">
                          <ClassDot assetClass={c} className="size-3" />
                          <b className="text-[15px] font-semibold">{CLASS_INFO[c].label}</b>
                          <span className="tag">{rows.length}</span>
                        </span>
                        <span /><span /><span /><span />
                        <b className="num text-right font-semibold">{hide(brl(gTotal))}</b>
                        <Result value={gTotal - gInvested} pct={gInvested ? gTotal / gInvested - 1 : null} />
                        <b className="num text-right font-semibold">{pct1(total ? gTotal / total : 0)}</b>
                      </div>
                      <div role="row" className={cn(COLS, OVERLINE, "h-9 border-y bg-foreground/[0.03] [&>*:not(:first-child)]:text-right")}>
                        <span>Ativo</span>
                        {variable ? (
                          <><span>Quantidade</span><span>Preço médio</span><span>Cotação</span><span>Aplicado</span></>
                        ) : (
                          <><span>Taxa</span><span>Vencimento</span><span>Instituição</span><span>Aplicado</span></>
                        )}
                        <span>Saldo</span>
                        <span>Rentabilidade</span>
                        <span>Carteira</span>
                      </div>
                      {rows.map((h) => <AssetRow key={h.id} h={h} total={total} variable={variable} />)}
                    </div>
                  )
                })}
                {groups.length > 0 && (
                  <div role="row" className={cn(COLS, "min-h-14 border-t bg-foreground/[0.03]")}>
                    <b className="font-semibold">{cat || q ? "Total filtrado" : "Total da carteira"}</b>
                    <span /><span /><span /><span />
                    <b className="num text-right font-semibold">{hide(brl(list.reduce((s, h) => s + h.value, 0)))}</b>
                    {(() => {
                      const t = list.reduce((s, h) => s + h.value, 0)
                      const i = list.reduce((s, h) => s + (h.invested ?? h.value), 0)
                      return <Result value={t - i} pct={i ? t / i - 1 : null} />
                    })()}
                    <b className="num text-right font-semibold">{pct1(total ? list.reduce((s, h) => s + h.value, 0) / total : 0)}</b>
                  </div>
                )}
              </div>
            </div>
          </Card>
          <p className="text-xs text-muted-foreground">
            Renda variável: rentabilidade = saldo − custo das compras (preço médio × quantidade). Renda fixa: saldo bruto informado pela instituição, antes de IR e IOF. Ativos lançados à mão usam a cotação pública do dia (Yahoo Finance). Total investido: {hide(brl(invested))}.
          </p>
        </>
      )}

      <InvestDialogs sp={sp} path={path} />
    </div>
  )
}

// chip de vidro das visões de Transações: o ativo ganha o tom da cor de destaque
const chip = (on: boolean) =>
  cn(
    "inline-flex h-[34px] shrink-0 items-center gap-[7px] rounded-full border border-(--glass-b) bg-(--glass) px-3.5 text-[13px] font-medium whitespace-nowrap text-muted-foreground transition-colors duration-200 hover:text-foreground",
    on && "border-primary/40 bg-primary/12 text-foreground",
  )

function Result({ value, pct }: { value: number; pct: number | null }) {
  return (
    <span className="num grid justify-items-end leading-[18px] whitespace-nowrap">
      <b className={cn("font-semibold", value >= 0 ? "text-income" : "text-expense")}>{pct != null ? signedPct(pct) : "—"}</b>
      <span className="text-xs text-muted-foreground">{hide(value >= 0 ? "+" : "−")}{hide(brl(Math.abs(value)))}</span>
    </span>
  )
}

function AssetRow({ h, total, variable }: { h: Holding; total: number; variable: boolean }) {
  const weight = total ? h.value / total : 0
  return (
    <Link role="row" href={`/investimentos/ativos/${h.id}`} className={cn(COLS, "min-h-15 border-t border-border/60 py-2 text-sm transition-colors hover:bg-foreground/[0.03] [&>*:not(:first-child)]:text-right")}>
      <span className="flex min-w-0 items-center gap-3">
        <AssetBadge code={h.code} name={h.name} assetClass={h.assetClass} />
        <span className="grid min-w-0">
          <span className="flex min-w-0 items-center gap-1.5">
            <b className="truncate font-semibold" title={h.code ?? h.name}>{h.code ?? h.name}</b>
            {h.manual && <span className="tag shrink-0 border-warning/30 bg-warning/10 text-warning">Manual</span>}
          </span>
          <span className="truncate text-xs text-muted-foreground" title={h.code ? h.name : (h.broker ?? undefined)}>{h.code ? h.name : (h.broker ?? "")}</span>
        </span>
      </span>
      {variable ? (
        <>
          <span className="num">{h.quantity != null ? qtyFmt(h.quantity) : "—"}</span>
          <span className="num">{hide(price(h.avgPrice))}</span>
          <span className="num">{hide(price(h.unitPrice))}</span>
          <span className="num">{hide(h.invested != null ? brl(h.invested) : "—")}</span>
        </>
      ) : (
        <>
          <span className="truncate" title={h.rateLabel ?? undefined}>{h.rateLabel ?? "—"}</span>
          <span className="num">{h.dueDate ? dateBR(h.dueDate) : "—"}</span>
          <span className="truncate" title={h.broker ?? undefined}>{h.broker ?? "—"}</span>
          <span className="num">{hide(h.invested != null ? brl(h.invested) : "—")}</span>
        </>
      )}
      <b className="num font-semibold whitespace-nowrap">{hide(brl(h.value))}</b>
      {h.profit != null ? <Result value={h.profit} pct={h.profitPct} /> : <span className="text-muted-foreground">—</span>}
      <span className="grid gap-1">
        <span className="num font-semibold">{pct1(weight)}</span>
        {/* a barra enche em 25% da carteira (abaixo disso as diferenças ainda aparecem); decorativa: o % ao lado já diz o peso */}
        <span aria-hidden><Bar value={Math.min(1, weight * 4)} color={CLASS_INFO[h.assetClass].color} /></span>
      </span>
    </Link>
  )
}
