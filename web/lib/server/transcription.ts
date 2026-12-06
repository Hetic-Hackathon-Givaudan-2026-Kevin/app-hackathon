import 'server-only';

import { nommerAudio, verifierAudio } from '@/lib/audio';
import { ecrire, empreinte, lire } from '@/lib/server/cache-transcription';

/**
 * La transcription d'un vocal, par Whisper.
 *
 * Ce fichier est le **seul** du projet à savoir que Groq existe. Les routes
 * l'appellent, l'interface ne le connaît pas, et le jour où le fournisseur
 * change, rien d'autre ne bouge. C'est aussi pour ça qu'il est marqué
 * `server-only` : la clé ne doit jamais pouvoir partir dans le navigateur,
 * et une erreur d'import échouera à la construction plutôt qu'en production.
 */

export type EchecTranscription =
  | import('@/lib/audio').EchecAudio
  /** Pas de clé : la dictée n'est simplement pas branchée sur ce serveur. */
  | 'non_configure'
  /** Clé présente, mais refusée par Groq. */
  | 'cle_invalide'
  | 'quota'
  | 'indisponible';

/**
 * D'où vient le texte rendu.
 *
 * L'interface l'affiche, et ce n'est pas un détail d'instrumentation : un
 * commercial — ou un jury — qui voit « en cache » sait que la réponse n’a
 * pas été recalculée, et peut demander à voir le chemin complet en dictant
 * autre chose. Une couche d'IA qui ne dit pas quand elle a vraiment tourné
 * est une couche qu'on ne peut pas vérifier.
 */
export type Origine = 'cache' | 'direct';

export type Transcription =
  | { ok: true; texte: string; origine: Origine }
  | { ok: false; raison: EchecTranscription };

/**
 * Le vocabulaire soufflé à Whisper.
 *
 * C'est le réglage qui change tout sur la qualité perçue. Whisper se trompe
 * surtout sur les noms propres, et un commercial qui lit « Ali Menta » au
 * lieu d'« Alimenta » cesse de faire confiance à l'outil. Le champ `prompt`
 * du modèle sert exactement à ça : on lui donne les mots qu'il va entendre.
 *
 * Il est plafonné à 224 jetons, donc on reste court et on met l'essentiel —
 * le nom du client, son secteur.
 */
function vocabulaire(indices: string[]): string {
  const propres = indices.filter(Boolean).join(', ');
  const metier =
    'Givaudan, arôme, formulation, allergènes, échantillon, brief, ' +
    'référencement, naturalité, masquage de goût, texture';

  return propres
    ? `Compte rendu commercial. Noms propres : ${propres}. Vocabulaire : ${metier}.`
    : `Compte rendu commercial. Vocabulaire : ${metier}.`;
}

export const verifier = verifierAudio;

/**
 * Appelle Whisper et renvoie le texte.
 *
 * Aucune exception ne sort d'ici : une panne de transcription n'est pas une
 * erreur de programmation, c'est un cas de fonctionnement normal auquel
 * l'interface doit répondre en proposant le clavier. Le résultat est donc un
 * objet, pas un jet.
 */
export async function transcrire(
  fichier: File,
  indices: string[] = [],
): Promise<Transcription> {
  const cle = process.env.GROQ_API_KEY;

  if (!cle) {
    // Dit une fois, clairement, dans le journal du serveur. Sans ça on
    // cherche une panne réseau là où il manque juste une variable.
    journal('GROQ_API_KEY absente : la dictée est désactivée.');
    return { ok: false, raison: 'non_configure' };
  }

  // Les octets sont lus une fois, ici : ils servent à la fois à calculer
  // l'empreinte et, en cas de défaut de cache, à constituer l'envoi. Relire
  // le fichier deux fois marcherait, mais sur trente secondes d'audio
  // autant ne pas le faire.
  const octets = await fichier.arrayBuffer();
  const cleCache = await empreinte(octets, indices);

  const dejaVu = lire(cleCache);
  if (dejaVu !== null) {
    return { ok: true, texte: dejaVu, origine: 'cache' };
  }

  const corps = new FormData();
  corps.append(
    'file',
    new File([octets], nommerAudio(fichier.type), {
      type: fichier.type,
    }),
  );
  corps.append('model', 'whisper-large-v3-turbo');
  // Préciser la langue améliore à la fois la justesse et la latence.
  corps.append('language', 'fr');
  corps.append('response_format', 'json');
  // Zéro : on veut la transcription la plus littérale possible, pas une
  // reformulation élégante.
  corps.append('temperature', '0');
  corps.append('prompt', vocabulaire(indices));

  try {
    const reponse = await fetch(
      'https://api.groq.com/openai/v1/audio/transcriptions',
      {
        method: 'POST',
        headers: { Authorization: `Bearer ${cle}` },
        body: corps,
        // Trente secondes d'audio se transcrivent en une seconde ou deux.
        // Au-delà de quinze, quelque chose ne va pas et il vaut mieux rendre
        // la main au commercial que de le faire attendre.
        signal: AbortSignal.timeout(15_000),
      },
    );

    if (reponse.status === 429) {
      journal('Quota Groq atteint (429).');
      return { ok: false, raison: 'quota' };
    }

    if (!reponse.ok) {
      // Le corps d'erreur de Groq dit précisément ce qui ne va pas : clé
      // révoquée, modèle inconnu, fichier refusé. Le taire oblige à deviner.
      journal(
        `Groq a répondu ${reponse.status} : ${(await reponse.text()).slice(0, 300)}`,
      );
      return {
        ok: false,
        raison:
          reponse.status === 401 || reponse.status === 403
            ? 'cle_invalide'
            : 'indisponible',
      };
    }

    const donnees = (await reponse.json()) as { text?: unknown };
    const texte = typeof donnees.text === 'string' ? donnees.text.trim() : '';

    if (!texte) {
      // Un silence ou un bruit de poche : le fichier était valide, il n'y
      // avait simplement rien à transcrire. On ne met pas un vide en cache :
      // un second essai sur le même enregistrement doit pouvoir réussir si
      // c'est le service qui avait flanché.
      return { ok: false, raison: 'vide' };
    }

    ecrire(cleCache, texte);
    return { ok: true, texte, origine: 'direct' };
  } catch (erreur) {
    // Réseau coupé, DNS bloqué, délai dépassé : trois pannes très
    // différentes qui méritent d'apparaître telles quelles dans le journal.
    journal(
      erreur instanceof Error
        ? `Appel à Groq impossible (${erreur.name}) : ${erreur.message}`
        : 'Appel à Groq impossible.',
    );
    return { ok: false, raison: 'indisponible' };
  }
}

/**
 * Le journal du serveur, préfixé pour être repérable dans la sortie de Next.
 *
 * Rien de ce qui est écrit ici ne contient la clé ni l'audio : seulement la
 * nature de la panne. C'est ce qui manquait pour qu'un 502 soit autre chose
 * qu'une énigme.
 */
function journal(message: string) {
  console.error(`[transcription] ${message}`);
}
