"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { Home, CalendarDays, ShieldCheck, Settings, Plus } from "lucide-react"
import { cn } from "@/lib/utils"

const navItems = [
  { href: "/", icon: Home, label: "Inicio" },
  { href: "/semana", icon: CalendarDays, label: "Semana" },
  { href: "/fondo", icon: ShieldCheck, label: "Fondo" },
  { href: "/ajustes", icon: Settings, label: "Ajustes" },
]

interface AppNavProps {
  variant: "mobile" | "sidebar"
  onAddClick: () => void
}

export function AppNav({ variant, onAddClick }: AppNavProps) {
  const pathname = usePathname()

  if (variant === "sidebar") {
    return (
      <nav
        className="hidden md:flex flex-col h-dvh sticky top-0 p-6 gap-1"
        aria-label="Navegación principal"
      >
        {/* Brand */}
        <div className="mb-6 px-3">
          <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
            Control
          </p>
          <p className="text-lg font-bold text-foreground leading-tight">
            Financiero
          </p>
        </div>

        {/* Nav links */}
        {navItems.map(({ href, icon: Icon, label }) => {
          const active = pathname === href
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium transition-colors",
                active
                  ? "bg-primary/10 text-primary"
                  : "text-muted-foreground hover:bg-secondary hover:text-foreground"
              )}
            >
              <Icon size={20} strokeWidth={active ? 2.5 : 1.75} />
              <span>{label}</span>
            </Link>
          )
        })}

        {/* Add button */}
        <div className="mt-auto">
          <button
            onClick={onAddClick}
            aria-label="Agregar transacción"
            className="flex w-full items-center gap-3 rounded-xl bg-primary px-3 py-3 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 active:scale-95"
          >
            <Plus size={20} strokeWidth={2.5} />
            <span>Agregar</span>
          </button>
        </div>
      </nav>
    )
  }

  // variant === "mobile"
  // Build the ordered list: tab, tab, ADD button, tab, tab
  const allItems = [
    ...navItems.slice(0, 2).map((item) => ({ type: "link" as const, ...item })),
    { type: "add" as const },
    ...navItems.slice(2).map((item) => ({ type: "link" as const, ...item })),
  ]

  return (
    <nav
      className="fixed bottom-0 left-0 right-0 z-50 md:hidden border-t border-neutral-800 bg-neutral-950/95 backdrop-blur-md"
      style={{ height: "calc(72px + env(safe-area-inset-bottom))" }}
      aria-label="Navegación principal"
    >
      <div className="flex items-center justify-between px-6 h-[72px] max-w-md mx-auto">
        {allItems.map((item, i) => {
          if (item.type === "add") {
            return (
              <button
                key="add"
                onClick={onAddClick}
                aria-label="Agregar transacción"
                className="flex-1 min-w-0 flex flex-col items-center justify-center gap-1"
              >
                <span className="flex h-12 w-12 items-center justify-center rounded-full bg-primary shadow-lg transition-transform active:scale-95">
                  <Plus size={22} strokeWidth={2.5} className="text-primary-foreground" />
                </span>
              </button>
            )
          }

          const { href, icon: Icon, label } = item
          const active = pathname === href
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex-1 min-w-0 flex flex-col items-center justify-center gap-1 text-xs transition-colors",
                active ? "text-primary" : "text-muted-foreground"
              )}
            >
              <Icon size={22} strokeWidth={active ? 2.5 : 1.75} />
              <span className="truncate">{label}</span>
            </Link>
          )
        })}
      </div>
    </nav>
  )
}
