# 12. N'avoir qu'un gestionnaire de paquets et qu'un fichier de verrouillage

- Statut : acceptée
- Date : 2026-12-06 — décision prise le 2026-12-01, consignée séparément ici
- Décideurs : l'équipe Tech
- Remplace, pour cette décision : [0004](./0004-docker-pnpm-vercel.md)

## Contexte

Le dépôt portait **deux fichiers de verrouillage**, `package-lock.json` et
`pnpm-lock.yaml`. Le `Dockerfile` faisait `npm ci`, et Vercel, lui, aurait
détecté `pnpm-lock.yaml` : deux arbres de dépendances possibles pour un seul
commit, donc une classe de pannes impossible à reproduire en local.

Sur une machine Windows gérée, un troisième écart s'ajoutait :
`pnpm run test` s'arrêtait sur `ERR_DLOPEN_FAILED`, l'Application Control
refusant de charger le binaire natif `.node` de Rollup.

## Options

1. **pnpm partout, un seul verrou**, version fixée dans `packageManager` et
   activée par Corepack. Même arbre en local, en intégration continue et
   dans l'image. Chaque personne doit lancer `corepack enable` une fois.
2. **npm partout.** Aussi cohérent, et sans Corepack à activer. Mais l'image
   et l'installation sont plus lentes, et il aurait fallu supprimer le
   verrou pnpm déjà utilisé par une partie de l'équipe.
3. **Laisser les deux et documenter.** Coût nul aujourd'hui, et une panne
   non reproductible le jour de la démonstration.

## Décision

Nous choisissons **pnpm partout**, avec `web/pnpm-lock.yaml` comme unique
verrou et la version exacte posée dans `packageManager`.

Rollup est remplacé par `@rollup/wasm-node` dans les `overrides` : il ne sert
qu'à Vitest, et la version WebAssembly n'a aucun binaire natif, donc plus
rien à bloquer. Le surcoût est de quelques centaines de millisecondes.

## Conséquences

- Positives : un seul arbre de dépendances quel que soit le chemin ; les
  tests tournent sur une machine d'entreprise verrouillée ; Vercel déduit le
  gestionnaire du verrou, sans configuration.
- Négatives, à accepter : `corepack enable` une fois par machine ; toute
  branche ouverte qui touche `package-lock.json` entrera en conflit, le
  fichier n'existant plus ; Rollup tourne en WebAssembly, donc un peu plus
  lentement.
- À revoir si : le projet gagne un second paquet et devient un vrai monorepo
  pnpm — `pnpm-workspace.yaml` remonte alors à la racine et les contextes de
  construction changent.
