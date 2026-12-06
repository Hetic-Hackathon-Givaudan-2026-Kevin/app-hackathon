/**
 * Les modèles réellement disponibles sur **notre** clé.
 *
 *   pnpm run modeles
 *
 * Pourquoi ce script existe : le catalogue de Groq bouge. `llama-3.3-70b`
 * a été arrêté en août 2026, et la famille Llama entière avec. Un nom de
 * modèle écrit en dur dans le code a donc une date de péremption, et la seule
 * source de vérité est le compte qui paie — pas une documentation, pas une
 * mémoire de développeur.
 *
 * Dix secondes ici évitent de relancer une génération de six minutes pour
 * s'entendre dire qu'un modèle n'existe plus.
 */

const cle = process.env.GROQ_API_KEY;

if (!cle) {
  console.error(
    'GROQ_API_KEY absente. Renseignez-la dans web/.env.local (la même que pour la dictée).',
  );
  process.exit(1);
}

const reponse = await fetch('https://api.groq.com/openai/v1/models', {
  headers: { Authorization: `Bearer ${cle}` },
  signal: AbortSignal.timeout(20_000),
});

if (!reponse.ok) {
  console.error(
    `Groq a répondu ${reponse.status} : ${(await reponse.text()).slice(0, 300)}`,
  );
  process.exit(1);
}

const { data = [] } = await reponse.json();

// La transcription et la synthèse vocale n'ont rien à faire dans une liste de
// modèles de reformulation : on les écarte pour que la bonne réponse saute aux
// yeux.
const horsSujet = /whisper|tts|orpheus|guard|safeguard|embed/i;
const conversation = data
  .filter((modele) => !horsSujet.test(modele.id))
  .sort((a, b) => a.id.localeCompare(b.id));

console.log(
  `${conversation.length} modèles de conversation disponibles sur cette clé :\n`,
);
for (const modele of conversation) {
  const fenetre = modele.context_window
    ? ` · ${Math.round(modele.context_window / 1024)} k de contexte`
    : '';
  console.log(`  ${modele.id}${fenetre}`);
}

console.log(
  '\nPour en utiliser un :\n' +
    '  pnpm run reformuler --modele=<identifiant>\n' +
    'ou, de façon durable, ajoutez dans web/.env.local :\n' +
    '  GROQ_MODELE=<identifiant>',
);

const autres = data.filter((modele) => horsSujet.test(modele.id));
if (autres.length > 0) {
  console.log(
    `\n(${autres.length} autres modèles sur cette clé — transcription, synthèse vocale, modération — non listés ici.)`,
  );
}
