import { useEffect, useMemo, useState } from "react";
import { translateContent } from "../../i18n/translateContent";
import { useFadeIn } from "../../hooks/useFadeIn";
import { cn } from "../../utils/cn";
import { getDemoTransparencyExpense } from "../../services/expenseService";
import {
  type FinancialTransparencySummary,
  getFinancialTransparencySummary,
} from "../../services/financialTransparencyService";

export default function EquipeTransparenceFinanciere() {
  const { ref, visible } = useFadeIn<HTMLElement>();

  // --- État du résumé financier ---
  const [summary, setSummary] = useState<FinancialTransparencySummary | null>(null);
  const [summaryLoading, setSummaryLoading] = useState(true);
  const [summaryError, setSummaryError] = useState<Error | null>(null);
  const [reloadSummaryKey, setReloadSummaryKey] = useState(0);

  const hasSummaryData = summary !== null && !summaryError;

  /* ── Helpers de formatage ───────────────────────────────────────────────── */

  function formatAmount(amount: number | string, currency: string): string {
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

  /* ── Données dérivées ───────────────────────────────────────────────────── */

  const summaryCurrencies = summary?.currencies ?? [];
  const demoTransparencyExpense = useMemo(
    () => getDemoTransparencyExpense(),
    [],
  );
  const cadRevenueKey = Object.keys(summary?.total_revenues_by_currency ?? {}).find(
    (currency) => currency.toUpperCase() === "CAD",
  );
  const cadRevenue = cadRevenueKey
    ? summary?.total_revenues_by_currency[cadRevenueKey] ?? null
    : null;
  const simulatedCadBalance =
    cadRevenue !== null && demoTransparencyExpense?.currency === "CAD"
      ? cadRevenue - demoTransparencyExpense.amount
      : null;
  const expensesCardValue = (() => {
    if (!hasSummaryData) return translateContent("Non disponible");
    if (summary.expense_tracking_available && summary.total_expenses !== null) {
      return formatSummaryAmount(summary.total_expenses);
    }
    if (!demoTransparencyExpense) return translateContent("Non disponible");
    return (
      <>
        {formatAmount(demoTransparencyExpense.amount, demoTransparencyExpense.currency)}
        <span className="mt-2 block font-sans text-xs font-normal text-anthracite/70">
          {translateContent("Valeur simulée")}
        </span>
      </>
    );
  })();
  const balanceCardValue = (() => {
    if (!hasSummaryData) return translateContent("Non disponible");
    if (summary.balance_available && summary.balance !== null) {
      return formatSummaryAmount(summary.balance);
    }
    if (simulatedCadBalance === null) return translateContent("Non disponible");
    return (
      <>
        {formatAmount(simulatedCadBalance, "CAD")}
        <span className="mt-2 block font-sans text-xs font-normal text-anthracite/70">
          {translateContent("Valeur simulée")}
        </span>
      </>
    );
  })();

  /* ── Rendu ──────────────────────────────────────────────────────────────── */

  return (
    <section
      id="equipe-transparence-financiere"
      ref={ref}
      className="scroll-mt-28 rounded-[2rem] bg-creme-clair px-6 py-10 shadow-sm sm:px-8 lg:px-10"
      aria-labelledby="equipe-transparence-financiere-title"
    >
      <div className="mx-auto max-w-[1440px]">
        <div>
          <p className="font-sans text-xs font-semibold uppercase tracking-[0.32em] text-vert">
            {translateContent("Transparence financière")}
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-3">
            <h2
              id="equipe-transparence-financiere-title"
              className="font-serif text-3xl font-semibold uppercase tracking-wide text-vert sm:text-4xl"
            >
              {translateContent("TRANSPARENCE FINANCIÈRE")}
            </h2>
            <a
              href="/donateur/acces"
              className="inline-flex min-h-12 w-fit max-w-full items-center justify-center rounded-full bg-vert px-4 py-3 text-center text-lg font-semibold leading-snug text-white transition hover:bg-vert-fonce focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-vert sm:px-6 lg:shrink-0"
            >
              {translateContent("Demander un lien d’accès pour les donateurs")}
            </a>
          </div>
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
                  {expensesCardValue}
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
                  {balanceCardValue}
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
        {!summaryError && hasSummaryData &&
        (summary.chart_data.length > 0 || demoTransparencyExpense) ? (
          <div className="mt-12 rounded-[1.75rem] border border-or/25 bg-white shadow-sm p-6 sm:p-8">
            <h3 className="mb-6 font-serif text-xl font-semibold uppercase tracking-wide text-vert">
              {translateContent("Évolution financière")}
            </h3>
            <p className="mb-5 rounded-xl border border-or/50 bg-[#fff5e6] p-4 font-sans text-sm font-semibold leading-relaxed text-[#704b16]">
              {translateContent("La dépense affichée est une simulation et ne correspond pas à une opération réelle.")}
            </p>
            <div className="mb-6 flex flex-wrap gap-x-5 gap-y-3" aria-label={translateContent("Légende")}>
              <span className="inline-flex items-center gap-2 font-sans text-sm text-anthracite">
                <span className="h-3 w-3 rounded-sm bg-vert" aria-hidden="true" />
                {translateContent("Dons")}
              </span>
              <span className="inline-flex items-center gap-2 font-sans text-sm text-anthracite">
                <span className="h-3 w-3 rounded-sm bg-or" aria-hidden="true" />
                {translateContent("Dépense")}
              </span>
            </div>
            <div className="space-y-6" role="group" aria-label={translateContent("Dons et dépenses par devise et par période")}>
              {[...new Set([
                ...summaryCurrencies,
                ...(demoTransparencyExpense ? [demoTransparencyExpense.currency] : []),
              ])].sort().map((currency) => {
                const demoExpense = demoTransparencyExpense &&
                  demoTransparencyExpense.currency.toUpperCase() === currency.toUpperCase()
                  ? demoTransparencyExpense.amount
                  : null;
                const points = summary.chart_data.map((point) => ({
                  key: `${point.period}-${currency}`,
                  label: point.period,
                  amount: point.revenues_by_currency[currency] ?? 0,
                  color: "bg-vert",
                  title: `${point.period}: ${formatAmount(String(point.revenues_by_currency[currency] ?? 0), currency)}`,
                }));
                if (demoExpense !== null) {
                  points.push({
                    key: `expense-${currency}`,
                    label: translateContent("Dépense"),
                    amount: demoExpense,
                    color: "bg-or",
                    title: `${translateContent("Dépense")}: ${formatAmount(demoExpense, currency)}`,
                  });
                }
                const maxAmount = Math.max(1, ...points.map((point) => point.amount));
                return (
                  <section key={currency} className="rounded-2xl border border-or/20 bg-creme-clair p-4 sm:p-5" aria-label={currency}>
                    <h4 className="mb-4 font-sans text-sm font-bold uppercase tracking-wide text-anthracite">
                      {translateContent("Devise")} — {currency.toUpperCase()}
                    </h4>
                    {points.length === 0 ? (
                      <p className="text-sm text-anthracite/75" role="status">
                        {translateContent("Aucune donnée disponible pour cette devise.")}
                      </p>
                    ) : (
                      <div className="flex h-64 items-end gap-3 overflow-x-auto pb-2">
                        {points.map((point) => {
                          const barHeight = point.amount > 0
                            ? (point.amount / maxAmount) * 100
                            : 0;
                          return (
                            <div
                              key={point.key}
                              className="flex h-full min-w-16 flex-col items-center justify-end gap-2"
                              title={point.title}
                            >
                              <div className="flex h-full w-10 items-end">
                                <div
                                  role="img"
                                  aria-label={point.title}
                                  className={`w-full rounded-t-md ${point.color} transition-all duration-300`}
                                  style={{ height: `${barHeight}%` }}
                                />
                              </div>
                              <span className="text-center font-sans text-xs leading-tight text-anthracite/80">
                                {point.label}
                              </span>
                              <span className="text-center font-sans text-[10px] text-anthracite/80">
                                {formatAmount(String(point.amount), currency)}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </section>
                );
              })}
            </div>
            <p className="mt-4 font-sans text-xs leading-relaxed text-anthracite/70">
              {translateContent("Les dons proviennent de l’API. La dépense et le solde de remplacement sont simulés, sans date inventée.")}
            </p>
          </div>
        ) : !summaryError && hasSummaryData ? (
          <div className="mt-12 rounded-[1.75rem] border border-dashed border-or/40 bg-creme-clair p-8 text-center">
            <p role="status" className="font-sans text-sm text-anthracite/70">
              {translateContent("Aucune donnée réelle ou de démonstration disponible pour le graphique.")}
            </p>
          </div>
        ) : null}

      </div>
    </section>
  );
}