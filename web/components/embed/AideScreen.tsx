'use client';

import {
  ArrowRight,
  BadgeCheck,
  Database,
  Globe,
  MessagesSquare,
  Mic,
  Radar,
  ShieldCheck,
  X,
} from 'lucide-react';
import { fermerAide } from '@/lib/embed-store';
import { getVeilleStats } from '@/lib/prospects';
import { analysisCounts } from '@/lib/embed';

/**
 * À quoi sert GOR, expliqué à quelqu'un qui le découvre.
 *
 * Trois publics liront cet écran : un commercial qui ouvre l'outil pour la
 * première fois, un responsable qui se demande ce que ça change, et un jury
 * qui veut comprendre ce qu'il y a derrière. Les trois ont la même question —
 * « sur quoi ça s'appuie ? » — et l'écran y répond dans cet ordre : ce que
 * l'outil fait, comment il le trouve, et ce qu'il s'interdit.
 *
 * Le ton est délibérément sobre. Un écran d'explication qui en fait trop
 * donne l'impression de vendre, et c'est l'inverse de ce qu'on cherche : la
 * crédibilité de GOR tient à ce qu'il montre ses sources et admet ses limites.
 */

const MOMENTS = [
  {
    icon: Globe,
    titre: 'Trouver',
    phrase:
      'GOR lit ce qui se publie du marché — annonces de lancement, presse spécialisée, réglementation, levées de fonds — et en tire des entreprises à aller chercher, qui ne sont pas encore clientes.',
  },
  {
    icon: Radar,
    titre: 'Qualifier',
    phrase:
      'Sur votre portefeuille, il croise les signaux de vos systèmes pour repérer des sujets que personne n’a eu le temps de rapprocher, et dit sur quoi chacun s’appuie.',
  },
  {
    icon: MessagesSquare,
    titre: 'Préparer',
    phrase:
      'Pour chaque rendez-vous, il prépare trois questions, ce que chacune doit vous rapporter, ce qui n’est pas encore établi, et les sujets voisins qui pourraient devenir une deuxième affaire.',
  },
  {
    icon: ArrowRight,
    titre: 'Accompagner',
    phrase:
      'Pendant l’échange, vos questions restent sous les yeux : en grand sur le téléphone, dans une fenêtre qui flotte au-dessus de votre visio. Un clic les barre.',
  },
  {
    icon: Mic,
    titre: 'Capitaliser',
    phrase:
      'En sortant, vous dictez vos réponses en trente secondes par question. Le compte rendu se fabrique tout seul, et les questions non posées y sont déclarées comme telles.',
  },
];

const MOTEUR = [
  {
    titre: 'D’où viennent les données',
    texte:
      'Quatre sources internes — les comptes et fiches clients, la qualification commerciale, le suivi technique, la veille marché — et, pour la prospection, des publications publiques d’entreprises. Chaque élément garde le nom de son système d’origine et sa date.',
  },
  {
    titre: 'Comment un sujet remonte',
    texte:
      'GOR rapproche les signaux qui parlent de la même chose chez plusieurs clients, puis les qualifie : pertinence, solidité des preuves, actualité. Un sujet appuyé sur des faits constatés n’est pas présenté comme un sujet déduit — la distinction est écrite sur chaque élément.',
  },
  {
    titre: 'Comment les deux mondes se parlent',
    texte:
      'Un client qui travaille déjà un sujet prouve que la maison sait faire : c’est l’argument qui convertit un prospect sur le même sujet. Et dans l’autre sens, une opportunité qui dort depuis plus d’un mois se réveille avec un fait public récent sur son sujet — la raison d’appeler ne vient plus du commercial, elle vient du marché.',
  },
  {
    titre: 'Pourquoi des règles plutôt qu’un modèle partout',
    texte:
      'Les rapprochements entre sujets suivent des conséquences techniques connues — un édulcorant laisse une amertume, une protéine végétale laisse une note de pois — et non des corrélations calculées sur un échantillon trop petit pour en avoir. Un modèle de langage n’intervient que pour reformuler des phrases, hors ligne, et aucune de ses sorties n’est publiée sans un contrôle qui rejette tout ajout de chiffre, de date ou de nom propre.',
  },
];

const GARANTIES = [
  'Chaque affirmation porte sa source et sa date. Les éléments publics s’ouvrent d’un clic sur la page qui les a publiés.',
  'Rien n’est automatique : GOR propose, le commercial décide. Aucun client n’est sélectionné d’avance, aucune piste n’est écartée sans qu’on puisse la retrouver.',
  'Ce qui n’a pas été retenu reste affiché, avec la raison. Un moteur qui remonte tout ne vaut rien.',
  'La veille ne lit que des annonces d’entreprises : aucune donnée personnelle n’est lue ni conservée.',
  'GOR aide à poser les bonnes questions. Il n’engage pas Givaudan, et ce qui n’est pas constaté reste à vérifier avec le client.',
];

export default function AideScreen() {
  const veille = getVeilleStats();
  const COUNTS = analysisCounts();

  return (
    <div className="flex min-h-0 flex-1 flex-col bg-canvas">
      <header className="flex shrink-0 items-start gap-3 border-b border-black/5 bg-canvas px-4 py-3 @5xl:px-6">
        <div className="min-w-0 flex-1">
          <h1 className="text-[15px] leading-snug font-medium @5xl:text-[18px]">
            À quoi sert Opportunity Radar
          </h1>
          <p className="mt-0.5 text-[12px] leading-relaxed text-[#667085] @5xl:text-[13px]">
            Un copilote commercial dans votre CRM, pas une plateforme de plus.
          </p>
        </div>
        <button
          type="button"
          onClick={fermerAide}
          aria-label="Fermer l’explication"
          className="shrink-0 rounded-full p-1.5 text-[#667085] transition-colors hover:bg-white hover:text-[#172033]"
        >
          <X size={16} />
        </button>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4 @5xl:px-6 @5xl:py-6">
        <div className="mx-auto flex max-w-[760px] flex-col gap-6">
          <p className="text-[14px] leading-relaxed text-balance @5xl:text-[15px]">
            Un commercial passe plus de temps à chercher l’information qu’à
            l’utiliser. GOR lit vos systèmes et ce qui se publie du marché, en
            tire les sujets qui méritent un rendez-vous, et vous accompagne
            jusqu’au compte rendu. Tout ce qu’il affiche dit d’où ça vient.
          </p>

          <section>
            <h2 className="text-[13px] font-medium @5xl:text-[14px]">
              Les cinq moments
            </h2>
            <ol className="mt-2 flex flex-col gap-1.5">
              {MOMENTS.map((moment, index) => (
                <li
                  key={moment.titre}
                  className="flex gap-3 rounded-[18px] bg-white p-3.5"
                >
                  <span className="grid size-6 shrink-0 place-items-center rounded-full bg-lime text-[12px] font-semibold tabular-nums">
                    {index + 1}
                  </span>
                  <div className="min-w-0">
                    <p className="flex items-center gap-1.5 text-[14px] font-medium">
                      <moment.icon size={14} />
                      {moment.titre}
                    </p>
                    <p className="mt-1 text-[13px] leading-relaxed text-[#667085]">
                      {moment.phrase}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </section>

          <section>
            <h2 className="flex items-center gap-1.5 text-[13px] font-medium @5xl:text-[14px]">
              <Database size={14} />
              Ce qu’il y a dans le moteur
            </h2>
            <div className="mt-2 flex flex-col gap-1.5">
              {MOTEUR.map((bloc) => (
                <div key={bloc.titre} className="rounded-[18px] bg-white p-3.5">
                  <p className="text-[14px] font-medium">{bloc.titre}</p>
                  <p className="mt-1 text-[13px] leading-relaxed text-[#667085]">
                    {bloc.texte}
                  </p>
                </div>
              ))}
            </div>
            <p className="mt-2 px-1 text-[12px] leading-relaxed text-[#9aa3b2]">
              Sur cette démonstration : {COUNTS.pistes} pistes tirées de{' '}
              {COUNTS.signaux} signaux internes sur {COUNTS.comptes} comptes, et{' '}
              {veille.retenus} entreprises hors portefeuille tirées de{' '}
              {veille.signaux} éléments publics. {COUNTS.declassees} sujets
              internes et {veille.ecartes} entreprises ont été écartés, et vous
              pouvez voir lesquels.
            </p>
          </section>

          <section>
            <h2 className="flex items-center gap-1.5 text-[13px] font-medium @5xl:text-[14px]">
              <ShieldCheck size={14} />
              Ce que GOR s’interdit
            </h2>
            <ul className="mt-2 flex flex-col gap-1.5">
              {GARANTIES.map((garantie) => (
                <li
                  key={garantie}
                  className="flex gap-2.5 rounded-[18px] bg-white p-3 text-[13px] leading-relaxed"
                >
                  <BadgeCheck
                    size={15}
                    className="mt-0.5 shrink-0 text-[#172033]"
                  />
                  {garantie}
                </li>
              ))}
            </ul>
          </section>

          <button
            type="button"
            onClick={fermerAide}
            className="self-start rounded-full bg-[#172033] px-4 py-2 text-[13px] font-medium text-white transition-colors hover:bg-[#0f1726]"
          >
            Revenir à mes pistes
          </button>
        </div>
      </div>
    </div>
  );
}
