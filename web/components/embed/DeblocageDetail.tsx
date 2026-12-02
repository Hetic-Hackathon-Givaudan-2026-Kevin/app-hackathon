'use client';

import {
  ArrowRight,
  Building2,
  ExternalLink,
  Globe,
  MessagesSquare,
  Moon,
  TriangleAlert,
} from 'lucide-react';
import EmbedFrame from '@/components/embed/EmbedFrame';
import CopyPreparation from '@/components/embed/CopyPreparation';
import { closeDetail, openPreparation } from '@/lib/embed-store';
import { datesEnLettres, dateLongue } from '@/lib/phrases';
import { raisonDeRappeler, situationBloquee } from '@/lib/ponts';

/**
 * Réveiller une opportunité qui dort.
 *
 * C'est le pont dans le sens « dehors vers dedans ». Une opportunité arrêtée
 * depuis des semaines ne se débloque pas en rappelant pour rappeler : le
 * commercial n'a rien de nouveau à dire, et il le sait, donc il ne rappelle
 * pas. Elle se débloque quand quelque chose a changé **dehors**.
 *
 * L'écran raconte donc trois choses dans l'ordre : ce qui coinçait, ce qui a
 * bougé sur le marché depuis, et comment relier les deux au téléphone. La
 * dernière partie est la seule qui compte vraiment — c'est la phrase que le
 * commercial va prononcer.
 *
 * Et comme ailleurs, chaque fait extérieur porte son lien. Un commercial qui
 * rappelle un client en citant un article doit pouvoir l'avoir lu.
 */
export default function DeblocageDetail({
  opportunityId,
}: {
  opportunityId: string;
}) {
  const situation = situationBloquee(opportunityId);
  if (!situation) return null;

  const pressePapier = [
    `${situation.clientName} — ${situation.title}`,
    `Sans nouvelle depuis ${situation.moisSansSignal} mois.`,
    '',
    `Ce qui coinçait : ${situation.blocage}`,
    '',
    'Ce qui a changé dehors :',
    ...situation.leviers.map(
      (levier) =>
        `- ${levier.what} [${levier.source}${levier.date ? `, ${dateLongue(levier.date)}` : ''}] ${levier.url}`,
    ),
    '',
    `Angle de rappel : ${raisonDeRappeler(situation)}`,
  ].join('\n');

  return (
    <EmbedFrame
      title={situation.clientName}
      subtitle={`${situation.title} · ${situation.sector}`}
      back={{ label: 'Veille marché', onBack: closeDetail }}
      pills={[
        {
          label: `Sans nouvelle depuis ${situation.moisSansSignal} mois`,
          tone: situation.moisSansSignal >= 6 ? 'fort' : 'neutre',
        },
        { label: situation.category },
      ]}
    >
      <div className="flex max-w-[760px] min-w-0 flex-col gap-5">
        <section>
          <h2 className="flex items-center gap-2 text-[13px] font-medium @5xl:text-[14px]">
            <span className="grid size-5 shrink-0 place-items-center rounded-full bg-[#172033] text-[11px] font-semibold text-white tabular-nums">
              1
            </span>
            <Moon size={14} />
            Où ça s’est arrêté
          </h2>
          <div className="mt-2 rounded-xl bg-white p-3.5">
            <p className="flex gap-2 text-[14px] leading-snug @5xl:text-[15px]">
              <TriangleAlert
                size={15}
                className="mt-0.5 shrink-0 text-amber-600"
              />
              {situation.blocage}
            </p>
            <p className="mt-2.5 text-[12px] leading-relaxed text-[#667085]">
              Dernier signal le{' '}
              {situation.dernierSignal
                ? dateLongue(situation.dernierSignal)
                : '—'}
              . Depuis, plus rien n’est remonté dans vos systèmes.
            </p>
          </div>
        </section>

        <section>
          <h2 className="flex items-center gap-2 text-[13px] font-medium @5xl:text-[14px]">
            <span className="grid size-5 shrink-0 place-items-center rounded-full bg-[#172033] text-[11px] font-semibold text-white tabular-nums">
              2
            </span>
            <Globe size={14} />
            Ce qui a changé dehors
          </h2>
          <p className="mt-1 ml-7 text-[12px] leading-relaxed text-[#667085]">
            Des faits publics sur le même sujet, que votre client ne connaît
            peut-être pas.
          </p>
          <ul className="mt-2 flex flex-col gap-2">
            {situation.leviers.map((levier) => (
              <li
                key={levier.url + levier.what}
                className="rounded-xl bg-white p-3.5"
              >
                <p className="text-[13px] leading-relaxed">
                  {datesEnLettres(levier.what)}
                </p>
                <a
                  href={levier.url}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-[#f4f4f4] px-2.5 py-1 text-[11px] font-medium text-[#172033] transition-colors hover:bg-[#ececec]"
                >
                  <ExternalLink size={11} />
                  {levier.source}
                  {levier.date
                    ? ` · ${dateLongue(levier.date)}`
                    : ' · date non précisée'}
                </a>
              </li>
            ))}
          </ul>
        </section>

        <section>
          <h2 className="flex items-center gap-2 text-[13px] font-medium @5xl:text-[14px]">
            <span className="grid size-5 shrink-0 place-items-center rounded-full bg-[#172033] text-[11px] font-semibold text-white tabular-nums">
              3
            </span>
            <MessagesSquare size={14} />
            Pourquoi les rappeler maintenant
          </h2>
          <div className="mt-2 rounded-xl bg-[#172033] p-3.5 text-white">
            <p className="text-[14px] leading-relaxed @5xl:text-[15px]">
              {raisonDeRappeler(situation)}
            </p>
            <p className="mt-2.5 text-[12px] leading-relaxed text-white/60">
              L’intérêt de cet angle : la raison d’appeler ne vient pas de vous,
              elle vient du marché. C’est ce qui fait la différence entre une
              relance et une information.
            </p>
          </div>

          <div className="mt-2 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => openPreparation(situation.opportunityId)}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#E6F03C] px-3 py-1.5 text-[12px] font-medium text-[#172033] transition-opacity hover:opacity-90"
            >
              Préparer le rappel
              <ArrowRight size={13} />
            </button>
            <CopyPreparation text={pressePapier} />
          </div>

          <p className="mt-2.5 px-1 text-[11px] leading-relaxed text-[#9aa3b2]">
            <Building2 size={11} className="mr-1 inline align-[-1px]" />
            Les faits extérieurs sont des annonces publiques d’entreprises.
            Aucune donnée personnelle n’est lue ni conservée.
          </p>
        </section>
      </div>
    </EmbedFrame>
  );
}
