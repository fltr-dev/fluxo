"use client"

import { ArrowLeftRight, Plus, Search, Settings, type LucideIcon } from "@/components/icons"
import { useRouter } from "next/navigation"
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react"
import { AccountAvatar } from "@/components/account-avatar"
import { useSettings } from "@/components/settings-dialog"
import type { SidebarAccount } from "@/components/sidebar"
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog"
import { Tip } from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"
import { NAV } from "./nav-items"

// Busca do topo da sidebar (⌘K / Ctrl+K): ir para uma tela ou conta, ações rápidas e buscar nas transações.

type Item = { key: string; group: string; label: string; hint?: string; icon?: LucideIcon; account?: SidebarAccount; run: () => void }

/** Sem acento e minúsculo: "alimentacao" acha "Alimentação". */
const norm = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase()

const noop = () => () => {}
const useShortcutLabel = () =>
  useSyncExternalStore(
    noop,
    () => (/Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent) ? "⌘K" : "Ctrl K"),
    () => "⌘K",
  )

export function CommandSearch({ accounts, collapsed }: { accounts: SidebarAccount[]; collapsed?: boolean }) {
  const [open, setOpen] = useState(false)
  const shortcut = useShortcutLabel()

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault()
        setOpen((v) => !v)
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [])

  return (
    <>
      <Tip label={collapsed ? `Buscar (${shortcut})` : null} side="right">
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={`Buscar (${shortcut})`}
        aria-keyshortcuts="Control+K Meta+K"
        className={cn(
          "flex h-[38px] w-full items-center gap-2.5 rounded-xl border border-(--glass-b) bg-(--glass) text-sm text-muted-foreground transition-colors duration-200 outline-none hover:border-foreground/15 hover:text-foreground focus-visible:ring-2 focus-visible:ring-sidebar-ring/50",
          collapsed ? "justify-center px-0" : "px-3",
        )}
      >
        <Search className="size-[18px] shrink-0" />
        {!collapsed && (
          <>
            <span className="flex-1 text-left">Buscar…</span>
            <kbd className="num rounded-md border border-(--glass-b) bg-(--glass) px-1.5 text-[11px] leading-4">{shortcut}</kbd>
          </>
        )}
      </button>
      </Tip>
      <Dialog open={open} onOpenChange={setOpen}>
        {open && <Palette accounts={accounts} close={() => setOpen(false)} />}
      </Dialog>
    </>
  )
}

function Palette({ accounts, close }: { accounts: SidebarAccount[]; close: () => void }) {
  const router = useRouter()
  const settings = useSettings()
  const [q, setQ] = useState("")
  const [sel, setSel] = useState(0)
  const list = useRef<HTMLDivElement>(null)

  const all = useMemo<Item[]>(() => {
    const go = (href: string) => () => {
      close()
      router.push(href)
    }
    return [
      ...NAV.flatMap((g) => g.items.filter((i) => !i.disabled).map((i) => ({ key: i.href, group: "Ir para", label: i.label, hint: g.group, icon: i.icon, run: go(i.href) }))),
      ...accounts.map((a) => ({ key: `c${a.id}`, group: "Contas", label: a.name, account: a, run: go(`/contas/${a.id}`) })),
      { key: "nova", group: "Ações", label: "Nova transação", icon: Plus, run: go("/transacoes?nova=1") },
      {
        key: "config",
        group: "Ações",
        label: "Configurações",
        icon: Settings,
        run: () => {
          close()
          settings.open()
        },
      },
    ]
  }, [accounts, close, router, settings])

  const items = useMemo(() => {
    const t = norm(q.trim())
    if (!t) return all
    const hits = all.filter((i) => norm(i.label).includes(t) || (i.hint && norm(i.hint).includes(t)))
    // com texto, a primeira opção é sempre buscar nas transações dos últimos 12 meses
    const tx: Item = {
      key: "tx",
      group: "Transações",
      label: `Buscar “${q.trim()}” nas transações`,
      hint: "últimos 12 meses",
      icon: ArrowLeftRight,
      run: () => {
        close()
        router.push(`/transacoes?periodo=12m&q=${encodeURIComponent(q.trim())}`)
      },
    }
    return [tx, ...hits]
  }, [all, q, close, router])

  const active = Math.min(sel, items.length - 1)
  useEffect(() => {
    list.current?.querySelector(`[data-i="${active}"]`)?.scrollIntoView({ block: "nearest" })
  }, [active])

  return (
    <DialogContent
      showCloseButton={false}
      className="top-[16vh] max-h-[min(32rem,70vh)] translate-y-0 grid-rows-[auto_minmax(0,1fr)] gap-0 overflow-hidden rounded-2xl border border-(--glass-b) bg-popover/90 p-0 shadow-[inset_0_1px_0_var(--glass-hi),0_30px_80px_-24px_rgb(0_0_0/0.6)] backdrop-blur-2xl sm:max-w-xl"
    >
      <DialogTitle className="sr-only">Buscar</DialogTitle>
      <div className="flex items-center gap-3 border-b border-(--glass-b) px-4">
        <Search className="size-5 shrink-0 text-muted-foreground" />
        <input
          autoFocus
          value={q}
          onChange={(e) => {
            setQ(e.target.value)
            setSel(0)
          }}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown" || e.key === "ArrowUp") {
              e.preventDefault()
              const n = items.length
              setSel((active + (e.key === "ArrowDown" ? 1 : n - 1)) % n)
            } else if (e.key === "Enter") {
              e.preventDefault()
              items[active]?.run()
            }
          }}
          placeholder="Buscar telas, contas ou transações…"
          aria-label="Buscar"
          role="combobox"
          aria-expanded
          aria-controls="cmd-list"
          aria-activedescendant={items[active] ? `cmd-${items[active].key}` : undefined}
          className="h-14 min-w-0 flex-1 bg-transparent text-[15px] outline-none placeholder:text-muted-foreground"
        />
        <kbd className="num rounded-md border border-(--glass-b) bg-(--glass) px-1.5 text-[11px] leading-4 text-muted-foreground">Esc</kbd>
      </div>
      <div ref={list} id="cmd-list" role="listbox" aria-label="Resultados" className="overflow-y-auto p-2">
        {items.length === 0 && <p className="px-3 py-8 text-center text-sm text-muted-foreground">Nada encontrado.</p>}
        {items.map((it, i) => (
          <div key={it.key}>
            {it.group !== items[i - 1]?.group && <p className="num px-3 pt-2.5 pb-1.5 text-[11px] font-medium tracking-[0.08em] text-muted-foreground uppercase">{it.group}</p>}
            <button
              type="button"
              id={`cmd-${it.key}`}
              data-i={i}
              role="option"
              aria-selected={i === active}
              onMouseMove={() => i !== active && setSel(i)}
              onClick={it.run}
              className={cn("flex h-11 w-full items-center gap-3 rounded-xl px-3 text-left text-sm transition-colors duration-100", i === active && "bg-(--glass-2) shadow-[inset_0_0_0_1px_var(--glass-b)]")}
            >
              {it.account ? (
                <AccountAvatar look={it.account.look} size={22} />
              ) : it.icon ? (
                <it.icon className={cn("size-5 shrink-0 text-muted-foreground", i === active && "text-primary")} />
              ) : null}
              <span className="min-w-0 flex-1 truncate font-medium">{it.label}</span>
              {it.hint && <span className="shrink-0 text-xs text-muted-foreground">{it.hint}</span>}
            </button>
          </div>
        ))}
      </div>
    </DialogContent>
  )
}
