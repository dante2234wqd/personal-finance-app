// All core TypeScript types for Control Financiero Personal

export type Bucket = "personal" | "negocio"
export type TransactionType = "income" | "expense"
export type AlertLevel = "ok" | "warn" | "danger"
export type WeekStartsOn = "monday"

export interface Transaction {
  id: string
  userId: string
  createdAt: string // ISO string
  amount: number
  type: TransactionType
  category: string
  bucket: Bucket
  isExtraIncome?: boolean
  isViolation?: boolean
  isEmergencyFund?: boolean // true if this tx is an aporte al fondo de emergencia
  note?: string
}

export interface Settings {
  userId: string
  weeklyLimit: number        // default 70000
  emergencyTarget: number    // default 1000000
  bigSpendThreshold: number  // default 25000
  extraIncomeSavePct: number // default 0.7
  weekStartsOn: WeekStartsOn
}

// Derived state, NOT persisted — calculated from transactions + settings
export interface DerivedWeekState {
  weekStartISO: string
  weekEndISO: string
  limit: number
  spent: number
  remaining: number
  percentUsed: number
  alertLevel: AlertLevel
  violationsCount: number
}

// Payload types for adding transactions
export interface AddExpensePayload {
  amount: number
  category: string
  bucket: Bucket
  note?: string
}

export interface AddIncomePayload {
  amount: number
  isExtraIncome: boolean
  bucket: Bucket
  note?: string
}

// Result from addExpense — needsImpactConfirm triggers friction modal
export interface AddExpenseResult {
  needsImpactConfirm: boolean
  remainingAfter: number
  percentOfWeekly: number
  isViolation: boolean
  // Only present if needsImpactConfirm is false — committed immediately
  updatedTxs?: Transaction[]
  weekState?: DerivedWeekState
  createdTx?: Transaction
}

export interface AddIncomeResult {
  updatedTxs: Transaction[]
  createdTxs: Transaction[]
}
