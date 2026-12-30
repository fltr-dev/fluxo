import { today } from "@/lib/domain/dates"
import { loadDebts, matchOpenPayments } from "@/lib/debts"
import { DebtsScreen } from "./debts-screen"

export const metadata = { title: "Dívidas" }

export default async function DebtsPage() {
  const { views, salary } = await loadDebts()
  // Sugestões de transação chegam depois (streaming): não seguram a tela, e um erro aqui só esconde a sugestão
  const matches = matchOpenPayments(views).catch((e) => {
    console.error("sugestões de pagamento:", e instanceof Error ? e.message : e)
    return {}
  })
  return <DebtsScreen views={views} salary={salary} matches={matches} now={today()} />
}
