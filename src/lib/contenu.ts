// Accès au contenu publié : seul point d'entrée des pages vers les collections, pour que la
// règle « brouillon » soit appliquée partout de la même façon.
import { getCollection, type CollectionEntry } from "astro:content";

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

/** Temps de lecture estimé, en minutes (≈ 200 mots/min), au moins 1. */
export function minutesDeLecture(corps: string | undefined): number {
  const mots = corps?.trim().split(/\s+/).filter(Boolean).length ?? 0;
  return Math.max(1, Math.round(mots / 200));
}

export interface Rubrique {
  id: "articles" | "ateliers";
  href: string;
  label: string;
  description: string;
  appel: string;
}

const RUBRIQUES: readonly Rubrique[] = [
  {
    id: "articles",
    href: "/articles",
    label: "Articles",
    description:
      "Présentation de protocoles et vulgarisation : du principe au détail des en-têtes.",
    appel: "Parcourir",
  },
  {
    id: "ateliers",
    href: "/ateliers",
    label: "Ateliers",
    description:
      "Pages interactives : chaque échange s'anime, et vous modifiez les valeurs d'exemple.",
    appel: "Expérimenter",
  },
];

/**
 * Rubriques à afficher (navigation, accueil) : uniquement celles qui ont au moins un élément
 * visible (AGENTS.md, « pas de rubrique vide »). Homelab : prévu, non routé, donc absent.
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
  return RUBRIQUES.filter((r) => nombre[r.id] > 0);
}
