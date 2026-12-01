import ListScreen from '@/components/embed/ListScreen';
import { analysisCounts, portfolioSummary, viewData } from '@/lib/embed';

/**
 * Ce que le commercial voit en ouvrant GOR : le centre des opportunités.
 *
 * Pas de bienvenue, pas de profil, pas de portefeuille — l'hôte sait déjà qui
 * il est et possède déjà ses comptes. Le volet n'apporte que ce que le CRM
 * n'a pas : les sujets détectés sur ses clients, et d'où ils sortent.
 */
export default function EmbedPage() {
  const counts = analysisCounts();

  return (
    <ListScreen
      data={viewData()}
      summary={portfolioSummary()}
      icon="explorer"
      title="Pistes à explorer"
      subtitle={`${counts.pistes} pistes détectées sur ${counts.comptes} comptes`}
      invitation={{
        title: 'Choisissez une piste',
        text: 'Pour chacune, GOR dit sur quelles informations il s’appuie, quels clients elle concerne, et ce qui reste à vérifier.',
      }}
    />
  );
}
