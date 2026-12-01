'use client';

import { useEffect } from 'react';

/**
 * Le volet parle à son hôte.
 *
 * Un événement clavier déclenché dans une iframe ne remonte pas à la page qui
 * l'héberge : sans ce pont, Échap ne ferait rien dès que l'utilisateur a
 * cliqué dans GOR, ce qui est le cas une seconde après l'ouverture.
 *
 * On envoie donc un message explicite. `window.location.origin` en cible, et
 * non `'*'` : un message diffusé à toutes les origines serait lisible par
 * n'importe quelle page qui nous cadre.
 *
 * En production, l'hôte est Salesforce et son origine diffère de la nôtre :
 * elle devra être passée au composant Lightning et transmise ici, jamais
 * devinée.
 */
export default function EmbedKeys() {
  useEffect(() => {
    if (window.parent === window) return;

    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      window.parent.postMessage({ type: 'gor:collapse' }, window.origin);
    };

    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return null;
}
