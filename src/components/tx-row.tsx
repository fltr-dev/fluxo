"use client"

import { ArrowDownLeft, ArrowLeftRight, ArrowUpRight } from "@/components/icons"
import Link from "next/link"
import { createContext, use, type ReactNode } from "react"
import { acceptSuggestion, deleteManual, markTransfer, rejectSuggestion, setCategory, toggleIgnored, unmarkTransfer } from "@/app/(app)/transacoes/actions"
import { Money } from "@/components/bits"
import { CategoryIcon } from "@/components/category-icon"
import { SubcategorySelect } from "@/components/form-select"
import { ContextRow, SwipeRow, type RowAction } from "@/components/swipe-row"
import { toastUndo } from "@/components/undo"
import type { transactions } from "@/db"
import { brl, dateBR } from "@/lib/format"
import { cn } from "@/lib/utils"

// Linha de transação com gestos (lista do celular, detalhe da conta, dashboard) e o mesmo painel no desktop.

type Tx = typeof transactions.$inferSelect
export type TxItem = { tx: Tx; accountName: string; color: string | null; subName: string | null; parentName: string | null }
type Option = Parameters<typeof SubcategorySelect>[0]["options"][number]

// As subcategorias vão uma vez por lista, não uma vez por linha
const Options = createContext<Option[]>([])
export const TxOptions = ({ options, children }: { options: Option[]; children: ReactNode }) => <Options value={options}>{children}</Options>

/** `ruleHref`: onde criar a regra; padrão é a tela de Regras (na lista de transações, um painel na própria tela). */
function txActions({ tx }: TxItem, detailsHref: string, ruleHref = `/regras?de=${tx.id}`) {
  const id = tx.id
  const transfer = tx.kind === "TRANSFER"
  const manual = !tx.pluggyId
  const toggle = (f: FormData) => toggleIgnored(f).then(toastUndo)
  const ignore: RowAction = tx.ignored ? { label: "Considerar", icon: "eye", run: toggle, id } : { label: "Ignorar", icon: "eyeOff", run: toggle, id }
  const accept: RowAction = { label: "Aceitar", icon: "check", tone: "primary", run: (f) => acceptSuggestion(f).then(toastUndo), id }
  const left: RowAction[] = transfer
    ? []
    : tx.suggestedSubcategoryId
      ? [accept, { label: "Categoria", icon: "tag", sheet: true }]
      : [{ label: "Categorizar", icon: "tag", tone: "primary", sheet: true }]
  const right: RowAction[] = [ignore, ...(manual ? [{ label: "Excluir", icon: "trash", tone: "danger", run: deleteManual, id, confirm: "Confirmar" } as const] : [])]
  const menu: RowAction[] = [
    ...(tx.suggestedSubcategoryId ? [{ ...accept, label: "Aceitar sugestão da IA" }, { label: "Rejeitar sugestão", icon: "x", run: rejectSuggestion, id } as const] : []),
    { ...ignore, label: tx.ignored ? "Voltar a considerar nos relatórios" : "Ignorar nos relatórios" },
    transfer ? { label: "Não é transferência", icon: "transfer", run: unmarkTransfer, id } : { label: "Marcar como transferência", icon: "transfer", run: markTransfer, id },
    ...(transfer ? [] : [{ label: "Criar regra a partir desta", icon: "rule", href: ruleHref } as const]),
    { label: "Ver detalhes e nota", icon: "details", href: detailsHref },
    ...(manual ? [{ label: "Excluir transação", icon: "trash", tone: "danger", run: deleteManual, id, confirm: "Toque de novo para excluir" } as const] : []),
  ]
  return { left, right, menu }
}

/** "05/11" no ano corrente; "05/11/2025" nos outros. */
const shortDate = (d: string) => (d.startsWith(String(new Date().getFullYear())) ? dateBR(d).slice(0, 5) : dateBR(d))

const sheetInfo = ({ tx, accountName }: TxItem) => ({ title: tx.description, description: `${brl(tx.amount)} · ${dateBR(tx.date)} · ${accountName}` })

function CategoryPicker({ tx, run }: { tx: Tx; run: (fn: () => Promise<unknown>) => void }) {
  const options = use(Options)
  return (
    <form action={(f) => run(() => setCategory(f).then(toastUndo))} className="grid gap-1.5">
      <input type="hidden" name="id" value={tx.id} />
      <label htmlFor={`cat-${tx.id}`} className="text-sm font-medium">Categoria</label>
      <SubcategorySelect id={`cat-${tx.id}`} name="subcategoryId" options={options} defaultValue={String(tx.subcategoryId ?? "")} emptyLabel="A categorizar" autoSubmit />
    </form>
  )
}

const picker = (tx: Tx) => (tx.kind === "TRANSFER" ? undefined : ({ run }: { run: (fn: () => Promise<unknown>) => void }) => <CategoryPicker tx={tx} run={run} />)

/** Linha da lista: arrastar à direita categoriza (ou aceita a sugestão), à esquerda ignora/exclui; pressionar abre o painel. */
export function TxSwipe({ item, href, ruleHref, showAccount, showDate }: { item: TxItem; href: string; ruleHref?: string; showAccount?: boolean; showDate?: boolean }) {
  const { tx, accountName, color, subName, parentName } = item
  const Icon = tx.kind === "TRANSFER" ? ArrowLeftRight : tx.amount > 0 ? ArrowDownLeft : ArrowUpRight
  const c = tx.kind === "TRANSFER" ? "#71717a" : tx.amount > 0 ? "#22c55e" : (color ?? "#f59e0b")
  const trailing = [showDate && shortDate(tx.date), tx.status === "PENDING" ? "Pendente" : showAccount && accountName].filter(Boolean).join(" · ")
  return (
    <SwipeRow {...txActions(item, href, ruleHref)} {...sheetInfo(item)} extra={picker(tx)} className="border-b last:border-0">
      <Link href={href} scroll={false} draggable={false} className={cn("flex min-h-16 items-center gap-3 px-4 py-2.5 transition-colors duration-200 hover:bg-(--glass-2) md:px-5", tx.ignored && "opacity-60")}>
        <span className="cat-icon grid size-10 shrink-0 place-items-center rounded-[13px]" style={{ "--c": c } as React.CSSProperties}>
          {subName && tx.kind !== "TRANSFER" ? <CategoryIcon name={parentName ?? undefined} className="size-5" /> : <Icon className="size-5" />}
        </span>
        <span className="grid min-w-0 flex-1 gap-[3px]">
          <span className="flex min-w-0 items-center gap-2">
            <span className="truncate text-sm font-medium" title={tx.description}>{tx.description}</span>
            {tx.totalInstallments && tx.totalInstallments > 1 && <span className="tag shrink-0">{tx.installmentNumber}/{tx.totalInstallments}</span>}
          </span>
          <span title={subName ? `${parentName} › ${subName}` : undefined} className={cn("truncate text-xs", !subName && tx.kind !== "TRANSFER" ? "font-medium text-warning" : "text-muted-foreground")}>
            {tx.kind === "TRANSFER" ? "Transferência" : subName ? `${parentName} › ${subName}` : "A categorizar"}
          </span>
        </span>
        <span className="grid max-w-[45%] shrink-0 justify-items-end">
          <Money value={tx.amount} signed={tx.kind !== "TRANSFER"} className={cn("text-sm font-semibold", tx.kind === "TRANSFER" && "text-muted-foreground")} />
          {trailing && <span className="max-w-full truncate text-xs text-muted-foreground" title={trailing}>{trailing}</span>}
        </span>
      </Link>
    </SwipeRow>
  )
}

/** Linha da tabela do desktop: clique direito abre o mesmo painel. */
export function TxContextRow({ item, href, ruleHref, className, children }: { item: TxItem; href: string; ruleHref?: string; className?: string; children: ReactNode }) {
  return (
    <ContextRow menu={txActions(item, href, ruleHref).menu} {...sheetInfo(item)} extra={picker(item.tx)} className={className}>
      {children}
    </ContextRow>
  )
}
