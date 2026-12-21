import type { Metadata, Viewport } from "next"
import { Funnel_Display, Geist, Geist_Mono } from "next/font/google"
import { cookies } from "next/headers"
import { Toaster } from "@/components/ui/sonner"
import { TooltipProvider } from "@/components/ui/tooltip"
import { primaryCss, primaryFromCookie, themeFromCookie } from "@/lib/theme"
import "./globals.css"

// Geist na interface; Funnel Display nos títulos (--font-heading); Geist Mono nos números, valores e rótulos (utilitário `num`) — DESIGN.md
const geist = Geist({ variable: "--font-sans", subsets: ["latin"] })
const funnel = Funnel_Display({ variable: "--font-display", subsets: ["latin"] })
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] })

export const metadata: Metadata = {
  // Aba do navegador: "Transações · fluxo"; cada page.tsx dá o próprio título
  title: { default: "fluxo", template: "%s · fluxo" },
  description: "Controle financeiro pessoal",
  applicationName: "fluxo",
  robots: { index: false, follow: false },
  // Instalado na tela inicial (iOS): abre sem a barra do Safari
  appleWebApp: { capable: true, title: "fluxo", statusBarStyle: "default" },
  formatDetection: { telephone: false },
}

// Cor da barra do navegador/PWA acompanha o fundo escolhido em Configurações (sem escolha, o tema do sistema)
const BG = { light: "#f3f3f1", dark: "#09090a", dim: "#232326" }
export async function generateViewport(): Promise<Viewport> {
  const theme = themeFromCookie((await cookies()).get("theme")?.value)
  return {
    width: "device-width",
    initialScale: 1,
    viewportFit: "cover",
    themeColor: theme === "system" ? [{ media: "(prefers-color-scheme: light)", color: BG.light }, { media: "(prefers-color-scheme: dark)", color: BG.dark }] : BG[theme],
  }
}

export default async function RootLayout({ children }: LayoutProps<"/">) {
  // theme: "light" | "dark" | "dim" (cinza) escolhido em Configurações; sem cookie o CSS segue o tema do sistema
  const jar = await cookies()
  const theme = themeFromCookie(jar.get("theme")?.value)
  // primary: id da cor de destaque (lista fixa em lib/theme); sem cookie vale o verde do globals.css
  const primary = primaryCss(primaryFromCookie(jar.get("primary")?.value))
  // "privacy=1": PrivacyToggle esconde os valores
  const privacy = jar.get("privacy")?.value === "1"
  // "privacy-style=dots": o modo privado troca o número por bolinhas em vez de borrar (Configurações › Aparência)
  const dots = jar.get("privacy-style")?.value === "dots"
  // "sidebar=collapsed": sidebar recolhida; o atributo dá a largura (--sidebar-w) a toda a página
  const sidebar = jar.get("sidebar")?.value === "collapsed" ? "collapsed" : "expanded"
  return (
    <html lang="pt-BR" data-sidebar={sidebar} className={`${geist.variable} ${funnel.variable} ${geistMono.variable} h-full antialiased ${theme === "system" ? "" : theme} ${privacy ? "privacy" : ""} ${dots ? "privacy-dots" : ""}`}>
      <head>
        <style id="app-primary" dangerouslySetInnerHTML={{ __html: primary }} />
      </head>
      <body className="min-h-full">
        {/* um só atraso para as dicas dos botões de ícone; passar de um botão para o vizinho troca a dica na hora */}
        <TooltipProvider>{children}</TooltipProvider>
        <Toaster />
        {/* blur do modo privado para texto SVG (eixos dos gráficos): o Chrome ignora filter: blur() em elementos SVG */}
        <svg aria-hidden className="absolute size-0">
          <filter id="privacy-blur" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="4" />
          </filter>
        </svg>
      </body>
    </html>
  )
}
