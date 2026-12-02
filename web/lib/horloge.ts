'use client';

import { useSyncExternalStore } from 'react';

/**
 * L'heure courante, pour les composants qui doivent la voir avancer.
 *
 * « Dans 20 minutes » doit devenir « dans 19 minutes » sans que le commercial
 * recharge la page. C'est la seule raison d'être de ce fichier.
 *
 * Pourquoi un magasin partagé plutôt qu'un `setInterval` par composant : lire
 * l'horloge pendant le rendu donnerait une valeur différente sur le serveur et
 * dans le navigateur, et l'hydratation s'en plaindrait — d'où l'instantané
 * serveur à zéro, que l'appelant traite comme « heure inconnue » et qui lui
 * fait n'afficher aucun libellé tant qu'elle ne l'est pas. Et un abonnement
 * partagé, c'est un seul battement pour toute l'interface, qui s'arrête dès
 * que plus personne ne regarde.
 *
 * Trente secondes : assez fin pour qu'un compte à rebours en minutes ne soit
 * jamais faux de plus d'une demi-minute, assez lâche pour ne rien coûter.
 */

const PERIODE = 30_000;

let maintenant = 0;
let battement: ReturnType<typeof setInterval> | null = null;
const abonnes = new Set<() => void>();

function subscribe(abonne: () => void) {
  if (abonnes.size === 0) {
    maintenant = Date.now();
    battement = setInterval(() => {
      maintenant = Date.now();
      for (const autre of abonnes) autre();
    }, PERIODE);
  }

  abonnes.add(abonne);

  return () => {
    abonnes.delete(abonne);
    if (abonnes.size === 0 && battement) {
      clearInterval(battement);
      battement = null;
    }
  };
}

/** L'heure en millisecondes, ou `0` tant qu'elle n'est pas connue. */
export function useMaintenant(): number {
  return useSyncExternalStore(
    subscribe,
    () => maintenant,
    () => 0,
  );
}
