"use client"

import { useState } from "react"
import { IconPicker, loadIcons, type IconMap } from "@/components/icon-picker"

/** Ícone da meta (o mesmo seletor das categorias). Sem cor: no Início ele aparece neutro, como nos limites. */
export function GoalIconField({ defaultIcon, current, fallback }: { defaultIcon: string | null; current: React.ReactNode; fallback: React.ReactNode }) {
  const [icon, setIcon] = useState(defaultIcon)
  const [icons, setIcons] = useState<IconMap | null>(null)
  const Chosen = icon && icons?.[icon]
  const node = icon === defaultIcon ? current : Chosen ? <Chosen /> : icon === null ? fallback : current
  return (
    <>
      <input type="hidden" name="icon" value={icon ?? ""} />
      <IconPicker value={icon} onChange={setIcon} current={node} icons={icons} onOpen={() => loadIcons().then(setIcons)} />
    </>
  )
}
