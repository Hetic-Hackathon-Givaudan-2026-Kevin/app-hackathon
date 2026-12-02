'use client';

import { Archive, BriefcaseBusiness, Globe, Radar } from 'lucide-react';
import EmbedFrame from '@/components/embed/EmbedFrame';
import EmbedNav, { useNavCounts } from '@/components/embed/EmbedNav';
import PanelSummary from '@/components/embed/PanelSummary';
import ViewList from '@/components/embed/ViewList';
import { useGorState } from '@/lib/embed-store';
import type { ViewData } from '@/components/embed/ViewList';
import type { PortfolioSummary } from '@/lib/embed';

/**
 * L'icône est désignée par un nom, pas passée en composant : un composant ne
 * traverse pas la frontière serveur → client.
 */
const ICON = {
  explorer: Radar,
  veille: Globe,
  preparations: BriefcaseBusiness,
  historique: Archive,
};

/**
 * Une vue de liste, dans les deux états du volet.
 *
 * **Ancré**, elle est la page : un en-tête, les trois pastilles de
 * navigation, la liste. **Agrandi**, la liste est déjà passée dans la colonne
 * de gauche, donc la page devient l'invitation à choisir — c'est le `@3xl:` qui
 * fait le partage, sans qu'aucun code n'ait à savoir dans quel état se trouve
 * le volet.
 */
export default function ListScreen({
  data,
  title,
  subtitle,
  invitation,
  icon,
  summary,
}: {
  data: ViewData;
  title: string;
  subtitle: string;
  invitation: { title: string; text: string };
  icon: keyof typeof ICON;
  /** Le bilan affiché à droite quand le volet est agrandi (vue « pistes »). */
  summary?: PortfolioSummary;
}) {
  const Icon = ICON[icon];
  const state = useGorState();

  const navCounts = useNavCounts(
    data.summaries,
    (pisteId) =>
      (state.selection[pisteId] ?? data.byPiste[pisteId] ?? []).length,
  );

  return (
    <>
      <div className="flex min-h-0 flex-1 flex-col @3xl:hidden">
        <EmbedFrame title={title} subtitle={subtitle}>
          <div className="mb-3">
            <EmbedNav counts={navCounts} variant="compact" />
          </div>
          <ViewList data={data} />
        </EmbedFrame>
      </div>

      {summary ? (
        <div className="hidden min-h-0 flex-1 overflow-y-auto overscroll-contain p-6 @3xl:block @5xl:p-10">
          <PanelSummary summary={summary} summaries={data.summaries} />
        </div>
      ) : (
        <div className="hidden min-h-0 flex-1 place-items-center p-8 @3xl:grid">
          <div className="max-w-[340px] text-center">
            <span className="inline-grid size-10 place-items-center rounded-full bg-lime">
              <Icon size={18} />
            </span>
            <p className="mt-3 text-[15px] font-medium">{invitation.title}</p>
            <p className="mt-1 text-[13px] leading-relaxed text-[#667085]">
              {invitation.text}
            </p>
          </div>
        </div>
      )}
    </>
  );
}
