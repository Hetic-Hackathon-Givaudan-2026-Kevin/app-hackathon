import { ExternalLink } from 'lucide-react';
import { SYSTEME, VERIFIER, systemeDe } from '@/lib/systemes';
import type { Systeme } from '@/lib/systemes';

/**
 * L'outil d'où vient une preuve, en couleur : Salesforce en bleu, Pegasus
 * en violet, Atlas en vert d'eau, la veille en orange.
 */
export function SystemePill({
  sourceType,
  systeme,
  detail,
}: {
  sourceType?: string;
  systeme?: Systeme;
  detail?: string;
}) {
  const style = SYSTEME[systeme ?? systemeDe(sourceType ?? '')];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-medium ${style.pastille}`}
    >
      <i className={`size-1.5 rounded-full ${style.point}`} />
      {style.nom}
      {detail && <span className="font-normal opacity-80">· {detail}</span>}
    </span>
  );
}

/** Le lien vers la preuve : toujours le même libellé, partout. */
export function VerifierSource({
  url,
  simule,
  className = '',
}: {
  url: string;
  simule?: boolean;
  className?: string;
}) {
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      title={
        simule
          ? 'Ouvre la fiche d’origine (simulée pour la démonstration)'
          : 'Ouvre la source publique'
      }
      className={`inline-flex items-center gap-1 rounded-full bg-[#172033] px-2.5 py-1 text-[11px] font-medium text-white transition-colors hover:bg-[#2a3650] ${className}`}
    >
      {VERIFIER}
      <ExternalLink size={10} />
    </a>
  );
}
