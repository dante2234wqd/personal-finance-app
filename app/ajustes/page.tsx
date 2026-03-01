"use client"

import { useState } from "react"
import { Settings2, Trash2, X, CheckCircle } from "lucide-react"
import { useFinance } from "@/components/providers/finance-provider"
import { formatCurrency } from "@/lib/finance"
import { cn } from "@/lib/utils"

interface FieldProps {
  label: string
  description?: string
  children: React.ReactNode
}

function Field({ label, description, children }: FieldProps) {
  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-sm font-medium text-foreground">{label}</label>
      {description && <p className="text-xs text-muted-foreground">{description}</p>}
      {children}
    </div>
  )
}

export default function AjustesPage() {
  const { settings, updateSettings, clearAllData } = useFinance()

  const [weeklyLimit, setWeeklyLimit] = useState(String(settings.weeklyLimit))
  const [emergencyTarget, setEmergencyTarget] = useState(String(settings.emergencyTarget))
  const [bigSpendThreshold, setBigSpendThreshold] = useState(String(settings.bigSpendThreshold))
  const [extraIncomeSavePct, setExtraIncomeSavePct] = useState(
    String(Math.round(settings.extraIncomeSavePct * 100))
  )
  const [confirmReset, setConfirmReset] = useState(false)
  const [saved, setSaved] = useState(false)

  function handleSave() {
    const wl = parseFloat(weeklyLimit)
    const et = parseFloat(emergencyTarget)
    const bst = parseFloat(bigSpendThreshold)
    const pct = parseFloat(extraIncomeSavePct) / 100

    if (isNaN(wl) || isNaN(et) || isNaN(bst) || isNaN(pct)) return
    if (pct < 0.1 || pct > 0.9) return

    updateSettings({
      weeklyLimit: wl,
      emergencyTarget: et,
      bigSpendThreshold: bst,
      extraIncomeSavePct: pct,
    })
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  function handleReset() {
    clearAllData()
    setConfirmReset(false)
    // Reset local form state
    setWeeklyLimit("70000")
    setEmergencyTarget("1000000")
    setBigSpendThreshold("25000")
    setExtraIncomeSavePct("70")
  }

  const inputClass =
    "w-full rounded-xl bg-secondary px-4 py-3 text-base font-semibold text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-2 focus:ring-ring"

  return (
    <div className="px-5 pt-6 pb-8">
      <div className="flex items-center gap-2 mb-6">
        <Settings2 size={20} className="text-muted-foreground" />
        <h1 className="text-lg font-bold text-foreground">Ajustes</h1>
      </div>

      <div className="flex flex-col gap-5">
        <Field
          label="Límite semanal"
          description="Presupuesto máximo de gastos por semana"
        >
          <div className="relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">$</span>
            <input
              type="number"
              inputMode="numeric"
              value={weeklyLimit}
              onChange={(e) => setWeeklyLimit(e.target.value)}
              className={cn(inputClass, "pl-7")}
              placeholder="70000"
            />
          </div>
          <p className="text-xs text-muted-foreground">
            Actual: {formatCurrency(settings.weeklyLimit)}
          </p>
        </Field>

        <Field
          label="Objetivo del fondo de emergencia"
          description="Meta total del fondo de emergencia"
        >
          <div className="relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">$</span>
            <input
              type="number"
              inputMode="numeric"
              value={emergencyTarget}
              onChange={(e) => setEmergencyTarget(e.target.value)}
              className={cn(inputClass, "pl-7")}
              placeholder="1000000"
            />
          </div>
        </Field>

        <Field
          label="Umbral de gasto grande"
          description="Gastos mayores a este monto activan el modal de fricción"
        >
          <div className="relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">$</span>
            <input
              type="number"
              inputMode="numeric"
              value={bigSpendThreshold}
              onChange={(e) => setBigSpendThreshold(e.target.value)}
              className={cn(inputClass, "pl-7")}
              placeholder="25000"
            />
          </div>
        </Field>

        <Field
          label="Porcentaje de ahorro en ingresos extra"
          description="Del 10% al 90% — el resto se considera disponible para gastar"
        >
          <div className="relative">
            <input
              type="number"
              inputMode="numeric"
              min="10"
              max="90"
              value={extraIncomeSavePct}
              onChange={(e) => setExtraIncomeSavePct(e.target.value)}
              className={cn(inputClass, "pr-8")}
              placeholder="70"
            />
            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground">%</span>
          </div>
          <div className="w-full h-2 rounded-full bg-secondary overflow-hidden">
            <div
              className="h-full rounded-full bg-primary transition-all"
              style={{
                width: `${Math.min(90, Math.max(10, parseFloat(extraIncomeSavePct) || 70))}%`,
              }}
            />
          </div>
          <p className="text-xs text-muted-foreground">
            Fondo: {extraIncomeSavePct}% — Gasto:{" "}
            {100 - Math.min(90, Math.max(10, parseFloat(extraIncomeSavePct) || 70))}%
          </p>
        </Field>

        {/* Save button */}
        <button
          onClick={handleSave}
          className={cn(
            "w-full flex items-center justify-center gap-2 rounded-xl py-3.5 text-sm font-semibold transition-all",
            saved
              ? "bg-primary/20 text-primary"
              : "bg-primary text-primary-foreground active:opacity-80"
          )}
        >
          {saved ? (
            <>
              <CheckCircle size={16} />
              Guardado
            </>
          ) : (
            "Guardar cambios"
          )}
        </button>

        {/* Divider */}
        <div className="border-t border-border" />

        {/* Reset */}
        <div>
          <p className="text-sm font-medium text-foreground mb-1">Zona de peligro</p>
          <p className="text-xs text-muted-foreground mb-3">
            Esto borrará todas las transacciones y restablecerá los ajustes.
          </p>
          <button
            onClick={() => setConfirmReset(true)}
            className="w-full flex items-center justify-center gap-2 rounded-xl bg-destructive/10 py-3.5 text-sm font-semibold text-destructive transition-opacity active:opacity-80"
          >
            <Trash2 size={16} />
            Resetear todos los datos
          </button>
        </div>
      </div>

      {/* Confirm reset modal */}
      {confirmReset && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center px-5"
          role="dialog"
          aria-modal="true"
        >
          <div
            className="absolute inset-0 bg-black/70 backdrop-blur-sm"
            onClick={() => setConfirmReset(false)}
            aria-hidden="true"
          />
          <div className="relative z-10 w-full max-w-sm rounded-2xl bg-card border border-border p-6 shadow-2xl">
            <button
              onClick={() => setConfirmReset(false)}
              aria-label="Cerrar"
              className="absolute right-4 top-4 text-muted-foreground"
            >
              <X size={18} />
            </button>
            <h2 className="text-base font-bold text-foreground mb-2">
              Confirmar reseteo
            </h2>
            <p className="text-sm text-muted-foreground mb-6">
              Se borrarán permanentemente todas tus transacciones y ajustes. Esta acción no se puede deshacer.
            </p>
            <div className="flex flex-col gap-3">
              <button
                onClick={handleReset}
                className="w-full rounded-xl bg-destructive py-3.5 text-sm font-semibold text-foreground"
              >
                Sí, resetear todo
              </button>
              <button
                onClick={() => setConfirmReset(false)}
                className="w-full rounded-xl bg-secondary py-3.5 text-sm font-semibold text-foreground"
              >
                Cancelar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
