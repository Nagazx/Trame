// Chronologie de l'atelier TCP : une timeline GSAP unique pilote le trajet des cinq segments
// (lecture, pause, pas à pas dans les deux sens, curseur, vitesse modifiable en cours de route).
// Le continu (--avance de chaque ligne, position du curseur) est écrit par GSAP et par des refs,
// via le CSSOM : aucun rendu Preact à chaque image. Preact ne reçoit que les changements
// discrets (segment arrivé, segment en vol, timeline en mouvement).
import type { RefObject } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";
import { gsap } from "gsap";
import { NOMBRE_SEGMENTS, type Avancement } from "./echange";

type Timeline = ReturnType<typeof gsap.timeline>;

/** Trajet d'un segment à la vitesse 1×, en secondes. */
const DUREE_SEGMENT = 1.6;
/** Passage d'une vitesse à l'autre : accélération progressive plutôt qu'un saut. */
const DUREE_CHANGEMENT_VITESSE = 0.4;

export interface Position {
  /** Segments arrivés (0 à NOMBRE_SEGMENTS). */
  livres: number;
  /** Le segment suivant est en route (arrêté ou non au milieu de son trajet). */
  enVol: boolean;
  /** La timeline avance ou recule. */
  enMouvement: boolean;
}

const POSITION_INITIALE: Position = {
  livres: 0,
  enVol: false,
  enMouvement: false,
};

/** Avancement au sens d'echange.ts : etats() et segmentAffiche() ne lisent que progression > 0. */
export function avancementDe({ livres, enVol }: Position): Avancement {
  return { livres, progression: enVol ? 0.5 : 0 };
}

export interface Chronologie {
  position: Position;
  basculerLecture(): void;
  pause(): void;
  suivant(): void;
  precedent(): void;
  reinitialiser(): void;
  /** `immediat` : sans accélération progressive (valeur restaurée au chargement). */
  changerVitesse(vitesse: number, immediat?: boolean): void;
  /** Place la tête de lecture à `segments` (0 à NOMBRE_SEGMENTS, décimal) : curseur. */
  allerA(segments: number): void;
}

interface Options {
  /** Boutons des lignes du schéma, dans l'ordre des segments. */
  lignes: RefObject<(HTMLElement | null)[]>;
  /** Curseur de position, tenu à jour pendant la lecture. */
  curseur: RefObject<HTMLInputElement | null>;
  reduit: boolean;
  /**
   * Annonce : en avant, à chaque arrivée de segment ; en arrière (« Segment précédent »), à
   * l'arrêt. Jamais au curseur ni à la réinitialisation.
   */
  surPassage: (livres: number, enAvant: boolean) => void;
}

export function useChronologie({
  lignes,
  curseur,
  reduit,
  surPassage,
}: Options): Chronologie {
  const [position, setPosition] = useState<Position>(POSITION_INITIALE);
  const timeline = useRef<Timeline | null>(null);
  /** Arrêt prévu (en segments) du pas à pas en cours. */
  const arret = useRef<number | null>(null);
  const vitesse = useRef(1);
  const livresConnus = useRef(0);
  /** Vrai pendant un déplacement sans annonce (curseur, réinitialisation, reconstruction). */
  const silencieux = useRef(false);
  /** État repris quand la timeline est reconstruite (préférence de mouvement modifiée). */
  const reprise = useRef({ temps: 0, enCours: false, enArriere: false });
  const rappel = useRef(surPassage);
  rappel.current = surPassage;

  function actualiser(tl: Timeline): void {
    const segments = Math.round((tl.time() / DUREE_SEGMENT) * 1000) / 1000;
    const livres = Math.min(Math.floor(segments), NOMBRE_SEGMENTS);
    const enVol = segments > livres;
    const enMouvement =
      !tl.paused() &&
      (tl.reversed() ? tl.time() > 0 : tl.time() < tl.duration());
    if (livres !== livresConnus.current) {
      const enAvant = livres > livresConnus.current;
      livresConnus.current = livres;
      // En arrière, le nombre baisse dès le départ : l'annonce attend l'arrêt.
      if (enAvant && !silencieux.current) rappel.current(livres, true);
    }
    if (curseur.current) curseur.current.value = String(segments);
    setPosition((avant) =>
      avant.livres === livres &&
      avant.enVol === enVol &&
      avant.enMouvement === enMouvement
        ? avant
        : { livres, enVol, enMouvement },
    );
  }

  /**
   * Pas à pas : la tête de lecture qui dépasse l'arrêt prévu y est ramenée et mise en pause
   * (dépassement d'une image au plus). Vérifié à chaque image plutôt qu'avec les pauses de
   * GSAP : constaté en dev, une pause retirée depuis son propre rappel restait active.
   */
  function atteindreArret(tl: Timeline): void {
    const cible = arret.current;
    if (cible === null) return;
    const temps = cible * DUREE_SEGMENT;
    const recul = tl.reversed();
    if (recul ? tl.time() > temps : tl.time() < temps) return;
    arret.current = null;
    // pause(temps) ne déclenche pas d'événement (suppressEvents vrai par défaut) : pas de
    // rappel imbriqué dans celui en cours.
    tl.pause(temps);
    if (recul && !silencieux.current) rappel.current(cible, false);
  }

  /**
   * Vitesse choisie, dans le sens courant. GSAP code le sens dans le signe de timeScale
   * (reversed() vaut timeScale < 0) : une vitesse positive imposée pendant un recul le
   * ferait repartir en avant. Une transition de vitesse en cours est arrêtée.
   */
  function fixerVitesse(tl: Timeline): void {
    gsap.killTweensOf(tl);
    tl.timeScale((tl.reversed() ? -1 : 1) * vitesse.current);
  }

  function deplacerSansAnnonce(action: () => void): void {
    silencieux.current = true;
    action();
    silencieux.current = false;
  }

  useEffect(() => {
    const elements = lignes.current.filter(
      (element): element is HTMLElement => element !== null,
    );
    const tl = gsap.timeline({
      paused: true,
      onUpdate: () => {
        atteindreArret(tl);
        actualiser(tl);
      },
      onComplete: () => {
        arret.current = null;
        actualiser(tl);
      },
      onReverseComplete: () => {
        // Recul jusqu'au début : annoncé ici si l'arrêt n'a pas déjà été traité.
        if (arret.current !== null && !silencieux.current)
          rappel.current(0, false);
        arret.current = null;
        actualiser(tl);
      },
    });
    if (reduit) {
      // Mouvement réduit : même durée, rien ne glisse. Le segment apparaît à son arrivée
      // (data-statut), sans --avance intermédiaire.
      tl.to({}, { duration: DUREE_SEGMENT * NOMBRE_SEGMENTS });
    } else {
      elements.forEach((element, i) => {
        tl.fromTo(
          element,
          { "--avance": 0 },
          { "--avance": 1, duration: DUREE_SEGMENT, ease: "power1.inOut" },
          i * DUREE_SEGMENT,
        );
      });
    }
    tl.timeScale(vitesse.current);
    const { temps, enCours, enArriere } = reprise.current;
    deplacerSansAnnonce(() => {
      tl.time(temps);
    });
    if (enCours) {
      if (enArriere) tl.reverse();
      else tl.play();
    }
    timeline.current = tl;
    actualiser(tl);

    return () => {
      reprise.current = {
        temps: tl.time(),
        enCours: !tl.paused(),
        enArriere: tl.reversed(),
      };
      gsap.killTweensOf(tl);
      tl.kill();
      for (const element of elements) element.style.removeProperty("--avance");
    };
    // Reconstruite seulement si la préférence de mouvement change : lignes et curseur sont
    // des refs stables, les autres fonctions lisent des refs.
  }, [reduit]);

  function avecTimeline(action: (tl: Timeline) => void): void {
    if (timeline.current) action(timeline.current);
  }

  return {
    position,

    basculerLecture: () => {
      avecTimeline((tl) => {
        arret.current = null;
        if (!tl.paused() && tl.time() < tl.duration()) {
          tl.pause();
        } else if (tl.time() >= tl.duration()) {
          livresConnus.current = 0;
          deplacerSansAnnonce(() => {
            tl.restart();
          });
        } else {
          fixerVitesse(tl);
          tl.play();
        }
        actualiser(tl);
      });
    },

    pause: () => {
      avecTimeline((tl) => {
        arret.current = null;
        tl.pause();
        actualiser(tl);
      });
    },

    suivant: () => {
      avecTimeline((tl) => {
        const actuel = tl.time() / DUREE_SEGMENT;
        // Clics répétés pendant le trajet : l'arrêt recule d'un segment de plus.
        const depart =
          arret.current !== null && !tl.reversed()
            ? arret.current
            : Math.floor(actuel + 1e-6);
        const cible = Math.min(depart + 1, NOMBRE_SEGMENTS);
        arret.current = cible;
        fixerVitesse(tl);
        tl.play();
        actualiser(tl);
      });
    },

    precedent: () => {
      avecTimeline((tl) => {
        const actuel = tl.time() / DUREE_SEGMENT;
        const depart =
          arret.current !== null && tl.reversed()
            ? arret.current
            : Math.ceil(actuel - 1e-6);
        const cible = Math.max(depart - 1, 0);
        arret.current = cible;
        fixerVitesse(tl);
        tl.reverse();
        actualiser(tl);
      });
    },

    reinitialiser: () => {
      avecTimeline((tl) => {
        arret.current = null;
        livresConnus.current = 0;
        deplacerSansAnnonce(() => {
          tl.pause(0);
        });
        actualiser(tl);
      });
    },

    changerVitesse: (nouvelle, immediat = false) => {
      vitesse.current = nouvelle;
      avecTimeline((tl) => {
        gsap.killTweensOf(tl);
        const signee = (tl.reversed() ? -1 : 1) * nouvelle;
        if (immediat || reduit) tl.timeScale(signee);
        else
          gsap.to(tl, {
            timeScale: signee,
            duration: DUREE_CHANGEMENT_VITESSE,
            ease: "power1.inOut",
          });
      });
    },

    allerA: (segments) => {
      avecTimeline((tl) => {
        arret.current = null;
        tl.pause();
        deplacerSansAnnonce(() => {
          tl.time(segments * DUREE_SEGMENT);
        });
        actualiser(tl);
      });
    },
  };
}

/** Préférence « réduire les animations », suivie en direct. */
export function useMouvementReduit(): boolean {
  const [reduit, setReduit] = useState(false);
  useEffect(() => {
    const requete = window.matchMedia("(prefers-reduced-motion: reduce)");
    const lire = () => {
      setReduit(requete.matches);
    };
    lire();
    requete.addEventListener("change", lire);
    return () => {
      requete.removeEventListener("change", lire);
    };
  }, []);
  return reduit;
}
