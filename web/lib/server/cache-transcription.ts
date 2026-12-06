import 'server-only';

/**
 * Le cache des transcriptions.
 *
 * Un appel à Whisper coûte du temps et du quota. Deux fois le même
 * enregistrement, c'est deux fois la même réponse : autant la garder.
 *
 * **Ce que le cache garde, et ce qu'il ne garde pas.** La clé est une
 * empreinte des octets de l'audio et des indices de vocabulaire — deux
 * enregistrements différents, même prononcés par la même personne sur les
 * mêmes mots, ne produisent pas la même empreinte. C'est volontaire : un
 * cache qui rapprocherait deux audios « proches » rendrait la mauvaise
 * transcription, et une mauvaise transcription dans un compte rendu est pire
 * qu'une seconde d'attente. **L'audio lui-même n'est jamais conservé**, ni en
 * mémoire ni sur disque : seule l'empreinte l'est, et on ne remonte pas d'une
 * empreinte à une voix.
 *
 * **Ce qu'il ne fait pas, et pourquoi c'est dit ici.** Le cache vit dans la
 * mémoire du processus. Sur un hébergement sans serveur, chaque instance a le
 * sien, et une instance froide démarre vide. Il accélère donc une session de
 * travail, pas l'ensemble des utilisateurs, et rien ne survit à un
 * redéploiement. Un cache partagé demanderait un service de stockage — c'est
 * exactement la dépendance que l'ADR 10 a choisi de ne pas prendre. Le dire
 * vaut mieux que de laisser croire à une couche qui n'existe pas.
 *
 * La taille est plafonnée et les entrées expirent : sans ça, un processus
 * qui tourne longtemps garde pour toujours la transcription d'un vocal que
 * plus personne ne redemandera.
 */

/** Une heure : au-delà, une session de travail est terminée. */
const DUREE_DE_VIE = 60 * 60 * 1000;

/** Cinquante entrées : quelques centaines de kilo-octets de texte, au plus. */
const TAILLE_MAX = 50;

interface Entree {
  texte: string;
  expire: number;
}

const entrees = new Map<string, Entree>();

/**
 * L'empreinte d'un enregistrement.
 *
 * SHA-256 par l'API Web Crypto, disponible partout où ce code tourne — pas
 * de dépendance, pas de module Node à importer. Le vocabulaire soufflé fait
 * partie de la clé : changer les indices change la transcription attendue.
 */
export async function empreinte(
  octets: ArrayBuffer,
  indices: string[],
): Promise<string> {
  const condense = await crypto.subtle.digest('SHA-256', octets);
  const hexa = [...new Uint8Array(condense)]
    .map((octet) => octet.toString(16).padStart(2, '0'))
    .join('');

  // Les indices sont courts et peu nombreux : les concaténer suffit, et
  // garder leur ordre évite deux clés pour un même appel.
  return `${hexa}:${indices.join('|')}`;
}

/** Le texte déjà transcrit pour cette empreinte, s'il n'a pas expiré. */
export function lire(cle: string): string | null {
  const entree = entrees.get(cle);
  if (!entree) return null;

  if (entree.expire < Date.now()) {
    entrees.delete(cle);
    return null;
  }

  // Relire remet l'entrée en fin de file : c'est ce qui rend l'éviction
  // utile, les entrées qui servent restent.
  entrees.delete(cle);
  entrees.set(cle, entree);
  return entree.texte;
}

/** Garde un texte. Au-delà du plafond, la plus ancienne entrée saute. */
export function ecrire(cle: string, texte: string): void {
  entrees.delete(cle);
  entrees.set(cle, { texte, expire: Date.now() + DUREE_DE_VIE });

  while (entrees.size > TAILLE_MAX) {
    const plusAncienne = entrees.keys().next().value;
    if (plusAncienne === undefined) break;
    entrees.delete(plusAncienne);
  }
}

/** Pour les tests : repartir d'un cache vide. */
export function vider(): void {
  entrees.clear();
}

/** Ce que le cache contient, pour le journal et les tests. */
export function etat(): { entrees: number; plafond: number } {
  return { entrees: entrees.size, plafond: TAILLE_MAX };
}
