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
        {!summaryError && hasSummaryData ? (
          <div className="mt-12 rounded-[1.75rem] border border-or/25 bg-white p-5 shadow-sm sm:p-8">
            <h3 className="mb-5 font-serif text-xl font-semibold uppercase tracking-wide text-vert">
              {translateContent("Évolution financière")}
            </h3>
            <p className="mb-5 rounded-xl border border-or/50 bg-[#fff5e6] p-4 font-sans text-sm font-semibold leading-relaxed text-[#704b16]">
              {translateContent("La dépense de 625 $ CA est une donnée de démonstration et ne correspond pas à une dépense réelle.")}
            </p>
            <p className="mb-5 font-sans text-sm leading-relaxed text-anthracite/80">
              {translateContent("Le solde simulé soustrait cette dépense fictive des revenus réels; il ne représente pas le solde officiel de l’organisation.")}
            </p>
            <div className="mb-6 flex flex-wrap gap-x-5 gap-y-3" aria-label={translateContent("Légende")}>
              <span className="inline-flex items-center gap-2 font-sans text-sm text-anthracite">
                <span className="h-3 w-3 rounded-sm bg-vert" aria-hidden="true" />
                {translateContent("Revenus réels — données de l’API")}
              </span>
              <span className="inline-flex items-center gap-2 font-sans text-sm text-anthracite">
                <span className="h-3 w-3 rounded-sm bg-or" aria-hidden="true" />
                {translateContent("Dépense de démonstration")}
              </span>
              <span className="inline-flex items-center gap-2 font-sans text-sm text-anthracite">
                <span className="h-3 w-3 rounded-sm bg-[#a33b32]" aria-hidden="true" />
                {translateContent("Solde simulé — non officiel")}
              </span>
            </div>
            <div className="space-y-6" role="group" aria-label={translateContent("Revenus réels, dépense de démonstration et solde simulé par devise")}>
              {[...new Set([
                ...summaryCurrencies,
                ...(demoTransparencyExpense ? [demoTransparencyExpense.currency] : []),
              ])].sort().map((currency) => {
                const revenueKey = Object.keys(summary.total_revenues_by_currency).find(
                  (key) => key.toUpperCase() === currency.toUpperCase(),
                );
                const revenue = revenueKey
                  ? summary.total_revenues_by_currency[revenueKey]
                  : null;
                const demoExpense = demoTransparencyExpense &&
                  demoTransparencyExpense.currency.toUpperCase() === currency.toUpperCase()
                  ? demoTransparencyExpense.amount
                  : null;
                const simulatedBalance = revenue !== null && demoExpense !== null
                  ? revenue - demoExpense
                  : null;
                const series = [
                  {
                    key: "revenue",
                    label: translateContent("Dons réels"),
                    amount: revenue,
                    color: "#315b40",
                    x: 150,
                  },
                  {
                    key: "expense",
                    label: translateContent("Dépense de démonstration"),
                    amount: demoExpense,
                    color: "#e49a32",
                    x: 280,
                  },
                  {
                    key: "balance",
                    label: translateContent("Solde simulé"),
                    amount: simulatedBalance,
                    color: "#a33b32",
                    x: 410,
                  },
                ];
                const availableAmounts = series.flatMap((item) =>
                  item.amount === null ? [] : [item.amount],
                );
                const minimum = Math.min(0, ...availableAmounts);
                const maximum = Math.max(0, ...availableAmounts);
                const padding = Math.max((maximum - minimum) * 0.1, 1);
                const axisMinimum = minimum - padding;
                const axisMaximum = maximum + padding;
                const chartTop = 28;
                const chartBottom = 220;
                const chartHeight = chartBottom - chartTop;
                const yForAmount = (amount: number) =>
                  chartTop + ((axisMaximum - amount) / (axisMaximum - axisMinimum)) * chartHeight;
                const zeroY = yForAmount(0);
                const ticks = Array.from({ length: 5 }, (_, index) =>
                  axisMinimum + ((axisMaximum - axisMinimum) * index) / 4,
                );
                return (
                  <section key={currency} className="rounded-2xl border border-or/20 bg-creme-clair p-4 sm:p-5" aria-label={currency}>
                    <h4 className="mb-4 font-sans text-sm font-bold uppercase tracking-wide text-anthracite">
                      {translateContent("Devise")} — {currency.toUpperCase()}
                    </h4>
                    {availableAmounts.length === 0 ? (
                      <p className="text-sm text-anthracite/75" role="status">
                        {translateContent("Aucune donnée disponible pour cette devise.")}
                      </p>
                    ) : (
                      <div className="overflow-x-auto">
                        <svg
                          viewBox="0 0 500 280"
                          className="h-auto min-w-[440px] w-full"
                          role="img"
                          aria-label={`${translateContent("Graphique vertical des dons réels, de la dépense de démonstration et du solde simulé")}, ${currency.toUpperCase()}`}
                        >
                          {ticks.map((tick, index) => {
                            const y = yForAmount(tick);
                            return (
                              <g key={`tick-${index}`}>
                                <line
                                  x1="96"
                                  x2="472"
                                  y1={y}
                                  y2={y}
                                  stroke={Math.abs(tick) < 0.000001 ? "#657064" : "#d9d4c8"}
                                  strokeWidth={Math.abs(tick) < 0.000001 ? 1.5 : 1}
                                />
                                <text
                                  x="88"
                                  y={y + 4}
                                  textAnchor="end"
                                  fontSize="10"
                                  fill="#4d504a"
                                >
                                  {formatAmount(tick, currency)}
                                </text>
                              </g>
                            );
                          })}
                          {series.map((item) => {
                            if (item.amount === null) return null;
                            const valueY = yForAmount(item.amount);
                            const barY = Math.min(zeroY, valueY);
                            const barHeight = Math.max(Math.abs(zeroY - valueY), 2);
                            const valueLabelY = item.amount < 0
                              ? Math.min(valueY + 17, 246)
                              : Math.max(valueY - 8, 16);
                            return (
                              <g key={item.key}>
                                <rect
                                  x={item.x - 27}
                                  y={barY}
                                  width="54"
                                  height={barHeight}
                                  rx="5"
                                  fill={item.color}
                                />
                                <text
                                  x={item.x}
                                  y={valueLabelY}
                                  textAnchor="middle"
                                  fontSize="11"
                                  fontWeight="700"
                                  fill="#292a26"
                                >
                                  {formatAmount(item.amount, currency)}
                                </text>
                                <text
                                  x={item.x}
                                  y="270"
                                  textAnchor="middle"
                                  fontSize="11"
                                  fontWeight="600"
                                  fill="#292a26"
                                >
                                  {item.label}
                                </text>
                              </g>
                            );
                          })}
                        </svg>
                      </div>
                    )}
                  </section>
                );
              })}
            </div>
            <p className="mt-4 font-sans text-xs leading-relaxed text-anthracite/70">
              {translateContent("Les cartes et indicateurs financiers officiels restent alimentés uniquement par l’API; seule cette simulation utilise la dépense de démonstration.")}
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