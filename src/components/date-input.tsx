"use client"

import { Tip } from "@/components/ui/tooltip"
import { CalendarDays } from "@/components/icons"
import { useEffect, useLayoutEffect, useRef, useState } from "react"
import { fieldClass } from "@/components/bits"
import { Calendar } from "@/components/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { editDate, isBlank, partsIso, partsOf, partsText, pasteDate, segAt, segRange, settleDate, type DateEdit } from "@/lib/date-edit"
import { dateBR } from "@/lib/format"
import { cn } from "@/lib/utils"

// Campo de data sempre em dd/mm/aaaa. O <input type="date"> do navegador segue o idioma do navegador (em inglês,
// mm/dd/yyyy) e a página não consegue mudar isso; aqui dia, mês e ano são partes separadas: clicar ou usar as
// setas seleciona uma e digitar troca só ela (lib/date-edit.ts). O botão abre o calendário do fluxo.
// O valor que vai para o formulário (input oculto com `name`) e para `onValueChange` continua aaaa-mm-dd.

type Props = {
  name?: string
  /** aaaa-mm-dd */
  value?: string
  defaultValue?: string
  onValueChange?: (iso: string) => void
  min?: string
  max?: string
  required?: boolean
  disabled?: boolean
  id?: string
  className?: string
  "aria-label"?: string
}

export function DateInput({ name, value, defaultValue, onValueChange, min, max, required, disabled, id, className, "aria-label": ariaLabel }: Props) {
  const [inner, setInner] = useState(defaultValue ?? "")
  const iso = value !== undefined ? value : inner
  const [edit, setEdit] = useState<DateEdit>(() => ({ parts: partsOf(iso), seg: 0, typing: false }))
  const [focused, setFocused] = useState(false)
  // Valor trocado por fora (ex.: o formulário recalculou a data): as partes acompanham
  const [seen, setSeen] = useState(iso)
  if (iso !== seen) {
    setSeen(iso)
    if ((partsIso(edit.parts) ?? "") !== iso) setEdit({ ...edit, parts: partsOf(iso), typing: false })
  }
  const field = useRef<HTMLInputElement>(null)
  const popup = useRef<HTMLDivElement>(null)
  /** Seleção logo antes de cada edição: diz qual parte a tecla trocou. */
  const before = useRef<[number, number]>([0, 0])
  /** Clique em andamento: o cursor só vale depois de solto, então ninguém mexe na seleção até lá. */
  const pressing = useRef(false)
  const [open, setOpen] = useState(false)
  const blank = isBlank(edit.parts)
  const text = blank && !focused ? "" : partsText(edit.parts)

  useEffect(() => {
    const el = field.current
    const note = () => (before.current = [el?.selectionStart ?? 0, el?.selectionEnd ?? 0])
    el?.addEventListener("beforeinput", note)
    return () => el?.removeEventListener("beforeinput", note)
  }, [])

  // A parte em edição fica sempre selecionada, inclusive quando a tecla não muda nada
  useLayoutEffect(() => {
    if (focused && !pressing.current && document.activeElement === field.current) field.current?.setSelectionRange(...segRange(edit.parts, edit.seg))
  }, [edit, focused])

  useEffect(() => {
    const d = partsIso(edit.parts)
    const msg = blank ? (required ? "Informe a data" : "") : !d ? "Complete a data com dia, mês e ano" : min && d < min ? `A data deve ser a partir de ${dateBR(min)}` : max && d > max ? `A data deve ser até ${dateBR(max)}` : ""
    field.current?.setCustomValidity(msg)
  }, [edit, blank, required, min, max])

  const commit = (next: string) => {
    if (next === iso) return
    setInner(next)
    onValueChange?.(next)
  }
  /** Aplica a edição; o valor só sai quando a parte está pronta e a data existe (ou quando tudo foi apagado). */
  const apply = (next: DateEdit) => {
    setEdit(next)
    if (next.typing) return
    const d = partsIso(next.parts)
    if (d || isBlank(next.parts)) commit(d ?? "")
  }
  const goTo = (seg: number) => apply({ ...edit, seg: Math.min(2, Math.max(0, seg)), typing: false })
  const settle = () => apply({ parts: settleDate(edit.parts, iso), seg: edit.seg, typing: false })

  return (
    <span className="relative block">
      <input
        ref={field}
        id={id}
        inputMode="numeric"
        autoComplete="off"
        placeholder="dd/mm/aaaa"
        value={text}
        required={required}
        disabled={disabled}
        aria-label={ariaLabel}
        onFocus={() => {
          setFocused(true)
          setEdit((e) => ({ ...e, seg: 0, typing: false }))
        }}
        onPointerDown={() => (pressing.current = true)}
        onPointerCancel={() => (pressing.current = false)}
        onClick={(e) => {
          pressing.current = false
          const { selectionStart: a, selectionEnd: b } = e.currentTarget
          if (a !== null && a === b) goTo(segAt(edit.parts, a))
        }}
        onBlur={() => {
          pressing.current = false
          setFocused(false)
          settle()
        }}
        onSelect={(e) => {
          // cursor solto pelo teclado (Home/End): seleciona a parte inteira em que ele caiu
          const { selectionStart: a, selectionEnd: b } = e.currentTarget
          if (focused && !pressing.current && a !== null && a === b) goTo(segAt(edit.parts, a))
        }}
        onKeyDown={(e) => {
          pressing.current = false
          if (e.key === "Enter") settle()
          if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey || (e.key !== "ArrowLeft" && e.key !== "ArrowRight")) return
          e.preventDefault()
          goTo(edit.seg + (e.key === "ArrowLeft" ? -1 : 1))
        }}
        onPaste={(e) => {
          e.preventDefault()
          const d = pasteDate(e.clipboardData.getData("text"))
          if (d) apply({ parts: partsOf(d), seg: 2, typing: false })
        }}
        onChange={(e) => {
          const [from, to] = before.current
          const typed = e.target.value
          apply(editDate(edit, from, to, typed.slice(from, Math.max(from, typed.length - (text.length - to)))))
        }}
        className={cn(fieldClass, "pr-9 tabular-nums", blank && "text-muted-foreground", className)}
      />
      <Popover open={open} onOpenChange={setOpen}>
        <Tip label="Abrir calendário">
          <PopoverTrigger
            disabled={disabled}
            aria-label="Abrir calendário"
            className="absolute inset-y-0 right-0 grid w-9 place-items-center rounded-r-lg text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:text-primary disabled:pointer-events-none data-popup-open:text-primary"
          >
            <CalendarDays className="size-4" />
          </PopoverTrigger>
        </Tip>
        <PopoverContent ref={popup} align="end" className="w-auto p-2" aria-label="Calendário" initialFocus={() => popup.current?.querySelector<HTMLElement>('[data-day][tabindex="0"]') ?? true}>
          <Calendar
            value={iso}
            min={min}
            max={max}
            clearable={!required}
            onPick={(d) => {
              apply({ parts: partsOf(d), seg: 0, typing: false })
              setOpen(false)
            }}
          />
        </PopoverContent>
      </Popover>
      {name && <input type="hidden" name={name} value={iso} />}
    </span>
  )
}
