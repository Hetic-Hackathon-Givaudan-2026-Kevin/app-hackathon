'use client';

import { CircleCheck } from 'lucide-react';
import QuestionsPendant from '@/components/embed/QuestionsPendant';
import { getCopilotContext } from '@/lib/copilot';
import {
  basculerPosee,
  rendezvousDe,
  useRendezvous,
} from '@/lib/rendezvous-store';

/**
 * Le rendez-vous en cours, tel qu'il s'affiche — dans le volet comme dans la
 * fenêtre flottante.
 *
 * Ce composant lit le magasin lui-même plutôt que de recevoir son état en
 * propriétés, et c'est volontaire : la fenêtre flottante est une **autre
 * racine React, dans un autre document**. Elle ne peut donc pas hériter d'un
 * contexte ni de propriétés rafraîchies par le volet. En s'abonnant au
 * magasin, les deux affichages restent d'accord sans se connaître — barrer une
 * question dans la fenêtre la barre aussi derrière, dans le volet.
 */
export default function RendezvousEnCours({
  preparationId,
  dense = false,
  onTermine,
}: {
  preparationId: string;
  /** Vrai dans la fenêtre flottante, qui est petite. */
  dense?: boolean;
  onTermine: () => void;
}) {
  const etat = useRendezvous();
  const rdv = rendezvousDe(etat, preparationId);
  const contexte = getCopilotContext(preparationId);

  if (!contexte) return null;

  const questions = contexte.questions.map((item, index) => ({
    // Le même identifiant que dans le débrief : c'est ce qui permet à une
    // question non posée d'arriver déjà déclarée dans le compte rendu.
    id: `q${index}`,
    question: item.question,
  }));

  const posees = rdv?.posees ?? [];

  return (
    // Une largeur de lecture, même dans un volet agrandi : une question qui
    // court sur 1 400 pixels ne se lit pas d'un coup d'œil, et c'est le seul
    // geste que cet écran doit permettre.
    <div
      className={`mx-auto flex w-full flex-col bg-[#e2e2e2] text-[#172033] ${
        dense
          ? // Dans la fenêtre flottante, le corps du document n'a pas de
            // hauteur : c'est la fenêtre elle-même qui sert de référence.
            'min-h-screen gap-2 p-2.5'
          : 'min-h-full max-w-[760px] gap-3 p-4 @3xl:py-6'
      }`}
    >
      <header className="flex shrink-0 items-baseline gap-2">
        <p
          className={`min-w-0 flex-1 truncate font-medium ${
            dense ? 'text-[13px]' : 'text-[15px]'
          }`}
        >
          {contexte.client.name}
        </p>
        <p
          className={`shrink-0 tabular-nums ${
            dense ? 'text-[12px]' : 'text-[13px]'
          } ${posees.length === questions.length ? 'text-[#172033]' : 'text-[#667085]'}`}
        >
          {posees.length} sur {questions.length}
        </p>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        <QuestionsPendant
          questions={questions}
          posees={posees}
          onBascule={(questionId) => basculerPosee(preparationId, questionId)}
          dense={dense}
        />
      </div>

      <button
        type="button"
        onClick={onTermine}
        className={`inline-flex shrink-0 items-center justify-center gap-1.5 rounded-full bg-[#172033] font-medium text-white transition-colors hover:bg-[#0f1726] ${
          dense ? 'px-3 py-2 text-[12px]' : 'px-4 py-2.5 text-[13px]'
        }`}
      >
        <CircleCheck size={dense ? 13 : 15} />
        Terminer le rendez-vous
      </button>
    </div>
  );
}
