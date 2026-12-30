import { isoFromBR } from "./format"

// Digitação do <DateInput>: a data são três partes (dia, mês, ano) e cada tecla mexe só na parte selecionada, sem
// empurrar dígitos para as outras. Funções puras; o componente cuida da seleção no <input>.

export type DateParts = readonly [string, string, string]
/** `typing`: a parte já recebeu um dígito e espera o próximo; sem ele, o próximo dígito começa a parte de novo. */
export type DateEdit = { parts: DateParts; seg: number; typing: boolean }

export const NO_DATE: DateParts = ["", "", ""]
const HINT = ["dd", "mm", "aaaa"]
const MAX = [31, 12]

export const partsOf = (iso: string): DateParts => (iso ? [iso.slice(8, 10), iso.slice(5, 7), iso.slice(0, 4)] : NO_DATE)
export const isBlank = (p: DateParts) => p.every((x) => !x)
/** "21/mm/aaaa": a parte vazia mostra a dica, para as outras não saírem do lugar. */
export const partsText = (p: DateParts) => p.map((x, i) => x || HINT[i]).join("/")
/** Data completa, real e de 1900 em diante; senão null. */
export const partsIso = (p: DateParts) => (Number(p[2]) >= 1900 ? isoFromBR(p.join("/")) : null)

/** Onde a parte começa e termina no texto. */
export function segRange(p: DateParts, seg: number): [number, number] {
  const len = p.map((x, i) => (x || HINT[i]).length)
  const start = len.slice(0, seg).reduce((t, n) => t + n + 1, 0)
  return [start, start + len[seg]]
}
/** Parte em que a posição do cursor cai. */
export const segAt = (p: DateParts, pos: number) => [0, 1].find((i) => pos <= segRange(p, i)[1]) ?? 2

const withPart = (p: DateParts, seg: number, v: string) => p.map((x, i) => (i === seg ? v : x)) as unknown as DateParts

/** Dia que o mês não tem vira o último dele (31/02 → 28/02). Sem ano, fevereiro vai até 29. */
function fitDay(p: DateParts): DateParts {
  if (!Number(p[0]) || !Number(p[1])) return p
  const last = new Date(Date.UTC(p[2].length === 4 ? Number(p[2]) : 2000, Number(p[1]), 0)).getUTCDate()
  return Number(p[0]) > last ? withPart(p, 0, String(last)) : p
}

function typeDigit(e: DateEdit, c: string): DateEdit {
  const { parts, seg } = e
  if (seg === 2) {
    const year = (e.typing ? parts[2] : "") + c
    if (year === "0") return e // ano não começa com zero
    const next = withPart(parts, 2, year)
    return year.length < 4 ? { parts: next, seg, typing: true } : { parts: fitDay(next), seg, typing: false }
  }
  const joined = e.typing ? Number(parts[seg]) * 10 + Number(c) : Number(c)
  if (e.typing && joined === 0) return e
  // não cabe (dia 35, mês 13): o dígito começa a parte de novo
  const n = joined > MAX[seg] ? Number(c) : joined
  const next = withPart(parts, seg, String(n).padStart(2, "0"))
  // espera o segundo dígito só se ele ainda puder caber: "4" já é dia 04
  if ((!e.typing || n !== joined) && n * 10 <= MAX[seg]) return { parts: next, seg, typing: true }
  return { parts: seg === 1 ? fitDay(next) : next, seg: seg + 1, typing: false }
}

/** O que foi digitado (ou apagado: `text` vazio) no lugar da seleção `from`–`to`. */
export function editDate(e: DateEdit, from: number, to: number, text: string): DateEdit {
  const a = segAt(e.parts, from)
  const b = segAt(e.parts, to)
  const digits = text.replace(/\D/g, "")
  let s: DateEdit = a === e.seg ? e : { parts: e.parts, seg: a, typing: false }
  if (b > a) s = { parts: e.parts.map((x, i) => (i >= a && i <= b ? "" : x)) as unknown as DateParts, seg: a, typing: false }
  else if (!text) {
    if (s.typing && a === 2) {
      const year = s.parts[2].slice(0, -1)
      return { parts: withPart(s.parts, 2, year), seg: 2, typing: !!year }
    }
    // apagar limpa a parte; já vazia, volta para a anterior
    return s.parts[a] ? { parts: withPart(s.parts, a, ""), seg: a, typing: false } : { ...s, seg: Math.max(0, a - 1), typing: false }
  }
  // "/", "-", "." ou espaço passam para a próxima parte
  if (text && !digits) return /^[/\-. ]$/.test(text) && s.parts[s.seg] ? { ...s, seg: Math.min(2, s.seg + 1), typing: false } : { ...s }
  return [...digits].reduce(typeDigit, { ...s })
}

/** Ao sair do campo: completa o ano curto (26 → 2026), devolve o que ficou pela metade à data de antes e ajusta o dia. */
export function settleDate(p: DateParts, before: string): DateParts {
  const year = p[2].length === 2 ? `20${p[2]}` : p[2]
  const own: DateParts = [Number(p[0]) ? p[0] : "", Number(p[1]) ? p[1] : "", Number(year) >= 1900 ? year : ""]
  if (isBlank(own)) return isBlank(p) ? NO_DATE : partsOf(before)
  const old = partsOf(before)
  return fitDay(own.map((x, i) => x || old[i]) as unknown as DateParts)
}

/** Data colada: "05/03/2026", "5-3-26", "05032026" ou "2026-03-05"; null se não for uma data real. */
export function pasteDate(text: string): string | null {
  const t = text.trim()
  const iso = /^(\d{4})-(\d{2})-(\d{2})/.exec(t)
  const m = iso ? [iso[3], iso[2], iso[1]] : (/^(\d{1,2})[/\-. ](\d{1,2})[/\-. ](\d{4}|\d{2})$/.exec(t) ?? /^(\d{2})(\d{2})(\d{4})$/.exec(t))?.slice(1)
  return m ? partsIso([m[0].padStart(2, "0"), m[1].padStart(2, "0"), m[2].length === 2 ? `20${m[2]}` : m[2]]) : null
}
