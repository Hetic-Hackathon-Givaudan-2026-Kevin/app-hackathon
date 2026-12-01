import type { NextConfig } from 'next';

/**
 * Qui a le droit de nous mettre dans une iframe.
 *
 * Le piège classique : pour être affichable dans un CRM, on désactive les
 * protections, et n'importe quel site peut alors nous cadrer et détourner les
 * clics de l'utilisateur. On nomme donc les hôtes au lieu d'ouvrir à tous.
 *
 * `GOR_FRAME_ANCESTORS` permet d'ajouter le domaine Salesforce de
 * l'organisation — chaque org a le sien — sans redéployer le code.
 */
const FRAME_ANCESTORS = [
  "'self'",
  'https://*.force.com',
  'https://*.salesforce.com',
  'https://*.lightning.force.com',
  ...(process.env.GOR_FRAME_ANCESTORS?.split(/\s+/).filter(Boolean) ?? []),
].join(' ');

const nextConfig: NextConfig = {
  /**
   * La sortie autonome, uniquement pour l'image Docker.
   *
   * `standalone` fait tracer par Next les modules réellement atteints et
   * produit un serveur qui se lance par `node server.js`. C'est ce qui permet
   * une image légère, sans `node_modules` complet.
   *
   * Vercel, lui, a son propre format de sortie et n'a pas besoin de ça : la
   * variable n'est posée que par le `Dockerfile`, donc le déploiement Vercel
   * reste exactement ce qu'il était.
   */
  output: process.env.NEXT_BUILD_STANDALONE ? 'standalone' : undefined,
  experimental: {
    agentFeedback: true,
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          {
            key: 'Content-Security-Policy',
            value: `frame-ancestors ${FRAME_ANCESTORS}`,
          },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=()',
          },
        ],
      },
    ];
  },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      '*.css': {
        loaders: ['@tailwindcss/turbopack'],
        as: '*.css',
      },
    },
  },
};

export default nextConfig;
