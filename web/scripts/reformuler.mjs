/**
 * La passe de reformulation, hors ligne.
 *
 *   pnpm run reformuler            → appelle le modèle et écrit le fichier
 *   pnpm run reformuler:simuler    → exécute tout sans réseau, pour vérifier
 *
 * Pourquoi un script et pas un appel au moment de l'affichage. Un commercial
 * qui ouvre une préparation ne peut pas attendre deux secondes qu'un modèle
 * reformule ses points d'attention, et si le quota tombe il se retrouve avec
 * un écran vide au lieu d'un écran maladroit. Ici, le texte est produit une
 * fois, **relu**, corrigé à la main si besoin, puis lu instantanément par
 * l'application. C'est aussi ce qui permet de livrer à Givaudan une sortie
 * dont chaque phrase a été validée par un humain.
 *
 * Ce que le script ne touche pas : les champs à vocabulaire fermé
 * (`info_sought`, `to_verify`, la solidité). Six valeurs possibles se
 * traduisent mieux par un gabarit écrit une fois — c'est `lib/phrases.ts`.
 *
 * Le fichier produit est fait pour être **modifié à la main**. Changez un
 * `texte`, il est utilisé tel quel au prochain démarrage ; mettez-le à `null`,
 * l'original revient.
 */

import { readFile, writeFile } from 'node:fs/promises';
import { verifier } from './garde-fou.mjs';

/**
 * Le modèle, et pourquoi il n'est pas écrit en dur une fois pour toutes.
 *
 * Le catalogue de Groq bouge vite : `llama-3.3-70b-versatile` a été arrêté le
 * 16 août 2026, et la famille Llama entière avec. Groq recommande
 * `openai/gpt-oss-120b` en remplacement, et c'est donc le défaut ici — mais
 * il se remplace sans toucher au code, par `--modele=` ou par `GROQ_MODELE`
 * dans `web/.env.local`. `pnpm run modeles` dit ce qui est disponible sur la
 * clé du moment, qui est la seule source de vérité.
 */
const MODELE =
  process.argv.find((arg) => arg.startsWith('--modele='))?.slice(9) ??
  process.env.GROQ_MODELE ??
  'openai/gpt-oss-120b';

const URL_GROQ = 'https://api.groq.com/openai/v1/chat/completions';

/** Le palier gratuit plafonne à une trentaine d'appels par minute. */
const PAUSE_MS = 2100;

const simulation = process.argv.includes('--simuler');
const sortie =
  process.argv.find((arg) => arg.startsWith('--sortie='))?.slice(9) ??
  (simulation
    ? 'data/reformulations.simulation.json'
    : 'data/reformulations.json');

/* ------------------------------------------------------------------ *
 * Ce qu'on donne à réécrire
 * ------------------------------------------------------------------ */

/**
 * Chaque famille de champ a son instruction propre : « pourquoi cette
 * question » et « par où commencer » ne se réécrivent pas de la même façon.
 * La clé, elle, doit rester stable d'une génération à l'autre, sinon les
 * corrections faites à la main seraient perdues au passage suivant.
 */
const FAMILLES = {
  why: 'Cette phrase explique à un commercial pourquoi une question vaut la peine d’être posée en rendez-vous. Elle doit dire ce qui manque aujourd’hui et ce que ça empêche de faire.',
  blocker:
    'Cette phrase décrit ce qui bloque l’avancement d’une opportunité commerciale.',
  reasoning:
    'Cette phrase explique pourquoi un sujet a été remonté au commercial, à partir de ce qui a été observé chez le client.',
  action:
    'Cette phrase suggère par où commencer l’échange avec le client. Elle doit se lire comme une action que le commercial peut faire.',
};

async function json(chemin) {
  return JSON.parse(await readFile(new URL(`../${chemin}`, import.meta.url)));
}

async function aReecrire() {
  const [questions, opportunites, justifications] = await Promise.all([
    json('data/json/suggested-questions.json'),
    json('data/json/opportunities.json'),
    json('data/json/opportunity-justifications.json'),
  ]);

  const items = [];
  const ajouter = (cle, famille, original) => {
    const texte = (original ?? '').trim();
    if (texte.length > 0) items.push({ cle, famille, original: texte });
  };

  for (const set of questions) {
    const id = set.opportunity_id ?? set.id;
    set.questions?.forEach((question, index) =>
      ajouter(`why:${id}:${index}`, 'why', question.why),
    );
    ajouter(`blocker:${id}`, 'blocker', set.blocker);
  }

  for (const justification of justifications) {
    // On réécrit le raisonnement **sans** sa queue de machine : les signaux
    // qu'elle recopiait sont déjà affichés en pastilles sous le texte.
    const propre = (justification.reasoning ?? '').split(
      /\s*Signaux?\s+retenus?\s*:/i,
    )[0];
    ajouter(`reasoning:${justification.opportunity_id}`, 'reasoning', propre);
  }

  for (const opportunite of opportunites) {
    ajouter(`action:${opportunite.id}`, 'action', opportunite.next_action);
  }

  return items;
}

/* ------------------------------------------------------------------ *
 * L'appel au modèle
 * ------------------------------------------------------------------ */

const CONSIGNE = [
  'Tu réécris une phrase affichée dans un outil d’aide à la vente, pour qu’un commercial la comprenne d’un seul coup d’œil.',
  '',
  'Règles absolues :',
  '- N’ajoute AUCUNE information. Aucun chiffre, aucune date, aucun pourcentage, aucun nom de pays, de marque, de client ou de produit qui ne soit pas déjà dans la phrase d’origine.',
  '- Tu peux rendre explicite une conséquence déjà contenue dans la phrase. Tu ne peux pas en inventer une nouvelle.',
  '- N’attribue RIEN à une source : pas de « selon… », pas de lien, pas de « publié… ». Les sources sont affichées à part par l’application.',
  '- Une à deux phrases, 300 caractères au maximum.',
  '- Français courant et concret, à la deuxième personne quand on s’adresse au commercial. Pas de jargon, pas de liste, pas de markdown.',
  '- Réponds uniquement par la phrase réécrite, sans préambule et sans guillemets.',
].join('\n');

async function demander(item, cle) {
  const reponse = await fetch(URL_GROQ, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${cle}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: MODELE,
      // Assez bas pour rester fidèle, assez haut pour que la phrase ne soit
      // pas un simple remaniement de mots.
      temperature: 0.3,
      max_tokens: 220,
      messages: [
        { role: 'system', content: CONSIGNE },
        {
          role: 'user',
          content: `${FAMILLES[item.famille]}\n\nPhrase à réécrire :\n${item.original}`,
        },
      ],
    }),
    signal: AbortSignal.timeout(30_000),
  });

  if (reponse.status === 429) {
    const attente = Number(reponse.headers.get('retry-after') ?? 20) * 1000;
    console.error(`  quota atteint, pause de ${Math.round(attente / 1000)} s`);
    await new Promise((resolve) => setTimeout(resolve, attente));
    return demander(item, cle);
  }

  if (!reponse.ok) {
    const corps = (await reponse.text()).slice(0, 300);

    // Modèle inconnu, clé refusée, compte suspendu : ces trois pannes vaudront
    // pour les 157 appels. Continuer produirait 157 lignes d'erreur
    // identiques et ferait perdre dix minutes avant de comprendre — c'est
    // exactement ce qui s'est passé au premier essai. On s'arrête net, et on
    // dit quoi faire.
    if ([400, 401, 403, 404].includes(reponse.status)) {
      const fatale = new Error(
        `Groq a répondu ${reponse.status} : ${corps}\n\n` +
          (reponse.status === 404
            ? `Le modèle « ${MODELE} » n’existe pas sur cette clé. Lancez\n` +
              '`pnpm run modeles` pour voir ce qui est disponible, puis\n' +
              '`pnpm run reformuler --modele=<identifiant>`.'
            : 'Vérifiez GROQ_API_KEY dans web/.env.local.'),
      );
      fatale.fatale = true;
      throw fatale;
    }

    throw new Error(`Groq a répondu ${reponse.status} : ${corps}`);
  }

  const donnees = await reponse.json();
  return donnees.choices?.[0]?.message?.content ?? '';
}

/**
 * La doublure du mode simulation.
 *
 * Elle ne prétend pas écrire mieux — elle permet de vérifier sans réseau tout
 * ce qui peut casser : la lecture des données, les clés, le garde-fou, le
 * format de sortie. Un item sur sept se voit volontairement affublé d'un
 * chiffre inventé, pour qu'on constate que le garde-fou le rejette au lieu de
 * le laisser passer.
 */
function simuler(item, rang) {
  const base = item.original.replace(/\.$/, '');
  if (rang % 7 === 3) return `${base}, ce qui représente 30 % du volume.`;
  return `${base}, et c’est ce qu’il faut éclaircir pendant l’échange.`;
}

/* ------------------------------------------------------------------ *
 * Le passage
 * ------------------------------------------------------------------ */

async function principal() {
  const cle = process.env.GROQ_API_KEY;
  if (!simulation && !cle) {
    console.error(
      'GROQ_API_KEY absente. Renseignez-la dans web/.env.local, ou lancez\n' +
        '`pnpm run reformuler:simuler` pour vérifier le script sans réseau.',
    );
    process.exit(1);
  }

  const items = await aReecrire();
  console.log(
    `${items.length} phrases à réécrire${simulation ? ' (simulation, sans réseau)' : ` avec ${MODELE}`}.`,
  );

  const entrees = {};
  let acceptes = 0;
  const rejets = [];

  for (const [rang, item] of items.entries()) {
    let brut;
    try {
      brut = simulation ? simuler(item, rang) : await demander(item, cle);
    } catch (erreur) {
      if (erreur.fatale) {
        console.error(`\n${erreur.message}\n`);
        console.error('Rien n’a été écrit : votre fichier actuel est intact.');
        process.exit(1);
      }
      console.error(`  ${item.cle} : ${erreur.message}`);
      entrees[item.cle] = {
        origine: item.original,
        texte: null,
        etat: 'echec',
        raison: erreur.message.slice(0, 160),
      };
      continue;
    }

    const controle = verifier(item.original, brut);

    if (controle.ok) {
      acceptes += 1;
      entrees[item.cle] = {
        origine: item.original,
        texte: controle.texte,
        etat: 'accepte',
      };
    } else {
      rejets.push(`${item.cle} — ${controle.raison}`);
      entrees[item.cle] = {
        origine: item.original,
        // Rejetée : l'application reprendra l'original. La proposition est
        // conservée pour qu'on puisse juger, pas pour être affichée.
        texte: null,
        etat: 'rejete',
        raison: controle.raison,
        proposition: brut.trim().slice(0, 400),
      };
    }

    if ((rang + 1) % 20 === 0) {
      console.log(`  ${rang + 1}/${items.length}…`);
    }
    if (!simulation) {
      await new Promise((resolve) => setTimeout(resolve, PAUSE_MS));
    }
  }

  await writeFile(
    new URL(`../${sortie}`, import.meta.url),
    `${JSON.stringify(
      {
        genereLe: new Date().toISOString(),
        modele: simulation ? 'simulation' : MODELE,
        acceptes,
        rejetes: items.length - acceptes,
        entrees,
      },
      null,
      2,
    )}\n`,
  );

  console.log(
    `\n${acceptes} acceptées, ${items.length - acceptes} rejetées → ${sortie}`,
  );
  if (rejets.length > 0) {
    console.log('\nRejets (l’original est conservé) :');
    for (const rejet of rejets.slice(0, 15)) console.log(`  - ${rejet}`);
    if (rejets.length > 15) console.log(`  … et ${rejets.length - 15} autres`);
  }
  console.log(
    '\nRelisez le fichier avant de livrer : chaque « texte » peut être corrigé\n' +
      'à la main, et un « texte » mis à null fait revenir l’original.',
  );
}

await principal();
