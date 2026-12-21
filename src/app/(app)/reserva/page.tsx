import { eq } from "drizzle-orm"
import { refresh } from "next/cache"
import { z } from "zod"
import { requireUser } from "@/auth"
import { CardHead } from "@/app/(app)/investimentos/shared"
import { AccountAvatar } from "@/components/account-avatar"
import { fieldClass, IconCircle, Money, PageTitle, hide } from "@/components/bits"
import { MonthlyExpenseChart } from "@/components/charts"
import { ArrowUpRight, ChartColumn, Landmark, PiggyBank, ShieldCheck, Target, Wallet } from "@/components/icons"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { accounts, db, reserveSettings } from "@/db"
import { accountSubline } from "@/lib/account-types"
import { accountLook } from "@/lib/banks"
import { fd, parseForm } from "@/lib/form"
import { brl, num1, pct } from "@/lib/format"
import { listAccounts, reserveOverview } from "@/lib/queries"
import { cn } from "@/lib/utils"

const TYPE_LABEL = { CHECKING: "Corrente", CREDIT_CARD: "Cartão de crédito", SAVINGS_INVESTMENT: "Investimento", CASH: "Dinheiro" }

const OVERLINE = "font-mono text-[10.5px] leading-[14px] font-medium tracking-[0.09em] text-muted-foreground uppercase"
// célula da faixa de resumo do Grafite (a de Limites e Relatórios)
const CELL = "grid content-start gap-2 px-4 py-4 shadow-[-1px_0_0_var(--glass-b),0_-1px_0_var(--glass-b)] sm:gap-2.5 sm:px-5 sm:py-[18px]"
// opção de alvo: vidro neutro; escolhida, no tom da cor de destaque (como os chips ativos de Transações)
const OPTION = "flex cursor-pointer items-start gap-3 rounded-2xl border border-(--glass-b) bg-(--glass) p-4 transition-colors hover:bg-(--glass-2) has-checked:border-primary/40 has-checked:bg-primary/10"

async function saveSettings(form: FormData) {
  "use server"
  await requireUser()
  const v = parseForm(form, {
    targetMode: z.enum(["MONTHS", "FIXED"]),
    targetMonths: z.coerce.number().int().min(1).max(60),
    targetAmount: fd.optMoney,
  })
  if (v.targetMode === "FIXED" && !v.targetAmount) throw new Error("Informe o valor da meta")
  const ids = form.getAll("reserveAccountIds").map((x) => fd.id.parse(x))
  await db.insert(reserveSettings).values({ id: 1, ...v }).onConflictDoUpdate({ target: reserveSettings.id, set: v })
  await db.update(accounts).set({ isEmergencyReserve: false })
  for (const id of ids) await db.update(accounts).set({ isEmergencyReserve: true }).where(eq(accounts.id, id))
  refresh()
}

export const metadata = { title: "Reserva" }

export default async function ReservePage() {
  const [r, accs] = await Promise.all([reserveOverview(), listAccounts()])
  const active = accs.filter((a) => !a.archived)
  const targetMonths = r.avgMonthlyExpense ? r.target / r.avgMonthlyExpense : r.settings.targetMonths
  const ticks = Math.max(1, Math.round(targetMonths))
  const missing = Math.max(0, r.target - r.balance)

  return (
    <div className="grid gap-5">
      <PageTitle title="Reserva de Emergência" description="Quantos meses de despesa você cobre com as contas marcadas como reserva." />

      {/* hero do Grafite (o momento da tela): a cobertura em meses e a barra até o alvo, uma marca por mês */}
      <section className="hero rim grid gap-5 rounded-[26px] px-5 pt-6 pb-[22px] md:px-[26px]" aria-label="Cobertura da reserva">
        <CardHead icon={ShieldCheck} title="Cobertura Atual" description="Saldo da reserva ÷ despesa média mensal">
          {missing > 0 ? (
            <span className="tag">Faltam <span className="num">{hide(brl(missing))}</span> para o alvo</span>
          ) : (
            <span className="tag tag-up">Alvo atingido</span>
          )}
        </CardHead>
        <span className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
          <span className="num text-[32px] leading-none font-semibold tracking-[-0.04em] md:text-[40px]">{r.coverageMonths == null ? "—" : num1(r.coverageMonths)}</span>
          <span className="text-sm text-muted-foreground">meses de despesa cobertos</span>
        </span>
        <div className="grid gap-2">
          <div className="relative">
            <div className="h-2.5 overflow-hidden rounded-full bg-foreground/8" role="progressbar" aria-valuenow={Math.round(r.pct * 100)} aria-valuemin={0} aria-valuemax={100} aria-label="Progresso da reserva">
              <div className="bar-fill h-full rounded-full bg-linear-90 from-primary to-(--primary-2)" style={{ width: `${Math.min(100, r.pct * 100)}%` }} />
            </div>
            {Array.from({ length: ticks - 1 }, (_, i) => (
              <span key={i} aria-hidden className="absolute inset-y-0 w-[3px] -translate-x-1/2 bg-background" style={{ left: `${((i + 1) / ticks) * 100}%` }} />
            ))}
          </div>
          <div className="num flex justify-between text-xs text-muted-foreground">
            <span>0</span>
            <span className="font-medium text-foreground">{r.settings.targetMode === "MONTHS" ? `${r.settings.targetMonths} meses · alvo` : hide(`${brl(r.target)} · alvo`)}</span>
          </div>
        </div>
      </section>

      {/* faixa de resumo do Grafite (2×2 no celular) */}
      <section className="glass grid grid-cols-2 overflow-hidden rounded-[22px] sm:grid-cols-4" aria-label="Resumo da reserva">
        {[
          { label: "Saldo da reserva", icon: PiggyBank, color: "var(--primary)", value: brl(r.balance), hint: r.accounts.length === 1 ? "1 conta marcada" : `${r.accounts.length} contas marcadas` },
          { label: "Alvo", icon: Target, color: "#0ea5e9", value: brl(r.target), hint: r.settings.targetMode === "MONTHS" ? `${r.settings.targetMonths} × despesa média` : "valor fixo" },
          { label: "Falta", icon: Wallet, color: missing > 0 ? "var(--warning)" : "var(--income)", value: brl(missing), hint: `${pct(r.pct)} do alvo atingido`, cls: missing > 0 ? "text-warning" : "text-income" },
          { label: "Despesa média mensal", icon: ArrowUpRight, color: "var(--expense)", value: brl(r.avgMonthlyExpense), hint: "últimos 12 meses fechados" },
        ].map((k) => (
          <div key={k.label} className={CELL}>
            <span className="flex items-center gap-2.5">
              <IconCircle icon={k.icon} color={k.color} className="size-7 shrink-0 rounded-[9px] sm:size-[34px] sm:rounded-[10px] [&_svg]:size-3.5 sm:[&_svg]:size-4" />
              <span className={OVERLINE}>{k.label}</span>
            </span>
            <span className={cn("num text-[19px] font-semibold tracking-[-0.03em] max-[359px]:text-[17px] sm:text-[23px]", k.cls)}>{hide(k.value)}</span>
            <span className="text-xs text-muted-foreground">{k.hint}</span>
          </div>
        ))}
      </section>

      <form action={saveSettings} className="grid gap-4 lg:grid-cols-2">
        <Card className="gap-0 pb-0">
          <div className="px-5 pb-4">
            <CardHead icon={Landmark} title="Contas da Reserva" description="A reserva soma o saldo atual das contas marcadas." />
          </div>
          <div className="border-t">
            {active.map((a) => (
              <label key={a.id} className="flex min-h-14 cursor-pointer items-center gap-3 border-b px-5 py-2.5 transition-colors last:border-0 hover:bg-(--glass-2)">
                <AccountAvatar look={accountLook(a)} size={36} className="rounded-[10px]" />
                <span className="grid min-w-0 flex-1">
                  <span className="truncate text-sm font-medium">{a.name}</span>
                  <span className="truncate text-xs text-muted-foreground">{TYPE_LABEL[a.type]} · {accountSubline(a)}</span>
                </span>
                <Money value={a.balance} className="text-sm font-medium" />
                <input type="checkbox" name="reserveAccountIds" value={a.id} defaultChecked={a.isEmergencyReserve} className="size-4 shrink-0 cursor-pointer accent-primary" aria-label={`Compõe a reserva: ${a.name}`} />
              </label>
            ))}
          </div>
        </Card>

        <Card className="gap-4 p-5">
          <CardHead icon={Target} title="Alvo da Reserva" description="Escolha como definir o valor ideal." />
          <label className={OPTION}>
            <input type="radio" name="targetMode" value="MONTHS" defaultChecked={r.settings.targetMode === "MONTHS"} className="mt-0.5 size-4 cursor-pointer accent-primary" />
            <span className="grid flex-1 gap-2.5">
              <span className="grid">
                <span className="text-sm font-medium">Meses de despesa média</span>
                <span className="text-xs text-muted-foreground">Acompanha automaticamente seu custo de vida.</span>
              </span>
              <span className="flex items-center gap-2 text-sm text-muted-foreground">
                <input type="number" name="targetMonths" required min={1} max={60} defaultValue={r.settings.targetMonths} aria-label="Meses" className={cn(fieldClass, "num w-20 text-center")} />
                meses × <span className="num">{hide(brl(r.avgMonthlyExpense))}</span>
              </span>
            </span>
          </label>
          <label className={OPTION}>
            <input type="radio" name="targetMode" value="FIXED" defaultChecked={r.settings.targetMode === "FIXED"} className="mt-0.5 size-4 cursor-pointer accent-primary" />
            <span className="grid flex-1 gap-2.5">
              <span className="grid">
                <span className="text-sm font-medium">Valor fixo</span>
                <span className="text-xs text-muted-foreground">Um valor em reais que não muda com as despesas.</span>
              </span>
              <input type="number" name="targetAmount" min="0" step="0.01" defaultValue={r.settings.targetAmount ?? ""} placeholder="R$ 0,00" aria-label="Valor fixo do alvo" className={cn(fieldClass, "num max-w-52")} />
            </span>
          </label>
          <Button type="submit" className="justify-self-end">Salvar reserva</Button>
        </Card>
      </form>

      <Card className="gap-4 p-5">
        <CardHead icon={ChartColumn} title="Despesa Mensal · Últimos 12 Meses" description="Base da média. Exclui transferências e transações ignoradas.">
          <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <span className="w-4 border-t-2 border-dashed border-primary" />
            Média <span className="num">{hide(brl(r.avgMonthlyExpense))}</span>
          </span>
        </CardHead>
        <MonthlyExpenseChart data={r.expenseByMonth} average={r.avgMonthlyExpense} />
      </Card>
    </div>
  )
}
