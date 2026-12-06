import type { Metadata } from 'next';
import ConsoleShell from '@/components/host/ConsoleShell';

export const metadata: Metadata = {
  title: 'GOR dans un CRM — environnement simulé',
  description:
    'Où GOR s’affiche dans une console commerciale : une barre d’utilitaires, un volet qui s’ouvre sans quitter la page.',
};

/**
 * La page d'accueil **est** l'intégration.
 *
 * C'est le propos du projet : GOR n'est pas une treizième plateforme, c'est
 * un volet dans l'outil que le commercial a déjà ouvert. Une page d'accueil
 * qui ferait choisir un profil avant d'arriver au produit contredirait
 * exactement ça — on arrive donc directement dans la console, avec le volet
 * à portée de clic.
 *
 * Le décor est inerte ; le volet, lui, charge l'application réelle.
 */
export default function Home() {
  return <ConsoleShell />;
}
