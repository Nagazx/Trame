# Outillage qualité et CSP générée par Astro

Date : 2026-12-06 · Statut : accepté

## Contexte

Le site démarre d'un template Astro minimal. Avant d'écrire le moindre contenu, il faut :

- un contrôle automatique du code, identique en local, dans les hooks Claude Code et en CI ;
- une politique de sécurité stricte (pas de script ni de style inline arbitraire, pas de tiers) ;
- des garde-fous qui appliquent les règles de `AGENTS.md` sans dépendre de la mémoire de l'agent.

Les ateliers prévus sont des îlots Astro qui utiliseront WebCrypto, une API entièrement asynchrone :
une promesse non attendue y est une erreur silencieuse.

## Décision

**Qualité.** `npm run check` = `astro check` + ESLint (`--max-warnings 0`) + `prettier --check`,
lancé par la CI et, fichier par fichier, par le hook `.claude/hooks/format.mjs`.

- ESLint avec types (`typescript-eslint` `strictTypeChecked`) pour attraper les promesses
  non attendues ; un `tsconfig.eslint.json` dédié aux `.astro`, car leur parser ne gère pas
  `projectService`.
- Plugins limités à ce que les règles du projet exigent : Astro, accessibilité (`jsx-a11y-x`,
  fork compatible ESLint 10), injection HTML (`no-unsanitized`), justification des
  `eslint-disable`, Markdown (alt, titres, frontmatter YAML).
- Uniquement des `devDependencies` : rien n'est livré au navigateur.

**CSP.** Activée via `security.csp` d'Astro, et non figée dans `public/_headers` :

- Astro injecte une `<meta>` par page avec les hashes des scripts et styles inline qu'il génère
  (amorçage des îlots, scripts traités). Une CSP fixe `script-src 'self'` les bloquerait.
- `public/_headers` ne garde que ce qu'une `<meta>` ne peut pas porter (`frame-ancestors`)
  et des directives sans effet sur les scripts. Y remettre `default-src` ou `script-src`
  casserait les îlots, car le navigateur applique les deux politiques.

**Runtime.** Node 26 minimum (`.nvmrc`, `engines`), même version en local et en CI.

## Conséquences

- La CSP ne s'applique pas en `astro dev` : tout atelier doit être vérifié avec
  `npm run build && npm run preview` et la console du navigateur.
- `security.csp` exclut `<ClientRouter />` (view transitions d'Astro) et Shiki : utiliser
  `<Prism />` pour la coloration syntaxique si besoin.
- `public/_headers` suppose un hébergement Cloudflare Pages ou Netlify : à revoir si un autre
  hébergeur est choisi.
- Le hook `garde-main` est un garde-fou côté client, contournable ; la protection de `main`
  doit aussi être activée côté GitHub.
