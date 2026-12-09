// Applique le garde-fou (src/lib/garde-ateliers.ts) à toutes les sources d'ateliers,
// brouillons compris. Lève une erreur au premier fichier refusé : le build échoue.
//
// Appelée par deux pages :
// - src/pages/ateliers/index.astro, toujours générée (même vide) : le contrôle tourne même
//   quand tous les ateliers sont en brouillon et qu'aucune page d'atelier n'est générée ;
// - src/pages/ateliers/[id].astro, dont la feuille de style regroupe celles de tous les
//   ateliers.
// Si un jour /ateliers n'est plus générée quand elle est vide, déplacer l'appel vers une
// page toujours générée.
import { raisonDuRefus } from "./garde-ateliers";

const SOURCES = import.meta.glob<string>(
  "../ateliers/**/*.{astro,ts,tsx,css}",
  { query: "?raw", import: "default", eager: true },
);

export function verifierSourcesAteliers(): void {
  for (const [chemin, source] of Object.entries(SOURCES)) {
    const raison = raisonDuRefus(chemin, source);
    if (raison !== null) {
      throw new Error(
        `${chemin} : ${raison}, interdit dans un atelier (src/lib/garde-ateliers.ts).`,
      );
    }
  }
}
