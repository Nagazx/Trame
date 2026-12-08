// Atelier « poignée de main TCP » (îlot Preact) : schéma de séquence animé, valeurs
// modifiables, détail du segment choisi. Rendu au build avec les valeurs par défaut, racine
// masquée (hidden) jusqu'à l'hydratation : contrat de src/pages/ateliers/[id].astro.
// Calculs : echange.ts (logique pure). Animation : chronologie.ts et valeursAnimees.ts (GSAP).
import {
  useEffect,
  useErrorBoundary,
  useMemo,
  useRef,
  useState,
} from "preact/hooks";
import {
  BORNES,
  LIBELLES_SENS,
  NOMBRE_SEGMENTS,
  VALEURS_DEFAUT,
  calculerSegments,
  etats,
  lireEntier,
  segmentAffiche,
  type Valeurs as ValeursTcp,
} from "./echange";
import {
  avancementDe,
  useChronologie,
  useMouvementReduit,
} from "./chronologie";
import { useValeursAnimees } from "./valeursAnimees";
import Commandes, { VITESSES } from "./Commandes";
import Detail from "./Detail";
import Schema, { type Statut } from "./Schema";
import Valeurs, { CHAMPS } from "./Valeurs";
import styles from "./Atelier.module.css";

type Textes = Record<keyof ValeursTcp, string>;
type Invalides = Record<keyof ValeursTcp, boolean>;

const TEXTES_DEFAUT: Textes = {
  isnClient: String(VALEURS_DEFAUT.isnClient),
  isnServeur: String(VALEURS_DEFAUT.isnServeur),
  longueur: String(VALEURS_DEFAUT.longueur),
};
const AUCUNE_ERREUR: Invalides = {
  isnClient: false,
  isnServeur: false,
  longueur: false,
};

/** Barrière d'erreur : un atelier cassé affiche un message plutôt qu'une zone vide. */
export default function AtelierTcp() {
  const barriere: [unknown, () => void] = useErrorBoundary(
    (erreur: unknown) => {
      console.error(erreur);
    },
  );
  if (barriere[0] !== undefined) {
    return (
      <div class={styles.atelier} data-atelier-tcp>
        <p>
          L'atelier n'a pas pu démarrer. Le texte de la page reste valable ;
          l'erreur est détaillée dans la console du navigateur.
        </p>
      </div>
    );
  }
  return <Contenu />;
}

function Contenu() {
  const racine = useRef<HTMLDivElement>(null);
  const lignes = useRef<(HTMLElement | null)[]>([]);
  const curseur = useRef<HTMLInputElement>(null);
  const [pret, setPret] = useState(false);
  const [textes, setTextes] = useState<Textes>(TEXTES_DEFAUT);
  const [invalides, setInvalides] = useState<Invalides>(AUCUNE_ERREUR);
  const [valeurs, setValeurs] = useState<ValeursTcp>(VALEURS_DEFAUT);
  const [vitesse, setVitesse] = useState(1);
  const [selection, setSelection] = useState<number | null>(null);
  const [annonce, setAnnonce] = useState("");

  /** Même texte deux fois de suite : modifié pour que la zone aria-live soit relue. */
  function annoncer(texte: string): void {
    setAnnonce((avant) => (avant === texte ? `${texte}\u00A0` : texte));
  }

  const reduit = useMouvementReduit();
  // Premier affichage (valeurs éventuellement restaurées) : pas de défilement depuis les
  // valeurs par défaut. Passe à faux une fois la racine révélée.
  const premierAffichage = useRef(true);
  const affichees = useValeursAnimees(
    valeurs,
    reduit || premierAffichage.current,
  );
  const segments = useMemo(() => calculerSegments(affichees), [affichees]);

  const chrono = useChronologie({
    lignes,
    curseur,
    reduit,
    surPassage: (livres, enAvant) => {
      const { client, serveur } = etats({ livres, progression: 0 });
      if (enAvant) {
        const segment = segments[livres - 1];
        const fin = livres >= NOMBRE_SEGMENTS ? " Échange terminé." : "";
        annoncer(
          `Segment ${String(livres)} sur ${String(NOMBRE_SEGMENTS)} : ` +
            `${segment.drapeaux}, ${LIBELLES_SENS[segment.sens].phrase}. ` +
            `Client ${client}, serveur ${serveur}.${fin}`,
        );
      } else {
        annoncer(
          livres === 0
            ? `Retour au début. Client ${client}, serveur ${serveur}.`
            : `Retour : ${String(livres)} segment${livres > 1 ? "s" : ""} arrivé${livres > 1 ? "s" : ""}. ` +
                `Client ${client}, serveur ${serveur}.`,
        );
      }
    },
  });
  const { position } = chrono;
  const avancement = avancementDe(position);
  const termine = position.livres >= NOMBRE_SEGMENTS;
  const auDebut = position.livres === 0 && !position.enVol;
  const { client, serveur } = etats(avancement);
  // En mouvement réduit, rien n'est montré en vol : le détail suit le dernier arrivé.
  const affiche = segmentAffiche(
    reduit ? { livres: position.livres, progression: 0 } : avancement,
    selection,
  );
  const statuts: Statut[] = segments.map((_, i) =>
    i < position.livres
      ? "arrive"
      : i === position.livres && position.enVol && !reduit
        ? "en-vol"
        : "a-venir",
  );

  function saisir(nom: keyof ValeursTcp, texte: string): void {
    setTextes((avant) => ({ ...avant, [nom]: texte }));
    const valeur = lireEntier(texte, BORNES[nom]);
    setInvalides((avant) => ({ ...avant, [nom]: valeur === null }));
    if (valeur !== null) setValeurs((avant) => ({ ...avant, [nom]: valeur }));
  }

  function choisirVitesse(nouvelle: number, immediat = false): void {
    if (!VITESSES.includes(nouvelle)) return;
    setVitesse(nouvelle);
    chrono.changerVitesse(nouvelle, immediat);
  }

  // Le navigateur peut restaurer des saisies (retour arrière, rechargement) : l'état part de
  // ce qui est affiché, puis la racine est révélée.
  useEffect(() => {
    const element = racine.current;
    if (!element) return;
    for (const { nom } of CHAMPS) {
      const champ = element.querySelector<HTMLInputElement>(
        `[data-champ="${nom}"]`,
      );
      if (champ) saisir(nom, champ.value);
    }
    const cochee = element.querySelector<HTMLInputElement>(
      "input[name=vitesse-tcp]:checked",
    );
    choisirVitesse(Number(cochee?.value), true);
    setPret(true);
  }, []);

  useEffect(() => {
    if (pret) premierAffichage.current = false;
  }, [pret]);

  const libelleLecture = position.enMouvement
    ? "Pause"
    : termine
      ? "Rejouer"
      : auDebut
        ? "Lecture"
        : "Reprendre";

  return (
    <div class={styles.atelier} data-atelier-tcp hidden={!pret} ref={racine}>
      <section class={styles.scene} aria-labelledby="titre-scene">
        <h2 id="titre-scene" class="visuellement-masque">
          Animation de l'échange
        </h2>
        <Commandes
          libelleLecture={libelleLecture}
          enMouvement={position.enMouvement}
          auDebut={auDebut}
          termine={termine}
          vitesse={vitesse}
          positionTexte={`${String(position.livres)} segment${position.livres > 1 ? "s" : ""} arrivé${position.livres > 1 ? "s" : ""} sur ${String(NOMBRE_SEGMENTS)}`}
          curseur={curseur}
          onLecture={() => {
            setSelection(null);
            chrono.basculerLecture();
          }}
          onPrecedent={() => {
            if (auDebut) {
              annoncer("Début de l'échange : aucun segment avant.");
              return;
            }
            setSelection(null);
            chrono.precedent();
          }}
          onSuivant={() => {
            if (termine) {
              annoncer("Échange terminé : utilisez Rejouer ou Réinitialiser.");
              return;
            }
            setSelection(null);
            chrono.suivant();
          }}
          onReinitialiser={() => {
            setSelection(null);
            chrono.reinitialiser();
            annoncer("Échange réinitialisé. Client CLOSED, serveur LISTEN.");
          }}
          onVitesse={(nouvelle) => {
            choisirVitesse(nouvelle);
          }}
          onPosition={(segmentsVises) => {
            setSelection(null);
            chrono.allerA(segmentsVises);
          }}
        />
        <Schema
          segments={segments}
          statuts={statuts}
          affiche={affiche}
          client={client}
          serveur={serveur}
          etape={
            termine
              ? "échange terminé"
              : `segment ${String(position.livres + 1)} / ${String(NOMBRE_SEGMENTS)}`
          }
          lignes={lignes}
          onChoisir={(index) => {
            chrono.pause();
            setSelection(index);
          }}
        />
      </section>

      <div class={styles.panneaux}>
        <Valeurs
          textes={textes}
          invalides={invalides}
          longueur={valeurs.longueur}
          onSaisie={saisir}
        />
        <Detail segment={segments[affiche]} index={affiche} />
      </div>

      <p class="visuellement-masque" aria-live="polite" data-annonce>
        {annonce}
      </p>
    </div>
  );
}
