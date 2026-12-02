'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import type { Root } from 'react-dom/client';
import { ExternalLink, PictureInPicture2, X } from 'lucide-react';
import RendezvousEnCours from '@/components/embed/RendezvousEnCours';
import { getCopilotContext } from '@/lib/copilot';
import { declarerNonAbordees, ouvrirDebrief } from '@/lib/debrief-store';
import { openDebrief, openPreparation } from '@/lib/embed-store';
import { CANAL_LABEL } from '@/lib/rendezvous';
import {
  rendezvousDe,
  terminer as terminerRendezvous,
  useRendezvous,
} from '@/lib/rendezvous-store';
import { usePip } from '@/lib/use-pip';
import { useWakeLock } from '@/lib/use-wake-lock';

/**
 * Le volet pendant le rendez-vous.
 *
 * Deux situations, un seul écran de questions. Au téléphone, les questions
 * prennent tout le volet, en grand, et l'écran reste allumé. En visio, elles
 * partent dans une fenêtre flottante qui tient au-dessus de Teams — et le
 * volet, qui est derrière l'application de visio et donc invisible, se
 * contente d'un état calme avec de quoi la rouvrir.
 *
 * **Pourquoi la fenêtre flottante demande un clic de plus.** Le navigateur
 * exige un geste pour l'ouvrir, et ce geste ne survit pas à un changement
 * d'écran. Plutôt que de tenter l'ouverture dans un effet — qui serait refusée
 * une fois sur deux, sans que le commercial comprenne pourquoi — on lui montre
 * un bouton franc. Ça donne aussi l'endroit où dire la seule chose qu'il doit
 * savoir : s'il partage tout son écran, le client verra la fenêtre.
 *
 * **Pourquoi une racine React à part plutôt qu'un portail.** La fenêtre
 * flottante est un autre document. Y rendre des éléments par `createPortal`
 * revient à parier sur la façon dont React route les événements entre deux
 * documents ; une racine propre à cette fenêtre n'a pas ce doute, et les
 * deux affichages restent d'accord parce qu'ils lisent le même magasin.
 */
export default function PendantScreen({
  preparationId,
}: {
  preparationId: string;
}) {
  const etat = useRendezvous();
  const rdv = rendezvousDe(etat, preparationId);
  const contexte = getCopilotContext(preparationId);

  /** Le commercial a choisi d'afficher les questions dans le volet. */
  const [replie, setReplie] = useState(false);

  const { fenetre, disponible, refusee, ouvrir, fermer } = usePip({
    titre: contexte ? `GOR · ${contexte.client.name}` : 'GOR',
  });

  const visio = rdv?.canal === 'visio';
  const dansLeVolet = !visio || replie || (!disponible && !fenetre) || refusee;

  // L'écran ne doit pas s'éteindre quand les questions sont dans le volet.
  // Dans la fenêtre flottante, c'est le navigateur qui s'en charge.
  useWakeLock(dansLeVolet);

  /**
   * La fin du rendez-vous, et le seul endroit où le rendez-vous écrit dans le
   * débrief : les questions non marquées y arrivent déjà déclarées non
   * posées. Le commercial n'a plus que ses réponses à dicter, et le document
   * transmis ne laissera pas croire qu'un silence valait une réponse.
   */
  const terminer = useCallback(() => {
    const posees = rdv?.posees ?? [];
    const total = contexte?.questions.length ?? 0;
    const nonPosees = Array.from(
      { length: total },
      (_, index) => `q${index}`,
    ).filter((id) => !posees.includes(id));

    fermer();
    terminerRendezvous(preparationId);
    ouvrirDebrief(preparationId);
    declarerNonAbordees(preparationId, nonPosees);
    openDebrief(preparationId);
  }, [contexte, fermer, preparationId, rdv]);

  // Le rendu dans la fenêtre flottante. `terminer` change à chaque fois qu'une
  // question est marquée ; la racine est donc remontée à l'identique plutôt
  // que recréée, et c'est `render` qui s'en charge.
  const racine = useRef<Root | null>(null);
  useEffect(() => {
    if (!fenetre) return;

    const hote = fenetre.document.body;
    racine.current ??= createRoot(hote);
    racine.current.render(
      <RendezvousEnCours
        preparationId={preparationId}
        dense
        onTermine={terminer}
      />,
    );
  }, [fenetre, preparationId, terminer]);

  // La fenêtre a été fermée : sa racine n'a plus de document, il faut la
  // jeter, sinon la réouverture rendrait dans le vide.
  useEffect(() => {
    if (fenetre || !racine.current) return;
    const ancienne = racine.current;
    racine.current = null;
    // Hors du cycle de rendu : démonter une racine pendant le rendu d'une
    // autre est précisément ce que React interdit.
    const differe = setTimeout(() => ancienne.unmount(), 0);
    return () => clearTimeout(differe);
  }, [fenetre]);

  if (!contexte || !rdv) return null;

  const posees = rdv.posees.length;
  const total = contexte.questions.length;

  return (
    <div className="flex min-h-0 flex-1 flex-col bg-[#e2e2e2]">
      <header className="flex shrink-0 items-center gap-2 border-b border-black/5 bg-[#f4f4f4] px-4 py-2.5">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#172033] px-2.5 py-1 text-[11px] font-medium text-white">
          Rendez-vous en cours
        </span>
        <span className="truncate text-[12px] text-[#667085]">
          {rdv.canal ? CANAL_LABEL[rdv.canal] : ''}
        </span>
        <button
          type="button"
          onClick={() => openPreparation(preparationId)}
          className="ml-auto shrink-0 rounded-full px-2 py-1 text-[12px] text-[#667085] transition-colors hover:bg-white hover:text-[#172033]"
        >
          Revoir la préparation
        </button>
      </header>

      {dansLeVolet ? (
        <div className="min-h-0 flex-1">
          <RendezvousEnCours
            preparationId={preparationId}
            onTermine={terminer}
          />
        </div>
      ) : (
        <div className="flex min-h-0 flex-1 items-center justify-center p-5">
          <div className="w-full max-w-[420px] rounded-2xl bg-white p-5">
            {fenetre ? (
              <>
                <p className="text-[15px] leading-snug font-medium">
                  Vos questions flottent au-dessus de votre visio
                </p>
                <p className="mt-1.5 text-[13px] leading-relaxed text-[#667085]">
                  Cliquez une question dans la petite fenêtre pour la barrer.
                  Vous en avez posé {posees} sur {total}.
                </p>
                <p className="mt-2 text-[12px] leading-relaxed text-[#9aa3b2]">
                  Gardez cet onglet ouvert : la fenêtre en dépend.
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={terminer}
                    className="rounded-full bg-[#172033] px-3 py-1.5 text-[12px] font-medium text-white transition-colors hover:bg-[#0f1726]"
                  >
                    Terminer le rendez-vous
                  </button>
                  <button
                    type="button"
                    onClick={fermer}
                    className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-[12px] text-[#667085] transition-colors hover:bg-black/5 hover:text-[#172033]"
                  >
                    <X size={13} />
                    Fermer la fenêtre
                  </button>
                </div>
              </>
            ) : (
              <>
                <p className="text-[15px] leading-snug font-medium">
                  Vos {total} questions, au-dessus de votre visio
                </p>
                <p className="mt-1.5 text-[13px] leading-relaxed text-[#667085]">
                  Une petite fenêtre reste visible par-dessus Teams, Zoom ou
                  Meet, même en plein écran. Vous cliquez une question pour la
                  barrer, sans quitter votre rendez-vous.
                </p>
                <button
                  type="button"
                  onClick={() => ouvrir()}
                  className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-[#172033] px-3.5 py-2 text-[13px] font-medium text-white transition-colors hover:bg-[#0f1726]"
                >
                  <PictureInPicture2 size={14} />
                  Ouvrir la fenêtre
                </button>
                <p className="mt-3 text-[12px] leading-relaxed text-[#9aa3b2]">
                  Si vous partagez votre écran entier, votre client verra cette
                  fenêtre. En partageant une fenêtre ou un onglet, non.
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5">
                  <button
                    type="button"
                    onClick={() => setReplie(true)}
                    className="inline-flex items-center gap-1.5 text-[12px] text-[#667085] transition-colors hover:text-[#172033]"
                  >
                    <ExternalLink size={12} />
                    Afficher les questions ici à la place
                  </button>
                  {/* Sans ce bouton, un commercial qui a refermé la fenêtre à
                      la fin de son appel n'aurait aucun moyen de clore le
                      rendez-vous depuis cet écran. */}
                  <button
                    type="button"
                    onClick={terminer}
                    className="text-[12px] text-[#667085] transition-colors hover:text-[#172033]"
                  >
                    Terminer le rendez-vous
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
