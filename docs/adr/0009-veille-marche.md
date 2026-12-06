# 9. La veille marché : chercher hors du portefeuille

- Statut : remplacée par [0014](./0014-veille-marche.md) et
  [0015](./0015-ponts-portefeuille-veille.md) — elle portait deux
  décisions.
- Date : 2026-12-02
- Décideurs : l'équipe Tech, après retour d'un commercial de Givaudan

## Contexte

Un commercial de Givaudan a vu la démonstration et a dit l'essentiel : l'outil
est bien, mais il résout le problème le moins douloureux. Préparer un
rendez-vous qu'on a déjà, c'est du confort. Trouver un rendez-vous qu'on n'a
pas, c'est du chiffre d'affaires. Il a demandé si GOR pouvait aussi repérer des
prospects à partir de ce qui se dit publiquement du marché.

## Décision

**On lit le marché, pas les réseaux sociaux.** La demande parlait de « réseaux
sociaux », mais deux raisons l'écartent sous cette forme. La première est
technique et décide tout : LinkedIn exige une session et bloque activement le
moissonnage, donc une démonstration qui en dépend tombe au pire moment.
La seconde est que ces plateformes ne portent aucun signal B2B industriel
exploitable. Ce qui en porte, et qui est public et citable : les annonces de
lancement, la presse spécialisée, la réglementation, les salons, les levées de
fonds, les communiqués de marque.

**Aucun signal sans lien.** Chaque élément affiché porte sa source, sa date et
son adresse, et le lien s'ouvre sur la page qui l'a publié. C'est la seule
façon de rendre crédible une information venue du dehors. Un prospect qu'on ne
peut pas vérifier n'est pas un prospect, c'est une intuition.

**Aucune donnée personnelle.** On ne traite que de l'information d'entreprise :
jamais un profil, jamais une publication de personne. Givaudan a dit qu'ils
feraient eux-mêmes le filtre juridique — en ne leur livrant que des annonces
d'entreprises, ce filtre devient trivial à appliquer, et l'affirmation est
écrite à l'écran plutôt que cachée dans une documentation.

**Les fournisseurs d'ingrédients sont disqualifiés, pas pénalisés.** Cargill,
Ingredion, CJ BIO, Lallemand, Saltwell apparaissent partout dans la presse
spécialisée sur exactement les mêmes thèmes que Givaudan — parce que ce sont
des concurrents. Aucun barème ne doit pouvoir les faire remonter, même très
bien notés sur tous les autres critères : c'est une règle, pas une
pondération. Même traitement pour les éditeurs de logiciels, qui n'achèteront
jamais d'arôme.

**Ce qui est écarté est montré, avec sa raison.** Un moteur qui remonte tout ne
vaut rien. La vue affiche les entreprises vues et refusées, à l'image des
« sujets déclassés faute de preuves » de l'analyse interne.

**Le portefeuille est dédoublonné**, par le nom comme par le groupe. L'échec
numéro un des outils de prospection est de proposer un compte déjà client, ou
déjà suivi par un collègue. D'où aussi la réserve systématique sur les grands
comptes : « vérifiez en interne qu'aucun collègue ne le suit déjà ».

**Les questions d'un premier contact ne sont pas celles d'un client.** Face à
un client, une question creuse un besoin connu. Face à une entreprise qui ne
connaît pas Givaudan, un premier appel a trois objectifs : vérifier que le
signal est réel, trouver qui décide, et obtenir un deuxième rendez-vous.
`lib/approche.ts` compose donc ses propres questions, sans toucher à celles du
portefeuille.

## Les deux ponts avec le portefeuille

La veille et le portefeuille ne devaient pas rester deux moitiés séparées. Un
commercial de Givaudan l'a dit après la démonstration : les clients qui
marchent bien doivent servir à convertir les prospects, et les clients bloqués
doivent pouvoir être débloqués par ce qu'on trouve dehors.

**Pont 1 — le portefeuille sert la prospection.** Sur la fiche d'un prospect,
GOR montre les clients du portefeuille déjà traités sur le même sujet, avec la
preuve datée : un projet actif, un échantillon envoyé, un échange. Ça
transforme « on pourrait » en « on sait faire ». L'interface rappelle la limite
d'usage : ça sert à savoir que la maison sait faire, pas à citer un nom — on ne
nomme pas un client à un prospect sans son accord.

**Pont 2 — la prospection ressert le portefeuille.** Une opportunité qui dort
ne se débloque pas en rappelant pour rappeler : le commercial n'a rien de
nouveau à dire, et il le sait, donc il ne rappelle pas. GOR remonte donc les
opportunités sans le moindre signal depuis plus d'un mois — le seuil à trente
jours est celui de la plupart des CRM — et leur associe un fait public du même
sujet. Le meilleur exemple du jeu de données le dit mieux qu'un argumentaire :
une opportunité de réduction du sucre arrêtée sur « aucun objectif chiffré »,
et un concurrent qui annonce publiquement une gamme à moins 30 %. Le chiffre
qui manquait vient d'être donné par le marché.

**Le rapprochement est explicite, jamais calculé par similarité de mots.** La
veille parle en thèmes de marché, le CRM en catégories d'opportunité : une
table d'équivalences écrite à la main est le seul endroit où les deux
vocabulaires se rencontrent. Et il n'y a **aucun repli générique** : si aucun
signal public ne parle réellement du même sujet, la situation n'est pas
remontée. La première version en avait un, et elle a produit exactement le
contresens qu'on redoutait — un article sur la crise des œufs proposé pour une
réglementation sur les microplastiques. Deux situations avec un levier
défendable valent mieux que cinq dont une est absurde.

**L'ordre d'affichage suit la solidité du levier**, pas l'ancienneté du
silence : un fait daté se raconte mieux au téléphone qu'un article sans date,
même si le silence dure depuis plus longtemps.

## Conséquences

Ce qu'on accepte :

- **Le jeu de données est curé à la main pour la démonstration.** Les six
  prospects et les huit entreprises écartées sont réels, avec leurs sources
  réelles et datées, rassemblés par recherche publique. L'ingestion
  automatique — flux de presse spécialisée, flux réglementaires — est la suite
  naturelle, et elle se branche sur le même modèle.
- Une partie des signaux ne porte pas de date, parce que la source ne la donne
  pas. On l'affiche comme telle, « date non précisée », plutôt que d'en
  inventer une, et le prospect concerné porte la réserve « à recouper avant
  d'appeler ».
- Un grand compte comme Alpro est probablement déjà suivi. On le remonte quand
  même, en le disant : c'est une extension de périmètre, pas une prospection.

Ce qu'on gagne : le récit du produit devient complet — trouver, préparer,
accompagner, débriefer — et l'architecture n'a presque pas bougé. Une piste
était déjà « un sujet, plusieurs clients » ; un prospect est une piste dont le
client n'est pas dans le CRM. La préparation, le mode pendant et le débrief
n'ont pas été touchés.
