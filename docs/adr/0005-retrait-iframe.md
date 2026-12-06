# 5. Le volet n'est plus une iframe

- Statut : acceptée
- Date : 2026-12-01
- Décideurs : l'équipe Tech

## Contexte

Le volet GOR était servi dans une iframe pointant sur `/embed`, et protégé par
un portier qui exigeait un jeton signé par Salesforce. Cette architecture
préparait l'intégration dans une vraie org : un composant Lightning aurait
chargé l'iframe avec un jeton minté en Apex.

Le périmètre a changé. On ne prépare plus l'intégration dans une org réelle :
la démonstration se tient dans une console CRM simulée, servie par la même
application. L'iframe ne sépare donc plus rien — elle coûte.

Elle coûtait trois choses précises :

- **un pont de messages** pour la seule touche Échap, parce qu'un événement
  clavier déclenché dans un cadre ne remonte pas à la page qui l'héberge ;
- **un portier, une session signée et un dossier Apex/LWC** qui ne protégeaient
  qu'une surface sans secret, puisque les données sont dans le dépôt ;
- **une politique de sécurité ouverte** : pour être cadrable par Salesforce, il
  fallait nommer ses domaines dans `frame-ancestors`.

## Options

1. **Garder l'iframe et son portier.** Prépare l'intégration dans une org
   Salesforce réelle, où un composant Lightning chargerait le volet avec un
   jeton minté en Apex. Mais coûte un pont de messages pour la seule touche
   Échap, un portier et un dossier Apex/LWC qui ne protègent qu'une surface
   sans secret, et une politique `frame-ancestors` ouverte aux domaines
   Salesforce.
2. **Monter le volet directement dans la page.** Supprime les trois coûts
   ci-dessus et permet de refermer `frame-ancestors` sur `'self'`. En
   contrepartie, le jour où l'intégration dans une org réelle revient, le
   cadrage sera à refaire.

## Décision

Le volet est monté directement dans la page de la console. Disparaissent avec
l'iframe : les routes `/embed`, le pont `postMessage`, `proxy.ts`,
`lib/host/`, `lib/ports/`, le dossier `salesforce/`, le test de sécurité, et
les variables `GOR_HOST_SECRET` et `GOR_FRAME_ANCESTORS`. `frame-ancestors`
redevient `'self'`.

Deux conséquences demandaient une vraie décision.

**La navigation devient un état.** Le volet avait sa propre barre d'adresse,
invisible mais réelle. Monté dans la page, un lien la ferait quitter : cliquer
sur une piste déchargerait le tableau de bord derrière. Trois champs — la vue,
la piste ouverte, la préparation ouverte — remplacent les routes.

**Les points de rupture deviennent des requêtes de conteneur.** `md:` mesurait
la largeur du cadre, c'est-à-dire celle du volet ; ça marchait par accident.
Dans la page, `md:` mesurerait l'écran, et le rail des pistes apparaîtrait
dans un volet de 400 px ouvert sur un grand moniteur. `@container` et les
variantes `@3xl:` / `@5xl:` gardent les mêmes seuils, mesurés sur le volet.

## Conséquences

Positives : trois routes au lieu de quatorze, aucune variable d'environnement,
aucun pont à maintenir, et une politique de sécurité stricte. Le test de bout
en bout vérifie désormais que l'URL de l'hôte ne change pas une seule fois du
parcours — c'est la propriété que l'iframe assurait par construction et qu'il
faut maintenant démontrer.

Négatives, à accepter : les données du volet sont dans le paquet client, ce
qui ne pose pas de problème à 124 ko mais en poserait si elles grossissaient.
Et l'intégration dans une vraie org Salesforce devra être refaite : le travail
supprimé est dans l'historique, pas perdu, mais il faudra le reprendre.

À revoir si : GOR doit à nouveau être servi dans un CRM tiers.
