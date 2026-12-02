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
      className={`group block w-full rounded-xl p-3 text-left transition-colors ${
        active ? 'bg-[#172033] text-white' : 'bg-[#f4f4f4] hover:bg-white'
      }`}
    >
      <div className="flex items-center gap-1.5">
        <span
          className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
            prospect.pertinence === 'elevee'
              ? active
                ? 'bg-white/15 text-white'
                : 'bg-[#172033] text-white'
              : active
                ? 'bg-white/10 text-white/70'
                : 'bg-white text-[#667085]'
          }`}
        >
          Pertinence {PERTINENCE_LABEL[prospect.pertinence].toLowerCase()}
        </span>
        <span
          className={`inline-flex items-center gap-1 text-[10px] ${
            active ? 'text-white/60' : 'text-[#9aa3b2]'
          }`}
        >
          <Globe size={10} />
          Hors portefeuille
        </span>
      </div>

      <p className="mt-1.5 flex items-center gap-1.5 text-[14px] leading-snug font-medium">
        <Building2
          size={13}
          className={active ? 'text-white/60' : 'text-[#667085]'}
        />
        {prospect.company}
      </p>

      <p
        className={`mt-1 text-[12px] leading-relaxed ${
          active ? 'text-white/70' : 'text-[#667085]'
        }`}
      >
        {prospect.theme} · {prospect.category}
      </p>

      <p
        className={`mt-1.5 text-[11px] ${active ? 'text-white/50' : 'text-[#9aa3b2]'}`}
      >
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
