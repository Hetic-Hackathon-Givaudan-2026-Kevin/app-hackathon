import { describe, expect, it } from 'vitest';
import { signSession, verifyToken } from '@/lib/host/session';

/**
 * Ces tests reproduisent exactement ce que fait Apex : signer la chaîne
 * base64url du JSON, en HMAC-SHA256, avec le secret partagé.
 *
 * Si un jour les deux côtés divergent, c'est ici que ça casse, et non en
 * production devant un client.
 */

const SECRET = 'secret-de-test-au-moins-32-caracteres';

function base64url(bytes: Uint8Array): string {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary)
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

/** L'équivalent JavaScript de GorSession.mintToken(). */
async function mintLikeApex(
  claims: Record<string, unknown>,
  secret = SECRET,
): Promise<string> {
  const encoder = new TextEncoder();
  const payload = base64url(encoder.encode(JSON.stringify(claims)));
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const mac = await crypto.subtle.sign('HMAC', key, encoder.encode(payload));
  return `${payload}.${base64url(new Uint8Array(mac))}`;
}

const inFiveMinutes = () => Math.floor(Date.now() / 1000) + 300;

describe('verifyToken', () => {
  it('accepte un jeton émis par Apex', async () => {
    const token = await mintLikeApex({
      user: '005xx000001X8ehAAC',
      org: '00Dxx0000001gPLEAY',
      exp: inFiveMinutes(),
    });

    const claims = await verifyToken(token, SECRET);

    expect(claims?.user).toBe('005xx000001X8ehAAC');
    expect(claims?.org).toBe('00Dxx0000001gPLEAY');
  });

  it('refuse un jeton signé avec un autre secret', async () => {
    const token = await mintLikeApex(
      { user: 'u', org: 'o', exp: inFiveMinutes() },
      'un-autre-secret-completement-different',
    );

    expect(await verifyToken(token, SECRET)).toBeNull();
  });

  it('refuse un jeton dont la charge a été modifiée', async () => {
    const token = await mintLikeApex({
      user: 'commercial-junior',
      org: 'o',
      exp: inFiveMinutes(),
    });
    const forged = `${base64url(
      new TextEncoder().encode(
        JSON.stringify({ user: 'admin', org: 'o', exp: inFiveMinutes() }),
      ),
    )}.${token.split('.')[1]}`;

    expect(await verifyToken(forged, SECRET)).toBeNull();
  });

  it('refuse un jeton expiré, même correctement signé', async () => {
    const token = await mintLikeApex({
      user: 'u',
      org: 'o',
      exp: Math.floor(Date.now() / 1000) - 1,
    });

    expect(await verifyToken(token, SECRET)).toBeNull();
  });

  it('refuse un jeton sans identité', async () => {
    const token = await mintLikeApex({ exp: inFiveMinutes() });

    expect(await verifyToken(token, SECRET)).toBeNull();
  });

  it('refuse ce qui n’est pas un jeton', async () => {
    expect(await verifyToken('', SECRET)).toBeNull();
    expect(await verifyToken('n’importe quoi', SECRET)).toBeNull();
    expect(await verifyToken('a.b', SECRET)).toBeNull();
  });
});

describe('signSession', () => {
  it('produit une session que nous savons revérifier', async () => {
    const session = await signSession(
      { user: 'u', org: 'o', exp: inFiveMinutes() },
      SECRET,
    );

    expect((await verifyToken(session, SECRET))?.user).toBe('u');
  });
});
