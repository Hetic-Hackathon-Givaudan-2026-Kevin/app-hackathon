'use client';

import { useEffect, useRef } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { Maximize2, Minimize2, Minus, X } from 'lucide-react';

/**
 * Le volet GOR, dans ses deux états.
 *
 * **Ancré** — 400 px dans le coin, au-dessus de la barre d'utilitaires. On
 * consulte sans quitter sa page, et la page reste utilisable derrière.
 *
 * **Agrandi** — une surface de travail qui se superpose à l'écran, assombrit
 * l'hôte et centre l'attention. Ce n'est plus un coup d'œil, c'est un moment
 * de travail, et la mise en page à l'intérieur change en conséquence.
 *
 * Deux règles tiennent tout le dimensionnement :
 *
 * - le volet ne dépasse jamais l'écran, d'où les `min()` et `dvh` plutôt que
 *   `vh` — sur mobile la barre d'adresse se rétracte et `100vh` déborde ;
 * - le défilement de l'hôte est gelé pendant la superposition, sinon la
 *   molette fait glisser la page derrière et on perd sa place.
 */
export default function GorPanel({
  expanded,
  onToggleExpand,
  onClose,
}: {
  expanded: boolean;
  onToggleExpand: () => void;
  onClose: () => void;
}) {
  const reduced = useReducedMotion();
  const frame = useRef<HTMLIFrameElement>(null);

  // Le défilement de l'hôte est gelé tant que la superposition est ouverte,
  // et restauré exactement comme il était — on ne force pas `auto`, qui
  // écraserait un réglage de la page.
  useEffect(() => {
    if (!expanded) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
    };
  }, [expanded]);

  // Échap réduit la superposition avant de fermer : le geste le plus courant
  // est de revenir à sa page, pas de tout perdre.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      if (expanded) onToggleExpand();
      else onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [expanded, onToggleExpand, onClose]);

  // Un clavier pressé dans l'iframe ne remonte pas jusqu'ici : le volet nous
  // envoie donc un message. On vérifie l'origine ET la fenêtre émettrice —
  // sans ces deux contrôles, n'importe quel cadre de la page pourrait piloter
  // le volet.
  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.origin) return;
      if (event.source !== frame.current?.contentWindow) return;
      if (event.data?.type !== 'gor:collapse') return;

      if (expanded) onToggleExpand();
      else onClose();
    };

    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [expanded, onToggleExpand, onClose]);

  // Ancré : une fenêtre qui monte de la barre d'utilitaires, en bas à gauche,
  // là où l'élément GOR se trouve. Jamais plus haute que l'écran.
  const docked =
    'fixed inset-x-2 top-2 bottom-12 sm:inset-x-auto sm:top-auto sm:bottom-12 sm:left-3 ' +
    'sm:h-[min(620px,calc(100dvh-5rem))] sm:w-[min(400px,calc(100vw-2rem))]';

  // Centrage par `inset-0 m-auto` et non par `translate` : Motion pilote déjà
  // `transform` pour l'entrée, et les deux se marcheraient dessus.
  const overlay =
    'fixed inset-2 sm:inset-0 sm:m-auto ' +
    'sm:h-[min(840px,calc(100dvh-4rem))] sm:w-[min(1140px,calc(100vw-4rem))]';

  return (
    <>
      {expanded && (
        <motion.button
          type="button"
          aria-label="Réduire la superposition"
          onClick={onToggleExpand}
          initial={reduced ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={reduced ? undefined : { opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-40 cursor-default bg-[#172033]/40 backdrop-blur-[2px]"
        />
      )}

      <motion.section
        initial={reduced ? false : { opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        exit={reduced ? undefined : { opacity: 0, y: 16 }}
        transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
        aria-label="Opportunity Radar"
        aria-modal={expanded}
        role={expanded ? 'dialog' : undefined}
        className={`z-50 flex flex-col overflow-hidden rounded-xl border border-black/10 bg-[#f4f4f4] shadow-[0_18px_40px_rgba(15,23,42,0.28)] ${
          expanded ? overlay : docked
        }`}
      >
        <header className="flex h-9 shrink-0 items-center gap-2 bg-[#172033] px-3 text-white">
          <span className="size-1.5 rounded-full bg-[#E6F03C]" />
          <h2 className="text-[13px] font-medium">Opportunity Radar</h2>
          <div className="ml-auto flex items-center gap-0.5">
            <button
              type="button"
              onClick={onToggleExpand}
              aria-label={expanded ? 'Réduire le volet' : 'Agrandir le volet'}
              className="hidden rounded p-1 text-white/70 transition-colors hover:bg-white/10 hover:text-white sm:block"
            >
              {expanded ? <Minimize2 size={13} /> : <Maximize2 size={13} />}
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Réduire dans la barre"
              className="rounded p-1 text-white/70 transition-colors hover:bg-white/10 hover:text-white"
            >
              <Minus size={13} />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Fermer le volet"
              className="rounded p-1 text-white/70 transition-colors hover:bg-white/10 hover:text-white"
            >
              <X size={13} />
            </button>
          </div>
        </header>

        {/* `min-h-0` : sans lui l'iframe pousse le conteneur flex au-delà de
            sa hauteur, et c'est la page qui déborde au lieu du volet qui
            défile. Le contenu, lui, isole son défilement du nôtre. */}
        <iframe
          ref={frame}
          src="/embed"
          title="Opportunity Radar"
          className="min-h-0 w-full flex-1 border-0 bg-[#e2e2e2]"
        />
      </motion.section>
    </>
  );
}
