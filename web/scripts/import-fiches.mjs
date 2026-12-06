#!/usr/bin/env node
/**
 * Transforme les fiches clients consolidées en les fichiers normalisés que
 * l'application lit déjà.
 *
 *   node scripts/import-fiches.mjs
 *
 * La source est `data/source/fiches_clients_20.json`, livrée par l'équipe
 * Data. L'application, elle, lit six fichiers séparés — un par entité. Ce
 * script fait la traduction, et rien d'autre : aucun composant ni aucun
 * module de `lib/` n'a besoin de changer quand les données changent.
 *
 * Deux champs ne figurent pas dans la source : le `reasoning` d'une
 * justification, et le couple `objective` / `blocker` d'un jeu de questions.
 * Pour les entités déjà présentes, le texte existant est **conservé** : il a
 * été écrit à la main et le script ne l'écrase jamais. Pour les nouvelles, il
 * est composé à partir des champs réels, et leur liste est affichée en fin
 * d'exécution — à faire relire par l'équipe Data.
 *
 * C'est aussi la forme qu'aura le chargement Supabase : une table par
 * fichier, et ce même script en guise de semis.
 *
 * ⚠️ **Cette protection ne couvre que ces deux champs.** Depuis la PR #67,
 * les descriptions d'opportunités et les textes de signaux ont été réécrits
 * à la main en français clair, et des raisonnements rattachés au mauvais
 * sujet ont été corrigés. Ces textes-là viennent de la source : le script
 * les réécrase. Tant que les corrections ne sont pas remontées dans la
 * fiche source, lancer ce script annule ce travail — d'où le garde-fou
 * ci-dessous, qui refuse de partir sans `--force`.
 */

import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = join(root, 'data', 'source', 'fiches_clients_20.json');
const out = join(root, 'data', 'json');

// Le garde-fou. Il coûte quatre lignes et évite de perdre en silence une
// journée de réécriture : un script destructeur qui part sans rien demander
// finit toujours par être lancé par quelqu'un qui n'a pas lu le README.
if (!process.argv.includes('--force')) {
  console.error(
    [
      '',
      '  Import interrompu.',
      '',
      '  Les descriptions d’opportunités et les textes de signaux ont été',
      '  réécrits à la main (PR #67) et ne sont pas encore remontés dans',
      '  data/source/fiches_clients_20.json. Cet import les écraserait.',
      '',
      '  Remontez d’abord les corrections dans la fiche source, ou forcez :',
      '',
      '    pnpm run data:import -- --force',
      '',
    ].join('\n'),
  );
  process.exit(1);
}

const read = (path, fallback = []) => {
  try {
    return JSON.parse(readFileSync(path, 'utf8'));
  } catch {
    return fallback;
  }
};

const write = (name, value) => {
  writeFileSync(join(out, name), JSON.stringify(value, null, 2) + '\n', 'utf8');
  return value.length;
};

const SOURCE_LABEL = {
  compte_rendu: 'compte rendu',
  email: 'courriel',
  rendez_vous: 'rendez-vous',
  veille: 'veille',
  appel: 'appel',
};

const fiches = read(src, null);
if (!Array.isArray(fiches)) {
  console.error(`Source introuvable ou illisible : ${src}`);
  process.exit(1);
}

// Ce qui a été écrit à la main et doit survivre à une réimportation.
const previousQuestions = read(join(out, 'suggested-questions.json'));
const previousJustifications = read(
  join(out, 'opportunity-justifications.json'),
);
const keptQuestions = new Map(
  previousQuestions.map((q) => [q.opportunity_id, q]),
);
const keptReasoning = new Map(
  previousJustifications.map((j) => [j.opportunity_id, j.reasoning]),
);

const clients = [];
const projects = [];
const opportunities = [];
const signals = [];
const insights = [];
const questions = [];
const justifications = [];
const generated = { reasoning: [], objective: [] };
const ecarts = [];

for (const fiche of fiches) {
  const { identite, indicateurs, synthese, historique } = fiche;

  // Les compteurs affichés sont recalculés depuis les listes, et non repris
  // des `indicateurs` de la source : ceux-ci comptent toutes les
  // opportunités, là où l'application affiche « détectées » et « à qualifier »
  // par statut. Compter à partir de la donnée elle-même évite que les deux
  // divergent — c'est exactement ce que vérifie `npm run check:data`.
  const actifs = fiche.projets.filter((p) => p.status === 'actif');
  const parStatut = (statut) =>
    fiche.opportunites.filter((o) => o.status === statut).length;

  clients.push({
    ...identite,
    projectsCount: actifs.length,
    opportunitiesDetected: parStatut('detectee'),
    opportunitiesToQualify: parStatut('a_qualifier'),
  });

  if (indicateurs.projets_actifs !== actifs.length) {
    ecarts.push(
      `client ${identite.id} : projets actifs annoncés ${indicateurs.projets_actifs}, comptés ${actifs.length}`,
    );
  }

  projects.push(...fiche.projets);
  insights.push({
    client_id: identite.id,
    summary: synthese,
    history: historique,
  });

  for (const opportunite of fiche.opportunites) {
    const { signaux = [], ...opportunity } = opportunite;
    opportunities.push(opportunity);
    signals.push(...signaux);

    // « Reste à vérifier » : les points à confirmer qui nomment cette
    // opportunité. Le rapprochement se fait sur le titre, seul lien que la
    // source fournit entre les deux listes.
    const toVerify = (fiche.a_confirmer ?? []).filter((item) =>
      item.includes(opportunity.title),
    );

    let reasoning = keptReasoning.get(opportunity.id);
    if (!reasoning) {
      const cited = signaux
        .map(
          (signal) =>
            `${signal.description.replace(/\.$/, '')} (${
              SOURCE_LABEL[signal.source_type] ?? signal.source_type
            }, ${signal.source_date}, ${signal.evidence_type}, fiabilité ${signal.confidence})`,
        )
        .join(' ; ');
      reasoning = cited
        ? `${opportunity.description} Signaux retenus : ${cited}.`
        : opportunity.description;
      generated.reasoning.push(opportunity.id);
    }

    if (reasoning || toVerify.length > 0) {
      justifications.push({
        opportunity_id: opportunity.id,
        reasoning,
        to_verify: toVerify,
      });
    }
  }

  // Les trois questions sont préparées **par client**, pas par opportunité :
  // leurs `lien` peuvent viser deux opportunités différentes, voire un
  // projet. On garde donc le jeu entier et on le rattache à l'opportunité
  // qu'il vise le plus souvent — c'est elle que le commercial prépare.
  const posees = fiche.questions_preparatoires ?? [];
  if (posees.length === 0) continue;

  const ids = new Set(fiche.opportunites.map((item) => item.id));
  const votes = new Map();
  for (const { lien } of posees) {
    if (ids.has(lien)) votes.set(lien, (votes.get(lien) ?? 0) + 1);
  }
  const principale =
    [...votes.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ??
    fiche.opportunites[0]?.id;
  if (!principale) continue;

  const opportunity = fiche.opportunites.find((item) => item.id === principale);
  const toVerify = (fiche.a_confirmer ?? []).filter((item) =>
    item.includes(opportunity.title),
  );

  const kept = keptQuestions.get(principale);
  if (!kept) generated.objective.push(principale);

  questions.push({
    id: `q-${principale}`,
    client_id: identite.id,
    opportunity_id: principale,
    objective: kept?.objective ?? opportunity.next_action,
    blocker: kept?.blocker ?? toVerify[0] ?? '',
    questions: posees.map((question) => ({
      question: question.question,
      why: question.pourquoi,
      info_sought: question.information_recherchee,
    })),
  });
}

const counts = {
  'clients.json': write('clients.json', clients),
  'projects.json': write('projects.json', projects),
  'opportunities.json': write('opportunities.json', opportunities),
  'signals.json': write('signals.json', signals),
  'clients-insights.json': write('clients-insights.json', insights),
  'suggested-questions.json': write('suggested-questions.json', questions),
  'opportunity-justifications.json': write(
    'opportunity-justifications.json',
    justifications,
  ),
};

console.log('Importation terminée.\n');
for (const [name, count] of Object.entries(counts)) {
  console.log(`  ${String(count).padStart(4)}  ${name}`);
}

if (generated.reasoning.length > 0 || generated.objective.length > 0) {
  console.log('\nÀ faire relire par l’équipe Data :');
  if (generated.reasoning.length > 0) {
    console.log(
      `  ${generated.reasoning.length} raisonnements composés depuis les signaux`,
    );
  }
  if (generated.objective.length > 0) {
    console.log(
      `  ${generated.objective.length} objectifs repris de « next_action »`,
    );
  }
  console.log(
    '  Les textes écrits à la main ont été conservés et ne sont jamais écrasés.',
  );
}

if (ecarts.length > 0) {
  console.log('\nÉcarts entre les indicateurs de la source et les listes :');
  for (const ecart of ecarts) console.log(`  ${ecart}`);
  console.log('  Les compteurs écrits sont ceux des listes.');
}
