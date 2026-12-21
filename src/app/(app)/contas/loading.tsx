import { SkButton, SkLine, SkPage, SkTabs, SkTitle } from "@/components/skeletons"
import { Card } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"

// Cabeçalho de card do Grafite (CardHead): ícone 36px + título, e algo à direita
const SkHead = ({ title, right }: { title: string; right?: React.ReactNode }) => (
  <div className="flex flex-wrap items-center justify-between gap-3 px-5 pb-4">
    <span className="flex items-center gap-3">
      <Skeleton className="size-9 shrink-0 rounded-[11px]" />
      <SkLine className={title} />
    </span>
    {right}
  </div>
)

export default function Loading() {
  return (
    <SkPage className="grid gap-5">
      <SkTitle title="w-28" description="w-[30rem]" wrap actions={["w-32", "w-40"]} />

      {/* faixa de resumo do Grafite (2×2 no celular) */}
      <section className="glass grid grid-cols-2 overflow-hidden rounded-[22px] sm:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="grid content-start gap-2 px-4 py-4 shadow-[-1px_0_0_var(--glass-b),0_-1px_0_var(--glass-b)] sm:gap-2.5 sm:px-5 sm:py-[18px]">
            <span className="flex items-center gap-2 sm:gap-2.5">
              <Skeleton className="size-7 shrink-0 rounded-[9px] sm:size-[34px] sm:rounded-[10px]" />
              <SkLine className="h-3 w-20" />
            </span>
            <SkLine className="h-6 w-28 sm:h-7 sm:w-32" />
            <SkLine className="h-4 w-32" />
          </div>
        ))}
      </section>

      <Card className="flex-row flex-wrap items-center gap-4 px-5 py-4">
        <Skeleton className="size-10 shrink-0 rounded-[13px]" />
        <div className="grid min-w-56 flex-1">
          <SkLine className="w-80" />
          <SkLine className="w-96" />
        </div>
        <SkButton className="w-32" />
      </Card>

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
        <div className="grid min-w-0 gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <SkLine className="h-3 w-20" />
            <SkTabs items={["w-14", "w-14", "w-14"]} className="rounded-xl" />
          </div>
          {[3, 2].map((n, g) => (
            <Card key={g} className="gap-0 pb-0">
              <SkHead title="w-40" right={<SkLine className="w-24" />} />
              <div className="border-t">
                {Array.from({ length: n }, (_, i) => (
                  <div key={i} className="flex min-h-14 items-center gap-3 border-b px-5 py-2.5 last:border-0">
                    <Skeleton className="size-9 shrink-0 rounded-[10px]" />
                    <div className="grid min-w-0 flex-1">
                      <SkLine className="w-36" />
                      <SkLine className="h-4 w-44" />
                    </div>
                    <SkLine className="w-24" />
                    <Skeleton className="size-10 shrink-0 rounded-lg md:size-8" />
                  </div>
                ))}
              </div>
            </Card>
          ))}
        </div>

        <div className="grid min-w-0 gap-4">
          <Card className="gap-0 pb-0">
            <SkHead title="w-24" right={<Skeleton className="size-10 rounded-lg md:size-8" />} />
            <div className="border-t">
              {Array.from({ length: 2 }, (_, i) => (
                <div key={i} className="flex min-h-16 items-center gap-3 border-b px-5 py-3 last:border-0">
                  <Skeleton className="size-9 shrink-0 rounded-[10px]" />
                  <div className="grid min-w-0 flex-1 gap-0.5">
                    <span className="flex items-center gap-2">
                      <SkLine className="w-28" />
                      <Skeleton className="h-[22px] w-12 rounded-[7px]" />
                    </span>
                    <SkLine className="h-4 w-44" />
                  </div>
                  <Skeleton className="size-4 rounded" />
                </div>
              ))}
            </div>
          </Card>
          <Card className="gap-0 pb-0">
            <SkHead title="w-52" />
            <div className="border-t">
              {Array.from({ length: 5 }, (_, i) => (
                <div key={i} className="flex items-center gap-3 border-b px-5 py-2.5 last:border-0">
                  <Skeleton className="size-2 shrink-0 rounded-full" />
                  <span className="flex flex-1 items-center gap-2">
                    <SkLine className="w-28" />
                    <Skeleton className="h-[22px] w-20 rounded-[7px]" />
                  </span>
                  <Skeleton className="h-[22px] w-10 rounded-[7px]" />
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </SkPage>
  )
}
