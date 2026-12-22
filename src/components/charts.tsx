"use client"

import Link from "next/link"
import { useEffect, useId, useState } from "react"
import { Seg } from "@/components/seg"
import { ArrowDownRight, ArrowUpRight } from "@/components/icons"
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  ReferenceLine,
  Sector,
  Tooltip,
  XAxis,
  YAxis,
  type TooltipContentProps,
} from "recharts"
import { Dot, ToggleLegend, useSeriesToggle } from "@/components/chart-legend"
import { brl, monthLabel, monthsShort, signedPct } from "@/lib/format"
import { Delta, hide } from "@/components/bits"
import { Tip, Tooltip as UiTooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"
import { useIsMobile } from "@/components/route-overlay"

const compactNum = (n: number) => new Intl.NumberFormat("pt-BR", { notation: "compact", maximumFractionDigits: 1 }).format(n)
const axis = { fontSize: 11, fill: "var(--muted-foreground)" }
const grid = { vertical: false, strokeDasharray: "4 4", stroke: "var(--border)" }

/**
 * `key` de todo gráfico: dados novos (outro período, outro filtro) remontam o gráfico, que entra desde a base como na
 * primeira vez, em vez de o Recharts esticar o desenho antigo até o novo. Os mesmos dados não reanimam.
 */
export const replay = (data: unknown) => JSON.stringify(data)

/** Coluna de vidro sob o mouse nos gráficos de barra: degradê suave na cor (`tint`) e contorno fino. */
export function GlassCursor({ x = 0, y = 0, width = 0, height = 0, tint = "var(--foreground)" }: { x?: number; y?: number; width?: number; height?: number; tint?: string }) {
  const id = "gc" + useId().replace(/[^w-]/g, "")
  return (
    <g pointerEvents="none">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={tint} stopOpacity={0.16} />
          <stop offset="1" stopColor={tint} stopOpacity={0.02} />
        </linearGradient>
      </defs>
      <rect x={x + 2} y={y} width={Math.max(0, width - 4)} height={height} rx={12} fill={`url(#${id})`} stroke={tint} strokeOpacity={0.2} />
    </g>
  )
}

/** Tooltip escuro no estilo do design (bolha com título e linhas). */
function Bubble({ active, payload, label, colors }: Partial<TooltipContentProps<number, string>> & { colors?: Record<string, string> }) {
  if (!active || !payload?.length) return null
  // série com degradê (fill = url(#…)) diz a cor sólida em `colors`; barra pintada ponto a ponto (<Cell>) leva a cor no próprio dado
  const colorOf = (p: (typeof payload)[number]) => colors?.[String(p.dataKey)] ?? p.color ?? p.payload?.color
  return (
    <div className="tooltip-glass rounded-lg px-3 py-2 text-xs">
      <div className="mb-1 opacity-70">{typeof label === "string" && /^\d{4}-\d{2}$/.test(label) ? monthLabel(label) : label}</div>
      {payload.map((p) => (
        <div key={String(p.dataKey)} className="flex items-center justify-between gap-4">
          {payload.length > 1 && (
            <span className="flex items-center gap-1.5 opacity-80">
              <span className="size-2 rounded-full" style={{ background: colorOf(p) }} />
              {p.name}
            </span>
          )}
          <span className="font-semibold tabular-nums" style={payload.length > 1 ? { color: colorOf(p) } : undefined}>
            {hide(brl(Number(p.value)))}
          </span>
        </div>
      ))}
    </div>
  )
}

const RANGES = [3, 6, 12] as const

/**
 * Card de patrimônio líquido do Início. Desktop em duas colunas: à esquerda o valor, ativos e passivos e as partes
 * (Contas, Investimentos, Reserva) em vidro; à direita o gráfico ocupando a altura toda. No celular, empilhado.
 */
export function NetWorthArea({
  data,
  current,
  assets,
  liabilities,
  parts,
}: {
  data: { month: string; value: number }[]
  current: number
  assets: number
  liabilities: number
  parts: { label: string; value: number; href: string; color: string; note?: string }[]
}) {
  const [range, setRange] = useState<(typeof RANGES)[number]>(12)
  const slice = data.slice(-range)
  const last = slice.length - 1
  // variação no mês: hoje contra o fim do mês passado
  const prev = data.length > 1 ? data[data.length - 2].value : null
  const month = prev != null ? current - prev : null
  const monthPct = prev ? (month ?? 0) / Math.abs(prev) : null
  // variação na janela do gráfico, ao lado do intervalo
  const first = slice.find((d) => d.value)?.value ?? 0
  const gain = first ? current - first : null
  const [whole, cents] = brl(current).split(",")
  const soft = "var(--muted-foreground)"
  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="grid gap-3">
          {/* no celular os selos encolhem e o "no mês" sai (fica para o leitor de tela), para os dois caberem lado a lado */}
          <div className="flex flex-wrap items-center gap-2 max-sm:gap-1.5 max-sm:[&>.tag]:px-2.5! max-sm:[&>.tag]:text-[11px]!">
            <span className="tag" title="Contas + investimentos − fatura aberta dos cartões">
              Patrimônio Líquido
            </span>
            {month != null && (
              // verde quando o patrimônio cresceu no mês, vermelho quando caiu; a dica traz o ganho na janela do gráfico
              <UiTooltip>
                <TooltipTrigger
                  render={
                    <span tabIndex={0} className={cn("tag num cursor-default outline-none focus-visible:ring-2 focus-visible:ring-white/40", month >= 0 ? "tag-up" : "tag-down")}>
                      {month >= 0 ? <ArrowUpRight className="size-3.5" /> : <ArrowDownRight className="size-3.5" />}
                      {hide(`${month >= 0 ? "+" : "−"}${brl(Math.abs(month))}`)}
                      {monthPct != null && ` · ${signedPct(monthPct).replace(/^[+−-]/, "")}`}
                      <span className="max-sm:sr-only">no mês</span>
                    </span>
                  }
                />
                {gain != null && (
                  <TooltipContent>
                    <span className={cn("num", gain >= 0 ? "text-income" : "text-expense")}>{hide(`${gain >= 0 ? "+" : "−"}${brl(Math.abs(gain))}`)}</span> em {range} meses
                  </TooltipContent>
                )}
              </UiTooltip>
            )}
          </div>
          <div className="grid gap-1.5">
            <span className="num text-[32px] leading-none font-semibold tracking-[-0.04em] md:text-[40px]">
              {hide(whole)}
              {cents && <span className="opacity-50">,{hide(cents)}</span>}
            </span>
            <span className="text-sm" style={{ color: soft }}>
              Ativos <span className="num text-white">{hide(brl(assets))}</span> · Passivos <span className="num text-white">{hide(brl(liabilities))}</span>
            </span>
          </div>
        </div>
        <Seg className="p-0.5" role="group" aria-label="Intervalo do gráfico">
          {RANGES.map((r) => (
            <button key={r} type="button" aria-pressed={range === r} onClick={() => setRange(r)} className="num h-6! min-w-9 justify-center px-2! text-xs!">
              {monthsShort(r)}
            </button>
          ))}
        </Seg>
      </div>
      {/* o gráfico de ponta a ponta */}
      <div className="relative -mx-1.5 h-[200px] md:h-[230px]">
        <AreaChart key={replay(slice)} responsive style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }} data={slice} margin={{ top: 14, right: 22, left: 22, bottom: 0 }}>
          <defs>
            {/* a cor do card: a linha vai do verde ao violeta */}
            <linearGradient id="nw-line" x1="0" x2="1" y1="0" y2="0">
              <stop offset="0%" stopColor="#3ddc97" />
              <stop offset="55%" stopColor="#38bdf8" />
              <stop offset="100%" stopColor="#a78bfa" />
            </linearGradient>
            <linearGradient id="nw-fill" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor="#38bdf8" stopOpacity={0.3} />
              <stop offset="100%" stopColor="#8b5cf6" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid {...grid} stroke="rgb(255 255 255 / 0.07)" />
          <XAxis dataKey="month" tickFormatter={monthLabel} tick={{ ...axis, fontFamily: "var(--font-mono)" }} axisLine={false} tickLine={false} tickMargin={8} interval="preserveStartEnd" minTickGap={24} />
          <YAxis hide domain={["auto", "auto"]} />
          <Tooltip content={<Bubble />} cursor={{ stroke: "rgb(255 255 255 / 0.5)", strokeDasharray: "4 4" }} />
          <Area
            dataKey="value"
            name="Patrimônio"
            type="monotone"
            stroke="url(#nw-line)"
            strokeWidth={2.75}
            fill="url(#nw-fill)"
            activeDot={{ r: 5, strokeWidth: 3, fill: "#fff", stroke: "rgb(255 255 255 / 0.3)" }}
            // ponto final aceso, como no canvas; surge quando a linha chega até ele
            dot={({ index, cx, cy }) =>
              index === last ? <circle key="end" className="chart-dot" cx={cx} cy={cy} r={6} fill="#fff" stroke="rgb(167 139 250 / 0.35)" strokeWidth={10} paintOrder="stroke" style={{ filter: "drop-shadow(0 0 10px #a78bfa)", animationDelay: "1050ms" }} /> : <g key={index} />
            }
          />
        </AreaChart>
      </div>
      {/* Contas, Investimentos e Reserva: a soma dá os ativos */}
      <div className="grid gap-2 sm:grid-cols-3">
        {parts.map((p) => (
          <Tip key={p.label} label={p.note}>
          <Link
            href={p.href}
            className="glass-in flex items-center justify-between gap-1 px-3.5 py-3 transition-colors duration-200 hover:bg-white/15 sm:flex-col sm:items-start"
          >
            <span className="flex items-center gap-1.5 text-xs" style={{ color: soft }}>
              <span className="size-1.5 rounded-full" style={{ background: p.color, boxShadow: `0 0 8px ${p.color}` }} />
              {p.label}
            </span>
            <span className="num text-base font-semibold">{hide(brl(p.value))}</span>
          </Link>
          </Tip>
        ))}
      </div>
    </div>
  )
}

/** Saldo de uma conta mês a mês (área na cor da conta). */
export function BalanceArea({ data, color }: { data: { month: string; value: number }[]; color: string }) {
  return (
    <AreaChart key={replay(data)} responsive style={{ width: "100%", height: 200 }} data={data} margin={{ top: 8, right: 0, left: 0, bottom: 0 }}>
      <defs>
        <linearGradient id="bal-fill" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity={0.25} />
          <stop offset="100%" stopColor={color} stopOpacity={0} />
        </linearGradient>
      </defs>
      <CartesianGrid {...grid} />
      <XAxis dataKey="month" tickFormatter={monthLabel} tick={axis} axisLine={false} tickLine={false} tickMargin={8} />
      <YAxis orientation="right" tickFormatter={compactNum} tick={axis} axisLine={false} tickLine={false} width={72} domain={["auto", "auto"]} />
      <Tooltip content={<Bubble />} cursor={{ stroke: "var(--muted-foreground)", strokeDasharray: "4 4" }} />
      <Area dataKey="value" name="Saldo" type="monotone" stroke={color} strokeWidth={2.25} fill="url(#bal-fill)" activeDot={{ r: 5, strokeWidth: 3, stroke: "var(--card)" }} />
    </AreaChart>
  )
}

// Medidor de categorias: meio-donut desenhado à mão (o `Sector` do Recharts faz o caminho com os cantos redondos)
// e animado por nós: as fatias abrem sempre da esquerda, na abertura e a cada troca de período.
const G = { cx: 144, cy: 144, inner: 102, outer: 140, pad: 3, corner: 10, ms: 360 }
type Arc = { start: number; end: number }

function gaugeArcs(values: number[]): Arc[] {
  const total = values.reduce((t, v) => t + v, 0)
  const live = values.filter((v) => v > 0).length
  const span = 180 - G.pad * Math.max(0, live - 1)
  let angle = 180
  let first = true
  return values.map((v) => {
    if (v <= 0 || !total) return { start: angle, end: angle }
    if (!first) angle -= G.pad
    first = false
    const start = angle
    angle -= (span * v) / total
    return { start, end: angle }
  })
}

function useArcTween(target: Arc[]) {
  const [arcs, setArcs] = useState<Arc[]>(() => target.map(() => ({ start: 180, end: 180 })))
  const key = target.map((t) => `${t.start.toFixed(3)}:${t.end.toFixed(3)}`).join("|")
  useEffect(() => {
    // aba escondida não roda quadros: desenha já o destino (e quem pede menos movimento também)
    const still = document.hidden || window.matchMedia("(prefers-reduced-motion: reduce)").matches
    let raf = 0
    let dead = false
    const t0 = performance.now()
    const step = (t: number) => {
      if (dead) return
      const p = still ? 1 : Math.min(1, (t - t0) / G.ms)
      const e = 1 - (1 - p) ** 4 // easeOutQuart: responde já no primeiro quadro e assenta macio
      setArcs(target.map((to) => ({ start: 180 + (to.start - 180) * e, end: 180 + (to.end - 180) * e })))
      if (p < 1) raf = requestAnimationFrame(step)
    }
    if (still) queueMicrotask(() => step(t0))
    else raf = requestAnimationFrame(step)
    return () => {
      dead = true
      cancelAnimationFrame(raf)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])
  return arcs
}

export type GaugeRow = { name: string; value: number; color: string; icon: React.ReactNode; href: string; delta: number | null }

/**
 * Gastos por categoria: meio-donut com o total no centro e, ao lado, o ranking que serve de legenda
 * (fatia do período, valor e variação). Passar o mouse numa linha acende a fatia, e vice-versa.
 */
export function ExpenseGauge({ data, total }: { data: GaugeRow[]; total: number }) {
  const [hot, setHot] = useState<number | null>(null)
  const values = data.map((d) => d.value)
  const arcs = useArcTween(gaugeArcs(values))
  const focus = hot != null && values[hot] > 0 ? data[hot] : null
  return (
    <div className="grid items-center gap-x-8 gap-y-5 @min-[34rem]:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]" onMouseLeave={() => setHot(null)}>
      <div className="relative mx-auto w-full max-w-72">
        <svg viewBox={`0 0 ${G.cx * 2} ${G.cy + 2}`} className="block w-full overflow-visible" role="img" aria-label="Despesas por categoria">
          {/* sem nada para mostrar: o trilho vazio */}
          {!values.some((v) => v > 0) && <Sector cx={G.cx} cy={G.cy} innerRadius={G.inner} outerRadius={G.outer} startAngle={180} endAngle={0} cornerRadius={G.corner} fill="var(--muted)" />}
          {arcs.map((arc, i) =>
            data[i] && arc.start - arc.end > 0.05 ? (
              <Sector
                key={data[i].name}
                cx={G.cx}
                cy={G.cy}
                innerRadius={G.inner}
                outerRadius={G.outer}
                startAngle={arc.start}
                endAngle={arc.end}
                cornerRadius={Math.min(G.corner, ((arc.start - arc.end) / 360) * Math.PI * G.inner)}
                fill={data[i].color}
                onMouseEnter={() => setHot(i)}
                style={{ opacity: hot == null || hot === i ? 1 : 0.35, transition: "opacity 200ms" }}
              />
            ) : null,
          )}
        </svg>
        <div className="pointer-events-none absolute inset-x-0 bottom-0 grid justify-items-center">
          <span className="max-w-40 truncate text-xs text-muted-foreground">{focus ? focus.name : "Total no período"}</span>
          <span className="text-2xl font-semibold tabular-nums">{hide(brl(focus ? focus.value : total))}</span>
        </div>
      </div>
      <ul className="grid gap-0.5" aria-label="Categorias">
        {data.map((d, i) => {
          const share = total ? d.value / total : 0
          return (
            <li key={d.name}>
              <Link
                href={d.href}
                onMouseEnter={() => setHot(i)}
                onFocus={() => setHot(i)}
                onBlur={() => setHot(null)}
                className={cn("-mx-2 flex items-center gap-3 rounded-[14px] px-2 py-1.5 transition-colors duration-200 outline-none focus-visible:ring-2 focus-visible:ring-ring/50", hot === i && "bg-(--glass-2)")}
              >
                {d.icon}
                {/* nome e a fatia da categoria nas despesas do período, na cor da fatia */}
                <span className="grid min-w-0 flex-1 gap-1.5">
                  <span className="flex items-baseline justify-between gap-2">
                    <span className="truncate text-sm font-medium">{d.name}</span>
                    <span className="num shrink-0 text-[11px] text-muted-foreground">{(share * 100).toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%</span>
                  </span>
                  <span className="h-1 overflow-hidden rounded-full bg-foreground/8">
                    <span className="bar-fill block h-full rounded-full" style={{ width: `${share * 100}%`, background: d.color }} />
                  </span>
                </span>
                <span className="grid w-[6.5rem] shrink-0 justify-items-end">
                  <span className="num text-sm font-semibold">{hide(brl(d.value))}</span>
                  <Delta value={d.delta} upIsGood={false} />
                </span>
              </Link>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

type FlowPoint = { month: string; income: number; expense: number }

/**
 * Barras de receitas (verde) e despesas (rosa) que somem para baixo, com coluna de vidro verde no hover.
 * As duas séries ficam sempre montadas (`hide` em vez de tirar do gráfico): assim, esconder e mostrar de novo
 * não troca a ordem, e a receita fica sempre à esquerda.
 */
function FlowBars({ data, height, isVisible }: { data: FlowPoint[]; height: number; isVisible: (key: string) => boolean }) {
  const last = data.length - 1
  return (
    <BarChart key={replay(data)} responsive style={{ width: "100%", height }} data={data} barGap={4} margin={{ top: 4, right: 0, left: 0, bottom: 0 }}>
      <defs>
        <linearGradient id="ie-income" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="var(--income)" />
          <stop offset="1" stopColor="var(--income)" stopOpacity={0.22} />
        </linearGradient>
        <linearGradient id="ie-expense" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="var(--expense)" stopOpacity={0.95} />
          <stop offset="1" stopColor="var(--expense)" stopOpacity={0.22} />
        </linearGradient>
      </defs>
      <CartesianGrid {...grid} />
      <XAxis
        dataKey="month"
        axisLine={false}
        tickLine={false}
        tickMargin={8}
        tick={({ x, y, payload, index }) => (
          <text x={x} y={y} dy={10} textAnchor="middle" fontSize={11} fontWeight={index === last ? 700 : 400} fill={index === last ? "var(--foreground)" : "var(--muted-foreground)"}>
            {monthLabel(payload.value)}
          </text>
        )}
      />
      <YAxis tickFormatter={compactNum} tick={axis} axisLine={false} tickLine={false} width={56} />
      <Tooltip content={<Bubble colors={{ income: "var(--income)", expense: "var(--expense)" }} />} cursor={<GlassCursor tint="var(--income)" />} />
      <Bar dataKey="income" name="Receitas" fill="url(#ie-income)" radius={[6, 6, 3, 3]} maxBarSize={16} hide={!isVisible("income")} />
      <Bar dataKey="expense" name="Despesas" fill="url(#ie-expense)" radius={[6, 6, 3, 3]} maxBarSize={16} hide={!isVisible("expense")} />
    </BarChart>
  )
}

const FLOW_LEGEND = [
  { key: "income", label: "Receitas", color: "var(--income)", swatch: <Dot color="var(--income)" /> },
  { key: "expense", label: "Despesas", color: "var(--expense)", swatch: <Dot color="var(--expense)" /> },
]

/** Receitas x despesas por mês (Relatórios), com a legenda embaixo. */
export function IncomeExpenseChart({ data, height = 200 }: { data: FlowPoint[]; height?: number }) {
  const legend = useSeriesToggle(["income", "expense"])
  return (
    <div className="grid gap-3">
      <FlowBars data={data} height={height} isVisible={legend.isVisible} />
      <ToggleLegend isVisible={legend.isVisible} onToggle={legend.toggle} items={FLOW_LEGEND} />
    </div>
  )
}

const monthLong = (ym: string) => new Date(Date.UTC(Number(ym.slice(0, 4)), Number(ym.slice(5, 7)) - 1, 15)).toLocaleDateString("pt-BR", { month: "long", timeZone: "UTC" })

/** Card "Fluxo de caixa" do Início: quanto sobrou no último mês, legenda e 6M/12M no cabeçalho. `data`: 12 meses. */
export function CashFlow({ data }: { data: FlowPoint[] }) {
  const [range, setRange] = useState<6 | 12>(6)
  const legend = useSeriesToggle(["income", "expense"])
  const shown = data.slice(-range)
  const end = shown[shown.length - 1]
  const net = end ? end.income - end.expense : 0
  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="grid gap-1">
          <h2 className="text-base leading-snug font-semibold">Fluxo de Caixa</h2>
          {end && (
            <p className="text-sm text-muted-foreground">
              {net >= 0 ? "Sobrou" : "Faltou"} <span className={cn("num font-semibold", net >= 0 ? "text-income" : "text-expense")}>{hide(brl(Math.abs(net)))}</span> em {monthLong(end.month)}
            </p>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ToggleLegend isVisible={legend.isVisible} onToggle={legend.toggle} items={FLOW_LEGEND} className="justify-start" />
          <Seg role="group" aria-label="Intervalo">
            {([6, 12] as const).map((r) => (
              <button key={r} type="button" aria-pressed={range === r} onClick={() => setRange(r)} className="num h-7! px-2.5! text-xs!">
                {monthsShort(r)}
              </button>
            ))}
          </Seg>
        </div>
      </div>
      <FlowBars data={shown} height={240} isVisible={legend.isVisible} />
    </div>
  )
}

/** Barras empilhadas por categoria ao longo dos meses; clicar numa categoria da legenda a tira da pilha. */
export function StackedCategoryChart({ data, series }: { data: Record<string, string | number>[]; series: { key: string; name: string; color: string }[] }) {
  const legend = useSeriesToggle(series.map((s) => s.key))
  // a última visível leva o arredondado do topo; todas ficam montadas (hide) para a pilha não mudar de ordem ao religar
  const top = series.findLast((s) => legend.isVisible(s.key))?.key
  return (
    <div className="grid gap-3">
      <BarChart key={replay(data)} responsive style={{ width: "100%", height: 280 }} data={data} margin={{ top: 4, right: 0, left: 0, bottom: 0 }}>
        <CartesianGrid {...grid} />
        <XAxis dataKey="month" tickFormatter={monthLabel} tick={axis} axisLine={false} tickLine={false} tickMargin={8} />
        <YAxis tickFormatter={compactNum} tick={axis} axisLine={false} tickLine={false} width={64} />
        <Tooltip content={<Bubble />} cursor={<GlassCursor />} />
        {series.map((s) => (
          <Bar key={s.key} dataKey={s.key} name={s.name} stackId="a" fill={s.color} maxBarSize={48} radius={s.key === top ? [4, 4, 0, 0] : 0} hide={!legend.isVisible(s.key)} />
        ))}
      </BarChart>
      <ToggleLegend isVisible={legend.isVisible} onToggle={legend.toggle} items={series.map((s) => ({ key: s.key, label: s.name, color: s.color, swatch: <Dot color={s.color} square /> }))} />
    </div>
  )
}

/** Comparativo por categoria: período atual (cor da categoria) vs referência (cinza); a legenda liga e desliga cada um. */
export function CompareBars({ data, refLabel }: { data: { name: string; color: string; cur: number; prev: number }[]; refLabel: string }) {
  const legend = useSeriesToggle(["cur", "prev"])
  // no celular os nomes não cabem lado a lado: inclinados, terminando embaixo da própria barra
  const mobile = useIsMobile()
  return (
    <div className="grid gap-3">
      <BarChart key={replay(data)} responsive style={{ width: "100%", height: mobile ? 300 : 260 }} data={data} barGap={4} margin={{ top: 4, right: 0, left: 0, bottom: 0 }}>
        <CartesianGrid {...grid} />
        <XAxis dataKey="name" tick={axis} axisLine={false} tickLine={false} tickMargin={8} interval={0} {...(mobile && { angle: -40, textAnchor: "end", height: 72 })} />
        <YAxis tickFormatter={compactNum} tick={axis} axisLine={false} tickLine={false} width={64} />
        <Tooltip content={<Bubble />} cursor={<GlassCursor />} />
        {/* as duas séries ficam sempre montadas (hide em vez de tirar do gráfico): remontar "Período" o jogaria para depois do "Período anterior" */}
        <Bar dataKey="cur" name="Período" radius={[4, 4, 0, 0]} maxBarSize={22} hide={!legend.isVisible("cur")}>
          {data.map((d) => (
            <Cell key={d.name} fill={d.color} />
          ))}
        </Bar>
        <Bar dataKey="prev" name={refLabel} fill="var(--muted-foreground)" fillOpacity={0.4} radius={[4, 4, 0, 0]} maxBarSize={22} hide={!legend.isVisible("prev")} />
      </BarChart>
      <ToggleLegend
        isVisible={legend.isVisible}
        onToggle={legend.toggle}
        items={[
          {
            key: "cur",
            label: "Período",
            swatch: (
              <span className="flex gap-0.5">
                {data.slice(0, 3).map((d) => (
                  <Dot key={d.name} color={d.color} square />
                ))}
              </span>
            ),
          },
          { key: "prev", label: refLabel, swatch: <Dot color="color-mix(in oklab, var(--muted-foreground) 40%, transparent)" square /> },
        ]}
      />
    </div>
  )
}

/** Linha simples (patrimônio nos relatórios). */
export function NetWorthChart({ data }: { data: { month: string; value: number }[] }) {
  return (
    <LineChart key={replay(data)} responsive style={{ width: "100%", height: 260 }} data={data} margin={{ top: 8, right: 0, left: 0, bottom: 0 }}>
      <CartesianGrid {...grid} />
      <XAxis dataKey="month" tickFormatter={monthLabel} tick={axis} axisLine={false} tickLine={false} tickMargin={8} />
      <YAxis orientation="right" tickFormatter={compactNum} tick={axis} axisLine={false} tickLine={false} width={72} domain={["auto", "auto"]} />
      <Tooltip content={<Bubble />} cursor={{ stroke: "var(--muted-foreground)", strokeDasharray: "4 4" }} />
      <Line dataKey="value" name="Patrimônio" type="monotone" stroke="var(--primary)" strokeWidth={2.25} dot={false} activeDot={{ r: 5, strokeWidth: 3, stroke: "var(--card)" }} />
    </LineChart>
  )
}

/** Despesa mensal com a linha tracejada da média (reserva). */
export function MonthlyExpenseChart({ data, average }: { data: { month: string; value: number }[]; average: number }) {
  return (
    <BarChart key={replay(data)} responsive style={{ width: "100%", height: 200 }} data={data} margin={{ top: 8, right: 0, left: 0, bottom: 0 }}>
      <CartesianGrid {...grid} />
      <XAxis dataKey="month" tickFormatter={monthLabel} tick={axis} axisLine={false} tickLine={false} tickMargin={8} />
      <YAxis tickFormatter={compactNum} tick={axis} axisLine={false} tickLine={false} width={64} />
      <Tooltip content={<Bubble />} cursor={<GlassCursor />} />
      <Bar dataKey="value" name="Despesa" radius={[4, 4, 0, 0]} maxBarSize={28}>
        {data.map((d) => (
          <Cell key={d.month} fill={d.value > average ? "var(--muted-foreground)" : "var(--border)"} />
        ))}
      </Bar>
      <ReferenceLine y={average} stroke="var(--primary)" strokeDasharray="5 4" strokeWidth={2} />
    </BarChart>
  )
}
