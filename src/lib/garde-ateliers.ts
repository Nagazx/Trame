// Garde-fou des sources d'ateliers (src/ateliers/**), appelé au build par
// src/pages/ateliers/[id].astro. Les styles de tous les ateliers, brouillons compris, sont
// regroupés dans la feuille de cette page : un style global modifierait toutes les pages
// d'ateliers. Les composants ne doivent pas non plus produire d'attribut style (bloqué par la
// CSP) ni insérer de HTML brut.
// Pur (aucun accès au DOM ni au disque) : testable avec Node.

/** Motifs interdits dans les composants et modules (.astro, .ts, .tsx). */
const INTERDITS_CODE: readonly [RegExp, string][] = [
  [/is:(?:global|inline)/, "is:global / is:inline"],
  [/:global\b/, ":global"],
  [/(?<!\.module)\.css["'?]/, "import d'un .css non module"],
  [/dangerouslySetInnerHTML|set:html/, "insertion de HTML brut"],
  // Attribut ou prop style, sous toutes ses formes (style="…", style={…}, { style: … }),
  // et setAttribute("style", …). Le lookbehind écarte list-style, font-style, etc.
  [/(?<![-\w])style\s*[=:]/, "attribut ou prop style"],
  [/setAttribute\(\s*["']style["']/, 'setAttribute("style")'],
];

/** Motifs interdits dans un CSS Module. */
const INTERDITS_CSS: readonly [RegExp, string][] = [
  [/:global\b/, ":global"],
  [/@import\b/, "@import"],
  [/@font-face\b/, "@font-face"],
];

/** Étapes d'un @keyframes (from, to, 50 %) : pas des sélecteurs. */
const ETAPE_KEYFRAMES =
  /^(?:from|to|\d+(?:\.\d+)?%)(?:\s*,\s*(?:from|to|\d+(?:\.\d+)?%))*$/;

/**
 * Sélecteurs d'un CSS Module qui ne contiennent aucune classe : CSS Modules ne renomme que
 * les classes, donc `h2`, `:root`, `[data-x]` ou `body .x`… `h2` resteraient globaux.
 * Chaque sélecteur (séparé par des virgules) doit contenir au moins une classe.
 */
export function selecteursSansClasse(css: string): string[] {
  const sansCommentaires = css.replace(/\/\*[\s\S]*?\*\//g, "");
  const fautifs: string[] = [];
  for (const [, prelude] of sansCommentaires.matchAll(/([^{};]+)\{/g)) {
    const bloc = prelude.trim();
    if (bloc.startsWith("@") || ETAPE_KEYFRAMES.test(bloc)) continue;
    for (const selecteur of bloc.split(",")) {
      const propre = selecteur.trim();
      if (!/\.[A-Za-z_-]/.test(propre)) fautifs.push(propre);
    }
  }
  return fautifs;
}

/** Raison du refus d'une source d'atelier, ou null si elle est acceptée. */
export function raisonDuRefus(chemin: string, source: string): string | null {
  if (chemin.endsWith(".css")) {
    if (!chemin.endsWith(".module.css")) return "fichier .css non module";
    const motif = INTERDITS_CSS.find(([regle]) => regle.test(source));
    if (motif) return motif[1];
    const fautifs = selecteursSansClasse(source);
    return fautifs.length > 0
      ? `sélecteur sans classe (global) : ${fautifs.join(" | ")}`
      : null;
  }
  const motif = INTERDITS_CODE.find(([regle]) => regle.test(source));
  return motif ? motif[1] : null;
}
