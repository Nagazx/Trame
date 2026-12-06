// Valeurs autorisées pour le classement du contenu (AGENTS.md, section Contenu).
// Module séparé de content.config.ts pour que pages et composants l'importent sans
// charger la configuration des collections.

export const THEMES = ["reseau", "cyber", "infra", "gouvernance"] as const;
export type Theme = (typeof THEMES)[number];

export const TYPES = ["article", "note", "simulation"] as const;
export type TypeContenu = (typeof TYPES)[number];

/** Libellés affichés (étiquettes, filtres). */
export const LIBELLES_THEMES: Record<Theme, string> = {
  reseau: "Réseau",
  cyber: "Cyber",
  infra: "Infra",
  gouvernance: "Gouvernance",
};
