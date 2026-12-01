'use client';

import { useState } from 'react';
import { AnimatePresence } from 'motion/react';
import { ListTodo, Radar } from 'lucide-react';
import ConsoleDecor from '@/components/host/ConsoleDecor';
import GorPanel from '@/components/host/GorPanel';

/**
 * L'environnement hôte simulé : le décor, la barre d'utilitaires ancrée en
 * bas, et le volet GOR qui s'ouvre par-dessus sans faire quitter la page.
 *
 * GOR est dans la barre du bas, à côté de « Liste de tâches ». C'est
 * exactement l'emplacement qu'il occupera dans l'org : un élément de barre
 * d'utilitaires, et non un onglet de navigation.
 *
 * Le compteur ne se vide pas à l'ouverture du volet. C'est la règle 5.2 du
 * cahier des charges : « L'ouverture générale de GOR ne doit pas marquer
 * toutes les pistes comme consultées. »
 */
export default function ConsoleShell() {
  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState(false);

  return (
    <>
      <p className="bg-amber-50 px-4 py-1.5 text-center text-xs text-amber-900 sm:px-6">
        Environnement CRM simulé, pour montrer où GOR s’affiche. L’intégration
        réelle est dans la vidéo de démonstration.
      </p>

      <ConsoleDecor />

      <AnimatePresence>
        {open && (
          <GorPanel
            expanded={expanded}
            onToggleExpand={() => setExpanded((value) => !value)}
            onClose={() => setOpen(false)}
          />
        )}
      </AnimatePresence>

      <div className="fixed inset-x-0 bottom-0 z-40 flex h-11 items-center gap-1 border-t border-slate-300 bg-white px-2 shadow-[0_-1px_3px_rgba(15,23,42,0.06)]">
        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          aria-pressed={open}
          className={`inline-flex h-8 items-center gap-2 rounded px-3 text-[13px] font-medium transition-colors ${
            open
              ? 'bg-[#172033] text-white'
              : 'text-slate-700 hover:bg-slate-100'
          }`}
        >
          <Radar size={15} className={open ? 'text-[#E6F03C]' : undefined} />
          GOR
          <span className="rounded-full bg-[#E6F03C] px-1.5 text-[11px] font-semibold text-[#172033] tabular-nums">
            3
          </span>
        </button>

        <span className="inline-flex h-8 items-center gap-2 rounded px-3 text-[13px] text-slate-400">
          <ListTodo size={15} />
          <span className="hidden sm:inline">Liste de tâches</span>
        </span>
      </div>
    </>
  );
}
