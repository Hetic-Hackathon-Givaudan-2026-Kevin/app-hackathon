'use client';

import {
  ArrowRight,
  BadgeCheck,
  Building2,
  CircleAlert,
  Compass,
  ExternalLink,
  Globe,
  MessagesSquare,
  Target,
} from 'lucide-react';
import EmbedFrame from '@/components/embed/EmbedFrame';
import CopyPreparation from '@/components/embed/CopyPreparation';
import { closeDetail, openPreparation } from '@/lib/embed-store';
import { dateLongue, datesEnLettres } from '@/lib/phrases';
import { PERTINENCE_LABEL } from '@/lib/pistes';
import { getProspect } from '@/lib/prospects';
import { objectifDApproche, questionsDApproche } from '@/lib/approche';
import { referencesPour } from '@/lib/ponts';
import { PREUVE_LABEL, argumentsDeVente } from '@/lib/arguments';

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
        <span className="grid size-5 shrink-0 place-items-center rounded-full bg-[#172033] text-[11px] font-semibold text-white tabular-nums">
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
 * La fiche d'un prospect.
 *
 * Même structure que la fiche d'une piste interne — ce qu'on a observé, sur
 * quoi ça s'appuie, ce que vous en faites — parce que le raisonnement du
 * commercial est le même. Deux différences, et elles tiennent à la nature de
 * l'information.
 *
 * **Chaque signal est un lien qui s'ouvre.** En interne, une preuve se
 * vérifiait dans Salesforce avec une référence. Ici elle se vérifie en un
 * clic, sur la page qui l'a publiée. C'est la seule façon de rendre crédible
 * une information venue du dehors, et c'est ce qui distingue cette vue d'un
 * générateur de listes.
 *
 * **Les réserves sont affichées au même niveau que les raisons.** Un grand
 * compte déjà suivi par un collègue, un signal de dix mois, une structure trop
 * petite pour un développement spécifique : le dire soi-même vaut mieux que de
 * laisser le commercial le découvrir au téléphone.
 */
export default function ProspectDetail({ prospectId }: { prospectId: string }) {
  const prospect = getProspect(prospectId);
  if (!prospect) return null;

  const questions = questionsDApproche(prospect);
  // Le pont avec le portefeuille : ce que la maison a déjà livré sur ce sujet.
  const references = referencesPour(prospect.theme);
  const argumentaire = argumentsDeVente(prospect);

  const pressePapier = [
    `${prospect.company}${prospect.group ? ` (${prospect.group})` : ''} — ${prospect.country}`,
    `Sujet : ${prospect.theme} · ${prospect.category}`,
    '',
    'Ce qu’on sait, et d’où ça vient :',
    ...prospect.signals.map(
      (signal) =>
        `- ${signal.what} [${signal.source}${signal.date ? `, ${dateLongue(signal.date)}` : ''}] ${signal.url}`,
    ),
    '',
    `Pourquoi c’est pour nous : ${prospect.fit}`,
    '',
    `Objectif de l’appel : ${objectifDApproche(prospect)}`,
    '',
    'Questions :',
    ...questions.map((item, index) => `${index + 1}. ${item.question}`),
    '',
    'Signaux publics uniquement. Aucune donnée personnelle.',
  ].join('\n');

  return (
    <EmbedFrame
      title={prospect.company}
      subtitle={[prospect.group, prospect.country, prospect.category]
        .filter(Boolean)
        .join(' · ')}
      back={{ label: 'Veille marché', onBack: closeDetail }}
      pills={[
        {
          label: `Pertinence ${PERTINENCE_LABEL[prospect.pertinence].toLowerCase()}`,
          tone: prospect.pertinence === 'elevee' ? 'fort' : 'neutre',
        },
        { label: 'Hors portefeuille' },
      ]}
    >
      <div className="flex max-w-[760px] min-w-0 flex-col gap-5">
        <section>
          <Heading
            step={1}
            icon={Globe}
            title="Ce qui a été publié"
            sousTitre="Rien que des annonces publiques d’entreprise. Chaque ligne s’ouvre sur sa source."
          />
          <ul className="mt-2 flex flex-col gap-2">
            {prospect.signals.map((signal) => (
              <li
                key={signal.url + signal.what}
                className="rounded-xl bg-white p-3.5"
              >
                <p className="text-[13px] leading-relaxed">{signal.what}</p>
                <a
                  href={signal.url}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-[#f4f4f4] px-2.5 py-1 text-[11px] font-medium text-[#172033] transition-colors hover:bg-[#ececec]"
                >
                  <ExternalLink size={11} />
                  {signal.source}
                  {signal.date
                    ? ` · ${dateLongue(signal.date)}`
                    : ' · date non précisée'}
                </a>
              </li>
            ))}
          </ul>
        </section>

        <section>
          <Heading
            step={2}
            icon={Target}
            title="Pourquoi c’est pour Givaudan"
            sousTitre="Le lien entre ce qu’ils annoncent et ce que la maison sait faire."
          />
          <p className="mt-2 rounded-xl bg-white p-3.5 text-[13px] leading-relaxed @5xl:text-[14px]">
            {prospect.fit}
          </p>

          {prospect.raisons.length > 0 && (
            <ul className="mt-2 flex flex-col gap-1">
              {prospect.raisons.map((raison) => (
                <li
                  key={raison}
                  className="flex gap-2 px-1 text-[12px] leading-relaxed text-[#667085]"
                >
                  <span aria-hidden="true" className="text-[#172033]">
                    ·
                  </span>
                  {raison}
                </li>
              ))}
            </ul>
          )}

          {prospect.reserves.length > 0 && (
            <div className="mt-2 rounded-xl bg-amber-50 p-3">
              <p className="flex items-center gap-1.5 text-[12px] font-medium text-amber-800">
                <CircleAlert size={13} />À vérifier avant d’appeler
              </p>
              <ul className="mt-1.5 flex flex-col gap-1">
                {prospect.reserves.map((reserve) => (
                  <li
                    key={reserve}
                    className="text-[12px] leading-relaxed text-amber-800"
                  >
                    {reserve}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>

        <section>
          <Heading
            step={3}
            icon={BadgeCheck}
            title="Vos arguments pour le convertir"
            sousTitre="Les questions servent à comprendre, ceux-ci servent à convaincre. Chacun porte sa preuve et l’objection auquel il répond."
          />
          <ul className="mt-2 flex flex-col gap-2">
            {argumentaire.map((argument) => (
              <li key={argument.titre} className="rounded-xl bg-white p-3.5">
                <p className="text-[14px] leading-snug font-medium @5xl:text-[15px]">
                  {argument.titre}
                </p>
                <p className="mt-1.5 text-[13px] leading-relaxed text-[#667085]">
                  {argument.detail}
                </p>

                <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                  <span className="rounded-full bg-[#E6F03C] px-2 py-0.5 text-[11px] font-medium text-[#172033]">
                    {PREUVE_LABEL[argument.preuve.nature]}
                  </span>

                  {(argument.preuve.nature === 'leur_annonce' ||
                    argument.preuve.nature === 'marche') && (
                    <a
                      href={argument.preuve.url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#f4f4f4] px-2.5 py-1 text-[11px] font-medium text-[#172033] transition-colors hover:bg-[#ececec]"
                    >
                      <ExternalLink size={11} />
                      {argument.preuve.source}
                    </a>
                  )}

                  {argument.preuve.nature === 'deja_fait' && (
                    <button
                      type="button"
                      onClick={() =>
                        openPreparation(
                          (argument.preuve as { opportunityId: string })
                            .opportunityId,
                        )
                      }
                      className="inline-flex items-center gap-1 rounded-full bg-[#f4f4f4] px-2.5 py-1 text-[11px] font-medium text-[#172033] transition-colors hover:bg-[#ececec]"
                    >
                      <Building2 size={11} />
                      Voir ce dossier
                      <ArrowRight size={11} />
                    </button>
                  )}
                </div>

                {(argument.preuve.nature === 'leur_annonce' ||
                  argument.preuve.nature === 'marche' ||
                  argument.preuve.nature === 'deja_fait') && (
                  <p className="mt-2 border-l-2 border-[#E6F03C] pl-2.5 text-[12px] leading-relaxed text-[#667085]">
                    {datesEnLettres(argument.preuve.texte)}
                  </p>
                )}

                <p className="mt-2.5 text-[12px] leading-relaxed text-[#9aa3b2]">
                  Répond à {argument.objection}
                </p>
              </li>
            ))}
          </ul>
          {references.length > 0 && (
            <p className="mt-2 px-1 text-[11px] leading-relaxed text-[#9aa3b2]">
              Les références internes servent à savoir que la maison sait faire,
              pas à citer un nom : ne nommez pas un client à un prospect sans
              son accord.
            </p>
          )}
        </section>

        <section>
          <Heading
            step={4}
            icon={MessagesSquare}
            title="Les 3 questions du premier appel"
            sousTitre="Un premier contact ne vend pas : il valide le signal, trouve qui décide, et obtient la suite."
          />
          <p className="mt-2 rounded-xl bg-white p-3.5 text-[13px] leading-relaxed">
            <span className="font-medium">Objectif de l’appel.</span>{' '}
            {objectifDApproche(prospect)}
          </p>
          <ol className="mt-2 flex flex-col gap-2.5">
            {questions.map((item, index) => (
              <li key={item.question} className="rounded-xl bg-white p-3.5">
                <div className="flex gap-3">
                  <span className="grid size-6 shrink-0 place-items-center rounded-full bg-[#E6F03C] text-[12px] font-semibold tabular-nums">
                    {index + 1}
                  </span>
                  <div className="min-w-0">
                    <p className="text-[14px] leading-snug @5xl:text-[15px]">
                      {item.question}
                    </p>
                    <p className="mt-2.5 text-[12px] leading-relaxed text-[#667085]">
                      <span className="font-medium text-[#172033]">
                        Pourquoi cette question :
                      </span>{' '}
                      {item.why}
                    </p>
                    <p className="mt-1.5 text-[12px] leading-relaxed text-[#667085]">
                      <span className="font-medium text-[#172033]">
                        À repartir avec :
                      </span>{' '}
                      {item.cherche}
                    </p>
                  </div>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section>
          <Heading
            step={5}
            icon={Compass}
            title="Par où commencer"
            sousTitre="Le moment et l’angle, pas un script."
          />
          <div className="mt-2 rounded-xl bg-white p-3.5">
            <p className="text-[13px] leading-relaxed">{prospect.entry}</p>
            <div className="mt-3">
              <CopyPreparation text={pressePapier} />
            </div>
            <p className="mt-2.5 text-[11px] leading-relaxed text-[#9aa3b2]">
              <Building2 size={11} className="mr-1 inline align-[-1px]" />
              Veille d’entreprise, pas de personnes : GOR ne lit que des
              annonces publiques, et n’enregistre aucune donnée personnelle.
            </p>
          </div>
        </section>
      </div>
    </EmbedFrame>
  );
}
