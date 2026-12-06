# Rétrospective : la collaboration

- Équipe : 2 PM, 3 data, 1 tech
- Auteur : Kevin (`k.kode`), tech-lead
- Période : du 9 novembre au 3 décembre 2026

> Quoi que nous découvrions, chacun a fait de son mieux compte tenu de ce
> qu'il savait alors. Ce document parle de décisions et de contextes, pas de
> personnes.

## Le contexte

Six personnes, un seul profil technique : moi. Deux PM portaient la vision
produit, trois personnes à la Data produisaient les fiches clients. J'étais
donc seul sur l'implémentation, et seul relecteur possible du code.

**La contrainte qui explique la forme du dépôt : nous sommes en entreprise.**
C'est un projet de cours, et nous ne travaillions que pendant le temps de
cours. Ce n'est pas une excuse, c'est un paramètre de dimensionnement que
j'ai sous-estimé au départ : j'ai planifié comme si le temps était continu.

Au départ, le projet visait large : une plateforme avec back-end, base
PostgreSQL et jumeau numérique.

## La chronologie

| Date                      | Fait                                                                                                                                          | Trace                   |
| ------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------- |
| 9-10 nov                  | Mise en place complète en une journée : CODEOWNERS, modèle de PR, ESLint, Prettier, hook pre-commit, intégration continue, modèles de tickets | #1 à #7                 |
| 10 nov                    | ADR 1, 2 et 3 : PostgreSQL 17, Next.js, FastAPI                                                                                               | #11                     |
| 12 nov                    | Next.js, puis quatre écrans dans la journée                                                                                                   | #12, #49, #51, #52, #53 |
| 12 nov, 20 h 18           | **« Suppression de l'ancienne architecture »** — neuf heures après avoir posé la précédente                                                   | #54                     |
| 13 nov, 12 h 24           | Dernier commit avant la coupure                                                                                                               | #58                     |
| 14 nov → 30 nov           | **Dix-huit jours sans commit** : pas de temps de cours sur la période                                                                         | —                       |
| 1er déc                   | Reprise : CI en pnpm, tests, cohérence des données, compose et dev container                                                                  | #59, #60                |
| 2 déc, 04 h 03            | Dictée par Whisper                                                                                                                            | #61                     |
| 2 déc, 06 h 42            | Mode pendant le rendez-vous                                                                                                                   | #62                     |
| 2 déc, 12 h 24 et 13 h 24 | Veille marché et les deux ponts avec le portefeuille                                                                                          | #63, #64                |
| 2 déc, après-midi         | **Désaccord sur le périmètre**, puis test par un commercial de Givaudan                                                                       | —                       |
| 2 déc, 15 h 22 et 16 h 21 | Radar animé et direction artistique                                                                                                           | #65, #66                |
| 3 déc, 10 h 57 et 11 h 22 | Pistes clients / prospects, textes clairs, ajustements visuels — **le matin de la soutenance**                                                | #67, #68                |

## Avec la Data

**Ce qui a marché, et c'est le meilleur de ce projet.** Nous sommes partis
dans des directions différentes au début : leur modèle de données et ce que
l'interface savait afficher ne se recouvraient pas. Plutôt que d'imposer un
format, nous avons itéré. À chaque passe, le modèle se rapprochait de ce que
les deux côtés cherchaient, et nous avons fini par nous mettre d'accord sur
une forme conforme.

Les données sont arrivées **précalculées, livrées telles quelles** : un
fichier de vingt fiches clients consolidées, dans `web/data/source/`.

**Ce que j'ai fait.** J'ai écrit `scripts/import-fiches.mjs`, qui traduit
leur fichier en sept fichiers normalisés, un par entité. Trois règles le
tiennent : la source n'est jamais modifiée et reste exclue de Prettier, les
textes écrits à la main survivent à une réimportation, et les compteurs sont
recalculés plutôt que recopiés — `pnpm run check:data` les recompte depuis
les listes, donc les deux ne peuvent pas diverger.

**Le résultat.** Un pont qui n'a jamais cassé, et une forme directement
transposable : une table par fichier le jour où une base arrive.

**Ce que j'ai appris d'eux.** Que la convergence par itération vaut mieux
qu'un contrat imposé quand personne ne sait encore ce qu'il cherche. Le
contrat figé dès le premier jour aurait figé la mauvaise chose.

## Avec le Product

**Le désaccord du 2 décembre.** En fin de journée, l'équipe m'a dit que ce
que j'avais construit n'était pas ce qui était demandé : j'avais ajouté trop
de choses — toute l'expérience avant, pendant et après le rendez-vous — alors
que l'attente était de se concentrer sur **trouver des opportunités et des
pistes**.

Le reproche était fondé. J'avais construit en profondeur un parcours
d'accompagnement du commercial, et sous-investi ce qui était le cœur de la
demande.

**Comment ça s'est tranché, et c'est la bonne décision de la semaine :** nous
ne nous sommes pas départagés entre nous. Nous sommes allés **faire tester
l'application par un commercial de Givaudan**. Il nous a remonté le manque
d'action vis-à-vis des prospects — l'outil décrivait des situations sans dire
quoi en faire.

Ce retour a produit, dans la journée, la veille marché, les deux ponts entre
le portefeuille et la prospection, et les arguments de vente avec leur
preuve. Un utilisateur réel a réglé en une séance un arbitrage que nous
n'aurions pas tranché à l'argumentation.

**Les sacrifices assumés.** Le back-end séparé et le jumeau numérique ont été
abandonnés. Le coût d'adaptation — un second langage, un second conteneur, un
contrat entre les deux, et une équipe à former — dépassait le bénéfice pour
une preuve de concept qui se démontre à l'écran. Les ADR
[16](../adr/0016-pas-de-backend-separe.md) et
[10](../adr/0010-donnees-fichiers.md) portent ces décisions et leur condition
de réexamen.

## Mes décisions de tech-lead

**Celles qui ont marché.**

- **La mise en place dès le premier jour.** CI, lint, format, hook
  pre-commit, GitFlow : posés le 10 novembre, jamais contournés ensuite.
  Après une coupure de dix-huit jours, c'est ce qui a permis de reprendre
  sans rien réapprendre.
- **Isoler la logique métier des composants.** Vingt-cinq modules dans
  `lib/`, en TypeScript pur, sans React. Ce n'était pas qu'une question de
  propreté : c'est ce qui rend ces briques reprenables pour une intégration
  Salesforce, et c'est ce qui a permis de changer toute l'interface sans
  toucher à une règle.
- **Les magasins séparés.** Trois états distincts pour trois moments, avec un
  seul lien à sens unique entre eux.

**Celles que je regrette.**

- **J'ai compris trop tard ce qui était attendu.** L'intégration de la partie
  prospect n'est devenue claire qu'en deuxième semaine de travail effectif,
  c'est-à-dire la veille de la soutenance. Le signal existait avant — le
  cahier des charges parlait de prospection — et je ne l'ai pas priorisé.
- **Les ADR disaient le contraire de ce qui tournait.** PostgreSQL et FastAPI
  ont été actés le 10 novembre et jamais branchés. Le dossier a décrit une
  pile inexistante pendant tout le projet, et n'a été corrigé que le
  6 décembre, après la soutenance. Mettre un statut à jour coûte deux
  minutes ; ne pas le faire a laissé une documentation qui ment.
- **Les tests de bout en bout n'étaient pas dans la CI.** Ils tournaient à la
  main, donc ils ont fini par ne plus être lancés : quatre assertions sont
  restées cassées sur `develop` sans que personne ne le sache. Un contrôle
  qui dépend de la discipline n'est pas un contrôle.
- **Je n'ai pas organisé la relecture.** Seul profil technique face à deux PM
  non techniques, personne ne pouvait relire mon code. Je n'ai rien mis en
  place pour compenser — ni relecture croisée externe, ni checklist dans le
  modèle de PR.

## Les règles de la semaine 1

| Règle                    | Tenue ?                                                                                                                                                            |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **GitFlow**              | Tenue. Branches de fonctionnalité, fusion sur `develop`, rien poussé directement sur `main`.                                                                       |
| **Intégration continue** | Tenue. Lint, format, tests, cohérence des données et build sur chaque PR, jamais contournés.                                                                       |
| **Tickets**              | **Abandonnés.** Les modèles ont été créés le 10 novembre et une trentaine de numéros ouverts — les PR sautent de #12 à #49 — puis plus personne ne les a utilisés. |

L'abandon des tickets était le bon choix dans ce contexte : à une personne
sur l'implémentation, le ticket ne coordonnait rien que la branche ne disait
déjà. Ce qui a manqué n'est pas le ticket, c'est **l'écrit sur le périmètre**
— et ça, c'est une autre règle, que je n'avais pas posée.

## La prochaine fois

1. **Figer le périmètre par écrit avant de coder.** Un document d'une page
   validé par les PM avant la première ligne, et tout ajout passe ensuite par
   une pull request que je relis. Vérifiable : le document existe et est daté
   avant le premier commit de fonctionnalité.
2. **Faire tester par un utilisateur réel dès la première semaine de cours.**
   Le commercial a tranché en une séance un désaccord que nous portions
   depuis des jours. Vérifiable : une démonstration à un commercial avant la
   fin de la première semaine, et ses retours écrits dans le dépôt.
3. **Rendre la CI bloquante sur les tests de bout en bout.** Les ajouter au
   workflow pour qu'aucune fusion ne puisse les sauter. Vérifiable :
   `.github/workflows/ci.yml` lance `test:e2e:integration`, et une PR qui les
   casse ne peut pas être fusionnée.
