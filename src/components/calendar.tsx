"use client"

import { useEffect, useRef, useState } from "react"
import { ChevronDown, ChevronLeft, ChevronRight } from "@/components/icons"
import { Button } from "@/components/ui/button"
import { addDays, addMonths, monthOf, monthStart, shiftDateMonths, today } from "@/lib/domain/dates"
import { dayLabel, monthLabel } from "@/lib/format"
import { cn } from "@/lib/utils"

const MONTH = new Intl.DateTimeFormat("pt-BR", { month: "long", year: "numeric", timeZone: "UTC" })
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
const weekday = (iso: string) => new Date(`${iso}T00:00:00Z`).getUTCDay()
const STEP: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }

/**
 * Calendário do fluxo (no lugar do que o navegador abre): dias do mês e, tocando no título, os meses do ano.
 * Datas em aaaa-mm-dd. Teclado: setas andam nos dias, PageUp/PageDown trocam o mês, Enter escolhe.
 */
export function Calendar({ value, min, max, onPick, clearable }: { value: string; min?: string; max?: string; onPick: (iso: string) => void; clearable?: boolean }) {
  const now = today()
  const out = (d: string) => !!((min && d < min) || (max && d > max))
  const [cur, setCur] = useState(value || (min && now < min ? min : max && now > max ? max : now))
  const [dir, setDir] = useState<-1 | 0 | 1>(0)
  const [months, setMonths] = useState(false)
  const grid = useRef<HTMLDivElement>(null)
  const byKey = useRef(false)
  const ym = monthOf(cur)
  const go = (next: string) => {
    setDir(monthOf(next) === ym ? 0 : next > cur ? 1 : -1)
    setCur(next)
  }
  // só o teclado leva o foco junto; quem clica nas setas do topo continua nelas
  useEffect(() => {
    if (byKey.current) grid.current?.querySelector<HTMLElement>('[tabindex="0"]')?.focus()
    byKey.current = false
  }, [cur])

  const first = monthStart(ym)
  const start = addDays(first, -weekday(first))
  const step = months ? 12 : 1
  const slide = dir && cn("animate-in fade-in-0 duration-200 ease-[cubic-bezier(.2,.7,.2,1)]", dir > 0 ? "slide-in-from-right-4" : "slide-in-from-left-4")
  const cell = "num grid place-items-center rounded-[10px] text-[13px] outline-none transition-colors duration-150 hover:bg-foreground/8 focus-visible:ring-2 focus-visible:ring-ring/60 disabled:pointer-events-none disabled:opacity-30"
  const on = "bg-primary font-semibold text-primary-foreground hover:bg-primary"

  return (
    <div className="grid w-[17.5rem] gap-2 overflow-hidden p-0.5">
      <div className="flex items-center justify-between">
        <Button type="button" variant="ghost" size="icon-sm" aria-label={months ? "Ano anterior" : "Mês anterior"} onClick={() => go(shiftDateMonths(cur, -step))}>
          <ChevronLeft />
        </Button>
        <button
          type="button"
          aria-expanded={months}
          onClick={() => (setDir(0), setMonths(!months))}
          className="flex h-8 items-center gap-1 rounded-lg px-2 text-sm font-semibold outline-none transition-colors hover:bg-foreground/8 focus-visible:ring-2 focus-visible:ring-ring/60"
        >
          <span aria-live="polite">{months ? ym.slice(0, 4) : cap(MONTH.format(new Date(`${first}T00:00:00Z`)))}</span>
          <ChevronDown className={cn("size-4 text-muted-foreground transition-transform duration-200", months && "rotate-180")} />
        </button>
        <Button type="button" variant="ghost" size="icon-sm" aria-label={months ? "Próximo ano" : "Próximo mês"} onClick={() => go(shiftDateMonths(cur, step))}>
          <ChevronRight />
        </Button>
      </div>
      {months ? (
        <div key={`y${ym.slice(0, 4)}`} className={cn("grid grid-cols-3 gap-1", slide || "animate-in fade-in-0 zoom-in-95 duration-200")}>
          {Array.from({ length: 12 }, (_, i) => addMonths(`${ym.slice(0, 4)}-01`, i)).map((m) => (
            <button key={m} type="button" aria-current={m === ym ? "true" : undefined} onClick={() => (setDir(0), setCur(shiftDateMonths(cur, Number(m.slice(5)) - Number(ym.slice(5)))), setMonths(false))} className={cn(cell, "h-12", m === ym && on)}>
              {monthLabel(m).slice(0, 3)}
            </button>
          ))}
        </div>
      ) : (
        <div
          ref={grid}
          role="group"
          aria-label="Dias do mês"
          onKeyDown={(e) => {
            const next = STEP[e.key] ? addDays(cur, STEP[e.key]) : e.key === "PageUp" ? shiftDateMonths(cur, -1) : e.key === "PageDown" ? shiftDateMonths(cur, 1) : null
            if (!next) return
            e.preventDefault()
            if (out(next)) return
            byKey.current = true
            go(next)
          }}
        >
          <div className="num grid grid-cols-7 pb-1 text-center text-[11px] text-muted-foreground" aria-hidden>
            {[..."DSTQQSS"].map((d, i) => (
              <span key={i}>{d}</span>
            ))}
          </div>
          <div key={ym} className={cn("grid grid-cols-7 gap-y-0.5", slide)}>
            {Array.from({ length: 42 }, (_, i) => addDays(start, i)).map((d) => (
              <button
                key={d}
                type="button"
                data-day
                disabled={out(d)}
                tabIndex={d === cur ? 0 : -1}
                aria-label={`${dayLabel(d)} de ${d.slice(0, 4)}`}
                aria-pressed={d === value}
                aria-current={d === now ? "date" : undefined}
                onClick={() => onPick(d)}
                className={cn(cell, "mx-auto size-9", monthOf(d) !== ym && "text-muted-foreground/60", d === now && "font-semibold text-primary ring-1 ring-primary/45 ring-inset", d === value && on)}
              >
                {Number(d.slice(8))}
              </button>
            ))}
          </div>
        </div>
      )}
      <div className="flex justify-between border-t border-(--glass-b) pt-2">
        <Button type="button" variant="ghost" size="sm" disabled={out(now)} onClick={() => onPick(now)}>Hoje</Button>
        {clearable && value && <Button type="button" variant="ghost" size="sm" onClick={() => onPick("")}>Limpar</Button>}
      </div>
    </div>
  )
}
