import { ChartColumn } from "@/components/icons"
import { CardHead } from "@/app/(app)/investimentos/shared"
import { SkChart, SkLine, SkPage, SkTabs, SkTitle } from "@/components/skeletons"
import { Card } from "@/components/ui/card"
import { cn } from "@/lib/utils"
import { Skeleton } from "@/components/ui/skeleton"

// Aba padrão (Comparativos)
export default function Loading() {
  return (
    <SkPage className="grid gap-5">
      <SkTitle title="w-40" description="w-[26rem]" wrap actions={["w-32"]} />
      <div className="flex flex-wrap items-center gap-2">
        <Skeleton className="h-8 w-36 rounded-lg" />
        <Skeleton className="h-8 w-24 rounded-lg" />
      </div>
      <SkTabs items={["w-36", "w-28", "w-32", "w-32"]} />

      <div className="grid gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <SkLine className="w-28" />
          <SkTabs items={["w-36", "w-36", "w-28"]} />
        </div>

        <div className="glass grid grid-cols-2 overflow-hidden rounded-[22px] sm:grid-cols-3">
          {Array.from({ length: 3 }, (_, i) => (
            <div key={i} className={cn("grid content-start gap-2.5 px-4 py-[18px] shadow-[-1px_0_0_var(--glass-b),0_-1px_0_var(--glass-b)] sm:px-5", i === 2 && "max-sm:col-span-2")}>
              <span className="flex items-center gap-2.5">
                <Skeleton className="size-[34px] rounded-[10px]" />
                <SkLine className="h-3 w-16" />
              </span>
              <SkLine className="h-7 w-36" />
              <SkLine className="h-[22px] w-32" />
            </div>
          ))}
        </div>

        <Card className="gap-4 p-[22px]">
          <CardHead icon={ChartColumn} title="Despesas por Categoria" description="Período em cor, período anterior em cinza" />
          <SkChart className="h-[260px]" legend />
        </Card>

        <Card className="gap-0 py-0">
          <div className="flex h-[42px] items-center justify-between border-b px-5">
            <SkLine className="w-20" />
            <SkLine className="w-56" />
          </div>
          {Array.from({ length: 5 }, (_, i) => (
            <div key={i} className="flex h-14 items-center justify-between gap-3 border-b px-5 last:border-0">
              <span className="flex items-center gap-3">
                <Skeleton className="size-8 rounded-[10px]" />
                <SkLine className={["w-32", "w-24", "w-28", "w-36", "w-24"][i]} />
              </span>
              <SkLine className="w-60" />
            </div>
          ))}
        </Card>
      </div>
    </SkPage>
  )
}
