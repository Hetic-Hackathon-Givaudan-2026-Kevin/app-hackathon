# Fichiers Data pour Tech (30/11/2026)

| Fichier | Contenu | Usage dans l'app |
|---|---|---|
| `evaluation_detection_resume.json` | Scores de la détection : total, par spécialité, par type de cas, avant/après correction | Écran ou slide « pertinence » (tableau, graphique) |
| `evaluation_detection_detail.json` | Même évaluation, client par client (justes, manquées, en trop) | Détail si besoin, sinon ignorer |
| `fiches_clients_20.json` | 20 fiches clients fictives (2 divisions Givaudan) | Liste et fiche client |
| `questions_clients_20_plan_b.json` | 3 questions préparées par client, au format exact de `/questions-client` (`source: "simule"`) | Plan B si l'API RAG ne répond pas |

Toutes les données sont fictives. Les anciens `questions_clients.json` et `resultats_evaluation.json` (6 clients, anciens noms) sont périmés : ne plus les utiliser.

Champs `precision`, `rappel`, `f1` : nombres entre 0 et 1 (0.72 = 72 %).
