'use client';

import { ArrowRight, Users } from 'lucide-react';
import { PERTINENCE_LABEL } from '@/lib/pistes';
import { SOLIDITE } from '@/lib/phrases';
import {
  STATUT_CLASS,
  STATUT_LABEL,
  openPiste,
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

/**
 * La solidité ne crie que quand elle est mauvaise.
 *
 * Mettre « preuves solides » en vert attire l'œil sur une information qui ne
 * demande aucune décision. Ce qui mérite d'être vu, c'est l'inverse : une
 * piste séduisante mais mal étayée. Le reste reste gris.
 */
const SOLIDITY_CLASS: Record<string, string> = {
  solide: 'text-[#667085]',
  partielle: 'text-[#667085]',
  faible: 'text-amber-700',
};

export default function PisteCard({ piste }: { piste: PisteSummary }) {
  const state = useGorState();

  const statut = statutOf(state, piste.id);
  const active = state.piste === piste.id;

  return (
    <button
      type="button"
      onClick={() => openPiste(piste.id)}
      aria-current={active ? 'true' : undefined}
      className={`group block w-full rounded-xl p-3 text-left transition-colors ${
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
        {/* « Preuves solides » ne dit rien à qui n'a pas lu le cahier des
            charges. On annonce ce que ça change pour le commercial, et
            l'explication complète reste accessible au survol. */}
        <span
          title={SOLIDITE[piste.solidity].quoiEnFaire}
          className={active ? 'text-white/60' : SOLIDITY_CLASS[piste.solidity]}
        >
          {SOLIDITE[piste.solidity].court}
        </span>
        {piste.updatedAt && (
          <span className="tabular-nums">Actualisé le {piste.updatedAt}</span>
        )}
      </div>
    </button>
  );
}
