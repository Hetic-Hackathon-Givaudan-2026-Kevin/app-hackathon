'use client';

import { Check } from 'lucide-react';

/**
 * Les trois questions, pendant qu'on parle.
 *
 * Ce composant ne connaît ni le magasin, ni la fenêtre dans laquelle il
 * s'affiche. Il reçoit des questions et rend un clic : c'est ce qui lui permet
 * d'être le **même** dans le volet et dans la fenêtre flottante, et donc au
 * commercial de retrouver exactement la disposition qu'il avait vue en
 * préparation. Rien à réapprendre au pire moment.
 *
 * Tout ici découle d'une seule contrainte : le commercial est en conversation.
 * Son attention est sur le client, pas sur nous. Le budget réel est d'un coup
 * d'œil d'une seconde et d'un geste.
 *
 * D'où : des questions numérotées à la même place qu'en préparation, une cible
 * de clic qui est la question entière — pas une case à cocher —, un geste
 * réversible sans confirmation, et rien d'autre à l'écran. Pas de prise de
 * notes, pas de suggestion en direct, pas de réglage. Ce qui se saisit
 * appartient au débrief, qui vient juste après et qui est fait pour ça.
 */
export default function QuestionsPendant({
  questions,
  posees,
  onBascule,
  dense = false,
}: {
  questions: { id: string; question: string }[];
  posees: string[];
  onBascule: (questionId: string) => void;
  /** Vrai dans la fenêtre flottante, qui est petite. */
  dense?: boolean;
}) {
  return (
    <ol className={dense ? 'flex flex-col gap-1.5' : 'flex flex-col gap-2.5'}>
      {questions.map((item, index) => {
        const posee = posees.includes(item.id);

        return (
          <li key={item.id}>
            <button
              type="button"
              onClick={() => onBascule(item.id)}
              aria-pressed={posee}
              className={`flex w-full items-start gap-3 rounded-2xl text-left transition-colors ${
                dense ? 'p-2.5' : 'p-3.5'
              } ${posee ? 'bg-black/[0.03]' : 'bg-white hover:bg-[#fafbfc]'}`}
            >
              <span
                className={`grid shrink-0 place-items-center rounded-full font-semibold tabular-nums ${
                  dense ? 'size-6 text-[12px]' : 'size-7 text-[13px]'
                } ${
                  posee
                    ? 'bg-[#172033] text-white'
                    : 'bg-[#E6F03C] text-[#172033]'
                }`}
              >
                {posee ? (
                  <Check size={dense ? 13 : 15} strokeWidth={3} />
                ) : (
                  index + 1
                )}
              </span>

              <span
                className={`min-w-0 flex-1 leading-snug ${
                  dense ? 'text-[14px]' : 'text-[17px] @3xl:text-[19px]'
                } ${posee ? 'text-[#9aa3b2] line-through' : 'text-[#172033]'}`}
              >
                {item.question}
              </span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}
