/**
 * Vérification du jeton d'hôte, et session courte de notre côté.
 *
 * Le principe, en une phrase : Salesforce signe qui est l'utilisateur, nous
 * vérifions cette signature, et nous n'acceptons jamais une identité qui
 * viendrait de la page.
 *
 * Tout ici utilise l'API Web Crypto, et non le module `crypto` de Node :
 * ce fichier est appelé depuis le middleware, qui tourne sur le runtime Edge.
 */

export interface HostClaims {
  /** L'identifiant Salesforce de l'utilisateur, 18 caractères. */
  user: string;
  /** L'identifiant de l'organisation : notre tenantId. */
  org: string;
  /** Expiration, en secondes depuis epoch. */
  exp: number;
}

const encoder = new TextEncoder();

function base64urlToBytes(value: string): Uint8Array<ArrayBuffer> {
  const padded = value.replace(/-/g, '+').replace(/_/g, '/');
  const binary = atob(padded + '='.repeat((4 - (padded.length % 4)) % 4));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

function bytesToBase64url(bytes: Uint8Array): string {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary)
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

async function keyFor(
  secret: string,
  usage: 'sign' | 'verify',
): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    [usage],
  );
}

/**
 * Vérifie un jeton `<payload base64url>.<hmac base64url>`.
 *
 * La signature porte sur la chaîne base64url elle-même, et non sur le JSON
 * décodé : les deux côtés signent donc exactement les mêmes octets, quelles
 * que soient les différences de sérialisation entre Apex et JavaScript.
 *
 * `crypto.subtle.verify` compare en temps constant : pas de `===` sur des
 * signatures, qui fuiterait de l'information par le temps de réponse.
 */
export async function verifyToken(
  token: string,
  secret: string,
  now: number = Date.now(),
): Promise<HostClaims | null> {
  const [payload, signature] = token.split('.');
  if (!payload || !signature) return null;

  let valid: boolean;
  try {
    valid = await crypto.subtle.verify(
      'HMAC',
      await keyFor(secret, 'verify'),
      base64urlToBytes(signature),
      encoder.encode(payload),
    );
  } catch {
    return null;
  }
  if (!valid) return null;

  let claims: HostClaims;
  try {
    claims = JSON.parse(new TextDecoder().decode(base64urlToBytes(payload)));
  } catch {
    return null;
  }

  if (!claims.user || !claims.org) return null;
  // Un jeton rejoué après expiration n'ouvre rien : Apex le date à 5 minutes.
  if (typeof claims.exp !== 'number' || claims.exp * 1000 < now) return null;

  return claims;
}

/** Notre propre session, signée par nous, pour la durée de la visite. */
export async function signSession(
  claims: HostClaims,
  secret: string,
): Promise<string> {
  const payload = bytesToBase64url(encoder.encode(JSON.stringify(claims)));
  const signature = await crypto.subtle.sign(
    'HMAC',
    await keyFor(secret, 'sign'),
    encoder.encode(payload),
  );
  return `${payload}.${bytesToBase64url(new Uint8Array(signature))}`;
}

export const SESSION_COOKIE = 'gor_sess';

/** Durée de la session applicative, en secondes. */
export const SESSION_TTL = 30 * 60;
