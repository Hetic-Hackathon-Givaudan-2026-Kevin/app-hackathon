# syntax=docker/dockerfile:1.7

# L'image de l'application Next.
#
# Quatre étapes, et chacune a une raison d'être :
#
#   deps     installe une fois, et seulement quand les verrous changent ;
#   dev      la même base, avec le code monté en volume par Compose ;
#   builder  construit en mode `standalone` ;
#   runner   ne garde que le serveur produit — ni source, ni pnpm, ni cache.
#
# Le `standalone` est ce qui fait la différence de taille : Next trace les
# modules réellement atteints et n'embarque qu'eux. On passe donc d'une image
# qui transporte tout `node_modules` à une image qui ne transporte que le
# serveur.

ARG NODE_VERSION=24-alpine

FROM node:${NODE_VERSION} AS base
# Alpine est en musl. Les binaires natifs de Next (SWC, Turbopack) ont bien
# leur variante musl, mais certaines dépendances transitives supposent la
# glibc : cette compatibilité coûte 1 Mo et évite un « Error loading shared
# library » illisible.
RUN apk add --no-cache libc6-compat
ENV NEXT_TELEMETRY_DISABLED=1 \
    PNPM_HOME=/pnpm \
    PATH=/pnpm:$PATH
# Corepack lit `packageManager` dans package.json : la version de pnpm est
# donc la même ici, en intégration continue et sur ta machine.
RUN corepack enable
WORKDIR /app

# --- dépendances ---------------------------------------------------------
FROM base AS deps
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN --mount=type=cache,id=pnpm,target=/pnpm/store \
    pnpm install --frozen-lockfile

# --- développement -------------------------------------------------------
# Compose monte `./web` par-dessus `/app`, et garde ce `node_modules`-ci grâce
# à un volume anonyme : les dépendances restent celles de l'image, le code
# reste celui de ta machine.
FROM base AS dev
ENV NODE_ENV=development
COPY --from=deps /app/node_modules ./node_modules
COPY . .
EXPOSE 3000
CMD ["pnpm", "exec", "next", "dev", "-H", "0.0.0.0", "-p", "3000"]

# --- construction --------------------------------------------------------
FROM base AS builder
# Lu par next.config.ts : la sortie `standalone` n'existe que pour cette image,
# jamais pour Vercel, qui a son propre format de sortie.
ENV NEXT_BUILD_STANDALONE=1

# Les en-têtes de `next.config.ts` sont résolus pendant `next build` et figés
# dans le manifeste des routes. `GOR_FRAME_ANCESTORS` est donc une variable
# **de construction** : la passer à l'exécution ne changerait rien, et le
# domaine Salesforce de l'organisation serait silencieusement absent de la
# politique de sécurité. D'où cet argument.
ARG GOR_FRAME_ANCESTORS=""
ENV GOR_FRAME_ANCESTORS=$GOR_FRAME_ANCESTORS

COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN pnpm run build

# --- exécution -----------------------------------------------------------
FROM node:${NODE_VERSION} AS runner
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0
WORKDIR /app

# L'image `node` fournit déjà un utilisateur non privilégié : le serveur ne
# tourne pas en root.
COPY --from=builder --chown=node:node /app/.next/standalone ./
COPY --from=builder --chown=node:node /app/.next/static ./.next/static
COPY --from=builder --chown=node:node /app/public ./public

USER node
EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=3s --start-period=20s --retries=3 \
    CMD node -e "fetch('http://127.0.0.1:3000/').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

CMD ["node", "server.js"]
