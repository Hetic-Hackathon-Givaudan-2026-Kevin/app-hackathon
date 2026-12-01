# GOR dans Salesforce — la marche à suivre

Ce dossier contient tout ce qui se déploie **dans** l'org Salesforce. Le reste
du dépôt est l'application GOR, qui tourne ailleurs.

```
force-app/main/default/
  classes/GorSession.cls          signe l'identité de l'utilisateur connecté
  classes/GorSessionTest.cls      les deux tests qui prouvent qu'elle le fait bien
  lwc/gorPanel/                   le volet : il demande un jeton, puis ouvre GOR
```

---

## Le principe de sécurité, en trois phrases

Salesforce sait qui est l'utilisateur. GOR ne le sait pas et ne doit jamais le
croire sur parole. Alors Apex **signe** l'identité avec un secret partagé, le
volet transporte cette signature, et GOR la **vérifie** avant d'ouvrir quoi que
ce soit.

Conséquence directe : quelqu'un qui ouvre l'URL de GOR sans passer par
Salesforce ne voit rien. Et quelqu'un qui bricole le jeton pour se faire passer
pour un autre commercial ne voit rien non plus, parce qu'il n'a pas le secret.

---

## Étape 1 — Créer l'org

Une **Developer Edition**, gratuite et permanente, sur
`developer.salesforce.com/signup`. Note bien le nom d'utilisateur : c'est une
adresse de courriel qui n'a pas besoin d'exister vraiment, mais le mot de passe
arrive sur une vraie boîte.

## Étape 2 — Déployer le secret partagé

Le secret vit dans l'org, jamais dans le code.

1. Setup → **Custom Settings** → New.
2. Label `GOR Config`, nom `GOR_Config`, type **Hierarchy**, visibilité
   **Protected**.
3. Sur ce paramètre, New in the Custom Fields section : un champ Texte de 255,
   nommé `Shared_Secret`.
4. Revenir sur le paramètre → **Manage** → New, et coller un secret d'au moins
   32 caractères aléatoires. Génère-le, ne l'invente pas :
   `openssl rand -base64 32`.

Garde ce secret de côté : il va aussi dans l'application, à l'étape 6.

## Étape 3 — Déclarer l'URL de confiance

Sans cette déclaration, Salesforce refuse d'afficher l'iframe. Ce n'est pas un
réglage facultatif, c'est la politique de sécurité de contenu qui fait son
travail.

1. Setup → **Trusted URLs** → New Trusted URL.
2. API Name `GOR`, URL `https://ton-app.vercel.app` — le domaine seul, sans
   chemin.
3. Cocher la directive **frame-src**. Cocher aussi **connect-src** si le volet
   doit appeler GOR en XHR plus tard.
4. Active.

## Étape 4 — Déployer le code

Avec Salesforce CLI, depuis ce dossier :

```bash
sf org login web --alias gor
sf project deploy start --source-dir force-app --target-org gor
sf apex run test --target-org gor --class-names GorSessionTest --result-format human
```

Sans la CLI, le Developer Console fait l'affaire pour la classe Apex, et le
composant se crée fichier par fichier — mais la CLI t'évitera une demi-heure.

## Étape 5 — Ajouter GOR à la barre d'utilitaires

1. Setup → **App Manager** → l'application **Sales** → Edit.
2. **Utility Items (Desktop Only)** → Add Utility Item → **GOR**.
3. Renseigner :
   - **Label** : `GOR`
   - **Icon** : au choix, `search` ou `opportunity`
   - **Panel Width** : `420`, **Panel Height** : `640`
   - **URL de l'application GOR** : `https://ton-app.vercel.app`, sans barre
     oblique finale
   - **Start Automatically** : décoché. Le volet s'ouvre quand le commercial
     le décide.
4. Save.

## Étape 6 — Fermer l'application

Côté GOR, pose la variable d'environnement avec **exactement le même secret**
qu'à l'étape 2 :

```bash
GOR_HOST_SECRET=le-meme-secret-qu-en-etape-2
```

Sur Vercel : Settings → Environment Variables → Production. Puis redéployer.

C'est cette variable, et elle seule, qui bascule GOR du mode démonstration au
mode intégré. Sans elle, l'application reste ouverte, ce qui est voulu pour
l'URL publique du prototype. Avec elle, le volet sous `/embed` ne s’ouvre
plus que sur présentation d'un jeton valide.

## Étape 7 — Vérifier que c'est bien fermé

Trois essais, dans cet ordre :

1. Ouvrir `https://ton-app.vercel.app/embed` **directement**, dans une
   fenêtre privée → **401 Accès refusé**. Si tu vois l'application, le secret
   n'est pas posé ou le déploiement n'a pas été repris.
2. Ouvrir Salesforce, cliquer sur GOR dans la barre → l'application s'affiche.
3. Regarder l'adresse de l'iframe après le chargement → **le jeton a disparu
   de l'URL**. C'est le portier qui l'a retiré, pour qu'il ne traîne ni dans
   l'historique ni dans les journaux.

---

## Ce que fait le jeton, en détail

```
eyJ1c2VyIjoi...  .  3n8dKq...
└── charge base64url ──┘ └── HMAC-SHA256 de la charge ──┘
```

La charge contient trois choses : `user` (l'identifiant Salesforce de
l'utilisateur), `org` (celui de l'organisation, qui devient notre `tenantId`)
et `exp` (l'expiration, à cinq minutes).

Quatre propriétés qui comptent :

- **La signature porte sur la chaîne base64url**, pas sur le JSON décodé. Apex
  et JavaScript sérialisent le JSON différemment ; en signant la chaîne
  encodée, les deux côtés signent exactement les mêmes octets.
- **La comparaison est en temps constant**, via `crypto.subtle.verify`. Un
  `===` sur une signature laisserait fuir de l'information par le temps de
  réponse.
- **Cinq minutes de validité.** Un jeton intercepté ne vaut presque rien, et
  il est de toute façon retiré de l'URL dès l'arrivée.
- **Il n'ouvre pas la session, il l'amorce.** GOR l'échange aussitôt contre sa
  propre session signée, valable trente minutes.

## Pourquoi un cookie, alors qu'on les évite ailleurs

Le volet est une iframe tierce, et les pages de GOR sont rendues côté serveur :
il n'y a pas de requête XHR à laquelle accrocher un en-tête `Authorization`.
Le cookie est donc le seul véhicule possible, et il est `httpOnly`, `Secure`,
`SameSite=None` et limité à trente minutes.

Le risque de requête inter-site qui en découle est couvert ailleurs : les
écritures passent par des server actions qui reconstruisent le contexte côté
serveur et revérifient le droit sur l'objet visé, et Next contrôle l'origine
des appels d'action. Le jour où GOR aura un vrai backend d'API, la session
redeviendra un jeton en mémoire.

## Ce qui reste à faire pour une vraie mise en production

Ce qui est ici suffit à une intégration réelle et défendable, mais pas à un
déploiement chez Givaudan. Il manque :

- un **ensemble d'autorisations** pour n'exposer GOR qu'aux commerciaux
  concernés ;
- les **objets `GOR_*`** et le type de notification personnalisée ;
- une **application connectée** et le flux OAuth, pour que GOR puisse lire
  Salesforce en retour — aujourd'hui, le flux ne va que dans un sens ;
- le tout empaqueté, pour que l'administrateur installe au lieu de déployer.
