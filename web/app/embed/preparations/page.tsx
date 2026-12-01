import ListScreen from '@/components/embed/ListScreen';
import { viewData } from '@/lib/embed';

/**
 * La deuxième vue du cahier des charges (§5.4) : les pistes prises en charge
 * et les préparations commerciales déjà produites.
 */
export default function PreparationsPage() {
  return (
    <ListScreen
      data={viewData()}
      icon="preparations"
      title="Mes préparations"
      subtitle="Pistes prises en charge, par client"
      invitation={{
        title: 'Vos préparations arrivent ici',
        text: 'Prenez une piste en charge et choisissez les clients concernés : GOR produit une préparation individualisée pour chacun.',
      }}
    />
  );
}
