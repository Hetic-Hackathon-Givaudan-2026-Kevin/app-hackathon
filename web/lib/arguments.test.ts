import { describe, expect, it } from 'vitest';
import { argumentsDeVente } from '@/lib/arguments';
import { besoinsAdjacents } from '@/lib/besoins';
import { getClientIds, getClientDetail } from '@/lib/crm';
import { getProspects } from '@/lib/prospects';

/**
 * Deux promesses faites au commercial, et elles se tiennent ou s'écroulent
 * ensemble : un argument sans preuve se retourne contre celui qui le porte,
 * et un besoin « probable » qui est déjà dans son CRM lui fait perdre
 * confiance dans tout le reste.
 */

const MAINTENANT = new Date('2026-12-02').getTime();

describe('les arguments de vente', () => {
  const prospects = getProspects(MAINTENANT);

  it('en donne plusieurs pour chaque prospect', () => {
    for (const prospect of prospects) {
      expect(argumentsDeVente(prospect).length).toBeGreaterThanOrEqual(2);
    }
  });

  it('chaque argument porte une preuve, jamais un superlatif seul', () => {
    for (const prospect of prospects) {
      for (const argument of argumentsDeVente(prospect)) {
        expect(argument.preuve.nature).toBeTruthy();
        if (
          argument.preuve.nature === 'leur_annonce' ||
          argument.preuve.nature === 'marche'
        ) {
          expect(argument.preuve.url).toMatch(/^https?:\/\//);
          expect(argument.preuve.source.length).toBeGreaterThan(0);
        }
      }
    }
  });

  it('chaque argument nomme l’objection qu’il désamorce', () => {
    for (const prospect of prospects) {
      for (const argument of argumentsDeVente(prospect)) {
        expect(argument.objection).toMatch(/«.*»/);
      }
    }
  });

  it('reste prononçable : une phrase courte, sans jargon de liste', () => {
    for (const prospect of prospects) {
      for (const argument of argumentsDeVente(prospect)) {
        expect(argument.titre.length).toBeLessThan(110);
        expect(argument.titre).not.toContain('•');
        expect(argument.titre).toMatch(/[.!?]$/);
      }
    }
  });

  it('commence par ce que le prospect a annoncé lui-même', () => {
    // C'est l'argument qu'on ne peut pas balayer : ils l'ont écrit.
    const avecAnnonce = prospects.filter(
      (prospect) =>
        argumentsDeVente(prospect)[0]?.preuve.nature === 'leur_annonce',
    );
    expect(avecAnnonce.length).toBeGreaterThan(0);
  });

  it('ne nomme jamais un client du portefeuille dans un argument', () => {
    // On peut dire « un acteur comparable », pas citer un nom : nommer un
    // client à un prospect sans son accord ne se fait pas.
    const noms = getClientIds()
      .map((id) => getClientDetail(id)?.client.name)
      .filter((nom): nom is string => Boolean(nom));

    for (const prospect of prospects) {
      const texte = argumentsDeVente(prospect)
        .map((argument) => `${argument.titre} ${argument.detail}`)
        .join(' ');
      for (const nom of noms) expect(texte).not.toContain(nom);
    }
  });
});

describe('les besoins adjacents', () => {
  it('ne propose jamais un sujet que le client travaille déjà', () => {
    for (const clientId of getClientIds()) {
      const client = getClientDetail(clientId);
      const dejaLa = new Set(
        client?.opportunities.map((opportunite) => opportunite.category) ?? [],
      );
      for (const besoin of besoinsAdjacents(clientId)) {
        expect(dejaLa.has(besoin.categorie)).toBe(false);
      }
    }
  });

  it('relie chaque besoin à l’opportunité d’où il découle', () => {
    for (const clientId of getClientIds()) {
      for (const besoin of besoinsAdjacents(clientId)) {
        expect(besoin.depuis.opportunityId).toBeTruthy();
        expect(besoin.parceQue.length).toBeGreaterThan(40);
      }
    }
  });

  it('donne une question à poser, pas seulement un constat', () => {
    for (const clientId of getClientIds()) {
      for (const besoin of besoinsAdjacents(clientId)) {
        expect(besoin.question).toMatch(/\?$/);
      }
    }
  });

  it('ne propose jamais deux fois le même sujet', () => {
    for (const clientId of getClientIds()) {
      const categories = besoinsAdjacents(clientId).map(
        (besoin) => besoin.categorie,
      );
      expect(new Set(categories).size).toBe(categories.length);
    }
  });

  it('trouve au moins un besoin chez plusieurs clients du portefeuille', () => {
    const avec = getClientIds().filter(
      (clientId) => besoinsAdjacents(clientId).length > 0,
    );
    expect(avec.length).toBeGreaterThan(3);
  });

  it('n’invente rien pour un client inconnu', () => {
    expect(besoinsAdjacents('client-inexistant')).toEqual([]);
  });
});
