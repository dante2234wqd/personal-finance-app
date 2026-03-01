"use client"

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react"
import { MOCK_USER_ID } from "@/lib/constants"
import {
  loadSettings,
  saveSettings,
  loadTransactions,
  saveTransactions,
  clearAll,
} from "@/lib/storage"
import { addExpense, addIncome, computeWeekState } from "@/lib/finance"
import type {
  Settings,
  Transaction,
  DerivedWeekState,
  AddExpensePayload,
  AddExpenseResult,
  AddIncomePayload,
  AddIncomeResult,
} from "@/types"

interface FinanceContextValue {
  userId: string
  settings: Settings
  updateSettings: (s: Partial<Settings>) => void
  transactions: Transaction[]
  weekState: DerivedWeekState

  addExpenseFlow: (payload: AddExpensePayload, force?: boolean) => AddExpenseResult
  commitForcedExpense: (payload: AddExpensePayload) => AddExpenseResult
  addIncomeFlow: (payload: AddIncomePayload) => AddIncomeResult
  clearAllData: () => void

  toast: { open: boolean; message: string }
  undoLast: () => void
  closeToast: () => void
}

const FinanceContext = createContext<FinanceContextValue | null>(null)

export function FinanceProvider({ children }: { children: React.ReactNode }) {
  const userId = MOCK_USER_ID

  const [settings, setSettingsState] = useState<Settings>(() => loadSettings(userId))
  const [transactions, setTransactions] = useState<Transaction[]>(() => loadTransactions(userId))
  const [hydrated, setHydrated] = useState(false)

  const [lastTxIds, setLastTxIds] = useState<string[] | null>(null)
  const [toastOpen, setToastOpen] = useState(false)
  const [toastMessage, setToastMessage] = useState("")
  const toastTimerRef = useRef<number | null>(null)

  useEffect(() => {
    setSettingsState(loadSettings(userId))
    setTransactions(loadTransactions(userId))
    setHydrated(true)
  }, [userId])

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current)
    }
  }, [])

  const weekState = useMemo(
    () => computeWeekState(settings, transactions),
    [settings, transactions]
  )

  const closeToast = useCallback(() => {
    setToastOpen(false)
    setLastTxIds(null)
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current)
    toastTimerRef.current = null
  }, [])

  const showUndoToast = useCallback((message: string, ids: string[]) => {
    if (!ids.length) return
    setLastTxIds(ids)
    setToastMessage(message)
    setToastOpen(true)

    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current)
    toastTimerRef.current = window.setTimeout(() => {
      setToastOpen(false)
      setLastTxIds(null)
      toastTimerRef.current = null
    }, 6000)
  }, [])

  const undoLast = useCallback(() => {
    if (!lastTxIds?.length) return

    setTransactions((prev) => {
      const next = prev.filter((tx) => !lastTxIds.includes(tx.id))
      saveTransactions(userId, next)
      return next
    })

    closeToast()
  }, [lastTxIds, closeToast, userId])

  const updateSettings = useCallback((partial: Partial<Settings>) => {
    setSettingsState((prev) => {
      const next = { ...prev, ...partial }
      saveSettings(next)
      return next
    })
  }, [])

  // helper: detect IDs added between two arrays
  const getAddedIds = useCallback((before: Transaction[], after: Transaction[]) => {
    const beforeIds = new Set(before.map((t) => t.id))
    return after.filter((t) => !beforeIds.has(t.id)).map((t) => t.id)
  }, [])

  const addExpenseFlow = useCallback(
    (payload: AddExpensePayload, force = false): AddExpenseResult => {
      const before = transactions
      const result = addExpense(settings, transactions, payload, userId, force)

      if (!result.needsImpactConfirm && result.updatedTxs) {
        const after = result.updatedTxs

        setTransactions(after)
        saveTransactions(userId, after)

        // ✅ robusto: si no hay createdTx, detecta por diff
        const idsFromResult = (result as any).createdTx?.id ? [(result as any).createdTx.id] : []
        const addedIds = idsFromResult.length ? idsFromResult : getAddedIds(before, after)

        showUndoToast("Gasto registrado", addedIds)
      }

      return result
    },
    [settings, transactions, userId, getAddedIds, showUndoToast]
  )

  const commitForcedExpense = useCallback(
    (payload: AddExpensePayload): AddExpenseResult => {
      // fuerza guardado
      const result = addExpenseFlow(payload, true)
      // addExpenseFlow ya dispara toast si guardó
      return result
    },
    [addExpenseFlow]
  )

  const addIncomeFlow = useCallback(
    (payload: AddIncomePayload): AddIncomeResult => {
      const before = transactions
      const result = addIncome(settings, transactions, payload, userId)

      const after = result.updatedTxs
      setTransactions(after)
      saveTransactions(userId, after)

      const idsFromResult = Array.isArray((result as any).createdTxs)
        ? (result as any).createdTxs.map((t: Transaction) => t.id)
        : []

      const addedIds = idsFromResult.length ? idsFromResult : getAddedIds(before, after)

      showUndoToast(payload.isExtraIncome ? "Ingreso extra registrado" : "Ingreso registrado", addedIds)

      return result
    },
    [settings, transactions, userId, getAddedIds, showUndoToast]
  )

  const clearAllData = useCallback(() => {
    clearAll(userId)
    const freshSettings = loadSettings(userId)
    setSettingsState(freshSettings)
    setTransactions([])
    closeToast()
  }, [userId, closeToast])

  if (!hydrated) return null

  return (
    <FinanceContext.Provider
      value={{
        userId,
        settings,
        updateSettings,
        transactions,
        weekState,
        addExpenseFlow,
        commitForcedExpense,
        addIncomeFlow,
        clearAllData,
        toast: { open: toastOpen, message: toastMessage },
        undoLast,
        closeToast,
      }}
    >
      {children}
    </FinanceContext.Provider>
  )
}

export function useFinance(): FinanceContextValue {
  const ctx = useContext(FinanceContext)
  if (!ctx) throw new Error("useFinance must be used inside <FinanceProvider>")
  return ctx
}