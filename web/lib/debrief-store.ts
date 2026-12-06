'use client';

import { useSyncExternalStore } from 'react';

/**
 * Le débrief, côté navigateur.
 *
 * Un rendez-vous, un débrief, une réponse par question. Rien de plus.
 *
 * **Tout passe par la persistance définie en bas de ce fichier.** C'est
 * volontaire et c'est le seul endroit qui sait *où* les débriefs sont rangés.
 * Aujourd'hui ils vivent dans le stockage de session du navigateur ; le jour
 * où Supabase arrive, on remplace `charger` et `enregistrer` par deux appels
 * réseau et **rien d'autre ne bouge** — ni l'écran de débrief, ni le
 * composant d'enregistrement, ni la route de transcription.
 *
 * C'est aussi pour ça que l'écriture est groupée par réponse : chaque champ
 * s'enregistre seul, au fil de l'eau. Un commercial doit pouvoir fermer son
 * onglet entre deux questions et revenir sans rien perdre.
 */

/** D'où vient le texte d'une réponse. Le commercial doit pouvoir le voir. */
export type Provenance = 'saisi' | 'vocal' | 'corrige';

export const PROVENANCE_LABEL: Record<Provenance, string> = {
  saisi: 'Écrit',
  vocal: 'Transcrit automatiquement',
  corrige: 'Transcrit puis corrigé',
};

export interface Reponse {
  texte: string;
  provenance: Provenance;
  /** ISO. Sert au document et à l'ordre de lecture. */
  modifiee: string;
}

export interface Debrief {
  /** L'opportunité qui portait la préparation. */
  preparationId: string;
  /** Clé : l'identifiant de la question. */
  reponses: Record<string, Reponse>;
  /** Les questions que le commercial déclare ne pas avoir posées. */
  nonAbordees: string[];
  /** Le retour à chaud, hors questions. */
  impression?: Reponse;
  /** Quand le rendez-vous a été déclaré passé. */
  ouvertLe: string;
}

interface State {
  debriefs: Record<string, Debrief>;
}

const CLE = 'gor:debriefs';
const VIDE: State = { debriefs: {} };

let state: State = VIDE;
let hydrate = false;
const abonnes = new Set<() => void>();

function diffuser(suivant: State) {
  state = suivant;
  enregistrer(suivant);
  for (const abonne of abonnes) abonne();
}

function subscribe(abonne: () => void) {
  // La première lecture se fait à l'abonnement, jamais pendant le rendu :
  // le serveur et le premier rendu client voient donc le même état vide.
  if (!hydrate) {
    hydrate = true;
    state = charger();
  }
  abonnes.add(abonne);
  return () => abonnes.delete(abonne);
}

export function useDebriefs(): State {
  return useSyncExternalStore(
    subscribe,
    () => state,
    () => VIDE,
  );
}

export function debriefDe(state: State, preparationId: string) {
  return state.debriefs[preparationId];
}

/**
 * Le débrief hors de React, pour le document.
 *
 * La fabrication du PDF n'est pas un rendu : elle se déclenche sur un clic et
 * lit l'état une fois. Elle n'a donc pas besoin d'un abonnement, et en passer
 * par un l'obligerait à être un composant.
 */
export function debriefSync(preparationId: string): Debrief | undefined {
  if (!hydrate) {
    hydrate = true;
    state = charger();
  }
  return state.debriefs[preparationId];
}

/** Le rendez-vous a eu lieu : on ouvre le débrief. Deux fois ne nuit pas. */
export function ouvrirDebrief(preparationId: string) {
  if (state.debriefs[preparationId]) return;

  diffuser({
    debriefs: {
      ...state.debriefs,
      [preparationId]: {
        preparationId,
        reponses: {},
        nonAbordees: [],
        ouvertLe: new Date().toISOString(),
      },
    },
  });
}

function majDebrief(preparationId: string, modifier: (d: Debrief) => Debrief) {
  const actuel = state.debriefs[preparationId];
  if (!actuel) return;

  diffuser({
    debriefs: { ...state.debriefs, [preparationId]: modifier(actuel) },
  });
}

export function enregistrerReponse(
  preparationId: string,
  questionId: string,
  texte: string,
  provenance: Provenance,
) {
  majDebrief(preparationId, (debrief) => {
    const reponses = { ...debrief.reponses };

    if (texte.trim()) {
      reponses[questionId] = {
        texte,
        provenance,
        modifiee: new Date().toISOString(),
      };
    } else {
      // Un champ vidé n'est pas une réponse vide : c'est pas de réponse.
      delete reponses[questionId];
    }

    return {
      ...debrief,
      reponses,
      // Répondre à une question annule le fait de l'avoir déclarée non posée.
      nonAbordees: texte.trim()
        ? debrief.nonAbordees.filter((id) => id !== questionId)
        : debrief.nonAbordees,
    };
  });
}

export function enregistrerImpression(
  preparationId: string,
  texte: string,
  provenance: Provenance,
) {
  majDebrief(preparationId, (debrief) => ({
    ...debrief,
    impression: texte.trim()
      ? { texte, provenance, modifiee: new Date().toISOString() }
      : undefined,
  }));
}

/**
 * Déclarer une question non posée.
 *
 * Ce n'est pas la même chose que ne rien écrire. Une question explicitement
 * non abordée figure dans le document transmis, et c'est ce qui empêche la
 * R&D de croire qu'un silence vaut une réponse.
 */
export function basculerNonAbordee(preparationId: string, questionId: string) {
  majDebrief(preparationId, (debrief) => {
    const deja = debrief.nonAbordees.includes(questionId);
    const reponses = { ...debrief.reponses };
    if (!deja) delete reponses[questionId];

    return {
      ...debrief,
      reponses,
      nonAbordees: deja
        ? debrief.nonAbordees.filter((id) => id !== questionId)
        : [...debrief.nonAbordees, questionId],
    };
  });
}

/**
 * Déclarer d'un coup les questions non posées, sans rien écraser.
 *
 * C'est le seul point par lequel le rendez-vous écrit dans le débrief : à la
 * fin de l'échange, les questions que le commercial n'a pas marquées comme
 * posées arrivent ici. Contrairement à `basculerNonAbordee`, cette fonction
 * n'inverse rien — elle ajoute. Appelée deux fois, elle fait la même chose
 * qu'une fois, et elle laisse tranquille une question à laquelle une réponse
 * a déjà été donnée : on ne contredit jamais ce que le commercial a écrit.
 */
export function declarerNonAbordees(
  preparationId: string,
  questionIds: string[],
) {
  majDebrief(preparationId, (debrief) => {
    const ajoutees = questionIds.filter(
      (id) => !debrief.nonAbordees.includes(id) && !debrief.reponses[id],
    );
    if (ajoutees.length === 0) return debrief;

    return { ...debrief, nonAbordees: [...debrief.nonAbordees, ...ajoutees] };
  });
}

/** Combien de questions ont reçu une réponse ou été écartées. */
export function avancement(debrief: Debrief, total: number) {
  const traitees = new Set([
    ...Object.keys(debrief.reponses),
    ...debrief.nonAbordees,
  ]);
  return { traitees: Math.min(traitees.size, total), total };
}

/* ------------------------------------------------------------------ *
 * Persistance — le seul endroit à remplacer pour passer à Supabase.
 * ------------------------------------------------------------------ */

function charger(): State {
  try {
    const brut = window.sessionStorage.getItem(CLE);
    if (!brut) return VIDE;

    const lu = JSON.parse(brut) as Partial<State>;
    return { debriefs: lu.debriefs ?? {} };
  } catch {
    return VIDE;
  }
}

function enregistrer(valeur: State) {
  try {
    window.sessionStorage.setItem(CLE, JSON.stringify(valeur));
  } catch {
    // Stockage refusé en navigation privée : le débrief reste en mémoire et
    // l'écran fonctionne. On ne perd que la reprise après rechargement.
  }
}
