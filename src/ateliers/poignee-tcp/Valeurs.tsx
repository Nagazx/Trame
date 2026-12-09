// Valeurs modifiables de l'atelier TCP : ISN du client, ISN du serveur, longueur des données.
// Une saisie invalide est signalée (erreur reliée au champ le temps qu'elle dure) et ignorée.
import {
  BORNES,
  DONNEES_AVEC_TIMESTAMPS,
  LONGUEUR_MAX,
  MSS_ETHERNET,
  SEQ_MAX,
  nombreFr,
  type Valeurs as ValeursTcp,
} from "./echange";
import styles from "./Valeurs.module.css";

export const CHAMPS: readonly { nom: keyof ValeursTcp; libelle: string }[] = [
  { nom: "isnClient", libelle: "ISN du client" },
  { nom: "isnServeur", libelle: "ISN du serveur" },
  { nom: "longueur", libelle: "Données envoyées (octets)" },
];

interface Props {
  textes: Record<keyof ValeursTcp, string>;
  invalides: Record<keyof ValeursTcp, boolean>;
  /** Longueur retenue (dernière valeur valide) : alerte au-delà de la MSS typique. */
  longueur: number;
  onSaisie: (nom: keyof ValeursTcp, texte: string) => void;
}

export default function Valeurs(props: Props) {
  return (
    <section class={styles.panneau} aria-labelledby="titre-valeurs">
      <h2 id="titre-valeurs" class={styles.titre}>
        Valeurs d'exemple
      </h2>
      {CHAMPS.map(({ nom, libelle }) => {
        const aide = `tcp-${nom}-aide`;
        const erreur = `tcp-${nom}-erreur`;
        const invalide = props.invalides[nom];
        return (
          <div class={styles.champ} key={nom}>
            <label htmlFor={`tcp-${nom}`}>{libelle}</label>
            <input
              id={`tcp-${nom}`}
              type="number"
              inputMode="numeric"
              min={BORNES[nom].min}
              max={BORNES[nom].max}
              step={1}
              value={props.textes[nom]}
              required
              autocomplete="off"
              aria-invalid={invalide ? "true" : "false"}
              aria-describedby={invalide ? `${aide} ${erreur}` : aide}
              onInput={(evenement) => {
                props.onSaisie(nom, evenement.currentTarget.value);
              }}
              data-champ={nom}
            />
            <p class={styles.aide} id={aide} data-aide={nom}>
              Entier de {nombreFr(BORNES[nom].min)} à{" "}
              {nombreFr(BORNES[nom].max)}.
            </p>
            <p
              class={styles.erreur}
              id={erreur}
              data-erreur={nom}
              hidden={!invalide}
            >
              Valeur ignorée : un entier dans la plage ci-dessus est attendu. La
              précédente reste utilisée.
            </p>
          </div>
        );
      })}
      <p
        class={styles.alerte}
        data-alerte-mss
        hidden={props.longueur <= MSS_ETHERNET}
      >
        Plus que la MSS typique sur Ethernet ({nombreFr(MSS_ETHERNET)} octets) :
        en pratique, TCP enverrait plusieurs segments. Voir ci-dessous.
      </p>
      <details class={styles.pourquoi}>
        <summary>
          Pourquoi {nombreFr(MSS_ETHERNET)} octets, et parfois{" "}
          {nombreFr(LONGUEUR_MAX)}
          {" "}?
        </summary>
        <p>
          Sur Ethernet, une trame transporte au plus 1 500 octets de paquet IP
          (le MTU). Moins 20 octets d'en-tête IPv4 et 20 d'en-tête TCP, il reste{" "}
          {nombreFr(MSS_ETHERNET)} octets de données par segment : c'est la MSS
          typique. Avec l'option Timestamps (12 octets avec le bourrage), la MSS
          annoncée reste {nombreFr(MSS_ETHERNET)}, mais chaque segment ne porte
          plus que {nombreFr(DONNEES_AVEC_TIMESTAMPS)} octets de données.
          Au-delà, TCP découpe les données en plusieurs segments, que cet
          atelier ne montre pas.
        </p>
        <p>
          {nombreFr(LONGUEUR_MAX)} est la limite absolue : 65 535 octets par
          paquet IPv4, moins les 40 octets d'en-têtes. Un segment de cette
          taille ne passe que sur un lien dont le MTU le permet. On en voit
          pourtant dans les captures : avec la segmentation déléguée (TSO, GSO),
          le noyau confie un gros bloc à la carte réseau ou à une étape
          logicielle, qui le découpe ensuite à la taille de la MSS. Une capture
          faite sur la machine peut montrer ce bloc avant découpage.
        </p>
        <p class={styles.sources}>
          Sources : RFC 894 (Ethernet), RFC 791 (IPv4), RFC 9293 (TCP), RFC 7323
          (Timestamps), documentation du noyau Linux (« Segmentation Offloads
          »), wiki de Wireshark (« CaptureSetup/Offloading »).
        </p>
      </details>
      <p class={styles.astuce}>
        Astuce : mettez l'ISN du client à <code>{SEQ_MAX}</code> pour voir le
        rebouclage sur 32 bits.
      </p>
    </section>
  );
}
