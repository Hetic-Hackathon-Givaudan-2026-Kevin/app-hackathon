// Remplaçant de `server-only` pour les tests, et rien d'autre.
//
// Le vrai paquet n'existe que dans la construction Next : il jette si un
// module serveur est importé depuis le navigateur. Vitest ne passe pas par
// Next, donc `vitest.config.ts` pointe `server-only` sur ce fichier vide.
// Le marqueur reste donc en place dans le code de production, où il sert.
export {};
