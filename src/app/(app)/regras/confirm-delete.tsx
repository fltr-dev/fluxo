"use client"

import { useEffect, useState } from "react"
import { Trash2 } from "@/components/icons"
import { Button } from "@/components/ui/button"

/** Lixeira que pede um segundo clique (como o gesto no celular): o primeiro arma, o segundo envia; desarma sozinha em 3s. */
export function ConfirmDelete({ label }: { label: string }) {
  const [armed, setArmed] = useState(false)
  useEffect(() => {
    if (!armed) return
    const t = setTimeout(() => setArmed(false), 3000)
    return () => clearTimeout(t)
  }, [armed])
  return (
    <Button
      type="submit"
      variant="ghost"
      size="icon-sm"
      aria-label={armed ? "Clique de novo para excluir" : label}
      onClick={(e) => {
        if (armed) return
        e.preventDefault()
        setArmed(true)
      }}
      className={armed ? "bg-destructive/10 text-destructive hover:bg-destructive/15 hover:text-destructive" : "text-muted-foreground hover:text-destructive"}
    >
      <Trash2 />
    </Button>
  )
}
