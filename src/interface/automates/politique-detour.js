// PLASMODE v2 — le Scripté du Détour (cahier du jalon 2, § 4.3, Choix ; lot L, tâche 5). Il lit la trame à chaque fin
// de pouls (et celle du tic 0 ; scripte.js) et répond, dans cet ordre :
// 1. tic 0 : Appel d'étendue au centre de la tache moyenne la plus proche (F1), puis au centre de la tache riche (F3) ;
// 2. intentionAtteinte : chaque jeton revenu va au gisement révélé non tenu le plus riche (classe de quantité, puis
//    quantité, puis numéro ; Appel de gisement), sinon à la tache la plus riche non atteinte (Appel d'étendue) ;
// 3. coeurRepu (Poussée ouverte dans le lieu) et jeton libre : pousser sur l'épingle la plus proche de la tache riche
//    (F3, son centre vu au tic 0) parmi celles qui avancent (S1-1e, décision 154 o.3 : trait de service plein, sans « s'use
//    dans N » ; aucune : il attend ; une Poussée vers une épingle qui n'avance pas suspendait son usure) ; le cœur resté repu
//    sans jeton libre pousse dès qu'un jeton se libère ;
// 4. première Boucle ou premier Anneau (champ 15, type boucle) : regler cran 2 (Franc) ;
// 5. intervention avec Délié (n ≥ 1, champ 13, à son passage de 0 à au moins 1) : appeler gisement F1 si F1 n'est plus
//    tenu (et a un jeton libre) ;
// 6. Veine en déclin (champ 15, type declin) d'au moins 8 cellules : rendre cette structure (une fois par identité),
//    sauf sous la menace du scalpel (une annonce en attente, ou moins de 900 tics depuis une coupe ; décision 87 d).
// Décision 87 (d) : à l'étape 2, pas d'Appel vers une tache petite ; étape 2 bis, F3 révélé, non vide, non tenu, son
// centre hors du corps et sans épingle à 3 cellules : Appel de gisement sur F3 ; étape 2 ter, la parade du second chemin
// (paradeDetour : réparer une brèche qui délie F3, doubler une zone annoncée qui le délierait), avec un jeton gardé pour
// elle pendant une parade et dans les 900 tics qui suivent une coupe.
import {
  ST_NUMERO, ST_TYPE, ST_ETAT, ST_LARGEUR, ST_LIGNES, GI_RESTE, GI_LARGEUR, GI_NUMERO, GI_X, GI_Y, GI_LIGNES, EP_NUMERO, EP_LARGEUR,
  EP_X, EP_Y, TA_LARGEUR, TA_CLASSE, AN_GENRE, AN_ETAT, AN_T_EFFET, AN_CX, AN_CY, AN_C0, AN_C1, AN_C2, AN_LARGEUR, AN_LIGNES,
  CO_X, CO_Y, CO_LARGEUR, CO_LIGNES, VIDE, TYPES_STRUCTURE, typeDeCode, longueurDe, BP_SEUL,
} from '../lecteur-trame.js';
import {
  decide, jetonsLibres, tacheProche, tacheLaPlusRiche, gisementLePlusRiche, creerSuivi, suivreAtteintes, finDecision, epingleLaPlusProche,
  repu, centreTache, centreGisement, ligneGisement, tenu, epingleLaPlusAncienne, lever, MOYENNE, RICHE, PETITE,
} from './scripte.js';

/** Le cran du Franc (regler cran à l'étape 4) ; la longueur minimale d'une Veine en déclin rendue (étape 6). */
export const CRAN_FRANC = 2, DECLIN_MIN = 8;
/** Le numéro de F1 dans le lieu (étape 5) et celui de F3 (étapes 2 bis et 2 ter). */
export const F1 = 1, F3 = 3;
/**
 * La parade (décision 87 d) : seuil (cellules à 2 au plus du centre d'un gisement pour le dire couvert ou relié), garde
 * (tics après une coupe où un jeton reste gardé, et où Rendre attend), elargir (tics avant l'effet où la zone ôtée
 * s'élargit d'une cellule), points (au plus par annonce ou par brèche), relance (tics avant un nouveau point non atteint),
 * premier point à d² de anneau[0] à anneau[1] du centre, points suivants hors de d² < centre, fenêtre de recherche.
 * PARADE_SEUL (décision 154 m) : les mêmes marges là où le corps ne pousse plus seul (champ 49, colonne 7, au-dessus de 1).
 * Ses pousses libres comblaient l'écart d'une cellule qui manquait au second chemin ; le joueur l'élargit plus tôt et
 * repointe plus vite. Choisies par mesure (docs/v2/s1/lot-s1-1f.md) : 15 parties sur 15 au Scripté et à l'écran.
 */
export const PARADE = Object.freeze({ seuil: 8, garde: 900, elargir: 300, points: 10, relance: 300, anneau: [30, 42], centre: 20, fenetre: 14 });
export const PARADE_SEUL = Object.freeze({ ...PARADE, elargir: 600, points: 16, relance: 180 });

/** La mémoire neuve du Scripté du Détour. */
export function creerMemoireDetour() {
  return { debut: false, suivi: creerSuivi(), riche: null, repuAvant: false, pousserEnAttente: false, boucle: false, delieAvant: 0, rendues: [], e: null, vu: null, ote: null, piece: null };
}

/**
 * Remplit `sortie` (vidée d'abord) des commandes du Scripté du Détour pour la trame lue dans `vue`, avec `distances` la
 * distance d'écran de ses cellules (distancesCorps) et `memoire` (creerMemoireDetour) ; rend leur nombre (0 hors du tic 0
 * et des fins de pouls).
 */
export function politiqueDetour(vue, distances, sortie, memoire) {
  sortie.length = 0;
  if (!decide(vue.tic)) return 0;
  let libres = jetonsLibres(vue);
  const atteintes = suivreAtteintes(vue, memoire.suivi);
  // 1. tic 0
  if (!memoire.debut) {
    memoire.debut = true;
    const t1 = tacheProche(vue, distances, MOYENNE, sortie, true);
    if (t1 >= 0 && libres > 0) { const c = centreTache(vue, t1); sortie.push({ type: 'appeler', x: c.x, y: c.y, typeAppel: 'etendue' }); libres--; }
    const t3 = tacheProche(vue, distances, RICHE, sortie, true);
    if (t3 >= 0) {
      memoire.riche = centreTache(vue, t3);
      if (libres > 0) { sortie.push({ type: 'appeler', x: memoire.riche.x, y: memoire.riche.y, typeAppel: 'etendue' }); libres--; }
    }
    memoire.repuAvant = repu(vue);
    return finDecision(memoire.suivi, sortie);
  }
  // 2. intentionAtteinte : le jeton revenu (un jeton gardé pour la parade, décision 87 d ; pas de tache petite)
  const g3 = ligneGisement(vue, F3), f3ok = g3 >= 0 && tenu(vue, g3);
  const garde = memoire.e !== null || coupeRecente(vue) ? 1 : 0;
  libres -= garde;
  for (let k = 0; k < atteintes && libres > 0; k++) {
    const g = gisementLePlusRiche(vue, sortie);
    if (g >= 0) { const c = centreGisement(vue, g); sortie.push({ type: 'appeler', x: c.x, y: c.y, typeAppel: 'gisement' }); libres--; continue; }
    const t = tacheLaPlusRiche(vue, distances, sortie);
    if (t < 0 || vue.taches[t * TA_LARGEUR + TA_CLASSE] === PETITE) break;
    const c = centreTache(vue, t); sortie.push({ type: 'appeler', x: c.x, y: c.y, typeAppel: 'etendue' }); libres--;
  }
  // 2 bis. F3 révélé, non vide, non tenu, son centre hors du corps et sans épingle à 3 cellules : Appel de gisement
  if (g3 >= 0 && !f3ok && vue.gisements[g3 * GI_LARGEUR + GI_RESTE] > 0 && libres > 0) {
    const c = centreGisement(vue, g3), p = epingleLaPlusProche(vue, c.x, c.y);
    let loin = vue.proprio[c.y * vue.W + c.x] !== 1;
    if (p >= 0) { const E = vue.epingles, b = p * EP_LARGEUR, dx = E[b + EP_X] - c.x, dy = E[b + EP_Y] - c.y; loin = dx * dx + dy * dy > 9; }
    if (loin && !sortie.some(k => k.type === 'appeler' && Math.abs(k.x - c.x) + Math.abs(k.y - c.y) <= 3)) { sortie.push({ type: 'appeler', x: c.x, y: c.y, typeAppel: 'gisement' }); libres--; }
  }
  // 2 ter. la parade du second chemin (le jeton gardé lui revient)
  if (g3 >= 0) libres = paradeDetour(vue, sortie, memoire, g3, libres + garde);
  // 3. coeurRepu : pousser sur l'épingle la plus proche de la tache riche
  const r = repu(vue);
  if (r && !memoire.repuAvant) memoire.pousserEnAttente = true;
  if (!r) memoire.pousserEnAttente = false;
  memoire.repuAvant = r;
  if (memoire.pousserEnAttente && libres > 0 && memoire.riche !== null) {
    const p = epingleLaPlusProche(vue, memoire.riche.x, memoire.riche.y, true);
    if (p >= 0) { sortie.push({ type: 'pousser', epingle: vue.epingles[p * EP_LARGEUR + EP_NUMERO] }); libres--; memoire.pousserEnAttente = false; }
  }
  // 4. première Boucle ou premier Anneau : le Franc
  const S = vue.structures;
  if (!memoire.boucle) {
    for (let s = 0; s < ST_LIGNES; s++) {
      const b = s * ST_LARGEUR;
      if (S[b + ST_NUMERO] !== VIDE && typeDeCode(S[b + ST_TYPE]) === TYPES_STRUCTURE.boucle) { memoire.boucle = true; sortie.push({ type: 'regler', parametre: 'cran', valeur: CRAN_FRANC }); break; }
    }
  }
  // 5. intervention avec Délié : F1 rappelé s'il n'est plus tenu
  const n = vue.delieN;
  if (n >= 1 && memoire.delieAvant < 1) {
    const g = ligneGisement(vue, F1);
    if (g >= 0 && vue.gisements[g * GI_LARGEUR + GI_RESTE] > 0 && !tenu(vue, g) && libres > 0) {
      const c = centreGisement(vue, g); sortie.push({ type: 'appeler', x: c.x, y: c.y, typeAppel: 'gisement' }); libres--;
    }
  }
  memoire.delieAvant = n;
  // 6. Veine en déclin d'au moins 8 cellules : rendre (pas sous la menace du scalpel)
  const menace = coupeRecente(vue) || annonceEnAttente(vue);
  for (let s = 0; s < ST_LIGNES && !menace; s++) {
    const b = s * ST_LARGEUR, id = S[b + ST_NUMERO];
    if (id === VIDE || typeDeCode(S[b + ST_TYPE]) !== TYPES_STRUCTURE.declin || longueurDe(S[b + ST_ETAT]) < DECLIN_MIN) continue;
    if (memoire.rendues.includes(id)) continue;
    memoire.rendues.push(id);
    sortie.push({ type: 'rendre', structure: id });
  }
  return finDecision(memoire.suivi, sortie);
}

// ------------------------------------------------------------------------------------------------ la parade (décision 87 d)

/** Une coupe du scalpel tombée il y a au plus PARADE.garde tics. */
function coupeRecente(vue) {
  const A = vue.annonces;
  for (let r = 0; r < AN_LIGNES; r++) { const b = r * AN_LARGEUR; if (A[b + AN_GENRE] === 1 && A[b + AN_T_EFFET] <= vue.tic && vue.tic - A[b + AN_T_EFFET] <= PARADE.garde) return true; }
  return false;
}
/** Une annonce du scalpel qui attend son effet. */
function annonceEnAttente(vue) {
  const A = vue.annonces;
  for (let r = 0; r < AN_LIGNES; r++) { const b = r * AN_LARGEUR; if (A[b + AN_GENRE] === 1 && A[b + AN_ETAT] === 0) return true; }
  return false;
}
/** La cellule i porte un cœur du joueur (champ des cœurs de la trame). */
function estCoeur(vue, i) {
  const C = vue.coeurs, W = vue.W;
  for (let c = 0; c < CO_LIGNES; c++) { const x = C[c * CO_LARGEUR + CO_X]; if (x >= 0 && C[c * CO_LARGEUR + CO_Y] * W + x === i) return true; }
  return false;
}

/**
 * La parade du second chemin (décision 87 d), à chaque fin de pouls où F3 est révélé (ligne g3) ; rend les jetons libres
 * qui restent. Le corps relié est le parcours (8 voisines) des cellules du joueur depuis la cellule de coeurs[0].
 * (i) Réparer : F3 couvert (au moins PARADE.seuil cellules du joueur à 2 au plus de son centre) mais non relié, ou, si aucun
 *     gisement révélé non vide n'est relié, le premier gisement couvert non relié : le centre est le milieu de la plus courte
 *     paire (cellule reliée, cellule du morceau de ce gisement).
 * (ii) Doubler : sinon, la première annonce du scalpel en attente dont la zone ôtée (cellules de cœur gardées ; dans les
 *     PARADE.elargir derniers tics, élargie d'une cellule autour de chacune, cœurs gardés) délierait un gisement relié ; le
 *     centre est celui de l'annonce.
 * Points : le premier sur l'anneau d² ∈ PARADE.anneau autour du centre, libre, le moins entouré de murs (7 × 7) ; puis, pour
 * réparer, la cellule libre du segment de la plus courte paire la plus proche de son milieu ; pour doubler, le milieu libre
 * de la plus courte paire (cellule reliée, cellule qui serait déliée) de la fenêtre, hors de d² < PARADE.centre. Un point
 * neuf quand le précédent est atteint, ou après PARADE.relance tics, au plus PARADE.points par annonce ou par brèche ;
 * Appel d'étendue avec un jeton libre, sinon l'épingle la plus ancienne est remplacée.
 */
export function paradeDetour(vue, sortie, memoire, g3, libres) {
  const A = vue.annonces, W = vue.W, H = vue.H, PR = vue.proprio, N = W * H;
  if (memoire.vu === null || memoire.vu.length !== N) { memoire.vu = new Uint8Array(N); memoire.ote = new Uint8Array(N); memoire.piece = new Uint8Array(N); }
  const VU = memoire.vu, OTE = memoire.ote;
  // le corps relié au cœur, sans les cellules ôtées (z0, z1, z2 ; et OTE si avecOte)
  const parcours = (z0, z1, z2, avecOte) => {
    VU.fill(0);
    const h = vue.coeurs[CO_Y] * W + vue.coeurs[CO_X];
    if (vue.coeurs[CO_X] < 0 || PR[h] !== 1) return;
    const f = [h]; VU[h] = 1;
    while (f.length) {
      const i = f.pop(), x = i % W, y = (i / W) | 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= W || Y >= H) continue;
        const j = Y * W + X;
        if (PR[j] === 1 && VU[j] === 0 && j !== z0 && j !== z1 && j !== z2 && !(avecOte && OTE[j])) { VU[j] = 1; f.push(j); }
      }
    }
  };
  const marges = vue.budget[BP_SEUL] > 1 ? PARADE_SEUL : PARADE, Gs = [];
  for (let r = 0; r < GI_LIGNES; r++) { const b = r * GI_LARGEUR; if (vue.gisements[b + GI_NUMERO] < 0 || !(vue.gisements[b + GI_RESTE] > 0)) continue; Gs.push({ x: vue.gisements[b + GI_X], y: vue.gisements[b + GI_Y], f3: r === g3 }); }
  const compte = (g, relie) => {
    let n = 0;
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { if (dx * dx + dy * dy > 4) continue; const j = (g.y + dy) * W + g.x + dx; if (relie ? VU[j] : PR[j] === 1) n++; }
    return n;
  };
  const relies = () => Gs.map(g => compte(g, true) >= PARADE.seuil);
  const sur = Gs.map(g => compte(g, false) >= PARADE.seuil);
  let mode = null;
  parcours(-1, -1, -1, false);
  const r0 = relies();
  let cible = Gs.findIndex((g, k) => g.f3 && sur[k] && !r0[k]);
  if (cible < 0 && !r0.some(v => v)) cible = Gs.findIndex((g, k) => sur[k] && !r0[k]);
  if (cible >= 0) {
    // (i) le morceau de la cible (cellules non reliées atteintes depuis elle) et la plus courte paire reliée–morceau
    const P = memoire.piece, f = [], g = Gs[cible];
    P.fill(0);
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const j = (g.y + dy) * W + g.x + dx; if (PR[j] === 1 && !VU[j] && !P[j]) { P[j] = 1; f.push(j); } }
    while (f.length) {
      const i = f.pop(), x = i % W, y = (i / W) | 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= W || Y >= H) continue; const j = Y * W + X; if (PR[j] === 1 && !VU[j] && !P[j]) { P[j] = 1; f.push(j); } }
    }
    const U = [], D = [];
    for (let j = 0; j < N; j++) { if (VU[j]) U.push(j); else if (P[j]) D.push(j); }
    let bd = Infinity, bx = -1, by = -1, pa = null;
    for (const u of U) {
      const ux = u % W, uy = (u / W) | 0;
      for (const d of D) { const dx = d % W - ux, dy = ((d / W) | 0) - uy, d2 = dx * dx + dy * dy; if (d2 < bd) { bd = d2; bx = ux + dx / 2; by = uy + dy / 2; pa = [ux, uy, ux + dx, uy + dy]; } }
    }
    if (bx >= 0) { const cx = Math.round(bx), cy = Math.round(by); mode = { cx, cy, t: -1 - (cx >> 3) - 1000 * (cy >> 3), z: [-1, -1, -1], pa, doubler: false }; }
  } else {
    // (ii) une annonce en attente qui délierait un gisement relié
    for (let r = 0; r < AN_LIGNES && mode === null; r++) {
      const b = r * AN_LARGEUR;
      if (A[b + AN_GENRE] !== 1 || A[b + AN_ETAT] !== 0 || !(A[b + AN_T_EFFET] > vue.tic)) continue;
      const z = [A[b + AN_C0], A[b + AN_C1], A[b + AN_C2]].map(i => (i >= 0 && estCoeur(vue, i) ? -1 : i));
      const elargie = A[b + AN_T_EFFET] - vue.tic <= marges.elargir;
      if (elargie) {
        OTE.fill(0);
        for (const i of z) {
          if (i < 0) continue;
          const x0 = i % W, y0 = (i / W) | 0;
          for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const X = x0 + dx, Y = y0 + dy; if (X < 0 || Y < 0 || X >= W || Y >= H) continue; const j = Y * W + X; if (!estCoeur(vue, j)) OTE[j] = 1; }
        }
      }
      parcours(z[0], z[1], z[2], elargie);
      const r1 = relies();
      if (r0.some((v, k) => v && !r1[k])) mode = { cx: A[b + AN_CX], cy: A[b + AN_CY], t: A[b + AN_T_EFFET], z, pa: null, doubler: true };
      else parcours(-1, -1, -1, false);
    }
  }
  if (mode === null) { memoire.e = null; return libres; }
  if (memoire.e === null || memoire.e.t !== mode.t) memoire.e = { t: mode.t, etape: 1, cible: null, tPose: 0 };
  const E = memoire.e;
  const libre = (x, y) => x >= 0 && y >= 0 && x < W && y < H && PR[y * W + x] === 0;
  const murs = (x, y) => { let n = 0; for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= W || Y >= H || PR[Y * W + X] === 255) n++; } return n; };
  const atteinte = E.cible !== null && PR[E.cible.y * W + E.cible.x] === 1;
  if (!((E.cible === null || atteinte || vue.tic - E.tPose > marges.relance) && E.etape <= marges.points)) return libres;
  let best = null, bs = Infinity;
  if (E.etape === 1) {
    for (let dy = -7; dy <= 7; dy++) for (let dx = -7; dx <= 7; dx++) {
      const d2 = dx * dx + dy * dy; if (d2 < PARADE.anneau[0] || d2 > PARADE.anneau[1]) continue;
      const x = mode.cx + dx, y = mode.cy + dy; if (!libre(x, y)) continue;
      const sc = murs(x, y) * 1000 + (y * W + x) / 1e5; if (sc < bs) { bs = sc; best = { x, y }; }
    }
  } else if (mode.pa !== null) {
    const [ax, ay, qx, qy] = mode.pa, n = Math.max(Math.abs(qx - ax), Math.abs(qy - ay)), m = Math.max(1, n);
    for (let k = 0; k <= n; k++) {
      const x = Math.round(ax + (qx - ax) * k / m), y = Math.round(ay + (qy - ay) * k / m); if (!libre(x, y)) continue;
      const sc = Math.abs(k - n / 2); if (sc < bs) { bs = sc; best = { x, y }; }
    }
  } else {
    const U = [], D = [], F = PARADE.fenetre;
    for (let dy = -F; dy <= F; dy++) for (let dx = -F; dx <= F; dx++) {
      const x = mode.cx + dx, y = mode.cy + dy; if (x < 0 || y < 0 || x >= W || y >= H) continue;
      const j = y * W + x; if (PR[j] !== 1 || j === mode.z[0] || j === mode.z[1] || j === mode.z[2]) continue;
      if (VU[j]) U.push(x, y); else D.push(x, y);
    }
    for (let a = 0; a < U.length; a += 2) for (let b = 0; b < D.length; b += 2) {
      const mx = Math.round((U[a] + D[b]) / 2), my = Math.round((U[a + 1] + D[b + 1]) / 2);
      if ((mx - mode.cx) * (mx - mode.cx) + (my - mode.cy) * (my - mode.cy) < PARADE.centre || !libre(mx, my)) continue;
      const d2 = (U[a] - D[b]) * (U[a] - D[b]) + (U[a + 1] - D[b + 1]) * (U[a + 1] - D[b + 1]);
      if (d2 < bs) { bs = d2; best = { x: mx, y: my }; }
    }
  }
  if (best === null) return libres;
  if (libres > 0) { sortie.push({ type: 'appeler', x: best.x, y: best.y, typeAppel: 'etendue' }); libres--; }
  else {
    const p = epingleLaPlusAncienne(vue); if (p < 0) return libres;
    const n = vue.epingles[p * EP_LARGEUR + EP_NUMERO]; lever(memoire.suivi, n); sortie.push({ type: 'remplacer', epingle: n, x: best.x, y: best.y });
  }
  E.cible = best; E.etape++; E.tPose = vue.tic;
  return libres;
}
