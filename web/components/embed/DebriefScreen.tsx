'use client';

import { CircleSlash, FileDown } from 'lucide-react';
import EmbedFrame from '@/components/embed/EmbedFrame';
import VoiceField from '@/components/embed/VoiceField';
import { telechargerDebrief } from '@/lib/debrief-pdf';
import { getCopilotContext } from '@/lib/copilot';
import {
  avancement,
  basculerNonAbordee,
  debriefDe,
  enregistrerImpression,
  enregistrerReponse,
  useDebriefs,
} from '@/lib/debrief-store';
import { closeDetail, openPreparation } from '@/lib/embed-store';

/**
 * Le débrief à chaud, juste après le rendez-vous.
 *
 * Le commercial sort de réunion. Il a dix minutes dans sa voiture, pas une
 * demi-heure à son bureau. Tout l'écran est fait pour ça : les questions qu'il
 * avait préparées, une réponse par question, et la possibilité de **dicter**
 * plutôt que d'écrire.
 *
 * Trois règles portent cet écran.
 *
 * **Rien ne se valide.** Chaque réponse s'enregistre seule, dès qu'elle
 * change. Il peut fermer l'onglet entre deux questions et reprendre plus
 * tard : c'est le cas normal, pas l'exception.
 *
 * **Une question non posée se dit.** Elle ne reste pas vide, elle est
 * déclarée. C'est ce qui empêche la R&D de prendre un silence pour une
 * réponse quand elle lira le document.
 *
 * **Le document ne dépend pas de la dictée.** Il se fabrique avec ce qui est
 * là, dicté ou tapé. Si la transcription tombe, le débrief et le PDF
 * fonctionnent encore.
 */
export default function DebriefScreen({
  preparationId,
}: {
  preparationId: string;
}) {
  const etat = useDebriefs();
  const debrief = debriefDe(etat, preparationId);
  const contexte = getCopilotContext(preparationId);

  if (!contexte || !debrief) return null;

  const indices = [contexte.client.name, contexte.client.sector];
  const { traitees, total } = avancement(debrief, contexte.questions.length);

  return (
    <EmbedFrame
      title={contexte.client.name}
      subtitle={`Débrief · ${contexte.opportunity.title}`}
      back={{ label: 'Mes préparations', onBack: closeDetail }}
      pills={[
        { label: `${traitees} réponse${traitees > 1 ? 's' : ''} sur ${total}` },
        ...(contexte.plannedMeeting
          ? [{ label: `Rendez-vous du ${contexte.plannedMeeting.date}` }]
          : []),
      ]}
    >
      <p className="mb-4 text-[13px] leading-relaxed text-[#667085]">
        Reprenez vos questions une par une. Dictez votre réponse ou écrivez-la,
        comme vous préférez.
      </p>

      <div className="flex flex-col gap-4 @5xl:max-w-[760px]">
        {contexte.questions.map((item, index) => {
          const questionId = `q${index}`;
          const reponse = debrief.reponses[questionId];
          const nonAbordee = debrief.nonAbordees.includes(questionId);

          return (
            <section key={item.question}>
              <div className="flex gap-2.5">
                <span className="grid size-5 shrink-0 place-items-center rounded-full bg-[#E6F03C] text-[11px] font-semibold tabular-nums">
                  {index + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[14px] leading-snug font-medium">
                    {item.question}
                  </p>
                  {item.info_sought && (
                    <p className="mt-0.5 text-[11px] text-[#9aa3b2]">
                      Ce qu’on cherchait : {item.info_sought.toLowerCase()}
                    </p>
                  )}
                </div>
              </div>

              <div className="mt-2 pl-7.5">
                {nonAbordee ? (
                  <div className="flex flex-wrap items-center gap-2 rounded-xl bg-[#f4f4f4] px-3 py-2.5">
                    <span className="inline-flex items-center gap-1.5 text-[12px] text-[#667085]">
                      <CircleSlash size={13} />
                      Question non posée
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        basculerNonAbordee(preparationId, questionId)
                      }
                      className="ml-auto text-[12px] font-medium text-[#172033] transition-opacity hover:opacity-70"
                    >
                      Répondre quand même
                    </button>
                  </div>
                ) : (
                  <>
                    <VoiceField
                      valeur={reponse?.texte ?? ''}
                      provenance={reponse?.provenance}
                      indices={indices}
                      placeholder="Ce que le client a répondu…"
                      onChange={(texte, provenance) =>
                        enregistrerReponse(
                          preparationId,
                          questionId,
                          texte,
                          provenance,
                        )
                      }
                    />
                    {!reponse?.texte && (
                      <button
                        type="button"
                        onClick={() =>
                          basculerNonAbordee(preparationId, questionId)
                        }
                        className="mt-1.5 text-[11px] text-[#9aa3b2] transition-colors hover:text-[#667085]"
                      >
                        Je n’ai pas posé cette question
                      </button>
                    )}
                  </>
                )}
              </div>
            </section>
          );
        })}

        <section className="border-t border-black/5 pt-4">
          <p className="text-[14px] font-medium">Votre impression</p>
          <p className="mt-0.5 mb-2 text-[11px] text-[#9aa3b2]">
            Facultatif. Tout ce qui ne rentre dans aucune question.
          </p>
          <VoiceField
            valeur={debrief.impression?.texte ?? ''}
            provenance={debrief.impression?.provenance}
            indices={indices}
            placeholder="Comment le rendez-vous s’est passé…"
            onChange={(texte, provenance) =>
              enregistrerImpression(preparationId, texte, provenance)
            }
          />
        </section>

        <div className="flex flex-wrap items-center gap-2 border-t border-black/5 pt-4">
          <button
            type="button"
            onClick={() => telechargerDebrief(preparationId)}
            disabled={traitees === 0}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#172033] px-3 py-1.5 text-[12px] font-medium text-white transition-colors hover:bg-[#0f1726] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <FileDown size={13} />
            Télécharger le débrief
          </button>
          <button
            type="button"
            onClick={() => openPreparation(preparationId)}
            className="rounded-full bg-white px-3 py-1.5 text-[12px] text-[#667085] transition-colors hover:text-[#172033]"
          >
            Revoir la préparation
          </button>
        </div>

        <p className="text-[11px] leading-relaxed text-[#9aa3b2]">
          Tout s’enregistre au fur et à mesure. Vous pouvez fermer et revenir.
        </p>
      </div>
    </EmbedFrame>
  );
}
