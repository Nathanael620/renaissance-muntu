import { translateContent } from "../i18n/translateContent";
import {
  EquipeCitation,
  EquipeCTA,
  EquipeDirection,
  EquipeDomaines,
  EquipeDonateurs,
  EquipeHero,
  EquipeIntro,
  EquipeMembres,
  EquipePartenaires,
  EquipeVision,
  DonorAccessGate,
} from "../components/equipe";
import { DonorAccessProvider } from "../components/equipe/DonorAccessProvider";

/**
 * Page « Notre Équipe » — Pour la Renaissance du Muntu.
 * Page interne du site : header/footer globaux fournis par MainLayout.
 * Progression éditoriale : hero → introduction → membres → équipe dirigeante
 * → domaines d'engagement → vision collective → citation → CTA.
 */
export default function NotreEquipe() {
  return (
    <DonorAccessProvider>
      <div className="space-y-14 px-4 py-20 md:px-8 lg:px-10">
        <EquipeHero />
        <nav
          aria-label={translateContent("Navigation rapide dans Notre Équipe")}
          className="-mt-8 rounded-2xl border border-or/25 bg-white p-4 shadow-sm sm:p-5"
        >
          <p className="mb-3 font-sans text-xs font-semibold uppercase tracking-[0.2em] text-vert">
            {translateContent("Accès rapide aux sections")}
          </p>
          <ul className="flex flex-wrap gap-2">
            {[
              ["equipe-intro", "Introduction"],
              ["equipe-membres", "Les membres"],
              ["equipe-partenaires", "Partenaires"],
              ["equipe-donateurs", "Donateurs"],
              ["equipe-direction", "Équipe dirigeante"],
              ["equipe-domaines", "Domaines d’engagement"],
              ["equipe-vision", "Notre vision"],
              ["equipe-citation", "Citation"],
              ["equipe-cta", "Nous rejoindre"],
              ["equipe-acces-financier", "Transparence financière"],
            ].map(([id, label]) => (
              <li key={id}>
                <a
                  href={`#${id}`}
                  className="inline-flex min-h-10 items-center rounded-full border border-vert/20 px-4 py-2 font-sans text-xs font-semibold text-vert transition-colors hover:border-or hover:bg-creme focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-vert sm:text-sm"
                >
                  {translateContent(label)}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <EquipeIntro />
        <EquipeMembres />
        <EquipePartenaires />
        <EquipeDonateurs />
        <EquipeDirection />
        <EquipeDomaines />
        <EquipeVision />
        <EquipeCitation />
        <EquipeCTA />
        <div id="equipe-acces-financier" className="scroll-mt-28">
          <DonorAccessGate />
        </div>
      </div>
    </DonorAccessProvider>
  );
}