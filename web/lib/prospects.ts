import brut from '@/data/json/prospects.json';
import { getClientIds, getClientDetail } from '@/lib/crm';

/**
 * La veille marché : des entreprises qui ne sont **pas** dans le portefeuille.
 *
 * C'est l'étage au-dessus de GOR. Jusqu'ici l'outil travaillait sur 20 clients
 * connus et des signaux internes ; ici il regarde ce qui se dit publiquement
 * du marché pour trouver des entreprises à aller chercher.
 *
 * Trois règles portent ce fichier, et elles viennent toutes du même constat :
 * en externe, la crédibilité est beaucoup plus fragile qu'en interne.
 *
 * **Aucun signal sans lien.** Un prospect qu'on ne peut pas vérifier n'est pas
 * un prospect, c'est une intuition. Chaque signal porte sa source, sa date et
 * son adresse ; le commercial doit pouvoir cliquer et tomber sur l'article.
 *
 * **Aucune donnée personnelle.** On ne lit que des annonces d'entreprises, pas
 * des profils ni des publications de personnes. Ce n'est pas qu'une précaution
 * juridique : une information sur une entreprise est vérifiable par n'importe
 * qui, ce qui est précisément ce qu'on vend.
 *
 * **Ce qu'on écarte est aussi affiché.** Un moteur qui remonte tout ne vaut
 * rien. Les fournisseurs d'ingrédients — qui sont des concurrents — et les
 * éditeurs de logiciels sont écartés avec leur raison, visible à l'écran.
 */

export type Pertinence = 'elevee' | 'moyenne' | 'faible';

export interface SignalPublic {
  what: string;
  source: string;
  /** Null quand la source ne la donne pas : on ne l'invente pas. */
  date: string | null;
  url: string;
}

export interface Prospect {
  id: string;
  company: string;
  group?: string;
  country: string;
  category: string;
  theme: string;
  kind: 'fabricant' | 'marque' | 'fournisseur' | 'technologie';
  size: 'startup' | 'moyen' | 'grand';
  market: 'europe' | 'international' | 'hors_zone';
  signals: SignalPublic[];
  fit: string;
  entry: string;
}

export interface Ecarte {
  company: string;
  reason: 'fournisseur' | 'technologie' | 'deja_client' | 'hors_zone';
  detail: string;
  source: string;
  date: string | null;
  url: string;
}

export interface Tendance {
  what: string;
  source: string;
  date: string | null;
  /** Vrai quand le jour exact n'a pas pu être confirmé (mois fiable seulement). */
  date_approx?: boolean;
  url: string;
}

/** Un prospect, une fois jugé. */
export interface ProspectQualifie extends Prospect {
  score: number;
  pertinence: Pertinence;
  /** Pourquoi il remonte, en clair, dans l'ordre du poids. */
  raisons: string[];
  /** Ce qui doit faire hésiter avant d'appeler. */
  reserves: string[];
}

const donnees = brut as unknown as {
  prospects: Prospect[];
  ecartes: Ecarte[];
  tendances: Tendance[];
};

export const RAISON_ECART: Record<Ecarte['reason'], string> = {
  fournisseur: 'Fournisseur d’ingrédients',
  technologie: 'Éditeur de logiciel',
  deja_client: 'Déjà dans votre portefeuille',
  hors_zone: 'Hors des marchés couverts',
};

/**
 * Les thèmes sur lesquels Givaudan a quelque chose à vendre.
 *
 * Ce n'est pas une liste de mots-clés à la mode : c'est le périmètre réel de
 * la maison. Un signal hors de ces thèmes peut être une belle nouvelle pour
 * l'entreprise concernée et ne rien valoir pour un commercial de Givaudan.
 */
const THEMES_PORTEURS: Record<string, string> = {
  'Réduction du sucre':
    'Retirer du sucre déséquilibre le profil : c’est un besoin de modulation du goût.',
  'Réduction du sel':
    'Réduire le sel fait perdre le corps du produit : umami et modulation prennent le relais.',
  'Protéines végétales':
    'Les notes végétales et l’amertume des protéines sont un frein au réachat.',
  'Reformulation sous contrainte':
    'Un ingrédient qu’on retire sous contrainte doit être remplacé vite, et sans perte de goût.',
  'Lancements rapides':
    'Un rythme de lancement élevé demande des profils prêts à l’emploi.',
};

/** À partir de quand un signal cesse d'être une actualité. */
const FRAICHEUR_MOIS = 9;

function moisDepuis(date: string | null, maintenant: number): number | null {
  if (!date) return null;
  const quand = new Date(date).getTime();
  if (Number.isNaN(quand)) return null;
  return (maintenant - quand) / (1000 * 60 * 60 * 24 * 30.44);
}

/**
 * Les noms des clients du portefeuille, en minuscules, pour le
 * dédoublonnage.
 *
 * C'est l'échec numéro un des outils de prospection : proposer à un commercial
 * un compte qui est déjà client. Le nom et le groupe sont tous les deux
 * regardés — une filiale porte souvent un autre nom que sa maison mère.
 */
function nomsDuPortefeuille(): string[] {
  return getClientIds()
    .map((id) => getClientDetail(id)?.client.name)
    .filter((nom): nom is string => Boolean(nom))
    .map((nom) => nom.toLowerCase());
}

function dejaClient(prospect: Prospect, portefeuille: string[]): boolean {
  const candidats = [prospect.company, prospect.group ?? '']
    .filter(Boolean)
    .map((nom) => nom.toLowerCase());

  return candidats.some((nom) =>
    portefeuille.some((client) => client === nom || client.includes(nom)),
  );
}

/**
 * Juger un prospect.
 *
 * Le score n'est pas affiché comme un score — un commercial n'a rien à faire
 * d'un « 7/10 ». Il sert à ordonner la liste, et ce sont les **raisons** qui
 * sont montrées. C'est la même règle que pour les pistes internes : on affiche
 * le pourquoi, pas le calcul.
 */
export function qualifier(
  prospect: Prospect,
  maintenant: number,
  portefeuille: string[] = nomsDuPortefeuille(),
): ProspectQualifie {
  const raisons: string[] = [];
  const reserves: string[] = [];
  let score = 0;

  const theme = THEMES_PORTEURS[prospect.theme];
  if (theme) {
    score += 3;
    raisons.push(theme);
  } else {
    reserves.push(
      'Le sujet ne tombe pas dans le périmètre habituel de Givaudan.',
    );
  }

  const dates = prospect.signals
    .map((signal) => moisDepuis(signal.date, maintenant))
    .filter((mois): mois is number => mois !== null);
  const plusRecent = dates.length > 0 ? Math.min(...dates) : null;

  if (plusRecent === null) {
    reserves.push('Aucun signal daté : à recouper avant d’appeler.');
  } else if (plusRecent <= FRAICHEUR_MOIS) {
    score += 2;
    raisons.push(
      plusRecent < 1
        ? 'Signal de ce mois-ci.'
        : `Signal d’il y a ${Math.round(plusRecent)} mois : le sujet est encore chaud.`,
    );
  } else {
    reserves.push(
      `Le signal le plus récent a ${Math.round(plusRecent)} mois : vérifiez qu’il est toujours d’actualité.`,
    );
  }

  if (prospect.signals.length > 1) {
    score += 1;
    raisons.push(
      `${prospect.signals.length} éléments publics concordants, et non une annonce isolée.`,
    );
  }

  // Une disqualification, pas une pénalité. Un fournisseur d'ingrédients très
  // bien noté sur tous les autres critères resterait un concurrent : aucun
  // barème ne doit pouvoir le faire remonter. Même logique pour un éditeur de
  // logiciel, qui n'achètera jamais d'arôme.
  const achetable = prospect.kind === 'fabricant' || prospect.kind === 'marque';
  if (achetable) {
    score += 2;
  } else {
    reserves.push(
      'Ni fabricant ni marque : il n’achète probablement pas d’arômes.',
    );
  }

  if (prospect.market === 'europe') score += 2;
  else if (prospect.market === 'international') score += 1;
  else reserves.push('Hors des marchés couverts par votre périmètre.');

  if (prospect.size === 'grand') {
    score += 1;
    reserves.push(
      'Grand compte : vérifiez en interne qu’aucun collègue ne le suit déjà.',
    );
  } else if (prospect.size === 'startup') {
    reserves.push(
      'Petite structure : les volumes peuvent ne pas justifier un développement spécifique.',
    );
  }

  if (dejaClient(prospect, portefeuille)) {
    reserves.unshift('Déjà présent dans votre portefeuille.');
  }

  // Les deux cas qui ne se négocient pas, appliqués en dernier pour qu'aucun
  // point gagné ailleurs ne les contredise.
  if (!achetable || dejaClient(prospect, portefeuille)) score = -1;

  const pertinence: Pertinence =
    score >= 7 ? 'elevee' : score >= 5 ? 'moyenne' : 'faible';

  return { ...prospect, score, pertinence, raisons, reserves };
}

/** Les prospects à aller chercher, les plus solides d'abord. */
export function getProspects(maintenant: number = Date.now()) {
  const portefeuille = nomsDuPortefeuille();

  return donnees.prospects
    .map((prospect) => qualifier(prospect, maintenant, portefeuille))
    .filter((prospect) => prospect.score > 0)
    .sort((a, b) => b.score - a.score);
}

export function getProspect(
  id: string,
  maintenant: number = Date.now(),
): ProspectQualifie | null {
  return (
    getProspects(maintenant).find((prospect) => prospect.id === id) ?? null
  );
}

/**
 * Ce que la veille a vu et refusé de remonter.
 *
 * Affiché, et pas caché : c'est ce qui prouve qu'il y a un jugement derrière,
 * exactement comme les « sujets écartés faute de preuves » de l'analyse
 * interne.
 */
export function getEcartes(): Ecarte[] {
  const portefeuille = nomsDuPortefeuille();

  const refuses = donnees.prospects
    .map((prospect) => qualifier(prospect, Date.now(), portefeuille))
    .filter((prospect) => prospect.score <= 0)
    .map((prospect): Ecarte => ({
      company: prospect.company,
      reason: dejaClient(prospect, portefeuille)
        ? 'deja_client'
        : prospect.market === 'hors_zone'
          ? 'hors_zone'
          : 'technologie',
      detail: prospect.reserves[0] ?? 'Écarté après qualification.',
      source: prospect.signals[0]?.source ?? '',
      date: prospect.signals[0]?.date ?? null,
      url: prospect.signals[0]?.url ?? '',
    }));

  return [...donnees.ecartes, ...refuses];
}

export function getTendances(): Tendance[] {
  return donnees.tendances;
}

/** De quoi écrire la ligne de résumé de la vue. */
export function getVeilleStats(maintenant: number = Date.now()) {
  const retenus = getProspects(maintenant);
  const ecartes = getEcartes();

  return {
    retenus: retenus.length,
    ecartes: ecartes.length,
    sources: new Set(
      [
        ...donnees.prospects.flatMap((p) => p.signals.map((s) => s.source)),
        ...donnees.ecartes.map((e) => e.source),
        ...donnees.tendances.map((t) => t.source),
      ].filter(Boolean),
    ).size,
    signaux:
      donnees.prospects.reduce((total, p) => total + p.signals.length, 0) +
      donnees.ecartes.length +
      donnees.tendances.length,
  };
}
