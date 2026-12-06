# 10. Lire les données dans des fichiers JSON versionnés, pas dans une base

- Statut : acceptée
- Date : 2026-12-06
- Décideurs : l'équipe Tech
- Remplace : [0001](./0001-postgre.md)

## Contexte

L'[ADR 1](./0001-postgre.md) prévoyait PostgreSQL 17 en conteneur. Un mois
plus tard, aucune base ne tourne et le prototype lit des fichiers. Le dossier
décrivait donc un système qui n'existe pas.

Les faits qui pèsent : l'équipe Data a livré les données **précalculées, en
l'état**, sous forme d'un fichier de vingt fiches clients consolidées. Le
volume total est de 20 clients, 40 opportunités et 40 preuves. Aucune
écriture utilisateur n'est persistée dans le prototype : les statuts de piste
vivent dans `sessionStorage`.

## Options

1. **Fichiers JSON versionnés, un par entité.** Aucun service à lancer, un
   commit donne toujours le même écran, et les tests tournent sans conteneur.
   Rien ne survit à la fermeture de l'onglet, et les données ne changent
   qu'en poussant un commit.
2. **PostgreSQL en conteneur**, comme prévu. Permet l'écriture et la
   concurrence, mais ajoute un conteneur, une migration et une couche
   d'accès pour interroger moins de données qu'une page web n'en charge — et
   impose un hébergeur capable de faire tourner une base gratuitement.
3. **SQLite dans le dépôt.** Un seul fichier, pas de service. Mais un binaire
   versionné ne se relit pas en revue de code, et l'écriture ne survivrait
   pas davantage sur un hébergement sans serveur.

## Décision

Nous choisissons les **fichiers JSON versionnés**, dans `web/data/json/`, un
par entité, lus par `lib/crm.ts`. La source de l'équipe Data reste intacte
dans `web/data/source/`, et `scripts/import-fiches.mjs` fait le pont.

La forme est délibérément celle d'une base : un fichier par entité, des
identifiants, des relations explicites. Le chargement se fera **une table par
fichier**, avec le script d'import en guise de semis.

## Conséquences

- Positives : aucun service à réveiller avant une démonstration, aucun secret
  de base à gérer, un déploiement qui ne dépend que du dépôt, des tests sans
  conteneur, et un écran reproductible à partir d'un commit.
- Négatives, à accepter : **aucune écriture ne survit** à la fermeture de
  l'onglet ; les données ne changent qu'en poussant un commit ; l'ADR 1 reste
  une décision non appliquée dans l'historique du projet.
- À revoir si : un statut doit survivre à la fermeture de l'onglet. C'est le
  déclencheur, et il suffit à lui seul.
