"use client"

import { Seg } from "@/components/seg"
import { Tip } from "@/components/ui/tooltip"
import { Bell, Cloud, Info, KeyRound, Monitor, Moon, Palette, Sun, type LucideIcon } from "@/components/icons"
import { createContext, useActionState, useContext, useMemo, useState } from "react"
import { updateCredentials } from "@/app/(app)/settings-actions"
import { DevBadge, fieldClass, FormActions } from "@/components/bits"
import { Logo } from "@/components/logo"
import { NotificationSettings, type NotifyProps } from "@/components/notification-settings"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog"
import { setCookie } from "@/lib/cookies-client"
import { PRIMARIES, THEMES, type PrimaryId, type ThemeId } from "@/lib/theme"
import { applyPrimary, applyTheme } from "@/lib/theme-client"
import { cn } from "@/lib/utils"

export type SettingsSection = "appearance" | "notifications" | "account" | "about"

const SECTIONS: { id: SettingsSection; label: string; icon: LucideIcon }[] = [
  { id: "account", label: "Conta", icon: KeyRound },
  { id: "appearance", label: "Aparência", icon: Palette },
  { id: "notifications", label: "Avisos", icon: Bell },
  { id: "about", label: "Sobre", icon: Info },
]

const THEME_ICON: Record<ThemeId, LucideIcon> = { system: Monitor, light: Sun, dim: Cloud, dark: Moon }

/** Rótulo de seção em mono maiúsculo, o mesmo de Limites e do painel do dia no Calendário. */
const OVERLINE = "font-mono text-[10.5px] leading-[14px] font-medium tracking-[0.09em] text-muted-foreground uppercase"
/** Lista ou caixa de vidro dentro do modal (linhas separadas por `border-b`). */
const GLASS_BOX = "rounded-2xl border border-(--glass-b) bg-(--glass)"

type AppInfo = { name: string; version: string; company: string; dev?: boolean; commit?: string }
type Props = {
  /** `name`: o que aparece (nome salvo ou, sem ele, o usuário); `savedName`: o nome salvo, "" = nenhum. */
  user: { name: string; email: string; role: "owner" | "demo"; savedName: string }
  app: AppInfo
  theme: ThemeId
  primary: PrimaryId
  notify: NotifyProps
  children: React.ReactNode
}

const Ctx = createContext<{ open: (section?: SettingsSection) => void; demo: boolean }>({ open: () => {}, demo: false })
/** Abre o modal de Configurações de qualquer lugar (menu do perfil, rodapé da sidebar, menu do celular); `demo`: sessão somente leitura. */
export const useSettings = () => useContext(Ctx)

// Cores fixas de cada fundo (as de globals.css), para a prévia não seguir o tema atual
const SWATCH = {
  light: { bg: "#f3f3f1", card: "#fcfcfb", ink: "#0a0a0b" },
  dim: { bg: "#232326", card: "#2c2c30", ink: "#fafafa" },
  dark: { bg: "#0b0b0c", card: "#18181b", ink: "#f4f4f5" },
}

/** Mini tela do fundo: barra lateral, um título e dois cartões, com o destaque na cor primária. */
const MiniScreen = ({ t, className }: { t: keyof typeof SWATCH; className?: string }) => {
  const c = SWATCH[t]
  return (
    <span className={cn("absolute inset-0 grid grid-cols-[22%_1fr] gap-1.5 p-1.5", className)} style={{ background: c.bg }}>
      <span className="rounded-[3px]" style={{ background: c.card }} />
      <span className="grid content-start gap-1.5">
        <span className="h-1.5 w-1/2 rounded-full opacity-70" style={{ background: c.ink }} />
        <span className="flex h-5 items-end rounded-[4px] p-1" style={{ background: c.card }}>
          <span className="h-1 w-1/3 rounded-full bg-primary" />
        </span>
        <span className="h-3.5 rounded-[4px]" style={{ background: c.card }} />
      </span>
    </span>
  )
}

export function SettingsProvider({ children, ...props }: Props) {
  const [open, setOpen] = useState(false)
  const [section, setSection] = useState<SettingsSection>("account")
  const api = useMemo(
    () => ({
      open: (s: SettingsSection = "account") => {
        setSection(s)
        setOpen(true)
      },
      demo: props.user.role === "demo",
    }),
    [props.user.role],
  )
  return (
    <Ctx.Provider value={api}>
      {children}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[calc(100svh-2rem)] grid-cols-[minmax(0,1fr)] grid-rows-[minmax(0,1fr)] gap-0 overflow-hidden rounded-2xl p-0 sm:max-w-3xl">
          {/* minmax(0,…): as abas rolam de lado e o conteúdo rola na vertical, em vez de esticar o modal para fora da tela */}
          <div className="grid min-h-0 grid-cols-[minmax(0,1fr)] grid-rows-[auto_minmax(0,1fr)] md:min-h-[min(30rem,calc(100svh-2rem))] md:grid-cols-[13.5rem_minmax(0,1fr)] md:grid-rows-[minmax(0,1fr)]">
            <div className="flex flex-col gap-1 border-b border-(--glass-b) bg-foreground/[0.025] p-3 md:border-r md:border-b-0 md:p-4">
              <DialogTitle className="px-2 pt-1 pb-2 text-lg font-semibold tracking-[-0.01em] md:pb-4">Configurações</DialogTitle>
              <DialogDescription className="sr-only">Conta, aparência, avisos e informações do sistema</DialogDescription>
              <Seg as="nav" base="nav-slide" className="-mx-1 flex gap-1 overflow-x-auto px-1 md:flex-col" aria-label="Seções">
                {SECTIONS.map(({ id, label, icon: Icon }) => (
                  <button
                    key={id}
                    type="button"
                    aria-current={section === id ? "page" : undefined}
                    onClick={() => setSection(id)}
                    className={cn(
                      "flex h-10 shrink-0 items-center gap-2.5 rounded-xl px-3 text-sm font-medium text-muted-foreground outline-none transition-colors duration-150 hover:bg-(--glass-2) hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50",
                      // o mesmo marcador do item ativo da sidebar: vidro que esquenta para o verde a partir do ícone
                      section === id && "nav-on text-foreground",
                    )}
                  >
                    <Icon className={cn("size-[18px]", section === id && "text-primary")} />
                    {label}
                  </button>
                ))}
              </Seg>
              <p className="mt-auto hidden justify-items-center gap-0.5 pt-6 text-center text-xs text-muted-foreground md:grid">
                {props.app.company}
                <span className="flex items-center gap-1.5">
                  <span className="num">Versão {props.app.version}</span>
                  {props.app.dev && <DevBadge />}
                </span>
              </p>
            </div>
            <div className="min-h-0 overflow-y-auto p-5 md:max-h-[34rem] md:p-7">
              {section === "appearance" && <Appearance theme={props.theme} primary={props.primary} />}
              {section === "notifications" && <NotificationSettings {...props.notify} />}
              {section === "account" && <Account user={props.user} />}
              {section === "about" && <About app={props.app} />}
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </Ctx.Provider>
  )
}

function Heading({ title, value }: { title: string; value?: string }) {
  return (
    <div className="grid gap-1">
      <h3 className="font-heading text-base font-semibold tracking-[-0.01em]">{title}</h3>
      {value && <p className="text-sm text-muted-foreground">{value}</p>}
    </div>
  )
}

/** Subtítulo dentro de uma seção: overline mono, com a escolha atual à direita ou uma dica embaixo. */
function Sub({ title, value, hint, className }: { title: string; value?: string; hint?: string; className?: string }) {
  return (
    <div className={cn("mb-3 grid gap-1", className)}>
      <div className="flex items-baseline justify-between gap-3">
        <h4 className={OVERLINE}>{title}</h4>
        {value && <span className="text-xs font-medium">{value}</span>}
      </div>
      {hint && <p className="text-sm text-muted-foreground">{hint}</p>}
    </div>
  )
}

/** Fundo e cor de destaque: só opções prontas, sem escolha livre de cor. */
function Appearance({ theme: initialTheme, primary: initialPrimary }: { theme: ThemeId; primary: PrimaryId }) {
  const [theme, setTheme] = useState(initialTheme)
  const [primary, setPrimary] = useState(initialPrimary)
  const primaryLabel = PRIMARIES.find((p) => p.id === primary)!.label
  // O modal só abre no cliente, então dá para ler o estilo direto da classe no <html> (o cookie serve ao SSR)
  const [dots, setDots] = useState(() => document.documentElement.classList.contains("privacy-dots"))

  return (
    <div className="grid gap-7">
      <Heading title="Aparência" value="Vale para este aparelho e fica salva neste navegador." />

      <section>
        <Sub title="Fundo" />
        {/* prévia de cada fundo numa mini tela; no celular só o texto embaixo, para as 4 caberem */}
        <div role="group" aria-label="Fundo" className="grid grid-cols-4 gap-2 sm:gap-3">
          {THEMES.map(({ id, label }) => {
            const Icon = THEME_ICON[id]
            const on = theme === id
            return (
              <button
                key={id}
                type="button"
                aria-pressed={on}
                onClick={() => {
                  setTheme(id)
                  applyTheme(id)
                }}
                className="group grid cursor-pointer gap-1.5 rounded-xl text-left outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
              >
                <span aria-hidden className={cn("relative aspect-[16/10] overflow-hidden rounded-[10px] border transition-[border-color,box-shadow] duration-200", on ? "border-transparent ring-2 ring-primary" : "border-(--glass-b) group-hover:border-foreground/25")}>
                  {id === "system" ? (
                    <>
                      <MiniScreen t="light" />
                      <MiniScreen t="dark" className="[clip-path:polygon(100%_0,100%_100%,0_100%)]" />
                    </>
                  ) : (
                    <MiniScreen t={id} />
                  )}
                </span>
                <span className={cn("flex items-center gap-1.5 text-[13px] font-medium", on ? "text-foreground" : "text-muted-foreground")}>
                  <Icon className={cn("size-3.5 max-sm:hidden", on && "text-primary")} />
                  {label}
                </span>
              </button>
            )
          })}
        </div>
      </section>

      <section>
        <Sub title="Cor de Destaque" value={primaryLabel} />
        <div role="radiogroup" aria-label="Cor de destaque" className="flex flex-wrap gap-1">
          {PRIMARIES.map((p) => {
            const on = primary === p.id
            return (
              <Tip key={p.id} label={p.label}>
              <button
                type="button"
                role="radio"
                aria-checked={on}
                aria-label={p.label}
                onClick={() => {
                  setPrimary(p.id)
                  applyPrimary(p.id)
                }}
                className={cn(
                  "grid size-10 place-items-center rounded-xl outline-none transition-colors duration-150 hover:bg-(--glass-2) focus-visible:ring-2 focus-visible:ring-ring/50",
                  // o mesmo estado ativo do .seg: vidro mais claro, contorno e sombra curta
                  on && "bg-(--glass-2) shadow-[inset_0_0_0_1px_var(--glass-b),0_4px_14px_-6px_rgb(0_0_0/0.35)]",
                )}
              >
                <span className="grid size-[18px] place-items-center rounded-full border-2" style={{ borderColor: p.vivid }}>
                  {on && <span className="size-1.5 rounded-full" style={{ background: p.vivid }} />}
                </span>
              </button>
              </Tip>
            )
          })}
        </div>
      </section>

      <section>
        <Sub title="Modo Privado" hint="Como os valores ficam escondidos ao tocar no olho" />
        <div role="radiogroup" aria-label="Modo privado" className="flex flex-wrap gap-2">
          {[
            { id: false, label: "Desfocar" },
            { id: true, label: "Bolinhas" },
          ].map((o) => (
            <button
              key={o.label}
              type="button"
              role="radio"
              aria-checked={dots === o.id}
              onClick={() => {
                setDots(o.id)
                document.documentElement.classList.toggle("privacy-dots", o.id)
                setCookie("privacy-style", o.id ? "dots" : null)
              }}
              className={cn(
                GLASS_BOX,
                "grid w-40 gap-1.5 p-3.5 text-left outline-none transition-colors duration-150 hover:bg-(--glass-2) focus-visible:ring-2 focus-visible:ring-ring/50",
                dots === o.id && "border-primary/40 bg-primary/[0.08] hover:bg-primary/[0.08]",
              )}
            >
              <span className="num text-base font-semibold" aria-hidden>
                R$ {o.id ? "••••••" : <span className="inline-block blur-[5px] select-none">1.234,56</span>}
              </span>
              <span className={cn("text-sm text-muted-foreground", dots === o.id && "font-medium text-primary")}>{o.label}</span>
            </button>
          ))}
        </div>
      </section>
    </div>
  )
}

// Campo de vidro (o fieldClass de bits com o fundo e o contorno do vidro); 16px no celular para o iOS não dar zoom
const input = cn(fieldClass, "h-10 rounded-xl border-(--glass-b) bg-(--glass) text-base shadow-none disabled:cursor-not-allowed disabled:opacity-60 md:text-sm dark:bg-(--glass)")
const label = "grid gap-1.5 text-[13px] font-medium"

const hint = "text-xs font-normal text-muted-foreground"

function Account({ user }: { user: Props["user"] }) {
  const [state, action, pending] = useActionState(updateCredentials, null)
  // Só trocar usuário ou senha pede a senha atual e encerra as sessões; o nome salva direto
  const [loginChanged, setLoginChanged] = useState(false)
  if (user.role === "demo")
    return (
      <div className="grid max-w-md gap-4">
        <Heading title="Conta" value="Seu nome e o login de entrada" />
        <label className={label}>
          Nome
          <input disabled defaultValue={user.name} className={input} />
        </label>
        <label className={label}>
          Usuário
          <input disabled defaultValue={user.email} className={input} />
          <span className={hint}>Usado só para entrar.</span>
        </label>
        <p className="rounded-2xl border border-dashed border-(--glass-b) p-4 text-sm text-muted-foreground">A demonstração é somente leitura: o nome, o login e a senha dela não podem ser alterados.</p>
      </div>
    )
  return (
    <form
      action={action}
      onChange={(e) => {
        const d = new FormData(e.currentTarget)
        setLoginChanged(String(d.get("username")).trim() !== user.email || !!d.get("newPassword"))
      }}
      onReset={() => setLoginChanged(false)}
      className="grid gap-5"
    >
      <div className="grid max-w-md gap-4">
      <Heading title="Conta" value="Seu nome e o login de entrada" />
      <Sub title="Perfil" className="mt-2 mb-0" />
      <label className={label}>
        Nome
        <input name="name" maxLength={60} defaultValue={user.savedName} placeholder={user.email} autoComplete="given-name" className={input} />
        <span className={hint}>Aparece na saudação e no menu.</span>
      </label>
      {/* o que vem daqui para baixo pede a senha atual e encerra as sessões; o nome, acima, salva direto */}
      <Sub title="Login" className="mt-3 mb-0" />
      <label className={label}>
        Usuário
        <input name="username" required minLength={3} maxLength={64} defaultValue={user.email} autoComplete="username" className={input} />
        <span className={hint}>Usado só para entrar.</span>
      </label>
      <label className={label}>
        Senha atual
        <input name="currentPassword" type="password" required={loginChanged} autoComplete="current-password" className={input} />
        <span className={hint}>Necessária para trocar o usuário ou a senha.</span>
      </label>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className={label}>
          Nova senha
          <input name="newPassword" type="password" minLength={8} maxLength={200} autoComplete="new-password" placeholder="Opcional" className={input} />
        </label>
        <label className={label}>
          Confirmar nova senha
          <input name="confirmPassword" type="password" maxLength={200} autoComplete="new-password" className={input} />
        </label>
      </div>
      {state && "error" in state && (
        <p role="alert" className="rounded-xl border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {state.error}
        </p>
      )}
      {state && "ok" in state && !loginChanged && (
        <p role="status" className="text-sm text-muted-foreground">
          {state.ok}
        </p>
      )}
      <p className={cn("text-xs", loginChanged ? "font-medium text-warning" : "text-muted-foreground")}>
        {loginChanged
          ? "Ao salvar, você sai de todos os aparelhos e entra de novo com o login novo. A senha fica guardada só como hash (scrypt)."
          : "Trocar só o nome não pede senha e não encerra a sessão."}
      </p>
      </div>
      <FormActions plain>
        <Button type="submit" size="lg" loading={pending}>
          {pending ? "Salvando…" : "Salvar alterações"}
        </Button>
      </FormActions>
    </form>
  )
}

function About({ app }: { app: AppInfo }) {
  return (
    <div className="grid gap-6">
      <div className="flex items-center gap-4">
        <Logo className="size-14 rounded-2xl [&_svg]:size-7" />
        <div className="grid">
          {/* wordmark: Geist 800, -0.03em, sempre em minúsculas */}
          <span className="text-xl font-extrabold tracking-[-0.03em]">{app.name}</span>
          <span className="text-sm text-muted-foreground">Controle financeiro pessoal</span>
        </div>
      </div>
      <dl className={cn(GLASS_BOX, "grid max-w-sm text-sm")}>
        {[
          ["Versão", app.version],
          ...(app.commit ? [["Build", app.commit]] : []),
          ["Desenvolvido por", app.company],
        ].map(([k, v]) => (
          <div key={k} className="flex items-center justify-between gap-4 border-b border-(--glass-b) px-3.5 py-3 last:border-0">
            <dt className={OVERLINE}>{k}</dt>
            <dd className={cn("font-medium", k !== "Desenvolvido por" && "num")}>{v}</dd>
          </div>
        ))}
      </dl>
      <p className="text-xs text-muted-foreground">
        © {new Date().getFullYear()} {app.company}. Todos os direitos reservados.
      </p>
    </div>
  )
}
