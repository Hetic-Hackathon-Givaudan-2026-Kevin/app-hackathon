'use client';

import { AnimatePresence, motion } from 'motion/react';

/**
 * Le radar du chargement.
 *
 * À l'ouverture du volet, c'est la première chose qu'on voit : un écran de
 * radar dont le faisceau balaie le portefeuille. Un tour en 1,1 seconde —
 * assez rapide pour dire « ça travaille », assez lent pour que l'œil suive
 * le faisceau. Chaque étape terminée de l'analyse allume un point sur
 * l'écran : le radar ne décore pas, il compte.
 *
 * Quand l'analyse est terminée, le faisceau s'efface et une onde part du
 * centre une seule fois : le balayage est fini, les points restent.
 *
 * Le balayage est en CSS (`animate-spin`) plutôt qu'en Motion : une rotation
 * continue n'a pas besoin de JavaScript à chaque image, et elle reste fluide
 * même quand React rend les étapes à côté.
 */

const ACCENT = '#FFFFFF';

// Positions fixes, en degrés depuis le haut et en fraction du rayon. Elles
// sont réparties pour que deux points ne se touchent jamais, et aucun n'est
// collé au centre ni au bord.
const BLIPS = [
  { angle: 38, radius: 0.62 },
  { angle: 118, radius: 0.4 },
  { angle: 168, radius: 0.76 },
  { angle: 232, radius: 0.54 },
  { angle: 298, radius: 0.78 },
  { angle: 338, radius: 0.32 },
];

export default function RadarScope({
  found,
  finished,
}: {
  /** Nombre d'étapes terminées : autant de points allumés. */
  found: number;
  /** L'analyse est terminée : le faisceau s'arrête. */
  finished: boolean;
}) {
  return (
    <motion.div
      aria-hidden="true"
      initial={{ opacity: 0, scale: 0.7 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
      className="relative size-[88px] shrink-0 @5xl:size-[148px]"
    >
      {/* Le fond de l'écran : un disque à peine plus clair que le volet. */}
      <div className="glow-pink absolute inset-0 rounded-full shadow-[0_14px_30px_-12px_rgba(255,63,128,0.6)]" />

      {/* Les cercles de distance et la croix de visée. */}
      <svg viewBox="0 0 100 100" className="absolute inset-0 size-full">
        {[16, 32, 48].map((r, index) => (
          <motion.circle
            key={r}
            cx="50"
            cy="50"
            r={r}
            fill="none"
            stroke="white"
            strokeOpacity={0.45}
            strokeWidth={0.6}
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.25, delay: index * 0.03 }}
          />
        ))}
        <line
          x1="50"
          y1="2"
          x2="50"
          y2="98"
          stroke="white"
          strokeOpacity={0.3}
          strokeWidth={0.5}
        />
        <line
          x1="2"
          y1="50"
          x2="98"
          y2="50"
          stroke="white"
          strokeOpacity={0.3}
          strokeWidth={0.5}
        />
      </svg>

      {/* Le faisceau : une traînée en dégradé conique et sa ligne de tête,
          qui tournent ensemble. La tête est en haut, la traînée la suit. */}
      <AnimatePresence>
        {!finished && (
          <motion.div
            key="faisceau"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.12 }}
            className="absolute inset-0"
          >
            <div className="absolute inset-0 animate-[spin_0.8s_linear_infinite] rounded-full motion-reduce:animate-none">
              <div
                className="absolute inset-0 rounded-full"
                style={{
                  background: `conic-gradient(from 0deg, transparent 0deg, transparent 260deg, ${ACCENT}0d 285deg, ${ACCENT}80 360deg)`,
                }}
              />
              <div
                className="absolute top-0 left-1/2 h-1/2 w-px -translate-x-1/2"
                style={{
                  background: `linear-gradient(to top, ${ACCENT}33, ${ACCENT})`,
                  boxShadow: `0 0 6px ${ACCENT}`,
                }}
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Les points : un par étape terminée. */}
      {BLIPS.slice(0, found).map((blip, index) => {
        const rad = (blip.angle * Math.PI) / 180;
        const x = 50 + Math.sin(rad) * blip.radius * 50;
        const y = 50 - Math.cos(rad) * blip.radius * 50;
        return (
          <span
            key={index}
            className="absolute size-0"
            style={{ left: `${x}%`, top: `${y}%` }}
          >
            <motion.span
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 520, damping: 18 }}
              className="absolute -top-[3px] -left-[3px] size-1.5 rounded-full @5xl:-top-1 @5xl:-left-1 @5xl:size-2"
              style={{ background: ACCENT, boxShadow: `0 0 8px ${ACCENT}` }}
            />
            <motion.span
              initial={{ scale: 0.4, opacity: 0.7 }}
              animate={{ scale: 2.6, opacity: 0 }}
              transition={{ duration: 0.35, ease: 'easeOut' }}
              className="absolute -top-[3px] -left-[3px] size-1.5 rounded-full ring-1 @5xl:-top-1 @5xl:-left-1 @5xl:size-2"
              style={{ ['--tw-ring-color' as string]: ACCENT }}
            />
          </span>
        );
      })}

      {/* Le centre, et l'onde unique de fin de balayage. */}
      <span
        className="absolute top-1/2 left-1/2 size-2 -translate-x-1/2 -translate-y-1/2 rounded-full"
        style={{ background: ACCENT, boxShadow: `0 0 10px ${ACCENT}` }}
      />
      {finished && (
        <motion.span
          initial={{ scale: 0.1, opacity: 0.8 }}
          animate={{ scale: 1.05, opacity: 0 }}
          transition={{ duration: 0.3, ease: 'easeOut' }}
          className="absolute inset-0 rounded-full ring-2"
          style={{ ['--tw-ring-color' as string]: ACCENT }}
        />
      )}
    </motion.div>
  );
}
