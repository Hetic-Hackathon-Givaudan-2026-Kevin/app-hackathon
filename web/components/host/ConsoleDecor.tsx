import {
  ArrowDownRight,
  ArrowUpRight,
  Building2,
  ChevronDown,
  CircleQuestionMark,
  Heart,
  Home,
  LineChart,
  MoreHorizontal,
  RefreshCw,
  Search,
  Settings,
  ShoppingCart,
  Sparkles,
  Users,
} from 'lucide-react';

/**
 * Le décor : une console commerciale, volontairement inerte.
 *
 * Sa **structure** reprend celle de l'org de démonstration — rail d'icônes
 * vertical à gauche, barre de recherche en haut, en-tête de page avec ses
 * sous-onglets, et une barre d'utilitaires en bas. C'est cette disposition
 * qui rend la démonstration juste : GOR s'affiche là où il s'affichera
 * vraiment.
 *
 * Son **habillage**, lui, est le nôtre : palette ardoise, pas de marque. La
 * palette de GOR étant anis, l'œil voit deux produits distincts dès que le
 * volet s'ouvre, ce qui est exactement ce que la démonstration doit faire
 * comprendre.
 */

/** Le nom affiché en haut. À remplacer par ce que tu veux montrer. */
const BRAND = 'Ventes';

const RAIL = [
  { label: 'Accueil', icon: Home },
  { label: 'Contacts', icon: Users },
  { label: 'Comptes', icon: Building2 },
  { label: 'Ventes', icon: LineChart, active: true },
  { label: 'Service', icon: Heart },
  { label: 'Marketing', icon: Search },
  { label: 'Commerce', icon: ShoppingCart },
];

const SUBTABS = ['Tableau de bord', 'Mes comptes', 'Premiers pas'];

const KPIS = [
  { label: 'Projets ouverts', value: '34', delta: '+5', up: true },
  { label: 'Briefs en attente', value: '12', delta: '+3', up: true },
  { label: 'Échantillons sans décision', value: '9', delta: '−2', up: false },
  { label: 'Taux de réponse', value: '61 %', delta: '+4 pts', up: true },
];

const STAGES = [
  { label: 'Qualification', count: 34, share: 100 },
  { label: 'Brief reçu', count: 24, share: 72 },
  { label: 'Développement', count: 16, share: 46 },
  { label: 'Proposition', count: 9, share: 28 },
  { label: 'Référencement', count: 5, share: 15 },
];

const SOURCES = [
  { label: 'Brief entrant', share: 42 },
  { label: 'Relance commerciale', share: 27 },
  { label: 'Veille marché', share: 19 },
  { label: 'Salon professionnel', share: 12 },
];

type Tone = 'neutre' | 'cours' | 'attente';

const ROWS: {
  account: string;
  project: string;
  stage: string;
  tone: Tone;
  owner: string;
  due: string;
}[] = [
  {
    account: 'Alimenta Distribution',
    project: 'Gamme biscuits MDD',
    stage: 'Brief reçu',
    tone: 'attente',
    owner: 'C. Lellouche',
    due: '24 nov.',
  },
  {
    account: 'Maison Nova Drinks',
    project: 'Boissons fonctionnelles',
    stage: 'Qualification',
    tone: 'neutre',
    owner: 'C. Lellouche',
    due: '21 nov.',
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
    stage: 'Proposition',
    tone: 'cours',
    owner: 'C. Lellouche',
    due: '08 nov.',
  },
];

const TONE: Record<Tone, string> = {
  neutre: 'bg-slate-100 text-slate-600',
  cours: 'bg-emerald-50 text-emerald-700',
  attente: 'bg-amber-50 text-amber-700',
};

function Card({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="min-w-0 rounded-lg border border-slate-200 bg-white">
      <header className="flex items-center justify-between gap-2 border-b border-slate-100 px-4 py-2.5">
        <h2 className="truncate text-[13px] font-semibold">{title}</h2>
        <MoreHorizontal size={15} className="shrink-0 text-slate-400" />
      </header>
      {children}
    </section>
  );
}

export default function ConsoleDecor() {
  return (
    <div className="flex min-h-screen bg-slate-100 pb-12 text-[13px] text-slate-900">
      {/* Rail vertical : icônes seules en mobile, libellés dès que la place
          le permet. C'est la disposition de l'org de démonstration. */}
      <nav className="sticky top-0 flex h-dvh w-14 shrink-0 flex-col items-center gap-0.5 border-r border-slate-200 bg-white py-3 sm:w-[76px]">
        {RAIL.map((item) => (
          <span
            key={item.label}
            className={`flex w-full flex-col items-center gap-1 px-1 py-2 ${
              item.active ? 'text-slate-900' : 'text-slate-400'
            }`}
          >
            <span
              className={`grid size-8 place-items-center rounded-lg ${
                item.active ? 'bg-slate-900 text-white' : ''
              }`}
            >
              <item.icon size={17} />
            </span>
            <span className="hidden text-[10px] leading-none sm:block">
              {item.label}
            </span>
          </span>
        ))}
      </nav>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 shrink-0 items-center gap-3 border-b border-slate-200 bg-white px-3 sm:px-5">
          <span className="text-[15px] font-semibold">{BRAND}</span>

          <div className="mx-auto hidden w-full max-w-xl items-center gap-2 rounded-full border border-slate-300 px-3 py-1.5 md:flex">
            <Search size={14} className="shrink-0 text-slate-400" />
            <span className="text-slate-400">Rechercher…</span>
            <span className="ml-auto inline-flex shrink-0 items-center gap-1 rounded-full bg-slate-900 px-2.5 py-0.5 text-[12px] text-white">
              <Sparkles size={11} />
              Interroger
            </span>
          </div>

          <div className="ml-auto flex items-center gap-3 text-slate-400 md:ml-0">
            <Search size={16} className="md:hidden" />
            <CircleQuestionMark size={16} className="hidden sm:block" />
            <Settings size={16} className="hidden sm:block" />
            <span className="grid size-7 shrink-0 place-items-center rounded-full bg-slate-600 text-[11px] font-medium text-white">
              CL
            </span>
          </div>
        </header>

        <div className="shrink-0 border-b border-slate-200 bg-white px-4 pt-3 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <h1 className="text-[20px] leading-tight font-semibold sm:text-[22px]">
              Performance commerciale
            </h1>
            <div className="flex flex-wrap items-center gap-2 text-[12px]">
              <span className="hidden text-slate-500 sm:inline">
                Mis à jour il y a 2 h
              </span>
              <span className="inline-flex items-center gap-1.5 rounded border border-slate-300 px-2.5 py-1 text-slate-700">
                <RefreshCw size={12} />
                Actualiser
              </span>
              <span className="inline-flex items-center gap-1.5 rounded border border-slate-300 px-2.5 py-1 text-slate-700">
                T4 2026
                <ChevronDown size={12} />
              </span>
            </div>
          </div>

          <nav className="-mb-px flex gap-4 overflow-x-auto pt-2">
            {SUBTABS.map((tab, index) => (
              <span
                key={tab}
                className={`shrink-0 border-b-2 pb-2 whitespace-nowrap ${
                  index === 0
                    ? 'border-slate-900 font-semibold text-slate-900'
                    : 'border-transparent text-slate-500'
                }`}
              >
                {tab}
              </span>
            ))}
          </nav>
        </div>

        <div className="flex min-w-0 flex-col gap-3 p-4 sm:p-5">
          <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
            {KPIS.map((kpi) => (
              <div
                key={kpi.label}
                className="rounded-lg border border-slate-200 bg-white px-4 py-3"
              >
                <p className="truncate text-[12px] text-slate-500">
                  {kpi.label}
                </p>
                <div className="mt-1 flex items-baseline gap-2">
                  <p className="text-[24px] leading-none font-semibold tabular-nums">
                    {kpi.value}
                  </p>
                  <span
                    className={`inline-flex items-center gap-0.5 text-[12px] ${
                      kpi.up ? 'text-emerald-600' : 'text-slate-500'
                    }`}
                  >
                    {kpi.up ? (
                      <ArrowUpRight size={12} />
                    ) : (
                      <ArrowDownRight size={12} />
                    )}
                    {kpi.delta}
                  </span>
                </div>
              </div>
            ))}
          </div>

          <div className="grid gap-3 xl:grid-cols-2">
            <Card title="Pipeline par étape">
              <ul className="flex flex-col gap-3 px-4 py-3.5">
                {STAGES.map((stage) => (
                  <li key={stage.label}>
                    <div className="flex items-baseline justify-between text-[12px]">
                      <span className="text-slate-600">{stage.label}</span>
                      <span className="text-slate-500 tabular-nums">
                        {stage.count} · {stage.share} %
                      </span>
                    </div>
                    <div className="mt-1 h-1.5 rounded-full bg-slate-100">
                      <div
                        className="h-1.5 rounded-full bg-slate-400"
                        style={{ width: `${stage.share}%` }}
                      />
                    </div>
                  </li>
                ))}
              </ul>
            </Card>

            <Card title="Origine des opportunités">
              <ul className="flex flex-col gap-2.5 px-4 py-3.5">
                {SOURCES.map((source) => (
                  <li
                    key={source.label}
                    className="flex items-center justify-between gap-3"
                  >
                    <span className="truncate text-slate-600">
                      {source.label}
                    </span>
                    <span className="flex shrink-0 items-center gap-2">
                      <span className="hidden h-1.5 w-24 rounded-full bg-slate-100 sm:block">
                        <span
                          className="block h-1.5 rounded-full bg-slate-400"
                          style={{ width: `${source.share}%` }}
                        />
                      </span>
                      <span className="w-9 text-right text-[12px] text-slate-500 tabular-nums">
                        {source.share} %
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
            </Card>
          </div>

          <Card title="Opportunités récentes">
            <div className="max-w-full overflow-x-auto">
              <table className="w-full min-w-[46rem] border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-left text-[12px] text-slate-500">
                    <th className="px-4 py-2 font-medium">Compte</th>
                    <th className="px-4 py-2 font-medium">Projet</th>
                    <th className="px-4 py-2 font-medium">Étape</th>
                    <th className="px-4 py-2 font-medium">Responsable</th>
                    <th className="px-4 py-2 font-medium">Échéance</th>
                  </tr>
                </thead>
                <tbody>
                  {ROWS.map((row) => (
                    <tr
                      key={row.account}
                      className="border-b border-slate-100 last:border-0"
                    >
                      <td className="px-4 py-2.5 font-medium whitespace-nowrap text-slate-900">
                        {row.account}
                      </td>
                      <td className="px-4 py-2.5 whitespace-nowrap text-slate-600">
                        {row.project}
                      </td>
                      <td className="px-4 py-2.5">
                        <span
                          className={`rounded-full px-2 py-0.5 text-[11px] font-medium whitespace-nowrap ${TONE[row.tone]}`}
                        >
                          {row.stage}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 whitespace-nowrap text-slate-600">
                        {row.owner}
                      </td>
                      <td className="px-4 py-2.5 whitespace-nowrap text-slate-500 tabular-nums">
                        {row.due}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
