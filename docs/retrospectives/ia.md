# Rétrospective : l'IA

- Équipe : 2 PM, 3 data, 1 tech
- Auteur : Kevin (`k.kode`), tech-lead
- Période : du 9 novembre au 3 décembre 2026

## Ce que j'ai appris sur l'IA du produit

GOR utilise un modèle à deux endroits seulement, et c'est le résultat d'un
travail de réduction, pas d'un manque d'ambition.

**La dictée du débrief, par Whisper.** `whisper-large-v3-turbo` sur Groq,
langue forcée en français, température à zéro pour une transcription
littérale. Le réglage qui change tout est le champ `prompt` : Whisper se
trompe surtout sur les noms propres, et un commercial qui lit « Ali Menta »
au lieu d'« Alimenta » cesse de faire confiance à l'outil. On lui souffle
donc le nom du client et son secteur.

**La reformulation des phrases libres, hors ligne.** 157 phrases rédigées de
qualité très inégale — les `why` des questions, les `blocker`, les
`reasoning` — destinées à être réécrites **une fois** par un modèle, stockées
dans `data/reformulations.json`, relues, corrigeables à la main. Aucun appel
au modèle dans le chemin de rendu.

**Et il faut le dire : cette passe n'a jamais tourné sur la version livrée.**
`data/reformulations.json` contient `acceptes: 0`, `rejetes: 0`, aucun modèle
et aucune date. L'écran affiche donc les textes d'origine. Ce n'est pas une
panne — la fonctionnalité a été conçue **additive** exprès, et
`mieuxDit()` ne peut pas faire disparaître de texte, ce qui est testé — mais
c'est une brique construite, testée, documentée et jamais utilisée. Le temps
est passé ailleurs, et les textes ont finalement été réécrits à la main dans
les données, le 3 décembre.

C'est la leçon la plus inconfortable de ce projet : **j'ai construit l'outil
qui industrialise la réécriture, puis j'ai fait la réécriture à la main.** Le
garde-fou, le choix de modèle configurable, l'arrêt au premier échec fatal —
tout cela existe et ne sert pour l'instant à rien.

**Ce que j'ai appris sur l'évaluation.** Un modèle qui reformule invente. Pas
beaucoup, mais assez : un chiffre arrondi, un nom propre ajouté, une
affirmation attribuée à une source. Sur un outil commercial, une phrase
inventée découverte en rendez-vous détruit la confiance dans tout le reste.
D'où `scripts/garde-fou.mjs`, qui rejette toute phrase introduisant un nombre
ou un nom propre absent de l'original, un préambule, du markdown, une
longueur excessive ou une phrase non terminée. Il a ses propres tests, dont
trois cas d'invention réels rencontrés pendant la génération. Une phrase
rejetée garde `texte: null` et **l'original est affiché**.

## Ce que j'ai construit pour la Data, ou avec elle

- **Le pont de données.** `scripts/import-fiches.mjs` traduit leur fichier
  consolidé en sept fichiers normalisés. La source n'est jamais modifiée ;
  les textes écrits à la main survivent ; les compteurs sont recalculés.
- **Le contrat d'interface.** `openapi.yaml`, ramené à la seule route qui
  existe réellement, `POST /api/transcription`. Il décrivait auparavant une
  API FastAPI qui n'a jamais été écrite.
- **L'isolation du fournisseur.** `lib/server/transcription.ts` est le seul
  fichier du projet à savoir que Groq existe, marqué `server-only` pour
  qu'une erreur d'import échoue à la construction plutôt qu'en production.
- **Le cache, et son indicateur.** Les transcriptions sont mises en cache
  côté serveur, clé = empreinte SHA-256 des octets de l'audio et des indices
  de vocabulaire. L'écran dit si la réponse vient du cache ou d'un appel
  neuf, et l'en-tête `X-Transcription-Origine` porte la même information. Le
  son n'est jamais conservé, seulement l'empreinte et le texte.
- **Le déploiement.** Un seul secret, `GROQ_API_KEY`, jamais préfixé
  `NEXT_PUBLIC_`, jamais dans le dépôt. **Sans la clé, l'application
  fonctionne** : le bouton de dictée disparaît, le commercial écrit, le
  compte rendu sort pareil.

## Mes nouvelles compétences en IA

Celle qui compte, et que je n'avais pas il y a quatre semaines : **savoir
quand ne pas mettre d'IA.**

Deux décisions de ce projet l'illustrent.

**Les besoins adjacents.** Je voulais proposer, à partir d'un sujet détecté
chez un client, le sujet voisin qui en découle. J'ai d'abord calculé une
co-occurrence sur le portefeuille. Le calcul ne donne rien : sur vingt
clients, chaque paire de sujets n'apparaît qu'une fois, et deux clients au
maximum partagent un secteur. Afficher « 1 client sur 20 » comme une tendance
aurait été une statistique inventée. J'ai écrit une table de règles métier à
la place — réduire le sucre amène l'amertume des édulcorants, une base
végétale amène le masquage. **Une règle métier est discutable par un expert ;
une corrélation sur un échantillon trop petit ne l'est pas.**

**Les rapprochements entre la veille et le portefeuille.** La première
version avait un repli : si aucun thème ne correspondait vraiment, elle
proposait quand même le signal le plus proche. Elle a proposé un article sur
la crise des œufs pour une réglementation sur les microplastiques. J'ai
supprimé le repli entièrement. Deux situations avec un levier défendable
valent mieux que cinq dont une est absurde.

Le reste suit de là : sortir les appels du chemin de rendu, calculer hors
ligne, encadrer toute sortie par un contrôle testé, et rendre visible ce qui
vient du cache.

## L'IA dans de futurs projets

Mon avis, formé sur ce projet.

**Là où elle paie :** quand la sortie est vérifiable par une machine, et
quand le coût d'une erreur est faible ou rattrapable. La transcription
cochait les deux — le commercial relit le texte, le corrige, et le clavier
reste disponible si tout échoue. La reformulation aussi, parce qu'elle tourne
hors ligne et passe un garde-fou avant d'être commise.

**Là où elle ne vaut pas son coût :** quand une table de six entrées fait le
travail. Les champs à vocabulaire fermé de GOR — six valeurs pour
`info_sought`, deux motifs pour `to_verify` — passent par des gabarits.
Gratuit, instantané, rigoureusement identique à chaque affichage, relu une
seule fois pour de bon. Payer un modèle pour faire moins bien qu'une table
n'a pas de sens.

**Là où elle est dangereuse :** quand elle produit une affirmation que
personne ne peut vérifier avant qu'elle n'atteigne un client. C'est le cas de
tout ce qui ressemble à une statistique ou à une source.

La question que je poserai en premier sur un prochain projet n'est plus
« quel modèle ? » mais **« qui vérifie la sortie, et avant ou après qu'elle
soit vue ? »**

## L'IA pour coder

J'ai travaillé avec Claude, et un des PM l'utilisait aussi, de son côté, sur
la direction artistique du volet. `AGENTS.md` porte maintenant les règles du
dépôt : lire `docs/adr/` avant d'ajouter une dépendance, ne pas contredire un
ADR accepté, proposer un nouvel ADR plutôt que contourner — plus les chemins,
les commandes et les pièges propres à ce projet.

**Ce qui a marché : le volume.** Sans assistant, le périmètre livré n'était
pas atteignable sur le temps de cours disponible. Les écrans, les 132 tests
unitaires, les 129 assertions de bout en bout et la documentation n'auraient
pas existé.

**Ce qui a échoué : du texte généré non relu est entré dans le dépôt.** Deux
exemples précis.

- L'ADR 3 contenait six occurrences de `[cite: 1]`, marques d'un
  copier-coller d'assistant jamais relu. Elles sont restées du 10 novembre au
  6 décembre.
- Les ADR 1 et 2 étaient des blocs de texte d'une seule ligne, sans titres ni
  paragraphes — du contenu collé sans mise en forme, donc sans lecture.
- Plus grave que la forme : ces ADR décrivaient PostgreSQL, FastAPI, ngrok,
  GSAP et Anime.js. **Rien de tout cela n'a été construit.** Le document
  avait l'air sérieux et disait le contraire de la réalité pendant trois
  semaines.

La leçon n'est pas « l'assistant invente ». C'est que **du texte plausible
passe la relecture plus facilement que du texte maladroit**, et qu'une
documentation d'architecture est exactement le genre de document que personne
ne relit en détail.

## Les risques à surveiller, en tech-lead

Deux risques observés sur ce projet, pas une liste théorique.

**Du texte non relu qui entre dans le dépôt.** Observé sur les ADR, pendant
trois semaines, sans que personne ne le voie. Ce que je mettrais en place :
une ligne dans le modèle de pull request — « tout fichier produit par un
assistant a été lu ligne à ligne » — à cocher explicitement, et un contrôle
automatique des résidus les plus courants dans la CI. La documentation est
plus exposée que le code, parce que le code casse et pas elle.

**La charge de relecture concentrée sur une personne.** Observé
structurellement : seul profil technique, donc seul relecteur possible d'un
code produit beaucoup plus vite qu'avant. L'assistant déplace le travail de
l'écriture vers la revue, et si une seule personne peut relire, le goulot se
déplace sans se réduire — il s'aggrave. Ce que je mettrais en place : rendre
la CI bloquante sur tout ce qu'une machine peut vérifier à ma place, pour que
ma relecture humaine porte sur les décisions et non sur la syntaxe. C'est la
raison de l'action 3 de la [rétrospective collaboration](./collaboration.md).

Sur une équipe plus grande, j'ajouterais une règle : **personne ne propose
une pull request qu'il ne sait pas expliquer à l'oral.** C'est le seul filtre
qui attrape le code non compris, et aucune machine ne le remplace.
