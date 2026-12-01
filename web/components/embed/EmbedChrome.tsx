'use client';

import { useCallback } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { RotateCcw } from 'lucide-react';
import Analysis from '@/components/embed/Analysis';
import EmbedKeys from '@/components/embed/EmbedKeys';
import EmbedNav, { useNavCounts } from '@/components/embed/EmbedNav';
import ViewList from '@/components/embed/ViewList';
import { markAnalysed, replayAnalysis, useGorState } from '@/lib/embed-store';
import type { AnalysisCounts } from '@/components/embed/Analysis';
import type { ViewData } from '@/components/embed/ViewList';

/**
 * La charpente du volet.
 *
 * Elle tient deux choses.
 *
 * **Le moment du calcul.** À l'ouverture, le volet ne montre pas une liste :
 * il montre le travail. Les sources sont lues l'une après l'autre, les
 * signaux rapprochés, les pistes qualifiées — puis les données tombent. Le
 * contenu n'est monté qu'à la fin, ce qui fait que son apparition en cascade
 * est la vraie, et non une imitation jouée par-dessus un écran déjà rendu.
 *
 * **Les deux largeurs.** Une seule mise en page sert les deux états, et c'est
 * la largeur réelle du cadre qui décide. Ancré, la liste est la page et la
 * navigation tient en trois pastilles. Agrandi, la colonne de gauche apparaît
 * avec les vues détaillées, leurs compteurs et les filtres, et le détail
 * s'installe à côté. Aucun code ne connaît l'état du volet — il n'y a donc
 * rien à synchroniser.
 */
export default function EmbedChrome({
  data,
  counts,
  children,
}: {
  data: ViewData;
  counts: AnalysisCounts;
  children: React.ReactNode;
}) {
  const state = useGorState();
  const reduced = useReducedMotion();

  // Une piste prise en charge compte autant de préparations que de clients
  // retenus ; tant que le commercial n'a rien choisi, on prend ceux qui sont
  // préparables.
  const preparationsOf = useCallback(
    (pisteId: string) =>
      (state.selection[pisteId] ?? data.byPiste[pisteId] ?? []).length,
    [state.selection, data.byPiste],
  );

  const navCounts = useNavCounts(data.summaries, preparationsOf);

  const done = useCallback(() => markAnalysed(), []);

  return (
    <div className="flex h-dvh overflow-hidden bg-[#e2e2e2] text-[#172033]">
      <EmbedKeys />

      <AnimatePresence mode="wait">
        {!state.analysed ? (
          <Analysis key="analyse" counts={counts} onDone={done} />
        ) : (
          <motion.div
            key="volet"
            initial={reduced ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.25 }}
            className="flex min-h-0 min-w-0 flex-1"
          >
            <aside className="hidden w-[320px] shrink-0 flex-col border-r border-black/5 md:flex">
              <div className="shrink-0 border-b border-black/5 px-3 py-3">
                <p className="px-0.5 text-[13px] font-medium">
                  {counts.pistes} pistes détectées
                </p>
                <p className="mt-0.5 px-0.5 text-[11px] leading-snug text-[#667085]">
                  {counts.signaux} signaux rapprochés sur{' '}
                  {counts.comptesConcernes} comptes · {counts.declassees} sujets
                  déclassés
                </p>
                <div className="mt-2.5">
                  <EmbedNav counts={navCounts} variant="full" />
                </div>
              </div>

              <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 py-3">
                <ViewList data={data} />
              </div>

              <div className="shrink-0 border-t border-black/5 px-3 py-2">
                <button
                  type="button"
                  onClick={replayAnalysis}
                  className="inline-flex items-center gap-1.5 rounded-full px-2 py-1 text-[11px] text-[#667085] transition-colors hover:bg-white hover:text-[#172033]"
                >
                  <RotateCcw size={11} />
                  Relancer l’analyse
                </button>
              </div>
            </aside>

            <main className="flex min-h-0 min-w-0 flex-1 flex-col">
              {children}
            </main>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
