# 13. Construire l'image Docker avec la sortie `standalone`, et elle seule

- Statut : acceptée
- Date : 2026-12-06 — décision prise le 2026-12-01, consignée séparément ici
- Décideurs : l'équipe Tech
- Remplace, pour cette décision : [0004](./0004-docker-pnpm-vercel.md)

## Contexte

L'image de production transportait toute la source et tout `node_modules`,
pour un poids de l'ordre du gigaoctet. Deux causes s'ajoutaient :

- il n'y avait **pas de `.dockerignore` dans `web/`**. Docker lit ce fichier
  à la racine du contexte de construction, et le contexte est `web/` : celui
  de la racine du dépôt ne s'appliquait pas. `COPY . .` embarquait donc le
  `node_modules` de la machine de développement, avec ses binaires compilés
  pour un autre système, par-dessus celui de l'image ;
- `next build` allait chercher la police chez Google à chaque construction,
  mettant une requête réseau sur le chemin critique de l'image et de
  l'intégration continue.

L'image doit rester utilisable en local sans gêner le déploiement Vercel, qui
a son propre format de sortie.

## Options

1. **Sortie `standalone`, activée par une variable que seul le `Dockerfile`
   pose.** Next trace les modules réellement atteints et n'embarque qu'eux.
   Vercel, qui ne lit pas le `Dockerfile`, construit exactement comme avant.
2. **Sortie `standalone` activée pour tout le monde**, dans
   `next.config.ts`. Plus simple à lire, mais change la sortie de Vercel
   sans raison et pour un bénéfice nul de son côté.
3. **Garder l'image complète** et se contenter du `.dockerignore`. Fait
   gagner l'essentiel du poids inutile, mais l'image continue de transporter
   la source et pnpm.

## Décision

Nous choisissons la **sortie `standalone` conditionnée à
`NEXT_BUILD_STANDALONE`**, variable posée par le seul `Dockerfile`. Un
`.dockerignore` est ajouté dans `web/`, et la police variable est versionnée
dans `app/fonts/` puis chargée par `next/font/local`.

## Conséquences

- Positives : une image de production de l'ordre de 200 Mo au lieu d'un
  gigaoctet, sans source, sans pnpm, sans cache, tournant sous un
  utilisateur non privilégié ; aucune requête réseau pendant la
  construction, donc une image et une intégration continue qui passent
  derrière un réseau d'école ou d'entreprise.
- Négatives, à accepter : deux chemins de construction coexistent, et celui
  du `Dockerfile` n'est pas celui qui sert en production — il est donc moins
  éprouvé ; la police est un fichier binaire de 45 ko dans le dépôt, avec sa
  licence SIL OFL jointe.
- À revoir si : l'hébergement passe sur un service à conteneurs. La sortie
  `standalone` devient alors le chemin de production et doit être couverte
  par l'intégration continue.
