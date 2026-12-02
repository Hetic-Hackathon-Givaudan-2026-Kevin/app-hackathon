import { NextResponse } from 'next/server';
import { transcrire, verifier } from '@/lib/server/transcription';

/**
 * Le seul point d'entrée de la transcription.
 *
 * Il existe pour une raison simple : la clé d'API ne doit jamais partir dans
 * le navigateur. Le volet envoie son vocal ici, cette route parle à Whisper,
 * et seul le texte revient.
 *
 * Elle ne stocke rien. L'audio est lu, transcrit, et oublié — il n'est écrit
 * nulle part, ni sur disque ni en base. C'est un choix : la voix d'un
 * commercial qui parle de clients nommés est une donnée personnelle, et le
 * plus simple à défendre est de ne pas la conserver.
 */

/** Les codes rendus au navigateur, et ce qu'ils veulent dire pour lui. */
const CODES = {
  vide: 400,
  type_refuse: 415,
  trop_gros: 413,
  quota: 429,
  // 501 plutôt que 502 : le serveur va bien, c'est la fonctionnalité qui
  // n'est pas branchée. La distinction fait gagner du temps au débogage.
  non_configure: 501,
  cle_invalide: 502,
  indisponible: 502,
} as const;

export async function POST(requete: Request) {
  let donnees: FormData;

  try {
    donnees = await requete.formData();
  } catch {
    return NextResponse.json(
      { raison: 'type_refuse', message: 'Envoi illisible.' },
      { status: 415 },
    );
  }

  const fichier = donnees.get('audio');

  if (!(fichier instanceof File)) {
    return NextResponse.json(
      { raison: 'vide', message: 'Aucun enregistrement reçu.' },
      { status: 400 },
    );
  }

  const probleme = verifier(fichier);
  if (probleme) {
    return NextResponse.json(
      { raison: probleme, message: MESSAGES[probleme] },
      { status: CODES[probleme] },
    );
  }

  // Les indices de vocabulaire viennent du volet : le nom du client et son
  // secteur. Ce sont précisément les mots sur lesquels Whisper se trompe.
  const indices = donnees
    .getAll('indice')
    .filter((valeur): valeur is string => typeof valeur === 'string')
    .slice(0, 6);

  const resultat = await transcrire(fichier, indices);

  if (!resultat.ok) {
    return NextResponse.json(
      { raison: resultat.raison, message: MESSAGES[resultat.raison] },
      { status: CODES[resultat.raison] },
    );
  }

  return NextResponse.json({ texte: resultat.texte });
}

/**
 * Les messages sont écrits pour un commercial, pas pour un journal de bord :
 * ils disent quoi faire, pas ce qui a cassé.
 */
const MESSAGES = {
  non_configure:
    'La dictée n’est pas configurée sur ce serveur. Écrivez votre réponse.',
  cle_invalide:
    'La clé de transcription est refusée. Écrivez votre réponse, rien n’est perdu.',
  vide: 'Rien à transcrire. Reprenez l’enregistrement ou écrivez votre réponse.',
  type_refuse: 'Format audio non pris en charge. Écrivez votre réponse.',
  trop_gros: 'Enregistrement trop long. Reprenez en moins de 30 secondes.',
  quota: 'La transcription est momentanément saturée. Écrivez votre réponse.',
  indisponible:
    'La transcription est indisponible. Écrivez votre réponse, rien n’est perdu.',
} as const;
