'use client';

import { motion, useReducedMotion } from 'motion/react';
import {
  ArrowRight,
  ExternalLink,
  Globe,
  RotateCcw,
  TrendingUp,
} from 'lucide-react';
import { openProspect, replayAnalysis } from '@/lib/embed-store';
import { dateCourte } from '@/lib/phrases';
import { PERTINENCE_LABEL } from '@/lib/pistes';
import { getProspects, getTendances } from '@/lib/prospects';

/**
 * L'accueil du volet agrandi.
 *
 * Volontairement court : le bouton qui relance l'analyse, puis six éléments
 * de veille de marché — trois tendances et trois entreprises hors
 * portefeuille. Les chiffres du portefeuille et le détail des pistes vivent
 * dans la vue « Pistes », coupée entre clients Givaudan et prospects.
 *
 * Chaque élément porte sa source, sa date et son lien : ce sont des faits
 * publics, le commercial doit pouvoir cliquer et retrouver l'article.
 */

const MOIS_ANNEE = new Intl.DateTimeFormat('fr-FR', {
  timeZone: 'UTC',
  month: 'long',
  year: 'numeric',
});

function dateSource(date: string | null, approx?: boolean) {
  if (!date) return 'date non communiquée';
  if (approx) return MOIS_ANNEE.format(new Date(date));
  return dateCourte(date);
}

function SourceLink({
  url,
  source,
  date,
  approx,
}: {
  url: string;
  source: string;
  date: string | null;
  approx?: boolean;
}) {
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      title="Ouvrir la source publique"
      className="inline-flex min-w-0 items-center gap-1 text-[10.5px] text-[#3b6fd4] underline-offset-2 hover:underline"
    >
      <ExternalLink size={10} className="shrink-0" />
      <span className="truncate">
        {source} · {dateSource(date, approx)}
      </span>
    </a>
  );
}

export default function PanelSummary() {
  const reduced = useReducedMotion();

  const tendances = getTendances().slice(0, 3);
  const prospects = getProspects().slice(0, 3);

  const appear = (index: number) =>
    reduced
      ? {}
      : {
          initial: { opacity: 0, y: 10 },
          animate: { opacity: 1, y: 0 },
          transition: {
            duration: 0.4,
            delay: index * 0.06,
            ease: [0.22, 1, 0.36, 1] as const,
          },
        };

  return (
    <div className="@container/accueil mx-auto flex w-full max-w-[880px] flex-col gap-5">
      {/* ---------- Relancer l'analyse ---------- */}
      <motion.button
        {...appear(0)}
        type="button"
        onClick={replayAnalysis}
        title="Relire les sources et recalculer les pistes"
        className="glow-pink glow-grain group relative flex h-[76px] w-full max-w-[360px] items-center gap-3 overflow-hidden rounded-[22px] pr-4 pl-3 text-left text-white transition-[filter] hover:brightness-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ff3f80]"
      >
        <span
          aria-hidden="true"
          className="relative size-[52px] shrink-0 rounded-full"
          style={{
            background:
              'radial-gradient(circle, #fff 0 3.5px, #ff3f80 4px 6.5px, #fff 7px 8.5px, transparent 9px), radial-gradient(circle, transparent 15px, rgb(255 255 255 / 0.55) 15.5px 16.5px, transparent 17px), radial-gradient(circle, transparent 23px, rgb(255 255 255 / 0.35) 23.5px 24.5px, transparent 25px)',
          }}
        >
          <span
            className="absolute inset-1 animate-[spin_1.1s_linear_infinite] rounded-full motion-reduce:animate-none"
            style={{
              background:
                'conic-gradient(from 0deg, transparent 0 270deg, rgb(255 255 255 / 0.55) 360deg)',
            }}
          />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[14px] leading-tight font-medium">
            Relancer l’analyse
          </span>
          <span className="mt-0.5 block text-[11px] leading-snug opacity-85">
            Relit les sources et recalcule les pistes
          </span>
        </span>
        <span className="grid size-8 shrink-0 place-items-center rounded-full bg-white/35 transition-transform group-hover:rotate-[-90deg]">
          <RotateCcw size={14} />
        </span>
      </motion.button>

      {/* ---------- Veille de marché : six éléments ---------- */}
      <motion.section {...appear(1)}>
        <div className="flex items-end justify-between gap-3 px-1">
          <div>
            <h3 className="text-[19px] font-normal tracking-[-0.03em]">
              Veille de marché
            </h3>
            <p className="mt-0.5 text-[11.5px] text-[#667085]">
              Ce qui bouge sur le marché, avec la source de chaque élément.
            </p>
          </div>
        </div>

        <ul className="mt-3 grid gap-3 @xl/accueil:grid-cols-2 @3xl/accueil:grid-cols-3">
          {tendances.map((tendance, index) => (
            <motion.li
              key={tendance.url}
              {...appear(2 + index)}
              className="flex min-h-[170px] flex-col rounded-[24px] bg-white/75 p-4"
            >
              <span className="inline-flex h-5 w-fit items-center gap-1 rounded-full bg-lime px-2 text-[10.5px] font-medium text-[#172033]">
                <TrendingUp size={11} />
                Tendance marché
              </span>
              <p className="mt-2.5 line-clamp-5 text-[12.5px] leading-relaxed">
                {tendance.what}
              </p>
              <div className="mt-auto pt-3">
                <SourceLink
                  url={tendance.url}
                  source={tendance.source}
                  date={tendance.date}
                  approx={tendance.date_approx}
                />
              </div>
            </motion.li>
          ))}

          {prospects.map((prospect, index) => {
            const signal =
              prospect.signals.find((item) => item.date) ?? prospect.signals[0];
            return (
              <motion.li
                key={prospect.id}
                {...appear(5 + index)}
                className="flex min-h-[170px] flex-col rounded-[24px] bg-white/75 p-4 transition-colors hover:bg-white"
              >
                <span className="flex items-center justify-between gap-2">
                  <span className="inline-flex h-5 items-center gap-1 rounded-full bg-black/5 px-2 text-[10.5px] text-[#667085]">
                    <Globe size={11} />
                    Prospect
                  </span>
                  <span className="truncate text-[10.5px] text-[#667085]">
                    Pertinence{' '}
                    {PERTINENCE_LABEL[prospect.pertinence].toLowerCase()}
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => openProspect(prospect.id)}
                  className="mt-2.5 text-left"
                >
                  <span className="flex items-center gap-1 text-[15px] font-medium tracking-[-0.02em]">
                    {prospect.company}
                    <ArrowRight size={12} className="text-[#667085]" />
                  </span>
                  <span className="mt-0.5 block text-[11px] text-[#667085]">
                    {prospect.theme} · {prospect.country}
                  </span>
                  {signal && (
                    <span className="mt-1.5 line-clamp-3 block text-[12px] leading-relaxed">
                      {signal.what}
                    </span>
                  )}
                </button>
                {signal && (
                  <div className="mt-auto pt-3">
                    <SourceLink
                      url={signal.url}
                      source={signal.source}
                      date={signal.date}
                    />
                  </div>
                )}
              </motion.li>
            );
          })}
        </ul>
      </motion.section>
    </div>
  );
}
