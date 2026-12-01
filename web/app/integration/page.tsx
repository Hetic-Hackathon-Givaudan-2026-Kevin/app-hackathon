import { redirect } from 'next/navigation';

/**
 * L'intégration a déménagé à la racine. L'ancienne adresse reste valide : des
 * liens de démonstration la portent encore.
 */
export default function IntegrationPage() {
  redirect('/');
}
