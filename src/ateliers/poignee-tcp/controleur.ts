// Partie interactive de l'atelier « poignée de main TCP » : lecture animée, pas à pas, choix
// d'un segment, valeurs modifiables. Écrit uniquement via textContent, des attributs et une
// propriété CSS (--avance) : aucune insertion de HTML.
//
// Contrat avec Atelier.astro (attributs data-*) :
//   [data-atelier-tcp]           racine, rendue hidden ; révélée une fois tout branché
//   [data-lecture]               bouton Lecture / Pause, avec [data-icone-lecture] et
//                                [data-libelle-lecture]
//   [data-suivant], [data-reinitialiser]
//   input[name=vitesse-tcp]      boutons radio 0,5 / 1 / 2
//   [data-etape], [data-etat-client], [data-etat-serveur]
//   [data-ligne="i"]             ligne du schéma : data-statut, aria-pressed, [data-libelle]
//   [data-champ="nom"]           champ de saisie, avec [data-erreur="nom"]
//   [data-alerte-mss]            note « plus que la MSS typique »
//   [data-detail-*]              panneau de détail
//   [data-annonce]               zone aria-live
import {
  AVANCEMENT_INITIAL,
  BORNES,
  LIBELLES_SENS,
  MSS_ETHERNET,
  NOMBRE_SEGMENTS,
  VALEURS_DEFAUT,
  calculerSegments,
  etats,
  lireEntier,
  resumeSegment,
  segmentAffiche,
  type Avancement,
  type Valeurs,
} from "./echange";

/** Durée du trajet d'un segment à la vitesse 1×. */
const DUREE_SEGMENT_MS = 1600;
/** Écart maximal pris en compte entre deux images (onglet en arrière-plan, ralentissement). */
const ECART_MAX_MS = 100;
const VITESSES: readonly number[] = [0.5, 1, 2];

/** Élément obligatoire du composant : son absence est une erreur de balisage. */
function requis<T extends Element>(
  racine: ParentNode,
  selecteur: string,
  type: abstract new () => T,
): T {
  const element = racine.querySelector(selecteur);
  if (!(element instanceof type)) {
    throw new Error(`Atelier TCP : ${selecteur} introuvable.`);
  }
  return element;
}

/** N'écrit que si le texte change (la boucle d'animation appelle l'affichage à chaque image). */
function ecrire(element: Element, texte: string): void {
  if (element.textContent !== texte) element.textContent = texte;
}

function attribut(element: Element, nom: string, valeur: string): void {
  if (element.getAttribute(nom) !== valeur) element.setAttribute(nom, valeur);
}

function elements(racine: HTMLElement) {
  const champ = (nom: keyof Valeurs) => ({
    saisie: requis(racine, `[data-champ="${nom}"]`, HTMLInputElement),
    erreur: requis(racine, `[data-erreur="${nom}"]`, HTMLElement),
  });
  return {
    lecture: requis(racine, "[data-lecture]", HTMLButtonElement),
    iconeLecture: requis(racine, "[data-icone-lecture]", HTMLElement),
    libelleLecture: requis(racine, "[data-libelle-lecture]", HTMLElement),
    suivant: requis(racine, "[data-suivant]", HTMLButtonElement),
    reinitialiser: requis(racine, "[data-reinitialiser]", HTMLButtonElement),
    vitesses: [
      ...racine.querySelectorAll<HTMLInputElement>("input[name=vitesse-tcp]"),
    ],
    etape: requis(racine, "[data-etape]", HTMLElement),
    etatClient: requis(racine, "[data-etat-client]", HTMLElement),
    etatServeur: requis(racine, "[data-etat-serveur]", HTMLElement),
    lignes: Array.from({ length: NOMBRE_SEGMENTS }, (_, i) => {
      const bouton = requis(racine, `[data-ligne="${String(i)}"]`, HTMLElement);
      return { bouton, libelle: requis(bouton, "[data-libelle]", HTMLElement) };
    }),
    champs: {
      isnClient: champ("isnClient"),
      isnServeur: champ("isnServeur"),
      longueur: champ("longueur"),
    },
    alerteMss: requis(racine, "[data-alerte-mss]", HTMLElement),
    detail: {
      numero: requis(racine, "[data-detail-numero]", HTMLElement),
      drapeaux: requis(racine, "[data-detail-drapeaux]", HTMLElement),
      sens: requis(racine, "[data-detail-sens]", HTMLElement),
      seq: requis(racine, "[data-detail-seq]", HTMLElement),
      ack: requis(racine, "[data-detail-ack]", HTMLElement),
      longueur: requis(racine, "[data-detail-longueur]", HTMLElement),
      explication: requis(racine, "[data-detail-explication]", HTMLElement),
      calcul: requis(racine, "[data-detail-calcul]", HTMLElement),
      tcpdump: requis(racine, "[data-detail-tcpdump]", HTMLElement),
    },
    annonce: requis(racine, "[data-annonce]", HTMLElement),
  };
}

export function initialiserAtelierTcp(): void {
  const racine = document.querySelector("[data-atelier-tcp]");
  if (!(racine instanceof HTMLElement)) return;
  const ui = elements(racine);
  const mouvementReduit = window.matchMedia("(prefers-reduced-motion: reduce)");

  const valeurs: Valeurs = { ...VALEURS_DEFAUT };
  let segments = calculerSegments(valeurs);
  let avancement: Avancement = { ...AVANCEMENT_INITIAL };
  let lecture = false;
  let vitesse = 1;
  let selection: number | null = null;
  let instantPrecedent: number | null = null;
  let image = 0; // identifiant requestAnimationFrame

  const termine = (): boolean => avancement.livres >= NOMBRE_SEGMENTS;

  function annoncerArrivee(index: number): void {
    const segment = segments[index];
    const { client, serveur } = etats(avancement);
    const fin = termine() ? " Échange terminé." : "";
    ui.annonce.textContent =
      `Segment ${String(index + 1)} sur ${String(NOMBRE_SEGMENTS)} : ` +
      `${segment.drapeaux}, ${LIBELLES_SENS[segment.sens].phrase}. ` +
      `Client ${client}, serveur ${serveur}.${fin}`;
  }

  function afficher(): void {
    const { livres, progression } = avancement;
    const reduit = mouvementReduit.matches;

    ecrire(ui.iconeLecture, lecture ? "❚❚" : "▶");
    ecrire(
      ui.libelleLecture,
      lecture
        ? "Pause"
        : termine()
          ? "Rejouer"
          : livres === 0 && progression === 0
            ? "Lecture"
            : "Reprendre",
    );
    ecrire(
      ui.etape,
      termine()
        ? "échange terminé"
        : `segment ${String(livres + 1)} / ${String(NOMBRE_SEGMENTS)}`,
    );

    const { client, serveur } = etats(avancement);
    ecrire(ui.etatClient, client);
    attribut(ui.etatClient, "data-etat", client);
    ecrire(ui.etatServeur, serveur);
    attribut(ui.etatServeur, "data-etat", serveur);

    const affiche = segmentAffiche(avancement, selection);
    ui.lignes.forEach(({ bouton, libelle }, i) => {
      // Mouvement réduit : pas de paquet qui glisse, le segment apparaît à son arrivée.
      const enVol = i === livres && progression > 0 && !reduit;
      const statut = i < livres ? "arrive" : enVol ? "en-vol" : "a-venir";
      attribut(bouton, "data-statut", statut);
      if (enVol) bouton.style.setProperty("--avance", String(progression));
      else bouton.style.removeProperty("--avance");
      attribut(bouton, "aria-pressed", String(i === affiche));
      ecrire(libelle, resumeSegment(segments[i], i));
    });

    const segment = segments[affiche];
    ecrire(
      ui.detail.numero,
      `segment ${String(affiche + 1)} / ${String(NOMBRE_SEGMENTS)}`,
    );
    ecrire(ui.detail.drapeaux, segment.drapeaux);
    ecrire(ui.detail.sens, `· ${LIBELLES_SENS[segment.sens].court}`);
    ecrire(ui.detail.seq, String(segment.seq));
    ecrire(ui.detail.ack, segment.ack === null ? "aucun" : String(segment.ack));
    ecrire(ui.detail.longueur, String(segment.longueur));
    ecrire(ui.detail.explication, segment.explication);
    ecrire(ui.detail.calcul, segment.calcul);
    ecrire(ui.detail.tcpdump, segment.tcpdump);

    ui.alerteMss.hidden = valeurs.longueur <= MSS_ETHERNET;
  }

  function boucle(instant: number): void {
    if (!lecture) return;
    const ecart =
      instantPrecedent === null
        ? 0
        : Math.min(instant - instantPrecedent, ECART_MAX_MS);
    instantPrecedent = instant;
    let { livres, progression } = avancement;
    progression += (ecart * vitesse) / DUREE_SEGMENT_MS;
    if (progression >= 1) {
      livres += 1;
      progression = 0;
    }
    const arrive = livres !== avancement.livres;
    avancement = { livres, progression };
    if (termine()) lecture = false;
    if (arrive) annoncerArrivee(livres - 1);
    afficher();
    if (lecture) image = requestAnimationFrame(boucle);
  }

  function demarrer(): void {
    if (termine()) avancement = { ...AVANCEMENT_INITIAL };
    lecture = true;
    selection = null;
    instantPrecedent = null;
    image = requestAnimationFrame(boucle);
  }

  function arreter(): void {
    lecture = false;
    cancelAnimationFrame(image);
  }

  ui.lecture.addEventListener("click", () => {
    if (lecture) arreter();
    else demarrer();
    afficher();
  });

  ui.suivant.addEventListener("click", () => {
    arreter();
    selection = null;
    if (!termine()) {
      avancement = { livres: avancement.livres + 1, progression: 0 };
      annoncerArrivee(avancement.livres - 1);
    }
    afficher();
  });

  ui.reinitialiser.addEventListener("click", () => {
    arreter();
    selection = null;
    avancement = { ...AVANCEMENT_INITIAL };
    const { client, serveur } = etats(avancement);
    ui.annonce.textContent = `Échange réinitialisé. Client ${client}, serveur ${serveur}.`;
    afficher();
  });

  for (const radio of ui.vitesses) {
    radio.addEventListener("change", () => {
      const choisie = Number(radio.value);
      if (radio.checked && VITESSES.includes(choisie)) vitesse = choisie;
    });
  }

  ui.lignes.forEach(({ bouton }, i) => {
    bouton.addEventListener("click", () => {
      arreter();
      selection = i;
      afficher();
    });
  });

  for (const nom of Object.keys(ui.champs) as (keyof Valeurs)[]) {
    const { saisie, erreur } = ui.champs[nom];
    saisie.addEventListener("input", () => {
      const valeur = lireEntier(saisie.value, BORNES[nom]);
      const invalide = valeur === null;
      attribut(saisie, "aria-invalid", String(invalide));
      erreur.hidden = !invalide;
      if (invalide) return;
      valeurs[nom] = valeur;
      segments = calculerSegments(valeurs);
      afficher();
    });
  }

  // La préférence de mouvement peut changer pendant la lecture.
  mouvementReduit.addEventListener("change", afficher);

  afficher();
  racine.hidden = false;
}
