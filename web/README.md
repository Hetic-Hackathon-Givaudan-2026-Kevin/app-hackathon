# Givaudan Opportunity Radar

Copilote commercial : détecter les opportunités sur un portefeuille, dire
d'où elles sortent, préparer les échanges. GOR n'est pas une plateforme de
plus — c'est un volet qui s'ouvre **dans** le CRM que le commercial a déjà
sous les yeux.

Le projet ne contient donc que ça : une console CRM simulée, et le volet
réel qui s'y ouvre.

```bash
corepack enable       # une seule fois : pnpm à la version du projet
cd web                # toutes les commandes se lancent depuis web/
pnpm install
pnpm run dev          # http://localhost:3000
pnpm run verify       # lint + format + tests + cohérence des données + build
```

## Les commandes

| Commande                           | Ce qu'elle fait                                         |
| ---------------------------------- | ------------------------------------------------------- |
| `pnpm run dev`                     | Serveur de développement                                |
| `pnpm run build` / `start`         | Construction et service de production                   |
| `pnpm run lint`                    | ESLint                                                  |
| `pnpm run format` / `format:check` | Prettier, **y compris le tri des classes Tailwind**     |
| `pnpm run test`                    | Tests unitaires (Vitest)                                |
| `pnpm run check:data`              | Cohérence des données JSON                              |
| `pnpm run data:import`             | Régénère les JSON depuis les fiches de l'équipe Data    |
| `pnpm run test:e2e:securite`       | Le portier, sur un serveur lancé avec `GOR_HOST_SECRET` |
| `pnpm run test:e2e:integration`    | La console CRM simulée et le volet, de bout en bout     |
| `pnpm run verify`                  | Tout l'enchaînement, avant de pousser                   |

## Docker

L'application se lance depuis la racine du dépôt, pas depuis `web/` :

```bash
docker compose up --build                           # développement, rechargement à chaud
docker compose --profile prod up --build web-prod   # l'image de production
```

Les deux servent sur <http://localhost:3000>. Nommer `web-prod` dans la
seconde commande est volontaire : c'est ce qui empêche les deux services de
démarrer ensemble et de se disputer le port.

L'image de production utilise la sortie `standalone` de Next — Next trace les
modules réellement atteints et n'embarque qu'eux, ce qui fait passer le
serveur de 753 Mo de `node_modules` à 64 Mo. Cette sortie n'est activée que
par le `Dockerfile`, via `NEXT_BUILD_STANDALONE` : le déploiement Vercel, qui
a son propre format, n'est pas touché.

### Les deux variables ne se posent pas au même moment

| Variable              | Quand            | Pourquoi                                                                           |
| --------------------- | ---------------- | ---------------------------------------------------------------------------------- |
| `GOR_FRAME_ANCESTORS` | **construction** | Les en-têtes de `next.config.ts` sont figés dans le manifeste pendant `next build` |
| `GOR_HOST_SECRET`     | **exécution**    | Le portier la lit à chaque requête                                                 |

Passer `GOR_FRAME_ANCESTORS` à l'exécution ne produit aucune erreur : le
domaine Salesforce est simplement absent de la politique de sécurité, et
l'iframe est refusée par le navigateur sans que rien ne l'explique. Elle est
donc un `ARG` du `Dockerfile` et un `build.args` de Compose.

### Aucune requête réseau pendant la construction

La police venait de Google Fonts, et `next build` allait chercher sa
définition à chaque construction. Un réseau d'école ou d'entreprise qui bloque
`fonts.googleapis.com` faisait donc échouer l'image Docker et l'intégration
continue, avec un message qui ne ressemble pas à un problème de réseau.

Le fichier variable est maintenant versionné dans `app/fonts/` (45 ko, licence
SIL OFL 1.1 jointe) et chargé par `next/font/local`. La construction ne sort
plus du dépôt, et le navigateur ne va plus rien chercher chez un tiers.

## Déploiement Vercel

Vercel ignore le `Dockerfile` : il construit avec son propre pipeline. Trois
réglages, une seule fois, dans Project Settings :

- **Root Directory** → `web`. Sans ça, Vercel cherche un `package.json` à la
  racine du dépôt et échoue.
- **Node.js Version** → 24.x, la même que l'intégration continue et le dev
  container. Node 20 est déprécié chez Vercel depuis le 1er octobre 2026.
- **Environment Variables** → `GOR_FRAME_ANCESTORS` et, si le volet doit être
  fermé, `GOR_HOST_SECRET`. Un changement de variable demande un redéploiement :
  c'est ce qui refait le build, donc ce qui fait prendre `GOR_FRAME_ANCESTORS`.

Le gestionnaire de paquets est déduit de `web/pnpm-lock.yaml`. C'est la raison
pour laquelle il ne doit rester **qu'un seul** fichier de verrouillage dans le
dépôt.

## La structure

```
app/
  page.tsx            la console CRM simulée : où GOR s'affiche
  embed/              le volet servi dans le CRM, protégé par le portier
  integration/        l'ancienne adresse de la console, qui redirige

components/
  host/               le décor CRM et le volet GOR
  embed/              l'intérieur du volet : analyse, pistes, préparations

lib/
  pistes.ts           le modèle de piste : un sujet, plusieurs clients
  embed.ts            ce que le serveur compose pour le volet
  embed-store.ts      les statuts décidés par le commercial, côté navigateur
  host/session.ts     vérification du jeton signé par l'hôte (+ tests)
  host/claims.ts      le seul endroit où naît un contexte d'appel
  ports/context.ts    qui demande, dans quelle organisation

proxy.ts              le portier : aucune entrée sans session vérifiée
salesforce/           ce qui se déploie dans l'org : Apex + LWC + marche à suivre
```

## Les deux modes

L'application a un seul interrupteur, la variable `GOR_HOST_SECRET` :

- **sans elle** — mode démonstration. Les espaces sont ouverts, ce qui est
  voulu pour l'URL publique du prototype.
- **avec elle** — mode intégré. `/embed` ne s'ouvre plus que sur présentation
  d'un jeton signé par Salesforce, échangé contre une session de trente
  minutes.

Il n'y a pas de seconde case à cocher qu'on pourrait oublier. Le détail du
mécanisme et la marche à suivre dans l'org sont dans
[`salesforce/README.md`](./salesforce/README.md).

## Les données

La source est `data/source/fiches_clients_20.json`, livrée par l'équipe Data :
vingt fiches consolidées, une par client. L'application, elle, lit sept
fichiers normalisés dans `data/json/` — un par entité.

```bash
pnpm run data:import   # fiches consolidées → fichiers normalisés, puis contrôle
```

Trois règles tiennent ce pont :

- **La source n'est jamais modifiée.** `data/source/` est exclu de Prettier :
  les fichiers restent tels qu'ils ont été reçus, et leur empreinte reste
  vérifiable.
- **Les textes écrits à la main survivent.** Le raisonnement d'une
  justification et l'objectif d'un jeu de questions n'existent pas dans la
  source ; pour les entités déjà présentes, le script conserve l'existant et
  ne l'écrase jamais. Pour les nouvelles, il compose depuis les champs réels
  et affiche leur nombre à relire.
- **Les compteurs sont recalculés**, jamais recopiés : `pnpm run check:data`
  les recompte depuis les listes, donc les deux ne peuvent pas diverger.

C'est aussi la forme qu'aura le chargement Supabase : une table par fichier,
et ce même script en guise de semis.

## Conventions de style

Les classes Tailwind sont triées par le plugin officiel
`prettier-plugin-tailwindcss` : utilitaires de base d'abord, puis `sm:`, `md:`,
`lg:`, `xl:`. L'écriture est donc **mobile d'abord**, et l'ordre est garanti
par `pnpm run format:check` plutôt que par la discipline de chacun.

Les tailles de référence testées : 390, 768, 1024 et 1440 px.

## Le volet

`/embed` est une surface, pas une page réduite. Il n'affiche ni l'identité du
commercial — le CRM la connaît — ni le portefeuille client — le CRM le
possède. Il ne montre que ce que le CRM n'a pas : les pistes détectées, les
informations sur lesquelles elles s'appuient, et les questions à poser.

À l'ouverture, il montre d'abord le calcul : les sources lues l'une après
l'autre — Salesforce pour les comptes autorisés, Pegasus pour la
qualification et l'historique, Atlas pour le suivi technique, la veille pour
le marché — puis le rapprochement des signaux et la qualification des pistes.
Les nombres affichés sont comptés dans les données, et le nombre de sujets
**déclassés** faute de preuves est dit aussi : ce que GOR ne remonte pas
compte autant que ce qu'il remonte.

Trois vues : les pistes à explorer, les préparations produites, et
l'historique des pistes mises de côté ou écartées — aucune n'est supprimée.

### Deux états, une seule mise en page

| État        | Taille                         | Ce qu'on voit                                                             |
| ----------- | ------------------------------ | ------------------------------------------------------------------------- |
| **Ancré**   | 400 px, coin bas gauche        | Les trois vues en pastilles, la liste, puis le détail. Une colonne        |
| **Agrandi** | 1140 px centrés, fond assombri | La colonne des pistes avec ses compteurs et ses filtres, le détail à côté |

Aucun composant ne connaît l'état du volet : c'est la largeur réelle du cadre
qui décide, par les points de rupture habituels. Il n'y a donc rien à
synchroniser entre les deux, et aucune divergence possible.

### Le dimensionnement

Le volet ne dépasse jamais l'écran : sa hauteur et sa largeur sont des `min()`
entre la taille souhaitée et ce que l'écran laisse, en `dvh` plutôt qu'en
`vh` — sur mobile, la barre d'adresse se rétracte et `100vh` déborde. Le
centrage de la superposition se fait par `inset-0 m-auto`, et non par
`translate`, que Motion utilise déjà pour l'animation d'entrée.

### Le défilement

Chaque colonne défile pour son compte, avec `overscroll-contain` : arrivé en
bas d'une liste, la molette s'arrête là au lieu de faire glisser le CRM
derrière. Pendant la superposition, le défilement de l'hôte est en plus gelé,
puis restauré exactement comme il était.

### Le pont de messages

Un événement clavier déclenché dans une iframe ne remonte pas à la page qui
l'héberge. Sans pont, Échap ne ferait rien dès que l'utilisateur a cliqué dans
GOR. Le volet envoie donc un `postMessage` explicite, et l'hôte vérifie **deux
choses** avant d'y répondre : l'origine du message et la fenêtre émettrice.
Sans ces contrôles, n'importe quel cadre de la page pourrait piloter le volet.

En production, l'origine de l'hôte est celle de Salesforce : elle devra être
transmise au composant Lightning, jamais devinée.
