import { useEffect, useState } from "react";
import { translateContent } from "../../i18n/translateContent";
import { useFadeIn } from "../../hooks/useFadeIn";
import { cn } from "../../utils/cn";
import {
  type FinancialTransparencySummary,
  type FinancialTransparencyTransaction,
  type PaginatedFinancialTransactions,
  getFinancialTransparencySummary,
  getFinancialTransparencyTransactions,
} from "../../services/financialTransparencyService";
type Filter = "all" | "income" | "expense";

export default function EquipeTransparenceFinanciere() {
  const { ref, visible } = useFadeIn<HTMLElement>();

  // --- État du journal des transactions ---
  const [transactions, setTransactions] = useState<
    FinancialTransparencyTransaction[]
  >([]);
  const [pagination, setPagination] = useState<PaginatedFinancialTransactions | null>(null);
  const [transactionsLoading, setTransactionsLoading] = useState(true);
  const [transactionsError, setTransactionsError] = useState<Error | null>(null);
  const [filter, setFilter] = useState<Filter>("all");
  const [page, setPage] = useState(1);
  const [reloadTransactionsKey, setReloadTransactionsKey] = useState(0);

  // --- État du résumé financier ---
  const [summary, setSummary] = useState<FinancialTransparencySummary | null>(null);
  const [summaryLoading, setSummaryLoading] = useState(true);
  const [summaryError, setSummaryError] = useState<Error | null>(null);
  const [reloadSummaryKey, setReloadSummaryKey] = useState(0);

  const hasSummaryData = summary !== null && !summaryError;

  /* ── Helpers de formatage ───────────────────────────────────────────────── */

  function formatAmount(amount: string, currency: string): string {
    const parsed = Number(amount);
    const normalizedCurrency = (currency || "CAD").toUpperCase();
    if (!Number.isFinite(parsed)) {
      return `${amount} ${normalizedCurrency}`;
    }
    try {
      return new Intl.NumberFormat("fr-CA", {
        style: "currency",
        currency: normalizedCurrency,
      }).format(parsed);
    } catch {
      return `${parsed.toFixed(2)} ${normalizedCurrency}`;
    }
  }

  function formatDate(isoDate: string): string {
    const date = new Date(isoDate);
    if (Number.isNaN(date.getTime())) return "";
    return new Intl.DateTimeFormat("fr-CA", {
      day: "numeric",
      month: "long",
      year: "numeric",
    }).format(date);
  }

  function formatSummaryAmount(
    amount: number,
    amountsByCurrency?: Record<string, number>,
  ): string {
    if (summaryCurrencies.length > 1) {
      if (!amountsByCurrency || Object.keys(amountsByCurrency).length === 0) {
        return translateContent("Non disponible par devise");
      }
      return Object.entries(amountsByCurrency)
        .map(([currency, value]) => formatAmount(String(value), currency))
        .join(" · ");
    }
    if (summaryCurrencies.length === 1) {
      return formatAmount(String(amount), summaryCurrencies[0]);
    }
    return new Intl.NumberFormat("fr-CA").format(amount);
  }

  // --- Chargement du résumé ---
  useEffect(() => {
    let active = true;
    getFinancialTransparencySummary()
      .then((data) => {
        if (active) {
          setSummary(data);
          setSummaryLoading(false);
        }
      })
      .catch((err) => {
        if (active) {
          setSummaryError(err instanceof Error ? err : new Error("Erreur inconnue"));
          setSummaryLoading(false);
        }
      });
    return () => { active = false; };
  }, [reloadSummaryKey]);

  // --- Chargement du journal des transactions ---
  useEffect(() => {
    let active = true;
    const loadTransactions = async () => {
      setTransactionsLoading(true);
      setTransactionsError(null);
      try {
        const data = await getFinancialTransparencyTransactions(filter, page);
        if (active) {
          setTransactions(data.data);
          setPagination({
            ...data,
            current_page: data.current_page,
            last_page: data.last_page,
            per_page: data.per_page,
            total: data.total,
            next_page_url: data.next_page_url,
            prev_page_url: data.prev_page_url,
          });
        }
      } catch (err) {
        if (active) {
          setTransactionsError(err instanceof Error ? err : new Error("Erreur inconnue"));
        }
      } finally {
        if (active) setTransactionsLoading(false);
      }
    };
    loadTransactions();
    return () => { active = false; };
  }, [filter, page, reloadTransactionsKey]);

  /* ── Données dérivées ───────────────────────────────────────────────────── */

  const summaryCurrencies = summary?.currencies ?? [];

  const isEmpty =
    !transactionsLoading &&
    !transactionsError &&
    transactions.length === 0;

  const noExpenses =
    filter === "expense" &&
    !transactionsLoading &&
    !transactionsError &&
    transactions.length === 0;

  /* ── Rendu ──────────────────────────────────────────────────────────────── */

  return (
    <section
      id="equipe-transparence-financiere"
      ref={ref}
      className="rounded-[2rem] bg-creme-clair px-6 py-10 shadow-sm sm:px-8 lg:px-10"
      aria-labelledby="equipe-transparence-financiere-title"
    >
      <div className="mx-auto max-w-[1440px]">
        <div className="max-w-3xl">
          <p className="font-sans text-xs font-semibold uppercase tracking-[0.32em] text-vert">
            {translateContent("Transparence financière")}
          </p>
          <h2
            id="equipe-transparence-financiere-title"
            className="mt-4 font-serif text-3xl font-semibold uppercase tracking-wide text-vert sm:text-4xl"
          >
            {translateContent("TRANSPARENCE FINANCIÈRE")}
          </h2>
          <p className="mt-4 font-sans text-sm leading-relaxed text-anthracite/80 sm:text-base">
            {translateContent(
              "Cette section présente les informations financières réservées aux donateurs dont l’accès a été confirmé.",
            )}
          </p>
        </div>

        {/* --- Cartes de résumé --- */}
        {summaryLoading ? (
          <p role="status" aria-live="polite" className="mt-10 rounded-[1.75rem] border border-dashed border-or/40 bg-creme-clair p-8 text-center font-sans text-sm text-anthracite/70">
            {translateContent("Chargement du résumé financier...")}
          </p>
        ) : summaryError ? (
          <article className="col-span-full mt-10 rounded-[1.75rem] border border-dashed border-or/40 bg-creme-clair p-8 text-center">
            <p role="alert" className="font-sans text-sm text-anthracite/70">
              {translateContent("Impossible de charger le résumé financier.")}
            </p>
            <button
              type="button"
              onClick={() => {
                setSummaryLoading(true);
                setSummaryError(null);
                setReloadSummaryKey((k) => k + 1);
              }}
              className="mt-4 rounded-full border border-or/40 bg-white px-5 py-2 font-sans text-sm text-vert transition hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-vert"
            >
              {translateContent("Réessayer")}
            </button>
          </article>
        ) : (
          <div className="mt-10 grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
            <article
              key="revenues"
              className={cn(
                "group rounded-[1.75rem] border border-or/25 bg-white shadow-sm transition-shadow duration-300 hover:shadow-md",
                visible && "animate-fade-in-delay-1",
              )}
            >
              <div className="p-6 md:p-7">
                <p className="mt-2.5 font-serif text-lg font-semibold uppercase leading-snug tracking-wide text-vert">
                  {translateContent("REVENUS")}
                </p>
                <p className="mt-4 font-sans text-4xl font-bold text-anthracite">
                  {hasSummaryData
                    ? formatSummaryAmount(
                        summary.total_revenues,
                        summary.total_revenues_by_currency,
                      )
                    : translateContent("Non disponible")}
                </p>
              </div>
            </article>

            <article
              key="expenses"
              className={cn(
                "group rounded-[1.75rem] border border-or/25 bg-white shadow-sm transition-shadow duration-300 hover:shadow-md",
                visible && "animate-fade-in-delay-1",
              )}
            >
              <div className="p-6 md:p-7">
                <p className="mt-2.5 font-serif text-lg font-semibold uppercase leading-snug tracking-wide text-vert">
                  {translateContent("DÉPENSES")}
                </p>
                <p className="mt-4 font-sans text-4xl font-bold text-anthracite">
                  {hasSummaryData
                    ? summary.total_expenses === 0
                      ? <span className="font-sans text-sm text-anthracite/70">{translateContent("Aucune dépense publique enregistrée.")}</span>
                      : formatSummaryAmount(summary.total_expenses)
                    : translateContent("Non disponible")}
                </p>
              </div>
            </article>

            <article
              key="balance"
              className={cn(
                "group rounded-[1.75rem] border border-or/25 bg-white shadow-sm transition-shadow duration-300 hover:shadow-md",
                visible && "animate-fade-in-delay-1",
              )}
            >
              <div className="p-6 md:p-7">
                <p className="mt-2.5 font-serif text-lg font-semibold uppercase leading-snug tracking-wide text-vert">
                  {translateContent("SOLDE")}
                </p>
                <p className="mt-4 font-sans text-4xl font-bold text-anthracite">
                  {hasSummaryData
                    ? formatSummaryAmount(
                        summary.balance,
                        summary.total_expenses === 0
                          ? summary.total_revenues_by_currency
                          : undefined,
                      )
                    : translateContent("Non disponible")}
                </p>
              </div>
            </article>

            <article
              key="transaction-count"
              className={cn(
                "group rounded-[1.75rem] border border-or/25 bg-white shadow-sm transition-shadow duration-300 hover:shadow-md",
                visible && "animate-fade-in-delay-1",
              )}
            >
              <div className="p-6 md:p-7">
                <p className="mt-2.5 font-serif text-lg font-semibold uppercase leading-snug tracking-wide text-vert">
                  {translateContent("NOMBRE DE TRANSACTIONS")}
                </p>
                <p className="mt-4 font-sans text-4xl font-bold text-anthracite">
                  {hasSummaryData ? String(summary.transaction_count) : "0"}
                </p>
              </div>
            </article>
          </div>
        )}

        {/* --- Graphique --- */}
        {!summaryError && hasSummaryData && summary.chart_data.length > 0 ? (
          <div className="mt-12 rounded-[1.75rem] border border-or/25 bg-white shadow-sm p-6 sm:p-8">
            <h3 className="mb-6 font-serif text-xl font-semibold uppercase tracking-wide text-vert">
              {translateContent("Évolution financière")}
            </h3>
            <div
              className="space-y-6"
              role="group"
              aria-label={translateContent("Revenus par devise et par période")}
            >
              {summaryCurrencies.map((currency) => {
                const maxAmount = Math.max(
                  1,
                  ...summary.chart_data.map(
                    (point) => point.revenues_by_currency[currency] ?? 0,
                  ),
                );
                return (
                  <div key={currency}>
                    <h4 className="mb-3 font-sans text-sm font-semibold uppercase tracking-wide text-anthracite">
                      {translateContent("Revenus")} — {currency.toUpperCase()}
                    </h4>
                    <div className="flex h-64 items-end gap-3 overflow-x-auto pb-2">
                      {summary.chart_data.map((point) => {
                        const amount = point.revenues_by_currency[currency] ?? 0;
                        const barHeight = amount > 0 ? (amount / maxAmount) * 100 : 0;
                        return (
                          <div
                            key={`${point.period}-${currency}`}
                            className="flex h-full min-w-16 flex-col items-center justify-end gap-2"
                            title={`${point.period}: ${formatAmount(String(amount), currency)}`}
                          >
                            <div className="flex h-full w-10 items-end">
                              <div
                                role="img"
                                aria-label={`${point.period}: ${formatAmount(String(amount), currency)}`}
                                className="w-full rounded-t-md bg-vert transition-all duration-300"
                                style={{ height: `${barHeight}%` }}
                              />
                            </div>
                            <span className="text-center font-sans text-xs leading-tight text-anthracite/80">
                              {point.period}
                            </span>
                            <span className="text-center font-sans text-[10px] text-anthracite/80">
                              {formatAmount(String(amount), currency)}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
            <p className="mt-4 font-sans text-xs text-anthracite/80">
              {translateContent("Chaque devise est représentée séparément ; aucune conversion ni addition entre devises n'est appliquée.")}
            </p>
            {summary.total_expenses === 0 && (
              <p className="mt-3 font-sans text-sm text-anthracite/70">
                {translateContent("Aucune dépense publique enregistrée.")}
              </p>
            )}
          </div>
        ) : !summaryError && hasSummaryData && summary.chart_data.length === 0 ? (
          <div className="mt-12 rounded-[1.75rem] border border-dashed border-or/40 bg-creme-clair p-8 text-center">
            <p role="status" className="font-sans text-sm text-anthracite/70">
              {translateContent("Aucune donnée de graphique disponible.")}
            </p>
          </div>
        ) : null}

        {/* --- Filtres du journal --- */}
        {!summaryError && (
          <div
            className="mt-10 flex flex-wrap gap-2 sm:justify-center"
            role="group"
            aria-label={translateContent("Filtrer les transactions")}
          >
            <button
              type="button"
              onClick={() => { setFilter("all"); setPage(1); }}
              aria-pressed={filter === "all"}
              className={cn(
                "px-4 py-2 rounded-full border font-sans text-sm transition",
                "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-vert",
                filter === "all"
                  ? "border-or bg-or/10 text-vert"
                  : "border-or/30 bg-white text-anthracite/80 hover:border-or/50",
              )}
            >
              {translateContent("Toutes")}
            </button>
            <button
              type="button"
              onClick={() => { setFilter("income"); setPage(1); }}
              aria-pressed={filter === "income"}
              className={cn(
                "px-4 py-2 rounded-full border font-sans text-sm transition",
                "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-vert",
                filter === "income"
                  ? "border-vert bg-vert/10 text-vert"
                  : "border-or/30 bg-white text-anthracite/80 hover:border-or/50",
              )}
            >
              {translateContent("Revenus")}
            </button>
            <button
              type="button"
              onClick={() => { setFilter("expense"); setPage(1); }}
              aria-pressed={filter === "expense"}
              className={cn(
                "px-4 py-2 rounded-full border font-sans text-sm transition",
                "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-vert",
                filter === "expense"
                  ? "border-or bg-or/10 text-or-fonce"
                  : "border-or/30 bg-white text-anthracite/80 hover:border-or/50",
              )}
            >
              {translateContent("Dépenses")}
            </button>
          </div>
        )}

        {/* --- Journal des transactions --- */}
        {!summaryError && (
          <div className="mt-8 rounded-[1.75rem] border border-or/25 bg-white shadow-sm overflow-hidden">
            {transactionsLoading ? (
              <div className="p-8 text-center">
                <p role="status" className="font-sans text-sm text-anthracite/70">
                  {translateContent("Chargement du journal financier...")}
                </p>
              </div>
            ) : transactionsError ? (
              <div className="p-8 flex flex-col items-center gap-4 text-center">
                <p role="alert" className="font-sans text-sm text-anthracite/70">
                  {translateContent("Impossible de charger le journal des transactions.")}
                </p>
                <button
                  type="button"
                  onClick={() => setReloadTransactionsKey((k) => k + 1)}
                  className="rounded-full border border-or/40 bg-white px-5 py-2 font-sans text-sm text-vert transition hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-vert"
                >
                  {translateContent("Réessayer")}
                </button>
              </div>
            ) : noExpenses ? (
              <div className="p-8 text-center">
                <p role="status" className="font-sans text-sm text-anthracite/70">
                  {translateContent("Aucune dépense publique enregistrée.")}
                </p>
              </div>
            ) : isEmpty ? (
              <div className="p-8 text-center">
                <p role="status" className="font-sans text-sm text-anthracite/70">
                  {translateContent("Aucune transaction publique enregistrée.")}
                </p>
              </div>
            ) : (
              <>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[600px] text-left">
                  <thead>
                    <tr className="border-b border-or/10 bg-anthracite/5">
                      <th className="p-4 font-sans text-xs font-semibold uppercase tracking-wider text-anthracite">
                        {translateContent("Nom")}
                      </th>
                      <th className="p-4 font-sans text-xs font-semibold uppercase tracking-wider text-anthracite text-right">
                        {translateContent("Montant")}
                      </th>
                      <th className="p-4 font-sans text-xs font-semibold uppercase tracking-wider text-anthracite">
                        {translateContent("Devise")}
                      </th>
                      <th className="p-4 font-sans text-xs font-semibold uppercase tracking-wider text-anthracite">
                        {translateContent("Date")}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-or/10">
                    {transactions.map((tx) => (
                      <tr
                        key={tx.id}
                        className={cn(
                          "group hover:bg-or/5 transition-colors",
                          visible && "animate-fade-in-delay-1",
                        )}
                      >
                        <td className="p-4 font-sans text-sm text-anthracite">
                          {tx.name}
                        </td>
                        <td className="p-4 font-sans text-sm text-anthracite text-right font-medium">
                          {formatAmount(tx.amount, tx.currency)}
                        </td>
                        <td className="p-4 font-sans text-xs text-anthracite/80 uppercase tracking-[0.1em]">
                          {tx.currency.toUpperCase()}
                        </td>
                        <td className="p-4 font-sans text-sm text-anthracite/80">
                          {formatDate(tx.donated_at)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
                {/* Pagination */}
                {pagination && pagination.last_page > 1 ? (
                  <div className="p-4 border-t border-or/10 bg-anthracite/5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div className="font-sans text-sm text-anthracite/70">
                      {translateContent("Page")} {pagination.current_page} {translateContent("sur")} {pagination.last_page}
                      <span className="ml-2">— {pagination.total} {translateContent("transactions")}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setPage((current) => Math.max(1, current - 1))}
                        disabled={pagination.current_page <= 1}
                        className={cn(
                          "px-3 py-1.5 rounded-md border font-sans text-sm transition",
                          "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-vert",
                          pagination.current_page <= 1
                            ? "border-or/20 text-anthracite/30 bg-white cursor-not-allowed"
                            : "border-or bg-or/10 text-vert hover:bg-or/20",
                        )}
                        aria-label={translateContent("Page précédente")}
                      >
                        {translateContent("Précédente")}
                      </button>
                      <button
                        type="button"
                        onClick={() => setPage((current) => Math.min(pagination.last_page, current + 1))}
                        disabled={pagination.current_page >= pagination.last_page}
                        className={cn(
                          "px-3 py-1.5 rounded-md border font-sans text-sm transition",
                          "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-vert",
                          pagination.current_page >= pagination.last_page
                            ? "border-or/20 text-anthracite/30 bg-white cursor-not-allowed"
                            : "border-or bg-or/10 text-vert hover:bg-or/20",
                        )}
                        aria-label={translateContent("Page suivante")}
                      >
                        {translateContent("Suivante")}
                      </button>
                    </div>
                  </div>
                ) : null}
              </>
            )}
          </div>
        )}
      </div>
    </section>
  );
}