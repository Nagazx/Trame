// Valeurs affichées de l'atelier TCP : quand une saisie change, les nombres défilent vers leur
// nouvelle valeur (et tout ce qui en découle se recalcule à chaque image). Instantané
// (mouvement réduit, premier affichage) : la nouvelle valeur s'affiche directement.
import { useEffect, useRef, useState } from "preact/hooks";
import { gsap } from "gsap";
import type { Valeurs } from "./echange";

/** Durée du défilement des nombres, en secondes. */
const DUREE_TRANSITION = 0.6;

export function useValeursAnimees(
  cible: Valeurs,
  instantane: boolean,
): Valeurs {
  const [affichees, setAffichees] = useState(cible);
  /** Objet animé par GSAP : valeurs intermédiaires, non arrondies. */
  const courantes = useRef<Valeurs>({ ...cible });
  const { isnClient, isnServeur, longueur } = cible;

  useEffect(() => {
    const objectif: Valeurs = { isnClient, isnServeur, longueur };
    if (instantane) {
      courantes.current = objectif;
      setAffichees(objectif);
      return undefined;
    }
    const transition = gsap.to(courantes.current, {
      ...objectif,
      duration: DUREE_TRANSITION,
      ease: "power2.out",
      onUpdate: () => {
        const c = courantes.current;
        setAffichees({
          isnClient: Math.round(c.isnClient),
          isnServeur: Math.round(c.isnServeur),
          longueur: Math.round(c.longueur),
        });
      },
    });
    return () => {
      transition.kill();
    };
  }, [isnClient, isnServeur, longueur, instantane]);

  // Instantané : la valeur visée directement, sans attendre l'effet (une image).
  return instantane ? cible : affichees;
}
