"use client"

import { usePathname } from "next/navigation"
import { useCardAccounts } from "@/components/card-accounts"
import { SkChart, SkLine, SkPage, SkTitle, SkTxRow } from "@/components/skeletons"
import { Card } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { cn } from "@/lib/utils"

// Cabeçalho de card do Grafite (CardHead): ícone 36px + título + descrição
const SkHead = ({ title, description }: { title: string; description?: string }) => (
  <span className="flex items-center gap-3">
    <Skeleton className="size-9 shrink-0 rounded-[11px]" />
    <span className="grid gap-1.5">
      <SkLine className={title} />
      {description && <SkLine className={`h-3 ${description}`} />}
    </span>
  </span>
)

export default function Loading() {
  // cartão de crédito: o cartão ao lado de uma faixa de 3 células (como a página)
  const card = useCardAccounts().includes(Number(usePathname().split("/")[2]))
  return (
    <SkPage className="grid gap-5">
      <SkTitle title="w-48" description="w-28" actions={["w-36", "w-20"]} />

      {/* faixa de resumo (conta comum: saldo + 3 do mês, 2×2 no celular; cartão: o cartão + 3 do mês) */}
      <section className={cn("grid gap-3 lg:gap-4", card && "lg:grid-cols-[minmax(0,4fr)_minmax(0,9fr)]")}>
        {card && <Skeleton className="min-h-40 rounded-2xl" />}
        <div className={cn("glass grid grid-cols-2 overflow-hidden rounded-[22px]", card ? "sm:grid-cols-3" : "sm:grid-cols-4")}>
          {Array.from({ length: card ? 3 : 4 }, (_, i) => (
            <div key={i} className={cn("grid content-start gap-2 px-4 py-4 shadow-[-1px_0_0_var(--glass-b),0_-1px_0_var(--glass-b)] sm:gap-2.5 sm:px-5 sm:py-[18px]", card && i === 2 && "max-sm:col-span-2")}>
              <span className="flex items-center gap-2.5">
                <Skeleton className="size-7 shrink-0 rounded-[9px] sm:size-[34px] sm:rounded-[10px]" />
                <SkLine className="h-3 w-24" />
              </span>
              <SkLine className="h-6 w-28 sm:h-7 sm:w-32" />
              <SkLine className="h-4 w-24" />
            </div>
          ))}
        </div>
      </section>

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
        <Card className="gap-4 p-5">
          <SkHead title="w-36" description="w-24" />
          <SkChart />
        </Card>
        <Card className="gap-4 p-5">
          <SkHead title="w-20" />
          <div className="grid gap-2.5">
            {Array.from({ length: card ? 8 : 4 }, (_, i) => (
              <div key={i} className="flex justify-between gap-4 border-b pb-2.5 last:border-0 last:pb-0">
                <SkLine className="w-24" />
                <SkLine className="w-28" />
              </div>
            ))}
          </div>
        </Card>
      </div>

      <section className="grid gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <SkHead title="w-48" description="w-40" />
          <div className="flex items-center gap-2 max-sm:w-full">
            <Skeleton className="h-10 flex-1 rounded-xl sm:w-56 sm:flex-none" />
            <Skeleton className="h-10 w-36 rounded-lg md:h-9" />
          </div>
        </div>
        <Card className="gap-0 py-0">
          {[3, 3].map((n, d) => (
            <div key={d} className="border-t first:border-t-0">
              <div className="flex h-8 items-center justify-between bg-foreground/[0.025] px-5 md:px-6">
                <SkLine className="h-3 w-24" />
                <SkLine className="h-3 w-16" />
              </div>
              {Array.from({ length: n }, (_, i) => (
                <SkTxRow key={i} w={["w-40", "w-32", "w-44"][i]} />
              ))}
            </div>
          ))}
        </Card>
      </section>
    </SkPage>
  )
}
