import type { NextConfig } from 'next';

/**
 * Les en-têtes de sécurité.
 *
 * `frame-ancestors 'self'` : personne d'autre que nous ne peut nous cadrer.
 * Le volet vivait dans une iframe et il fallait alors nommer les domaines
 * Salesforce autorisés ; il est maintenant monté dans la page, donc la
 * politique peut redevenir stricte. C'est une protection contre le
 * détournement de clics, et elle ne coûte plus rien.
 */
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
            value: "frame-ancestors 'self'",
          },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          {
            // `microphone=(self)` et non `microphone=()` : avec la liste
            // vide, le navigateur refuse l'accès au micro **sans jamais
            // afficher la demande de permission**, et la dictée du débrief
            // est morte avant d'avoir commencé. On ouvre donc le micro à
            // notre propre origine, et à elle seule. La caméra et la
            // géolocalisation restent fermées : on ne s'en sert pas.
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(self), geolocation=()',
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
