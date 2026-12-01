import { Suspense } from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  ArrowRight,
  CircleAlert,
  CircleHelp,
  ExternalLink,
  Users,
} from 'lucide-react';
import EmbedFrame from '@/components/embed/EmbedFrame';
import PisteDecision from '@/components/embed/PisteDecision';
import { SOURCE_LABEL, confidenceLabel, formatDate } from '@/lib/crm';
import {
  ORIGIN_LABEL,
  ORIGIN_SYSTEM,
  PERTINENCE_LABEL,
  SOLIDITY_LABEL,
  getPiste,
  getPisteIds,
} from '@/lib/pistes';
import type { Origin, PisteEvidence } from '@/lib/pistes';

type PageProps = { params: Promise<{ pisteId: string }> };

export function generateStaticParams() {
  return getPisteIds().map((pisteId) => ({ pisteId }));
}

const ORIGINS: Origin[] = ['historique', 'commercial', 'technique', 'marche'];

const EVIDENCE_BADGE: Record<string, { label: string; className: string }> = {
  fait: { label: 'Fait', className: 'bg-emerald-50 text-emerald-700' },
  hypothese: { label: 'Hypothèse', className: 'bg-amber-50 text-amber-700' },
  a_confirmer: {
    label: 'À confirmer',
    className: 'bg-slate-100 text-slate-600',
  },
};

/** La coquille, servie immédiatement pendant que le détail arrive. */
function PisteSkeleton() {
  return (
    <div className="flex min-h-0 flex-1 flex-col" aria-hidden="true">
      <div className="shrink-0 animate-pulse border-b border-black/5 bg-[#f4f4f4] px-4 py-3 lg:px-6">
        <div className="h-3 w-24 rounded-full bg-black/5" />
        <div className="mt-2 h-4 w-3/5 rounded-full bg-black/10" />
        <div className="mt-2 h-3 w-2/5 rounded-full bg-black/5" />
      </div>
      <div className="flex animate-pulse flex-col gap-2 px-4 py-3 lg:px-6">
        <div className="h-20 rounded-xl bg-[#f4f4f4]" />
        <div className="h-20 rounded-xl bg-[#f4f4f4]" />
      </div>
    </div>
  );
}

export default function PistePage({ params }: PageProps) {
  return (
    <Suspense fallback={<PisteSkeleton />}>
      <PisteContent params={params} />
    </Suspense>
  );
}

function Heading({
  step,
  children,
}: {
  step: number;
  children: React.ReactNode;
}) {
  return (
    <h2 className="flex items-center gap-2 text-[12px] font-medium text-[#667085]">
      <span className="grid size-4 shrink-0 place-items-center rounded-full bg-black/5 text-[10px] font-semibold text-[#172033] tabular-nums">
        {step}
      </span>
      {children}
    </h2>
  );
}

function EvidenceItem({ item }: { item: PisteEvidence }) {
  const badge =
    EVIDENCE_BADGE[item.signal.evidence_type] ?? EVIDENCE_BADGE.a_confirmer;

  return (
    <li className="rounded-lg bg-white px-2.5 py-2">
      <p className="text-[12px] leading-relaxed">{item.signal.description}</p>
      <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-[#667085]">
        <span
          className={`rounded-full px-1.5 py-0.5 font-medium ${badge.className}`}
        >
          {badge.label}
        </span>
        <span className="font-medium text-[#172033]">{item.clientName}</span>
        <span>
          {SOURCE_LABEL[item.signal.source_type] ?? item.signal.source_type}
        </span>
        <span className="tabular-nums">
          {formatDate(item.signal.source_date)}
        </span>
        <span>
          · fiabilité {confidenceLabel(item.signal.confidence).toLowerCase()}
        </span>
      </div>
    </li>
  );
}

/**
 * L'analyse détaillée d'une piste — « le principal élément de confiance de
 * GOR » (§7.1).
 *
 * Quatre sections, dans l'ordre du document, parce que c'est l'ordre dans
 * lequel un commercial décide : **ce que c'est**, **sur quoi ça s'appuie**,
 * **qui c'est concerne**, **ce qu'il en fait**.
 *
 * La deuxième est la plus importante, et elle ne montre jamais un
 * raisonnement de modèle : elle montre les informations elles-mêmes, groupées
 * par origine — Pegasus, Salesforce, Atlas, veille — avec leur date et leur
 * statut de preuve. Le commercial peut contester chaque ligne.
 *
 * Agrandi, les preuves passent dans une colonne de droite où elles restent
 * sous les yeux pendant qu'on lit les clients et qu'on décide. Ancré, tout
 * s'empile dans l'ordre de lecture.
 */
async function PisteContent({ params }: PageProps) {
  const { pisteId } = await params;
  const piste = getPiste(pisteId);
  if (!piste) notFound();

  const facts = piste.evidence.filter(
    (item) => item.signal.evidence_type === 'fait',
  ).length;
  const top = piste.clients.filter((client) => client.pertinence === 'elevee');

  return (
    <EmbedFrame
      title={piste.title}
      subtitle={piste.sectors.join(' · ')}
      back={{ href: '/embed', label: 'Pistes à explorer' }}
      pills={[
        {
          label: `Pertinence ${PERTINENCE_LABEL[piste.pertinence].toLowerCase()}`,
        },
        { label: SOLIDITY_LABEL[piste.solidity] },
        { label: `${piste.clients.length} clients concernés` },
      ]}
    >
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] lg:gap-6">
        <div className="flex min-w-0 flex-col gap-4 lg:order-1">
          <section>
            <Heading step={1}>Comprendre l’opportunité</Heading>
            <div className="mt-2 rounded-xl bg-[#f4f4f4] p-3">
              <p className="text-[13px] leading-relaxed">{piste.description}</p>
              <dl className="mt-2.5 grid grid-cols-2 gap-x-3 gap-y-2 text-[11px]">
                <div>
                  <dt className="text-[#667085]">Détectée le</dt>
                  <dd className="mt-0.5 tabular-nums">
                    {piste.detectedAt ? formatDate(piste.detectedAt) : '—'}
                  </dd>
                </div>
                <div>
                  <dt className="text-[#667085]">Dernière actualisation</dt>
                  <dd className="mt-0.5 tabular-nums">
                    {piste.updatedAt ? formatDate(piste.updatedAt) : '—'}
                  </dd>
                </div>
                <div>
                  <dt className="text-[#667085]">Secteurs concernés</dt>
                  <dd className="mt-0.5">{piste.sectors.join(', ')}</dd>
                </div>
                <div>
                  <dt className="text-[#667085]">Dans votre portefeuille</dt>
                  <dd className="mt-0.5">
                    {piste.clients.length} client
                    {piste.clients.length > 1 ? 's' : ''}
                  </dd>
                </div>
              </dl>
            </div>
          </section>

          <section>
            <Heading step={3}>
              <Users size={12} />
              Les clients concernés
            </Heading>
            <p className="mt-1 text-[11px] leading-relaxed text-[#667085]">
              Uniquement les comptes de votre portefeuille auxquels vous avez
              accès.
            </p>
            <ul className="mt-2 flex flex-col gap-1.5">
              {piste.clients.map((client) => (
                <li
                  key={client.opportunityId}
                  className="rounded-xl bg-[#f4f4f4] p-3"
                >
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span className="text-[13px] font-medium">
                      {client.name}
                    </span>
                    <span className="rounded-full bg-white px-2 py-0.5 text-[11px] text-[#667085]">
                      Pertinence{' '}
                      {PERTINENCE_LABEL[client.pertinence].toLowerCase()}
                    </span>
                    {client.thin && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-700">
                        <CircleAlert size={11} />
                        Informations insuffisantes
                      </span>
                    )}
                  </div>
                  <p className="mt-1.5 text-[12px] leading-relaxed text-[#667085]">
                    {client.justification}
                  </p>
                  {client.hasPreparation && (
                    <Link
                      href={`/embed/preparation/${client.opportunityId}`}
                      className="mt-2 inline-flex items-center gap-1 text-[12px] font-medium text-[#172033] transition-opacity hover:opacity-70"
                    >
                      Voir la préparation
                      <ArrowRight size={12} />
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          </section>

          <section>
            <Heading step={4}>Conclusion et décision</Heading>
            <div className="mt-2 flex flex-col gap-2">
              <div className="rounded-xl bg-[#f4f4f4] p-3">
                <p className="text-[12px] leading-relaxed">
                  <span className="font-medium">
                    Ce qui rend la piste intéressante.
                  </span>{' '}
                  {facts} élément{facts > 1 ? 's' : ''} factuel
                  {facts > 1 ? 's' : ''} sur {piste.evidence.length} signaux,
                  répartis sur {piste.clients.length} compte
                  {piste.clients.length > 1 ? 's' : ''}.
                  {top.length > 0 && (
                    <>
                      {' '}
                      Les comptes les plus pertinents sont{' '}
                      {top.map((client) => client.name).join(', ')}.
                    </>
                  )}
                </p>
                <p className="mt-2 text-[12px] leading-relaxed">
                  <span className="font-medium">Démarche envisageable.</span>{' '}
                  {piste.approach}
                </p>
                <p className="mt-2 rounded-lg bg-white px-2.5 py-2 text-[11px] leading-relaxed text-[#667085]">
                  Une correspondance sectorielle n’est pas un besoin exprimé.
                  Rien ici n’est une opportunité confirmée tant que vous ne
                  l’avez pas validée auprès du client.
                </p>
              </div>

              {piste.toVerify.length > 0 && (
                <div>
                  <h3 className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#667085]">
                    <CircleHelp size={12} />
                    Les points qui restent à vérifier
                  </h3>
                  <ul className="mt-1.5 flex flex-col gap-1">
                    {piste.toVerify.map((item) => (
                      <li
                        key={item}
                        className="rounded-lg bg-white px-2.5 py-2 text-[12px] leading-relaxed"
                      >
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <PisteDecision
                pisteId={piste.id}
                clients={piste.clients.map((client) => ({
                  opportunityId: client.opportunityId,
                  name: client.name,
                  sector: client.sector,
                  pertinence: client.pertinence,
                  justification: client.justification,
                  hasPreparation: client.hasPreparation,
                  thin: client.thin,
                }))}
              />
            </div>
          </section>
        </div>

        <section className="min-w-0 lg:order-2">
          <Heading step={2}>Les éléments qui justifient cette piste</Heading>
          <p className="mt-1 text-[11px] leading-relaxed text-[#667085]">
            Sur quelles informations concrètes GOR s’appuie, et d’où elles
            viennent.
          </p>

          <div className="mt-2 flex flex-col gap-3">
            {ORIGINS.map((origin) => {
              const items = piste.evidence.filter(
                (item) => item.origin === origin,
              );
              if (items.length === 0) return null;

              return (
                <div key={origin} className="rounded-xl bg-[#f4f4f4] p-3">
                  <div className="flex items-center gap-2">
                    <h3 className="text-[12px] font-medium">
                      {ORIGIN_LABEL[origin]}
                    </h3>
                    <span className="inline-flex items-center gap-1 rounded-full bg-white px-2 py-0.5 text-[11px] text-[#667085]">
                      <ExternalLink size={10} />
                      {ORIGIN_SYSTEM[origin]}
                    </span>
                    <span className="ml-auto text-[11px] text-[#667085] tabular-nums">
                      {items.length}
                    </span>
                  </div>
                  <ul className="mt-2 flex flex-col gap-1.5">
                    {items.map((item) => (
                      <EvidenceItem key={item.signal.id} item={item} />
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </EmbedFrame>
  );
}
