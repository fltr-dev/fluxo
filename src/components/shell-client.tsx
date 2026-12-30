"use client"

import { Tip } from "@/components/ui/tooltip"
import { ChartColumn, ChevronRight, Eye, EyeOff, House, LogOut, Menu, Moon, Plus, RefreshCw, Settings, Sun, ArrowLeftRight } from "@/components/icons"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useCallback, useEffect, useState } from "react"
import { useFormStatus } from "react-dom"
import { Logo } from "@/components/logo"
import { useSettings } from "@/components/settings-dialog"
import { NavList, type Badges, type SidebarAccount } from "@/components/sidebar"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import { setCookie } from "@/lib/cookies-client"
import { isDark, applyTheme } from "@/lib/theme-client"
import { cn } from "@/lib/utils"
import { ACCOUNTS_HREF, currentNav, isActive } from "./nav-items"

/** "Visão › Início" no desktop; logo + nome da página no celular. */
export function Breadcrumb({ accounts }: { accounts: { id: number; name: string }[] }) {
  const path = usePathname()
  const nav = currentNav(path)
  // /contas/12 → "Configuração › Contas › Nome da conta"
  const account = path.startsWith(`${ACCOUNTS_HREF}/`) ? accounts.find((a) => `${ACCOUNTS_HREF}/${a.id}` === path) : undefined
  return (
    <>
      <nav className="hidden min-w-0 items-center gap-1.5 text-sm whitespace-nowrap text-muted-foreground md:flex" aria-label="Trilha">
        <span className="hidden lg:inline">{nav?.group}</span>
        <ChevronRight className="hidden size-3.5 lg:block" />
        {account ? (
          <>
            <Link href={ACCOUNTS_HREF} className="hover:text-foreground">{nav?.item.label}</Link>
            <ChevronRight className="size-3.5" />
            <span className="truncate font-medium text-foreground">{account.name}</span>
          </>
        ) : (
          <span className="truncate font-medium text-foreground">{nav?.item.label}</span>
        )}
      </nav>
      <div className="flex min-w-0 items-center gap-2.5 md:hidden">
        <Logo small />
        <span className="truncate text-base font-semibold">{account?.name ?? nav?.item.label ?? "fluxo"}</span>
      </div>
    </>
  )
}

/** Alterna claro ↔ escuro no login. Dentro do app o tema fica só em Configurações › Aparência. */
export function ThemeToggle({ className }: { className?: string }) {
  return (
    <Button variant="outline" size="icon-lg" className={cn("rounded-xl", className)} aria-label="Alternar tema" onClick={() => applyTheme(isDark() ? "light" : "dark")}>
      {/* os dois ícones ficam no DOM; o CSS escolhe, sem depender do tema na hidratação */}
      <Moon className="dark:hidden" />
      <Sun className="hidden dark:block" />
    </Button>
  )
}

/** Esconde os valores do hide() (classe .privacy no <html>, ver globals.css); cookie para o SSR já vir escondido. */
export function PrivacyToggle({ className }: { className?: string }) {
  function toggle() {
    const on = document.documentElement.classList.toggle("privacy")
    setCookie("privacy", on ? "1" : "0")
  }
  return (
    <Button variant="outline" size="icon-lg" className={cn("rounded-xl", className)} aria-label="Mostrar ou esconder valores" tooltip="Mostrar ou esconder valores" onClick={toggle}>
      <Eye className="in-[.privacy]:hidden" />
      <EyeOff className="hidden in-[.privacy]:block" />
    </Button>
  )
}

/** Botão de sincronizar: o ícone gira enquanto a server action roda. */
/** Topo do app. No Início (desktop) ele some: o cabeçalho da própria tela faz esse papel, como no canvas Grafite. */
export function TopBar({ className, children }: { className?: string; children: React.ReactNode }) {
  const path = usePathname()
  return <header className={cn(className, path === "/" && "md:hidden")}>{children}</header>
}

/**
 * Sincronizar. `live`: o status "Sincronizado há…" com o ponto vivo vira o próprio botão (cabeçalho do Início);
 * `compact`: só o ícone (celular); `icon`: só o ícone, no mesmo vidro dos botões ao lado (cabeçalho do Início).
 */
export function SyncButton({ compact, live, icon }: { compact?: boolean; live?: React.ReactNode; icon?: boolean }) {
  const { pending } = useFormStatus()
  // a onda do logo fica em loop enquanto a sincronização roda (CSS lê o atributo no <html>)
  useEffect(() => {
    const root = document.documentElement
    if (pending) root.dataset.syncing = "1"
    else delete root.dataset.syncing
    return () => void delete root.dataset.syncing
  }, [pending])
  if (live)
    return (
      <Tip label="Sincronizar agora" align="start">
      <button
        type="submit"
        disabled={pending}
        className="-mx-1.5 inline-flex h-6 w-fit items-center gap-2 rounded-md px-1.5 text-xs text-muted-foreground transition-colors duration-200 outline-none hover:bg-(--glass) hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50 disabled:cursor-progress"
      >
        {pending ? <RefreshCw className="size-3.5 animate-spin text-income" /> : <span className="live-dot size-[7px] rounded-full bg-income" />}
        {pending ? "Sincronizando…" : live}
      </button>
      </Tip>
    )
  if (icon)
    return (
      <Button type="submit" autoPending={false} variant="outline" size="icon-lg" className="rounded-xl" disabled={pending} aria-label={pending ? "Sincronizando…" : "Sincronizar agora"} tooltip="Sincronizar agora">
        <RefreshCw className={cn(pending && "animate-spin text-income")} />
      </Button>
    )
  return (
    <Button type="submit" autoPending={false} variant={compact ? "ghost" : "outline"} size={compact ? "icon-sm" : "lg"} className={cn("rounded-xl", compact && "max-md:size-9")} disabled={pending} aria-label="Sincronizar agora">
      <RefreshCw className={cn(pending && "animate-spin")} />
      {!compact && (pending ? "Sincronizando…" : "Sincronizar")}
    </Button>
  )
}

const MOBILE = [
  { href: "/", label: "Início", icon: House },
  { href: "/transacoes", label: "Transações", icon: ArrowLeftRight },
  { href: "/relatorios", label: "Relatórios", icon: ChartColumn },
]

/** Barra inferior do celular; "Mais" abre o restante do menu (com as contas) num painel lateral. */
export function MobileNav({ signOut, badges, accounts, accountsOpen: initialOpen, appName, version, dev }: { signOut: () => Promise<void>; badges: Badges; accounts: SidebarAccount[]; accountsOpen: boolean; appName: string; version: string; dev?: boolean }) {
  const path = usePathname()
  const settings = useSettings()
  const [open, setOpen] = useState(false)
  const [accountsOpen, setAccountsOpen] = useState(initialOpen)
  const toggleAccounts = useCallback((v: boolean) => {
    setAccountsOpen(v)
    setCookie("sidebar-accounts", v ? "open" : "closed")
  }, [])
  // tela fora da barra (Contas, Metas…) acende o "Mais", onde ela mora
  const debts = badges["/dividas"]
  const alert = typeof debts === "object" && debts.tone ? debts : undefined
  const at = MOBILE.findIndex((m) => isActive(m.href, path))
  const on = at < 0 ? MOBILE.length : at
  const tab = (i: number) =>
    cn(
      "relative z-10 flex min-w-0 flex-col items-center justify-center gap-0.5 rounded-full text-[11px] font-medium text-foreground/70 transition-[color,transform] duration-200 outline-none focus-visible:ring-2 focus-visible:ring-ring/50 active:scale-95",
      i === on && "text-primary [--duo-o:0.35]",
    )
  return (
    <nav className="fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-40 flex items-center gap-2.5 md:hidden" aria-label="Navegação principal">
      <div className="tabbar relative grid h-16 flex-1 grid-cols-4 rounded-full p-1.5">
        <span
          aria-hidden
          className="tabbar-on absolute inset-y-1.5 left-1.5 w-[calc((100%-0.75rem)/4)] rounded-full transition-transform duration-300 ease-[cubic-bezier(.2,.7,.2,1)] motion-reduce:transition-none"
          style={{ transform: `translateX(${on * 100}%)` }}
        />
        {MOBILE.map(({ href, label, icon: Icon }, i) => (
          <Link key={href} href={href} aria-current={i === at ? "page" : undefined} className={tab(i)}>
            <Icon className="size-[22px]" />
            <span className="max-w-full truncate px-1">{label}</span>
          </Link>
        ))}
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger className={tab(MOBILE.length)}>
            <span className="relative">
              <Menu className="size-[22px]" />
              {/* dívida em atraso ou vencendo: Dívidas mora aqui dentro, então o aviso aparece no "Mais" */}
              {alert && <span className={cn("absolute -top-0.5 -right-1 size-2 rounded-full", alert.tone === "danger" ? "bg-expense" : "bg-warning")} role="img" aria-label={`Dívidas: ${alert.label}`} />}
            </span>
            Mais
          </SheetTrigger>
          <SheetContent side="right" className="w-72 gap-0 p-0">
            <div className="flex h-14 items-center gap-2.5 border-b px-4">
              <Logo />
              <SheetTitle className="text-[21px] font-bold tracking-[-0.04em]">{appName}</SheetTitle>
              <span className="num ml-auto inline-flex h-[18px] items-center gap-1.5 rounded-md border border-(--glass-b) bg-(--glass) px-1.5 text-[11px] text-muted-foreground">
                v{version}
                {dev && <span className="size-1.5 rounded-full bg-warning" aria-label="dev" />}
              </span>
            </div>
            {/* fechar ao escolher uma tela; o botão de recolher as contas não deve fechar o painel */}
            <div className="flex-1 overflow-y-auto py-2" onClick={(e) => (e.target as HTMLElement).closest("a") && setOpen(false)}>
              <NavList badges={badges} accounts={accounts} accountsOpen={accountsOpen} onAccountsOpenChange={toggleAccounts} />
            </div>
            <div className="grid gap-1 border-t p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
              <div className="flex items-center gap-2">
                <Button
                  variant="ghost"
                  className="flex-1 justify-start"
                  onClick={() => {
                    setOpen(false)
                    settings.open()
                  }}
                >
                  <Settings />
                  Configurações
                </Button>
                <form action={signOut}>
                  <Button type="submit" variant="destructive">
                    <LogOut />
                    Sair
                  </Button>
                </form>
              </div>
            </div>
          </SheetContent>
        </Sheet>
      </div>
      <Tip label="Nova transação">
        <Link href="/transacoes?nova=1" aria-label="Nova transação" className="fab fab-round grid size-16 shrink-0 place-items-center rounded-full text-primary-foreground transition duration-150 active:scale-95">
          <Plus className="size-[26px]" />
        </Link>
      </Tip>
    </nav>
  )
}
