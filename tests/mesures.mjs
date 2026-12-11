// Mesures de forme pour les tests d'émergence : les mêmes que celles des expériences du prototype « morphologie »
// (scenes.mjs : sectionX, reliesEpais, zoneCoupe, geodesique, grandeComposante ; exp-coupe.mjs : candidats), lues sur un
// monde du portage. Veine épaisse : D ≥ 20, le seuil du prototype.
import { arete, ouverte } from '../src/logique/monde.js';
import { celluleCoeur } from '../src/logique/coeur.js';

export const SEUIL = 20;

/** Section verticale x : largeur du corps et nombre de veines épaisses qui la traversent (vers x + 1). */
export function section(monde, org, x) {
  const L = monde.L, id = org.id, proprio = monde.proprio, D = monde.D;
  let largeur = 0, veines = 0;
  for (let y = 1; y < monde.H - 1; y++) {
    const i = y * L + x; if (proprio[i] !== id) continue;
    largeur++;
    if (proprio[i + 1] === id && D[4 * i] >= SEUIL) veines++;                                       // Est
    if (proprio[i + 1 + L] === id && D[4 * i + 2] >= SEUIL) veines++;                               // Sud-Est
    if (proprio[i + 1] === id && proprio[i + L] === id && D[4 * (i + 1) + 3] >= SEUIL) veines++;    // Sud-Ouest de la voisine
  }
  return { largeur, veines };
}

/** Le plus gros calibre D des huit arêtes de la cellule i. */
export function dMax(monde, i) {
  let m = 0;
  for (let d = 0; d < 8; d++) { const D = monde.D[arete(monde, i, d)]; if (D > m) m = D; }
  return m;
}

/** Cellules de l'organisme à moins de `rayon` du segment (la géométrie de la coupe). Rend un masque. */
export function zoneCoupe(monde, org, x0, y0, x1, y1, rayon) {
  const L = monde.L, out = new Uint8Array(monde.N), dx = x1 - x0, dy = y1 - y0, L2 = dx * dx + dy * dy;
  for (let a = 0; a < org.n; a++) {
    const i = org.liste[a], x = i % L, y = (i / L) | 0;
    let t = L2 > 0 ? ((x - x0) * dx + (y - y0) * dy) / L2 : 0; t = Math.max(0, Math.min(1, t));
    const ex = x - x0 - t * dx, ey = y - y0 - t * dy;
    if (ex * ex + ey * ey <= rayon * rayon) out[i] = 1;
  }
  return out;
}

/** Numéros des gisements dont une cellule (disque de rayon + `marge`) est marquée dans `vu`. */
function gisementsTouches(monde, vu, marge, nutriment = -1) {
  const out = [];
  for (const g of monde.etat.gisements) {
    if (!g || (nutriment >= 0 && g.k !== nutriment)) continue;
    const R = g.rayon + marge; let ok = false;
    for (let y = -R; y <= R && !ok; y++) for (let x = -R; x <= R; x++) {
      const gx = g.x + x, gy = g.y + y;
      if (x * x + y * y <= R * R && gx >= 0 && gy >= 0 && gx < monde.L && gy < monde.H && vu[gy * monde.L + gx]) { ok = true; break; }
    }
    if (ok) out.push(g.numero);
  }
  return out;
}

/**
 * Gisements reliés au cœur par des veines épaisses : parcours depuis les cellules de l'organisme à moins de 2 cases du
 * cœur, le long des arêtes de calibre D ≥ SEUIL, en ignorant les cellules du masque ; un gisement est relié quand une
 * cellule parcourue est à moins de son rayon + 1 de son centre. Rend aussi le masque des cellules parcourues.
 */
export function reliesEpais(monde, org, masque = null) {
  const L = monde.L, vu = new Uint8Array(monde.N), pile = [], c = celluleCoeur(org), id = org.id, proprio = monde.proprio;
  const libre = i => proprio[i] === id && !(masque && masque[i]);
  if (c >= 0) {
    const cx = c % L, cy = (c / L) | 0;
    for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) { const i = (cy + y) * L + cx + x; if (libre(i)) { vu[i] = 1; pile.push(i); } }
  }
  while (pile.length) {
    const i = pile.pop();
    for (let d = 0; d < 8; d++) {
      const j = i + monde.voisin[d];
      if (vu[j] || !libre(j) || monde.D[arete(monde, i, d)] < SEUIL) continue;
      vu[j] = 1; pile.push(j);
    }
  }
  return { gisements: gisementsTouches(monde, vu, 1), vu };
}

/**
 * Distance géodésique (chanfrein 5-7, en cellules) depuis la cellule i0 à travers le corps ; −1 hors d'atteinte. i0 peut
 * être un tableau de cellules : la distance est alors celle de la plus proche (celles qui ne sont pas au corps sont
 * ignorées).
 */
export function geodesique(monde, org, i0) {
  const d = new Int32Array(monde.N).fill(-1), out = new Float64Array(monde.N).fill(-1), id = org.id;
  const file = (Array.isArray(i0) ? i0 : [i0]).filter(i => i >= 0 && monde.proprio[i] === id);
  for (const i of file) d[i] = 0;
  for (let h = 0; h < file.length; h++) {
    const i = file[h];
    for (let k = 0; k < 8; k++) {
      const j = i + monde.voisin[k];
      if (monde.proprio[j] !== id || !ouverte(monde, i, k)) continue;
      const nd = d[i] + (k < 4 ? 5 : 7);
      if (d[j] < 0 || nd < d[j]) { d[j] = nd; file.push(j); }
    }
  }
  for (let i = 0; i < monde.N; i++) if (d[i] >= 0) out[i] = d[i] / 5;
  return out;
}

/** Morceaux du corps (par des pas ouverts) : nombre, taille du plus grand, et gisements (disque) qu'il touche. */
export function grandeComposante(monde, org, nutriment = -1) {
  const comp = new Int32Array(monde.N).fill(-1), id = org.id, tailles = [];
  let meilleur = -1;
  for (let a = 0; a < org.n; a++) {
    const i0 = org.liste[a]; if (comp[i0] >= 0) continue;
    const c = tailles.length, pile = [i0]; comp[i0] = c; let t = 0;
    while (pile.length) {
      const i = pile.pop(); t++;
      for (let k = 0; k < 8; k++) { const j = i + monde.voisin[k]; if (monde.proprio[j] === id && comp[j] < 0 && ouverte(monde, i, k)) { comp[j] = c; pile.push(j); } }
    }
    tailles.push(t); if (meilleur < 0 || t > tailles[meilleur]) meilleur = c;
  }
  const dans = new Uint8Array(monde.N);
  for (let i = 0; i < monde.N; i++) if (comp[i] === meilleur && meilleur >= 0) dans[i] = 1;
  return { morceaux: tailles.length, taille: meilleur >= 0 ? tailles[meilleur] : 0, gisements: gisementsTouches(monde, dans, 0, nutriment), dans };
}

/** Part des cellules dont les huit voisines sont aussi au corps (un corps clairsemé, fait de branches fines, en a peu). */
export function partInterieure(monde, org) {
  let n = 0;
  for (let a = 0; a < org.n; a++) {
    const i = org.liste[a]; let tous = 1;
    for (let d = 0; d < 8; d++) if (monde.proprio[i + monde.voisin[d]] !== org.id) { tous = 0; break; }
    n += tous;
  }
  return org.n ? n / org.n : 0;
}

/**
 * Arêtes de tronc candidates à la coupe (expérience 5 du prototype) : veines épaisses hors des gisements et à plus de
 * 3 cases du cœur, de la plus chargée à la moins chargée (flux net de sucre) ; la première « boucle » (une fois coupée
 * avec le rayon `rayon`, tous les gisements restent reliés au cœur par des veines épaisses) et le premier « pont ».
 */
export function candidatsCoupe(monde, org, rayon) {
  const L = monde.L, id = org.id, rel0 = reliesEpais(monde, org).gisements, c = celluleCoeur(org), cx = c % L, cy = (c / L) | 0, l = [];
  const nourrie = i => { for (let k = 0; k < monde.K; k++) if (monde.reserve[k][i] > 0) return true; return false; };
  for (let a = 0; a < org.n; a++) {
    const i = org.liste[a];
    for (const d of [0, 2, 4, 6]) {     // les quatre arêtes que porte la cellule : Est, Sud, Sud-Est, Sud-Ouest
      const j = i + monde.voisin[d], s = arete(monde, i, d);
      if (monde.proprio[j] !== id || monde.D[s] < SEUIL || nourrie(i) || nourrie(j)) continue;
      // (loin de tout cœur, de départ ou provisoire : la commande couper refuse une coupe qui touche un cœur, raison « cœur »)
      if (org.etat.coeurs.some(H => H.cellule >= 0 && Math.max(Math.abs(i % L - H.cellule % L), Math.abs(((i / L) | 0) - ((H.cellule / L) | 0))) <= 3)) continue;
      l.push([Math.abs(monde.Qm[0][s]), i, j]);
    }
  }
  l.sort((p, q) => q[0] - p[0] || p[1] - q[1] || p[2] - q[2]);
  const out = { pont: null, boucle: null };
  for (const [q, i, j] of l) {
    if (out.pont && out.boucle) break;
    const x0 = i % L, y0 = (i / L) | 0, x1 = j % L, y1 = (j / L) | 0;
    const rel = reliesEpais(monde, org, zoneCoupe(monde, org, x0, y0, x1, y1, rayon)).gisements;
    const classe = rel0.every(g => rel.includes(g)) ? 'boucle' : 'pont';
    if (!out[classe]) out[classe] = { x0, y0, x1, y1, flux: q, perdus: rel0.filter(g => !rel.includes(g)).length };
  }
  return out;
}

/** Flux net lissé de sucre de la cellule x vers sa voisine de direction d (signé : positif de x vers la voisine). */
export function fluxVers(monde, x, d) { const e = arete(monde, x, d); return (d & 1) === 0 ? monde.Qm[0][e] : -monde.Qm[0][e]; }

/** Route de veines épaisses de a à b hors du masque (la plus courte en pas) : liste des pas [x, d], ou null. */
export function routeEpaisse(monde, org, a, b, masque) {
  const prec = new Int32Array(monde.N).fill(-2), pd = new Int8Array(monde.N), file = [a]; prec[a] = -1;
  for (let h = 0; h < file.length && prec[b] === -2; h++) {
    const i = file[h];
    for (let d = 0; d < 8; d++) {
      const j = i + monde.voisin[d];
      if (prec[j] !== -2 || monde.proprio[j] !== org.id || masque[j] || monde.D[arete(monde, i, d)] < SEUIL) continue;
      prec[j] = i; pd[j] = d; file.push(j);
    }
  }
  if (prec[b] === -2) return null;
  const pas = []; for (let j = b; j !== a; j = prec[j]) pas.push([prec[j], pd[j]]);
  return pas.reverse();
}

/**
 * Les deux bouts, hors de la zone de coupe (masque), du tronc qui passe par l'arête i → j : depuis son extrémité amont
 * (d'où vient le flux net), on remonte le flux de veine épaisse en veine épaisse ; depuis l'aval, on le descend.
 * Rend { amont, aval } (−1 si le tronc s'arrête dans la zone).
 */
export function boutsDuTronc(monde, org, i, j, masque) {
  let d0 = -1; for (let d = 0; d < 8; d++) if (i + monde.voisin[d] === j) d0 = d;
  const q = fluxVers(monde, i, d0), haut = q > 0 ? i : j, bas = q > 0 ? j : i;
  const suivre = (k, exclu, monte) => {
    let cur = k; const vu = new Set([k, exclu]);
    for (let s = 0; s < 8 && masque[cur]; s++) {
      let best = -1, bq = 0;
      for (let d = 0; d < 8; d++) {
        const v = cur + monde.voisin[d];
        if (monde.proprio[v] !== org.id || vu.has(v) || monde.D[arete(monde, cur, d)] < SEUIL) continue;
        const f = monte ? -fluxVers(monde, cur, d) : fluxVers(monde, cur, d); if (f > bq) { bq = f; best = v; }
      }
      if (best < 0) return -1;
      vu.add(best); cur = best;
    }
    return masque[cur] ? -1 : cur;
  };
  return { amont: suivre(haut, bas, true), aval: suivre(bas, haut, false) };
}

/**
 * Une vraie boucle et un pont, sur le même instantané (veines épaisses hors des gisements et à plus de 3 cases du cœur,
 * de la plus chargée à la moins chargée) : la « boucle » est la première dont la veine est sur un cycle de veines
 * épaisses (une fois la zone de coupe ôtée, une route de veines épaisses relie encore les deux bouts du tronc : la route
 * de contournement, rendue avec elle) et qui ne délie aucun gisement ; le « pont », la première dont la coupe délie au
 * moins un gisement. Une coupe qui ne délie rien sans être sur un cycle (une branche sans issue) n'est ni l'une ni l'autre.
 * choix « epaisseur » (correction 4 du lot A, point 6) : la boucle retenue est la plus épaisse (D de la veine coupée le
 * plus grand ; à égalité, la première dans l'ordre des flux) parmi toutes les vraies boucles de l'instantané, et non la
 * première dans l'ordre des flux. Les veines à 3 cases ou moins de tout cœur (provisoires compris) sont écartées.
 */
export function boucleEtPont(monde, org, rayon, routeMax = Infinity, choix = 'flux') {
  const L = monde.L, id = org.id, rel0 = reliesEpais(monde, org).gisements, l = [];
  const coeurs = org.etat.coeurs.filter(H => H.cellule >= 0).map(H => [H.cellule % L, (H.cellule / L) | 0]);
  const nourrie = i => { for (let k = 0; k < monde.K; k++) if (monde.reserve[k][i] > 0) return true; return false; };
  for (let a = 0; a < org.n; a++) {
    const i = org.liste[a];
    for (const d of [0, 2, 4, 6]) {
      const j = i + monde.voisin[d], s = arete(monde, i, d);
      if (monde.proprio[j] !== id || monde.D[s] < SEUIL || nourrie(i) || nourrie(j)) continue;
      // (à plus de 3 cases de tout cœur, provisoires compris, comme candidatsCoupe)
      if (coeurs.some(([cx, cy]) => Math.max(Math.abs(i % L - cx), Math.abs(((i / L) | 0) - cy)) <= 3)) continue;
      l.push([Math.abs(monde.Qm[0][s]), i, j, monde.D[s]]);
    }
  }
  l.sort((p, q) => q[0] - p[0] || p[1] - q[1] || p[2] - q[2]);
  const out = { pont: null, boucle: null }, epaisse = choix === 'epaisseur';
  let dBoucle = -Infinity;
  for (const [q, i, j, D] of l) {
    if (out.pont && out.boucle && !epaisse) break;
    if (epaisse && out.pont && D <= dBoucle) continue;   // (seule une veine plus épaisse remplace la boucle retenue)
    const x0 = i % L, y0 = (i / L) | 0, x1 = j % L, y1 = (j / L) | 0, masque = zoneCoupe(monde, org, x0, y0, x1, y1, rayon);
    const rel = reliesEpais(monde, org, masque).gisements, perdus = rel0.filter(g => !rel.includes(g)).length;
    const b = boutsDuTronc(monde, org, i, j, masque);
    const route = b.amont >= 0 && b.aval >= 0 ? routeEpaisse(monde, org, b.amont, b.aval, masque) : null;
    const classe = perdus > 0 ? 'pont' : route && route.length <= routeMax ? 'boucle' : null;
    if (classe === 'boucle' && epaisse && D > dBoucle) { out.boucle = { x0, y0, x1, y1, flux: q, perdus, route, D }; dBoucle = D; }
    else if (classe && !out[classe]) out[classe] = { x0, y0, x1, y1, flux: q, perdus, route, D };
  }
  return out;
}
