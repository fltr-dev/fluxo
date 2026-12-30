import { Plus, TriangleAlert } from "@/components/icons"
import { cookies } from "next/headers"
import Link from "next/link"
import { redirect } from "next/navigation"
import { auth, ownerName, sessionIsCurrent, signOut } from "@/auth"
import { LogoLoader } from "@/components/logo"
import { NotificationBell, type BellItem } from "@/components/notification-bell"
import { PageTransition } from "@/components/page-transition"
import { PullToRefresh } from "@/components/pull-to-refresh"
import { Breadcrumb, MobileNav, PrivacyToggle, SyncButton, TopBar } from "@/components/shell-client"
import { CardAccounts } from "@/components/card-accounts"
import { CofyProvider } from "@/components/cofy/store"
import { SettingsProvider } from "@/components/settings-dialog"
import { Sidebar } from "@/components/sidebar"
import { buttonVariants } from "@/components/ui/button"
import { APP } from "@/lib/app-info"
import { accountLook } from "@/lib/banks"
import { ago } from "@/lib/format"
import { loadDebts, type DebtView } from "@/lib/debts"
import { ensureNotifications, getNotifySettings, listNotifications } from "@/lib/notifications"
import { pushConfigured, vapidPublicKey } from "@/lib/push"
import { listAccounts, shellStatus } from "@/lib/queries"
import { DEFAULT_NOTIFY } from "@/lib/domain/notifications"
import { DEFAULT_PRIMARY, primaryFromCookie, themeFromCookie } from "@/lib/theme"
import { syncNow } from "./contas/actions"

// O botão "Sincronizar" do topo roda a sync numa Server Action em qualquer tela
export const maxDuration = 60

/** Selo de Dívidas no menu: quantas estão em aberto; âmbar se algo vence em breve, vermelho se há atraso. */
function debtsBadge(views: DebtView[]) {
  const open = views.filter((v) => v.ev.remaining > 0)
  if (!open.length) return undefined
  const late = open.filter((v) => v.ev.status === "overdue").length
  const soon = open.filter((v) => v.ev.status === "soon").length
  return {
    count: open.length,
    tone: late ? ("danger" as const) : soon ? ("warn" as const) : undefined,
    label: `${open.length} em aberto${late ? `, ${late} em atraso` : soon ? `, ${soon} ${soon === 1 ? "vence" : "vencem"} em breve` : ""}`,
  }
}

async function logout() {
  "use server"
  await signOut({ redirectTo: "/login" })
}

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const [session, status, accounts, jar] = await Promise.all([auth(), shellStatus(), listAccounts(), cookies()])
  // Login trocado em Configurações: sessões antigas deixam de valer
  if (!(await sessionIsCurrent(session?.user))) redirect("/login?error=expired")

  // Sino: gera os avisos que faltam e lê os recentes; um erro aqui (ou nas dívidas) nunca derruba a tela
  const [owner, bell, notify, debts] = await Promise.all([
    ownerName(),
    ensureNotifications().then(() => listNotifications(15)).catch(() => ({ items: [], unread: 0 })),
    getNotifySettings().catch(() => undefined),
    loadDebts().then((d) => debtsBadge(d.views)).catch(() => undefined),
  ])
  // Nome salvo em Configurações › Conta; sem ele, o usuário de entrada
  const savedName = owner ?? ""
  const user = { name: savedName || session?.user?.name || "Você", email: session?.user?.email ?? "" }
  const demo = session?.user?.role === "demo"
  const bellItems: BellItem[] = bell.items.map((n) => ({ id: n.id, kind: n.kind, title: n.title, body: n.body, href: n.href, createdAt: n.createdAt.toISOString(), read: n.readAt != null }))
  const run = status.lastRun
  const syncError = status.connectionErrors.length > 0 || run?.status === "ERROR"
  const activeAccounts = accounts
    .filter((a) => !a.archived)
    .map((a) => ({ id: a.id, name: a.name, look: accountLook({ name: a.name, bank: a.bank, color: a.color, institution: a.institution }), investment: a.investmentId != null }))
  // Cada ativo da carteira tem a sua conta; na lista lateral eles ficariam dezenas: aparecem em Investimentos
  const sidebarAccounts = activeAccounts.filter((a) => !a.investment)
  const badges = { "/transacoes": status.uncategorized, ...(syncError && { "/contas": "danger" as const }), ...(debts && { "/dividas": debts }) }
  const accountsOpen = jar.get("sidebar-accounts")?.value !== "closed"

  return (
    <SettingsProvider
      user={{ ...user, role: session?.user?.role ?? "owner", savedName }}
      app={APP}
      theme={themeFromCookie(jar.get("theme")?.value)}
      primary={primaryFromCookie(jar.get("primary")?.value) ?? DEFAULT_PRIMARY}
      notify={{ settings: notify ?? DEFAULT_NOTIFY, configured: pushConfigured(), publicKey: vapidPublicKey(), demo }}
    >
      <CardAccounts ids={accounts.filter((a) => a.type === "CREDIT_CARD").map((a) => a.id)}>
      <CofyProvider demo={demo}>
      <div className="flex min-h-svh" style={demo ? ({ "--demo-bar": "1.875rem" } as React.CSSProperties) : undefined}>
        <Sidebar
          badges={badges}
          accounts={sidebarAccounts}
          user={user}
          version={APP.version}
          dev={APP.dev}
          appName={APP.name}
          collapsed={jar.get("sidebar")?.value === "collapsed"}
          accountsOpen={accountsOpen}
          signOut={logout}
        />

        <div className="flex min-w-0 flex-1 flex-col">
          <TopBar className="sticky top-0 z-30 flex h-14 shrink-0 items-center gap-2.5 border-b bg-background/78 px-4 backdrop-blur-[18px] backdrop-saturate-150 md:h-[60px] md:px-8">
            <div className="min-w-0 flex-1">
              <Breadcrumb accounts={activeAccounts.map((a) => ({ id: a.id, name: a.name }))} />
            </div>
            {syncError ? (
              <Link href="/contas" className="flex h-7 shrink-0 items-center gap-1.5 rounded-lg bg-red-500/10 px-2 text-xs text-red-700 lg:px-2.5 dark:text-red-400" aria-label="Erro na sincronização">
                <TriangleAlert className="size-4" />
                <span className="hidden lg:inline">Erro na sincronização</span>
              </Link>
            ) : (
              <span className="hidden items-center gap-1.5 text-xs text-muted-foreground lg:flex" title={run?.finishedAt?.toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" })}>
                <span className="live-dot size-[7px] rounded-full bg-income" />
                {run?.finishedAt ? `Sincronizado ${ago(run.finishedAt)}` : "Nunca sincronizado"}
              </span>
            )}
            {!demo && (
              <>
                <form action={syncNow} className="hidden md:block">
                  <SyncButton />
                </form>
                <form action={syncNow} className="md:hidden">
                  <SyncButton compact />
                </form>
                <Link href="/transacoes?nova=1" className={buttonVariants({ className: "h-9 rounded-xl px-3.5 max-md:hidden" })} aria-label="Nova transação">
                  <Plus />
                  <span className="hidden lg:inline">Transação</span>
                </Link>
              </>
            )}
            <PrivacyToggle />
            <NotificationBell items={bellItems} unread={bell.unread} />
          </TopBar>
          {demo && <div className="border-b bg-amber-500/10 px-4 py-1.5 text-center text-xs font-medium text-amber-700 md:px-6 dark:text-amber-300">Demonstração · dados fictícios · somente leitura</div>}
          <main className="mx-auto w-full max-w-7xl flex-1 px-4 pt-4 pb-32 md:px-8 md:pt-7 md:pb-12">
            <PageTransition>{children}</PageTransition>
          </main>
          {/* Gravação demorada (html[data-busy] por mais de 600ms): logo animado no centro da tela apagada */}
          <div className="ll-center ll-busy">
            <LogoLoader />
          </div>
        </div>

        <PullToRefresh />
        <MobileNav signOut={logout} badges={badges} accounts={sidebarAccounts} accountsOpen={accountsOpen} appName={APP.name} version={APP.version}
          dev={APP.dev} />
      </div>
      </CofyProvider>
      </CardAccounts>
    </SettingsProvider>
  )
}
