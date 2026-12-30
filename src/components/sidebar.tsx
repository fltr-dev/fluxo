"use client"

import { ChevronDown, ChevronsUpDown, CreditCard, LogOut, PanelLeftClose, PanelLeftOpen, Settings } from "@/components/icons"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react"
import { AccountAvatar } from "@/components/account-avatar"
import { useCardAccounts } from "@/components/card-accounts"
import { CommandSearch } from "@/components/command-search"
import { Logo } from "@/components/logo"
import { useSettings } from "@/components/settings-dialog"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import type { AccountLook } from "@/lib/banks"
import { setCookie } from "@/lib/cookies-client"
import { cn } from "@/lib/utils"
import { ACCOUNTS_HREF, isActive, NAV } from "./nav-items"

export type SidebarAccount = { id: number; name: string; look: AccountLook }
/** Contagem com gravidade (dívidas em aberto): `tone` pinta o selo e `label` diz tudo por extenso, para a cor não ser o único sinal. */
type CountBadge = { count: number; tone?: "warn" | "danger"; label: string }
type Badge = number | "warn" | "danger" | CountBadge
export type Badges = Record<string, Badge>

/** Dica ao lado do ícone, só com a sidebar recolhida (aberta, o rótulo já está visível). */
function Tip({ label, show, side = "right", children }: { label: string; show: boolean; side?: "right" | "top" | "bottom"; children: React.ReactElement }) {
  if (!show) return children
  return (
    <Tooltip>
      <TooltipTrigger render={children} />
      <TooltipContent side={side} sideOffset={side === "right" ? 10 : 6}>
        {label}
      </TooltipContent>
    </Tooltip>
  )
}

const itemClass = "relative flex h-10 items-center gap-3 overflow-hidden rounded-xl px-3 text-sm font-medium whitespace-nowrap text-muted-foreground transition-colors duration-200 outline-none hover:bg-(--glass) hover:text-foreground focus-visible:ring-2 focus-visible:ring-sidebar-ring/50"
// o fundo do item ativo é o marcador deslizante do NavList; aqui o texto e o ícone, que é o único elemento na cor primária
// recolhida: quadrado de 40px com o ícone no centro (o rótulo segue para leitores de tela)
const iconOnly = "w-10 justify-center gap-0 self-center px-0"
const activeClass = "text-foreground hover:bg-transparent [&>svg]:text-primary"

/** Marcador do item ativo: um único fundo que desliza (220ms) até o link com aria-current, com a sidebar aberta, recolhida ou nas contas. */
function useActiveIndicator(path: string) {
  const nav = useRef<HTMLElement>(null)
  const [box, setBox] = useState<{ top: number; left: number; width: number; height: number; glide: boolean } | null>(null)
  // glide: trocou de tela, o marcador desliza. Sem ele (menu abrindo, contas expandindo) fica colado no item que se move
  const measure = useCallback((glide: boolean) => {
    const root = nav.current
    const el = root?.querySelector<HTMLElement>('a[aria-current="page"]')
    if (!root || !el) return setBox(null)
    const r = root.getBoundingClientRect()
    const e = el.getBoundingClientRect()
    setBox((b) => {
      const next = { top: e.top - r.top, left: e.left - r.left, width: e.width, height: e.height, glide: glide && !!b }
      return b && b.top === next.top && b.left === next.left && b.width === next.width && b.height === next.height ? b : next
    })
  }, [])
  useLayoutEffect(() => measure(true), [measure, path])
  useEffect(() => {
    const ro = new ResizeObserver(() => measure(false))
    if (nav.current) ro.observe(nav.current)
    return () => ro.disconnect()
  }, [measure])
  return { nav, box }
}

const TONE = { warn: "bg-warning text-background", danger: "bg-expense text-background" }

function BadgeMark({ value, collapsed }: { value?: Badge; collapsed: boolean }) {
  if (!value) return null
  if (typeof value === "object")
    return collapsed ? (
      <span className={cn("absolute top-1.5 right-1.5 size-2 rounded-full", value.tone ? TONE[value.tone] : "bg-muted-foreground")} role="img" aria-label={value.label} />
    ) : (
      <span className={cn("num ml-auto inline-flex h-5 items-center rounded-full px-[7px] text-[11px] font-semibold", value.tone ? TONE[value.tone] : "bg-foreground/10 text-foreground")} role="img" aria-label={value.label} title={value.label}>
        {value.count}
      </span>
    )
  if (typeof value === "number")
    return collapsed ? (
      <span className="absolute top-1.5 right-1.5 size-2 rounded-full bg-primary" aria-label={`${value} pendentes`} />
    ) : (
      <span className="num ml-auto inline-flex h-5 items-center rounded-full bg-primary px-[7px] text-[11px] font-semibold text-primary-foreground">{value}</span>
    )
  const color = value === "warn" ? "bg-amber-500" : "bg-red-500"
  return <span className={cn("size-2 rounded-full", color, collapsed ? "absolute top-1.5 right-1.5" : "ml-auto")} aria-label={value === "warn" ? "Precisa de atenção" : "Com erro"} />
}

/** Itens do menu; "Contas" leva as contas do usuário como subitens (recolhíveis). */
export function NavList({
  badges,
  accounts,
  collapsed = false,
  accountsOpen,
  onAccountsOpenChange,
}: {
  badges: Badges
  accounts: SidebarAccount[]
  collapsed?: boolean
  accountsOpen: boolean
  onAccountsOpenChange: (open: boolean) => void
}) {
  const path = usePathname()
  const { nav, box } = useActiveIndicator(path)
  const cards = useCardAccounts()
  // Entrar numa conta (link, histórico do navegador) abre a lista para mostrar onde você está
  useEffect(() => {
    if (path.startsWith(`${ACCOUNTS_HREF}/`)) onAccountsOpenChange(true)
  }, [path, onAccountsOpenChange])

  return (
    <nav ref={nav} className={cn("relative flex flex-col gap-3 px-3", collapsed && "items-stretch px-2")} aria-label="Principal">
      <span
        aria-hidden
        data-slot="nav-indicator"
        className={cn("nav-on pointer-events-none absolute top-0 left-0 rounded-xl", box?.glide && "transition-[transform,width,height,opacity] duration-220 ease-[cubic-bezier(.2,.7,.2,1)]", !box && "opacity-0")}
        style={box ? { transform: `translate(${box.left}px, ${box.top}px)`, width: box.width, height: box.height } : { width: 0, height: 0 }}
      />
      {NAV.map((g, gi) => (
        <div key={g.group} className="flex flex-col gap-0.5">
          {collapsed ? (
            gi > 0 && <span className="mx-3 mb-1.5 h-px bg-sidebar-border" aria-hidden />
          ) : (
            <span className="num flex items-center px-3 pb-1.5 text-[11px] font-medium tracking-[0.08em] text-muted-foreground uppercase">{g.group}</span>
          )}
          {g.items.map(({ href, label, icon: Icon, disabled }) => {
            const hasAccounts = href === ACCOUNTS_HREF
            // "Contas" só fica ativo no resumo; dentro de uma conta o destaque vai para ela
            const countLabel = `${accounts.length} ${accounts.length === 1 ? "conta" : "contas"}`
            const active = hasAccounts ? path === href : isActive(href, path)
            const badge = badges[href]
            const link = disabled ? (
              <span aria-disabled="true" title="Em breve" className={cn(itemClass, collapsed && iconOnly, "cursor-not-allowed opacity-50 hover:bg-transparent")}>
                <Icon className="size-5 shrink-0" />
                <span className={collapsed ? "sr-only" : "truncate"}>{label}</span>
              </span>
            ) : (
              <Link href={href} aria-current={active ? "page" : undefined} className={cn(itemClass, collapsed && iconOnly, hasAccounts && accounts.length > 0 && !collapsed && "pr-9", active && activeClass)}>
                <Icon className="size-5 shrink-0" />
                <span className={collapsed ? "sr-only" : "truncate"}>{label}</span>
                {hasAccounts && accounts.length > 0 && !collapsed && (
                  <span className="num -ml-1.5 text-xs font-normal text-muted-foreground" aria-label={countLabel}>{accounts.length}</span>
                )}
                <BadgeMark value={badge} collapsed={collapsed} />
              </Link>
            )
            return (
              // recolhida, Contas e as suas contas viram uma bandeja só: fica claro que os logos pertencem a ela
              <div key={href} className={cn(collapsed && hasAccounts && accounts.length > 0 && "my-1 rounded-[14px] bg-(--glass) shadow-[inset_0_0_0_1px_var(--glass-b)]")}>
                <div className="relative grid">
                  <Tip label={hasAccounts && accounts.length > 0 ? `${label} · ${accounts.length}` : typeof badge === "object" ? `${label} · ${badge.label}` : label} show={collapsed}>
                    {link}
                  </Tip>
                  {hasAccounts && accounts.length > 0 && !collapsed && (
                    <Tip label={accountsOpen ? "Recolher contas" : "Mostrar contas"} show side="top">
                    <button
                      type="button"
                      aria-expanded={accountsOpen}
                      aria-label={accountsOpen ? "Recolher contas" : "Mostrar contas"}
                      onClick={() => onAccountsOpenChange(!accountsOpen)}
                      className="absolute top-1/2 right-1.5 grid size-6 -translate-y-1/2 place-items-center rounded text-muted-foreground outline-none hover:bg-background/60 hover:text-foreground focus-visible:ring-2 focus-visible:ring-sidebar-ring/50"
                    >
                      <ChevronDown className={cn("size-4 transition-transform duration-260 ease-[cubic-bezier(.2,.7,.2,1)]", !accountsOpen && "-rotate-90")} />
                    </button>
                    </Tip>
                  )}
                </div>
                {hasAccounts && accounts.length > 0 && (
                  // a altura desliza (0fr → 1fr) e as contas entram uma depois da outra; fechada, sai do teclado (inert)
                  <div inert={!accountsOpen} data-open={accountsOpen} className="group/acc grid grid-rows-[0fr] transition-[grid-template-rows] duration-260 ease-[cubic-bezier(.2,.7,.2,1)] data-[open=true]:grid-rows-[1fr] motion-reduce:transition-none">
                    <div className="min-h-0 overflow-hidden">
                      <ul className={cn("grid gap-0.5", collapsed ? "justify-items-center gap-1 pt-1" : "mt-0.5 ml-5 border-l border-sidebar-border pl-2")} aria-label="Contas">
                        {accounts.map((a, i) => {
                          const on = path === `${ACCOUNTS_HREF}/${a.id}`
                          const card = cards.includes(a.id)
                          return (
                            <li
                              key={a.id}
                              style={{ "--d": `${Math.min(i, 8) * 25}ms` } as React.CSSProperties}
                              className="min-w-0 -translate-y-1.5 opacity-0 transition-[opacity,translate] duration-150 ease-[cubic-bezier(.2,.7,.2,1)] group-data-[open=true]/acc:translate-y-0 group-data-[open=true]/acc:opacity-100 group-data-[open=true]/acc:delay-(--d) group-data-[open=true]/acc:duration-260 motion-reduce:transition-none"
                            >
                              <Tip label={card ? `${a.name} · cartão` : a.name} show={collapsed}>
                                <Link
                                  href={`${ACCOUNTS_HREF}/${a.id}`}
                                  aria-current={on ? "page" : undefined}
                                  aria-label={a.name}
                                  className={cn(
                                    "relative flex items-center gap-2.5 rounded-[10px] text-[0.8125rem] text-sidebar-foreground transition-colors duration-150 outline-none hover:bg-sidebar-accent focus-visible:ring-2 focus-visible:ring-sidebar-ring/50 focus-visible:ring-inset",
                                    collapsed ? "size-9 justify-center" : "h-8 px-2",
                                    on && activeClass,
                                  )}
                                >
                                  <AccountAvatar look={a.look} size={collapsed ? 26 : 20} />
                                  {collapsed && card && (
                                    // conta e cartão do mesmo banco têm o mesmo logo: o selo diz qual é o cartão
                                    <span aria-hidden className="absolute right-0 bottom-0 grid size-[15px] place-items-center rounded-full bg-sidebar text-foreground shadow-[0_0_0_1px_var(--glass-b)]">
                                      <CreditCard className="size-2.5" />
                                    </span>
                                  )}
                                  {!collapsed && <span className="truncate">{a.name}</span>}
                                </Link>
                              </Tip>
                            </li>
                          )
                        })}
                      </ul>
                    </div>
                  </div>
                )}
                {hasAccounts && accounts.length > 0 && collapsed && (
                  <Tip label={accountsOpen ? "Recolher contas" : "Mostrar contas"} show>
                    <button
                      type="button"
                      aria-expanded={accountsOpen}
                      aria-label={accountsOpen ? "Recolher contas" : "Mostrar contas"}
                      onClick={() => onAccountsOpenChange(!accountsOpen)}
                      className="grid h-6 w-full place-items-center rounded-b-[14px] text-muted-foreground transition-colors duration-150 outline-none hover:bg-(--glass-2) hover:text-foreground focus-visible:ring-2 focus-visible:ring-sidebar-ring/50 focus-visible:ring-inset"
                    >
                      <ChevronDown className={cn("size-3.5 transition-transform duration-260 ease-[cubic-bezier(.2,.7,.2,1)]", accountsOpen && "rotate-180")} />
                    </button>
                  </Tip>
                )}
              </div>
            )
          })}
        </div>
      ))}
    </nav>
  )
}

export function UserMenu({ name, email, signOut, collapsed }: { name: string; email: string; signOut: () => Promise<void>; collapsed?: boolean }) {
  const settings = useSettings()
  const initials = name.split(" ").map((p) => p[0]).slice(0, 2).join("").toUpperCase() || "?"
  return (
    <DropdownMenu>
      <Tip label={name} show={!!collapsed}>
        <DropdownMenuTrigger
          render={<button className={cn("glass flex w-full items-center gap-2.5 overflow-hidden rounded-2xl text-left outline-none transition-colors hover:bg-(--glass-2) focus-visible:ring-3 focus-visible:ring-ring/50", collapsed ? "justify-center p-1" : "px-3 py-2.5")} />}
        >
          <span className="grid size-[34px] shrink-0 place-items-center rounded-full bg-linear-135 from-primary to-(--primary-2) text-[13px] font-bold text-primary-foreground">{initials}</span>
          {!collapsed && (<><span className="grid min-w-0 flex-1 leading-tight">
            <span className="truncate text-sm font-semibold">{name}</span>
            <span className="truncate text-xs text-muted-foreground">{email}</span>
          </span>
          <ChevronsUpDown className="size-4 shrink-0 text-muted-foreground" /></>)}
        </DropdownMenuTrigger>
      </Tip>
      <DropdownMenuContent side={collapsed ? "right" : "top"} align={collapsed ? "end" : "start"} className="w-56">
        <DropdownMenuItem onClick={() => settings.open()}>
          <Settings />
          Configurações
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <form action={signOut}>
          <DropdownMenuItem variant="destructive" nativeButton render={<button type="submit" className="w-full" />}>
            <LogOut />
            Sair
          </DropdownMenuItem>
        </form>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

type SidebarProps = {
  badges: Badges
  accounts: SidebarAccount[]
  user: { name: string; email: string }
  version: string
  /** Ambiente de desenvolvimento: a versão leva o selo "dev" */
  dev?: boolean
  appName: string
  collapsed: boolean
  accountsOpen: boolean
  signOut: () => Promise<void>
}

/** Sidebar do desktop: abre (16rem) ou recolhe só com ícones e dicas (3.5rem); a escolha fica num cookie. */
export function Sidebar({ badges, accounts, user, version, dev, appName, collapsed: initialCollapsed, accountsOpen: initialOpen, signOut }: SidebarProps) {
  const settings = useSettings()
  const [collapsed, setCollapsed] = useState(initialCollapsed)
  const [open, setOpen] = useState(initialOpen)

  const toggle = useCallback(() => {
    const next = !collapsed
    setCollapsed(next)
    // o atributo no <html> dá a largura (--sidebar-w) ao resto da página, inclusive à barra de ações em lote
    document.documentElement.dataset.sidebar = next ? "collapsed" : "expanded"
    setCookie("sidebar", next ? "collapsed" : "expanded")
  }, [collapsed])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "b") {
        e.preventDefault()
        toggle()
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [toggle])

  const setAccountsOpen = useCallback((v: boolean) => {
    setOpen(v)
    setCookie("sidebar-accounts", v ? "open" : "closed")
  }, [])

  const toggleLabel = collapsed ? "Expandir menu (Ctrl+B)" : "Recolher menu (Ctrl+B)"
  const versionLabel = `${appName} · versão ${version}${dev ? " · ambiente de desenvolvimento" : ""}`
  return (
    <TooltipProvider delay={150}>
      <aside
        data-collapsed={collapsed}
        className="sticky top-0 hidden h-svh w-(--sidebar-w) shrink-0 flex-col gap-5 border-r border-sidebar-border bg-sidebar pt-5 pb-4 transition-[width] duration-200 md:flex"
      >
        {/* Cabeçalho: o logo é o botão de recolher/expandir (o ícone do painel aparece ao passar o mouse); a versão fica ao lado do nome */}
        <div className={cn("flex shrink-0 items-center gap-2.5 overflow-hidden px-4", collapsed && "justify-center px-0")}>
          <Tip label={toggleLabel} show>
            <button type="button" onClick={toggle} aria-label={toggleLabel} aria-expanded={!collapsed} className="group/logo relative grid size-8 shrink-0 place-items-center rounded-[10px] outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring/50">
              <Logo className="transition-opacity duration-150 group-hover/logo:opacity-0 group-focus-visible/logo:opacity-0" />
              <span className="absolute inset-0 grid place-items-center rounded-[10px] bg-(--glass-2) text-foreground opacity-0 shadow-[inset_0_0_0_1px_var(--glass-b)] transition-opacity duration-150 group-hover/logo:opacity-100 group-focus-visible/logo:opacity-100">
                {collapsed ? <PanelLeftOpen className="size-[18px]" /> : <PanelLeftClose className="size-[18px]" />}
              </span>
            </button>
          </Tip>
          {!collapsed && (
            <>
              <span className="truncate text-[21px] font-bold tracking-[-0.04em]">{appName}</span>
              <Tip label={versionLabel} show side="bottom">
              <button
                type="button"
                onClick={() => settings.open("about")}
                className="num ml-auto inline-flex h-[18px] items-center gap-1.5 rounded-md border border-(--glass-b) bg-(--glass) px-1.5 text-[11px] text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-sidebar-ring/50"
              >
                v{version}
                {dev && <span className="size-1.5 rounded-full bg-warning" aria-label="dev" />}
              </button>
              </Tip>
            </>
          )}
        </div>

        <div className={cn("shrink-0 px-3", collapsed && "px-2")}>
          <CommandSearch accounts={accounts} collapsed={collapsed} />
        </div>

        <div className={cn("min-h-0 flex-1 overflow-x-hidden overflow-y-auto", collapsed && "[scrollbar-width:none]")}>
          <NavList badges={badges} accounts={accounts} collapsed={collapsed} accountsOpen={open} onAccountsOpenChange={setAccountsOpen} />
        </div>

        <div className={cn("px-3", collapsed && "px-2")}>
          <UserMenu name={user.name} email={user.email} signOut={signOut} collapsed={collapsed} />
        </div>
      </aside>
    </TooltipProvider>
  )
}
