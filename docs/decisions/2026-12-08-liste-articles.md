# Liste des articles : filtres en JavaScript, en amélioration progressive

Date : 2026-12-08 · Statut : accepté

## Contexte

La maquette de `/articles` prévoit une recherche, des filtres combinés et un compteur mis à
jour en direct. AGENTS.md limitait le JavaScript aux ateliers, mais cette règle visait la
page d'un article, pas la page qui sert à en choisir un. Sans JS, les seules options étaient
une page statique par thème (un seul critère à la fois) ou des filtres en CSS (`:has()` sur
des boutons radio), dont le compteur n'est pas annoncé aux lecteurs d'écran.

## Décision

- AGENTS.md autorise le JavaScript **en amélioration progressive sur les pages de
  navigation**. La page d'un article reste sans JS.
- Sans JS, `/articles` liste tous les articles avec un compteur fixe. Les filtres sont
  masqués par l'attribut `hidden`, que le script retire : pas de contrôle inutilisable.
- Filtres en ET : recherche (titre, résumé, tags, sans accents ni casse, chaque mot doit
  apparaître), thème, type, « avec atelier ». Un groupe n'apparaît que s'il offre au moins
  deux valeurs, et seules les valeurs présentes sont proposées.
- Contrôles natifs (boutons radio, case à cocher, champ de recherche) plutôt que des boutons
  `aria-pressed` : le clavier (flèches dans un groupe) et les lecteurs d'écran fonctionnent
  sans ARIA ajouté.
- Logique dans `src/lib/filtres-articles.ts` (lint avec types). Le texte cherché est
  normalisé au build par la même fonction que la saisie. Le script ne fait que basculer
  `hidden` et écrire le compteur via `textContent` : aucune insertion de HTML.

## Conséquences

- Premier script du site, environ 1,2 Ko. Astro l'insère dans la page et ajoute son hash
  à la CSP générée (vérifié dans le build). C'est le cas prévu par
  `2026-12-06-outillage-et-csp.md` : seul un script inline _arbitraire_ est exclu, pas un
  script généré par Astro et couvert par un hash, comme les `<style>` des polices.
  `public/_headers` est inchangé.
- Toute la carte est cliquable (pseudo-élément du lien de titre) : le texte du résumé ne
  se sélectionne pas à la souris. Compromis accepté, la page de l'article contient le même
  texte.
- Les filtres ne sont pas reflétés dans l'URL : un lien partagé ouvre la liste complète.
  À ajouter si le besoin apparaît (`URLSearchParams`, sans dépendance).
- La recherche ne porte que sur les métadonnées, pas sur le corps des articles. Une
  recherche plein texte demanderait un index (ex. Pagefind, donc une dépendance).
- Aucun test automatique : le projet n'a pas d'outil de test. La logique pure a été testée
  avec Node, le comportement dans Chrome headless (voir la PR).
