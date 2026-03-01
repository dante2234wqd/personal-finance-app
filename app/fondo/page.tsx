"use client"

import { useState } from "react"
import { ShieldCheck, Plus } from "lucide-react"
import { useFinance } from "@/components/providers/finance-provider"
import {
  computeEmergencyCurrent,
  estimateWeeksToFundGoal,
  formatCurrency,
} from "@/lib/finance"
import { ProgressBar } from "@/components/ui/progress-bar"
import { AddTransactionModal } from "@/components/modals/add-transaction-modal"
import { FUND_CATEGORIES } from "@/lib/constants"

export default function FondoPage() {
  const { settings, transactions } = useFinance()
  const [modalOpen, setModalOpen] = useState(false)

  const current = computeEmergencyCurrent(transactions)
  const target = settings.emergencyTarget
  const percent = target > 0 ? Math.min((current / target) * 100, 100) : 0
  const remaining = Math.max(target - current, 0)

  const weeksLeft = estimateWeeksToFundGoal(settings, transactions)

  // Recent fund contributions
  const fundTxs = transactions
    .filter(
      (tx) =>
        tx.type === "income" &&
        (tx.isEmergencyFund === true || FUND_CATEGORIES.includes(tx.category))
    )
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 10)

  return (
    <>
      <div className="px-5 pt-6 pb-8">
        <div className="flex items-center gap-2 mb-6">
          <ShieldCheck size={20} className="text-primary" />
          <h1 className="text-lg font-bold text-foreground">Fondo de emergencia</h1>
        </div>

        {/* Big progress */}
        <div className="rounded-2xl bg-card border border-border p-6 mb-4">
          <div className="flex items-end justify-between mb-2">
            <div>
              <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">
                Acumulado
              </p>
              <p className="text-4xl font-bold text-foreground">{formatCurrency(current)}</p>
              <p className="text-sm text-muted-foreground mt-0.5">
                objetivo: {formatCurrency(target)}
              </p>
            </div>
            <p className="text-5xl font-bold text-primary">{percent.toFixed(0)}%</p>
          </div>

          <ProgressBar value={percent} className="mt-5 h-3" />

          {remaining > 0 ? (
            <p className="text-sm text-muted-foreground mt-3">
              Faltan{" "}
              <span className="font-semibold text-foreground">{formatCurrency(remaining)}</span>
            </p>
          ) : (
            <p className="text-sm text-primary font-semibold mt-3">
              Objetivo alcanzado
            </p>
          )}
        </div>

        {/* Projection */}
        <div className="rounded-2xl bg-card border border-border p-5 mb-5">
          <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">
            A este ritmo
          </p>
          {weeksLeft === null ? (
            <p className="text-sm text-muted-foreground mt-1">Sin datos suficientes</p>
          ) : weeksLeft === 0 ? (
            <p className="text-sm font-semibold text-primary">Objetivo ya alcanzado</p>
          ) : (
            <>
              <p className="text-3xl font-bold text-foreground">{weeksLeft}</p>
              <p className="text-sm text-muted-foreground">
                semanas restantes para llegar al objetivo
              </p>
            </>
          )}
        </div>

        {/* Add aporte button */}
        <button
          onClick={() => setModalOpen(true)}
          className="w-full flex items-center justify-center gap-2 rounded-xl bg-primary py-3.5 text-sm font-semibold text-primary-foreground transition-opacity active:opacity-80"
        >
          <Plus size={18} />
          Agregar aporte al fondo
        </button>

        {/* Recent contributions */}
        {fundTxs.length > 0 && (
          <div className="mt-6">
            <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">
              Aportes recientes
            </h2>
            <ul className="flex flex-col gap-2">
              {fundTxs.map((tx) => {
                const d = new Date(tx.createdAt)
                return (
                  <li
                    key={tx.id}
                    className="flex items-center justify-between rounded-xl bg-card border border-border px-4 py-3"
                  >
                    <div>
                      <p className="text-sm font-medium text-foreground">{tx.category}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {d.toLocaleDateString("es-AR", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })}
                      </p>
                    </div>
                    <span className="text-base font-bold text-primary">
                      +{formatCurrency(tx.amount)}
                    </span>
                  </li>
                )
              })}
            </ul>
          </div>
        )}
      </div>

      {/* Modal preset to income/fund */}
      <AddTransactionModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        defaultTab="ingreso"
      />
    </>
  )
}
