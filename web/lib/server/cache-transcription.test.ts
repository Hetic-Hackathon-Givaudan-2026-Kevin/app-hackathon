import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  ecrire,
  empreinte,
  etat,
  lire,
  vider,
} from '@/lib/server/cache-transcription';

/**
 * Le cache n'a le droit de rendre un texte que pour **exactement** le même
 * enregistrement. Une erreur ici ne se verrait pas : elle mettrait la
 * transcription d'un vocal dans le compte rendu d'un autre, et personne ne
 * s'en apercevrait avant que le document parte chez le client.
 */

const audio = (contenu: string) => new TextEncoder().encode(contenu).buffer;

afterEach(() => {
  vider();
  vi.useRealTimers();
});

describe('l’empreinte d’un enregistrement', () => {
  it('est la même pour le même audio et les mêmes indices', async () => {
    const a = await empreinte(audio('bonjour'), ['Nordis']);
    const b = await empreinte(audio('bonjour'), ['Nordis']);
    expect(a).toBe(b);
  });

  it('change dès que l’audio change d’un octet', async () => {
    const a = await empreinte(audio('bonjour'), []);
    const b = await empreinte(audio('bonjouR'), []);
    expect(a).not.toBe(b);
  });

  it('change quand le vocabulaire soufflé change', async () => {
    // Les indices modifient ce que Whisper rend : deux appels avec des
    // indices différents ne sont pas interchangeables.
    const a = await empreinte(audio('bonjour'), ['Nordis']);
    const b = await empreinte(audio('bonjour'), ['Alimenta']);
    expect(a).not.toBe(b);
  });

  it('distingue l’ordre des indices', async () => {
    const a = await empreinte(audio('x'), ['Nordis', 'Boissons']);
    const b = await empreinte(audio('x'), ['Boissons', 'Nordis']);
    expect(a).not.toBe(b);
  });
});

describe('le cache', () => {
  it('ne rend rien pour une empreinte inconnue', () => {
    expect(lire('jamais-vue')).toBeNull();
  });

  it('rend le texte gardé', () => {
    ecrire('a', 'Le client veut un échantillon.');
    expect(lire('a')).toBe('Le client veut un échantillon.');
  });

  it('oublie une entrée passé son heure', () => {
    vi.useFakeTimers();
    ecrire('a', 'texte');
    vi.advanceTimersByTime(61 * 60 * 1000);
    expect(lire('a')).toBeNull();
  });

  it('ne dépasse jamais son plafond', () => {
    for (let i = 0; i < 80; i++) ecrire(`cle-${i}`, `texte ${i}`);
    expect(etat().entrees).toBe(etat().plafond);
  });

  it('garde ce qui sert et jette ce qui dort', () => {
    // Une entrée relue récemment doit survivre à l'éviction : sinon le
    // cache jette précisément ce qu'on allait lui redemander.
    ecrire('utile', 'relue souvent');
    for (let i = 0; i < 40; i++) {
      ecrire(`bruit-${i}`, 'x');
      lire('utile');
    }
    for (let i = 40; i < 49; i++) ecrire(`bruit-${i}`, 'x');

    expect(lire('utile')).toBe('relue souvent');
  });

  it('se vide complètement sur demande', () => {
    ecrire('a', 'texte');
    vider();
    expect(etat().entrees).toBe(0);
  });
});
