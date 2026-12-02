import { defineConfig } from 'vitest/config';
import { fileURLToPath } from 'node:url';

// Les modules de lib/ n'ont aucune dépendance à React : ils se testent sans
// navigateur ni rendu, donc en quelques millisecondes.
export default defineConfig({
  resolve: {
    alias: { '@': fileURLToPath(new URL('./', import.meta.url)) },
  },
  test: {
    environment: 'node',
    // Les scripts hors ligne sont testés comme le reste : le garde-fou des
    // reformulations est ce qui empêche une phrase inventée d'arriver devant
    // un client, il n'a pas moins besoin de tests que l'interface.
    include: ['lib/**/*.test.ts', 'scripts/**/*.test.mjs'],
  },
});
