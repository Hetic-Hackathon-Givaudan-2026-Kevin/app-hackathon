import type { Metadata } from 'next';
import EmbedChrome from '@/components/embed/EmbedChrome';
import {
  analysisCounts,
  pisteSummaries,
  preparationsByPiste,
  railItems,
} from '@/lib/embed';

export const metadata: Metadata = {
  title: 'GOR — volet',
  description:
    'Les pistes détectées sur votre portefeuille, et pourquoi elles le sont.',
};

/**
 * Le volet composé une fois, côté serveur, puis confié à sa charpente.
 *
 * Les statuts des pistes vivent dans le navigateur — ce sont des décisions
 * du commercial, pas des données du dépôt — mais tout ce qu'ils décorent est
 * construit ici : un seul passage sur les fichiers, et les composants
 * clients n'ont plus qu'à afficher.
 */
export default function EmbedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <EmbedChrome
      counts={analysisCounts()}
      data={{
        summaries: pisteSummaries(),
        preparations: railItems(),
        byPiste: preparationsByPiste(),
      }}
    >
      {children}
    </EmbedChrome>
  );
}
