/**
 * Le garde-fou des reformulations.
 *
 * Le risque d'un modèle de langage sur de la donnée commerciale n'est pas
 * qu'il écrive mal — c'est qu'il **ajoute**. Un marché, une échéance, un
 * chiffre que personne n'a dit. Sur un outil qui prétend sourcer chacune de
 * ses affirmations, une phrase inventée mais plausible est pire qu'une phrase
 * mal tournée : elle est invérifiable, et elle sera répétée à un client.
 *
 * Ce fichier vérifie donc chaque phrase produite, et **rejette** tout ce qui
 * n'est pas une pure reformulation. Une phrase rejetée n'est pas corrigée :
 * l'originale est conservée. On préfère un texte maladroit à un texte faux.
 *
 * Il est écrit en JavaScript simple et sans dépendance, pour être à la fois
 * utilisable par le script de génération et testable comme le reste.
 */

/** Jusqu'où une reformulation peut s'allonger avant de devenir un essai. */
const LONGUEUR_MAX = 340;
const FACTEUR_MAX = 3.5;

/**
 * Les mots propres qu'un modèle a le droit d'introduire : ce sont les nôtres,
 * et leur absence de l'original ne prouve rien.
 */
const NOMS_AUTORISES = new Set(['Givaudan', 'GOR']);

/**
 * Les façons dont un modèle bavarde au lieu de répondre. Elles ne sont pas
 * fausses, elles sont du bruit : on rejette plutôt que de rogner, parce qu'une
 * phrase qui commence par « Voici » a souvent aussi une morale à la fin.
 */
const PREAMBULES =
  /^(voici|bien s[ûu]r|certainement|reformulation|voil[àa]|je propose|r[ée]ponse)\b/i;

/**
 * Les marqueurs de source. Un modèle qui écrit « selon la presse » ou colle un
 * lien invente une attribution : la source d'un fait vit dans le champ `url`
 * de la donnée, jamais dans une phrase réécrite. On les rejette donc s'ils ne
 * figuraient pas déjà dans l'original.
 */
const MARQUEURS_SOURCE =
  /https?:\/\/|www\.|\b(selon|d['’]après|source|rapporte|annonc[ée]|publi[ée])\b/gi;

/** Les nombres, date ISO comprise, tels qu'un lecteur les reconnaît. */
function nombres(texte) {
  return (texte.match(/\d+/g) ?? []).filter((valeur) => valeur.length > 0);
}

/**
 * Les noms propres introduits en milieu de phrase.
 *
 * Un mot capitalisé en début de phrase ne prouve rien : le modèle a le droit
 * de commencer par « Le client » là où l'original écrivait « le client ». On
 * ne regarde donc que ce qui est capitalisé **ailleurs**, ce qui attrape les
 * véritables ajouts : un pays, une marque, un mois.
 */
function nomsPropres(texte) {
  const trouves = [];
  const motif = /[A-ZÀ-ÖØ-Þ][\p{L}'’-]+/gu;

  for (const found of texte.matchAll(motif)) {
    const avant = texte.slice(0, found.index).trimEnd();
    const debutDePhrase = avant === '' || /[.!?:;»]$/.test(avant);
    if (!debutDePhrase) trouves.push(found[0]);
  }

  return trouves;
}

/** Enlève ce qu'un modèle ajoute autour sans y penser. */
function nettoyer(texte) {
  return texte
    .replace(/^```[a-z]*\s*/i, '')
    .replace(/```$/, '')
    .trim()
    .replace(/^[«"“']\s*/, '')
    .replace(/\s*[»"”']$/, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Une reformulation est-elle acceptable ?
 *
 * Rend soit `{ ok: true, texte }` avec le texte nettoyé, soit
 * `{ ok: false, raison }` — et la raison est écrite dans le fichier de sortie,
 * pour qu'on sache **pourquoi** une phrase est restée dans sa version
 * d'origine plutôt que de le découvrir à la démo.
 */
export function verifier(original, propose) {
  const texte = nettoyer(String(propose ?? ''));

  if (texte.length === 0) return { ok: false, raison: 'vide' };

  if (PREAMBULES.test(texte)) {
    return { ok: false, raison: 'préambule de modèle' };
  }

  if (/```|^#{1,6}\s|\*\*/.test(texte)) {
    return { ok: false, raison: 'mise en forme parasite' };
  }

  const plafond = Math.max(LONGUEUR_MAX, original.length * FACTEUR_MAX);
  if (texte.length > plafond) {
    return { ok: false, raison: `trop long (${texte.length} caractères)` };
  }

  if (!/[.!?…]$/.test(texte)) {
    return { ok: false, raison: 'phrase non terminée' };
  }

  const nombresAjoutes = nombres(texte).filter(
    (valeur) => !nombres(original).includes(valeur),
  );
  if (nombresAjoutes.length > 0) {
    return {
      ok: false,
      raison: `chiffre inventé : ${nombresAjoutes.join(', ')}`,
    };
  }

  const nomsAjoutes = nomsPropres(texte).filter(
    (mot) => !NOMS_AUTORISES.has(mot) && !original.includes(mot),
  );
  if (nomsAjoutes.length > 0) {
    return {
      ok: false,
      raison: `nom propre inventé : ${nomsAjoutes.join(', ')}`,
    };
  }

  const sourcesAjoutees = (texte.match(MARQUEURS_SOURCE) ?? []).filter(
    (marqueur) => !original.toLowerCase().includes(marqueur.toLowerCase()),
  );
  if (sourcesAjoutees.length > 0) {
    return {
      ok: false,
      raison: `source inventée : ${sourcesAjoutees.join(', ')}`,
    };
  }

  if (texte === original.trim()) {
    return { ok: false, raison: 'identique à l’original' };
  }

  return { ok: true, texte };
}

export const POUR_LES_TESTS = { nettoyer, nombres, nomsPropres };
