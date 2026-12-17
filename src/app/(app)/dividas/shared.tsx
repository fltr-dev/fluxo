import { cn } from "@/lib/utils"
import type { Status } from "@/lib/domain/debts"

const COLORS = ["#0ea5e9", "#8b5cf6", "#f59e0b", "#f43f5e", "#12a06a", "#2563eb", "#ea580c", "#9333ea"]

export function debtColor(creditor: string) {
  let h = 0
  for (const c of creditor) h = (h * 31 + c.charCodeAt(0)) >>> 0
  return COLORS[h % COLORS.length]
}

const initials = (name: string) => {
  const parts = name.replace(/^(dr|dra)\.?\s+/i, "").split(/\s+/).filter(Boolean)
  return ((parts[0]?.[0] ?? "?") + (parts.length > 1 ? (parts.at(-1)?.[0] ?? "") : "")).toUpperCase()
}

export function DebtAvatar({ creditor, size = 42, className }: { creditor: string; size?: number; className?: string }) {
  return (
    <span className={cn("grid shrink-0 place-items-center rounded-full bg-(--glass-2) font-semibold shadow-[inset_0_0_0_1px_var(--glass-b)]", className)} style={{ width: size, height: size, fontSize: size * 0.33, color: debtColor(creditor) }} aria-hidden>
      {initials(creditor)}
    </span>
  )
}

export const STATUS: Record<Status, { label: string; cls: string }> = {
  paid: { label: "Quitada", cls: "bg-(--glass-2) text-muted-foreground" },
  overdue: { label: "Em atraso", cls: "bg-expense/12 text-expense" },
  soon: { label: "Vence em breve", cls: "bg-warning/12 text-warning" },
  open: { label: "Em dia", cls: "bg-income/12 text-income" },
  undated: { label: "Sem data", cls: "bg-(--glass-2) text-muted-foreground" },
}

export function StatusBadge({ status, className }: { status: Status; className?: string }) {
  const s = STATUS[status]
  return (
    <span className={cn("inline-flex h-[22px] items-center gap-1.5 rounded-full px-[9px] text-[11px] font-medium whitespace-nowrap", s.cls, className)}>
      <i className="size-1.5 rounded-full bg-current" aria-hidden />
      {s.label}
    </span>
  )
}

export const RELATIONS = ["Amigo", "Família", "Profissional", "Empresa", "Outro"]
