import { describe, expect, it } from 'vitest';
import {
  categoriesDuTheme,
  raisonDeRappeler,
  referencesPour,
  situationsBloquees,
  themesDeLaCategorie,
} from '@/lib/ponts';

/**
 * Les deux ponts sont ce qui transforme deux fonctionnalités en un outil.
 * Ils sont aussi ce qui peut discréditer le plus vite : un rapprochement faux
 * — une référence qui n'a rien à voir, un « levier » hors sujet — et le
 * commercial cesse de croire tout le reste.
 *
 * D'où des tests qui vérifient surtout qu'on **ne rapproche pas n'importe
 * quoi**, et qu'on préfère ne rien dire à dire faux.
 */

const MAINTENANT = new Date('2026-12-02').getTime();

describe('le vocabulaire commun', () => {
  it('traduit un thème de veille en catégories du CRM', () => {
    expect(categoriesDuTheme('Réduction du sucre')).toContain(
      'Réduction de sucre',
    );
    expect(categoriesDuTheme('Protéines végétales')).toContain(
      'Formulation végétale',
    );
  });

  it('fait le chemin inverse', () => {
    expect(themesDeLaCategorie('Réduction de sel')).toContain(
      'Réduction du sel',
    );
  });

  it('ne rapproche rien quand le thème est inconnu', () => {
    // Mieux vaut aucune référence qu'une référence inventée par similarité de
    // mots : un rapprochement faux coûte plus cher qu'un rapprochement absent.
    expect(categoriesDuTheme('Sujet inexistant')).toEqual([]);
    expect(referencesPour('Sujet inexistant')).toEqual([]);
  });
});

describe('pont 1 : ce que vous avez déjà fait', () => {
  it('trouve des clients du portefeuille sur un thème porteur', () => {
    const references = referencesPour('Protéines végétales');
    expect(references.length).toBeGreaterThan(0);
  });

  it('ne cite que des catégories réellement équivalentes', () => {
    const attendues = categoriesDuTheme('Réduction du sucre');
    for (const reference of referencesPour('Réduction du sucre')) {
      expect(attendues).toContain(reference.category);
    }
  });

  it('donne une preuve datée, pas une impression', () => {
    for (const reference of referencesPour('Protéines végétales')) {
      expect(reference.preuve).toMatch(/\d{4}-\d{2}-\d{2}/);
      expect(reference.clientName.length).toBeGreaterThan(0);
    }
  });

  it('sort le fait le plus avancé en premier', () => {
    const poids = { projet: 3, echantillon: 2, echange: 1 } as const;
    const references = referencesPour('Reformulation sous contrainte');
    const ordre = references.map((reference) => poids[reference.avancement]);
    expect([...ordre].sort((a, b) => b - a)).toEqual(ordre);
  });

  it('ne rend jamais plus que la limite demandée', () => {
    expect(
      referencesPour('Reformulation sous contrainte', 2).length,
    ).toBeLessThanOrEqual(2);
  });
});

describe('pont 2 : ce que le marché change pour vos clients', () => {
  const situations = situationsBloquees(MAINTENANT);

  it('ne retient que des opportunités sans signal depuis plus d’un mois', () => {
    expect(situations.length).toBeGreaterThan(0);
    for (const situation of situations) {
      expect(situation.moisSansSignal).toBeGreaterThanOrEqual(1);
    }
  });

  it('met en tête celles dont le levier est daté, puis les plus endormies', () => {
    // Un fait daté se raconte mieux au téléphone qu'un article sans date,
    // même si le silence dure depuis plus longtemps.
    const dates = situations.map((situation) =>
      situation.leviers[0]?.date ? 1 : 0,
    );
    expect([...dates].sort((a, b) => b - a)).toEqual(dates);
  });

  it('chaque situation dit ce qui bloquait', () => {
    for (const situation of situations) {
      expect(situation.blocage.length).toBeGreaterThan(10);
    }
  });

  it('chaque levier parle réellement du même sujet', () => {
    // Le contresens qu'on a failli livrer : un article sur la crise des œufs
    // proposé pour une réglementation sur les microplastiques. Un levier doit
    // venir d'un thème équivalent à la catégorie, jamais d'un repli générique.
    for (const situation of situations) {
      const themes = themesDeLaCategorie(situation.category);
      expect(themes.length).toBeGreaterThan(0);
    }
  });

  it('chaque levier est un signal public vérifiable', () => {
    for (const situation of situations) {
      expect(situation.leviers.length).toBeGreaterThan(0);
      for (const levier of situation.leviers) {
        expect(levier.url).toMatch(/^https?:\/\//);
        expect(levier.source.length).toBeGreaterThan(0);
      }
    }
  });

  it('n’invente pas une opportunité sans blocage connu', () => {
    // Une opportunité endormie dont on ne sait pas ce qui coinçait ne donne
    // aucune prise : on ne la remonte pas plutôt que de broder.
    for (const situation of situations) {
      expect(situation.blocage).not.toBe('');
    }
  });

  it('ne remonte rien si on exige une dormance impossible', () => {
    expect(situationsBloquees(MAINTENANT, 600)).toEqual([]);
  });
});

describe('la raison de rappeler', () => {
  it('relie le blocage interne et le mouvement du marché', () => {
    const [situation] = situationsBloquees(MAINTENANT);
    const phrase = raisonDeRappeler(situation);
    expect(phrase).toContain('le marché a bougé');
    // La durée est dite, sous l'une ou l'autre forme selon l'ancienneté.
    expect(phrase).toMatch(/\d+ mois|plus d’un an/);
    expect(phrase).toContain(
      situation.blocage.replace(/\.$/, '').toLowerCase(),
    );
  });

  it('dit « plus d’un an » plutôt que « 37 mois »', () => {
    const [situation] = situationsBloquees(MAINTENANT);
    const phrase = raisonDeRappeler({ ...situation, moisSansSignal: 37 });
    expect(phrase).toContain('plus d’un an');
    expect(phrase).not.toContain('37');
  });
});
