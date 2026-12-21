import { SkLine, SkPage, SkTitle } from "@/components/skeletons"
import { Skeleton } from "@/components/ui/skeleton"

const CELL = "grid content-start gap-2 px-4 py-4 shadow-[-1px_0_0_var(--glass-b),0_-1px_0_var(--glass-b)] sm:gap-2.5 sm:px-5 sm:py-[18px]"

export default function Loading() {
  return (
    <SkPage className="grid gap-5">
      <SkTitle title="w-24" description="w-[28rem]" wrap actions={["w-28"]} />

      {/* faixa de resumo: Guardado, Aporte mensal, Próximo prazo e Situação, com a barra do total */}
      <section className="glass grid grid-cols-2 overflow-hidden rounded-[22px] sm:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className={CELL}>
            <span className="flex items-center gap-2.5">
              <Skeleton className="size-7 shrink-0 rounded-[9px] sm:size-[34px] sm:rounded-[10px]" />
              <SkLine className="h-3 w-20" />
            </span>
            {i < 3 ? <SkLine className="h-6 w-28 sm:h-7 sm:w-32" /> : <span className="flex gap-1.5"><Skeleton className="h-[22px] w-20 rounded-[7px]" /><Skeleton className="h-[22px] w-24 rounded-[7px]" /></span>}
            {i < 3 && <SkLine className="h-3 w-24" />}
          </div>
        ))}
        <div className="col-span-full px-4 pt-1 pb-5 sm:px-5">
          <Skeleton className="h-2 rounded-full" />
        </div>
      </section>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 3 }, (_, i) => (
          <div key={i} className={i === 2 ? "glass flex h-full flex-col gap-3.5 rounded-[20px] p-[18px] max-xl:hidden" : "glass flex h-full flex-col gap-3.5 rounded-[20px] p-[18px]"}>
            <div className="flex items-start gap-3">
              <Skeleton className="size-10 shrink-0 rounded-[13px]" />
              <div className="grid min-w-0 flex-1 gap-0.5">
                <SkLine className="w-32" />
                <SkLine className="h-4 w-40" />
              </div>
              <Skeleton className="h-[22px] w-16 shrink-0 rounded-[7px]" />
            </div>
            <div className="grid gap-2">
              <div className="flex items-baseline justify-between gap-2">
                <SkLine className="h-8 w-32" />
                <SkLine className="h-4 w-24" />
              </div>
              <Skeleton className="h-2 rounded-full" />
              <SkLine className="h-4 w-24" />
            </div>
            <div className="grid grid-cols-3 rounded-[14px] bg-(--glass-2)">
              {Array.from({ length: 3 }, (_, j) => (
                <div key={j} className={j > 0 ? "grid min-w-0 gap-1 px-3 py-2.5 shadow-[-1px_0_0_var(--glass-b)]" : "grid min-w-0 gap-1 px-3 py-2.5"}>
                  <SkLine className="h-3.5 w-14" />
                  <SkLine className="h-[18px] w-16" />
                </div>
              ))}
            </div>
            <div className="mt-auto flex items-center gap-2">
              <Skeleton className="h-8 w-28 rounded-lg" />
              <Skeleton className="ml-auto h-8 w-20 rounded-lg" />
            </div>
          </div>
        ))}
      </div>
    </SkPage>
  )
}
