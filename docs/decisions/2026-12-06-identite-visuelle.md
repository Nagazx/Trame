# Identité visuelle : tokens, polices, coloration du code

Date : 2026-12-06 · Statut : accepté

## Contexte

Un design a été produit et validé hors du dépôt (export local `trame-design/`, non versionné).
Il fixe une identité « carnet de labo, palette anthracite » : thème sombre unique, quadrillage
24 px, tout carré, accents corail / bleu / vert, cinq polices chargées depuis Google Fonts.
Plusieurs de ses éléments contredisent AGENTS.md (ressources tierces, JavaScript hors ateliers,
contenu fictif).

## Décision

- **Tokens** repris dans `src/styles/tokens.css`, seul fichier contenant des valeurs brutes.
  Ajouts : échelles de tailles et d'espacements, et une couleur par thème :
  `reseau` = bleu, `cyber` = corail, `infra` = vert, `gouvernance` = jaune `#F5C84B`.
- **Contrastes** (WCAG, calculés) sur `--bg` / `--surface` : craie 13.5 / 12.1, méta 6.6 / 5.9,
  corail 5.9 / 5.3, bleu 8.0 / 7.1, vert 9.0 / 8.0, jaune 10.4 / 9.3. Tous ≥ 4.5 (AA).
- **Nom affiché** : Trame (le design utilisait le nom de travail « couche·7 »).
- **Polices** : les cinq du design (Chakra Petch, IBM Plex Sans, IBM Plex Mono, Source Serif 4,
  Caveat), via l'API Fonts d'Astro et le fournisseur Fontsource : téléchargées au build, servies
  depuis notre domaine. Aucune dépendance npm, aucune requête tierce côté visiteur. Graisses
  limitées à celles du design (~324 Ko au total, 14 fichiers, italique de Source Serif 4 compris).
  Source : https://docs.astro.build/en/guides/fonts/
- `<Font />` produit un `<style>` inline par famille ; la CSP générée par Astro en contient les
  hashes (vérifié sur le build : 5 blocs, 5 hashes concordants).
- **Coloration du code** : Prism (`markdown.syntaxHighlight: "prism"`), styles dans
  `src/styles/code.css` à partir des tokens. Shiki, le défaut, écrit des attributs `style`
  que la CSP bloquerait.
  Source : https://docs.astro.build/en/guides/syntax-highlighting/#add-a-prism-stylesheet

## Écarts avec la maquette

| Élément du design                           | Traitement                                         |
| ------------------------------------------- | -------------------------------------------------- |
| Google Fonts                                | Polices auto-hébergées (ci-dessus)                 |
| Filtres en direct, recherche, bouton Copier | Écartés : pas de JavaScript hors ateliers          |
| Abonnement e-mail, PGP, Mastodon            | Écartés : pas de service tiers ni de donnée réelle |
| RSS, `security.txt`, mentions légales       | Ajoutés quand ils existeront                       |
| Hash du commit dans le bandeau TLP          | Reporté au déploiement (variable de CI)            |
| Homelab (lien, carte, avancement)           | Masqué tant qu'aucun contenu n'est publié          |
| Catégories Réseau / Sécurité / Web          | Remplacées par les 4 thèmes du schéma              |

## Conséquences

- Le build doit pouvoir joindre Fontsource (ou son cache) pour récupérer les polices.
- La navigation est vide tant qu'aucune rubrique n'a de contenu publié.
- Toute nouvelle couleur ou taille passe par `tokens.css`.
