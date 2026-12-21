# fluxo — Design System

Controle financeiro pessoal, **por FLTR Systems**. Este arquivo é a fonte de verdade para gerar telas (Claude Design, protótipos) e para mudar o código. A página visual com tudo renderizado fica no artifact "Fluxo Design System".

> Estado: **aplicado no código**. Os tokens abaixo são os do `src/app/globals.css` (nomes do shadcn), a fonte vem de `src/app/layout.tsx`, o logo de `src/components/logo.tsx` e os ícones de `src/app/icon.svg` e `public/icons/*.svg` (os PNG e o `favicon.ico` são gerados a partir desses SVG). O nome vem de `src/lib/app-info.ts`.

## Princípios

1. **Grafite.** Direção visual "Grafite": fundo grafite quase preto (claro: papel `#F3F3F1`), superfícies de vidro com contorno fino e luz no topo, o verde fluxo como *luz* (brilho, gráfico, ação), nunca como fundo de bloco. Um único momento de impacto por tela: o hero escuro do Dashboard, com brilho verde atrás do valor e um contorno de luz fixo (`.rim`).
2. **Números primeiro.** O valor é o elemento mais forte da tela. Sempre em Geist Mono (`num`), alinhado à direita em listas.
3. **Cor só com significado.** Verde-receita, rosa-despesa, âmbar-atenção, vermelho-erro. A cor de destaque (verde fluxo) é para ação e navegação, nunca para dizer "dinheiro entrou".
4. **Celular primeiro.** PWA em retrato: alvos de toque ≥ 44px, barra inferior, ação principal ao alcance do polegar. No desktop, a mesma interface ganha sidebar e mais colunas.
5. **Privacidade.** O modo privado (olho no topo) borra **só dinheiro e dados de conta**: saldos, faturas, limites de cartão, dívidas, metas, reserva, investimentos (valor, preço, proventos) e valores em gráficos e tooltips. Contagens, datas, percentuais (de meta, de limite, rentabilidade), quantidades de cotas, ordem e versão ficam visíveis; campos de formulário não borram, para dar para ver o que se digita. **Como marcar:** use `<Money>` (já é `sensitive`); num `brl(...)` solto ponha a classe `sensitive` no elemento do valor; no meio de uma frase, envolva só o número em `<span className="sensitive">`; dica de campo (`Field hint`) e descrição do painel de ações borram sozinhas quando têm "R$". `tabular-nums` é só tipografia e não esconde nada. O eixo Y dos gráficos Recharts borra sozinho; gráfico com eixo em % marca `axis-public`. Na dúvida se é dinheiro, borre.

## Marca

- **Nome:** fluxo, sempre em minúsculas (inclusive no começo de frase dentro da interface). Vem de "fluxo de caixa", que é o que o app mostra. Assinatura: "por FLTR Systems" (rodapé, login, Sobre).
- **Símbolo:** uma moeda vista de frente (anel) com o nível subindo em duas ondas. A onda de trás (45% de opacidade) é o dinheiro que entra; a da frente, cheia, é o que fica guardado. Diz crescimento sem seta nem gráfico de barras.
- **Ícone do app** (favicon, PWA, apple-icon): quadrado arredondado (raio 22% do lado) em `verde-600` com o símbolo branco.

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
  <defs><clipPath id="c"><circle cx="50" cy="50" r="25"/></clipPath></defs>
  <rect width="100" height="100" rx="22" fill="#08845A"/>
  <circle cx="50" cy="50" r="30" fill="none" stroke="#fff" stroke-width="7"/>
  <path clip-path="url(#c)" d="M10 50 C 28 38 42 60 60 46 S 84 34 92 38 V95 H10Z" fill="#fff" fill-opacity=".45"/>
  <path clip-path="url(#c)" d="M10 62 C 28 50 42 74 60 58 S 84 48 92 52 V95 H10Z" fill="#fff"/>
</svg>
```

- **Símbolo solto** (sem o quadrado, herda `currentColor`): o mesmo anel e as mesmas ondas, sem o `rect`, com `stroke-width="6"` e ampliado 1,5× em volta do centro.
- **Wordmark:** "fluxo" em Geist 800, `letter-spacing: -0.03em`, à direita do ícone com gap de 10px (ícone 32px com texto 20px; ícone 28px com texto 18px).
- **No tema escuro, dentro do app:** o ícone usa o tom vivo `verde-400` com o símbolo em `verde-950`, e o texto em `foreground`. O ícone do app instalado continua verde-600 + branco.
- **Tamanho mínimo:** 16px (favicon). Área de respiro = 25% do lado do ícone.
- **Não fazer:** girar ou inclinar, usar gradiente ou cor fora do destaque, trocar a moeda por cifrão, escrever "Fluxo"/"FLUXO" ou em outra fonte, colocar o ícone sobre fotos.
- **Maskable (Android):** símbolo solto branco dentro do círculo seguro de 80%; fundo `verde-600` sangrando até a borda.

## Mascote: Cofy

Porquinho-cofrinho **de perfil** (focinho à esquerda, fenda nas costas, rabinho enrolado) que guarda a moeda do fluxo. Em `src/components/cofy-mascot.tsx` (`CofyAvatar` e `CofyPose`: padrão, pensando, comemorando). Cores: corpo `#F4A7B9`, orelhas e focinho `#E27F98`, fenda e narinas `#B0485F`, moeda em verde fluxo; fundo do avatar verde 50 (verde 950 no escuro). Aparece no chat, no botão flutuante, no estado vazio, na "dica" de Dívidas e no menu (ícone `PiggyBank`). Tom: calmo, direto, número primeiro, sem exagero; só fala de finanças e do fluxo. Mensagens do usuário no chat usam a cor primária.

## Cor

### Escala Verde fluxo (marca)

| 50 | 100 | 200 | 300 | 400 | 500 | 600 | 700 | 800 | 900 | 950 |
|---|---|---|---|---|---|---|---|---|---|---|
| `#EDFAF3` | `#D2F3E2` | `#A6E6C7` | `#6FD3A6` | `#36BC84` | `#12A06A` | `#08845A` | `#08694A` | `#0A533D` | `#0A4433` | `#03261C` |

`600` é o destaque no tema claro (4,7:1 com branco, AA). `400` é o destaque nos temas escuros (8,2:1 sobre zinc-950), com texto `950` por cima.

### Tokens (mesmos nomes do `globals.css`)

| Token | Claro | Preto (escuro) | Uso |
|---|---|---|---|
| `--background` | `#F3F3F1` | `#09090A` | fundo da página (+ `--aura`, luz suave fixa no topo) |
| `--foreground` | `#0A0A0B` | `#F4F4F5` | texto principal |
| `--glass` | `rgb(255 255 255 / .72)` | `rgb(255 255 255 / .035)` | fundo dos cards (vidro, `glass`) |
| `--glass-b` / `--glass-hi` | `rgb(0 0 0 / .07)` / `#FFF` | `rgb(255 255 255 / .08)` / `.09` | contorno do vidro / luz no topo |
| `--card` / `--popover` | `#FCFCFB` / `#FFF` | `#121213` / `#141416` | superfícies opacas (o que precisa cobrir: linhas que arrastam, menus) |
| `--muted` / `--secondary` / `--accent` | `#E9E9E6` | `#1C1C1F` | fundos sutis, trilhos, skeleton |
| `--muted-foreground` | `#52525B` | `#A1A1AA` | texto secundário |
| `--border` | `rgb(0 0 0 / .08)` | `rgb(255 255 255 / .08)` | divisórias |
| `--input` | `rgb(0 0 0 / .12)` | `rgb(255 255 255 / .11)` | borda de campos |
| `--primary` | `#087A52` | `#3DDC97` | ação, ícone da página ativa, foco |
| `--primary-foreground` | `#FFFFFF` | `#04150E` | texto sobre primary |
| `--ring` | `#087A52` | `#3DDC97` | anel de foco |
| `--income` | `#047857` | `#4ADE80` | receitas, variação boa |
| `--expense` | `#BE123C` | `#FB7185` | despesas, variação ruim |
| `--warning` | `#B45309` | `#FBBF24` | limite perto de estourar, pendente |
| `--destructive` | `#DC2626` | `#EF4444` | excluir, sair, erro |
| `--sidebar-accent` | `rgb(0 0 0 / .05)` | `rgb(255 255 255 / .06)` | fundo neutro do item ativo |
| `--sidebar-accent-foreground` | `#0A0A0B` | `#F4F4F5` | texto do item ativo |
| `--duo-o` | `.16` | `.22` | opacidade da camada duotone dos ícones |

**Fundo Cinza** (`.dim`, escuro mais claro): `--background #232326`, `--card #2C2C30`, `--glass rgb(255 255 255 / .05)`, `--muted #37373C`, `--muted-foreground #A8A8B0`, `--border #3D3D43`, `--input #55555C`. Demais tokens iguais ao Preto.

**Hero** (`.hero`, `globals.css`): grafite escuro nos dois temas (`linear-gradient(160deg, #1B1C1F, #0C0D0F)` + brilho `rgb(61 220 151 / .22)` no canto superior esquerdo + trama de pontos de 16px só atrás do título e do valor, que some antes do gráfico para não se misturar com a linha e a grade). Redefine os tokens do tema escuro por dentro e usa sempre o verde `#3DDC97` (a cor de destaque escolhida não entra no hero). Raio 26px. Com `.rim`, a borda ganha um contorno de luz fixo de 1px: verde no canto do valor, apagando ao longo do card, violeta leve no canto oposto. Sem animação na borda e sem linha branca extra no topo. **Card de patrimônio líquido do Início** (`.hero.hero-vivid`, `NetWorthArea`): o mesmo grafite escuro, com a cor só onde há conteúdo: brilho verde atrás do valor e violeta atrás do ponto final do gráfico, sem manchas nos cantos, e na linha do gráfico, que vai do verde `#3DDC97` ao azul `#38BDF8` e ao violeta `#A78BFA`, com área azul→violeta e o ponto final aceso em violeta. Ocupa a largura toda. De cima para baixo: selo "Patrimônio Líquido" e a variação no mês (hoje contra o fim do mês passado) em verde (`tag-up`) quando cresceu e vermelho (`tag-down`) quando caiu; a dica desse selo traz o ganho na janela do gráfico ("+R$ … em 12 meses"); o seletor 3m/6m/12m no canto direito; o valor 32/40px com centavos a 50%; "Ativos · Passivos"; o gráfico **de ponta a ponta**, 200/230px, sem eixo Y e sem chip de "Hoje"; e, embaixo, três cartões de vidro (`.glass-in`, 3 colunas a partir de sm) que levam às telas: Contas (azul), Investimentos (verde), Reserva (violeta), cada um com um ponto aceso na cor, o rótulo e o valor. A soma dos três dá os ativos. A reserva de emergência mora aqui: a dica do cartão Reserva diz os meses cobertos e quanto do alvo já tem. No hero, `.tag` vira pílula branca translúcida de 28px e o tooltip (`tooltip-glass`) vira vidro branco a 10% com o mesmo blur, porque o popover escuro some sobre o grafite.

**Tooltip** (`tooltip-glass`, `globals.css`): gráficos e dicas usam o mesmo vidro: acrílico: o fundo do popover a 55% com `backdrop-filter: blur(28px) saturate(180%)`, que deixa ver o fundo de leve, contorno fino de 12% da cor do texto, luz no topo e sombra suave. Com mais de uma série, cada valor vem na cor da série (série em degradê informa a cor sólida em `colors`). Dica de botão: 12/500, padding 6×10, raio `md`, 6px acima do botão (ou do lado que couber), abre em 250ms (o `TooltipProvider` do `app/layout.tsx`; na sidebar recolhida, 150ms e à direita) e, passando de um botão para o vizinho, troca na hora; entra e sai em 100ms com escala de 95%.

**Camadas por cima** (`glass-pop`): popover, menus, select, modal e painéis laterais usam o fundo do popover a 80% com blur 24 e saturação 170%, mantendo o anel e a sombra de cada componente.

**Gráficos de barra:** sob o mouse, uma coluna de vidro (`GlassCursor`: degradê de 16% a 2% na cor, raio 12, contorno a 20%) em vez do retângulo cinza. Receitas x despesas: barras de 16px raio 6, verde `income` e rosa `expense` que somem para baixo (de 100% a 22%), coluna verde no hover e o último mês em negrito no eixo. **Receitas sempre à esquerda, despesas à direita:** as duas `<Bar>` ficam sempre montadas e a legenda só liga `hide` (desmontar e remontar trocava a ordem). **Fluxo de caixa** (`CashFlow`, Início): título, "Sobrou/Faltou R$ … em {mês}" e, à direita, as legendas e o seletor 6M/12M; barras de 240px. Ao lado (1,7fr | 1fr), **Alocação da carteira** (`AllocationCard`): rosca de 188px (furo 74%, fatias com raio 6 e respiro de 2,5°), no centro o total e "N ativos" ou, sob o mouse, a classe com valor e %; o valor do centro encolhe para caber sempre no furo (até 20px), nunca por cima das fatias; passar sobre uma fatia ou linha da lista apaga as outras a 25%; lista com ponto aceso e %; rodapé "Rentabilidade no mês" e o CDI. **Legendas** (`LegendButton`) são pílulas de vidro de 32px com o ponto na cor da série; clicar esconde a série (riscada, a 50%).

**Gráficos** (`--chart-1..5`): claro `#12A06A #0EA5E9 #8B5CF6 #F59E0B #F43F5E`; escuro `#3DDC97 #38BDF8 #A78BFA #FBBF24 #FB7185`. Receita × despesa em gráficos usa `--income` e `--expense`, não a série 1..5.

**Categorias de investimento** (`--inv-*`), sempre nesta ordem nos gráficos (a cor segue a categoria, nunca o ranking); validadas para daltonismo em cada tema, com legenda e % escritos ao lado. Vizinhas na carteira típica (Pós, Ações, Pré, BDR, Fundos) não podem repetir família de cor: BDR é rosa-escuro justamente para não se confundir com o âmbar do Pré-fixado e o laranja do ETF.

| Categoria | Claro | Escuro |
|---|---|---|
| Pós-fixado | `#12A06A` | `#12A06A` |
| Ações | `#0EA5E9` | `#0284C7` |
| FII | `#8B5CF6` | `#8B5CF6` |
| Pré-fixado | `#F59E0B` | `#D97706` |
| Cripto | `#F43F5E` | `#E11D48` |
| Inflação | `#2563EB` | `#3B82F6` |
| BDR | `#BE185D` | `#F472B6` |
| Fundos | `#9333EA` | `#9333EA` |
| ETF | `#EA580C` | `#EA580C` |
| Outros | `#71717A` | `#A1A1AA` |

Nos gráficos de rentabilidade a **carteira** é a linha cheia em `foreground`; cada índice tem a sua cor (`--idx-cdi` azul, `--idx-ibov` laranja, `--idx-ipca` verde-água, `--idx-poupanca` amarelo, `--idx-dolar` rosa, com tons próprios no escuro) e também o seu traço, para a cor nunca ser o único sinal. A ordem é a validada para daltonismo nos pares vizinhos; os três primeiros passam em todos os pares, por isso só CDI e IBOV começam visíveis. A Selic não entra: anda colada no CDI. Texto (rótulo e valor) nunca usa a cor da série. A **Evolução** abre em "% Rentabilidade" (primeira opção do segmentado; abre em "R$ Patrimônio" só quando ainda não há dois meses de rentabilidade): a carteira é uma área com degradê de `foreground` 13% até a linha do zero, cada série termina num ponto no último mês, e as pílulas acima do gráfico ligam/desligam as séries e mostram o acumulado de cada uma (desligada = borda tracejada, riscada e apagada). As pílulas quebram em linhas também no celular (rolagem lateral dentro do card arredondado com `overflow-hidden` deixava a fileira sem pintar no Chromium). Ganho/perda do mês usa `--income`/`--expense`.

### Cores de destaque (Configurações › Aparência)

Escolha por aparelho; `light` vale no tema claro, `vivid` nos escuros. Tons suaves (fundo do item ativo, chips) saem de `color-mix(in oklab, var(--primary) 10%, var(--card))`.

| id | Nome | light | vivid |
|---|---|---|---|
| `green` (mantém o id) | **Verde (padrão)** | `#08845A` | `#36BC84` |
| `teal` | Turquesa | `#0F766E` | `#14B8A6` |
| `blue` | Azul | `#1D4ED8` | `#3B82F6` |
| `indigo` | Índigo | `#4338CA` | `#5F62EE` |
| `purple` | Roxo | `#7E22CE` | `#A855F7` |
| `yellow` | Amarelo | `#A16207` | `#EAB308` |
| `orange` | Laranja | `#C2410C` | `#F97316` |
| `red` | Vermelho | `#B91C1C` | `#EF4444` |
| `pink` | Rosa | `#BE185D` | `#EC4899` |

Telas de referência usam sempre **Verde + Claro**, e conferem o Preto.

## Tipografia

- **Interface:** Geist (Google Fonts, `next/font`), variável. Fallback: `ui-sans-serif, system-ui, sans-serif`.
- **Títulos:** Funnel Display (Google Fonts, `next/font`, `--font-display` → token `--font-heading`), variável: grotesca de desenho próprio, com terminais que afunilam. Vale em `h1` e `h2` (regra base no `globals.css`) e nos títulos de card, modal e painel (`CardTitle`, `DialogTitle`, `SheetTitle` usam `font-heading`). `h3` fica na Geist, porque é o texto de linhas de lista. O wordmark "fluxo" continua na Geist 800.
- **Mono:** Geist Mono em todo número e rótulo: valores (`<Money>`, `<Delta>`), o patrimônio do hero, KPIs, overlines (grupos da sidebar, rótulos de KPI, 11px, maiúsculas, `0.08em`). Utilitário `num` (Geist Mono + `tabular-nums` + `−0.04em`). Valor grande: peso 500, tracking `−0.05em`.
- **Moeda:** `Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" })` → `R$ 1.234,56`, `-R$ 84,90`. Em listas, receita leva `+` e cor `income`; despesa leva cor `expense`. Porcentagem com sinal usa o menos tipográfico `−`.
- **Datas:** `05/03/2026` em tabelas, `16 out` em listas, `Quinta-feira, 5 de março` em cabeçalhos de dia, `out/26` em eixos.

| Token | Tamanho / linha | Peso | Tracking | Uso |
|---|---|---|---|---|
| `display` | 32 / 38 (desktop 36 / 42) | 700 | −0.02em | saldo principal |
| `h1` | 24 / 30 (desktop 30 / 36) | 600 | −0.035em | título da página (Funnel Display) |
| `h2` | 16 / 22 | 600 | −0.01em | título de card/seção (Funnel Display) |
| `h3` | 15 / 20 | 600 | 0 | título de linha, item de lista |
| `body` | 14 / 20 | 400 | 0 | texto corrido, tabelas |
| `small` | 13 / 18 | 500 | 0 | metadados, legenda de valor |
| `caption` | 12 / 16 | 500 | 0 | eixos, rodapés, badges |
| `overline` | 11 / 14 | 700 | 0.08em, maiúsculas | grupo da sidebar, rótulo de KPI |

Campos de formulário usam **16px no celular** (evita o zoom do iOS) e 14px a partir de `md`.

## Forma

- **Espaço:** escala de 4px (`4 8 12 16 20 24 32 40 48 64`). Gutter lateral 16px no celular, 24px no tablet, 32px no desktop. Gap entre cards 12px no celular, 16px no desktop. Padding interno de card 16px (celular) e 20px (desktop).
- **Raio:** `--radius: 0.75rem` (12px). `sm 7` (badges), `md 10` (inputs, botões pequenos, itens da sidebar), `lg 12` (botões, campos), `xl 17`, `2xl 22` (cards, sheets, modais), hero 26, `full` (chips, barras, avatares).
- **Vidro × sombra:** cards são vidro (utilitário `glass`): fundo `--glass`, contorno 1px `--glass-b`, luz de 1px no topo (`--glass-hi`), `backdrop-filter: blur(24px) saturate(150%)` e uma sombra longa e suave (`--glass-shadow`). **O fundo e o blur do card moram num `::before`** (o card ganha `relative` + `isolation: isolate`), nunca no próprio card: no Chrome um elemento com `backdrop-filter` impede o blur de tudo que está dentro dele, e o tooltip de vidro dos gráficos deixaria de desfocar as barras. Não ponha `backdrop-filter` num contêiner que tem tooltip dentro. Popover, menus, select, modal e painéis usam `glass-pop` (são portais, ficam fora dos cards).
- **Ação principal:** `btn-acc`: gradiente vertical do primary clareado para o primary, luz branca de 1px no topo e brilho do próprio verde embaixo.
- **Alvos de toque:** mínimo 44×44px no celular (botão padrão 40px de altura + área extra; ícones-botão 40px). Desktop pode usar 32–36px.
- **Movimento:** curto e discreto, sem quicar. Rápido (150ms `cubic-bezier(.2,.7,.2,1)`): hover, clique em botão (escala 0,97), legenda, ícone ativo. Padrão (220ms, mesma curva): marcador do item ativo do menu (um fundo que **desliza** de um item ao outro, também recolhido e nas contas), sheets e modais. **Entrada de página = Blur Fade em cascata** (420ms): cada seção da página sobe 12px saindo de um desfoque de 6px, 50ms depois da anterior (até 250ms), a cada troca de rota; abrir modal não reanima. **Onda do logo** (1,4s `ease-in-out`): balança uma vez ao abrir o app e fica em loop enquanto a sincronização roda. **Logo carregando** (`LogoLoader`, ciclo de 2,4s, só CSS): o anel se desenha e a moeda enche com as ondas correndo, o logo fica formado um instante e some para recomeçar; ver Carregamento. **Linhas de gráfico de evolução** (700ms, desaceleração exponencial ≈ `cubic-bezier(.16,1,.3,1)`): são reveladas da esquerda para a direita por recorte em CSS (`.chart-reveal`, `clip-path` com `backwards`, nunca a animação do Recharts, que mostra a linha inteira no primeiro quadro e pisca); o ponto final surge (220ms, fade + escala) quando a linha chega; na abertura a carteira vem primeiro e os índices em sequência (260ms + 110ms cada); ligar uma série depois revela só ela, sem atraso; esconder some na hora. O fundo do item ativo do segmentado desliza (220ms). Listas não animam item a item. `prefers-reduced-motion`: tudo instantâneo e o logo fica parado.
- **Legenda de gráfico:** toda legenda é clicável: tocar num item esconde a série (`aria-pressed`). A pílula (32px) ligada leva a cor da série a 14% no fundo e um contorno interno de 1px a 24%, sem borda, luz no topo nem blur; desligada fica só com o contorno neutro, texto cinza riscado e a marca de cor a 40%; tocar de novo mostra. Sempre sobra ao menos uma série e a escala se ajusta ao que ficou. O estado volta ao padrão ao sair da tela. Implementação: `useSeriesToggle` + `ToggleLegend` (`components/chart-legend.tsx`).
- **Modais e painéis:** o rodapé de ações (`FormActions`) fica sempre embaixo, **à direita**: "Cancelar" (contorno) e depois a ação principal (verde) por último; "Excluir"/"Arquivar" isolados à esquerda. O rodapé fica colado ao fim da área rolável. Painel de detalhe é lateral no computador e **bottom sheet** no celular (abaixo de 768px): alça, até 90% da altura, cantos de cima arredondados, arrastar a alça para baixo fecha, respeita a área segura do iPhone.
- **Foco:** `outline: none` + `box-shadow: 0 0 0 3px color-mix(in oklab, var(--ring) 35%, transparent)` e borda `ring`.

## Ícones

**Hugeicons Stroke Rounded** (MIT, `@hugeicons/core-free-icons`), traço 1,5, com uma **camada duotone** desenhada pelo fluxo ("opção A"): toda forma fechada do ícone ganha um preenchimento no tom do próprio ícone, a `--duo-o` (16% no claro, 22% no escuro); traços abertos (setas, chevrons, check, X) ficam só em linha. Tudo em `src/components/icons.tsx`, que exporta os ícones com os **nomes do Lucide** que o app já usava (`House`, `ChevronDown`…): importe de `@/components/icons`, nunca de `lucide-react`. Os ícones de navegação, topo e categorias mais comuns vêm do canvas "Telas do app · Grafite" (`src/components/icons-canvas.ts`, gerado do `Icon.dc.html`) com a camada desenhada à mão: `du` = preenchimento no tom do ícone (`--duo-o`), `su` = traço secundário a 50%; em `icons.tsx` entram por `canvas("home", "House")`. Sino de avisos = `bell` do canvas, sempre o mesmo ícone; com avisos não lidos ganha só um ponto vermelho de 7px no canto (o número fica no rótulo acessível e na lista). Tamanhos 16 (inline), 18 (sidebar), 20 (barra inferior, listas), 24 (vazios, FAB).

**Sidebar e barra inferior:** ícones neutros (`muted-foreground`); só o ícone da página ativa fica em `primary`. O item ativo da sidebar é o marcador `nav-on` (desliza entre itens): uma pílula de vidro (`--glass-2`) que esquenta para o verde a partir do ícone (brilho radial `primary 18%` na esquerda), contorno fino tingido (`primary 22%`), luz no topo e um brilho verde baixo. Sem barra na borda. Na barra inferior o ativo ganha também o rótulo em primary, duotone a 35% e um brilho do próprio verde.

**Categorias:** o banco guarda o nome do Lucide (`ShoppingBag`); `src/components/category-glyphs.ts` mapeia cada nome do catálogo (`lib/icon-catalog.ts`) para o par no Hugeicons. Nome fora do mapa (busca livre no seletor, que alcança todo o Lucide) cai no ícone do Lucide. Ao pôr um nome novo no catálogo, ponha o par no `category-glyphs.ts`.

Ícone de categoria (e todo ícone em quadro: KPIs, metas, contas) usa **um só estilo em todo o app: vidro colorido.** Fundo da cor a 15%, contorno interno da cor a 26%, ícone na cor (no claro, a cor escurecida 22% com preto, para contraste). Mecanismo: utilitário `cat-icon` no `globals.css`, com a cor em `--c` (`<IconCircle>` em `bits.tsx` já usa; chips pequenos do seletor de categoria também). Nunca monte `background: cor + "1f"` à mão. Quadrado com raio 13 (40px nas listas); 34px raio 11 nos KPIs, Maiores gastos e Precisa de atenção; 36px em Categorias e nos cabeçalhos de card de Investimentos; 24px redondo no seletor. O ícone de direção das linhas de transação (seta num quadrado) não é ícone de categoria e segue suave nos dois temas. Navegação (ordem e grupos da direção Grafite): **Visão** Início `layout-dashboard` (celular: `house`), Transações `arrow-left-right`, Calendário `calendar-days`, Relatórios `chart-column`; **Patrimônio** Investimentos `trending-up`, Contas `landmark`, Dívidas `hand-coins`; **Planejamento** Metas `target`, Limites `gauge`, Reserva `shield-check`; **Ajustes** Categorias `tags`, Regras `list-checks`. A ordem mora em `src/components/nav-items.ts`.

## Componentes

- **Botão:** variantes `default` (primary), `secondary`, `outline`, `ghost`, `destructive` (fundo `destructive 10%`, texto destructive), `link`. Alturas: `sm 32`, `default 36` (desktop) / `40` (celular), `lg 44`. Ícone à esquerda, 16px, gap 6px. Um único botão primário por tela. Todo botão e tudo que é clicável (abas, itens de menu e de lista, `summary`, switches, opções de select) mostra `cursor: pointer`; desabilitado mostra `not-allowed`. Botão de envio (`type="submit"`) mostra sozinho o spinner (`Loader2` girando no lugar do ícone) enquanto o formulário grava; fora de formulário use `loading`; `autoPending={false}` só para ações longas em segundo plano (Sincronizar).
- **Botão de ícone precisa de dica (regra):** todo botão ou link **só com ícone**, sem texto visível, mostra ao passar o mouse e no foco do teclado uma dica (`Tip`, o Tooltip do shadcn sobre Base UI em `components/ui/tooltip.tsx`) que diz **o que ele faz**, com verbo e no idioma do app ("Sincronizar agora", "Editar Moradia", "Mês anterior", "Remover item"). Nunca o `title` do HTML: ele não segue o tema, demora, some no foco do teclado e não aparece igual nos navegadores. Como: `<Button size="icon*">` já mostra a dica sozinho, com o `tooltip` ou, sem ele, o `aria-label` (um `title` passado ao `Button` vira a dica; `tooltip={false}` desliga); link com `buttonVariants({ size: "icon*" })`, `<button>` cru ou gatilho de menu: envolva com `<Tip label="…">`. O `aria-label` continua obrigatório (é o que o leitor de tela lê); a dica pode ser mais curta que ele ("Remover item" × "Remover item 3"). Botões de texto que precisam de explicação extra (legendas de gráfico: "Esconder Receitas") usam o mesmo `Tip`. O `title` só fica em texto truncado, para mostrar o conteúdo inteiro.
- **Campo:** altura 40px, raio 8, borda `input`, fundo `background` (escuro: `input 30%`). Rótulo 13/500 acima, dica 12 `muted-foreground` abaixo, erro 12 `destructive`. Campo de valor: prefixo "R$" em `muted-foreground`, texto alinhado à direita, `inputmode="decimal"`.
- **Select (padrão shadcn, Base UI):** sempre o componente próprio, nunca `<select>` nativo. Campo de 40px e texto 16px no celular (36px e 14px a partir de `md`); linhas de 44px no celular; check à direita do item escolhido; popup com anel de 1px + sombra de popover, abre e fecha com fade + zoom de 150ms.
- **Busca no seletor:** listas com mais de 8 opções ganham um campo "Buscar…" no topo do popup (lupa, sem borda, separado por uma linha). O filtro ignora maiúsculas e acentos ("alimentacao" acha "Alimentação"); sem resultado aparece "Nada encontrado". Listas curtas ficam sem busca.
- **Seletor de categoria (`SubcategorySelect`, dois níveis):** a lista mostra só as categorias (círculo suave com o ícone, nome, chevron), agrupadas em Despesa/Receita, com um ponto na categoria do valor atual. No desktop, passar o mouse ou focar abre as subcategorias num painel à direita, em cascata (troca depois de 90ms, para atravessar a lista na diagonal sem trocar o painel); no celular, tocar abre as subcategorias logo abaixo, em sanfona. Com texto na busca a lista vira plana, "Categoria › Subcategoria" com ícone, e uma categoria que bate traz todas as subcategorias. A opção vazia ("A categorizar", "Não mapear", "Todas") é sempre a primeira linha. Campo fechado: ícone + "Categoria › Subcategoria" com reticências. Teclado: digitar vai para a busca, ↑↓ andam, → entra nas subcategorias e ← volta, Enter escolhe, Esc fecha. **Quando o formulário já tem um tipo (Despesa/Receita)**, o seletor mostra só as categorias daquele tipo, e trocar o tipo limpa a categoria que deixou de servir (ex.: Regras, `regras/rule-kind-category.tsx`).
- **Card:** vidro (`glass`), raio 22, padding 20 (Investimentos 22). Cabeçalho: título 16/600 à esquerda, link de texto 13/500 em `foreground 80%` à direita ("Ver todas", "Detalhar"). Faixas de resumo (Investimentos, Dívidas) são um vidro só com divisórias `--glass-b` entre as células.
- **Topo (desktop):** 60px, fundo `background 78%` com blur 18 e saturação; trilha, status "Sincronizado há…" com ponto vivo (`live-dot`, pulso), Sincronizar (`outline`), "+ Transação" (primary) e os botões de ícone de vidro 36px raio 12: privacidade e avisos. Sem botão de tema: o tema fica em Configurações › Aparência. **No Início o topo some no desktop** (`TopBar`): o cabeçalho da tela faz o papel dele. No celular o topo continua em todas as telas.
- **Cabeçalho do Início:** à esquerda, o status da sincronização com os bancos conectados ("Sincronizado há 12 min · Itaú, Nubank, XP"; clicar sincroniza; com erro vira o link vermelho para Contas) e a saudação 32/600 `−0.035em`: "Boa tarde" em `foreground` + ", Ana" (primeiro nome salvo em Configurações › Conta; sem ele, o usuário de entrada) em `muted` (Bom dia 5–12h, Boa tarde 12–18h, Boa noite). À direita: período com o mês por extenso ("Novembro 2026"), Filtros só com ícone, sincronizar (só o ícone, no mesmo vidro 36px dos vizinhos; gira em verde enquanto roda; na demonstração só gira, sem sincronizar; no celular fica na barra do topo), privacidade, avisos e "Nova transação" (primary).
- **KPI (Dashboard):** cartão de vidro raio 20, padding 18/20; rótulo 13px `muted`, valor mono 600 de até 24px que **nunca corta**: o card é um `@container` e o valor encolhe com ele (`fitValue`: `min(24px, (100cqi − ícone) / (caracteres × 0,58))`), sem reticências; ícone `cat-icon` 34px só quando o card tem 13rem ou mais; `Delta` em selo (`tag`: 22px, raio 7, cor a 12%) + "vs período anterior". No hover sobe 2px e a borda acende no verde. Os quatro do Início: Receitas, Despesas, Saldo e **Livre até o salário** (ícone de moedas em amarelo `#facc15`) = saldo das contas correntes (sem investimentos nem reserva) − faturas abertas dos cartões − parcelas de dívidas que vencem até o próximo salário; embaixo, uma barra verde→ciano de quanto do ciclo do salário já passou e "R$ …/dia · N dias" (o livre dividido pelos dias até o salário). Vermelho quando negativo.
- **Linha de gastos e limites do Início** (2 cards, 1,9fr / 1fr no `lg`): **Gastos por categoria** junta o medidor e o ranking num card só (antes eram "Maiores gastos" e "Despesas por categoria", que repetiam as mesmas categorias). À esquerda o medidor de até 288px com as 5 maiores + Outras (fatias com raio 10 e respiro de 3°, total 24px no centro; desenhado à mão com o `Sector` do Recharts e animado por nós em 360ms com easeOutQuart, partindo sempre do ângulo na tela). À direita o ranking, que é a legenda: ícone de vidro da categoria (Outras com reticências em cinza), nome, fatia nas despesas (% e barra de 4px na cor dela), valor e variação vs período anterior; a linha leva ao relatório da categoria. Passar o mouse (ou focar) numa linha acende a fatia e mostra nome e valor no centro, e passar numa fatia acende a linha. Lado a lado a partir de 34rem de largura do card (container query); abaixo disso o medidor fica em cima. **Limites do mês** (os 4 mais usados: ícone da categoria em `muted`, sem a cor dela, porque a cor ali é do estado do limite; nome, %, barra de estado, "R$ x de R$ y" e "resta/passou", que quebra de linha em vez de apertar o valor; sem limites, "Criar limite").
- **Fim do Início** (1,7fr / 1fr no `lg`): **Últimas transações** mostra as 7 mais recentes agrupadas por dia, cada dia com uma faixa de 32px (`foreground` a 2,5%) com a data por extenso e quanto o dia somou (sem transferências nem ignoradas), como na lista de Transações; as linhas são o `TxSwipe` de sempre (arrastar revela ações, pressionar abre o painel). À direita, **Precisa de atenção**: limites ≥ 80%, parcelas de dívida atrasadas ou que vencem em até 7 dias, transações a categorizar, sugestões da IA e conexões com erro, nessa ordem de gravidade (vermelho, âmbar, a revisar, técnico); o contador é uma pílula na cor do item mais grave; cada linha termina no verbo do que o toque faz ("Ajustar", "Ver parcela", "Categorizar", "Revisar", "Ver conta") com uma seta que anda 2px no hover; textos de apoio em sans (o mono fica só nos valores); vazio, um ícone verde de ok e a frase do que foi checado. **Metas** segue o desenho dos limites: ícone escolhido no cadastro da meta (`goals.icon`, mesmo seletor das categorias, padrão alvo) em `muted`, nome, selo de estado (No ritmo, Atrasada, Concluída), barra, "R$ x de R$ y" e quanto guardar por mês.
- **Linha de transação:** ícone da categoria em `cat-icon` 40px raio 13 (sem categoria: seta de direção), altura mínima 64px, hover `--glass-2`, valor 600 · descrição (`h3`, 1 linha com reticências) + "categoria · conta" (`small`, muted) · valor à direita (`h3` tabular) + data (`caption`). Transferência: valor em `foreground`, sem sinal, ícone `arrow-left-right`. Ignorada: linha com opacidade 55% e badge "Ignorada". Altura mínima 56px; separador `border` entre linhas, sem cards por linha.
- **Barra de progresso:** 6px, `full`, trilho `foreground 8%`, preenchimento que cresce da esquerda (`bar-fill`). Estado `ok` (gradiente `primary` → `--primary-2`), `warn` ≥ 85% (warning), `over` > 100% (expense, barra cheia + texto "R$ 42,00 acima"). O estado também aparece em texto/badge, nunca só na cor.
- **Badge:** 12/500, raio 6, altura 22. Selos de linha (Parcela, Manual, Pendente, Ignorada) usam `.tag`: vidro, mono 11px, raio 7; sugestão da IA = `.tag.tag-ai` (primary 14%). Status de meta e de dívida: pílula 22px com ponto (dívidas) ou sem (metas). Tons: neutro (`muted`), sucesso (`income 12%`), atenção (`warning 14%`), erro (`expense 12%`), destaque (`primary 12%`).
- **Abas / segmentado:** classe `.seg`: trilho de vidro raio 12 com padding 3; itens 32px raio 9, 13/500 muted; o ativo (`aria-current`/`aria-pressed`) ganha `--glass-2`, contorno e sombra curta. Visões de Transações são chips 34px de vidro (ativo = `primary 12%` com borda `primary 40%`, contagem mono 11px).
- **Switch:** 20×36, ligado = primary.
- **Avatar de conta:** quadrado raio 10, 36px, cor do banco com o símbolo do banco (`public/banks/*.svg`, centralizado; alguns já trazem o fundo e ocupam o quadrado) ou o monograma/iniciais; contorno interno de 1px (`black/10`, no escuro `white/15`) para o quadrado não sumir no fundo (Nubank `#820AD1`, Itaú `#EC7000`, Inter `#FF7A00`, C6 `#242424`...).
- **Estado vazio:** borda tracejada, ícone 24 em quadrado `muted` 44px, título 15/600, texto muted, uma ação.
- **Toast:** canto inferior (celular: acima da barra inferior), fundo `foreground`, texto `background`, 14px, ação em `primary` vivo. "Transação salva", "Desfazer".
- **Sidebar (desktop):** 256px (recolhida 56px). Topo: logo + "fluxo" e, à direita, a versão num `kbd` mono (`v0.3.1`, com ponto âmbar fora da produção, `APP.dev`; abre Configurações › Sobre). **Recolher/expandir é clicar na logo**: o ícone de painel aparece sobre a logo só no hover/foco; não há botão separado. Abaixo do logo, a **busca** (`CommandSearch`): campo de vidro 38px "Buscar…" com o atalho em `kbd` (⌘K no Mac, Ctrl K no resto); o atalho abre de qualquer tela uma paleta (vidro com blur, no terço de cima) que leva a telas, contas e ações (Nova transação, Configurações) e, com texto, oferece primeiro "Buscar “…” nas transações" dos últimos 12 meses. ↑↓ e Enter navegam, Esc fecha. Itens 40px raio 12, ícone 20, grupos em overline mono; ativo = `nav-on` (ver Ícones) e contagem em pílula primary. Rodapé: só o cartão de vidro do usuário (avatar em gradiente `primary` → `--primary-2`). **Recolhida:** cada item vira um quadrado de 40px com o ícone no centro (o rótulo fica só para leitores de tela, com dica ao passar o mouse); o ativo é o mesmo marcador em quadrado: vidro com o verde vindo de baixo e contorno fino na cor. A busca vira só a lupa. Sem barra de rolagem visível.
- **Barra inferior (celular), no jeito do iOS:** uma pílula de vidro flutuante (`.tabbar`: 64px, raio cheio, 12px das bordas e acima da safe-area, `glass-2` sobre `background 58%` com blur 24 e saturação 180%, contorno de vidro, luz no topo e sombra) com 4 itens iguais: Início, Transações, Relatórios, Mais. O ativo fica numa pílula mais funda (`.tabbar-on`: `background 80%` com sombra interna) que **desliza** de um item ao outro (300ms, `cubic-bezier(.2,.7,.2,1)`; parada com menos movimento), com ícone e rótulo em primary. Tela que não está na barra (Contas, Metas…) acende o Mais, onde ela mora. O "+" (nova transação) fica fora da pílula, num círculo de 64px com a gema `.fab` (`.fab-round`: sem o anel, só brilho verde embaixo e luz no topo), como o botão de busca separado do iOS.
- **Sheet / modal:** no celular, sheet de baixo com alça, raio 18 no topo; no desktop, modal 480–560px. O sheet **desliza** da borda (220ms, curva padrão) e o fundo escurece com fade, inclusive quando abre direto pela URL (`?editar=…`): usar keyframes (`animate-in`/`slide-in-from-*`), não transição. Fechar pelo X, Esc ou fundo anima a saída antes de navegar (`onOpenChangeComplete`). Modais entram com fade + zoom 95% em 150ms.

- **Configurações:** modal com abas na lateral, nesta ordem: **Conta** (abre por padrão), Aparência, Avisos, Sobre. Em Conta, "Nome" é o nome de exibição (saudação e menu; sem ele aparece o usuário) e salva sem pedir senha; "Usuário" é só o login de entrada, e trocar usuário ou senha pede a senha atual e encerra as sessões em todos os aparelhos. Um único botão primário, "Salvar alterações". O tema só muda em Aparência: não há botão de tema no topo do app. A versão fica no topo da sidebar e no título do menu "Mais" do celular.

## Carregamento e atualização

- **Logo carregando = tela inteira esperando.** O `LogoLoader` (`components/logo.tsx`, quadrado do ícone com o símbolo se formando) aparece em três lugares, sempre centralizado na área de conteúdo: (1) **abertura do app e entrada após o login** (`src/app/loading.tsx`, tela cheia, entra depois de 100ms); (2) **por cima do skeleton** quando a tela passa de 1s carregando (banco acordando), já embutido no `SkPage`; (3) **por cima da tela apagada** quando uma gravação passa de 600ms (`html[data-busy]`). Botões continuam com o spinner `Loader2`. É só CSS para animar antes do JavaScript carregar; com "reduzir movimento" fica parado na abertura e não aparece nos casos 2 e 3.
- **Primeira carga = skeleton fiel.** Cada rota de `src/app/(app)/` tem o próprio `loading.tsx`, que repete a estrutura da `page.tsx`: mesmas classes de grid, colunas e breakpoints, o `Card` de verdade com os mesmos paddings, linhas na altura real (transação 60px, conta 56px, tabela h-12/h-14) e gráficos na altura real. No máximo 6–8 linhas por lista; título e primeiro card não pulam quando o conteúdo chega. Peças em `src/components/skeletons.tsx` (`SkPage`, `SkLine` — caixa na altura da linha de texto e barra em 60% —, `SkTitle` com `wrap` quando a descrição quebra no celular, `SkTabs`, `SkChips`, `SkStats`, `SkRow`, `SkTxRow`/`SkTxDays`, `SkChart`). Telas com abas mostram a aba padrão. **Ao mudar o layout de uma tela, atualize o `loading.tsx` dela junto.** A raiz leva `aria-busy` e "Carregando…" para leitor de tela; os blocos pulsam em `bg-muted` e param com "reduzir movimento".
- **Logo de carregamento** (`LogoLoader`, classe `ll-center`): quando aparece sobre o skeleton (carga > 1s) ou sobre a tela salvando (> 600ms), fica no **centro da tela inteira**, contando a sidebar, nunca no centro só da área de conteúdo. A entrada de página (`.page-enter`) usa `animation-fill-mode: backwards` para não deixar `transform` no elemento, o que prenderia o `position: fixed` ao conteúdo.
- **Atualização = tela apagada e bloqueada.** Ao salvar, arquivar, excluir ou trocar um valor que grava sozinho, a tela não volta para o skeleton: o `<main>` fica a 55% de opacidade (depois de 100ms, para ações rápidas não piscarem), não aceita cliques e o cursor vira `progress`; no painel ou modal que está salvando, os campos esmaecem e só o botão com spinner fica em destaque. Mecanismo: `useBusy(pending)` em `components/ui/pending.tsx` marca `html[data-busy]`; já vem ligado em todo botão de envio, nos gestos (`SwipeRow`) e nos seletores com `autoSubmit` (`FormBusy`). Ações novas fora de formulário chamam `useBusy` com o `pending` do `useTransition`. Junto, uma barra de progresso de 3px em `primary` corre no topo da tela (por cima de painéis e modais), e o painel de ações do `SwipeRow` mostra um spinner ao lado do título.
- **Puxar para atualizar (só celular).** No topo da página, puxar para baixo mostra uma bolinha com o ícone de atualizar que desce de baixo do cabeçalho; passando de 72px ela fica verde e, ao soltar, roda `router.refresh()` (não sincroniza com o banco). Não dispara com painel, modal ou menu aberto. `components/pull-to-refresh.tsx`.
- **Toque.** O `hover:` do Tailwind também vale enquanto o dedo pressiona (`@custom-variant hover` no `globals.css`), então todo estilo de hover já é o feedback de toque. Faixas com rolagem lateral (`overflow-x-auto`) não mostram barra de rolagem em telas de toque.
- **Rolagem só até o conteúdo.** Nenhuma tela rola além do fim do conteúdo. Toda caixa com rolagem própria (`overflow-*-auto`) é `position: relative` (regra base no `globals.css`), senão o input oculto dos seletores do Base UI escapa da caixa e estica a página.

## Gestos (`SwipeRow`, `src/components/swipe-row.tsx`)

- **Arrastar para o lado** (só no toque) revela botões atrás do item; nada executa sozinho. Botões com 76px de largura e a altura do item: ícone 20 + rótulo 12/500. Arrastar além de 60% da largura executa o botão da borda, exceto os que pedem confirmação. Só um item aberto por vez; tocar fora ou no item fecha.
- **Cores dos botões:** ação principal `primary`; editar/ignorar `zinc-500` com texto branco; arquivar `amber-400` com texto `amber-950`; excluir `destructive` com texto branco.
- **Pressionar e segurar** (450 ms, vibração de 10 ms no Android) ou **clique direito** no desktop abre o painel de ações: sheet de baixo no celular (alça, raio 18 no topo, safe-area), painel lateral de 384px no desktop. Cabeçalho com nome e resumo do item (valor · data · conta); itens de 48px com ícone 20; ações destrutivas em `destructive`.
- **Confirmação:** excluir e arquivar sem volta pedem um segundo toque; o botão troca o texto ("Confirmar", "Toque de novo para excluir") por 3 s.
- **Erro:** a mensagem aparece no topo do painel, em `destructive 10%` ("Não deu para concluir. Tente de novo." ou o aviso de demonstração somente leitura).

| Tela | Arrastar → (direita) | ← Arrastar (esquerda) | Painel |
|---|---|---|---|
| Transações, detalhe da conta, dashboard | Categorizar · com sugestão da IA: Aceitar, Categoria | Ignorar/Considerar · Excluir (só manuais) | categoria, aceitar/rejeitar sugestão, ignorar, transferência, criar regra, detalhes e nota, excluir |
| Metas | Aportar (aportes manuais) | Editar · Arquivar | novo aporte, editar, arquivar |
| Limites | Transações | Editar · Excluir | ver transações, editar, excluir |
| Categorias | Transações | Editar · Arquivar/Reativar | ver transações, editar, arquivar |
| Regras | Ativar/Desativar | Editar · Excluir | editar e ver prévia, ativar/desativar, excluir |

Nas tabelas do desktop (Transações, Limites, Regras) não há arrastar; o clique direito na linha abre o mesmo painel. A lixeira das Regras no desktop também pede um segundo clique (desarma em 3 s).

## Telas de referência

1. **Dashboard:** saudação + mês, card de saldo (display) com "olho" do modo privado, KPIs Receitas/Despesas do mês com Delta, gráfico de barras dos 6 meses (income × expense), limites em atenção, últimas transações.
2. **Transações:** busca + filtros (chips: período, conta, categoria), lista agrupada por dia com total do dia, botão "+" na barra inferior.
3. **Limites / Metas:** abas Limites | Metas; limite por categoria com barra e estado; meta com valor guardado, alvo, prazo e quanto falta por mês.
4. **Login:** no desktop, duas colunas sobre o fundo da página (com a aura), sem card no lado da marca. À esquerda o logo, a moeda do fluxo como luz na cor de destaque (anel `primary` com sombra suave, a água enchendo ao abrir e as ondas correndo) entre três cartões de vidro (`glass`) que flutuam: Salário e Mercado com ícone em `cat-icon` e valor mono em `income`/`expense`, e Reserva com a barra de progresso padrão; embaixo, a frase "Contas, cartões, investimentos e dívidas num lugar só." em `h2` 38/600 (Funnel Display). À direita, o formulário num card de vidro (`glass`, raio 22): "Entrar", usuário, senha (mostrar/ocultar, aviso de Caps Lock), o botão Entrar e o rodapé "Sessão criptografada"; o © embaixo. **Botão Entrar** (`.btn-login`): 48px, raio 14, 15/600, verde aceso com luz fina no topo e sombra curta abaixo (sem a nuvem verde do `btn-acc`), a seta num quadro mais escuro na ponta que avança 2px no hover e no foco; enviando, troca por spinner + "Entrando…". No celular, só o logo e o card. Sem painel verde sólido: o verde é luz, nunca fundo de bloco.
5. **Relatórios:** filtros e as abas Comparativos | Evolução | Categorias | Patrimônio no `.seg` de vidro (o "Comparar com" também). Comparativos: faixa de resumo em vidro (Receitas, Despesas, Saldo, a mesma da carteira: ícone em `cat-icon`, rótulo mono em maiúsculas, valor `num`, a variação em selo `Delta tag` e o valor de referência; no celular Receitas e Despesas lado a lado e o Saldo embaixo), o gráfico em card com `CardHead` e a tabela por categoria com o ícone da categoria, valores mono e a variação em selo (`.tag` "novo" quando não há referência). Evolução: dois cards com `CardHead`. Categorias: linhas com ícone da categoria, valor, % e barra na cor dela; a trilha "Despesas › Moradia" só aparece ao detalhar. Patrimônio: hero `.hero.rim` (como o do Início) com o valor e a variação, e a tabela das contas com o tipo em `.tag`.
6. **Investimentos › Ativos:** composição da carteira numa faixa de vidro (rótulo mono em maiúsculas, uma barra por classe com o próprio arredondado e a legenda com % mono); a busca de vidro e os chips de classe de Transações (o ativo no tom da cor de destaque; no celular rolam de lado numa linha). Tabela agrupada por classe: cabeçalho do grupo com `ClassDot`, nome e quantidade em `.tag`; cabeçalho das colunas em overline mono; valores `num`; "Manual" em `.tag` âmbar; peso na carteira com `Bar` na cor da classe (cheia em 25%).
7. **Calendário:** navegação do mês no título; filtros de conta e categorias no mesmo vidro e altura (32px); chips de vidro para as categorias escolhidas e para Dívidas a pagar (tom âmbar) e Salário previsto (tom de receita) quando ligados. Resumo do mês na faixa de vidro de Relatórios (Recebido, Gasto, Resultado; no celular três colunas sem ícone). Grade com dias da semana em overline mono, dia de hoje no círculo `primary`, valores `num` do `sm` em diante (no celular Geist com algarismos tabulares, para "−2,2 mil" caber em 48px) e a barra de gasto do dia. Painel do dia: resumo em caixinhas de vidro, "A Pagar e a Receber" com ícone em `cat-icon` e as transações com o mesmo ícone de categoria da lista de Transações.
8. **Limites:** resumo na faixa de vidro (Orçado, Gasto, Disponível e Situação; 2×2 no celular) com a barra do total no rodapé da faixa. Situação e percentual de cada limite em `.tag` tingida (receita, `warning`, `expense`). Uso por Limite com `CardHead`, ícone da categoria em `cat-icon`, cabeçalho em overline mono e valores `num`. "Sem limite definido" com chips de vidro. `.tag` mora em `@layer components`, para que utilitários de cor consigam tingi-la.
9. **Conta (detalhe):** nome editável no tamanho do título; resumo na faixa de vidro (Saldo com o avatar do banco e a sincronização, Receitas, Despesas, Resultado); no cartão, o `CreditCard` ao lado de uma faixa de três células e a "Última sincronização" nos Detalhes. Evolução do Saldo, Detalhes e Histórico com `CardHead`; lista por dia com busca de vidro; "Arquivada" em `.tag`. O `loading.tsx` já desenha o cartão (lê a URL e o contexto `CardAccounts`).
10. **Configurações:** menu lateral com `nav-on`, títulos em Funnel, subtítulos em overline mono, campos e listas de vidro. Fundo escolhido por miniaturas da tela (Claro, Escuro suave, Escuro, Sistema em diagonal), a escolhida com anel `primary`.
11. **Investimentos › Ativo:** "Todos os ativos" ao lado de Editar (como o voltar da Conta); faixa de vidro da Posição; Evolução no hero `.hero.rim`; Resultado com barra segmentada; Movimentações com cabeçalho em overline mono e a Origem em `.tag` (âmbar quando Manual).
12. **Proventos:** resumo na faixa de vidro (4 colunas do tablet em diante); filtro de tipo no `.seg`; tabela agrupada (A receber, Recebidos) no desktop e lista própria no celular (ativo, valor, data, tipo em `.tag` e valor unitário).
13. **Metas:** resumo na faixa de vidro (Guardado, Aporte Mensal, Próximo Prazo, Situação em selos) com a barra do total; cada meta num cartão de vidro como o de Dívidas, situação em `.tag` tingida, valores `num`; meta atrasada com contorno âmbar.
14. **Reserva:** Cobertura Atual no hero `.hero.rim` (meses em `num` e barra com as marcas dos meses); faixa de vidro (Saldo, Alvo, Falta, Despesa média); Contas da Reserva com `AccountAvatar` e `CardHead`; opções de alvo em vidro; o botão diz "Salvar reserva", porque grava contas e alvo.
15. **Categorias:** abas Despesas | Receitas | Arquivadas no `.seg` com a contagem em mono; lista de ponta a ponta com cabeçalho em overline mono, ícone em `cat-icon` e valores `num`; subcategorias com o número de transações; arquivada em `.tag` "Arquivada" (sem riscado); "A Categorizar" em `warning`; Mapeamento Pluggy com `CardHead` e a categoria da Pluggy em `.tag`.
16. **Regras:** ordem da categorização em selos `.tag` (Suas regras em receita, IA em `tag-ai`, "A categorizar" em `warning`); Suas Regras com `CardHead`, cabeçalho em overline mono, termo procurado em mono num quadro de vidro, filtros em `.tag` e destino com o ícone da categoria; no celular, lista com gestos e o switch à mão.
17. **Contas:** resumo na faixa de vidro (Patrimônio, Disponível, Investido, Cartões; 2×2 no celular); ordenação no `.seg`; cada grupo num card com `CardHead` e linhas de ponta a ponta (avatar de banco com raio 10, hover `--glass-2`); cartões como `CreditCard` na cor do banco; Conexões e Histórico de Sincronizações com estado em `.tag` tingida e datas `num`.

## Voz e texto

PT-BR, direto, segunda pessoa implícita. Botões dizem o que fazem ("Salvar transação", "Criar meta"). Erros dizem o que houve e o que fazer ("Senha incorreta. Confira e tente de novo."). Sem exclamações, sem emoji, sem "Ops!".

**Títulos em Title Case:** título de página, de card, de modal, de painel e de seção leva maiúscula em toda palavra ("Patrimônio Líquido", "Gastos por Categoria", "Histórico de Sincronizações"), menos artigos, preposições e conjunções no meio do título (a, o, as, os, à, ao, de, da, do, das, dos, em, na, no, por, pela, pelo, para, com, sem, e, ou, x, um, uma); a primeira palavra e a que vem depois de `·` ou `:` são sempre maiúsculas ("Despesa Mensal · Últimos 12 Meses"). Siglas e nomes ficam como são (CDI, Pluggy). Não valem para títulos: botões e links ("Novo lançamento"), rótulos de campo e legenda, dicas, descrições, estados vazios e mensagens de erro, que são frases ("Nenhuma meta ainda", "Não foi possível abrir esta tela"), nem nomes vindos do usuário ou do banco.

## Formatos

Sempre no padrão brasileiro, na tela e nos campos, qualquer que seja o idioma do navegador.

| O quê | Na tela | Como fazer |
|---|---|---|
| Data | `05/03/2026` (dd/mm/aaaa) | `dateBR()` de `src/lib/format.ts`; curtas: `dayMonth()` ("6 nov"), `monthLabel()` ("mar/26"), `dayLabel()` |
| Campo de data | digita `dd/mm/aaaa`, ícone abre o calendário | `<DateInput>` de `src/components/date-input.tsx`. Nunca `<input type="date">` cru: ele segue o idioma do navegador e vira mm/dd/yyyy em inglês |
| Valor | `R$ 1.234,56` | `<Money>` / `brl()`; campos aceitam só números |
| Percentual | `12%`, `12,5%` | `pct()` / `toLocaleString("pt-BR")` |
| Data e hora | `05/03/2026, 14:30` | `toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" })` |

Na URL, no banco e entre servidor e cliente a data é ISO (`aaaa-mm-dd`); o `DateInput` envia nesse formato.

## Como usar no Claude Design

1. Anexe este `DESIGN.md` (ou conecte o repositório) e a página do Design System como referência visual.
2. Peça telas dizendo: "Use o Design System fluxo do DESIGN.md (nome sempre em minúsculas): direção Grafite (Geist + Geist Mono nos números, vidro, verde fluxo como luz, hero escuro), celular primeiro (390px) com barra inferior; mostre também a versão desktop com sidebar".
3. Gere em Claro e confira em Preto. Dados sempre fictícios e realistas em reais.
