/**
 * publicService — appels publics aux endpoints Laravel exposés sans authentification.
 *
 * Centralise la récupération des données publiques de la page « Notre Équipe ».
 * Réutilise le client API existant (apiGet) et son gestionnaire d'erreurs ApiError.
 */

import { apiGet } from "./apiClient";

/** Donateur public exposé par l'API Laravel (dons completed uniquement). */
export type PublicDonor = {
  id: number;
  name: string;
  amount: string;
  currency: string;
  donated_at: string;
};

/** Partenaire public exposé par l'API Laravel (review_status = accepted ET is_published = true). */
export type PublicPartner = {
  id: number;
  name: string;
  organization: string;
};

function isPublicDonor(value: unknown): value is PublicDonor {
  if (!value || typeof value !== "object") return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.id === "number" &&
    typeof v.name === "string" &&
    typeof v.amount === "string" &&
    typeof v.currency === "string" &&
    typeof v.donated_at === "string"
  );
}

function isPublicPartner(value: unknown): value is PublicPartner {
  if (!value || typeof value !== "object") return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.id === "number" &&
    typeof v.name === "string" &&
    typeof v.organization === "string"
  );
}

function extractArray<T>(raw: unknown, guard: (v: unknown) => v is T): T[] {
  let candidate: unknown = raw;
  if (raw && typeof raw === "object" && !Array.isArray(raw) && "data" in raw) {
    candidate = (raw as Record<string, unknown>).data;
  }
  if (!Array.isArray(candidate)) {
    throw new Error("Réponse invalide du serveur.");
  }
  if (!candidate.every(guard)) {
    throw new Error("Réponse invalide du serveur.");
  }
  return candidate;
}

/**
 * Récupère la liste publique des donateurs depuis GET /api/donors.
 */
export async function getPublicDonors(): Promise<PublicDonor[]> {
  const raw = await apiGet<unknown>("/api/donors");
  return extractArray(raw, isPublicDonor);
}

/**
 * Récupère la liste publique des partenaires depuis GET /api/partners.
 */
export async function getPublicPartners(): Promise<PublicPartner[]> {
  const raw = await apiGet<unknown>("/api/partners");
  return extractArray(raw, isPublicPartner);
}
