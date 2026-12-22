import { Seg, SegLink } from "@/components/seg"
import { desc } from "drizzle-orm"
import { Archive, Banknote, ChartPie, ChevronRight, CircleAlert, CircleCheck, CreditCard as CreditCardIcon, Landmark, Link2, Pencil, PiggyBank, Plus, RefreshCw, ShieldCheck, Wallet } from "@/components/icons"
import { Tip } from "@/components/ui/tooltip"
import Link from "next/link"
import { redirect } from "next/navigation"
import { CardHead } from "@/app/(app)/investimentos/shared"
import { AccountAvatar } from "@/components/account-avatar"
import { AccountFields } from "@/components/account-fields"
import { CreditCard } from "@/components/credit-card"
import { CancelLink, Empty, Field, fieldClass, FormActions, IconCircle, Money, PageTitle } from "@/components/bits"
import { FormSelect } from "@/components/form-select"
import { InlineName } from "@/components/inline-name"
import { RouteDialog } from "@/components/route-overlay"
import { SyncButton } from "@/components/shell-client"
import { Button, buttonVariants } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { db, institutions, syncRuns } from "@/db"
import { ACCOUNT_ORDERS, ACCOUNT_TYPES, accountOrder, accountSubline, groupAccounts, isClosedInvestment, type PortfolioRow } from "@/lib/account-types"
import { accountLook } from "@/lib/banks"
import { ago } from "@/lib/format"
import { listAccounts, withParams } from "@/lib/queries"
import { cn } from "@/lib/utils"
import { AccountEditSheet } from "./account-edit"
import { ConnectionDialog } from "./connection-dialog"
import { addInstitution, createManualAccount, renameAccount, syncNow } from "./actions"

// A sincronização manual roda dentro da Server Action desta página
export const maxDuration = 60

const TYPES = ACCOUNT_TYPES
// estado da sincronização: rótulo, selo tingido (.tag) e ponto
const RUN = {
  OK: ["OK", "tag border-income/30 bg-income/10 text-income", "bg-income"],
  PARTIAL: ["Parcial", "tag border-warning/30 bg-warning/10 text-warning", "bg-warning"],
  ERROR: ["Erro", "tag border-expense/30 bg-expense/10 text-expense", "bg-expense"],
  RUNNING: ["Rodando", "tag border-primary/30 bg-primary/10 text-primary", "bg-primary"],
} as const
// ícone e título (Title Case) de cada grupo de contas
const GROUP = {
  CHECKING: { icon: Wallet, title: "Contas Correntes" },
  CREDIT_CARD: { icon: CreditCardIcon, title: "Cartões de Crédito" },
  SAVINGS_INVESTMENT: { icon: PiggyBank, title: "Poupança e Investimentos" },
  CASH: { icon: Banknote, title: "Dinheiro" },
} as const
const OVERLINE = "font-mono text-[10.5px] leading-[14px] font-medium tracking-[0.09em] text-muted-foreground uppercase"
// célula da faixa de resumo do Grafite (a de Limites e Relatórios)
const CELL = "grid content-start gap-2 px-4 py-4 shadow-[-1px_0_0_var(--glass-b),0_-1px_0_var(--glass-b)] sm:gap-2.5 sm:px-5 sm:py-[18px]"
// linha de lista dentro do card (vidro): divisória, hover em --glass-2
const ROW = "relative flex min-h-14 items-center gap-3 border-b px-5 py-2.5 transition-colors duration-150 last:border-0 hover:bg-(--glass-2)"
const FOCUS = "focus-visible:ring-3 focus-visible:ring-ring/40 focus-visible:outline-none focus-visible:ring-inset"
const when = (d: Date | null) => (d ? d.toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", dateStyle: "short", timeStyle: "short" }) : "nunca")

async function addAndClose(form: FormData) {
  "use server"
  await addInstitution(form)
  redirect("/contas")
}
async function createAccountAndClose(form: FormData) {
  "use server"
  await createManualAccount(form)
  redirect("/contas")
}

export const metadata = { title: "Contas" }

export default async function ConnectionsPage({ searchParams }: PageProps<"/contas">) {
  const sp = await searchParams
  const [insts, accs, runs] = await Promise.all([db.select().from(institutions), listAccounts(), db.select().from(syncRuns).orderBy(desc(syncRuns.startedAt)).limit(8)])
  const last = runs[0]
  const editing = accs.find((a) => a.id === Number(sp.editar))
  const viewing = insts.find((i) => i.id === Number(sp.detalhe))
  const order = accountOrder(sp.ordem)
  const { groups, archived } = groupAccounts(accs, order)
  const here = (patch: Record<string, string | number | undefined>) => `/contas${withParams(sp, patch)}`

  // Resumo geral: patrimônio e como ele se divide (contas ativas; cartão entra com a fatura aberta como dívida)
  const active = accs.filter((a) => !a.archived)
  const sum = (types: string[]) => active.filter((a) => types.includes(a.type)).reduce((t, a) => t + a.balance, 0)
  const summary = [
    { label: "Patrimônio", hint: "Tudo somado", value: active.reduce((t, a) => t + a.balance, 0), icon: Landmark, color: "#0ea5e9" },
    { label: "Disponível", hint: "Contas correntes e dinheiro", value: sum(["CHECKING", "CASH"]), icon: Wallet, color: "#22c55e" },
    { label: "Investido", hint: "Poupança e investimentos", value: sum(["SAVINGS_INVESTMENT"]), icon: PiggyBank, color: "#8b5cf6" },
    { label: "Cartões", hint: "Fatura aberta", value: sum(["CREDIT_CARD"]), icon: CreditCardIcon, color: "#f43f5e" },
  ]

  // A linha inteira é um link para o detalhe; o nome (renomear) e o lápis (editar) ficam por cima (z-10)
  const AccountRow = ({ a }: { a: (typeof accs)[number] }) => (
    <div className={ROW}>
      <Link href={`/contas/${a.id}`} className={cn("absolute inset-0", FOCUS)} aria-label={`Abrir ${a.name}`} />
      <AccountAvatar look={accountLook(a)} size={36} className="rounded-[10px]" />
      <span className="grid min-w-0 flex-1">
        <InlineName id={a.id} value={a.name} action={renameAccount} label="conta" className="text-sm font-medium" />
        <span className="flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground">
          <span className="truncate">{accountSubline(a)}</span>
          {a.isEmergencyReserve && (
            <span className="tag h-5 shrink-0 px-1.5">
              <ShieldCheck className="size-3" />
              Reserva
            </span>
          )}
        </span>
      </span>
      <Money value={a.balance} className="text-sm font-medium" />
      <Tip label={`Editar ${a.name}`}><Link href={here({ editar: a.id })} scroll={false} className={cn(buttonVariants({ variant: "ghost", size: "icon-sm" }), "relative z-10 size-10 md:size-8")} aria-label={`Editar ${a.name}`}>
        <Pencil />
      </Link></Tip>
    </div>
  )

  // Cartões ativos: o cartão na cor do banco (fatura, limite, vencimento); arquivados continuam como linha
  const AccountCard = ({ a }: { a: (typeof accs)[number] }) => (
    <CreditCard
      look={accountLook(a)}
      name={<InlineName id={a.id} value={a.name} action={renameAccount} label="conta" />}
      label={a.name}
      balance={a.balance}
      creditLimit={a.creditLimit}
      availableCreditLimit={a.availableCreditLimit}
      billDueDate={a.billDueDate}
      href={`/contas/${a.id}`}
    >
      <Tip label={`Editar ${a.name}`}><Link href={here({ editar: a.id })} scroll={false} className="relative z-10 grid size-10 shrink-0 place-items-center rounded-lg hover:bg-black/10 md:size-8 [&_svg]:size-4" aria-label={`Editar ${a.name}`}>
        <Pencil />
      </Link></Tip>
    </CreditCard>
  )

  const PortfolioLine = ({ p }: { p: PortfolioRow }) => (
    <Link href="/investimentos" className={cn(ROW, FOCUS)}>
      <IconCircle icon={ChartPie} color="#8b5cf6" className="size-9 rounded-[10px]" />
      <span className="grid min-w-0 flex-1">
        <span className="truncate text-sm font-medium">{p.name}</span>
        <span className="text-xs text-muted-foreground">
          {p.count} {p.count === 1 ? "ativo" : "ativos"}
        </span>
      </span>
      <Money value={p.balance} className="text-sm font-medium" />
      <ChevronRight className="size-4 text-muted-foreground" />
    </Link>
  )

  return (
    <div className="grid gap-5">
      <PageTitle title="Contas" description="Resumo geral. Clique numa conta para ver os detalhes e o histórico de transações.">
        <Link href="/contas?conta=1" className={buttonVariants({ variant: "outline" })}>
          <Banknote />
          Conta manual
        </Link>
        <Link href="/contas?conexao=1" className={buttonVariants()}>
          <Plus />
          Adicionar conexão
        </Link>
      </PageTitle>

      {/* faixa de resumo do Grafite (2×2 no celular) */}
      <section className="glass grid grid-cols-2 overflow-hidden rounded-[22px] sm:grid-cols-4" aria-label="Resumo das contas">
        {summary.map((k) => (
          <div key={k.label} className={CELL}>
            <span className="flex min-w-0 items-center gap-2 sm:gap-2.5">
              <IconCircle icon={k.icon} color={k.color} className="size-7 shrink-0 rounded-[9px] sm:size-[34px] sm:rounded-[10px] [&_svg]:size-3.5 sm:[&_svg]:size-4" />
              <span className={OVERLINE}>{k.label}</span>
            </span>
            <Money value={k.value} className="text-[19px] font-semibold tracking-[-0.03em] max-[359px]:text-[17px] sm:text-[23px]" />
            <span className="text-xs text-muted-foreground">{k.hint}</span>
          </div>
        ))}
      </section>

      <Card className="flex-row flex-wrap items-center gap-4 px-5 py-4">
        {last?.status === "ERROR" ? <IconCircle icon={CircleAlert} color="var(--expense)" /> : <IconCircle icon={CircleCheck} color="var(--income)" />}
        <div className="grid min-w-56 flex-1">
          <span className="font-medium">
            {last ? `Última sincronização ${last.finishedAt ? ago(last.finishedAt) : "em andamento"} (${last.trigger === "CRON" ? "automática" : "manual"})` : "Nenhuma sincronização ainda"}
          </span>
          <span className="text-sm text-muted-foreground">
            <span className="num">{insts.length}</span> {insts.length === 1 ? "conexão" : "conexões"} · <span className="num">{active.filter((a) => !isClosedInvestment(a)).length}</span> contas ativas · sincronização automática 1x por dia
          </span>
        </div>
        <form action={syncNow}>
          <SyncButton />
        </form>
      </Card>

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
        <div className="grid min-w-0 gap-4">
          {accs.length === 0 ? (
            <Empty
              icon={Landmark}
              title="Nenhuma conta ainda"
              action={
                <div className="flex flex-wrap justify-center gap-2">
                  <Link href="/contas?conexao=1" className={buttonVariants()}><Plus />Adicionar conexão</Link>
                  <Link href="/contas?conta=1" className={buttonVariants({ variant: "outline" })}><Banknote />Conta manual</Link>
                </div>
              }
            >
              Conecte um banco pelo MeuPluggy ou crie uma conta manual para dinheiro em espécie e contas sem Open Finance.
            </Empty>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className={OVERLINE}>Ordenar por</h2>
                <Seg as="nav" aria-label="Ordenar contas">
                  {(Object.keys(ACCOUNT_ORDERS) as (keyof typeof ACCOUNT_ORDERS)[]).map((k) => (
                    <SegLink key={k} href={here({ ordem: k === "saldo" ? undefined : k })} scroll={false} aria-current={k === order ? "true" : undefined}>
                      {ACCOUNT_ORDERS[k]}
                    </SegLink>
                  ))}
                </Seg>
              </div>
              {groups.map((g) => (
                <Card key={g.type} className="@container gap-0 pb-0">
                  <div className="px-5 pb-4">
                    <CardHead icon={GROUP[g.type].icon} title={GROUP[g.type].title}>
                      <Money value={g.total} className="text-[15px] font-semibold" />
                    </CardHead>
                  </div>
                  {g.type === "CREDIT_CARD" ? (
                    <div className="grid gap-3 px-5 pb-5 @lg:grid-cols-2">
                      {g.rows.map((r) => ("portfolio" in r ? null : <AccountCard key={r.id} a={r} />))}
                    </div>
                  ) : (
                    <div className="border-t">
                      {g.rows.map((r) => ("portfolio" in r ? <PortfolioLine key="portfolio" p={r} /> : <AccountRow key={r.id} a={r} />))}
                    </div>
                  )}
                </Card>
              ))}
              {archived.length > 0 && (
                <details className="group glass overflow-hidden rounded-[22px]">
                  <summary className="flex min-h-12 cursor-pointer items-center gap-2 px-5 text-sm font-medium text-muted-foreground select-none hover:text-foreground">
                    <Archive className="size-4" />
                    Arquivadas <span className="num">({archived.length})</span>
                    <ChevronRight className="ml-auto size-4 transition-transform group-open:rotate-90" />
                  </summary>
                  <div className="border-t opacity-70">
                    {archived.map((a) => <AccountRow key={a.id} a={a} />)}
                  </div>
                </details>
              )}
            </>
          )}
        </div>

        <div className="grid min-w-0 gap-4">
          <Card className="gap-0 pb-0">
            <div className="px-5 pb-4">
              <CardHead icon={Link2} title="Conexões">
                <Tip label="Adicionar conexão"><Link href="/contas?conexao=1" className={cn(buttonVariants({ variant: "ghost", size: "icon-sm" }), "size-10 md:size-8")} aria-label="Adicionar conexão">
                  <Plus />
                </Link></Tip>
              </CardHead>
            </div>
            <div className="border-t">
              {insts.length === 0 && (
                <p className="px-5 py-4 text-sm text-muted-foreground">
                  Nenhuma conexão. Conecte o MeuPluggy na sua aplicação da Pluggy e cadastre o Item ID.{" "}
                  <Link href="/contas?conexao=1" className="font-medium text-primary underline-offset-4 hover:underline">Adicionar conexão</Link>
                </p>
              )}
              {insts.map((i) => {
                // Conta "ativa" = não arquivada e não é ativo zerado (aplicação já resgatada que o Open Finance continua mandando)
                const n = accs.filter((a) => a.institutionId === i.id && !a.archived && !isClosedInvestment(a)).length
                return (
                  <Link
                    key={i.id}
                    href={here({ detalhe: i.id })}
                    scroll={false}
                    className={cn("group/conn flex min-h-16 items-center gap-3 border-b px-5 py-3 transition-colors duration-150 last:border-0 hover:bg-(--glass-2)", FOCUS)}
                  >
                    <AccountAvatar look={accountLook({ name: i.name })} size={36} className="rounded-[10px]" />
                    <span className="grid min-w-0 flex-1 gap-0.5">
                      <span className="flex min-w-0 items-center gap-2">
                        <span className="truncate text-sm font-medium">{i.name}</span>
                        <span className={cn("shrink-0", i.error ? RUN.ERROR[1] : RUN.OK[1])}>{i.error ? "Com erro" : "Ativa"}</span>
                      </span>
                      <span className="truncate text-xs text-muted-foreground">
                        <span className="num">{n}</span> {n === 1 ? "conta ativa" : "contas ativas"} · sincronizado {i.lastSyncedAt ? ago(i.lastSyncedAt) : "nunca"}
                      </span>
                    </span>
                    <ChevronRight className="size-4 shrink-0 text-muted-foreground transition-transform duration-150 group-hover/conn:translate-x-0.5" aria-hidden />
                  </Link>
                )
              })}
            </div>
          </Card>

          <Card className="gap-0 pb-0">
            <div className="px-5 pb-4">
              <CardHead icon={RefreshCw} title="Histórico de Sincronizações" />
            </div>
            <div className="border-t">
              {runs.length === 0 && <p className="px-5 py-4 text-sm text-muted-foreground">Nenhuma sincronização ainda.</p>}
              {runs.map((r) => {
                const [label, badge, dot] = RUN[r.status as keyof typeof RUN] ?? RUN.RUNNING
                return (
                  <div key={r.id} className="flex items-start gap-3 border-b px-5 py-2.5 last:border-0">
                    <span className={cn("mt-2 size-2 shrink-0 rounded-full", dot)} />
                    <span className="grid min-w-0 flex-1 gap-1">
                      <span className="flex flex-wrap items-center gap-2 text-sm font-medium">
                        <span className="num">{when(r.startedAt)}</span>
                        <span className="tag">{r.trigger === "CRON" ? "Automática" : "Manual"}</span>
                      </span>
                      {r.error && <span className="text-xs break-words text-muted-foreground">{r.error}</span>}
                    </span>
                    <span className={cn("shrink-0", badge)}>{label}</span>
                  </div>
                )
              })}
            </div>
          </Card>
        </div>
      </div>

      {sp.conexao && (
        <RouteDialog closeHref="/contas" title="Adicionar Conexão" description="Cole o Item ID gerado na sua aplicação da Pluggy (não o do site meu.pluggy.ai).">
          <form action={addAndClose} className="grid gap-4">
            <Field label="Item ID" hint="dashboard.pluggy.ai › sua aplicação › Ir para Demo › ⋮ › Copiar Item ID.">
              <input name="pluggyItemId" required placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx" pattern="[0-9a-fA-F-]{36}" className={cn(fieldClass, "font-mono")} />
            </Field>
            <details className="group text-xs text-muted-foreground">
              <summary className="flex w-fit items-center gap-1.5 font-medium transition-colors hover:text-foreground"><ChevronRight className="size-3.5 transition-transform duration-200 group-open:rotate-90" />Como configurar</summary>
              <ol className="mt-2 list-decimal space-y-1 pl-5">
                <li>Em meu.pluggy.ai, crie sua conta e conecte seus bancos (consentimento Open Finance).</li>
                <li>Em dashboard.pluggy.ai, crie uma aplicação e coloque o Client ID/Secret no ambiente.</li>
                <li>Na aplicação, clique em “Ir para Demo”, conecte o conector MeuPluggy e autorize com a sua conta do MeuPluggy.</li>
                <li>No menu ⋮ do Demo, use “Copiar Item ID”, cole aqui e clique em “Sincronizar”. O ID que aparece no site meu.pluggy.ai não funciona (HTTP 404).</li>
              </ol>
            </details>
            <FormActions>
              <CancelLink href="/contas" />
              <Button type="submit" size="lg">Adicionar conexão</Button>
            </FormActions>
          </form>
        </RouteDialog>
      )}

      {sp.conta && (
        <RouteDialog closeHref="/contas" title="Nova Conta Manual" description="Para dinheiro em espécie ou contas sem Open Finance.">
          <form action={createAccountAndClose} className="grid gap-4">
            <AccountFields defaultBank={null} defaultColor={null} placeholder="Ex.: Carteira" />
            <div className="grid grid-cols-2 gap-3">
              <Field label="Tipo">
                <FormSelect name="type" defaultValue="CASH" options={Object.entries(TYPES).map(([value, label]) => ({ value, label }))} />
              </Field>
              <Field label="Saldo inicial (R$)">
                <input type="number" name="openingBalance" step="0.01" placeholder="0,00" className={fieldClass} />
              </Field>
            </div>
            <FormActions>
              <CancelLink href="/contas" />
              <Button type="submit" size="lg">Criar conta</Button>
            </FormActions>
          </form>
        </RouteDialog>
      )}

      {/* A edição aberta pelo modal da conexão o substitui; fechar a edição volta para ele (o ?detalhe= fica na URL) */}
      {viewing && !editing && <ConnectionDialog inst={viewing} accounts={accs.filter((a) => a.institutionId === viewing.id)} href={here} />}
      {editing && <AccountEditSheet account={editing} closeHref={here({ editar: undefined })} />}
    </div>
  )
}
