import { translateContent } from "../../i18n/translateContent";
import type { AudioBook } from "../../data/audioBooksData";

/**
 * Carte d'une version audio de la Bibliothèque du Muntu.
 *
 * Entité de bibliothèque à part entière, reliée à un livre physique via `bookId`.
 *
 * - Couverture affichée : la couverture du livre physique correspondant (résolue
 *   depuis `libraryData` via `bookId`) ou, à défaut, la couverture propre de
 *   l'audio si renseignée.
 * - Cadre « Couverture audio à venir » seulement si aucune couverture n'est
 *   disponible.
 * - Prix affiché (21 $ par défaut tant que non renseigné).
 * - Statut affiché (« À venir » par défaut).
 * - Bouton « Acheter » désactivé tant qu'aucun `shopUrl` n'est renseigné :
 *   aucun lien fictif, aucun achat possible pour le moment.
 */
export default function AudioBookCard({
  audio,
  cover,
  bookTitle,
}: {
  audio: AudioBook;
  /** Couverture résolue depuis le livre physique correspondant (optionnel). */
  cover?: string;
  /** Titre du livre physique correspondant (optionnel, affiché si fourni). */
  bookTitle?: string;
}) {
  const resolvedCover = cover ?? audio.cover;
  const priceLabel =
    audio.price != null
      ? `${audio.price.toLocaleString("fr-FR")} ${audio.currency ?? ""}`.trim()
      : null;

  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-[1.75rem] border border-or/25 bg-white shadow-sm transition-[transform,box-shadow,border-color] duration-300 hover:-translate-y-1 hover:border-or/50 hover:shadow-[0_20px_40px_-16px_rgba(13,40,24,0.35)]">
      {/* Filet or supérieur */}
      <div className="h-1.5 w-full bg-gradient-to-r from-or-fonce via-or to-or-fonce" aria-hidden />

      {/* Couverture audio (ou cadre temporaire si aucune couverture fournie) */}
      <div className="px-5 pt-5">
        <div className="relative flex aspect-[3/4] items-center justify-center overflow-hidden rounded-xl border border-or/30 bg-gradient-to-br from-vert-fonce via-vert to-vert-profond p-3 shadow-md">
          {resolvedCover ? (
            <img
              src={resolvedCover}
              alt={translateContent(`Couverture de la version audio « ${audio.title} »`)}
              className="relative h-full w-full object-contain transition-transform duration-500 group-hover:scale-[1.02] drop-shadow-[0_16px_24px_rgba(0,0,0,0.45)]"
              loading="lazy"
            />
          ) : (
            <div className="h-full w-full flex flex-col items-center justify-center text-center p-6">
              <span className="mb-2 font-serif text-2xl font-bold text-or-fonce">
                AUDIO
              </span>
              <p className="font-sans text-xs font-medium uppercase tracking-[0.14em] text-anthracite/60">
                {translateContent("Couverture audio à venir")}
              </p>
            </div>
          )}

          {audio.language ? (
            <span className="absolute right-2 top-2 rounded-full border border-or/30 bg-creme/95 px-2.5 py-0.5 font-sans text-[10px] font-bold uppercase tracking-[0.14em] text-vert shadow-sm">
              {translateContent(audio.language)}
            </span>
          ) : null}
        </div>
      </div>

      {/* Corps de la carte */}
      <div className="flex flex-1 flex-col items-center px-6 pb-6 pt-5 text-center">
        <span className="font-sans text-[9px] font-bold uppercase tracking-[0.22em] text-or-fonce">
          {translateContent("Bibliothèque du Muntu ")}
        </span>

        <h3 className="mt-2 font-serif text-xl font-bold uppercase leading-snug text-vert md:text-[22px]">
          {translateContent(audio.title)}
        </h3>

        <div className="mt-2.5 h-px w-12 bg-or/50" aria-hidden />

        <p className="mt-3 font-sans text-xs text-anthracite/85">
          <span className="font-semibold text-vert">{translateContent("Version audio de&nbsp;: ")}</span>
          {bookTitle ?? audio.bookId}
        </p>

        {/* Prix */}
        <div className="mt-auto w-full pt-5">
          {priceLabel ? (
            <p className="inline-flex items-center rounded-full border border-or/30 bg-or/5 px-4 py-1.5 font-serif text-xl font-bold text-or-fonce">
              {priceLabel}
            </p>
          ) : (
            <p className="inline-flex items-center rounded-full border border-or-fonce/40 bg-or/10 px-4 py-1.5 font-sans text-[11px] font-bold uppercase tracking-[0.14em] text-or-fonce">
              {translateContent("Prix à définir ")}
            </p>
          )}
        </div>

        {/* Statut */}
        <p className="mt-1 inline-flex items-center rounded-full border border-or-fonce/40 bg-or/10 px-4 py-1.5 font-sans text-[11px] font-bold uppercase tracking-[0.14em] text-or-fonce">
          {translateContent(audio.status)}
        </p>

        {/* Actions : Acheter (Chariow) — désactivé tant qu'aucun shopUrl */}
        <div className="mt-5 w-full">
          <button
            type="button"
            disabled
            aria-disabled="true"
            title={translateContent(
              "Version audio à venir — achat indisponible pour le moment",
            )}
            className="btn-or inline-flex cursor-not-allowed items-center justify-center gap-1.5 rounded-full px-4 py-2.5 font-sans text-xs font-semibold uppercase tracking-wide opacity-60 shadow-md w-full"
          >
            {translateContent("Acheter ")}
          </button>
          <p className="mt-2 text-center font-sans text-[10px] font-medium uppercase tracking-wide text-anthracite/60">
            {translateContent("Version audio disponible prochainement")}
          </p>
        </div>
      </div>
    </article>
  );
}
