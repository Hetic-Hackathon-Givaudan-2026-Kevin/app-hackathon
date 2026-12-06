'use client';

import { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { Database, Loader2, Mic, Sparkles, Square, Trash2 } from 'lucide-react';
import { DUREE_MAX, useRecorder } from '@/lib/use-recorder';
import { PROVENANCE_LABEL } from '@/lib/debrief-store';
import type { Provenance } from '@/lib/debrief-store';

/**
 * Une réponse, écrite ou dictée.
 *
 * Le principe qui tient ce composant : **le clavier est le socle, la voix est
 * un raccourci**. La zone de texte fonctionne toujours, même sans micro, sans
 * clé d'API, sans réseau. Le bouton de dictée ne fait qu'une chose : remplir
 * cette zone à la place du commercial. S'il échoue, il le dit et s'efface —
 * le champ reste utilisable, et rien de ce qui était écrit n'est perdu.
 *
 * C'est pour ça que la transcription ne remplace jamais silencieusement : le
 * texte dicté arrive dans la zone, modifiable, et dès que le commercial y
 * touche la provenance devient « transcrit puis corrigé ». Il sait toujours
 * ce qui vient de lui et ce qui vient de la machine.
 */
export default function VoiceField({
  valeur,
  provenance,
  onChange,
  indices,
  placeholder,
  desactive,
}: {
  valeur: string;
  provenance?: Provenance;
  onChange: (texte: string, provenance: Provenance) => void;
  /** Noms propres soufflés à la transcription : client, secteur. */
  indices: string[];
  placeholder: string;
  desactive?: boolean;
}) {
  const [envoi, setEnvoi] = useState(false);
  const [echec, setEchec] = useState<string | null>(null);
  // D'où vient la dernière transcription : d'un appel réel à Whisper, ou du
  // cache du serveur. Affiché, parce qu'une couche d'IA dont on ne peut pas
  // savoir si elle a tourné n'est pas vérifiable — ni par le commercial, ni
  // par qui évalue l'outil.
  const [origine, setOrigine] = useState<'cache' | 'direct' | null>(null);
  const zone = useRef<HTMLTextAreaElement>(null);

  const { etat, secondes, possible, demarrer, arreter, abandonner } =
    useRecorder({
      onTermine: async (audio) => {
        setEnvoi(true);
        setEchec(null);

        try {
          const corps = new FormData();
          corps.append('audio', audio);
          for (const indice of indices) corps.append('indice', indice);

          const reponse = await fetch('/api/transcription', {
            method: 'POST',
            body: corps,
          });

          const donnees = (await reponse.json()) as {
            texte?: string;
            message?: string;
            origine?: 'cache' | 'direct';
          };

          if (!reponse.ok || !donnees.texte) {
            setEchec(
              donnees.message ??
                'La transcription a échoué. Écrivez votre réponse.',
            );
            return;
          }

          // On ajoute à la suite plutôt que d'écraser : le commercial peut
          // dicter en deux fois, ou compléter un début écrit au clavier.
          const suite = valeur.trim()
            ? `${valeur.trim()} ${donnees.texte}`
            : donnees.texte;

          setOrigine(donnees.origine ?? 'direct');
          onChange(suite, 'vocal');
          zone.current?.focus();
        } catch {
          setEchec('Réseau indisponible. Écrivez votre réponse.');
        } finally {
          setEnvoi(false);
        }
      },
    });

  // Le message d'échec s'effface tout seul : il informe, il ne s'installe pas.
  useEffect(() => {
    if (!echec) return;
    const minuteur = setTimeout(() => setEchec(null), 6000);
    return () => clearTimeout(minuteur);
  }, [echec]);

  const enregistre = etat === 'enregistre';
  const restant = DUREE_MAX - secondes;

  return (
    <div className="rounded-[18px] bg-white">
      <textarea
        ref={zone}
        value={valeur}
        disabled={desactive}
        onChange={(evenement) =>
          onChange(
            evenement.target.value,
            // Toucher au texte dicté le rend corrigé, pas écrit : la nuance
            // compte pour qui relira le document.
            provenance === 'vocal' || provenance === 'corrige'
              ? 'corrige'
              : 'saisi',
          )
        }
        placeholder={placeholder}
        rows={3}
        className="w-full resize-y rounded-[18px] bg-transparent px-3 py-2.5 text-[13px] leading-relaxed outline-none placeholder:text-[#9aa3b2] disabled:opacity-50"
      />

      <div className="flex flex-wrap items-center gap-2 border-t border-black/5 px-2.5 py-2">
        {possible && !desactive && (
          <>
            {!enregistre ? (
              <button
                type="button"
                onClick={demarrer}
                disabled={envoi || etat === 'demande'}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#172033] px-3 py-1.5 text-[12px] font-medium text-white transition-colors hover:bg-[#0f1726] disabled:opacity-50"
              >
                {envoi ? (
                  <>
                    <Loader2 size={13} className="animate-spin" />
                    Transcription…
                  </>
                ) : etat === 'demande' ? (
                  <>
                    <Mic size={13} />
                    Autorisez le micro
                  </>
                ) : (
                  <>
                    <Mic size={13} />
                    Dicter
                  </>
                )}
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={arreter}
                  className="inline-flex items-center gap-1.5 rounded-full bg-rose-600 px-3 py-1.5 text-[12px] font-medium text-white transition-colors hover:bg-rose-700"
                >
                  <Square size={11} fill="currentColor" />
                  Terminer
                </button>

                <span className="inline-flex items-center gap-1.5 text-[12px] text-[#667085] tabular-nums">
                  <motion.span
                    aria-hidden="true"
                    className="size-1.5 rounded-full bg-rose-600"
                    animate={{ opacity: [1, 0.2, 1] }}
                    transition={{ duration: 1.2, repeat: Infinity }}
                  />
                  {restant} s restantes
                </span>

                <button
                  type="button"
                  onClick={abandonner}
                  aria-label="Annuler l’enregistrement"
                  className="rounded-full p-1.5 text-[#667085] transition-colors hover:bg-black/5 hover:text-[#172033]"
                >
                  <Trash2 size={13} />
                </button>
              </>
            )}
          </>
        )}

        {/* Le micro est refusé ou absent : on le dit une fois, sobrement, et
            on ne le repropose pas. */}
        {!possible && (
          <span className="text-[11px] text-[#667085]">
            {etat === 'refuse'
              ? 'Micro refusé. Autorisez-le dans votre navigateur, ou écrivez.'
              : etat === 'absent'
                ? 'Aucun micro détecté sur cet ordinateur.'
                : 'La dictée n’est pas disponible sur ce navigateur.'}
          </span>
        )}

        {/* L'indicateur de cache. Il ne s'affiche qu'après une dictée, et il
            dit laquelle des deux choses s'est passée : un appel réel à
            Whisper, ou une réponse déjà connue du serveur. Dicter autre
            chose suffit à repasser par le chemin complet. */}
        {origine && (
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-medium ${
              origine === 'cache'
                ? 'bg-[#f4f4f4] text-[#667085]'
                : 'bg-[#E6F03C] text-[#172033]'
            }`}
            title={
              origine === 'cache'
                ? 'Ce même enregistrement avait déjà été transcrit : aucun appel au modèle.'
                : 'Transcrit à l’instant par Whisper, puis mis en cache.'
            }
          >
            {origine === 'cache' ? (
              <>
                <Database size={11} />
                Réponse en cache
              </>
            ) : (
              <>
                <Sparkles size={11} />
                Transcrit en direct
              </>
            )}
          </span>
        )}

        {valeur.trim() && provenance && (
          <span className="ml-auto text-[11px] text-[#9aa3b2]">
            {PROVENANCE_LABEL[provenance]}
          </span>
        )}
      </div>

      {echec && (
        <p
          role="status"
          className="border-t border-amber-100 bg-amber-50 px-3 py-2 text-[11px] leading-relaxed text-amber-800"
        >
          {echec}
        </p>
      )}
    </div>
  );
}
