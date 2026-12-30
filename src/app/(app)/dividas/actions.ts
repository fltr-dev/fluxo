"use server"

import { refresh } from "next/cache"
import { z } from "zod"
import { requireUser } from "@/auth"
import { archiveDebt, createDebt, debtInput, deleteDebt, payInstallment, payInstallments, undoPayment, updateDebt } from "@/lib/debts"
import { fd, parseForm } from "@/lib/form"

// Nenhuma ação redireciona: `refresh()` já devolve a tela atualizada na mesma resposta e quem chama fecha ou troca o
// modal na hora (um redirect aqui custaria mais uma renderização inteira no servidor).

/** Salva a dívida (o formulário manda tudo num JSON em `payload`: itens são dinâmicos) e devolve o id. */
export async function saveDebt(form: FormData) {
  await requireUser()
  const data = debtInput.parse(JSON.parse(String(form.get("payload") ?? "{}")))
  const id = data.id ? (await updateDebt({ ...data, id: data.id }), data.id) : await createDebt(data)
  refresh()
  return id
}

/** Uma parcela (com valor e transação) ou pagamento livre; com 2+ `installmentId`, cada parcela é paga pelo seu valor. */
export async function payDebt(form: FormData) {
  await requireUser()
  const ids = form.getAll("installmentId").map(Number)
  if (ids.length > 1) {
    const v = parseForm(form, { debtId: fd.id, date: fd.date })
    await payInstallments({ ...v, installmentIds: ids })
  } else {
    await payInstallment(parseForm(form, { debtId: fd.id, installmentId: fd.optId, amount: z.coerce.number().positive(), date: fd.date, transactionId: fd.optId }))
  }
  refresh()
}

export async function undoDebtPayment(form: FormData) {
  await requireUser()
  await undoPayment(parseForm(form, { installmentId: fd.id }).installmentId)
  refresh()
}

export async function archiveDebtAction(form: FormData) {
  await requireUser()
  await archiveDebt(parseForm(form, { id: fd.id }).id)
  refresh()
}

export async function deleteDebtAction(form: FormData) {
  await requireUser()
  await deleteDebt(parseForm(form, { id: fd.id }).id)
  refresh()
}
