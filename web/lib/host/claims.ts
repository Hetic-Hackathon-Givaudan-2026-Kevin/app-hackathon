import 'server-only';
import { headers } from 'next/headers';
import type { CallContext } from '@/lib/ports/context';

/**
 * Le contexte d'appel, construit à partir de ce que le portier a vérifié.
 *
 * C'est le seul endroit du projet où un contexte naît. Aucune page ne le
 * fabrique, aucune action ne le reçoit en argument depuis le client : une
 * identité qui vient du navigateur n'est pas une identité.
 *
 * Sans secret configuré, on est en mode démonstration et le contexte est
 * celui de Camille. La bascule en mode intégré ne demande qu'une variable
 * d'environnement, et aucune modification de code.
 */
export async function callContext(): Promise<CallContext> {
  const store = await headers();
  const user = store.get('x-gor-user');
  const org = store.get('x-gor-org');

  if (!user || !org) {
    if (process.env.GOR_HOST_SECRET) {
      // Le portier laisse passer, donc les en-têtes devraient être là.
      // S'ils manquent, on refuse plutôt que de deviner une identité.
      throw new Error('Contexte d’appel absent : accès non signé.');
    }
    return {
      tenantId: 'demo',
      commercialId: 'camille-lellouche',
      systeme: 'demo',
      aujourdhui: new Date().toISOString().slice(0, 10),
    };
  }

  return {
    tenantId: org,
    commercialId: user,
    systeme: 'salesforce',
    aujourdhui: new Date().toISOString().slice(0, 10),
  };
}
