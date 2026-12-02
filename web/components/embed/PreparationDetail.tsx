'use client';

import {
  ArrowRight,
  CalendarClock,
  CheckCheck,
  CircleHelp,
  Compass,
  Radar,
  Target,
  TriangleAlert,
} from 'lucide-react';
import EmbedFrame from '@/components/embed/EmbedFrame';
import CopyPreparation from '@/components/embed/CopyPreparation';
import { getCopilotContext } from '@/lib/copilot';
import { LEVEL_LABEL, getOpportunityDetail } from '@/lib/crm';
import {
  avancement,
  debriefDe,
  ouvrirDebrief,
  useDebriefs,
} from '@/lib/debrief-store';
import { closeDetail, openDebrief, openPiste } from '@/lib/embed-store';
import { getPisteOfOpportunity } from '@/lib/pistes';

/**
 * Le passage de l'avant à l'après.
 *
 * C'est le moment le plus fragile du parcours : si le commercial range son
 * téléphone en sortant de réunion, le débrief n'aura jamais lieu. Le bouton
 * est donc le premier de la page, et il ouvre directement l'écran de débrief
 * — pas une notification pour plus tard.
 *
 * Dans un vrai Salesforce, GOR n'aurait même pas à demander : l'événement a
 * une date, elle est passée, l'outil le sait. Ici on l'affiche.
 */
function ApresRendezVous({
  preparationId,
  questions,
}: {
  preparationId: string;
  questions: number;
}) {
  const etat = useDebriefs();
  const debrief = debriefDe(etat, preparationId);

  if (!debrief) {
    return (
      <button
        type="button"
        onClick={() => {
          ouvrirDebrief(preparationId);
          openDebrief(preparationId);
        }}
        className="inline-flex items-center gap-1.5 rounded-full bg-[#172033] px-3 py-1.5 text-[12px] font-medium text-white transition-colors hover:bg-[#0f1726]"
      >
        <CheckCheck size={13} />
        Rendez-vous passé
      </button>
    );
  }

  const { traitees, total } = avancement(debrief, questions);

  return (
    <button
      type="button"
      onClick={() => openDebrief(preparationId)}
      className="inline-flex items-center gap-1.5 rounded-full bg-[#172033] px-3 py-1.5 text-[12px] font-medium text-white transition-colors hover:bg-[#0f1726]"
    >
      <CheckCheck size={13} />
      {traitees === total
        ? 'Voir le débrief'
        : `Reprendre le débrief · ${traitees}/${total}`}
    </button>
  );
}

function Block({
  step,
  icon: Icon,
  title,
  children,
}: {
  step: number;
  icon: React.ComponentType<{ size?: number }>;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="min-w-0">
      <h2 className="flex items-center gap-2 text-[12px] font-medium text-[#667085]">
        <span className="grid size-4 shrink-0 place-items-center rounded-full bg-black/5 text-[10px] font-semibold text-[#172033] tabular-nums">
          {step}
        </span>
        <Icon size={12} />
        {title}
      </h2>
      <div className="mt-2">{children}</div>
    </section>
  );
}

/**
 * La préparation commerciale d'un client, en six blocs (§10.2).
 *
 * C'est le livrable que le commercial emporte en rendez-vous, et le document
 * est précis sur ce qu'il contient : le contexte du client, le contexte de
 * l'opportunité, l'objectif de l'échange, les questions, les points
 * d'attention, l'approche suggérée.
 *
 * Agrandi, les questions passent à gauche — c'est ce qui sert pendant
 * l'échange — et le contexte reste en appui à droite. Ancré, tout s'empile
 * dans l'ordre des blocs.
 *
 * Le garde-fou du §10.5 est affiché, pas sous-entendu : ceci aide à préparer,
 * ce n'est pas une parole de Givaudan.
 */
export default function PreparationDetail({
  opportunityId,
}: {
  opportunityId: string;
}) {
  const context = getCopilotContext(opportunityId);
  if (!context) return null;

  const detail = getOpportunityDetail(opportunityId);
  const opportunity = detail?.opportunity;
  const piste = getPisteOfOpportunity(opportunityId);
  const attention = [
    ...(context.blocker ? [context.blocker] : []),
    ...context.missing,
  ];

  const plain = [
    `Préparation — ${context.client.name}`,
    `Piste : ${context.opportunity.title}`,
    '',
    `Objectif de l'échange : ${context.objective}`,
    '',
    'Questions suggérées :',
    ...context.questions.map((item, index) => `${index + 1}. ${item.question}`),
    '',
    ...(attention.length > 0
      ? ['Points d’attention :', ...attention.map((item) => `- ${item}`)]
      : []),
  ].join('\n');

  return (
    <EmbedFrame
      title={context.client.name}
      subtitle={`${context.opportunity.title} · ${context.client.sector}`}
      back={{ label: 'Mes préparations', onBack: closeDetail }}
      pills={
        opportunity
          ? [
              { label: `Priorité ${opportunity.priority}` },
              ...(opportunity.estimated_potential
                ? [
                    {
                      label: `Potentiel ${LEVEL_LABEL[opportunity.estimated_potential].toLowerCase()}`,
                    },
                  ]
                : []),
              { label: opportunity.category },
            ]
          : []
      }
    >
      <div className="mb-3 flex flex-wrap items-center gap-1.5">
        {context.plannedMeeting && (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EFE9FC] px-3 py-1 text-[12px] text-[#6542C2]">
            <CalendarClock size={13} />
            Rendez-vous le {context.plannedMeeting.date}
          </span>
        )}
        <ApresRendezVous
          preparationId={opportunityId}
          questions={context.questions.length}
        />
        <CopyPreparation text={plain} />
        {piste && (
          <button
            type="button"
            onClick={() => openPiste(piste.id)}
            className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1.5 text-[12px] text-[#667085] transition-colors hover:text-[#172033]"
          >
            Revenir à la piste
            <ArrowRight size={12} />
          </button>
        )}
      </div>

      <div className="grid gap-4 @5xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] @5xl:gap-6">
        <div className="flex min-w-0 flex-col gap-4 @5xl:order-1">
          <Block step={3} icon={Target} title="Objectif de l’échange">
            <p className="rounded-xl bg-[#f4f4f4] p-3 text-[13px] leading-relaxed">
              {context.objective}
            </p>
          </Block>

          <Block
            step={4}
            icon={Radar}
            title={`Questions suggérées · ${context.questions.length}`}
          >
            <ol className="flex flex-col gap-2">
              {context.questions.map((item, index) => (
                <li key={item.question} className="rounded-xl bg-[#f4f4f4] p-3">
                  <div className="flex gap-2.5">
                    <span className="grid size-5 shrink-0 place-items-center rounded-full bg-[#E6F03C] text-[11px] font-semibold tabular-nums">
                      {index + 1}
                    </span>
                    <div className="min-w-0">
                      <p className="text-[13px] leading-relaxed @5xl:text-[14px]">
                        « {item.question} »
                      </p>
                      <p className="mt-2 border-l-2 border-[#E6F03C] pl-2.5 text-[12px] leading-relaxed text-[#667085]">
                        {item.why}
                      </p>
                      {item.info_sought && (
                        <span className="mt-2 inline-block rounded-full bg-white px-2 py-0.5 text-[11px] font-medium text-[#667085]">
                          Cherche : {item.info_sought}
                        </span>
                      )}
                    </div>
                  </div>
                </li>
              ))}
            </ol>
          </Block>
        </div>

        <div className="flex min-w-0 flex-col gap-4 @5xl:order-2">
          <Block step={1} icon={Compass} title="Contexte client">
            <ul className="flex flex-col gap-1.5">
              {context.known.map((item) => (
                <li
                  key={item}
                  className="rounded-lg bg-[#f4f4f4] px-2.5 py-2 text-[12px] leading-relaxed"
                >
                  {item}
                </li>
              ))}
            </ul>
          </Block>

          <Block step={2} icon={Radar} title="Contexte de l’opportunité">
            <p className="rounded-xl bg-[#f4f4f4] p-3 text-[12px] leading-relaxed">
              {detail?.justification?.reasoning ??
                opportunity?.description ??
                context.opportunity.title}
            </p>
          </Block>

          {attention.length > 0 && (
            <Block step={5} icon={TriangleAlert} title="Points d’attention">
              <ul className="flex flex-col gap-1.5">
                {attention.map((item) => (
                  <li
                    key={item}
                    className="flex gap-2 rounded-lg bg-white px-2.5 py-2 text-[12px] leading-relaxed"
                  >
                    <CircleHelp
                      size={13}
                      className="mt-0.5 shrink-0 text-[#667085]"
                    />
                    {item}
                  </li>
                ))}
              </ul>
            </Block>
          )}

          <Block
            step={6}
            icon={ArrowRight}
            title="Approche commerciale suggérée"
          >
            <p className="rounded-xl bg-[#f4f4f4] p-3 text-[12px] leading-relaxed">
              {opportunity?.next_action ?? piste?.approach}
            </p>
            <p className="mt-2 rounded-lg bg-white px-2.5 py-2 text-[11px] leading-relaxed text-[#667085]">
              Aide à la préparation, pas une parole de Givaudan. Ce qui n’est
              pas sourcé reste à vérifier avec le client.
            </p>
          </Block>
        </div>
      </div>
    </EmbedFrame>
  );
}
