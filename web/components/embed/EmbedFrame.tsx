'use client';

import { ChevronLeft } from 'lucide-react';

/**
 * Une colonne du volet : un en-tête fixe, un contenu qui défile pour son
 * compte.
 *
 * `min-h-0` sur la zone de défilement, sinon un enfant en flex refuse de
 * rétrécir et c'est le cadre entier qui déborde. `overscroll-contain` pour
 * que la molette ne poursuive pas sur la page du CRM une fois arrivée au bas.
 *
 * Le lien de retour ne sert qu'au volet ancré : agrandi, la liste est déjà
 * visible à gauche, donc il disparaît.
 */
export default function EmbedFrame({
  title,
  subtitle,
  back,
  pills = [],
  children,
}: {
  title: string;
  subtitle?: string;
  back?: { label: string; onBack: () => void };
  /**
   * Qualificatifs de l'échange : priorité, potentiel. Le ton les distingue au
   * premier coup d'œil — « priorité haute » et « priorité basse » affichées de
   * la même façon obligent à lire pour comprendre, ce qui est exactement ce
   * qu'une pastille doit éviter.
   */
  pills?: { label: string; tone?: 'neutre' | 'fort' | 'bon' }[];
  children: React.ReactNode;
}) {
  return (
    <>
      <header className="shrink-0 border-b border-black/5 bg-canvas px-4 py-3 @5xl:px-6">
        {back && (
          <button
            type="button"
            onClick={back.onBack}
            className="mb-1.5 -ml-1 inline-flex items-center gap-1 rounded text-[12px] text-[#667085] transition-colors hover:text-[#172033] @3xl:hidden"
          >
            <ChevronLeft size={13} />
            {back.label}
          </button>
        )}
        <h1 className="text-[15px] leading-snug font-medium text-balance @5xl:text-[18px]">
          {title}
        </h1>
        {subtitle && (
          <p className="mt-0.5 text-[12px] text-[#667085] @5xl:text-[13px]">
            {subtitle}
          </p>
        )}
        {pills.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {pills.map((pill) => (
              <span
                key={pill.label}
                className={`rounded-full px-2 py-0.5 text-[11px] ${
                  pill.tone === 'fort'
                    ? 'bg-gradient-to-r from-[#7b5cf0] to-[#ff3f80] font-medium text-white'
                    : pill.tone === 'bon'
                      ? 'bg-white font-medium text-[#172033]'
                      : 'bg-white text-[#667085]'
                }`}
              >
                {pill.label}
              </span>
            ))}
          </div>
        )}
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-3 @5xl:px-6 @5xl:py-5">
        {children}
      </div>
    </>
  );
}
