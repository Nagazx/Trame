# Trame — règles du projet

Site statique Astro : articles (réseau, cyber, infrastructure, gouvernance), ateliers interactifs,
ressources, à propos. Ton : carnet d'ingénieur, personnel, honnête sur ce qui a été testé ou non.

## Méthode de travail (non négociable)

- **Jamais de commit sur `main`.** Une branche par sujet (`feat/…`, `fix/…`, `chore/…`, `docs/…`),
  une pull request par branche, petite et lisible (viser < 400 lignes modifiées hors contenu).
- **Plan d'abord** pour tout changement qui touche plus de 3 fichiers ou l'architecture :
  proposer le plan, attendre validation, puis coder.
- **Aucune nouvelle dépendance sans accord explicite.** Justifier : pourquoi, alternative native,
  poids, maintenance. Préférer les API du navigateur (ex. WebCrypto) et ce qu'Astro fournit.
- Avant de proposer une PR : `npm run check` et `npm run build` doivent passer en local.
- Messages de commit au format Conventional Commits, en français : `feat(ateliers): …`.
- Décisions d'architecture : une note courte dans `docs/decisions/AAAA-MM-JJ-titre.md`
  (contexte, décision, conséquences).
- En cas de doute sur une intention éditoriale ou un choix structurant : demander, ne pas deviner.
- Tout avis sur l'outillage ou une API (Astro, TypeScript, ESLint, Prettier, Claude Code, CI) se
  vérifie dans la doc officielle (MCP `astro-docs`, ou pages officielles) avec la source citée.
  Dire explicitement ce qui vient de la mémoire et n'a pas été vérifié.
- Avant de proposer une PR, lancer `/code-review` (et `/security-review` si le changement touche
  la sécurité : CSP, ateliers crypto, données utilisateur), puis traiter les points relevés.
  Résumer le verdict dans la description de la PR.
- Si le hook de formatage renvoie des erreurs ESLint, les corriger avant de continuer.

## Contenu

- Thèmes autorisés : `reseau`, `cyber`, `infra`, `gouvernance`.
- Types : `article`, `note`, `simulation`. Champs optionnels `atelier` et `homelab`.
- **Ne jamais inventer** de parcours, d'expérience, de matériel ou de résultat de test.
  Contenu d'exemple = `draft: true` + mention visible « brouillon ».
- **Pas de rubrique vide** : une section n'apparaît dans la navigation que si elle contient
  au moins un élément publié (Ressources, et plus tard Homelab).
- Homelab : prévu dans le code, non routé, aucun contenu fictif.

## Code

- TypeScript strict. Pas de `any` sans commentaire justifiant.
- Composants petits, un rôle chacun. Styles via les tokens de `src/styles/tokens.css`
  (couleurs par thème, marges, typo) — aucune valeur en dur ailleurs.
- Visuel : piste « Fiche technique » — grille stricte, une couleur discrète par thème,
  encadrés Contexte / Testé / Retenu.
- JavaScript dans les ateliers (îlots) et, en amélioration progressive, sur les pages de
  navigation (ex. filtres de la liste des articles). La page d'un article reste sans JS, et
  une page de navigation reste utilisable sans JS (contenu complet, filtres en plus).
- Ateliers : îlots Preact (`.tsx`, `client:*`) et animations GSAP (timelines). Logique pure
  (calculs, règles du protocole) dans des modules `.ts` sans DOM, testables avec Node.
  Styles en CSS Modules (`*.module.css`), jamais de prop `style` ni de
  `dangerouslySetInnerHTML` : le build échoue (`docs/decisions/2026-12-08-essai-preact-gsap.md`).
- Navigation : logique des scripts dans des modules `.ts` importés par le `<script>` du
  composant : les `<script>` des `.astro` ne bénéficient pas du lint avec types (promesses
  non attendues, etc.).
- Accessibilité : contrastes AA, navigation clavier, `alt` sur les images, titres hiérarchisés.

## Sécurité

- Aucun secret dans le dépôt, jamais de fichier `.env` commité. Le site n'en a pas besoin.
- Pas de script ni de style inline, pas de ressource tierce (CDN, polices, analytics)
  sans accord : la CSP de `public/_headers` doit rester stricte.
- Pas de `innerHTML` / `set:html` sur une donnée non maîtrisée.
- Ateliers crypto : pédagogiques uniquement, mention visible « ne pas utiliser pour de vrais secrets ».
  Toute opération via WebCrypto, jamais d'implémentation crypto maison.
- Ne pas modifier `.github/`, `AGENTS.md`, `.claude/` ni `public/_headers` sans le signaler
  explicitement dans la PR.

## Astro (consignes du template)

### Development

When starting the dev server, use background mode:

```sh
astro dev --background
```

Manage the background server with `astro dev stop`, `astro dev status`, and `astro dev logs`.

### Documentation

Full documentation: https://docs.astro.build

Consult these guides before working on related tasks:

- [Adding pages, dynamic routes, or middleware](https://docs.astro.build/en/guides/routing/)
- [Working with Astro components](https://docs.astro.build/en/basics/astro-components/)
- [Using React, Vue, Svelte, or other framework components](https://docs.astro.build/en/guides/framework-components/)
- [Adding or managing content](https://docs.astro.build/en/guides/content-collections/)
- [Adding styles or using Tailwind](https://docs.astro.build/en/guides/styling/)
- [Supporting multiple languages](https://docs.astro.build/en/guides/internationalization/)
