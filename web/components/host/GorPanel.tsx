'use client';

import { ouvrirAide } from '@/lib/embed-store';
import { useEffect } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import {
  CircleQuestionMark,
  Maximize2,
  Minimize2,
  Minus,
  X,
} from 'lucide-react';
import EmbedChrome from '@/components/embed/EmbedChrome';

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
 * Le contenu est monté directement dans la page. Il a longtemps vécu dans une
 * iframe, ce qui obligeait à un pont de messages pour la seule touche Échap —
 * un événement clavier déclenché dans un cadre ne remonte pas à la page qui
 * l'héberge. Plus de cadre, plus de pont : l'écouteur ci-dessous suffit.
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

  // Ancré : une fenêtre qui monte de la barre d'utilitaires, en bas à gauche,
  // là où l'élément GOR se trouve. Jamais plus haute que l'écran.
  const docked =
    // Sur téléphone, le volet occupe l'écran et s'arrête **au-dessus** de la
    // barre GOR : à `bottom-12` son bord inférieur passait dessous, et le
    // contenu semblait coupé net au lieu de se terminer.
    'fixed inset-x-2 top-2 bottom-[4.25rem] sm:inset-x-auto sm:top-auto sm:bottom-12 sm:left-3 ' +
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
        aria-label="Givaudan Opportunity Radar"
        aria-modal={expanded}
        role={expanded ? 'dialog' : undefined}
        className={`z-50 flex flex-col overflow-hidden rounded-[24px] border border-black/5 bg-canvas shadow-[0_18px_40px_rgba(15,23,42,0.28)] ${
          expanded ? overlay : docked
        }`}
      >
        <header className="relative flex h-12 shrink-0 items-center gap-2 overflow-hidden bg-[#172033] px-3.5 text-white">
          {/* Un halo coloré sous le titre : la signature de GOR, qui le
              distingue de la console autour au premier coup d'œil. */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-90"
            style={{
              background:
                'radial-gradient(60% 140% at 0% 0%, rgba(123,92,240,0.55), transparent 70%), radial-gradient(50% 160% at 100% 100%, rgba(255,63,128,0.45), transparent 70%)',
            }}
          />
          {/* La marque : un petit radar rose, le même que sur la carte
              « Relancer l'analyse » de l'accueil. */}
          <span
            aria-hidden="true"
            className="relative size-[20px] shrink-0 rounded-full"
            style={{
              background:
                'radial-gradient(circle, #ff3f80 0 2.5px, transparent 3px), radial-gradient(circle, transparent 5px, #ff86ae 5.5px 6.5px, transparent 7px), radial-gradient(circle, #ffd5e2 0 9px)',
            }}
          />
          <h2 className="relative truncate text-[14px] font-medium tracking-[-0.02em]">
            Givaudan Opportunity Radar
          </h2>
          {/* Juste à côté du nom : la question que se pose tout le monde en
              découvrant l'outil. Elle doit être là où on la cherche, pas dans
              un menu. */}
          <button
            type="button"
            onClick={ouvrirAide}
            aria-label="À quoi ça sert ?"
            className="relative inline-flex shrink-0 items-center gap-1 rounded-full bg-white/15 px-2 py-0.5 text-[11px] text-white/85 transition-colors hover:bg-white/25 hover:text-white"
          >
            <CircleQuestionMark size={11} />
            {expanded && <span>À quoi ça sert ?</span>}
          </button>
          <div className="relative ml-auto flex shrink-0 items-center gap-0.5">
            <button
              type="button"
              onClick={onToggleExpand}
              aria-label={expanded ? 'Réduire le volet' : 'Agrandir le volet'}
              className="hidden rounded-full p-1.5 text-white/70 transition-colors hover:bg-white/15 hover:text-white sm:block"
            >
              {expanded ? <Minimize2 size={13} /> : <Maximize2 size={13} />}
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Réduire dans la barre"
              className="rounded-full p-1.5 text-white/70 transition-colors hover:bg-white/15 hover:text-white"
            >
              <Minus size={13} />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Fermer le volet"
              className="rounded-full p-1.5 text-white/70 transition-colors hover:bg-white/15 hover:text-white"
            >
              <X size={13} />
            </button>
          </div>
        </header>

        {/* `min-h-0` : sans lui le contenu pousse le conteneur flex au-delà
            de sa hauteur, et c'est la page qui déborde au lieu du volet qui
            défile. Le contenu, lui, isole son défilement du nôtre. */}
        <EmbedChrome />
      </motion.section>
    </>
  );
}
