import projectsData from '@/data/json/projects.json';
import questionsData from '@/data/json/suggested-questions.json';
import {
  getClientDetail,
  getOpportunityDetail,
  getOpportunityIds,
} from '@/lib/crm';
import { pointAVerifier } from '@/lib/phrases';
import { getProspects } from '@/lib/prospects';
import type { SignalPublic } from '@/lib/prospects';

/**
 * Les deux ponts entre le portefeuille et la veille.
 *
 * Jusqu'ici GOR avait deux moitiés qui ne se parlaient pas : d'un côté les
 * clients et leurs signaux internes, de l'autre les entreprises repérées
 * dehors. Les faire communiquer, c'est ce qui transforme deux fonctionnalités
 * en un seul outil.
 *
 * **Pont 1 — le portefeuille sert la prospection.** Un prospect qui travaille
 * sur la réduction du sucre devient convertible le jour où le commercial peut
 * dire « on sait faire ». La preuve est dans son propre portefeuille : un
 * projet de formulation actif chez un client sur le même sujet. Ce n'est pas
 * un argument marketing, c'est un fait vérifiable dans Salesforce.
 *
 * **Pont 2 — la prospection ressert le portefeuille.** Une opportunité qui
 * dort depuis des mois ne se débloque pas en rappelant pour rappeler. Elle se
 * débloque quand quelque chose a changé **dehors** : une réglementation, un
 * concurrent qui lance, une catégorie qui bouge. Le signal externe donne au
 * commercial une raison légitime de reprendre contact.
 *
 * Tout est calculé à partir des données existantes, sans rien ajouter au jeu
 * de données : les projets actifs et l'historique d'un côté, les signaux
 * publics de l'autre. Le rapprochement se fait par le sujet.
 */

/**
 * Le même sujet ne porte pas le même nom dedans et dehors.
 *
 * La veille parle en thèmes de marché, le CRM en catégories d'opportunité.
 * Cette table est le seul endroit où les deux vocabulaires se rencontrent —
 * et elle est volontairement explicite plutôt que calculée par similarité de
 * mots : un rapprochement faux coûte plus cher qu'un rapprochement manquant.
 */
const EQUIVALENCES: Record<string, string[]> = {
  'Réduction du sucre': ['Réduction de sucre', 'Optimisation de formulation'],
  'Réduction du sel': ['Réduction de sel'],
  'Protéines végétales': [
    'Formulation végétale',
    'Alternative végétale',
    'Masquage de goût',
  ],
  // « Reformulation sous contrainte » veut dire : un ingrédient qu'on doit
  // remplacer parce qu'on n'a plus le choix. Une contrainte d'approvisionnement
  // en est une ; une évolution réglementaire **n'en est pas forcément** la
  // même, et les rapprocher a produit un contresens — un article sur la crise
  // des œufs proposé pour une réglementation sur les microplastiques.
  // « Réglementation » attend donc son propre signal de veille, et en
  // attendant ne se rapproche de rien.
  'Reformulation sous contrainte': ['Approvisionnement', 'Rénovation'],
  'Lancements rapides': [
    'Nouvelle gamme',
    'Nouvelle saveur',
    'Nouvelle référence',
    'Création',
    'Extension de gamme',
  ],
};

/** Les catégories du CRM qui correspondent à un thème de veille. */
export function categoriesDuTheme(theme: string): string[] {
  return EQUIVALENCES[theme] ?? [];
}

/** Et l'inverse : les thèmes de veille qui parlent d'une catégorie du CRM. */
export function themesDeLaCategorie(categorie: string): string[] {
  return Object.entries(EQUIVALENCES)
    .filter(([, categories]) => categories.includes(categorie))
    .map(([theme]) => theme);
}

/* ------------------------------------------------------------------ *
 * Pont 1 : ce que vous avez déjà fait
 * ------------------------------------------------------------------ */

/** Jusqu'où la maison est allée avec ce client, sur ce sujet. */
export type Avancement = 'projet' | 'echantillon' | 'echange';

export const AVANCEMENT_LABEL: Record<Avancement, string> = {
  projet: 'Projet en cours',
  echantillon: 'Échantillon envoyé',
  echange: 'Sujet déjà discuté',
};

export interface Reference {
  opportunityId: string;
  clientName: string;
  sector: string;
  category: string;
  avancement: Avancement;
  /** Le fait précis, daté, qu'on peut retrouver dans le CRM. */
  preuve: string;
}

const projets = projectsData as {
  id: string;
  client_id: string;
  name: string;
  status: string;
  start_date: string;
}[];

/**
 * Classer un événement d'historique par ce qu'il prouve.
 *
 * Un projet lancé prouve plus qu'un échantillon envoyé, qui prouve plus qu'une
 * conversation. L'ordre compte : c'est lui qui décide quelle référence sort en
 * premier, et donc ce que le commercial pourra dire de plus fort.
 */
function avancementDe(evenement: string): Avancement {
  const texte = evenement.toLowerCase();
  if (texte.includes('projet')) return 'projet';
  if (texte.includes('échantillon') || texte.includes('echantillon')) {
    return 'echantillon';
  }
  return 'echange';
}

const POIDS: Record<Avancement, number> = {
  projet: 3,
  echantillon: 2,
  echange: 1,
};

/**
 * Les clients du portefeuille qui prouvent qu'on sait traiter ce sujet.
 *
 * Attention à l'usage : un commercial peut s'en servir pour savoir que la
 * maison sait faire, pas pour citer un nom. Nommer un client à un prospect
 * sans son accord ne se fait pas dans ce métier — l'interface le rappelle.
 */
export function referencesPour(theme: string, limite = 3): Reference[] {
  const categories = categoriesDuTheme(theme);
  if (categories.length === 0) return [];

  const trouvees: Reference[] = [];

  for (const opportunityId of getOpportunityIds()) {
    const detail = getOpportunityDetail(opportunityId);
    if (!detail || !categories.includes(detail.opportunity.category)) continue;

    const client = getClientDetail(detail.client.id);
    if (!client) continue;

    const actifs = projets.filter(
      (projet) =>
        projet.client_id === detail.client.id && projet.status === 'actif',
    );

    // Le fait le plus avancé qu'on puisse citer, dans l'ordre : un projet
    // actif, puis un envoi d'échantillon, puis un échange.
    const parHistorique = [...client.history]
      .map((evenement) => ({
        avancement: avancementDe(evenement.event),
        preuve: `${evenement.event}, le ${evenement.date}`,
      }))
      .sort((a, b) => POIDS[b.avancement] - POIDS[a.avancement])[0];

    if (actifs.length > 0) {
      trouvees.push({
        opportunityId,
        clientName: detail.client.name,
        sector: detail.client.sector,
        category: detail.opportunity.category,
        avancement: 'projet',
        preuve: `Projet « ${actifs[0].name} » actif depuis le ${actifs[0].start_date}`,
      });
    } else if (parHistorique) {
      trouvees.push({
        opportunityId,
        clientName: detail.client.name,
        sector: detail.client.sector,
        category: detail.opportunity.category,
        avancement: parHistorique.avancement,
        preuve: parHistorique.preuve,
      });
    }
  }

  return trouvees
    .sort((a, b) => POIDS[b.avancement] - POIDS[a.avancement])
    .slice(0, limite);
}

/* ------------------------------------------------------------------ *
 * Pont 2 : ce que le marché change pour vos clients
 * ------------------------------------------------------------------ */

/**
 * Au bout de combien de mois sans **aucun** signal une opportunité dort.
 *
 * Un mois de silence complet sur une opportunité déjà qualifiée est un signal
 * d'alerte standard en vente B2B — la plupart des CRM alertent à trente jours.
 * Ce n'est pas un seuil choisi pour remplir l'écran : c'est le moment où un
 * commercial doit se demander ce qui s'est passé.
 */
export const DORMANCE_MOIS = 1;

export interface SituationBloquee {
  opportunityId: string;
  clientName: string;
  sector: string;
  title: string;
  category: string;
  /** Ce qui bloquait au dernier échange. */
  blocage: string;
  moisSansSignal: number;
  dernierSignal: string | null;
  /** Ce qui a changé dehors depuis, et qui donne une raison de rappeler. */
  leviers: SignalPublic[];
}

const blocages = questionsData as {
  opportunity_id: string;
  blocker?: string;
}[];

/**
 * Ce qui coinçait au dernier échange.
 *
 * La moitié des opportunités seulement portent un `blocker` explicite. Pour
 * les autres, ce qui restait à établir fait le même office et vient de la même
 * matière : une opportunité dont la faisabilité n'est pas confirmée est bel et
 * bien arrêtée là-dessus. On ne remonte rien quand ni l'un ni l'autre n'existe
 * — sans prise, un rappel n'a pas d'angle.
 */
function blocageDe(opportunityId: string): string | null {
  const explicite = blocages.find(
    (entree) => entree.opportunity_id === opportunityId,
  )?.blocker;
  if (explicite) return explicite;

  const reste = getOpportunityDetail(opportunityId)?.justification?.to_verify;
  return reste && reste.length > 0 ? pointAVerifier(reste[0]) : null;
}

/**
 * Tous les signaux publics disponibles, prospects et tendances confondus.
 *
 * Un lancement chez une autre entreprise est une information de marché : il
 * vaut pour un client du portefeuille autant que pour un prospect.
 */
function signauxPublics(): { theme: string; signal: SignalPublic }[] {
  const desProspects = getProspects().flatMap((prospect) =>
    prospect.signals.map((signal) => ({ theme: prospect.theme, signal })),
  );

  return desProspects;
}

/**
 * Les opportunités qui dorment, et ce qui pourrait les réveiller.
 *
 * Le critère de dormance est le dernier signal, pas le statut : une
 * opportunité peut être « à qualifier » depuis trois mois sans que personne
 * n'ait bougé. C'est ce silence qui compte.
 */
export function situationsBloquees(
  maintenant: number = Date.now(),
  seuilMois: number = DORMANCE_MOIS,
): SituationBloquee[] {
  const publics = signauxPublics();
  const trouvees: SituationBloquee[] = [];

  for (const opportunityId of getOpportunityIds()) {
    const detail = getOpportunityDetail(opportunityId);
    if (!detail) continue;

    const dates = detail.signals
      .map((signal) => signal.source_date)
      .filter(Boolean)
      .sort();
    const dernier = dates.at(-1) ?? null;
    if (!dernier) continue;

    const mois =
      (maintenant - new Date(dernier).getTime()) /
      (1000 * 60 * 60 * 24 * 30.44);
    if (mois < seuilMois) continue;

    const blocage = blocageDe(opportunityId);
    if (!blocage) continue;

    const themes = themesDeLaCategorie(detail.opportunity.category);
    // Aucun repli générique : si aucun signal public ne parle réellement du
    // même sujet, la situation n'est pas remontée. Deux situations avec un
    // levier défendable valent mieux que cinq dont une est absurde — et c'est
    // la même règle que partout ailleurs dans GOR.
    // Le plus récent d'abord : c'est celui qui se raconte le mieux au
    // téléphone. On n'exige pas qu'il soit postérieur au dernier échange — un
    // fait public que le client ignore reste une raison d'appeler, quelle que
    // soit sa date — mais la date est toujours affichée pour qu'il juge.
    const leviers = publics
      .filter((entree) => themes.includes(entree.theme))
      .map((entree) => entree.signal)
      .sort((a, b) => (b.date ?? '').localeCompare(a.date ?? ''))
      .slice(0, 2);

    if (leviers.length === 0) continue;

    trouvees.push({
      opportunityId,
      clientName: detail.client.name,
      sector: detail.client.sector,
      title: detail.opportunity.title,
      category: detail.opportunity.category,
      blocage,
      moisSansSignal: Math.round(mois),
      dernierSignal: dernier,
      leviers,
    });
  }

  // L'ordre n'est pas la seule dormance : une situation dont le levier est
  // daté se raconte beaucoup mieux au téléphone qu'une autre appuyée sur un
  // article sans date, même plus ancienne. Donc d'abord la solidité du levier,
  // ensuite l'ancienneté du silence.
  return trouvees.sort((a, b) => {
    const dateA = a.leviers[0]?.date ? 1 : 0;
    const dateB = b.leviers[0]?.date ? 1 : 0;
    if (dateA !== dateB) return dateB - dateA;
    return b.moisSansSignal - a.moisSansSignal;
  });
}

export function situationBloquee(
  opportunityId: string,
  maintenant: number = Date.now(),
): SituationBloquee | null {
  return (
    situationsBloquees(maintenant).find(
      (situation) => situation.opportunityId === opportunityId,
    ) ?? null
  );
}

/**
 * La raison de rappeler, en une phrase.
 *
 * Elle est composée du blocage interne et du fait public, parce que c'est
 * exactement le raisonnement qu'on veut donner au commercial : « ça coinçait
 * là-dessus, et voilà ce qui a changé depuis ».
 */
export function raisonDeRappeler(situation: SituationBloquee): string {
  const quand =
    situation.moisSansSignal >= 12
      ? 'plus d’un an'
      : `${situation.moisSansSignal} mois`;

  return (
    `Plus rien ne bouge depuis ${quand}, et le sujet était resté sur : ` +
    `${situation.blocage.replace(/\.$/, '').toLowerCase()}. ` +
    `Entre-temps, le marché a bougé — c’est une raison de reprendre contact ` +
    `qui ne vient pas de vous.`
  );
}
