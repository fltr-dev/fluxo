"use client"

import { createContext, use } from "react"

/** Ids das contas que são cartão de crédito. O loading.tsx de /contas/[id] não recebe params: lê a URL e este contexto para já desenhar o cartão. */
const Ctx = createContext<number[]>([])

export const CardAccounts = ({ ids, children }: { ids: number[]; children: React.ReactNode }) => <Ctx value={ids}>{children}</Ctx>

export const useCardAccounts = () => use(Ctx)
