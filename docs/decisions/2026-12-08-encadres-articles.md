# Encadrés des articles : Contexte / Testé / Retenu

Date : 2026-12-08 · Statut : accepté

## Contexte

La piste visuelle « Fiche technique » (AGENTS.md) prévoit trois encadrés dans les articles.
Astro 7 rend le Markdown avec Sätteri : la syntaxe d'alerte GitHub (`> [!NOTE]`) n'est pas
reconnue (testé), et ajouter un plugin demanderait de déclarer `@astrojs/markdown-satteri`
et d'écrire un plugin. Des champs de frontmatter imposeraient un placement fixe et du texte brut.

## Décision

- Un encadré s'écrit en bloc HTML dans le Markdown, avec des lignes vides autour du contenu
  pour que le Markdown intérieur soit interprété :

  ```html
  <div data-encadre="teste">Sur **Debian 12**, `nftables 1.0.6` : …</div>
  ```

- Types autorisés : `contexte`, `teste`, `retenu` (`ENCADRES`, `src/lib/taxonomie.ts`).
  `<div>` plutôt que `<aside>` : le contenu fait partie du propos, et des `<aside>` multiples
  créeraient des zones « complémentaires » sans nom pour les lecteurs d'écran.
- Le titre (« Contexte », « Testé », « Retenu ») et la couleur viennent du CSS (`prose.css`).
- `verifierEncadres()` fait échouer le build sur un type inconnu ou vide, quelle que soit
  l'écriture de l'attribut ; le code (blocs et code en ligne) est ignoré.

## Conséquences

- Aucune dépendance ni plugin. Le Markdown reste lisible sur GitHub (le bloc y est rendu).
- Écriture un peu verbeuse ; si elle gêne, un plugin Sätteri pourra convertir une syntaxe plus
  légère vers le même HTML sans toucher au CSS.
- Les tableaux ne défilent pas horizontalement (`display: block` retirerait leur rôle de tableau
  à certains lecteurs d'écran) : le texte des cellules passe à la ligne.
