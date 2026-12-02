import { describe, expect, it } from 'vitest';
import { mieuxDit } from '@/lib/reformulations';

/**
 * La seule propriété qui compte ici : **aucun appel ne peut faire disparaître
 * du texte**. Clé inconnue, fichier vide, reformulation rejetée, fichier
 * corrompu à la main — dans tous les cas l'original revient. C'est ce qui rend
 * la fonctionnalité entièrement additive, et ce qui permet de livrer avant
 * même que le script ait tourné.
 */

describe('mieuxDit', () => {
  it('rend l’original quand la clé est inconnue', () => {
    expect(mieuxDit('why:inexistant:0', 'Le budget est inconnu.')).toBe(
      'Le budget est inconnu.',
    );
  });

  it('rend l’original quand le fichier n’a pas encore été généré', () => {
    // Le fichier livré est vide : c'est l'état par défaut du dépôt.
    expect(mieuxDit('action:opp-7a', 'Faire goûter deux pistes.')).toBe(
      'Faire goûter deux pistes.',
    );
  });

  it('ne rend jamais une chaîne vide', () => {
    for (const cle of ['why:opp-1a:0', 'blocker:opp-1a', 'reasoning:opp-1a']) {
      expect(mieuxDit(cle, 'Phrase d’origine.')).not.toBe('');
    }
  });
});
