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

const DELAY = 820;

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
      // Assez long pour voir le cœur se défaire en pistes et les sujets
      // déclassés sortir du champ.
    }, 1700);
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
      transition={{ duration: 0.2 }}
      role="status"
      aria-live="polite"
      aria-label="Analyse en cours"
      className="flex min-h-0 flex-1 flex-col bg-[#172033] text-white"
    >
      <div className="flex min-h-0 flex-1 flex-col px-5 py-6 @5xl:px-8 @5xl:py-10">
        <div className="mx-auto flex min-h-0 w-full max-w-[560px] flex-1 flex-col">
          <div className="flex items-start gap-3">
            <span className="relative grid size-8 shrink-0 place-items-center rounded-full bg-[#E6F03C]">
              <Radar size={16} className="text-[#172033]" />
              {done < steps.length && (
                <motion.span
                  aria-hidden="true"
                  className="absolute inset-0 rounded-full ring-2 ring-[#E6F03C]"
                  animate={{ opacity: [0.6, 0], scale: [1, 1.9] }}
                  transition={{
                    duration: 1.4,
                    repeat: Infinity,
                    ease: 'easeOut',
                  }}
                />
              )}
            </span>
            <div className="min-w-0">
              <p className="text-[15px] leading-snug font-medium text-balance @5xl:text-[17px]">
                {done < steps.length
                  ? 'Analyse de votre portefeuille'
                  : 'Analyse terminée'}
              </p>
              <p className="mt-0.5 text-[12px] leading-relaxed text-white/55 @5xl:text-[13px]">
                GOR lit vos comptes, croise les signaux et ne garde que ce qui
                tient.
              </p>
            </div>
            <button
              type="button"
              onClick={skip}
              className="ml-auto shrink-0 rounded-full px-2.5 py-1 text-[12px] text-white/50 transition-colors hover:bg-white/10 hover:text-white"
            >
              Passer
            </button>
          </div>

          <div
            className="mt-4 h-0.5 shrink-0 overflow-hidden rounded-full bg-white/10"
            role="progressbar"
            aria-valuenow={progress}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <motion.div
              className="h-full rounded-full bg-[#E6F03C]"
              animate={{ width: `${progress}%` }}
              transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
            />
          </div>

          <ol className="defilement-clair mt-4 flex min-h-0 flex-1 flex-col gap-1.5 overflow-y-auto overscroll-contain">
            {steps.map((step, index) => {
              const state =
                index < done ? 'done' : index === done ? 'running' : 'waiting';

              return (
                <motion.li
                  key={step.source}
                  initial={reduced ? false : { opacity: 0, y: 6 }}
                  animate={{ opacity: state === 'waiting' ? 0.32 : 1, y: 0 }}
                  transition={{
                    duration: 0.3,
                    delay: reduced ? 0 : index * 0.05,
                  }}
                  className={`flex shrink-0 items-center gap-2.5 rounded-xl px-3 py-2.5 transition-colors ${
                    state === 'running' ? 'bg-white/10' : 'bg-white/[0.04]'
                  }`}
                >
                  <span
                    className={`grid size-6 shrink-0 place-items-center rounded-full ${
                      state === 'done'
                        ? 'bg-[#E6F03C] text-[#172033]'
                        : 'bg-white/10 text-white/70'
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
                    <span className="block truncate text-[11px] text-white/50 @5xl:text-[12px]">
                      {state === 'done' && step.note ? step.note : step.label}
                    </span>
                  </span>

                  <span className="shrink-0 text-right text-[11px] tabular-nums @5xl:text-[12px]">
                    {state === 'done' ? (
                      <motion.span
                        initial={reduced ? false : { opacity: 0, x: 4 }}
                        animate={{ opacity: 1, x: 0 }}
                        className="text-[#E6F03C]"
                      >
                        {step.result}
                      </motion.span>
                    ) : state === 'running' ? (
                      <span className="text-white/40">en cours…</span>
                    ) : (
                      <span className="text-white/25">en attente</span>
                    )}
                  </span>
                </motion.li>
              );
            })}
          </ol>

          <p className="mt-3 shrink-0 text-[11px] leading-relaxed text-white/35">
            GOR ne lit que vos comptes. Chaque signal garde sa source et sa
            date.
          </p>
        </div>
      </div>
    </motion.div>
  );
}
