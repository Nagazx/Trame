// Accès au contenu publié : seul point d'entrée des pages vers les collections, pour que la
// règle « brouillon » soit appliquée partout de la même façon.
import { getCollection, getEntry, type CollectionEntry } from "astro:content";
import { ENCADRES } from "./taxonomie";

/** Un brouillon n'est visible qu'en `astro dev`, jamais dans le build de production. */
const estVisible = ({ data }: { data: { draft: boolean } }): boolean =>
  import.meta.env.DEV || !data.draft;

/** Articles visibles, du plus récent au plus ancien (date de publication). */
export async function articlesPublies(): Promise<
  CollectionEntry<"articles">[]
> {
  const articles = await getCollection("articles", estVisible);
  return articles.sort(
    (a, b) => b.data.publie.getTime() - a.data.publie.getTime(),
  );
}

/** Ateliers visibles, par nom. */
export async function ateliersPublies(): Promise<
  CollectionEntry<"ateliers">[]
> {
  const ateliers = await getCollection("ateliers", estVisible);
  return ateliers.sort((a, b) => a.data.nom.localeCompare(b.data.nom, "fr"));
}

/** Articles visibles qui renvoient vers cet atelier (lien inverse du champ `atelier`). */
export async function articlesAssocies(
  atelier: CollectionEntry<"ateliers">,
): Promise<CollectionEntry<"articles">[]> {
  const articles = await articlesPublies();
  return articles.filter((a) => a.data.atelier?.id === atelier.id);
}

/** Temps de lecture estimé, en minutes (≈ 200 mots/min), au moins 1. */
export function minutesDeLecture(corps: string | undefined): number {
  const mots = corps?.trim().split(/\s+/).filter(Boolean).length ?? 0;
  return Math.max(1, Math.round(mots / 200));
}

export interface Rubrique {
  id: "articles" | "ateliers";
  href: string;
  /** Pages (relatives à src/pages/) qui doivent exister pour que la rubrique s'affiche. */
  pages: readonly string[];
  label: string;
  description: string;
  appel: string;
}

const RUBRIQUES: readonly Rubrique[] = [
  {
    id: "articles",
    href: "/articles",
    pages: ["articles/index.astro", "articles/[id].astro"],
    label: "Articles",
    description:
      "Présentation de protocoles et vulgarisation : du principe au détail des en-têtes.",
    appel: "Parcourir",
  },
  {
    id: "ateliers",
    href: "/ateliers",
    pages: ["ateliers/index.astro", "ateliers/[id].astro"],
    label: "Ateliers",
    description:
      "Pages interactives : chaque échange s'anime, et vous modifiez les valeurs d'exemple.",
    appel: "Expérimenter",
  },
];

// Pages présentes dans src/pages/ (clés seulement : rien n'est importé).
const PAGES = new Set(
  Object.keys(import.meta.glob("../pages/**/*.astro")).map((p) =>
    p.replace("../pages/", ""),
  ),
);

/** Vrai si toutes les pages de la rubrique existent (sinon, aucun lien vers elle). */
export function rubriqueRoutee(id: Rubrique["id"]): boolean {
  const rubrique = RUBRIQUES.find((r) => r.id === id);
  return rubrique?.pages.every((p) => PAGES.has(p)) ?? false;
}

/**
 * Rubriques à afficher (navigation, accueil) : uniquement celles qui ont au moins un élément
 * visible (AGENTS.md, « pas de rubrique vide ») ET dont les pages existent, pour ne jamais
 * produire de lien mort. Homelab : prévu, non routé, donc absent.
 */
export async function rubriquesVisibles(): Promise<Rubrique[]> {
  const [articles, ateliers] = await Promise.all([
    articlesPublies(),
    ateliersPublies(),
  ]);
  const nombre: Record<Rubrique["id"], number> = {
    articles: articles.length,
    ateliers: ateliers.length,
  };
  return RUBRIQUES.filter((r) => nombre[r.id] > 0 && rubriqueRoutee(r.id));
}

/**
 * Atelier associé à un article, ou undefined s'il n'en a pas. Lève une erreur (build en échec)
 * si la référence est cassée, ou si un article visible pointe vers un atelier qui ne l'est pas :
 * Astro ne fait que journaliser une référence invalide (docs/decisions/…-schema-contenu.md).
 */
export async function atelierAssocie(
  article: CollectionEntry<"articles">,
): Promise<CollectionEntry<"ateliers"> | undefined> {
  const ref = article.data.atelier;
  if (!ref) return undefined;
  const atelier = await getEntry(ref);
  // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition -- le type de getEntry(référence) exclut undefined, mais une référence invalide renvoie undefined à l'exécution (testé, Astro 7.4.14).
  if (!atelier) {
    throw new Error(
      `Article « ${article.id} » : atelier « ${ref.id} » introuvable.`,
    );
  }
  if (estVisible(article) && !estVisible(atelier)) {
    throw new Error(
      `Article « ${article.id} » publié, mais atelier « ${ref.id} » en brouillon.`,
    );
  }
  return atelier;
}

/**
 * Fait échouer le build si le corps d'un article ou d'un atelier (introduction) utilise un
 * encadré inconnu (ex. data-encadre="tests" au lieu de "teste") : sinon il s'afficherait sans
 * style ni titre.
 */
export function verifierEncadres(
  entree: CollectionEntry<"articles"> | CollectionEntry<"ateliers">,
): void {
  const autorises: readonly string[] = ENCADRES;
  // Le code (blocs ``` ou ~~~, code en ligne) peut montrer la syntaxe sans l'utiliser : ignoré.
  const texte = (entree.body ?? "")
    .replace(/^(```|~~~)[^\n]*\n[\s\S]*?^\1[^\n]*$/gm, "")
    .replace(/`[^`\n]*`/g, "");
  // Toutes les écritures de l'attribut : "x", 'x', x, ou attribut nu (valeur vide).
  const attribut =
    /data-encadre(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
  for (const correspondance of texte.matchAll(attribut)) {
    // TypeScript type les groupes en string, mais un groupe non capturé vaut undefined.
    const groupes: (string | undefined)[] = correspondance.slice(1);
    const type = groupes.find((g) => g !== undefined) ?? "";
    if (!autorises.includes(type)) {
      throw new Error(
        `${entree.collection}/${entree.id} : encadré « ${type} » inconnu (attendus : ${ENCADRES.join(", ")}).`,
      );
    }
  }
}

/** Date lisible en français. Les dates YAML sont à minuit UTC : formater en UTC. */
export function formaterDate(date: Date): string {
  return date.toLocaleDateString("fr-FR", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}
