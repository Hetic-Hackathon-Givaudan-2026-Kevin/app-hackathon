const { chromium } = require('playwright');

const B = process.env.BASE_URL || 'http://localhost:3000';

let failed = 0;
const a = (condition, message) => {
  if (!condition) failed++;
  console.log(condition ? 'ok  ' : 'FAIL', message);
};

(async () => {
  const browser = await chromium.launch();
  const page = await (
    await browser.newContext({ viewport: { width: 1440, height: 900 } })
  ).newPage();

  await page.goto(B + '/', { waitUntil: 'networkidle' });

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
  await page.waitForTimeout(1500);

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
  const frame = page.frameLocator('iframe[title="Opportunity Radar"]');
  a(
    (await frame.locator('text=Analyse de votre portefeuille').count()) === 1,
    'à l_ouverture, GOR montre le calcul plutôt qu_une liste',
  );
  for (const source of ['Salesforce', 'Pegasus', 'Atlas', 'Veille marché']) {
    a(
      (await frame.locator('text=' + source).count()) >= 1,
      'l_analyse nomme sa source : ' + source,
    );
  }
  a(
    (await frame.locator('[role="progressbar"]').count()) === 1,
    'l_avancement du calcul est lisible',
  );

  await frame.locator('button:has-text("Passer")').click();
  await page.waitForTimeout(900);
  a(
    (await frame.locator('text=Analyse de votre portefeuille').count()) === 0,
    'l_analyse peut être passée',
  );
  a(
    (await frame.locator('text=Pistes à explorer').count()) >= 1,
    'les données s_affichent ensuite',
  );
  a(
    !(await frame.locator('aside').isVisible()),
    'ancré : une seule colonne, pas de rail',
  );
  a(
    (await frame.locator('nav[aria-label="Vues de GOR"]').count()) >= 1,
    'ancré : les trois vues restent accessibles',
  );

  // --- le défilement ne fuit pas vers l_hôte ------------------------------
  await page.evaluate(() => window.scrollTo(0, 120));
  const before = await page.evaluate(() => window.scrollY);
  const inner = frame.locator('div.overflow-y-auto:visible').first();
  await inner.hover();
  for (let i = 0; i < 12; i++) await page.mouse.wheel(0, 400);
  await page.waitForTimeout(400);
  a(
    (await page.evaluate(() => window.scrollY)) === before,
    'le défilement du volet ne déplace pas la page hôte',
  );

  // --- état agrandi -------------------------------------------------------
  await page.click('[aria-label="Agrandir le volet"]');
  await page.waitForTimeout(1200);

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

  // Plus de place, donc plus d'informations et plus d'options de navigation :
  // c'est tout l'intérêt d'agrandir.
  a(
    await frame.locator('aside').isVisible(),
    'agrandi : la colonne des pistes apparaît',
  );
  a(
    await frame.locator('aside >> text=Pistes prises en charge').isVisible(),
    'agrandi : chaque vue dit ce qu_elle contient',
  );
  a(
    await frame
      .locator('aside button:has-text("Pertinence élevée")')
      .isVisible(),
    'agrandi : les filtres apparaissent',
  );
  a(
    (await frame.locator('text=D’où viennent les signaux').count()) === 1,
    'agrandi : le bilan de l_analyse occupe la place libre',
  );
  a(
    (await frame.locator('text=déclassés').count()) >= 1,
    'agrandi : ce que GOR n_a pas remonté est dit aussi',
  );

  // --- la fiche d_une piste, en quatre sections ---------------------------
  await frame.locator('aside a[href^="/embed/piste/"]').first().click();
  // Première compilation de la route en développement : on laisse le temps.
  await frame.locator('text=Conclusion et décision').first().waitFor();

  for (const section of [
    'Comprendre l’opportunité',
    'Les éléments qui justifient cette piste',
    'Les clients concernés',
    'Conclusion et décision',
  ]) {
    a(
      (await frame.locator('text=' + section).count()) >= 1,
      'fiche : section « ' + section + ' »',
    );
  }
  a(
    (await frame.locator('text=Salesforce').count()) >= 1,
    'fiche : chaque preuve dit de quel système elle vient',
  );
  a(
    (await frame.locator('text=Pertinence élevée').count()) >= 1,
    'fiche : la pertinence est lisible',
  );
  a(
    (await frame.locator('text=Preuves').count()) >= 1,
    'fiche : la solidité des preuves est dite à part de la pertinence',
  );

  // --- prendre en charge, choisir les clients, générer --------------------
  await frame.locator('button:has-text("Prendre en charge")').click();
  await page.waitForTimeout(600);
  const boxes = frame.locator('input[type="checkbox"]');
  a((await boxes.count()) >= 1, 'prise en charge : la sélection s_ouvre');
  a(
    await frame.locator('button:has-text("Générer")').isDisabled(),
    'aucun client coché d_avance : la génération reste bloquée',
  );

  await boxes.first().check();
  await frame.locator('button:has-text("Générer")').click();
  await page.waitForTimeout(2200);
  a(
    (await frame.locator('text=Voir mes préparations').count()) === 1,
    'la préparation est générée',
  );

  await frame.locator('a[href="/embed/preparations"]').first().click();
  await page.waitForTimeout(1200);
  a(
    (await frame.locator('a[href^="/embed/preparation/"]').count()) >= 1,
    'la préparation apparaît dans « Mes préparations »',
  );

  await frame.locator('aside a[href^="/embed/preparation/"]').first().click();
  await page.waitForTimeout(2000);
  for (const bloc of [
    'Objectif de l’échange',
    'Questions suggérées',
    'Contexte client',
    'Approche commerciale suggérée',
  ]) {
    a(
      (await frame.locator('text=' + bloc).count()) >= 1,
      'préparation : bloc « ' + bloc + ' »',
    );
  }
  a(
    (await frame.locator('text=Cherche :').count()) >= 1,
    'préparation : chaque question dit l_information qu_elle cherche',
  );

  // --- retour à l_état ancré ----------------------------------------------
  // Le clic précédent a mis le focus dans l'iframe : c'est précisément le cas
  // où Échap doit passer par le pont de messages.
  await frame.locator('h1').first().press('Escape');
  await page.waitForTimeout(900);
  box = await panel.boundingBox();
  a(Math.round(box.width) === 400, 'Échap réduit la superposition');
  a(
    (await page.evaluate(() => document.body.style.overflow)) !== 'hidden',
    'le défilement de l_hôte est rendu',
  );

  a(
    (await page.locator('button:has-text("GOR") >> text=3').count()) === 1,
    'le compteur reste à 3 après ouverture',
  );

  await page.click('[aria-label="Fermer le volet"]');
  await page.waitForTimeout(800);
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
