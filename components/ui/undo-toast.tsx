"use client"

import { cn } from "@/lib/utils"

type Props = {
  open: boolean
  message: string
  actionLabel?: string
  onAction: () => void
  onClose: () => void
}

export function UndoToast({
  open,
  message,
  actionLabel = "Deshacer",
  onAction,
  onClose,
}: Props) {
  if (!open) return null

  return (
    <div className="fixed bottom-[92px] md:bottom-6 left-0 right-0 z-[60] px-4">
      <div
        className={cn(
          "mx-auto max-w-md rounded-2xl border border-border bg-card/95 backdrop-blur-md shadow-2xl",
          "px-4 py-3 flex items-center justify-between gap-3"
        )}
        role="status"
        aria-live="polite"
      >
        <p className="text-sm text-foreground truncate">{message}</p>

        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={onAction}
            className="rounded-xl bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground active:opacity-80"
          >
            {actionLabel}
          </button>
          <button
            onClick={onClose}
            className="rounded-xl bg-secondary px-3 py-1.5 text-xs font-semibold text-foreground active:opacity-80"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  )
}