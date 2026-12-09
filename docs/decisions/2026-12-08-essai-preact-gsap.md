# Essai : Preact et GSAP pour les ateliers

Date : 2026-12-08 · Statut : accepté (essai concluant, adopté par l'auteur le 2026-12-08)

## Contexte

Les ateliers doivent pouvoir faire ce que fait une présentation reveal.js : calculs à la
volée, valeurs modifiables pendant l'animation, ralentir ou accélérer, tout restant fluide.
L'atelier TCP (`2026-12-08-atelier-tcp.md`) était écrit sans framework : un contrôleur de
330 lignes reliait l'état aux éléments de la page, et une boucle `requestAnimationFrame`
faisait avancer l'animation. L'essai réécrit cet atelier avec Preact (API de React, que
l'auteur connaît) et GSAP (timelines), en gardant `echange.ts` (logique pure) intact.

## Ce qui a été fait

- Dépendances : `preact` 11.3, `@astrojs/preact` 6.1, `gsap` 3.15. Installation manuelle
  selon la doc d'Astro (intégration dans `astro.config.mjs`, `jsx` et `jsxImportSource`
  dans `tsconfig.json`). Source :
  https://docs.astro.build/en/guides/integrations-guide/preact/
- L'atelier est un îlot (`client:load`) : `AtelierTcp.tsx` et un composant par zone
  (`Commandes`, `Schema`, `Valeurs`, `Detail`), chacun avec son CSS Module.
- **GSAP pour le continu, Preact pour le discret.** Une timeline unique anime `--avance`
  sur chaque ligne (écrit par le CSSOM, comme avant). Le curseur est mis à jour par une
  ref. Preact ne refait un rendu qu'aux changements d'étape (segment arrivé, en vol,
  timeline en mouvement), pas à chaque image (`chronologie.ts`).
- Nouveautés :
  - segment précédent (la timeline recule) ;
  - curseur de position ;
  - vitesse changée en pleine lecture, avec une accélération progressive ;
  - pas à pas animé ;
  - nombres qui défilent vers leur nouvelle valeur quand on modifie une saisie, tout ce
    qui en dépend étant recalculé à chaque image (`valeursAnimees.ts`).
- Mouvement réduit : rien ne glisse, les valeurs changent sans défilement.
- Pas à pas : l'arrêt est vérifié à chaque image. Les pauses de GSAP (`addPause`) ont été
  écartées : constaté en dev, une pause retirée depuis son propre rappel restait active
  et bloquait la lecture suivante.
- Garde-fou du build étendu aux `.tsx` et aux CSS Modules. La logique est dans
  `src/lib/garde-ateliers.ts` (pur, testé avec Node), appliquée à toutes les sources par
  `src/lib/verifier-ateliers.ts`. Celui-ci est appelé par `src/pages/ateliers/index.astro`,
  toujours générée, et par `[id].astro`. Corrigé après coup : appelé seulement depuis
  `[id].astro`, le contrôle ne tournait pas quand tous les ateliers étaient en brouillon
  (aucune page d'atelier générée). Règles :
  - autorisés : les `*.module.css` dont chaque sélecteur contient une classe. CSS Modules
    ne renomme que les classes : `h2`, `:root` ou `[data-x]` seuls resteraient globaux ;
  - interdits : `:global`, `@import`, `@font-face`, un `.css` qui n'est pas un module,
    l'insertion de HTML brut (`dangerouslySetInnerHTML`, `set:html`) et l'attribut `style`
    sous toutes ses formes (`style="…"`, `style={…}`, `{ style: … }`,
    `setAttribute("style", …)`), que la CSP bloquerait.

  Les cas ont été vérifiés avec Node, et un cas dans le vrai build.

- ESLint couvre les `.tsx` : lint avec types, et règles d'accessibilité de
  `eslint-plugin-jsx-a11y-x` (déjà installé).

## Mesures

- **JavaScript de la page de l'atelier : environ 44 Ko gzip, contre 3,3 Ko avant.**
  Code de l'atelier et GSAP : 34 Ko. Preact : 4,6 Ko. `@preact/signals` : 3 Ko, livré
  par l'intégration même sans usage (constaté dans le build). Client Astro et hooks :
  2,8 Ko. Les autres pages ne changent pas.
- Tests dans Chrome headless : 40 vérifications sur 40, en dev puis en preview sous la
  CSP réelle, avec un journal vide (aucune violation CSP).
  - Mesurée en pleine lecture, la vitesse est de 0,624 segment/s à 1× pour 0,625
    attendu, et de 1,248 à 2× pour 1,25.
  - Les cas déjà couverts restent vérifiés : valeurs restaurées par le navigateur,
    clavier, mouvement réduit, sans JS, 390 px.
- Non testé : la barrière d'erreur (`useErrorBoundary`). Le test d'échec
  d'initialisation de la version précédente retirait un élément avant le script, ce qui
  n'a plus de sens quand Preact produit lui-même le HTML.

## Conséquences

- Les prochains ateliers s'écrivent en `.tsx`, avec des hooks et une timeline GSAP. La
  logique pure reste dans des modules `.ts` testables avec Node.
- Coût fixe d'environ 40 Ko gzip par page d'atelier, seulement là où un atelier est
  affiché.
- GSAP est sous licence propriétaire (« Standard No Charge » de Webflow) : gratuite,
  usage commercial compris, mais modifiable par son éditeur.
- AGENTS.md mentionne désormais les îlots Preact, GSAP et les CSS Modules pour les
  ateliers. La règle des modules `.ts` importés par un `<script>` reste valable pour les
  pages de navigation.
- La version sans framework de l'atelier TCP (`2026-12-08-atelier-tcp.md`) est remplacée.
  Sa note reste valable pour les sources, la plage de longueur et l'écriture de `--avance`
  par le CSSOM, désormais faite par GSAP.
