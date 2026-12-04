import { useEffect, useState } from "react";
import { translateContent } from "../../i18n/translateContent";
import { useFadeIn } from "../../hooks/useFadeIn";
import { cn } from "../../utils/cn";
import { getPublicDonors, type PublicDonor } from "../../services/publicService";
import { useDonorAccess } from "./donorAccessContext";

/**
 * Section — DONATEURS.
 * Affiche les donateurs récupérés depuis l'API publique Laravel (dons completed uniquement).
 * Aucun nom, montant ou statistique n'est inventé.
 */
export default function EquipeDonateurs() {
  const { ref, visible } = useFadeIn<HTMLElement>();
  const { state: accessState } = useDonorAccess();
  const [donors, setDonors] = useState<PublicDonor[] | null>(null);
  const [error, setError] = useState<Error | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (accessState !== "authorized") return;
    let active = true;

    getPublicDonors()
      .then((data) => {
        if (active) setDonors(data);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err : new Error("Erreur inconnue"));
      });

    return () => {
      active = false;
    };
  }, [accessState, reloadKey]);

  const isLoading =
    accessState === "checking" ||
    (accessState === "authorized" && donors === null && error === null);

  return (
    <section
      id="equipe-donateurs"
      ref={ref}
      className="rounded-[2rem] bg-creme-clair px-6 py-10 shadow-sm sm:px-8 lg:px-10"
      aria-labelledby="equipe-donateurs-title"
    >
      <div className="mx-auto max-w-[1440px]">
        <div className="max-w-3xl">
          <p className="font-sans text-xs font-semibold uppercase tracking-[0.32em] text-vert">
            {translateContent("Soutenir la vision")}
          </p>
          <h2
            id="equipe-donateurs-title"
            className="mt-4 font-serif text-3xl font-semibold uppercase tracking-wide text-vert sm:text-4xl"
          >
            {translateContent("DONATEURS")}
          </h2>
          <p className="mt-4 font-sans text-sm leading-relaxed text-anthracite/80 sm:text-base">
            {translateContent("Les personnes et structures qui soutiennent financièrement le mouvement. ")}
          </p>
        </div>

        <div
          className={cn(
            "mt-10 grid gap-6 sm:grid-cols-2 xl:grid-cols-4",
            visible && "animate-fade-in-delay-1",
          )}
        >
          {isLoading && (
            <p className="col-span-full mt-10 rounded-[1.75rem] border border-dashed border-or/40 bg-creme-clair p-8 text-center font-sans text-sm text-anthracite/70">
              {translateContent("Vérification de l’accès aux contributions…")}
            </p>
          )}

          {accessState === "denied" && (
            <p className="col-span-full rounded-[1.75rem] border border-or/25 bg-white p-6 text-sm leading-relaxed text-anthracite/80">
              {translateContent(
                "La liste des contributions est réservée aux donateurs dont l’accès a été confirmé.",
              )}{" "}
              <a
                href="/donateur/acces"
                className="font-semibold text-vert underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-vert"
              >
                {translateContent("Demander un lien d’accès")}
              </a>
            </p>
          )}

          {accessState === "error" && (
            <p role="alert" className="col-span-full rounded-[1.75rem] border border-or/25 bg-white p-6 text-sm leading-relaxed text-anthracite/80">
              {translateContent(
                "La liste des contributions n’a pas été chargée, car l’accès n’a pas pu être vérifié.",
              )}
            </p>
          )}

          {error && (
            <div className="col-span-full mt-10 flex flex-col items-center gap-4 rounded-[1.75rem] border border-dashed border-or/40 bg-creme-clair p-8 text-center">
              <p className="font-sans text-sm text-anthracite/70">
                {translateContent("Impossible de charger les donateurs pour le moment.")}
              </p>
              <button
                type="button"
                onClick={() => setReloadKey((k) => k + 1)}
                className="rounded-full border border-or/40 bg-white px-5 py-2 font-sans text-sm text-vert transition hover:shadow-md"
              >
                {translateContent("Réessayer")}
              </button>
            </div>
          )}

          {accessState === "authorized" && !isLoading && !error && donors!.length > 0 && (
            <>
              {donors!.map((donor) => (
                <article
                  key={donor.id}
                  className="flex h-full flex-col overflow-hidden rounded-[1.75rem] border border-or/25 bg-white shadow-sm transition-shadow duration-300 hover:shadow-md"
                >
                  <div className="flex grow flex-col p-6 md:p-7">
                    <h3 className="mt-2.5 font-serif text-lg font-semibold uppercase leading-snug tracking-wide text-vert">
                      {translateContent(donor.name)}
                    </h3>
                    <p className="mt-4 font-sans text-sm leading-relaxed text-anthracite/85">
                      {formatAmount(donor.amount, donor.currency)}
                    </p>
                    <p className="mt-2 font-sans text-xs text-anthracite/60">
                      {formatDate(donor.donated_at)}
                    </p>
                  </div>
                </article>
              ))}
            </>
          )}

          {accessState === "authorized" && !isLoading && !error && donors!.length === 0 && (
            <p className="col-span-full mt-10 rounded-[1.75rem] border border-dashed border-or/40 bg-creme-clair p-8 text-center font-sans text-sm text-anthracite/70">
              {translateContent("Aucun donateur annoncé pour le moment. ")}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}

/**
 * Formate un montant avec sa devise.
 * Retourne un affichage de secours propre si la valeur est invalide.
 */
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

/**
 * Formate une date ISO 8601 en affichage lisible (français par défaut).
 * Retourne une chaîne vide si la date est invalide.
 */
function formatDate(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return "";

  return new Intl.DateTimeFormat("fr-CA", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}
