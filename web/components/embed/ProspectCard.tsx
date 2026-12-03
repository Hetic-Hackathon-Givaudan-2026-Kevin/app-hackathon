'use client';

import { Building2, Globe } from 'lucide-react';
import { openProspect, useGorState } from '@/lib/embed-store';
import { dateCourte } from '@/lib/phrases';
import { PERTINENCE_LABEL } from '@/lib/pistes';
import type { ProspectQualifie } from '@/lib/prospects';

/**
 * Un prospect dans la liste.
 *
 * Volontairement proche d'une carte de piste : le commercial n'a pas à
 * apprendre une deuxième grammaire parce que l'entreprise vient de l'extérieur
 * du portefeuille. Une différence, et une seule : la carte dit **d'où vient
 * l'information**, parce qu'ici tout est public et que c'est la seule chose
 * qui rend le prospect crédible.
 */
export default function ProspectCard({
  prospect,
}: {
  prospect: ProspectQualifie;
}) {
  const active = useGorState().prospect === prospect.id;
  const recent = prospect.signals.find((signal) => signal.date);

  return (
    <button
      type="button"
      onClick={() => openProspect(prospect.id)}
      className={`group block w-full rounded-[18px] p-3 text-left transition-colors ${
        active
          ? 'bg-white shadow-[0_0_0_1.5px_#172033,0_10px_24px_-12px_rgba(23,32,51,0.35)]'
          : 'bg-white/60 hover:bg-white'
      }`}
    >
      <div className="flex items-center gap-1.5">
        <span
          className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
            prospect.pertinence === 'elevee'
              ? 'bg-gradient-to-r from-[#7b5cf0] to-[#ff3f80] text-white'
              : 'bg-black/5 text-[#667085]'
          }`}
        >
          Pertinence {PERTINENCE_LABEL[prospect.pertinence].toLowerCase()}
        </span>
        <span
          className={`inline-flex items-center gap-1 text-[10px] ${'text-[#9aa3b2]'}`}
        >
          <Globe size={10} />
          Hors portefeuille
        </span>
      </div>

      <p className="mt-1.5 flex items-center gap-1.5 text-[14px] leading-snug font-medium">
        <Building2 size={13} className={'text-[#667085]'} />
        {prospect.company}
      </p>

      <p className={`mt-1 text-[12px] leading-relaxed ${'text-[#667085]'}`}>
        {prospect.theme} · {prospect.category}
      </p>

      <p className={`mt-1.5 text-[11px] ${'text-[#9aa3b2]'}`}>
        {prospect.country}
        {recent?.date && (
          <>
            {' '}
            · {recent.source} du {dateCourte(recent.date)}
          </>
        )}
        {!recent?.date && recent && <> · {recent.source}</>}
      </p>
    </button>
  );
}
