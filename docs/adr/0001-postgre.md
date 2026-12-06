# 1. Utiliser PostgreSQL 17 comme système de gestion de base de données

- Statut : remplacée par [0010](./0010-donnees-fichiers.md)
- Date : 2026-11-10
- Décideurs : l'équipe Data & Tech

## Contexte

Dans le cadre du Challenge Sales de Givaudan, notre rôle côté Data est de
structurer et d'exploiter efficacement les données de ventes, les catalogues
de produits et d'ingrédients, les profils clients et les retours
d'intelligence artificielle.

Le projet est soumis à une contrainte de temps stricte — un prototype complet
à livrer en deux semaines —, doit tourner de manière identique sur toutes les
machines via Docker, et s'intègre dans un écosystème de développement en
Python 3.13. Nous avons besoin d'un stockage capable de lier des données
relationnelles strictes (commandes, clients) et des structures
semi-structurées (payloads d'IA, métadonnées de vente).

## Options

1. **PostgreSQL 17** — le standard de l'open source relationnel. Gestion
   native et performante du type `JSONB`, idéale pour stocker les prompts et
   réponses d'IA ; capacités analytiques pour croiser les données de vente ;
   image Docker officielle stable ; excellente intégration avec l'écosystème
   Python (SQLAlchemy, Psycopg3).
2. **SQLite** — solution ultra-légère sans serveur. Ses limites d'accès
   concurrents, entre l'API et les scripts d'exploration, et l'absence de
   fonctions analytiques avancées la rendent inadaptée à un projet orienté
   data et vente.
3. **MongoDB** — base NoSQL très souple pour du document JSON, mais elle
   complexifie les requêtes analytiques croisées et offre moins de garanties
   relationnelles pour structurer un pipeline de vente.

## Décision

Nous choisissons **PostgreSQL 17** : c'est le choix le plus polyvalent. Il
garantit l'intégrité de nos modèles relationnels tout en absorbant les
données semi-structurées de l'IA grâce au `JSONB`, le tout s'intégrant dans
notre pile conteneurisée.

## Conséquences

- Positives : puissance des requêtes SQL et analytiques pour le volet Sales,
  manipulation transparente du JSON, outillage data riche.
- Négatives, à accepter : gérer un conteneur de base de données dédié dans la
  pile Docker.
- À revoir si : le projet pivote vers une architecture distribuée nécessitant
  un entrepôt de données infonuagique.
