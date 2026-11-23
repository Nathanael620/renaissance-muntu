import { translateContent } from "../../i18n/translateContent";
import { donateurs } from "../../data/equipeData";
import { useFadeIn } from "../../hooks/useFadeIn";
import { cn } from "../../utils/cn";

/**
 * Section — DONATEURS.
 * Affiche les donateurs déclarés dans `equipeData.ts`.
 * Tant qu'aucun donateur n'est renseigné, un état vide élégant est affiché.
 * Aucun nom, montant ou statistique n'est inventé.
 */
export default function EquipeDonateurs() {
  const { ref, visible } = useFadeIn<HTMLElement>();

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
          {donateurs.map((donateur, index) => (
            <article
              key={donateur.name + index}
              className="flex h-full flex-col overflow-hidden rounded-[1.75rem] border border-or/25 bg-white shadow-sm transition-shadow duration-300 hover:shadow-md"
            >
              <div className="flex grow flex-col p-6 md:p-7">
                <h3 className="mt-2.5 font-serif text-lg font-semibold uppercase leading-snug tracking-wide text-vert">
                  {translateContent(donateur.name)}
                </h3>
                {donateur.description && (
                  <p className="mt-4 font-sans text-sm leading-relaxed text-anthracite/85">
                    {translateContent(donateur.description)}
                  </p>
                )}
              </div>
            </article>
          ))}
          {donateurs.length === 0 && (
            <p className="col-span-full mt-10 rounded-[1.75rem] border border-dashed border-or/40 bg-creme-clair p-8 text-center font-sans text-sm text-anthracite/70">
              {translateContent("Aucun donateur annoncé pour le moment. ")}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
