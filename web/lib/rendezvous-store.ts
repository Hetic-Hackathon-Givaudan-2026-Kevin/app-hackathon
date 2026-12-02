'use client';

import { useSyncExternalStore } from 'react';
import type { Canal } from '@/lib/rendezvous';

/**
 * Le rendez-vous lui-même : quand il a lieu, comment, et où on en est.
 *
 * C'est un magasin à part, et ce n'est pas un détail d'organisation. Le
 * débrief est ce qui s'est dit **après**, le rendez-vous est ce qui se passe
 * **pendant**. Les mélanger obligerait l'écran du rendez-vous à connaître les
 * réponses, et le document à connaître l'heure du rendez-vous. Séparés, l'un
 * peut tomber sans emporter l'autre : si le mode pendant n'est pas utilisé, le
 * débrief fonctionne exactement comme avant.
 *
 * Le seul point de contact est volontaire et va dans un seul sens : à la fin
 * du rendez-vous, les questions qu'on n'a pas posées sont transmises au
 * débrief. Le rendez-vous écrit dans le débrief ; le débrief n'a jamais besoin
 * de lire le rendez-vous.
 *
 * Comme pour le débrief, toute la persistance tient dans les deux fonctions du
 * bas. C'est le seul endroit à remplacer le jour où Supabase arrive.
 */

export interface Rendezvous {
  /** L'opportunité préparée. Une préparation, un rendez-vous. */
  preparationId: string;
  /** Heure locale au format `datetime-local`, ou rien si non renseignée. */
  quand?: string;
  canal?: Canal;
  /** Les questions marquées comme posées, par identifiant. */
  posees: string[];
  demarreLe?: string;
  termineLe?: string;
}

interface State {
  rendezvous: Record<string, Rendezvous>;
}

const CLE = 'gor:rendezvous';
const VIDE: State = { rendezvous: {} };

let state: State = VIDE;
let hydrate = false;
const abonnes = new Set<() => void>();

function diffuser(suivant: State) {
  state = suivant;
  enregistrer(suivant);
  for (const abonne of abonnes) abonne();
}

function subscribe(abonne: () => void) {
  // Première lecture à l'abonnement, jamais pendant le rendu : le serveur et
  // le premier rendu client voient le même état vide.
  if (!hydrate) {
    hydrate = true;
    state = charger();
  }
  abonnes.add(abonne);
  return () => abonnes.delete(abonne);
}

export function useRendezvous(): State {
  return useSyncExternalStore(
    subscribe,
    () => state,
    () => VIDE,
  );
}

export function rendezvousDe(
  state: State,
  preparationId: string,
): Rendezvous | undefined {
  return state.rendezvous[preparationId];
}

function maj(preparationId: string, modifier: (r: Rendezvous) => Rendezvous) {
  const actuel = state.rendezvous[preparationId] ?? {
    preparationId,
    posees: [],
  };

  diffuser({
    rendezvous: { ...state.rendezvous, [preparationId]: modifier(actuel) },
  });
}

/** Poser ou corriger la date. Une chaîne vide efface. */
export function definirQuand(preparationId: string, quand: string) {
  maj(preparationId, (rdv) => ({ ...rdv, quand: quand || undefined }));
}

/**
 * Le rendez-vous commence.
 *
 * Le canal est choisi ici, au dernier moment, et pas à la saisie de la date :
 * c'est maintenant que le commercial sait s'il a décroché son téléphone ou
 * ouvert Teams. Un rendez-vous relancé repart de ses questions déjà marquées —
 * une fenêtre fermée par erreur ne doit rien effacer.
 */
export function demarrer(preparationId: string, canal: Canal) {
  maj(preparationId, (rdv) => ({
    ...rdv,
    canal,
    demarreLe: rdv.demarreLe ?? new Date().toISOString(),
    termineLe: undefined,
  }));
}

/** Marquer une question posée, ou revenir dessus. Le même geste fait les deux. */
export function basculerPosee(preparationId: string, questionId: string) {
  maj(preparationId, (rdv) => ({
    ...rdv,
    posees: rdv.posees.includes(questionId)
      ? rdv.posees.filter((id) => id !== questionId)
      : [...rdv.posees, questionId],
  }));
}

export function terminer(preparationId: string) {
  maj(preparationId, (rdv) => ({
    ...rdv,
    termineLe: new Date().toISOString(),
  }));
}

/** Un rendez-vous commencé et pas encore terminé. */
export function enCours(rdv: Rendezvous | undefined): boolean {
  return Boolean(rdv?.demarreLe && !rdv.termineLe);
}

/* ------------------------------------------------------------------ *
 * Persistance — le seul endroit à remplacer pour passer à Supabase.
 * ------------------------------------------------------------------ */

function charger(): State {
  try {
    const brut = window.sessionStorage.getItem(CLE);
    if (!brut) return VIDE;

    const lu = JSON.parse(brut) as Partial<State>;
    return { rendezvous: lu.rendezvous ?? {} };
  } catch {
    return VIDE;
  }
}

function enregistrer(valeur: State) {
  try {
    window.sessionStorage.setItem(CLE, JSON.stringify(valeur));
  } catch {
    // Stockage refusé en navigation privée : tout reste en mémoire et le
    // rendez-vous se déroule normalement. On ne perd que la reprise après
    // rechargement.
  }
}
