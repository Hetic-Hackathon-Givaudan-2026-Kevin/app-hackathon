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

| Commande                           | Ce qu'elle fait                                      |
| ---------------------------------- | ---------------------------------------------------- |
| `pnpm run dev`                     | Serveur de développement                             |
| `pnpm run build` / `start`         | Construction et service de production                |
| `pnpm run lint`                    | ESLint                                               |
| `pnpm run format` / `format:check` | Prettier, **y compris le tri des classes Tailwind**  |
| `pnpm run test`                    | Tests unitaires (Vitest)                             |
| `pnpm run check:data`              | Cohérence des données JSON                           |
| `pnpm run data:import`             | Régénère les JSON depuis les fiches de l'équipe Data |
| `pnpm run test:e2e:integration`    | La console CRM simulée et le volet, de bout en bout  |
| `pnpm run verify`                  | Tout l'enchaînement, avant de pousser                |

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

### Rollup en WebAssembly

`package.json` remplace Rollup par `@rollup/wasm-node`. Rollup n'est utilisé
que par Vitest, et sa version native est un binaire `.node` non signé : sur
une machine Windows gérée, les politiques Application Control refusent de le
charger et `pnpm run test` s'arrête sur `ERR_DLOPEN_FAILED`. La version
WebAssembly n'a aucun binaire natif, donc plus rien à bloquer. Le surcoût est
de quelques centaines de millisecondes sur sept tests.

### Aucune requête réseau pendant la construction

La police venait de Google Fonts, et `next build` allait chercher sa
définition à chaque construction. Un réseau d'école ou d'entreprise qui bloque
`fonts.googleapis.com` faisait donc échouer l'image Docker et l'intégration
continue, avec un message qui ne ressemble pas à un problème de réseau.

Le fichier variable est maintenant versionné dans `app/fonts/` (45 ko, licence
SIL OFL 1.1 jointe) et chargé par `next/font/local`. La construction ne sort
plus du dépôt, et le navigateur ne va plus rien chercher chez un tiers.

## Déploiement Vercel

**En production : <https://app-hackathon-xi.vercel.app/>**

Le choix de l'hébergeur, les critères pondérés et la notation des options
sont dans l'[ADR 11](../docs/adr/0011-deploiement-vercel.md) et son
[annexe](../docs/deploiement.md).

Vercel ignore le `Dockerfile` : il construit avec son propre pipeline. Trois
réglages, une seule fois, dans Project Settings :

- **Root Directory** → `web`. Sans ça, Vercel cherche un `package.json` à la
  racine du dépôt et échoue.
- **Node.js Version** → 24.x, la même que l'intégration continue et le dev
  container. Node 20 est déprécié chez Vercel depuis le 1er octobre 2026.
  L'application n'a aucune variable d'environnement à renseigner : les données
  sont dans le dépôt et le volet n'a plus de portier.

Le gestionnaire de paquets est déduit de `web/pnpm-lock.yaml`. C'est la raison
pour laquelle il ne doit rester **qu'un seul** fichier de verrouillage dans le
dépôt.

## La structure

```
app/
  page.tsx              la console CRM simulée : où GOR s'affiche
  integration/          l'ancienne adresse de la console, qui redirige
  api/transcription/    le seul appel réseau du volet (voir openapi.yaml)

components/
  host/                 le décor CRM et le volet GOR
  embed/                l'intérieur du volet, un écran par fichier :
                        Analysis, ListScreen, PisteDetail,
                        PreparationDetail, PendantScreen, DebriefScreen

lib/
  pistes.ts             le modèle de piste : un sujet, plusieurs clients
  embed.ts              ce que le volet affiche, composé une fois
  embed-store.ts        statuts, sélection et navigation du volet
  crm.ts copilot.ts     lecture des données normalisées
  phrases.ts            la donnée brute rendue lisible (voir ci-dessous)
  horloge.ts            l'heure courante, pour les comptes à rebours
  rendezvous.ts         le temps restant, en fonctions pures
  prospects.ts          la veille marché : signaux publics, qualification
  approche.ts           les questions d'un premier contact
  ponts.ts              les deux ponts entre portefeuille et veille
  arguments.ts          les arguments de vente, chacun avec sa preuve
  besoins.ts            les sujets voisins d'un besoin déjà détecté
  rendezvous-store.ts   le rendez-vous : heure, canal, questions posées
  debrief-store.ts      le compte rendu d'après rendez-vous
  debrief-pdf.ts        le document transmis
  use-recorder.ts       l'enregistrement, tous navigateurs
  use-pip.ts            la fenêtre flottante de la visio
  server/transcription.ts   le seul fichier qui sait que Groq existe
```

Trois magasins, trois moments, et ils ne se tiennent pas la main :
`embed-store` sait où l'on est, `rendezvous-store` ce qui se passe pendant
l'échange, `debrief-store` ce qui s'est dit après. Le seul lien va du
rendez-vous vers le débrief, à la fin, dans un seul sens.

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

### ⚠️ Ce que `data:import` écrase aujourd'hui

La règle ci-dessus ne protège que **deux champs** : le `reasoning` d'une
justification et le couple `objective` / `blocker` d'un jeu de questions.

Depuis la PR #67, ce n'est plus suffisant. Les **descriptions d'opportunités
et les textes de signaux** ont été réécrits à la main en français clair — et
six raisonnements et quatre objectifs, rattachés au mauvais sujet, ont été
corrigés au passage. Ces textes-là viennent de la source, donc le script les
**réécrase** : relancer `pnpm run data:import` aujourd'hui annule ce travail
sans rien dire.

Tant que les corrections ne sont pas remontées dans
`data/source/fiches_clients_20.json`, la commande est **à ne pas lancer**. Le
script le rappelle au démarrage et demande une confirmation explicite :

```bash
pnpm run data:import            # s'arrête et explique
pnpm run data:import -- --force # passe outre, en connaissance de cause
```

C'est aussi la forme qu'aura le chargement Supabase : une table par fichier,
et ce même script en guise de semis.

## Conventions de style

Les classes Tailwind sont triées par le plugin officiel
`prettier-plugin-tailwindcss` : utilitaires de base d'abord, puis `sm:`, `md:`,
`lg:`, `xl:`. L'écriture est donc **mobile d'abord**, et l'ordre est garanti
par `pnpm run format:check` plutôt que par la discipline de chacun.

Les tailles de référence testées : 390, 768, 1024 et 1440 px.

## Le volet

Le volet est une surface, pas une page réduite. Il n'affiche ni l'identité du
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

Aucun composant ne connaît l'état du volet : c'est sa largeur réelle qui
décide, par requête de conteneur. Il n'y a donc rien à synchroniser entre les
deux, et aucune divergence possible.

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

### Comment GOR parle au commercial

Les données arrivent en langage de machine : `info_sought: "Objectifs du
client"`, `Faisabilité de « Poudre protéinée végétale »`, `confidence:
"moyenne"`. Affiché tel quel, c'est exact et illisible.

`lib/phrases.ts` est la couche de traduction, et **c'est de là que vient le ton
du produit**. Rien n'y touche aux données de l'équipe Data : ce sont des
fonctions pures, donnée brute en entrée, phrase en sortie, chacune couverte par
un test. Règle d'écriture : une phrase dit **ce que le commercial doit en
faire**, pas ce que le système a calculé. « Preuves solides » devient « Appuyé
sur des faits », et le survol explique quoi en faire.

Les champs à vocabulaire fermé — six valeurs pour `info_sought`, deux motifs
pour `to_verify` — passent par des gabarits : gratuit, instantané, identique à
chaque fois. Ce qui ne correspond à aucun motif est **renvoyé inchangé** plutôt
que mal réécrit. Pour les champs réellement libres, une passe de reformulation
par un modèle de langage est prévue, mais hors ligne, avec le résultat stocké
et relu — jamais dans le chemin de rendu. Voir
`docs/adr/0008-couche-de-phrases.md`.

Deux conséquences visibles ailleurs : `formatDate` écrit les dates en lettres,
donc tout l'écran suit ; et la numérotation des blocs suit l'ordre de lecture,
en une seule colonne, parce qu'en deux colonnes on lisait 3, 4, 1, 2.

#### La passe de reformulation

```bash
pnpm run modeles              # ce qui est disponible sur votre clé
pnpm run reformuler:simuler   # toute la chaîne, sans réseau ni clé
pnpm run reformuler           # pour de vrai, via GROQ_API_KEY
```

Les 157 phrases réellement libres — le « pourquoi » des questions, les
blocages, les raisonnements, les démarches suggérées — sont réécrites **une
fois** par un modèle sur Groq, et stockées dans `data/reformulations.json`. La
clé est la même que celle de la dictée, lue depuis `web/.env.local`
(`--env-file-if-exists`, donc l'intégration continue ne s'en inquiète pas).

**Le modèle n'est pas écrit en dur, et ce n'est pas un détail.** Le catalogue
de Groq bouge vite : `llama-3.3-70b-versatile` a été arrêté le 16 août 2026, et
la famille Llama entière avec. Le défaut est donc `openai/gpt-oss-120b`, le
remplaçant que Groq recommande, mais il se change sans toucher au code :

```bash
pnpm run reformuler -- --modele=qwen/qwen3.8-27b
# ou, durablement, dans web/.env.local :
#   GROQ_MODELE=qwen/qwen3.8-27b
```

`pnpm run modeles` interroge votre clé et liste ce qu'elle peut appeler. C'est
la seule source de vérité — ni une documentation, ni la mémoire de qui a écrit
le script. Et si le modèle demandé n'existe pas, la génération **s'arrête au
premier appel** en disant quoi faire, au lieu d'enchaîner 157 échecs
identiques.

Trois choses à savoir :

- **Rien n'est publié sans contrôle.** `scripts/garde-fou.mjs` rejette toute
  phrase qui introduit un nombre ou un nom propre absent de l'original, qui
  commence par « Voici », qui déborde ou qui n'est pas terminée. Une phrase
  rejetée garde `texte: null` et **l'original est affiché** ; sa `proposition`
  reste dans le fichier pour qu'on puisse juger. Le garde-fou a ses propres
  tests, dont trois cas d'invention réels.
- **Le fichier se corrige à la main.** Réécrivez un `texte`, il est servi tel
  quel ; remettez-le à `null`, l'original revient. C'est ce qui permet de
  livrer à Givaudan une sortie dont chaque phrase a été relue par un humain.
- **La fonctionnalité est additive.** Tant que le script n'a pas tourné, le
  fichier est vide et l'écran affiche exactement ce qu'il affichait avant.
  `mieuxDit()` ne peut pas faire disparaître de texte, et c'est testé.

Ce que le script ne touche pas : les vocabulaires fermés ci-dessus. Payer un
modèle pour faire moins bien qu'une table de six entrées n'aurait pas de sens.

### « À quoi ça sert ? »

Un bouton à côté du nom, dans l'en-tête du volet, ouvre `AideScreen` : ce que
l'outil fait en cinq moments, ce qu'il y a dans le moteur — d'où viennent les
données, comment un sujet remonte, comment les deux mondes se parlent, pourquoi
des règles plutôt qu'un modèle partout — et ce qu'il s'interdit. Les chiffres
cités y sont calculés, pas écrits en dur.

Il se superpose sans rien effacer : on le referme et on retrouve exactement
l'écran qu'on regardait. C'est pour ça que c'est un booléen à côté de la
navigation, et pas une vue de plus.

### « Parcours à tester »

Un second bouton dans l'en-tête, à côté du premier. Les deux répondent à des
questions différentes : « À quoi ça sert » dit **ce qu'est l'outil**,
« Parcours à tester » dit **quoi essayer maintenant**. Un commercial à qui on
ouvre GOR pour la première fois a besoin des deux, dans cet ordre.

Six parcours numérotés, chacun avec sa durée, les gestes dans l'ordre, et ce
que le parcours démontre. La durée est affichée parce que personne ne
commence quelque chose dont il ne sait pas combien de temps ça prend. Les
deux derniers sont ceux qu'on oublie de montrer : aller chercher dehors, et
réveiller ce qui dort dedans.

Les deux écrans s'excluent — ouvrir l'un referme l'autre — et aucun n'efface
l'écran qu'on regardait.

### La veille marché

GOR travaillait sur un portefeuille fermé : 20 clients, des signaux internes.
La vue **Veille marché** regarde dehors — des entreprises qui ne sont pas
clientes, repérées dans des sources publiques.

Trois règles, qui viennent toutes du même constat : en externe, la crédibilité
est beaucoup plus fragile qu'en interne.

- **Aucun signal sans lien.** Chaque élément porte sa source, sa date et son
  adresse, et le lien s'ouvre sur la page qui l'a publié. Un prospect qu'on ne
  peut pas vérifier n'est pas un prospect.
- **Aucune donnée personnelle.** Uniquement de l'information d'entreprise,
  jamais un profil ni une publication de personne. C'est aussi ce qui rend le
  filtre juridique de Givaudan simple à appliquer.
- **Ce qui est écarté est montré.** Les fournisseurs d'ingrédients sont des
  concurrents : ils sont **disqualifiés, pas pénalisés** — aucun barème ne doit
  pouvoir faire remonter Cargill ou Ingredion comme prospect. Et le portefeuille
  est dédoublonné, par le nom comme par le groupe.

**Les deux ponts avec le portefeuille** (`lib/ponts.ts`) sont ce qui
transforme deux fonctionnalités en un outil. Sur une fiche prospect, GOR montre
les clients déjà traités sur le même sujet, avec leur preuve datée — « on sait
faire » plutôt que « on pourrait ». Et dans l'autre sens, il remonte les
opportunités sans signal depuis plus d'un mois en leur associant un fait public
du même sujet : une réduction de sucre arrêtée sur « aucun objectif chiffré »,
et un concurrent qui annonce une gamme à moins 30 %.

Le rapprochement passe par une table d'équivalences écrite à la main — la
veille parle en thèmes, le CRM en catégories — et **sans aucun repli
générique** : si rien ne correspond vraiment, rien n'est remonté. La première
version avait un repli, et il proposait un article sur la crise des œufs pour
une réglementation sur les microplastiques.

**Convertir, pas seulement comprendre.** Les trois questions servent à
comprendre ; `lib/arguments.ts` sert à convaincre. Chaque argument de vente
porte sa preuve — ce que le prospect a annoncé lui-même, ce que fait le marché,
ou ce que Givaudan a déjà livré — et **nomme l'objection qu'il désamorce**,
parce qu'un commercial au téléphone ne lit pas une liste dans l'ordre : il va
chercher la réponse à ce qu'on vient de lui dire.

**Creuser les besoins d'un client existant.** `lib/besoins.ts` propose, à
partir d'un sujet déjà détecté, celui qui en découle : réduire le sucre amène
l'amertume des édulcorants, une base végétale amène le masquage. Ce sont des
**conséquences techniques**, pas des corrélations — le calcul de co-occurrence
a été fait et ne donne rien sur vingt clients, où chaque paire de sujets
n'apparaît qu'une fois. Afficher « 1 client sur 20 » comme une tendance serait
une statistique inventée ; une règle métier est discutable par un expert, ce
qu'une matrice de corrélation n'est pas.

Les questions d'un premier contact sont dans `lib/approche.ts`, séparées de
celles du portefeuille : un premier appel ne creuse pas un besoin, il valide un
signal, trouve qui décide et obtient la suite.

Le jeu de données de `data/json/prospects.json` est curé à la main, mais
**réel** : vraies entreprises, vraies annonces, vraies dates, liens qui
s'ouvrent. L'ingestion automatique par flux de presse et flux réglementaires se
branche sur le même modèle. Voir `docs/adr/0014-veille-marche.md` et `docs/adr/0015-ponts-portefeuille-veille.md`.

### Pendant le rendez-vous

Entre la préparation et le débrief, GOR n'existait pas. C'est pourtant là que
tout se joue : trois questions préparées dont une est oubliée, c'est un
commercial documenté, pas aidé.

Dans la préparation, un bloc porte l'heure du rendez-vous — **facultative**, et
sans elle tout fonctionne comme avant — puis deux boutons qui sont à la fois le
choix du canal et le démarrage : **Au téléphone** ou **En visio**. À l'approche
de l'heure, le bloc passe en sombre : c'est le seul moment où il réclame
l'attention.

Au téléphone, les questions prennent tout le volet, en grand, et l'écran reste
allumé (`lib/use-wake-lock.ts` — un téléphone posé sur la table s'éteint en
trente secondes sinon). En visio, elles partent dans une fenêtre flottante
maintenue au-dessus de Teams ou Zoom par le système : il n'y a rien à faire
« pour Teams », l'API Document Picture-in-Picture s'en charge.

Trois choses à savoir si vous touchez à cette partie :

- **La fenêtre flottante exige un geste pour s'ouvrir**, et ce geste ne survit
  pas à un changement d'écran. D'où le bouton explicite plutôt qu'une ouverture
  dans un effet, qui serait refusée une fois sur deux.
- **C'est un autre document.** Il n'hérite d'aucun style : `lib/use-pip.ts`
  recopie les feuilles de style et la classe de police posée par `next/font`,
  sinon les questions s'affichent en Times New Roman. Et le rendu passe par une
  **racine React à part** plutôt qu'un portail, pour ne pas dépendre de la
  façon dont React route les événements entre deux documents. Les deux
  affichages restent d'accord parce qu'ils lisent le même magasin.
- **Safari ne l'implémente pas** (Chrome, Edge et Opera depuis 2023, Firefox
  depuis la 151). Il y a donc toujours un repli dans le volet, et un bouton
  pour y basculer volontairement.

Terminer le rendez-vous ouvre le débrief, et les questions non marquées y
arrivent déjà déclarées « non posée ». C'est le seul endroit où le rendez-vous
écrit dans le débrief, et ça ne va que dans un sens. Voir
`docs/adr/0007-mode-pendant.md`, qui dit aussi pourquoi compter les doigts sur
un pavé tactile n'est pas réalisable.

### Le débrief d'après rendez-vous

Le commercial sort de réunion. Il a dix minutes dans sa voiture, pas une
demi-heure à son bureau. L'écran de débrief reprend les questions qu'il avait
préparées, une réponse par question, et il peut **dicter** au lieu d'écrire.

Trois règles portent cette partie, et elles sont dans le code :

- **Le clavier est le socle, la voix est un raccourci.** La zone de texte
  fonctionne sans micro, sans clé d'API et sans réseau. Le bouton de dictée ne
  fait que la remplir. S'il échoue, il le dit et s'efface ; rien n'est perdu.
- **Rien ne se valide.** Chaque réponse s'enregistre seule dès qu'elle change.
  Fermer l'onglet entre deux questions est le cas normal.
- **Une question non posée se déclare.** Elle ne reste pas vide, elle est
  marquée, et elle figure dans le document sous « ce qui reste à obtenir ».
  C'est ce qui empêche un lecteur de prendre un silence pour une réponse.

Un piège à connaître si vous touchez aux en-têtes : la politique de
permissions doit dire `microphone=(self)`. Avec la liste vide, `microphone=()`,
le navigateur refuse l'accès au micro **sans jamais afficher la demande de
permission** — la dictée est morte et rien n'explique pourquoi. Un test de
bout en bout vérifie cet en-tête.

L'enregistrement s'arrête tout seul à trente secondes, et la durée est
re-vérifiée côté serveur : un minuteur de navigateur se fait suspendre, pas le
serveur. Le format n'est jamais supposé — Chrome produit du `webm/opus`,
Safari du `mp4/aac`, et Whisper accepte les deux, donc on envoie ce que le
navigateur a produit sans rien convertir.

La transcription passe par `GROQ_API_KEY` (voir `.env.example`). **Sans cette
clé, l'application fonctionne** : le bouton de dictée disparaît, le commercial
écrit, et le PDF sort pareil. Aucun fichier audio n'est conservé : on
transcrit, on garde le texte, on jette le son.

#### Le cache, et pourquoi il est visible

Deux fois le même enregistrement, c'est deux fois la même réponse. Le serveur
la garde, et **l'écran dit laquelle des deux choses s'est passée** : un appel
réel à Whisper, ou une réponse déjà connue.

- **La clé est une empreinte SHA-256 des octets de l'audio et des indices de
  vocabulaire.** Deux enregistrements différents, même sur les mêmes mots, ne
  se confondent pas : un cache approximatif mettrait la transcription d'un
  vocal dans le compte rendu d'un autre, et personne ne le verrait avant que
  le document parte chez le client.
- **Le son n'est jamais gardé**, seulement l'empreinte et le texte. On ne
  remonte pas d'une empreinte à une voix.
- **Le cache vit dans la mémoire du processus.** Sur un hébergement sans
  serveur, chaque instance a le sien et une instance froide démarre vide. Il
  accélère une session de travail, pas l'ensemble des utilisateurs, et rien
  ne survit à un redéploiement. Un cache partagé demanderait un service de
  stockage — la dépendance que l'[ADR 10](../docs/adr/0010-donnees-fichiers.md) a
  choisi de ne pas prendre.
- Cinquante entrées au plus, une heure de durée de vie, éviction de la plus
  ancienne non relue.

L'indicateur n'est pas de l'instrumentation : **une couche d'IA dont on ne
peut pas savoir si elle a tourné n'est pas vérifiable.** La même information
part dans l'en-tête `X-Transcription-Origine`, donc elle se contrôle dans
l'onglet réseau sans croire l'écran sur parole. Pour voir le chemin complet,
il suffit de dicter autre chose.

### Les points de rupture mesurent le volet, pas l'écran

Le volet a longtemps vécu dans une iframe, et `md:` mesurait alors la largeur
du cadre — c'est-à-dire la sienne. Ça marchait, mais par accident. Monté dans
la page du CRM, `md:` mesurerait l'écran, et le rail des pistes apparaîtrait
dans un volet de 400 px ouvert sur un grand moniteur.

La mise en page utilise donc des **requêtes de conteneur** : `@container` sur
la racine du volet, et des variantes `@3xl:` et `@5xl:` qui gardent exactement
les mêmes seuils qu'avant — 768 px et 1024 px — mais mesurés sur le volet.

### La navigation est un état

Pour la même raison, le volet ne navigue plus par URL. Un lien ferait quitter
la page du commercial : cliquer sur une piste déchargerait le tableau de bord
derrière. Trois champs dans `lib/embed-store.ts` suffisent — la vue, la piste
ouverte, la préparation ouverte — et le test de bout en bout vérifie que
l'URL de l'hôte ne change pas une seule fois de tout le parcours.
