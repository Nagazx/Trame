// Schéma de séquence de l'atelier TCP : Client / Serveur avec leur état, une ligne par segment
// (bouton qui affiche son détail), légende. Le trajet de chaque ligne suit --avance, écrit par
// la chronologie GSAP (chronologie.ts) via la ref de la ligne.
import type { RefObject } from "preact";
import {
  CLIENT,
  LIBELLES_SENS,
  NOMBRE_SEGMENTS,
  SERVEUR,
  resumeSegment,
  type EtatTcp,
  type Segment,
} from "./echange";
import styles from "./Schema.module.css";

export type Statut = "a-venir" | "en-vol" | "arrive";

interface Props {
  segments: Segment[];
  statuts: Statut[];
  /** Index du segment dont le détail est affiché. */
  affiche: number;
  client: EtatTcp;
  serveur: EtatTcp;
  etape: string;
  lignes: RefObject<(HTMLElement | null)[]>;
  onChoisir: (index: number) => void;
}

export default function Schema(props: Props) {
  return (
    <div class={styles.schema}>
      <div class={styles.acteurs}>
        <p class={styles.acteur}>
          <span class={styles.nom}>Client</span>
          <span class={styles.adresse}>
            {CLIENT.ip}:{CLIENT.port}
          </span>
          <span class={styles.etat} data-etat-client data-etat={props.client}>
            {props.client}
          </span>
        </p>
        <p class={styles.etape} data-etape>
          {props.etape}
        </p>
        <p class={styles.acteur}>
          <span class={styles.nom}>Serveur</span>
          <span class={styles.adresse}>
            {SERVEUR.ip}:{SERVEUR.port}
          </span>
          <span class={styles.etat} data-etat-serveur data-etat={props.serveur}>
            {props.serveur}
          </span>
        </p>
      </div>

      <ol class={styles.lignes}>
        {props.segments.slice(0, NOMBRE_SEGMENTS).map((segment, i) => (
          <li key={i}>
            <button
              type="button"
              class={styles.ligne}
              data-ligne={i}
              data-sens={segment.sens}
              data-statut={props.statuts[i]}
              aria-pressed={i === props.affiche ? "true" : "false"}
              ref={(element) => {
                props.lignes.current[i] = element;
              }}
              onClick={() => {
                props.onChoisir(i);
              }}
            >
              <span class={styles.vie} aria-hidden="true" />
              <span class={styles.trajet}>
                <span class={styles.libelle} data-libelle>
                  {resumeSegment(segment, i)}
                </span>
                <span class="visuellement-masque">
                  , {LIBELLES_SENS[segment.sens].phrase}
                </span>
                <span class={styles.trait} aria-hidden="true" />
                <span class={styles.plein} aria-hidden="true" />
                <span class={styles.pointe} aria-hidden="true" />
                <span class={styles.paquet} aria-hidden="true">
                  {segment.drapeaux}
                </span>
              </span>
              <span class={styles.vie} aria-hidden="true" />
            </button>
          </li>
        ))}
      </ol>

      <p class={styles.legende}>
        <span>
          <span class={styles.cs} aria-hidden="true">
            ━━▶
          </span>{" "}
          client → serveur
        </span>
        <span>
          <span class={styles.sc} aria-hidden="true">
            ◀━━
          </span>{" "}
          serveur → client
        </span>
        <span>temps ↓ · choisissez une ligne pour voir le segment</span>
      </p>
    </div>
  );
}
