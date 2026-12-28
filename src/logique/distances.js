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
 * @returns {Distances} `calculer(bloque, sources, nSources?, max?, facteur?)`, une méthode (à appeler sur le
 *   calculateur), remplit `dist` (LOIN là où rien n'arrive) et renvoie le nombre de cellules atteintes.
 *   `bloque[i] ≠ 0` : la cellule i ne se traverse pas. `max` : on ne cherche pas plus loin (en unités de chanfrein).
 *   `facteur` : facteur de longueur de chaque arête (arête 4·i + k du monde) ; sans lui, les pas valent 5 et 7 tout juste.
 */
export function creerDistances(largeur, hauteur) {
  return new Distances(largeur, hauteur);
}

// L'état d'un calculateur est dans ses champs ; ses fonctions sont celles du module, les mêmes pour tous les calculateurs
// (une par monde). Le moteur compile une fonction appelante pour la fonction appelée qu'il a vue passer ; une fonction
// créée pour chaque monde le liait à ce monde : le code des structures compilé pendant leur chauffe (structures/
// chauffe.js), qui ne voyait que le calculateur du monde de la chauffe, était jeté avec ce monde, et la partie reprenait
// la passe sans code compilé pendant 200 passes, plus ou moins selon la vitesse des compilations en tâche de fond
// (docs/v2/structures.md, § 10.3).
class Distances {
  constructor(largeur, hauteur) {
    const L = largeur, N = L * hauteur;
    this.dist = new Float64Array(N);
    // file à seaux (algorithme de Dial) : huit seaux tournants, un par reste de la distance modulo 8
    this.seaux = Array.from({ length: 8 }, () => new Int32Array(N)); this.taille = new Int32Array(8);
    this.decalage = [1, -1, L, -L, L + 1, L - 1, -L + 1, -L - 1]; this.cout = [PAS, PAS, PAS, PAS, DIAGONALE, DIAGONALE, DIAGONALE, DIAGONALE];
    // composantes horizontale et verticale du pas v : un pas en diagonale dont une cellule de coin est bloquée est fermé
    // (un mur en diagonale ne se traverse pas par les coins) ; pour un pas droit, ce sont la voisine elle-même et i
    this.coinX = [1, -1, 0, 0, 1, -1, 1, -1]; this.coinY = [0, 0, L, -L, L, L, -L, -L];
    // arête du pas v depuis la cellule i : 4·(i + depart[v]) + sorte[v] (Est 0, Sud 1, Sud-Est 2, Sud-Ouest 3)
    this.depart = [0, -1, 0, -L, 0, 0, -L + 1, -L - 1]; this.sorte = [0, 0, 1, 1, 2, 3, 3, 2];
    // tas binaire indexé (Dijkstra) : tas[0..nTas-1] des cellules, place[i] = rang de i dans le tas (-1 : absente)
    this.tas = new Int32Array(N); this.place = new Int32Array(N).fill(-1); this.nTas = 0;
    this.de = new Int32Array(N);   // distances du calcul sans facteurs (entières), copiées dans dist à la fin
  }
  calculer(bloque, sources, nSources = sources.length, max = LOIN, facteur = null) {
    if (facteur) return dijkstra(this, bloque, sources, nSources, max, facteur);
    this.de.fill(LOIN); this.taille.fill(0);
    const atteintes = dial(this, bloque, sources, nSources, max);
    this.dist.set(this.de);
    return atteintes;
  }
  /**
   * (lot T2b-22) Les distances entières à la cellule `source` seule, dans `de`, sans plus chercher que `marge` au-delà de la première cellule de `cible` (Uint8Array) atteinte, dont elle rend la distance ;
   * LOIN : aucune ne l'est. Une distance plus grande que ces deux-là ensemble est à lire comme LOIN. `dist` n'est pas écrit.
   */
  jusqua(bloque, source, cible, marge) { this.de.fill(LOIN); this.taille.fill(0); return dialJusqua(this, bloque, source, cible, marge); }
}

const avant = (dist, a, b) => dist[a] < dist[b] || (dist[a] === dist[b] && a < b);
function monter(D, r) {
  const tas = D.tas, place = D.place, dist = D.dist, i = tas[r];
  while (r > 0) { const p = (r - 1) >> 1, j = tas[p]; if (!avant(dist, i, j)) break; tas[r] = j; place[j] = r; r = p; }
  tas[r] = i; place[i] = r;
}
function descendre(D, r) {
  const tas = D.tas, place = D.place, dist = D.dist, nTas = D.nTas, i = tas[r];
  for (;;) {
    let c = 2 * r + 1; if (c >= nTas) break;
    if (c + 1 < nTas && avant(dist, tas[c + 1], tas[c])) c++;
    const j = tas[c]; if (!avant(dist, j, i)) break;
    tas[r] = j; place[j] = r; r = c;
  }
  tas[r] = i; place[i] = r;
}
function dijkstra(D, bloque, sources, nSources, max, facteur) {
  const dist = D.dist, tas = D.tas, place = D.place;
  dist.fill(LOIN); D.nTas = 0;
  let atteintes = 0;
  for (let a = 0; a < nSources; a++) { const i = sources[a]; if (bloque[i] || dist[i] === 0) continue; dist[i] = 0; tas[D.nTas] = i; monter(D, D.nTas++); }
  while (D.nTas > 0) {
    const i = tas[0]; place[i] = -1; atteintes++;
    if (--D.nTas > 0) { tas[0] = tas[D.nTas]; descendre(D, 0); }
    relacher(D, i, bloque, max, facteur);
  }
  return atteintes;
}
// la cellule i, tirée du tas, rapproche ses voisines (le travail à virgule de dijkstra : voir l'en-tête)
function relacher(D, i, bloque, max, facteur) {
  const dist = D.dist, tas = D.tas, place = D.place, decalage = D.decalage, coinX = D.coinX, coinY = D.coinY, cout = D.cout, depart = D.depart, sorte = D.sorte;
  const di = dist[i];
  for (let v = 0; v < 8; v++) {
    const j = i + decalage[v]; if ((bloque[j] | bloque[i + coinX[v]] | bloque[i + coinY[v]]) !== 0) continue;
    const nd = di + cout[v] * facteur[4 * (i + depart[v]) + sorte[v]];
    if (nd >= dist[j] || nd > max) continue;
    dist[j] = nd;
    if (place[j] < 0) { tas[D.nTas] = j; monter(D, D.nTas++); } else monter(D, place[j]);
  }
}
// dial, d'une source, arrêté `marge` après la première cellule de `cible` : à part de lui, qui ne paie pas cette question à chaque cellule
function dialJusqua(D, bloque, source, cible, marge) {
  const de = D.de, seaux = D.seaux, taille = D.taille, decalage = D.decalage, coinX = D.coinX, coinY = D.coinY, cout = D.cout;
  let attente = 0, premiere = LOIN, max = LOIN;
  if (bloque[source] === 0) { de[source] = 0; seaux[0][taille[0]++] = source; attente = 1; }
  for (let d = 0; attente > 0 && d <= max; d++) {
    const s = d & 7, seau = seaux[s], n = taille[s]; taille[s] = 0; attente -= n;
    for (let a = 0; a < n; a++) {
      const i = seau[a]; if (de[i] !== d) continue;
      if (cible[i] !== 0 && premiere === LOIN) { premiere = d; max = d + marge; }
      for (let v = 0; v < 8; v++) {
        const j = i + decalage[v], nd = d + cout[v];
        if ((bloque[j] | bloque[i + coinX[v]] | bloque[i + coinY[v]]) !== 0 || nd >= de[j] || nd > max) continue;
        de[j] = nd; const t = nd & 7; seaux[t][taille[t]++] = j; attente++;
      }
    }
  }
  return premiere;
}
// l'algorithme de Dial sur les distances entières `de` (à part de calculer : le code optimisé en cours de boucle n'a
// rien d'autre à faire après elle, il ne bute pas sur une instruction jamais exécutée)
function dial(D, bloque, sources, nSources, max) {
  const de = D.de, seaux = D.seaux, taille = D.taille, decalage = D.decalage, coinX = D.coinX, coinY = D.coinY, cout = D.cout;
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
