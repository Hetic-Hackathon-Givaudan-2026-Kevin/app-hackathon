# 15. Relier le portefeuille et la veille par une table d'équivalences, sans repli

- Statut : acceptée
- Date : 2026-12-06 — décision prise le 2026-12-02, consignée séparément ici
- Décideurs : l'équipe Tech
- Remplace, pour cette décision : [0009](./0009-veille-marche.md)

## Contexte

GOR avait deux moitiés qui ne se parlaient pas : les clients et leurs
éléments internes d'un côté, les entreprises repérées dehors de l'autre. Les
faire communiquer est ce qui transforme deux fonctionnalités en un outil.

Deux rapprochements sont utiles au commercial. Un prospect devient
convertible quand on peut dire « on sait faire », et la preuve est dans le
portefeuille. Une opportunité qui dort se réveille quand quelque chose a
changé **dehors**, pas parce qu'on a décidé de rappeler.

L'obstacle est de vocabulaire : la veille parle en **thèmes de marché**, le
CRM en **catégories d'opportunité**. Les deux ne portent pas les mêmes mots
pour le même sujet.

## Options

1. **Une table d'équivalences écrite à la main**, et aucun repli : si rien
   ne correspond vraiment, rien n'est remonté. Explicite, relisable par un
   expert métier, mais à tenir à jour à chaque nouveau thème.
2. **Une similarité de mots entre thème et catégorie.** Automatique, et
   silencieusement faux : la première version avait un repli de ce genre, et
   il a proposé un article sur la crise des œufs pour une réglementation sur
   les microplastiques.
3. **Une corrélation calculée sur le portefeuille.** Écartée après calcul :
   sur vingt clients, chaque paire de sujets n'apparaît qu'une fois.
   Afficher « 1 client sur 20 » comme une tendance aurait été une
   statistique inventée.

## Décision

Nous choisissons la **table d'équivalences explicite, sans repli générique**,
dans `lib/ponts.ts`. Elle porte les deux ponts : les références du
portefeuille pour convertir un prospect, et les faits publics récents pour
relancer une opportunité sans nouvelle depuis plus d'un mois.

Une règle de déontologie est codée et testée : **on ne nomme jamais un client
du portefeuille dans un argument destiné à un prospect.** On dit « un acteur
comparable ».

La raison tient en une phrase : **un rapprochement faux coûte plus cher qu'un
rapprochement manquant.** Deux situations avec un levier défendable valent
mieux que cinq dont une est absurde.

## Conséquences

- Positives : chaque rapprochement est défendable devant un commercial et
  discutable par un expert ; aucune statistique inventée ; aucun nom de
  client exposé sans accord.
- Négatives, à accepter : la table est tenue à la main et doit grandir avec
  les thèmes ; des rapprochements réels sont manqués faute d'entrée
  correspondante ; le seuil de dormance d'un mois est un choix, pas une
  mesure.
- À revoir si : le portefeuille atteint une taille où une corrélation
  devient statistiquement défendable — à vue de nez, quelques centaines de
  clients.
