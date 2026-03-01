"use client"

import { cn } from "@/lib/utils"
import { formatCurrency } from "@/lib/finance"
import { ProgressBar } from "@/components/ui/progress-bar"
import { AlertBadge } from "@/components/ui/alert-badge"
import type { DerivedWeekState } from "@/types"

interface WeekBudgetCardProps {
  weekState: DerivedWeekState
}

export function WeekBudgetCard({ weekState }: WeekBudgetCardProps) {
  const { remaining, spent, limit, percentUsed, alertLevel, violationsCount } = weekState

  const progressColor =
    alertLevel === "danger"
      ? "bg-destructive"
      : alertLevel === "warn"
      ? "bg-warn"
      : "bg-primary"

  return (
    <section className="px-5 pt-8 pb-6">
      {/* Alert level + violations */}
      <div className="flex items-center justify-between mb-2">
        <AlertBadge level={alertLevel} />
        {violationsCount > 0 && (
          <span className="text-xs text-destructive font-medium">
            {violationsCount} violación{violationsCount > 1 ? "es" : ""}
          </span>
        )}
      </div>

      {/* Big remaining number */}
      <p className="text-xs text-muted-foreground uppercase tracking-wider mt-4 mb-1">
        Disponible esta semana
      </p>
      <p
        className={cn(
          "text-5xl font-bold tracking-tight leading-none text-balance",
          remaining < 0 ? "text-destructive" : "text-foreground"
        )}
      >
        {formatCurrency(remaining)}
      </p>

      {/* Spent */}
      <p className="mt-2 text-sm text-muted-foreground">
        Gastado:{" "}
        <span className="font-semibold text-foreground">{formatCurrency(spent)}</span>{" "}
        de {formatCurrency(limit)}
      </p>

      {/* Progress */}
      <div className="mt-4">
        <ProgressBar value={percentUsed} colorClass={progressColor} />
        <div className="flex justify-between mt-1.5 text-xs text-muted-foreground">
          <span>{percentUsed.toFixed(0)}% usado</span>
          <span>{(100 - percentUsed).toFixed(0)}% disponible</span>
        </div>
      </div>
    </section>
  )
}
