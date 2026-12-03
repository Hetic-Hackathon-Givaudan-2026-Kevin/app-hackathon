'use client';

import { Archive, BriefcaseBusiness, Globe, Radar } from 'lucide-react';
import { goTo, statutOf, useGorState } from '@/lib/embed-store';
import type { Vue } from '@/lib/embed-store';
import type { PisteSummary } from '@/lib/embed';
import { getVeilleStats } from '@/lib/prospects';

/**
 * Les vues du volet (§5.4).
 *
 * Deux vues principales — les pistes à explorer, les préparations déjà
 * produites — et une troisième d'historique, où les pistes mises de côté et
 * écartées restent consultables : rien n'est supprimé.
 *
 * La barre existe dans deux tailles, parce que le volet aussi. **Ancrée**,
 * elle est un sélecteur de trois pastilles : on voit où l'on est et combien
 * il reste. **Agrandie**, elle devient une colonne de pastilles, une par vue,
 * avec son icône et son compteur.
 */

export interface NavCounts {
  explorer: number;
  veille: number;
  preparations: number;
  historique: number;
}

const VIEWS = [
  {
    key: 'explorer' as Vue,
    icon: Radar,
    label: 'Pistes à explorer',
    short: 'Pistes',
  },
  {
    key: 'veille' as Vue,
    icon: Globe,
    label: 'Veille marché',
    short: 'Veille',
  },
  {
    key: 'preparations' as Vue,
    icon: BriefcaseBusiness,
    label: 'Mes préparations',
    short: 'Préparations',
  },
  {
    key: 'historique' as Vue,
    icon: Archive,
    label: 'Historique',
    short: 'Historique',
  },
];

/**
 * Les compteurs des trois vues, dérivés du statut de chaque piste.
 *
 * Le compteur « pistes » ne compte que ce qui reste à décider : une piste
 * prise en charge, mise de côté ou écartée a quitté la file.
 */
export function useNavCounts(
  summaries: PisteSummary[],
  preparationsOf: (pisteId: string) => number,
): NavCounts {
  const state = useGorState();

  let explorer = 0;
  let preparations = 0;
  let historique = 0;

  for (const summary of summaries) {
    const statut = statutOf(state, summary.id);
    if (statut === 'nouveau' || statut === 'consulte') explorer += 1;
    else if (statut === 'pris_en_charge')
      preparations += preparationsOf(summary.id);
    else historique += 1;
  }

  return {
    veille: getVeilleStats().retenus,
    explorer,
    preparations,
    historique,
  };
}

export default function EmbedNav({
  counts,
  variant,
}: {
  counts: NavCounts;
  variant: 'compact' | 'full';
}) {
  // Une vue reste active pendant qu'on consulte ce qu'elle contient : la
  // fiche d'une piste appartient aux pistes, une préparation aux préparations.
  const { vue } = useGorState();

  if (variant === 'compact') {
    return (
      <nav
        aria-label="Vues de GOR"
        className="flex gap-0.5 rounded-full bg-black/5 p-0.5"
      >
        {VIEWS.map((view) => {
          const active = vue === view.key;
          const count = counts[view.key];

          return (
            <button
              key={view.key}
              type="button"
              onClick={() => goTo(view.key)}
              aria-current={active ? 'page' : undefined}
              className={`flex min-w-0 flex-auto items-center justify-center gap-1 rounded-full px-1.5 py-1.5 text-[12px] font-medium whitespace-nowrap transition-colors ${
                active
                  ? 'bg-[#172033] text-white shadow-[0_2px_6px_-2px_rgba(23,32,51,0.5)]'
                  : 'text-[#667085] hover:text-[#172033]'
              }`}
            >
              <span>{view.short}</span>
              {count > 0 && (
                <span
                  className={`shrink-0 rounded-full px-1.5 text-[11px] tabular-nums ${
                    active ? 'bg-lime text-[#172033]' : 'bg-black/5'
                  }`}
                >
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </nav>
    );
  }

  return (
    <nav aria-label="Vues de GOR" className="flex flex-col gap-0.5">
      {VIEWS.map((view) => {
        const active = vue === view.key;
        const count = counts[view.key];

        return (
          <button
            key={view.key}
            type="button"
            onClick={() => goTo(view.key)}
            aria-current={active ? 'page' : undefined}
            className={`flex w-full items-center gap-2.5 rounded-full px-3 py-2 text-left transition-colors ${
              active ? 'bg-white' : 'hover:bg-white/60'
            }`}
          >
            <view.icon
              size={14}
              className={`shrink-0 ${
                active ? 'text-[#172033]' : 'text-[#667085]'
              }`}
            />
            <span className="min-w-0 flex-1">
              <span className="flex items-center gap-2">
                <span
                  className={`truncate text-[13px] ${
                    active ? 'font-medium text-[#172033]' : 'text-[#172033]'
                  }`}
                >
                  {view.label}
                </span>
                {count > 0 && (
                  <span
                    className={`ml-auto shrink-0 rounded-full px-1.5 text-[11px] font-medium tabular-nums ${
                      active
                        ? 'bg-lime text-[#172033]'
                        : 'bg-black/5 text-[#667085]'
                    }`}
                  >
                    {count}
                  </span>
                )}
              </span>
            </span>
          </button>
        );
      })}
    </nav>
  );
}
