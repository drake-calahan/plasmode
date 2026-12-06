// PLASMODE v2 — distances géodésiques sur la maille : le chemin le plus court qui contourne les murs (sans passer entre
// deux murs qui se touchent par un coin).
// Sert aux appels du joueur (l'intention décroît avec la distance à parcourir, pas à vol d'oiseau) et aux distances
// entre sites des structures (structures/sites.js) ; l'odeur des gisements, elle, est euclidienne et traverse les murs
// (sol.js). Métrique de chanfrein 5-7 : un pas droit vaut 5, un pas en diagonale 7 (erreur de moins de 5 % sur la
// distance vraie). Tout est entier : le résultat est le même sur toutes les machines.
// Avec des facteurs de longueur par arête (bruitLongueur du monde), chaque pas vaut 5 ou 7 fois le facteur de son arête :
// les distances ne sont plus entières, on les calcule par l'algorithme de Dijkstra (tas binaire indexé, sans allocation) ;
// le pas multiplié par le facteur, il ne reste que des additions et des comparaisons, donc toujours au bit près sur
// toutes les machines.
// Le calcul est rare (une commande, une intention atteinte) : ses longues boucles restent longtemps interprétées, et
// l'interpréteur met en boîte (une allocation) chaque nombre à virgule qu'il lit dans un tableau à virgule ou qu'il
// calcule. Elles ne manient donc que des entiers : distances entières dans un tableau d'entiers sans facteurs, et avec
// facteurs, le travail à virgule fait par des fonctions courtes appelées des milliers de fois par calcul, optimisées
// dès le premier.

export const PAS = 5, DIAGONALE = 7;
export const LOIN = 0x3fffffff;

/**
 * Prépare un calculateur de distances pour une maille de `largeur` × `hauteur` cellules.
 * Le bord de la maille doit être fermé (murs) : aucun voisin n'est cherché hors de la maille.
 * @returns {{ dist: Float64Array, calculer: (bloque: Uint8Array, sources: ArrayLike<number>, nSources?: number, max?: number, facteur?: Float64Array | null) => number }}
 *   `calculer` remplit `dist` (LOIN là où rien n'arrive) et renvoie le nombre de cellules atteintes.
 *   `bloque[i] ≠ 0` : la cellule i ne se traverse pas. `max` : on ne cherche pas plus loin (en unités de chanfrein).
 *   `facteur` : facteur de longueur de chaque arête (arête 4·i + k du monde) ; sans lui, les pas valent 5 et 7 tout juste.
 */
export function creerDistances(largeur, hauteur) {
  const L = largeur, N = L * hauteur;
  const dist = new Float64Array(N);
  // file à seaux (algorithme de Dial) : huit seaux tournants, un par reste de la distance modulo 8
  const seaux = Array.from({ length: 8 }, () => new Int32Array(N)), taille = new Int32Array(8);
  const decalage = [1, -1, L, -L, L + 1, L - 1, -L + 1, -L - 1], cout = [PAS, PAS, PAS, PAS, DIAGONALE, DIAGONALE, DIAGONALE, DIAGONALE];
  // composantes horizontale et verticale du pas v : un pas en diagonale dont une cellule de coin est bloquée est fermé
  // (un mur en diagonale ne se traverse pas par les coins) ; pour un pas droit, ce sont la voisine elle-même et i
  const coinX = [1, -1, 0, 0, 1, -1, 1, -1], coinY = [0, 0, L, -L, L, L, -L, -L];
  // arête du pas v depuis la cellule i : 4·(i + depart[v]) + sorte[v] (Est 0, Sud 1, Sud-Est 2, Sud-Ouest 3)
  const depart = [0, -1, 0, -L, 0, 0, -L + 1, -L - 1], sorte = [0, 0, 1, 1, 2, 3, 3, 2];
  // tas binaire indexé (Dijkstra) : tas[0..nTas-1] des cellules, place[i] = rang de i dans le tas (-1 : absente)
  const tas = new Int32Array(N), place = new Int32Array(N).fill(-1);
  const de = new Int32Array(N);   // distances du calcul sans facteurs (entières), copiées dans dist à la fin
  let nTas = 0;
  const avant = (a, b) => dist[a] < dist[b] || (dist[a] === dist[b] && a < b);
  function monter(r) {
    const i = tas[r];
    while (r > 0) { const p = (r - 1) >> 1, j = tas[p]; if (!avant(i, j)) break; tas[r] = j; place[j] = r; r = p; }
    tas[r] = i; place[i] = r;
  }
  function descendre(r) {
    const i = tas[r];
    for (;;) {
      let c = 2 * r + 1; if (c >= nTas) break;
      if (c + 1 < nTas && avant(tas[c + 1], tas[c])) c++;
      const j = tas[c]; if (!avant(j, i)) break;
      tas[r] = j; place[j] = r; r = c;
    }
    tas[r] = i; place[i] = r;
  }
  function dijkstra(bloque, sources, nSources, max, facteur) {
    dist.fill(LOIN); nTas = 0;
    let atteintes = 0;
    for (let a = 0; a < nSources; a++) { const i = sources[a]; if (bloque[i] || dist[i] === 0) continue; dist[i] = 0; tas[nTas] = i; monter(nTas++); }
    while (nTas > 0) {
      const i = tas[0]; place[i] = -1; atteintes++;
      if (--nTas > 0) { tas[0] = tas[nTas]; descendre(0); }
      relacher(i, bloque, max, facteur);
    }
    return atteintes;
  }
  // la cellule i, tirée du tas, rapproche ses voisines (le travail à virgule de dijkstra : voir l'en-tête)
  function relacher(i, bloque, max, facteur) {
    const di = dist[i];
    for (let v = 0; v < 8; v++) {
      const j = i + decalage[v]; if ((bloque[j] | bloque[i + coinX[v]] | bloque[i + coinY[v]]) !== 0) continue;
      const nd = di + cout[v] * facteur[4 * (i + depart[v]) + sorte[v]];
      if (nd >= dist[j] || nd > max) continue;
      dist[j] = nd;
      if (place[j] < 0) { tas[nTas] = j; monter(nTas++); } else monter(place[j]);
    }
  }
  function calculer(bloque, sources, nSources = sources.length, max = LOIN, facteur = null) {
    if (facteur) return dijkstra(bloque, sources, nSources, max, facteur);
    de.fill(LOIN); taille.fill(0);
    const atteintes = dial(bloque, sources, nSources, max);
    dist.set(de);
    return atteintes;
  }
  // l'algorithme de Dial sur les distances entières `de` (à part de calculer : le code optimisé en cours de boucle n'a
  // rien d'autre à faire après elle, il ne bute pas sur une instruction jamais exécutée)
  function dial(bloque, sources, nSources, max) {
    let attente = 0, atteintes = 0;
    for (let a = 0; a < nSources; a++) { const i = sources[a]; if (bloque[i] || de[i] === 0) continue; de[i] = 0; seaux[0][taille[0]++] = i; attente++; }
    for (let d = 0; attente > 0; d++) {
      const s = d & 7, seau = seaux[s];
      // le seau peut grossir pendant qu'on le vide seulement d'entrées de distance d + 8k, impossibles ici (coûts < 8)
      const n = taille[s]; taille[s] = 0; attente -= n;
      for (let a = 0; a < n; a++) {
        const i = seau[a]; if (de[i] !== d) continue;   // entrée périmée : la cellule a été atteinte par plus court
        atteintes++;
        for (let v = 0; v < 8; v++) {
          const j = i + decalage[v], nd = d + cout[v];
          if ((bloque[j] | bloque[i + coinX[v]] | bloque[i + coinY[v]]) !== 0 || nd >= de[j] || nd > max) continue;
          de[j] = nd; const t = nd & 7; seaux[t][taille[t]++] = j; attente++;
        }
      }
    }
    return atteintes;
  }
  return { dist, calculer };
}
