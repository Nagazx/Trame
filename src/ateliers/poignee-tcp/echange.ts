// Atelier « poignée de main TCP » : valeurs des segments, états TCP, validation des saisies.
// Module pur, sans accès au DOM : utilisé au build (rendu initial) et dans le navigateur.
// Sources : RFC 9293 (§3.1 en-tête, §3.4 numéros de séquence, §3.5 ouverture de connexion),
// page de manuel de tcpdump (format des lignes TCP, option -S).

/** Numéros de séquence sur 32 bits : toute l'arithmétique est modulo 2^32 (RFC 9293 §3.4). */
export const MODULO_SEQ = 2 ** 32;
export const SEQ_MAX = MODULO_SEQ - 1;

/** En-têtes IPv4 et TCP sans options : 20 octets chacun (RFC 791, RFC 9293 §3.1). */
const EN_TETES = 20 + 20;
/** MSS typique sur Ethernet : 1500 octets de paquet IP par trame (RFC 894), moins les en-têtes. */
export const MSS_ETHERNET = 1500 - EN_TETES;
/**
 * Données par segment avec l'option Timestamps (10 octets, 12 avec le bourrage, RFC 7323) :
 * la MSS annoncée reste MSS_ETHERNET, mais l'option prend de la place dans chaque segment
 * (la taille effective retranche les options TCP, RFC 9293 §3.7.1).
 */
export const DONNEES_AVEC_TIMESTAMPS = MSS_ETHERNET - 12;
/** Limite absolue : 65 535 octets par paquet IPv4 (RFC 791), moins les en-têtes. */
export const LONGUEUR_MAX = 65_535 - EN_TETES;

export interface Valeurs {
  isnClient: number;
  isnServeur: number;
  /** Octets de données du 4e segment (1 à LONGUEUR_MAX). */
  longueur: number;
}

export const VALEURS_DEFAUT: Valeurs = {
  isnClient: 1000,
  isnServeur: 5000,
  longueur: 120,
};

/** Bornes des champs de saisie. */
export const BORNES: Record<keyof Valeurs, { min: number; max: number }> = {
  isnClient: { min: 0, max: SEQ_MAX },
  isnServeur: { min: 0, max: SEQ_MAX },
  longueur: { min: 1, max: LONGUEUR_MAX },
};

export type Sens = "client-serveur" | "serveur-client";
export type EtatTcp =
  "CLOSED" | "LISTEN" | "SYN-SENT" | "SYN-RECEIVED" | "ESTABLISHED";

export interface Segment {
  sens: Sens;
  drapeaux: "SYN" | "SYN-ACK" | "ACK" | "PSH-ACK";
  seq: number;
  /** null : drapeau ACK absent, le champ ack n'a pas de sens (premier SYN). */
  ack: number | null;
  longueur: number;
  /** Calcul de la valeur qui change dans ce segment. */
  calcul: string;
  explication: string;
  /**
   * Ligne de type `tcpdump -S` (numéros absolus), simplifiée : sans horodatage, ports en
   * chiffres, options TCP omises, fenêtres d'exemple.
   */
  tcpdump: string;
}

export const NOMBRE_SEGMENTS = 5;

/** Sens d'un segment, en abrégé (affichage) et en toutes lettres (annonces vocales). */
export const LIBELLES_SENS: Record<Sens, { court: string; phrase: string }> = {
  "client-serveur": {
    court: "client → serveur",
    phrase: "du client vers le serveur",
  },
  "serveur-client": {
    court: "serveur → client",
    phrase: "du serveur vers le client",
  },
};

/** Résumé d'un segment sur une ligne du schéma : « 2. SYN-ACK · seq=5000 ack=1001 ». */
export function resumeSegment(segment: Segment, index: number): string {
  let texte = `${String(index + 1)}. ${segment.drapeaux} · seq=${String(segment.seq)}`;
  if (segment.ack !== null) texte += ` ack=${String(segment.ack)}`;
  if (segment.longueur > 0) texte += ` len=${String(segment.longueur)}`;
  return texte;
}

// Adresses d'exemple (réseau privé) ; tcpdump sépare l'adresse et le port par un point.
export const CLIENT = { ip: "192.168.1.10", port: 51234 };
export const SERVEUR = { ip: "192.168.1.20", port: 80 };
const C = `${CLIENT.ip}.${String(CLIENT.port)}`;
const S = `${SERVEUR.ip}.${String(SERVEUR.port)}`;

/** Nombre affiché en français : 4 294 967 295, 0,5. */
export function nombreFr(n: number): string {
  return n.toLocaleString("fr-FR");
}

/** a + b modulo 2^32. Les deux opérandes restent sous 2^53 : calcul exact en double. */
export function ajouter(a: number, b: number): number {
  return (a + b) % MODULO_SEQ;
}

/** « a + b = résultat », avec la mention du modulo quand le résultat a rebouclé. */
function addition(a: number, b: number): string {
  const resultat = ajouter(a, b);
  const reboucle = a + b >= MODULO_SEQ ? " (modulo 2³²)" : "";
  return `${String(a)} + ${String(b)} = ${String(resultat)}${reboucle}`;
}

/** Les 5 segments de l'échange : poignée de main, envoi de données, accusé de réception. */
export function calculerSegments(valeurs: Valeurs): Segment[] {
  const { isnClient: c, isnServeur: s, longueur: l } = valeurs;
  const seqClient = ajouter(c, 1); // le SYN du client occupe un numéro
  const seqServeur = ajouter(s, 1); // idem pour le SYN du serveur
  const finDonnees = ajouter(seqClient, l);
  const n = String;

  return [
    {
      sens: "client-serveur",
      drapeaux: "SYN",
      seq: c,
      ack: null,
      longueur: 0,
      calcul: `seq = ISN du client = ${n(c)}`,
      explication:
        "Le client demande l'ouverture et annonce son numéro de séquence initial (ISN). " +
        "Il n'est pas tiré au hasard pur : RFC 9293 le dérive d'une horloge et d'une " +
        "fonction pseudo-aléatoire à clé secrète, pour qu'on ne puisse pas le deviner. " +
        "Le drapeau ACK n'est pas levé : le champ ack n'est pas pris en compte.",
      tcpdump: `IP ${C} > ${S}: Flags [S], seq ${n(c)}, win 64240, length 0`,
    },
    {
      sens: "serveur-client",
      drapeaux: "SYN-ACK",
      seq: s,
      ack: seqClient,
      longueur: 0,
      calcul: `ack = ${addition(c, 1)}`,
      explication:
        "Le serveur annonce son propre ISN et accuse réception du SYN. Le SYN occupe un " +
        "numéro de séquence : le prochain octet attendu est donc l'ISN du client + 1.",
      tcpdump: `IP ${S} > ${C}: Flags [S.], seq ${n(s)}, ack ${n(seqClient)}, win 65160, length 0`,
    },
    {
      sens: "client-serveur",
      drapeaux: "ACK",
      seq: seqClient,
      ack: seqServeur,
      longueur: 0,
      calcul: `ack = ${addition(s, 1)}`,
      explication:
        "Le client accuse réception du SYN du serveur : la connexion est établie dans les " +
        "deux sens. Ce segment ne porte pas de données et ne consomme aucun numéro, d'où " +
        "l'absence de seq dans la ligne tcpdump.",
      tcpdump: `IP ${C} > ${S}: Flags [.], ack ${n(seqServeur)}, win 502, length 0`,
    },
    {
      sens: "client-serveur",
      drapeaux: "PSH-ACK",
      seq: seqClient,
      ack: seqServeur,
      longueur: l,
      calcul: `seq = ${n(seqClient)}, inchangé : l'ACK précédent n'a consommé aucun numéro`,
      explication:
        `Le client envoie ${n(l)} octets de données applicatives (une requête HTTP, par ` +
        `exemple). tcpdump note la plage ${n(seqClient)}:${n(finDonnees)} : du premier ` +
        "octet envoyé jusqu'au suivant, exclu.",
      tcpdump: `IP ${C} > ${S}: Flags [P.], seq ${n(seqClient)}:${n(finDonnees)}, ack ${n(seqServeur)}, win 502, length ${n(l)}`,
    },
    {
      sens: "serveur-client",
      drapeaux: "ACK",
      seq: seqServeur,
      ack: finDonnees,
      longueur: 0,
      calcul: `ack = ${addition(seqClient, l)}`,
      explication:
        "Le serveur accuse réception des données : ack = numéro du premier octet reçu + " +
        "nombre d'octets reçus, c'est-à-dire le prochain octet attendu.",
      tcpdump: `IP ${S} > ${C}: Flags [.], ack ${n(finDonnees)}, win 509, length 0`,
    },
  ];
}

/**
 * Avancement de l'échange : `livres` segments sont arrivés (0 à 5) et le suivant a parcouru
 * `progression` de son trajet (0 à 1, toujours 0 quand l'échange est terminé).
 */
export interface Avancement {
  livres: number;
  progression: number;
}

export const AVANCEMENT_INITIAL: Avancement = { livres: 0, progression: 0 };

/**
 * États TCP des deux extrémités (RFC 9293 §3.5) : le client passe en SYN-SENT dès l'envoi
 * de son SYN et en ESTABLISHED à la réception du SYN-ACK ; le serveur passe en SYN-RECEIVED
 * à la réception du SYN et en ESTABLISHED à la réception de l'ACK.
 */
export function etats({ livres, progression }: Avancement): {
  client: EtatTcp;
  serveur: EtatTcp;
} {
  const synEnvoye = livres > 0 || progression > 0;
  const client: EtatTcp = !synEnvoye
    ? "CLOSED"
    : livres < 2
      ? "SYN-SENT"
      : "ESTABLISHED";
  const serveur: EtatTcp =
    livres < 1 ? "LISTEN" : livres < 3 ? "SYN-RECEIVED" : "ESTABLISHED";
  return { client, serveur };
}

/**
 * Segment dont le détail est affiché : celui choisi par le visiteur, sinon celui en vol,
 * sinon le dernier arrivé (le premier avant tout envoi).
 */
export function segmentAffiche(
  { livres, progression }: Avancement,
  selection: number | null,
): number {
  if (selection !== null) return selection;
  if (progression > 0) return livres;
  return Math.max(livres - 1, 0);
}

/**
 * Valeur saisie : entier décimal (chiffres uniquement) entre les bornes, sinon null.
 * Refuse « 1e3 », « 12.5 », « -1 » ou un champ vide, que Number() accepterait en partie.
 */
export function lireEntier(
  texte: string,
  { min, max }: { min: number; max: number },
): number | null {
  const propre = texte.trim();
  if (!/^\d{1,10}$/.test(propre)) return null;
  const valeur = Number(propre);
  return valeur >= min && valeur <= max ? valeur : null;
}
