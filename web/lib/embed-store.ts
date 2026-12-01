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
 *    la sélection ne doit jamais être automatique.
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
  nouveau: 'bg-[#E6F03C] text-[#172033]',
  consulte: 'bg-white text-[#667085]',
  pris_en_charge: 'bg-emerald-50 text-emerald-700',
  mis_de_cote: 'bg-amber-50 text-amber-700',
  ecarte: 'bg-slate-100 text-slate-500',
};

interface State {
  statuts: Record<string, Statut>;
  /** Clients retenus par piste, identifiés par leur opportunité. */
  selection: Record<string, string[]>;
  /** L'analyse a-t-elle déjà été jouée dans cette session ? */
  analysed: boolean;
}

const KEY = 'gor:etat';
const EMPTY: State = { statuts: {}, selection: {}, analysed: false };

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
      statuts: parsed.statuts ?? {},
      selection: parsed.selection ?? {},
      analysed: false,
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

/** Pour la démonstration : tout remettre à zéro et rejouer l'analyse. */
export function resetAll() {
  write({ statuts: {}, selection: {}, analysed: false });
}

export function statutOf(state: State, pisteId: string): Statut {
  return state.statuts[pisteId] ?? 'nouveau';
}
