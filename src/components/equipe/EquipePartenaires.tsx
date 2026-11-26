import { useEffect, useState } from "react";
import { translateContent } from "../../i18n/translateContent";
import { useFadeIn } from "../../hooks/useFadeIn";
import { cn } from "../../utils/cn";
import { getPublicPartners, type PublicPartner } from "../../services/publicService";

/**
 * Section — PARTENAIRES.
 * Affiche les partenaires récupérés depuis l'API publique Laravel.
 * Aucune fausse organisation, aucun logo, aucun site web n'est inventé.
 */
export default function EquipePartenaires() {
  const { ref, visible } = useFadeIn<HTMLElement>();
  const [partners, setPartners] = useState<PublicPartner[] | null>(null);
  const [error, setError] = useState<Error | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;

    getPublicPartners()
      .then((data) => {
        if (active) setPartners(data);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err : new Error("Erreur inconnue"));
      });

    return () => {
      active = false;
    };
  }, [reloadKey]);

  const isLoading = partners === null && error === null;

  return (
    <section
      id="equipe-partenaires"
      ref={ref}
      className="rounded-[2rem] bg-creme px-6 py-10 shadow-sm sm:px-8 lg:px-10"
      aria-labelledby="equipe-partenaires-title"
    >
      <div className="mx-auto max-w-[1440px]">
        <div className="max-w-3xl">
          <p className="font-sans text-xs font-semibold uppercase tracking-[0.32em] text-vert">
            {translateContent("Soutenir la vision")}
          </p>
          <h2
            id="equipe-partenaires-title"
            className="mt-4 font-serif text-3xl font-semibold uppercase tracking-wide text-vert sm:text-4xl"
          >
            {translateContent("PARTENAIRES")}
          </h2>
          <p className="mt-4 font-sans text-sm leading-relaxed text-anthracite/80 sm:text-base">
            {translateContent("Les organisations et structures qui marchent avec nous pour porter des projets durables. ")}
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
              {translateContent("Chargement des partenaires...")}
            </p>
          )}

          {error && (
            <div className="col-span-full mt-10 flex flex-col items-center gap-4 rounded-[1.75rem] border border-dashed border-or/40 bg-creme-clair p-8 text-center">
              <p className="font-sans text-sm text-anthracite/70">
                {translateContent("Impossible de charger les partenaires pour le moment.")}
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

          {!isLoading && !error && partners!.length > 0 && (
            <>
              {partners!.map((partner) => (
                <article
                  key={partner.id}
                  className="flex h-full flex-col overflow-hidden rounded-[1.75rem] border border-or/25 bg-white shadow-sm transition-shadow duration-300 hover:shadow-md"
                >
                  <div className="flex grow flex-col p-6 md:p-7">
                    <h3 className="mt-2.5 font-serif text-lg font-semibold uppercase leading-snug tracking-wide text-vert">
                      {translateContent(partner.name)}
                    </h3>
                    <p className="mt-1.5 font-sans text-xs font-medium uppercase tracking-[0.14em] text-anthracite/70">
                      {translateContent(partner.organization)}
                    </p>
                  </div>
                </article>
              ))}
            </>
          )}

          {!isLoading && !error && partners!.length === 0 && (
            <p className="col-span-full mt-10 rounded-[1.75rem] border border-dashed border-or/40 bg-creme-clair p-8 text-center font-sans text-sm text-anthracite/70">
              {translateContent("Aucun partenaire annoncé pour le moment. ")}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
