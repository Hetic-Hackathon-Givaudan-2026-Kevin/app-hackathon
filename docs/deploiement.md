# Le déploiement : critères, notation et stratégie

Annexe de l'[ADR 11](./adr/0011-deploiement-vercel.md), qui porte la
décision. Ce document porte ce qui ne tient pas dans une page d'ADR : les
critères pondérés, la notation détaillée des trois hébergeurs, et la
stratégie d'exploitation.

## Les sept contraintes

1. **Zéro euro.** Pas de carte, pas de palier payant, pas de crédit d'essai
   qui expire. Le lien répond **jusqu'au 31 décembre 2026** sans
   intervention.
2. **Conteneur.** Le `Dockerfile` et le `compose.yaml` doivent continuer à
   fonctionner en local, quel que soit l'hébergeur.
3. **API.** Une seule route serveur, `app/api/transcription`. Elle reçoit un
   fichier audio de trente secondes au plus et le relaie à Groq.
4. **Données.** Aucune base. Des fichiers JSON versionnés, lus au démarrage
   ([ADR 10](./adr/0010-donnees-fichiers.md)).
5. **Front.** Next.js 16 en rendu serveur, avec des en-têtes de sécurité
   résolus à la construction.
6. **Secrets.** Une seule clé, `GROQ_API_KEY`, qui ne doit jamais atteindre
   le navigateur ni le dépôt.
7. **IA.** Whisper pour la dictée, en direct et avec cache. Les
   reformulations sont calculées hors ligne et versionnées : elles ne
   coûtent rien à l'exécution.

## Les critères, posés avant de regarder les offres

L'ordre vient de l'énoncé : un lien qui ne répond pas le jour de la
démonstration fait perdre plus de points que n'importe quel confort de
développement.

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

## Les trois offres

Chiffres relevés le **6 décembre 2026**.

### Vercel, offre Hobby

Gratuite, sans carte. **100 Go** de transfert, **1 million** d'invocations de
fonction, **300 s** de durée maximale par fonction et par mois ; une
construction à la fois. Dépasser une limite **met la fonctionnalité en pause
pendant trente jours**. L'offre est réservée à un **usage personnel non
commercial**. _(Conditions Vercel, relevées novembre–décembre 2026.)_

Pour GOR, 100 Go et un million d'appels sont deux ordres de grandeur au-dessus
d'une démonstration, et 300 s couvrent très largement un appel Whisper sur
trente secondes d'audio.

### Cloudflare Workers

Gratuite. **Requêtes statiques et bande passante illimitées**, puis
**100 000 requêtes par jour** côté Workers, **10 ms de temps processeur par
requête**, **128 Mo** de mémoire, **50 sous-requêtes** par invocation et 500
constructions par mois. Les conditions **n'interdisent pas** l'usage
commercial. _(Limites Cloudflare, relevées octobre–novembre 2026.)_

Le point bloquant n'est pas une limite mais un chemin : **le rendu serveur
Next.js ne tourne plus sur Pages**. Il passe par Workers via `vinext`, encore
en bêta, ou par l'adaptateur OpenNext. C'est une migration, sur un _runtime_
qui n'est pas Node, à trois semaines de l'échéance.

### Netlify, offre Free

Gratuite. Depuis le **4 septembre 2025**, les nouveaux comptes sont facturés
en crédits : **300 crédits par mois, plafond dur**, et **les sites se mettent
en pause à zéro**. Le barème est le même sur toutes les offres : **15 crédits
par déploiement de production**, 20 crédits par Go de bande passante,
2 crédits par tranche de 10 000 requêtes. L'usage commercial n'est pas
restreint. _(Tarification Netlify, relevée novembre–décembre 2026.)_

Le calcul qui élimine l'option : 15 crédits par déploiement, soit **vingt
déploiements de production par mois** avant toute visite. Le dépôt a reçu dix
fusions en quatre jours.

## La notation

| Critère                          | Poids   | Vercel  | Cloudflare | Netlify |
| -------------------------------- | ------- | ------- | ---------- | ------- |
| C1 Répond sans nous              | 5       | 5 → 25  | 5 → 25     | 2 → 10  |
| C2 Zéro euro                     | 5       | 5 → 25  | 5 → 25     | 4 → 20  |
| C3 Next.js 16 sans adaptateur    | 4       | 5 → 20  | 2 → 8      | 4 → 16  |
| C4 Clé côté serveur              | 4       | 5 → 20  | 5 → 20     | 5 → 20  |
| C5 Mise en ligne depuis le dépôt | 3       | 5 → 15  | 4 → 12     | 5 → 15  |
| C6 Retour arrière immédiat       | 3       | 5 → 15  | 4 → 12     | 4 → 12  |
| C7 Conditions sans ambiguïté     | 2       | 2 → 4   | 5 → 10     | 5 → 10  |
| **Total**                        | **130** | **124** | **112**    | **103** |

## La stratégie

**Déclenchement.** Une fusion sur `main` déclenche la production ; toute
pull request produit un aperçu à son adresse. L'intégration continue tourne
avant, sur `node:24-trixie` : `lint`, `format:check`, `test`, `check:data`,
`build`. Un échec bloque la fusion, donc la production.

**Secrets.** `GROQ_API_KEY`, et elle seule, dans les variables
d'environnement du projet Vercel, sur Production et Preview. Jamais préfixée
`NEXT_PUBLIC_` : ce préfixe l'enverrait dans le paquet client. Un seul
fichier du dépôt la lit, `lib/server/transcription.ts`, marqué `server-only`.
`.env.example` documente le nom sans la valeur. **Sans la clé, l'application
fonctionne** : le bouton de dictée disparaît, le commercial écrit, et le
compte rendu sort pareil.

**Schéma de la base.** Il n'y en a pas, et c'est une décision
([ADR 10](./adr/0010-donnees-fichiers.md)). Le jour où une base devient
nécessaire, le chargement est **une table par fichier** de
`web/data/json/`, avec `scripts/import-fiches.mjs` en guise de semis.

**IA.** Deux usages, deux régimes.

- _Hors ligne, versionné._ La passe de reformulation calcule les 157 phrases
  libres une fois, les fait contrôler par `scripts/garde-fou.mjs` — qui
  rejette toute phrase introduisant un chiffre ou un nom propre absent de
  l'original — puis les stocke pour relecture. **Elle ne déclenche aucun
  appel en production**, et sur la version déployée elle **n'a pas été
  lancée** : `data/reformulations.json` est vide, l'écran affiche les textes
  d'origine, réécrits à la main.
- _En direct, avec cache._ La dictée appelle Whisper. Les transcriptions
  sont mises en cache côté serveur, clé = empreinte SHA-256 des octets et
  des indices de vocabulaire, cinquante entrées, une heure. **L'écran dit si
  la réponse vient du cache ou d'un appel neuf**, et l'en-tête
  `X-Transcription-Origine` porte la même information. Une entrée hors du
  cache suit le chemin complet.

**Vérification.** Avant une démonstration : ouvrir le lien public, dérouler
le parcours principal, et faire une dictée **hors cache** pour prouver que
l'appel réel fonctionne. Les services Vercel ne se mettent pas en veille,
mais la première requête après une longue inactivité paie un démarrage à
froid : réveiller le lien dix minutes avant.

**Retour arrière.** Vercel garde les déploiements précédents : le retour
arrière se fait depuis le tableau de bord, en quelques secondes, sans
reconstruction. En dernier recours, `git revert` sur `main` reconstruit. Le
plan B reste une vidéo du parcours enregistrée **sur la production**, pas en
local.

## Cohérence

Ce qui est écrit ici est ce qui tourne. Un seul élément se tient à jour à la
main :

> **Adresse de production :** <https://app-hackathon-xi.vercel.app/>
>
> Vérifiée le 6 décembre 2026 : la page répond et sert la console CRM
> simulée avec le volet GOR.

Le reste est vérifiable dans le dépôt : `.github/workflows/ci.yml` pour les
cinq contrôles avant fusion, `web/next.config.ts` pour les en-têtes et
`NEXT_BUILD_STANDALONE`, `web/.env.example` pour le nom du secret,
`web/data/json/` pour les données, `web/lib/server/transcription.ts` pour le
seul fichier qui connaît Groq.

**La vérification qui compte.** Ce document décrit le dépôt ; Vercel sert le
dernier commit fusionné sur `main`. Les deux ne disent la même chose que si
la production est à jour. Avant toute démonstration :

1. `main` contient bien le commit qui porte ces documents ;
2. le déploiement Vercel correspondant est en ligne, pas un précédent ;
3. l'indicateur de cache apparaît après une dictée — c'est le signe le plus
   simple que la version déployée est celle que ce document décrit.
