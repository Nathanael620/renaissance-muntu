/**
 * Versions audio des ouvrages de la Bibliothèque du Muntu.
 *
 * Source de données indépendante des livres physiques.
 * Chaque version audio est reliée à son livre physique via `bookId`.
 *
 * Règles :
 * - Les prix ne sont jamais inventés : non renseigné => « PRIX À DÉFINIR ».
 * - Les URLs Chariow individuelles ne sont jamais inventées : non renseignée
 *   => bouton « ACHETER » désactivé (« Achat disponible prochainement »).
 */

/**
 * Version audio d'un ouvrage — entité de bibliothèque à part entière.
 * Reliée au livre physique par `bookId`.
 */
export interface AudioBook {
  /** Identifiant propre de la version audio. */
  id: string;
  /** Identifiant du livre physique auquel cette version audio correspond. */
  bookId: string;
  /** Titre de la version audio. */
  title: string;
  /** Couverture propre de la version audio — optionnelle. */
  cover?: string;
  /** Langue de l'audio. */
  language?: string;
  /** Prix en devise locale. */
  price: number;
  /** Devise du prix. */
  currency: string;
  /** Statut de disponibilité : « à venir » ou « disponible ». */
  status: "à venir" | "disponible";
  /** URL Chariow individuelle de la version audio — absente => achat désactivé. */
  shopUrl?: string;
}

/** Versions audio actuellement référencées. */
export const audioBooks: AudioBook[] = [
  {
    id: "audio-livre-001",
    bookId: "livre-001",
    title: "Le Magnificat de la pensée blanche — Version audio",
    language: "Français",
    price: 21,
    currency: "$ CAD",
    status: "à venir",
  },
  {
    id: "audio-livre-002",
    bookId: "livre-002",
    title: "The Magnificate Of White Thought — Audio version",
    language: "English",
    price: 21,
    currency: "$ CAD",
    status: "à venir",
  },
  {
    id: "audio-livre-003",
    bookId: "livre-003",
    title: "L'Africain plus Résistant que le titane — Version audio",
    language: "Français",
    price: 21,
    currency: "$ CAD",
    status: "à venir",
  },
];

/** Liste des versions audio prêtes à être affichées. */
export const audioBooksList = audioBooks;
