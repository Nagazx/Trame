// Collections de contenu : articles et ateliers.
// Doc : https://docs.astro.build/en/guides/content-collections/
// TODO(human) : supprimer les deux eslint-disable ci-dessous une fois le schéma articles écrit.
// eslint-disable-next-line @typescript-eslint/no-unused-vars -- `reference` servira au schéma articles
import { defineCollection, reference } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";
// eslint-disable-next-line @typescript-eslint/no-unused-vars -- `TYPES` servira au schéma articles
import { THEMES, TYPES } from "./lib/taxonomie";

// Un atelier = une page interactive accessible directement (/ateliers/<id>).
// L'id est le nom du fichier : src/content/ateliers/chiffrement-aes.md → "chiffrement-aes".
// Le texte Markdown sert d'introduction ; le composant interactif viendra avec l'étape ateliers.
const ateliers = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./src/content/ateliers" }),
  schema: z.object({
    nom: z.string().min(1),
    description: z.string().min(1),
    theme: z.enum(THEMES),
    draft: z.boolean().default(false),
  }),
});

const articles = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./src/content/articles" }),
  // TODO(human) : écrire le schéma d'un article. Champs attendus :
  //
  //   titre        texte non vide
  //   description  résumé (listes + <meta name="description">), non vide, 160 caractères max
  //   theme        un seul thème parmi THEMES
  //   type         parmi TYPES
  //   publie       date de publication
  //   misAJour     date de mise à jour, optionnelle
  //   draft        booléen, faux par défaut
  //   tags         liste de textes, optionnelle (liste vide par défaut)
  //   atelier      lien optionnel vers une entrée de la collection `ateliers`
  //   homelab      booléen, faux par défaut
  //
  // Indices :
  //   - le frontmatter YAML donne des chaînes pour les dates : z.coerce.date() les convertit ;
  //   - `reference("ateliers")` valide l'id et le type (déjà importé) ;
  //   - bonus : refuser un `misAJour` antérieur à `publie` avec .refine() sur l'objet entier,
  //     en donnant `path: ["misAJour"]` pour que l'erreur pointe le bon champ ;
  //   - bonus : normaliser les tags en minuscules avec .transform().
  // Vérifier ensuite : npm run check && npm run build (l'exemple doit passer), puis
  // casser volontairement l'exemple (theme: "foo", atelier: "inexistant") : le build doit échouer.
  schema: z.object({}),
});

export const collections = { articles, ateliers };
