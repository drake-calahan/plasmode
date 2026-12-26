// PLASMODE v2 — les estimateurs des rivales (cahier du jalon 2, § 3.10.8 ; lot R, tâche 2), partagés avec l'expert (lot L).
// Les gains sont en S sur 10 pouls, rangés [g_V, g_E, g_P, g_R, g_F] (Voracité, Expansion, Prudence, Rancune, Flair : les
// colonnes FE_VORACITE à FE_FLAIR du champ 25). Les constantes sont des données (donnees.js).
//
// La rivale ne lit que ses cellules révélées (revele[r]) et son propre état : une cellule étrangère qu'elle ne voit pas ne
// bloque pas d_r et n'entre dans aucun gain (J2-12 e). Les murs sont la carte, connue (Choix).
//
// d_r(c) : distance du § 0 (chanfrein 5-7 ; Dijkstra à tas indexé sur les longueurs bruitées quand b > 0) des cellules de r
// à c, les murs et les cellules étrangères vues bloquant, bornée à 60 cellules (∞ au-delà) ; t(c) = d_r(c)/v pouls.
// preparerEstimateurs(monde, o) la calcule et ouvre une session : les appels d'estimer qui suivent, pour o et au même tic,
// la reprennent sans la recalculer, jusqu'à invaliderEstimateurs(monde) (la décision d'une rivale la ferme à sa fin). Hors
// d'une session (l'expert du lot L, ou après toute modification du monde), estimer la recalcule à chaque appel : elle ne
// lit jamais un d_r périmé (contre-épreuve du lot R, D10).
// Cahier du jalon 2, § 0.10, décision 57 : d_r est recalculée sans état gardé, à chaque décision (tic ≡ 2 mod 10, donc
// au moins une fois par pouls) ; elle ne deviendrait un état déclaré que si J2-12 g manquait au banc.
//
// Choix de formalisation (la révision 3 nomme chaque estimateur sans l'écrire ; le cahier écrit la formule, les points
// laissés ouverts sont tranchés ici et signalés au directeur dans docs/v2/j2/lot-r.md) :
// - Appel d'étendue : « cellules à ≤ 6 de c » est le disque euclidien de rayon 6 (113 cellules), hors murs, hors des
//   cellules de r et de son territoire.
// - Appel de flair : les taches comptées sont celles des gisements non épuisés, non révélés à r, qui ont une tache floue
//   (sansTache 0), dont le centre est à ≤ 10·v cellules (euclidiennes) du centre de la tache candidate, elle comprise.
// - Rétracter : la branche est l'empreinte donnée par l'appelant (candidat.cellules) ; entretien = e/10 S par cellule et
//   par pouls ; revenu = q_ref·richesse de chaque gisement non vide qu'une cellule de la branche touche ; g_P = 10 ×
//   max(0 ; entretien − revenu).
// - Morsure : le couloir estimé est l'ensemble des cellules vues du joueur à ≤ 3 cellules (euclidiennes) de la cible qui
//   touchent r ; F_i = mordant·γM·max(0 ; φ_S,i − φM) pour une cellule i de r, partagée entre ses k_i voisines
//   étrangères (f_ij = F_i, sans division, si le bit 2 de REGLAGE_CONTACT.force est posé, comme contact.js) ;
//   N^M_j = Σ_i f_ij − F_j, F_j = mordant·γ·max(0 ; φ_S,j − φM) ; R_j = r0·m_j·paroi·(0,5 + s_j) ; perte sur 10 pouls
//   (60 pas) min(m_j ; 60·kC·max(0 ; N^M_j − R_j)/paroi^e) ; r0, kC, mordant, force et e (paroiPerte) lus dans
//   REGLAGE_CONTACT, la règle qui se joue (décision 74 (d) du cahier du jalon 2, défaut 25 de la contre-épreuve du lot
//   corps ; avant, les constantes du cahier, r0 1 et kC 0,1, sans mordant ni paroi au dénominateur) ; γ, γM et φM restent
//   des données ; matière par unité de m = 1 + Σ_k réserve_k/m. « Tombe dans 10 pouls ou moins » : champ 21 (contactN)
//   de 1 à 10 sur une cellule de r.
// - Coupe étrangère : cellules ôtées à < 1,5 du segment (jamais un cœur) ; déliées : cellules vues du joueur que la
//   recherche depuis ses cœurs vus, à travers ses cellules vues non ôtées, n'atteint plus.
// - Poussée sur une épingle d'étendue : g_E = e × (cellules hors territoire à ≤ 6) × (max(0 ; 10 − t/2) − max(0 ; 10 − t))/10
//   (le gain d'étendue n'a pas de terme de temps : celui-ci est le temps gagné, Choix).
// - Cran : R_iso est donné par l'appelant (candidat.valeur, des structures de r) ; E_veines = e/10 × cellules de r, par
//   pouls ; le genre de la feuille d'un cran est 9 (GENRE_CRAN, le code cran de la feuille : décision 45).

import { DONNEES_RIVALES } from './donnees.js';
import { creerDistances, LOIN, PAS } from '../distances.js';
import { GENRES_INTENTION } from '../trame-format.js';
import { gisementRevele, tache } from '../sol.js';
import { REGLAGE_CONTACT } from '../contact.js';

const D = DONNEES_RIVALES.estimateurs, C = D.contact;
const H = D.horizon, V0 = D.v, MAXD = D.portee * PAS;
/** Genre d'un cran dans la feuille de la rivale (le code cran de GENRES_INTENTION, décision 45). */
export const GENRE_CRAN = GENRES_INTENTION.cran;
export const G_V = 0, G_E = 1, G_P = 2, G_R = 3, G_F = 4;
const RANG_CRAN = c => (c === 1 ? 0 : c === 2 ? 1 : 2);

/** Un candidat neuf (forme fixe : les candidats de la décision sont pris d'une réserve, sans allocation au tic). */
export function nouveauCandidat() {
  return { genre: 0, cible: -1, x: -1, y: -1, x1: -1, y1: -1, valeur: 0, cellules: null, n: 0, id: null, rang: 0, U: 0, prix: 0 };
}

// tableaux de travail, alloués au premier appel (la chauffe)
function travail(monde) {
  let T = monde.travail.estim;
  if (T) return T;
  const N = monde.N;
  T = monde.travail.estim = {
    calc: creerDistances(monde.L, monde.H), bloque: new Uint8Array(N), sources: new Int32Array(N), o: -1, tic: -1, session: 0,
    t1: { cx: 0, cy: 0, rayon: 0, classe: 0 }, t2: { cx: 0, cy: 0, rayon: 0, classe: 0 },
    file: new Int32Array(N), vu: new Uint8Array(N), ote: new Uint8Array(N), otees: new Int32Array(N), gis: new Int32Array(64),
  };
  return T;
}

/**
 * Calcule d_r pour la rivale o (cellules de o comme sources ; murs et cellules étrangères vues bloquent) et ouvre une
 * session : estimer la reprend pour o au même tic, sans la recalculer, jusqu'à invaliderEstimateurs.
 */
export function preparerEstimateurs(monde, o) {
  calculerDr(monde, o);
  travail(monde).session = 1;
}

/** Ferme la session ouverte par preparerEstimateurs : le prochain appel d'estimer recalcule d_r (le monde a pu changer). */
export function invaliderEstimateurs(monde) {
  const T = monde.travail.estim;
  if (T) T.session = 0;
}

// d_r de la rivale o sur l'état présent du monde
function calculerDr(monde, o) {
  const T = travail(monde), org = monde.organismes[o], bloque = T.bloque, mur = monde.mur, proprio = monde.proprio, revele = org.revele;
  // les murs, puis les cellules vues des autres organismes
  bloque.set(mur);
  const O = monde.organismes;
  for (let q = 1; q < O.length; q++) {
    if (q === o) continue;
    const lq = O[q].liste, nq = O[q].n;
    for (let a = 0; a < nq; a++) { const i = lq[a]; if (revele[i] !== 0) bloque[i] = 1; }
  }
  // sources : les cellules de r qui ont une voisine hors de r ; ses cellules intérieures bloquent (d_r y vaut 0 : 
  // distanceRivale) — la recherche ne les parcourt pas
  const liste = org.liste, n = org.n, s = T.sources, voisin = monde.voisin;
  let ns = 0;
  for (let a = 0; a < n; a++) {
    const i = liste[a];
    let bord = 0;
    // (revele d'abord : une cellule cachée à o n'est pas lue, et n'est pas à o, ses cellules lui étant révélées ; même
    // résultat, et l'expert du lot L ne lit rien de caché)
    for (let d = 0; d < 8; d++) { const j = i + voisin[d]; if (revele[j] === 0 || proprio[j] !== o) { bord = 1; break; } }
    if (bord === 1) s[ns++] = i; else bloque[i] = 1;
  }
  T.calc.calculer(bloque, s, ns, MAXD, monde.bruitLongueur > 0 ? monde.facteurLongueur : null);
  T.o = o; T.tic = monde.tic;
}

/** d_r(i) en cellules, du dernier calcul (0 sur une cellule de r ; Infinity au-delà de 60 cellules ou hors d'atteinte). */
export function distanceRivale(monde, i) {
  const T = travail(monde);
  // (revele d'abord : une cellule cachée à T.o n'est pas la sienne ; même résultat, rien de caché n'est lu)
  if (monde.organismes[T.o].revele[i] === 1 && monde.proprio[i] === T.o) return 0;
  const d = T.calc.dist[i];
  return d >= LOIN || d > MAXD ? Infinity : d / PAS;
}

const prixAppel = d => 3 * D.e * d + 5 * Math.min(H, d / V0);
const gainGisement = (f, d, v) => Math.min(f.reste, D.qRef * f.richesse * Math.max(0, H - d / v));

// cellules à ≤ 6 de (x, y), dans la maille, hors murs, hors des cellules et du territoire de o
function horsTerritoire(monde, o, x, y) {
  const { L, mur, proprio, territoire } = monde, R = D.rayonEtendue, R2 = R * R;
  let n = 0;
  for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
    if (dx * dx + dy * dy > R2) continue;
    const X = x + dx, Y = y + dy; if (X < 1 || Y < 1 || X >= L - 1 || Y >= monde.H - 1) continue;
    const i = Y * L + X;
    if (mur[i] === 0 && proprio[i] !== o && territoire[i] !== o) n++;
  }
  return n;
}

// le gain de Rancune : la matière que l'adversaire visé q a prise à r dans le lieu (sa prise par paire, décision 101 e du
// J3 ; forme d'avant, lot R1 : « org.etatJ2.prise », la matière prise par le joueur seul), × 1 si une cellule de r au
// contact tombe dans 10 pouls ou moins, × 0,5 sinon
function rancune(monde, org, q) {
  const liste = org.liste, n = org.n, cN = monde.contactN;
  let tombe = 0;
  for (let a = 0; a < n; a++) { const v = cN[liste[a]]; if (v >= 1 && v <= 10) { tombe = 1; break; } }
  return org.etatJ2.prise[q] * (tombe === 1 ? 1 : 0.5);
}

// le pas d de i vers sa voisine est-il ouvert ? (une diagonale est fermée si une cellule de coin est un mur)
const ouvert = (monde, i, d) => (monde.mur[i + monde.pasX[d]] | monde.mur[i + monde.pasY[d]]) === 0;

// Morsure : 0,5 × Σ sur le couloir de min(m ; 60·kC·max(0 ; N^M − R)/paroi^e) × matière par unité de m (REGLAGE_CONTACT)
function voraciteMorsure(monde, o, q, j) {
  const { L, proprio, voisin, m, sat } = monde, phi = monde.phi[0], revele = monde.organismes[o].revele, paroi = monde.organismes[q].etatJ2.paroi;
  const xj = j % L, yj = (j - xj) / L, R = D.rayonCouloir, R2 = R * R;
  const r0 = REGLAGE_CONTACT.r0, kC = REGLAGE_CONTACT.kC, mordant = REGLAGE_CONTACT.mordant, sansK = (REGLAGE_CONTACT.force & 2) === 2;
  const ePerte = REGLAGE_CONTACT.paroiPerte, pe = ePerte === 0 ? 1 : ePerte === 1 ? paroi : paroi * paroi;
  let somme = 0;
  for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
    if (dx * dx + dy * dy > R2) continue;
    const X = xj + dx, Y = yj + dy; if (X < 1 || Y < 1 || X >= L - 1 || Y >= monde.H - 1) continue;
    const c = Y * L + X;
    if (revele[c] === 0 || proprio[c] !== q) continue;
    let NM = 0, touche = 0;
    for (let d = 0; d < 8; d++) {
      const a = c + voisin[d]; if (!ouvert(monde, c, d) || revele[a] === 0 || proprio[a] !== o) continue;
      touche = 1;
      let k = 0;
      for (let e = 0; e < 8; e++) { if (!ouvert(monde, a, e)) continue; const b = a + voisin[e], p = proprio[b]; if (p !== 0 && p !== o) k++; }
      if (k > 0) NM += mordant * C.gammaM * Math.max(0, phi[a] - C.phiM) / (sansK ? 1 : k);
    }
    if (touche === 0) continue;
    const mc = m[c]; if (!(mc > 0)) continue;
    const Fc = mordant * C.gamma * Math.max(0, phi[c] - C.phiM), Rc = r0 * mc * paroi * (0.5 + sat[c]);
    let reserve = 0; for (let k = 0; k < monde.K; k++) reserve += monde.provision[k][c];
    somme += Math.min(mc, 60 * kC * Math.max(0, NM - Fc - Rc) / pe) * (1 + reserve / mc);
  }
  return 0.5 * somme;
}

// coupe étrangère : cellules vues de q déliées de ses cœurs vus par le segment (x0, y0)–(x1, y1)
function deliees(monde, o, q, x0, y0, x1, y1) {
  const T = travail(monde), { L, proprio, voisin, tissu } = monde, revele = monde.organismes[o].revele, Q = monde.organismes[q];
  const ote = T.ote, otees = T.otees, vu = T.vu, file = T.file, r = D.rayonCoupe, r2 = r * r;
  const ux = x1 - x0, uy = y1 - y0, uu = ux * ux + uy * uy;
  const xa = Math.max(1, Math.floor(Math.min(x0, x1) - r)), xb = Math.min(L - 2, Math.ceil(Math.max(x0, x1) + r));
  const ya = Math.max(1, Math.floor(Math.min(y0, y1) - r)), yb = Math.min(monde.H - 2, Math.ceil(Math.max(y0, y1) + r));
  let no = 0;
  for (let Y = ya; Y <= yb; Y++) for (let X = xa; X <= xb; X++) {
    const i = Y * L + X; if (revele[i] === 0 || proprio[i] !== q || tissu[i] === 1) continue;
    let t = uu > 0 ? ((X - x0) * ux + (Y - y0) * uy) / uu : 0; t = t < 0 ? 0 : t > 1 ? 1 : t;
    const ex = X - x0 - t * ux, ey = Y - y0 - t * uy;
    if (ex * ex + ey * ey < r2) { ote[i] = 1; otees[no++] = i; }
  }
  // recherche depuis les cœurs vus de q
  let nf = 0, lu = 0;
  const cs = Q.etat.coeurs;
  for (let k = 0; k < cs.length; k++) { const i = cs[k].cellule; if (i >= 0 && revele[i] === 1 && proprio[i] === q && ote[i] === 0 && vu[i] === 0) { vu[i] = 1; file[nf++] = i; } }
  // (décision 196, prototype) sans cœur vu, dans une ouverture à `amont` : depuis sa cellule vue la plus proche de l'endroit d'où est parti le joueur
  if (nf === 0 && q === 1 && enAmont(monde)) {
    const s = plusProcheDuDepart(monde, Q, revele, ote); if (s >= 0) { vu[s] = 1; file[nf++] = s; }
  }
  while (lu < nf) {
    const i = file[lu++];
    for (let d = 0; d < 8; d++) {
      const j = i + voisin[d];
      if (revele[j] === 0 || proprio[j] !== q || ote[j] === 1 || vu[j] === 1 || !ouvert(monde, i, d)) continue;
      vu[j] = 1; file[nf++] = j;
    }
  }
  let vues = 0;
  const liste = Q.liste, n = Q.n;
  for (let a = 0; a < n; a++) vues += revele[liste[a]];
  for (let a = 0; a < nf; a++) vu[file[a]] = 0;
  for (let a = 0; a < no; a++) ote[otees[a]] = 0;
  return no === 0 ? 0 : vues - nf - no;
}

/** (Décision 196, prototype) L'ouverture de la partie compte-t-elle une coupe depuis l'endroit d'où est parti le joueur ? */
function enAmont(monde) {
  const c = monde.etatJ2.lieu.ouverture; if (monde.etatJ2.lieu.roue200 !== undefined) for (const r of monde.organismes) if (r && r.etatJ2 && r.etatJ2.roue !== undefined && r.etatJ2.roue.conduite >= 2) return true;
  return c !== undefined && DONNEES_RIVALES.ouvertures[c - 1].amont;
}
function plusProcheDuDepart(monde, Q, revele, ote) {
  const L = monde.L, d = monde.etatJ2.lieu.departJoueur, liste = Q.liste; let m = -1, dm = 0;
  for (let a = 0; a < Q.n; a++) {
    const i = liste[a]; if (revele[i] === 0 || ote[i] === 1) continue;
    const x = i % L - d.x, y = (i - i % L) / L - d.y, e = x * x + y * y; if (m < 0 || e < dm || (e === dm && i < m)) { m = i; dm = e; }
  }
  return m;
}

/**
 * Les 5 g_p (S sur 10 pouls) du `candidat` pour la rivale o, dans `sortie` (Float64Array(5), ordre V, E, P, R, F) ; rend
 * le prix du candidat en S (Infinity : candidat hors d'atteinte). Le candidat (nouveauCandidat) porte genre (codes du
 * champ 24, GENRE_CRAN pour un cran), cible, x, y (et x1, y1 pour une coupe), valeur (R_iso d'un cran), cellules et n
 * (la branche d'un Rétracter).
 */
export function estimer(monde, o, candidat, sortie) {
  // sans candidat (la souche du § 3.11 essayée à vide) : rien à estimer, rien ne change
  if (candidat === null || typeof candidat !== 'object') { for (let p = 0; p < 5; p++) sortie[p] = 0; return Infinity; }
  estimerCandidat(monde, o, candidat, sortie);
  return candidat.prix;
}

/**
 * Comme estimer, pour un candidat non nul : écrit son prix dans candidat.prix et ne rend rien (un nombre à virgule rendu
 * par une fonction non incorporée serait mis en boîte : la décision des rivales n'alloue rien ; contre-épreuve, D9r).
 */
export function estimerCandidat(monde, o, candidat, sortie) {
  for (let p = 0; p < 5; p++) sortie[p] = 0;
  const T = travail(monde);
  if (T.session !== 1 || T.o !== o || T.tic !== monde.tic) { calculerDr(monde, o); T.session = 0; }
  const org = monde.organismes[o], L = monde.L, c = candidat, G = GENRES_INTENTION;
  switch (c.genre) {
    case G.appelGisement: {
      const f = monde.etat.gisements[c.cible], d = distanceRivale(monde, c.y * L + c.x);
      if (!f || d === Infinity) { c.prix = Infinity; return; }
      sortie[G_V] = gainGisement(f, d, V0);
      { c.prix = prixAppel(d); return; }
    }
    case G.appelEtendue: {
      const d = distanceRivale(monde, c.y * L + c.x);
      if (d === Infinity) { c.prix = Infinity; return; }
      sortie[G_E] = D.e * horsTerritoire(monde, o, c.x, c.y);
      { c.prix = prixAppel(d); return; }
    }
    case G.appelFlair: {
      const d = distanceRivale(monde, c.y * L + c.x), Gs = monde.etat.gisements, st = monde.etatJ2.sansTache;
      if (d === Infinity) { c.prix = Infinity; return; }
      const t1 = tache(monde, c.cible, T.t1), R2 = D.rayonFlair * D.rayonFlair;
      let s = 0;
      for (let g = 1; g < Gs.length; g++) {
        if (Gs[g].epuise || gisementRevele(monde, g, org) || st[g] === 1) continue;
        const t2 = tache(monde, g, T.t2), dx = t2.cx - t1.cx, dy = t2.cy - t1.cy;
        if (dx * dx + dy * dy <= R2) s += D.valeursTache[t2.classe];
      }
      sortie[G_F] = 0.1 * s;
      { c.prix = prixAppel(d); return; }
    }
    case G.poussee: {
      const I = org.etat.intentions;
      let e = null;
      for (let a = 0; a < I.length; a++) if (I[a].n === c.cible) { e = I[a]; break; }
      if (e === null) { c.prix = Infinity; return; }
      const i = e.y * L + e.x, d = distanceRivale(monde, i);
      if (d === Infinity) { c.prix = Infinity; return; }
      const g = e.type === 1 ? monde.gisement[i] : 0;
      if (e.type === 1 && g !== 0) { const f = monde.etat.gisements[g]; sortie[G_V] = gainGisement(f, d, 2 * V0) - gainGisement(f, d, V0); }
      else sortie[G_E] = D.e * horsTerritoire(monde, o, e.x, e.y) * (Math.max(0, H - d / (2 * V0)) - Math.max(0, H - d / V0)) / H;
      { c.prix = D.prixPoussee; return; }
    }
    case G.retracter: {
      const cel = c.cellules, n = c.n, m = monde.m, gis = T.gis, Gs = monde.etat.gisements;
      let mat = 0, ng = 0, revenu = 0;
      for (let a = 0; a < n; a++) {
        const i = cel[a]; mat += m[i];
        const g = monde.gisement[i]; if (g === 0) continue;
        let deja = 0; for (let b = 0; b < ng; b++) if (gis[b] === g) { deja = 1; break; }
        if (deja === 1 || ng >= gis.length) continue;
        gis[ng++] = g;
        if (Gs[g].reste > 0) revenu += D.qRef * Gs[g].richesse;
      }
      sortie[G_P] = H * Math.max(0, (D.e / H) * n - revenu);
      { c.prix = 0.2 * mat + D.e * n; return; }
    }
    case G.morsure: {
      const j = c.y * L + c.x;
      sortie[G_R] = rancune(monde, org, c.cible);
      sortie[G_V] = voraciteMorsure(monde, o, c.cible, j);
      { c.prix = D.prixMorsure; return; }
    }
    case G.coupeEtrangere: {
      sortie[G_R] = rancune(monde, org, c.cible);
      sortie[G_E] = D.e * deliees(monde, o, c.cible, c.x, c.y, c.x1, c.y1);
      { c.prix = D.prixCoupe; return; }
    }
    case GENRE_CRAN: {
      const r0 = RANG_CRAN(org.etat.cran), r1 = RANG_CRAN(c.cible), P = D.partPonts, Lc = D.longueurCran;
      const Ev = (D.e / H) * org.n, delta = H * Ev * (Lc[r1] - Lc[r0]) / Lc[r0];
      sortie[G_P] = c.valeur * (P[r0] - P[r1]) / P[r0] + Math.max(0, -delta);
      { c.prix = Math.max(0, delta); return; }
    }
    default: { c.prix = Infinity; return; }
  }
}

/**
 * La part Poussée d'un raid (lot R9 du J3, partie 2 § 2.8) : les g_p d'une Poussée de o vers la cellule (x, y), qui n'est
 * pas encore une épingle (l'épingle du raid se pose à l'annonce), dans `sortie` ; la formule de la Poussée sur une épingle
 * d'étendue (g_E, le temps gagné), le prix d'une Poussée. Rend le prix (Infinity : hors d'atteinte). (Écrite ici plutôt
 * que par estimerCandidat, qui lit l'épingle dans les intentions de o.)
 */
export function estimerPousseeRaid(monde, o, x, y, sortie) {
  for (let p = 0; p < 5; p++) sortie[p] = 0;
  const T = travail(monde);
  if (T.session !== 1 || T.o !== o || T.tic !== monde.tic) { calculerDr(monde, o); T.session = 0; }
  const d = distanceRivale(monde, y * monde.L + x);
  if (d === Infinity) return Infinity;
  sortie[G_E] = D.e * horsTerritoire(monde, o, x, y) * (Math.max(0, H - d / (2 * V0)) - Math.max(0, H - d / V0)) / H;
  return D.prixPoussee;
}
