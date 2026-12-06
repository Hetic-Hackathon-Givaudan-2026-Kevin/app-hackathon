# Les décisions d'architecture

Une décision coûteuse à défaire, un ADR. Dans le dépôt, à côté du code, relu
en pull request. Contexte, options, décision, conséquences. **On ne réécrit
pas un ADR accepté : on en écrit un nouveau et on met le statut de l'ancien
à « remplacée par NNNN ».** Les numéros ne sont jamais réattribués.

Le squelette est dans [`0000-modele.md`](./0000-modele.md).

| №                                         | Décision                                               | Statut                                                                                                                        | Date       |
| ----------------------------------------- | ------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------- | ---------- |
| [1](./0001-postgre.md)                    | PostgreSQL 17 en base de données                       | Remplacée par [10](./0010-donnees-fichiers.md)                                                                                | 2026-11-10 |
| [2](./0002-nextjs-front.md)               | Next.js pour le front et le BFF                        | Acceptée                                                                                                                      | 2026-11-10 |
| [3](./0003-fastapi-back.md)               | FastAPI pour l'API back-end                            | Remplacée par [16](./0016-pas-de-backend-separe.md)                                                                           | 2026-11-10 |
| [4](./0004-docker-pnpm-vercel.md)         | Image Docker, pnpm et Vercel                           | Remplacée par [11](./0011-deploiement-vercel.md), [12](./0012-pnpm-verrou-unique.md), [13](./0013-image-docker-standalone.md) | 2026-12-01 |
| [5](./0005-retrait-iframe.md)             | Le volet n'est plus une iframe                         | Acceptée                                                                                                                      | 2026-12-01 |
| [6](./0006-debrief-vocal.md)              | Le débrief dicté, le clavier comme socle               | Acceptée                                                                                                                      | 2026-12-02 |
| [7](./0007-mode-pendant.md)               | Le mode pendant le rendez-vous                         | Acceptée                                                                                                                      | 2026-12-02 |
| [8](./0008-couche-de-phrases.md)          | Une couche de phrases entre la donnée et l'écran       | Acceptée                                                                                                                      | 2026-12-02 |
| [9](./0009-veille-marche.md)              | La veille marché et les deux ponts                     | Remplacée par [14](./0014-veille-marche.md), [15](./0015-ponts-portefeuille-veille.md)                                        | 2026-12-02 |
| [10](./0010-donnees-fichiers.md)          | Des fichiers JSON versionnés, pas une base             | Acceptée                                                                                                                      | 2026-12-06 |
| [11](./0011-deploiement-vercel.md)        | Déployer sur Vercel, en un seul projet Next            | Acceptée                                                                                                                      | 2026-12-06 |
| [12](./0012-pnpm-verrou-unique.md)        | Un gestionnaire de paquets, un verrou                  | Acceptée                                                                                                                      | 2026-12-06 |
| [13](./0013-image-docker-standalone.md)   | L'image Docker en sortie `standalone`                  | Acceptée                                                                                                                      | 2026-12-06 |
| [14](./0014-veille-marche.md)             | Des prospects hors portefeuille, sur sources publiques | Acceptée                                                                                                                      | 2026-12-06 |
| [15](./0015-ponts-portefeuille-veille.md) | Une table d'équivalences, sans repli                   | Acceptée                                                                                                                      | 2026-12-06 |
| [16](./0016-pas-de-backend-separe.md)     | La logique métier dans `lib/`, sans back-end séparé    | Acceptée                                                                                                                      | 2026-12-06 |

## Comment lire ce dossier

**Les trois premières datent du 10 novembre, avant la première ligne de
code.** Deux décrivent une pile qui n'a pas été construite — PostgreSQL et
FastAPI. Elles sont conservées intactes : comparer ce qui était prévu à ce
qui tourne est l'information la plus utile du dossier. Les 10 et 16 font ce
rapprochement et disent pourquoi.

**Les ADR 4 à 9 ont été écrites pendant la construction**, après avoir
rencontré le problème qu'elles tranchent. Ce sont les plus fiables.

**Les ADR 10 à 16 datent du 6 décembre.** Elles ne décident pas du neuf :
elles consignent ce qui tourne et séparent des décisions qui avaient été
écrites ensemble. Trois ADR portaient plusieurs décisions — la 4 en portait
trois, la 9 en portait deux — ce qui les rendait impossibles à remplacer une
par une. Leur contenu n'a pas été touché ; seul leur statut dit désormais par
quoi chacune est remplacée. **Ce sont donc les deux seules du dossier sans
rubrique Options** : les compléter aurait été réécrire un ADR accepté, ce que
leurs remplaçantes font à leur place.

Les ADR 5 à 8 énonçaient déjà leurs alternatives, mais dans la prose de la
décision. Elles ont été remontées en rubrique Options, au-dessus de la
décision : aucune option n'a été ajoutée, seule leur place a changé.

L'ADR 11 a une **[annexe](../deploiement.md)** : les critères pondérés, la
notation des trois hébergeurs et la stratégie d'exploitation n'entrent pas
dans une page.
