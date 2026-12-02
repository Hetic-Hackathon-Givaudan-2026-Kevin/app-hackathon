import { describe, expect, it } from 'vitest';
import {
  getDeclassedCount,
  getPiste,
  getPisteIds,
  getPisteOfOpportunity,
  getPistes,
} from '@/lib/pistes';

/**
 * Le modèle de piste est le seul endroit du projet où une règle du cahier des
 * charges devient du calcul. Ce sont ces règles qu'on vérifie ici, pas
 * l'affichage : le seuil d'éligibilité, la séparation entre pertinence et
 * solidité, le classement, et le fait qu'une piste rassemble plusieurs
 * clients.
 *
 * Les données sont celles du dépôt. Les tests sont donc écrits en termes de
 * propriétés — « aucune piste sous le seuil », « le classement est
 * décroissant » — et non en nombres figés, pour qu'un import de nouvelles
 * fiches ne les casse pas sans raison.
 */

const pistes = getPistes();

describe('éligibilité (§7.4)', () => {
  it('ne retient aucune piste sous le seuil de deux signaux', () => {
    expect(pistes.length).toBeGreaterThan(0);
    for (const piste of pistes) {
      expect(piste.evidence.length).toBeGreaterThanOrEqual(2);
    }
  });

  it('compte les sujets déclassés plutôt que de les taire', () => {
    expect(getDeclassedCount()).toBeGreaterThan(0);
  });
});

describe('une piste rassemble plusieurs clients (§6.2)', () => {
  it('ne liste jamais deux fois le même client', () => {
    for (const piste of pistes) {
      const ids = piste.clients.map((client) => client.clientId);
      expect(new Set(ids).size).toBe(ids.length);
    }
  });

  it('retrouve la piste qui porte une opportunité', () => {
    const { opportunityId } = pistes[0].clients[0];
    expect(getPisteOfOpportunity(opportunityId)?.id).toBe(pistes[0].id);
  });

  it('ne connaît pas une opportunité inexistante', () => {
    expect(getPisteOfOpportunity('opp-inexistante')).toBeNull();
  });
});

describe('pertinence et solidité restent séparées (§7.3)', () => {
  it('la pertinence d’une piste est celle de son meilleur client', () => {
    const rang = { elevee: 3, moyenne: 2, faible: 1 } as const;
    for (const piste of pistes) {
      const best = Math.max(
        ...piste.clients.map((client) => rang[client.pertinence]),
      );
      expect(rang[piste.pertinence]).toBe(best);
    }
  });

  it('la solidité se déduit de la part de faits, pas de la pertinence', () => {
    for (const piste of pistes) {
      const faits = piste.evidence.filter(
        (item) => item.signal.evidence_type === 'fait',
      ).length;
      const part = faits / piste.evidence.length;

      if (piste.solidity === 'solide') {
        expect(part).toBeGreaterThanOrEqual(0.5);
        expect(piste.evidence.length).toBeGreaterThanOrEqual(3);
      }
      if (piste.solidity === 'faible') expect(part).toBeLessThan(0.25);
    }
  });

  it('signale les clients sans aucun fait observé', () => {
    for (const piste of pistes) {
      for (const client of piste.clients) {
        expect(typeof client.thin).toBe('boolean');
      }
    }
  });
});

describe('classement (§6.3)', () => {
  it('va de la pertinence la plus forte à la plus faible', () => {
    const rang = { elevee: 3, moyenne: 2, faible: 1 } as const;
    const suite = pistes.map((piste) => rang[piste.pertinence]);
    expect(suite).toEqual([...suite].sort((a, b) => b - a));
  });

  it('date chaque piste par ses signaux, du plus ancien au plus récent', () => {
    for (const piste of pistes) {
      expect(piste.detectedAt).not.toBeNull();
      expect(piste.updatedAt).not.toBeNull();
      expect(piste.detectedAt! <= piste.updatedAt!).toBe(true);
    }
  });
});

describe('accès par identifiant', () => {
  it('retrouve chaque piste par son identifiant', () => {
    for (const id of getPisteIds()) {
      expect(getPiste(id)?.id).toBe(id);
    }
  });

  it('renvoie null pour un identifiant inconnu', () => {
    expect(getPiste('piste-qui-n-existe-pas')).toBeNull();
  });
});
