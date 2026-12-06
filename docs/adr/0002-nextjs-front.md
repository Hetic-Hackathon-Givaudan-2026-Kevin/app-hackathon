# 2. Utiliser Next.js pour le développement front-end (BFF et interface)

- Statut : acceptée
- Date : 2026-11-10
- Décideurs : l'équipe Front & Tech

## Contexte

Pour le Challenge Sales de Givaudan, l'interface doit convaincre le jury par
une expérience fluide et haut de gamme. Le délai est de deux semaines.
L'application doit être conteneurisée via Docker et capable de centraliser
les appels API, exposés notamment via ngrok pour les démonstrations en ligne.
Pour valoriser le parcours de vente et l'IA, le front-end nécessite une
grande liberté d'intégration pour des animations graphiques avancées.

## Options

1. **Next.js** — framework React proposant une architecture _Back-End for
   Front-End_ intégrée. Il centralise et sécurise les appels API, simplifie
   le déploiement dans le conteneur Docker, et conserve toute la flexibilité
   de React pour orchestrer des bibliothèques d'animation.
2. **React (Vite, SPA)** — application monopage classique. Elle gère bien les
   animations mais oblige à configurer un routeur, des proxys pour les appels
   API, et complexifie les flux asynchrones : du temps perdu sur un sprint de
   deux semaines.
3. **HTML, CSS et JS sans framework** — le développement d'une interface
   riche et animée deviendrait non maintenable dans le délai imparti.

## Décision

Nous choisissons **Next.js** : son architecture BFF intégrée fait gagner un
temps critique, simplifie la gestion centralisée des appels API, s'intègre
proprement dans le conteneur Docker, et laisse toute liberté pour concevoir
des animations fluides.

## Conséquences

- Positives : gain de temps grâce au BFF ; conteneurisation simplifiée ;
  flexibilité de l'écosystème React.
- Négatives, à accepter : un écosystème plus lourd qu'une SPA statique,
  nécessitant un _runtime_ Node.js dans le conteneur.
- À revoir si : le projet évolue vers une application purement mobile ou hors
  du web.
