import { useEffect, useState } from "react";
import { translateContent } from "../../i18n/translateContent";
import { useFadeIn } from "../../hooks/useFadeIn";
import { cn } from "../../utils/cn";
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
          <div className="mt-4 flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <h2
              id="equipe-transparence-financiere-title"
              className="font-serif text-3xl font-semibold uppercase tracking-wide text-vert sm:text-4xl"
            >
              {translateContent("TRANSPARENCE FINANCIÈRE")}
            </h2>
            <a
              href="/donateur/acces"
              className="inline-flex min-h-11 w-fit shrink-0 items-center justify-center rounded-full bg-vert px-5 py-3 text-sm font-semibold text-white transition hover:bg-vert-fonce focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-vert"
            >
              {translateContent("Demander un lien d’accès")}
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
                  {hasSummaryData
                    ? summary.expense_tracking_available &&
                      summary.total_expenses !== null
                      ? formatSummaryAmount(summary.total_expenses)
                      : <span className="font-sans text-sm text-anthracite/70">{translateContent("Suivi des dépenses non disponible.")}</span>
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
                    ? summary.balance_available && summary.balance !== null
                      ? formatSummaryAmount(summary.balance)
                      : <span className="font-sans text-sm text-anthracite/70">{translateContent("Solde non calculable : dépenses non suivies.")}</span>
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
            <p className="mt-3 font-sans text-sm text-anthracite/70">
              {translateContent("Les dépenses ne sont pas encore suivies dans les comptes publics.")}
            </p>
          </div>
        ) : !summaryError && hasSummaryData && summary.chart_data.length === 0 ? (
          <div className="mt-12 rounded-[1.75rem] border border-dashed border-or/40 bg-creme-clair p-8 text-center">
            <p role="status" className="font-sans text-sm text-anthracite/70">
              {translateContent("Aucune donnée de graphique disponible.")}
            </p>
          </div>
        ) : null}

      </div>
    </section>
  );
}