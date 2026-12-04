// PLASMODE v2 — distances géodésiques sur la maille : le chemin le plus court qui contourne les murs.
// Sert aux appels du joueur (l'intention décroît avec la distance à parcourir, pas à vol d'oiseau), aux odeurs
// de nourriture et à la portée du pouls. Métrique de chanfrein 5-7 : un pas droit vaut 5, un pas en diagonale 7
// (erreur de moins de 5 % sur la distance vraie). Tout est entier : le résultat est le même sur toutes les machines.

export const PAS = 5, DIAGONALE = 7;
export const LOIN = 0x3fffffff;

/**
 * Prépare un calculateur de distances pour une maille de `largeur` × `hauteur` cellules.
 * Le bord de la maille doit être fermé (murs) : aucun voisin n'est cherché hors de la maille.
 * @returns {{ dist: Int32Array, calculer: (bloque: Uint8Array, sources: ArrayLike<number>, nSources?: number, max?: number) => number }}
 *   `calculer` remplit `dist` (LOIN là où rien n'arrive) et renvoie le nombre de cellules atteintes.
 *   `bloque[i] ≠ 0` : la cellule i ne se traverse pas. `max` : on ne cherche pas plus loin (en unités de chanfrein).
 */
export function creerDistances(largeur, hauteur) {
  const L = largeur, N = L * hauteur;
  const dist = new Int32Array(N);
  // file à seaux (algorithme de Dial) : huit seaux tournants, un par reste de la distance modulo 8
  const seaux = Array.from({ length: 8 }, () => new Int32Array(N)), taille = new Int32Array(8);
  const decalage = [1, -1, L, -L, L + 1, L - 1, -L + 1, -L - 1], cout = [PAS, PAS, PAS, PAS, DIAGONALE, DIAGONALE, DIAGONALE, DIAGONALE];
  function calculer(bloque, sources, nSources = sources.length, max = LOIN) {
    dist.fill(LOIN); taille.fill(0);
    let attente = 0, atteintes = 0;
    for (let a = 0; a < nSources; a++) { const i = sources[a]; if (bloque[i] || dist[i] === 0) continue; dist[i] = 0; seaux[0][taille[0]++] = i; attente++; }
    for (let d = 0; attente > 0; d++) {
      const s = d & 7, seau = seaux[s];
      // le seau peut grossir pendant qu'on le vide seulement d'entrées de distance d + 8k, impossibles ici (coûts < 8)
      const n = taille[s]; taille[s] = 0; attente -= n;
      for (let a = 0; a < n; a++) {
        const i = seau[a]; if (dist[i] !== d) continue;   // entrée périmée : la cellule a été atteinte par plus court
        atteintes++;
        for (let v = 0; v < 8; v++) {
          const j = i + decalage[v], nd = d + cout[v];
          if (bloque[j] || nd >= dist[j] || nd > max) continue;
          dist[j] = nd; const t = nd & 7; seaux[t][taille[t]++] = j; attente++;
        }
      }
    }
    return atteintes;
  }
  return { dist, calculer };
}
