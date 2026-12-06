'use client';

import { useSyncExternalStore } from 'react';

/**
 * L'état du volet, côté navigateur.
 *
 * Deux choses y vivent, et une seule les porte :
 *
 * 1. **le statut de chaque piste** (§8.1) — nouveau, consulté, pris en
 *    charge, mis de côté, écarté. C'est un statut *par commercial*, donc un
 *    état de session, pas une donnée du dépôt ;
 * 2. **les clients sélectionnés** pour une piste prise en charge (§9), car
 *    la sélection ne doit jamais être automatique ;
 * 3. **où l'on se trouve dans le volet** — la vue affichée, la piste ouverte,
 *    la préparation ouverte.
 *
 * Le troisième point mérite une explication. Le volet naviguait par URL, du
 * temps où il vivait dans une iframe : il avait sa propre barre d'adresse,
 * invisible mais bien réelle. Maintenant qu'il est monté dans la page du CRM,
 * une URL le ferait quitter — cliquer sur une piste déchargerait le tableau
 * de bord derrière. La navigation est donc un état, et le CRM garde sa page.
 *
 * Un magasin au niveau du module plutôt qu'un `useState` dans un contexte :
 * la liste, la fiche et la barre de navigation lisent le même objet sans
 * qu'aucune ne doive le faire remonter, et `useSyncExternalStore` évite
 * d'écrire un état pendant un effet.
 *
 * `sessionStorage` suffit : une démonstration dure le temps d'un onglet, et
 * rien ici n'a à survivre à sa fermeture. Les accès sont gardés — en navigation
 * privée, ou dans un cadre tiers, la lecture peut lever.
 */

export type Statut =
  'nouveau' | 'consulte' | 'pris_en_charge' | 'mis_de_cote' | 'ecarte';

export const STATUT_LABEL: Record<Statut, string> = {
  nouveau: 'Nouveau',
  consulte: 'Consulté',
  pris_en_charge: 'Pris en charge',
  mis_de_cote: 'Mis de côté',
  ecarte: 'Écarté',
};

export const STATUT_CLASS: Record<Statut, string> = {
  nouveau: 'bg-lime text-[#172033]',
  consulte: 'bg-white text-[#667085]',
  pris_en_charge: 'bg-emerald-50 text-emerald-700',
  mis_de_cote: 'bg-amber-50 text-amber-700',
  ecarte: 'bg-slate-100 text-slate-500',
};

/** Les trois vues du volet (§5.4). */
export type Vue = 'explorer' | 'veille' | 'preparations' | 'historique';

/**
 * Les deux moitiés de la vue « Pistes » : ce qui touche les clients de
 * Givaudan (le portefeuille), et ce qui vient d'entreprises hors portefeuille
 * (les prospects). Un seul interrupteur, partagé par la colonne et la page.
 */
export type Segment = 'clients' | 'prospects';

interface State {
  statuts: Record<string, Statut>;
  /** Clients retenus par piste, identifiés par leur opportunité. */
  selection: Record<string, string[]>;
  /** L'analyse a-t-elle déjà été jouée dans cette session ? */
  analysed: boolean;
  vue: Vue;
  /** La piste ouverte, ou `null` pour la liste. */
  piste: string | null;
  /** La préparation ouverte, ou `null`. */
  preparation: string | null;
  /** Le débrief ouvert, ou `null`. Un débrief porte le même identifiant que
   *  sa préparation : un rendez-vous, un débrief. */
  debrief: string | null;
  /** Le rendez-vous en cours, ou `null`. Même identifiant, toujours. */
  pendant: string | null;
  /** Le prospect ouvert, ou `null`. Veille marché, hors portefeuille. */
  prospect: string | null;
  /** L'opportunité endormie qu'on cherche à réveiller, ou `null`. */
  deblocage: string | null;
  /** L'écran d'explication est-il ouvert ? */
  aide: boolean;
  /** L'écran des parcours à essayer est-il ouvert ? */
  parcours: boolean;
  /** Dans la vue « Pistes » : clients Givaudan ou prospects. */
  segment: Segment;
}

const KEY = 'gor:etat';
const EMPTY: State = {
  statuts: {},
  selection: {},
  analysed: false,
  vue: 'explorer',
  piste: null,
  preparation: null,
  debrief: null,
  pendant: null,
  prospect: null,
  deblocage: null,
  aide: false,
  parcours: false,
  segment: 'clients',
};

let state: State = EMPTY;
let hydrated = false;
const listeners = new Set<() => void>();

function read(): State {
  try {
    const raw = window.sessionStorage.getItem(KEY);
    if (!raw) return EMPTY;
    const parsed = JSON.parse(raw) as Partial<State>;
    // `analysed` n'est volontairement pas relu : à chaque ouverture du volet,
    // l'analyse se rejoue. C'est ce que montre la démonstration, et c'est
    // aussi ce qui se passerait vraiment — le calcul est refait sur les
    // données du jour.
    return {
      ...EMPTY,
      statuts: parsed.statuts ?? {},
      selection: parsed.selection ?? {},
    };
  } catch {
    return EMPTY;
  }
}

function write(next: State) {
  state = next;
  try {
    const { statuts, selection } = next;
    window.sessionStorage.setItem(KEY, JSON.stringify({ statuts, selection }));
  } catch {
    // Stockage refusé : l'état reste en mémoire, le volet fonctionne.
  }
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  // La première lecture du stockage se fait ici, à l'abonnement, et non
  // pendant le rendu : le serveur et le premier rendu client voient donc le
  // même état vide, et l'hydratation ne se plaint pas.
  if (!hydrated) {
    hydrated = true;
    state = read();
  }
  listeners.add(listener);
  return () => listeners.delete(listener);
}

const getSnapshot = () => state;
const getServerSnapshot = () => EMPTY;

export function useGorState(): State {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

export function setStatut(pisteId: string, statut: Statut) {
  // §8.2 : l'ouverture d'une fiche marque « consulté », mais ne doit jamais
  // faire reculer un statut déjà décidé par le commercial.
  if (
    statut === 'consulte' &&
    (state.statuts[pisteId] ?? 'nouveau') !== 'nouveau'
  ) {
    return;
  }
  write({ ...state, statuts: { ...state.statuts, [pisteId]: statut } });
}

export function setSelection(pisteId: string, opportunityIds: string[]) {
  write({
    ...state,
    selection: { ...state.selection, [pisteId]: opportunityIds },
  });
}

export function markAnalysed() {
  if (state.analysed) return;
  write({ ...state, analysed: true });
}

/** Rejouer l'analyse sans rien perdre des décisions déjà prises. */
export function replayAnalysis() {
  write({ ...state, analysed: false });
}

/**
 * Aller à une vue. Ouvrir une vue referme ce qui était ouvert : on ne revient
 * pas sur une fiche de piste en cliquant « Mes préparations ».
 */
export function goTo(vue: Vue) {
  write({
    ...state,
    vue,
    piste: null,
    preparation: null,
    debrief: null,
    pendant: null,
    prospect: null,
    deblocage: null,
  });
}

export function openPiste(id: string) {
  write({
    ...state,
    vue: 'explorer',
    segment: 'clients',
    piste: id,
    preparation: null,
    debrief: null,
    pendant: null,
    prospect: null,
    deblocage: null,
  });
}

export function openPreparation(id: string) {
  write({
    ...state,
    vue: 'preparations',
    piste: null,
    preparation: id,
    debrief: null,
    pendant: null,
    prospect: null,
    deblocage: null,
  });
}

/** Le débrief d'après rendez-vous. */
export function openDebrief(id: string) {
  write({
    ...state,
    vue: 'preparations',
    piste: null,
    preparation: null,
    debrief: id,
    pendant: null,
    prospect: null,
    deblocage: null,
  });
}

/**
 * L'écran du rendez-vous en cours.
 *
 * Il prend tout le volet : pendant un échange, rien d'autre n'a de raison
 * d'être affiché. C'est aussi pour ça qu'il est un état de navigation et pas
 * une surcouche — en sortir ramène exactement là où on était.
 */
export function openPendant(id: string) {
  write({
    ...state,
    vue: 'preparations',
    piste: null,
    preparation: null,
    debrief: null,
    pendant: id,
    prospect: null,
    deblocage: null,
  });
}

/** Revenir à la liste de la vue courante. */
/**
 * La fiche d'un prospect : une entreprise hors portefeuille, repérée dans des
 * sources publiques. Même mécanique que les pistes, autre origine.
 */
export function openProspect(id: string) {
  // Ouvert depuis la vue « Pistes » (moitié prospects) ou depuis l'accueil,
  // on reste dans les pistes : la navigation ne saute pas ailleurs.
  const depuisPistes = state.vue === 'explorer';
  write({
    ...state,
    vue: depuisPistes ? 'explorer' : 'veille',
    segment: depuisPistes ? 'prospects' : state.segment,
    piste: null,
    preparation: null,
    debrief: null,
    pendant: null,
    prospect: id,
    deblocage: null,
  });
}

/**
 * L'écran de déblocage : une opportunité qui dort, et ce que le marché a
 * changé depuis. C'est le pont dans l'autre sens — la veille au service du
 * portefeuille.
 */
export function openDeblocage(opportunityId: string) {
  write({
    ...state,
    vue: 'veille',
    piste: null,
    preparation: null,
    debrief: null,
    pendant: null,
    prospect: null,
    deblocage: opportunityId,
  });
}

/**
 * L'écran « à quoi sert cette plateforme ».
 *
 * Il se superpose à tout le reste sans rien effacer : on le referme et on
 * retrouve exactement l'écran qu'on regardait. C'est pour ça que c'est un
 * booléen à côté de la navigation, et pas une vue de plus.
 */
export function ouvrirAide() {
  write({ ...state, aide: true, parcours: false });
}

export function fermerAide() {
  write({ ...state, aide: false });
}

/**
 * L'écran « par où commencer ».
 *
 * Même mécanique que l'aide, et pour la même raison : un commercial qui
 * découvre l'outil ne sait pas quoi essayer en premier, et une liste de
 * parcours lui donne un point d'entrée sans lui faire perdre l'écran qu'il
 * regardait. Les deux écrans s'excluent, sinon ils se superposeraient.
 */
export function ouvrirParcours() {
  write({ ...state, parcours: true, aide: false });
}

export function fermerParcours() {
  write({ ...state, parcours: false });
}

/** Basculer la vue « Pistes » entre clients Givaudan et prospects. */
export function setSegment(segment: Segment) {
  write({
    ...state,
    vue: 'explorer',
    segment,
    piste: null,
    preparation: null,
    debrief: null,
    pendant: null,
    prospect: null,
    deblocage: null,
  });
}

export function closeDetail() {
  write({
    ...state,
    piste: null,
    preparation: null,
    debrief: null,
    pendant: null,
    prospect: null,
    deblocage: null,
  });
}

/** Pour la démonstration : tout remettre à zéro et rejouer l'analyse. */
export function resetAll() {
  write({ ...EMPTY });
}

export function statutOf(state: State, pisteId: string): Statut {
  return state.statuts[pisteId] ?? 'nouveau';
}
