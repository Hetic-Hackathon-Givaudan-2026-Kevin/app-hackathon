'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Archive, BriefcaseBusiness, Radar } from 'lucide-react';
import { statutOf, useGorState } from '@/lib/embed-store';
import type { PisteSummary } from '@/lib/embed';

/**
 * Les vues du volet (§5.4).
 *
 * Deux vues principales — les pistes à explorer, les préparations déjà
 * produites — et une troisième d'historique, où les pistes mises de côté et
 * écartées restent consultables : rien n'est supprimé.
 *
 * La barre existe dans deux tailles, parce que le volet aussi. **Ancrée**,
 * elle est un sélecteur de trois pastilles : on voit où l'on est et combien
 * il reste. **Agrandie**, elle devient une colonne qui dit aussi ce que
 * chaque vue contient — il y a la place, autant s'en servir.
 */

export interface NavCounts {
  explorer: number;
  preparations: number;
  historique: number;
}

const VIEWS = [
  {
    href: '/embed',
    icon: Radar,
    label: 'Pistes à explorer',
    short: 'Pistes',
    hint: 'Nouvelles pistes et pistes disponibles',
    key: 'explorer' as const,
  },
  {
    href: '/embed/preparations',
    icon: BriefcaseBusiness,
    label: 'Mes préparations',
    short: 'Préparations',
    hint: 'Pistes prises en charge et préparations générées',
    key: 'preparations' as const,
  },
  {
    href: '/embed/historique',
    icon: Archive,
    label: 'Historique',
    short: 'Historique',
    hint: 'Pistes mises de côté et écartées',
    key: 'historique' as const,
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

  return { explorer, preparations, historique };
}

export default function EmbedNav({
  counts,
  variant,
}: {
  counts: NavCounts;
  variant: 'compact' | 'full';
}) {
  const pathname = usePathname();

  // Une vue reste active pendant qu'on consulte ce qu'elle contient : la
  // fiche d'une piste appartient aux pistes, une préparation aux préparations.
  const activeHref = pathname.startsWith('/embed/preparations')
    ? '/embed/preparations'
    : pathname.startsWith('/embed/historique')
      ? '/embed/historique'
      : pathname.startsWith('/embed/preparation/')
        ? '/embed/preparations'
        : '/embed';

  if (variant === 'compact') {
    return (
      <nav
        aria-label="Vues de GOR"
        className="flex gap-1 rounded-full bg-black/5 p-0.5"
      >
        {VIEWS.map((view) => {
          const active = activeHref === view.href;
          const count = counts[view.key];

          return (
            <Link
              key={view.href}
              href={view.href}
              aria-current={active ? 'page' : undefined}
              className={`flex min-w-0 flex-1 items-center justify-center gap-1.5 rounded-full px-2 py-1.5 text-[12px] font-medium transition-colors ${
                active
                  ? 'bg-white text-[#172033] shadow-[0_1px_2px_rgba(15,23,42,0.08)]'
                  : 'text-[#667085] hover:text-[#172033]'
              }`}
            >
              <view.icon size={13} className="shrink-0" />
              <span className="truncate">{view.short}</span>
              {count > 0 && (
                <span
                  className={`shrink-0 rounded-full px-1.5 text-[11px] tabular-nums ${
                    active ? 'bg-[#E6F03C] text-[#172033]' : 'bg-black/5'
                  }`}
                >
                  {count}
                </span>
              )}
            </Link>
          );
        })}
      </nav>
    );
  }

  return (
    <nav aria-label="Vues de GOR" className="flex flex-col gap-0.5">
      {VIEWS.map((view) => {
        const active = activeHref === view.href;
        const count = counts[view.key];

        return (
          <Link
            key={view.href}
            href={view.href}
            aria-current={active ? 'page' : undefined}
            className={`flex items-start gap-2.5 rounded-xl px-2.5 py-2 transition-colors ${
              active ? 'bg-white' : 'hover:bg-white/60'
            }`}
          >
            <view.icon
              size={14}
              className={`mt-0.5 shrink-0 ${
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
                        ? 'bg-[#E6F03C] text-[#172033]'
                        : 'bg-black/5 text-[#667085]'
                    }`}
                  >
                    {count}
                  </span>
                )}
              </span>
              <span className="mt-0.5 block text-[11px] leading-snug text-[#667085]">
                {view.hint}
              </span>
            </span>
          </Link>
        );
      })}
    </nav>
  );
}
