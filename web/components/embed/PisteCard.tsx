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
import type { Origin } from '@/lib/pistes';
import { SYSTEME } from '@/lib/systemes';
import type { Systeme } from '@/lib/systemes';

/** L'outil de chaque origine, pour afficher d'où viennent les preuves. */
const OUTIL: [Origin, Systeme][] = [
  ['historique', 'pegasus'],
  ['commercial', 'salesforce'],
  ['technique', 'atlas'],
  ['marche', 'veille'],
];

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
  elevee:
    'bg-gradient-to-r from-[#7b5cf0] to-[#ff3f80] text-white shadow-[0_2px_6px_-2px_rgba(255,63,128,0.6)]',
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
      className={`group block w-full rounded-[20px] p-3.5 text-left transition-all ${
        active
          ? 'bg-white shadow-[0_0_0_1.5px_#172033,0_10px_24px_-12px_rgba(23,32,51,0.35)]'
          : piste.pertinence === 'elevee'
            ? 'bg-white/80 hover:bg-white'
            : 'bg-white/45 hover:bg-white'
      }`}
    >
      <div className="flex items-center gap-1.5">
        <span
          className={`rounded-full px-2 py-0.5 text-[10.5px] font-medium ${PERTINENCE_CLASS[piste.pertinence]}`}
        >
          Pertinence {PERTINENCE_LABEL[piste.pertinence].toLowerCase()}
        </span>
        {statut === 'nouveau' ? (
          <span className="inline-flex items-center gap-1 text-[10.5px] font-medium text-[#172033]">
            <i className="size-[7px] rounded-full bg-lime shadow-[0_0_0_2.5px_rgba(230,240,60,0.35)]" />
            Nouveau
          </span>
        ) : (
          <span
            className={`rounded-full px-2 py-0.5 text-[10.5px] font-medium ${STATUT_CLASS[statut]}`}
          >
            {STATUT_LABEL[statut]}
          </span>
        )}
        <ArrowRight
          size={14}
          className="ml-auto shrink-0 text-[#667085] transition-transform group-hover:translate-x-0.5"
        />
      </div>

      <p className="mt-2 text-[15px] leading-snug tracking-[-0.01em] text-balance">
        {piste.title}
      </p>

      <p className="mt-0.5 line-clamp-2 text-[12px] leading-relaxed text-[#667085]">
        {piste.description}
      </p>

      {/* D'où viennent les preuves : un point de couleur par outil. */}
      <div className="mt-2.5 flex flex-wrap items-center gap-1">
        {OUTIL.filter(([origin]) => piste.origins[origin] > 0).map(
          ([origin, systeme]) => (
            <span
              key={origin}
              className={`inline-flex items-center gap-1 rounded-full px-1.5 py-px text-[10.5px] font-medium ${SYSTEME[systeme].pastille}`}
            >
              <i
                className={`size-1.5 rounded-full ${SYSTEME[systeme].point}`}
              />
              {SYSTEME[systeme].nom}
              <span className="tabular-nums opacity-70">
                {piste.origins[origin]}
              </span>
            </span>
          ),
        )}
      </div>

      <div className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] text-[#667085]">
        <span className="inline-flex items-center gap-1 font-medium text-[#172033]">
          <Users size={11} />
          {piste.clients} client{piste.clients > 1 ? 's' : ''}
        </span>
        {/* « Preuves solides » ne dit rien à qui n'a pas lu le cahier des
            charges. On annonce ce que ça change pour le commercial, et
            l'explication complète reste accessible au survol. */}
        <span
          title={SOLIDITE[piste.solidity].quoiEnFaire}
          className={SOLIDITY_CLASS[piste.solidity]}
        >
          {SOLIDITE[piste.solidity].court}
        </span>
        {piste.updatedAt && (
          <span className="tabular-nums">{piste.updatedAt}</span>
        )}
      </div>
    </button>
  );
}
