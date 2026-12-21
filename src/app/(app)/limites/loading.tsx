import { SkLine, SkPage, SkTitle } from "@/components/skeletons"
import { Card } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"

const NAMES = ["w-28", "w-36", "w-24", "w-32", "w-28", "w-24"]

export default function Loading() {
  return (
    <SkPage className="grid gap-5">
      <SkTitle title="w-56" description="w-[26rem]" wrap actions={["w-32"]} />

      <section className="glass grid grid-cols-2 overflow-hidden rounded-[22px] sm:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="grid content-start gap-2 px-4 py-4 shadow-[-1px_0_0_var(--glass-b),0_-1px_0_var(--glass-b)] sm:gap-2.5 sm:px-5 sm:py-[18px]">
            <span className="flex items-center gap-2.5">
              <Skeleton className="size-7 shrink-0 rounded-[9px] sm:size-[34px] sm:rounded-[10px]" />
              <SkLine className="h-3 w-20" />
            </span>
            {i < 3 ? <SkLine className="h-6 w-28 sm:h-7 sm:w-32" /> : <span className="flex gap-1.5"><Skeleton className="h-[22px] w-24 rounded-[7px]" /><Skeleton className="h-[22px] w-12 rounded-[7px]" /></span>}
            {i < 3 && <SkLine className="h-3 w-24" />}
          </div>
        ))}
        <div className="col-span-full px-4 pt-1 pb-5 sm:px-5">
          <Skeleton className="h-2 rounded-full" />
        </div>
      </section>

      <Card className="gap-0 pb-0">
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 pb-4">
          <span className="flex items-center gap-3">
            <Skeleton className="size-9 rounded-[11px]" />
            <span className="grid gap-1.5"><SkLine className="w-28" /><SkLine className="h-3 w-48" /></span>
          </span>
          <SkLine className="h-4 w-80 max-sm:hidden" />
        </div>
        {/* Celular: lista */}
        <div className="border-t md:hidden">
          {NAMES.map((w, i) => (
            <div key={i} className="grid gap-2 border-b px-4 py-3 last:border-0">
              <span className="flex items-center gap-3">
                <Skeleton className="size-8 shrink-0 rounded-[10px]" />
                <span className="min-w-0 flex-1"><SkLine className={w} /></span>
                <Skeleton className="h-[22px] w-12 rounded-[7px]" />
              </span>
              <Skeleton className="h-1.5 rounded-full" />
              <span className="flex justify-between gap-2">
                <SkLine className="h-4 w-36" />
                <SkLine className="h-4 w-24" />
              </span>
            </div>
          ))}
        </div>
        {/* Desktop: tabela */}
        <div className="border-t max-md:hidden">
          <div className="flex h-9 items-center border-b bg-foreground/[0.03] px-5">
            <SkLine className="h-3 w-20" />
          </div>
          {NAMES.map((w, i) => (
            <div key={i} className="flex h-[57px] items-center gap-3 border-b px-5 last:border-0">
              <Skeleton className="size-8 shrink-0 rounded-[10px]" />
              <div className="min-w-0 flex-1"><SkLine className={w} /></div>
              <Skeleton className="h-1.5 w-40 rounded-full" />
              <Skeleton className="h-[22px] w-12 rounded-[7px]" />
              <SkLine className="ml-6 w-64" />
              <Skeleton className="size-7 rounded-md" />
              <Skeleton className="size-7 rounded-md" />
            </div>
          ))}
        </div>
      </Card>
    </SkPage>
  )
}
