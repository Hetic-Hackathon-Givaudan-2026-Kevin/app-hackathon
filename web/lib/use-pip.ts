'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * La petite fenêtre qui flotte au-dessus de Teams.
 *
 * Pendant une visio, l'onglet du CRM est derrière l'application de visio, et
 * rien de ce qu'il affiche n'est visible. L'API Document Picture-in-Picture
 * résout exactement ce problème : elle ouvre une vraie fenêtre du navigateur,
 * maintenue au-dessus des autres **par le système**. Il n'y a donc rien à
 * faire « pour Teams », rien pour Zoom, rien pour Meet — ils ne sont au
 * courant de rien, et c'est ce qui rend l'approche solide.
 *
 * Trois choses à savoir, qui dictent la forme de ce fichier.
 *
 * **Elle ne peut pas s'ouvrir toute seule.** Le navigateur exige un geste de
 * l'utilisateur, et ce geste expire vite : `requestWindow` est donc la
 * première instruction du gestionnaire de clic, avant tout `await`, sinon
 * l'activation est consommée et l'appel est refusé.
 *
 * **Elle n'hérite d'aucun style.** C'est un document vierge : sans recopier
 * les feuilles de style de la page, les questions s'affichent en Times New
 * Roman sur fond blanc. On recopie donc les styles, et la classe de la police
 * posée par `next/font` sur `<html>`.
 *
 * **Elle survit à son ouvreur.** Une fenêtre laissée derrière soi reste au-
 * dessus de tout l'écran du commercial, sans plus rien pour la fermer. Elle
 * est donc fermée au démontage du composant, quoi qu'il arrive.
 *
 * Safari ne l'implémente pas. L'appelant doit prévoir un repli : ici, l'écran
 * plein volet, qui marche partout.
 */

interface ApiPip {
  requestWindow(options?: {
    width?: number;
    height?: number;
    disallowReturnToOpener?: boolean;
    preferInitialWindowPlacement?: boolean;
  }): Promise<Window>;
  readonly window: Window | null;
}

function api(): ApiPip | undefined {
  if (typeof window === 'undefined') return undefined;
  return (window as unknown as { documentPictureInPicture?: ApiPip })
    .documentPictureInPicture;
}

/**
 * Recopie l'apparence de la page dans la fenêtre flottante.
 *
 * Les règles sont lues depuis les feuilles déjà chargées, ce qui évite une
 * requête réseau et donc un affichage non stylé pendant quelques images. Une
 * feuille d'une autre origine refuse `cssRules` : dans ce cas on recopie le
 * lien, et le navigateur la recharge depuis son cache.
 */
function habiller(fenetre: Window) {
  fenetre.document.documentElement.className =
    document.documentElement.className;

  for (const feuille of Array.from(document.styleSheets)) {
    try {
      const regles = Array.from(feuille.cssRules)
        .map((regle) => regle.cssText)
        .join('\n');

      const style = fenetre.document.createElement('style');
      style.textContent = regles;
      fenetre.document.head.appendChild(style);
    } catch {
      const lien = feuille.href;
      if (!lien) continue;

      const element = fenetre.document.createElement('link');
      element.rel = 'stylesheet';
      element.href = lien;
      fenetre.document.head.appendChild(element);
    }
  }
}

export function usePip({ titre }: { titre: string }) {
  const [fenetre, setFenetre] = useState<Window | null>(null);
  const [refusee, setRefusee] = useState(false);
  const ouverte = useRef<Window | null>(null);

  const fermer = useCallback(() => {
    const courante = ouverte.current;
    ouverte.current = null;
    setFenetre(null);
    try {
      courante?.close();
    } catch {
      // Déjà fermée par la personne : il n'y a rien à faire.
    }
  }, []);

  // Le volet peut se fermer, ou le commercial changer de piste, pendant que la
  // fenêtre flotte. Elle ne doit pas lui rester sur les bras.
  useEffect(() => fermer, [fermer]);

  const ouvrir = useCallback(
    (largeur = 420, hauteur = 520) => {
      const pip = api();
      if (!pip) {
        setRefusee(true);
        return;
      }

      // Première instruction, avant tout `await` : c'est ce qui conserve
      // l'activation du clic.
      pip
        .requestWindow({ width: largeur, height: hauteur })
        .then((creee) => {
          creee.document.title = titre;
          habiller(creee);

          // Fermeture par la croix de la fenêtre : on l'apprend par là, et
          // l'interface du volet doit alors reproposer de la rouvrir.
          creee.addEventListener('pagehide', () => {
            ouverte.current = null;
            setFenetre(null);
          });

          ouverte.current = creee;
          setFenetre(creee);
          setRefusee(false);
        })
        .catch(() => {
          // Refus du navigateur, ou geste expiré : on bascule sur le repli
          // plutôt que de laisser le commercial devant un bouton mort.
          setRefusee(true);
        });
    },
    [titre],
  );

  return {
    /** La fenêtre ouverte, dans laquelle porter le rendu. */
    fenetre,
    /** L'API existe-t-elle sur ce navigateur ? Faux sur Safari. */
    disponible: api() !== undefined,
    /** L'ouverture a été tentée et refusée : il faut montrer le repli. */
    refusee,
    ouvrir,
    fermer,
  };
}
