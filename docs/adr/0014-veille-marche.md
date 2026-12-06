# 14. Chercher des prospects hors du portefeuille, sur des sources publiques

- Statut : acceptée
- Date : 2026-12-06 — décision prise le 2026-12-02, consignée séparément ici
- Décideurs : l'équipe Tech, après retour d'un commercial de Givaudan
- Remplace, pour cette décision : [0009](./0009-veille-marche.md)

## Contexte

GOR ne travaillait que sur un portefeuille fermé : vingt clients, des
éléments internes. Un commercial de Givaudan a dit que l'outil prendrait une
autre valeur s'il savait aussi **désigner des entreprises qui ne sont pas
encore clientes**.

En externe, la crédibilité est plus fragile qu'en interne : une affirmation
invérifiable sur un prospect se retourne contre le commercial qui la porte,
et toute collecte touche au cadre juridique de Givaudan.

## Options

1. **Des annonces publiques d'entreprises, curées à la main, chacune avec sa
   source, sa date et son lien.** Vérifiable ligne à ligne, sans donnée
   personnelle, et le filtre juridique devient simple à appliquer. Mais la
   curation est manuelle et ne passe pas à l'échelle telle quelle.
2. **Des profils et publications de personnes sur les réseaux sociaux.**
   Plus de matière et plus de fraîcheur, mais des données personnelles, donc
   un cadre juridique à instruire avant la moindre ligne de code.
3. **Un modèle de langage qui propose des prospects plausibles.** Rapide à
   écrire, et inacceptable : un prospect inventé découvert en rendez-vous
   détruit la confiance dans tout le reste de l'outil.

## Décision

Nous choisissons les **annonces publiques d'entreprises**, avec trois règles
tenues par le code :

- **Aucune information sans lien.** Source, date et adresse sur chaque
  élément. Une date absente est écrite « non précisée », jamais inventée.
- **Aucune donnée personnelle.** De l'information d'entreprise uniquement.
- **Ce qui est écarté est montré.** Les fournisseurs d'ingrédients sont des
  concurrents : ils sont **disqualifiés, pas pénalisés**, pour qu'aucun
  barème ne puisse faire remonter Cargill. Le portefeuille est dédoublonné
  par le nom comme par le groupe.

Le jeu livré compte six entreprises retenues, huit écartées avec leur motif,
et trois tendances.

## Conséquences

- Positives : chaque prospect se vérifie avant d'appeler ; le filtre
  juridique de Givaudan s'applique sans démêler les sources ; le taux de
  rejet est visible, ce qui rend le moteur jugeable.
- Négatives, à accepter : la curation est manuelle, donc le jeu est petit et
  vieillit ; les réseaux sociaux, qui portent beaucoup de signaux, restent
  hors de portée.
- À revoir si : Givaudan valide un cadre juridique pour les sources
  personnelles, ou si l'ingestion automatique par flux de presse et flux
  réglementaires est branchée — le modèle de données ne change pas.
