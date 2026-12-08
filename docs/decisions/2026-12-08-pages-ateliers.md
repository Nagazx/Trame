# Pages des ateliers : registre des composants interactifs

Date : 2026-12-08 · Statut : accepté

## Contexte

Un atelier a deux parties : un texte (fiche de la collection `ateliers`, voir
`2026-12-06-schema-contenu.md`) et un composant interactif écrit en code. La page
`/ateliers/<id>` doit relier les deux, et un atelier publié ne doit jamais s'afficher sans
son composant.

## Décision

- **Registre par id.** Le composant d'un atelier est `src/ateliers/<id>/Atelier.astro`, où
  `<id>` est le nom du fichier `src/content/ateliers/<id>.md`. Le schéma ne change pas. Le
  dossier de chaque atelier accueille aussi sa logique (modules `.ts`).
- Les composants sont chargés par `import.meta.glob(…, { eager: true })` dans
  `src/pages/ateliers/[id].astro`, et non par un objet `{ id: Composant }` écrit à la main.
  ESLint ne sait pas typer un import `.astro` utilisé comme valeur (type « erreur », donc
  `no-unsafe-assignment`), alors qu'`astro check` le peut. Une déclaration `*.astro`
  réservée au lint aurait demandé un fichier et trois retouches de configuration.
- **Build en échec** si un atelier publié n'a pas de composant. Un brouillon peut s'en
  passer : la page affiche alors un message.
- **Sans JavaScript** : un message `<noscript>` remplace l'atelier, sans rendu statique de
  repli. Contrat de chaque composant : sa racine est rendue avec l'attribut `hidden`, et son
  script la révèle une fois prêt.
- La page affiche aussi les articles qui renvoient vers l'atelier (`articlesAssocies()`) et
  les autres ateliers publiés. Ces deux blocs n'apparaissent que s'ils ont du contenu.
- `/ateliers` : cartes en grille, sans filtres ni JavaScript.

## Conséquences

- Depuis Astro 5, un `<script>` n'est inclus que là où son composant est rendu : chaque page
  d'atelier n'embarque que le script de son atelier (vérifié dans le build avec deux
  ateliers de test). Source :
  https://docs.astro.build/en/guides/upgrade-to/v5/#script-tags-are-rendered-directly-as-declared
- Les styles, eux, sont regroupés : la feuille de `[id].astro` contient les styles de tous
  les ateliers (même fichier, mis en cache d'une page à l'autre). À revoir si les ateliers
  deviennent nombreux ou lourds.
- Si le script d'un atelier échoue avec JavaScript actif, l'atelier reste masqué et le
  message `<noscript>` ne s'affiche pas : le composant doit révéler sa racine seulement une
  fois initialisé, et ses erreurs se voient dans la console.
- Un dossier `src/ateliers/<id>/` sans fiche correspondante n'est jamais rendu.
- Dès que les pages existent, `rubriqueRoutee("ateliers")` est vraie : les liens depuis un
  article vers son atelier s'affichent. La phrase sur les ateliers de `/articles` attend
  désormais qu'un atelier soit publié (`rubriquesVisibles()`).
