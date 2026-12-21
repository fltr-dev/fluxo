import { SkChart, SkLine, SkPage, SkTitle } from "@/components/skeletons"
import { Card } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"

// Cabeçalho de card do Grafite (CardHead): ícone 36px + título + descrição
const SkHead = ({ title, description }: { title: string; description: string }) => (
  <span className="flex items-center gap-3">
    <Skeleton className="size-9 shrink-0 rounded-[11px]" />
    <span className="grid gap-1.5">
      <SkLine className={title} />
      <SkLine className={`h-3 ${description}`} />
    </span>
  </span>
)

export default function Loading() {
  return (
    <SkPage className="grid gap-5">
      <SkTitle title="w-72" description="w-[28rem]" wrap />

      {/* hero: cobertura em meses e a barra até o alvo */}
      <section className="hero rim grid gap-5 rounded-[26px] px-5 pt-6 pb-[22px] md:px-[26px]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <SkHead title="w-32" description="w-56" />
          <Skeleton className="h-7 w-48 rounded-full" />
        </div>
        <span className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
          <SkLine className="h-8 w-16 md:h-10 md:w-20" />
          <SkLine className="w-44" />
        </span>
        <div className="grid gap-2">
          <Skeleton className="h-2.5 rounded-full" />
          <div className="flex justify-between">
            <SkLine className="h-4 w-4" />
            <SkLine className="h-4 w-28" />
          </div>
        </div>
      </section>

      {/* faixa de resumo (2×2 no celular) */}
      <section className="glass grid grid-cols-2 overflow-hidden rounded-[22px] sm:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="grid content-start gap-2 px-4 py-4 shadow-[-1px_0_0_var(--glass-b),0_-1px_0_var(--glass-b)] sm:gap-2.5 sm:px-5 sm:py-[18px]">
            <span className="flex items-center gap-2.5">
              <Skeleton className="size-7 shrink-0 rounded-[9px] sm:size-[34px] sm:rounded-[10px]" />
              <SkLine className="h-3 w-20" />
            </span>
            <SkLine className="h-6 w-28 sm:h-7 sm:w-32" />
            <SkLine className="h-4 w-28" />
          </div>
        ))}
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="gap-0 pb-0">
          <div className="px-5 pb-4">
            <SkHead title="w-36" description="w-64" />
          </div>
          <div className="border-t">
            {Array.from({ length: 4 }, (_, i) => (
              <div key={i} className="flex min-h-14 items-center gap-3 border-b px-5 py-2.5 last:border-0">
                <Skeleton className="size-9 shrink-0 rounded-[10px]" />
                <div className="grid min-w-0 flex-1">
                  <SkLine className="w-32" />
                  <SkLine className="h-4 w-40" />
                </div>
                <SkLine className="w-20" />
                <Skeleton className="size-4 rounded-sm" />
              </div>
            ))}
          </div>
        </Card>
        <Card className="gap-4 p-5">
          <SkHead title="w-32" description="w-48" />
          {Array.from({ length: 2 }, (_, i) => (
            <div key={i} className="flex items-start gap-3 rounded-2xl border border-(--glass-b) p-4">
              <Skeleton className="mt-0.5 size-4 rounded-full" />
              <div className="grid flex-1 gap-2.5">
                <div className="grid">
                  <SkLine className="w-44" />
                  <SkLine className="h-4 w-64" />
                </div>
                <Skeleton className="h-9 w-52 rounded-lg" />
              </div>
            </div>
          ))}
          <Skeleton className="h-9 w-20 justify-self-end rounded-lg" />
        </Card>
      </div>

      <Card className="gap-4 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <SkHead title="w-64" description="w-80" />
          <SkLine className="h-4 w-28" />
        </div>
        <SkChart />
      </Card>
    </SkPage>
  )
}
