import ListScreen from '@/components/embed/ListScreen';
import { viewData } from '@/lib/embed';

/**
 * L'historique (§8.2) : « Aucun statut ne doit supprimer physiquement les
 * données historiques. » Une piste mise de côté ou écartée se retrouve donc
 * ici, et peut être reprise.
 */
export default function HistoriquePage() {
  return (
    <ListScreen
      data={viewData()}
      icon="historique"
      title="Historique"
      subtitle="Pistes mises de côté et écartées"
      invitation={{
        title: 'Rien n’est supprimé',
        text: 'Les pistes mises de côté ou écartées restent consultables ici, avec la date de la décision.',
      }}
    />
  );
}
