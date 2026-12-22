import type { LucideIcon } from "@/components/icons"
import Link from "next/link"
import { buttonVariants } from "@/components/ui/button"
import { brl } from "@/lib/format"
import { cn } from "@/lib/utils"

// Peças pequenas reaproveitadas pelas telas (server components, sem JS no cliente)

export const fieldClass =
  "h-9 w-full rounded-lg border border-input bg-background px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30 dark:bg-input/30"

const BAR = { ok: "bg-linear-90 from-primary to-(--primary-2)", warn: "bg-warning", over: "bg-expense" }

export function Bar({ value, state, color, className }: { value: number; state?: "ok" | "warn" | "over"; color?: string; className?: string }) {
  return (
    <div className={cn("h-1.5 w-full overflow-hidden rounded-full bg-foreground/8", className)} role="progressbar" aria-valuenow={Math.round(value * 100)} aria-valuemin={0} aria-valuemax={100}>
      <div className={cn("bar-fill h-full rounded-full", !color && BAR[state ?? "ok"])} style={{ width: `${Math.min(100, Math.max(0, value * 100))}%`, background: color }} />
    </div>
  )
}

export function PageTitle({ title, description, children }: { title: React.ReactNode; description?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div className="grid min-w-0 gap-1">
        <h1 className="text-2xl font-semibold tracking-[-0.035em] md:text-[30px] md:leading-9">{title}</h1>
        {description && <p className="text-sm text-muted-foreground">{description}</p>}
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </div>
  )
}

/** Estado vazio: ícone, título, texto e (opcional) uma ação. */
export function Empty({ icon: Icon, title, children, action }: { icon?: LucideIcon; title?: string; children?: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed px-6 py-10 text-center">
      {Icon && (
        <span className="mb-1 grid size-11 place-items-center rounded-xl bg-muted text-muted-foreground">
          <Icon className="size-5" />
        </span>
      )}
      {title && <p className="font-semibold">{title}</p>}
      {children && <div className="max-w-md text-sm text-muted-foreground">{children}</div>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  )
}

/**
 * Modo privado: esconde só os números (o "R$", o sinal e as palavras continuam visíveis). Texto com "R$" esconde
 * os valores depois dele; sem "R$" (preço, percentual), todo número. O estilo (blur ou bolinhas) é o `.pv` do
 * globals.css. Conteúdo que não é texto cai no `.sensitive`, que borra o bloco inteiro.
 */
export function hide(text: React.ReactNode): React.ReactNode {
  if (typeof text !== "string" && typeof text !== "number") return <span className="sensitive">{text}</span>
  const s = String(text)
  const parts: React.ReactNode[] = []
  let last = 0
  for (const m of s.matchAll(s.includes("R$") ? /(R\$\s?)(\d[\d.,]*)/g : /()(\d[\d.,]*)/g)) {
    const at = m.index + m[1].length
    parts.push(s.slice(last, at), <span key={at} className="pv"><span>{m[2]}</span></span>)
    last = at + m[2].length
  }
  parts.push(s.slice(last))
  return parts
}

export const Money = ({ value, className, signed }: { value: number; className?: string; signed?: boolean }) => (
  <span className={cn("num whitespace-nowrap", value < 0 && "text-expense", signed && value > 0 && "text-income", className)}>
    {signed && value > 0 && "+"}
    {hide(brl(value))}
  </span>
)

export const Field = ({ label, children, className, hint }: { label: string; children: React.ReactNode; className?: string; hint?: string }) => (
  <label className={cn("grid content-start gap-1.5 text-sm font-medium", className)}>
    {label}
    {children}
    {hint && <span className="text-xs font-normal text-muted-foreground">{hint.includes("R$") ? hide(hint) : hint}</span>}
  </label>
)

/** Valor com seta e cor: verde quando a variação é boa. `tag`: em selo (KPIs), como o `.tag` do canvas. */
export function Delta({ value, upIsGood = true, className, tag }: { value: number | null; upIsGood?: boolean; className?: string; tag?: boolean }) {
  if (value == null) return <span className={cn("text-xs text-muted-foreground", className)}>—</span>
  if (Math.abs(value) < 0.0005) return <span className={cn("text-xs font-medium text-muted-foreground", className)}>= 0%</span>
  const good = value === 0 || value > 0 === upIsGood
  return (
    <span className={cn("num inline-flex shrink-0 items-center gap-0.5 text-xs font-medium whitespace-nowrap", good ? "text-income" : "text-expense", tag && cn("h-[22px] rounded-[7px] px-2 text-[11px]", good ? "bg-income/12" : "bg-expense/12"), className)}>
      {value > 0 ? "↑" : value < 0 ? "↓" : ""} {`${value > 0 ? "+" : value < 0 ? "−" : ""}${Math.abs(value * 100).toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%`}
    </span>
  )
}

/** Ícone de categoria (categorias, KPIs): quadrado arredondado de vidro colorido, ícone na cor (`cat-icon`). */
export const IconCircle = ({ icon: Icon, color, className }: { icon: LucideIcon; color: string; className?: string }) => (
  <span className={cn("cat-icon grid size-10 shrink-0 place-items-center rounded-[13px]", className)} style={{ "--c": color } as React.CSSProperties}>
    <Icon className="size-[18px]" />
  </span>
)

/**
 * Rodapé padrão de modais e painéis: ações no canto inferior direito, com o botão principal por último;
 * `start` (ex.: "Excluir") fica isolado à esquerda. Por padrão fica colado ao fim da área rolável do modal/painel
 * (ocupa a largura toda, descontando o padding de 24px); com `plain` é só uma linha de botões (formulário dentro de
 * um bloco, como o "Editar lançamento" que abre dentro do painel).
 */
export function FormActions({ children, start, className, plain }: { children: React.ReactNode; start?: React.ReactNode; className?: string; plain?: boolean }) {
  return (
    <div
      data-slot="form-actions"
      className={cn(
        "flex flex-wrap items-center justify-end gap-2",
        plain ? "border-t pt-4" : "sticky -bottom-6 z-10 -mx-6 -mb-6 border-t bg-popover px-6 py-3.5 max-md:pb-[max(0.875rem,env(safe-area-inset-bottom))]",
        className,
      )}
    >
      {start && <div className="mr-auto flex items-center gap-2">{start}</div>}
      {children}
    </div>
  )
}

/** Selo "dev" ao lado da versão fora da produção (local ou preview da Vercel; ver APP.dev). */
export const DevBadge = () => (
  <span className="rounded-sm bg-warning/15 px-1 py-0.5 text-[10px] leading-none font-bold tracking-wide text-warning uppercase" title="Ambiente de desenvolvimento">
    dev
  </span>
)

/** Botão "Cancelar" do rodapé: volta para a tela sem salvar. */
export function CancelLink({ href, children = "Cancelar" }: { href: string; children?: React.ReactNode }) {
  return (
    <Link href={href} scroll={false} className={buttonVariants({ variant: "outline", size: "lg" })}>
      {children}
    </Link>
  )
}
