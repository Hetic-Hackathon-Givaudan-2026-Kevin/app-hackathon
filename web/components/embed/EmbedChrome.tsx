'use client';

import { useCallback } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { RotateCcw } from 'lucide-react';
import Analysis from '@/components/embed/Analysis';
import EmbedNav, { useNavCounts } from '@/components/embed/EmbedNav';
import DebriefScreen from '@/components/embed/DebriefScreen';
import ListScreen from '@/components/embed/ListScreen';
import PendantScreen from '@/components/embed/PendantScreen';
import ProspectDetail from '@/components/embed/ProspectDetail';
import DeblocageDetail from '@/components/embed/DeblocageDetail';
import AideScreen from '@/components/embed/AideScreen';
import PisteDetail from '@/components/embed/PisteDetail';
import PreparationDetail from '@/components/embed/PreparationDetail';
import ViewList from '@/components/embed/ViewList';
import { markAnalysed, replayAnalysis, useGorState } from '@/lib/embed-store';
import {
  analysisCounts,
  portfolioSummary,
  preparationsByPiste,
  pisteSummaries,
  railItems,
} from '@/lib/embed';
import type { Vue } from '@/lib/embed-store';
import { getVeilleStats } from '@/lib/prospects';

/**
 * Le volet, de l'analyse jusqu'au détail.
 *
 * Il tient trois choses.
 *
 * **Le moment du calcul.** À l'ouverture, le volet ne montre pas une liste :
 * il montre le travail. Les sources sont lues l'une après l'autre, les
 * signaux rapprochés, les pistes qualifiées — puis les données tombent. Le
 * contenu n'est monté qu'à la fin, ce qui fait que son apparition en cascade
 * est la vraie, et non une imitation jouée par-dessus un écran déjà rendu.
 *
 * **La navigation.** Elle est un état, pas une URL. Le volet était une
 * iframe : il avait sa propre barre d'adresse, invisible mais bien réelle.
 * Monté dans la page du CRM, un lien le ferait quitter — cliquer sur une
 * piste déchargerait le tableau de bord derrière. Trois champs suffisent : la
 * vue, la piste ouverte, la préparation ouverte.
 *
 * **Les deux largeurs.** Une seule mise en page sert les deux états, et c'est
 * la largeur réelle du volet qui décide. Ancré, la liste est la page et la
 * navigation tient en trois pastilles. Agrandi, la colonne de gauche apparaît
 * avec les vues détaillées, leurs compteurs et les filtres, et le détail
 * s'installe à côté.
 *
 * Ce partage se fait par **requêtes de conteneur**, pas par points de rupture
 * d'écran. Du temps de l'iframe, `md:` mesurait la largeur du cadre, qui était
 * celle du volet : ça marchait par accident. Monté dans la page, `md:`
 * mesurerait l'écran, et le rail apparaîtrait dans un volet de 400 px sur un
 * grand moniteur. D'où le `@container` ici et les `@3xl:` / `@5xl:` plus bas,
 * qui gardent exactement les mêmes seuils — 768 px et 1024 px — mais mesurés
 * sur le volet.
 *
 * Les données sont composées une fois, au chargement du module : elles sont
 * statiques, et les recalculer à chaque rendu ne servirait à rien.
 */

const DATA = {
  summaries: pisteSummaries(),
  preparations: railItems(),
  byPiste: preparationsByPiste(),
};
const VEILLE = getVeilleStats();

const COUNTS = analysisCounts();
const SUMMARY = portfolioSummary();

const SCREENS: Record<
  Vue,
  {
    title: string;
    subtitle: string;
    icon: 'explorer' | 'veille' | 'preparations' | 'historique';
    invitation: { title: string; text: string };
  }
> = {
  explorer: {
    title: 'Pistes à explorer',
    subtitle: `${COUNTS.pistes} pistes détectées sur ${COUNTS.comptes} comptes`,
    icon: 'explorer',
    invitation: {
      title: 'Choisissez une piste',
      text: 'GOR vous dit sur quoi il s’appuie et ce qui reste à vérifier.',
    },
  },
  veille: {
    title: 'Veille marché',
    subtitle: `${VEILLE.retenus} entreprises hors portefeuille, ${VEILLE.signaux} signaux publics`,
    icon: 'veille',
    invitation: {
      title: 'Choisissez une entreprise',
      text: 'Chaque signal porte sa source et son lien : vous pouvez tout vérifier avant d’appeler.',
    },
  },
  preparations: {
    title: 'Mes préparations',
    subtitle: 'Pistes prises en charge, par client',
    icon: 'preparations',
    invitation: {
      title: 'Vos préparations arrivent ici',
      text: 'Prenez une piste en charge et choisissez vos clients. Une préparation par client.',
    },
  },
  historique: {
    title: 'Historique',
    subtitle: 'Pistes mises de côté et écartées',
    icon: 'historique',
    invitation: {
      title: 'Rien n’est supprimé',
      text: 'Rien n’est supprimé. Vous pouvez reprendre une piste quand vous voulez.',
    },
  },
};

export default function EmbedChrome() {
  const state = useGorState();
  const reduced = useReducedMotion();

  // Une piste prise en charge compte autant de préparations que de clients
  // retenus ; tant que le commercial n'a rien choisi, on prend ceux qui sont
  // préparables.
  const preparationsOf = useCallback(
    (pisteId: string) =>
      (state.selection[pisteId] ?? DATA.byPiste[pisteId] ?? []).length,
    [state.selection],
  );

  const navCounts = useNavCounts(DATA.summaries, preparationsOf);
  const done = useCallback(() => markAnalysed(), []);

  const screen = SCREENS[state.vue];

  return (
    <div className="@container flex min-h-0 flex-1 overflow-hidden bg-[#e2e2e2] text-[#172033]">
      <AnimatePresence mode="wait">
        {!state.analysed ? (
          <Analysis key="analyse" counts={COUNTS} onDone={done} />
        ) : (
          <motion.div
            key="volet"
            initial={reduced ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.25 }}
            className="flex min-h-0 min-w-0 flex-1"
          >
            <aside className="hidden w-[320px] shrink-0 flex-col border-r border-black/5 @3xl:flex">
              <div className="shrink-0 border-b border-black/5 px-3 py-3">
                <p className="px-0.5 text-[13px] font-medium">
                  {COUNTS.pistes} pistes détectées
                </p>
                <p className="mt-0.5 px-0.5 text-[11px] leading-snug text-[#667085]">
                  {COUNTS.signaux} signaux sur {COUNTS.comptesConcernes}{' '}
                  comptes. {COUNTS.declassees} sujets écartés faute de preuves.
                </p>
                <div className="mt-2.5">
                  <EmbedNav counts={navCounts} variant="full" />
                </div>
              </div>

              <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 py-3">
                <ViewList data={DATA} />
              </div>

              <div className="shrink-0 border-t border-black/5 px-3 py-2">
                <button
                  type="button"
                  onClick={replayAnalysis}
                  className="inline-flex items-center gap-1.5 rounded-full px-2 py-1 text-[11px] text-[#667085] transition-colors hover:bg-white hover:text-[#172033]"
                >
                  <RotateCcw size={11} />
                  Relancer l’analyse
                </button>
              </div>
            </aside>

            {/*
              Les écrans s'enchaînaient par un remplacement sec. Une
              transition courte dit **dans quel sens** on se déplace : on
              entre dans un détail, on revient à la liste. C'est une aide à
              l'orientation, pas une décoration — d'où 0,22 seconde et un
              déplacement de 8 pixels, assez pour être perçu, trop court pour
              être attendu. Au-delà, on fait patienter quelqu'un qui sort de
              réunion.

              `mode="wait"` plutôt qu'un fondu croisé : deux écrans superposés
              dans un volet de 380 pixels donnent une bouillie illisible.

              La clé porte l'identifiant de l'écran, sinon React réutilise le
              composant et il n'y a rien à animer. Et `useReducedMotion` coupe
              tout — ce réglage système n'est pas un confort, c'est une
              nécessité pour qui souffre de troubles vestibulaires.
            */}
            <main className="flex min-h-0 min-w-0 flex-1 flex-col">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={
                    state.aide
                      ? 'aide'
                      : state.deblocage
                        ? `deblocage:${state.deblocage}`
                        : state.prospect
                          ? `prospect:${state.prospect}`
                          : state.pendant
                            ? `pendant:${state.pendant}`
                            : state.debrief
                              ? `debrief:${state.debrief}`
                              : state.piste
                                ? `piste:${state.piste}`
                                : state.preparation
                                  ? `preparation:${state.preparation}`
                                  : `liste:${state.vue}`
                  }
                  initial={reduced ? false : { opacity: 0, x: 8 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={reduced ? undefined : { opacity: 0, x: -8 }}
                  transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                  className="flex min-h-0 min-w-0 flex-1 flex-col"
                >
                  {state.aide ? (
                    <AideScreen />
                  ) : state.deblocage ? (
                    <DeblocageDetail opportunityId={state.deblocage} />
                  ) : state.prospect ? (
                    <ProspectDetail prospectId={state.prospect} />
                  ) : state.pendant ? (
                    <PendantScreen preparationId={state.pendant} />
                  ) : state.debrief ? (
                    <DebriefScreen preparationId={state.debrief} />
                  ) : state.piste ? (
                    <PisteDetail pisteId={state.piste} />
                  ) : state.preparation ? (
                    <PreparationDetail opportunityId={state.preparation} />
                  ) : (
                    <ListScreen
                      data={DATA}
                      title={screen.title}
                      subtitle={screen.subtitle}
                      icon={screen.icon}
                      invitation={screen.invitation}
                      summary={state.vue === 'explorer' ? SUMMARY : undefined}
                    />
                  )}
                </motion.div>
              </AnimatePresence>
            </main>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
