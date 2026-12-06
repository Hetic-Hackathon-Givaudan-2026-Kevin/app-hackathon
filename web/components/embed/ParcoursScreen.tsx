'use client';

import {
  Clock,
  Compass,
  Globe,
  Mic,
  MousePointerClick,
  Radar,
  RotateCcw,
  X,
} from 'lucide-react';
import { fermerParcours } from '@/lib/embed-store';

/**
 * Par où commencer, quand on découvre l'outil.
 *
 * Un commercial à qui on ouvre GOR pour la première fois voit une liste de
 * pistes et ne sait pas ce qu'on attend de lui. L'écran « à quoi ça sert »
 * répond à « qu'est-ce que c'est » ; celui-ci répond à **« qu'est-ce que
 * j'essaie maintenant »**, ce qui n'est pas la même question.
 *
 * D'où la forme : des parcours numérotés, chacun avec sa durée, les gestes
 * à faire dans l'ordre, et ce que le parcours démontre. La durée compte
 * autant que le reste — personne ne commence quelque chose dont il ne sait
 * pas combien de temps ça prend.
 *
 * Les deux derniers parcours sont ceux qu'on oublie de montrer et qui font
 * la différence : aller chercher dehors, et réveiller ce qui dort dedans.
 */

interface Parcours {
  icone: typeof Radar;
  titre: string;
  duree: string;
  pourQui: string;
  etapes: string[];
  montre: string;
}

const PARCOURS: Parcours[] = [
  {
    icone: Radar,
    titre: 'Comprendre ce que GOR a trouvé sur vos clients',
    duree: '2 minutes',
    pourQui: 'Le premier parcours à faire, toujours.',
    etapes: [
      'Ouvrez le volet depuis la barre du bas, et laissez l’analyse se dérouler.',
      'Agrandissez le volet avec le bouton en haut à droite.',
      'Dans la liste, ouvrez « Réglementation ».',
      'Lisez les deux premières sections : ce que GOR a observé, et sur quoi il s’appuie.',
      'Cliquez sur un lien de source pour vérifier par vous-même.',
    ],
    montre:
      'Chaque affirmation porte sa source et sa date. Ce qui est constaté est distingué de ce qui est déduit, et les sujets écartés faute de preuves sont comptés eux aussi.',
  },
  {
    icone: Compass,
    titre: 'Préparer un rendez-vous client',
    duree: '3 minutes',
    pourQui: 'Le cœur du métier : ce que vous emportez en réunion.',
    etapes: [
      'Sur une piste, descendez jusqu’aux clients concernés.',
      'Prenez la piste en charge, puis choisissez vous-même un ou deux clients.',
      'Ouvrez la préparation produite pour l’un d’eux.',
      'Lisez les trois questions, et ce que chacune doit vous rapporter.',
      'Regardez les sujets voisins en bas : c’est souvent là que commence une deuxième affaire.',
    ],
    montre:
      'Aucun client n’est sélectionné d’avance. GOR propose, vous décidez, et chaque question dit ce qu’elle sert à obtenir.',
  },
  {
    icone: Clock,
    titre: 'Être accompagné pendant l’échange',
    duree: '2 minutes',
    pourQui: 'À essayer une fois avant un vrai rendez-vous.',
    etapes: [
      'Dans une préparation, posez l’heure du rendez-vous.',
      'Choisissez « Au téléphone » : les questions passent en grand et l’écran reste allumé.',
      'Barrez une question d’un clic, puis revenez en arrière.',
      'Recommencez avec « En visio » : les questions partent dans une fenêtre flottante, qui reste au-dessus de Teams ou Zoom.',
    ],
    montre:
      'Trois questions préparées dont une est oubliée, c’est un commercial documenté, pas aidé. La fenêtre flottante n’est pas disponible sur Safari ; il y a toujours un repli dans le volet.',
  },
  {
    icone: Mic,
    titre: 'Débriefer en sortant de réunion',
    duree: '2 minutes',
    pourQui: 'Dix minutes dans la voiture, pas une demi-heure au bureau.',
    etapes: [
      'Terminez un rendez-vous : le débrief s’ouvre tout seul.',
      'Dictez une réponse, ou écrivez-la — les deux marchent.',
      'Redictez le même enregistrement : l’écran indique « Réponse en cache ».',
      'Déclarez une question comme non posée, puis exportez le compte rendu.',
    ],
    montre:
      'Rien ne se valide : chaque réponse s’enregistre seule. Une question non posée est déclarée comme telle dans le document, pour qu’un lecteur ne prenne pas un silence pour une réponse.',
  },
  {
    icone: Globe,
    titre: 'Aller chercher une entreprise qui n’est pas cliente',
    duree: '3 minutes',
    pourQui: 'Le parcours qu’on oublie de montrer.',
    etapes: [
      'Passez sur la vue « Veille marché ».',
      'Ouvrez une entreprise, par exemple Austria Juice.',
      'Lisez la section « Vos arguments pour le convertir » : chacun porte sa preuve et nomme l’objection qu’il désamorce.',
      'Descendez jusqu’aux entreprises écartées, et lisez pourquoi elles l’ont été.',
    ],
    montre:
      'Les fournisseurs d’ingrédients sont des concurrents : ils sont disqualifiés, pas mal classés. Ce que le moteur refuse de remonter est affiché avec sa raison.',
  },
  {
    icone: RotateCcw,
    titre: 'Réveiller une opportunité qui dort',
    duree: '2 minutes',
    pourQui: 'Pour les dossiers qu’on n’ose plus relancer.',
    etapes: [
      'Toujours dans « Veille marché », descendez jusqu’aux situations sans nouvelle.',
      'Ouvrez-en une.',
      'Lisez les trois sections : où ça s’est arrêté, ce qui a changé dehors, pourquoi les rappeler maintenant.',
    ],
    montre:
      'La raison d’appeler ne vient plus de vous, elle vient du marché. Si aucun fait public ne parle vraiment du même sujet, la situation n’est pas remontée du tout.',
  },
];

export default function ParcoursScreen() {
  return (
    <div className="flex min-h-0 flex-1 flex-col bg-canvas">
      <header className="flex shrink-0 items-start gap-3 border-b border-black/5 bg-canvas px-4 py-3 @5xl:px-6">
        <div className="min-w-0 flex-1">
          <h1 className="text-[15px] leading-snug font-medium @5xl:text-[18px]">
            Parcours à tester
          </h1>
          <p className="mt-0.5 text-[12px] leading-relaxed text-[#667085] @5xl:text-[13px]">
            Six parcours, du plus courant au plus méconnu. Comptez un quart
            d’heure pour tout voir.
          </p>
        </div>
        <button
          type="button"
          onClick={fermerParcours}
          aria-label="Fermer les parcours"
          className="shrink-0 rounded-full p-1.5 text-[#667085] transition-colors hover:bg-white hover:text-[#172033]"
        >
          <X size={16} />
        </button>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4 @5xl:px-6 @5xl:py-6">
        <div className="mx-auto flex max-w-[760px] flex-col gap-6">
          <p className="text-[14px] leading-relaxed text-balance @5xl:text-[15px]">
            Faites-les dans l’ordre la première fois : chacun s’appuie sur ce
            que le précédent a mis en place. Ensuite, piochez.
          </p>

          <ol className="flex flex-col gap-2">
            {PARCOURS.map((parcours, index) => (
              <li
                key={parcours.titre}
                className="rounded-[18px] bg-white p-4 @5xl:p-5"
              >
                <div className="flex gap-3">
                  <span className="grid size-6 shrink-0 place-items-center rounded-full bg-lime text-[12px] font-semibold tabular-nums">
                    {index + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span className="inline-flex items-center gap-1.5 text-[14px] leading-snug font-medium @5xl:text-[15px]">
                        <parcours.icone size={14} className="shrink-0" />
                        {parcours.titre}
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#f4f4f4] px-2 py-0.5 text-[11px] font-medium text-[#667085]">
                        <Clock size={10} />
                        {parcours.duree}
                      </span>
                    </p>
                    <p className="mt-1 text-[12px] leading-relaxed text-[#667085]">
                      {parcours.pourQui}
                    </p>

                    <ol className="mt-3 flex flex-col gap-1.5">
                      {parcours.etapes.map((etape) => (
                        <li
                          key={etape}
                          className="flex gap-2 text-[13px] leading-relaxed"
                        >
                          <MousePointerClick
                            size={13}
                            className="mt-[3px] shrink-0 text-[#667085]"
                          />
                          {etape}
                        </li>
                      ))}
                    </ol>

                    <p className="mt-3 border-l-2 border-black/10 pl-2.5 text-[12px] leading-relaxed text-[#667085]">
                      <span className="font-medium text-[#172033]">
                        Ce que ça montre.
                      </span>{' '}
                      {parcours.montre}
                    </p>
                  </div>
                </div>
              </li>
            ))}
          </ol>

          <p className="px-1 text-[12px] leading-relaxed text-[#667085]">
            Les données de cette démonstration sont fictives mais cohérentes :
            vingt clients, quarante opportunités. Les entreprises de la veille
            marché, elles, sont réelles, et leurs liens s’ouvrent sur la page
            qui les a publiées.
          </p>

          <button
            type="button"
            onClick={fermerParcours}
            className="self-start rounded-full bg-[#172033] px-4 py-2 text-[13px] font-medium text-white transition-colors hover:bg-[#0f1726]"
          >
            Commencer
          </button>
        </div>
      </div>
    </div>
  );
}
