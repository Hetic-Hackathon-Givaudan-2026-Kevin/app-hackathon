# 16. Garder la logique métier dans `lib/`, sans back-end séparé

- Statut : acceptée
- Date : 2026-12-06
- Décideurs : l'équipe Tech
- Remplace : [0003](./0003-fastapi-back.md)

## Contexte

L'[ADR 3](./0003-fastapi-back.md) prévoyait FastAPI en Python 3.13, exposé
via ngrok. Rien de cela n'a été écrit : il n'y a ni processus Python, ni
tunnel, et `openapi.yaml` décrivait une API inexistante.

La contrainte qui a tranché est le temps. Deux semaines, une équipe aux
niveaux inégaux, et un second langage à faire tenir en plus du front : le
coût d'adaptation dépassait le bénéfice pour un prototype dont la valeur se
démontre à l'écran.

Le besoin de fond demeure : **la logique métier ne doit pas vivre dans les
composants**, sans quoi elle n'est ni testable ni réutilisable le jour où GOR
s'intègre à Salesforce.

## Options

1. **La logique dans `lib/`, en TypeScript pur.** Des modules sans React,
   sans accès réseau, testables en quelques millisecondes et sans navigateur.
   Même langage que le front, donc un seul outillage. Mais le code vit dans
   le même dépôt et le même processus que l'interface.
2. **FastAPI dans un conteneur**, comme prévu. Sépare vraiment les
   responsabilités et ouvre l'écosystème data Python. Mais un second
   langage, un second conteneur, un contrat à tenir entre les deux, et une
   partie de l'équipe à former — pour une logique qui tient en vingt
   modules.
3. **La logique dans les composants React.** Le plus rapide à écrire sur le
   moment, et le plus coûteux ensuite : rien ne se teste sans rendu, et rien
   ne se reprend dans Salesforce.

## Décision

Nous choisissons **`lib/` en TypeScript pur**. Vingt-cinq modules sans
React, couverts par 132 tests unitaires qui tournent sans navigateur. La
seule route serveur, `app/api/transcription`, ne porte aucune logique métier :
elle tient la clé Groq hors du navigateur. `openapi.yaml` a été ramené à
cette seule route.

La séparation visée par l'ADR 3 est donc tenue — c'est le langage et le
processus séparé qui ont disparu, pas le découpage.

## Conséquences

- Positives : un seul langage et un seul outillage ; des tests métier sans
  navigateur ni conteneur ; des modules que l'intégration Salesforce pourra
  reprendre sans les démêler de l'interface.
- Négatives, à accepter : la logique n'est pas déployable indépendamment du
  front ; l'écosystème data Python reste hors de portée ; l'ADR 3 reste une
  décision non appliquée.
- À revoir si : un traitement lourd apparaît — calcul sur tout le
  portefeuille, entraînement, traitement par lots — ou si une autre
  application que le volet doit consommer la même logique.
