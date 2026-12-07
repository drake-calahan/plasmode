// Aides des essais des structures : mondes dessinés à la main (vérité connue), graphe maillé, parcours de passes.
// Un monde dessiné a les règles du corps installées (champs, étape des structures) mais on n'appelle jamais avancer() :
// les veines sont posées à la main (conductance D et débit lissé Qm sur les arêtes), le temps avance de 10 tics par
// passe et l'étape des structures est appelée directement. Les seuils sont ceux du prototype (Dmax = 400 : 8 / 4).

import { creerMonde, arete as areteMonde, VX, VY } from '../src/logique/monde.js';
import { installerRegles } from '../src/logique/regles.js';
import { creerCorps, naitre, mourir, nouveauCoeur } from '../src/logique/corps.js';
import { poserGisement } from '../src/logique/sol.js';
import { passeStructures, lireStructures, tableauDeBord } from '../src/logique/structures/index.js';
import { groupesSepares } from '../src/logique/structures/coupes.js';
import assert from 'node:assert/strict';

/** Un monde dessiné : { monde, org, X (tableaux de travail des structures), evenements (structures, cumulés) }. */
export function mondeDessin({ L = 80, H = 60, options = {}, Dmax = 400 } = {}) {
  const monde = creerMonde({ largeur: L, hauteur: H, graine: 1 });
  installerRegles(monde, { structures: options });
  const org = creerCorps(monde, { nom: 'essai', joueur: true, surcharges: { Dmax } });
  return { monde, org, X: monde.travail.structures, evenements: [] };
}
export function vivant(d, x, y) { const { monde, org } = d, i = y * monde.L + x; if (!monde.proprio[i] && !monde.mur[i]) naitre(monde, org, i, 1); return i; }
/** Pose la conductance D et le débit lissé Q (nutriment 0) sur l'arête entre les cellules voisines a et b. */
export function poserArete(d, a, b, D, Q = 0) {
  const { monde } = d, L = monde.L, dx = b % L - a % L, dy = ((b / L) | 0) - ((a / L) | 0);
  for (let k = 0; k < 8; k++) if (VX[k] === dx && VY[k] === dy) { const e = areteMonde(monde, a, k); monde.D[e] = D; monde.Qm[0][e] = Q; return e; }
  throw new Error('poserArete : cellules non voisines');
}
export function ligne(x0, y0, x1, y1) {
  const pts = [], n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
  for (let t = 0; t <= n; t++) pts.push([Math.round(x0 + (x1 - x0) * t / (n || 1)), Math.round(y0 + (y1 - y0) * t / (n || 1))]);
  return pts;
}
/** Veine : ligne brisée 8-connexe de cellules vivantes, conductance D et débit Q sur les arêtes consécutives. */
export function veine(d, sommets, D = 40, Q = 1) {
  let prec = -1; const cells = [];
  for (let s = 0; s + 1 < sommets.length; s++) for (const [x, y] of ligne(...sommets[s], ...sommets[s + 1])) {
    const i = vivant(d, x, y); if (i === prec) continue; if (prec >= 0) poserArete(d, prec, i, D, Q); prec = i; cells.push(i);
  }
  return cells;
}
/** Gisement (disque de rayon r) posé sous des cellules vivantes ; rend son numéro. */
export function grain(d, x, y, r = 2, q = 50) {
  const n = poserGisement(d.monde, { k: 0, x, y, rayon: r, quantite: q, richesse: 1.5, odorat: 0 });
  for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (dx * dx + dy * dy <= r * r) vivant(d, x + dx, y + dy);
  return n;
}
export function mur(d, x, y, r) { const { monde } = d; for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (dx * dx + dy * dy <= r * r) monde.mur[(y + dy) * monde.L + x + dx] = 1; }
export function tissu(d, x0, y0, x1, y1) { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) vivant(d, x, y); }
export function tuer(d, i) { if (d.monde.proprio[i]) mourir(d.monde, d.org, i); }
/** Le cœur de départ (coeurs[0], créé s'il n'existe pas) sur (x, y) : la cellule seulement (aucune règle n'est jouée). */
export function coeur(d, x, y) { const cs = d.org.etat.coeurs; if (cs.length === 0) cs.push(nouveauCoeur(d.monde.K)); cs[0].cellule = y * d.monde.L + x; }

/** n passes (une seconde de jeu entre deux) ; `avant(k)` avant chaque passe ; rend les structures visibles et le tableau. */
export function passer(d, n = 12, avant = null) {
  const { monde } = d;
  for (let k = 0; k < n; k++) {
    monde.tic += 10; if (avant) avant(k);
    passeStructures(monde);
    for (const e of monde.evenements) if (e.type === 'structure') d.evenements.push(e);
    monde.evenements.length = 0;
  }
  return lire(d);
}
export function lire(d) {
  const s = [], n = lireStructures(d.monde, d.org, s);
  return { structures: s.slice(0, n), tableau: tableauDeBord(d.monde, d.org, {}) };
}
export const parType = (r, type) => r.structures.filter(s => s.type === type);

/**
 * Graphe maillé (outil dense.mjs du contradicteur, porté) : corps en disque de rayon R au centre d'une maille L × H,
 * veines en quadrillage de pas S (D = 40, Q = 1), un gisement carré 3 × 3 tous les G croisements (dans le disque de rayon R − 4),
 * cœur au centre. `basculer(n)` ouvre ou ferme n arêtes de veine tirées au sort (PRNG entier, comme l'original).
 */
export function mondeMaille({ L = 240, H = 180, R = 56, S = 6, G = 2, options = {}, graine = 12345 } = {}) {
  const d = mondeDessin({ L, H, options }), { monde } = d, cx = L >> 1, cy = H >> 1;
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < L - 1; x++) if ((x - cx) * (x - cx) + (y - cy) * (y - cy) <= R * R) vivant(d, x, y);
  const aretes = [];
  for (let y = cy - R; y <= cy + R; y++) for (let x = cx - R; x <= cx + R; x++) {
    const i = y * L + x; if (monde.proprio[i] !== d.org.id) continue;
    if ((y - cy) % S === 0 && monde.proprio[i + 1] === d.org.id) aretes.push([i, i + 1]);
    if ((x - cx) % S === 0 && monde.proprio[i + L] === d.org.id) aretes.push([i, i + L]);
  }
  for (const [a, b] of aretes) poserArete(d, a, b, 40, 1);
  let ng = 0;
  if (G > 0) for (let ky = -Math.floor(R / S); ky <= Math.floor(R / S); ky++) for (let kx = -Math.floor(R / S); kx <= Math.floor(R / S); kx++) {
    if ((kx % G) || (ky % G)) continue; const x = cx + kx * S, y = cy + ky * S;
    if ((x - cx) * (x - cx) + (y - cy) * (y - cy) > (R - 4) * (R - 4)) continue;
    const num = poserGisement(monde, { k: 0, x, y, rayon: 1, quantite: 50, richesse: 1.5, odorat: 0 }); ng++;
    for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {      // carré 3 × 3, comme l'original
      const i = (y + dy) * L + x + dx; monde.gisement[i] = num; monde.reserve[0][i] += 50; monde.richesse[0][i] = 1.5;
    }
  }
  coeur(d, cx, cy);
  let s = graine;
  const rnd = () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return s >>> 0; };
  d.aretes = aretes; d.nGisements = ng;
  d.basculer = n => { for (let k = 0; k < n; k++) { const [a, b] = aretes[rnd() % aretes.length]; poserArete(d, a, b, (rnd() & 1) ? 40 : 2, 1); } };
  return d;
}

import { sceneReference, creerJoueurPrototype, boiteRonde, semer, installerVisee } from '../src/logique/scenes.js';

/** PRNG entier du prototype (xorshift32), pour tirer les gisements de la scène avec obstacle comme lui. */
export function prng(graine) { let s = (graine | 0) || 1; return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return s >>> 0; }; }

/**
 * Scène avec obstacle (scénario « obstacle » du prototype, sur le corps porté) : boîte ronde 120 × 90 de rayon 42,
 * obstacle rond de rayon 10 au centre, 9 gisements tirés au sort (le premier à mi-rayon à gauche de l'obstacle), corps
 * de départ sur le premier, joueur scripté. Rend { monde, org, joueur }.
 */
export function sceneObstacle({ graine = 7, bruitLongueur = 0, regles = {}, surcharges = {} } = {}) {
  const L = 120, H = 90, cx = 60, cy = 45, R = 42, ob = 10;
  const monde = creerMonde({ largeur: L, hauteur: H, graine, nutriments: 1, bruitLongueur });
  installerRegles(monde, regles); installerVisee(monde);
  boiteRonde(monde, cx, cy, R);
  for (let y = -ob; y <= ob; y++) for (let x = -ob; x <= ob; x++) if (x * x + y * y <= ob * ob) monde.mur[(cy + y) * L + cx + x] = 1;
  const r = prng(graine * 7919 + 13), grains = [[cx - ((R + ob) >> 1), cy, 2, 60]], dmin = Math.max(12, Math.floor(1.45 * R / 3)); let essais = 0;
  while (grains.length < 9 && essais++ < 20000) {
    const x = cx - R + (r() % (2 * R + 1)), y = cy - R + (r() % (2 * R + 1)), gr = 2 + (r() % 2), q = gr === 3 ? 60 : 50, dx = x - cx, dy = y - cy;
    if (dx * dx + dy * dy > (R - gr - 3) * (R - gr - 3)) continue;
    if (dx * dx + dy * dy < (ob + gr + 3) * (ob + gr + 3)) continue;
    let ok = true; for (const g of grains) if ((g[0] - x) * (g[0] - x) + (g[1] - y) * (g[1] - y) < dmin * dmin) { ok = false; break; }
    if (ok) grains.push([x, y, gr, q]);
  }
  for (const [x, y, rayon, q] of grains) poserGisement(monde, { k: 0, x, y, rayon, quantite: q, richesse: 1.5, odorat: 6 });
  const org = creerCorps(monde, { nom: 'joueur', joueur: true, surcharges });
  org.etat.visee = -1;
  semer(monde, org, grains[0][0], grains[0][1], 2);
  monde.etat.cadre = [16, 1, 105, 90];
  return { monde, org, joueur: creerJoueurPrototype(monde, org) };
}

/**
 * Corps semé en disque (rayon `rayonSemis`) au centre d'une nappe de nourriture finie (rayon `rayonNappe`, `quantite` par
 * cellule) dans une boîte ronde, sans joueur : il pousse, puis meurt quand la nappe est épuisée (graine 5, valeurs par
 * défaut : plus de 7 000 cellules vers 5 000 tics, mort vers 13 500 tics). Rend { monde, org }.
 */
export function sceneCroissance({ graine = 5, quantite = 16, rayonNappe = 45, rayonSemis = 24, regles = {} } = {}) {
  const cote = 2 * rayonNappe + 30, c = cote >> 1;
  const monde = creerMonde({ largeur: cote, hauteur: cote, graine, nutriments: 1 });
  installerRegles(monde, regles); boiteRonde(monde, c, c, rayonNappe + 12);
  poserGisement(monde, { k: 0, x: c, y: c, rayon: rayonNappe, quantite, richesse: 1.5, odorat: 6 });
  const org = creerCorps(monde, { nom: 'nappe', joueur: true });
  semer(monde, org, c, c, rayonSemis, { phi: 1.2, psi: 1 });
  return { monde, org };
}

/** La partie de référence (scène du prototype, joueur scripté). */
export function sceneJeu({ graine = 7, bruitLongueur = 0, regles = {}, surcharges = {} } = {}) {
  const s = sceneReference({ graine, bruitLongueur, regles, surcharges });
  return { ...s, joueur: creerJoueurPrototype(s.monde, s.org) };
}

// ponts et charnières par force brute, avec la définition retenue (docs/v2/structures.md) : une
// charnière est un nœud de l'ossature qui termine une liaison (bout2) et dont le retrait sépare les gisements de sa
// composante (lui excepté) en au moins deux groupes
export function forceBrute(X) {
  const nn = X.nN, ns = X.nS, comps = (sansSeg, sansNoeud) => {
    const uf = Int32Array.from({ length: nn }, (_, i) => i), f = x => { while (uf[x] !== x) x = uf[x] = uf[uf[x]]; return x; };
    for (let s = 0; s < ns; s++) { if (s === sansSeg || X.sA[s] === sansNoeud || X.sB[s] === sansNoeud) continue; uf[f(X.sA[s])] = f(X.sB[s]); }
    return f;
  };
  let nc0 = 0; { const f = comps(-1, -1); for (let v = 0; v < nn; v++) if (f(v) === v) nc0++; }
  const ponts = [], groupes = [];
  for (let s = 0; s < ns; s++) { const f = comps(s, -1); let nc = 0; for (let v = 0; v < nn; v++) if (f(v) === v) nc++; ponts.push(nc > nc0 ? 1 : 0); }
  for (let v = 0; v < nn; v++) {
    if (!X.bout2[v]) { groupes.push(0); continue; }
    const f = comps(-1, v), g = new Set(); for (let u = 0; u < nn; u++) if (u !== v && X.nSite[u] >= 0 && X.comp[u] === X.comp[v]) g.add(f(u));
    groupes.push(g.size);
  }
  return { ponts, groupes };
}
/** Compare les ponts et les groupes séparés par chaque nœud (calculés par Tarjan) à la force brute. */
export function comparerTarjan(X, quoi) {
  const b = forceBrute(X);
  for (let s = 0; s < X.nS; s++) assert.equal(X.pont[s], b.ponts[s], `${quoi} : pont du segment ${s}`);
  for (let v = 0; v < X.nN; v++) assert.equal(groupesSepares(X, v), b.groupes[v], `${quoi} : groupes séparés par le nœud ${v}`);
}
