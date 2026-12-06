# 7. Le mode pendant : les questions sous les yeux, au téléphone comme en visio

Statut : acceptée
Date : 2026-12-02
Décideurs : l'équipe Tech

## Contexte

GOR savait préparer un rendez-vous et en recueillir le compte rendu. Entre les
deux, il n'existait pas. Or c'est là que tout se joue : un commercial qui a
préparé trois questions et qui en oublie une n'a pas été aidé, il a été
documenté.

Deux situations couvrent la quasi-totalité des rendez-vous, et elles n'ont rien
à voir techniquement : l'appel téléphonique, où le commercial a son mobile en
main, et la visio, où il est devant son ordinateur avec Teams ou Zoom en plein
écran par-dessus tout le reste.

## Décision

**Un seul écran de questions, deux façons de le mettre devant les yeux.** Le
même composant sert dans le volet et dans la fenêtre flottante. Le commercial
retrouve la disposition exacte qu'il avait vue en préparation : trois questions
numérotées, à la même place. Rien à réapprendre au pire moment.

**Un coup d'œil, un geste.** L'écran ne fait que deux choses : montrer les
questions, et permettre d'en barrer une. Pas de prise de notes, pas de
suggestion en direct, pas de réglage. Ce qui se saisit appartient au débrief,
qui vient juste après. La cible du clic est la question entière, et le même
geste défait le marquage — une erreur de clic ne doit jamais être définitive.

**Chaque question se marque indépendamment.** Pas de « question suivante » : un
rendez-vous ne suit jamais l'ordre d'une liste, et barrer la première alors
qu'on a posé la troisième mettrait une donnée fausse dans le compte rendu, ce
qui est pire que pas de donnée du tout.

**La visio passe par l'API Document Picture-in-Picture.** C'est une vraie
fenêtre du navigateur, maintenue au-dessus des autres par le système. Il n'y a
donc rien à faire « pour Teams », rien pour Zoom, rien pour Meet : ils ne sont
au courant de rien.

**L'heure du rendez-vous est facultative.** Renseignée, elle fait remonter le
bloc en évidence à l'approche. Absente, l'outil fonctionne exactement comme
avant. Une date obligatoire deviendrait un péage, et un péage se contourne en
n'utilisant pas l'outil.

**Le canal se demande au démarrage, pas à la saisie de la date.** C'est à ce
moment que le commercial sait s'il a décroché son téléphone ou ouvert Teams. Et
comme le choix du canal _est_ le bouton de démarrage, il n'y a pas d'étape en
plus.

**Terminer ouvre le débrief, déjà pré-rempli.** Les questions non marquées y
arrivent déclarées « non posée ». C'est le seul point de contact entre le
rendez-vous et le débrief, et il ne va que dans un sens.

## Ce qu'on a écarté, et pourquoi

**Compter les doigts sur le pavé tactile** — un doigt pour la première
question, deux pour la deuxième. L'idée était bonne mais elle n'est pas
réalisable : un pavé tactile n'envoie que des événements souris à une page web,
jamais d'événements tactiles. Le navigateur ne sait pas combien de doigts sont
posés, et deux doigts sont déjà un clic droit au niveau du système. Sur un
écran tactile, en revanche, c'est possible ; on pourra l'ajouter au mobile si
le besoin se confirme.

**Un raccourci clavier en visio.** Une touche n'arrive à notre fenêtre que si
elle a le focus, et pendant une visio c'est l'application de visio qui l'a. Il
faudrait cliquer avant de taper, donc autant cliquer tout court.

**Ouvrir la fenêtre flottante automatiquement.** Le navigateur exige un geste,
et ce geste ne survit pas à un changement d'écran. Une tentative dans un effet
serait refusée une fois sur deux sans que personne comprenne pourquoi. D'où un
bouton franc, qui donne en prime l'endroit où dire ce qu'il faut savoir sur le
partage d'écran.

## Conséquences

Ce qu'on accepte :

- **Safari n'a pas la fenêtre flottante.** Chrome, Edge et Opera l'ont depuis
  2023, Firefox depuis la version 151. Sur Safari, les questions s'affichent
  dans le volet, avec un bouton pour basculer — personne n'est bloqué.
- **Un partage d'écran entier montre la fenêtre au client.** Le partage d'une
  fenêtre ou d'un onglet, non. C'est dit sur l'écran, en une phrase, avant
  l'ouverture.
- **L'onglet du CRM doit rester ouvert** : la fenêtre flottante en dépend.
- Un rendez-vous en cours vit dans le stockage de session, comme le reste.

Ce qu'on gagne : le récit du produit est complet — avant, pendant, après — et
le mode pendant fait gagner du temps **après**, puisque le débrief arrive
pré-rempli.

Ce qui n'a pas bougé : le débrief et la dictée ne savent pas que le mode
pendant existe. Un rendez-vous mené sans lui se débriefe exactement comme
avant, par le bouton « Rendez-vous passé » qui est toujours là.

## Vérification

La fenêtre flottante n'existe pas dans un navigateur sans affichage, donc la
suite de bout en bout remplace l'API par une vraie fenêtre ouverte avec
`window.open` : un autre document, de premier niveau, avec son propre
`close()`. Tout ce qui pouvait casser est ainsi vérifié — la recopie des
styles, le rendu d'une racine React hors du document principal, et surtout le
fait qu'un clic là-bas mette à jour le volet resté derrière. Seule l'ouverture
de la fenêtre elle-même reste à vérifier à la main, sur un vrai navigateur.
