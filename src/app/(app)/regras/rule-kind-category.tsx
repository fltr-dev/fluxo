"use client"

import { Eye, LoaderCircle } from "@/components/icons"
import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import { toast } from "sonner"
import { accountGroups } from "@/components/account-avatar"
import { Field, fieldClass, Money } from "@/components/bits"
import { FormSelect, SubcategorySelect } from "@/components/form-select"
import { dateBR } from "@/lib/format"
import { cn } from "@/lib/utils"
import { previewRule, saveRule, saveRuleInPlace, type RuleDraft } from "./actions"

// TRANSFER = regra de transferência (sem categoria, vale para entradas e saídas)
type Kind = "" | "EXPENSE" | "INCOME" | "TRANSFER"
type MatchType = RuleDraft["matchType"]
type SubOption = Parameters<typeof SubcategorySelect>[0]["options"][number]
type Preview = Awaited<ReturnType<typeof previewRule>>

const MATCH_SHORT: Record<MatchType, string> = { CONTAINS: "Contém", STARTS_WITH: "Começa com", EQUALS: "Igual a", REGEX: "Regex" }
const MATCH_HINT: Record<MatchType, string> = {
  CONTAINS: "Não diferencia maiúsculas, minúsculas nem acentos.",
  STARTS_WITH: "Não diferencia maiúsculas, minúsculas nem acentos.",
  EQUALS: "A descrição inteira igual ao texto, sem diferenciar maiúsculas, acentos nem espaços extras.",
  REGEX: "Não diferencia maiúsculas de minúsculas.",
}
const STATUS = { change: "será recategorizada", user: "categorizada por você (mantida)", same: "sem mudança" }

type Props = {
  rule: Partial<Omit<RuleDraft, "subcategoryId">> & { subcategoryId?: number | null }
  accounts: Parameters<typeof accountGroups>[0]
  options: SubOption[]
  /** Salva sem sair da tela: mostra o aviso e volta para este endereço (ex.: a lista de transações com os filtros). */
  returnTo?: string
}

const num = (s: string) => (s.trim() === "" ? null : Number(s))

/**
 * Formulário da regra com prévia ao vivo: a cada mudança (pausa de 300 ms) conta quantas transações existentes a
 * regra recategorizaria. Tipo e categoria andam juntos: com Despesa só aparecem categorias de despesa (e vice-versa);
 * trocar o tipo limpa a categoria que deixou de servir. Com Transferência a categoria some.
 */
export function RuleForm({ rule, accounts, options, returnTo }: Props) {
  const router = useRouter()
  const [matchType, setMatchType] = useState<MatchType>(rule.matchType ?? "CONTAINS")
  const [pattern, setPattern] = useState(rule.pattern ?? "")
  const [accountId, setAccountId] = useState(String(rule.accountId ?? ""))
  const [kind, setKind] = useState<Kind>(rule.subcategoryId === null ? "TRANSFER" : ((rule.kind ?? "") as Kind))
  const [min, setMin] = useState(rule.minAmount != null ? String(rule.minAmount) : "")
  const [max, setMax] = useState(rule.maxAmount != null ? String(rule.maxAmount) : "")
  const [sub, setSub] = useState<string | null>(rule.subcategoryId ? String(rule.subcategoryId) : null)
  const [priority, setPriority] = useState(String(rule.priority ?? 100))
  const [preview, setPreview] = useState<Preview | null>(null)
  const [loading, setLoading] = useState(false)
  const transfer = kind === "TRANSFER"
  const visible = kind ? options.filter((o) => o.kind === kind) : options

  useEffect(() => {
    let stale = false
    const t = window.setTimeout(() => {
      setLoading(true)
      previewRule({
        id: rule.id,
        matchType,
        pattern,
        accountId: accountId ? Number(accountId) : null,
        kind: transfer ? null : kind || null,
        transfer,
        minAmount: num(min),
        maxAmount: num(max),
        priority: Number(priority) || 0,
        subcategoryId: sub ? Number(sub) : null,
      })
        .then((p) => !stale && setPreview(p))
        .catch(() => !stale && setPreview(null))
        .finally(() => !stale && setLoading(false))
    }, 300)
    return () => {
      stale = true
      window.clearTimeout(t)
    }
  }, [rule.id, matchType, pattern, accountId, kind, transfer, min, max, priority, sub])

  async function saveInPlace(form: FormData, back: string) {
    const r = await saveRuleInPlace(form)
    if ("error" in r) return void toast.error(r.error)
    toast(r.message)
    router.push(back, { scroll: false })
  }

  function changeKind(next: Kind) {
    setKind(next)
    const chosen = options.find((o) => String(o.id) === sub)
    if (next && chosen && chosen.kind !== next) setSub(null)
  }

  return (
    <form id="rule-form" action={returnTo ? (f) => saveInPlace(f, returnTo) : saveRule} className="grid gap-4">
      {rule.id && <input type="hidden" name="id" value={rule.id} />}
      <fieldset className="grid gap-1.5">
        <legend className="mb-1.5 text-sm font-medium">Descrição da transação</legend>
        {/* o mesmo trilho de vidro do `.seg`, com rádios (o `.seg` só acende por aria-current/pressed) */}
        <div className="grid grid-cols-4 gap-0.5 rounded-xl border border-(--glass-b) bg-(--glass) p-[3px]">
          {(Object.keys(MATCH_SHORT) as MatchType[]).map((v) => (
            <label key={v} className="flex h-8 cursor-pointer items-center justify-center rounded-[9px] px-0.5 text-center text-xs font-medium whitespace-nowrap text-muted-foreground transition-colors duration-200 hover:text-foreground has-checked:bg-(--glass-2) has-checked:text-foreground has-checked:shadow-[inset_0_0_0_1px_var(--glass-b),0_4px_14px_-6px_rgb(0_0_0/0.35)] has-focus-visible:ring-3 has-focus-visible:ring-ring/35 sm:text-[13px]">
              <input type="radio" name="matchType" value={v} checked={matchType === v} onChange={() => setMatchType(v)} className="sr-only" />
              {MATCH_SHORT[v]}
            </label>
          ))}
        </div>
        <input name="pattern" required maxLength={200} value={pattern} onChange={(e) => setPattern(e.target.value)} aria-label="Padrão" placeholder="Ex.: UBER" className={cn(fieldClass, "mt-1 font-mono")} />
        <span className="text-xs text-muted-foreground">{MATCH_HINT[matchType]}</span>
      </fieldset>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Conta">
          <FormSelect name="accountId" value={accountId} onValueChange={setAccountId} emptyLabel="Qualquer conta" groups={accountGroups(accounts)} />
        </Field>
        <Field label="Tipo">
          <FormSelect
            name="kind"
            value={kind}
            onValueChange={(v) => changeKind(v as Kind)}
            emptyLabel="Qualquer"
            options={[
              { value: "EXPENSE", label: "Despesa" },
              { value: "INCOME", label: "Receita" },
              { value: "TRANSFER", label: "Transferência" },
            ]}
          />
        </Field>
        <Field label="Valor mínimo (R$)">
          <input type="number" name="minAmount" min={0} step="0.01" value={min} onChange={(e) => setMin(e.target.value)} className={fieldClass} />
        </Field>
        <Field label="Valor máximo (R$)">
          <input type="number" name="maxAmount" min={0} step="0.01" value={max} onChange={(e) => setMax(e.target.value)} className={fieldClass} />
        </Field>
      </div>
      {transfer ? (
        <p className="rounded-xl border border-(--glass-b) bg-(--glass-2) px-3 py-2 text-sm text-muted-foreground">
          Marca como transferência, sem categoria: fica fora de receitas, despesas e limites. Vale para entradas e saídas.
        </p>
      ) : (
        <Field label="Categorizar como">
          <SubcategorySelect name="subcategoryId" options={visible} required value={sub} onValueChange={(v) => setSub(v || null)} placeholder="Escolha…" />
        </Field>
      )}
      <Field label="Prioridade" hint="Menor número vence quando duas regras casam.">
        <input type="number" name="priority" min={0} max={10000} value={priority} onChange={(e) => setPriority(e.target.value)} className={cn(fieldClass, "w-28")} />
      </Field>

      <section className="grid gap-3 rounded-2xl border border-(--glass-b) bg-(--glass-2) p-4" aria-live="polite">
        <div className="flex items-center justify-between gap-2">
          <span className="flex items-center gap-1.5 text-sm font-medium">
            <Eye className="size-4" />
            Prévia
            {loading && <LoaderCircle className="size-3.5 animate-spin text-muted-foreground" aria-label="Calculando" />}
          </span>
          <span className="tag border-primary/40 bg-primary/12 text-primary">{preview?.total ?? 0} transações</span>
        </div>
        {preview && preview.total > 0 ? (
          <>
            <p className="text-sm">
              <span className="num font-medium">{preview.change}</span> {transfer ? "virarão transferência" : "serão recategorizadas"}
              {preview.user > 0 && (
                <span className="text-muted-foreground"> · <span className="num">{preview.user}</span> categorizadas por você (mantidas)</span>
              )}
            </p>
            <ul className="grid text-sm">
              {preview.sample.map((t) => (
                <li key={t.id} className="flex items-center justify-between gap-3 border-b py-1.5 last:border-0">
                  <span className="grid min-w-0">
                    <span className="truncate font-mono text-xs">{t.description}</span>
                    <span className="text-xs text-muted-foreground">{dateBR(t.date)} · {transfer && t.status === "change" ? "vira transferência" : STATUS[t.status]}</span>
                  </span>
                  <Money value={t.amount} className="shrink-0 font-medium" />
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p className="text-sm text-muted-foreground">{pattern.trim() ? "Nenhuma transação existente casa com esta regra." : "Digite o texto da descrição para ver quais transações a regra pega."}</p>
        )}
      </section>

      <label className="flex items-start gap-2.5 text-sm">
        <input type="checkbox" name="apply" defaultChecked className="mt-0.5 size-4 accent-primary" />
        <span className="grid">
          <span className="font-medium">
            Aplicar às {preview?.change ? <span className="num">{preview.change} </span> : ""}transações existentes
          </span>
          <span className="text-xs text-muted-foreground">Sem marcar, a regra vale só para as transações novas. As categorizadas por você nunca mudam.</span>
        </span>
      </label>
    </form>
  )
}
