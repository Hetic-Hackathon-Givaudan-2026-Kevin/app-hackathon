import { LightningElement, api } from 'lwc';
import mintToken from '@salesforce/apex/GorSession.mintToken';

/**
 * Le volet GOR dans la barre d'utilitaires.
 *
 * Il ne contient aucune règle métier : il demande un jeton signé à Apex, et
 * ouvre l'application avec. Toute l'intelligence reste dans GOR, toute
 * l'identité reste dans Salesforce.
 *
 * L'URL de base est une propriété réglée par l'administrateur dans l'App
 * Manager : passer d'un environnement à l'autre ne demande aucun déploiement.
 */
export default class GorPanel extends LightningElement {
  /** URL de l'application, sans barre oblique finale. */
  @api baseUrl = '';

  url;
  error;

  connectedCallback() {
    // Le jeton est demandé à chaque ouverture : il ne vaut que cinq minutes,
    // donc rien ne sert de le conserver.
    mintToken()
      .then((token) => {
        const base = String(this.baseUrl || '').replace(/\/+$/, '');
        if (!base) {
          this.error = 'URL de l’application non renseignée.';
          return;
        }
        this.url = `${base}/embed?t=${encodeURIComponent(token)}`;
      })
      .catch((cause) => {
        this.error =
          cause?.body?.message ?? 'Session GOR indisponible pour le moment.';
      });
  }
}
