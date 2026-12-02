'use client';

import { useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import EmbedRail from '@/components/embed/EmbedRail';
import PisteCard from '@/components/embed/PisteCard';
import ProspectCard from '@/components/embed/ProspectCard';
import { statutOf, useGorState } from '@/lib/embed-store';
import type { PisteSummary } from '@/lib/embed';
import type { RailItem } from '@/components/embed/EmbedRail';
import { RAISON_ECART, getEcartes, getProspects } from '@/lib/prospects';

/**
 * La liste de la vue courante.
 *
 * Un seul composant sert les deux états du volet : **ancré**, il est la page
 * entière ; **agrandi**, il devient la colonne de gauche. La vue affichée se
 * lit dans l'état partagé, pas dans une propriété, pour que la colonne et la
 * page ne puissent jamais diverger.
 *
 * Les filtres, eux, n'apparaissent qu'agrandi (`@3xl:`). Ancré, la place sert
 * d'abord à lire les pistes ; agrandi, elle sert aussi à les trier.
 */

export interface ViewData {
  summaries: PisteSummary[];
  preparations: RailItem[];
  byPiste: Record<string, string[]>;
}

type Filter = 'toutes' | 'nouvelles' | 'elevee';

const FILTERS: { key: Filter; label: string }[] = [
  { key: 'toutes', label: 'Toutes' },
  { key: 'nouvelles', label: 'Nouvelles' },
  { key: 'elevee', label: 'Pertinence élevée' },
];

function Empty({ text }: { text: string }) {
  return (
    <p className="rounded-xl bg-[#f4f4f4] px-3 py-6 text-center text-[12px] leading-relaxed text-[#667085]">
      {text}
    </p>
  );
}

export default function ViewList({ data }: { data: ViewData }) {
  const state = useGorState();
  const reduced = useReducedMotion();
  const [filter, setFilter] = useState<Filter>('toutes');

  const view = state.vue;

  // L'apparition en cascade : chaque carte arrive avec un léger décalage,
  // juste après l'analyse. C'est le moment où les données « tombent » dans le
  // volet, et il doit se voir.
  const appear = (index: number) =>
    reduced
      ? {}
      : {
          initial: { opacity: 0, y: 8 },
          animate: { opacity: 1, y: 0 },
          transition: {
            duration: 0.34,
            delay: Math.min(index, 8) * 0.045,
            ease: [0.22, 1, 0.36, 1] as const,
          },
        };

  // La veille a sa propre matière : des entreprises hors portefeuille, et ce
  // que le moteur a refusé de remonter. Les écartés sont affichés en bas, à
  // l'image des « sujets déclassés » de l'analyse interne — un moteur qui
  // remonte tout ne vaut rien.
  if (view === 'veille') {
    const prospects = getProspects();
    const ecartes = getEcartes();

    return (
      <>
        {prospects.length === 0 ? (
          <Empty text="Aucun prospect retenu pour l’instant." />
        ) : (
          <ul className="flex flex-col gap-1.5">
            {prospects.map((prospect, index) => (
              <motion.li key={prospect.id} {...appear(index)}>
                <ProspectCard prospect={prospect} />
              </motion.li>
            ))}
          </ul>
        )}

        {ecartes.length > 0 && (
          <details className="mt-3 rounded-xl bg-[#f4f4f4] px-3 py-2.5">
            <summary className="cursor-pointer text-[12px] font-medium text-[#667085]">
              {ecartes.length} entreprises vues et écartées
            </summary>
            <ul className="mt-2 flex flex-col gap-1.5">
              {ecartes.map((ecarte) => (
                <li
                  key={ecarte.company}
                  className="text-[11px] leading-relaxed"
                >
                  <span className="font-medium">{ecarte.company}</span>
                  {' — '}
                  <span className="text-[#667085]">
                    {RAISON_ECART[ecarte.reason]}. {ecarte.detail}
                  </span>
                </li>
              ))}
            </ul>
          </details>
        )}
      </>
    );
  }

  if (view === 'preparations') {
    const items = data.preparations.filter((item) =>
      data.summaries.some(
        (summary) =>
          statutOf(state, summary.id) === 'pris_en_charge' &&
          (
            state.selection[summary.id] ??
            data.byPiste[summary.id] ??
            []
          ).includes(item.id),
      ),
    );

    if (items.length === 0) {
      return (
        <Empty text="Aucune préparation. Prenez une piste en charge pour en créer une." />
      );
    }

    return <EmbedRail items={items} />;
  }

  const kept = data.summaries.filter((summary) => {
    const statut = statutOf(state, summary.id);
    if (view === 'historique') {
      return statut === 'mis_de_cote' || statut === 'ecarte';
    }
    if (statut !== 'nouveau' && statut !== 'consulte') return false;
    if (filter === 'nouvelles') return statut === 'nouveau';
    if (filter === 'elevee') return summary.pertinence === 'elevee';
    return true;
  });

  return (
    <>
      {view === 'explorer' && (
        <div className="mb-2 hidden flex-wrap gap-1 @3xl:flex">
          {FILTERS.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setFilter(item.key)}
              aria-pressed={filter === item.key}
              className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors ${
                filter === item.key
                  ? 'bg-[#172033] text-white'
                  : 'bg-black/5 text-[#667085] hover:text-[#172033]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      )}

      {kept.length === 0 ? (
        <Empty
          text={
            view === 'historique'
              ? 'Rien ici pour l’instant. Les pistes que vous écartez restent consultables.'
              : 'Aucune piste ne correspond à ce filtre.'
          }
        />
      ) : (
        <ul className="flex flex-col gap-1.5">
          {kept.map((summary, index) => (
            <motion.li key={summary.id} {...appear(index)}>
              <PisteCard piste={summary} />
            </motion.li>
          ))}
        </ul>
      )}
    </>
  );
}
