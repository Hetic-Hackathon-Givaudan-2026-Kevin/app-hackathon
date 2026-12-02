'use client';

import { ArrowRight, Sparkles } from 'lucide-react';
import { openPreparation, useGorState } from '@/lib/embed-store';

export interface RailItem {
  id: string;
  client: string;
  sector: string;
  title: string;
  questions: number;
  signals: number;
  priority: string | null;
  meeting: string | null;
}

/** La priorité se lit d'un coup d'œil, avant même le titre. */
const DOT: Record<string, string> = {
  haute: 'bg-rose-500',
  moyenne: 'bg-amber-400',
  basse: 'bg-slate-300',
};

/**
 * La liste des échanges à préparer.
 *
 * Elle est la page entière quand le volet est ancré, et devient la colonne de
 * gauche quand il s'agrandit : le même composant, deux rôles, donc aucune
 * divergence possible entre les deux états.
 *
 * La préparation ouverte se lit dans l'état du volet : depuis le retrait de
 * l'iframe, il n'y a plus d'URL propre au volet où l'inscrire.
 */
export default function EmbedRail({ items }: { items: RailItem[] }) {
  const { preparation } = useGorState();

  return (
    <ul className="flex flex-col gap-1.5">
      {items.map((item) => {
        const active = preparation === item.id;

        return (
          <li key={item.id}>
            <button
              type="button"
              onClick={() => openPreparation(item.id)}
              aria-current={active ? 'true' : undefined}
              className={`group block w-full rounded-xl p-3 text-left transition-colors ${
                active
                  ? 'bg-[#172033] text-white'
                  : 'bg-[#f4f4f4] hover:bg-white'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p
                    className={`flex items-center gap-1.5 truncate text-[12px] ${
                      active ? 'text-white/60' : 'text-[#667085]'
                    }`}
                  >
                    {item.priority && (
                      <span
                        aria-label={`Priorité ${item.priority}`}
                        className={`size-1.5 shrink-0 rounded-full ${
                          DOT[item.priority] ?? DOT.basse
                        }`}
                      />
                    )}
                    <span className="truncate">{item.client}</span>
                    <span className="shrink-0 opacity-60">·</span>
                    <span className="truncate opacity-80">{item.sector}</span>
                  </p>
                  <p className="mt-0.5 text-[13px] leading-snug font-medium text-balance">
                    {item.title}
                  </p>
                </div>
                <ArrowRight
                  size={14}
                  className={`mt-1 shrink-0 transition-transform group-hover:translate-x-0.5 ${
                    active ? 'text-white/60' : 'text-[#667085]'
                  }`}
                />
              </div>

              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                <span className="inline-flex items-center gap-1 rounded-full bg-[#E6F03C] px-2 py-0.5 text-[11px] font-medium text-[#172033]">
                  <Sparkles size={11} />
                  {item.questions} question
                  {item.questions > 1 ? 's' : ''}
                </span>
                {item.signals > 0 && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] ${
                      active
                        ? 'bg-white/10 text-white/70'
                        : 'bg-white text-[#667085]'
                    }`}
                  >
                    {item.signals} signal{item.signals > 1 ? 'aux' : ''}
                  </span>
                )}
                {item.meeting && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] ${
                      active
                        ? 'bg-white/10 text-white/80'
                        : 'bg-[#EFE9FC] text-[#6542C2]'
                    }`}
                  >
                    RDV {item.meeting}
                  </span>
                )}
              </div>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
