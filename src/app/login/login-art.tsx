import { BriefcaseBusiness, ShoppingCart } from "@/components/icons"
import { Bar } from "@/components/bits"
import { cn } from "@/lib/utils"

// cartões de vidro (o `glass` dos cards, no tema da página) flutuando em volta da moeda
const card = "float glass absolute rounded-2xl"

function Chip({ icon, label, value, tone, className }: { icon: React.ReactNode; label: string; value: string; tone: "income" | "expense"; className?: string }) {
  const color = tone === "income" ? "var(--income)" : "var(--expense)"
  return (
    <div className={cn(card, "flex items-center gap-3 py-2.5 pr-4 pl-2.5", className)}>
      <span className="cat-icon grid size-9 place-items-center rounded-[11px]" style={{ "--c": color } as React.CSSProperties}>
        {icon}
      </span>
      <span className="grid gap-0.5 leading-tight">
        <span className="text-[13px] text-muted-foreground">{label}</span>
        <span className="num text-sm font-semibold" style={{ color }}>
          {value}
        </span>
      </span>
    </div>
  )
}

// mesma onda do símbolo, em dois ciclos de 200 (a moeda tem 200 de largura): andar 200 fecha o loop
const COIN_FRONT = "M0 112 C33 100 67 100 100 112 S167 124 200 112 S267 100 300 112 S367 124 400 112 V200 H0Z"
const COIN_BACK = "M0 96 C33 84 67 84 100 96 S167 108 200 96 S267 84 300 96 S367 108 400 96 V200 H0Z"

/**
 * A moeda do fluxo em escala de ilustração, no login: o anel é luz na cor de destaque, o nível sobe ao abrir e as duas
 * ondas correm dentro dela, entre um salário que entra, uma compra que sai e a reserva enchendo. O que o app faz,
 * sem texto. Decorativo: fica fora da árvore de acessibilidade.
 */
export function LoginIllustration() {
  return (
    <div aria-hidden className="relative grid size-[380px] place-items-center">
      <div className="float relative">
        <svg viewBox="0 0 200 200" className="size-[240px] overflow-visible">
          <defs>
            <clipPath id="login-coin">
              <circle cx="100" cy="100" r="72" />
            </clipPath>
            {/* a água acende em cima e apaga no fundo da moeda */}
            <linearGradient id="login-water" x1="0" x2="0" y1="0" y2="1">
              {/* var() só funciona no style: o atributo stop-color não lê variáveis */}
              <stop offset="45%" style={{ stopColor: "var(--primary)" }} />
              <stop offset="100%" style={{ stopColor: "var(--primary)", stopOpacity: 0.35 }} />
            </linearGradient>
          </defs>
          <circle cx="100" cy="100" r="72" className="fill-foreground/4" />
          <g clipPath="url(#login-coin)">
            <g className="coin-fill">
              <path d={COIN_BACK} className="coin-wave coin-wave-back fill-primary/30" />
              <path d={COIN_FRONT} className="coin-wave" fill="url(#login-water)" />
            </g>
          </g>
          <circle cx="100" cy="100" r="86" fill="none" strokeWidth="16" className="stroke-primary" style={{ filter: "drop-shadow(0 6px 18px color-mix(in oklab, var(--primary) 30%, transparent))" }} />
        </svg>
      </div>
      {/* reflexo da luz no chão, respirando com a flutuação */}
      <div className="float-shadow absolute bottom-[7%] h-4 w-[46%] rounded-[50%] bg-primary/20 blur-lg" />

      <Chip icon={<BriefcaseBusiness className="size-4" />} label="Salário" value="+R$ 5.200,00" tone="income" className="top-[9%] -left-[12%]" />
      <Chip icon={<ShoppingCart className="size-4" />} label="Mercado" value="−R$ 84,90" tone="expense" className="bottom-[15%] -left-[18%] [animation-delay:-2s]" />
      <div className={cn(card, "bottom-[33%] left-[74%] grid w-48 gap-2.5 p-3.5 [animation-delay:-4s]")}>
        <div className="flex items-baseline justify-between text-[13px]">
          <span className="text-muted-foreground">Reserva</span>
          <span className="num font-semibold text-primary">72%</span>
        </div>
        <Bar value={0.72} />
        <span className="num text-xs text-muted-foreground">R$ 7.200 de R$ 10.000</span>
      </div>
    </div>
  )
}
