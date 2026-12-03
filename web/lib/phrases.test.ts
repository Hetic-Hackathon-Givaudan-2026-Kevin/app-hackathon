import { describe, expect, it } from 'vitest';
import {
  cherche,
  convergence,
  dateCourte,
  dateLongue,
  datesEnLettres,
  pointAVerifier,
  raisonnement,
} from '@/lib/phrases';

/**
 * Une phrase affichée à un commercial est un engagement : elle doit être la
 * même à chaque fois, et ne jamais ajouter ce que la donnée ne dit pas. D'où
 * ces tests, qui vérifient surtout les cas où une réécriture pourrait déraper.
 */

describe('dateLongue', () => {
  it('écrit le mois en lettres', () => {
    expect(dateLongue('2026-11-06')).toBe('6 novembre 2026');
  });

  it('ne décale pas la date d’un jour selon le fuseau', () => {
    expect(dateLongue('2026-01-01')).toBe('1 janvier 2026');
    expect(dateLongue('2026-12-31')).toBe('31 décembre 2026');
  });

  it('rend la valeur telle quelle plutôt qu’un « Invalid Date »', () => {
    expect(dateLongue('bientôt')).toBe('bientôt');
  });
});

describe('dateCourte', () => {
  it('laisse tomber l’année', () => {
    expect(dateCourte('2026-11-06')).toBe('6 novembre');
  });
});

describe('datesEnLettres', () => {
  it('réécrit une échéance citée dans une description', () => {
    expect(
      datesEnLettres(
        'Étiquetage obligatoire pour les nouveaux produits depuis le 31/07/2026.',
      ),
    ).toBe(
      'Étiquetage obligatoire pour les nouveaux produits depuis le 31 juillet 2026.',
    );
  });

  it('ne touche pas à un numéro de règlement européen', () => {
    const texte = 'Règlement (UE) 2023/1545 : étiquetage des allergènes.';
    expect(datesEnLettres(texte)).toBe(texte);
  });

  it('laisse un texte sans date exactement tel quel', () => {
    const texte = 'Le client veut réduire le sel de sa gamme.';
    expect(datesEnLettres(texte)).toBe(texte);
  });
});

describe('cherche', () => {
  it('traduit chacune des six valeurs du jeu de données', () => {
    for (const valeur of [
      'Objectifs du client',
      'Besoin réel',
      'Contraintes techniques',
      'Contraintes budgétaires',
      'Critères de décision',
      'Calendrier',
    ]) {
      const phrase = cherche(valeur);
      expect(phrase).not.toBe(valeur);
      expect(phrase.length).toBeGreaterThan(valeur.length);
    }
  });

  it('rend une valeur inconnue telle quelle, sans inventer', () => {
    expect(cherche('Autre chose')).toBe('Autre chose');
  });
});

describe('pointAVerifier', () => {
  it('transforme une faisabilité en consigne', () => {
    expect(pointAVerifier('Faisabilité de « Poudre protéinée végétale »')).toBe(
      'Vérifier avec les équipes techniques que « poudre protéinée végétale » est réalisable.',
    );
  });

  it('dit pourquoi un potentiel non renseigné est un point à vérifier', () => {
    const phrase = pointAVerifier(
      'Potentiel de « Amélioration de la texture d’un produit » (non renseigné)',
    );
    expect(phrase).toContain('Estimer avec le client');
    expect(phrase).toContain('le CRM ne le chiffre pas');
  });

  it('laisse intact ce qui ne suit aucun des deux motifs', () => {
    const libre = 'Le client n’a pas confirmé son calendrier industriel.';
    expect(pointAVerifier(libre)).toBe(libre);
  });

  it('n’invente aucun chiffre ni aucune date', () => {
    const phrase = pointAVerifier('Faisabilité de « Bouillon réduit en sel »');
    expect(phrase).not.toMatch(/\d/);
  });
});

describe('raisonnement', () => {
  it('coupe la queue de machine qui répète les signaux', () => {
    expect(
      raisonnement(
        "Le client veut réduire le sel de sa gamme de bouillons. Signaux retenus : Demande d'étude sur un bouillon moins salé (demande_client, 2026-11-03, fait, fiabilité haute).",
      ),
    ).toBe('Le client veut réduire le sel de sa gamme de bouillons.');
  });

  it('laisse intact un raisonnement entièrement rédigé', () => {
    const propre =
      'Le client a exprimé un intérêt pour une nouvelle catégorie de boissons. Le périmètre exact de la gamme n’est pas encore connu.';
    expect(raisonnement(propre)).toBe(propre);
  });

  it('ne laisse derrière lui ni identifiant de source ni date brute', () => {
    const coupe = raisonnement(
      'Phrase utile. Signaux retenus : quelque chose (veille_marche, 2026-09-20, hypothese, fiabilité faible).',
    );
    expect(coupe).not.toContain('veille_marche');
    expect(coupe).not.toContain('2026-09-20');
    expect(coupe).not.toContain('hypothese');
  });
});

describe('convergence', () => {
  it('distingue le cas isolé du sujet de fond', () => {
    expect(convergence(1)).toContain('cas particulier');
    expect(convergence(2)).toContain('mérite qu’on s’y arrête');
    expect(convergence(5)).toContain('revient souvent');
  });

  it('annonce le bon nombre de clients', () => {
    expect(convergence(3)).toContain('3 clients');
  });

  it('ne parle jamais de « comptes » : le commercial parle de clients', () => {
    for (const nombre of [1, 2, 3, 7]) {
      expect(convergence(nombre)).not.toContain('compte');
    }
  });
});
