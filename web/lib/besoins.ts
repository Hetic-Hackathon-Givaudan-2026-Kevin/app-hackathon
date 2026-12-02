import { getClientDetail, getOpportunityDetail } from '@/lib/crm';
import { getProspects } from '@/lib/prospects';
import type { SignalPublic } from '@/lib/prospects';
import { themesDeLaCategorie } from '@/lib/ponts';

/**
 * Creuser les besoins d'un client déjà en portefeuille.
 *
 * Un commercial qui prépare un rendez-vous sur la réduction du sucre ne pense
 * pas forcément à l'amertume des édulcorants. C'est pourtant le sujet qui
 * arrive juste après, et c'est une deuxième affaire. L'idée de cet écran est
 * là : à partir de ce que le CRM a déjà détecté, proposer le besoin suivant.
 *
 * **Pourquoi une règle métier et pas une statistique.** La tentation était de
 * calculer les co-occurrences : « les clients qui travaillent X travaillent
 * aussi Y ». Le calcul a été fait, et il ne donne rien — sur vingt clients,
 * chaque paire de sujets n'apparaît qu'une seule fois. Afficher « 1 client sur
 * 20 » comme une tendance serait une statistique inventée, et un commercial de
 * Givaudan le verrait tout de suite.
 *
 * Ce qui tient, en revanche, c'est la règle de métier : un édulcorant laisse
 * une amertume, une protéine végétale laisse une note de pois, retirer un
 * additif fait perdre de la tenue. Ce ne sont pas des corrélations, ce sont
 * des conséquences, et un aromaticien les reconnaît. La table ci-dessous est
 * donc explicite, relisible, et discutable par un expert — ce qu'une matrice
 * de corrélation ne serait pas.
 */

export interface BesoinProbable {
  /** La catégorie d'opportunité à ouvrir. */
  categorie: string;
  /** La conséquence technique qui l'amène. */
  parceQue: string;
  /** Le besoin déjà détecté d'où il découle. */
  depuis: { opportunityId: string; title: string; category: string };
  /** La question qui ouvre le sujet en rendez-vous. */
  question: string;
  /** Un fait public qui montre que le marché va dans ce sens, s'il y en a un. */
  appui?: SignalPublic;
}

interface Adjacence {
  categorie: string;
  parceQue: string;
  question: string;
}

const ADJACENCES: Record<string, Adjacence[]> = {
  'Réduction de sucre': [
    {
      categorie: 'Masquage de goût',
      parceQue:
        'Les édulcorants laissent une amertume et une arrière-note en fin de bouche. C’est le sujet qui arrive juste après la réduction, et c’est souvent lui qui décide du réachat.',
      question:
        'Sur vos essais à teneur réduite, qu’est-ce que votre panel vous remonte en fin de bouche ?',
    },
    {
      categorie: 'Naturalité',
      parceQue:
        'Réduire le sucre amène presque toujours la question de l’étiquette : ce qui le remplace doit rester lisible par le consommateur.',
      question:
        'Qu’est-ce qui doit pouvoir figurer, ou surtout ne pas figurer, sur votre liste d’ingrédients ?',
    },
  ],
  'Réduction de sel': [
    {
      categorie: 'Masquage de goût',
      parceQue:
        'Moins de sel, c’est moins de corps et moins de longueur. L’umami et la modulation prennent le relais, sinon le produit paraît plat.',
      question:
        'Quand vous baissez le sel, qu’est-ce qui manque le plus au produit selon vous : le goût ou la sensation ?',
    },
  ],
  'Formulation végétale': [
    {
      categorie: 'Masquage de goût',
      parceQue:
        'Les protéines végétales apportent des notes de pois et de céréale qu’il faut couvrir avant de parler de profil aromatique.',
      question:
        'Quelle part de vos retours consommateurs porte sur le goût plutôt que sur la texture ?',
    },
    {
      categorie: 'Stabilité',
      parceQue:
        'Une base végétale évolue différemment dans le temps : la tenue du goût sur la durée de vie devient un sujet à part entière.',
      question:
        'Comment votre produit se comporte-t-il en fin de durée de vie, au goût ?',
    },
  ],
  'Alternative végétale': [
    {
      categorie: 'Masquage de goût',
      parceQue:
        'Une alternative végétale est jugée par comparaison avec le produit d’origine. L’écart se joue d’abord sur les notes végétales.',
      question:
        'Sur quoi vos consommateurs comparent-ils le plus avec le produit d’origine ?',
    },
  ],
  'Masquage de goût': [
    {
      categorie: 'Extension de gamme',
      parceQue:
        'Un profil qui fonctionne se décline. C’est en général le moment où un client élargit sa gamme plutôt que de repartir de zéro.',
      question:
        'Si ce profil est validé, quelles déclinaisons avez-vous en tête derrière ?',
    },
  ],
  'Nouvelle gamme': [
    {
      categorie: 'Extension de gamme',
      parceQue:
        'Une gamme qui marche appelle des déclinaisons dans les douze mois. Le sujet se prépare avant le lancement, pas après.',
      question:
        'Au-delà du lancement, jusqu’où voulez-vous emmener cette gamme ?',
    },
  ],
  Réglementation: [
    {
      categorie: 'Naturalité',
      parceQue:
        'Une mise en conformité rouvre la formulation de toute façon. Autant traiter la liste d’ingrédients dans le même mouvement.',
      question:
        'Puisque vous devez reformuler, y a-t-il d’autres ingrédients dont vous aimeriez vous passer ?',
    },
  ],
  Naturalité: [
    {
      categorie: 'Stabilité',
      parceQue:
        'Retirer un additif, c’est souvent perdre de la conservation ou de la tenue du goût. Les deux sujets voyagent ensemble.',
      question:
        'Qu’est-ce que vous avez perdu en retirant cet ingrédient, au-delà du goût ?',
    },
  ],
  'Nouvelle saveur': [
    {
      categorie: 'Extension de gamme',
      parceQue:
        'Une saveur qui prend devient une famille. La question se pose dès que les premiers chiffres de vente tombent.',
      question:
        'À partir de quels résultats décideriez-vous d’en faire une gamme ?',
    },
  ],
};

/**
 * Les besoins que ce client n'a pas encore formulés.
 *
 * Deux filtres avant d'afficher quoi que ce soit : la conséquence doit être
 * une règle connue, et le client ne doit pas déjà travailler ce sujet. Proposer
 * à un commercial un besoin qui est déjà dans son CRM ferait perdre la
 * confiance plus vite que tout le reste.
 */
export function besoinsAdjacents(clientId: string): BesoinProbable[] {
  const client = getClientDetail(clientId);
  if (!client) return [];

  const dejaLa = new Set(
    client.opportunities.map((opportunite) => opportunite.category),
  );
  const publics = getProspects().flatMap((prospect) =>
    prospect.signals.map((signal) => ({ theme: prospect.theme, signal })),
  );

  const trouves: BesoinProbable[] = [];

  for (const opportunite of client.opportunities) {
    for (const adjacence of ADJACENCES[opportunite.category] ?? []) {
      if (dejaLa.has(adjacence.categorie)) continue;
      if (trouves.some((besoin) => besoin.categorie === adjacence.categorie)) {
        continue;
      }

      const themes = themesDeLaCategorie(adjacence.categorie);
      const appui = publics
        .filter((entree) => themes.includes(entree.theme))
        .map((entree) => entree.signal)
        .sort((a, b) => (b.date ?? '').localeCompare(a.date ?? ''))[0];

      trouves.push({
        categorie: adjacence.categorie,
        parceQue: adjacence.parceQue,
        question: adjacence.question,
        depuis: {
          opportunityId: opportunite.id,
          title: opportunite.title,
          category: opportunite.category,
        },
        appui,
      });
    }
  }

  return trouves;
}

/** Les besoins adjacents à partir d'une opportunité, pour l'écran de préparation. */
export function besoinsDepuisOpportunite(
  opportunityId: string,
): BesoinProbable[] {
  const detail = getOpportunityDetail(opportunityId);
  if (!detail) return [];

  return besoinsAdjacents(detail.client.id);
}
