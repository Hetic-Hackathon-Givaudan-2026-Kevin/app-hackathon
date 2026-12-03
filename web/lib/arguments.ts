import { getTendances } from '@/lib/prospects';
import type { Prospect } from '@/lib/prospects';
import { referencesPour } from '@/lib/ponts';

/**
 * Les arguments de vente, pour convertir un prospect en client.
 *
 * Les trois questions servent à **comprendre**. Ces arguments servent à
 * **convaincre** — et ce n'est pas le même exercice. Un commercial qui décroche
 * son téléphone a besoin de savoir quoi dire quand le client répond « on a déjà
 * un fournisseur » ou « ce n'est pas le moment ».
 *
 * Trois règles les gouvernent, et ce sont elles qui les rendent utilisables.
 *
 * **Chaque argument porte sa preuve.** Pas un superlatif, une source : ce que
 * le prospect a annoncé lui-même, ce que le marché fait, ou ce que Givaudan a
 * déjà livré. Un argument sans preuve se retourne contre celui qui le porte dès
 * la première objection.
 *
 * **Chaque argument nomme l'objection qu'il désamorce.** C'est ce qui le rend
 * utilisable au téléphone plutôt qu'au tableau : le commercial ne lit pas des
 * arguments dans l'ordre, il va chercher celui qui répond à ce qu'on vient de
 * lui dire.
 *
 * **Simple à dire à voix haute.** Une phrase courte, pas de jargon. Si un
 * argument ne se prononce pas en une respiration, il ne sera pas prononcé.
 */

export type Preuve =
  /** Ce que le prospect a publié lui-même : l'argument le plus difficile à contester. */
  | { nature: 'leur_annonce'; texte: string; source: string; url: string }
  /** Ce que fait le marché, avec sa source. */
  | { nature: 'marche'; texte: string; source: string; url: string }
  /** Ce que Givaudan a déjà livré, dans le portefeuille du commercial. */
  | { nature: 'deja_fait'; texte: string; opportunityId: string }
  /** Une conséquence technique, vraie par construction. */
  | { nature: 'metier' };

export const PREUVE_LABEL: Record<Preuve['nature'], string> = {
  leur_annonce: 'Ils l’ont annoncé',
  marche: 'Le marché',
  deja_fait: 'Déjà livré',
  metier: 'Règle métier',
};

export interface ArgumentVente {
  /** Ce qu'on dit, en une phrase prononçable. */
  titre: string;
  /** Ce qui l'étaye, en une ou deux phrases. */
  detail: string;
  preuve: Preuve;
  /** L'objection à laquelle il répond. */
  objection: string;
}

/** La conséquence technique propre à chaque sujet. */
const ENJEU: Record<string, { titre: string; detail: string }> = {
  'Réduction du sucre': {
    titre:
      'Sur une gamme réduite en sucre, c’est le goût qui décide du réachat.',
    detail:
      'Retirer du sucre déséquilibre tout le profil : l’acidité ressort, le fruit s’efface, et l’arrière-note des édulcorants reste. Le consommateur n’achète pas deux fois un produit qu’il n’a pas aimé.',
  },
  'Réduction du sel': {
    titre:
      'Moins de sel, c’est moins de corps — et ça se sent dès la première bouchée.',
    detail:
      'La réduction fait perdre la longueur et la rondeur du produit. L’umami et la modulation du goût les rendent, sans revenir sur le sodium.',
  },
  'Protéines végétales': {
    titre:
      'Ce sont les notes de pois qui vous coûtent vos clients, pas le prix.',
    detail:
      'Une protéine végétale apporte de l’amertume et des notes végétales que le consommateur identifie immédiatement. Cela pèse sur le réachat : c’est une conséquence technique, pas une statistique de marché.',
  },
  'Reformulation sous contrainte': {
    titre:
      'Un ingrédient qu’on retire sous contrainte doit être remplacé sans que ça se voie.',
    detail:
      'Quand la contrainte vient de l’extérieur, le délai est court et l’attente du consommateur ne change pas : il veut retrouver le produit qu’il connaît.',
  },
  'Lancements rapides': {
    titre:
      'À votre rythme de lancement, le développement aromatique est le goulot.',
    detail:
      'Un profil validé et reproductible se décline en quelques semaines. Repartir de zéro à chaque référence coûte des mois que votre modèle n’a pas.',
  },
};

/**
 * Les arguments pour ce prospect, du plus difficile à contester au plus
 * général.
 *
 * L'ordre n'est pas décoratif : le premier argument s'appuie sur ce que le
 * prospect a dit lui-même, et c'est celui qu'on ne peut pas balayer.
 */
export function argumentsDeVente(prospect: Prospect): ArgumentVente[] {
  const liste: ArgumentVente[] = [];
  const enjeu = ENJEU[prospect.theme];

  // 1. Leur propre annonce. Imparable : ils l'ont écrite.
  const annonce = prospect.signals[0];
  if (annonce && enjeu) {
    liste.push({
      titre: enjeu.titre,
      detail: enjeu.detail,
      preuve: {
        nature: 'leur_annonce',
        texte: annonce.what,
        source: annonce.source,
        url: annonce.url,
      },
      objection: '« Ce n’est pas une priorité pour nous. »',
    });
  }

  // 2. Ce que Givaudan a déjà livré sur le même sujet, dans son portefeuille.
  const [reference] = referencesPour(prospect.theme, 1);
  if (reference) {
    liste.push({
      titre: 'Nous traitons déjà ce sujet pour un acteur comparable.',
      detail:
        `Un ${reference.sector.toLowerCase()} du portefeuille travaille la même catégorie avec nous. ` +
        'Vous pouvez le dire sans nommer le client : ce qui compte, c’est que ce ne soit pas une première.',
      preuve: {
        nature: 'deja_fait',
        texte: reference.preuve,
        opportunityId: reference.opportunityId,
      },
      objection: '« Vous ne connaissez pas notre catégorie. »',
    });
  }

  // 3. Le mouvement du marché, qui crée l'urgence sans qu'on la fabrique.
  const [tendance] = getTendances();
  if (tendance) {
    liste.push({
      titre: 'Le sujet ne se règle plus en remplaçant un ingrédient.',
      detail:
        'Réduire ne suffit plus : il faut tenir la texture, la conservation et le coût en même temps. C’est devenu un travail de reformulation complète, et c’est précisément notre métier.',
      preuve: {
        nature: 'marche',
        texte: tendance.what,
        source: tendance.source,
        url: tendance.url,
      },
      objection: '« On gère ça en interne. »',
    });
  }

  // 4. L'argument de fond, vrai même sans source : le temps.
  liste.push({
    titre: 'L’essai coûte moins cher que l’erreur de lancement.',
    detail:
      'Deux pistes aromatiques sur votre produit actuel se préparent en quelques semaines. Un lancement raté se paie en référencement perdu et ne se rattrape pas sur l’année.',
    preuve: { nature: 'metier' },
    objection: '« On a déjà un fournisseur. »',
  });

  return liste;
}
