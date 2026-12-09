// Détail du segment affiché : drapeaux, sens, seq / ack / longueur, explication, calcul et
// ligne tcpdump.
import { LIBELLES_SENS, NOMBRE_SEGMENTS, type Segment } from "./echange";
import styles from "./Detail.module.css";

interface Props {
  segment: Segment;
  /** Index du segment affiché (0 à NOMBRE_SEGMENTS - 1). */
  index: number;
}

export default function Detail({ segment, index }: Props) {
  return (
    <section class={styles.panneau} aria-labelledby="titre-detail">
      <p class={styles.surtitre} data-detail-numero>
        segment {index + 1} / {NOMBRE_SEGMENTS}
      </p>
      <h2 id="titre-detail" class={styles.titre}>
        <span data-detail-drapeaux>{segment.drapeaux}</span>{" "}
        <span class={styles.sens} data-detail-sens>
          · {LIBELLES_SENS[segment.sens].court}
        </span>
      </h2>
      <dl class={styles.champsTcp}>
        <div>
          <dt>seq</dt>
          <dd data-detail-seq>{segment.seq}</dd>
        </div>
        <div>
          <dt>ack</dt>
          <dd data-detail-ack>{segment.ack ?? "aucun"}</dd>
        </div>
        <div>
          <dt>longueur</dt>
          <dd data-detail-longueur>{segment.longueur}</dd>
        </div>
      </dl>
      <p class={styles.explication} data-detail-explication>
        {segment.explication}
      </p>
      <p class={styles.calcul} data-detail-calcul>
        {segment.calcul}
      </p>
      <p class={styles.surtitre}>
        tcpdump -S{" "}
        <span class={styles.precision}>
          (simplifié : sans horodatage, ports en chiffres, options TCP omises,
          fenêtres d'exemple)
        </span>
      </p>
      <p class={styles.tcpdump}>
        <samp data-detail-tcpdump>{segment.tcpdump}</samp>
      </p>
    </section>
  );
}
