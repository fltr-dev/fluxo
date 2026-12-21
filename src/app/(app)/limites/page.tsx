import { ArrowUpRight, Gauge, Pencil, PiggyBank, Plus, Trash2, Wallet } from "@/components/icons"
import { CardHead } from "@/app/(app)/investimentos/shared"
import { categoryIcon } from "@/components/category-icon"
import Link from "next/link"
import { Tip } from "@/components/ui/tooltip"
import { redirect } from "next/navigation"
import { Bar, CancelLink, Empty, Field, fieldClass, FormActions, IconCircle, PageTitle, hide } from "@/components/bits"
import { FormSelect } from "@/components/form-select"
import { RouteDialog } from "@/components/route-overlay"
import { ContextRow, SwipeRow, type RowAction } from "@/components/swipe-row"
import { Button, buttonVariants } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { limitStatus } from "@/lib/domain/calc"
import { monthEnd, monthOf, monthStart, today } from "@/lib/domain/dates"
import { brl, monthLabel, pct } from "@/lib/format"
import { byCategory, categoryTree, limitsWithUsage } from "@/lib/queries"
import { cn } from "@/lib/utils"
import { deleteLimit, saveLimit } from "./actions"

const STATE = {
  ok: { badge: "tag border-income/30 bg-income/10 text-income", text: "" },
  warn: { badge: "tag border-warning/30 bg-warning/10 text-warning", text: "Atenção" },
  over: { badge: "tag border-expense/30 bg-expense/10 text-expense", text: "Estourado" },
}

const OVERLINE = "font-mono text-[10.5px] leading-[14px] font-medium tracking-[0.09em] text-muted-foreground uppercase"

const CatIcon = ({ name, icon, color }: { name?: string | null; icon?: string | null; color: string }) => (
  <IconCircle icon={categoryIcon(name, icon)} color={color} className="size-8 rounded-[10px] [&_svg]:size-4" />
)

async function deleteAndClose(form: FormData) {
  "use server"
  await deleteLimit(form)
  redirect("/limites")
}
async function saveAndClose(form: FormData) {
  "use server"
  await saveLimit(form)
  redirect("/limites")
}

/** Gestos: arrastar à direita mostra as transações, à esquerda edita/exclui; pressionar (ou clique direito) abre o painel. */
function limitActions(id: number, categoryId: number) {
  const list: RowAction = { label: "Transações", icon: "list", tone: "primary", href: `/transacoes?categoria=${categoryId}&tipo=despesa` }
  const edit: RowAction = { label: "Editar", icon: "edit", href: `/limites?editar=${id}` }
  const remove: RowAction = { label: "Excluir", icon: "trash", tone: "danger", run: deleteLimit, id, confirm: "Confirmar" }
  return {
    left: [list],
    right: [edit, remove],
    menu: [{ ...list, label: "Ver transações" }, { ...edit, label: "Editar limite" }, { ...remove, label: "Excluir limite", confirm: "Toque de novo para excluir" }],
  }
}

export const metadata = { title: "Limites" }

export default async function LimitsPage({ searchParams }: PageProps<"/limites">) {
  const sp = await searchParams
  const ym = monthOf(today())
  const month = { from: monthStart(ym), to: monthEnd(ym) }
  const [limits, tree, spent] = await Promise.all([
    limitsWithUsage(month),
    categoryTree(),
    byCategory({ preset: "mes", page: 1, ...month, kind: "EXPENSE" }),
  ])
  const expenseTree = tree.filter((c) => c.kind === "EXPENSE")
  const colorOf = new Map(expenseTree.flatMap((p) => [[p.id, p.color] as const, ...p.subs.map((s) => [s.id, p.color] as const)]))
  const rows = limits.map((l) => ({ l, s: limitStatus(l.spent, l.limit) })).sort((a, b) => b.s.pct - a.s.pct)
  const budget = limits.reduce((s, l) => s + l.limit, 0)
  const used = limits.reduce((s, l) => s + l.spent, 0)
  const count = (st: string) => rows.filter((r) => r.s.state === st).length
  const limited = new Set(limits.map((l) => l.categoryId))
  const withoutLimit = spent.filter((c) => c.id && !limited.has(c.id) && !expenseTree.find((p) => p.id === c.id)?.subs.some((s) => limited.has(s.id)))

  const editId = Number(sp.editar) || undefined
  const editing = limits.find((l) => l.id === editId)
  const preset = Number(sp.categoria) || editing?.categoryId

  return (
    <div className="grid gap-5">
      <PageTitle title="Limites de Gasto" description={`${monthLabel(ym)} · pendentes contam; transferências e ignoradas não.`}>
        <Link href="/limites?novo=1" className={buttonVariants()}>
          <Plus />
          Novo limite
        </Link>
      </PageTitle>

      {limits.length === 0 ? (
        <Empty icon={Gauge} title="Nenhum limite definido" action={<Link href="/limites?novo=1" className={buttonVariants()}><Plus />Criar limite</Link>}>
          Defina um teto mensal por categoria ou subcategoria e acompanhe o consumo do mês.
        </Empty>
      ) : (
        <>
          {/* faixa de resumo do Grafite (a de Relatórios e do Calendário), com a barra do total embaixo */}
          <section className="glass grid grid-cols-2 overflow-hidden rounded-[22px] sm:grid-cols-4" aria-label="Resumo dos limites">
            {[
              { label: "Orçado no mês", icon: PiggyBank, color: "var(--primary)", value: brl(budget), hint: `${limits.length} limites ativos` },
              { label: "Gasto até agora", icon: ArrowUpRight, color: "var(--expense)", value: brl(used), hint: `${budget ? pct(used / budget) : "—"} do orçado` },
              { label: "Disponível", icon: Wallet, color: budget - used >= 0 ? "var(--income)" : "var(--expense)", value: brl(budget - used), hint: "somando todos os limites", cls: budget - used >= 0 ? "text-income" : "text-expense" },
            ].map((k) => (
              <div key={k.label} className="grid content-start gap-2 px-4 py-4 shadow-[-1px_0_0_var(--glass-b),0_-1px_0_var(--glass-b)] sm:gap-2.5 sm:px-5 sm:py-[18px]">
                <span className="flex items-center gap-2.5">
                  <IconCircle icon={k.icon} color={k.color} className="size-7 shrink-0 rounded-[9px] sm:size-[34px] sm:rounded-[10px] [&_svg]:size-3.5 sm:[&_svg]:size-4" />
                  <span className={OVERLINE}>{k.label}</span>
                </span>
                <span className={cn("num text-[19px] font-semibold tracking-[-0.03em] max-[359px]:text-[17px] sm:text-[23px]", k.cls)}>{hide(k.value)}</span>
                <span className="text-xs text-muted-foreground">{k.hint}</span>
              </div>
            ))}
            <div className="grid content-start gap-2 px-4 py-4 shadow-[-1px_0_0_var(--glass-b),0_-1px_0_var(--glass-b)] sm:gap-2.5 sm:px-5 sm:py-[18px]">
              <span className="flex items-center gap-2.5">
                <IconCircle icon={Gauge} color="#0ea5e9" className="size-7 shrink-0 rounded-[9px] sm:size-[34px] sm:rounded-[10px] [&_svg]:size-3.5 sm:[&_svg]:size-4" />
                <span className={OVERLINE}>Situação</span>
              </span>
              <span className="flex flex-wrap gap-1.5">
                {count("over") > 0 && <span className={STATE.over.badge}>{count("over")} estourado</span>}
                {count("warn") > 0 && <span className={STATE.warn.badge}>{count("warn")} em atenção</span>}
                {count("ok") > 0 && <span className={STATE.ok.badge}>{count("ok")} ok</span>}
              </span>
            </div>
            <div className="col-span-full px-4 pt-1 pb-5 sm:px-5">
              <Bar value={budget ? used / budget : 0} state={used > budget ? "over" : used >= budget * 0.8 ? "warn" : "ok"} className="h-2" />
            </div>
          </section>

          <Card className="gap-0 pb-0">
            <div className="px-5 pb-4">
              <CardHead icon={Gauge} title="Uso por Limite" description="Do mais consumido ao menos consumido">
                <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-primary" />Abaixo de 80%</span>
                  <span className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-warning" />Atenção · 80%+</span>
                  <span className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-expense" />Estourado · 100%+</span>
                </div>
              </CardHead>
            </div>
            {/* Celular: lista com gestos (arrastar revela ações, pressionar abre o painel) */}
            <div className="border-t md:hidden">
              {rows.map(({ l, s }) => {
                const over = l.spent - l.limit
                return (
                  <SwipeRow key={l.id} {...limitActions(l.id, l.categoryId)} title={l.label} description={`${brl(l.spent)} de ${brl(l.limit)} · ${pct(s.pct)}`} className="border-b last:border-0">
                    <Link href={`/transacoes?categoria=${l.categoryId}&tipo=despesa`} draggable={false} className="grid gap-2 px-4 py-3">
                      <span className="flex items-center gap-3">
                        <CatIcon name={l.parentName ?? l.name} icon={l.icon} color={colorOf.get(l.categoryId) ?? "#a1a1aa"} />
                        <span className="min-w-0 flex-1 truncate text-sm font-medium">{l.label}</span>
                        <span className={STATE[s.state].badge}>{pct(s.pct)}</span>
                      </span>
                      <Bar value={s.pct} state={s.state} />
                      <span className="num flex justify-between gap-2 text-xs text-muted-foreground">
                        <span>{hide(brl(l.spent))} de {hide(brl(l.limit))}</span>
                        <span className={cn(over > 0 && "font-medium text-expense")}>{hide(over > 0 ? `${brl(over)} acima` : `${brl(-over)} disponível`)}</span>
                      </span>
                    </Link>
                  </SwipeRow>
                )
              })}
            </div>
            <div className="overflow-x-auto border-t max-md:hidden">
              <table className="w-full min-w-[720px] text-sm">
                <thead className={OVERLINE}>
                  <tr className="border-b bg-foreground/[0.03]">
                    <th className="h-9 px-5 text-left font-medium">Categoria</th>
                    <th className="px-3 text-left font-medium">Consumo</th>
                    <th className="px-3 text-right font-medium">Gasto</th>
                    <th className="px-3 text-right font-medium">Limite</th>
                    <th className="px-3 text-right font-medium">Disponível</th>
                    <th className="w-24 pr-4"><span className="sr-only">Ações</span></th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map(({ l, s }) => (
                    <ContextRow key={l.id} menu={limitActions(l.id, l.categoryId).menu} title={l.label} description={`${brl(l.spent)} de ${brl(l.limit)} · ${pct(s.pct)}`} className="border-b last:border-0">
                      <td className="h-14 px-5">
                        <Link href={`/transacoes?categoria=${l.categoryId}&tipo=despesa`} className="flex items-center gap-3 font-medium hover:underline">
                          <CatIcon name={l.parentName ?? l.name} icon={l.icon} color={colorOf.get(l.categoryId) ?? "#a1a1aa"} />
                          {l.label}
                        </Link>
                      </td>
                      <td className="px-3">
                        <span className="flex items-center gap-2.5">
                          <Bar value={s.pct} state={s.state} className="w-40" />
                          <span className={cn("min-w-12 justify-center", STATE[s.state].badge)}>{pct(s.pct)}</span>
                        </span>
                      </td>
                      <td className="num px-3 text-right font-medium">{hide(brl(l.spent))}</td>
                      <td className="num px-3 text-right text-muted-foreground">{hide(brl(l.limit))}</td>
                      <td className={cn("num px-3 text-right font-medium", l.limit - l.spent < 0 && "text-expense")}>{hide(brl(l.limit - l.spent))}</td>
                      <td className="pr-4">
                        <span className="flex justify-end gap-0.5">
                          <Tip label={`Editar limite de ${l.label}`}><Link href={`/limites?editar=${l.id}`} className={buttonVariants({ variant: "ghost", size: "icon-sm" })} aria-label={`Editar limite de ${l.label}`}>
                            <Pencil />
                          </Link></Tip>
                          <form action={deleteLimit}>
                            <input type="hidden" name="id" value={l.id} />
                            <Button type="submit" variant="ghost" size="icon-sm" aria-label={`Remover limite de ${l.label}`}>
                              <Trash2 />
                            </Button>
                          </form>
                        </span>
                      </td>
                    </ContextRow>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      )}

      {withoutLimit.length > 0 && (
        <section className="grid gap-3 rounded-[22px] border border-dashed border-(--glass-b) p-5">
            <div className="grid gap-1">
              <span className={OVERLINE}>Sem limite definido</span>
              <span className="text-sm text-muted-foreground">Gastos do mês nessas categorias. Toque para criar um limite.</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {withoutLimit.map((c) => (
                <Link key={c.id} href={`/limites?novo=1&categoria=${c.id}`} className="inline-flex h-[34px] shrink-0 items-center gap-[7px] rounded-full border border-(--glass-b) bg-(--glass) px-3.5 text-[13px] font-medium whitespace-nowrap text-muted-foreground transition-colors duration-200 hover:text-foreground">
                  <span className="size-2 rounded-full" style={{ background: c.color ?? "#a1a1aa" }} />
                  {c.name}
                  <span className="num text-[12px] text-muted-foreground">{hide(brl(c.total))}</span>
                  <Plus className="size-3.5 text-muted-foreground" />
                </Link>
              ))}
            </div>
        </section>
      )}

      {(sp.novo || editing) && (
        <RouteDialog closeHref="/limites" title={editing ? "Editar limite" : "Novo limite"} description="Vale para todo mês calendário até você remover.">
          <form action={saveAndClose} className="grid gap-4">
            <Field label="Categoria ou subcategoria">
              <FormSelect
                name="categoryId"
                required
                defaultValue={preset ? String(preset) : null}
                placeholder="Escolha…"
                groups={expenseTree.map((p) => ({
                  label: p.name,
                  options: [{ value: String(p.id), label: `${p.name} (categoria inteira)`, text: p.name, color: p.color }, ...p.subs.map((s) => ({ value: String(s.id), label: s.name, text: `${p.name} › ${s.name}`, color: p.color }))],
                }))}
              />
            </Field>
            <Field label="Valor mensal (R$)" hint="Salvar de novo para a mesma categoria atualiza o valor.">
              <input type="number" name="monthlyAmount" required min="0.01" step="0.01" inputMode="decimal" defaultValue={editing?.limit} className={cn(fieldClass, "num h-11 text-lg font-semibold")} />
            </Field>
            <FormActions
              start={
                editing && (
                  <Button type="submit" form="delete-limit" variant="destructive" size="lg">
                    Excluir
                  </Button>
                )
              }
            >
              <CancelLink href="/limites" />
              <Button type="submit" size="lg">{editing ? "Salvar limite" : "Criar limite"}</Button>
            </FormActions>
          </form>
          {editing && (
            <form id="delete-limit" action={deleteAndClose}>
              <input type="hidden" name="id" value={editing.id} />
            </form>
          )}
        </RouteDialog>
      )}
    </div>
  )
}
