import type { ChecklistItem } from '@/lib/report';

/**
 * Comment GOR parle au commercial.
 *
 * Les données arrivent en langage de machine : `info_sought: "Objectifs du
 * client"`, `to_verify: ["Faisabilité de « Bouillon à teneur réduite en sel
 * »"]`, `confidence: "moyenne"`. Affichés tels quels, ces fragments sont
 * exacts et illisibles — un commercial qui lit « Cherche : Objectif client »
 * ou « Preuves partielles » ne sait pas ce qu'on attend de lui.
 *
 * Ce fichier est la couche de traduction. Il ne contient que des fonctions
 * pures, et c'est délibéré : une phrase affichée à un commercial est un
 * engagement, elle doit être vérifiable par un test et identique à chaque
 * fois. Les champs à vocabulaire **fermé** sont traités ici, par gabarit — six
 * valeurs possibles pour `info_sought`, un motif unique pour `to_verify`. Pour
 * les champs réellement libres et réellement mal écrits, un modèle de langage
 * fera une passe de reformulation hors ligne, dont le résultat sera relu puis
 * stocké ; ce fichier restera la référence pour tout le reste.
 *
 * Règle d'écriture, partout : une phrase dit **ce que le commercial doit en
 * faire**, pas ce que le système a calculé.
 */

/* ------------------------------------------------------------------ *
 * Les dates
 * ------------------------------------------------------------------ */

/**
 * « 6 novembre 2026 » plutôt que « 06/11/2026 ».
 *
 * Une date en chiffres se déchiffre, une date en lettres se lit. Sur un écran
 * qu'on parcourt du regard entre deux rendez-vous, c'est tout l'écart entre
 * une information et un obstacle. Et le format français en chiffres a un
 * défaut supplémentaire : il est ambigu pour qui a l'habitude du format
 * américain.
 */
export function dateLongue(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return isoDate;

  return date.toLocaleDateString('fr-FR', {
    timeZone: 'UTC',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

/** La même date, sans l'année, quand l'année est évidente par le contexte. */
export function dateCourte(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return isoDate;

  return date.toLocaleDateString('fr-FR', {
    timeZone: 'UTC',
    day: 'numeric',
    month: 'long',
  });
}

/**
 * Les dates en chiffres qui traînent **à l'intérieur** d'un texte de données.
 *
 * Certaines descriptions de signaux citent une échéance au format court :
 * « obligatoire pour les nouveaux produits depuis le 31/07/2026 ». Le reste de
 * l'écran écrit ses dates en lettres, donc celle-ci détonne.
 *
 * La réécriture est volontairement étroite : seul le format jour/mois/année
 * complet est touché. Un numéro de règlement européen comme « 2023/1545 » n'y
 * ressemble pas et reste intact — c'est exactement le genre de référence
 * qu'il ne faut surtout pas abîmer.
 */
export function datesEnLettres(texte: string): string {
  return texte.replace(
    /\b(\d{2})\/(\d{2})\/(\d{4})\b/g,
    (brut, jour: string, mois: string, annee: string) => {
      const iso = `${annee}-${mois}-${jour}`;
      const lisible = dateLongue(iso);
      return lisible === iso ? brut : lisible;
    },
  );
}

/* ------------------------------------------------------------------ *
 * Ce qu'une question doit rapporter
 * ------------------------------------------------------------------ */

/**
 * `info_sought` ne prend que six valeurs. Chacune devient une phrase qui dit
 * au commercial ce qu'il doit repartir avec — ce qui est utile — au lieu de
 * nommer une catégorie d'information — ce qui ne l'est pas.
 */
const CHERCHE: Record<string, string> = {
  'Objectifs du client': 'Ce que le client cherche à obtenir, dans ses mots',
  'Besoin réel': 'Le besoin derrière la demande, pas la demande elle-même',
  'Contraintes techniques':
    'Les contraintes de formulation ou de procédé à respecter',
  'Contraintes budgétaires': 'Le budget disponible, et qui le décide',
  'Critères de décision': 'Ce qui fera pencher sa décision, et qui tranche',
  Calendrier: 'L’échéance visée, et ce qui la fixe',
};

/** Ce que la question doit rapporter du rendez-vous. */
export function cherche(valeur: ChecklistItem | string): string {
  return CHERCHE[valeur] ?? String(valeur);
}

/* ------------------------------------------------------------------ *
 * Ce qui reste à vérifier
 * ------------------------------------------------------------------ */

/**
 * Les points à vérifier arrivent sous deux motifs mécaniques :
 *
 *     Faisabilité de « Poudre protéinée végétale »
 *     Potentiel de « Amélioration de la texture » (non renseigné)
 *
 * Tels quels, ils ne disent pas qui doit vérifier quoi, ni pourquoi. On les
 * retourne en consignes : une action, un objet, et le fait que la réponse
 * n'est pas dans le CRM. Ce qui ne suit aucun des deux motifs est renvoyé
 * inchangé plutôt que mal réécrit.
 */
export function pointAVerifier(fragment: string): string {
  const faisabilite = fragment.match(/^Faisabilité de\s*«\s*(.+?)\s*»/i);
  if (faisabilite) {
    return `Vérifier avec les équipes techniques que « ${faisabilite[1].toLowerCase()} » est réalisable.`;
  }

  const potentiel = fragment.match(/^Potentiel de\s*«\s*(.+?)\s*»/i);
  if (potentiel) {
    return `Estimer avec le client le volume que représenterait « ${potentiel[1].toLowerCase()} » : le CRM ne le chiffre pas.`;
  }

  return fragment;
}

/* ------------------------------------------------------------------ *
 * Le raisonnement du moteur
 * ------------------------------------------------------------------ */

/**
 * Plus de la moitié des raisonnements se terminent par une queue de machine :
 *
 *     Le client veut réduire le sel de sa gamme de bouillons. Signaux retenus :
 *     Demande d'étude sur un bouillon moins salé (demande_client, 2026-11-03,
 *     fait, fiabilité haute).
 *
 * La première phrase est limpide, la seconde est un enregistrement de base de
 * données recopié dans du texte. Et elle est redondante : les signaux sont
 * affichés juste en dessous, chacun avec sa nature, sa source et sa date en
 * pastilles lisibles. On coupe donc la queue — l'information n'est pas perdue,
 * elle est mieux dite ailleurs.
 */
export function raisonnement(texte: string): string {
  return texte.split(/\s*Signaux?\s+retenus?\s*:/i)[0].trim();
}

/* ------------------------------------------------------------------ *
 * La solidité des preuves
 * ------------------------------------------------------------------ */

export type Solidite = 'solide' | 'partielle' | 'faible';

/**
 * « Preuves solides » ne veut rien dire pour qui n'a pas lu le cahier des
 * charges. Chaque niveau porte donc, en plus de son étiquette, la conduite à
 * tenir — c'est la seule chose qui intéresse le commercial.
 */
export const SOLIDITE: Record<
  Solidite,
  { court: string; quoiEnFaire: string }
> = {
  solide: {
    court: 'Appuyé sur des faits',
    quoiEnFaire:
      'Plusieurs éléments constatés dans vos systèmes. Vous pouvez en parler au client.',
  },
  partielle: {
    court: 'Partiellement confirmé',
    quoiEnFaire:
      'Une partie est constatée, le reste est une hypothèse. À confirmer pendant l’échange.',
  },
  faible: {
    court: 'À confirmer',
    quoiEnFaire:
      'Surtout des hypothèses. Posez la question avant d’avancer quoi que ce soit.',
  },
};

/* ------------------------------------------------------------------ *
 * La nature et l'origine d'un signal
 * ------------------------------------------------------------------ */

/** Un fait a été constaté ; une hypothèse a été déduite. La nuance est tout. */
export const NATURE: Record<string, { court: string; explication: string }> = {
  fait: {
    court: 'Constaté',
    explication: 'Relevé tel quel dans le système d’origine.',
  },
  hypothese: {
    court: 'Déduit',
    explication: 'Rapprochement fait par GOR, à confirmer avec le client.',
  },
};

/** La confiance accordée au signal, dite en clair. */
export const CONFIANCE: Record<string, string> = {
  haute: 'Information fiable',
  moyenne: 'Information à recouper',
  faible: 'Information incertaine',
};

/* ------------------------------------------------------------------ *
 * Combien de clients, et ce que ça change
 * ------------------------------------------------------------------ */

/**
 * « Signaux convergents sur 3 comptes » décrit le calcul. Le commercial, lui,
 * veut savoir ce que ça implique : est-ce un sujet de fond ou un cas isolé ?
 */
export function convergence(nombreDeClients: number): string {
  if (nombreDeClients <= 1) {
    return 'Un seul client concerné pour l’instant : traitez-le comme un cas particulier.';
  }
  if (nombreDeClients === 2) {
    return 'Deux clients sont concernés par ce sujet : il mérite qu’on s’y arrête.';
  }
  return `${nombreDeClients} clients sont concernés par ce sujet : il revient souvent dans votre portefeuille.`;
}
