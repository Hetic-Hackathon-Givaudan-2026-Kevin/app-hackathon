'use client';

import {
  ArrowRight,
  Building2,
  Check,
  CircleAlert,
  CircleHelp,
  Compass,
  Database,
  ExternalLink,
  Radar,
  Sparkles,
  Users,
} from 'lucide-react';
import EmbedFrame from '@/components/embed/EmbedFrame';
import PisteDecision from '@/components/embed/PisteDecision';
import { SOURCE_LABEL } from '@/lib/crm';
import { closeDetail, openPreparation } from '@/lib/embed-store';
import {
  CONFIANCE,
  NATURE,
  SOLIDITE,
  convergence,
  dateLongue,
  datesEnLettres,
  pointAVerifier,
} from '@/lib/phrases';
import {
  ORIGIN_LABEL,
  ORIGIN_SYSTEM,
  PERTINENCE_LABEL,
  getPiste,
} from '@/lib/pistes';
import type { Origin, PisteEvidence } from '@/lib/pistes';
import { mieuxDit } from '@/lib/reformulations';

const ORIGINS: Origin[] = ['historique', 'commercial', 'technique', 'marche'];

/** Pertinence : trois niveaux qui doivent se distinguer sans être lus. */
const PERTINENCE_CLASS: Record<string, string> = {
  elevee: 'bg-lime text-[#172033]',
  moyenne: 'bg-white text-[#667085]',
  faible: 'bg-white text-[#9aa3b2]',
};

function Heading({
  step,
  icon: Icon,
  title,
  sousTitre,
}: {
  step: number;
  icon: React.ComponentType<{ size?: number }>;
  title: string;
  sousTitre?: string;
}) {
  return (
    <>
      <h2 className="flex items-center gap-2 text-[13px] font-medium @5xl:text-[14px]">
        <span className="grid size-5 shrink-0 place-items-center rounded-full bg-lime text-[11px] font-semibold text-[#172033] tabular-nums">
          {step}
        </span>
        <Icon size={14} />
        {title}
      </h2>
      {sousTitre && (
        <p className="mt-1 ml-7 text-[12px] leading-relaxed text-[#667085]">
          {sousTitre}
        </p>
      )}
    </>
  );
}

/**
 * Un élément de preuve, avec de quoi aller le vérifier.
 *
 * C'était la demande la plus nette de la revue : « quand ce sont des faits, il
 * faut permettre au commercial d'accéder aux sources ». Nos données ne
 * portent pas d'URL, et en fabriquer serait pire que de ne rien mettre sur un
 * outil qui prétend sourcer ce qu'il affiche. On donne donc la référence
 * exacte — le système, la date, et l'identifiant de l'enregistrement, qui est
 * ce qu'on tape dans Salesforce ou Pegasus pour retrouver la ligne. Le jour où
 * l'intégration est réelle, cette référence devient un lien, et il n'y a
 * qu'ici à changer.
 */
function EvidenceItem({ item }: { item: PisteEvidence }) {
  const nature = NATURE[item.signal.evidence_type] ?? NATURE.hypothese;
  const constate = item.signal.evidence_type === 'fait';

  return (
    <li
      className={`rounded-[18px] p-3 ${
        constate
          ? 'bg-white shadow-[0_0_0_1px_rgba(23,32,51,0.08)]'
          : 'bg-white/50'
      }`}
    >
      <p
        className={`text-[13px] leading-relaxed ${constate ? '' : 'text-[#667085]'}`}
      >
        {datesEnLettres(item.signal.description)}
      </p>
      <div className="mt-2 flex flex-wrap items-center gap-1.5">
        <span
          title={nature.explication}
          className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium ${
            constate
              ? 'bg-[#4fb24c]/15 text-[#23702f]'
              : 'bg-white/70 text-[#667085]'
          }`}
        >
          {constate ? (
            <Check size={11} strokeWidth={3} />
          ) : (
            <Sparkles size={11} />
          )}
          {nature.court}
        </span>
        <span className="inline-flex items-center gap-1 rounded-full bg-white/70 px-2 py-0.5 text-[11px] text-[#667085]">
          <Building2 size={11} />
          {item.clientName}
        </span>
        <span className="inline-flex items-center gap-1 rounded-full bg-white/70 px-2 py-0.5 text-[11px] text-[#667085]">
          <Database size={11} />
          {SOURCE_LABEL[item.signal.source_type] ?? item.signal.source_type}
          {' · '}
          {dateLongue(item.signal.source_date)}
        </span>
        {item.signal.confidence && (
          <span className="rounded-full bg-white/70 px-2 py-0.5 text-[11px] text-[#667085]">
            {CONFIANCE[item.signal.confidence] ?? item.signal.confidence}
          </span>
        )}
        {item.signal.url ? (
          <a
            href={item.signal.url}
            target="_blank"
            rel="noopener noreferrer"
            title={
              item.signal.url_simule
                ? 'Lien CRM de démonstration vers la fiche d’origine'
                : 'Ouvrir la source publique'
            }
            className="ml-auto inline-flex items-center gap-1 font-mono text-[10px] text-[#3b6fd4] underline"
          >
            {item.signal.id}
            <ExternalLink size={10} />
          </a>
        ) : (
          <span
            title="La référence à retrouver dans le système d’origine"
            className="ml-auto font-mono text-[10px] text-[#9aa3b2]"
          >
            {item.signal.id}
          </span>
        )}
      </div>
    </li>
  );
}

/**
 * L'analyse détaillée d'une piste — « le principal élément de confiance de
 * GOR » (§7.1).
 *
 * Cinq sections, dans **l'ordre où un commercial décide** : ce que c'est, sur
 * quoi ça s'appuie, qui ça concerne, ce qui reste à vérifier, ce qu'il en
 * fait. Elles étaient auparavant réparties en deux colonnes, ce qui les
 * affichait dans l'ordre 1, 3, 4 puis 2 : une numérotation qui donne
 * l'impression d'avoir sauté une étape.
 *
 * La deuxième section est la plus importante, et elle ne montre jamais un
 * raisonnement de modèle : elle montre les informations elles-mêmes, groupées
 * par système d'origine, avec leur date, leur nature et leur référence. Le
 * commercial peut contester chaque ligne — c'est ce qui fait la différence
 * entre un outil qu'on croit et un outil qu'on vérifie.
 */
export default function PisteDetail({ pisteId }: { pisteId: string }) {
  const piste = getPiste(pisteId);
  if (!piste) return null;

  const facts = piste.evidence.filter(
    (item) => item.signal.evidence_type === 'fait',
  ).length;
  const top = piste.clients.filter((client) => client.pertinence === 'elevee');

  return (
    <EmbedFrame
      title={piste.title}
      subtitle={piste.sectors.join(' · ')}
      back={{ label: 'Pistes à explorer', onBack: closeDetail }}
      pills={[
        {
          label: `Pertinence ${PERTINENCE_LABEL[piste.pertinence].toLowerCase()}`,
          tone: piste.pertinence === 'elevee' ? 'fort' : 'neutre',
        },
        {
          label: SOLIDITE[piste.solidity].court,
          tone: piste.solidity === 'solide' ? 'bon' : 'neutre',
        },
      ]}
    >
      <div className="flex max-w-[760px] min-w-0 flex-col gap-5">
        <section>
          <Heading step={1} icon={Radar} title="Ce que GOR a observé" />
          <div className="mt-2 rounded-[18px] bg-white p-3.5">
            {/* La phrase qui porte le sujet était affichée à la même taille
                que les métadonnées autour. C'est pourtant la seule chose que
                le commercial doit lire s'il ne lit qu'une ligne. */}
            <p className="text-[15px] leading-snug text-balance @5xl:text-[16px]">
              {piste.description}
            </p>
            <p className="mt-2 text-[13px] leading-relaxed text-[#667085]">
              {convergence(piste.clients.length)}
            </p>
            <p className="mt-2.5 text-[12px] leading-relaxed text-[#9aa3b2]">
              Premier signal le{' '}
              {piste.detectedAt ? dateLongue(piste.detectedAt) : '—'}
              {piste.updatedAt && piste.updatedAt !== piste.detectedAt && (
                <> · dernier le {dateLongue(piste.updatedAt)}</>
              )}
            </p>
          </div>
        </section>

        <section>
          <Heading step={2} icon={Database} title="Sur quoi il s’appuie" />

          <div className="mt-2 flex flex-col gap-3">
            {ORIGINS.map((origin) => {
              const items = piste.evidence.filter(
                (item) => item.origin === origin,
              );
              if (items.length === 0) return null;

              return (
                <div key={origin}>
                  <div className="mb-1.5 flex items-center gap-2 px-0.5">
                    <h3 className="text-[12px] font-medium">
                      {ORIGIN_LABEL[origin]}
                    </h3>
                    <span className="inline-flex items-center gap-1 rounded-full bg-white px-2 py-0.5 text-[11px] text-[#667085]">
                      <Database size={10} />
                      {ORIGIN_SYSTEM[origin]}
                    </span>
                    <span className="ml-auto text-[11px] text-[#9aa3b2] tabular-nums">
                      {items.length} élément{items.length > 1 ? 's' : ''}
                    </span>
                  </div>
                  <ul className="flex flex-col gap-1.5">
                    {items.map((item) => (
                      <EvidenceItem key={item.signal.id} item={item} />
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>

          <p className="mt-2 px-1 text-[11px] leading-relaxed text-[#9aa3b2]">
            {SOLIDITE[piste.solidity].quoiEnFaire}
          </p>
        </section>

        <section>
          <Heading step={3} icon={Users} title="Les clients concernés" />
          <ul className="mt-2 flex flex-col gap-1.5">
            {piste.clients.map((client) => (
              <li
                key={client.opportunityId}
                // Les clients les plus concernés ressortent ; les autres
                // restent lisibles, mais en retrait.
                className={`rounded-[18px] p-3 ${
                  client.pertinence === 'elevee'
                    ? 'bg-white shadow-[0_0_0_1px_rgba(23,32,51,0.08)]'
                    : 'bg-white/50'
                }`}
              >
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span className="inline-flex items-center gap-1.5 text-[14px] font-medium">
                    <Building2 size={13} className="text-[#667085]" />
                    {client.name}
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                      PERTINENCE_CLASS[client.pertinence] ??
                      'bg-white/70 text-[#667085]'
                    }`}
                  >
                    Pertinence{' '}
                    {PERTINENCE_LABEL[client.pertinence].toLowerCase()}
                  </span>
                  {client.thin && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-700">
                      <CircleAlert size={11} />
                      Rien de constaté pour l’instant
                    </span>
                  )}
                </div>
                <p className="mt-1.5 text-[12px] leading-relaxed text-[#667085]">
                  {client.justification}
                </p>
                {client.hasPreparation && (
                  <button
                    type="button"
                    onClick={() => openPreparation(client.opportunityId)}
                    className="mt-2 inline-flex items-center gap-1 text-[12px] font-medium text-[#172033] transition-opacity hover:opacity-70"
                  >
                    Voir la préparation
                    <ArrowRight size={12} />
                  </button>
                )}
              </li>
            ))}
          </ul>
        </section>

        {piste.toVerify.length > 0 && (
          <section>
            <Heading
              step={4}
              icon={CircleHelp}
              title="Ce qui reste à vérifier"
            />
            <ul className="mt-2 flex flex-col gap-1.5">
              {piste.toVerify.map((item) => (
                <li
                  key={item}
                  className="flex items-start gap-2 rounded-[18px] bg-white px-3 py-2.5 text-[13px] leading-relaxed"
                >
                  <CircleHelp
                    size={14}
                    className="mt-[3px] shrink-0 text-[#d97706]"
                    aria-hidden
                  />
                  <span>{pointAVerifier(item)}</span>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section>
          <Heading
            step={5}
            icon={Compass}
            title="Ce que vous en faites"
            sousTitre="Prendre en charge produit une préparation par client retenu."
          />
          <div className="mt-2 flex flex-col gap-2">
            <div className="rounded-[18px] bg-white p-3.5">
              <p className="text-[13px] leading-relaxed">
                <span className="font-medium">Pourquoi ça vaut le coup.</span>{' '}
                {facts > 0
                  ? `${facts} élément${facts > 1 ? 's' : ''} ${facts > 1 ? 'ont' : 'a'} été constaté${facts > 1 ? 's' : ''} dans vos systèmes`
                  : 'Aucun élément n’a encore été constaté dans vos systèmes'}
                {piste.clients.length > 1
                  ? `, chez ${piste.clients.length} clients différents.`
                  : '.'}
                {top.length > 0 && (
                  <>
                    {' '}
                    Commencez par {top.map((client) => client.name).join(', ')}
                    {top.length > 1
                      ? ' : ce sont les plus concernés.'
                      : ' : c’est le plus concerné.'}
                  </>
                )}
              </p>
              <p className="mt-2.5 text-[13px] leading-relaxed">
                <span className="font-medium">Par où commencer.</span>{' '}
                {mieuxDit(
                  `action:${piste.clients[0]?.opportunityId}`,
                  piste.approach,
                )}
              </p>
              <p className="mt-2.5 text-[11px] leading-relaxed text-[#9aa3b2]">
                Un signal n’est pas un besoin. Rien n’est confirmé tant que le
                client ne l’a pas dit.
              </p>
            </div>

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
    </EmbedFrame>
  );
}
