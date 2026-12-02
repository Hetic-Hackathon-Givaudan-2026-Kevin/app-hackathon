'use client';

import { useEffect } from 'react';

/**
 * Empêcher l'écran de s'éteindre pendant le rendez-vous.
 *
 * Un téléphone s'éteint au bout de trente secondes sans toucher. Posé sur la
 * table pendant un appel, il montrerait donc un écran noir au moment précis où
 * le commercial veut barrer une question. C'est le genre de détail qui décide
 * si l'outil est utilisé une fois ou tous les jours.
 *
 * Le verrou est relâché dès que l'écran n'est plus nécessaire : rien ne force
 * un téléphone à rester allumé une fois le rendez-vous terminé.
 *
 * Deux comportements à connaître. Le navigateur relâche le verrou tout seul
 * quand l'onglet passe en arrière-plan — d'où la reprise sur
 * `visibilitychange`. Et Firefox ne l'implémente pas : l'écran s'éteindra comme
 * d'habitude, ce qui n'empêche rien, c'est juste moins confortable.
 */
interface Verrou {
  release(): Promise<void>;
  released: boolean;
}

export function useWakeLock(actif: boolean) {
  useEffect(() => {
    if (!actif) return;

    const api = (
      navigator as unknown as {
        wakeLock?: { request(type: 'screen'): Promise<Verrou> };
      }
    ).wakeLock;
    if (!api) return;

    let verrou: Verrou | null = null;
    let vivant = true;

    const prendre = () => {
      if (!vivant || document.visibilityState !== 'visible') return;

      api
        .request('screen')
        .then((obtenu) => {
          // Le rendez-vous peut s'être terminé pendant la demande.
          if (!vivant) {
            void obtenu.release();
            return;
          }
          verrou = obtenu;
        })
        .catch(() => {
          // Refusé par une politique, batterie trop faible, onglet masqué :
          // l'écran s'éteindra, le rendez-vous se déroule quand même.
        });
    };

    const reprendre = () => {
      if (document.visibilityState === 'visible' && !verrou?.released)
        prendre();
    };

    prendre();
    document.addEventListener('visibilitychange', reprendre);

    return () => {
      vivant = false;
      document.removeEventListener('visibilitychange', reprendre);
      void verrou?.release().catch(() => {});
    };
  }, [actif]);
}
