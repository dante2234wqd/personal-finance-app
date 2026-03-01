"use client"

import { useMemo, useState } from "react"
import { AlertTriangle, TrendingDown, TrendingUp } from "lucide-react"
import { useFinance } from "@/components/providers/finance-provider"
import {
  computeEmergencyCurrent,
  endOfWeekISO,
  formatCurrency,
  startOfWeekISO,
} from "@/lib/finance"
import { WeekBudgetCard } from "@/components/home/week-budget-card"
import { EmergencyFundCard } from "@/components/home/emergency-fund-card"
import { AddTransactionModal } from "@/components/modals/add-transaction-modal"
import { cn } from "@/lib/utils"

export default function HomePage() {
  const { weekState, settings, transactions } = useFinance()
  const [modalOpen, setModalOpen] = useState(false)
  const [modalTab, setModalTab] = useState<"gasto" | "ingreso">("gasto")

  const emergencyCurrent = computeEmergencyCurrent(transactions)

  // ── Racha sin violaciones (semanal) ────────────────────────────────────────
  const violationStreak = useMemo(() => {
    // Definición mínima:
    // racha = cantidad de semanas consecutivas (incluida la actual si está limpia)
    // con 0 transacciones marcadas como isViolation.
    const MAX_WEEKS = 52
    const now = new Date()

    let streak = 0

    for (let i = 0; i < MAX_WEEKS; i++) {
      const weekDate = new Date(now)
      weekDate.setDate(now.getDate() - i * 7)

      const wStart = new Date(startOfWeekISO(weekDate, settings.weekStartsOn))
      const wEnd = new Date(endOfWeekISO(weekDate, settings.weekStartsOn))

      const violationsInWeek = transactions.some((tx) => {
        if (!tx.isViolation) return false
        const d = new Date(tx.createdAt)
        return d >= wStart && d <= wEnd
      })

      if (violationsInWeek) break
      streak += 1
    }

    // Si no hay transacciones históricas, igual devuelve 1 (semana actual sin violaciones).
    // Si preferís que sea 0 cuando no hay data, lo ajustamos.
    return streak
  }, [transactions, settings.weekStartsOn])

  // ── Proyección semanal ─────────────────────────────────────────────────────
  const now = new Date()
  const weekStart = new Date(weekState.weekStartISO)
  const daysPassed = Math.max(
    1,
    Math.floor((now.getTime() - weekStart.getTime()) / (1000 * 60 * 60 * 24)) + 1
  )
  const dailyRate = weekState.spent / daysPassed
  const daysLeft = 7 - daysPassed
  const projectedRemaining = weekState.remaining - dailyRate * daysLeft

  function openModal(tab: "gasto" | "ingreso") {
    setModalTab(tab)
    setModalOpen(true)
  }

  const violationsLabel =
    weekState.violationsCount === 0
      ? "0"
      : `${weekState.violationsCount} violación${weekState.violationsCount > 1 ? "es" : ""}`

  return (
    <>
      <header className="flex items-center justify-between px-5 pt-6 pb-2">
        <div>
          <h1 className="text-lg font-bold text-foreground">Control Financiero</h1>
          <p className="text-xs text-muted-foreground">Semana actual</p>
        </div>
      </header>

      {/* Weekly budget hero */}
      <WeekBudgetCard weekState={weekState} />

      {/* ✅ Disciplina: racha + violaciones */}
      <div className="mx-5 mb-5 rounded-2xl bg-card border border-border p-4">
        <p className="text-xs text-muted-foreground uppercase tracking-wider mb-3">
          Disciplina
        </p>

        <div className="grid grid-cols-2 gap-3">
          {/* Racha */}
          <div className="rounded-xl bg-secondary p-3">
            <p className="text-xs text-muted-foreground mb-1">Racha sin violaciones</p>
            <p className="text-xl font-bold text-foreground">
              {violationStreak} semana{violationStreak === 1 ? "" : "s"}
            </p>
            <p className="text-[11px] text-muted-foreground mt-0.5">
              Consecutivas sin exceder el límite
            </p>
          </div>

          {/* Violaciones semana */}
          <div
            className={cn(
              "rounded-xl p-3",
              weekState.violationsCount > 0 ? "bg-destructive/10" : "bg-secondary"
            )}
          >
            <p className="text-xs text-muted-foreground mb-1">Violaciones esta semana</p>
            <div className="flex items-center gap-2">
              {weekState.violationsCount > 0 && (
                <AlertTriangle size={16} className="text-destructive" />
              )}
              <p
                className={cn(
                  "text-xl font-bold",
                  weekState.violationsCount > 0 ? "text-destructive" : "text-foreground"
                )}
              >
                {violationsLabel}
              </p>
            </div>
            <p className="text-[11px] text-muted-foreground mt-0.5">
              Gastos que superaron lo disponible
            </p>
          </div>
        </div>
      </div>

      {/* Projection */}
      <div className="mx-5 mb-5 rounded-2xl bg-card border border-border p-4">
        <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">
          Proyección fin de semana
        </p>
        <p
          className={
            projectedRemaining < 0
              ? "text-xl font-bold text-destructive"
              : "text-xl font-bold text-foreground"
          }
        >
          {formatCurrency(projectedRemaining)}
        </p>
        <p className="text-xs text-muted-foreground mt-0.5">
          Al ritmo actual (~{formatCurrency(dailyRate)}/día)
        </p>
      </div>

      {/* Emergency fund */}
      <EmergencyFundCard current={emergencyCurrent} target={settings.emergencyTarget} />

      {/* CTA buttons */}
      <div className="flex gap-3 mx-5 mt-5">
        <button
          onClick={() => openModal("gasto")}
          className="flex-1 flex items-center justify-center gap-2 rounded-xl bg-secondary py-3.5 text-sm font-semibold text-foreground transition-opacity active:opacity-70"
        >
          <TrendingDown size={16} className="text-destructive" />
          Agregar gasto
        </button>
        <button
          onClick={() => openModal("ingreso")}
          className="flex-1 flex items-center justify-center gap-2 rounded-xl bg-primary py-3.5 text-sm font-semibold text-primary-foreground transition-opacity active:opacity-70"
        >
          <TrendingUp size={16} />
          Agregar ingreso
        </button>
      </div>

      {/* Standalone modal for CTA buttons (AppShell has one for bottom nav) */}
      <AddTransactionModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        defaultTab={modalTab}
      />
    </>
  )
}