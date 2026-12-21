import { SkLine, SkPage, SkRow, SkTabs, SkTitle } from "@/components/skeletons"
import { Card } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"

export default function Loading() {
  return (
    <SkPage className="grid gap-5">
      <SkTitle title="w-40" description="w-[30rem]" wrap actions={["w-24", "w-40"]} />

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
        <Card className="gap-0 pb-0">
          <div className="px-5 pb-4">
            <SkTabs items={["w-28", "w-28", "w-32"]} className="rounded-xl" />
          </div>
          {/* cabeçalho em overline: Categoria · No mês */}
          <div className="flex h-9 items-center justify-between border-t bg-foreground/[0.03] pr-14 pl-5">
            <SkLine className="h-3 w-20" />
            <SkLine className="h-3 w-14" />
          </div>
          {Array.from({ length: 7 }, (_, i) => (
            <div key={i} className="flex items-center gap-3 border-t py-3 pr-4 pl-5">
              <Skeleton className="size-4 shrink-0 rounded-sm opacity-60" />
              <SkRow className="min-w-0 flex-1" icon="size-8 rounded-[10px]" title={["w-28", "w-36", "w-24", "w-32"][i % 4]} sub="w-28" right="w-20" />
              <Skeleton className="size-7 shrink-0 rounded-md" />
            </div>
          ))}
          {/* A categorizar */}
          <div className="flex items-center gap-3 border-t py-3 pr-4 pl-12">
            <SkRow className="min-w-0 flex-1" icon="size-8 rounded-[10px]" title="w-28" sub="w-56" right={false} />
            <Skeleton className="h-7 w-28 shrink-0 rounded-lg" />
          </div>
        </Card>

        <Card className="gap-0 pb-0">
          <div className="flex items-center gap-3 px-5 pb-4">
            <Skeleton className="size-9 shrink-0 rounded-[11px]" />
            <span className="grid min-w-0 flex-1 gap-1.5">
              <SkLine className="w-40" />
              <SkLine className="h-3 w-full" />
              <SkLine className="h-3 w-48" />
            </span>
          </div>
          {Array.from({ length: 6 }, (_, i) => (
            <div key={i} className="grid gap-1.5 border-t px-5 py-3">
              <Skeleton className={["w-32", "w-24", "w-40", "w-28"][i % 4] + " h-[22px] rounded-[7px]"} />
              <div className="flex items-center gap-2">
                <Skeleton className="size-3.5 shrink-0 rounded-sm opacity-60" />
                <Skeleton className="h-7 flex-1 rounded-lg" />
              </div>
            </div>
          ))}
        </Card>
      </div>
    </SkPage>
  )
}
