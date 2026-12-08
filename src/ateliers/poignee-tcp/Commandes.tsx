// Commandes de l'atelier TCP : lecture / pause, segment précédent et suivant, réinitialisation,
// vitesse (modifiable pendant la lecture) et curseur de position dans l'échange.
import type { RefObject } from "preact";
import { NOMBRE_SEGMENTS, nombreFr } from "./echange";
import styles from "./Commandes.module.css";

export const VITESSES: readonly number[] = [0.5, 1, 2];

interface Props {
  libelleLecture: string;
  enMouvement: boolean;
  /** Aucun segment avant : « Segment précédent » sans effet. */
  auDebut: boolean;
  /** Échange terminé : « Segment suivant » sans effet. */
  termine: boolean;
  vitesse: number;
  /** Texte lu par les lecteurs d'écran pour la position du curseur. */
  positionTexte: string;
  curseur: RefObject<HTMLInputElement | null>;
  onLecture: () => void;
  onPrecedent: () => void;
  onSuivant: () => void;
  onReinitialiser: () => void;
  onVitesse: (vitesse: number) => void;
  onPosition: (segments: number) => void;
}

export default function Commandes(props: Props) {
  return (
    <div class={styles.commandes}>
      <div class={styles.ligne}>
        <div class={styles.boutons}>
          <button
            type="button"
            class={`${styles.bouton} ${styles.principal}`}
            onClick={props.onLecture}
            data-lecture
          >
            <span aria-hidden="true" data-icone-lecture>
              {props.enMouvement ? "❚❚" : "▶"}
            </span>
            <span data-libelle-lecture>{props.libelleLecture}</span>
          </button>
          <button
            type="button"
            class={styles.bouton}
            aria-disabled={props.auDebut ? "true" : "false"}
            onClick={props.onPrecedent}
            data-precedent
          >
            Segment précédent
          </button>
          <button
            type="button"
            class={styles.bouton}
            aria-disabled={props.termine ? "true" : "false"}
            onClick={props.onSuivant}
            data-suivant
          >
            Segment suivant
          </button>
          <button
            type="button"
            class={styles.bouton}
            onClick={props.onReinitialiser}
            data-reinitialiser
          >
            Réinitialiser
          </button>
        </div>
        <fieldset class={styles.vitesse}>
          <legend>Vitesse</legend>
          <div class={styles.puces}>
            {VITESSES.map((v) => (
              <label class={styles.puce} key={v}>
                <input
                  class="visuellement-masque"
                  type="radio"
                  name="vitesse-tcp"
                  value={v}
                  checked={v === props.vitesse}
                  autocomplete="off"
                  onChange={() => {
                    props.onVitesse(v);
                  }}
                />
                <span>{nombreFr(v)}×</span>
              </label>
            ))}
          </div>
        </fieldset>
      </div>
      <div class={styles.position}>
        <label htmlFor="tcp-position">Position</label>
        {/* Pas de prop value : GSAP écrit la position via la ref à chaque image, un rendu
            Preact la remettrait à sa valeur initiale. */}
        <input
          id="tcp-position"
          class={styles.curseur}
          type="range"
          min={0}
          max={NOMBRE_SEGMENTS}
          step={0.01}
          autocomplete="off"
          aria-valuetext={props.positionTexte}
          ref={props.curseur}
          onInput={(evenement) => {
            props.onPosition(Number(evenement.currentTarget.value));
          }}
          data-position
        />
      </div>
    </div>
  );
}
