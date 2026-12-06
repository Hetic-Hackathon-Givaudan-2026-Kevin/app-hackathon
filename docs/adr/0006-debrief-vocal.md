# 6. Le débrief vocal, et pourquoi le clavier reste le socle

- Statut : acceptée
- Date : 2026-12-02
- Décideurs : l'équipe Tech

## Contexte

GOR s'arrêtait à la porte de la salle de réunion : il préparait le rendez-vous
et ne savait rien de ce qui s'y était dit. L'information la plus précieuse du
métier — ce que le client a réellement répondu — restait dans la tête du
commercial, puis se perdait.

Le vrai risque n'est pas technique, il est humain : un commercial qui sort de
réunion n'a pas envie de remplir un formulaire. Trente secondes de voix par
question, c'est la réponse à cette objection.

## Options

1. **Un formulaire au clavier seul.** Rien à construire, rien qui tombe. Mais
   un commercial qui sort de réunion n'a pas envie de remplir un formulaire,
   et c'est précisément pourquoi l'information se perd aujourd'hui.
2. **La dictée seule.** Le geste le plus court. Mais le micro peut être
   refusé par une politique d'entreprise, le quota atteint, le réseau tombé
   en déplacement — et le débrief n'a alors pas lieu du tout.
3. **Le clavier comme socle, la voix comme raccourci.** La zone de texte
   fonctionne toujours ; la dictée ne fait que la remplir. Deux chemins à
   maintenir au lieu d'un.

## Décision

**Le clavier est le socle, la voix est un raccourci.** La zone de texte
fonctionne sans micro, sans clé d'API et sans réseau. La dictée ne fait que la
remplir. Ce n'est pas une précaution de confort : le micro peut être refusé
par une politique d'entreprise, le quota peut être atteint, le réseau peut
tomber en déplacement — et dans tous ces cas le débrief doit avoir lieu quand
même.

**Les responsabilités ne se tiennent pas la main.** La transcription vit dans
un seul fichier, qui est le seul à savoir que Groq existe. Le PDF se fabrique
à partir du débrief tel qu'il est, dicté ou tapé : il ne sait pas d'où vient
le texte. Le stockage passe par un seul point, qui range aujourd'hui dans le
navigateur et rangera demain dans Supabase sans que l'interface bouge. Chacune
des trois peut tomber sans emporter les autres.

**L'audio n'est pas conservé.** On transcrit, on garde le texte, on jette le
son. La voix d'un commercial qui parle de clients nommés est une donnée
personnelle ; ne pas la stocker est à la fois plus simple et plus défendable.

**Une information non obtenue ne devient jamais un fait.** Une question non
posée est déclarée comme telle et apparaît dans le document sous « ce qui
reste à obtenir ». C'est la règle que l'API de l'équipe Data applique déjà, et
c'est elle qui fait qu'on pourra faire confiance au document une deuxième
fois.

## Conséquences

Positives : la boucle est fermée — préparer, passer le rendez-vous, débriefer,
transmettre. Le document produit sépare ce qui a été obtenu de ce qui manque,
et signale les réponses transcrites automatiquement pour que personne ne
prenne une approximation de machine pour une parole de client.

Négatives, à accepter : une clé d'API de plus à gérer, et un quota partagé par
l'organisation. Les réponses vivent pour l'instant dans le navigateur, donc
elles ne survivent pas à la fermeture de l'onglet — c'est le point que
Supabase réglera, et il ne demandera de toucher qu'un seul fichier.

À revoir si : les débriefs doivent être relus par d'autres personnes que leur
auteur, auquel cas il faut une vraie base et une vraie identité avant tout le
reste.
