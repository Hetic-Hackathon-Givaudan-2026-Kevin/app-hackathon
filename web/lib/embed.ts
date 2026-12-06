import { getCopilotContext, getCopilotIds } from '@/lib/copilot';
import { formatDate, getClientIds, getOpportunityDetail } from '@/lib/crm';
import { countByOrigin, getDeclassedCount, getPistes } from '@/lib/pistes';
import type { Origin, Pertinence, Solidity } from '@/lib/pistes';
import type { RailItem } from '@/components/embed/EmbedRail';
import type { AnalysisCounts } from '@/components/embed/Analysis';

/**
 * Ce que le serveur prépare pour le volet.
 *
 * Les listes sont pilotées côté navigateur — un statut de piste est un état
 * de session, pas une donnée du dépôt — mais les données elles-mêmes sont
 * composées ici, une fois, et passées en propriétés. Les composants clients
 * n'ont donc jamais à recalculer un modèle métier pour l'afficher.
 */

/** Une piste réduite à ce qu'une liste doit en montrer (§6.2). */
export interface PisteSummary {
  id: string;
  title: string;
  description: string;
  pertinence: Pertinence;
  solidity: Solidity;
  sectors: string[];
  clients: number;
  /** Clients pour lesquels une préparation peut être produite. */
  preparable: number;
  origins: Record<Origin, number>;
  signals: number;
  updatedAt: string | null;
}

export function pisteSummaries(): PisteSummary[] {
  return getPistes().map((piste) => ({
    id: piste.id,
    title: piste.title,
    description: piste.description,
    pertinence: piste.pertinence,
    solidity: piste.solidity,
    sectors: piste.sectors,
    clients: piste.clients.length,
    preparable: piste.clients.filter((client) => client.hasPreparation).length,
    origins: countByOrigin(piste.evidence),
    signals: piste.evidence.length,
    updatedAt: piste.updatedAt ? formatDate(piste.updatedAt) : null,
  }));
}

/**
 * Les préparations commerciales disponibles, indexées par opportunité.
 *
 * Un seul endroit construit cette liste : la colonne de gauche l'utilise pour
 * la vue « Mes préparations », la fiche de piste pour la sélection des
 * clients. Deux lectures, jamais deux vérités.
 */
export function railItems(): RailItem[] {
  return getCopilotIds().flatMap((id) => {
    const context = getCopilotContext(id);
    if (!context) return [];

    const detail = getOpportunityDetail(id);

    return [
      {
        id,
        client: context.client.name,
        sector: context.client.sector,
        title: context.opportunity.title,
        questions: context.questions.length,
        signals: detail?.signals.length ?? 0,
        priority: detail?.opportunity.priority ?? null,
        meeting: context.plannedMeeting?.date ?? null,
      },
    ];
  });
}

/**
 * Les opportunités préparables de chaque piste.
 *
 * C'est le lien entre les deux vues : une piste prise en charge produit des
 * préparations, et il faut savoir lesquelles lui appartiennent.
 */
export function preparationsByPiste(): Record<string, string[]> {
  const map: Record<string, string[]> = {};
  for (const piste of getPistes()) {
    map[piste.id] = piste.clients
      .filter((client) => client.hasPreparation)
      .map((client) => client.opportunityId);
  }
  return map;
}

/**
 * Les nombres affichés pendant l'analyse. Ils sont comptés dans les données
 * réelles : l'animation donne à voir un traitement, elle n'invente pas ses
 * chiffres.
 */
export function analysisCounts(): AnalysisCounts {
  const pistes = getPistes();
  const comptes = new Set<string>();
  const origins: Record<Origin, number> = {
    historique: 0,
    commercial: 0,
    technique: 0,
    marche: 0,
  };

  for (const piste of pistes) {
    for (const client of piste.clients) comptes.add(client.clientId);
    for (const item of piste.evidence) origins[item.origin] += 1;
  }

  const signaux =
    origins.historique +
    origins.commercial +
    origins.technique +
    origins.marche;

  return {
    // Les comptes *lus* sont tout le portefeuille autorisé ; ceux que les
    // pistes retenues concernent sont forcément moins nombreux.
    comptes: getClientIds().length,
    comptesConcernes: comptes.size,
    historique: origins.historique + origins.commercial,
    technique: origins.technique,
    marche: origins.marche,
    signaux,
    pistes: pistes.length,
    declassees: getDeclassedCount(),
  };
}

export interface PortfolioSummary {
  pistes: number;
  declassees: number;
  signaux: number;
  comptes: number;
  origins: Record<Origin, number>;
  top: { id: string; title: string; clients: number }[];
}

/**
 * Ce que GOR a trouvé, en une vue — affiché à droite quand le volet est
 * agrandi et qu'aucune piste n'est encore ouverte. L'espace est là ; autant
 * qu'il dise d'où viennent les signaux plutôt que de rester vide.
 */
export function portfolioSummary(): PortfolioSummary {
  const counts = analysisCounts();
  const pistes = getPistes();
  const origins: Record<Origin, number> = {
    historique: 0,
    commercial: 0,
    technique: 0,
    marche: 0,
  };
  for (const piste of pistes) {
    for (const item of piste.evidence) origins[item.origin] += 1;
  }

  return {
    pistes: counts.pistes,
    declassees: counts.declassees,
    signaux: counts.signaux,
    comptes: counts.comptesConcernes,
    origins,
    top: pistes.slice(0, 3).map((piste) => ({
      id: piste.id,
      title: piste.title,
      clients: piste.clients.length,
    })),
  };
}

/** Tout ce dont une vue de liste a besoin, composé en une fois. */
export function viewData() {
  return {
    summaries: pisteSummaries(),
    preparations: railItems(),
    byPiste: preparationsByPiste(),
  };
}
