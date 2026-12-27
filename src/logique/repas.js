// PLASMODE v2 — ce qui nourrit le cœur d'une rivale (décision 218 du cahier du J3, § 0.100 ; lot T2b-10). Tant que ce cœur est en vue, la trame montre, pour chaque flocon qui le
// nourrit, le plus court chemin du sucre jusqu'à lui dans son corps, même sous la pénombre ; la Lame dit s'il mangera encore après la coupe. Ce module dit la géométrie, sans rien
// changer à l'état : la trame (trame.js, champ 57) et l'aperçu (fantome.js) lisent le même calcul.
// (Critère 217-2) Rien d'autre de caché ne doit paraître. Le parcours part du cœur, de proche en proche, chaque cellule gardant la première d'où on l'a touchée : une cellule cachée
// hors des chemins n'en change aucun. Et l'annonce ne compte que les cellules que le joueur voit, et celles des chemins qu'on lui montre : un détour caché ne s'y lit pas.
import { ouverte } from './monde.js';
import { RP_COEUR, RP_MASQUE, RF_LIGNES } from './trame-format.js';

/** Les tableaux de travail (jamais l'état) : `vu` le tour où une cellule a été touchée, `pas` le pas + 1 qui en ramène vers le cœur, `montre` les chemins montrés (pour l'aperçu) ;
 * `numeros` et `cellules`, les flocons du dernier parcours et la cellule où commence le chemin de chacun. */
export function installerRepas(monde) {
  const N = monde.N;
  monde.travail.repas = {
    tour: 0, vu: new Int32Array(N), file: new Int32Array(N), pas: new Uint8Array(N), montre: new Uint8Array(N), numeros: new Int32Array(RF_LIGNES), cellules: new Int32Array(RF_LIGNES),
  };
}

/**
 * Les flocons qui nourrissent le cœur posé sur la cellule `coeur` de l'organisme `id`, du plus proche au plus loin, RF_LIGNES au plus (travail.repas, `numeros` et `cellules`) ;
 * rend leur nombre. Dans `t`, par cellule, le pas de leurs chemins vers le cœur, `decale` bits plus haut (RP_*). Avec `revele`, seules comptent ses cellules et celles de `montre`.
 */
export function cheminsDuRepas(monde, id, coeur, revele, montre, t, decale) {
  const { proprio, voisin, gisement, reserve } = monde, W = monde.travail.repas, { vu, file, pas, numeros, cellules } = W, tour = ++W.tour, K = reserve.length;
  let n = 0, trouves = 0, bits = 0;
  file[n++] = coeur; vu[coeur] = tour; pas[coeur] = RP_COEUR;
  for (let a = 0; a < n && trouves < RF_LIGNES; a++) {
    const i = file[a], g = gisement[i];
    if (g !== 0 && (bits & (1 << (g - 1))) === 0) {
      let r = 0; for (let k = 0; k < K; k++) r += reserve[k][i];
      if (r > 0) { bits |= 1 << (g - 1); numeros[trouves] = g; cellules[trouves++] = i; tracer(t, decale, i, pas, voisin); }
    }
    for (let d = 0; d < 8; d++) {
      const j = i + voisin[d];
      if (proprio[j] !== id || vu[j] === tour || (revele !== null && revele[j] !== 1 && montre[j] === 0) || !ouverte(monde, i, d)) continue;
      vu[j] = tour; pas[j] = (d ^ 1) + 1; file[n++] = j;   // (les pas vont par paires, un pas et son contraire : monde.js, VX et VY)
    }
  }
  return trouves;
}
// le chemin de la cellule i au cœur, jusqu'à la première case déjà tracée
function tracer(t, decale, i, pas, voisin) {
  while (((t[i] >> decale) & RP_MASQUE) === 0) {
    const p = pas[i]; t[i] |= p << decale;
    if (p !== RP_COEUR) i += voisin[p - 1];
  }
}
