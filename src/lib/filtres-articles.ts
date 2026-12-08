// Filtres de la liste des articles, en amélioration progressive : sans JS, la page liste tous
// les articles et les filtres restent masqués (attribut hidden). Ce module est importé à la
// fois au build (normaliser, libelleCompteur) et dans le navigateur (initialiserFiltres) :
// aucun accès au DOM hors des fonctions.
//
// Contrat avec src/components/ListeArticles.astro et ses enfants :
//   [data-liste-articles]  racine
//   [data-filtres]         zone des filtres (hidden), contient le <form>
//   [data-compteur]        « N articles », annoncé (aria-live)
//   [data-vide]            message « aucun article » (hidden)
//   [data-carte]           une carte, avec data-theme, data-type, data-atelier, data-texte

/** Critères d'une carte, lus dans ses attributs data-*. */
export interface CriteresCarte {
  theme: string;
  type: string;
  atelier: boolean;
  /** Titre, résumé et tags, déjà passés par normaliser(). */
  texte: string;
}

/** État du formulaire. Chaîne vide = pas de filtre sur ce critère. */
export interface Filtres {
  theme: string;
  type: string;
  atelier: boolean;
  /** Déjà passée par normaliser(). */
  recherche: string;
}

/**
 * Minuscules, sans accents, espaces réduits : « Réseau  IPv6 » → « reseau ipv6 ».
 * Ligatures et apostrophe typographique ramenées à ce qui se tape au clavier :
 * « Au cœur de l’en-tête » → « au coeur de l'en-tete ».
 */
export function normaliser(texte: string): string {
  return texte
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/œ/g, "oe")
    .replace(/æ/g, "ae")
    .replace(/[’‘]/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

/** Vrai si la carte satisfait tous les critères (ET). Chaque mot cherché doit apparaître. */
export function correspond(carte: CriteresCarte, filtres: Filtres): boolean {
  if (filtres.theme !== "" && carte.theme !== filtres.theme) return false;
  if (filtres.type !== "" && carte.type !== filtres.type) return false;
  if (filtres.atelier && !carte.atelier) return false;
  const mots = filtres.recherche.split(" ").filter((mot) => mot !== "");
  return mots.every((mot) => carte.texte.includes(mot));
}

/** « 0 article », « 1 article », « 3 articles ». */
export function libelleCompteur(nombre: number): string {
  return `${String(nombre)} article${nombre > 1 ? "s" : ""}`;
}

function lireCriteres(carte: HTMLElement): CriteresCarte {
  const { theme = "", type = "", atelier, texte = "" } = carte.dataset;
  return { theme, type, atelier: atelier === "oui", texte };
}

function lireFiltres(formulaire: HTMLFormElement): Filtres {
  const donnees = new FormData(formulaire);
  // FormData renvoie string | File | null : seules les chaînes nous concernent.
  const valeur = (nom: string): string => {
    const brute = donnees.get(nom);
    return typeof brute === "string" ? brute : "";
  };
  return {
    theme: valeur("theme"),
    type: valeur("type"),
    atelier: valeur("atelier") === "oui",
    recherche: normaliser(valeur("recherche")),
  };
}

function brancher(racine: HTMLElement): void {
  const zone = racine.querySelector<HTMLElement>("[data-filtres]");
  const formulaire = zone?.querySelector("form");
  const compteur = racine.querySelector<HTMLElement>("[data-compteur]");
  const vide = racine.querySelector<HTMLElement>("[data-vide]");
  // Pas de filtres rendus (trop peu d'articles) : la liste reste telle quelle.
  if (!zone || !formulaire || !compteur || !vide) return;

  const cartes = [...racine.querySelectorAll<HTMLElement>("[data-carte]")].map(
    (element) => ({ element, criteres: lireCriteres(element) }),
  );

  const appliquer = (): void => {
    const filtres = lireFiltres(formulaire);
    let visibles = 0;
    for (const { element, criteres } of cartes) {
      const garde = correspond(criteres, filtres);
      element.hidden = !garde;
      if (garde) visibles += 1;
    }
    // N'écrire que si le texte change : chaque écriture est annoncée (aria-live).
    const libelle = libelleCompteur(visibles);
    if (compteur.textContent !== libelle) compteur.textContent = libelle;
    vide.hidden = visibles > 0;
  };

  formulaire.addEventListener("input", appliquer);
  // Entrée dans le champ de recherche : pas d'envoi, le filtrage est déjà fait.
  formulaire.addEventListener("submit", (evenement) => {
    evenement.preventDefault();
  });
  zone.hidden = false;
  // Le navigateur peut restaurer les valeurs du formulaire (retour arrière) : appliquer.
  appliquer();
}

/** Active les filtres de chaque liste d'articles présente dans la page. */
export function initialiserFiltres(): void {
  for (const racine of document.querySelectorAll<HTMLElement>(
    "[data-liste-articles]",
  )) {
    brancher(racine);
  }
}
