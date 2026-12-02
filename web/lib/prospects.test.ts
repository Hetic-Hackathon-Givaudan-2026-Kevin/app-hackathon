import { describe, expect, it } from 'vitest';
import {
  getEcartes,
  getProspects,
  getTendances,
  getVeilleStats,
  qualifier,
} from '@/lib/prospects';
import type { Prospect } from '@/lib/prospects';
import { questionsDApproche } from '@/lib/approche';

/**
 * La veille externe est la partie la plus facile à discréditer : un prospect
 * sans preuve, un concurrent présenté comme un client potentiel, ou un compte
 * déjà suivi par un collègue, et le commercial n'ouvre plus l'onglet.
 *
 * Ces tests tiennent les trois promesses : tout signal est vérifiable, les
 * fournisseurs d'ingrédients sont écartés, et le portefeuille existant est
 * dédoublonné.
 */

const MAINTENANT = new Date('2026-12-02').getTime();

const BASE: Prospect = {
  id: 'pro-test',
  company: 'Essai',
  country: 'France',
  category: 'Boissons',
  theme: 'Réduction du sucre',
  kind: 'marque',
  size: 'moyen',
  market: 'europe',
  signals: [
    {
      what: 'Annonce une gamme à teneur réduite en sucre.',
      source: 'Presse',
      date: '2026-11-01',
      url: 'https://exemple.test/a',
    },
  ],
  fit: 'Modulation du goût.',
  entry: 'Entrer par le goût.',
};

describe('chaque signal doit être vérifiable', () => {
  it('tous les prospects portent une source et un lien qui s’ouvre', () => {
    for (const prospect of getProspects(MAINTENANT)) {
      expect(prospect.signals.length).toBeGreaterThan(0);
      for (const signal of prospect.signals) {
        expect(signal.url).toMatch(/^https?:\/\//);
        expect(signal.source.length).toBeGreaterThan(0);
        expect(signal.what.length).toBeGreaterThan(20);
      }
    }
  });

  it('les tendances et les écartés aussi', () => {
    for (const entree of [...getTendances(), ...getEcartes()]) {
      if (entree.url) expect(entree.url).toMatch(/^https?:\/\//);
    }
  });

  it('ne parle jamais d’une personne nommée dans un signal', () => {
    // La promesse faite à Givaudan : uniquement de l'information d'entreprise,
    // ce qui rend leur filtre RGPD trivial à appliquer.
    const interdits =
      /\b(M\.|Mme|CEO de|directeur de|a déclaré sur LinkedIn)\b/;
    for (const prospect of getProspects(MAINTENANT)) {
      for (const signal of prospect.signals) {
        expect(signal.what).not.toMatch(interdits);
      }
    }
  });
});

describe('le jugement', () => {
  it('retient une marque européenne sur un thème porteur avec un signal frais', () => {
    const juge = qualifier(BASE, MAINTENANT, []);
    expect(juge.pertinence).not.toBe('faible');
    expect(juge.raisons.length).toBeGreaterThan(1);
  });

  it('écarte un fournisseur d’ingrédients, même sur le bon thème', () => {
    const juge = qualifier({ ...BASE, kind: 'fournisseur' }, MAINTENANT, []);
    expect(juge.score).toBeLessThanOrEqual(0);
    expect(juge.reserves.join(' ')).toContain('n’achète probablement pas');
  });

  it('écarte un éditeur de logiciel', () => {
    const juge = qualifier({ ...BASE, kind: 'technologie' }, MAINTENANT, []);
    expect(juge.score).toBeLessThanOrEqual(0);
  });

  it('dédoublonne contre le portefeuille, par le nom comme par le groupe', () => {
    const parNom = qualifier(BASE, MAINTENANT, ['essai']);
    expect(parNom.score).toBeLessThanOrEqual(0);
    expect(parNom.reserves[0]).toContain('portefeuille');

    const parGroupe = qualifier(
      { ...BASE, company: 'Filiale', group: 'Essai' },
      MAINTENANT,
      ['essai'],
    );
    expect(parGroupe.score).toBeLessThanOrEqual(0);
  });

  it('prévient quand un signal est vieux au lieu de le cacher', () => {
    const juge = qualifier(
      {
        ...BASE,
        signals: [{ ...BASE.signals[0], date: '2024-01-01' }],
      },
      MAINTENANT,
      [],
    );
    expect(juge.reserves.join(' ')).toContain('toujours d’actualité');
  });

  it('prévient quand aucun signal n’est daté plutôt que d’inventer une date', () => {
    const juge = qualifier(
      { ...BASE, signals: [{ ...BASE.signals[0], date: null }] },
      MAINTENANT,
      [],
    );
    expect(juge.reserves.join(' ')).toContain('Aucun signal daté');
  });

  it('demande de vérifier la couverture interne sur un grand compte', () => {
    const juge = qualifier({ ...BASE, size: 'grand' }, MAINTENANT, []);
    expect(juge.reserves.join(' ')).toContain('aucun collègue');
  });

  it('classe les prospects du plus solide au moins solide', () => {
    const scores = getProspects(MAINTENANT).map((p) => p.score);
    expect([...scores].sort((a, b) => b - a)).toEqual(scores);
  });
});

describe('ce qui est écarté reste montré', () => {
  it('écarte les fournisseurs d’ingrédients du jeu de données réel', () => {
    const fournisseurs = getEcartes().filter(
      (entree) => entree.reason === 'fournisseur',
    );
    expect(fournisseurs.length).toBeGreaterThan(3);
    for (const entree of fournisseurs) {
      expect(entree.detail.length).toBeGreaterThan(20);
    }
  });

  it('ne laisse aucun fournisseur dans les prospects retenus', () => {
    for (const prospect of getProspects(MAINTENANT)) {
      expect(prospect.kind === 'fabricant' || prospect.kind === 'marque').toBe(
        true,
      );
    }
  });
});

describe('les questions de premier contact', () => {
  it('en donne trois, chacune avec son pourquoi et ce qu’il faut rapporter', () => {
    const questions = questionsDApproche(BASE);
    expect(questions).toHaveLength(3);
    for (const question of questions) {
      expect(question.question).toMatch(/\?$/);
      expect(question.why.length).toBeGreaterThan(30);
      expect(question.cherche.length).toBeGreaterThan(20);
    }
  });

  it('cite l’entreprise dans la question qui valide le signal', () => {
    expect(questionsDApproche(BASE)[0].question).toContain('Essai');
  });

  it('cherche toujours qui décide, et toujours une suite', () => {
    const toutes = questionsDApproche(BASE)
      .map((question) => question.question)
      .join(' ');
    expect(toutes).toContain('valide le choix');
    expect(toutes).toContain('concluant');
  });

  it('tient sur un thème inconnu plutôt que de rendre une phrase vide', () => {
    const questions = questionsDApproche({ ...BASE, theme: 'Autre chose' });
    expect(questions[0].question.length).toBeGreaterThan(30);
  });
});

describe('le résumé de la vue', () => {
  it('compte de vraies sources distinctes', () => {
    const stats = getVeilleStats(MAINTENANT);
    expect(stats.retenus).toBeGreaterThan(2);
    expect(stats.ecartes).toBeGreaterThan(3);
    expect(stats.sources).toBeGreaterThan(2);
    expect(stats.signaux).toBeGreaterThan(stats.retenus);
  });
});
