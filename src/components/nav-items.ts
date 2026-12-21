import {
  ArrowLeftRight,
  CalendarDays,
  ChartColumn,
  Gauge,
  HandCoins,
  Landmark,
  LayoutDashboard,
  ListChecks,
  ShieldCheck,
  Tags,
  Target,
  TrendingUp,
  type LucideIcon,
} from "@/components/icons"

/** `disabled`: aparece no menu, mas inativo (recurso escondido por enquanto) */
export type NavItem = { href: string; label: string; icon: LucideIcon; disabled?: boolean }

// Ordem e grupos da direção Grafite (canvas "Direções"): o que você vê, o que você tem, o que você planeja; ajustes por último.
export const NAV: { group: string; items: NavItem[] }[] = [
  {
    group: "Visão",
    items: [
      { href: "/", label: "Início", icon: LayoutDashboard },
      { href: "/transacoes", label: "Transações", icon: ArrowLeftRight },
      { href: "/calendario", label: "Calendário", icon: CalendarDays },
      { href: "/relatorios", label: "Relatórios", icon: ChartColumn },
    ],
  },
  {
    group: "Patrimônio",
    items: [
      { href: "/investimentos", label: "Investimentos", icon: TrendingUp },
      { href: "/contas", label: "Contas", icon: Landmark },
      { href: "/dividas", label: "Dívidas", icon: HandCoins },
    ],
  },
  {
    group: "Planejamento",
    items: [
      { href: "/metas", label: "Metas", icon: Target },
      { href: "/limites", label: "Limites", icon: Gauge },
      { href: "/reserva", label: "Reserva", icon: ShieldCheck },
    ],
  },
  {
    group: "Ajustes",
    items: [
      { href: "/categorias", label: "Categorias", icon: Tags },
      { href: "/regras", label: "Regras", icon: ListChecks },
    ],
  },
]

/** Rota cujos itens-filhos são as contas do usuário (sidebar). */
export const ACCOUNTS_HREF = "/contas"

export const isActive = (href: string, path: string) => (href === "/" ? path === "/" : path.startsWith(href))

/** Grupo e item da rota atual, para o breadcrumb. */
export function currentNav(path: string) {
  for (const g of NAV) for (const i of g.items) if (isActive(i.href, path)) return { group: g.group, item: i }
  return undefined
}
