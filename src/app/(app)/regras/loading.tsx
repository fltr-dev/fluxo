import { SkLine, SkPage, SkTitle } from "@/components/skeletons"
import { Card } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"

const PATTERNS = ["w-24", "w-32", "w-20", "w-28", "w-24", "w-36", "w-20"]

export default function Loading() {
  return (
    <SkPage className="grid gap-5">
      <SkTitle title="w-72" description="w-[28rem]" wrap actions={["w-40", "w-32"]} />

      <Card className="gap-2.5 px-5 py-4">
        <SkLine className="h-3 w-56" />
        <div className="flex flex-wrap items-center gap-2">
          {["w-28", "w-44", "w-40", "w-32"].map((w, i) => (
            <Skeleton key={i} className={`h-[22px] rounded-[7px] ${w}`} />
          ))}
        </div>
      </Card>

      <Card className="gap-0 pb-0">
        <div className="flex items-center gap-3 px-5 pb-4">
          <Skeleton className="size-9 rounded-[11px]" />
          <span className="grid gap-1.5"><SkLine className="w-28" /><SkLine className="h-3 w-64" /></span>
        </div>
        {/* Celular: lista */}
        <div className="border-t md:hidden">
          {PATTERNS.map((w, i) => (
            <div key={i} className="flex items-center gap-3 border-b px-4 py-3 last:border-0">
              <div className="flex min-w-0 flex-1 items-start gap-3">
                <Skeleton className="size-8 shrink-0 rounded-[10px]" />
                <span className="grid min-w-0 gap-1">
                  <span className="flex items-center gap-1.5"><SkLine className="w-28" /><Skeleton className={`h-6 rounded-md ${w}`} /></span>
                  <SkLine className="h-4 w-36" />
                </span>
              </div>
              <Skeleton className="h-5 w-9 shrink-0 rounded-full" />
            </div>
          ))}
        </div>
        {/* Desktop: tabela */}
        <div className="border-t max-md:hidden">
          <div className="flex h-9 items-center gap-3 border-b bg-foreground/[0.03] px-5">
            <SkLine className="h-3 w-4" />
            <SkLine className="ml-6 h-3 w-20" />
          </div>
          {PATTERNS.map((w, i) => (
            <div key={i} className="flex h-[57px] items-center gap-3 border-b px-5 last:border-0">
              <SkLine className="w-6" />
              <div className="flex min-w-0 flex-1 items-center gap-1.5 pl-5">
                <SkLine className="w-28" />
                <Skeleton className={`h-6 rounded-md ${w}`} />
              </div>
              <Skeleton className="size-8 shrink-0 rounded-[10px]" />
              <SkLine className="w-44" />
              <Skeleton className="ml-6 h-5 w-9 rounded-full" />
              <Skeleton className="ml-6 size-7 rounded-md" />
              <Skeleton className="size-7 rounded-md" />
            </div>
          ))}
        </div>
      </Card>
    </SkPage>
  )
}
