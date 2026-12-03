'use client';

import { useEffect, useRef, useState } from 'react';
import {
  ArrowUpRight,
  Bell,
  Briefcase,
  CalendarDays,
  ChevronDown,
  CircleHelp,
  Cloud,
  Grip,
  Home,
  MoreHorizontal,
  Plus,
  Radar,
  RefreshCw,
  Search,
  Settings,
  Star,
  Target,
} from 'lucide-react';

/**
 * Le décor : une console commerciale, volontairement inerte.
 *
 * Sa **structure** reprend celle d'une org Lightning : en-tête global avec
 * recherche, favoris, aide, configuration et **cloche de notifications** ;
 * barre de navigation avec le lanceur d'applications, le nom de l'application
 * et ses onglets ; en-tête de page à pictogramme coloré ; cartes ; barre
 * d'utilitaires en bas. C'est cette disposition qui rend la démonstration
 * juste : GOR s'affiche là où il s'affichera vraiment.
 *
 * Son **habillage**, lui, n'emprunte aucune marque : logo nuage générique,
 * pas de nom de produit. Les comptes et les chiffres sont fictifs, et aucun
 * montant n'est affiché.
 *
 * Seule la cloche est vivante : elle porte une notification par piste GOR
 * nouvelle, et un clic ouvre le volet sur la piste.
 */

export interface Notification {
  id: string;
  title: string;
  clients: number;
}

const TABS = [
  'Accueil',
  'Opportunités',
  'Comptes',
  'Contacts',
  'Prospects',
  'Rapports',
  'Tableaux de bord',
];

const KPIS = [
  {
    label: 'Projets ouverts',
    value: '34',
    delta: '+5 ce mois',
    tile: 'bg-[#ff9a3c]',
    icon: Briefcase,
  },
  {
    label: 'Briefs en attente',
    value: '12',
    delta: '+3 cette semaine',
    tile: 'bg-[#7b5cf0]',
    icon: Target,
  },
  {
    label: 'Échantillons sans décision',
    value: '9',
    delta: '−2 cette semaine',
    tile: 'bg-[#06a59a]',
    icon: RefreshCw,
  },
  {
    label: 'Taux de réponse aux briefs',
    value: '61 %',
    delta: '+4 pts',
    tile: 'bg-[#0176d3]',
    icon: ArrowUpRight,
  },
];

const STAGES = [
  { label: 'Qualification', count: 34, share: 100, color: '#0b5cab' },
  { label: 'Brief reçu', count: 24, share: 72, color: '#0176d3' },
  { label: 'Développement', count: 16, share: 46, color: '#1b96ff' },
  { label: 'Proposition', count: 9, share: 28, color: '#57a3fd' },
  { label: 'Référencement', count: 5, share: 15, color: '#06a59a' },
];

type Tone = 'neutre' | 'cours' | 'attente' | 'gagne';

const ROWS: {
  account: string;
  project: string;
  stage: string;
  tone: Tone;
  owner: string;
  due: string;
}[] = [
  {
    account: 'Maison Nova Drinks',
    project: 'Extension de la gamme de thés glacés',
    stage: 'Qualification',
    tone: 'neutre',
    owner: 'C. Lellouche',
    due: '17 nov.',
  },
  {
    account: 'Alimenta Distribution',
    project: 'Gamme biscuits MDD',
    stage: 'Brief reçu',
    tone: 'attente',
    owner: 'C. Lellouche',
    due: '24 nov.',
  },
  {
    account: 'Nordic Food Industries',
    project: 'Alternative végétale',
    stage: 'Qualification',
    tone: 'neutre',
    owner: 'T. Leroy',
    due: '18 nov.',
  },
  {
    account: 'Sunvale Brands',
    project: 'Réduction du sucre',
    stage: 'Développement',
    tone: 'cours',
    owner: 'I. Adesanya',
    due: '12 nov.',
  },
  {
    account: 'Laiterie Valcombe',
    project: 'Texture d’un dessert',
    stage: 'Référencement',
    tone: 'gagne',
    owner: 'C. Lellouche',
    due: '08 nov.',
  },
];

const TONE: Record<Tone, string> = {
  neutre: 'bg-[#e5f1fd] text-[#0b5cab]',
  cours: 'bg-[#efeafd] text-[#5b3cc4]',
  attente: 'bg-[#fff1e5] text-[#b4570b]',
  gagne: 'bg-[#e3f6f1] text-[#0d7a5f]',
};

const EVENTS = [
  {
    day: '17',
    month: 'nov.',
    title: 'Rendez-vous · Maison Nova Drinks',
    detail: '10:00 · Extension de la gamme de thés glacés',
  },
  {
    day: '19',
    month: 'nov.',
    title: 'Suivi projet · Alpinor Nutrition',
    detail: '14:30 · Barres protéinées, nouveaux goûts',
  },
  {
    day: '24',
    month: 'nov.',
    title: 'Revue de brief · Alimenta Distribution',
    detail: '09:00 · Gamme biscuits MDD',
  },
];

const TASKS = [
  { label: 'Envoyer l’échantillon yuzu à Sakura Leaf Drinks', done: true },
  { label: 'Mettre à jour le projet thés glacés dans Pegasus', done: false },
  { label: 'Relancer Nordic Food sur le cahier des charges', done: false },
];

function Card({
  title,
  icon: Icon,
  tile,
  children,
}: {
  title: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
  tile: string;
  children: React.ReactNode;
}) {
  return (
    <section className="min-w-0 overflow-hidden rounded-xl border border-[#e5e5e5] bg-white shadow-[0_2px_2px_rgba(0,0,0,0.04)]">
      <header className="flex items-center gap-2.5 px-4 pt-3 pb-2">
        <span
          className={`grid size-6 shrink-0 place-items-center rounded-md text-white ${tile}`}
        >
          <Icon size={13} />
        </span>
        <h2 className="truncate text-[14px] font-semibold">{title}</h2>
        <MoreHorizontal size={15} className="ml-auto shrink-0 text-[#706e6b]" />
      </header>
      {children}
    </section>
  );
}

/** La cloche, avec une notification par piste nouvelle. */
function Cloche({
  notifications,
  onOpenPiste,
}: {
  notifications: Notification[];
  onOpenPiste: (id: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (event: MouseEvent) => {
      if (!ref.current?.contains(event.target as Node)) setOpen(false);
    };
    window.addEventListener('mousedown', onDown);
    return () => window.removeEventListener('mousedown', onDown);
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-label={`Notifications : ${notifications.length}`}
        className="relative grid size-8 place-items-center rounded-md text-[#706e6b] transition-colors hover:bg-[#f3f3f3] hover:text-[#181818]"
      >
        <Bell size={17} />
        {notifications.length > 0 && (
          <span className="absolute -top-0.5 -right-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-[#ea001e] px-1 text-[10px] leading-none font-semibold text-white tabular-nums">
            {notifications.length}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute top-10 right-0 z-30 w-[340px] overflow-hidden rounded-xl border border-[#e5e5e5] bg-white shadow-[0_12px_32px_rgba(0,0,0,0.16)]">
          <p className="border-b border-[#f0f0f0] px-4 py-2.5 text-[14px] font-semibold">
            Notifications
          </p>
          {notifications.length === 0 ? (
            <p className="px-4 py-6 text-center text-[#706e6b]">
              Aucune nouvelle notification.
            </p>
          ) : (
            <ul className="max-h-[320px] overflow-y-auto">
              {notifications.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => {
                      setOpen(false);
                      onOpenPiste(item.id);
                    }}
                    className="flex w-full items-start gap-3 border-b border-[#f3f3f3] px-4 py-3 text-left transition-colors hover:bg-[#f8f6ff]"
                  >
                    <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-gradient-to-br from-[#7b5cf0] to-[#ff3f80] text-white">
                      <Radar size={15} />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-[13px] font-medium">
                        Nouvelle piste : {item.title}
                      </span>
                      <span className="mt-0.5 block text-[12px] text-[#706e6b]">
                        Givaudan Opportunity Radar · {item.clients} client
                        {item.clients > 1 ? 's' : ''} concerné
                        {item.clients > 1 ? 's' : ''}
                      </span>
                    </span>
                    <i className="mt-1.5 ml-auto size-2 shrink-0 rounded-full bg-[#0176d3]" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

export default function ConsoleDecor({
  notifications,
  onOpenPiste,
}: {
  notifications: Notification[];
  onOpenPiste: (id: string) => void;
}) {
  return (
    <div className="flex min-h-screen flex-col bg-[#f3f3f3] pb-12 text-[13px] text-[#181818]">
      {/* En-tête global */}
      <header className="sticky top-0 z-20 flex h-12 shrink-0 items-center gap-3 border-b border-[#e5e5e5] bg-white px-3 sm:px-4">
        <span className="grid h-8 w-11 place-items-center rounded-md bg-gradient-to-br from-[#1b96ff] to-[#0b5cab] text-white">
          <Cloud size={20} fill="currentColor" />
        </span>

        <div className="mx-auto hidden w-full max-w-xl items-center gap-2 rounded-md border border-[#c9c9c9] bg-white px-3 py-1.5 md:flex">
          <Search size={14} className="shrink-0 text-[#706e6b]" />
          <span className="text-[#706e6b]">Rechercher…</span>
        </div>

        <div className="ml-auto flex items-center gap-0.5 text-[#706e6b] md:ml-0">
          <span className="hidden size-8 place-items-center sm:grid">
            <Star size={17} />
          </span>
          <span className="hidden size-8 place-items-center sm:grid">
            <Plus size={17} />
          </span>
          <span className="hidden size-8 place-items-center sm:grid">
            <CircleHelp size={17} />
          </span>
          <span className="hidden size-8 place-items-center sm:grid">
            <Settings size={17} />
          </span>
          <Cloche notifications={notifications} onOpenPiste={onOpenPiste} />
          <span className="ml-1.5 grid size-8 shrink-0 place-items-center rounded-full bg-gradient-to-br from-[#06a59a] to-[#0b5cab] text-[11px] font-semibold text-white">
            CL
          </span>
        </div>
      </header>

      {/* Barre de navigation de l'application */}
      <nav className="flex h-10 shrink-0 items-stretch border-b border-[#e5e5e5] bg-white px-2 shadow-[0_2px_3px_rgba(0,0,0,0.05)]">
        <span className="grid w-9 place-items-center text-[#706e6b]">
          <Grip size={18} />
        </span>
        <span className="flex items-center pr-4 pl-1 text-[16px] font-semibold">
          Ventes
        </span>
        <div className="flex min-w-0 items-stretch overflow-x-auto">
          {TABS.map((tab, index) => (
            <span
              key={tab}
              className={`flex shrink-0 items-center gap-1 border-b-[3px] px-3 whitespace-nowrap ${
                index === 0
                  ? 'border-[#0176d3] bg-[#f3f9ff] font-medium'
                  : 'border-transparent text-[#444]'
              }`}
            >
              {tab}
              {index > 0 && (
                <ChevronDown size={12} className="text-[#706e6b]" />
              )}
            </span>
          ))}
        </div>
      </nav>

      {/* Le fond bleuté des pages Lightning */}
      <div className="relative flex min-w-0 flex-1 flex-col">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-48 bg-gradient-to-b from-[#cfe6ff] via-[#e8f2fd] to-transparent" />

        <div className="relative flex min-w-0 flex-col gap-3 p-3 sm:p-4">
          {/* En-tête de page */}
          <div className="flex flex-wrap items-center gap-3 rounded-xl border border-[#e5e5e5] bg-white px-4 py-3 shadow-[0_2px_2px_rgba(0,0,0,0.04)]">
            <span className="grid size-9 place-items-center rounded-lg bg-[#3ba755] text-white">
              <Home size={18} />
            </span>
            <div className="min-w-0">
              <p className="text-[12px] text-[#706e6b]">Accueil</p>
              <h1 className="text-[18px] leading-tight font-semibold">
                Bonjour Chloé, voici votre semaine
              </h1>
            </div>
            <div className="ml-auto flex flex-wrap items-center gap-2 text-[13px]">
              <span className="hidden text-[#706e6b] sm:inline">
                Mis à jour il y a 2 h
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-md border border-[#c9c9c9] bg-white px-3 py-1 text-[#0176d3]">
                <RefreshCw size={12} />
                Actualiser
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-md bg-[#0176d3] px-3 py-1 font-medium text-white">
                Nouvelle opportunité
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
            {KPIS.map((kpi) => (
              <div
                key={kpi.label}
                className="flex items-start gap-3 rounded-xl border border-[#e5e5e5] bg-white px-4 py-3 shadow-[0_2px_2px_rgba(0,0,0,0.04)]"
              >
                <span
                  className={`grid size-8 shrink-0 place-items-center rounded-lg text-white ${kpi.tile}`}
                >
                  <kpi.icon size={15} />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-[12px] text-[#706e6b]">
                    {kpi.label}
                  </p>
                  <p className="mt-0.5 text-[22px] leading-none font-semibold tabular-nums">
                    {kpi.value}
                  </p>
                  <p className="mt-1 truncate text-[11px] text-[#2e844a]">
                    {kpi.delta}
                  </p>
                </div>
              </div>
            ))}
          </div>

          <div className="grid gap-3 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
            <div className="flex min-w-0 flex-col gap-3">
              <Card
                title="Opportunités récentes"
                icon={Briefcase}
                tile="bg-[#ff9a3c]"
              >
                <div className="max-w-full overflow-x-auto">
                  <table className="w-full min-w-[44rem] border-collapse">
                    <thead>
                      <tr className="border-y border-[#e5e5e5] bg-[#f3f3f3] text-left text-[12px] text-[#444]">
                        <th className="px-4 py-1.5 font-medium">Compte</th>
                        <th className="px-4 py-1.5 font-medium">Opportunité</th>
                        <th className="px-4 py-1.5 font-medium">Étape</th>
                        <th className="px-4 py-1.5 font-medium">
                          Propriétaire
                        </th>
                        <th className="px-4 py-1.5 font-medium">Échéance</th>
                      </tr>
                    </thead>
                    <tbody>
                      {ROWS.map((row) => (
                        <tr
                          key={row.account}
                          className="border-b border-[#f0f0f0] last:border-0 hover:bg-[#f3f9ff]"
                        >
                          <td className="px-4 py-2 whitespace-nowrap text-[#0176d3]">
                            {row.account}
                          </td>
                          <td className="px-4 py-2 whitespace-nowrap text-[#0176d3]">
                            {row.project}
                          </td>
                          <td className="px-4 py-2">
                            <span
                              className={`rounded-full px-2 py-0.5 text-[11px] font-medium whitespace-nowrap ${TONE[row.tone]}`}
                            >
                              {row.stage}
                            </span>
                          </td>
                          <td className="px-4 py-2 whitespace-nowrap text-[#444]">
                            {row.owner}
                          </td>
                          <td className="px-4 py-2 whitespace-nowrap text-[#444] tabular-nums">
                            {row.due}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <p className="border-t border-[#f0f0f0] py-2 text-center text-[#0176d3]">
                  Afficher tout
                </p>
              </Card>

              <Card
                title="Pipeline par étape"
                icon={Target}
                tile="bg-[#0176d3]"
              >
                <ul className="flex flex-col gap-3 px-4 pt-1 pb-4">
                  {STAGES.map((stage) => (
                    <li
                      key={stage.label}
                      className="grid grid-cols-[110px_1fr_64px] items-center gap-3"
                    >
                      <span className="truncate text-[12px] text-[#444]">
                        {stage.label}
                      </span>
                      <span className="h-3 rounded-full bg-[#f3f3f3]">
                        <span
                          className="block h-3 rounded-full"
                          style={{
                            width: `${stage.share}%`,
                            background: stage.color,
                          }}
                        />
                      </span>
                      <span className="text-right text-[12px] text-[#706e6b] tabular-nums">
                        {stage.count} · {stage.share} %
                      </span>
                    </li>
                  ))}
                </ul>
              </Card>
            </div>

            <div className="flex min-w-0 flex-col gap-3">
              <Card
                title="Événements à venir"
                icon={CalendarDays}
                tile="bg-[#cb65ff]"
              >
                <ul className="flex flex-col px-4 pb-3">
                  {EVENTS.map((event) => (
                    <li
                      key={event.title}
                      className="flex gap-3 border-b border-[#f3f3f3] py-2.5 last:border-0"
                    >
                      <span className="grid w-11 shrink-0 place-items-center rounded-lg bg-[#f3f9ff] py-1 text-center leading-tight">
                        <span className="text-[16px] font-semibold text-[#0b5cab]">
                          {event.day}
                        </span>
                        <span className="text-[10px] text-[#706e6b]">
                          {event.month}
                        </span>
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate font-medium text-[#0176d3]">
                          {event.title}
                        </span>
                        <span className="block truncate text-[12px] text-[#706e6b]">
                          {event.detail}
                        </span>
                      </span>
                    </li>
                  ))}
                </ul>
              </Card>

              <Card title="Mes tâches" icon={RefreshCw} tile="bg-[#06a59a]">
                <ul className="flex flex-col gap-2 px-4 pb-4">
                  {TASKS.map((task) => (
                    <li key={task.label} className="flex items-start gap-2.5">
                      <span
                        className={`mt-0.5 grid size-4 shrink-0 place-items-center rounded border ${
                          task.done
                            ? 'border-[#0176d3] bg-[#0176d3] text-[10px] text-white'
                            : 'border-[#c9c9c9]'
                        }`}
                      >
                        {task.done ? '✓' : ''}
                      </span>
                      <span
                        className={
                          task.done ? 'text-[#706e6b] line-through' : ''
                        }
                      >
                        {task.label}
                      </span>
                    </li>
                  ))}
                </ul>
              </Card>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
