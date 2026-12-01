'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ArrowRight, Users } from 'lucide-react';
import { PERTINENCE_LABEL, SOLIDITY_LABEL } from '@/lib/pistes';
import {
  STATUT_CLASS,
  STATUT_LABEL,
  statutOf,
  useGorState,
} from '@/lib/embed-store';
import type { PisteSummary } from '@/lib/embed';

/**
 * Une carte de piste, telle que la décrit la §6.2 : le titre, deux à trois
 * lignes de description, le nombre de clients concernés dans le portefeuille,
 * un indicateur de pertinence, la date d'actualisation, et le bouton qui
 * ouvre l'analyse.
 *
 * La pertinence et la solidité des preuves sont affichées côte à côte et
 * jamais fondues en un seul score : le document insiste (§7.3) sur le fait
 * qu'une piste peut être commercialement intéressante *et* mal étayée. Mettre
 * les deux au même endroit est la seule façon de le faire voir.
 */

const PERTINENCE_CLASS: Record<string, string> = {
  elevee: 'bg-[#172033] text-white',
  moyenne: 'bg-black/5 text-[#172033]',
  faible: 'bg-black/5 text-[#667085]',
};

const SOLIDITY_CLASS: Record<string, string> = {
  solide: 'text-emerald-700',
  partielle: 'text-amber-700',
  faible: 'text-[#667085]',
};

export default function PisteCard({ piste }: { piste: PisteSummary }) {
  const state = useGorState();
  const pathname = usePathname();

  const statut = statutOf(state, piste.id);
  const active = pathname === `/embed/piste/${piste.id}`;

  return (
    <Link
      href={`/embed/piste/${piste.id}`}
      aria-current={active ? 'page' : undefined}
      className={`group block rounded-xl p-3 transition-colors ${
        active ? 'bg-[#172033] text-white' : 'bg-[#f4f4f4] hover:bg-white'
      }`}
    >
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span
              className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                active
                  ? 'bg-white/15 text-white'
                  : PERTINENCE_CLASS[piste.pertinence]
              }`}
            >
              Pertinence {PERTINENCE_LABEL[piste.pertinence].toLowerCase()}
            </span>
            {statut !== 'nouveau' && (
              <span
                className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                  active ? 'bg-white/10 text-white/80' : STATUT_CLASS[statut]
                }`}
              >
                {STATUT_LABEL[statut]}
              </span>
            )}
            {statut === 'nouveau' && (
              <span
                className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                  active ? 'bg-white/10 text-white/80' : STATUT_CLASS.nouveau
                }`}
              >
                Nouveau
              </span>
            )}
          </div>

          <p className="mt-1.5 text-[14px] leading-snug font-medium text-balance">
            {piste.title}
          </p>
        </div>

        <ArrowRight
          size={14}
          className={`mt-1 shrink-0 transition-transform group-hover:translate-x-0.5 ${
            active ? 'text-white/60' : 'text-[#667085]'
          }`}
        />
      </div>

      <p
        className={`mt-1 line-clamp-3 text-[12px] leading-relaxed ${
          active ? 'text-white/60' : 'text-[#667085]'
        }`}
      >
        {piste.description}
      </p>

      <div
        className={`mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] ${
          active ? 'text-white/60' : 'text-[#667085]'
        }`}
      >
        <span className="inline-flex items-center gap-1 font-medium">
          <Users size={11} />
          {piste.clients} client{piste.clients > 1 ? 's' : ''} concerné
          {piste.clients > 1 ? 's' : ''}
        </span>
        <span
          className={active ? 'text-white/60' : SOLIDITY_CLASS[piste.solidity]}
        >
          {SOLIDITY_LABEL[piste.solidity].toLowerCase()}
        </span>
        {piste.updatedAt && (
          <span className="tabular-nums">Actualisé le {piste.updatedAt}</span>
        )}
      </div>
    </Link>
  );
}
