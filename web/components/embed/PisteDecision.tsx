'use client';

import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  ArrowRight,
  Check,
  CircleAlert,
  CircleSlash,
  Clock,
  Loader2,
} from 'lucide-react';
import { PERTINENCE_LABEL } from '@/lib/pistes';
import {
  STATUT_CLASS,
  STATUT_LABEL,
  goTo,
  setSelection,
  setStatut,
  statutOf,
  useGorState,
} from '@/lib/embed-store';
import type { Pertinence } from '@/lib/pistes';

/**
 * La décision commerciale (§7.2 section 4, §8, §9).
 *
 * Trois actions, et une seule qui engage : prendre en charge ouvre la
 * sélection des clients. Le document est net sur ce point — « la sélection ne
 * doit jamais être automatique » (§9.1) — donc rien n'est coché d'avance, et
 * la génération reste bloquée tant qu'aucun client n'est retenu.
 *
 * Mettre de côté et écarter ne suppriment rien : la piste part dans
 * l'historique, d'où elle peut revenir. C'est la règle 8.2.
 *
 * L'ouverture de cette fiche fait passer la piste à « consulté » — et elle
 * seule : ouvrir GOR ne marque rien (§5.2).
 */

export interface DecisionClient {
  opportunityId: string;
  name: string;
  sector: string;
  pertinence: Pertinence;
  justification: string;
  hasPreparation: boolean;
  thin: boolean;
}

const DOT: Record<Pertinence, string> = {
  elevee: 'bg-emerald-500',
  moyenne: 'bg-amber-400',
  faible: 'bg-slate-300',
};

export default function PisteDecision({
  pisteId,
  clients,
}: {
  pisteId: string;
  clients: DecisionClient[];
}) {
  const state = useGorState();
  const reduced = useReducedMotion();
  const statut = statutOf(state, pisteId);

  const [choosing, setChoosing] = useState(false);
  const [picked, setPicked] = useState<string[]>([]);
  const [generating, setGenerating] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const box = useRef<HTMLDivElement>(null);

  // §8.2 : « Le passage à Consulté se fait à l'ouverture de la fiche. »
  useEffect(() => {
    setStatut(pisteId, 'consulte');
  }, [pisteId]);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  const preparable = clients.filter((client) => client.hasPreparation);

  // La sélection s'ouvre en bas d'une fiche longue : on l'amène sous les yeux
  // plutôt que de laisser le commercial chercher ce qui vient de changer.
  const openSelection = (initial: string[]) => {
    setPicked(initial);
    setChoosing(true);
    requestAnimationFrame(() =>
      box.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }),
    );
  };

  const toggle = (id: string) =>
    setPicked((current) =>
      current.includes(id)
        ? current.filter((item) => item !== id)
        : [...current, id],
    );

  const generate = () => {
    setGenerating(true);
    timer.current = setTimeout(
      () => {
        setSelection(pisteId, picked);
        setStatut(pisteId, 'pris_en_charge');
        setGenerating(false);
        setChoosing(false);
      },
      reduced ? 0 : 1500,
    );
  };

  const retenus = state.selection[pisteId] ?? [];

  return (
    <div ref={box} className="rounded-[18px] bg-white/70 p-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-[12px] font-medium text-[#667085]">
          Décision commerciale
        </span>
        <span
          className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${STATUT_CLASS[statut]}`}
        >
          {STATUT_LABEL[statut]}
        </span>
      </div>

      <AnimatePresence mode="wait">
        {statut === 'pris_en_charge' && !choosing ? (
          <motion.div
            key="prise"
            initial={reduced ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-2"
          >
            <p className="text-[13px] leading-relaxed">
              {retenus.length} préparation{retenus.length > 1 ? 's' : ''}{' '}
              générée{retenus.length > 1 ? 's' : ''} pour cette piste.
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => goTo('preparations')}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#172033] px-3 py-1.5 text-[12px] font-medium text-white transition-colors hover:bg-[#0f1726]"
              >
                Voir mes préparations
                <ArrowRight size={13} />
              </button>
              <button
                type="button"
                onClick={() => openSelection(retenus)}
                className="rounded-full bg-white px-3 py-1.5 text-[12px] text-[#667085] transition-colors hover:text-[#172033]"
              >
                Modifier la sélection
              </button>
            </div>
          </motion.div>
        ) : choosing ? (
          <motion.div
            key="selection"
            initial={reduced ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-2"
          >
            <p className="text-[12px] leading-relaxed text-[#667085]">
              Choisissez vos clients. GOR prépare un rendez-vous pour chacun.
            </p>

            <ul className="mt-2 flex flex-col gap-1">
              {preparable.map((client) => {
                const checked = picked.includes(client.opportunityId);

                return (
                  <li key={client.opportunityId}>
                    <label
                      className={`flex cursor-pointer items-start gap-2.5 rounded-lg px-2.5 py-2 transition-colors ${
                        checked ? 'bg-white' : 'bg-white/60 hover:bg-white'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggle(client.opportunityId)}
                        disabled={generating}
                        className="mt-0.5 size-3.5 shrink-0 accent-[#172033]"
                      />
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-1.5">
                          <span
                            aria-hidden="true"
                            className={`size-1.5 shrink-0 rounded-full ${DOT[client.pertinence]}`}
                          />
                          <span className="truncate text-[13px] font-medium">
                            {client.name}
                          </span>
                          <span className="shrink-0 text-[11px] text-[#667085]">
                            {PERTINENCE_LABEL[client.pertinence]}
                          </span>
                        </span>
                        <span className="mt-0.5 block text-[11px] leading-snug text-[#667085]">
                          {client.justification}
                        </span>
                        {client.thin && (
                          <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-medium text-amber-700">
                            <CircleAlert size={10} />
                            Informations insuffisantes
                          </span>
                        )}
                      </span>
                    </label>
                  </li>
                );
              })}
            </ul>

            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={generate}
                disabled={picked.length === 0 || generating}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#172033] px-3 py-1.5 text-[12px] font-medium text-white transition-colors hover:bg-[#0f1726] disabled:cursor-not-allowed disabled:opacity-40"
              >
                {generating ? (
                  <>
                    <Loader2 size={13} className="animate-spin" />
                    Génération en cours…
                  </>
                ) : (
                  <>
                    Générer {picked.length || ''} préparation
                    {picked.length > 1 ? 's' : ''}
                  </>
                )}
              </button>
              {!generating && (
                <button
                  type="button"
                  onClick={() => setChoosing(false)}
                  className="rounded-full px-3 py-1.5 text-[12px] text-[#667085] transition-colors hover:text-[#172033]"
                >
                  Annuler
                </button>
              )}
            </div>
          </motion.div>
        ) : statut === 'mis_de_cote' || statut === 'ecarte' ? (
          <motion.div
            key="historique"
            initial={reduced ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-2"
          >
            <p className="text-[13px] leading-relaxed">
              {statut === 'mis_de_cote'
                ? 'Mise de côté. Vous la retrouverez dans l’historique.'
                : 'Écartée. Vous ne serez plus notifié, et rien n’est supprimé.'}
            </p>
            <button
              type="button"
              onClick={() => setStatut(pisteId, 'consulte')}
              className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-[12px] text-[#667085] transition-colors hover:text-[#172033]"
            >
              <Check size={13} />
              Remettre dans les pistes à explorer
            </button>
          </motion.div>
        ) : (
          <motion.div
            key="actions"
            initial={reduced ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-2 flex flex-wrap gap-1.5"
          >
            <button
              type="button"
              onClick={() => openSelection([])}
              disabled={preparable.length === 0}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#172033] px-3 py-1.5 text-[12px] font-medium text-white transition-colors hover:bg-[#0f1726] disabled:cursor-not-allowed disabled:opacity-40"
            >
              Prendre en charge
              <ArrowRight size={13} />
            </button>
            <button
              type="button"
              onClick={() => setStatut(pisteId, 'mis_de_cote')}
              // Les trois décisions se ressemblaient toutes, alors qu'elles
              // n'ont pas la même portée. Mettre de côté est une pause : un
              // ambre discret. Écarter ferme le sujet : un rouge léger, assez
              // pour qu'on sache ce qu'on clique, pas assez pour alarmer —
              // rien n'est supprimé et tout revient de l'historique.
              className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1.5 text-[12px] font-medium text-amber-800 transition-colors hover:bg-amber-100"
            >
              <Clock size={13} />
              Mettre de côté
            </button>
            <button
              type="button"
              onClick={() => setStatut(pisteId, 'ecarte')}
              className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-3 py-1.5 text-[12px] font-medium text-rose-800 transition-colors hover:bg-rose-100"
            >
              <CircleSlash size={13} />
              Écarter
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
