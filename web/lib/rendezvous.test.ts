import { describe, expect, it } from 'vitest';
import {
  APRES_MINUTES,
  estImminent,
  libelleQuand,
  minutesAvant,
  pourChampDate,
} from '@/lib/rendezvous';

/**
 * Le calcul du temps restant est la seule logique du mode pendant qui puisse
 * se tromper silencieusement : une erreur de fuseau ou de signe affiche « dans
 * 59 minutes » à quelqu'un qui est déjà en retard. D'où ces tests, et d'où le
 * fait que `maintenant` soit un argument plutôt qu'une lecture d'horloge.
 */

/** 4 décembre 2026, 14:00, heure locale de la machine qui exécute les tests. */
const MAINTENANT = new Date(2026, 11, 4, 14, 0).getTime();
const a = (heures: number, minutes = 0) =>
  pourChampDate(new Date(2026, 11, 4, heures, minutes));

describe('minutesAvant', () => {
  it('compte les minutes qui restent', () => {
    expect(minutesAvant(a(14, 30), MAINTENANT)).toBe(30);
  });

  it('devient négatif une fois le rendez-vous commencé', () => {
    expect(minutesAvant(a(13, 45), MAINTENANT)).toBe(-15);
  });

  it('refuse une date illisible plutôt que de renvoyer un nombre faux', () => {
    expect(minutesAvant('pas une date', MAINTENANT)).toBeNull();
  });
});

describe('estImminent', () => {
  it('est vrai une demi-heure avant', () => {
    expect(estImminent(a(14, 30), MAINTENANT)).toBe(true);
  });

  it('est faux deux heures avant : rien ne doit se déclencher si tôt', () => {
    expect(estImminent(a(16, 0), MAINTENANT)).toBe(false);
  });

  it('reste vrai pendant un rendez-vous qui déborde', () => {
    expect(estImminent(a(13, 0), MAINTENANT)).toBe(true);
  });

  it('redevient faux bien après', () => {
    const vieux = new Date(MAINTENANT - (APRES_MINUTES + 10) * 60_000);
    expect(estImminent(pourChampDate(vieux), MAINTENANT)).toBe(false);
  });
});

describe('libelleQuand', () => {
  it('compte en minutes quand c’est proche', () => {
    expect(libelleQuand(a(14, 20), MAINTENANT)).toBe('Dans 20 minutes');
  });

  it('dit « maintenant » plutôt que « dans 0 minute »', () => {
    expect(libelleQuand(a(14, 0), MAINTENANT)).toBe('C’est maintenant');
  });

  it('signale un rendez-vous déjà commencé', () => {
    expect(libelleQuand(a(13, 50), MAINTENANT)).toBe(
      'Commencé il y a 10 minutes',
    );
  });

  it('donne l’heure pour le reste de la journée', () => {
    expect(libelleQuand(a(18, 30), MAINTENANT)).toContain('Aujourd’hui à ');
  });

  it('dit « demain » plutôt qu’une date', () => {
    const demain = pourChampDate(new Date(2026, 11, 5, 9, 0));
    expect(libelleQuand(demain, MAINTENANT)).toContain('Demain à ');
  });

  it('donne le jour pour la semaine suivante', () => {
    const plusTard = pourChampDate(new Date(2026, 11, 9, 9, 0));
    expect(libelleQuand(plusTard, MAINTENANT)).toContain('mercredi 9 décembre');
  });

  it('ne prétend pas connaître une date illisible', () => {
    expect(libelleQuand('', MAINTENANT)).toBe('Date à préciser');
  });
});

describe('pourChampDate', () => {
  it('écrit l’heure locale, pas l’UTC, et complète les zéros', () => {
    expect(pourChampDate(new Date(2026, 0, 5, 9, 7))).toBe('2026-01-05T09:07');
  });

  it('fait l’aller-retour avec le champ du navigateur sans décaler', () => {
    const valeur = a(14, 30);
    expect(minutesAvant(valeur, MAINTENANT)).toBe(30);
  });
});
