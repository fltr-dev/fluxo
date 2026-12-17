import { SkButton, SkCardHeader, SkChart, SkLine, SkPage, SkRow, SkTabs, SkTxRow } from "@/components/skeletons"
import { Card, CardContent } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"

// Dashboard (espelha page.tsx). O banco serverless pode estar acordando: o esqueleto aparece na hora.
export default function Loading() {
  return (
    <SkPage>
      <div className="mb-1 flex flex-wrap items-end justify-between gap-3">
        <div className="grid gap-1">
          <SkLine className="h-8 w-40" />
          <SkLine className="w-64" />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <SkButton className="w-36" />
          <SkButton className="w-24" />
        </div>
      </div>

      <section className="hero hero-vivid rounded-[26px] px-5 pt-6 pb-5 md:px-7 md:pt-[26px] md:pb-[22px]">
        <div className="grid gap-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="grid gap-3">
              <SkLine className="h-7 w-64" />
              <SkLine className="h-8 w-56 md:h-10" />
              <SkLine className="h-4 w-60" />
            </div>
            <SkTabs items={["w-11", "w-11", "w-11"]} item="h-7" />
          </div>
          <SkChart className="h-[200px] md:h-[230px]" />
          <div className="grid gap-2 sm:grid-cols-3">
            {Array.from({ length: 3 }, (_, i) => (
              <Skeleton key={i} className="h-11 rounded-xl sm:h-[62px]" />
            ))}
          </div>
        </div>
      </section>

      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        {Array.from({ length: 4 }, (_, i) => (
          <Card key={i} className="gap-3">
            <CardContent className="flex items-start justify-between gap-2">
              <div className="grid min-w-0 gap-1">
                <SkLine className="w-20" />
                <SkLine className="h-7 w-28" />
              </div>
              <Skeleton className="hidden size-10 rounded-full sm:block" />
            </CardContent>
            <CardContent>
              <SkLine className="h-4 w-36" />
            </CardContent>
          </Card>
        ))}
      </section>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.9fr)_minmax(0,1fr)]">
        <Card>
          <SkCardHeader title="w-40" right="w-14" />
          {/* gráfico de meia-lua e o ranking ao lado */}
          <CardContent className="@container grid items-center gap-x-8 gap-y-5 @min-[34rem]:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
            <Skeleton className="mx-auto aspect-[2] w-full max-w-72 rounded-t-full opacity-60" />
            <div className="grid gap-1">
              {Array.from({ length: 6 }, (_, i) => (
                <SkRow key={i} className="py-1.5" title="w-28" sub={false} right="h-9 w-20" />
              ))}
            </div>
          </CardContent>
        </Card>
        <Card>
          <SkCardHeader title="w-32" right="w-16" />
          <CardContent className="grid gap-[18px]">
            {Array.from({ length: 3 }, (_, i) => (
              <div key={i} className="grid gap-2">
                <SkLine className="w-28" />
                <Skeleton className="h-2 rounded-full" />
                <SkLine className="h-4 w-40" />
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
        <Card>
          <SkCardHeader title="w-32" right="w-40" />
          <CardContent>
            <SkChart className="h-[240px]" />
          </CardContent>
        </Card>
        <Card>
          <SkCardHeader title="w-40" right="w-16" />
          <CardContent className="grid justify-items-center gap-4">
            <Skeleton className="size-44 rounded-full opacity-60" />
            <div className="grid w-full gap-2">
              {Array.from({ length: 4 }, (_, i) => (
                <SkLine key={i} className="h-4 w-full" />
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
        <Card className="content-start gap-0 overflow-hidden pb-0">
          <SkCardHeader title="w-40" right="w-16" className="pb-3" />
          {/* dias com a faixa de data, como a lista pronta */}
          {[3, 2, 2].map((n, d) => (
            <div key={d} className="border-t">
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
        <div className="grid content-start gap-4">
          <Card>
            <SkCardHeader title="w-40" />
            <CardContent className="grid gap-0.5">
              {Array.from({ length: 3 }, (_, i) => (
                <SkRow key={i} className="py-2" icon="size-[34px] rounded-[11px]" title="w-44" sub="w-32" right="h-3 w-16" />
              ))}
            </CardContent>
          </Card>
          <Card>
            <SkCardHeader title="w-16" right="w-16" />
            <CardContent className="grid gap-5">
              {Array.from({ length: 2 }, (_, i) => (
                <div key={i} className="grid gap-2">
                  <SkLine className="w-36" />
                  <Skeleton className="h-2 rounded-full" />
                  <SkLine className="h-4 w-40" />
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </SkPage>
  )
}
