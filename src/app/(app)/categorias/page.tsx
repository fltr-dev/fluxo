import { Seg, SegLink } from "@/components/seg"
import { asc, isNotNull, sql } from "drizzle-orm"
import { ArrowLeftRight, ArrowRight, ChevronRight, Lock, Merge, Pencil, Plus, Tag, Tags, Trash2 } from "@/components/icons"
import { CardHead } from "@/app/(app)/investimentos/shared"
import { Tip } from "@/components/ui/tooltip"
import Link from "next/link"
import { redirect } from "next/navigation"
import { CancelLink, Empty, Field, fieldClass, FormActions, IconCircle, PageTitle, hide } from "@/components/bits"
import { CategoryFields } from "@/components/category-fields"
import { categoryIcon, CategoryIcon } from "@/components/category-icon"
import { FormSelect, SubcategorySelect } from "@/components/form-select"
import { RouteDialog, RouteSheet } from "@/components/route-overlay"
import { SwipeRow, type RowAction } from "@/components/swipe-row"
import { Button, buttonVariants } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { db, pluggyCategoryMap, transactions } from "@/db"
import { monthEnd, monthOf, monthStart, today } from "@/lib/domain/dates"
import { brl } from "@/lib/format"
import { subcategoryOptions } from "@/lib/ledger"
import { byCategory, categoryTree, shellStatus, withParams } from "@/lib/queries"
import { cn } from "@/lib/utils"
import { missingDefaults } from "@/db/default-categories"
import { addSuggestion, createCategory, mergeSubcategories, retireCategory, seedDefaults, setPluggyMapping, toggleArchived, updateCategory } from "./actions"

const TABS = [
  ["EXPENSE", "Despesas"],
  ["INCOME", "Receitas"],
  ["ARCHIVED", "Arquivadas"],
] as const

const OVERLINE = "font-mono text-[10.5px] leading-[14px] font-medium tracking-[0.09em] text-muted-foreground uppercase"

const CatIcon = ({ name, icon, color, className }: { name?: string | null; icon?: string | null; color: string; className?: string }) => (
  <IconCircle icon={categoryIcon(name, icon)} color={color} className={cn("size-8 rounded-[10px] [&_svg]:size-4", className)} />
)

async function createAndClose(form: FormData) {
  "use server"
  await createCategory(form)
  redirect(form.get("parentId") ? `/categorias?editar=${form.get("parentId")}` : "/categorias")
}
async function mergeAndClose(form: FormData) {
  "use server"
  await mergeSubcategories(form)
  redirect("/categorias")
}

async function retireAndClose(form: FormData) {
  "use server"
  await retireCategory(form)
  redirect("/categorias")
}

/**
 * Gestos da categoria: arrastar à direita mostra as transações, à esquerda edita/arquiva (e exclui, se arquivada);
 * pressionar abre o painel. Com transações, arquivar abre o modal que pergunta para onde elas vão.
 */
function categoryActions(id: number, archived: boolean, editHref: string, retireHref: (acao: string) => string, txs: number) {
  const list: RowAction = { label: "Transações", icon: "list", tone: "primary", href: `/transacoes?categoria=${id}` }
  const edit: RowAction = { label: "Editar", icon: "edit", href: editHref }
  const archive: RowAction = archived
    ? { label: "Reativar", icon: "archive", tone: "warning", run: toggleArchived, id }
    : { label: "Arquivar", icon: "archive", tone: "warning", ...(txs ? { href: retireHref("arquivar") } : { run: toggleArchived, id }) }
  const del: RowAction[] = archived ? [{ label: "Excluir", icon: "trash", tone: "danger", href: retireHref("excluir") }] : []
  return {
    left: [list],
    right: [edit, archive, ...del],
    menu: [{ ...list, label: "Ver transações" }, { ...edit, label: "Editar categoria" }, { ...archive, label: `${archive.label} categoria` }, ...del.map((d) => ({ ...d, label: "Excluir categoria" }))],
  }
}

export const metadata = { title: "Categorias" }

export default async function CategoriesPage({ searchParams }: PageProps<"/categorias">) {
  const sp = await searchParams
  const ym = monthOf(today())
  const [tree, options, seen, mapped, monthSpend, monthIncome, status, txRows] = await Promise.all([
    categoryTree(true),
    subcategoryOptions(),
    db.selectDistinct({ name: transactions.pluggyCategory }).from(transactions).where(isNotNull(transactions.pluggyCategory)).orderBy(asc(transactions.pluggyCategory)),
    db.select().from(pluggyCategoryMap).orderBy(asc(sql`lower(${pluggyCategoryMap.pluggyCategory})`)),
    byCategory({ preset: "mes", page: 1, from: monthStart(ym), to: monthEnd(ym), kind: "EXPENSE" }),
    byCategory({ preset: "mes", page: 1, from: monthStart(ym), to: monthEnd(ym), kind: "INCOME" }),
    shellStatus(),
    db.select({ id: transactions.subcategoryId, n: sql<number>`count(*)::int` }).from(transactions).where(isNotNull(transactions.subcategoryId)).groupBy(transactions.subcategoryId),
  ])
  const txBySub = new Map(txRows.map((r) => [r.id!, r.n]))

  if (tree.length === 0) {
    return (
      <div className="grid gap-5">
        <PageTitle title="Categorias" />
        <Empty icon={Tags} title="Nenhuma categoria ainda" action={<form action={seedDefaults}><Button type="submit">Criar categorias padrão</Button></form>}>
          Comece com o conjunto padrão (Moradia, Alimentação, Transporte…) e ajuste depois.
        </Empty>
      </div>
    )
  }

  const tab = (TABS.find(([k]) => k === sp.tipo)?.[0] ?? "EXPENSE") as (typeof TABS)[number][0]
  const monthTotal = new Map([...monthSpend, ...monthIncome].map((c) => [c.id, c.total]))
  const visible = tab === "ARCHIVED" ? tree.filter((p) => p.archived || p.subs.some((s) => s.archived)) : tree.filter((p) => p.kind === tab && !p.archived)
  const count = (k: string) => (k === "ARCHIVED" ? tree.filter((p) => p.archived || p.subs.some((s) => s.archived)).length : tree.filter((p) => p.kind === k && !p.archived).length)

  const mapBy = new Map(mapped.map((m) => [m.pluggyCategory, m.subcategoryId]))
  const pluggyNames = [...new Set([...seen.map((s) => s.name!), ...mapped.map((m) => m.pluggyCategory)])].sort((a, b) => a.localeCompare(b))
  const editing = tree.find((p) => p.id === Number(sp.editar))
  const close = `/categorias${withParams(sp, { editar: undefined, nova: undefined, mesclar: undefined, remover: undefined, acao: undefined })}`
  const retireHref = (id: number) => (acao: string) => `/categorias${withParams(sp, { editar: undefined, remover: id, acao })}`
  const txCount = (c: { id: number; subs?: { id: number }[] }) => (txBySub.get(c.id) ?? 0) + (c.subs ?? []).reduce((n, s) => n + (txBySub.get(s.id) ?? 0), 0)
  const suggestions = tab === "ARCHIVED" ? [] : missingDefaults(tree).filter((c) => c.kind === tab)

  // Modal de arquivar/excluir: a categoria (ou subcategoria) e as transações que precisam de destino
  const retiring = tree.flatMap((p): { id: number; name: string; subs?: { id: number }[] }[] => [p, ...p.subs]).find((c) => c.id === Number(sp.remover))
  const retiringIds = retiring ? [retiring.id, ...(retiring.subs ?? []).map((s) => s.id)] : []
  const retiringTxs = retiring ? txCount(retiring) : 0
  const deleting = sp.acao === "excluir"

  return (
    <div className="grid gap-5">
      <PageTitle title="Categorias" description="Dois níveis: categoria e subcategoria. Toda transação fica numa subcategoria.">
        <Link href="/categorias?mesclar=1" className={buttonVariants({ variant: "outline" })}>
          <Merge />
          Mesclar
        </Link>
        <Link href={`/categorias${withParams(sp, { nova: 1 })}`} className={buttonVariants()}>
          <Plus />
          Nova categoria
        </Link>
      </PageTitle>

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
        <Card className="gap-0 pb-0">
          {/* segmentado de vidro (o de Proventos e Relatórios), com a contagem de cada aba em mono */}
          <div className="px-5 pb-4">
            <Seg as="nav" className="max-w-full overflow-x-auto" aria-label="Tipo de categoria">
              {TABS.map(([k, l]) => (
                <SegLink key={k} href={withParams(sp, { tipo: k === "EXPENSE" ? undefined : k })} aria-current={tab === k ? "page" : undefined} className="shrink-0 gap-1.5 whitespace-nowrap">
                  {l}
                  <span className="num text-[11px] text-muted-foreground">{count(k)}</span>
                </SegLink>
              ))}
            </Seg>
          </div>
          <div className={cn(OVERLINE, "flex h-9 items-center justify-between gap-3 border-t bg-foreground/[0.03] pr-14 pl-5")}>
            <span>Categoria</span>
            <span>No mês</span>
          </div>
          {visible.length === 0 && <p className="border-t py-8 text-center text-sm text-muted-foreground">Nada por aqui.</p>}
          {visible.map((p) => (
            <details key={p.id} className="group border-t">
              <summary className="cursor-pointer list-none [&::-webkit-details-marker]:hidden">
                <SwipeRow {...categoryActions(p.id, p.archived, `/categorias${withParams(sp, { editar: p.id })}`, retireHref(p.id), txCount(p))} title={p.name} description={`${p.subs.length} subcategorias`}>
                  <div className="flex items-center gap-3 py-3 pr-4 pl-5 transition-colors hover:bg-foreground/[0.03]">
                    <ChevronRight className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-90" />
                    <CatIcon name={p.name} icon={p.icon} color={p.color} />
                    <span className="grid min-w-0 flex-1">
                      <span className="flex min-w-0 items-center gap-2">
                        <span className={cn("truncate text-sm font-medium", p.archived && "text-muted-foreground")}>{p.name}</span>
                        {p.archived && <span className="tag shrink-0">Arquivada</span>}
                      </span>
                      <span className="text-xs text-muted-foreground"><span className="num">{p.subs.length}</span> subcategorias</span>
                    </span>
                    <span className={cn("num text-sm font-medium", !monthTotal.get(p.id) && "text-muted-foreground")}>{hide(monthTotal.get(p.id) ? brl(monthTotal.get(p.id)!) : "—")}</span>
                    <Tip label={`Editar ${p.name}`}><Link href={`/categorias${withParams(sp, { editar: p.id })}`} className={buttonVariants({ variant: "ghost", size: "icon-sm" })} aria-label={`Editar ${p.name}`}>
                      <Pencil />
                    </Link></Tip>
                  </div>
                </SwipeRow>
              </summary>
              {/* recuo alinha as subcategorias ao nome (20 + 16 + 12 + 32 + 12 − 8 de padding do item) */}
              <ul className="grid gap-0.5 pr-4 pb-3 pl-[84px]">
                {p.subs.map((s) => (
                  <li key={s.id} className={cn("flex h-8 items-center gap-2.5 rounded-lg px-2 text-sm", s.archived && "text-muted-foreground")}>
                    <span className="size-2 shrink-0 rounded-full opacity-60" style={{ background: p.color }} />
                    <span className="truncate">{s.name}</span>
                    {s.archived && <span className="tag shrink-0">Arquivada</span>}
                    <span className="num ml-auto shrink-0 text-xs text-muted-foreground">{txBySub.get(s.id) ?? 0} {(txBySub.get(s.id) ?? 0) === 1 ? "transação" : "transações"}</span>
                  </li>
                ))}
              </ul>
            </details>
          ))}
          {tab === "EXPENSE" && (
            <div className="flex items-center gap-3 border-t py-3 pr-4 pl-12">
              <IconCircle icon={Lock} color="var(--warning)" className="size-8 rounded-[10px] [&_svg]:size-4" />
              <span className="grid min-w-0 flex-1">
                <span className="text-sm font-medium">A categorizar</span>
                <span className="text-xs text-muted-foreground">Categoria do sistema · não pode ser editada</span>
              </span>
              <Link href="/transacoes?ver=uncategorized&periodo=12m" className={buttonVariants({ variant: "outline", size: "sm" })}>
                <span className="num">{status.uncategorized}</span> transações
              </Link>
            </div>
          )}
          {suggestions.length > 0 && (
            <section className="grid border-t" aria-labelledby="sugestoes">
              <h3 id="sugestoes" className={cn(OVERLINE, "flex h-9 items-center bg-foreground/[0.03] px-5")}>Sugestões</h3>
              {suggestions.map((c) => (
                <form key={c.name} action={addSuggestion} className="flex items-center gap-3 border-t py-2.5 pr-4 pl-12">
                  <input type="hidden" name="name" value={c.name} />
                  <CatIcon name={c.name} icon={c.icon} color={c.color} className="opacity-70" />
                  <span className="grid min-w-0 flex-1">
                    <span className="truncate text-sm font-medium">{c.name}</span>
                    <span className="truncate text-xs text-muted-foreground">{c.subs.join(", ")}</span>
                  </span>
                  <Button type="submit" variant="outline" size="sm">
                    <Plus />
                    Adicionar
                  </Button>
                </form>
              ))}
            </section>
          )}
        </Card>

        <Card className="gap-0 pb-0">
          <div className="px-5 pb-4">
            <CardHead icon={ArrowLeftRight} title="Mapeamento Pluggy" description="Categoria enviada pela Pluggy → sua subcategoria. Vale quando nenhuma regra nem a IA resolvem." />
          </div>
          <div className="grid max-h-[640px] overflow-y-auto border-t">
            {pluggyNames.length === 0 && <p className="py-6 text-center text-sm text-muted-foreground">Nenhuma categoria da Pluggy vista ainda.</p>}
            {pluggyNames.map((name) => (
              <form key={name} action={setPluggyMapping} className="grid gap-1.5 border-b px-5 py-3 last:border-0">
                <input type="hidden" name="pluggyCategory" value={name} />
                <span className="tag max-w-full justify-self-start"><span className="min-w-0 truncate">{name}</span></span>
                <span className="flex items-center gap-2">
                  <ArrowRight className="size-3.5 shrink-0 text-muted-foreground" />
                  <SubcategorySelect name="subcategoryId" options={options} defaultValue={String(mapBy.get(name) ?? "")} emptyLabel="Não mapear" autoSubmit size="sm" aria-label={`Mapeamento de ${name}`} />
                </span>
              </form>
            ))}
          </div>
        </Card>
      </div>

      {sp.nova && (
        <RouteDialog closeHref={close} title="Nova Categoria" description="Depois você adiciona as subcategorias.">
          <form action={createAndClose} className="grid gap-4">
            <CategoryFields defaultColor="#64748b" defaultIcon={null} currentIcon={<Tag />} fallbackIcon={<Tag />} placeholder="Ex.: Pets" />
            <Field label="Tipo">
              <FormSelect
                name="kind"
                defaultValue={tab === "INCOME" ? "INCOME" : "EXPENSE"}
                options={[
                  { value: "EXPENSE", label: "Despesa" },
                  { value: "INCOME", label: "Receita" },
                ]}
              />
            </Field>
            <FormActions>
              <CancelLink href={close} />
              <Button type="submit" size="lg">Criar categoria</Button>
            </FormActions>
          </form>
        </RouteDialog>
      )}

      {sp.mesclar && (
        <RouteDialog closeHref={close} title="Mesclar Subcategorias" description="Transações, regras, mapeamentos e limites passam para o destino. A origem é apagada.">
          <form action={mergeAndClose} className="grid gap-4">
            <Field label="Mover tudo de">
              <SubcategorySelect name="sourceId" options={options} required placeholder="Escolha a origem…" />
            </Field>
            <Field label="Para">
              <SubcategorySelect name="targetId" options={options} required placeholder="Escolha o destino…" />
            </Field>
            <FormActions>
              <CancelLink href={close} />
              <Button type="submit" variant="destructive" size="lg">Mesclar e apagar origem</Button>
            </FormActions>
          </form>
        </RouteDialog>
      )}

      {retiring && (
        <RouteDialog
          closeHref={close}
          title={`${deleting ? "Excluir" : "Arquivar"} ${retiring.name}`}
          description={deleting ? "Não dá para desfazer. Subcategorias, regras, mapeamentos e limites dela também saem." : "Some dos seletores e fica no histórico."}
        >
          <form action={retireAndClose} className="grid gap-4">
            <input type="hidden" name="id" value={retiring.id} />
            <input type="hidden" name="action" value={deleting ? "delete" : "archive"} />
            {retiringTxs > 0 && (
              <Field label={`${retiringTxs} ${retiringTxs === 1 ? "transação está" : "transações estão"} aqui. Para onde vão?`} hint="Regras e mapeamentos da Pluggy seguem o destino. Sem categoria, as regras param e os mapeamentos saem.">
                <SubcategorySelect name="targetId" options={options.filter((o) => !retiringIds.includes(o.id))} emptyLabel="Deixar sem categoria" />
              </Field>
            )}
            <FormActions>
              <CancelLink href={close} />
              <Button type="submit" variant="destructive" size="lg">{deleting ? "Excluir" : "Arquivar"}</Button>
            </FormActions>
          </form>
        </RouteDialog>
      )}

      {editing && (
        <RouteSheet closeHref={close} title="Editar Categoria" description={editing.kind === "INCOME" ? "Receita" : "Despesa"}>
          <div className="grid gap-6">
            <form id="edit-category" action={updateCategory} className="grid gap-4">
              <input type="hidden" name="id" value={editing.id} />
              <CategoryFields
                key={editing.id}
                defaultName={editing.name}
                defaultColor={editing.color}
                defaultIcon={editing.icon}
                currentIcon={<CategoryIcon name={editing.name} icon={editing.icon} />}
                fallbackIcon={<CategoryIcon name={editing.name} />}
              />
            </form>

            <section className="grid gap-2">
              <h3 className={OVERLINE}>Subcategorias</h3>
              <ul className="grid overflow-hidden rounded-2xl border border-(--glass-b) bg-(--glass-2)">
                {editing.subs.map((s) => (
                  <li key={s.id} className="flex items-center gap-2 border-b p-2 last:border-0">
                    <form action={updateCategory} className="flex flex-1 items-center gap-2">
                      <input type="hidden" name="id" value={s.id} />
                      <input name="name" defaultValue={s.name} required maxLength={200} aria-label="Nome da subcategoria" className={cn(fieldClass, "h-8", s.archived && "text-muted-foreground")} />
                      <Button type="submit" variant="ghost" size="sm">Salvar</Button>
                    </form>
                    {!s.archived && txCount(s) > 0 ? (
                      <Link href={retireHref(s.id)("arquivar")} className={buttonVariants({ variant: "ghost", size: "sm" })}>Arquivar</Link>
                    ) : (
                      <form action={toggleArchived}>
                        <input type="hidden" name="id" value={s.id} />
                        <Button type="submit" variant="ghost" size="sm">{s.archived ? "Reativar" : "Arquivar"}</Button>
                      </form>
                    )}
                    {s.archived && (
                      <Tip label={`Excluir ${s.name}`}><Link href={retireHref(s.id)("excluir")} className={buttonVariants({ variant: "ghost", size: "icon-sm" })} aria-label={`Excluir ${s.name}`}>
                        <Trash2 className="text-destructive" />
                      </Link></Tip>
                    )}
                  </li>
                ))}
              </ul>
              <form action={createAndClose} className="flex gap-2">
                <input type="hidden" name="parentId" value={editing.id} />
                <input name="name" required maxLength={200} placeholder="Nova subcategoria" className={fieldClass} />
                <Button type="submit" variant="outline" className="h-9">
                  <Plus />
                  Adicionar
                </Button>
              </form>
            </section>

            <form id="archive-category" action={toggleArchived}>
              <input type="hidden" name="id" value={editing.id} />
              <p className="text-xs text-muted-foreground">Arquivar não apaga nada: some dos seletores e fica no histórico. Arquivada, ela pode ser excluída.</p>
            </form>

            {/* os botões do rodapé acionam os formulários acima pelo atributo `form` */}
            <FormActions
              start={
                <>
                  {!editing.archived && txCount(editing) > 0 ? (
                    <Link href={retireHref(editing.id)("arquivar")} className={buttonVariants({ variant: "destructive", size: "lg" })}>Arquivar categoria</Link>
                  ) : (
                    <Button type="submit" form="archive-category" variant={editing.archived ? "outline" : "destructive"} size="lg">
                      {editing.archived ? "Reativar categoria" : "Arquivar categoria"}
                    </Button>
                  )}
                  {editing.archived && (
                    <Link href={retireHref(editing.id)("excluir")} className={buttonVariants({ variant: "destructive", size: "lg" })}>Excluir</Link>
                  )}
                </>
              }
            >
              <CancelLink href={close} />
              <Button type="submit" form="edit-category" size="lg">Salvar</Button>
            </FormActions>
          </div>
        </RouteSheet>
      )}
    </div>
  )
}
