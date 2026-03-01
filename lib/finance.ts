// Core financial logic — pure functions, no side effects.
// All rules for budgets, friction, and emergency fund are defined here.

import type {
  Settings,
  Transaction,
  DerivedWeekState,
  AddExpensePayload,
  AddIncomePayload,
  AddExpenseResult,
  AddIncomeResult,
  AlertLevel,
} from "@/types"
import { FUND_CATEGORIES } from "./constants"

// ─── Date Helpers (LOCAL week boundaries, comparisons by ms) ────────────────

/**
 * Returns the start of week in LOCAL time (Mon 00:00:00.000) as epoch ms.
 * Using ms avoids subtle timezone bugs caused by ISO UTC strings.
 */
export function startOfWeekMs(date: Date, weekStartsOn: "monday" = "monday"): number {
  const d = new Date(date)
  const day = d.getDay() // 0=Sun, 1=Mon … 6=Sat

  // Days since last Monday in LOCAL time
  const diff = weekStartsOn === "monday" ? (day === 0 ? 6 : day - 1) : day
  d.setDate(d.getDate() - diff)
  d.setHours(0, 0, 0, 0) // LOCAL midnight
  return d.getTime()
}

/**
 * Returns the end of week in LOCAL time (Sun 23:59:59.999) as epoch ms.
 */
export function endOfWeekMs(date: Date, weekStartsOn: "monday" = "monday"): number {
  const startMs = startOfWeekMs(date, weekStartsOn)
  const end = new Date(startMs)
  end.setDate(end.getDate() + 6)
  end.setHours(23, 59, 59, 999) // LOCAL end of day
  return end.getTime()
}

/**
 * Convenience: keep ISO for UI/debug, but do NOT use these for comparisons.
 * ISO is UTC; comparisons should use ms from startOfWeekMs/endOfWeekMs.
 */
export function startOfWeekISO(date: Date, weekStartsOn: "monday" = "monday"): string {
  return new Date(startOfWeekMs(date, weekStartsOn)).toISOString()
}
export function endOfWeekISO(date: Date, weekStartsOn: "monday" = "monday"): string {
  return new Date(endOfWeekMs(date, weekStartsOn)).toISOString()
}

/**
 * Returns true if `isoString` falls within the week that contains `nowDate`.
 * Pure/testable: no internal new Date() for "now".
 */
export function isInCurrentWeek(
  isoString: string,
  weekStartsOn: "monday" = "monday",
  nowDate: Date = new Date()
): boolean {
  const txMs = new Date(isoString).getTime()
  const ws = startOfWeekMs(nowDate, weekStartsOn)
  const we = endOfWeekMs(nowDate, weekStartsOn)
  return txMs >= ws && txMs <= we
}

// ─── Emergency Fund ──────────────────────────────────────────────────────────

/**
 * Derives the current emergency fund total from all transactions.
 * Identify fund contributions by `isEmergencyFund` OR category name matching FUND_CATEGORIES.
 */
export function computeEmergencyCurrent(transactions: Transaction[]): number {
  return transactions
    .filter(
      (tx) =>
        tx.type === "income" &&
        (tx.isEmergencyFund === true || FUND_CATEGORIES.includes(tx.category))
    )
    .reduce((sum, tx) => sum + tx.amount, 0)
}

/**
 * Estimates how many weeks remain to reach the emergency target.
 * Uses average weekly savings over the last 4 complete weeks (excluding current week).
 * Returns null if there's insufficient data.
 */
export function estimateWeeksToFundGoal(
  settings: Settings,
  transactions: Transaction[]
): number | null {
  const now = new Date()
  const fundTxs = transactions.filter(
    (tx) =>
      tx.type === "income" &&
      (tx.isEmergencyFund === true || FUND_CATEGORIES.includes(tx.category))
  )

  if (fundTxs.length === 0) return null

  const weeklySavings: number[] = []
  for (let i = 1; i <= 4; i++) {
    const weekDate = new Date(now)
    weekDate.setDate(now.getDate() - i * 7)

    const wStartMs = startOfWeekMs(weekDate, settings.weekStartsOn)
    const wEndMs = endOfWeekMs(weekDate, settings.weekStartsOn)

    const sum = fundTxs
      .filter((tx) => {
        const ms = new Date(tx.createdAt).getTime()
        return ms >= wStartMs && ms <= wEndMs
      })
      .reduce((s, tx) => s + tx.amount, 0)

    if (sum > 0) weeklySavings.push(sum)
  }

  if (weeklySavings.length === 0) return null

  const avg = weeklySavings.reduce((s, v) => s + v, 0) / weeklySavings.length
  const current = computeEmergencyCurrent(transactions)
  const remaining = settings.emergencyTarget - current
  if (remaining <= 0) return 0

  return Math.ceil(remaining / avg)
}

// ─── Derived State ───────────────────────────────────────────────────────────

/**
 * IMPORTANT CHANGE:
 * - Budget week boundaries are computed in LOCAL time (ms).
 * - Weekly "limit" can be increased by "Ingreso extra (disponible)" from the SAME week.
 */
export function computeWeekState(
  settings: Settings,
  transactions: Transaction[],
  nowDate: Date = new Date()
): DerivedWeekState {
  const weekStartMs = startOfWeekMs(nowDate, settings.weekStartsOn)
  const weekEndMs = endOfWeekMs(nowDate, settings.weekStartsOn)

  // Keep ISO for UI/debug only
  const weekStartISO = new Date(weekStartMs).toISOString()
  const weekEndISO = new Date(weekEndMs).toISOString()

  // This week's expenses
  const weekExpenses = transactions.filter((tx) => {
    if (tx.type !== "expense") return false
    const ms = new Date(tx.createdAt).getTime()
    return ms >= weekStartMs && ms <= weekEndMs
  })

  const spent = weekExpenses.reduce((sum, tx) => sum + tx.amount, 0)

  /**
   * Extra income available THIS week increases the spending capacity.
   * We count only "Ingreso extra (disponible)" (not emergency fund contributions).
   */
  const weekExtraAvailable = transactions
    .filter((tx) => {
      if (tx.type !== "income") return false
      const ms = new Date(tx.createdAt).getTime()
      if (ms < weekStartMs || ms > weekEndMs) return false
      // Only the spendable extra portion
      return tx.category === "Ingreso extra (disponible)" && tx.isEmergencyFund !== true
    })
    .reduce((sum, tx) => sum + tx.amount, 0)

  const limit = settings.weeklyLimit + weekExtraAvailable
  const remaining = limit - spent
  const percentUsed = limit > 0 ? (spent / limit) * 100 : 0

  let alertLevel: AlertLevel = "ok"
  if (percentUsed >= 90) alertLevel = "danger"
  else if (percentUsed >= 70) alertLevel = "warn"

  const violationsCount = weekExpenses.filter((tx) => tx.isViolation).length

  return {
    weekStartISO,
    weekEndISO,
    limit,
    spent,
    remaining,
    percentUsed,
    alertLevel,
    violationsCount,
  }
}

// ─── Add Expense ─────────────────────────────────────────────────────────────

/** Generates a random ID */
function uid(): string {
  return Math.random().toString(36).slice(2) + Date.now().toString(36)
}

/**
 * Prepares or commits an expense transaction.
 * Rule 1 — Big spend friction: if amount > bigSpendThreshold, returns needsImpactConfirm=true.
 * Rule 2 — Violation: if remaining - amount < 0, marks the tx as isViolation=true.
 */
export function addExpense(
  settings: Settings,
  transactions: Transaction[],
  payload: AddExpensePayload,
  userId: string,
  force = false // set true after user confirms impact modal
): AddExpenseResult {
  const weekState = computeWeekState(settings, transactions)
  const remainingAfter = weekState.remaining - payload.amount
  const percentOfWeekly = weekState.limit > 0 ? (payload.amount / weekState.limit) * 100 : 0
  const isViolation = remainingAfter < 0

  if (payload.amount > settings.bigSpendThreshold && !force) {
    return { needsImpactConfirm: true, remainingAfter, percentOfWeekly, isViolation }
  }

  const createdTx: Transaction = {
    id: uid(),
    userId,
    createdAt: new Date().toISOString(),
    amount: payload.amount,
    type: "expense",
    category: payload.category,
    bucket: payload.bucket,
    isViolation,
    note: payload.note,
  }

  const updatedTxs = [createdTx, ...transactions]
  const newWeekState = computeWeekState(settings, updatedTxs)

  return {
    needsImpactConfirm: false,
    remainingAfter,
    percentOfWeekly,
    isViolation,
    updatedTxs,
    weekState: newWeekState,
    createdTx,
  }
}

// ─── Add Income ──────────────────────────────────────────────────────────────

/**
 * Creates income transaction(s).
 * Rule — Extra income split:
 * - savePart -> "Ingreso extra (fondo)" + isEmergencyFund=true
 * - spendPart -> "Ingreso extra (disponible)"
 */
export function addIncome(
  settings: Settings,
  transactions: Transaction[],
  payload: AddIncomePayload,
  userId: string
): AddIncomeResult {
  const createdTxs: Transaction[] = []

  if (payload.isExtraIncome) {
    const savePart = Math.round(payload.amount * settings.extraIncomeSavePct)
    const spendPart = payload.amount - savePart

    createdTxs.push({
      id: uid(),
      userId,
      createdAt: new Date().toISOString(),
      amount: spendPart,
      type: "income",
      category: "Ingreso extra (disponible)",
      bucket: "personal",
      isExtraIncome: true,
      note: payload.note,
    })

    createdTxs.push({
      id: uid(),
      userId,
      createdAt: new Date().toISOString(),
      amount: savePart,
      type: "income",
      category: "Ingreso extra (fondo)",
      bucket: "personal",
      isExtraIncome: true,
      isEmergencyFund: true,
      note: payload.note,
    })
  } else {
    createdTxs.push({
      id: uid(),
      userId,
      createdAt: new Date().toISOString(),
      amount: payload.amount,
      type: "income",
      category: "Ingreso",
      bucket: payload.bucket,
      note: payload.note,
    })
  }

  const updatedTxs = [...createdTxs, ...transactions]
  return { updatedTxs, createdTxs }
}

// ─── Formatting ──────────────────────────────────────────────────────────────

/** Formats a number as Argentine peso with thousands separator. */
export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency: "ARS",
    maximumFractionDigits: 0,
  }).format(amount)
}