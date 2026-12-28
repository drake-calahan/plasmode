// PLASMODE v2 — Rendre, ou Rétracter (cahier du jalon 2, § 3.10.5 ; lot 0a, tâche 6).
// `rendre { org, structure }` : la structure doit être une structure visible de org (sinon 16, « structure inconnue »),
// dont l'empreinte ne porte aucune cellule de cœur (sinon 3, « cœur »). La branche aval est l'empreinte de la structure,
// plus les cellules du corps qui ne sont plus reliées à un cœur quand on ôte l'empreinte (la connexité de composerCorps,
// coeur.js : 8 voisines, une diagonale fermée par un mur ou par une cellule d'un autre organisme). Ses cellules sont
// marquées (champ déclaré `rendue`, corps.js) : mC = 0 (cible 0, plus de construction : tissu.js ; plus de pointe, donc plus
// de naissance depuis elles : pointes.js) ; à chaque tic, m ← m − dt·m/τM, τM = 6 s (fonteRendre, point d'appel de
// tissu.js, à la place de la résorption) ; la part RENDRE.recyclage (0,8) de la matière libérée va au stock de la cellule
// (sa réserve, comme le recyclé de la résorption), le reste brûle (la destination de la part non recyclée d'une mort du
// J1) ; sous mMort, la cellule meurt avec ce recyclage de 0,8 (corps.js, leguer). Une branche déjà rendue entièrement
// donne le refus 16. `retracte { org, identite, cellules }` est publié (identite : le numéro de la structure).
// Identité de la structure (**Choix** de ce lot, au directeur) : son identifiant (« VD1 », celui de lireStructures, que
// les rivales passent), ou son numéro quand une seule structure visible le porte (l'écran envoie le numéro du champ 15) ;
// un numéro que portent deux structures visibles de types différents est refusé (16).
// (T2b-1b, décision 191 c) `rendre { org, x, y }` : la branche morte de la cellule touchée (branche.js), le bras qui ne mène à rien, à la place de la branche aval
// d'une structure ; sans elle, ou toute déjà rendue, 18 (« cible invalide »). Le reste est la même règle ; l'identité publiée est 0. Le champ `rendue` y porte le rang
// de la cellule, compté en pas depuis la fourche (1 à RANG_MAX) : le bras meurt par le bout (croissance.js, retenir).
// (T2b-20, décision 257) Sans bras mort là, le bras vivant de la cellule touchée (branche.js, brancheVive) : ce qui est plus loin du cœur qu'elle, d'un seul tenant. Forme d'avant : 18.
// (T3-2, décision 242 b) Une branche rendue par sa structure porte les mêmes rangs. Forme d'avant : 1 partout ; elle fondait partout à la fois, sa racine lâchait et le reste mourait, coupé du cœur (139 parties sur 156).
// `rendre { org, structure, x, y }` : la structure, touchée en (x, y). Si elle passe des deux côtés du cœur, ou le porte, seule sa part du côté touché compte : l'arrière se rend seul (coteTouche).
// Aperçu (§ 5.8 ; décision 45) : apercuRendre rend, pour une structure, les cellules et la matière (S) de sa branche aval,
// 0,8 × (1 − e^−3) de cette matière (ce que Rétracter rend en 3 pouls) et 0,6 × (1 − e^(−18/tauTissu)) (la résorption en
// 180 tics de la branche laissée, tauTissu = 10 s : ≈ 0,50 ; décision 54).

import { publier } from './monde.js';
import { refuser } from './commandes.js';
import { lireStructures } from './structures/api.js';
import { RENDRE } from './parametres.js';
import { modeJeu } from './appels.js';
import { PC, PC_TAILLE } from './evolution/alleles.js';
import { brancheMorte, brancheVive, coteDuCoeur, installerBranche, pasDuCoeur, RAYON_COEUR } from './branche.js';
import { CG_RENDUE, PL_RENDUE } from './trame-format.js';

export { RENDRE };

// 1 − e^−3 (180 tics de dt = 0,1 s en τ = 6 s), écrit en littéral : Math.exp n'est pas tenu pour déterministe
// d'une plateforme à l'autre (tools/construire.mjs --verifier) ; égal au bit près à 1 - Math.exp(-3) sous Node 22.
const UN_MOINS_E_M3 = 0.950212931632136;

/**
 * 1 − e^−x pour x ≥ 0, sans Math.exp (tools/construire.mjs --verifier) : x est réduit à y = x/2^k ≤ 1/16, e^−y vient de sa
 * série de Taylor à l'ordre 12 (reste sous 1e-17), puis k mises au carré. Seulement + − × ÷ : le même résultat partout.
 * Sert à l'aperçu (la résorption de la branche laissée, 1 − e^(−18/tauTissu) : décision 54).
 */
export function unMoinsExpMoins(x) {
  if (!(x > 0)) return 0;
  let y = x, k = 0;
  while (y > 0.0625 && k < 60) { y *= 0.5; k++; }
  let terme = 1, somme = 1;
  for (let n = 1; n <= 12; n++) { terme *= -y / n; somme += terme; }
  for (let c = 0; c < k; c++) somme *= somme;
  return 1 - somme;
}

/** Tableaux de travail de la règle (alloués une fois par installerRegles, à la taille de la maille). */
export function installerRendre(monde) {
  monde.travail.rendre = { marque: new Uint8Array(monde.N), pile: new Int32Array(monde.N), structures: [] };
  installerBranche(monde);
}

// le plus haut rang d'un champ d'un octet ; au-delà, le bout part d'un coup
const RANG_MAX = 255;
const VU_EMPREINTE = 1, VU_SANS = 2, VU_AVEC = 4;

// la structure visible `structure` de org (identifiant, ou numéro porté par une seule), ou null
function structureDe(monde, org, structure) {
  if (!org.structEtat || structure === null || structure === undefined) return null;
  const S = monde.travail.rendre.structures, n = lireStructures(monde, org, S);
  if (typeof structure === 'string') { for (let a = 0; a < n; a++) if (S[a].id === structure) return S[a]; return null; }
  if (!Number.isInteger(structure)) return null;
  let trouve = null;
  for (let a = 0; a < n; a++) if (S[a].numero === structure) { if (trouve !== null) return null; trouve = S[a]; }
  return trouve;
}

function porteCoeur(monde, org, s) {
  const cs = org.etat.coeurs, c = s.cellules;
  for (let a = 0; a < s.nCellules; a++) for (let h = 0; h < cs.length; h++) if (cs[h].cellule === c[a]) return true;
  return false;
}

// parcours depuis les cœurs de org sur ses cellules, l'empreinte comprise ou non (bit `bit` de la marque)
function parcourir(monde, org, bit, sansEmpreinte) {
  const { proprio, voisin, mur, pasX, pasY } = monde, R = monde.travail.rendre, marque = R.marque, pile = R.pile, id = org.id;
  const cs = org.etat.coeurs;
  let h = 0;
  for (let q = 0; q < cs.length; q++) {
    const c = cs[q].cellule;
    if (c < 0 || proprio[c] !== id || (marque[c] & bit) !== 0 || (sansEmpreinte && (marque[c] & VU_EMPREINTE) !== 0)) continue;
    marque[c] |= bit; pile[h++] = c;
  }
  while (h > 0) {
    const i = pile[--h];
    for (let d = 0; d < 8; d++) {
      const j = i + voisin[d], ca = i + pasX[d], cb = i + pasY[d], pa = proprio[ca], pb = proprio[cb];
      const ouvert = ((mur[ca] | mur[cb]) === 0) & ((pa === 0) | (pa === id)) & ((pb === 0) | (pb === id));
      if (proprio[j] !== id || ouvert !== 1 || (marque[j] & bit) !== 0) continue;
      if (sansEmpreinte && (marque[j] & VU_EMPREINTE) !== 0) continue;
      marque[j] |= bit; pile[h++] = j;
    }
  }
}

// (T3-2) le côté du cœur où la structure s est touchée en (x, y) : coteDuCoeur, si (x, y) est une de ses cellules, et si elle porte un cœur ou passe de l'autre côté ; null sinon : elle se rend entière (sa
// racine, si près du cœur qu'elle n'a pas de côté, part avec elle)
function coteTouche(monde, org, s, x, y) {
  if (!Number.isInteger(x) || !Number.isInteger(y) || x < 0 || y < 0 || x >= monde.L || y >= monde.H) return null;
  const c = s.cellules, n = s.nCellules, i = y * monde.L + x; let sienne = false;
  for (let a = 0; a < n; a++) if (c[a] === i) sienne = monde.proprio[i] === org.id;
  const cote = sienne ? coteDuCoeur(monde, org, i) : null, pas = monde.travail.branche.pas;
  if (cote !== null) for (let a = 0; a < n; a++) { const j = c[a]; if (monde.proprio[j] === org.id && cote[j] === 0 && (pas[j] === 0 || pas[j] > RAYON_COEUR)) return cote; }
  return null;
}
// marque la branche aval de la structure s de org (marque : bits VU_*), ou de sa part du côté `cote` ; rend son nombre de cellules. Les cellules de la
// branche sont celles de org qui ont VU_EMPREINTE, ou VU_AVEC sans VU_SANS. effacer() remet la marque à 0.
function marquerBranche(monde, org, s, cote) {
  const marque = monde.travail.rendre.marque, proprio = monde.proprio, c = s.cellules, id = org.id;
  for (let a = 0; a < s.nCellules; a++) { const i = c[a]; if (proprio[i] === id && (cote === null || cote[i] === 1)) marque[i] |= VU_EMPREINTE; }
  parcourir(monde, org, VU_SANS, true);
  parcourir(monde, org, VU_AVEC, false);
  let n = 0;
  for (let a = 0; a < org.n; a++) n += dansBranche(marque[org.liste[a]]);
  return n;
}
const dansBranche = v => ((v & VU_EMPREINTE) !== 0 || ((v & VU_AVEC) !== 0 && (v & VU_SANS) === 0)) ? 1 : 0;
function effacer(monde, org) { const marque = monde.travail.rendre.marque, liste = org.liste; for (let a = 0; a < org.n; a++) marque[liste[a]] = 0; }

/** La commande désigne-t-elle une cellule (x, y), et non une structure ? */
export const parCellule = c => c.structure === undefined && c.x !== undefined;
// (T2b-1b) la branche morte de la cellule (x, y), ou (257) son bras vivant, marqués comme une empreinte ; rend leur nombre de cellules
function marquerBras(monde, org, x, y) {
  const dedans = Number.isInteger(x) && Number.isInteger(y) && x >= 0 && y >= 0 && x < monde.L && y < monde.H;
  const c = y * monde.L + x, n = dedans ? brancheMorte(monde, org, c) || brancheVive(monde, org, c) : 0, cellules = monde.travail.branche.cellules, marque = monde.travail.rendre.marque;
  for (let a = 0; a < n; a++) marque[cellules[a]] |= VU_EMPREINTE;
  return n;
}

/** Étape 2 : `{ type : 'rendre', org, structure }`, avec ou sans la cellule touchée `x, y`, ou `{ type : 'rendre', org, x, y }`, notion rendre ouverte et organisme valide (commandes.js). */
export function rendre(monde, c) {
  const org = monde.organismes[c.org], o = org.id, cellule = parCellule(c);
  const s = cellule ? null : structureDe(monde, org, c.structure);
  if (s === null && !cellule) { refuser(monde, c, o, 'structure inconnue'); return; }
  const cote = s === null ? null : coteTouche(monde, org, s, c.x, c.y);
  if (s !== null && cote === null && porteCoeur(monde, org, s)) { refuser(monde, c, o, 'cœur'); return; }
  const n = s === null ? marquerBras(monde, org, c.x, c.y) : marquerBranche(monde, org, s, cote), marque = monde.travail.rendre.marque, rendue = monde.rendue, liste = org.liste;
  let neuves = 0;
  for (let a = 0; a < org.n; a++) { const i = liste[a]; neuves += dansBranche(marque[i]) & (rendue[i] === 0 ? 1 : 0); }
  if (neuves === 0) { effacer(monde, org); refuser(monde, c, o, cellule ? 'cible invalide' : 'structure inconnue'); return; }
  const { cible, front } = monde, pas = cellule ? monde.travail.branche.pas : pasDuCoeur(monde, org);
  let fourche = Infinity;   // les pas du cœur à la première cellule du bras
  for (let a = 0; a < org.n; a++) { const i = liste[a]; if (dansBranche(marque[i]) === 1 && pas[i] >= 0) fourche = Math.min(fourche, pas[i]); }
  for (let a = 0; a < org.n; a++) {
    const i = liste[a]; if (dansBranche(marque[i]) === 0) continue;
    // (une cellule déliée que l'empreinte porte encore n'a pas de pas : elle ne retient personne)
    rendue[i] = pas[i] < 0 ? 1 : Math.min(RANG_MAX, pas[i] - fourche + 1); cible[i] = 0; front[i] = 0;
  }
  effacer(monde, org);
  publier(monde, 'retracte', { org: o, identite: s === null ? 0 : s.numero, cellules: n });
}

// le jeu de paramètres d'un organisme ou d'une cellule, lu par fonteRendre et apercuRendre (appels.js, modeJeu)
const JEU_FONTE = new Float64Array(PC_TAILLE);

/**
 * Point d'appel fonteRendre (tissu.js, étape 8, après le tissu de chaque organisme et avant le versement du brûlé) : sur
 * chaque cellule rendue, m ← m − dt·m/τM ; le recyclage du jeu de la cellule (RENDRE.recyclage, 0,8 ; 0,95 avec
 * l'Autotomie, lot E1b) de la matière libérée va à sa réserve (cumul recycle), le reste brûle (cumul pertes,
 * pertesDelie pour un corps délié) ; la concentration suit la capacité, comme au tissu.
 */
export function fonteRendre(monde) {
  const O = monde.organismes, rendue = monde.rendue, m = monde.m, vol = monde.vol, tDelie = monde.tDelie, K = monde.K;
  const k0 = monde.dt / RENDRE.tauM, bo = monde.travail.bruleOrg;
  for (let id = 1; id < O.length; id++) {
    const org = O[id], liste = org.liste, n = org.n, P = org.P, cu = org.etat.cumul, base = id * K;
    // le recyclage du jeu (place `recyclage` : 0,8 sauvage, RENDRE.recyclage ; 0,95 avec l'Autotomie, lot E1b) : celui
    // du corps, ou celui de chaque cellule pendant une onde d'expression (appels.js, modeJeu)
    let perdu = -0;   // (décision 194 b : la colonne CG_RENDUE du champ 55 ; −0, comme les sommes du transport)
    const mode = modeJeu(monde, org, JEU_FONTE), recyCorps = mode === 0 ? RENDRE.recyclage : JEU_FONTE[PC.recyclage];
    // (toutes les cellules, sans branche : dm = 0 hors d'une branche rendue, et chaque ajout vaut alors 0 ; la première
    // branche rendue, souvent tardive, n'emprunte ainsi aucun chemin que la version optimisée n'a jamais vu)
    for (let a = 0; a < n; a++) {
      const i = liste[a], ri = rendue[i] === 0 ? 0 : 1;
      let recy = recyCorps;
      if (mode === 2) { monde.appels.parametresCellule(monde, id, i, JEU_FONTE); recy = JEU_FONTE[PC.recyclage]; }
      const mAvant = m[i], dm = mAvant * k0 * ri, mi = mAvant - dm, delie = tDelie[i] >= 0, f = k0 * ri;
      for (let k = 0; k < K; k++) {
        // (mt perd la part Δm/m = k0·ri, J3-02 : composition·Δm plus la même part de l'écart)
        const ek = monde.mtEcart[k], e = ek[i], qe = e * f; ek[i] = e - qe;
        const q = P.composition[k] * dm + qe, r = recy * q, br = q - r;
        monde.provision[k][i] += r; bo[base + k] += br; cu.recycle[k] += r; cu.pertes[k] += br; cu.pertesDelie[k] += delie ? br : 0; perdu += k === 0 ? br : 0;
      }
      m[i] = mi;
      const vi = vol[i];
      for (let k = 0; k < K; k++) {
        const cap = P.capacite[k], capV = P.capaciteVeine[k], f = (cap * mAvant + capV * vi) / (cap * mi + capV * vi);
        monde.phi[k][i] *= ri === 1 ? f : 1;
      }
    }
    org.etatJ2.comptes[CG_RENDUE] += perdu;
  }
}

/**
 * La branche aval de la structure `structure` de l'organisme o (l'empreinte, plus les cellules qui ne sont plus reliées à
 * un cœur sans elle : la branche que rendre marquerait), écrite dans `sortie` (tableau d'entiers assez long, ou tableau
 * ordinaire), dans l'ordre de la liste des cellules de o ; rend son nombre de cellules, ou −1 quand rendre refuserait la
 * structure (inconnue, cœur dans l'empreinte). Ne change rien au monde. Sert à l'estimation de l'expert (décision 91 b du
 * cahier du jalon 2 : le revenu, l'entretien et la matière de la branche aval, § 3.10.8). (T3-2) `structure` : aussi `{ structure, x, y }`, sa cellule touchée.
 */
export function brancheRendre(monde, o, structure, sortie) {
  const org = monde.organismes[o];
  if (org === undefined || o < 1) return -1;
  const touchee = structure !== null && typeof structure === 'object', s = structureDe(monde, org, touchee ? structure.structure : structure), cote = s !== null && touchee ? coteTouche(monde, org, s, structure.x, structure.y) : null;
  if (s === null || (cote === null && porteCoeur(monde, org, s))) return -1;
  marquerBranche(monde, org, s, cote);
  const marque = monde.travail.rendre.marque, liste = org.liste;
  let n = 0;
  for (let a = 0; a < org.n; a++) { const i = liste[a]; if (dansBranche(marque[i]) === 1) sortie[n++] = i; }
  effacer(monde, org);
  return n;
}

/**
 * L'aperçu de Rétracter (§ 5.8 ; décision 45) pour la structure `structure` de l'organisme o : sortie (Float64Array(4)) =
 * [cellules de la branche aval, sa matière en S (Σ composition·m, nutriment 0 ; T3-2 : de ses cellules reliées au cœur), 0,8 × (1 − e^−3) de cette matière (le
 * recyclage du jeu : 0,95 avec l'Autotomie, lot E1b),
 * P.recyclage (0,6, la résorption) × (1 − e^(−18/P.tauTissu))]. Rend false, sortie à 0, quand rendre refuserait la structure (inconnue, cœur dans l'empreinte).
 * Ne change rien au monde. (T2b-1b) `structure` : aussi `{ x, y }`, la cellule d'une branche morte ou (257) d'un bras vivant ; (T3-2) ou `{ structure, x, y }`, une structure et sa cellule touchée.
 * (T3-2) Une sortie de cinq places reçoit à la cinquième 1 si une de ses cellules reliées a mangé au dernier tic (travail.absorbe, transport.js), 0 sinon.
 */
export function apercuRendre(monde, o, structure, sortie) {
  sortie.fill(0);
  const org = monde.organismes[o];
  if (org === undefined || o < 1) return false;
  const touchee = structure !== null && typeof structure === 'object', cellule = touchee && structure.structure === undefined, s = cellule ? null : structureDe(monde, org, touchee ? structure.structure : structure);
  const cote = s !== null && touchee ? coteTouche(monde, org, s, structure.x, structure.y) : null;
  if (!cellule && (s === null || (cote === null && porteCoeur(monde, org, s)))) return false;
  const n = cellule ? marquerBras(monde, org, structure.x, structure.y) : marquerBranche(monde, org, s, cote);
  if (n === 0) return false;
  const marque = monde.travail.rendre.marque, liste = org.liste, c0 = org.P.composition[0];
  // le recyclage du jeu (Autotomie : 0,95, lot E1b) : celui du corps, ou celui de chaque cellule pendant une onde
  const mode = modeJeu(monde, org, JEU_FONTE), recyCorps = mode === 0 ? RENDRE.recyclage : JEU_FONTE[PC.recyclage];
  let M = 0, MR = 0, mange = 0;
  const e0 = monde.mtEcart[0], absorbe = monde.travail.absorbe;
  for (let a = 0; a < org.n; a++) {
    const i = liste[a]; if (dansBranche(marque[i]) !== 1 || monde.tDelie[i] >= 0) continue;   // (T3-2) une part coupée du cœur ne lui rend rien : son sucre tombe au sol
    const x = c0 * monde.m[i] + e0[i]; M += x; if (absorbe[i] > 0) mange = 1;
    if (mode === 2) { monde.appels.parametresCellule(monde, o, i, JEU_FONTE); MR += JEU_FONTE[PC.recyclage] * x; }
  }
  effacer(monde, org);
  // Rétracter rend en 3 pouls 0,8 × (1 − e^−3) (τM = 6 s) ; laissée, la branche se résorbe en 180 tics de
  // 0,6 × (1 − e^(−18/tauTissu)) (le tissu suit sa cible en tauTissu : décision 54, ≈ 0,50 à 10 s)
  const f = UN_MOINS_E_M3, fT = unMoinsExpMoins(18 / org.P.tauTissu);
  sortie[0] = n; sortie[1] = M; sortie[2] = mode === 2 ? f * MR : recyCorps * f * M; sortie[3] = org.P.recyclage * fT * M; if (sortie.length > 4) sortie[4] = mange;
  return true;
}

/** (Décision 204 a) Ajoute PL_RENDUE dans `sortie` (champ 53) à chaque cellule de `org` d'un bras qui se rétracte (`rendue`). Lit l'état sans y écrire. */
export function cellulesRendues(monde, org, sortie) {
  const { rendue } = monde, liste = org.liste, n = org.n;
  for (let a = 0; a < n; a++) { const i = liste[a]; sortie[i] |= PL_RENDUE * (rendue[i] !== 0 ? 1 : 0); }
}
