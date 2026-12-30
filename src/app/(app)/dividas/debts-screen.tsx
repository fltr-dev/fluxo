"use client"

import { useSearchParams } from "next/navigation"
import { Suspense, use, useCallback, useEffect, useRef, useState } from "react"
import { toast } from "sonner"
import { Seg } from "@/components/seg"
import { actionError } from "@/components/swipe-row"
import { DateInput } from "@/components/date-input"
import { Calendar, CalendarDays, Check, CircleAlert, HandCoins, Link2, Pencil, Plus, Sparkles, Wallet } from "@/components/icons"
import Link from "next/link"
import { Bar, Empty, Field, FormActions, PageTitle, hide } from "@/components/bits"
import { goShallow, RouteDialog, RouteSheet, ShallowLink } from "@/components/route-overlay"
import { Button, buttonVariants } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { addDays, monthOf } from "@/lib/domain/dates"
import { delayLabel, dueBetween, payDelay, payoffMonth, recurrenceLabel, round2, salaryOn, scheduleLabel, type DueRow, type SalaryModel } from "@/lib/domain/debts"
import type { DebtView, PaymentMatch } from "@/lib/debts"
import { brl, dateBR, dayMonth, monthLabel } from "@/lib/format"
import { cn } from "@/lib/utils"
import { archiveDebtAction, deleteDebtAction, payDebt, saveDebt, undoDebtPayment } from "./actions"
import { DebtForm, EMPTY_DEBT, MoneyInput, type DebtFormValue } from "./debt-form"
import { DebtAvatar, StatusBadge } from "./shared"

// Tela inteira no cliente: os dados de todas as dívidas já estão aqui, então abas, painel e modais (?aba, ?ver, ?pagar…)
// abrem na hora, só trocando a URL. O servidor volta a trabalhar apenas ao gravar.

type Matches = Promise<Record<number, PaymentMatch[]>>
type Url = (params?: Record<string, string | number>) => string

/**
 * Fecha ou troca o modal depois de gravar, só quando os dados novos já chegaram à tela: trocar a URL antes faz o
 * Next.js descartar a resposta da ação e buscar tudo de novo (mais 1 s de espera).
 */
function useGoAfterSave(views: DebtView[]) {
  const shown = useRef(views)
  const waiting = useRef<{ href: string; from: DebtView[] } | null>(null)
  const flush = useCallback(() => {
    const w = waiting.current
    if (!w || shown.current === w.from) return
    waiting.current = null
    goShallow(w.href)
  }, [])
  useEffect(() => {
    shown.current = views
    flush()
  }, [views, flush])
  // quem chama guardou esta função ao enviar: `views` aqui são os dados de antes de gravar
  return (href: string) => {
    waiting.current = { href, from: views }
    flush()
  }
}

/** Roda a ação do formulário; se falhar, avisa e deixa tudo como estava para tentar de novo. */
const attempt = async (run: () => Promise<void>) => {
  try {
    await run()
  } catch (e) {
    toast.error(actionError(e))
  }
}

const TABS = [
  { id: "abertas", label: "Em aberto" },
  { id: "quitadas", label: "Quitadas" },
  { id: "todas", label: "Todas" },
] as const

const intParam = (v: string | null) => {
  const n = Number(v)
  return Number.isInteger(n) && n > 0 ? n : undefined
}

function formValue(v: DebtView): DebtFormValue {
  const open = v.ev.rows.filter((r) => !r.paidOn)
  const s = v.schedule
  const d = v.debt
  const flex = s.kind === "NONE" && v.ev.rows.every((r) => r.paidOn)
  return {
    id: d.id,
    creditor: d.creditor,
    relation: d.relation ?? "",
    description: d.description ?? "",
    items: v.items.map(({ description, quantity, unitAmount, date }) => ({ description, quantity, unitAmount, date: date ?? undefined })),
    mode: d.recurUnit ? "RECUR" : flex ? "FLEX" : open.length <= 1 ? "LUMP" : "INSTALLMENTS",
    recur: {
      every: d.recurEvery ?? 1,
      unit: d.recurUnit ?? "MONTH",
      label: d.recurLabel ?? v.items[0]?.description ?? "",
      amount: d.recurAmount ?? v.items[0]?.unitAmount ?? 0,
      start: v.items[0]?.date ?? "",
      next: d.recurNext,
      end: d.recurEnd ?? "",
    },
    paidDates: v.ev.rows.filter((r) => d.recurUnit && r.paidOn && r.dueOverride).map((r) => r.dueOverride!),
    installments: Math.max(1, open.length),
    kind: s.kind,
    day: s.day ?? 5,
    offsetDays: s.offsetDays,
    date: open[0]?.due ?? s.date ?? "",
    remindDaysBefore: v.debt.remindDaysBefore ?? -1,
  }
}

/** "A cada 2 semanas" na recorrente; senão a regra de vencimento. */
const ruleLabel = (v: DebtView) => (v.debt.recurUnit && v.debt.recurEvery ? recurrenceLabel({ every: v.debt.recurEvery, unit: v.debt.recurUnit }) : scheduleLabel(v.schedule))
const installmentOf = (v: DebtView, r: DueRow) => `${r.number} de ${v.ev.rows.length}`
const dueText = (r: DueRow) => (r.due ? `${dayMonth(r.due)}${r.estimated ? " (previsto)" : ""}` : "sem data")

/** "3 dias de antecedência" (verde) ou "2 dias de atraso" (vermelho). */
const Delay = ({ days }: { days: number }) => <span className={cn("text-xs font-medium", days < 0 ? "text-income" : days > 0 ? "text-expense" : "text-muted-foreground")}>{delayLabel(days).replace(/^n/, "N")}</span>

function DebtCard({ v, url }: { v: DebtView; url: Url }) {
  const { debt, ev } = v
  const pctPaid = ev.total ? ev.paid / ev.total : 0
  const next = ev.next
  const summary = debt.description || debt.recurLabel || v.items.map((i) => i.description).join(", ")
  return (
    <article className={cn("glass grid min-w-0 grid-cols-1 gap-3.5 rounded-[20px] p-[18px]", ev.status === "overdue" && "shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--expense)_35%,transparent),inset_0_1px_0_var(--glass-hi),var(--glass-shadow)]")}>
      <div className="flex items-start gap-3">
        <DebtAvatar creditor={debt.creditor} />
        <div className="grid min-w-0 flex-1 grid-cols-1 gap-0.5">
          <div className="flex flex-wrap items-center gap-2">
            <ShallowLink href={url({ ver: debt.id })} className="truncate text-[15px] font-semibold hover:underline" title={debt.creditor}>
              {debt.creditor}
            </ShallowLink>
            {debt.relation && <span className="inline-flex h-[22px] items-center rounded-[7px] bg-(--glass-2) px-2 text-[11px] font-medium text-muted-foreground">{debt.relation}</span>}
            <StatusBadge status={ev.status} />
          </div>
          <p className="truncate text-[13px] text-muted-foreground" title={summary}>{summary}</p>
        </div>
        <div className="shrink-0 text-right whitespace-nowrap">
          <div className="num text-base font-semibold">{hide(brl(ev.remaining))}</div>
          <div className="num text-xs text-muted-foreground">{hide(ev.paid > 0 ? `de ${brl(ev.total)}` : "em aberto")}</div>
        </div>
      </div>

      {v.items.length > 1 && !debt.recurUnit && (
        <ul className="grid grid-cols-1 gap-1 rounded-[14px] bg-(--glass-2) px-3.5 py-2.5 text-[13px]">
          {v.items.map((i) => (
            <li key={i.id} className="flex justify-between gap-3">
              <span className="truncate" title={i.description}>
                {i.quantity > 1 && <span className="tabular-nums">{i.quantity}× </span>}
                {i.description}
              </span>
              <span className="shrink-0 whitespace-nowrap text-muted-foreground tabular-nums">{hide(brl(i.quantity * i.unitAmount))}</span>
            </li>
          ))}
        </ul>
      )}

      <Bar value={pctPaid} state={ev.status === "overdue" ? "over" : "ok"} className="h-1.5" />

      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[13px] text-muted-foreground">
        <span className="inline-flex items-center gap-1.5">
          <CalendarDays className="size-4" />
          {ruleLabel(v)}
        </span>
        {next ? (
          <span>
            Próxima: <b className="font-semibold text-foreground">{dueText(next)}</b> · {hide(brl(next.amount))} · {installmentOf(v, next)}
          </span>
        ) : ev.remaining > 0 ? (
          <span>Pagamento livre</span>
        ) : (
          <span>Quitada</span>
        )}
        <span className="ml-auto flex gap-2">
          {ev.remaining > 0 && (
            <ShallowLink href={url({ pagar: debt.id, ...(next && { parcela: next.id }) })} className={buttonVariants({ size: "sm" })}>
              <Wallet /> Registrar pagamento
            </ShallowLink>
          )}
          <ShallowLink href={url({ ver: debt.id })} className={buttonVariants({ size: "sm", variant: "ghost" })}>
            Detalhes
          </ShallowLink>
        </span>
      </div>
    </article>
  )
}

/** "Encontramos uma saída…": vincula a transação e marca a próxima parcela como paga, sem sair do painel. */
function Suggestion({ v, row, matches }: { v: DebtView; row: DueRow; matches: Matches }) {
  const found = use(matches)[row.id]?.[0]
  if (!found) return null
  return (
    <form action={(f) => attempt(() => payDebt(f))} className="flex items-start gap-3 rounded-xl border border-primary/30 bg-primary/5 p-3.5 text-sm">
      <input type="hidden" name="debtId" value={v.debt.id} />
      <input type="hidden" name="installmentId" value={row.id} />
      <input type="hidden" name="amount" value={row.amount} />
      <input type="hidden" name="date" value={found.date} />
      <input type="hidden" name="transactionId" value={found.id} />
      <Link2 className="mt-0.5 size-4 shrink-0 text-primary" />
      <div className="grid flex-1 gap-1.5">
        <span>
          Encontramos uma saída de <b className="tabular-nums">{hide(brl(-found.amount))}</b> em {dateBR(found.date)} ({found.description}). Foi o pagamento da parcela {installmentOf(v, row)}?
        </span>
        <Button type="submit" size="sm" className="justify-self-start">
          Vincular e marcar como paga
        </Button>
      </div>
    </form>
  )
}

function DetailSheet({ v, matches, url }: { v: DebtView; matches: Matches; url: Url }) {
  const { debt, ev } = v
  const nextOpen = ev.rows.find((r) => !r.paidOn)
  return (
    <RouteSheet shallow closeHref={url()} title={debt.creditor} description={[debt.relation, debt.description].filter(Boolean).join(" · ") || undefined}>
      <div className="grid grid-cols-1 gap-5">
        <div className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border bg-border">
          {[
            ["Restante", brl(ev.remaining), ""],
            ["Pago", brl(ev.paid), "text-income"],
            ["Total", brl(ev.total), ""],
            ["Vencimento", ruleLabel(v), ""],
          ].map(([l, val, cls]) => (
            <div key={l} className="grid gap-0.5 bg-card px-3.5 py-2.5">
              <span className="text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">{l}</span>
              <span className={cn("font-semibold tabular-nums", cls)}>{(l !== "Vencimento") ? hide(val) : val}</span>
            </div>
          ))}
        </div>

        {v.items.length > 0 && (
          <section className="grid gap-1">
            <h3 className="text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">Itens</h3>
            <ul className="divide-y rounded-xl border text-sm">
              {v.items.map((i) => (
                <li key={i.id} className="flex justify-between gap-3 px-3.5 py-2">
                  <span className="truncate" title={i.description}>
                    {i.date && <span className="text-muted-foreground tabular-nums">{dateBR(i.date)} · </span>}
                    {i.quantity > 1 && <span className="tabular-nums">{i.quantity}× </span>}
                    {i.description}
                  </span>
                  <span className="shrink-0 whitespace-nowrap tabular-nums">{hide(brl(i.quantity * i.unitAmount))}</span>
                </li>
              ))}
            </ul>
          </section>
        )}

        {nextOpen && v.schedule.kind !== "NONE" && (
          <Suspense fallback={null}>
            <Suggestion v={v} row={nextOpen} matches={matches} />
          </Suspense>
        )}

        <section className="grid gap-1">
          <h3 className="text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">{ev.rows.length ? "Parcelas e pagamentos" : "Pagamentos"}</h3>
          {ev.rows.length === 0 ? (
            <p className="rounded-xl border border-dashed p-4 text-center text-sm text-muted-foreground">Nenhum pagamento registrado ainda.</p>
          ) : (
            <ul className="divide-y rounded-xl border">
              {ev.rows.map((r) => (
                <li key={r.id} className="flex items-center gap-3 px-3.5 py-2.5 text-sm">
                  <span className={cn("grid size-6 shrink-0 place-items-center rounded-full border-2", r.paidOn ? "border-transparent bg-income/15 text-income" : r.id === ev.next?.id ? "border-primary" : "border-muted-foreground/30")}>{r.paidOn && <Check className="size-3.5" strokeWidth={3} />}</span>
                  <div className="grid min-w-0 flex-1">
                    <span className={cn("truncate font-medium", !r.paidOn && r.status !== "overdue" && r.id !== ev.next?.id && "font-normal text-muted-foreground")}>{v.schedule.kind === "NONE" && r.paidOn ? "Pagamento" : `Parcela ${r.number}`}</span>
                    <span className="text-xs text-muted-foreground">{r.paidOn ? `Paga em ${dateBR(r.paidOn)}` : r.due ? `Vence em ${dateBR(r.due)}${r.estimated ? " (previsto)" : ""}` : "Sem data"}</span>
                    {r.paidOn && r.due && <Delay days={payDelay(r.due, r.paidOn)!} />}
                    {r.transactionId && (
                      <Link href={`/transacoes?tx=${r.transactionId}`} className="inline-flex items-center gap-1 text-xs text-primary hover:underline">
                        <Link2 className="size-3" /> vinculada a uma transação
                      </Link>
                    )}
                    {!r.paidOn && r.status === "overdue" && <span className="text-xs font-medium text-expense">Em atraso</span>}
                    {!r.paidOn && r.id === ev.next?.id && r.status !== "overdue" && <span className="text-xs font-medium text-primary">Próxima</span>}
                  </div>
                  <b className="whitespace-nowrap tabular-nums">{hide(brl(r.amount))}</b>
                  {r.paidOn ? (
                    <form action={(f) => attempt(() => undoDebtPayment(f))}>
                      <input type="hidden" name="installmentId" value={r.id} />
                      <Button type="submit" variant="ghost" size="xs" aria-label="Desfazer pagamento">
                        Desfazer
                      </Button>
                    </form>
                  ) : (
                    <ShallowLink href={url({ pagar: debt.id, parcela: r.id })} className={buttonVariants({ variant: "outline", size: "xs" })}>
                      Pagar
                    </ShallowLink>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>

        <FormActions>
          <ShallowLink href={url({ editar: debt.id })} className={buttonVariants({ variant: "outline", size: "lg" })}>
            <Pencil /> Editar
          </ShallowLink>
          {ev.remaining > 0 && (
            <ShallowLink href={url({ pagar: debt.id, ...(nextOpen && { parcela: nextOpen.id }) })} className={buttonVariants({ size: "lg" })}>
              Registrar pagamento
            </ShallowLink>
          )}
        </FormActions>
      </div>
    </RouteSheet>
  )
}

/** Transações que parecem o pagamento da parcela, para vincular (chegam por streaming, depois do modal). */
function MatchOptions({ matches, installmentId, value, onChange }: { matches: Matches; installmentId: number; value: number | null; onChange: (id: number | null) => void }) {
  const found = use(matches)[installmentId]
  if (!found?.length) return null
  return (
    <fieldset className="grid gap-1.5">
      <legend className="mb-1 text-sm font-medium">Vincular a uma transação</legend>
      <label className="flex items-center gap-2.5 rounded-lg border px-3 py-2 text-sm">
        <input type="radio" name="transactionId" value="" checked={value === null} onChange={() => onChange(null)} />
        Não vincular
      </label>
      {found.map((t) => (
        <label key={t.id} className="flex items-center gap-2.5 rounded-lg border px-3 py-2 text-sm">
          <input type="radio" name="transactionId" value={t.id} checked={value === t.id} onChange={() => onChange(t.id)} />
          <span className="min-w-0 flex-1 truncate" title={t.description}>{t.description}</span>
          <span className="text-muted-foreground tabular-nums">{dateBR(t.date)}</span>
          <b className="whitespace-nowrap tabular-nums">{hide(brl(-t.amount))}</b>
        </label>
      ))}
    </fieldset>
  )
}

function PayDialog({ v, installmentId, matches, now, closeHref, goAfterSave }: { v: DebtView; installmentId?: number; matches: Matches; now: string; closeHref: string; goAfterSave: (href: string) => void }) {
  const open = v.ev.rows.filter((r) => !r.paidOn)
  const [ids, setIds] = useState(() => {
    const first = open.find((r) => r.id === installmentId) ?? v.ev.next ?? open[0]
    return first ? [first.id] : []
  })
  const chosen = open.filter((r) => ids.includes(r.id))
  const sumOf = (rows: DueRow[]) => round2(rows.reduce((t, r) => t + r.amount, 0))
  const [amount, setAmount] = useState(() => (chosen.length ? sumOf(chosen) : v.ev.remaining))
  const [date, setDate] = useState(now)
  const [transactionId, setTransactionId] = useState<number | null>(null)
  const several = chosen.length > 1
  const only = chosen.length === 1 ? chosen[0] : undefined

  // Trocar as parcelas volta o valor para a soma delas e solta a transação, que era da parcela de antes
  const choose = (next: number[]) => {
    setIds(next)
    setAmount(sumOf(open.filter((r) => next.includes(r.id))))
    setTransactionId(null)
  }
  const pay = (form: FormData) =>
    attempt(async () => {
      await payDebt(form)
      toast.success(several ? `${chosen.length} parcelas pagas` : "Pagamento registrado")
      goAfterSave(closeHref)
    })

  return (
    <RouteDialog shallow closeHref={closeHref} title="Registrar Pagamento" description={`${v.debt.creditor}${several ? ` · ${chosen.length} parcelas` : only ? ` · parcela ${installmentOf(v, only)}` : ""}`}>
      <form action={pay} className="grid grid-cols-1 gap-4">
        <input type="hidden" name="debtId" value={v.debt.id} />
        <input type="hidden" name="amount" value={amount} />
        {chosen.map((r) => (
          <input key={r.id} type="hidden" name="installmentId" value={r.id} />
        ))}
        {open.length > 1 && (
          <fieldset className="grid grid-cols-1 gap-1.5">
            <legend className="contents">
              <span className="mb-1.5 flex items-center justify-between text-sm font-medium">
                Parcelas
                <Button type="button" variant="ghost" size="sm" className="-mr-2 text-muted-foreground" onClick={() => choose(chosen.length === open.length ? [] : open.map((r) => r.id))}>
                  {chosen.length === open.length ? "Limpar seleção" : "Selecionar todas"}
                </Button>
              </span>
            </legend>
            <ul className="max-h-[min(15.5rem,38svh)] divide-y overflow-y-auto rounded-xl border">
              {open.map((r) => {
                const on = ids.includes(r.id)
                const delay = on && !r.estimated && date ? payDelay(r.due, date) : null
                return (
                  <li key={r.id}>
                    <label className={cn("flex min-h-12 cursor-pointer items-center gap-3 px-3.5 py-2 text-sm transition-colors duration-150 hover:bg-(--glass-2)", on && "bg-primary/6")}>
                      <input type="checkbox" checked={on} onChange={() => choose(on ? ids.filter((i) => i !== r.id) : [...ids, r.id])} />
                      <span className="grid min-w-0 flex-1">
                        <span className="font-medium">Parcela {r.number}</span>
                        <span className="text-xs text-muted-foreground">
                          {r.due ? `Vence em ${dateBR(r.due)}${r.estimated ? " (previsto)" : ""}` : "Sem data"}
                          </span>
                        {delay !== null && <Delay days={delay} />}
                      </span>
                      <b className="num font-semibold whitespace-nowrap">{hide(brl(r.amount))}</b>
                    </label>
                  </li>
                )
              })}
            </ul>
          </fieldset>
        )}
        <div className="grid grid-cols-2 gap-3">
          {several ? (
            <div className="grid content-start gap-1.5 text-sm font-medium">
              Total
              <output className="num flex h-9 items-center text-lg font-semibold">{hide(brl(amount))}</output>
              <span className="text-xs font-normal text-muted-foreground">Cada parcela é paga pelo valor dela.</span>
            </div>
          ) : (
            <Field label="Valor pago" hint={only ? (v.debt.recurUnit ? undefined : "Pagou diferente? O restante é redistribuído nas próximas parcelas.") : open.length ? "Escolha ao menos uma parcela." : `Falta pagar ${brl(v.ev.remaining)}.`}>
              <MoneyInput label="Valor pago" value={amount} onChange={setAmount} disabled={open.length > 0 && !only} />
            </Field>
          )}
          <Field label="Data do pagamento">
            <DateInput required value={date} onValueChange={setDate} name="date" max={now} />
          </Field>
        </div>
        {only && (
          <Suspense fallback={null}>
            <MatchOptions matches={matches} installmentId={only.id} value={transactionId} onChange={setTransactionId} />
          </Suspense>
        )}
        <FormActions>
          <ShallowLink href={closeHref} className={buttonVariants({ variant: "outline", size: "lg" })}>
            Cancelar
          </ShallowLink>
          <Button type="submit" size="lg" disabled={!(amount > 0) || (open.length > 0 && !chosen.length)}>
            {several ? `Confirmar ${chosen.length} pagamentos` : "Confirmar pagamento"}
          </Button>
        </FormActions>
      </form>
    </RouteDialog>
  )
}

export function DebtsScreen({ views, salary, matches, now }: { views: DebtView[]; salary: SalaryModel; matches: Matches; now: string }) {
  const sp = useSearchParams()
  const goAfterSave = useGoAfterSave(views)
  const tab = TABS.find((t) => t.id === sp.get("aba"))?.id ?? "abertas"
  /** Endereço nesta tela, mantendo a aba escolhida. */
  const url: Url = (params = {}) => {
    const q = new URLSearchParams({ ...(tab !== "abertas" && { aba: tab }), ...params } as Record<string, string>).toString()
    return q ? `/dividas?${q}` : "/dividas"
  }
  const open = views.filter((v) => v.ev.status !== "paid")
  const visible = views.filter((v) => (tab === "abertas" ? v.ev.status !== "paid" : tab === "quitadas" ? v.ev.status === "paid" : true))

  const list = views.map((v) => ({ debt: v.debt, ev: v.ev }))
  const upcoming = dueBetween(list, now, addDays(now, 30))
  const overdue = open.flatMap((v) => v.ev.overdue.map((row) => ({ v, row }))).sort((a, b) => a.row.due!.localeCompare(b.row.due!))
  const overdueSum = overdue.reduce((t, o) => t + o.row.amount, 0)
  const nextRow = dueBetween(list, now, "9999-12-31")[0]
  const paidThisMonth = views.flatMap((v) => v.ev.rows).filter((r) => r.paidOn && monthOf(r.paidOn) === monthOf(now)).reduce((t, r) => t + r.amount, 0)
  const remainingSum = open.reduce((t, v) => t + v.ev.remaining, 0)
  const payoff = payoffMonth(open.map((v) => v.ev))
  const salaryEvents = [monthOf(now), monthOf(addDays(now, 31))]
    .map((ym) => salaryOn(salary, ym))
    .filter((s) => s.expected && s.date >= now && s.date <= addDays(now, 30))
  const timeline = [
    ...upcoming.map(({ debt, row }) => ({ date: row.due!, kind: "debt" as const, debt, row })),
    ...salaryEvents.map((s) => ({ date: s.date, kind: "salary" as const })),
  ].sort((a, b) => a.date.localeCompare(b.date))

  const byId = new Map(views.map((v) => [v.debt.id, v]))
  const ver = byId.get(intParam(sp.get("ver")) ?? -1)
  const editar = byId.get(intParam(sp.get("editar")) ?? -1)
  const pagar = byId.get(intParam(sp.get("pagar")) ?? -1)

  const save = (form: FormData) =>
    attempt(async () => {
      const id = await saveDebt(form)
      goAfterSave(url({ ver: id }))
    })

  return (
    <div className="grid gap-5">
      <PageTitle title="Dívidas" description="O que você deve a pessoas e empresas fora do cartão: parcelas, vencimentos e lembretes.">
        <Link href="/calendario" className={buttonVariants({ variant: "outline" })}>
          <Calendar /> Calendário
        </Link>
        <ShallowLink href={url({ nova: 1 })} className={buttonVariants()}>
          <Plus /> Nova dívida
        </ShallowLink>
      </PageTitle>

      {views.length === 0 ? (
        <Empty icon={HandCoins} title="Nenhuma dívida cadastrada" action={<ShallowLink href={url({ nova: 1 })} className={buttonVariants()}><Plus />Cadastrar dívida</ShallowLink>}>
          Registre o que você deve a amigos, profissionais ou lojas. O fluxo calcula os vencimentos, avisa antes de vencer e mostra tudo no calendário.
        </Empty>
      ) : (
        <>
          <Card className="grid gap-0 overflow-hidden py-0 sm:grid-cols-2 lg:grid-cols-4">
            {[
              ["Em aberto", brl(remainingSum), `${open.length} ${open.length === 1 ? "dívida" : "dívidas"}`, ""],
              ["Próximo pagamento", nextRow ? brl(nextRow.row.amount) : "—", nextRow ? `${dayMonth(nextRow.row.due!)} · ${nextRow.debt.creditor}${nextRow.row.estimated ? " (previsto)" : ""}` : "nada agendado", ""],
              [`Pago em ${monthLabel(monthOf(now))}`, brl(paidThisMonth), "parcelas registradas no mês", "text-income"],
              ["Em atraso", brl(overdueSum), overdue.length ? `${overdue.length} ${overdue.length === 1 ? "parcela" : "parcelas"}` : "tudo em dia", overdueSum > 0 ? "text-expense" : ""],
            ].map(([label, value, hint, cls]) => (
              <div key={label} className="grid gap-1.5 px-[22px] py-[18px] shadow-[-1px_0_0_var(--glass-b),0_-1px_0_var(--glass-b)]">
                <span className="text-sm font-medium text-muted-foreground">{label}</span>
                <span className={cn("num text-xl font-semibold tracking-[-0.03em] whitespace-nowrap md:text-2xl", cls)}>{hide(value)}</span>
                <span className="truncate text-xs text-muted-foreground" title={hint}>{hint}</span>
              </div>
            ))}
          </Card>

          {overdue.length > 0 && (
            <div className="flex flex-wrap items-center gap-3.5 rounded-[18px] bg-[color-mix(in_oklab,var(--expense)_7%,var(--glass))] py-3 pr-3.5 pl-4 shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--expense)_30%,transparent)]">
              <span className="cat-icon grid size-[34px] place-items-center rounded-[10px] [--c:var(--expense)]">
                <CircleAlert className="size-[18px]" />
              </span>
              <p className="min-w-0 flex-1 basis-60 text-sm">
                <b>{hide(brl(overdue[0].row.amount))} para {overdue[0].v.debt.creditor}</b> venceu em {dateBR(overdue[0].row.due!)}
                {overdue.length > 1 && <span className="text-muted-foreground"> · e mais {overdue.length - 1} em atraso</span>}
              </p>
              <ShallowLink href={url({ pagar: overdue[0].v.debt.id, parcela: overdue[0].row.id })} className={buttonVariants({ size: "sm" })}>
                Registrar pagamento
              </ShallowLink>
            </div>
          )}

          <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_20rem]">
            <section className="grid gap-3" aria-label="Dívidas">
              <Seg as="nav" className="w-fit" aria-label="Filtro">
                {TABS.map((t) => {
                  const href = t.id === "abertas" ? "/dividas" : `/dividas?aba=${t.id}`
                  return (
                    <ShallowLink key={t.id} href={href} aria-current={tab === t.id ? "page" : undefined}>
                      {t.label}
                    </ShallowLink>
                  )
                })}
              </Seg>
              {visible.length === 0 ? <Empty title={tab === "quitadas" ? "Nenhuma dívida quitada" : "Nada por aqui"} /> : visible.map((v) => <DebtCard key={v.debt.id} v={v} url={url} />)}
            </section>

            <aside className="grid gap-4">
              <Card className="gap-0 rounded-[20px] py-0">
                <div className="flex items-center gap-2.5 border-b px-[18px] py-3.5">
                  <span className="cat-icon grid size-[34px] place-items-center rounded-[10px] [--c:var(--primary)]">
                    <CalendarDays className="size-[18px]" />
                  </span>
                  <div className="grid">
                    <h2 className="text-sm font-semibold">Próximos 30 Dias</h2>
                    <span className="text-xs text-muted-foreground">{hide(brl(upcoming.reduce((t, u) => t + u.row.amount, 0)))} a pagar</span>
                  </div>
                </div>
                {timeline.length === 0 ? (
                  <p className="px-4 py-6 text-center text-sm text-muted-foreground">Nenhum vencimento nos próximos 30 dias.</p>
                ) : (
                  <ul className="divide-y">
                    {timeline.map((t, i) =>
                      t.kind === "debt" ? (
                        <li key={i}>
                          <ShallowLink href={url({ ver: t.debt.id })} className="flex items-center gap-3 px-[18px] py-[11px] text-sm transition-colors duration-200 hover:bg-(--glass-2)">
                            <span className="grid w-[42px] shrink-0 text-center text-[11px] leading-tight font-medium text-warning">
                              <span className="font-mono text-[17px] font-medium">{+t.date.slice(8)}</span>
                              {dayMonth(t.date).split(" ")[1]}
                            </span>
                            <span className="grid min-w-0 flex-1">
                              <span className="truncate font-medium" title={t.debt.creditor}>{t.debt.creditor}</span>
                              <span className="text-xs text-muted-foreground">
                                Parcela {t.row.number}
                                {t.row.estimated && " · data prevista"}
                              </span>
                            </span>
                            <b className="num font-semibold whitespace-nowrap">{hide(brl(t.row.amount))}</b>
                          </ShallowLink>
                        </li>
                      ) : (
                        <li key={i} className="flex items-center gap-3 px-[18px] py-[11px] text-sm text-income">
                          <span className="grid w-[42px] shrink-0 text-center text-[11px] leading-tight font-medium">
                            <span className="font-mono text-[17px] font-medium">{+t.date.slice(8)}</span>
                            {dayMonth(t.date).split(" ")[1]}
                          </span>
                          <span className="flex-1 font-medium">Salário previsto</span>
                        </li>
                      ),
                    )}
                  </ul>
                )}
              </Card>

              <Card className="rounded-[20px] bg-[radial-gradient(120%_90%_at_100%_0%,color-mix(in_oklab,var(--primary)_14%,transparent),transparent_60%),var(--glass)] px-[18px] py-4">
                <div className="grid gap-1.5 text-sm">
                  <b className="flex items-center gap-2"><Sparkles className="size-4 text-primary" />Dica</b>
                  <p className="text-muted-foreground">
                    {open.length === 0
                      ? "Sem dívidas em aberto. Que bom!"
                      : payoff
                        ? `Mantendo os pagamentos agendados, você zera tudo em ${monthLabel(payoff)}.`
                        : <>Faltam {hide(brl(remainingSum))}. Algumas dívidas são de pagamento livre: combine um valor mensal para elas.</>}
                  </p>
                </div>
              </Card>
            </aside>
          </div>
        </>
      )}

      {sp.get("nova") && (
        <RouteDialog shallow closeHref={url()} title="Nova Dívida" description="Para quem você deve, quanto e quando vence." className="sm:max-w-xl">
          <DebtForm action={save} initial={EMPTY_DEBT} closeHref={url()} />
        </RouteDialog>
      )}
      {editar && (
        <RouteDialog key={editar.debt.id} shallow closeHref={url({ ver: editar.debt.id })} title="Editar Dívida" description="As parcelas já pagas não mudam; o que falta é refeito." className="sm:max-w-xl">
          {/* formulários separados: os botões do rodapé do modal os acionam pelo atributo `form` */}
          <form id="archive-debt" action={(f) => attempt(async () => { await archiveDebtAction(f); goAfterSave(url()) })}>
            <input type="hidden" name="id" value={editar.debt.id} />
          </form>
          <form id="delete-debt" action={(f) => attempt(async () => { await deleteDebtAction(f); goAfterSave(url()) })}>
            <input type="hidden" name="id" value={editar.debt.id} />
          </form>
          <DebtForm
            action={save}
            initial={formValue(editar)}
            closeHref={url({ ver: editar.debt.id })}
            editing
            start={
              <>
                <Button type="submit" form="delete-debt" variant="destructive" size="lg">
                  Excluir
                </Button>
                <Button type="submit" form="archive-debt" variant="ghost" size="lg">
                  Arquivar
                </Button>
              </>
            }
          />
        </RouteDialog>
      )}
      {/* fecha sempre na lista: o painel de detalhes só abre quando pedido */}
      {pagar && !editar && <PayDialog key={pagar.debt.id} v={pagar} installmentId={intParam(sp.get("parcela"))} matches={matches} now={now} closeHref={url()} goAfterSave={goAfterSave} />}
      {ver && !editar && !pagar && <DetailSheet key={ver.debt.id} v={ver} matches={matches} url={url} />}
    </div>
  )
}
