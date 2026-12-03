'use client';

import { useCallback, useState } from 'react';
import { AnimatePresence } from 'motion/react';
import { History, ListTodo, NotebookPen, Radar } from 'lucide-react';
import ConsoleDecor from '@/components/host/ConsoleDecor';
import GorPanel from '@/components/host/GorPanel';
import { pisteSummaries } from '@/lib/embed';
import { openPiste, statutOf, useGorState } from '@/lib/embed-store';

/** Les pistes, composées une fois : elles sont statiques. */
const SUMMARIES = pisteSummaries();

/**
 * L'environnement hôte simulé : le décor, la barre d'utilitaires ancrée en
 * bas, et le volet GOR qui s'ouvre par-dessus sans faire quitter la page.
 *
 * GOR est dans la barre du bas, à côté de « Liste de tâches ». C'est
 * exactement l'emplacement qu'il occupera dans l'org : un élément de barre
 * d'utilitaires, et non un onglet de navigation.
 *
 * **Le compteur dit le nombre exact de pistes nouvelles**, lu dans le même
 * état que le volet : une piste ouverte passe en « Consulté » et le compteur
 * baisse d'un, une piste décidée sort des nouvelles. Il ne se vide pas à
 * l'ouverture du volet — règle 5.2 du cahier des charges : « L'ouverture
 * générale de GOR ne doit pas marquer toutes les pistes comme consultées. »
 */
export default function ConsoleShell() {
  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const state = useGorState();

  const nouvelles = SUMMARIES.filter(
    (summary) => statutOf(state, summary.id) === 'nouveau',
  );

  // Une notification de la cloche ouvre le volet directement sur sa piste.
  const ouvrirPiste = useCallback((id: string) => {
    openPiste(id);
    setOpen(true);
  }, []);

  return (
    <>
      <p className="bg-amber-50 px-4 py-1.5 text-center text-xs text-amber-900 sm:px-6">
        Environnement CRM simulé, pour montrer où GOR s’affiche. L’intégration
        réelle est dans la vidéo de démonstration.
      </p>

      <ConsoleDecor
        notifications={nouvelles.map((summary) => ({
          id: summary.id,
          title: summary.title,
          clients: summary.clients,
        }))}
        onOpenPiste={ouvrirPiste}
      />

      <AnimatePresence>
        {open && (
          <GorPanel
            expanded={expanded}
            onToggleExpand={() => setExpanded((value) => !value)}
            onClose={() => setOpen(false)}
          />
        )}
      </AnimatePresence>

      <div className="fixed inset-x-0 bottom-0 z-40 flex h-10 items-stretch border-t border-[#dddbda] bg-white text-[13px] shadow-[0_-2px_4px_rgba(0,0,0,0.04)]">
        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          aria-pressed={open}
          aria-label={`GOR, ${nouvelles.length} nouvelle${nouvelles.length > 1 ? 's' : ''} piste${nouvelles.length > 1 ? 's' : ''}`}
          className={`relative inline-flex items-center gap-2 border-r border-[#dddbda] px-4 font-medium transition-colors ${
            open
              ? 'bg-[#172033] text-white'
              : 'text-[#181818] hover:bg-[#f3f3f3]'
          }`}
        >
          {open && (
            <span className="absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-[#7b5cf0] via-[#ff3f80] to-[#ffb547]" />
          )}
          <span className="relative">
            <Radar
              size={16}
              className={open ? 'text-lime' : 'text-[#7b5cf0]'}
            />
            {nouvelles.length > 0 && !open && (
              <span className="absolute -top-0.5 -right-0.5 size-2 animate-ping rounded-full bg-[#ff3f80]" />
            )}
          </span>
          GOR
          {nouvelles.length > 0 && (
            <span className="grid h-[18px] min-w-[18px] place-items-center rounded-full bg-[#ea001e] px-1 text-[11px] leading-none font-semibold text-white tabular-nums">
              {nouvelles.length}
            </span>
          )}
        </button>

        {[
          { label: 'Liste de tâches', icon: ListTodo },
          { label: 'Notes', icon: NotebookPen },
          { label: 'Éléments récents', icon: History },
        ].map((item) => (
          <span
            key={item.label}
            className="hidden items-center gap-2 border-r border-[#dddbda] px-4 text-[#444] sm:inline-flex"
          >
            <item.icon size={15} className="text-[#706e6b]" />
            {item.label}
          </span>
        ))}
      </div>
    </>
  );
}
