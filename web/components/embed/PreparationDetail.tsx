'use client';

import {
  ArrowRight,
  CalendarClock,
  CheckCheck,
  CircleHelp,
  Compass,
  Play,
  Radar,
  Smartphone,
  Target,
  TriangleAlert,
  Video,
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
import {
  closeDetail,
  openDebrief,
  openPendant,
  openPiste,
} from '@/lib/embed-store';
import { useMaintenant } from '@/lib/horloge';
import { getPisteOfOpportunity } from '@/lib/pistes';
import { estImminent, libelleQuand } from '@/lib/rendezvous';
import type { Canal } from '@/lib/rendezvous';
import {
  definirQuand,
  demarrer as demarrerRendezvous,
  enCours,
  rendezvousDe,
  useRendezvous,
} from '@/lib/rendezvous-store';

/**
 * Le rendez-vous : quand il a lieu, comment, et ce qu'on en fait.
 *
 * C'est la charnière de tout le parcours. Avant, GOR préparait des questions
 * et attendait sagement que le commercial revienne dire que c'était passé.
 * Maintenant il l'accompagne pendant l'échange, et ce bloc est la porte
 * d'entrée : une heure, un canal, un bouton.
 *
 * Trois décisions s'y lisent.
 *
 * **L'heure est facultative.** Un commercial qui n'a pas envie de la saisir
 * garde exactement l'outil d'avant. Une date obligatoire deviendrait un péage,
 * et un péage se contourne en n'utilisant pas l'outil.
 *
 * **Le canal se demande au démarrage, pas à la saisie.** C'est maintenant
 * qu'il sait s'il a décroché son téléphone ou ouvert Teams. Et comme le choix
 * du canal *est* le bouton de démarrage, il n'y a pas d'étape en plus : un
 * clic, et l'écran adapté s'ouvre.
 *
 * **Le chemin d'avant reste ouvert.** « Rendez-vous passé » est toujours là,
 * discrètement, pour celui qui n'a pas utilisé le mode pendant — en démo comme
 * en vrai, on ne doit jamais se retrouver coincé.
 */
function LeRendezVous({
  preparationId,
  questions,
  prevu,
}: {
  preparationId: string;
  questions: number;
  /** La date annoncée par le CRM, déjà mise en forme, s'il y en a une. */
  prevu: string | null;
}) {
  const debriefs = useDebriefs();
  const debrief = debriefDe(debriefs, preparationId);
  const etatRdv = useRendezvous();
  const rdv = rendezvousDe(etatRdv, preparationId);

  // Zéro tant que l'heure n'est pas connue — c'est-à-dire au rendu serveur et
  // au premier rendu client. On n'affiche alors aucun libellé de temps, ce qui
  // évite que le serveur et le navigateur annoncent deux minutes différentes.
  const maintenant = useMaintenant();

  const demarre = (canal: Canal) => {
    demarrerRendezvous(preparationId, canal);
    openPendant(preparationId);
  };

  const quand = rdv?.quand ?? '';
  const imminent = Boolean(
    maintenant && quand && estImminent(quand, maintenant),
  );

  return (
    <section
      className={`mb-3 rounded-2xl p-3.5 transition-colors ${
        imminent ? 'bg-[#172033] text-white' : 'bg-white'
      }`}
    >
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
        <h2 className="flex items-center gap-1.5 text-[12px] font-medium">
          <CalendarClock size={13} />
          Le rendez-vous
        </h2>

        <label className="flex items-center gap-2 text-[12px]">
          <span className="sr-only">Date et heure du rendez-vous</span>
          <input
            type="datetime-local"
            value={quand}
            onChange={(evenement) =>
              definirQuand(preparationId, evenement.target.value)
            }
            className={`rounded-lg px-2 py-1 text-[12px] outline-none ${
              imminent
                ? 'bg-white/10 text-white [color-scheme:dark]'
                : 'bg-[#f4f4f4] text-[#172033]'
            }`}
          />
        </label>

        {maintenant > 0 && quand && (
          <span
            className={`text-[12px] font-medium ${imminent ? '' : 'text-[#667085]'}`}
          >
            {libelleQuand(quand, maintenant)}
          </span>
        )}

        {!quand && prevu && (
          <span
            className={`text-[12px] ${imminent ? 'text-white/70' : 'text-[#9aa3b2]'}`}
          >
            Le CRM annonce le {prevu}
          </span>
        )}
      </div>

      {debrief ? (
        <div className="mt-2.5">
          <button
            type="button"
            onClick={() => openDebrief(preparationId)}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#172033] px-3 py-1.5 text-[12px] font-medium text-white transition-colors hover:bg-[#0f1726]"
          >
            <CheckCheck size={13} />
            {avancement(debrief, questions).traitees === questions
              ? 'Voir le débrief'
              : `Reprendre le débrief · ${avancement(debrief, questions).traitees}/${questions}`}
          </button>
        </div>
      ) : enCours(rdv) ? (
        <div className="mt-2.5">
          <button
            type="button"
            onClick={() => openPendant(preparationId)}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#E6F03C] px-3 py-1.5 text-[12px] font-medium text-[#172033] transition-opacity hover:opacity-90"
          >
            <Play size={12} fill="currentColor" />
            Reprendre le rendez-vous · {rdv?.posees.length ?? 0}/{questions}
          </button>
        </div>
      ) : (
        <div className="mt-2.5">
          <p
            className={`text-[12px] ${imminent ? 'text-white/70' : 'text-[#667085]'}`}
          >
            Vos {questions} questions sous les yeux pendant l’échange :
          </p>
          <div className="mt-1.5 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => demarre('telephone')}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[12px] font-medium transition-colors ${
                imminent
                  ? 'bg-[#E6F03C] text-[#172033] hover:opacity-90'
                  : 'bg-[#172033] text-white hover:bg-[#0f1726]'
              }`}
            >
              <Smartphone size={13} />
              Au téléphone
            </button>
            <button
              type="button"
              onClick={() => demarre('visio')}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[12px] font-medium transition-colors ${
                imminent
                  ? 'bg-[#E6F03C] text-[#172033] hover:opacity-90'
                  : 'bg-[#172033] text-white hover:bg-[#0f1726]'
              }`}
            >
              <Video size={13} />
              En visio
            </button>
            <button
              type="button"
              onClick={() => {
                ouvrirDebrief(preparationId);
                openDebrief(preparationId);
              }}
              className={`rounded-full px-2.5 py-1.5 text-[12px] transition-colors ${
                imminent
                  ? 'text-white/70 hover:bg-white/10 hover:text-white'
                  : 'text-[#667085] hover:bg-black/5 hover:text-[#172033]'
              }`}
            >
              Rendez-vous passé
            </button>
          </div>
        </div>
      )}
    </section>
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
      <LeRendezVous
        preparationId={opportunityId}
        questions={context.questions.length}
        prevu={context.plannedMeeting?.date ?? null}
      />

      <div className="mb-3 flex flex-wrap items-center gap-1.5">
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
