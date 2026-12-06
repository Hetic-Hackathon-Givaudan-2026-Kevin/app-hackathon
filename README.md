# app-hackathon — Givaudan Opportunity Radar

Projet du Challenge Sales de Givaudan (HETIC). Une équipe de six : deux PM,
trois à la Data, un au développement.

Le produit livré est **Opportunity Radar** : un copilote commercial qui
détecte les sujets méritant un rendez-vous sur un portefeuille de clients,
dit sur quoi il s'appuie, prépare l'échange, accompagne pendant, et fabrique
le compte rendu après. Il ne s'installe pas à côté du CRM, il s'ouvre dedans.

**En production : <https://app-hackathon-xi.vercel.app/>**

## Lancer le projet

Deux chemins, au choix, qui servent tous les deux sur <http://localhost:3000>.

**Avec Node directement** — le plus rapide pour développer :

```bash
corepack enable        # une seule fois : pnpm à la version du projet
cd web
pnpm install
pnpm run dev
```

**Avec Docker** — depuis la racine du dépôt, pas depuis `web/` :

```bash
docker compose up --build                           # développement, rechargement à chaud
docker compose --profile prod up --build web-prod   # l'image de production
```

Nommer `web-prod` dans la seconde commande est volontaire : c'est ce qui
empêche les deux services de démarrer ensemble et de se disputer le port.

**Rien à configurer pour démarrer.** Les données sont dans le dépôt, il n'y a
pas de base à provisionner et aucune variable d'environnement n'est
obligatoire. La dictée du débrief demande une clé Groq — sans elle,
l'application fonctionne et le bouton de dictée disparaît.

## Vérifier

```bash
cd web
pnpm run verify                   # lint, format, tests, cohérence des données, build
pnpm run test:e2e:integration     # le parcours complet, serveur déjà démarré
```

C'est ce que lance l'intégration continue sur chaque pull request, dans la
même image Node que le dev container.

## La structure du dépôt

```
web/                     l'application Next : la console CRM simulée et le volet
  app/                   les pages et la seule route serveur
  components/host/       le décor du CRM et le cadre du volet
  components/embed/      les écrans du volet, un par fichier
  lib/                   la logique métier, en TypeScript pur, sans React
  data/source/           les fiches livrées par l'équipe Data, jamais modifiées
  data/json/             ce que l'application lit, un fichier par entité
  scripts/               import des données, contrôles, passe de reformulation
  tests/e2e/             le parcours de bout en bout
  AGENTS.md              les règles que suit un assistant de code sur ce dépôt

docs/                    la documentation du projet (voir ci-dessous)
.github/                 modèles de tickets et de PR, CODEOWNERS, intégration continue
.devcontainer/           l'environnement de développement reproductible
compose.yaml             les deux services Docker, développement et production
openapi.yaml             le contrat de la seule route servie
```

## La documentation

| Où                                               | Ce qu'on y trouve                                                                                                      |
| ------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------- |
| [`web/README.md`](./web/README.md)               | Ce que fait le produit, écran par écran, et les détails d'implémentation                                               |
| [`docs/adr/`](./docs/adr/README.md)              | **Pourquoi** chaque choix technique a été fait, à la date où il l'a été                                                |
| [`docs/deploiement.md`](./docs/deploiement.md)   | Critères pondérés, notation des hébergeurs, stratégie d'exploitation                                                   |
| [`docs/retrospectives/`](./docs/retrospectives/) | Ce qui s'est passé : la [collaboration](./docs/retrospectives/collaboration.md) et [l'IA](./docs/retrospectives/ia.md) |
| [`openapi.yaml`](./openapi.yaml)                 | Le contrat de `POST /api/transcription`                                                                                |

Les ADR disent ce qui a été décidé, les rétrospectives ce qui s'est passé.
**On ne réécrit pas un ADR : on en écrit un nouveau et on marque l'ancien
remplacé.**

## Ce que le projet n'a pas, et pourquoi

Trois décisions valent d'être connues avant de lire le code, parce qu'elles
expliquent ce qu'on ne trouvera pas :

- **Pas de base de données.** Les données sont des fichiers JSON versionnés,
  un par entité ([ADR 10](./docs/adr/0010-donnees-fichiers.md)). La forme est
  celle d'une base — une table par fichier le jour où elle arrive.
- **Pas de back-end séparé.** La logique métier vit dans `web/lib/`, en
  TypeScript pur ([ADR 16](./docs/adr/0016-pas-de-backend-separe.md)).
- **Pas d'iframe.** Le volet est monté dans la page du CRM
  ([ADR 5](./docs/adr/0005-retrait-iframe.md)), ce qui explique qu'il navigue
  par état et non par URL.

## Conventions

Branches de fonctionnalité, fusion sur `develop`, rien poussé directement sur
`main`. Une pull request par sujet, relue, et l'intégration continue doit
passer avant la fusion. Les tickets suivent les modèles de
[`.github/ISSUE_TEMPLATE/`](./.github/ISSUE_TEMPLATE/).

Le code et la documentation sont en français — y compris les noms de
fonctions de la couche métier. C'est délibéré : le vocabulaire du produit est
celui du commercial qui l'utilise.
