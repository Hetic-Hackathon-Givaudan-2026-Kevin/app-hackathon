import type { Prospect } from '@/lib/prospects';

/**
 * Les questions d'un **premier** contact.
 *
 * Ce ne sont pas les mêmes que pour un client, et c'est tout l'intérêt de ce
 * fichier. Face à un client, une question creuse un besoin déjà connu. Face à
 * une entreprise qui ne connaît pas Givaudan, un premier échange n'a que trois
 * objectifs, dans cet ordre :
 *
 * 1. **Vérifier que le signal est réel.** On a lu une annonce dans la presse.
 *    Elle peut être un projet abandonné, un effet d'annonce, ou déjà traité
 *    par un concurrent. Tant que ce n'est pas confirmé de leur bouche, il n'y
 *    a pas d'affaire.
 * 2. **Trouver qui décide.** Dans l'agroalimentaire, un arôme se décide entre
 *    le développement produit, les achats et le marketing. Appeler la mauvaise
 *    personne coûte trois semaines.
 * 3. **Obtenir la suite.** L'objectif d'un premier appel n'est pas de vendre,
 *    c'est d'obtenir un deuxième rendez-vous avec la bonne personne et un
 *    sujet précis.
 *
 * Les questions sont composées à partir du thème et des signaux réellement
 * trouvés, par gabarit : aucune invention, et la même entrée donne toujours la
 * même sortie. C'est la même règle que `lib/phrases.ts`.
 */

export interface QuestionApproche {
  question: string;
  /** Pourquoi elle est posée maintenant plutôt que plus tard. */
  why: string;
  /** Ce que le commercial doit en rapporter. */
  cherche: string;
}

/** La première question dépend du thème : c'est elle qui valide le signal. */
const VALIDATION: Record<string, (p: Prospect) => string> = {
  'Réduction du sucre': (p) =>
    `J’ai vu que ${p.company} travaille sur la réduction du sucre. Où en êtes-vous sur l’équilibre du goût après réduction ?`,
  'Réduction du sel': (p) =>
    `J’ai vu que ${p.company} travaille sur la réduction du sel. Comment compensez-vous la perte de corps du produit aujourd’hui ?`,
  'Protéines végétales': () =>
    'J’ai vu votre nouvelle gamme à base de protéines végétales. Qu’est-ce que vos consommateurs vous remontent sur le goût ?',
  'Reformulation sous contrainte': (p) =>
    `J’ai vu que ${p.company} doit revoir ses recettes. Qu’est-ce qui est le plus difficile à retrouver : le goût ou la texture ?`,
  'Lancements rapides': () =>
    'À votre rythme de lancement, qu’est-ce qui vous ralentit le plus entre l’idée et le produit en rayon ?',
};

function validation(prospect: Prospect): string {
  const gabarit = VALIDATION[prospect.theme];
  if (gabarit) return gabarit(prospect);

  return `J’ai vu votre annonce sur ${prospect.category.toLowerCase()}. Où en êtes-vous concrètement sur ce projet ?`;
}

/**
 * L'objectif de l'échange, qui n'est pas le même que pour un client : on ne
 * qualifie pas un brief, on cherche à exister.
 */
export function objectifDApproche(prospect: Prospect): string {
  return (
    `Confirmer que le projet évoqué publiquement est réel et en cours, ` +
    `identifier qui décide des arômes chez ${prospect.company}, ` +
    `et obtenir un deuxième échange sur un sujet précis.`
  );
}

export function questionsDApproche(prospect: Prospect): QuestionApproche[] {
  return [
    {
      question: validation(prospect),
      why: 'Une annonce dans la presse peut être un projet abandonné ou déjà traité par un concurrent. Tant qu’ils ne l’ont pas confirmé, il n’y a pas d’affaire.',
      cherche:
        'Où en est réellement le projet, et ce qui les gêne aujourd’hui dans leurs propres mots.',
    },
    {
      question:
        'Qui pilote le développement produit sur cette gamme, et qui valide le choix d’un arôme ?',
      why: 'Un arôme se décide entre le développement, les achats et le marketing. Appeler la mauvaise personne fait perdre du temps.',
      cherche: 'Le nom de la fonction qui décide, et celle qui évalue.',
    },
    {
      question:
        'Si on vous préparait deux pistes aromatiques sur votre produit actuel, qu’est-ce qui vous ferait dire que c’est concluant ?',
      why: 'C’est la question qui transforme un appel de prospection en deuxième rendez-vous : elle fait définir le critère de succès par le client lui-même.',
      cherche:
        'Le critère sur lequel ils jugeront un échantillon, et une date pour le leur présenter.',
    },
  ];
}
