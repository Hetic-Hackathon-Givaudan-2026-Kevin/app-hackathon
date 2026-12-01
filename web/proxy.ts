import { NextResponse, type NextRequest } from 'next/server';
import {
  SESSION_COOKIE,
  SESSION_TTL,
  signSession,
  verifyToken,
  type HostClaims,
} from '@/lib/host/session';

/**
 * Le portier.
 *
 * Il n'y a qu'une seule façon d'entrer dans les espaces de GOR : présenter un
 * jeton signé par l'hôte, ou une session que nous avons nous-mêmes signée
 * après avoir vérifié un tel jeton. Aucune page ne fait confiance à ce que le
 * navigateur raconte.
 *
 * Deux modes, selon la présence de GOR_HOST_SECRET :
 *
 * - **Sans secret** — mode démonstration. Tout passe. C'est ce qui permet au
 *   prototype de tourner sur son URL publique sans org Salesforce derrière.
 * - **Avec secret** — mode intégré. Un accès non signé est refusé. Poser la
 *   variable d'environnement suffit à fermer l'application : il n'y a pas de
 *   seconde case à cocher qu'on pourrait oublier.
 *
 * Attention, et la documentation de Next insiste dessus : une server action
 * est traitée comme un POST sur la route qui l'utilise. Un changement de
 * `matcher`, ou une action déplacée ailleurs, la ferait sortir de la
 * couverture de ce portier sans que rien ne le signale. Le portier est une
 * première barrière, jamais la seule : chaque action revérifie le contexte et
 * le droit sur l'objet qu'elle touche.
 */

const PROTECTED = ['/embed'];

export const config = {
  // Les trois espaces vivent sous /sales, et /embed est le volet servi dans
  // le CRM. La vitrine publique et la page d'intégration restent ouvertes.
  matcher: ['/embed/:path*', '/embed'],
};

function withClaims(request: NextRequest, claims: HostClaims): NextResponse {
  // Les revendications voyagent en en-têtes de requête : un composant serveur
  // les lit par `headers()`, et le client n'y a jamais accès.
  const headers = new Headers(request.headers);
  headers.set('x-gor-user', claims.user);
  headers.set('x-gor-org', claims.org);
  return NextResponse.next({ request: { headers } });
}

function refuse(): NextResponse {
  return new NextResponse(
    '<!doctype html><meta charset="utf-8"><title>Accès refusé</title>' +
      '<body style="font:16px/1.5 system-ui;padding:2rem;color:#172033">' +
      '<h1 style="font-size:1.1rem">Accès refusé</h1>' +
      '<p>Cet espace ne s’ouvre que depuis votre CRM, avec une session signée.</p>',
    { status: 401, headers: { 'content-type': 'text/html; charset=utf-8' } },
  );
}

export async function proxy(request: NextRequest) {
  const secret = process.env.GOR_HOST_SECRET;
  if (!secret) return NextResponse.next();

  if (!PROTECTED.some((path) => request.nextUrl.pathname.startsWith(path))) {
    return NextResponse.next();
  }

  // 1. Une session déjà établie ? On continue sans redemander à l'hôte.
  const existing = request.cookies.get(SESSION_COOKIE)?.value;
  if (existing) {
    const claims = await verifyToken(existing, secret);
    if (claims) return withClaims(request, claims);
  }

  // 2. Sinon, le jeton de l'hôte, valable cinq minutes et à usage unique.
  const token = request.nextUrl.searchParams.get('t');
  if (!token) return refuse();

  const claims = await verifyToken(token, secret);
  if (!claims) return refuse();

  // Le jeton quitte l'URL immédiatement : une adresse se retrouve dans
  // l'historique, dans les en-têtes de provenance et dans les journaux.
  const clean = request.nextUrl.clone();
  clean.searchParams.delete('t');
  const response = NextResponse.redirect(clean);

  response.cookies.set(
    SESSION_COOKIE,
    await signSession(
      {
        user: claims.user,
        org: claims.org,
        exp: Math.floor(Date.now() / 1000) + SESSION_TTL,
      },
      secret,
    ),
    {
      httpOnly: true,
      secure: true,
      // Obligatoire dans une iframe tierce. Le risque de requête inter-site est
      // couvert ailleurs : les server actions revérifient le contexte et le
      // droit sur l'objet visé, et Next contrôle l'origine de leurs appels.
      sameSite: 'none',
      path: '/',
      maxAge: SESSION_TTL,
    },
  );

  return response;
}
