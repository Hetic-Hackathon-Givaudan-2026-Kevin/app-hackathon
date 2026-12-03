'use client';

import { useState } from 'react';
import {
  ArrowRight,
  Building2,
  ExternalLink,
  Lightbulb,
  CalendarClock,
  CalendarPlus,
  Check,
  CheckCheck,
  CircleHelp,
  Compass,
  Database,
  MessagesSquare,
  Pencil,
  Play,
  Radar,
  Smartphone,
  Sparkles,
  Target,
  TriangleAlert,
  Video,
} from 'lucide-react';
import EmbedFrame from '@/components/embed/EmbedFrame';
import CopyPreparation from '@/components/embed/CopyPreparation';
import { getCopilotContext } from '@/lib/copilot';
import { LEVEL_LABEL, SOURCE_LABEL, getOpportunityDetail } from '@/lib/crm';
import type { Signal } from '@/lib/crm';
import {
  CONFIANCE,
  NATURE,
  cherche,
  dateCourte,
  datesEnLettres,
  pointAVerifier,
  raisonnement,
} from '@/lib/phrases';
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
import { besoinsDepuisOpportunite } from '@/lib/besoins';
import { useMaintenant } from '@/lib/horloge';
import { getPisteOfOpportunity } from '@/lib/pistes';
import { mieuxDit } from '@/lib/reformulations';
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
  const [edition, setEdition] = useState(false);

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
      className={`mb-3 rounded-[24px] p-3.5 transition-colors ${
        imminent ? 'bg-[#172033] text-white' : 'bg-white'
      }`}
    >
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
        <h2 className="flex items-center gap-1.5 text-[12px] font-medium">
          <CalendarClock size={13} />
          Le rendez-vous
        </h2>

        {/* Le champ de date ne ressemblait pas à un champ : rien ne disait
            qu'on pouvait cliquer dessus, et la date s'affichait deux fois — en
            chiffres dans le champ, en lettres à côté. Il n'y a plus qu'un
            bouton, qui dit ce qu'il fait, et une seule date, en lettres. Le
            champ natif n'apparaît qu'au moment de choisir, avec le sélecteur
            du navigateur ouvert d'office. */}
        {edition ? (
          <input
            type="datetime-local"
            autoFocus
            value={quand}
            onChange={(evenement) =>
              definirQuand(preparationId, evenement.target.value)
            }
            onBlur={() => setEdition(false)}
            onKeyDown={(evenement) => {
              if (evenement.key === 'Enter' || evenement.key === 'Escape') {
                setEdition(false);
              }
            }}
            ref={(noeud) => {
              try {
                noeud?.showPicker?.();
              } catch {
                // Navigateur sans sélecteur programmable, ou geste non
                // reconnu : le champ reste saisissable au clavier.
              }
            }}
            className={`rounded-lg px-2.5 py-1.5 text-[12px] outline-none ${
              imminent
                ? 'bg-white/10 text-white [color-scheme:dark]'
                : 'bg-white text-[#172033] ring-1 ring-[#172033]/15'
            }`}
          />
        ) : (
          <button
            type="button"
            onClick={() => setEdition(true)}
            title={
              quand
                ? 'Modifier la date du rendez-vous'
                : 'Ajouter la date du rendez-vous'
            }
            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[12px] font-medium transition-colors ${
              imminent
                ? 'bg-white/10 text-white hover:bg-white/20'
                : 'bg-white/70 text-[#172033] ring-1 ring-black/5 ring-inset hover:bg-[#ececec]'
            }`}
          >
            {quand ? (
              <>
                <Pencil size={12} />
                {maintenant > 0
                  ? libelleQuand(quand, maintenant)
                  : 'Modifier la date'}
              </>
            ) : (
              <>
                <CalendarPlus size={13} />
                Ajouter la date du rendez-vous
              </>
            )}
          </button>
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
            className="inline-flex items-center gap-1.5 rounded-full bg-lime px-3 py-1.5 text-[12px] font-medium text-[#172033] transition-opacity hover:opacity-90"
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
                  ? 'bg-lime text-[#172033] hover:opacity-90'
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
                  ? 'bg-lime text-[#172033] hover:opacity-90'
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

/**
 * Un bloc de la préparation.
 *
 * Les numéros suivaient l'ordre du cahier des charges, pas l'ordre à l'écran :
 * la mise en page en deux colonnes affichait 3 et 4 avant 1 et 2, et une fois
 * empilée on lisait 3, 4, 1, 2, 5, 6. Un commercial qui voit cette suite se
 * demande ce qu'il a raté.
 *
 * La préparation est donc une **seule colonne**, numérotée dans l'ordre où on
 * la lit, avec une largeur de lecture. Les deux colonnes n'avaient de sens que
 * pour garder les questions sous les yeux pendant l'échange ; c'est désormais
 * le rôle du mode pendant.
 */
function Block({
  step,
  icon: Icon,
  title,
  sousTitre,
  children,
}: {
  step: number;
  icon: React.ComponentType<{ size?: number }>;
  title: string;
  /** Ce que le commercial doit faire de ce bloc, quand ce n'est pas évident. */
  sousTitre?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="min-w-0">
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
      <div className="mt-2">{children}</div>
    </section>
  );
}

/**
 * Un signal, avec ce qui permet d'y accorder du crédit : constaté ou déduit,
 * d'où il sort, et de quand il date.
 *
 * C'est la demande la plus importante de la revue : « quand ce sont des faits,
 * il faut mettre les liens pour que la personne puisse vérifier ». Nos
 * données ne portent pas d'URL — en inventer serait pire que de ne rien
 * mettre. On donne donc la référence exacte : le système, la date, et
 * l'identifiant de l'enregistrement, qui est ce qu'on tape dans Salesforce ou
 * Pegasus pour retrouver la source. Le jour où l'intégration est réelle, cette
 * référence devient un lien, et il n'y a qu'ici à changer.
 */
function Preuve({ signal }: { signal: Signal }) {
  const nature = NATURE[signal.evidence_type] ?? NATURE.hypothese;
  const constate = signal.evidence_type === 'fait';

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
        {datesEnLettres(signal.description)}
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
          <Database size={11} />
          {SOURCE_LABEL[signal.source_type] ?? signal.source_type}
          {' · '}
          {dateCourte(signal.source_date)}
        </span>
        {signal.confidence && (
          <span className="rounded-full bg-white/70 px-2 py-0.5 text-[11px] text-[#667085]">
            {CONFIANCE[signal.confidence] ?? signal.confidence}
          </span>
        )}
        {constate && signal.url ? (
          <a
            href={signal.url}
            target="_blank"
            rel="noopener noreferrer"
            title={
              signal.url_simule
                ? 'Lien CRM de démonstration vers la fiche d’origine'
                : 'Ouvrir la source publique'
            }
            className="ml-auto inline-flex items-center gap-1 font-mono text-[10px] text-[#3b6fd4] underline"
          >
            {signal.id}
            <ExternalLink size={10} />
          </a>
        ) : (
          <span className="ml-auto font-mono text-[10px] text-[#9aa3b2]">
            {signal.id}
          </span>
        )}
      </div>
    </li>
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
  // Les sujets voisins : une deuxième affaire commence souvent là.
  const besoins = besoinsDepuisOpportunite(opportunityId);

  const attention = [
    ...(context.blocker
      ? [mieuxDit(`blocker:${opportunityId}`, context.blocker)]
      : []),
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
      // La catégorie répétait le titre du sujet affiché juste au-dessus
      // (« Bouillon à teneur réduite en sel » et « Réduction de sel ») : on
      // garde le titre, qui est le plus précis. Et les deux pastilles qui
      // restent sont colorées selon leur niveau — une priorité haute et une
      // priorité basse ne doivent pas se ressembler.
      pills={
        opportunity
          ? [
              {
                label: `Priorité ${opportunity.priority}`,
                tone: opportunity.priority === 'haute' ? 'fort' : 'neutre',
              },
              ...(opportunity.estimated_potential
                ? [
                    {
                      label: `Potentiel ${LEVEL_LABEL[opportunity.estimated_potential].toLowerCase()}`,
                      tone:
                        opportunity.estimated_potential === 'elevee'
                          ? 'bon'
                          : 'neutre',
                    } as const,
                  ]
                : []),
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

      <div className="flex max-w-[760px] min-w-0 flex-col gap-5">
        <Block step={1} icon={Building2} title="Où en est ce client">
          <div className="rounded-[18px] bg-white p-3.5">
            <p className="text-[13px] leading-relaxed @5xl:text-[14px]">
              {context.situation ??
                opportunity?.description ??
                context.opportunity.title}
            </p>

            {context.projets.length > 0 && (
              <p className="mt-2.5 text-[12px] leading-relaxed text-[#667085]">
                <span className="font-medium text-[#172033]">
                  Projets en cours :
                </span>{' '}
                {context.projets.join(', ')}.
              </p>
            )}

            {context.besoins.length > 0 && (
              <p className="mt-1.5 text-[12px] leading-relaxed text-[#667085]">
                <span className="font-medium text-[#172033]">
                  Besoins qu’il a déjà exprimés :
                </span>{' '}
                {context.besoins.join(' · ')}.
              </p>
            )}
          </div>
        </Block>

        <Block step={2} icon={Radar} title="Pourquoi GOR a remonté ce sujet">
          <p className="rounded-[18px] bg-white p-3.5 text-[13px] leading-relaxed">
            {mieuxDit(
              `reasoning:${opportunityId}`,
              raisonnement(
                detail?.justification?.reasoning ??
                  opportunity?.description ??
                  context.opportunity.title,
              ),
            )}
          </p>

          {(context.faits.length > 0 || context.hypotheses.length > 0) && (
            <ul className="mt-2 flex flex-col gap-2">
              {[...context.faits, ...context.hypotheses].map((signal) => (
                <Preuve key={signal.id} signal={signal} />
              ))}
            </ul>
          )}
        </Block>

        <Block
          step={3}
          icon={Target}
          title="Ce que vous visez pendant l’échange"
        >
          <p className="rounded-[18px] bg-white p-3.5 text-[13px] leading-relaxed @5xl:text-[14px]">
            {context.objective}
          </p>
        </Block>

        <Block
          step={4}
          icon={MessagesSquare}
          title={`Les ${context.questions.length} questions à poser`}
        >
          <ol className="flex flex-col gap-2.5">
            {context.questions.map((item, index) => (
              <li key={item.question} className="rounded-[18px] bg-white p-3.5">
                <div className="flex gap-3">
                  <span className="grid size-6 shrink-0 place-items-center rounded-full bg-lime text-[12px] font-semibold tabular-nums">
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
                      {mieuxDit(`why:${opportunityId}:${index}`, item.why)}
                    </p>

                    {item.info_sought && (
                      <p className="mt-1.5 text-[12px] leading-relaxed text-[#667085]">
                        <span className="font-medium text-[#172033]">
                          À repartir avec :
                        </span>{' '}
                        {cherche(item.info_sought)}.
                      </p>
                    )}
                  </div>
                </div>
              </li>
            ))}
          </ol>
        </Block>

        {attention.length > 0 && (
          <Block
            step={5}
            icon={TriangleAlert}
            title="Ce qui n’est pas encore établi"
            sousTitre="À confirmer avant d’engager Givaudan sur quoi que ce soit."
          >
            <ul className="flex flex-col gap-1.5">
              {attention.map((item) => (
                <li
                  key={item}
                  className="flex gap-2 rounded-[18px] bg-white px-3 py-2.5 text-[13px] leading-relaxed"
                >
                  <CircleHelp
                    size={14}
                    className="mt-0.5 shrink-0 text-[#667085]"
                  />
                  {pointAVerifier(item)}
                </li>
              ))}
            </ul>
          </Block>
        )}

        {besoins.length > 0 && (
          <Block
            step={6}
            icon={Lightbulb}
            title="Ce client pourrait aussi avoir besoin de…"
          >
            <ul className="flex flex-col gap-2">
              {besoins.map((besoin) => (
                <li
                  key={besoin.categorie}
                  className="rounded-[18px] bg-white p-3.5"
                >
                  <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span className="rounded-full bg-[#172033] px-2 py-0.5 text-[11px] font-medium text-white">
                      {besoin.categorie}
                    </span>
                    <span className="text-[11px] text-[#9aa3b2]">
                      découle de « {besoin.depuis.title} »
                    </span>
                  </p>

                  <p className="mt-2 text-[13px] leading-relaxed">
                    {besoin.parceQue}
                  </p>

                  <p className="mt-2.5 text-[13px] leading-relaxed">
                    <span className="font-medium">
                      La question qui l’ouvre.
                    </span>{' '}
                    {besoin.question}
                  </p>

                  {besoin.appui && (
                    <a
                      href={besoin.appui.url}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-2.5 inline-flex items-center gap-1.5 rounded-full bg-white/70 px-2.5 py-1 text-[11px] font-medium text-[#172033] transition-colors hover:bg-[#ececec]"
                    >
                      <ExternalLink size={11} />
                      Le marché va dans ce sens · {besoin.appui.source}
                    </a>
                  )}
                </li>
              ))}
            </ul>
            <p className="mt-2 px-1 text-[11px] leading-relaxed text-[#9aa3b2]">
              Ce sont des conséquences techniques connues, pas des statistiques
              : un édulcorant laisse une amertume, une protéine végétale laisse
              une note de pois. À confirmer avec le client comme tout le reste.
            </p>
          </Block>
        )}

        <Block
          step={besoins.length > 0 ? 7 : 6}
          icon={Compass}
          title="Par où commencer"
        >
          <p className="rounded-[18px] bg-white p-3.5 text-[13px] leading-relaxed">
            {mieuxDit(
              `action:${opportunityId}`,
              opportunity?.next_action ?? piste?.approach ?? '',
            )}
          </p>
          <p className="mt-2 px-1 text-[11px] leading-relaxed text-[#9aa3b2]">
            Cette préparation aide à poser les bonnes questions. Elle n’engage
            pas Givaudan, et ce qui n’est pas marqué « constaté » reste à
            vérifier avec le client.
          </p>
        </Block>
      </div>
    </EmbedFrame>
  );
}
