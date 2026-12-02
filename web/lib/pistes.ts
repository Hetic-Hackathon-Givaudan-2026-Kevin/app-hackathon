import { getOpportunityDetail, getOpportunityIds } from '@/lib/crm';
import { getCopilotIds } from '@/lib/copilot';
import type { Signal } from '@/lib/crm';

/**
 * Le modèle de « piste », tel que le décrit le cahier des charges V2.
 *
 * Une piste n'est pas une opportunité. C'est **un sujet qui peut concerner
 * plusieurs clients du portefeuille** (§6.2 : « le nombre de clients
 * concernés »). Dans nos données, ce sujet est la catégorie : plusieurs
 * clients poussent une réduction de sucre, plusieurs se heurtent à la même
 * échéance réglementaire. GOR détecte le sujet, puis dit qui il concerne.
 *
 * Tout ici est dérivé des fichiers de données. Aucun chiffre n'est inventé,
 * et les deux notions que le document demande de ne pas confondre (§7.3)
 * restent séparées :
 *
 * - **pertinence** — à quel point le sujet mérite l'attention du commercial ;
 * - **solidité** — à quel point les informations disponibles la soutiennent.
 */

export type Pertinence = 'elevee' | 'moyenne' | 'faible';
export type Solidity = 'solide' | 'partielle' | 'faible';

/** Les quatre familles d'origine de la §7.2, section 2. */
export type Origin = 'historique' | 'commercial' | 'technique' | 'marche';

export const ORIGIN_LABEL: Record<Origin, string> = {
  historique: 'Historique client',
  commercial: 'Informations commerciales',
  technique: 'Informations techniques',
  marche: 'Informations marché',
};

/** Le système d'origine, celui que le commercial peut aller rouvrir. */
export const ORIGIN_SYSTEM: Record<Origin, string> = {
  historique: 'Pegasus',
  commercial: 'Salesforce',
  technique: 'Atlas',
  marche: 'Veille marché',
};

const ORIGIN_OF: Record<string, Origin> = {
  historique: 'historique',
  compte_rendu: 'commercial',
  demande_client: 'commercial',
  projet: 'technique',
  veille_marche: 'marche',
};

export const PERTINENCE_LABEL: Record<Pertinence, string> = {
  elevee: 'Élevée',
  moyenne: 'Moyenne',
  faible: 'Faible',
};

export const SOLIDITY_LABEL: Record<Solidity, string> = {
  solide: 'Preuves solides',
  partielle: 'Preuves partielles',
  faible: 'Preuves faibles',
};

export interface PisteClient {
  clientId: string;
  opportunityId: string;
  name: string;
  sector: string;
  pertinence: Pertinence;
  /** La raison de la correspondance (§9.2), en une phrase. */
  justification: string;
  /** Une préparation commerciale peut être produite pour ce client. */
  hasPreparation: boolean;
  /** §9.2 : signaler quand les informations sont insuffisantes. */
  thin: boolean;
}

export interface PisteEvidence {
  origin: Origin;
  signal: Signal;
  clientName: string;
}

export interface Piste {
  id: string;
  title: string;
  category: string;
  description: string;
  sectors: string[];
  pertinence: Pertinence;
  solidity: Solidity;
  /** AAAA-MM-JJ, le signal le plus ancien du sujet. */
  detectedAt: string | null;
  /** AAAA-MM-JJ, le plus récent. */
  updatedAt: string | null;
  clients: PisteClient[];
  evidence: PisteEvidence[];
  toVerify: string[];
  /** La démarche exploratoire envisageable (§7.2, section 4). */
  approach: string;
}

const RANK: Record<Pertinence, number> = { elevee: 3, moyenne: 2, faible: 1 };

const slug = (value: string) =>
  value
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

/**
 * La pertinence d'un client pour un sujet : d'abord la priorité posée sur
 * l'opportunité, relevée d'un cran quand le potentiel estimé est élevé.
 */
function clientPertinence(
  priority: string,
  potential: string | null,
): Pertinence {
  if (priority === 'haute') return 'elevee';
  if (priority === 'moyenne')
    return potential === 'elevee' ? 'elevee' : 'moyenne';
  return 'faible';
}

/**
 * La solidité se mesure à la part de signaux qui sont des **faits** — pas des
 * hypothèses, pas des éléments à confirmer. Le document interdit d'afficher
 * un score précis sur un modèle non calibré (§7.3) : on affiche donc une
 * appréciation, et le détail des preuves juste en dessous.
 */
function solidityOf(signals: Signal[]): Solidity {
  if (signals.length === 0) return 'faible';
  const facts = signals.filter((s) => s.evidence_type === 'fait').length;
  const share = facts / signals.length;
  if (share >= 0.5 && signals.length >= 3) return 'solide';
  if (share >= 0.25) return 'partielle';
  return 'faible';
}

let cache: Piste[] | null = null;
let declassed = 0;

/**
 * Le seuil d'éligibilité (§7.4, §11.2 étape 13).
 *
 * « Si les preuves sont trop faibles, la piste doit être déclassée ou ne pas
 * être notifiée. » Un signal unique sur un compte unique est exactement ce
 * cas : une correspondance, pas une piste. GOR les garde de côté et dit
 * combien il en a écartées — ce qu'il ne remonte pas vaut autant que ce qu'il
 * remonte.
 */
const MIN_SIGNALS = 2;

/** Toutes les pistes, classées comme le demande la §6.3. */
export function getPistes(): Piste[] {
  if (cache) return cache;

  const prepared = new Set(getCopilotIds());
  const groups = new Map<string, Piste>();

  for (const id of getOpportunityIds()) {
    const detail = getOpportunityDetail(id);
    if (!detail) continue;

    const { opportunity, client, signals, justification } = detail;
    const key = slug(opportunity.category);

    let piste = groups.get(key);
    if (!piste) {
      piste = {
        id: key,
        title: opportunity.category,
        category: opportunity.category,
        description: '',
        sectors: [],
        pertinence: 'faible',
        solidity: 'faible',
        detectedAt: null,
        updatedAt: null,
        clients: [],
        evidence: [],
        toVerify: [],
        approach: opportunity.next_action,
      };
      groups.set(key, piste);
    }

    const pertinence = clientPertinence(
      opportunity.priority,
      opportunity.estimated_potential,
    );

    piste.clients.push({
      clientId: client.id,
      opportunityId: opportunity.id,
      name: client.name,
      sector: client.sector,
      pertinence,
      // La « raison de la correspondance » (§9.2) doit être lisible par le
      // commercial : la description de l'opportunité l'est, le raisonnement
      // brut du moteur ne l'est pas.
      justification: opportunity.description,
      hasPreparation: prepared.has(opportunity.id),
      // Une correspondance sans aucun fait observé reste une correspondance
      // sectorielle : le document demande de le dire plutôt que de la vendre.
      thin: !signals.some((signal) => signal.evidence_type === 'fait'),
    });

    if (!piste.sectors.includes(client.sector))
      piste.sectors.push(client.sector);

    for (const signal of signals) {
      piste.evidence.push({
        origin: ORIGIN_OF[signal.source_type] ?? 'commercial',
        signal,
        clientName: client.name,
      });
    }

    for (const item of justification?.to_verify ?? []) {
      if (!piste.toVerify.includes(item)) piste.toVerify.push(item);
    }

    // La démarche affichée est celle de l'opportunité la plus pertinente.
    if (RANK[pertinence] > RANK[piste.pertinence]) {
      piste.pertinence = pertinence;
      piste.approach = opportunity.next_action;
      piste.description = opportunity.description;
    }
  }

  const pistes = [...groups.values()].map((piste) => {
    const dates = piste.evidence.map((item) => item.signal.source_date).sort();
    piste.detectedAt = dates[0] ?? null;
    piste.updatedAt = dates[dates.length - 1] ?? null;
    piste.solidity = solidityOf(piste.evidence.map((item) => item.signal));
    piste.evidence.sort((a, b) =>
      b.signal.source_date.localeCompare(a.signal.source_date),
    );
    piste.clients.sort((a, b) => RANK[b.pertinence] - RANK[a.pertinence]);

    // La description reste **ce qu'on observe**, et rien d'autre. Le nombre de
    // clients concernés était auparavant recollé à la fin sous la forme
    // « Signaux convergents sur 3 comptes » : une phrase qui décrit le calcul
    // au lieu de dire ce qu'il implique, et qui parle de « comptes » quand le
    // commercial parle de clients. L'interface la compose maintenant
    // elle-même, avec `convergence()`.
    return piste;
  });

  // §6.3 : intérêt potentiel, puis niveau de preuve, puis actualité. Une
  // tendance externe populaire ne suffit pas à passer devant.
  const SOLID: Record<Solidity, number> = {
    solide: 3,
    partielle: 2,
    faible: 1,
  };
  pistes.sort(
    (a, b) =>
      RANK[b.pertinence] - RANK[a.pertinence] ||
      SOLID[b.solidity] - SOLID[a.solidity] ||
      b.clients.length - a.clients.length ||
      (b.updatedAt ?? '').localeCompare(a.updatedAt ?? ''),
  );

  const eligible = pistes.filter(
    (piste) => piste.evidence.length >= MIN_SIGNALS,
  );
  declassed = pistes.length - eligible.length;

  cache = eligible;
  return eligible;
}

/** Combien de sujets n'ont pas passé le seuil de preuve. */
export function getDeclassedCount(): number {
  getPistes();
  return declassed;
}

export function getPiste(id: string): Piste | null {
  return getPistes().find((piste) => piste.id === id) ?? null;
}

export function getPisteIds(): string[] {
  return getPistes().map((piste) => piste.id);
}

/** La piste qui porte une opportunité donnée — pour remonter d'une préparation. */
export function getPisteOfOpportunity(opportunityId: string): Piste | null {
  return (
    getPistes().find((piste) =>
      piste.clients.some((client) => client.opportunityId === opportunityId),
    ) ?? null
  );
}

/** Le nombre de signaux par origine, pour l'animation et les en-têtes. */
export function countByOrigin(
  evidence: PisteEvidence[],
): Record<Origin, number> {
  const counts: Record<Origin, number> = {
    historique: 0,
    commercial: 0,
    technique: 0,
    marche: 0,
  };
  for (const item of evidence) counts[item.origin] += 1;
  return counts;
}
