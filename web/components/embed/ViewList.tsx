'use client';

import { useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { Moon } from 'lucide-react';
import EmbedRail from '@/components/embed/EmbedRail';
import PisteCard from '@/components/embed/PisteCard';
import ProspectCard from '@/components/embed/ProspectCard';
import {
  openDeblocage,
  setSegment,
  statutOf,
  useGorState,
} from '@/lib/embed-store';
import type { Segment } from '@/lib/embed-store';
import type { PisteSummary } from '@/lib/embed';
import type { RailItem } from '@/components/embed/EmbedRail';
import { RAISON_ECART, getEcartes, getProspects } from '@/lib/prospects';
import { situationsBloquees } from '@/lib/ponts';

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
    <p className="rounded-[18px] bg-white/70 px-3 py-6 text-center text-[12px] leading-relaxed text-[#667085]">
      {text}
    </p>
  );
}

function SegmentToggle({
  segment,
  clients,
  prospects,
}: {
  segment: Segment;
  clients: number;
  prospects: number;
}) {
  const items: { key: Segment; label: string; count: number }[] = [
    { key: 'clients', label: 'Clients Givaudan', count: clients },
    { key: 'prospects', label: 'Prospects', count: prospects },
  ];

  // Collé en haut de la zone qui défile : on garde l'interrupteur sous la
  // main même au bas d'une longue liste. Fond plein, sinon les cartes se
  // voient au travers en passant dessous.
  return (
    <div className="sticky -top-3 z-10 -mx-3 -mt-3 mb-2 bg-canvas px-3 pt-3 pb-2">
      <div
        role="tablist"
        aria-label="Type de pistes"
        className="grid grid-cols-2 gap-0.5 rounded-full bg-black/5 p-0.5"
      >
        {items.map((item) => {
          const active = segment === item.key;
          return (
            <button
              key={item.key}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setSegment(item.key)}
              className={`inline-flex min-w-0 items-center justify-center gap-1 rounded-full px-1.5 py-1.5 text-[12px] font-medium whitespace-nowrap transition-colors ${
                active
                  ? 'bg-[#172033] text-white shadow-[0_1px_2px_rgba(15,23,42,0.15)]'
                  : 'text-[#667085] hover:text-[#172033]'
              }`}
            >
              <span className="truncate">{item.label}</span>
              <span
                className={`shrink-0 rounded-full px-1.5 text-[10.5px] tabular-nums ${
                  active ? 'bg-lime text-[#172033]' : 'bg-black/5'
                }`}
              >
                {item.count}
              </span>
            </button>
          );
        })}
      </div>
    </div>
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
    const dormantes = situationsBloquees();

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

        {dormantes.length > 0 && (
          <div className="mt-4">
            <h3 className="mb-1.5 flex items-center gap-1.5 px-0.5 text-[12px] font-medium">
              <Moon size={12} />
              Ce que le marché change chez vos clients
            </h3>
            <p className="mb-2 px-0.5 text-[11px] leading-relaxed text-[#667085]">
              Des opportunités qui dorment, et un fait public qui donne une
              raison de rappeler.
            </p>
            <ul className="flex flex-col gap-1.5">
              {dormantes.map((situation, index) => (
                <motion.li
                  key={situation.opportunityId}
                  {...appear(prospects.length + index)}
                >
                  <button
                    type="button"
                    onClick={() => openDeblocage(situation.opportunityId)}
                    className={`block w-full rounded-[18px] p-3 text-left transition-colors ${
                      state.deblocage === situation.opportunityId
                        ? 'bg-white shadow-[0_0_0_1.5px_#172033,0_10px_24px_-12px_rgba(23,32,51,0.35)]'
                        : 'bg-white/60 hover:bg-white'
                    }`}
                  >
                    <span
                      className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-medium ${'bg-amber-100 text-amber-800'}`}
                    >
                      Sans nouvelle depuis {situation.moisSansSignal} mois
                    </span>
                    <p className="mt-1.5 text-[14px] leading-snug font-medium">
                      {situation.clientName}
                    </p>
                    <p
                      className={`mt-0.5 text-[12px] leading-relaxed ${'text-[#667085]'}`}
                    >
                      {situation.title}
                    </p>
                  </button>
                </motion.li>
              ))}
            </ul>
          </div>
        )}

        {ecartes.length > 0 && (
          <details className="mt-3 rounded-[18px] bg-white/70 px-3 py-2.5">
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

  // La vue « Pistes » est coupée en deux : les clients de Givaudan (le
  // portefeuille) d'un côté, les prospects (hors portefeuille) de l'autre.
  // Les deux ne se lisent pas pareil : une piste client s'appuie sur des
  // données internes, un prospect sur des annonces publiques.
  const segmentToggle = view === 'explorer' && (
    <SegmentToggle
      segment={state.segment}
      clients={
        data.summaries.filter((summary) => {
          const statut = statutOf(state, summary.id);
          return statut === 'nouveau' || statut === 'consulte';
        }).length
      }
      prospects={getProspects().length}
    />
  );

  if (view === 'explorer' && state.segment === 'prospects') {
    const prospects = getProspects();
    return (
      <>
        {segmentToggle}
        <p className="mb-2 px-0.5 text-[11px] leading-relaxed text-[#667085]">
          Entreprises hors portefeuille, repérées dans des sources publiques.
          Chaque signal porte sa source et son lien.
        </p>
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
      </>
    );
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
      {segmentToggle}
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
                  ? 'bg-white text-[#172033] shadow-[0_0_0_1px_rgba(0,0,0,0.08)]'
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
