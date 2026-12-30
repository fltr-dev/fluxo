import { describe, expect, it } from "vitest"
import { editDate, partsIso, partsOf, partsText, pasteDate, segRange, settleDate, type DateEdit } from "./date-edit"

/** Seleciona a parte e tecla um caractere por vez, como no campo ("<" apaga). */
function type(iso: string, seg: number, keys: string) {
  let e: DateEdit = { parts: partsOf(iso), seg, typing: false }
  for (const k of keys) e = editDate(e, ...segRange(e.parts, e.seg), k === "<" ? "" : k)
  return e
}
const text = (e: DateEdit) => partsText(e.parts)

describe("edição da data por partes", () => {
  it("mexe só na parte selecionada", () => {
    expect(text(type("2026-12-30", 0, "2"))).toBe("02/12/2026")
    expect(text(type("2026-12-30", 0, "21"))).toBe("21/12/2026")
    expect(text(type("2026-12-30", 1, "11"))).toBe("30/11/2026")
    expect(text(type("2026-12-30", 2, "2027"))).toBe("30/12/2027")
  })
  it("digita a data inteira em sequência, com ou sem barras", () => {
    expect(text(type("", 0, "05032026"))).toBe("05/03/2026")
    expect(text(type("", 0, "5/3/2026"))).toBe("05/03/2026")
    expect(text(type("", 0, "2"))).toBe("02/mm/aaaa")
  })
  it("não deixa dia nem mês impossível", () => {
    expect(text(type("2026-12-30", 0, "35"))).toBe("05/12/2026")
    expect(text(type("2026-12-30", 1, "13"))).toBe("30/03/2026")
    expect(text(type("2026-01-31", 1, "02"))).toBe("28/02/2026")
    expect(text(type("2028-02-29", 2, "2027"))).toBe("28/02/2027")
    // o dia pode vir antes do mês; ao sair do campo ele se ajusta
    expect(settleDate(type("2026-02-15", 0, "31").parts, "2026-02-15")).toEqual(["28", "02", "2026"])
  })
  it("apagar limpa só a parte e depois volta para a anterior", () => {
    expect(text(type("2026-12-30", 1, "<"))).toBe("30/mm/2026")
    expect(type("2026-12-30", 1, "<<").seg).toBe(0)
    expect(text(type("2026-12-30", 2, "202<"))).toBe("30/12/20")
    const all = editDate({ parts: partsOf("2026-12-30"), seg: 0, typing: false }, 0, 10, "")
    expect(text(all)).toBe("dd/mm/aaaa")
  })
  it("ao sair, o que ficou pela metade volta ao que era", () => {
    expect(settleDate(["30", "", "2026"], "2026-12-30")).toEqual(["30", "12", "2026"])
    expect(settleDate(["30", "12", "202"], "2026-12-30")).toEqual(["30", "12", "2026"])
    expect(settleDate(["30", "12", "27"], "2026-12-30")).toEqual(["30", "12", "2027"])
    expect(settleDate(["", "", ""], "2026-12-30")).toEqual(["", "", ""])
  })
  it("só vira data quando é completa e real", () => {
    expect(partsIso(["31", "02", "2026"])).toBeNull()
    expect(partsIso(["30", "12", "0026"])).toBeNull()
    expect(partsIso(["30", "12", "2026"])).toBe("2026-12-30")
  })
  it("cola nos formatos comuns", () => {
    for (const t of ["05/03/2026", "5-3-26", "05032026", " 2026-03-05 "]) expect(pasteDate(t)).toBe("2026-03-05")
    for (const t of ["31/02/2026", "abc", ""]) expect(pasteDate(t)).toBeNull()
  })
})
