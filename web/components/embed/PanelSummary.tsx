'use client';

import { motion, useReducedMotion } from 'motion/react';
import { ArrowRight, Plus, RotateCcw, X } from 'lucide-react';
import {
  goTo,
  openPiste,
  openPreparation,
  replayAnalysis,
  statutOf,
  useGorState,
} from '@/lib/embed-store';
import { ORIGIN_SYSTEM, getPiste, getPistes } from '@/lib/pistes';
import type { Origin } from '@/lib/pistes';
import type { PisteSummary, PortfolioSummary } from '@/lib/embed';

/**
 * L'accueil du volet agrandi : ce que l'analyse vient de produire.
 *
 * Il reprend la direction artistique du tableau de bord de référence — grands
 * chiffres fins, halos en dégradé, étiquettes jaune-vert, micro-graphiques en
 * pointillés — mais chaque élément répond à une question de commercial :
 *
 * - **combien**, et sur quoi : pistes, signaux, comptes, sujets écartés ;
 * - **quand** : la frise des signaux, mois par mois ;
 * - **d'où** : les quatre systèmes sources ;
 * - **est-ce que ça tient** : le halo vert compte les pistes appuyées sur des
 *   faits, l'orange celles qu'il faut confirmer. Pertinence et solidité ne
 *   sont jamais fondues en un seul score ;
 * - **par où commencer** : les pistes les plus pertinentes, et les clients à
 *   appeler en premier.
 *
 * Tous les chiffres sont comptés dans les données. Seuls les pointillés
 * décoratifs des halos ne portent pas d'information.
 */

const ORDER: Origin[] = ['commercial', 'historique', 'technique', 'marche'];

const MOIS = [
  'Janv.',
  'Févr.',
  'Mars',
  'Avr.',
  'Mai',
  'Juin',
  'Juil.',
  'Août',
  'Sept.',
  'Oct.',
  'Nov.',
  'Déc.',
];

/**
 * Les signaux des pistes, comptés par mois sur les huit derniers mois de
 * données. Une colonne par mois, un point par signal : la frise dit si le
 * sujet est récent sans qu'on ait à lire une date.
 */
function frise() {
  const dates = getPistes()
    .flatMap((piste) => piste.evidence.map((item) => item.signal.source_date))
    .filter(Boolean)
    .sort();
  const last = dates.at(-1) ?? '2026-11-01';
  const [year, month] = last.split('-').map(Number);

  const months: { key: string; label: string; count: number }[] = [];
  for (let offset = 7; offset >= 0; offset -= 1) {
    const date = new Date(year, month - 1 - offset, 1);
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
    months.push({ key, label: MOIS[date.getMonth()], count: 0 });
  }
  for (const date of dates) {
    const bucket = months.find((item) => date.startsWith(item.key));
    if (bucket) bucket.count += 1;
  }
  return months;
}

const FRISE = frise();
const FRISE_MAX = Math.max(1, ...FRISE.map((month) => month.count));

const ORBS = [
  'radial-gradient(circle at 38% 32%, #c8f0b4 0%, #5fbf5a 45%, #2e8a3a 100%)',
  'radial-gradient(circle at 38% 32%, #e2efff 0%, #7fb0f5 45%, #3f6fd0 100%)',
  'radial-gradient(circle at 38% 32%, #ffe2c4 0%, #f7a25c 45%, #d9662a 100%)',
];

function Tag({
  children,
  tone = 'lime',
}: {
  children: React.ReactNode;
  tone?: 'lime' | 'grey';
}) {
  return (
    <span
      className={`inline-flex h-5 items-center rounded-full px-2 text-[10.5px] whitespace-nowrap ${
        tone === 'lime'
          ? 'bg-lime font-medium text-[#172033]'
          : 'bg-black/5 text-[#667085]'
      }`}
    >
      {children}
    </span>
  );
}

/** Une colonne de points blancs, pour le bas des halos. Purement décoratif. */
function Dots({ columns, seed }: { columns: number; seed: number }) {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 bottom-4 flex items-end justify-center gap-[4px]"
    >
      {Array.from({ length: columns }, (_, column) => {
        const height = 2 + ((column * seed) % 6);
        return (
          <span key={column} className="flex flex-col-reverse gap-[3px]">
            {Array.from({ length: 7 }, (_, row) => (
              <i
                key={row}
                className={`size-[3px] rounded-full ${
                  row < height ? 'bg-white/85' : 'bg-white/25'
                }`}
              />
            ))}
          </span>
        );
      })}
    </div>
  );
}

export default function PanelSummary({
  summary,
  summaries,
}: {
  summary: PortfolioSummary;
  summaries: PisteSummary[];
}) {
  const reduced = useReducedMotion();
  const state = useGorState();
  const max = Math.max(1, ...ORDER.map((origin) => summary.origins[origin]));

  const solides = summaries.filter((piste) => piste.solidity === 'solide');
  const aConfirmer = summaries.length - solides.length;
  const nonConsultees = summaries.filter(
    (piste) => statutOf(state, piste.id) === 'nouveau',
  ).length;

  const top = summaries
    .filter((piste) => piste.pertinence === 'elevee')
    .slice(0, 3);
  const premiere = top[0] ? getPiste(top[0].id) : null;
  const ordre = { elevee: 0, moyenne: 1, faible: 2 };
  const clients = (premiere?.clients ?? [])
    .slice()
    .sort((a, b) => ordre[a.pertinence] - ordre[b.pertinence])
    .slice(0, 3);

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
      {/* ---------- En-tête, chiffres, frise | sources | relance ---------- */}
      <div className="grid gap-3 @2xl/accueil:grid-cols-[1fr_190px_150px]">
        <motion.div {...appear(0)} className="min-w-0 pt-1">
          <h2 className="text-[34px] leading-none font-light tracking-[-0.04em] @3xl/accueil:text-[40px]">
            Votre portefeuille
          </h2>

          <dl className="mt-5 grid grid-cols-4 gap-2">
            {[
              { value: summary.pistes, label: 'Pistes', lime: true },
              { value: summary.signaux, label: 'Signaux' },
              { value: summary.comptes, label: 'Comptes' },
              { value: summary.declassees, label: 'Écartés' },
            ].map((stat) => (
              <div key={stat.label} className="flex items-start gap-1.5">
                <dd className="text-[34px] leading-[0.9] font-extralight tracking-[-0.04em] tabular-nums">
                  {stat.value}
                </dd>
                <dt className="-mt-0.5">
                  <Tag tone={stat.lime ? 'lime' : 'grey'}>{stat.label}</Tag>
                </dt>
              </div>
            ))}
          </dl>

          <div className="relative mt-6 flex h-[60px] items-end gap-1 rounded-full bg-white/55 px-6 pb-2">
            {FRISE.map((month, index) => (
              <div
                key={month.key}
                className="flex flex-1 flex-col items-center gap-1"
                title={`${month.count} signal${month.count > 1 ? 'aux' : ''} en ${month.label.toLowerCase()}`}
              >
                <span className="flex h-7 flex-col-reverse items-center gap-[3px]">
                  {Array.from({ length: 6 }, (_, row) => {
                    const on = row < Math.ceil((month.count / FRISE_MAX) * 6);
                    const recent = index >= FRISE.length - 2;
                    return (
                      <i
                        key={row}
                        className={`rounded-full ${
                          on
                            ? `size-[5px] ${recent ? 'bg-[#ff7417]' : 'bg-[#4fb24c]'}`
                            : 'size-[3px] bg-black/15'
                        }`}
                      />
                    );
                  })}
                </span>
                <span className="text-[9.5px] text-[#667085]">
                  {month.label}
                </span>
              </div>
            ))}
            {nonConsultees > 0 && (
              <span className="absolute -top-3.5 right-5 rounded-full bg-white px-3.5 py-1.5 text-[11.5px] font-medium whitespace-nowrap shadow-[0_8px_24px_rgba(0,0,0,0.08)]">
                ↗ {nonConsultees} piste{nonConsultees > 1 ? 's' : ''} à
                consulter
              </span>
            )}
          </div>
        </motion.div>

        <motion.div
          {...appear(1)}
          className="flex flex-col rounded-[26px] bg-white/75 p-4"
        >
          <div className="flex items-start justify-between text-[12px] leading-snug">
            D’où viennent
            <br />
            les signaux
            <span className="grid size-6 place-items-center rounded-full bg-white shadow-[0_0_0_1px_rgba(0,0,0,0.06)]">
              <Plus size={12} />
            </span>
          </div>
          <ul className="mt-auto flex flex-col gap-2 pt-4">
            {ORDER.map((origin) => (
              <li key={origin} className="text-[11px]">
                <div className="flex justify-between">
                  {ORIGIN_SYSTEM[origin]}
                  <span className="text-[#667085] tabular-nums">
                    {summary.origins[origin]}
                  </span>
                </div>
                <motion.div
                  aria-hidden="true"
                  className="mt-1 h-[3px] bg-[length:6px_3px] bg-repeat-x opacity-80"
                  style={{
                    backgroundImage:
                      'radial-gradient(circle, #172033 1.1px, transparent 1.4px)',
                  }}
                  initial={reduced ? false : { width: 0 }}
                  animate={{
                    width: `${Math.max(6, (summary.origins[origin] / max) * 100)}%`,
                  }}
                  transition={{ duration: 0.6, delay: 0.3, ease: 'easeOut' }}
                />
              </li>
            ))}
          </ul>
        </motion.div>

        <motion.button
          {...appear(2)}
          type="button"
          onClick={replayAnalysis}
          className="glow-pink glow-grain relative min-h-[150px] rounded-[26px] p-4 text-left text-white transition-[filter] hover:brightness-105"
        >
          <span className="flex items-start justify-between text-[12px] leading-snug">
            Relancer
            <br />
            l’analyse
            <span className="grid size-6 place-items-center rounded-full bg-white/35">
              <RotateCcw size={12} />
            </span>
          </span>
          <span
            aria-hidden="true"
            className="absolute right-2 bottom-2 size-[84px] rounded-full"
            style={{
              background:
                'radial-gradient(circle, #fff 0 5px, #ff3f80 5.5px 9px, #fff 9.5px 12px, transparent 12.5px), radial-gradient(circle, transparent 24px, rgb(255 255 255 / 0.55) 24.5px 25.5px, transparent 26px), radial-gradient(circle, transparent 38px, rgb(255 255 255 / 0.35) 38.5px 39.5px, transparent 40px)',
            }}
          >
            <span
              className="absolute inset-1.5 animate-[spin_1.1s_linear_infinite] rounded-full motion-reduce:animate-none"
              style={{
                background:
                  'conic-gradient(from 0deg, transparent 0 270deg, rgb(255 255 255 / 0.55) 360deg)',
              }}
            />
          </span>
        </motion.button>
      </div>

      {/* ---------- Les deux halos | ce qui reste à consulter ---------- */}
      <div className="grid gap-3 @2xl/accueil:grid-cols-[1fr_1fr_0.9fr]">
        <motion.button
          {...appear(3)}
          type="button"
          onClick={() => solides[0] && openPiste(solides[0].id)}
          className="glow-green glow-grain flex min-h-[220px] flex-col items-center rounded-[28px] px-5 pt-5 pb-14 text-center text-white"
        >
          <span className="text-[12.5px] opacity-90">
            Appuyées sur des faits
          </span>
          <span className="mt-4 text-[68px] leading-[0.9] font-extralight tracking-[-0.05em]">
            {solides.length}
          </span>
          <span className="mt-2 text-[12px] opacity-90">
            piste{solides.length > 1 ? 's' : ''} dont vous pouvez parler
          </span>
          <span className="mt-0.5 line-clamp-1 text-[11px] opacity-75">
            {solides.map((piste) => piste.title).join(' · ')}
          </span>
          <Dots columns={20} seed={5} />
        </motion.button>

        <motion.div
          {...appear(4)}
          className="glow-orange glow-grain flex min-h-[220px] flex-col items-center rounded-[28px] px-5 pt-5 pb-14 text-center text-white"
        >
          <span className="text-[12.5px] opacity-90">
            À confirmer avant d’appeler
          </span>
          <span className="mt-4 text-[68px] leading-[0.9] font-extralight tracking-[-0.05em]">
            {aConfirmer}
          </span>
          <span className="mt-2 text-[12px] opacity-90">
            piste{aConfirmer > 1 ? 's' : ''} en partie déduite
            {aConfirmer > 1 ? 's' : ''}
          </span>
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-6 bottom-4 h-6 bg-[length:7px_12px] bg-bottom bg-repeat-x"
            style={{
              backgroundImage:
                'linear-gradient(90deg, rgb(255 255 255 / 0.55) 1px, transparent 1px)',
            }}
          >
            <span
              className="absolute bottom-0 h-6 w-0.5 rounded bg-white"
              style={{
                left: `${(aConfirmer / Math.max(1, summaries.length)) * 100}%`,
              }}
            />
          </span>
        </motion.div>

        <motion.div
          {...appear(5)}
          className="flex min-h-[220px] flex-col rounded-[28px] bg-white/75 p-5"
        >
          <div className="flex items-start justify-between text-[13px]">
            À consulter
            <button
              type="button"
              onClick={() => goTo('explorer')}
              aria-label="Voir les pistes"
              className="grid size-7 place-items-center rounded-full bg-white shadow-[0_0_0_1px_rgba(0,0,0,0.06)]"
            >
              <X size={12} className="rotate-45" />
            </button>
          </div>
          <div className="mt-6 flex items-start gap-1.5">
            <span className="text-[44px] leading-[0.9] font-extralight tracking-[-0.04em] tabular-nums">
              {nonConsultees}
            </span>
            <span className="text-[10.5px] leading-tight text-[#667085]">
              sur {summaries.length}
              <br />
              pistes
            </span>
          </div>
          <div className="mt-4 flex gap-1" aria-hidden="true">
            {summaries.map((piste) => (
              <i
                key={piste.id}
                className={`size-[7px] rounded-full ${
                  statutOf(state, piste.id) === 'nouveau'
                    ? 'bg-lime shadow-[0_0_0_2px_rgba(230,240,60,0.3)]'
                    : 'bg-black/15'
                }`}
              />
            ))}
          </div>
          <p className="mt-auto text-[11px] leading-relaxed text-[#667085]">
            Ouvrir une piste la passe en « consultée ».
          </p>
        </motion.div>
      </div>

      {/* ---------- Les plus pertinentes ---------- */}
      <motion.section {...appear(6)}>
        <div className="flex items-end justify-between px-1">
          <h3 className="text-[19px] font-normal tracking-[-0.03em]">
            Les plus pertinentes
          </h3>
          <button
            type="button"
            onClick={() => goTo('explorer')}
            className="rounded-full bg-white px-3.5 py-1.5 text-[12px] font-medium shadow-[0_0_0_1px_rgba(0,0,0,0.07)]"
          >
            Voir tout
          </button>
        </div>
        <ul className="mt-3 grid gap-3 @xl/accueil:grid-cols-3">
          {top.map((piste, index) => (
            <li key={piste.id}>
              <button
                type="button"
                onClick={() => openPiste(piste.id)}
                className="group flex h-[150px] w-full flex-col rounded-[24px] bg-white/75 p-4 text-left transition-colors hover:bg-white"
              >
                <span className="flex items-center justify-between gap-2 text-[10.5px] text-[#667085]">
                  <span className="truncate">{piste.sectors[0]}</span>
                  {piste.solidity === 'solide' ? (
                    <Tag>Faits</Tag>
                  ) : (
                    <Tag tone="grey">À confirmer</Tag>
                  )}
                </span>
                <span className="mt-3 flex items-baseline gap-1.5">
                  <span className="text-[34px] leading-[0.9] font-extralight tracking-[-0.04em] tabular-nums">
                    {piste.clients}
                  </span>
                  <span className="text-[11px]">
                    client{piste.clients > 1 ? 's' : ''}
                  </span>
                </span>
                <span className="mt-1.5 truncate text-[13px] font-medium">
                  {piste.title}
                </span>
                <span
                  aria-hidden="true"
                  className="mt-auto flex h-4 items-end gap-[3px]"
                >
                  {Array.from({ length: 22 }, (_, bar) => (
                    <i
                      key={bar}
                      className={`w-[2px] rounded-[1px] ${
                        bar === 8 + index * 4 ? 'bg-[#172033]' : 'bg-black/15'
                      }`}
                      style={{
                        height:
                          bar === 8 + index * 4
                            ? '16px'
                            : `${5 + ((bar * 11) % 8)}px`,
                      }}
                    />
                  ))}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </motion.section>

      {/* ---------- Clients à appeler en premier ---------- */}
      {premiere && clients.length > 0 && (
        <motion.section {...appear(7)} className="pb-2">
          <div className="flex items-end justify-between px-1">
            <div>
              <h3 className="text-[19px] font-normal tracking-[-0.03em]">
                Clients à appeler en premier
              </h3>
              <p className="mt-0.5 text-[11.5px] text-[#667085]">
                Sur la piste « {premiere.title} »
              </p>
            </div>
            <button
              type="button"
              onClick={() => openPiste(premiere.id)}
              className="inline-flex items-center gap-1 rounded-full bg-white px-3.5 py-1.5 text-[12px] font-medium shadow-[0_0_0_1px_rgba(0,0,0,0.07)]"
            >
              Voir la piste
              <ArrowRight size={12} />
            </button>
          </div>
          <ul className="mt-3 grid gap-3 @xl/accueil:grid-cols-3">
            {clients.map((client, index) => (
              <li key={client.opportunityId}>
                <button
                  type="button"
                  onClick={() =>
                    client.hasPreparation
                      ? openPreparation(client.opportunityId)
                      : openPiste(premiere.id)
                  }
                  className="flex h-[160px] w-full flex-col items-center rounded-[24px] bg-white/75 p-3 text-center transition-colors hover:bg-white"
                >
                  <span className="self-start">
                    {client.pertinence === 'elevee' ? (
                      <Tag>Pertinence élevée</Tag>
                    ) : (
                      <Tag tone="grey">
                        Pertinence{' '}
                        {client.pertinence === 'moyenne' ? 'moyenne' : 'faible'}
                      </Tag>
                    )}
                  </span>
                  <span
                    aria-hidden="true"
                    className="relative mt-2 size-12 rounded-full shadow-[0_12px_18px_-8px_rgba(0,0,0,0.35)]"
                    style={{ background: ORBS[index % ORBS.length] }}
                  >
                    <span className="absolute top-2 left-3 h-2 w-3.5 rounded-full bg-white/70 blur-[2px]" />
                  </span>
                  <span className="mt-2.5 text-[10px] text-[#667085]">
                    {client.sector}
                  </span>
                  <span className="mt-0.5 text-[15px] tracking-[-0.02em]">
                    {client.name}
                  </span>
                  <span className="mt-0.5 inline-flex items-center gap-1 text-[10px] text-[#667085]">
                    {client.hasPreparation
                      ? 'Préparation prête'
                      : client.thin
                        ? 'Informations insuffisantes'
                        : 'Pas encore de préparation'}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </motion.section>
      )}
    </div>
  );
}
