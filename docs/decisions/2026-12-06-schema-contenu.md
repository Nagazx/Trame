# Schéma du contenu : articles et ateliers

Date : 2026-12-06 · Statut : accepté

## Contexte

`AGENTS.md` fixe les thèmes (`reseau`, `cyber`, `infra`, `gouvernance`), les types (`article`,
`note`, `simulation`) et des champs optionnels `atelier` et `homelab`, sans les définir.
Un atelier doit être accessible directement et depuis l'article qui le présente.

## Décision

- Deux collections Astro (`src/content.config.ts`), chargées avec `glob()` :
  `articles` et `ateliers` (`src/content/<collection>/*.md`).
- **Ateliers = collection à part**, avec leur propre page `/ateliers/<id>`. Un article y renvoie
  via `atelier: <id>`, typé par `reference("ateliers")`. Un id inexistant n'est **que journalisé**
  par Astro, sans faire échouer le build (testé avec Astro 7.4.14) : voir Conséquences.
  Le lien inverse (atelier → articles) se calcule en filtrant les articles.
- Champs d'un article : `titre`, `description` (résumé, 160 caractères max), `theme` (un seul),
  `type`, `publie`, `misAJour` (optionnel), `draft`, `tags` (optionnels), `atelier` (optionnel),
  `homelab`.
- `homelab` : booléen prévu, sans route ni contenu (AGENTS.md).
- Pas de champ imposant un angle sécurité : choix éditorial libre.
- Thèmes et types dans `src/lib/taxonomie.ts`, partagés par le schéma et les futures pages.

## Conséquences

- Un tag ou un champ ajouté plus tard doit rester optionnel (ou avoir une valeur par défaut)
  pour ne pas casser les articles existants.
- Les pages d'articles (étape suivante) doivent résoudre `atelier` avec `getEntry()` et lever une
  erreur si le résultat est `undefined`, sinon un lien cassé partirait en production
  ([doc `getEntry()`](https://docs.astro.build/en/reference/modules/astro-content/#getentry)).
- Elles doivent aussi refuser un atelier en `draft` lié depuis un article publié : `getEntry()`
  le renvoie, mais sa page n'est pas générée (lien mort).
- Dates : `publie` et `misAJour` sont des `Date` YAML à minuit UTC, à formater avec
  `timeZone: "UTC"`. Une date vide ou entre guillemets est refusée au build.
- Fichiers à plat (`*.md`) : l'id d'une entrée est son nom de fichier, sans « / ».
- Les entrées d'exemple sont en `draft: true` avec la mention « brouillon » ; les pages devront
  filtrer `draft` à la génération.
