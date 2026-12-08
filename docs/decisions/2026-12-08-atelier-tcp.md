# Atelier « poignée de main TCP »

Date : 2026-12-08 · Statut : proposé (point CSSOM à confirmer)

## Contexte

Premier atelier interactif, d'après la maquette `Atelier.dc.html` : un schéma de séquence
animé (SYN, SYN-ACK, ACK, puis un envoi de données et son accusé de réception), des valeurs
modifiables et le détail du segment choisi. Il suit le contrat de
`2026-12-08-pages-ateliers.md` : racine rendue `hidden`, styles scopés uniquement, erreurs
d'initialisation gérées par le composant.

## Décision

- **Logique pure à part.** `src/ateliers/poignee-tcp/echange.ts` calcule les segments
  (seq, ack, états, explications, ligne tcpdump) sans toucher au DOM. Il sert au rendu du
  build et au navigateur. `controleur.ts` ne fait que lire les saisies et écrire des textes
  (`textContent`) et des attributs. Il n'insère aucun HTML.
- **Un composant par zone** : `Commandes`, `Schema`, `Valeurs`, `Detail`, assemblés par
  `Atelier.astro`. Le contrôleur les relie par des attributs `data-*`, listés en tête de
  `controleur.ts`.
- **Animation par une propriété CSS.** Le segment en vol reçoit `--avance` (de 0 à 1) via
  `element.style.setProperty()`. Le trait et le paquet se positionnent en CSS à partir de
  cette valeur. Sous la CSP du site (`style-src` sans `'unsafe-inline'`), Chrome bloque et
  signale `setAttribute("style", …)`, mais applique `setProperty()`. Constaté avec un témoin
  en preview. **Non vérifié** : la spécification CSP, ainsi que Firefox et Safari.
  Alternative écartée : des paliers en attributs (`data-avance="0"` à `"10"`), sans CSSOM,
  mais avec une animation saccadée et 11 règles CSS par sens.
- **Mouvement réduit** (`prefers-reduced-motion`) : rien ne glisse. Un segment apparaît à
  son arrivée.
- **Exactitude.** Chaque règle affichée est sourcée : RFC 9293 (§3.1, §3.4, §3.4.1, §3.5,
  §3.7.1), RFC 791, RFC 894, RFC 7323, page de manuel de tcpdump, documentation du noyau
  Linux (segmentation déléguée) et wiki de Wireshark (captures avant découpage). La ligne
  tcpdump est **simplifiée**, et l'atelier le dit : elle n'a ni horodatage ni options TCP,
  ses ports sont en chiffres et ses fenêtres sont des exemples. Le MTU de la boucle locale
  sous Linux n'a pas été vérifié, il n'est donc pas mentionné.
- **Longueur des données : de 1 à 65 495 octets.** 65 495 est la limite d'un paquet IPv4
  (65 535) moins 40 octets d'en-têtes. Au-delà de 1 460 octets (MSS typique sur Ethernet),
  une alerte s'affiche. Une note dépliable explique les deux valeurs : la MSS typique (1 448
  octets de données par segment avec Timestamps, la MSS annoncée restant 1 460), et les
  gros segments visibles en capture à cause de la segmentation déléguée (TSO, GSO).
- **Saisies.** Une valeur hors plage ou non entière est ignorée : l'erreur s'affiche, elle
  est reliée au champ (`aria-describedby`) le temps qu'elle dure, et la valeur précédente
  reste utilisée. À l'initialisation, le script lit les champs et la vitesse tels qu'ils
  sont affichés, car le navigateur peut les avoir restaurés.
- **Échec d'initialisation** (élément manquant, API absente) : l'erreur part en console et
  la racine affiche un message à la place de l'atelier.
- La fiche reste en `draft: true` jusqu'à la relecture des textes.

## Conséquences

- La partie navigateur pèse environ 8 Ko de JavaScript minifié (3,3 Ko en gzip). Elle est
  servie comme fichier externe (`'self'`), uniquement sur la page de l'atelier.
- Si un navigateur se mettait à bloquer les écritures CSSOM sous CSP, l'animation
  resterait figée, mais le pas à pas resterait utilisable : les statuts passent par des
  attributs `data-statut`.
- Aucun outil de test dans le projet : la logique pure a été vérifiée avec Node, le
  comportement dans Chrome headless (dev, puis preview sous CSP). Les détails sont dans la PR.
- Un futur atelier peut reprendre ce découpage (logique pure, contrôleur, sous-composants),
  mais rien ne l'y oblige.
