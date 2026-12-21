import { SkButton, SkChart, SkLine, SkPage, SkTabs } from "@/components/skeletons"
import { Card } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"

// Cabeçalho de card do Grafite (CardHead): ícone 36px + título + descrição, e a ação à direita quando há
const SkHead = ({ title, description, action }: { title: string; description: string; action?: string }) => (
  <div className="flex flex-wrap items-center justify-between gap-3">
    <span className="flex items-center gap-3">
      <Skeleton className="size-9 shrink-0 rounded-[11px]" />
      <span className="grid gap-1.5">
        <SkLine className={title} />
        <SkLine className={`h-3 ${description}`} />
      </span>
    </span>
    {action && <Skeleton className={`h-8 rounded-lg ${action}`} />}
  </div>
)

export default function Loading() {
  return (
    <SkPage>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-3.5">
          <Skeleton className="size-[52px] shrink-0 rounded-[10px]" />
          <div className="grid min-w-0 gap-1">
            <SkLine className="h-8 w-56 md:h-9" />
            <div className="flex gap-1.5">
              {["w-24", "w-16", "w-14"].map((w, i) => (
                <Skeleton key={i} className={`h-[22px] rounded-[7px] ${w}`} />
              ))}
            </div>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <div className="grid justify-items-end">
            <SkLine className="h-9 w-36 sm:h-10 sm:w-40" />
            <SkLine className="h-4 w-40" />
          </div>
          <SkButton className="w-36" />
          <SkButton className="w-20" />
          <SkButton className="w-36" />
        </div>
      </div>

      {/* faixa de resumo de vidro (Posição): 1 + 2×2 no celular, 3 colunas no sm, 5 no xl */}
      <section className="glass grid grid-cols-2 overflow-hidden rounded-[22px] sm:grid-cols-3 xl:grid-cols-5">
        {Array.from({ length: 5 }, (_, i) => (
          <div key={i} className={`grid content-start gap-2 px-4 py-4 shadow-[-1px_0_0_var(--glass-b),0_-1px_0_var(--glass-b)] sm:gap-2.5 sm:px-5 sm:py-[18px]${i === 0 ? " max-sm:col-span-2" : ""}`}>
            <span className="flex items-center gap-2.5">
              <Skeleton className="size-7 shrink-0 rounded-[9px] sm:size-[34px] sm:rounded-[10px]" />
              <SkLine className="h-3 w-20" />
            </span>
            <SkLine className="h-6 w-28 sm:h-7 sm:w-32" />
            <SkLine className="h-4 w-24" />
          </div>
        ))}
      </section>

      <div className="grid items-stretch gap-4 lg:grid-cols-[minmax(0,1.8fr)_minmax(0,1fr)]">
        <section className="hero rim grid content-start gap-4 rounded-[26px] p-[22px]">
          <SkHead title="w-24" description="w-80" />
          <div className="grid gap-4">
            <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
              <SkTabs items={["flex-1 md:w-28 md:flex-none", "flex-1 md:w-28 md:flex-none"]} item="h-9 md:h-8" className="w-full md:order-last md:w-auto" />
              <div className="flex flex-wrap gap-1.5">
                {["w-36", "w-28", "w-28", "w-24", "w-32", "w-28"].map((w, i) => (
                  <Skeleton key={i} className={`h-9 shrink-0 rounded-full md:h-8 ${w}`} />
                ))}
              </div>
            </div>
            <SkChart className="h-[240px]" />
          </div>
        </section>
        <Card className="gap-4 p-[22px]">
          <SkHead title="w-24" description="w-56" />
          <div className="grid gap-2.5">
            <Skeleton className="h-2.5 rounded-full" />
            <SkLine className="h-4 w-44" />
          </div>
          <div className="grid">
            {Array.from({ length: 5 }, (_, i) => (
              <div key={i} className="flex items-center justify-between gap-3 border-t py-2.5 first:border-0">
                <SkLine className="w-32" />
                <SkLine className="w-24" />
              </div>
            ))}
          </div>
        </Card>
      </div>

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.8fr)_minmax(0,1fr)]">
        <Card className="gap-0 py-0">
          <div className="px-[22px] pt-[22px] pb-4">
            <SkHead title="w-36" description="w-64" />
          </div>
          <div className="flex h-9 items-center border-y bg-foreground/[0.03] px-[22px]">
            <SkLine className="h-3 w-12" />
          </div>
          {Array.from({ length: 4 }, (_, i) => (
            <div key={i} className="flex min-h-12 items-center gap-3 border-t border-border/60 px-[22px] py-2">
              <SkLine className="w-20" />
              <Skeleton className="h-[22px] w-16 rounded-[7px]" />
              <SkLine className="ml-auto w-24" />
            </div>
          ))}
        </Card>
        <Card className="gap-3 p-[22px]">
          <SkHead title="w-24" description="w-32" action="w-16" />
          <div className="grid">
            {Array.from({ length: 4 }, (_, i) => (
              <div key={i} className="flex min-h-11 items-center gap-2.5 border-t py-1.5 first:border-0">
                <SkLine className="w-[84px]" />
                <Skeleton className="h-[22px] w-20 rounded-[7px]" />
                <SkLine className="ml-auto w-20" />
              </div>
            ))}
          </div>
        </Card>
      </div>
    </SkPage>
  )
}
