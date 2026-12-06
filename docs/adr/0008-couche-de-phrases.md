# 8. Une couche de phrases, plutôt que des données réécrites

- Statut : acceptée
- Date : 2026-12-02
- Décideurs : l'équipe Tech

## Contexte

L'interface affichait les données telles qu'elles arrivent. C'était exact, et
illisible :

- « Cherche : Objectif client » — une catégorie d'information, pas une consigne
- « Faisabilité de « Poudre protéinée végétale » » — un libellé de champ
- « Preuves partielles » — du vocabulaire de cahier des charges
- « Signaux convergents sur 3 comptes » — la description d'un calcul
- « Actualisé le 06/11/2026 » — une date à déchiffrer
- « … Signaux retenus : Demande d'étude (demande_client, 2026-11-03, fait,
  fiabilité haute). » — un enregistrement de base recopié dans du texte

Un commercial qui lit ça ne sait pas ce qu'on attend de lui. Et c'est le coeur
du produit : GOR ne vend pas une détection, il vend un commercial mieux
préparé.

## Options

1. **Réécrire les textes dans les données.** Le plus direct à lire ensuite.
   Mais les JSON viennent de l'équipe Data : les réécrire ici créerait deux
   vérités et un conflit à chaque livraison.
2. **Un modèle de langage dans le chemin de rendu.** Traite tous les cas, y
   compris ceux qu'on n'a pas prévus. Mais ajoute un point de rupture sur le
   seul écran qui doit toujours fonctionner, et fait attendre quelqu'un qui
   sort de réunion.
3. **Des gabarits pour les champs à vocabulaire fermé, un modèle hors ligne
   pour le texte réellement libre.** Gratuit et identique à chaque affichage
   là où les valeurs sont dénombrables ; relu une fois pour de bon là où
   elles ne le sont pas. Demande de maintenir une table de gabarits.

## Décision

**La traduction se fait à l'affichage, pas dans les données.** Les JSON
viennent de l'équipe Data ; les réécrire ici créerait deux vérités et un
conflit à chaque livraison. `lib/phrases.ts` contient donc des fonctions pures
qui prennent la donnée brute et rendent une phrase.

**Les champs à vocabulaire fermé passent par des gabarits.** `info_sought` n'a
que six valeurs, `to_verify` suit deux motifs mécaniques, la solidité trois
niveaux. Pour ces cas, un gabarit écrit une fois est meilleur qu'un modèle de
langage : gratuit, instantané, rigoureusement identique à chaque affichage, et
relu une seule fois pour de bon.

**Une phrase dit ce que le commercial doit en faire**, pas ce que le système a
calculé. « Preuves solides » devient « Appuyé sur des faits », et le survol
donne la conduite à tenir : « plusieurs éléments constatés dans vos systèmes,
vous pouvez en parler au client ».

**Une seule fonction pour les dates.** `formatDate` écrit en lettres, et tout
l'écran suit. Les dates citées à l'intérieur d'un texte de données sont
réécrites aussi, par une substitution volontairement étroite : seul le format
jour/mois/année complet est touché, pour ne pas abîmer un numéro de règlement
européen comme « 2023/1545 ».

**Ce qui est libre et mal écrit passe par un modèle, hors ligne.** Les `why`
des questions, les `blocker`, les `reasoning` et les `next_action` sont du
texte rédigé, de qualité très inégale — 157 phrases dont la médiane fait 59
caractères. `scripts/reformuler.mjs` les fait réécrire par un modèle sur
Groq, **au moment de la génération** : le résultat est stocké dans
`data/reformulations.json`, relu, corrigeable à la main, et l'interface lit du
texte déjà prêt. Un appel au modèle dans le chemin de rendu ajouterait un point
de rupture sur le seul écran qui doit toujours fonctionner, et ferait attendre
quelqu'un qui sort de réunion.

**Et rien de ce qui sort du modèle n'est publié sans contrôle.** Le risque
n'est pas qu'il écrive mal, c'est qu'il **ajoute** : un marché, une échéance,
un chiffre que personne n'a dit. Sur un outil qui prétend sourcer chacune de
ses affirmations, une phrase inventée mais plausible est pire qu'une phrase mal
tournée — elle est invérifiable, et elle sera répétée à un client.
`scripts/garde-fou.mjs` rejette donc toute phrase qui introduit un nombre ou un
nom propre absent de l'original, qui bavarde, qui déborde en longueur ou qui
n'est pas terminée. Une phrase rejetée n'est pas corrigée : **l'originale est
conservée**, et la raison du rejet est écrite dans le fichier. On préfère un
texte maladroit à un texte faux.

**Le nom du modèle n'est pas écrit en dur**, et l'expérience a montré
pourquoi : notre premier choix, Llama 3.3 70B, avait été arrêté par Groq le
16 août 2026 — avec toute la famille Llama — et la génération a échoué 157 fois
de suite avant qu'on comprenne. Deux leçons, appliquées : le modèle se change
par `--modele=` ou `GROQ_MODELE` sans toucher au code, et une erreur qui vaudra
pour tous les appels (modèle inconnu, clé refusée) **arrête la génération au
premier** en disant quoi faire. Le défaut est `openai/gpt-oss-120b`, le
remplaçant recommandé par Groq. `pnpm run modeles` interroge la clé et liste ce
qu'elle peut appeler : c'est la seule source de vérité, puisque le catalogue
dépend du compte et de la date.

## Conséquences

Ce qu'on accepte :

- Deux endroits décrivent la même notion : la donnée et sa phrase. Le lien est
  tenu par les tests, qui vérifient chacune des six valeurs connues et
  renvoient inchangé ce qui ne correspond à aucun motif — jamais de réécriture
  approximative.
- Si l'équipe Data renomme une valeur, la phrase disparaît au profit de la
  valeur brute plutôt que de mentir. C'est le comportement voulu.

Ce qu'on gagne : un écran qui se lit, et un seul endroit où corriger le ton du
produit.

## Au passage

La numérotation des blocs suivait l'ordre du cahier des charges, pas l'ordre à
l'écran : la mise en page en deux colonnes affichait 3 et 4 avant 1 et 2.
Préparation et fiche de piste sont désormais en **une seule colonne**,
numérotées dans l'ordre où on les lit, avec une largeur de lecture. Les deux
colonnes n'avaient de sens que pour garder les questions sous les yeux pendant
l'échange ; c'est le rôle du mode pendant depuis l'ADR 7.
