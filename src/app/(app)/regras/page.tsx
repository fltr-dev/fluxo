import { asc, eq } from "drizzle-orm"
import { ArrowLeftRight, ChevronRight, CircleCheck, ListChecks, Pencil, Plus } from "@/components/icons"
import { CardHead } from "@/app/(app)/investimentos/shared"
import { categoryIcon } from "@/components/category-icon"
import { Tip } from "@/components/ui/tooltip"
import Link from "next/link"
import { redirect } from "next/navigation"
import { CancelLink, Empty, FormActions, IconCircle, PageTitle, hide } from "@/components/bits"
import { RouteSheet } from "@/components/route-overlay"
import { ContextRow, SwipeRow, type RowAction } from "@/components/swipe-row"
import { Button, buttonVariants } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { categoryRules, db, transactions } from "@/db"
import { brl } from "@/lib/format"
import { subcategoryOptions } from "@/lib/ledger"
import { listAccounts } from "@/lib/queries"
import { cn } from "@/lib/utils"
import { applyRulesToExisting, deleteRule, toggleRule } from "./actions"
import { ConfirmDelete } from "./confirm-delete"
import { RuleForm } from "./rule-kind-category"

const MATCH_LABEL = { CONTAINS: "Descrição contém", STARTS_WITH: "Descrição começa com", EQUALS: "Descrição igual a", REGEX: "Descrição casa com regex" }

async function deleteAndClose(form: FormData) {
  "use server"
  await deleteRule(form)
  redirect("/regras")
}

type Rule = typeof categoryRules.$inferSelect
type Sub = { parent: string | null; name: string; color: string | null; icon: string | null }

const OVERLINE = "font-mono text-[10.5px] leading-[14px] font-medium tracking-[0.09em] text-muted-foreground uppercase"
const TRANSFER: Sub = { parent: null, name: "Transferência", color: null, icon: null }

const subLabel = (sub?: Sub) => (sub ? (sub.parent ? `${sub.parent} › ${sub.name}` : sub.name) : "?")

/** Ícone de vidro da categoria de destino; transferência usa a seta de direção, em cinza. */
const RuleIcon = ({ sub }: { sub?: Sub }) => (
  <IconCircle icon={sub === TRANSFER ? ArrowLeftRight : categoryIcon(sub?.parent ?? sub?.name, sub?.icon)} color={sub?.color ?? "#a1a1aa"} className="size-8 rounded-[10px] [&_svg]:size-4" />
)

/** "Descrição contém" + o termo procurado em mono, num quadro de vidro. */
const Condition = ({ rule }: { rule: Rule }) => (
  <span className="flex flex-wrap items-center gap-1.5">
    <span className="text-muted-foreground">{MATCH_LABEL[rule.matchType]}</span>
    <code className="rounded-md border border-(--glass-b) bg-(--glass-2) px-1.5 py-0.5 font-mono text-[13px] font-medium break-all text-foreground">{rule.pattern}</code>
  </span>
)

const Filters = ({ filters }: { filters: string[] }) =>
  filters.length > 0 && (
    <span className="flex flex-wrap gap-1">
      {filters.map((x) => (
        <span key={x} className="tag">{x.includes("R$") ? hide(x) : x}</span>
      ))}
    </span>
  )

/** Switch que grava ao tocar; a área de toque passa de 44px no celular. */
const RuleSwitch = ({ rule }: { rule: Rule }) => (
  <form action={toggleRule} className="shrink-0">
    <input type="hidden" name="id" value={rule.id} />
    <button
      type="submit"
      role="switch"
      aria-checked={rule.active}
      aria-label={`Regra ${rule.pattern} ativa`}
      className={cn("group/sw relative h-5 w-9 rounded-full transition-colors after:absolute after:-inset-3", rule.active ? "bg-primary" : "bg-input")}
    >
      <span className={cn("absolute top-0.5 left-0.5 h-4 w-4 rounded-full bg-background shadow transition-[translate,width] duration-200 ease-[cubic-bezier(.2,.7,.2,1)] group-active/sw:w-5", rule.active && "translate-x-4 group-active/sw:translate-x-3")} />
    </button>
  </form>
)

/** Gestos: arrastar à direita ativa/desativa, à esquerda edita/exclui; pressionar (ou clique direito) abre o painel. */
function ruleActions(id: number, active: boolean) {
  const toggle: RowAction = { label: active ? "Desativar" : "Ativar", icon: active ? "eyeOff" : "eye", tone: active ? "neutral" : "primary", run: toggleRule, id }
  const edit: RowAction = { label: "Editar", icon: "edit", href: `/regras?editar=${id}` }
  const remove: RowAction = { label: "Excluir", icon: "trash", tone: "danger", run: deleteRule, id, confirm: "Confirmar" }
  return {
    left: [toggle],
    right: [edit, remove],
    menu: [{ ...edit, label: "Editar e ver prévia" }, { ...toggle, label: active ? "Desativar regra" : "Ativar regra" }, { ...remove, label: "Excluir regra", confirm: "Toque de novo para excluir" }],
  }
}

export const metadata = { title: "Regras" }

export default async function RulesPage({ searchParams }: PageProps<"/regras">) {
  const sp = await searchParams
  const fromTx = Number(sp.de) || undefined
  const editId = Number(sp.editar) || undefined

  const [rules, options, accounts, [tx]] = await Promise.all([
    db.select().from(categoryRules).orderBy(asc(categoryRules.priority), asc(categoryRules.id)),
    subcategoryOptions(),
    listAccounts(),
    fromTx ? db.select().from(transactions).where(eq(transactions.id, fromTx)) : [],
  ])
  const label = new Map<number, Sub>(options.map((o) => [o.id, { parent: o.parentName, name: o.name, color: o.color, icon: o.icon }]))
  const accountName = new Map(accounts.map((a) => [a.id, a.name]))
  const editing = rules.find((r) => r.id === editId)
  const sheetOpen = !!(editing || tx || sp.nova)
  const draft: Partial<Rule> = editing ?? (tx ? { pattern: tx.description, subcategoryId: tx.subcategoryId ?? undefined, kind: tx.amount < 0 ? "EXPENSE" : "INCOME" } : {})
  const rows = rules.map((r) => ({
    r,
    sub: r.subcategoryId == null ? TRANSFER : label.get(r.subcategoryId),
    filters: [
      r.accountId && `Conta: ${accountName.get(r.accountId)}`,
      r.kind && (r.kind === "EXPENSE" ? "Despesa" : "Receita"),
      (r.minAmount != null || r.maxAmount != null) && `${r.minAmount != null ? brl(r.minAmount) : "R$ 0"} a ${r.maxAmount != null ? brl(r.maxAmount) : "∞"}`,
    ].filter((x): x is string => !!x),
  }))

  return (
    <div className="grid gap-5">
      <PageTitle title="Regras de Categorização" description="Aplicadas em ordem a cada transação nova. A primeira que casar vence.">
        <form action={applyRulesToExisting}>
          <Button type="submit" variant="outline">Aplicar às existentes</Button>
        </form>
        <Link href="/regras?nova=1" className={buttonVariants()}>
          <Plus />
          Nova regra
        </Link>
      </PageTitle>

      {sp.aplicadas && (
        <div role="status" className="flex items-center gap-2 rounded-2xl border border-income/30 bg-income/10 p-3 text-sm text-income">
          <CircleCheck className="size-4" />
          <span><span className="num font-medium">{sp.aplicadas}</span> transações recategorizadas.</span>
        </div>
      )}

      <Card className="gap-2.5 px-5 py-4">
        <span className={OVERLINE}>Ordem da categorização automática</span>
        <ol className="flex flex-wrap items-center gap-2">
          {[
            ["1", "Suas regras", "border-income/30 bg-income/10 text-income"],
            ["2", "Inteligência artificial", "tag-ai"],
            ["3", "Mapeamento Pluggy", ""],
            ["4", "A categorizar", "border-warning/30 bg-warning/10 text-warning"],
          ].map(([n, l, c], i, all) => (
            <li key={l} className="flex items-center gap-2">
              <span className={cn("tag", c)}>
                <span className="opacity-60">{n}</span>
                {l}
              </span>
              {i < all.length - 1 && <ChevronRight className="size-3.5 text-muted-foreground" />}
            </li>
          ))}
        </ol>
      </Card>

      {rules.length === 0 ? (
        <Empty icon={ListChecks} title="Nenhuma regra" action={<Link href="/regras?nova=1" className={buttonVariants()}><Plus />Criar regra</Link>}>
          Regras têm prioridade sobre a IA e o mapeamento da Pluggy.
        </Empty>
      ) : (
        <Card className="gap-0 pb-0">
          <div className="px-5 pb-4">
            <CardHead icon={ListChecks} title="Suas Regras" description={`${rules.filter((r) => r.active).length} de ${rules.length} ${rules.length === 1 ? "ativa" : "ativas"} · na ordem em que são testadas`} />
          </div>
          {/* Celular: lista com gestos (arrastar revela ações, pressionar abre o painel) */}
          <div className="border-t md:hidden">
            {rows.map(({ r, sub, filters }) => (
              <SwipeRow key={r.id} {...ruleActions(r.id, r.active)} title={`${MATCH_LABEL[r.matchType]} “${r.pattern}”`} description={subLabel(sub)} className="border-b last:border-0">
                <div className={cn("flex items-center gap-3 px-4 py-3", editId === r.id && "bg-(--glass-2)", !r.active && "opacity-60")}>
                  <Link href={`/regras?editar=${r.id}`} scroll={false} draggable={false} className="flex min-w-0 flex-1 items-start gap-3">
                    <RuleIcon sub={sub} />
                    <span className="grid min-w-0 gap-1 text-sm">
                      <Condition rule={r} />
                      <span className="truncate text-xs text-muted-foreground">{subLabel(sub)}</span>
                      <Filters filters={filters} />
                    </span>
                  </Link>
                  <RuleSwitch rule={r} />
                </div>
              </SwipeRow>
            ))}
          </div>
          {/* Desktop: tabela; clique direito na linha abre o mesmo painel */}
          <div className="overflow-x-auto border-t max-md:hidden">
            <table className="w-full min-w-[760px] text-sm">
              <thead className={OVERLINE}>
                <tr className="border-b bg-foreground/[0.03]">
                  <th className="h-9 w-14 px-5 text-left font-medium">#</th>
                  <th className="px-3 text-left font-medium">Condição</th>
                  <th className="px-3 text-left font-medium">Categorizar como</th>
                  <th className="px-3 text-left font-medium">Ativa</th>
                  <th className="w-24 pr-4"><span className="sr-only">Ações</span></th>
                </tr>
              </thead>
              <tbody>
                {rows.map(({ r, sub, filters }) => (
                  <ContextRow key={r.id} menu={ruleActions(r.id, r.active).menu} title={`${MATCH_LABEL[r.matchType]} “${r.pattern}”`} description={subLabel(sub)} className={cn("border-b last:border-0", editId === r.id && "bg-(--glass-2)", !r.active && "opacity-60")}>
                    <td className="num px-5 text-muted-foreground">{r.priority}</td>
                    <td className="h-14 px-3 py-3">
                      <Link href={`/regras?editar=${r.id}`} scroll={false} className="grid gap-1">
                        <Condition rule={r} />
                        <Filters filters={filters} />
                      </Link>
                    </td>
                    <td className="px-3">
                      <span className="flex min-w-0 items-center gap-3">
                        <RuleIcon sub={sub} />
                        <span className="truncate">{sub?.parent && <span className="text-muted-foreground">{sub.parent} › </span>}{sub?.name ?? "?"}</span>
                      </span>
                    </td>
                    <td className="px-3">
                      <RuleSwitch rule={r} />
                    </td>
                    <td className="pr-4">
                      <span className="flex justify-end gap-0.5">
                        <Tip label="Editar e ver prévia"><Link href={`/regras?editar=${r.id}`} scroll={false} className={buttonVariants({ variant: "ghost", size: "icon-sm" })} aria-label="Editar e ver prévia">
                          <Pencil />
                        </Link></Tip>
                        <form action={deleteRule}>
                          <input type="hidden" name="id" value={r.id} />
                          <ConfirmDelete label="Excluir regra" />
                        </form>
                      </span>
                    </td>
                  </ContextRow>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {sheetOpen && (
        <RouteSheet closeHref="/regras" title={editing ? "Editar Regra" : "Nova Regra"} description={tx ? `A partir de “${tx.description}”` : editing ? `Prioridade ${editing.priority}` : undefined}>
          <div className="grid gap-6">
            <RuleForm
              key={editing?.id ?? fromTx ?? "new"}
              rule={draft}
              accounts={accounts.filter((a) => !a.archived)}
              options={options}
            />
            {editing && (
              <form id="delete-rule" action={deleteAndClose}>
                <input type="hidden" name="id" value={editing.id} />
              </form>
            )}
            {/* os botões do rodapé acionam os formulários pelo atributo `form` */}
            <FormActions
              start={
                editing && (
                  <Button type="submit" form="delete-rule" variant="destructive" size="lg">
                    Excluir
                  </Button>
                )
              }
            >
              <CancelLink href="/regras" />
              <Button type="submit" form="rule-form" size="lg">
                {editing ? "Salvar regra" : "Criar regra"}
              </Button>
            </FormActions>
          </div>
        </RouteSheet>
      )}
    </div>
  )
}
