"use client"

import { useMemo, useState } from "react"
import { AlertTriangle } from "lucide-react"
import { useFinance } from "@/components/providers/finance-provider"
import { formatCurrency, isInCurrentWeek } from "@/lib/finance"
import { ProgressBar } from "@/components/ui/progress-bar"
import { AlertBadge } from "@/components/ui/alert-badge"
import { cn } from "@/lib/utils"
import type { Bucket } from "@/types"

type Filter = "todos" | Bucket

export default function SemanaPage() {
  const { weekState, transactions, settings } = useFinance()
  const [filter, setFilter] = useState<Filter>("todos")

  const weekTxs = useMemo(
    () => transactions.filter((tx) => isInCurrentWeek(tx.createdAt, settings.weekStartsOn)),
    [transactions, settings.weekStartsOn]
  )

  const filtered = useMemo(
    () =>
      weekTxs
        .filter((tx) => filter === "todos" || tx.bucket === filter)
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()),
    [weekTxs, filter]
  )

  const progressColor =
    weekState.alertLevel === "danger"
      ? "bg-destructive"
      : weekState.alertLevel === "warn"
      ? "bg-warn"
      : "bg-primary"

  // ── Top 3 categorías (solo gastos) + % ─────────────────────────────────────
  const topCategories = useMemo(() => {
    const expenses = filtered.filter((tx) => tx.type === "expense")
    const total = expenses.reduce((s, tx) => s + tx.amount, 0)

    const byCategory = new Map<string, number>()
    for (const tx of expenses) {
      byCategory.set(tx.category, (byCategory.get(tx.category) ?? 0) + tx.amount)
    }

    const rows = Array.from(byCategory.entries())
      .map(([category, amount]) => ({
        category,
        amount,
        pct: total > 0 ? (amount / total) * 100 : 0,
      }))
      .sort((a, b) => b.amount - a.amount)
      .slice(0, 3)

    return { total, rows }
  }, [filtered])

  // ── Resumen rápido: total por bucket + día más caro ────────────────────────
  const quickReport = useMemo(() => {
    const expenses = weekTxs.filter((tx) => tx.type === "expense")

    // Totales por bucket (sobre la semana)
    const personalTotal = expenses
      .filter((tx) => tx.bucket === "personal")
      .reduce((s, tx) => s + tx.amount, 0)

    const negocioTotal = expenses
      .filter((tx) => tx.bucket === "negocio")
      .reduce((s, tx) => s + tx.amount, 0)

    // Para "día más caro" respetamos el filtro actual (si estás mirando solo personal/negocio)
    const expensesFilteredByBucket =
      filter === "todos" ? expenses : expenses.filter((tx) => tx.bucket === filter)

    const byDay = new Map<string, number>() // key: YYYY-MM-DD
    for (const tx of expensesFilteredByBucket) {
      const d = new Date(tx.createdAt)
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
        d.getDate()
      ).padStart(2, "0")}`
      byDay.set(key, (byDay.get(key) ?? 0) + tx.amount)
    }

    let maxDayKey: string | null = null
    let maxDayAmount = 0
    for (const [k, v] of byDay.entries()) {
      if (v > maxDayAmount) {
        maxDayAmount = v
        maxDayKey = k
      }
    }

    const maxDayLabel = maxDayKey
      ? new Date(`${maxDayKey}T00:00:00`).toLocaleDateString("es-AR", {
          weekday: "short",
          day: "numeric",
          month: "short",
        })
      : null

    return {
      personalTotal,
      negocioTotal,
      maxDayLabel,
      maxDayAmount,
    }
  }, [weekTxs, filter])

  return (
    <div className="px-5 pt-6">
      <h1 className="text-lg font-bold text-foreground mb-1">Esta semana</h1>

      {/* Summary card */}
      <div className="rounded-2xl bg-card border border-border p-5 mb-5">
        <div className="flex items-center justify-between mb-4">
          <AlertBadge level={weekState.alertLevel} />
          {weekState.violationsCount > 0 && (
            <span className="flex items-center gap-1 text-xs text-destructive font-medium">
              <AlertTriangle size={12} />
              {weekState.violationsCount} violación{weekState.violationsCount > 1 ? "es" : ""}
            </span>
          )}
        </div>

        <div className="grid grid-cols-3 gap-3 mb-4">
          <div>
            <p className="text-xs text-muted-foreground mb-0.5">Límite</p>
            <p className="text-base font-bold text-foreground">{formatCurrency(weekState.limit)}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground mb-0.5">Gastado</p>
            <p className="text-base font-bold text-foreground">{formatCurrency(weekState.spent)}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground mb-0.5">Disponible</p>
            <p
              className={cn(
                "text-base font-bold",
                weekState.remaining < 0 ? "text-destructive" : "text-primary"
              )}
            >
              {formatCurrency(weekState.remaining)}
            </p>
          </div>
        </div>

        <ProgressBar value={weekState.percentUsed} colorClass={progressColor} />
      </div>

      {/* ✅ Top 3 categorías */}
      <div className="rounded-2xl bg-card border border-border p-5 mb-5">
        <div className="flex items-baseline justify-between mb-3">
          <h2 className="text-sm font-semibold text-foreground">Top categorías</h2>
          <p className="text-xs text-muted-foreground">
            {filter === "todos" ? "Todas" : filter.charAt(0).toUpperCase() + filter.slice(1)}
          </p>
        </div>

        {topCategories.total <= 0 || topCategories.rows.length === 0 ? (
          <p className="text-sm text-muted-foreground">Todavía no hay gastos esta semana.</p>
        ) : (
          <div className="flex flex-col gap-3">
            {topCategories.rows.map((row) => (
              <div key={row.category} className="flex flex-col gap-2">
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-foreground truncate">{row.category}</p>
                    <p className="text-xs text-muted-foreground">
                      {row.pct.toFixed(0)}% · {formatCurrency(row.amount)}
                    </p>
                  </div>
                  <p className="text-xs text-muted-foreground shrink-0">
                    {formatCurrency(row.amount)}
                  </p>
                </div>
                <ProgressBar value={row.pct} colorClass="bg-primary" />
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ✅ Resumen rápido: bucket + día más caro */}
      <div className="rounded-2xl bg-card border border-border p-5 mb-5">
        <div className="flex items-baseline justify-between mb-3">
          <h2 className="text-sm font-semibold text-foreground">Resumen rápido</h2>
          <p className="text-xs text-muted-foreground">
            {filter === "todos" ? "Semana completa" : `Solo ${filter}`}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3 mb-4">
          <div className="rounded-xl bg-secondary p-3">
            <p className="text-xs text-muted-foreground mb-1">Gasto personal</p>
            <p className="text-base font-bold text-foreground">
              {formatCurrency(quickReport.personalTotal)}
            </p>
          </div>
          <div className="rounded-xl bg-secondary p-3">
            <p className="text-xs text-muted-foreground mb-1">Gasto negocio</p>
            <p className="text-base font-bold text-foreground">
              {formatCurrency(quickReport.negocioTotal)}
            </p>
          </div>
        </div>

        <div className="rounded-xl bg-secondary p-3">
          <p className="text-xs text-muted-foreground mb-1">Día más caro</p>
          {quickReport.maxDayLabel ? (
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm font-medium text-foreground capitalize">{quickReport.maxDayLabel}</p>
              <p className="text-sm font-bold text-foreground">{formatCurrency(quickReport.maxDayAmount)}</p>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">Todavía no hay gastos para calcularlo.</p>
          )}
          <p className="text-[11px] text-muted-foreground mt-1">
            Calculado sobre gastos {filter === "todos" ? "de la semana" : `de ${filter}`}
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex gap-2 mb-4">
        {(["todos", "personal", "negocio"] as Filter[]).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={cn(
              "rounded-full px-3.5 py-1.5 text-sm font-medium transition-all capitalize",
              filter === f
                ? "bg-primary text-primary-foreground"
                : "bg-secondary text-muted-foreground hover:text-foreground"
            )}
          >
            {f.charAt(0).toUpperCase() + f.slice(1)}
          </button>
        ))}
      </div>

      {/* Transaction list */}
      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <p className="text-muted-foreground text-sm">Sin transacciones esta semana</p>
          <p className="text-xs text-muted-foreground/60 mt-1">
            Usá el botón + para registrar un movimiento
          </p>
        </div>
      ) : (
        <ul className="flex flex-col gap-2">
          {filtered.map((tx) => {
            const isExpense = tx.type === "expense"
            const date = new Date(tx.createdAt)
            const timeStr = date.toLocaleTimeString("es-AR", {
              hour: "2-digit",
              minute: "2-digit",
            })
            const dayStr = date.toLocaleDateString("es-AR", {
              weekday: "short",
              day: "numeric",
            })

            return (
              <li
                key={tx.id}
                className="flex items-center justify-between rounded-xl bg-card border border-border px-4 py-3.5"
              >
                <div className="flex flex-col gap-0.5 flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-foreground truncate">{tx.category}</span>
                    {tx.isViolation && (
                      <span className="shrink-0 rounded-full bg-destructive/15 px-1.5 py-0.5 text-xs text-destructive font-medium">
                        violación
                      </span>
                    )}
                    {tx.isEmergencyFund && (
                      <span className="shrink-0 rounded-full bg-primary/15 px-1.5 py-0.5 text-xs text-primary font-medium">
                        fondo
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <span className="capitalize">{tx.bucket}</span>
                    <span>·</span>
                    <span>
                      {dayStr} {timeStr}
                    </span>
                  </div>
                </div>
                <span
                  className={cn(
                    "ml-4 shrink-0 text-base font-bold",
                    isExpense ? "text-destructive" : "text-primary"
                  )}
                >
                  {isExpense ? "-" : "+"}
                  {formatCurrency(tx.amount)}
                </span>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}