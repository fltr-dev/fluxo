<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# Regras de interface do fluxo

O sistema visual completo está em `DESIGN.md` (leia antes de mexer em UI). Regras que valem para todo código novo:

- **Botão só com ícone sempre tem dica (tooltip).** Todo botão ou link sem texto visível mostra, no hover e no foco do teclado, um `Tip` (`src/components/ui/tooltip.tsx`, Tooltip do shadcn sobre Base UI) dizendo o que ele faz ("Sincronizar agora", "Editar Moradia"). `<Button size="icon*">` já faz isso sozinho a partir do `aria-label` (ou do `tooltip`); para links com `buttonVariants({ size: "icon*" })`, `<button>` cru e gatilhos de menu, envolva com `<Tip label="…">`. O `aria-label` continua obrigatório.
- **Nunca use o atributo `title` do HTML em botões ou links** como dica: use `Tip`. O `title` só serve para revelar texto truncado.
