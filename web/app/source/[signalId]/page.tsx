import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { CalendarDays, Check, Database, ShieldCheck } from 'lucide-react';
import { SOURCE_LABEL, getSignalDetail, getSignalIds } from '@/lib/crm';
import { dateLongue } from '@/lib/phrases';
import { SYSTEME, systemeDe } from '@/lib/systemes';

/**
 * La fiche source, telle que le commercial la retrouverait dans l'outil
 * d'origine — Salesforce, Pegasus ou Atlas.
 *
 * C'est la destination de chaque « Vérifier la source » du volet. Dans
 * l'org réelle, le lien ouvre l'enregistrement d'origine ; ici, sans accès
 * aux systèmes de Givaudan, il ouvre une fiche simulée qui montre la même
 * chose : l'information, sa date, son système, et ce qu'elle concerne.
 */

export function generateStaticParams() {
  return getSignalIds().map((signalId) => ({ signalId }));
}

export const metadata: Metadata = {
  title: 'Fiche source — environnement simulé',
};

export default async function SourcePage({
  params,
}: {
  params: Promise<{ signalId: string }>;
}) {
  const { signalId } = await params;
  const found = getSignalDetail(signalId);
  if (!found) notFound();

  const { signal, detail } = found;
  const systeme = SYSTEME[systemeDe(signal.source_type)];
  const constate = signal.evidence_type === 'fait';

  const champs = [
    { label: 'Compte', valeur: detail.client.name },
    { label: 'Secteur', valeur: detail.client.sector },
    { label: 'Opportunité', valeur: detail.opportunity.title },
    {
      label: 'Type',
      valeur: SOURCE_LABEL[signal.source_type] ?? signal.source_type,
    },
    { label: 'Date', valeur: dateLongue(signal.source_date) },
    { label: 'Propriétaire', valeur: detail.client.account_manager },
  ];

  return (
    <main className="min-h-dvh bg-[#f3f3f3] text-[13px] text-[#181818]">
      <p className="bg-amber-50 px-4 py-1.5 text-center text-xs text-amber-900">
        Fiche simulée : dans l’org réelle, ce lien ouvre l’enregistrement
        d’origine dans {systeme.nom}.
      </p>

      <header className="flex h-12 items-center gap-3 border-b border-[#e5e5e5] bg-white px-5">
        <span className={`size-2.5 rounded-full ${systeme.point}`} />
        <span className="text-[15px] font-semibold">{systeme.nom}</span>
        <span className="text-[#706e6b]">· {systeme.objet}</span>
      </header>

      <div className="mx-auto flex max-w-3xl flex-col gap-4 p-5">
        <section className="rounded-xl border border-[#e5e5e5] bg-white p-5 shadow-sm">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[12px] font-medium ${systeme.pastille}`}
            >
              <Database size={12} />
              {systeme.nom}
            </span>
            {constate && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#4fb24c]/15 px-2.5 py-1 text-[12px] font-medium text-[#23702f]">
                <Check size={12} strokeWidth={3} />
                Constaté
              </span>
            )}
            <span className="ml-auto font-mono text-[11px] text-[#706e6b]">
              {signal.id}
            </span>
          </div>
          <h1 className="mt-3 text-[18px] leading-snug font-semibold">
            {signal.description}
          </h1>
          <p className="mt-2 inline-flex items-center gap-1.5 text-[#706e6b]">
            <CalendarDays size={13} />
            Enregistré le {dateLongue(signal.source_date)}
          </p>
        </section>

        <section className="rounded-xl border border-[#e5e5e5] bg-white shadow-sm">
          <h2 className="border-b border-[#f0f0f0] px-5 py-3 text-[14px] font-semibold">
            Détails
          </h2>
          <dl className="grid gap-x-6 gap-y-3 px-5 py-4 sm:grid-cols-2">
            {champs.map((champ) => (
              <div key={champ.label} className="border-b border-[#f3f3f3] pb-2">
                <dt className="text-[12px] text-[#706e6b]">{champ.label}</dt>
                <dd className="mt-0.5">{champ.valeur}</dd>
              </div>
            ))}
          </dl>
        </section>

        <p className="flex items-start gap-2 px-1 text-[12px] leading-relaxed text-[#706e6b]">
          <ShieldCheck size={14} className="mt-px shrink-0" />
          GOR ne copie pas cette information : il la lit à la source, avec les
          droits d’accès du commercial.
        </p>
      </div>
    </main>
  );
}
