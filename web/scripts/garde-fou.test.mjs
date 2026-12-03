import { describe, expect, it } from 'vitest';
import { verifier } from './garde-fou.mjs';

/**
 * Ces tests sont le contrat passé avec Givaudan : une reformulation ne doit
 * rien ajouter. Chacun décrit une façon réelle dont un modèle dérape — on les
 * a tous vus arriver — et vérifie qu'on rejette plutôt que de publier.
 */

const ORIGINAL =
  'Le budget n’a pas été évoqué lors du rendez-vous du 05/11 ; sans lui, impossible de choisir.';

describe('ce qui passe', () => {
  it('accepte une vraie reformulation', () => {
    const resultat = verifier(
      ORIGINAL,
      'Le budget n’a pas été abordé au rendez-vous du 05/11. Sans ce chiffre, impossible de trancher entre une solution existante et un développement.',
    );
    expect(resultat.ok).toBe(true);
  });

  it('nettoie les guillemets et les blocs de code sans rejeter', () => {
    const resultat = verifier(
      ORIGINAL,
      '« Le budget reste inconnu à ce stade. »',
    );
    expect(resultat).toEqual({
      ok: true,
      texte: 'Le budget reste inconnu à ce stade.',
    });
  });

  it('laisse le modèle commencer une phrase par une majuscule', () => {
    // « Le client » en tête de phrase alors que l'original écrivait « le
    // client » : légitime, et ce n'est pas un nom propre inventé.
    const resultat = verifier(
      'le client n’a pas chiffré son objectif.',
      'Le client n’a pas chiffré son objectif de réduction.',
    );
    expect(resultat.ok).toBe(true);
  });

  it('autorise les seuls noms propres qui sont les nôtres', () => {
    const resultat = verifier(
      'La faisabilité reste à confirmer.',
      'La faisabilité reste à confirmer côté Givaudan.',
    );
    expect(resultat.ok).toBe(true);
  });
});

describe('ce qu’on rejette', () => {
  it('un chiffre que personne n’a donné', () => {
    const resultat = verifier(
      'Le client veut réduire le sel de sa gamme.',
      'Le client veut réduire le sel de 30 % sur sa gamme.',
    );
    expect(resultat.ok).toBe(false);
    expect(resultat.raison).toContain('chiffre inventé');
  });

  it('une date que personne n’a donnée', () => {
    const resultat = verifier(
      'Le calendrier n’est pas connu.',
      'Le calendrier n’est pas connu, un lancement est évoqué pour 2027.',
    );
    expect(resultat.ok).toBe(false);
    expect(resultat.raison).toContain('2027');
  });

  it('un marché que personne n’a cité', () => {
    const resultat = verifier(
      'Le client vise plusieurs pays de vente.',
      'Le client vise plusieurs pays de vente, dont l’Allemagne.',
    );
    expect(resultat.ok).toBe(false);
    expect(resultat.raison).toContain('nom propre inventé');
  });

  it('le bavardage avant la réponse', () => {
    const resultat = verifier(
      ORIGINAL,
      'Voici une version plus claire : le budget reste inconnu.',
    );
    expect(resultat.ok).toBe(false);
    expect(resultat.raison).toBe('préambule de modèle');
  });

  it('un paragraphe là où on attendait une phrase', () => {
    const resultat = verifier(
      'Le budget est inconnu.',
      'Le budget est inconnu. '.repeat(40),
    );
    expect(resultat.ok).toBe(false);
    expect(resultat.raison).toContain('trop long');
  });

  it('une phrase coupée en plein milieu', () => {
    const resultat = verifier(ORIGINAL, 'Le budget reste inconnu et');
    expect(resultat.ok).toBe(false);
    expect(resultat.raison).toBe('phrase non terminée');
  });

  it('du markdown', () => {
    const resultat = verifier(ORIGINAL, '**Le budget** reste inconnu.');
    expect(resultat.ok).toBe(false);
    expect(resultat.raison).toBe('mise en forme parasite');
  });

  it('une réponse vide', () => {
    expect(verifier(ORIGINAL, '').ok).toBe(false);
    expect(verifier(ORIGINAL, null).ok).toBe(false);
  });

  it('une copie de l’original, qui n’apporte rien', () => {
    const resultat = verifier(ORIGINAL, ORIGINAL);
    expect(resultat.ok).toBe(false);
    expect(resultat.raison).toBe('identique à l’original');
  });
});

describe('les sources', () => {
  it('rejette une attribution que l’original ne contenait pas', () => {
    const resultat = verifier(
      ORIGINAL,
      'Selon la presse spécialisée, le budget n’a pas été abordé au rendez-vous du 05/11.',
    );
    expect(resultat.ok).toBe(false);
    expect(resultat.raison).toMatch(/source inventée/);
  });

  it('rejette un lien ajouté', () => {
    const resultat = verifier(
      ORIGINAL,
      'Le budget n’a pas été abordé le 05/11, voir https://exemple.com/budget.',
    );
    expect(resultat.ok).toBe(false);
  });
});
