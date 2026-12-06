# 11. Le déploiement : Vercel pour tout, et pourquoi pas les deux autres

- Statut : acceptée
- Date : 2026-12-06
- Décideurs : l'équipe Tech
- Remplace, pour cette décision : [0004](./0004-docker-pnpm-vercel.md)
- Adresse de production : <https://app-hackathon-xi.vercel.app/>
- Annexe : [sources et détail des offres](../deploiement.md)

## Contexte : sept contraintes

1. **Zéro euro.** Pas de carte bancaire, pas de palier payant, pas de crédit
   d'essai qui expire. Le lien doit répondre **jusqu'au 31 décembre 2026**
   sans que personne n'intervienne.
2. **Conteneur.** Le dépôt porte un `Dockerfile` et un `compose.yaml` qui
   doivent continuer à fonctionner en local, quel que soit l'hébergeur.
3. **API.** Une seule route serveur : `app/api/transcription`. Elle reçoit
   un fichier audio de trente secondes au plus et le relaie à Groq.
4. **Données.** Aucune base. Des fichiers JSON versionnés, lus au démarrage
   ([ADR 10](./0010-donnees-fichiers.md)). Rien à provisionner, rien à migrer.
5. **Front.** Next.js 16 en rendu serveur, avec des en-têtes de sécurité
   résolus à la construction.
6. **Secrets.** Une seule clé, `GROQ_API_KEY`. Elle ne doit jamais atteindre
   le navigateur ni le dépôt.
7. **IA.** Whisper pour la dictée, en direct. Les reformulations, elles,
   sont calculées hors ligne et versionnées — elles ne coûtent rien à
   l'exécution.

## Les critères, posés avant de regarder les offres

Pondérés de 1 à 5. L'ordre vient de l'énoncé : un lien qui ne répond pas le
jour de la démonstration fait perdre plus de points que n'importe quel
confort de développement.

| №   | Critère                                                            | Poids |
| --- | ------------------------------------------------------------------ | ----- |
| C1  | Le lien répond sans nous jusqu'au 31 décembre, sans mise en veille | 5     |
| C2  | Zéro euro, sans carte et sans dépassement facturable               | 5     |
| C3  | Next.js 16 en rendu serveur, sans adaptateur ni réécriture         | 4     |
| C4  | La clé reste côté serveur                                          | 4     |
| C5  | Mise en ligne depuis le dépôt, sans étape manuelle                 | 3     |
| C6  | Retour arrière immédiat vers la version précédente                 | 3     |
| C7  | Conditions d'utilisation respectées sans ambiguïté                 | 2     |

Total possible : **130**.

## Les options

Trois hébergeurs gratuits capables de servir du Next.js. Chiffres relevés le
**6 décembre 2026**, sources citées.

### Option A — Vercel, offre Hobby

Gratuite, sans carte. **100 Go** de transfert, **1 million** d'invocations de
fonction et **300 s** de durée maximale par fonction, par mois ; une
construction à la fois. Dépasser une limite **met la fonctionnalité en pause
pendant trente jours**. L'offre Hobby est réservée à un **usage personnel non
commercial**. _(Conditions Vercel, relevées novembre–décembre 2026.)_

Pour GOR : 100 Go et un million d'appels sont deux ordres de grandeur
au-dessus d'une démonstration. Les 300 s couvrent très largement un appel
Whisper sur trente secondes d'audio.

### Option B — Cloudflare Workers

Gratuite. **Requêtes statiques et bande passante illimitées**, puis
**100 000 requêtes par jour** côté Workers, **10 ms de temps processeur par
requête**, **128 Mo** de mémoire et **50 sous-requêtes** par invocation ;
500 constructions par mois. Les conditions **n'interdisent pas** l'usage
commercial. _(Limites Cloudflare, relevées octobre–novembre 2026.)_

Le point bloquant n'est pas une limite, c'est le chemin : **le rendu serveur
Next.js ne tourne plus sur Pages**. Il passe par Workers via `vinext`, encore
en bêta, ou par l'adaptateur OpenNext. C'est une migration, à faire à trois
semaines de l'échéance, sur un runtime qui n'est pas Node.

### Option C — Netlify, offre Free

Gratuite. Depuis le **4 septembre 2025**, les nouveaux comptes sont
facturés en crédits : **300 crédits par mois, plafond dur**, et **les sites
se mettent en pause à zéro**. Le barème est le même sur toutes les offres :
**15 crédits par déploiement de production**, 20 crédits par Go de bande
passante, 2 crédits par tranche de 10 000 requêtes. L'usage commercial n'est
pas restreint. _(Tarification Netlify, relevée novembre–décembre 2026.)_

Le calcul qui tue l'option : **15 crédits par déploiement** veut dire **vingt
déploiements de production par mois**, avant toute visite. Notre dépôt a reçu
dix fusions sur `develop` en quatre jours. Et quand les crédits tombent à
zéro, **le site s'arrête** — exactement ce que le critère C1 interdit.

## La notation

| Critère                          | Poids   | A · Vercel | B · Cloudflare | C · Netlify |
| -------------------------------- | ------- | ---------- | -------------- | ----------- |
| C1 Répond sans nous              | 5       | 5 → 25     | 5 → 25         | 2 → 10      |
| C2 Zéro euro                     | 5       | 5 → 25     | 5 → 25         | 4 → 20      |
| C3 Next.js 16 sans adaptateur    | 4       | 5 → 20     | 2 → 8          | 4 → 16      |
| C4 Clé côté serveur              | 4       | 5 → 20     | 5 → 20         | 5 → 20      |
| C5 Mise en ligne depuis le dépôt | 3       | 5 → 15     | 4 → 12         | 5 → 15      |
| C6 Retour arrière immédiat       | 3       | 5 → 15     | 4 → 12         | 4 → 12      |
| C7 Conditions sans ambiguïté     | 2       | 2 → 4      | 5 → 10         | 5 → 10      |
| **Total**                        | **130** | **124**    | **112**        | **103**     |

## Décision

**Vercel, offre Hobby, pour toutes les briques.** Il n'y a pas de répartition
à faire : le front, la route d'API et les données sont un seul déploiement
Next.js. Pas de base à héberger, pas de service séparé à réveiller.

L'architecture tient en une ligne : **un dépôt, un projet Vercel, un
déploiement.** `Root Directory` pointe sur `web/`, Node 24, et le
gestionnaire de paquets est déduit de `web/pnpm-lock.yaml` — raison pour
laquelle il ne doit rester qu'un seul fichier de verrouillage.

La raison, en une phrase : **Vercel est le seul des trois qui ne demande
aucune adaptation et dont rien ne s'arrête tout seul avant le 31 décembre.**
Il perd des points sur un seul critère, le moins pondéré, et c'est un risque
que nous nommons plus bas plutôt que de le cacher.

Le `Dockerfile` n'est pas abandonné pour autant : il sert le développement
local et garde la porte ouverte vers un hébergeur à conteneurs. Vercel
l'ignore, il construit avec son propre pipeline — c'est pourquoi la sortie
`standalone` n'est activée que par la variable `NEXT_BUILD_STANDALONE`, que
seul le `Dockerfile` pose.

## La stratégie

**Déclenchement.** Une fusion sur `main` déclenche la production ; toute
pull request produit un aperçu à son adresse. L'intégration continue tourne
avant, sur `node:24-trixie` : `lint`, `format:check`, `test`, `check:data`,
`build`. Un échec bloque la fusion, donc la production.

**Secrets.** `GROQ_API_KEY`, et elle seule, dans les variables
d'environnement du projet Vercel, portée sur Production et Preview. Jamais
préfixée `NEXT_PUBLIC_` : ce préfixe l'enverrait dans le paquet client. Un
seul fichier du dépôt la lit, `lib/server/transcription.ts`, et il ne tourne
que côté serveur. `.env.example` documente le nom sans la valeur. **Sans la
clé, l'application fonctionne** : le bouton de dictée disparaît, le
commercial écrit, le compte rendu sort pareil.

**Schéma de la base.** Il n'y en a pas, et c'est une décision, pas un oubli
([ADR 10](./0010-donnees-fichiers.md)). Les données sont des fichiers JSON
versionnés, un par entité. Le jour où une base devient nécessaire — le jour
où un statut doit survivre à la fermeture de l'onglet — le chargement est
**une table par fichier**, avec `scripts/import-fiches.mjs` en guise de
semis.

**IA.** Deux usages, deux régimes.

- _Hors ligne, versionné._ La passe de reformulation calcule les 157 phrases
  libres une fois par un modèle sur Groq et les fait contrôler par
  `scripts/garde-fou.mjs`, qui rejette toute phrase introduisant un chiffre
  ou un nom propre absent de l'original. **Elle ne déclenche aucun appel en
  production**, et sur la version déployée elle **n'a pas été lancée** :
  `data/reformulations.json` est vide, l'écran affiche les textes d'origine,
  réécrits à la main.
- _En direct, avec cache._ La dictée appelle Whisper. Les transcriptions
  sont mises en cache côté serveur — clé = empreinte SHA-256 des octets de
  l'audio et des indices de vocabulaire, cinquante entrées, une heure — et
  **l'écran affiche « Transcrit en direct » ou « Réponse en cache »**.
  L'en-tête `X-Transcription-Origine` porte la même information, vérifiable
  dans l'onglet réseau. Une entrée hors du cache suit le chemin complet. Le
  son n'est jamais conservé, seulement l'empreinte et le texte.

**Vérification.** Avant la démonstration : ouvrir le lien public, dérouler le
parcours principal, et faire une dictée **hors cache** pour prouver que
l'appel réel fonctionne. Les services Vercel ne se mettent pas en veille,
mais la première requête après une longue inactivité paie un démarrage à
froid : réveiller le lien dix minutes avant.

**Retour arrière.** Vercel garde les déploiements précédents : un retour
arrière se fait depuis le tableau de bord, en quelques secondes, sans
reconstruction. En dernier recours, `git revert` sur `main` reconstruit. Le
plan B de la démonstration reste une vidéo du parcours enregistrée **sur la
production**, pas en local.

## Conséquences

**Ce qui est sacrifié.**

- Le portage vers un hébergeur à conteneurs demandera du travail : Vercel a
  son propre format de sortie, et la sortie `standalone` du `Dockerfile`
  n'est pas testée en production.
- Les journaux sont conservés une heure sur l'offre Hobby. Aucun incident
  passé ne sera analysable après coup.
- Une seule construction à la fois : deux pull requests fusionnées coup sur
  coup se mettent en file.

**Les risques acceptés.**

- **L'usage non commercial.** L'offre Hobby est réservée au personnel et au
  non commercial. Ce projet est un travail de cours, sans revenu, sans
  publicité et sans client payant — mais il porte le nom d'une entreprise
  réelle. Nous l'assumons pour la durée de l'évaluation. Si Vercel le
  contestait, la bascule vers Cloudflare, deuxième au classement, prend un
  jour de travail et son offre n'interdit pas l'usage commercial.
- **Le démarrage à froid.** La première requête après une longue inactivité
  est lente. D'où la consigne de réveiller le lien avant de passer.
- **La dépendance à Groq.** Si l'API est indisponible le jour J, la dictée
  échoue. Le clavier reste, et le cache répond pour les entrées déjà vues.

**À revoir si :** le projet dépasse le cadre du cours — un vrai pilote chez
Givaudan, un revenu, ou une publicité. À ce moment-là, l'offre Hobby ne
convient plus et le choix se rejoue entre Vercel Pro et Cloudflare.

## Cohérence

Ce qui est écrit ici est ce qui tourne. Un seul élément doit être tenu à jour
à la main :

> **Adresse de production :** <https://app-hackathon-xi.vercel.app/>
>
> Vérifiée le 6 décembre 2026 : la page répond et sert la console CRM
> simulée avec le volet GOR.

Le reste est vérifiable dans le dépôt : `.github/workflows/ci.yml` pour les
cinq contrôles avant fusion, `next.config.ts` pour les en-têtes et la
variable `NEXT_BUILD_STANDALONE`, `.env.example` pour le nom du secret,
`web/data/json/` pour les données, `lib/server/transcription.ts` pour le seul
fichier qui connaît Groq.
