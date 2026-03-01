// Persistence layer — all data lives in localStorage keyed by userId.
// Swap this module for an API client when adding a real backend.

import type { Settings, Transaction } from "@/types"
import { DEFAULT_SETTINGS } from "./constants"

const SETTINGS_VERSION = 1
const TX_VERSION = 1

const settingsKey = (userId: string) => `cf_settings_${userId}`
const txKey = (userId: string) => `cf_tx_${userId}`

// ─── Helpers ────────────────────────────────────────────────────────────────

function isBrowser() {
  return typeof window !== "undefined"
}

function safeParse<T>(raw: string | null): T | null {
  if (!raw) return null
  try {
    return JSON.parse(raw) as T
  } catch {
    return null
  }
}

function sanitizeSettings(userId: string, data: Partial<Settings> | null): Settings {
  // Merge defaults + stored data, then force userId once (no duplicate keys).
  const merged: Omit<Settings, "userId"> = {
    ...DEFAULT_SETTINGS,
    ...(data ?? {}),
  } as Omit<Settings, "userId">

  return {
    ...merged,
    userId,
  }
}

function sanitizeTransactions(userId: string, data: unknown): Transaction[] {
  if (!Array.isArray(data)) return []

  return data
    .map((t: any) => {
      // Minimal required fields; if missing, discard
      if (!t || typeof t !== "object") return null
      if (!t.id || !t.createdAt || !t.type || t.amount == null) return null

      const amountNum = typeof t.amount === "number" ? t.amount : Number(t.amount)
      if (!Number.isFinite(amountNum) || amountNum <= 0) return null

      const tx: Transaction = {
        id: String(t.id),
        userId: String(t.userId ?? userId),
        createdAt: String(t.createdAt),
        amount: amountNum,
        type: t.type === "income" ? "income" : "expense",
        category: String(t.category ?? "Otros"),
        bucket: t.bucket === "negocio" ? "negocio" : "personal",
        isExtraIncome: Boolean(t.isExtraIncome),
        isViolation: Boolean(t.isViolation),
        isEmergencyFund: Boolean(t.isEmergencyFund),
        note: t.note ? String(t.note) : undefined,
      }

      return tx
    })
    .filter(Boolean) as Transaction[]
}

// ─── Settings ───────────────────────────────────────────────────────────────

type SettingsEnvelope = {
  v: number
  data: Partial<Settings>
}

export function loadSettings(userId: string): Settings {
  if (!isBrowser()) return sanitizeSettings(userId, null)

  const raw = localStorage.getItem(settingsKey(userId))
  const parsed = safeParse<SettingsEnvelope | Partial<Settings>>(raw)

  // Backward compatibility: if previously stored Settings directly
  const data =
    parsed && typeof parsed === "object" && parsed !== null && "v" in (parsed as any)
      ? (parsed as SettingsEnvelope).data
      : (parsed as Partial<Settings> | null)

  return sanitizeSettings(userId, data ?? null)
}

export function saveSettings(settings: Settings): void {
  if (!isBrowser()) return

  // Don’t store userId redundantly inside data envelope (we re-inject on load).
  const { userId, ...rest } = settings

  const envelope: SettingsEnvelope = {
    v: SETTINGS_VERSION,
    data: rest,
  }

  localStorage.setItem(settingsKey(userId), JSON.stringify(envelope))
}

// ─── Transactions ────────────────────────────────────────────────────────────

type TxEnvelope = {
  v: number
  data: unknown
}

export function loadTransactions(userId: string): Transaction[] {
  if (!isBrowser()) return []

  const raw = localStorage.getItem(txKey(userId))
  const parsed = safeParse<TxEnvelope | unknown>(raw)

  // Backward compatibility: if previously stored Transaction[] directly
  const data =
    parsed && typeof parsed === "object" && parsed !== null && "v" in (parsed as any)
      ? (parsed as TxEnvelope).data
      : parsed

  return sanitizeTransactions(userId, data)
}

export function saveTransactions(userId: string, txs: Transaction[]): void {
  if (!isBrowser()) return

  const envelope: TxEnvelope = {
    v: TX_VERSION,
    data: txs,
  }

  localStorage.setItem(txKey(userId), JSON.stringify(envelope))
}

// ─── Reset ──────────────────────────────────────────────────────────────────

export function clearAll(userId: string): void {
  if (!isBrowser()) return
  localStorage.removeItem(settingsKey(userId))
  localStorage.removeItem(txKey(userId))
}