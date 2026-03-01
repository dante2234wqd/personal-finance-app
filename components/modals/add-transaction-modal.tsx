"use client"

import { useEffect, useRef, useState } from "react"
import { X, AlertTriangle, CheckCircle } from "lucide-react"
import { cn } from "@/lib/utils"
import { useFinance } from "@/components/providers/finance-provider"
import { formatCurrency } from "@/lib/finance"
import { EXPENSE_CATEGORIES } from "@/lib/constants"
import type { AddExpensePayload, Bucket } from "@/types"

type Tab = "gasto" | "ingreso"
type Step = "form" | "impact" | "success"

// ✅ FIX: tipar la categoría como unión de EXPENSE_CATEGORIES
type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number]

interface Props {
  open: boolean
  onClose: () => void
  defaultTab?: Tab
}

const HOLD_MS = 3000

export function AddTransactionModal({ open, onClose, defaultTab = "gasto" }: Props) {
  const { settings, addExpenseFlow, commitForcedExpense, addIncomeFlow, weekState } = useFinance()

  const [tab, setTab] = useState<Tab>(defaultTab)
  const [step, setStep] = useState<Step>("form")

  // ── Expense form state ──────────────────────────────────────────────────────
  const [expAmount, setExpAmount] = useState("")
  const [expCategory, setExpCategory] = useState<ExpenseCategory>(EXPENSE_CATEGORIES[0])
  const [expBucket, setExpBucket] = useState<Bucket>("personal")
  const [expNote, setExpNote] = useState("")

  // Impact modal data (stored when needsImpactConfirm=true)
  const [impactData, setImpactData] = useState<{
    remainingAfter: number
    percentOfWeekly: number
    isViolation: boolean
  } | null>(null)

  // ── Hold-to-confirm state (3s) ──────────────────────────────────────────────
  const [isHolding, setIsHolding] = useState(false)
  const [holdProgress, setHoldProgress] = useState(0) // 0..100
  const rafRef = useRef<number | null>(null)
  const holdStartRef = useRef<number | null>(null)

  // ── Income form state ───────────────────────────────────────────────────────
  const [incAmount, setIncAmount] = useState("")
  const [isExtraIncome, setIsExtraIncome] = useState(false)
  const [incBucket, setIncBucket] = useState<Bucket>("personal")

  const amountRef = useRef<HTMLInputElement>(null)

  // Sync defaultTab when modal opens
  useEffect(() => {
    if (open) {
      setTab(defaultTab)
      resetForms()
      setTimeout(() => amountRef.current?.focus(), 100)
    } else {
      cancelHold()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, defaultTab])

  // Cleanup raf on unmount
  useEffect(() => {
    return () => {
      cancelHold()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  function resetForms() {
    setExpAmount("")
    setExpCategory(EXPENSE_CATEGORIES[0])
    setExpBucket("personal")
    setExpNote("")
    setImpactData(null)

    setIncAmount("")
    setIsExtraIncome(false)
    setIncBucket("personal")

    cancelHold()
    setStep("form")
  }

  function cancelHold() {
    setIsHolding(false)
    setHoldProgress(0)
    holdStartRef.current = null
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current)
      rafRef.current = null
    }
  }

  function startHold() {
    if (isHolding) return
    setIsHolding(true)
    setHoldProgress(0)
    holdStartRef.current = performance.now()

    const tick = (now: number) => {
      const start = holdStartRef.current
      if (start == null) return

      const elapsed = now - start
      const pct = Math.min(100, (elapsed / HOLD_MS) * 100)
      setHoldProgress(pct)

      if (elapsed >= HOLD_MS) {
        cancelHold()
        handleImpactConfirm()
        return
      }

      rafRef.current = requestAnimationFrame(tick)
    }

    rafRef.current = requestAnimationFrame(tick)
  }

  // ── Expense submit ──────────────────────────────────────────────────────────
  function handleExpenseSubmit() {
    const amount = parseFloat(expAmount)
    if (!amount || amount <= 0) return

    const payload: AddExpensePayload = {
      amount,
      category: expCategory,
      bucket: expBucket,
      note: expNote || undefined,
    }

    const result = addExpenseFlow(payload)

    // ✅ Querés que el “impact + hold 3s” aplique a:
    // - gasto grande (>= bigSpendThreshold)
    // - violación (isViolation)
    const isBigSpend = amount >= settings.bigSpendThreshold
    const shouldShowImpact = result.needsImpactConfirm || isBigSpend || result.isViolation

    if (shouldShowImpact) {
      setImpactData({
        remainingAfter: result.remainingAfter,
        percentOfWeekly: result.percentOfWeekly,
        isViolation: result.isViolation,
      })
      cancelHold()
      setStep("impact")
    } else {
      setStep("success")
      setTimeout(onClose, 900)
    }
  }

  function handleImpactConfirm() {
    const amount = parseFloat(expAmount)
    if (!amount || amount <= 0) return

    commitForcedExpense({
      amount,
      category: expCategory,
      bucket: expBucket,
      note: expNote || undefined,
    })

    setStep("success")
    setTimeout(onClose, 900)
  }

  // ── Income submit ───────────────────────────────────────────────────────────
  function handleIncomeSubmit() {
    const amount = parseFloat(incAmount)
    if (!amount || amount <= 0) return

    addIncomeFlow({ amount, isExtraIncome, bucket: incBucket })
    setStep("success")
    setTimeout(onClose, 900)
  }

  // Extra income split preview
  const incAmountNum = parseFloat(incAmount) || 0
  const savePart = Math.round(incAmountNum * settings.extraIncomeSavePct)
  const spendPart = incAmountNum - savePart

  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center overscroll-contain"
      role="dialog"
      aria-modal="true"
      aria-label="Agregar transacción"
    >
      {/* Backdrop */}
      <button
        type="button"
        className="absolute inset-0 bg-black/70 backdrop-blur-sm"
        onClick={onClose}
        aria-label="Cerrar"
      />

      {/* Sheet */}
      <div
        className={cn(
          "relative z-10 w-full max-w-lg rounded-t-2xl bg-card border border-border border-b-0 shadow-2xl",
          "max-h-[85dvh] overflow-y-auto",
          "[-webkit-overflow-scrolling:touch]"
        )}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Handle */}
        <div className="flex justify-center pt-3 pb-1">
          <div className="h-1 w-10 rounded-full bg-muted-foreground/30" />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3">
          <h2 className="text-base font-semibold text-foreground">
            {step === "impact" ? "Impacto del gasto" : "Nueva transacción"}
          </h2>
          <button
            onClick={onClose}
            aria-label="Cerrar"
            className="rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
          >
            <X size={18} />
          </button>
        </div>

        {/* ── Success ── */}
        {step === "success" && (
          <div className="flex flex-col items-center justify-center gap-3 px-5 py-10 text-center">
            <CheckCircle size={48} className="text-primary" />
            <p className="text-lg font-semibold text-foreground">Registrado</p>
          </div>
        )}

        {/* ── Impact confirmation ── */}
        {step === "impact" && impactData && (
          <div className="px-5 pb-8">
            <div className="rounded-xl bg-secondary p-4 mb-5">
              <p className="text-sm text-muted-foreground mb-1">Este gasto representa</p>
              <p className="text-3xl font-bold text-foreground">
                {impactData.percentOfWeekly.toFixed(1)}%
              </p>
              <p className="text-xs text-muted-foreground mt-1">de tu presupuesto semanal</p>

              <div className="mt-4 flex flex-col gap-1">
                <p className="text-sm text-muted-foreground">Te deja en</p>
                <p
                  className={cn(
                    "text-2xl font-bold",
                    impactData.isViolation ? "text-destructive" : "text-foreground"
                  )}
                >
                  {formatCurrency(impactData.remainingAfter)}
                </p>
              </div>

              {impactData.isViolation && (
                <div className="mt-3 flex items-center gap-2 rounded-lg bg-destructive/15 px-3 py-2 text-xs text-destructive">
                  <AlertTriangle size={14} />
                  Se registrará como violación del límite semanal
                </div>
              )}
            </div>

            <div className="flex flex-col gap-3">
              {/* Hold-to-confirm 3s */}
              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault()
                  ;(e.currentTarget as HTMLButtonElement).setPointerCapture?.(e.pointerId)
                  startHold()
                }}
                onPointerUp={() => cancelHold()}
                onPointerLeave={() => cancelHold()}
                onPointerCancel={() => cancelHold()}
                aria-label="Mantener para confirmar"
                className={cn(
                  "relative w-full rounded-xl bg-primary py-3.5 text-sm font-semibold text-primary-foreground",
                  "overflow-hidden select-none"
                )}
              >
                <span className="relative z-10">
                  {isHolding ? `Manteniendo… ${Math.ceil((HOLD_MS * (1 - holdProgress / 100)) / 1000)}s` : "Mantener 3s para confirmar"}
                </span>

                <div
                  className="absolute inset-y-0 left-0 bg-black/20"
                  style={{ width: `${holdProgress}%` }}
                />
              </button>

              <button
                onClick={onClose}
                className="w-full rounded-xl bg-secondary py-3.5 text-sm font-semibold text-foreground transition-opacity active:opacity-80"
              >
                Esperar 24 hs
              </button>
            </div>
          </div>
        )}

        {/* ── Main Form ── */}
        {step === "form" && (
          <div>
            {/* Tabs */}
            <div className="flex mx-5 mb-4 rounded-xl bg-secondary p-1 gap-1">
              {(["gasto", "ingreso"] as Tab[]).map((t) => (
                <button
                  key={t}
                  onClick={() => setTab(t)}
                  className={cn(
                    "flex-1 rounded-lg py-2 text-sm font-medium transition-all capitalize",
                    tab === t
                      ? "bg-card text-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  {t.charAt(0).toUpperCase() + t.slice(1)}
                </button>
              ))}
            </div>

            {/* ── Gasto Tab ── */}
            {tab === "gasto" && (
              <div className="px-5 pb-8 flex flex-col gap-5">
                {/* Amount */}
                <div>
                  <label className="text-xs text-muted-foreground uppercase tracking-wider mb-1.5 block">
                    Monto
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-lg">
                      $
                    </span>
                    <input
                      ref={amountRef}
                      type="number"
                      inputMode="numeric"
                      placeholder="0"
                      value={expAmount}
                      onChange={(e) => setExpAmount(e.target.value)}
                      className="w-full rounded-xl bg-secondary pl-8 pr-4 py-3.5 text-2xl font-bold text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-2 focus:ring-ring"
                    />
                  </div>
                </div>

                {/* Categories */}
                <div>
                  <label className="text-xs text-muted-foreground uppercase tracking-wider mb-2 block">
                    Categoría
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {EXPENSE_CATEGORIES.map((cat) => (
                      <button
                        key={cat}
                        onClick={() => setExpCategory(cat)}
                        className={cn(
                          "rounded-full px-3 py-1.5 text-sm font-medium transition-all",
                          expCategory === cat
                            ? "bg-primary text-primary-foreground"
                            : "bg-secondary text-muted-foreground hover:text-foreground"
                        )}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Bucket toggle */}
                <div>
                  <label className="text-xs text-muted-foreground uppercase tracking-wider mb-2 block">
                    Cuenta
                  </label>
                  <div className="flex rounded-xl bg-secondary p-1 gap-1">
                    {(["personal", "negocio"] as Bucket[]).map((b) => (
                      <button
                        key={b}
                        onClick={() => setExpBucket(b)}
                        className={cn(
                          "flex-1 rounded-lg py-2 text-sm font-medium transition-all capitalize",
                          expBucket === b
                            ? "bg-card text-foreground shadow-sm"
                            : "text-muted-foreground"
                        )}
                      >
                        {b.charAt(0).toUpperCase() + b.slice(1)}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Violation warning (live) */}
                {parseFloat(expAmount) > weekState.remaining && parseFloat(expAmount) > 0 && (
                  <div className="flex items-center gap-2 rounded-lg bg-destructive/15 px-3 py-2 text-xs text-destructive">
                    <AlertTriangle size={14} />
                    Excede el límite — se registrará como violación
                  </div>
                )}

                <button
                  onClick={handleExpenseSubmit}
                  disabled={!expAmount || parseFloat(expAmount) <= 0}
                  className="w-full rounded-xl bg-primary py-3.5 text-sm font-semibold text-primary-foreground transition-opacity disabled:opacity-40 active:opacity-80 mt-1"
                >
                  Confirmar gasto
                </button>
              </div>
            )}

            {/* ── Ingreso Tab ── */}
            {tab === "ingreso" && (
              <div className="px-5 pb-8 flex flex-col gap-5">
                {/* Amount */}
                <div>
                  <label className="text-xs text-muted-foreground uppercase tracking-wider mb-1.5 block">
                    Monto
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-lg">
                      $
                    </span>
                    <input
                      type="number"
                      inputMode="numeric"
                      placeholder="0"
                      value={incAmount}
                      onChange={(e) => setIncAmount(e.target.value)}
                      className="w-full rounded-xl bg-secondary pl-8 pr-4 py-3.5 text-2xl font-bold text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-2 focus:ring-ring"
                    />
                  </div>
                </div>

                {/* Bucket */}
                <div>
                  <label className="text-xs text-muted-foreground uppercase tracking-wider mb-2 block">
                    Cuenta
                  </label>
                  <div className="flex rounded-xl bg-secondary p-1 gap-1">
                    {(["personal", "negocio"] as Bucket[]).map((b) => (
                      <button
                        key={b}
                        onClick={() => setIncBucket(b)}
                        className={cn(
                          "flex-1 rounded-lg py-2 text-sm font-medium transition-all capitalize",
                          incBucket === b
                            ? "bg-card text-foreground shadow-sm"
                            : "text-muted-foreground"
                        )}
                      >
                        {b.charAt(0).toUpperCase() + b.slice(1)}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Extra income toggle */}
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-foreground">Ingreso extra</p>
                    <p className="text-xs text-muted-foreground">
                      Se divide automáticamente ({Math.round(settings.extraIncomeSavePct * 100)}% fondo)
                    </p>
                  </div>
                  <button
                    role="switch"
                    aria-checked={isExtraIncome}
                    onClick={() => setIsExtraIncome((v) => !v)}
                    className={cn(
                      "relative h-6 w-11 rounded-full transition-colors",
                      isExtraIncome ? "bg-primary" : "bg-secondary"
                    )}
                  >
                    <span
                      className={cn(
                        "absolute top-0.5 h-5 w-5 rounded-full bg-foreground shadow-sm transition-transform",
                        isExtraIncome ? "translate-x-5" : "translate-x-0.5"
                      )}
                    />
                  </button>
                </div>

                {/* Split preview */}
                {isExtraIncome && incAmountNum > 0 && (
                  <div className="rounded-xl bg-secondary p-4">
                    <p className="text-xs text-muted-foreground mb-3 uppercase tracking-wider">
                      División automática
                    </p>
                    <div className="flex flex-col gap-2">
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-muted-foreground">Disponible (gasto)</span>
                        <span className="font-semibold text-foreground">
                          {formatCurrency(spendPart)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-muted-foreground">Fondo de emergencia</span>
                        <span className="font-semibold text-primary">{formatCurrency(savePart)}</span>
                      </div>
                      {/* Visual bar */}
                      <div className="mt-1 h-2 w-full rounded-full bg-muted overflow-hidden">
                        <div
                          className="h-full rounded-full bg-primary transition-all"
                          style={{ width: `${settings.extraIncomeSavePct * 100}%` }}
                        />
                      </div>
                    </div>
                  </div>
                )}

                <button
                  onClick={handleIncomeSubmit}
                  disabled={!incAmount || parseFloat(incAmount) <= 0}
                  className="w-full rounded-xl bg-primary py-3.5 text-sm font-semibold text-primary-foreground transition-opacity disabled:opacity-40 active:opacity-80 mt-1"
                >
                  Confirmar ingreso
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}