import { SkCardHead, SkChart, SkInvestHeader, SkLine, SkPage, SkTabs } from "@/components/skeletons"
import { Card } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { cn } from "@/lib/utils"

// as mesmas colunas da tabela de pagamentos (page.tsx)
const COLS = "grid grid-cols-[92px_minmax(200px,2fr)_120px_minmax(150px,1.2fr)_minmax(110px,1fr)_40px] items-center gap-3 px-5"

export default function Loading() {
  return (
    <SkPage>
      <SkInvestHeader active={2} />

      {/* faixa de resumo de vidro */}
      <section className="glass grid grid-cols-2 overflow-hidden rounded-[22px] sm:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="grid content-start gap-2 px-4 py-4 shadow-[-1px_0_0_var(--glass-b),0_-1px_0_var(--glass-b)] sm:gap-2.5 sm:px-5 sm:py-[18px]">
            <span className="flex items-center gap-2.5">
              <Skeleton className="size-7 shrink-0 rounded-[9px] sm:size-[34px] sm:rounded-[10px]" />
              <SkLine className="h-3 w-20" />
            </span>
            <SkLine className="h-6 w-28 sm:h-7 sm:w-32" />
            <SkLine className="h-4 w-36" />
          </div>
        ))}
      </section>

      <div className="grid items-stretch gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <Card className="gap-4 p-[22px]">
          <SkCardHead title="w-44" description="w-64" />
          <SkChart className="h-[240px]" legend />
        </Card>
        <Card className="gap-3 p-[22px]">
          <SkCardHead title="w-24" description="w-48" />
          <div className="grid content-start">
            {Array.from({ length: 6 }, (_, i) => (
              <div key={i} className="flex min-h-11 items-center gap-3 border-t py-1.5 first:border-0">
                <Skeleton className="size-[30px] shrink-0 rounded-[10px]" />
                <SkLine className="w-20 shrink-0" />
                <Skeleton className="h-1.5 min-w-12 flex-1 rounded-full" />
                <SkLine className="w-24 shrink-0" />
              </div>
            ))}
          </div>
        </Card>
      </div>

      <Card className="gap-0 py-0">
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 pt-5 pb-3">
          <SkCardHead title="w-28" description="w-64" />
          <SkTabs items={["w-16", "w-11", "w-24", "w-12", "w-14"]} className="rounded-xl" />
        </div>
        {/* Celular: lista empilhada */}
        <div className="md:hidden">
          <div className="flex min-h-12 items-center gap-2.5 border-t px-4 py-2">
            <SkLine className="w-24" />
            <Skeleton className="h-[22px] w-8 rounded-[7px]" />
          </div>
          {Array.from({ length: 5 }, (_, i) => (
            <div key={i} className="flex min-h-16 items-center gap-3 border-t border-border/60 px-4 py-2.5">
              <Skeleton className="size-8 shrink-0 rounded-[10px]" />
              <div className="grid min-w-0 flex-1 gap-1.5">
                <span className="flex justify-between gap-2"><SkLine className="w-16" /><SkLine className="w-20" /></span>
                <span className="flex justify-between gap-2"><Skeleton className="h-[22px] w-28 rounded-[7px]" /><SkLine className="h-3 w-24" /></span>
              </div>
            </div>
          ))}
        </div>
        <div className="overflow-hidden max-md:hidden">
          <div className="min-w-[760px]">
            <div className={cn(COLS, "h-9 border-y bg-foreground/[0.03]")}>
              <SkLine className="h-3 w-20" />
            </div>
            <div className="flex min-h-12 items-center gap-2.5 border-t px-5 py-2">
              <SkLine className="w-24" />
              <Skeleton className="h-[22px] w-8 rounded-[7px]" />
            </div>
            {Array.from({ length: 5 }, (_, i) => (
              <div key={i} className={cn(COLS, "min-h-14 border-t border-border/60 py-2")}>
                <div className="grid">
                  <SkLine className="w-14" />
                  <SkLine className="h-4 w-10" />
                </div>
                <div className="flex min-w-0 items-center gap-2.5">
                  <Skeleton className="size-8 shrink-0 rounded-[10px]" />
                  <div className="grid min-w-0 flex-1">
                    <SkLine className="w-16" />
                    <SkLine className="h-4 w-32" />
                  </div>
                </div>
                <Skeleton className="h-[22px] w-20 rounded-[7px]" />
                <SkLine className="h-4 w-28 justify-self-end" />
                <SkLine className="w-20 justify-self-end" />
                <span />
              </div>
            ))}
          </div>
        </div>
      </Card>
    </SkPage>
  )
}
