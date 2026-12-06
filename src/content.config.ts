// Collections de contenu : articles et ateliers.
// Doc : https://docs.astro.build/en/guides/content-collections/
import { defineCollection, reference } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";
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
  schema: z
    .object({
      titre: z.string().trim().min(1),
      // Affiché dans les listes et en <meta name="description"> : au-delà de ~160 caractères,
      // les moteurs de recherche le tronquent.
      description: z.string().trim().min(1).max(160),
      theme: z.enum(THEMES),
      type: z.enum(TYPES),
      // YAML `2026-12-06` → Date. coerce accepte aussi une chaîne ISO.
      publie: z.coerce.date(),
      misAJour: z.coerce.date().optional(),
      draft: z.boolean().default(false),
      // Normalisés en minuscules : « WireGuard » et « wireguard » = un seul tag.
      tags: z
        .array(
          z
            .string()
            .trim()
            .min(1)
            .transform((t) => t.toLowerCase()),
        )
        .default([]),
      // id d'un fichier de src/content/ateliers/. Attention : un id inexistant est seulement
      // journalisé ([ERROR] Invalid content reference), le build réussit quand même (testé,
      // Astro 7.4.14). Les pages devront résoudre la référence avec getEntry() et lever une
      // erreur si elle renvoie undefined.
      atelier: reference("ateliers").optional(),
      homelab: z.boolean().default(false),
    })
    .refine((a) => !a.misAJour || a.misAJour >= a.publie, {
      error: "misAJour ne peut pas précéder publie",
      path: ["misAJour"],
    }),
});

export const collections = { articles, ateliers };
