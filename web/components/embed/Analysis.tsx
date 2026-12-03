'use client';

import { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import {
  Check,
  Database,
  FlaskConical,
  Globe,
  Layers,
  Radar,
} from 'lucide-react';
import RadarScope from '@/components/embed/RadarScope';
import { markAnalysed } from '@/lib/embed-store';

/**
 * Le calcul, montré pendant qu'il se fait.
 *
 * C'est le moment où GOR cesse d'être une promesse. Le commercial voit
 * **d'où viennent les données** — Salesforce pour les comptes qu'il a le
 * droit de voir, Pegasus pour la qualification et les briefs, Atlas pour le
 * suivi technique, la veille pour le marché — puis les deux étapes qui font
 * le travail : rapprocher les signaux, qualifier les pistes.
 *
 * Les six étapes sont celles du pipeline du cahier des charges (§11.2),
 * resserrées à ce qui se montre. Les nombres affichés sont les vrais : ils
 * sont comptés dans les données et passés en propriété.
 *
 */

export interface AnalysisCounts {
  comptes: number;
  comptesConcernes: number;
  historique: number;
  technique: number;
  marche: number;
  signaux: number;
  pistes: number;
  declassees: number;
}

// Six étapes en 1,4 seconde, puis 0,25 seconde pour l'onde de fin du radar :
// moins de 2 secondes en tout. On voit que GOR croise plusieurs sources sans
// faire attendre quelqu'un qui ouvre le volet entre deux rendez-vous.
const DELAY = 240;
const FIN = 250;

export default function Analysis({
  counts,
  onDone,
}: {
  counts: AnalysisCounts;
  onDone: () => void;
}) {
  const reduced = useReducedMotion();

  const steps = [
    {
      icon: Database,
      source: 'Salesforce',
      label: 'Comptes et fiches clients autorisés',
      result: `${counts.comptes} comptes lus`,
      note: null,
    },
    {
      icon: Layers,
      source: 'Pegasus',
      label: 'Qualification commerciale, briefs, historique',
      result: `${counts.historique} éléments retenus`,
      note: null,
    },
    {
      icon: FlaskConical,
      source: 'Atlas',
      label: 'Suivi technique et tâches de projet',
      result: `${counts.technique} éléments retenus`,
      note: null,
    },
    {
      icon: Globe,
      source: 'Veille marché',
      label: 'Études, tendances et lancements sectoriels',
      result: `${counts.marche} publications`,
      note: null,
    },
    {
      icon: Radar,
      source: 'Rapprochement',
      label: 'Signaux internes et externes croisés',
      result: `${counts.signaux} signaux rapprochés`,
      note: null,
    },
    {
      icon: Check,
      source: 'Qualification',
      label: 'Pertinence, solidité des preuves, actualité',
      result: `${counts.pistes} pistes retenues`,
      note: `${counts.declassees} sujets déclassés, preuves insuffisantes`,
    },
  ];

  // `done` est le nombre d'étapes terminées. Un intervalle l'incrémente ; la
  // dernière étape garde un temps d'affichage avant que le volet ne bascule.
  const [done, setDone] = useState(0);

  useEffect(() => {
    if (reduced) {
      markAnalysed();
      onDone();
      return;
    }

    const tick = setInterval(() => {
      setDone((value) => (value >= steps.length ? value : value + 1));
    }, DELAY);

    return () => clearInterval(tick);
    // Les étapes sont recomposées à chaque rendu mais leur nombre est fixe.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduced, onDone]);

  useEffect(() => {
    if (done < steps.length) return;
    const end = setTimeout(() => {
      markAnalysed();
      onDone();
      // Le temps de l'onde de fin du radar.
    }, FIN);
    return () => clearTimeout(end);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [done, onDone]);

  const skip = () => {
    markAnalysed();
    onDone();
  };

  const progress = Math.round((done / steps.length) * 100);

  return (
    <motion.div
      initial={reduced ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={reduced ? undefined : { opacity: 0 }}
      transition={{ duration: 0.15 }}
      role="status"
      aria-live="polite"
      aria-label="Analyse en cours"
      className="flex min-h-0 flex-1 flex-col bg-canvas text-[#172033]"
    >
      <div className="flex min-h-0 flex-1 flex-col px-5 py-4 @5xl:px-8 @5xl:py-10">
        <div className="relative mx-auto flex min-h-0 w-full max-w-[560px] flex-1 flex-col">
          <button
            type="button"
            onClick={skip}
            className="absolute top-0 right-0 z-10 shrink-0 rounded-full px-2.5 py-1 text-[12px] text-[#667085] transition-colors hover:bg-white hover:text-[#172033]"
          >
            Passer
          </button>

          <div className="flex shrink-0 flex-col items-center text-center">
            <RadarScope found={done} finished={done >= steps.length} />
            <p className="mt-3 text-[17px] leading-snug tracking-[-0.02em] text-balance @5xl:mt-5 @5xl:text-[22px]">
              {done < steps.length
                ? 'Analyse de votre portefeuille'
                : 'Analyse terminée'}
            </p>
          </div>

          <div
            className="mt-3 h-0.5 shrink-0 overflow-hidden rounded-full bg-black/5 @5xl:mt-4"
            role="progressbar"
            aria-valuenow={progress}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <motion.div
              className="h-full rounded-full bg-lime"
              animate={{ width: `${progress}%` }}
              transition={{ duration: 0.12, ease: [0.22, 1, 0.36, 1] }}
            />
          </div>

          <ol className="mt-3 flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto overscroll-contain @5xl:mt-4 @5xl:gap-1.5">
            {steps.map((step, index) => {
              const state =
                index < done ? 'done' : index === done ? 'running' : 'waiting';

              return (
                <motion.li
                  key={step.source}
                  initial={reduced ? false : { opacity: 0, y: 6 }}
                  animate={{ opacity: state === 'waiting' ? 0.32 : 1, y: 0 }}
                  transition={{
                    duration: 0.15,
                    delay: reduced ? 0 : index * 0.02,
                  }}
                  className={`flex shrink-0 items-center gap-2.5 rounded-[18px] px-3 py-2 transition-colors @5xl:py-2.5 ${
                    state === 'running' ? 'bg-white' : 'bg-white/55'
                  }`}
                >
                  <span
                    className={`grid size-6 shrink-0 place-items-center rounded-full ${
                      state === 'done'
                        ? 'bg-lime text-[#172033]'
                        : 'bg-black/5 text-[#667085]'
                    }`}
                  >
                    {state === 'done' ? (
                      <Check size={12} strokeWidth={3} />
                    ) : (
                      <step.icon size={12} />
                    )}
                  </span>

                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[12px] font-medium @5xl:text-[13px]">
                      {step.source}
                    </span>
                    <span className="block truncate text-[11px] text-[#667085] @5xl:text-[12px]">
                      {state === 'done' && step.note ? step.note : step.label}
                    </span>
                  </span>

                  <span className="shrink-0 text-right text-[11px] tabular-nums @5xl:text-[12px]">
                    {state === 'done' ? (
                      <motion.span
                        initial={reduced ? false : { opacity: 0, x: 4 }}
                        animate={{ opacity: 1, x: 0 }}
                        className="rounded-full bg-lime px-2 py-0.5 font-medium text-[#172033]"
                      >
                        {step.result}
                      </motion.span>
                    ) : state === 'running' ? (
                      <span className="text-[#ff3f80]">en cours…</span>
                    ) : (
                      <span className="text-[#667085]">en attente</span>
                    )}
                  </span>
                </motion.li>
              );
            })}
          </ol>

          <p className="mt-3 shrink-0 text-center text-[11px] leading-relaxed text-[#667085]">
            GOR ne lit que vos comptes. Chaque signal garde sa source et sa
            date.
          </p>
        </div>
      </div>
    </motion.div>
  );
}
