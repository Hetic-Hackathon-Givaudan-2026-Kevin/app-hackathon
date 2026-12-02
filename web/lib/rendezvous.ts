/**
 * Le temps qui sépare le commercial de son rendez-vous.
 *
 * Ce fichier ne contient que des fonctions pures : une date dedans, une phrase
 * dehors. Aucun accès au stockage, aucun composant, aucune horloge implicite —
 * le « maintenant » est toujours passé en argument. C'est ce qui permet de le
 * tester sans attendre quatorze heures trente.
 *
 * Les libellés sont écrits pour être lus d'un coup d'œil sur une pastille, pas
 * pour être exhaustifs. « dans 20 minutes » dit tout ce qu'il faut savoir ;
 * « jeudi 4 décembre 2026 à 14:30:00 » ne dit rien de plus et se lit moins
 * vite.
 */

export type Canal = 'telephone' | 'visio';

export const CANAL_LABEL: Record<Canal, string> = {
  telephone: 'Au téléphone',
  visio: 'En visio',
};

/**
 * À partir de quand on considère qu'on est à l'approche du rendez-vous, et
 * jusqu'à quand. Trente minutes avant : le commercial se prépare. Deux heures
 * après : un rendez-vous d'une heure qui déborde reste « en cours », et on ne
 * lui enlève pas son écran sous les yeux.
 */
export const AVANT_MINUTES = 30;
export const APRES_MINUTES = 120;

/** Minutes avant le rendez-vous. Négatif s'il a commencé. */
export function minutesAvant(quand: string, maintenant: number): number | null {
  const date = new Date(quand).getTime();
  if (Number.isNaN(date)) return null;
  return Math.round((date - maintenant) / 60_000);
}

/** Est-on dans la fenêtre où l'écran du rendez-vous doit se proposer seul ? */
export function estImminent(quand: string, maintenant: number): boolean {
  const minutes = minutesAvant(quand, maintenant);
  if (minutes === null) return false;
  return minutes <= AVANT_MINUTES && minutes >= -APRES_MINUTES;
}

function heure(date: Date): string {
  return date.toLocaleTimeString('fr-FR', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

function memeJour(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

/**
 * La phrase affichée sur la pastille du rendez-vous.
 *
 * L'ordre des cas suit l'urgence : ce qui est imminent se compte en minutes,
 * ce qui est lointain se dit en jours. Un commercial qui voit « dans 8
 * minutes » n'a pas besoin de la date, et celui qui voit « mardi 9 décembre »
 * n'a pas besoin des minutes.
 */
export function libelleQuand(quand: string, maintenant: number): string {
  const minutes = minutesAvant(quand, maintenant);
  if (minutes === null) return 'Date à préciser';

  const date = new Date(quand);
  const aujourdhui = new Date(maintenant);

  if (minutes <= -APRES_MINUTES) return `Rendez-vous passé, ${heure(date)}`;
  if (minutes < -1) return `Commencé il y a ${-minutes} minutes`;
  if (minutes <= 1) return 'C’est maintenant';
  if (minutes < 60) return `Dans ${minutes} minutes`;

  if (memeJour(date, aujourdhui)) return `Aujourd’hui à ${heure(date)}`;

  const demain = new Date(maintenant + 86_400_000);
  if (memeJour(date, demain)) return `Demain à ${heure(date)}`;

  const jour = date.toLocaleDateString('fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });
  return `${jour} à ${heure(date)}`;
}

/**
 * La valeur attendue par un champ `datetime-local`, qui n'accepte ni les
 * secondes ni le fuseau : « 2026-12-04T14:30 », en heure locale.
 *
 * `toISOString` donnerait de l'UTC et décalerait l'heure affichée d'une heure
 * en hiver, de deux en été. On compose donc à la main.
 */
export function pourChampDate(date: Date): string {
  const deuxChiffres = (valeur: number) => String(valeur).padStart(2, '0');
  return (
    `${date.getFullYear()}-${deuxChiffres(date.getMonth() + 1)}-` +
    `${deuxChiffres(date.getDate())}T${deuxChiffres(date.getHours())}:` +
    `${deuxChiffres(date.getMinutes())}`
  );
}
