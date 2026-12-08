# Pages des ateliers : registre des composants interactifs

Date : 2026-12-08 · Statut : accepté

## Contexte

Un atelier a deux parties : un texte (fiche de la collection `ateliers`, voir
`2026-12-06-schema-contenu.md`) et un composant interactif écrit en code. La page
`/ateliers/<id>` doit relier les deux, et un atelier publié ne doit jamais s'afficher sans
son composant.

## Décision

- **Registre par id.** Le composant d'un atelier est `src/ateliers/<id>/Atelier.astro`, où
  `<id>` est l'id de l'entrée (`atelier.id`). Par défaut, c'est le nom du fichier `.md` passé
  en minuscules et tirets (`github-slugger`), sauf si le frontmatter définit `slug`. Sources :
  [`glob()` loader](https://docs.astro.build/en/reference/content-loader-reference/#glob-loader),
  [ids personnalisés](https://docs.astro.build/en/guides/content-collections/#defining-custom-ids).
  Le schéma ne change pas. Le dossier de chaque atelier accueille aussi sa logique (`.ts`).
- Les composants sont chargés par `import.meta.glob(…, { eager: true })` dans
  `src/pages/ateliers/[id].astro`, et non par un objet `{ id: Composant }` écrit à la main.
  Constaté avec typescript-eslint 8.74 et eslint-plugin-astro 3.2 (pas trouvé dans leur
  documentation) : ESLint type « erreur » un composant `.astro` importé puis utilisé comme
  valeur (`no-unsafe-assignment`), alors qu'`astro check` le type. Une déclaration `*.astro`
  réservée au lint ne fonctionne pas dans `jsx.d.ts` (fichier module : TypeScript y voit une
  augmentation) et aurait demandé un fichier de plus et trois retouches de configuration.
- **Build en échec** si un atelier publié n'a pas de composant. Un brouillon peut s'en
  passer : la page affiche alors un message.
- **Styles** : uniquement le `<style>` scopé du composant. Le build échoue si un fichier de
  `src/ateliers/` contient `is:global`, `is:inline`, `:global(` ou un import `.css`, ou s'il
  s'agit d'un `.css` (voir Conséquences).
- **Sans JavaScript** : un message `<noscript>` remplace l'atelier, sans rendu statique de
  repli. Contrat de chaque composant : sa racine est rendue avec l'attribut `hidden`, et son
  script la révèle une fois prêt. La page force `display: none` sur cette racine tant qu'elle
  est masquée, pour qu'un `display` du composant ne l'emporte pas.
- L'introduction d'un atelier passe par `verifierEncadres()`, comme le corps d'un article.
- La page affiche aussi les articles qui renvoient vers l'atelier (`articlesAssocies()`) et
  les autres ateliers publiés. Ces deux blocs n'apparaissent que s'ils ont du contenu.
- `/ateliers` : cartes en grille, sans filtres ni JavaScript.

## Conséquences

- Depuis Astro 5, un `<script>` n'est inclus que là où son composant est rendu : chaque page
  d'atelier n'embarque que le script de son atelier (vérifié dans le build avec deux
  ateliers de test). Source :
  https://docs.astro.build/en/guides/upgrade-to/v5/#script-tags-are-rendered-directly-as-declared
- Les styles, eux, ne sont pas isolés : la feuille de `[id].astro` contient ceux de tous les
  composants, **brouillons compris** (vérifié ; un glob paresseux relie de même toutes les
  feuilles à chaque page). Sans danger tant qu'ils sont scopés, d'où l'interdiction des
  styles globaux ci-dessus. À revoir si les ateliers deviennent nombreux ou lourds.
- Le composant d'un brouillon est compilé au build de production même s'il n'est jamais
  rendu : il doit toujours compiler (pas d'import vers un fichier encore absent).
- Si le script d'un atelier échoue avec JavaScript actif (erreur, API absente), l'atelier
  reste masqué sans message : `<noscript>` ne couvre que JavaScript désactivé. Un message
  visible retiré par le script couvrirait les deux cas, mais il clignoterait à chaque
  chargement. Chaque composant doit donc gérer ses propres erreurs d'initialisation.
- Un dossier `src/ateliers/<id>/` sans fiche correspondante n'est jamais rendu, mais ses
  styles (scopés) sont livrés avec les autres.
- Dès que les pages existent, `rubriqueRoutee("ateliers")` est vraie : les liens depuis un
  article vers son atelier s'affichent. La phrase sur les ateliers de `/articles` attend
  désormais qu'un atelier soit publié (`rubriquesVisibles()`).
