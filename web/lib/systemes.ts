/**
 * Les outils d'où viennent les preuves, et la couleur qui les fait
 * reconnaître d'un coup d'œil.
 *
 * Le commercial ne pense pas en « familles d'origine » : il pense « c'est
 * dans Pegasus », « c'est dans le compte rendu Salesforce ». Chaque preuve
 * porte donc le nom de son outil, toujours dans la même couleur, du volet
 * jusqu'à la fiche source simulée.
 */

export type Systeme = 'salesforce' | 'pegasus' | 'atlas' | 'veille';

export const SYSTEME_DE: Record<string, Systeme> = {
  historique: 'pegasus',
  compte_rendu: 'salesforce',
  demande_client: 'salesforce',
  projet: 'atlas',
  veille_marche: 'veille',
};

export const SYSTEME: Record<
  Systeme,
  { nom: string; objet: string; pastille: string; point: string }
> = {
  salesforce: {
    nom: 'Salesforce',
    objet: 'Compte rendu d’activité',
    pastille: 'bg-[#e5f1fd] text-[#0b5cab]',
    point: 'bg-[#0176d3]',
  },
  pegasus: {
    nom: 'Pegasus',
    objet: 'Projet commercial',
    pastille: 'bg-[#efeafd] text-[#5b3cc4]',
    point: 'bg-[#7b5cf0]',
  },
  atlas: {
    nom: 'Atlas',
    objet: 'Projet technique',
    pastille: 'bg-[#e3f6f1] text-[#0d7a5f]',
    point: 'bg-[#14a37f]',
  },
  veille: {
    nom: 'Veille marché',
    objet: 'Article public',
    pastille: 'bg-[#fff1e5] text-[#b4570b]',
    point: 'bg-[#f08a24]',
  },
};

export function systemeDe(sourceType: string): Systeme {
  return SYSTEME_DE[sourceType] ?? 'salesforce';
}

/** Le libellé de tous les liens vers une preuve. */
export const VERIFIER = 'Vérifier la source';
