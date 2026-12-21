import { DateInput } from "@/components/date-input"
import { CalendarClock, Coins, Pencil, PiggyBank, Plus, Target, Trash2 } from "@/components/icons"
import Link from "next/link"
import { redirect } from "next/navigation"
import { Bar, CancelLink, Empty, Field, fieldClass, FormActions, IconCircle, Money, PageTitle, hide } from "@/components/bits"
import { FormSelect } from "@/components/form-select"
import { RouteDialog, RouteSheet } from "@/components/route-overlay"
import { SwipeRow, type RowAction } from "@/components/swipe-row"
import { Button, buttonVariants } from "@/components/ui/button"
import { goalProgress } from "@/lib/domain/calc"
import { today } from "@/lib/domain/dates"
import { brl, dateBR, monthLabel, pct } from "@/lib/format"
import { goalsWithProgress, listAccounts } from "@/lib/queries"
import { cn } from "@/lib/utils"
import { addContribution, archiveGoal, deleteContribution, saveGoal } from "./actions"
import { GoalIcon, goalIcon } from "@/components/category-icon"
import { GoalIconField } from "./goal-icon-field"

const STATE = {
  done: { label: "Concluída", plural: "concluídas", badge: "tag", color: "var(--muted-foreground)" },
  on_track: { label: "No ritmo", plural: "no ritmo", badge: "tag border-income/30 bg-income/10 text-income", color: "var(--income)" },
  late: { label: "Atrasada", plural: "atrasadas", badge: "tag border-warning/30 bg-warning/10 text-warning", color: "var(--warning)" },
} as const

const OVERLINE = "font-mono text-[10.5px] leading-[14px] font-medium tracking-[0.09em] text-muted-foreground uppercase"
/** Célula da faixa de resumo do Grafite (a de Limites e Relatórios). */
const CELL = "grid content-start gap-2 px-4 py-4 shadow-[-1px_0_0_var(--glass-b),0_-1px_0_var(--glass-b)] sm:gap-2.5 sm:px-5 sm:py-[18px]"

type Goal = Awaited<ReturnType<typeof goalsWithProgress>>[number]

async function saveAndClose(form: FormData) {
  "use server"
  await saveGoal(form)
  redirect("/metas")
}
async function contributeAndClose(form: FormData) {
  "use server"
  await addContribution(form)
  redirect("/metas")
}
async function archiveAndClose(form: FormData) {
  "use server"
  await archiveGoal(form)
  redirect("/metas")
}

/** `footer: false` quando o rodapé fica no fim do painel (edição), acionando este formulário pelo id. */
function GoalForm({ goal, accounts, action, footer = true }: { goal?: Goal; accounts: { id: number; name: string }[]; action: (f: FormData) => Promise<void>; footer?: boolean }) {
  return (
    <form id="goal-form" action={action} className="grid gap-4">
      {goal && <input type="hidden" name="id" value={goal.id} />}
      <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-3">
        <Field label="Nome">
          <input name="name" required maxLength={200} defaultValue={goal?.name} placeholder="Ex.: Viagem ao Japão" className={fieldClass} />
        </Field>
        <Field label="Ícone">
          <GoalIconField defaultIcon={goal?.icon ?? null} current={<GoalIcon icon={goal?.icon} />} fallback={<GoalIcon />} />
        </Field>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Valor alvo (R$)">
          <input type="number" name="targetAmount" required min="0.01" step="0.01" defaultValue={goal?.targetAmount} className={fieldClass} />
        </Field>
        <Field label="Prazo">
          <DateInput name="deadline" required defaultValue={goal?.deadline} />
        </Field>
      </div>
      <Field label="Acompanhar por">
        <FormSelect
          name="tracking"
          defaultValue={goal?.tracking ?? "CONTRIBUTIONS"}
          options={[
            { value: "CONTRIBUTIONS", label: "Aportes manuais" },
            { value: "ACCOUNT", label: "Saldo de conta(s) vinculada(s)" },
          ]}
        />
      </Field>
      <Field label="Valor inicial (R$)" hint="Só para metas por aportes.">
        <input type="number" name="initialAmount" min="0" step="0.01" defaultValue={goal?.initialAmount ?? ""} className={fieldClass} />
      </Field>
      <fieldset className="grid gap-2">
        <legend className="mb-1.5 text-sm font-medium">Contas vinculadas <span className="font-normal text-muted-foreground">(só saldo de conta)</span></legend>
        <div className="grid gap-1.5 rounded-xl border p-3">
          {accounts.map((a) => (
            <label key={a.id} className="flex items-center gap-2.5 text-sm">
              <input type="checkbox" name="accountIds" value={a.id} defaultChecked={goal?.accountIds.includes(a.id)} className="size-4 accent-primary" />
              {a.name}
            </label>
          ))}
        </div>
      </fieldset>
      {footer && (
        <FormActions>
          <CancelLink href="/metas" />
          <Button type="submit" size="lg">{goal ? "Salvar meta" : "Criar meta"}</Button>
        </FormActions>
      )}
    </form>
  )
}

/** Gestos do card: arrastar à direita aporta, à esquerda edita/arquiva; pressionar abre o painel. */
function goalActions(id: number, canContribute: boolean) {
  const contribute: RowAction = { label: "Aportar", icon: "plus", tone: "primary", href: `/metas?aporte=${id}` }
  const edit: RowAction = { label: "Editar", icon: "edit", href: `/metas?editar=${id}` }
  const archive: RowAction = { label: "Arquivar", icon: "archive", tone: "warning", run: archiveGoal, id, confirm: "Confirmar" }
  return {
    left: canContribute ? [contribute] : [],
    right: [edit, archive],
    menu: [
      ...(canContribute ? [{ ...contribute, label: "Novo aporte" }] : []),
      { ...edit, label: "Editar meta" },
      { ...archive, label: "Arquivar meta", confirm: "Toque de novo para arquivar" },
    ],
  }
}

export const metadata = { title: "Metas" }

export default async function GoalsPage({ searchParams }: PageProps<"/metas">) {
  const sp = await searchParams
  const now = today()
  const [goals, accounts] = await Promise.all([goalsWithProgress(), listAccounts()])
  const active = accounts.filter((a) => !a.archived)
  const rows = goals.map((g) => ({ g, p: goalProgress({ target: g.targetAmount, current: g.current, createdAt: g.createdAt.toISOString().slice(0, 10), deadline: g.deadline, today: now }) }))
  const open = rows.filter((r) => r.p.state !== "done")
  const next = open[0]
  const saved = rows.reduce((s, r) => s + r.g.current, 0)
  const target = rows.reduce((s, r) => s + r.g.targetAmount, 0)

  const contributeTo = rows.find((r) => r.g.id === Number(sp.aporte))
  const editing = rows.find((r) => r.g.id === Number(sp.editar))

  return (
    <div className="grid gap-5">
      <PageTitle title="Metas" description="Acompanhe o progresso e quanto guardar por mês para chegar no prazo.">
        <Link href="/metas?nova=1" className={buttonVariants()}>
          <Plus />
          Nova meta
        </Link>
      </PageTitle>

      {goals.length === 0 ? (
        <Empty icon={Target} title="Nenhuma meta ainda" action={<Link href="/metas?nova=1" className={buttonVariants()}><Plus />Criar meta</Link>}>
          Defina um valor e um prazo; o sistema calcula quanto guardar por mês.
        </Empty>
      ) : (
        <>
          {/* faixa de resumo do Grafite (a de Limites), com a barra do total guardado embaixo; 2×2 no celular */}
          <section className="glass grid grid-cols-2 overflow-hidden rounded-[22px] sm:grid-cols-4" aria-label="Resumo das metas">
            {[
              { label: "Guardado em metas", icon: PiggyBank, color: "var(--primary)", value: hide(brl(saved)), hint: <>de <span className="num">{hide(brl(target))}</span> no total</> },
              { label: "Aporte mensal", icon: Coins, color: "var(--chart-3)", value: hide(brl(open.reduce((s, r) => s + r.p.monthlyNeeded, 0))), hint: "somando as metas em andamento" },
              { label: "Próximo prazo", icon: CalendarClock, color: "var(--chart-2)", value: next ? monthLabel(next.g.deadline.slice(0, 7)) : "—", hint: next ? `${next.g.name} · ${next.p.monthsLeft} ${next.p.monthsLeft === 1 ? "mês" : "meses"}` : "nenhuma meta em andamento" },
            ].map((k) => (
              <div key={k.label} className={CELL}>
                <span className="flex items-center gap-2.5">
                  <IconCircle icon={k.icon} color={k.color} className="size-7 shrink-0 rounded-[9px] sm:size-[34px] sm:rounded-[10px] [&_svg]:size-3.5 sm:[&_svg]:size-4" />
                  <span className={OVERLINE}>{k.label}</span>
                </span>
                <span className="num text-[19px] font-semibold tracking-[-0.03em] max-[359px]:text-[17px] sm:text-[23px]">{k.value}</span>
                <span className="truncate text-xs text-muted-foreground">{k.hint}</span>
              </div>
            ))}
            <div className={CELL}>
              <span className="flex items-center gap-2.5">
                <IconCircle icon={Target} color="var(--muted-foreground)" className="size-7 shrink-0 rounded-[9px] sm:size-[34px] sm:rounded-[10px] [&_svg]:size-3.5 sm:[&_svg]:size-4" />
                <span className={OVERLINE}>Situação</span>
              </span>
              <span className="flex flex-wrap gap-1.5">
                {(["late", "on_track", "done"] as const).map((st) => {
                  const n = rows.filter((r) => r.p.state === st).length
                  return n > 0 && <span key={st} className={STATE[st].badge}>{n} {n === 1 ? STATE[st].label.toLowerCase() : STATE[st].plural}</span>
                })}
              </span>
            </div>
            <div className="col-span-full px-4 pt-1 pb-5 sm:px-5">
              <Bar value={target ? saved / target : 0} className="h-2" />
            </div>
          </section>

          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {rows.map(({ g, p }) => {
              const st = STATE[p.state]
              const linked = active.filter((a) => g.accountIds.includes(a.id)).map((a) => a.name).join(", ")
              return (
                <SwipeRow key={g.id} {...goalActions(g.id, g.tracking === "CONTRIBUTIONS" && p.state !== "done")} title={g.name} description={`${brl(g.current)} de ${brl(g.targetAmount)}`} className="rounded-[20px]">
                {/* cartão de vidro por item, o mesmo de Dívidas */}
                <article className={cn("glass flex h-full min-w-0 flex-col gap-3.5 rounded-[20px] p-[18px]", p.state === "late" && "shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--warning)_35%,transparent),inset_0_1px_0_var(--glass-hi),var(--glass-shadow)]")}>
                  <div className="flex items-start gap-3">
                    <IconCircle icon={goalIcon(g.icon)} color={st.color} />
                    <div className="grid min-w-0 flex-1 grid-cols-1 gap-0.5">
                      <h2 className="truncate text-[15px] font-semibold">{g.name}</h2>
                      <span className="truncate text-[13px] text-muted-foreground">
                        {g.tracking === "ACCOUNT" ? `Conta vinculada · ${linked || "—"}` : `Aportes manuais · ${g.contributions.length} aportes`}
                      </span>
                    </div>
                    <span className={cn("shrink-0", st.badge)}>{st.label}</span>
                  </div>
                  <div className="grid gap-2">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="num text-[23px] font-semibold tracking-[-0.03em]">{hide(brl(g.current))}</span>
                      <span className="num text-[13px] text-muted-foreground">de {hide(brl(g.targetAmount))}</span>
                    </div>
                    <Bar value={p.pct} state={p.state === "late" ? "warn" : "ok"} className="h-2" />
                    <span className="num text-xs text-muted-foreground">{pct(p.pct)} concluído</span>
                  </div>
                  <div className="grid grid-cols-3 rounded-[14px] bg-(--glass-2)">
                    {[
                      ["Restante", brl(p.remaining)],
                      ["Prazo", dateBR(g.deadline)],
                      ["Por mês", p.state === "done" ? "—" : brl(p.monthlyNeeded)],
                    ].map(([k, v], i) => (
                      <div key={k} className={cn("grid min-w-0 gap-1 px-3 py-2.5", i > 0 && "shadow-[-1px_0_0_var(--glass-b)]")}>
                        <span className={OVERLINE}>{k}</span>
                        <span className={cn("num truncate text-[13px] font-medium", k === "Por mês" && p.state === "late" && "text-warning")}>{(k !== "Prazo") ? hide(v) : v}</span>
                      </div>
                    ))}
                  </div>
                  <div className="mt-auto flex items-center gap-2">
                    {g.tracking === "CONTRIBUTIONS" && p.state !== "done" && (
                      <Link href={`/metas?aporte=${g.id}`} className={buttonVariants()}>
                        <Plus />
                        Novo aporte
                      </Link>
                    )}
                    <Link href={`/metas?editar=${g.id}`} className={buttonVariants({ variant: "ghost", className: "ml-auto" })}>
                      <Pencil />
                      Editar
                    </Link>
                  </div>
                </article>
                </SwipeRow>
              )
            })}
          </div>
        </>
      )}

      {sp.nova && (
        <RouteDialog closeHref="/metas" title="Nova Meta" description="Valor alvo, prazo e como acompanhar o progresso.">
          <GoalForm accounts={active} action={saveAndClose} />
        </RouteDialog>
      )}

      {contributeTo && (
        <RouteDialog closeHref="/metas" title="Novo Aporte" description={<>{contributeTo.g.name} · <span className="num">{hide(brl(contributeTo.g.current))} de {hide(brl(contributeTo.g.targetAmount))}</span></>}>
          <form action={contributeAndClose} className="grid gap-4">
            <input type="hidden" name="goalId" value={contributeTo.g.id} />
            <div className="grid grid-cols-2 gap-3">
              <Field label="Valor (R$)">
                <input type="number" name="amount" required step="0.01" inputMode="decimal" placeholder="0,00" className={cn(fieldClass, "num h-11 text-lg font-semibold")} />
              </Field>
              <Field label="Data">
                <DateInput name="date" required defaultValue={now} className="h-11" />
              </Field>
            </div>
            <Field label="Nota (opcional)">
              <input name="note" maxLength={1000} placeholder="Ex.: parte do 13º" className={fieldClass} />
            </Field>
            <p className="rounded-[14px] bg-(--glass-2) p-3 text-xs text-muted-foreground">
              Faltam <span className="num">{hide(brl(contributeTo.p.remaining))}</span> · hoje o aporte necessário é <span className="num">{hide(brl(contributeTo.p.monthlyNeeded))}</span>/mês.
            </p>
            <FormActions>
              <CancelLink href="/metas" />
              <Button type="submit" size="lg">Registrar aporte</Button>
            </FormActions>
          </form>
        </RouteDialog>
      )}

      {editing && (
        <RouteSheet closeHref="/metas" title="Editar Meta" description={editing.g.name}>
          <div className="grid gap-6">
            <GoalForm goal={editing.g} accounts={active} action={saveAndClose} footer={false} />
            {editing.g.contributions.length > 0 && (
              <section className="grid gap-2">
                <h3 className={OVERLINE}>Aportes</h3>
                <ul className="grid rounded-[14px] bg-(--glass-2) text-sm">
                  {editing.g.contributions.map((c) => (
                    <li key={c.id} className="flex items-center justify-between gap-2 border-b border-(--glass-b) px-3 py-2 last:border-0">
                      <span className="num text-muted-foreground">{dateBR(c.date)}</span>
                      <Money value={c.amount} className="ml-auto font-medium" />
                      <form action={deleteContribution}>
                        <input type="hidden" name="id" value={c.id} />
                        <Button type="submit" variant="ghost" size="icon-sm" aria-label={`Remover aporte de ${dateBR(c.date)}`}>
                          <Trash2 />
                        </Button>
                      </form>
                    </li>
                  ))}
                </ul>
              </section>
            )}
            <form id="archive-goal" action={archiveAndClose}>
              <input type="hidden" name="id" value={editing.g.id} />
            </form>
            {/* os botões do rodapé acionam os formulários acima pelo atributo `form` */}
            <FormActions
              start={
                <Button type="submit" form="archive-goal" variant="destructive" size="lg">
                  Arquivar meta
                </Button>
              }
            >
              <CancelLink href="/metas" />
              <Button type="submit" form="goal-form" size="lg">Salvar meta</Button>
            </FormActions>
          </div>
        </RouteSheet>
      )}
    </div>
  )
}
