"use client"

import { useState } from "react"
import type { ReactNode } from "react"
import { AppNav } from "./app-nav"
import { AddTransactionModal } from "@/components/modals/add-transaction-modal"
import { UndoToast } from "@/components/ui/undo-toast"
import { useFinance } from "@/components/providers/finance-provider"

type Tab = "gasto" | "ingreso"

interface AppShellProps {
  children: ReactNode
}

export function AppShell({ children }: AppShellProps) {
  const [modalOpen, setModalOpen] = useState(false)
  const [defaultTab, setDefaultTab] = useState<Tab>("gasto")

  // ✅ Trae el estado del toast y acciones desde el Provider
  const { toast, undoLast, closeToast } = useFinance()

  function openModal(tab: Tab = "gasto") {
    setDefaultTab(tab)
    setModalOpen(true)
  }

  return (
    <>
      {/* Root fixed layout: el scroll vive en <main> */}
      <div className="fixed inset-0 md:grid md:grid-cols-[260px_1fr] bg-background">
        {/* Desktop sidebar */}
        <aside className="hidden md:block border-r border-border bg-card">
          <div className="h-dvh">
            <AppNav variant="sidebar" onAddClick={() => openModal()} />
          </div>
        </aside>

        {/* Main scroll container */}
        <main className="min-w-0 h-dvh overflow-y-auto overflow-x-hidden [-webkit-overflow-scrolling:touch]">
          {/* Mobile: deja espacio para bottom nav */}
          <div className="px-4 md:px-8 py-6 pb-24 md:pb-6">{children}</div>
        </main>
      </div>

      {/* Mobile bottom nav */}
      <AppNav variant="mobile" onAddClick={() => openModal()} />

      <AddTransactionModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        defaultTab={defaultTab}
      />

      {/* ✅ Toast global: Deshacer último movimiento */}
      <UndoToast
        open={toast.open}
        message={toast.message}
        onAction={undoLast}
        onClose={closeToast}
      />
    </>
  )
}

export type { Tab }