"use client"

import { Tip } from "@/components/ui/tooltip"
import { CalendarDays } from "@/components/icons"
import { useEffect, useRef, useState } from "react"
import { fieldClass } from "@/components/bits"
import { Calendar } from "@/components/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { dateBR, isoFromBR, maskDateBR } from "@/lib/format"
import { cn } from "@/lib/utils"

// Campo de data sempre em dd/mm/aaaa. O <input type="date"> do navegador segue o idioma do navegador (em inglês,
// mm/dd/yyyy) e a página não consegue mudar isso; aqui se digita com máscara e o botão abre o calendário do fluxo.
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
  const [text, setText] = useState(iso ? dateBR(iso) : "")
  // Valor trocado por fora (ex.: o formulário recalculou a data): o texto acompanha, a não ser que já diga a mesma data
  const [seen, setSeen] = useState(iso)
  if (iso !== seen) {
    setSeen(iso)
    if (isoFromBR(text) !== iso) setText(iso ? dateBR(iso) : "")
  }
  const field = useRef<HTMLInputElement>(null)
  const popup = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState(false)

  useEffect(() => {
    const d = isoFromBR(text)
    const msg = !text ? "" : !d ? "Use o formato dd/mm/aaaa" : min && d < min ? `A data deve ser a partir de ${dateBR(min)}` : max && d > max ? `A data deve ser até ${dateBR(max)}` : ""
    field.current?.setCustomValidity(msg)
  }, [text, min, max])

  const commit = (next: string) => {
    setInner(next)
    onValueChange?.(next)
  }

  return (
    <span className="relative block">
      <input
        ref={field}
        id={id}
        inputMode="numeric"
        autoComplete="off"
        placeholder="dd/mm/aaaa"
        maxLength={10}
        value={text}
        required={required}
        disabled={disabled}
        aria-label={ariaLabel}
        onChange={(e) => {
          const t = maskDateBR(e.target.value)
          setText(t)
          const d = isoFromBR(t)
          if (d) commit(d)
          else if (!t) commit("")
        }}
        className={cn(fieldClass, "pr-9 tabular-nums", className)}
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
              commit(d)
              setText(d ? dateBR(d) : "")
              setOpen(false)
            }}
          />
        </PopoverContent>
      </Popover>
      {name && <input type="hidden" name={name} value={iso} />}
    </span>
  )
}
