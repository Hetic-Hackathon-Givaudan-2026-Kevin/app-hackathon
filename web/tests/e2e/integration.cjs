const { chromium } = require('playwright');

const B = process.env.BASE_URL || 'http://localhost:3000';

let failed = 0;
const a = (condition, message) => {
  if (!condition) failed++;
  console.log(condition ? 'ok  ' : 'FAIL', message);
};

(async () => {
  // Un faux micro, et la permission accordée d'avance : sans ça, le chemin
  // de la dictée n'est jamais exercé en intégration continue.
  const browser = await chromium.launch({
    args: [
      '--use-fake-device-for-media-stream',
      '--use-fake-ui-for-media-stream',
    ],
  });
  const page = await (
    await browser.newContext({
      viewport: { width: 1440, height: 900 },
      permissions: ['microphone'],
    })
  ).newPage();

  // La fenêtre flottante n'existe pas dans un navigateur sans affichage : le
  // mode visio ne serait jamais exercé en intégration continue. On remplace
  // l'API par une vraie fenêtre ouverte avec `window.open`, qui est ce qui
  // ressemble le plus à une fenêtre flottante : un autre document, de premier
  // niveau, avec son propre `close()`. Ce qui peut casser est ainsi vérifié
  // pour de bon — la recopie des styles, une racine React hors du document
  // principal, et surtout le fait qu'un clic là-bas mette à jour le volet
  // resté derrière. Seule l'ouverture elle-même reste non testable ici.
  await page.addInitScript(() => {
    window.documentPictureInPicture = {
      get window() {
        return window.__pip ?? null;
      },
      requestWindow: (options) => {
        const creee = window.open(
          '',
          '_blank',
          `width=${options?.width ?? 400},height=${options?.height ?? 500}`,
        );
        window.__pip = creee;
        return creee
          ? Promise.resolve(creee)
          : Promise.reject(new Error('fenêtre refusée'));
      },
    };
  });

  const accueil = await page.goto(B + '/', { waitUntil: 'networkidle' });

  // Le piège qui a coûté une soirée : `microphone=()` dans la politique de
  // permissions fait refuser le micro par le navigateur **sans afficher la
  // demande**. La dictée est alors morte, et rien ne dit pourquoi.
  const politique = accueil.headers()['permissions-policy'] ?? '';
  a(
    politique.includes('microphone=(self)'),
    'la politique de permissions autorise le micro sur notre origine',
  );
  const urlDepart = page.url();

  a(
    (await page.locator('text=Environnement CRM simulé').count()) === 1,
    'bandeau de simulation présent',
  );
  a(
    (await page.locator('section[aria-label="Opportunity Radar"]').count()) ===
      0,
    'volet fermé au départ',
  );

  // --- état ancré ---------------------------------------------------------
  // GOR vit dans la barre d'utilitaires, en bas à gauche : c'est
  // l'emplacement réel d'un élément de barre dans l'org.
  const barGor = page.locator(
    'div.fixed.inset-x-0.bottom-0 button:has-text("GOR")',
  );
  a((await barGor.count()) === 1, 'GOR est dans la barre d_utilitaires du bas');
  a(
    (await page.locator('nav button:has-text("GOR")').count()) === 0,
    'GOR n_est pas un onglet de navigation',
  );
  a(
    (await page.locator('text=Liste de tâches').count()) === 1,
    'la barre porte aussi un élément inerte, comme dans l_org',
  );

  await barGor.click();
  await page.waitForTimeout(900);

  const panel = page.locator('section[aria-label="Opportunity Radar"]');
  a((await panel.count()) === 1, 'volet ouvert au clic');

  let box = await panel.boundingBox();
  a(
    Math.round(box.width) === 400,
    'ancré : 400 px (vu ' + Math.round(box.width) + ')',
  );
  a(
    box.y >= 0 && box.y + box.height <= 900,
    'ancré : tient dans l_écran (bas à ' + Math.round(box.y + box.height) + ')',
  );
  a(
    (await page.evaluate(() => document.body.style.overflow)) !== 'hidden',
    'ancré : la page hôte reste défilable',
  );

  // --- le calcul se montre avant de montrer ses résultats ------------------
  a(
    (await panel.locator('text=Analyse de votre portefeuille').count()) === 1,
    'à l_ouverture, GOR montre le calcul plutôt qu_une liste',
  );
  for (const source of ['Salesforce', 'Pegasus', 'Atlas', 'Veille marché']) {
    a(
      (await panel.locator('text=' + source).count()) >= 1,
      'l_analyse nomme sa source : ' + source,
    );
  }
  a(
    (await panel.locator('[role="progressbar"]').count()) === 1,
    'l_avancement du calcul est lisible',
  );

  await panel.locator('button:has-text("Passer")').click();
  await page.waitForTimeout(700);
  a(
    (await panel.locator('text=Analyse de votre portefeuille').count()) === 0,
    'l_analyse peut être passée',
  );
  a(
    (await panel.locator('text=Pistes à explorer').count()) >= 1,
    'les données s_affichent ensuite',
  );
  a(
    !(await panel.locator('aside').isVisible()),
    'ancré : une seule colonne, pas de rail',
  );
  a(
    (await panel.locator('nav[aria-label="Vues de GOR"]').count()) >= 1,
    'ancré : les trois vues restent accessibles',
  );

  // --- le défilement ne fuit pas vers l_hôte ------------------------------
  await page.evaluate(() => window.scrollTo(0, 120));
  const before = await page.evaluate(() => window.scrollY);
  const inner = panel.locator('div.overflow-y-auto:visible').first();
  await inner.hover();
  for (let i = 0; i < 12; i++) await page.mouse.wheel(0, 400);
  await page.waitForTimeout(400);
  a(
    (await page.evaluate(() => window.scrollY)) === before,
    'le défilement du volet ne déplace pas la page hôte',
  );

  // --- état agrandi -------------------------------------------------------
  await page.click('[aria-label="Agrandir le volet"]');
  await page.waitForTimeout(900);

  box = await panel.boundingBox();
  a(
    Math.round(box.width) === 1140,
    'agrandi : 1140 px (vu ' + Math.round(box.width) + ')',
  );
  a(
    Math.abs(box.x + box.width / 2 - 720) < 2 &&
      Math.abs(box.y + box.height / 2 - 450) < 2,
    'agrandi : centré sur l_écran',
  );
  a(
    box.y >= 0 && box.y + box.height <= 900,
    'agrandi : tient dans l_écran (bas à ' +
      Math.round(box.y + box.height) +
      ')',
  );
  a(
    (await page.locator('[aria-label="Réduire la superposition"]').count()) ===
      1,
    'agrandi : fond assombri cliquable',
  );
  a(
    (await page.evaluate(() => document.body.style.overflow)) === 'hidden',
    'agrandi : défilement de l_hôte gelé',
  );

  // Plus de place, donc plus d'informations et plus d'options de navigation.
  const aside = panel.locator('aside');
  a(await aside.isVisible(), 'agrandi : la colonne des pistes apparaît');
  // Les pistes du portefeuille et celles de la prospection ne se mélangent
  // pas : l_interrupteur est en haut de la liste, et il compte les deux côtés.
  a(
    await aside.locator('button:has-text("Clients Givaudan")').isVisible(),
    'agrandi : les pistes clients et prospects sont séparées',
  );
  a(
    await aside
      .locator('button[aria-pressed]:has-text("Pertinence élevée")')
      .isVisible(),
    'agrandi : les filtres apparaissent',
  );
  a(
    (await panel.locator('text=Veille de marché').count()) === 1,
    'agrandi : le bilan de l_analyse occupe la place libre',
  );
  // Chaque élément de l_accueil porte sa source : c_est ce qui permet au
  // commercial de vérifier avant d_appeler.
  a(
    (await panel.locator('a[target="_blank"]').count()) >= 3,
    'agrandi : chaque élément de veille porte un lien de source',
  );

  // --- à quoi sert la plateforme ------------------------------------------
  // La question que se pose tout le monde en découvrant l_outil doit être là
  // où on la cherche : à côté du nom.
  await panel.locator('button:has-text("À quoi ça sert")').click();
  await panel.locator('text=À quoi sert Opportunity Radar').waitFor();
  for (const section of [
    'Les cinq moments',
    'Ce qu’il y a dans le moteur',
    'Ce que GOR s’interdit',
  ]) {
    a(
      (await panel.locator('text=' + section).count()) >= 1,
      'aide : section « ' + section + ' »',
    );
  }
  a(
    (await panel.locator('text=/aucune donnée personnelle/i').count()) >= 1,
    'aide : les garanties sont écrites, pas sous-entendues',
  );
  await panel.locator('[aria-label="Fermer l’explication"]').click();
  await page.waitForTimeout(300);
  a(
    (await panel.locator('text=À quoi sert Opportunity Radar').count()) === 0,
    'aide : se referme et rend l_écran qu_on regardait',
  );

  // --- les parcours à tester ----------------------------------------------
  // « À quoi ça sert » explique l_outil, « Parcours à tester » dit quoi
  // essayer. Les deux écrans s_excluent : ouvrir l_un ferme l_autre.
  await panel.locator('button:has-text("Parcours à tester")').click();
  await panel.locator('h1:has-text("Parcours à tester")').waitFor();
  a(
    (await panel.locator('h1:has-text("Parcours à tester")').count()) === 1,
    'parcours : l_écran s_ouvre depuis l_en-tête du volet',
  );
  for (const parcours of [
    'Comprendre ce que GOR a trouvé sur vos clients',
    'Préparer un rendez-vous client',
    'Être accompagné pendant l’échange',
    'Débriefer en sortant de réunion',
    'Aller chercher une entreprise qui n’est pas cliente',
    'Réveiller une opportunité qui dort',
  ]) {
    a(
      (await panel.locator('text=' + parcours).count()) >= 1,
      'parcours : « ' + parcours + ' »',
    );
  }
  a(
    (await panel.locator('text=Ce que ça montre').count()) === 6,
    'parcours : chacun dit ce qu_il démontre',
  );

  await panel.locator('button:has-text("À quoi ça sert")').click();
  await page.waitForTimeout(300);
  a(
    (await panel.locator('h1:has-text("Parcours à tester")').count()) === 0 &&
      (await panel.locator('text=À quoi sert Opportunity Radar').count()) === 1,
    'parcours : ouvrir l_aide referme les parcours',
  );
  await panel.locator('[aria-label="Fermer l’explication"]').click();
  await page.waitForTimeout(300);

  // --- la fiche d_une piste, en quatre sections ---------------------------
  await aside.locator('ul > li button').first().click();
  await panel.locator('text=Ce que vous en faites').first().waitFor();

  // Les cinq sections, dans l_ordre où un commercial décide. Elles étaient
  // réparties en deux colonnes, donc numérotées 1, 3, 4 puis 2 à l_écran.
  for (const section of [
    'Ce que GOR a observé',
    'Sur quoi il s’appuie',
    'Les clients concernés',
    'Ce qui reste à vérifier',
    'Ce que vous en faites',
  ]) {
    a(
      (await panel.locator('text=' + section).count()) >= 1,
      'fiche : section « ' + section + ' »',
    );
  }
  a(
    (await panel.locator('text=Salesforce').count()) >= 1,
    'fiche : chaque preuve dit de quel système elle vient',
  );
  a(
    (await panel
      .locator('text=/Appuyé sur des faits|Partiellement confirmé|À confirmer/')
      .count()) >= 1,
    'fiche : la solidité est dite en clair, pas en jargon de cahier des charges',
  );
  // Chaque preuve doit porter de quoi aller la vérifier : la référence de
  // l_enregistrement dans le système d_origine.
  a(
    (await panel.locator('text=/^sig-/').count()) >= 1,
    'fiche : chaque preuve porte sa référence consultable',
  );

  // --- prendre en charge, choisir les clients, générer --------------------
  await panel.locator('button:has-text("Prendre en charge")').click();
  await page.waitForTimeout(500);
  const boxes = panel.locator('input[type="checkbox"]');
  a((await boxes.count()) >= 1, 'prise en charge : la sélection s_ouvre');
  a(
    await panel.locator('button:has-text("Générer")').isDisabled(),
    'aucun client coché d_avance : la génération reste bloquée',
  );

  // Deux clients : la seconde préparation sert à exercer le mode pendant sans
  // perturber le parcours du débrief, qui doit rester vérifiable seul.
  await boxes.first().check();
  await boxes.nth(1).check();
  await panel.locator('button:has-text("Générer")').click();
  await panel.locator('button:has-text("Voir mes préparations")').waitFor();
  a(true, 'la préparation est générée');

  await panel.locator('button:has-text("Voir mes préparations")').click();
  await page.waitForTimeout(500);
  a(
    (await aside.locator('ul > li button').count()) >= 1,
    'la préparation apparaît dans « Mes préparations »',
  );

  await aside.locator('ul > li button').first().click();
  await panel.locator('text=Où en est ce client').first().waitFor();
  // Les six blocs, dans l_ordre où on les lit. L_ordre compte autant que la
  // présence : ils étaient numérotés 3, 4, 1, 2, 5, 6 à l_écran.
  for (const bloc of [
    'Où en est ce client',
    'Pourquoi GOR a remonté ce sujet',
    'Ce que vous visez pendant l’échange',
    'questions à poser',
    'Par où commencer',
  ]) {
    a(
      (await panel.locator('text=' + bloc).count()) >= 1,
      'préparation : bloc « ' + bloc + ' »',
    );
  }
  a(
    (await panel.locator('text=À repartir avec :').count()) >= 1,
    'préparation : chaque question dit ce qu_il faut en rapporter',
  );
  a(
    (await panel
      .locator('text=Ce client pourrait aussi avoir besoin de')
      .count()) === 1,
    'préparation : les besoins voisins sont proposés, avec leur conséquence',
  );
  a(
    (await panel.locator('text=La question qui l’ouvre.').count()) >= 1,
    'préparation : chaque besoin voisin donne la question qui l_ouvre',
  );
  a(
    (await panel.locator('text=/pas des statistiques/').count()) === 1,
    'préparation : la nature des règles métier est assumée, pas maquillée',
  );
  a(
    (await panel.locator('text=Pourquoi cette question :').count()) >= 1,
    'préparation : chaque question dit pourquoi elle est posée',
  );

  // --- l_après rendez-vous -------------------------------------------------
  // Le passage de la préparation au débrief est le moment le plus fragile du
  // parcours : si le commercial range son téléphone en sortant, rien n_est
  // débriefé. Le bouton doit donc être là, et ouvrir directement l_écran.
  await panel.locator('button:has-text("Rendez-vous passé")').click();
  await panel.locator('text=Votre impression').waitFor();

  a(
    (await panel.locator('textarea').count()) === 4,
    'débrief : une zone par question, plus le retour à chaud',
  );
  a(
    (await panel.locator('text=0 réponse sur 3').count()) === 1,
    'débrief : l_avancement est affiché',
  );

  // Le clavier doit fonctionner sans micro, sans clé d_API et sans réseau :
  // c_est le socle, la dictée n_est qu_un raccourci.
  const champ = panel.locator('textarea').first();
  await champ.fill('Le client vise moins de 10 ppm, Europe et Japon.');
  await champ.blur();
  await page.waitForTimeout(300);
  a(
    (await panel.locator('text=1 réponse sur 3').count()) === 1,
    'débrief : la réponse écrite est enregistrée au fil de l_eau',
  );
  a(
    (await panel.locator('text=Écrit').count()) >= 1,
    'débrief : la provenance de la réponse est affichée',
  );

  await panel.locator('text=Je n’ai pas posé cette question').first().click();
  await page.waitForTimeout(300);
  a(
    (await panel.locator('text=Question non posée').count()) === 1,
    'débrief : une question non posée se déclare, elle ne reste pas vide',
  );

  a(
    !(await panel
      .locator('button:has-text("Télécharger le débrief")')
      .isDisabled()),
    'débrief : le document est téléchargeable dès la première réponse',
  );

  // La reprise : on quitte l_écran et on revient, rien n_est perdu.
  await panel.locator('button:has-text("Revoir la préparation")').click();
  await panel.locator('text=Où en est ce client').first().waitFor();
  a(
    (await panel.locator('button:has-text("Reprendre le débrief")').count()) ===
      1,
    'débrief : la préparation propose de reprendre là où on s_est arrêté',
  );
  await panel.locator('button:has-text("Reprendre le débrief")').click();
  await panel.locator('text=Votre impression').waitFor();
  a(
    (await panel.locator('textarea').first().inputValue()).startsWith(
      'Le client vise',
    ),
    'débrief : la réponse est toujours là après aller-retour',
  );

  // --- la dictée démarre vraiment -----------------------------------------
  const dicter = panel.locator('button:has-text("Dicter")').first();
  a((await dicter.count()) === 1, 'débrief : la dictée est proposée');

  await dicter.click();
  await panel.locator('button:has-text("Terminer")').waitFor({ timeout: 5000 });
  a(true, 'la permission est demandée et l_enregistrement démarre');
  a(
    (await panel.locator('text=/s restantes/').count()) === 1,
    'le décompte des 30 secondes est affiché',
  );

  // Annuler ne doit rien envoyer et rien écrire.
  await panel.locator('[aria-label="Annuler l’enregistrement"]').click();
  // Attendre « Dicter » ne prouverait rien : les autres champs l'affichent
  // déjà. Ce qui marque la fin de l'enregistrement, c'est la disparition de
  // « Terminer ».
  await panel
    .locator('button:has-text("Terminer")')
    .waitFor({ state: 'detached', timeout: 5000 });
  a(
    (await panel.locator('textarea').nth(2).inputValue()) === '',
    'l_enregistrement annulé ne laisse rien derrière lui',
  );

  // --- l_indicateur de cache ----------------------------------------------
  // On ne peut pas appeler Whisper depuis un test : la route est donc
  // interceptée, et elle répond comme le vrai serveur — « direct » au
  // premier appel, « cache » au second. Ce qui est vérifié ici n_est pas le
  // cache lui-même (il a ses tests unitaires) mais le fait que l_écran
  // **dise** d_où vient le texte, dans les deux cas.
  let appels = 0;
  await page.route('**/api/transcription', async (route) => {
    appels += 1;
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      headers: {
        'X-Transcription-Origine': appels === 1 ? 'direct' : 'cache',
      },
      body: JSON.stringify({
        texte: 'Le budget est validé.',
        origine: appels === 1 ? 'direct' : 'cache',
      }),
    });
  });

  for (const attendu of ['Transcrit en direct', 'Réponse en cache']) {
    await panel.locator('button:has-text("Dicter")').first().click();
    await panel
      .locator('button:has-text("Terminer")')
      .waitFor({ timeout: 5000 });
    await panel.locator('button:has-text("Terminer")').click();
    await panel.locator(`text=${attendu}`).first().waitFor({ timeout: 10000 });
    a(true, `dictée : l_écran affiche « ${attendu} »`);
  }

  a(appels === 2, 'dictée : chaque enregistrement passe bien par la route');
  await page.unroute('**/api/transcription');
  // --- la veille marché -----------------------------------------------------
  // L_étage au-dessus : des entreprises hors portefeuille, repérées dans des
  // sources publiques. Tout l_enjeu est la vérifiabilité — un prospect qu_on
  // ne peut pas vérifier n_est pas un prospect.
  await panel.locator('nav button:has-text("Veille")').first().click();
  await page.waitForTimeout(400);

  const prospects = aside.locator('ul > li button');
  a(
    (await prospects.count()) >= 3,
    'veille : des entreprises hors portefeuille sont proposées',
  );
  a(
    (await aside.locator('text=Hors portefeuille').count()) >= 1,
    'veille : chaque carte dit que l_entreprise n_est pas dans le portefeuille',
  );
  a(
    (await aside.locator('text=/vues et écartées/').count()) === 1,
    'veille : ce que le moteur a refusé de remonter est affiché aussi',
  );

  await prospects.first().click();
  await panel.locator('text=Ce qui a été publié').first().waitFor();

  for (const section of [
    'Ce qui a été publié',
    'Pourquoi c’est pour Givaudan',
    'Les 3 questions du premier appel',
    'Par où commencer',
  ]) {
    a(
      (await panel.locator('text=' + section).count()) >= 1,
      'veille : section « ' + section + ' »',
    );
  }

  // Le point qui fait la différence avec un générateur de listes : chaque
  // signal s_ouvre sur la page qui l_a publié.
  const sources = panel.locator('a[target="_blank"][href^="https://"]');
  a(
    (await sources.count()) >= 1,
    'veille : chaque signal porte un lien externe qui s_ouvre',
  );
  a(
    (await panel
      .locator(
        'text=/\\d+ (janvier|février|mars|avril|mai|juin|juillet|août|septembre|octobre|novembre|décembre) 20\\d\\d/',
      )
      .count()) >= 1,
    'veille : les sources sont datées, en toutes lettres',
  );

  a(
    (await panel.locator('text=À vérifier avant d’appeler').count()) === 1,
    'veille : les réserves sont dites avant l_appel, pas découvertes pendant',
  );
  a(
    (await panel.locator('text=/aucune donnée personnelle/i').count()) === 1,
    'veille : l_absence de donnée personnelle est affirmée à l_écran',
  );

  // --- les deux ponts entre le portefeuille et la veille --------------------
  // C_est ce qui transforme deux fonctionnalités en un outil : le portefeuille
  // sert la prospection, et la prospection ressert le portefeuille.
  a(
    (await panel.locator('text=Vos arguments pour le convertir').count()) === 1,
    'prospect : des arguments de vente, pas seulement des questions',
  );
  // Un argument sans preuve se retourne contre celui qui le porte : chacun
  // porte son étiquette d_origine et l_objection qu_il désamorce.
  a(
    (await panel.locator('text=Ils l’ont annoncé').count()) >= 1,
    'prospect : le premier argument s_appuie sur leur propre annonce',
  );
  a(
    (await panel.locator('text=/Répond à «/').count()) >= 2,
    'prospect : chaque argument nomme l_objection à laquelle il répond',
  );
  a(
    (await panel.locator('text=Déjà livré').count()) === 1,
    'pont 1 : un argument s_appuie sur ce que la maison a déjà livré',
  );
  a(
    (await panel
      .locator('text=/ne nommez pas un client à un prospect/')
      .count()) === 1,
    'pont 1 : la confidentialité des clients est rappelée',
  );

  const dormantes = aside.locator('button:has-text("Sans nouvelle depuis")');
  a(
    (await dormantes.count()) >= 1,
    'pont 2 : les opportunités qui dorment sont listées dans la veille',
  );

  await dormantes.first().click();
  await panel.locator('text=Où ça s’est arrêté').first().waitFor();
  for (const section of [
    'Où ça s’est arrêté',
    'Ce qui a changé dehors',
    'Pourquoi les rappeler maintenant',
  ]) {
    a(
      (await panel.locator('text=' + section).count()) >= 1,
      'pont 2 : section « ' + section + ' »',
    );
  }
  a(
    (await panel.locator('text=/le marché a bougé/').count()) === 1,
    'pont 2 : l_angle de rappel relie le blocage interne et le fait public',
  );
  a(
    (await panel.locator('a[target="_blank"][href^="https://"]').count()) >= 1,
    'pont 2 : le fait public est consultable, pas affirmé',
  );
  a(
    (await panel.locator('button:has-text("Préparer le rappel")').count()) ===
      1,
    'pont 2 : on enchaîne sur la préparation du rappel',
  );

  // Et on revient au portefeuille sans rien casser.
  await panel.locator('nav button:has-text("Préparations")').first().click();
  await page.waitForTimeout(300);

  // --- pendant le rendez-vous ----------------------------------------------
  // Sur la seconde préparation, pour que le parcours du débrief seul reste
  // vérifiable de son côté.
  await panel.locator('nav button:has-text("Préparations")').first().click();
  await page.waitForTimeout(300);
  await aside.locator('ul > li button').nth(1).click();
  await panel.locator('text=Où en est ce client').first().waitFor();

  a(
    (await panel.locator('text=Le rendez-vous').count()) === 1,
    'pendant : la préparation porte le bloc du rendez-vous',
  );

  // Le champ de date ne ressemblait pas à un champ : il n_y a plus qu_un
  // bouton, qui dit ce qu_il fait, et le champ natif n_apparaît qu_au clic.
  a(
    (await panel.locator('input[type="datetime-local"]').count()) === 0,
    'pendant : pas de champ brut tant qu_on ne demande pas à saisir la date',
  );
  const ajouter = panel.locator(
    'button:has-text("Ajouter la date du rendez-vous")',
  );
  a(
    (await ajouter.count()) === 1,
    'pendant : le bouton d_ajout de date se voit',
  );

  await ajouter.click();
  const quand = panel.locator('input[type="datetime-local"]').first();
  a((await quand.count()) === 1, 'pendant : le clic ouvre le champ de date');

  const dans15 = new Date(Date.now() + 15 * 60_000);
  const deux = (valeur) => String(valeur).padStart(2, '0');
  await quand.fill(
    `${dans15.getFullYear()}-${deux(dans15.getMonth() + 1)}-${deux(
      dans15.getDate(),
    )}T${deux(dans15.getHours())}:${deux(dans15.getMinutes())}`,
  );
  // On ferme la saisie comme le ferait un commercial : en cliquant ailleurs.
  await panel.locator('h1').first().click();
  await page.waitForTimeout(300);

  // La date s_affichait deux fois : en chiffres dans le champ, en lettres à
  // côté. Une seule, maintenant, et la saisie s_est refermée.
  a(
    (await panel.locator('input[type="datetime-local"]').count()) === 0,
    'pendant : la saisie se referme une fois la date choisie',
  );
  const modifier = panel.locator(
    'button[title="Modifier la date du rendez-vous"]',
  );
  a(
    (await modifier.count()) === 1,
    'pendant : le bouton propose ensuite de modifier la date',
  );

  // Et elle est écrite pour un humain : jamais « 17/12/2026 ».
  const libelle = await modifier.innerText();
  a(
    /maintenant|Dans \d+ minutes|Aujourd’hui|Demain|\d+ (janvier|février|mars|avril|mai|juin|juillet|août|septembre|octobre|novembre|décembre)/.test(
      libelle,
    ) && !/\d{2}\/\d{2}\/\d{4}/.test(libelle),
    'pendant : la date est écrite en toutes lettres (vu « ' + libelle + ' »)',
  );

  // Visio : la fenêtre flottante.
  await panel.locator('button:has-text("En visio")').click();
  await panel.locator('button:has-text("Ouvrir la fenêtre")').waitFor();
  a(
    (await panel.locator('text=/partagez votre écran entier/').count()) === 1,
    'pendant : la mise en garde sur le partage d_écran est dite avant d_ouvrir',
  );

  const [flottante] = await Promise.all([
    page.waitForEvent('popup', { timeout: 10_000 }),
    panel.locator('button:has-text("Ouvrir la fenêtre")').click(),
  ]);
  await flottante.locator('button[aria-pressed]').first().waitFor();
  a(
    (await flottante.locator('button[aria-pressed]').count()) === 3,
    'pendant : les trois questions sont dans la fenêtre flottante',
  );
  a(
    (await flottante.locator('text=Terminer le rendez-vous').count()) === 1,
    'pendant : la fenêtre flottante permet de terminer sans revenir au volet',
  );
  // Les styles de la page doivent avoir suivi : sans ça, les questions
  // s'afficheraient en Times New Roman sur fond blanc.
  a(
    (await flottante.locator('head style').count()) >= 1,
    'pendant : l_apparence de GOR est recopiée dans la fenêtre flottante',
  );

  // Le point qui ne pardonne pas : un clic dans l_autre document doit arriver
  // jusqu_au magasin, et le volet resté derrière doit le voir.
  await flottante.locator('button[aria-pressed]').first().click();
  await page.waitForTimeout(300);
  a(
    (await flottante.locator('button[aria-pressed="true"]').count()) === 1,
    'pendant : la question cliquée est barrée dans la fenêtre',
  );
  a(
    (await panel.locator('text=/posé 1 sur 3/').count()) === 1,
    'pendant : le volet derrière compte la question posée dans la fenêtre',
  );

  await panel.locator('button:has-text("Fermer la fenêtre")').click();
  await page.waitForTimeout(400);
  a(flottante.isClosed(), 'pendant : fermer la fenêtre la ferme vraiment');
  a(
    (await panel.locator('button:has-text("Ouvrir la fenêtre")').count()) === 1,
    'pendant : on peut la rouvrir après l_avoir fermée',
  );

  // Le repli, pour Safari ou pour qui préfère tout garder dans le volet.
  await panel.locator('text=Afficher les questions ici à la place').click();
  await page.waitForTimeout(300);
  const dansVolet = panel.locator('ol > li button[aria-pressed]');
  a(
    (await dansVolet.count()) === 3,
    'pendant : le repli affiche les questions dans le volet',
  );
  a(
    (await panel.locator('button[aria-pressed="true"]').count()) === 1,
    'pendant : ce qui a été marqué dans la fenêtre l_est resté',
  );

  await dansVolet.nth(1).click();
  await page.waitForTimeout(300);
  a(
    (await panel.locator('text=2 sur 3').count()) >= 1,
    'pendant : marquer une question dans le volet met à jour le compteur',
  );

  // Le même geste annule : une erreur de clic ne doit pas être définitive.
  await dansVolet.nth(1).click();
  await page.waitForTimeout(300);
  a(
    (await panel.locator('text=1 sur 3').count()) >= 1,
    'pendant : le même geste défait le marquage',
  );
  await dansVolet.nth(1).click();
  await page.waitForTimeout(300);

  // La reprise : on quitte, on revient, rien n_est perdu.
  await panel.locator('button:has-text("Revoir la préparation")').click();
  await panel.locator('text=Où en est ce client').first().waitFor();
  a(
    (await panel
      .locator('button:has-text("Reprendre le rendez-vous · 2/3")')
      .count()) === 1,
    'pendant : la préparation propose de reprendre le rendez-vous en cours',
  );
  await panel.locator('button:has-text("Reprendre le rendez-vous")').click();
  await page.waitForTimeout(300);

  // La fin : le débrief s_ouvre, et ce qui n_a pas été posé y est déjà déclaré.
  await panel
    .locator('button:has-text("Terminer le rendez-vous")')
    .first()
    .click();
  await panel.locator('text=Votre impression').waitFor({ timeout: 8000 });
  a(true, 'pendant : terminer ouvre directement le débrief');
  a(
    (await panel.locator('text=Question non posée').count()) === 1,
    'pendant : la question non marquée arrive déjà déclarée non posée',
  );
  a(
    (await panel.locator('textarea').count()) === 3,
    'pendant : les deux questions posées attendent leur réponse',
  );

  // --- le CRM n_a jamais bougé --------------------------------------------
  // C'est tout l'intérêt d'avoir retiré l'iframe : la navigation du volet est
  // un état, pas une URL, donc la page du commercial reste chargée derrière.
  a(
    page.url() === urlDepart,
    'l_URL de l_hôte n_a pas changé de tout le parcours (vu ' +
      page.url() +
      ')',
  );
  a(
    (await page.locator('text=Performance commerciale').count()) === 1,
    'le tableau de bord du CRM est toujours derrière le volet',
  );
  a(
    (await page.locator('iframe').count()) === 0,
    'il n_y a plus aucune iframe dans la page',
  );

  // --- retour à l_état ancré ----------------------------------------------
  await page.keyboard.press('Escape');
  await page.waitForTimeout(700);
  box = await panel.boundingBox();
  a(Math.round(box.width) === 400, 'Échap réduit la superposition');
  a(
    (await page.evaluate(() => document.body.style.overflow)) !== 'hidden',
    'le défilement de l_hôte est rendu',
  );

  // Le lanceur reste à sa place dans la barre d_utilitaires et se montre
  // actif tant que le volet est ouvert : c_est le seul repère qui dit au
  // commercial où GOR se trouve quand il l_a réduit.
  const lanceur = page.locator(
    'div.fixed.inset-x-0.bottom-0 button:has-text("GOR")',
  );
  a((await lanceur.count()) === 1, 'le lanceur GOR reste dans la barre');
  a(
    (await lanceur.locator('.text-lime').count()) === 1,
    'le lanceur se montre actif tant que le volet est ouvert',
  );

  await page.click('[aria-label="Fermer le volet"]');
  await page.waitForTimeout(600);
  a((await panel.count()) === 0, 'volet refermé');
  a(
    (await page.locator('text=Performance commerciale').count()) === 1,
    'décor intact après fermeture',
  );
  a(
    (await page.locator('nav >> text=Comptes').count()) >= 1,
    'le rail vertical est toujours là',
  );

  console.log(
    failed ? '\n' + failed + ' ÉCHEC(S)' : '\nTOUS LES TESTS PASSENT',
  );
  await browser.close();
  process.exitCode = failed ? 1 : 0;
})();
