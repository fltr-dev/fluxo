// Ícones do fluxo: Hugeicons Stroke Rounded (MIT, @hugeicons/core-free-icons) com uma camada duotone desenhada aqui.
// Os nomes exportados são os do Lucide que o app já usava, para os componentes não mudarem. DESIGN.md › Ícones.
import { createElement, type ComponentType, type SVGProps } from "react"
import {
  AddCircleIcon,
  Alert02Icon,
  AlertCircleIcon,
  Archive02Icon,
  ArchiveArrowUpIcon,
  ArrowDataTransferVerticalIcon,
  ArrowDownRight01Icon,
  ArrowExpand01Icon,
  ArrowLeft01Icon,
  ArrowRight02Icon,
  ArrowUp01Icon,
  ArrowUp02Icon,
  ArrowUpDoubleIcon,
  AtIcon,
  Attachment01Icon,
  Award01Icon,
  BalanceScaleIcon,
  Briefcase01Icon,
  Briefcase02Icon,
  CalendarCheckOut01Icon,
  ChartHistogramIcon,
  ChartLineData01Icon,
  CloudIcon,
  ComputerIcon,
  Delete02Icon,
  Download04Icon,
  File02Icon,
  FileUploadIcon,
  FilterHorizontalIcon,
  GitMergeIcon,
  Idea01Icon,
  InformationCircleIcon,
  Invoice01Icon,
  Key01Icon,
  LeftToRightListBulletIcon,
  Link01Icon,
  LinkSquare02Icon,
  Loading03Icon,
  Logout01Icon,
  Money02Icon,
  Mortarboard02Icon,
  NotificationSquareIcon,
  PaintBoardIcon,
  PencilEdit01Icon,
  PencilEdit02Icon,
  PercentIcon,
  PieChartIcon,
  RepeatIcon,
  Rotate01Icon,
  ShoppingCart01Icon,
  SidebarLeft01Icon,
  SidebarLeftIcon,
  SmartPhone01Icon,
  SquareLock02Icon,
  StarIcon,
  Ticket01Icon,
  UnfoldMoreIcon,
  ViewOffSlashIcon,
} from "@hugeicons/core-free-icons"
import { CANVAS_ICONS } from "@/components/icons-canvas"
import { cn } from "@/lib/utils"

type IconNode = readonly (readonly [string, Readonly<Record<string, string | number>>])[]
export type LucideProps = SVGProps<SVGSVGElement> & { size?: number | string; strokeWidth?: number | string; absoluteStrokeWidth?: boolean }
export type LucideIcon = ComponentType<LucideProps>

// Camada duotone ("opção A"). Ícones do canvas (icons-canvas.ts) trazem a camada desenhada à mão: "du" é o
// preenchimento no tom do ícone (opacidade --duo-o) e "su" o traço secundário a 50%. Nos demais, toda forma
// fechada ganha o preenchimento automaticamente; traços abertos (setas, chevrons, check) ficam só em linha.
const closed = ([tag, a]: IconNode[number]) => !a.fill && (tag !== "path" || /z\s*$/i.test(String(a.d)))
const layer = (a: Readonly<Record<string, string | number>>) =>
  a.className === "du" ? { className: "duo", stroke: "none", fill: "currentColor" } : a.className === "su" ? { className: "su" } : {}

export function hugeIcon(node: IconNode, name: string): LucideIcon {
  const hand = node.some(([, a]) => a.className === "du" || a.className === "su")
  // absoluteStrokeWidth (do Lucide) é aceito e ignorado, para não vazar como atributo do <svg>
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const Icon = ({ size = 24, strokeWidth, absoluteStrokeWidth, className, ...rest }: LucideProps) =>
    createElement(
      "svg",
      {
        xmlns: "http://www.w3.org/2000/svg",
        width: size,
        height: size,
        viewBox: "0 0 24 24",
        fill: "none",
        stroke: "currentColor",
        strokeWidth: strokeWidth ?? 1.5,
        strokeLinecap: "round",
        strokeLinejoin: "round",
        "aria-hidden": true,
        className: cn("icon", className),
        ...rest,
      },
      ...(hand ? [] : node.filter(closed).map(([tag, { key, ...a }]) => createElement(tag, { ...a, key: "d" + key, className: "duo", stroke: "none", fill: "currentColor" }))),
      ...node.map(([tag, { key, ...a }]) => createElement(tag, { ...a, key, ...layer(a), ...(strokeWidth != null && { strokeWidth }) })),
    )
  Icon.displayName = name
  return Icon
}
/** Ícone desenhado no canvas, pelo nome de lá ("home", "transfer"…). */
export const canvas = (n: keyof typeof CANVAS_ICONS, name: string) => hugeIcon(CANVAS_ICONS[n] as unknown as IconNode, name)

export const Archive = hugeIcon(Archive02Icon, "Archive")
export const ArchiveRestore = hugeIcon(ArchiveArrowUpIcon, "ArchiveRestore")
export const ArrowBigUpDash = hugeIcon(ArrowUpDoubleIcon, "ArrowBigUpDash")
export const ArrowDownLeft = canvas("down", "ArrowDownLeft")
export const ArrowDownRight = hugeIcon(ArrowDownRight01Icon, "ArrowDownRight")
export const ArrowDownUp = hugeIcon(ArrowDataTransferVerticalIcon, "ArrowDownUp")
export const ArrowLeftRight = canvas("transfer", "ArrowLeftRight")
export const ArrowRight = hugeIcon(ArrowRight02Icon, "ArrowRight")
export const ArrowUp = hugeIcon(ArrowUp02Icon, "ArrowUp")
export const ArrowUpRight = canvas("up", "ArrowUpRight")
export const AtSign = hugeIcon(AtIcon, "AtSign")
export const Banknote = hugeIcon(Money02Icon, "Banknote")
export const BarChart3 = hugeIcon(ChartHistogramIcon, "BarChart3")
export const Bell = canvas("bell", "Bell")
export const BellRing = hugeIcon(NotificationSquareIcon, "BellRing")
export const Briefcase = hugeIcon(Briefcase01Icon, "Briefcase")
export const BriefcaseBusiness = hugeIcon(Briefcase02Icon, "BriefcaseBusiness")
export const Calendar = canvas("cal", "Calendar")
export const CalendarClock = hugeIcon(CalendarCheckOut01Icon, "CalendarClock")
export const CalendarDays = canvas("cal", "CalendarDays")
export const Car = canvas("car", "Car")
export const ChartColumn = canvas("report", "ChartColumn")
export const ChartLine = hugeIcon(ChartLineData01Icon, "ChartLine")
export const ChartPie = hugeIcon(PieChartIcon, "ChartPie")
export const Check = canvas("tick", "Check")
export const ChevronDown = canvas("chevdown", "ChevronDown")
export const ChevronLeft = hugeIcon(ArrowLeft01Icon, "ChevronLeft")
export const ChevronRight = canvas("right", "ChevronRight")
export const ChevronUp = hugeIcon(ArrowUp01Icon, "ChevronUp")
export const ChevronsUpDown = hugeIcon(UnfoldMoreIcon, "ChevronsUpDown")
export const CircleAlert = hugeIcon(AlertCircleIcon, "CircleAlert")
export const CircleCheck = canvas("check", "CircleCheck")
export const CirclePlus = hugeIcon(AddCircleIcon, "CirclePlus")
export const Clock = canvas("clock", "Clock")
export const Cloud = hugeIcon(CloudIcon, "Cloud")
export const Coins = canvas("coins", "Coins")
export const CreditCard = canvas("card", "CreditCard")
export const Download = hugeIcon(Download04Icon, "Download")
export const Ellipsis = canvas("more", "Ellipsis")
export const ExternalLink = hugeIcon(LinkSquare02Icon, "ExternalLink")
export const Eye = canvas("eye", "Eye")
export const EyeOff = hugeIcon(ViewOffSlashIcon, "EyeOff")
export const FileText = hugeIcon(File02Icon, "FileText")
export const FileUp = hugeIcon(FileUploadIcon, "FileUp")
export const Funnel = canvas("filter", "Funnel")
export const Gauge = canvas("limit", "Gauge")
export const GraduationCap = hugeIcon(Mortarboard02Icon, "GraduationCap")
export const HandCoins = canvas("debt", "HandCoins")
export const HeartPulse = canvas("health", "HeartPulse")
export const House = canvas("home", "House")
export const Info = hugeIcon(InformationCircleIcon, "Info")
export const KeyRound = hugeIcon(Key01Icon, "KeyRound")
export const Landmark = canvas("bank", "Landmark")
export const LayoutDashboard = canvas("dash", "LayoutDashboard")
export const Lightbulb = hugeIcon(Idea01Icon, "Lightbulb")
export const Link2 = hugeIcon(Link01Icon, "Link2")
export const List = hugeIcon(LeftToRightListBulletIcon, "List")
export const ListChecks = canvas("rules", "ListChecks")
export const ListFilter = hugeIcon(FilterHorizontalIcon, "ListFilter")
export const Loader2 = hugeIcon(Loading03Icon, "Loader2")
export const LoaderCircle = hugeIcon(Loading03Icon, "LoaderCircle")
export const Lock = hugeIcon(SquareLock02Icon, "Lock")
export const LogOut = hugeIcon(Logout01Icon, "LogOut")
export const Maximize2 = hugeIcon(ArrowExpand01Icon, "Maximize2")
export const Menu = canvas("menu", "Menu")
export const Merge = hugeIcon(GitMergeIcon, "Merge")
export const Monitor = hugeIcon(ComputerIcon, "Monitor")
export const Moon = canvas("moon", "Moon")
export const MoreHorizontal = canvas("more", "MoreHorizontal")
export const Palette = hugeIcon(PaintBoardIcon, "Palette")
export const PanelLeftClose = hugeIcon(SidebarLeft01Icon, "PanelLeftClose")
export const PanelLeftOpen = hugeIcon(SidebarLeftIcon, "PanelLeftOpen")
export const Paperclip = hugeIcon(Attachment01Icon, "Paperclip")
export const PenSquare = hugeIcon(PencilEdit02Icon, "PenSquare")
export const Pencil = hugeIcon(PencilEdit01Icon, "Pencil")
export const Percent = hugeIcon(PercentIcon, "Percent")
export const PiggyBank = canvas("piggy", "PiggyBank")
export const Plus = canvas("plus", "Plus")
export const Receipt = hugeIcon(Invoice01Icon, "Receipt")
export const RefreshCw = canvas("sync", "RefreshCw")
export const Repeat = hugeIcon(RepeatIcon, "Repeat")
export const RotateCw = hugeIcon(Rotate01Icon, "RotateCw")
export const Scale = hugeIcon(BalanceScaleIcon, "Scale")
export const Search = canvas("search", "Search")
export const Settings = canvas("settings", "Settings")
export const ShieldCheck = canvas("shield", "ShieldCheck")
export const ShoppingBag = canvas("bag", "ShoppingBag")
export const ShoppingCart = hugeIcon(ShoppingCart01Icon, "ShoppingCart")
export const Smartphone = hugeIcon(SmartPhone01Icon, "Smartphone")
export const Sparkles = canvas("magic", "Sparkles")
export const Star = hugeIcon(StarIcon, "Star")
export const Sun = canvas("sun", "Sun")
export const Tag = canvas("tag", "Tag")
export const Tags = canvas("tag", "Tags")
export const Target = canvas("target", "Target")
export const Ticket = hugeIcon(Ticket01Icon, "Ticket")
export const Trash2 = hugeIcon(Delete02Icon, "Trash2")
export const TrendingUp = canvas("invest", "TrendingUp")
export const TriangleAlert = hugeIcon(Alert02Icon, "TriangleAlert")
export const Trophy = hugeIcon(Award01Icon, "Trophy")
export const Utensils = canvas("food", "Utensils")
export const Wallet = canvas("wallet", "Wallet")
export const X = canvas("close", "X")
export const CheckIcon = Check
export const ChevronDownIcon = ChevronDown
export const ChevronRightIcon = ChevronRight
export const ChevronUpIcon = ChevronUp
export const PlusIcon = Plus
export const SearchIcon = Search
export const XIcon = X
