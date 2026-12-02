'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * L'enregistrement d'un vocal court, dans un navigateur quelconque.
 *
 * C'est la brique la plus bête du projet et la plus piégeuse. Trois choses la
 * rendent délicate, et aucune n'a à voir avec l'IA.
 *
 * **Le format dépend du navigateur.** Chrome et Firefox produisent du
 * `webm/opus`, Safari du `mp4/aac`. Aucun des deux n'accepte le format de
 * l'autre. On ne choisit donc pas : on demande au navigateur ce qu'il sait
 * faire, et on envoie ça tel quel. Whisper accepte les deux, donc il n'y a
 * aucune conversion à faire — à condition de ne pas supposer le format.
 *
 * **Le micro peut être refusé.** Définitivement, par la personne ou par une
 * politique d'entreprise. Ce n'est pas une erreur à afficher en rouge : c'est
 * un état normal où le bouton disparaît et le clavier prend le relais.
 *
 * **Le flux doit être relâché.** Un `MediaStream` qu'on n'arrête pas laisse
 * la pastille d'enregistrement allumée dans l'onglet, ce qui est inquiétant
 * et parfaitement évitable. Chaque piste est donc coupée à la fin, y compris
 * si le composant est démonté en pleine phrase.
 */

export const DUREE_MAX = 30;

export type EtatEnregistrement =
  | 'inactif'
  | 'demande'
  | 'enregistre'
  /** La personne, ou une politique d'entreprise, a dit non. */
  | 'refuse'
  /** Aucun micro branché sur cette machine. */
  | 'absent'
  /** Le navigateur ne sait pas enregistrer, ou la page n'est pas en HTTPS. */
  | 'indisponible';

/**
 * Le premier format que ce navigateur sait produire, parmi ceux que Whisper
 * accepte. L'ordre compte : Opus donne le meilleur rapport poids-qualité pour
 * de la parole, le `mp4` est là pour Safari.
 */
function formatSupporte(): string | undefined {
  if (typeof MediaRecorder === 'undefined') return undefined;

  const candidats = [
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/ogg;codecs=opus',
    'audio/mp4',
  ];

  return candidats.find((type) => MediaRecorder.isTypeSupported(type));
}

export function useRecorder({
  onTermine,
}: {
  onTermine: (audio: Blob) => void;
}) {
  const [etat, setEtat] = useState<EtatEnregistrement>('inactif');
  const [secondes, setSecondes] = useState(0);

  const enregistreur = useRef<MediaRecorder | null>(null);
  const flux = useRef<MediaStream | null>(null);
  const morceaux = useRef<Blob[]>([]);
  const minuteur = useRef<ReturnType<typeof setInterval> | null>(null);
  const annule = useRef(false);
  const rappel = useRef(onTermine);

  // Le rappel est gardé dans une référence pour que `onstop`, qui est posé
  // une fois au démarrage, appelle toujours la version à jour. L'écriture se
  // fait dans un effet : React interdit de modifier une référence pendant le
  // rendu, et il a raison — deux rendus concurrents s'écraseraient.
  useEffect(() => {
    rappel.current = onTermine;
  }, [onTermine]);

  const nettoyer = useCallback(() => {
    if (minuteur.current) clearInterval(minuteur.current);
    minuteur.current = null;

    flux.current?.getTracks().forEach((piste) => piste.stop());
    flux.current = null;
    enregistreur.current = null;
    morceaux.current = [];
  }, []);

  // Si le volet se ferme pendant un enregistrement, le micro doit se couper.
  useEffect(() => nettoyer, [nettoyer]);

  const demarrer = useCallback(async () => {
    const format = formatSupporte();

    // Pas de `MediaRecorder`, pas de `getUserMedia`, ou page servie en clair :
    // le navigateur ne nous laissera pas enregistrer. On le dit une fois et
    // le bouton ne revient pas.
    if (!format || !navigator.mediaDevices?.getUserMedia) {
      setEtat('indisponible');
      return;
    }

    setEtat('demande');
    annule.current = false;

    let media: MediaStream;
    try {
      media = await navigator.mediaDevices.getUserMedia({
        audio: {
          // De la parole dans une voiture ou un hall de gare : ces trois
          // réglages font plus pour la qualité de transcription que
          // n'importe quel traitement ultérieur.
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
    } catch (erreur) {
      // « Refusé » et « pas de micro » demandent deux phrases différentes :
      // dans un cas la personne peut revenir sur sa décision, dans l'autre
      // non. Lui dire d'autoriser un micro qu'elle n'a pas est agaçant.
      const nom = erreur instanceof DOMException ? erreur.name : '';
      setEtat(
        nom === 'NotFoundError' || nom === 'OverconstrainedError'
          ? 'absent'
          : 'refuse',
      );
      return;
    }

    flux.current = media;
    morceaux.current = [];

    const recorder = new MediaRecorder(media, { mimeType: format });
    enregistreur.current = recorder;

    recorder.ondataavailable = (evenement) => {
      if (evenement.data.size > 0) morceaux.current.push(evenement.data);
    };

    recorder.onstop = () => {
      const blocs = morceaux.current;
      const abandonne = annule.current;

      nettoyer();
      setSecondes(0);
      setEtat('inactif');

      if (abandonne || blocs.length === 0) return;

      // On reprend le type réel du flux, pas celui qu'on espérait : certains
      // navigateurs ajoutent ou retirent les paramètres de codec.
      rappel.current(new Blob(blocs, { type: recorder.mimeType || format }));
    };

    recorder.start();
    setSecondes(0);
    setEtat('enregistre');

    minuteur.current = setInterval(() => {
      setSecondes((valeur) => {
        const suivante = valeur + 1;
        // La limite est tenue ici, et vérifiée une seconde fois côté serveur.
        // Un minuteur de navigateur se trompe ou se fait suspendre ; le
        // serveur, non.
        if (suivante >= DUREE_MAX) recorder.stop();
        return suivante;
      });
    }, 1000);
  }, [nettoyer]);

  const arreter = useCallback(() => {
    annule.current = false;
    enregistreur.current?.stop();
  }, []);

  const abandonner = useCallback(() => {
    annule.current = true;
    enregistreur.current?.stop();
  }, []);

  /** Le micro est-il envisageable sur ce navigateur ? */
  const possible =
    etat !== 'refuse' &&
    etat !== 'absent' &&
    etat !== 'indisponible' &&
    typeof window !== 'undefined';

  return { etat, secondes, possible, demarrer, arreter, abandonner };
}
