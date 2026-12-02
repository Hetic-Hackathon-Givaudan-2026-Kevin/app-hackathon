import brut from '@/data/reformulations.json';

/**
 * Les phrases réécrites, lues depuis le fichier produit hors ligne.
 *
 * L'application ne parle jamais au modèle : elle lit un fichier. C'est ce qui
 * garantit qu'un écran s'affiche instantanément, à l'identique, et qu'un quota
 * atteint ou un réseau coupé n'a aucun effet sur ce que voit le commercial.
 *
 * Le fichier est fait pour être **corrigé à la main** : si une phrase ne
 * convient pas, on la réécrit dedans et elle est servie telle quelle. Et si un
 * `texte` vaut `null` — rejeté par le garde-fou, ou remis à zéro
 * volontairement — l'original revient sans que rien d'autre ne bouge.
 *
 * Tant que le script n'a pas tourné, le fichier est vide et l'écran affiche
 * exactement ce qu'il affichait avant : la fonctionnalité est entièrement
 * additive.
 */

interface Entree {
  origine: string;
  texte: string | null;
  etat: string;
  raison?: string;
}

const entrees = (brut as { entrees?: Record<string, Entree> }).entrees ?? {};

/**
 * La meilleure version disponible d'une phrase.
 *
 * `cle` suit la forme `famille:identifiant[:rang]` — par exemple
 * `why:opp-7a:0`. L'original est toujours passé en second : c'est lui qui est
 * rendu dès que la reformulation manque, est vide, ou a été rejetée. Aucun
 * appel à cette fonction ne peut donc faire disparaître du texte.
 */
export function mieuxDit(cle: string, original: string): string {
  const entree = entrees[cle];
  if (!entree) return original;

  const texte = typeof entree.texte === 'string' ? entree.texte.trim() : '';
  return texte.length > 0 ? texte : original;
}

/** Combien de phrases ont été réécrites — pour le journal, et pour les tests. */
export function compteReformulations(): number {
  return Object.values(entrees).filter(
    (entree) => typeof entree.texte === 'string' && entree.texte.trim() !== '',
  ).length;
}
