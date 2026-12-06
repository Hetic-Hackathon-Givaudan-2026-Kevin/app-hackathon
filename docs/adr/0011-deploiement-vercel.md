# 11. Déployer sur Vercel, en un seul projet Next

- Statut : acceptée
- Date : 2026-12-06
- Décideurs : l'équipe Tech
- Remplace, pour cette décision : [0004](./0004-docker-pnpm-vercel.md)
- Adresse de production : <https://app-hackathon-xi.vercel.app/>
- Annexe : [critères, notation et stratégie](../deploiement.md)

## Contexte

Le lien public doit répondre **sans nous jusqu'au 31 décembre 2026**, pour
zéro euro et sans carte bancaire.

Ce qu'il y a à héberger tient en une brique : un projet Next. Il n'y a ni
base de données ([0010](./0010-donnees-fichiers.md)) ni back-end séparé
([0016](./0016-pas-de-backend-separe.md)) — la contrainte de temps du
hackathon a conduit à tout garder dans le front pour que la preuve de
concept soit livrable. Une seule route serveur existe,
`app/api/transcription`, et un seul secret, `GROQ_API_KEY`.

Sept critères ont été posés et pondérés **avant** de regarder les offres ;
ils sont dans l'annexe, avec la notation complète.

## Options

Chiffres relevés le 6 décembre 2026, sources dans l'annexe.

1. **Vercel, offre Hobby** — 100 Go de transfert, 1 M d'invocations, 300 s
   par fonction. Rendu serveur Next sans adaptateur, retour arrière en un
   clic. Mais l'offre est réservée à un **usage personnel non commercial**.
   Score : **124 / 130**.
2. **Cloudflare Workers** — bande passante illimitée, 100 000 requêtes par
   jour, usage commercial non restreint. Mais le rendu serveur Next ne
   tourne plus sur Pages : il faut passer par `vinext`, en bêta, ou par
   OpenNext. Score : **112 / 130**.
3. **Netlify, offre Free** — 300 crédits par mois, dont **15 par
   déploiement de production**, et **le site s'arrête à zéro crédit**.
   Vingt déploiements avant la moindre visite, quand le dépôt a reçu dix
   fusions en quatre jours. Score : **103 / 130**.

## Décision

Nous choisissons **Vercel, offre Hobby**, pour la seule brique à héberger :
un dépôt, un projet, un déploiement. `Root Directory` sur `web/`, Node 24,
gestionnaire de paquets déduit de `web/pnpm-lock.yaml`.

Parce que **c'est le seul des trois qui ne demande aucune adaptation et dont
rien ne s'arrête tout seul avant le 31 décembre**. Il ne perd des points que
sur le critère le moins pondéré, et ce point est nommé ci-dessous plutôt que
caché.

## Conséquences

- Positives : aucun service à réveiller, aucun adaptateur à maintenir,
  retour arrière immédiat depuis le tableau de bord, et le `Dockerfile`
  reste disponible pour le développement local
  ([0013](./0013-image-docker-standalone.md)).
- Négatives, à accepter : l'offre Hobby **interdit l'usage commercial**, et
  ce projet porte le nom d'une entreprise réelle — nous l'assumons pour la
  durée de l'évaluation, sans revenu ni publicité. Les journaux ne sont
  gardés qu'une heure. Une seule construction à la fois. La première requête
  après une longue inactivité paie un démarrage à froid.
- À revoir si : le projet dépasse le cadre du cours — un pilote réel, un
  revenu, une publicité. Le choix se rejoue alors entre Vercel Pro et
  Cloudflare, deuxième au classement, dont l'offre n'interdit pas l'usage
  commercial. La bascule est estimée à un jour de travail.
