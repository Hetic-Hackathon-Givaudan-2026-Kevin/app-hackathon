/**
 * Ce qu'on accepte comme enregistrement, et comment on le nomme.
 *
 * Ces règles sont pures et sans dépendance : elles vivent ici, hors du
 * fichier qui parle à Whisper, pour deux raisons. Elles sont testables sans
 * clé d'API ni réseau, et le navigateur peut réutiliser les mêmes constantes
 * sans importer du code serveur.
 */

/** Ce que les navigateurs produisent, et que Whisper sait lire. */
export const TYPES_AUDIO = [
  'audio/webm',
  'audio/ogg',
  'audio/mp4',
  'audio/mpeg',
  'audio/wav',
  'audio/x-m4a',
  'audio/m4a',
];

/**
 * Trente secondes de parole pèsent une soixantaine de kilo-octets. On accepte
 * dix fois ça pour laisser de la marge aux navigateurs bavards, et on refuse
 * au-delà : c'est la seule défense contre un envoi qui viderait le quota.
 */
export const TAILLE_MAX = 600_000;

export type EchecAudio = 'type_refuse' | 'trop_gros' | 'vide';

/** Le type sans ses paramètres de codec : « audio/webm;codecs=opus ». */
export function typeDeBase(type: string): string {
  return type.split(';')[0].trim().toLowerCase();
}

export function verifierAudio(fichier: {
  type: string;
  size: number;
}): EchecAudio | null {
  if (fichier.size === 0) return 'vide';
  if (fichier.size > TAILLE_MAX) return 'trop_gros';

  const type = typeDeBase(fichier.type);
  if (type && !TYPES_AUDIO.includes(type)) return 'type_refuse';

  return null;
}

/**
 * Whisper devine le format par l'extension du nom de fichier, et refuse un
 * envoi anonyme. On en donne un, cohérent avec le type réel.
 */
export function nommerAudio(type: string): string {
  const base = typeDeBase(type);

  if (base === 'audio/mp4' || base.endsWith('m4a')) return 'vocal.mp4';
  if (base === 'audio/ogg') return 'vocal.ogg';
  if (base === 'audio/mpeg') return 'vocal.mp3';
  if (base === 'audio/wav') return 'vocal.wav';

  return 'vocal.webm';
}
