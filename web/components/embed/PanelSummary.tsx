'use client';

import { motion, useReducedMotion } from 'motion/react';
import { ArrowRight } from 'lucide-react';
import { openPiste } from '@/lib/embed-store';
import { ORIGIN_LABEL, ORIGIN_SYSTEM } from '@/lib/pistes';
import type { Origin } from '@/lib/pistes';
import type { PortfolioSummary } from '@/lib/embed';

/**
 * Ce que l'analyse vient de produire, montré pendant qu'aucune piste n'est
 * ouverte.
 *
 * N'apparaît que dans l'état agrandi, où la colonne de droite serait sinon
 * vide. Elle y répond à deux questions qu'un commercial pose toujours en
 * premier : **d'où viennent ces signaux**, et **qu'est-ce que GOR n'a pas
 * remonté**. Le second chiffre compte autant que le premier : un outil qui
 * ne filtre rien ne décide rien.
 */

const ORDER: Origin[] = ['commercial', 'historique', 'technique', 'marche'];

export default function PanelSummary({
  summary,
}: {
  summary: PortfolioSummary;
}) {
  const reduced = useReducedMotion();
  const max = Math.max(1, ...ORDER.map((origin) => summary.origins[origin]));

  const appear = (index: number) =>
    reduced
      ? {}
      : {
          initial: { opacity: 0, y: 10 },
          animate: { opacity: 1, y: 0 },
          transition: {
            duration: 0.4,
            delay: index * 0.07,
            ease: [0.22, 1, 0.36, 1] as const,
          },
        };

  return (
    <div className="mx-auto w-full max-w-[520px]">
      <motion.div {...appear(0)}>
        <p className="text-[17px] leading-snug font-medium">
          {summary.pistes} pistes retenues sur votre portefeuille
        </p>
        <p className="mt-1 text-[13px] leading-relaxed text-[#667085]">
          {summary.signaux} signaux rapprochés sur {summary.comptes} comptes.{' '}
          {summary.declassees} sujets ont été déclassés faute de preuves
          suffisantes.
        </p>
      </motion.div>

      <motion.div {...appear(1)} className="mt-4 rounded-xl bg-[#f4f4f4] p-4">
        <p className="text-[12px] font-medium text-[#667085]">
          D’où viennent les signaux
        </p>
        <ul className="mt-2.5 flex flex-col gap-2.5">
          {ORDER.map((origin) => (
            <li key={origin}>
              <div className="flex items-baseline justify-between gap-2 text-[12px]">
                <span className="truncate">
                  {ORIGIN_LABEL[origin]}
                  <span className="ml-1.5 text-[11px] text-[#667085]">
                    {ORIGIN_SYSTEM[origin]}
                  </span>
                </span>
                <span className="shrink-0 text-[#667085] tabular-nums">
                  {summary.origins[origin]}
                </span>
              </div>
              <div className="mt-1 h-1.5 rounded-full bg-white">
                <motion.div
                  className="h-1.5 rounded-full bg-[#172033]"
                  initial={reduced ? false : { width: 0 }}
                  animate={{
                    width: `${(summary.origins[origin] / max) * 100}%`,
                  }}
                  transition={{ duration: 0.6, delay: 0.3, ease: 'easeOut' }}
                />
              </div>
            </li>
          ))}
        </ul>
      </motion.div>

      <motion.div {...appear(2)} className="mt-3">
        <p className="text-[12px] font-medium text-[#667085]">
          Les plus pertinentes
        </p>
        <ul className="mt-2 flex flex-col gap-1.5">
          {summary.top.map((piste) => (
            <li key={piste.id}>
              <button
                type="button"
                onClick={() => openPiste(piste.id)}
                className="group flex w-full items-center gap-2 rounded-xl bg-[#f4f4f4] px-3 py-2.5 text-left transition-colors hover:bg-white"
              >
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13px] font-medium">
                    {piste.title}
                  </span>
                  <span className="block text-[11px] text-[#667085]">
                    {piste.clients} clients concernés
                  </span>
                </span>
                <ArrowRight
                  size={14}
                  className="shrink-0 text-[#667085] transition-transform group-hover:translate-x-0.5"
                />
              </button>
            </li>
          ))}
        </ul>
      </motion.div>
    </div>
  );
}
