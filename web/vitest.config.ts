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
    include: ['lib/**/*.test.ts'],
  },
});
