import { defineConfig } from 'vitest/config';
import { fileURLToPath } from 'node:url';

// Les modules de lib/ n'ont aucune dépendance à React : ils se testent sans
// navigateur ni rendu, donc en quelques millisecondes.
export default defineConfig({
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./', import.meta.url)),
      // `server-only` est un marqueur résolu par Next, pas un vrai module :
      // il fait échouer la construction si un fichier serveur est importé
      // depuis le navigateur. Vitest ne passe pas par Next, donc il ne sait
      // pas le résoudre. On le pointe sur un fichier vide plutôt que de
      // retirer le marqueur du code : c'est lui qui garantit que la clé Groq
      // ne peut pas partir côté client.
      'server-only': fileURLToPath(
        new URL('./lib/server/server-only.stub.ts', import.meta.url),
      ),
    },
  },
  test: {
    environment: 'node',
    // Les scripts hors ligne sont testés comme le reste : le garde-fou des
    // reformulations est ce qui empêche une phrase inventée d'arriver devant
    // un client, il n'a pas moins besoin de tests que l'interface.
    include: ['lib/**/*.test.ts', 'scripts/**/*.test.mjs'],
  },
});
