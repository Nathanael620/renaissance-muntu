/**
 * financialTransparencyService — appels publics aux endpoints de transparence financière Laravel.
 *
 * Centralise la récupération des données de transparence financière.
 * Réutilise le client API existant (apiGet) et son gestionnaire d'erreurs ApiError.
 */

import { apiGet } from "./apiClient";

/* ── Types ───────────────────────────────────────────────────────────────────── */

export type FinancialTransparencyTransaction = {
  id: number;
  name: string;
  amount: string;
  currency: string;
  donated_at: string;
};

export type FinancialTransparencySummary = {
  total_revenues: number;
  total_expenses: number;
  balance: number;
  transaction_count: number;
  last_updated: string | null;
  chart_data: FinancialTransparencyChartPoint[];
  currencies: string[];
  total_revenues_by_currency: Record<string, number>;
};

export type FinancialTransparencyChartPoint = {
  period: string;
  revenues: number;
  expenses: number;
  balance: number;
  revenues_by_currency: Record<string, number>;
};

export type PaginatedFinancialTransactions = {
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
  data: FinancialTransparencyTransaction[];
  next_page_url: string | null;
  prev_page_url: string | null;
};

type ApiFinancialTransparencyTransaction = {
  id: number;
  type: "income" | "expense";
  description: string;
  amount: number;
  currency: string;
  date: string;
};

type ApiPaginatedFinancialTransactions = Omit<
  PaginatedFinancialTransactions,
  "data"
> & {
  data: ApiFinancialTransparencyTransaction[];
};

function isNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

function isCurrencyTotals(value: unknown): value is Record<string, number> {
  return (
    value !== null &&
    typeof value === "object" &&
    !Array.isArray(value) &&
    Object.values(value).every(isNumber)
  );
}

function isFinancialTransparencySummary(
  value: unknown,
): value is FinancialTransparencySummary {
  if (!value || typeof value !== "object") return false;
  const v = value as Record<string, unknown>;
  return (
    isNumber(v.total_revenues) &&
    isNumber(v.total_expenses) &&
    isNumber(v.balance) &&
    typeof v.transaction_count === "number" &&
    (typeof v.last_updated === "string" || v.last_updated === null) &&
    Array.isArray(v.chart_data) &&
    v.chart_data.every(isFinancialTransparencyChartPoint) &&
    Array.isArray(v.currencies) &&
    v.currencies.every((currency) => typeof currency === "string") &&
    isCurrencyTotals(v.total_revenues_by_currency)
  );
}

function isFinancialTransparencyChartPoint(
  value: unknown,
): value is FinancialTransparencyChartPoint {
  if (!value || typeof value !== "object") return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.period === "string" &&
    isNumber(v.revenues) &&
    isNumber(v.expenses) &&
    isNumber(v.balance) &&
    isCurrencyTotals(v.revenues_by_currency)
  );
}

function isFinancialTransparencyTransaction(
  value: unknown,
): value is ApiFinancialTransparencyTransaction {
  if (!value || typeof value !== "object") return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.id === "number" &&
    (v.type === "income" || v.type === "expense") &&
    typeof v.description === "string" &&
    isNumber(v.amount) &&
    typeof v.currency === "string" &&
    typeof v.date === "string"
  );
}

/* ── Garde de type pour la réponse paginée ────────────────────────────────── */

function isPaginatedFinancialTransactions(
  value: unknown,
): value is ApiPaginatedFinancialTransactions {
  if (!value || typeof value !== "object") return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.current_page === "number" &&
    typeof v.last_page === "number" &&
    typeof v.per_page === "number" &&
    typeof v.total === "number" &&
    Array.isArray(v.data) &&
    (v.next_page_url === null || typeof v.next_page_url === "string") &&
    (v.prev_page_url === null || typeof v.prev_page_url === "string") &&
    v.data.every(isFinancialTransparencyTransaction)
  );
}

/* ── Endpoints ──────────────────────────────────────────────────────────────── */

export async function getFinancialTransparencySummary(): Promise<
  FinancialTransparencySummary
> {
  const raw = await apiGet<unknown>("/api/financial-transparency", {
    credentials: "include",
  });
  if (isFinancialTransparencySummary(raw)) return raw;
  throw new Error("Réponse invalide du serveur.");
}

export async function getFinancialTransparencyTransactions(
  filter: "income" | "expense" | "all" = "all",
  page = 1,
): Promise<PaginatedFinancialTransactions> {
  const params = new URLSearchParams({ filter, page: String(page) });
  const path = `/api/financial-transparency/transactions?${params.toString()}`;
  const raw = await apiGet<unknown>(path, { credentials: "include" });
  if (isPaginatedFinancialTransactions(raw)) {
    return {
      current_page: raw.current_page,
      last_page: raw.last_page,
      per_page: raw.per_page,
      total: raw.total,
      next_page_url: raw.next_page_url,
      prev_page_url: raw.prev_page_url,
      data: raw.data.map((transaction) => ({
        id: transaction.id,
        name: transaction.description,
        amount: String(transaction.amount),
        currency: transaction.currency,
        donated_at: transaction.date,
      })),
    };
  }
  throw new Error("Réponse invalide du serveur.");
}