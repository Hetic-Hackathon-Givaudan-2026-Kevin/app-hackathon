import type { Metadata } from 'next';
import localFont from 'next/font/local';
import './globals.css';

/**
 * La police, servie par nous.
 *
 * Elle venait de Google Fonts, ce qui mettait une requête réseau sur le
 * chemin critique de **la construction** : `next build` va chercher la
 * définition chez Google, et un réseau d'entreprise ou d'école qui la bloque
 * fait échouer l'image Docker et l'intégration continue, avec un message qui
 * ne ressemble pas à un problème de réseau.
 *
 * Le fichier variable est donc versionné à côté. La construction ne sort plus
 * du dépôt, et le navigateur du commercial ne va plus rien chercher chez un
 * tiers — ce qui, accessoirement, est un souci de moins à expliquer sur le
 * volet RGPD.
 *
 * Un seul sous-ensemble, `latin` : c'est ce que l'interface écrit. Déclarer
 * aussi `latin-ext` sans plage Unicode le ferait masquer le premier, et tout
 * le texte tomberait sur la police de repli. Les rares glyphes hors plage —
 * le « œ » de nos commentaires — n'apparaissent jamais à l'écran.
 *
 * Inter Tight est sous licence SIL Open Font 1.1 ; le texte est dans
 * `app/fonts/LICENSE-inter-tight.txt`.
 */
const inter = localFont({
  src: './fonts/inter-tight-latin-wght-normal.woff2',
  weight: '100 900',
  style: 'normal',
  variable: '--font-inter',
  display: 'swap',
  fallback: ['system-ui', 'sans-serif'],
});

export const metadata: Metadata = {
  title: 'Givaudan Opportunity Radar',
  description:
    'Copilote commercial : comprendre ses clients, anticiper leurs besoins, préparer ses rendez-vous.',
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="fr" className={`${inter.className} h-full antialiased`}>
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
