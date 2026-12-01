import Link from 'next/link';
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
  back?: { href: string; label: string };
  /** Qualificatifs de l'échange : priorité, potentiel, catégorie. */
  pills?: { label: string }[];
  children: React.ReactNode;
}) {
  return (
    <>
      <header className="shrink-0 border-b border-black/5 bg-[#f4f4f4] px-4 py-3 lg:px-6">
        {back && (
          <Link
            href={back.href}
            className="mb-1.5 -ml-1 inline-flex items-center gap-1 rounded text-[12px] text-[#667085] transition-colors hover:text-[#172033] md:hidden"
          >
            <ChevronLeft size={13} />
            {back.label}
          </Link>
        )}
        <h1 className="text-[15px] leading-snug font-medium text-balance lg:text-[18px]">
          {title}
        </h1>
        {subtitle && (
          <p className="mt-0.5 text-[12px] text-[#667085] lg:text-[13px]">
            {subtitle}
          </p>
        )}
        {pills.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {pills.map((pill) => (
              <span
                key={pill.label}
                className="rounded-full bg-white px-2 py-0.5 text-[11px] text-[#667085]"
              >
                {pill.label}
              </span>
            ))}
          </div>
        )}
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-3 lg:px-6 lg:py-5">
        {children}
      </div>
    </>
  );
}
