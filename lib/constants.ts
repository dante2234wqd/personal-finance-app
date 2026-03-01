// Mock user ID — used for all localStorage keys in this MVP.
// When multiuser auth is added, replace this with the real authenticated user's ID.
export const MOCK_USER_ID = "local-user"

export const DEFAULT_SETTINGS = {
  weeklyLimit: 70000,
  emergencyTarget: 1000000,
  bigSpendThreshold: 25000,
  extraIncomeSavePct: 0.7,
  weekStartsOn: "monday" as const,
}

export const EXPENSE_CATEGORIES = [
  "Comida",
  "Salidas",
  "Transporte",
  "Tecnología",
  "Suscripciones",
  "Salud",
  "Otros",
] as const

export const FUND_CATEGORIES = ["Aporte a fondo", "Ingreso extra (fondo)"]
