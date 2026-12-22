"use client"

import Link, { useLinkStatus } from "next/link"
import { useLayoutEffect, useRef } from "react"
import { cn } from "@/lib/utils"

// Controle segmentado "Tap Pill Glide": tocou, a pílula sai na hora, estica no caminho e assenta no item escolhido.
// O trilho e as cores moram em `.seg` (globals.css); aqui mora o movimento, em JS (Web Animations) para ser igual em
// todo navegador.

type Box = { x: number; y: number; w: number; h: number }

const DURATION = 380
const ACTIVE = ':scope > :is([aria-current="page"], [aria-current="true"], [aria-pressed="true"], :has(> input:checked))'
const PENDING = ":scope > :has(> [data-seg-pending])"

/** Onde a pílula de cada <nav> estava ao sair da tela: abas que trocam de rota continuam o deslize na tela nova. */
const left = new Map<string, { box: Box; at: number }>()

const frame = (b: Box, extra?: Keyframe): Keyframe => ({ transform: `translate(${b.x}px, ${b.y}px)`, width: `${b.w}px`, height: `${b.h}px`, ...extra })

/** No meio do caminho a ponta da frente já quase chegou e a de trás ainda está saindo: a pílula estica. */
function stretched(a: Box, b: Box): Box {
  const span = (p0: number, s0: number, p1: number, s1: number) => {
    const forward = p1 + s1 / 2 >= p0 + s0 / 2
    const start = p0 + (p1 - p0) * (forward ? 0.45 : 0.92)
    const end = p0 + s0 + (p1 + s1 - p0 - s0) * (forward ? 0.92 : 0.45)
    return [start, end - start]
  }
  const [x, w] = span(a.x, a.w, b.x, b.w)
  const [y, h] = span(a.y, a.h, b.y, b.h)
  return { x, y, w, h }
}

/** Liga a pílula (primeiro filho) ao item ativo de `track`; devolve a limpeza. */
function follow(track: HTMLElement, pill: HTMLElement, memory?: string) {
  let at: Box | null = null
  let anim: Animation | undefined

  /** Posição desenhada agora, no meio de um deslize inclusive. */
  const drawn = (): Box => {
    const t = track.getBoundingClientRect()
    const p = pill.getBoundingClientRect()
    return { x: p.left - t.left - track.clientLeft + track.scrollLeft, y: p.top - t.top - track.clientTop + track.scrollTop, w: p.width, h: p.height }
  }

  const move = (glide: boolean, from?: Box) => {
    // o item clicado (navegação em andamento) vence o ativo
    const el = track.querySelector<HTMLElement>(PENDING) ?? track.querySelector<HTMLElement>(ACTIVE)
    if (!el || !el.offsetWidth) {
      at = null
      track.removeAttribute("data-glide")
      return
    }
    const to = { x: el.offsetLeft, y: el.offsetTop, w: el.offsetWidth, h: el.offsetHeight }
    if (at && !from && at.x === to.x && at.y === to.y && at.w === to.w && at.h === to.h) return
    const start = from ?? (at ? drawn() : null)
    at = to
    anim?.cancel()
    Object.assign(pill.style, frame(to))
    track.setAttribute("data-glide", "")
    const smooth = glide && !!start && !matchMedia("(prefers-reduced-motion: reduce)").matches
    if (smooth) {
      anim = pill.animate(
        [frame(start, { easing: "cubic-bezier(.3,0,.6,1)" }), frame(stretched(start, to), { offset: 0.36, easing: "cubic-bezier(.16,1,.3,1)" }), frame(to)],
        { duration: DURATION },
      )
    }
    // trilho que rola de lado: traz o item escolhido inteiro para dentro
    if (track.scrollWidth > track.clientWidth) track.scrollTo({ left: to.x - (track.clientWidth - to.w) / 2, behavior: smooth ? "smooth" : "instant" })
  }

  const before = memory ? left.get(memory) : undefined
  move(true, before && Date.now() - before.at < 5000 ? before.box : undefined)

  const attrs = new MutationObserver(() => move(true))
  attrs.observe(track, { subtree: true, childList: true, attributes: true, attributeFilter: ["aria-current", "aria-pressed"] })
  const onChange = () => move(true)
  track.addEventListener("change", onChange)
  // largura do trilho ou das letras mudou: acompanha sem deslizar
  const size = new ResizeObserver(() => move(false))
  size.observe(track)
  for (const c of track.children) if (c !== pill) size.observe(c)

  return () => {
    if (memory && at) left.set(memory, { box: drawn(), at: Date.now() })
    anim?.cancel()
    attrs.disconnect()
    size.disconnect()
    track.removeEventListener("change", onChange)
  }
}

type SegProps = React.HTMLAttributes<HTMLElement> & {
  as?: "div" | "nav" | "fieldset"
  /** Classe do trilho; a pílula vira `<base>-pill` */
  base?: "seg" | "nav-slide"
}

/**
 * Trilho com a pílula que desliza até o item ativo: o filho direto com `aria-current`, `aria-pressed` ou um rádio
 * marcado. `<nav>` lembra a posição entre telas pelo `aria-label`.
 */
export function Seg({ as: Tag = "div", base = "seg", className, children, ...props }: SegProps) {
  const track = useRef<HTMLElement>(null)
  const pill = useRef<HTMLSpanElement>(null)
  const memory = Tag === "nav" ? props["aria-label"] : undefined
  useLayoutEffect(() => (track.current && pill.current ? follow(track.current, pill.current, memory) : undefined), [memory])
  return (
    <Tag ref={track as React.Ref<never>} className={cn(base, className)} {...props}>
      <span ref={pill} aria-hidden className={`${base}-pill`} />
      {children}
    </Tag>
  )
}

/** Marca o item clicado enquanto a navegação não termina: a pílula já desliza até ele. */
const Pending = () => (useLinkStatus().pending ? <span hidden data-seg-pending /> : null)

/** Item de um `<Seg>` que navega (abas e períodos na URL). */
export function SegLink({ children, ...props }: React.ComponentProps<typeof Link>) {
  return (
    <Link {...props}>
      {children}
      <Pending />
    </Link>
  )
}

/** Segmentado de formulário, na largura do campo. */
export function Segmented<T extends string>({ value, options, onChange, label }: { value: T; options: { value: T; label: string }[]; onChange: (v: T) => void; label: string }) {
  return (
    <Seg className="flex!" role="group" aria-label={label}>
      {options.map((o) => (
        <button key={o.value} type="button" aria-pressed={value === o.value} onClick={() => onChange(o.value)} className="flex-1 justify-center px-1! whitespace-nowrap">
          {o.label}
        </button>
      ))}
    </Seg>
  )
}
