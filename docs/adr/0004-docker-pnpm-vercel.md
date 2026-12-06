# 4. Une image Docker autonome, un seul gestionnaire de paquets, un déploiement Vercel

- Statut : remplacée par [0012](./0012-pnpm-verrou-unique.md),
  [0013](./0013-image-docker-standalone.md) et
  [0011](./0011-deploiement-vercel.md) — elle portait trois décisions, et
  son paragraphe sur `GOR_FRAME_ANCESTORS` et `GOR_HOST_SECRET` est caduc
  depuis l'[ADR 5](./0005-retrait-iframe.md), qui a retiré l'iframe.
- Date : 2026-12-01
- Décideurs : l'équipe Tech

## Contexte

L'application doit tourner en local dans Docker **et** être déployée sur
Vercel. Les deux chemins partaient du même dépôt mais ne voyaient pas la même
chose :

- le dépôt portait **deux fichiers de verrouillage**, `package-lock.json` et
  `pnpm-lock.yaml`. Le `Dockerfile` faisait `npm ci`, Vercel aurait détecté
  `pnpm-lock.yaml` : deux arbres de dépendances possibles pour un même
  commit ;
- il n'y avait **pas de `.dockerignore` dans `web/`**. Docker lit ce fichier à
  la racine du contexte de construction, et le contexte est `web/` : celui de
  la racine du dépôt ne s'appliquait donc pas. `COPY . .` embarquait le
  `node_modules` de la machine de développement, avec ses binaires compilés
  pour un autre système, par-dessus celui de l'image ;
- le `devcontainer.json` déclarait `image: javascript-node:20` et n'utilisait
  pas le `Dockerfile` posé à côté de lui — celui qui installe `psql` et fixe
  Node 24, la version de l'intégration continue ;
- l'image de production transportait toute la source et tout `node_modules` ;
- `next build` allait chercher la police chez Google à chaque construction,
  ce qui mettait une requête réseau sur le chemin critique de l'image et de
  l'intégration continue.

## Décision

**pnpm partout.** Un seul verrou, `web/pnpm-lock.yaml`. La version exacte est
posée dans `packageManager` et activée par Corepack, donc identique en local,
en intégration continue et dans l'image.

**La sortie `standalone` pour Docker, et pour Docker seulement.** Elle est
activée par `NEXT_BUILD_STANDALONE`, variable que seul le `Dockerfile` pose.
Vercel, qui a son propre format de sortie, construit exactement comme avant.

**La police est servie par nous.** Le fichier variable est versionné et chargé
par `next/font/local` : la construction ne dépend plus d'un service tiers, et
le navigateur non plus.

**Les variables d'environnement sont classées par moment.**
`GOR_FRAME_ANCESTORS` est une variable **de construction** : les en-têtes de
`next.config.ts` sont résolus pendant `next build` et figés dans le manifeste
des routes. `GOR_HOST_SECRET` est une variable **d'exécution** : le portier la
lit à chaque requête.

## Conséquences

Positives : une image de production de l'ordre de 200 Mo au lieu d'un
gigaoctet, qui ne contient ni source, ni pnpm, ni cache, et qui tourne sous un
utilisateur non privilégié. Un seul arbre de dépendances, quel que soit le
chemin. Le dev container, l'intégration continue et l'image partagent Node 24.

Négatives, à accepter : chaque personne de l'équipe doit lancer
`corepack enable` une fois, et toute branche ouverte qui touche
`package-lock.json` entrera en conflit — le fichier n'existe plus.

À revoir si : le projet gagne un second paquet et devient un vrai monorepo
pnpm, auquel cas le `pnpm-workspace.yaml` remonte à la racine et les contextes
de construction changent.
