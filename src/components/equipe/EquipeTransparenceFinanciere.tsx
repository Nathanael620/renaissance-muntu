import { useEffect, useMemo, useState } from "react";
import { translateContent } from "../../i18n/translateContent";
import { useFadeIn } from "../../hooks/useFadeIn";
import { cn } from "../../utils/cn";
import { getDemoExpenseChartData } from "../../services/expenseService";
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
  const demoExpenseChart = useMemo(() => getDemoExpenseChartData(), []);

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
          <div className="mt-4 flex flex-col items-start gap-3 lg:flex-row lg:items-center lg:justify-between lg:gap-6">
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
                  {hasSummaryData
                    ? summary.expense_tracking_available &&
                      summary.total_expenses !== null
                      ? formatSummaryAmount(
                          summary.total_expenses,
                        )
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
        {!summaryError && hasSummaryData &&
        (summary.chart_data.length > 0 || demoExpenseChart.periods.length > 0) ? (
          <div className="mt-12 rounded-[1.75rem] border border-or/25 bg-white p-5 shadow-sm sm:p-8">
            <h3 className="mb-5 font-serif text-xl font-semibold uppercase tracking-wide text-vert">
              {translateContent("Évolution financière")}
            </h3>
            <p className="mb-5 rounded-xl border border-or/50 bg-[#fff5e6] p-4 font-sans text-sm font-semibold leading-relaxed text-[#704b16]">
              {translateContent("Données de démonstration — ces dépenses ne représentent pas des opérations financières réelles.")}
            </p>
            <div className="mb-6 flex flex-wrap gap-x-5 gap-y-3" aria-label={translateContent("Légende")}>
              <span className="inline-flex items-center gap-2 font-sans text-sm text-anthracite">
                <span className="h-3 w-3 rounded-sm bg-vert" aria-hidden="true" />
                {translateContent("Revenus réels — données de l’API")}
              </span>
              <span className="inline-flex items-center gap-2 font-sans text-sm text-anthracite">
                <span className="h-3 w-3 rounded-sm bg-or" aria-hidden="true" />
                {translateContent("Dépenses de démonstration — payées")}
              </span>
              <span className="inline-flex items-center gap-2 font-sans text-sm text-anthracite">
                <span className="h-3 w-3 rounded-sm bg-[#8b6914]" aria-hidden="true" />
                {translateContent("Dépenses de démonstration — approuvées, non payées")}
              </span>
            </div>
            <div className="space-y-6" role="group" aria-label={translateContent("Revenus réels et dépenses de démonstration par devise et par mois")}>
              {[...new Set([
                ...summaryCurrencies,
                ...demoExpenseChart.periods.map((item) => item.currency),
              ])].sort().map((currency) => {
                const demoPeriods = new Map(
                  demoExpenseChart.periods
                    .filter((item) => item.currency === currency)
                    .map((item) => [item.period, item]),
                );
                const periods = [...new Set([
                  ...summary.chart_data.map((point) => point.period),
                  ...demoPeriods.keys(),
                ])].sort();
                const rows = periods.map((period) => {
                  const apiPoint = summary.chart_data.find((point) => point.period === period);
                  const demoPoint = demoPeriods.get(period);
                  const revenue = apiPoint &&
                    Object.prototype.hasOwnProperty.call(apiPoint.revenues_by_currency, currency)
                    ? apiPoint.revenues_by_currency[currency]
                    : null;
                  return {
                    period,
                    revenue,
                    paid: demoPoint?.paid ?? null,
                    approvedUnpaid: demoPoint?.approved_unpaid ?? null,
                  };
                });
                const maxAmount = Math.max(
                  1,
                  ...rows.flatMap((row) =>
                    [row.revenue, row.paid, row.approvedUnpaid]
                      .filter((amount): amount is number => amount !== null)
                      .map((amount) => Math.abs(amount)),
                  ),
                );
                const series = [
                  {
                    key: "revenue",
                    label: translateContent("Revenus réels — données de l’API"),
                    color: "bg-vert",
                    value: (row: (typeof rows)[number]) => row.revenue,
                  },
                  {
                    key: "paid",
                    label: translateContent("Dépenses de démonstration — payées"),
                    color: "bg-or",
                    value: (row: (typeof rows)[number]) => row.paid,
                  },
                  {
                    key: "approved",
                    label: translateContent("Dépenses de démonstration — approuvées, non payées"),
                    color: "bg-[#8b6914]",
                    value: (row: (typeof rows)[number]) => row.approvedUnpaid,
                  },
                ];
                return (
                  <section key={currency} className="rounded-2xl border border-or/20 bg-creme-clair p-4 sm:p-5" aria-label={currency}>
                    <h4 className="mb-4 font-sans text-sm font-bold uppercase tracking-wide text-anthracite">
                      {translateContent("Devise")} — {currency.toUpperCase()}
                    </h4>
                    {rows.length === 0 ? (
                      <p className="text-sm text-anthracite/75">
                        {translateContent("Aucune donnée chronologique disponible pour cette devise.")}
                      </p>
                    ) : (
                      <div className="space-y-5">
                        {series.map((item) => {
                          const hasData = rows.some((row) => item.value(row) !== null);
                          return (
                            <div key={item.key}>
                              <h5 className="mb-2 font-sans text-xs font-semibold leading-relaxed text-anthracite">
                                {item.label}
                              </h5>
                              {!hasData ? (
                                <p className="text-xs text-anthracite/65">
                                  {translateContent("Aucune donnée pour cette série dans cette devise.")}
                                </p>
                              ) : (
                                <div className="space-y-2">
                                  {rows.map((row) => {
                                    const amount = item.value(row);
                                    const width = amount === null
                                      ? "0%"
                                      : `${(Math.abs(amount) / maxAmount) * 100}%`;
                                    return (
                                      <div
                                        key={`${currency}-${item.key}-${row.period}`}
                                        className="grid grid-cols-[3.5rem_minmax(0,1fr)_auto] items-center gap-2 sm:grid-cols-[5rem_minmax(0,1fr)_auto] sm:gap-3"
                                        title={`${row.period}: ${amount === null ? "—" : formatAmount(amount, currency)}`}
                                      >
                                        <span className="font-sans text-xs text-anthracite/80">{row.period}</span>
                                        <span className="h-2.5 overflow-hidden rounded-full bg-[#ece8df]" aria-hidden="true">
                                          {amount !== null && amount > 0 && (
                                            <span className={`block h-full rounded-full ${item.color}`} style={{ width }} />
                                          )}
                                        </span>
                                        <span className="whitespace-nowrap text-right font-sans text-xs text-anthracite/80">
                                          {amount === null ? "—" : formatAmount(amount, currency)}
                                        </span>
                                      </div>
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </section>
                );
              })}
            </div>
            {demoExpenseChart.withoutDate > 0 && (
              <p className="mt-5 rounded-xl bg-creme-clair p-4 font-sans text-sm leading-relaxed text-anthracite/80">
                {translateContent("Dépenses de démonstration sans date exploitable non positionnées sur le graphique :")}{" "}
                <strong>{demoExpenseChart.withoutDate}</strong>
              </p>
            )}
            <p className="mt-4 font-sans text-xs leading-relaxed text-anthracite/70">
              {translateContent("Les dépenses de démonstration sont exclues des revenus, soldes et indicateurs financiers officiels, qui proviennent uniquement de l’API.")}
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