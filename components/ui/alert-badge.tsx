import { cn } from "@/lib/utils"
import type { AlertLevel } from "@/types"

interface AlertBadgeProps {
  level: AlertLevel
  className?: string
}

const config: Record<AlertLevel, { label: string; className: string }> = {
  ok: { label: "En control", className: "bg-primary/15 text-primary" },
  warn: { label: "Atencion", className: "bg-warn/15 text-warn" },
  danger: { label: "Peligro", className: "bg-destructive/15 text-destructive" },
}

export function AlertBadge({ level, className }: AlertBadgeProps) {
  const { label, className: levelClass } = config[level]
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium",
        levelClass,
        className
      )}
    >
      <span
        className={cn(
          "mr-1.5 h-1.5 w-1.5 rounded-full",
          level === "ok" && "bg-primary",
          level === "warn" && "bg-warn",
          level === "danger" && "bg-destructive"
        )}
      />
      {label}
    </span>
  )
}
