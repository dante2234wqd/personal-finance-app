"use client"

import { ShieldCheck } from "lucide-react"
import { formatCurrency } from "@/lib/finance"
import { ProgressBar } from "@/components/ui/progress-bar"

interface EmergencyFundCardProps {
  current: number
  target: number
}

export function EmergencyFundCard({ current, target }: EmergencyFundCardProps) {
  const percent = target > 0 ? Math.min((current / target) * 100, 100) : 0
  const remaining = Math.max(target - current, 0)

  return (
    <section className="mx-5 rounded-2xl bg-card border border-border p-5">
      <div className="flex items-center gap-2 mb-4">
        <ShieldCheck size={18} className="text-primary" />
        <h2 className="text-sm font-semibold text-foreground">Fondo de emergencia</h2>
      </div>

      <div className="flex items-end justify-between mb-1">
        <div>
          <p className="text-2xl font-bold text-foreground">{formatCurrency(current)}</p>
          <p className="text-xs text-muted-foreground mt-0.5">de {formatCurrency(target)}</p>
        </div>
        <p className="text-2xl font-bold text-primary">{percent.toFixed(0)}%</p>
      </div>

      <ProgressBar value={percent} className="mt-3" />

      {remaining > 0 ? (
        <p className="text-xs text-muted-foreground mt-2">
          Te faltan{" "}
          <span className="font-semibold text-foreground">{formatCurrency(remaining)}</span>{" "}
          para llegar al objetivo
        </p>
      ) : (
        <p className="text-xs text-primary mt-2 font-medium">Objetivo alcanzado</p>
      )}
    </section>
  )
}
