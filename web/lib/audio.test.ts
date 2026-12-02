import { describe, expect, it } from 'vitest';
import {
  TAILLE_MAX,
  nommerAudio,
  typeDeBase,
  verifierAudio,
} from '@/lib/audio';

/**
 * Ces règles décident si un enregistrement part chez Whisper ou pas. Elles
 * sont la seule défense contre un envoi qui viderait le quota, et contre un
 * fichier que le modèle refuserait sans dire pourquoi. Elles méritent donc
 * d'être vérifiées sans clé d'API et sans réseau.
 */

describe('type réel du navigateur', () => {
  it('ignore les paramètres de codec', () => {
    expect(typeDeBase('audio/webm;codecs=opus')).toBe('audio/webm');
    expect(typeDeBase('AUDIO/MP4')).toBe('audio/mp4');
    expect(typeDeBase(' audio/ogg ')).toBe('audio/ogg');
  });
});

describe('ce qu’on accepte', () => {
  it('accepte ce que produisent Chrome et Firefox', () => {
    expect(
      verifierAudio({ type: 'audio/webm;codecs=opus', size: 60_000 }),
    ).toBeNull();
  });

  it('accepte ce que produit Safari', () => {
    expect(verifierAudio({ type: 'audio/mp4', size: 80_000 })).toBeNull();
  });

  it('accepte un type vide, que certains navigateurs renvoient', () => {
    expect(verifierAudio({ type: '', size: 50_000 })).toBeNull();
  });

  it('refuse un fichier vide', () => {
    expect(verifierAudio({ type: 'audio/webm', size: 0 })).toBe('vide');
  });

  it('refuse un enregistrement trop long', () => {
    expect(verifierAudio({ type: 'audio/webm', size: TAILLE_MAX + 1 })).toBe(
      'trop_gros',
    );
  });

  it('refuse autre chose que de l’audio', () => {
    expect(verifierAudio({ type: 'video/mp4', size: 10_000 })).toBe(
      'type_refuse',
    );
    expect(verifierAudio({ type: 'application/pdf', size: 10_000 })).toBe(
      'type_refuse',
    );
  });

  it('vérifie la taille avant le type', () => {
    // Un gros fichier au mauvais type doit être refusé pour sa taille : c'est
    // le refus qui protège le quota, et il doit primer.
    expect(verifierAudio({ type: 'video/mp4', size: TAILLE_MAX + 1 })).toBe(
      'trop_gros',
    );
  });
});

describe('nom donné au fichier', () => {
  it('donne à chaque type son extension', () => {
    expect(nommerAudio('audio/webm;codecs=opus')).toBe('vocal.webm');
    expect(nommerAudio('audio/mp4')).toBe('vocal.mp4');
    expect(nommerAudio('audio/x-m4a')).toBe('vocal.mp4');
    expect(nommerAudio('audio/ogg')).toBe('vocal.ogg');
    expect(nommerAudio('audio/mpeg')).toBe('vocal.mp3');
    expect(nommerAudio('audio/wav')).toBe('vocal.wav');
  });

  it('retombe sur webm quand le navigateur ne dit rien', () => {
    expect(nommerAudio('')).toBe('vocal.webm');
  });
});
