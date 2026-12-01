/**
 * Le contexte d'appel : qui demande, et dans quelle organisation.
 *
 * Rien ne se lit dans GOR sans lui. Il n'est jamais construit à partir d'un
 * paramètre d'URL ni d'un champ de formulaire : il naît uniquement dans
 * `lib/host/claims.ts`, à partir de ce que le portier a vérifié.
 */
export interface CallContext {
  /** L'organisation : org Salesforce, environnement Dynamics, portail HubSpot. */
  tenantId: string;
  /** Le commercial connecté, tel que le CRM hôte l'a authentifié. */
  commercialId: string;
  /** Le CRM d'où vient l'appel. */
  systeme: string;
  /** La date de référence : figée en démonstration, réelle en intégré. */
  aujourdhui: string;
}
