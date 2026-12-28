// Sonde de la décision 162 du J3 (cahier, § 0.44, critère 162-1) : Premier contact se gagne-t-il de plusieurs façons, et se perd-il en
// attendant ? Des joueurs qui n'ont chacun qu'un plan jouent le lieu à l'écran (partieEcranJ2 de tools/arene-ecran.mjs : observer(),
// gestes bruités de ± 12 px passés par controle.js, 823 × 707) ; ils ne lisent que la vue observée (automates/vue-observee.js) :
//   attendre  : deux Appels, sur le flocon riche et sur le plus proche, puis rien ;
//   attendre3 : trois Appels, dont les deux flocons qu'Azur visera, puis rien ;
//   vivres    : prendre et tenir les flocons avant elle, sans coupe ni Morsure ;
//   trancher  : le flocon riche, puis la Lame sur le bras qui nourrit son cœur (automates/coupe-affame.js), en s'en approchant au besoin ;
//   assaut    : le flocon riche, puis aller au bord de son cœur, mordre et pousser ;
//   ordres    : vivres, et l'ordre de chaque proposition que l'écran lui montre (décision 189 c ; tools/sondes/suivre-ecran.mjs) : Route, Relier, Tenir, Cœur, D'abord.
// Tous traitent (épargnent) dès que son cœur est à leur merci. Une ligne JSON par partie (issue, tic, ordres décidés, coupes jouées par
// lui et par Azur, refus et leur raison), puis un résumé par plan.
//   node tools/sondes/plans-contact.mjs [--graines 1-20] [--plans attendre,vivres,…]
import { pathToFileURL } from 'node:url';
import { partieEcranJ2 } from '../arene-ecran.mjs';
import { evenements, soumettreJoueur, mondeDe } from '../../src/jeu/partie.js';
import { creerVueObservee } from '../../src/interface/automates/vue-observee.js';
import { coupeQuiAffame, coupeQuiPrive } from '../../src/interface/automates/coupe-affame.js';
import { suivreEcran, REACTION, ATTENTE } from './suivre-207.mjs';
import { suivreEcran as suivre224 } from './suivre-ecran.mjs';
import { creerRecoudre } from './recoudre-249.mjs';
import { refusCoupe, traitALaPortee } from '../../src/interface/offre.js';
import { coupeAnnoncee, parade } from '../../src/interface/parer.js';
import { PROPOSITIONS } from '../../src/interface/propositions.js';
import { creerSuiviVivres, suivreVivres, vivresAuPanneau } from '../../src/interface/vivres-azur.js';
import { decide, jetonsLibres } from '../../src/interface/automates/scripte.js';
import { coeurAzur, distancesCorps } from '../../src/interface/vue-ecran.js';
import {
  ME_LIGNES, ME_ORG, ME_ATTAQUANT, MC_LARGEUR, EP_LIGNES, EP_LARGEUR, EP_NUMERO, EP_X, EP_Y, EP_T0, OR_LARGEUR, OR_DABORD, GI_LIGNES, GI_LARGEUR, GI_NUMERO, GI_X, GI_Y,
  GI_RESTE, GI_TENU_RAYON, VI_RESTE, VI_FLOCONS, VI_X, VI_Y, JOUEUR, PROPRIO_LIBRE, RAISONS, VIDE,
} from '../../src/interface/lecteur-trame.js';

const AZUR = 2, RICHE = 2, PROCHE = 1;
/** Les odeurs du lieu, là où l'écran les montre au départ (contact.json) ; et la goutte bleue, son cœur tant qu'il n'est pas vu. */
const ODEURS = { 1: { x: 34, y: 36 }, 2: { x: 49, y: 57 }, 4: { x: 68, y: 38 }, 5: { x: 68, y: 76 } }, GOUTTE_BLEUE = { x: 92, y: 57 };
/** Il se met à l'œuvre après 50 s (ses premiers Appels portent) ; tics avant de redemander la même chose. */
const OUVERTURE = 500, REPIT = Object.freeze({ traiter: 60, vivres: 180, bras: 240, morsure: 240, riche: 300, bord: 200, poussee: 600 });

/** Les odeurs du lieu joué : celles d'un lieu changé par la sonde (`source`) sont où il met ses flocons. */
function odeursDe(source) { const o = { ...ODEURS }; for (const f of source?.gisements ?? []) if (o[f.numero] !== undefined) o[f.numero] = { x: f.x, y: f.y }; return o; }

// ce que le joueur a sous les yeux, et ses gestes : `appel` refuse s'il n'a plus de jeton, si un Appel y est déjà, ou trop tôt après
function table(v, D, m, sortie, odeurs = ODEURS) {
  let libres = jetonsLibres(v);
  const epingles = [], flocons = {};
  for (let r = 0; r < EP_LIGNES; r++) { const b = r * EP_LARGEUR; if (v.epingles[b + EP_NUMERO] !== VIDE) epingles.push({ n: v.epingles[b + EP_NUMERO], x: v.epingles[b + EP_X], y: v.epingles[b + EP_Y] }); }
  for (let r = 0; r < GI_LIGNES; r++) {
    const b = r * GI_LARGEUR, n = v.gisements[b + GI_NUMERO];
    if (n !== VIDE) flocons[n] = { x: v.gisements[b + GI_X], y: v.gisements[b + GI_Y], reste: v.gisements[b + GI_RESTE], tenu: (v.gisements[b + GI_TENU_RAYON] & 1) === 1 };
  }
  const jouer = c => { sortie.push(c); libres--; };
  return {
    v, D, m, odeurs, epingles, libres: () => libres, jouer,
    appel(p, repit) {
      const k = `${p.x},${p.y}`;
      if (libres <= 0 || epingles.some(e => Math.abs(e.x - p.x) <= 3 && Math.abs(e.y - p.y) <= 3) || v.tic - (m.appels[k] ?? -Infinity) < repit) return;
      m.appels[k] = v.tic; jouer({ type: 'appeler', x: p.x, y: p.y, typeAppel: 'etendue' });
    },
    aPrendre: n => (flocons[n] === undefined ? odeurs[n] : flocons[n].tenu || !(flocons[n].reste > 0) ? null : flocons[n]),
  };
}
const riche = t => { const p = t.aPrendre(RICHE); if (t.libres() > 1 && p !== null) t.appel(p, REPIT.riche); };

function vivres(t) { for (const n of [5, 4, 2, 1]) { const p = t.aPrendre(n); if (p !== null) t.appel(p, REPIT.vivres); } }
function trancher(t) {
  if (t.v.tic > OUVERTURE) {
    const r = coupeQuiAffame(t.v, coeurAzur(t.v), t.D), W = t.v.W;
    if (r.etat === 'cache') t.appel({ x: GOUTTE_BLEUE.x - 15, y: GOUTTE_BLEUE.y }, REPIT.bras);
    else if (r.coupe !== null) { if (t.libres() > 0) t.jouer(r.coupe); }
    else if (r.lieu >= 0) t.appel({ x: r.lieu % W, y: (r.lieu - r.lieu % W) / W }, REPIT.bras);
  }
  riche(t);
}
function assaut(t) {
  const { v, D, m } = t, W = v.W, H = v.H, P = v.proprio, i0 = coeurAzur(v);
  if (v.tic > OUVERTURE) {
    const c = i0 >= 0 ? { x: i0 % W, y: (i0 - i0 % W) / W } : GOUTTE_BLEUE, dans = (x, y) => x >= 0 && y >= 0 && x < W && y < H;
    // mordre ses cellules à deux du cœur, au contact du corps
    for (let y = c.y - 2; y <= c.y + 2; y++) for (let x = c.x - 2; x <= c.x + 2; x++) {
      const i = y * W + x;
      if (!dans(x, y) || t.libres() <= 0 || P[i] !== AZUR || (x === c.x && y === c.y) || v.tic - (m.morsures[i] ?? -Infinity) < REPIT.morsure) continue;
      let touche = false;
      for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) if (dans(x + a, y + b) && P[(y + b) * W + x + a] === JOUEUR) touche = true;
      if (touche) { m.morsures[i] = v.tic; t.jouer({ type: 'mordre', cible: AZUR, x, y }); }
    }
    // la cellule libre la plus proche du corps sur l'anneau le plus serré autour de son cœur : un Appel, puis une Poussée
    let bord = -1;
    for (let a = 2; a <= 12 && bord < 0; a++) for (let y = c.y - a; y <= c.y + a; y++) for (let x = c.x - a; x <= c.x + a; x++) {
      if (Math.max(Math.abs(x - c.x), Math.abs(y - c.y)) !== a || !dans(x, y)) continue;
      const i = y * W + x;
      if (P[i] === PROPRIO_LIBRE && (bord < 0 || D[i] < D[bord])) bord = i;
    }
    const e = t.epingles.find(q => Math.abs(q.x - c.x) <= 13 && Math.abs(q.y - c.y) <= 13);
    if (e === undefined) { if (bord >= 0) t.appel({ x: bord % W, y: (bord - bord % W) / W }, REPIT.bord); }
    else if (v.tic - m.poussee > REPIT.poussee && t.libres() > 0) { m.poussee = v.tic; t.jouer({ type: 'pousser', epingle: e.n }); }
  }
  riche(t);
}

// (décision 196, prototype) les réponses visées. lame : trancher sans attendre qu'elle ait vidé son flocon de départ, le trait qui lui ôte le plus de flocons
function lame(t) {
  if (t.v.tic > OUVERTURE) {
    const i0 = coeurAzur(t.v), W = t.v.W, a = coupeQuiAffame(t.v, i0, t.D), r = a.etat === 'dessus' || (a.etat === 'nourri' && a.coupe === null && a.lieu < 0) ? coupeQuiPrive(t.v, i0, t.D) : a;
    if (a.etat === 'cache') t.appel({ x: GOUTTE_BLEUE.x - 15, y: GOUTTE_BLEUE.y }, REPIT.bras);
    else if (r.coupe !== null) { if (t.libres() > 0) t.jouer(r.coupe); }
    else if (r.lieu >= 0) t.appel({ x: r.lieu % W, y: (r.lieu - r.lieu % W) / W }, REPIT.bras);
  }
  riche(t);
}
// voit-on Azur à quatre cellules ou moins de (x, y) ?
function azurPres(v, x, y, r = 4) { for (let b = y - r; b <= y + r; b++) for (let a = x - r; a <= x + r; a++) if (a >= 0 && b >= 0 && a < v.W && b < v.H && v.proprio[b * v.W + a] === AZUR) return true; return false; }
// centreDabord : le riche seul, puis un seul des deux flocons d'Azur (celui où on ne la voit pas), puis le sien, puis l'autre
function centreDabord(t) {
  const { v, m } = t;
  if (t.aPrendre(RICHE) !== null && v.tic < 900 && m.riche !== true) { t.appel(t.odeurs[RICHE], REPIT.vivres); return; }
  m.riche = true;
  if (m.cible === undefined) m.cible = azurPres(v, t.odeurs[5].x, t.odeurs[5].y) && !azurPres(v, t.odeurs[4].x, t.odeurs[4].y) ? 4 : 5;
  for (const n of [RICHE, m.cible, PROCHE, 9 - m.cible]) { const p = t.aPrendre(n); if (p !== null) t.appel(p, REPIT.vivres); }
}
// tenir : le riche et le sien, Tenir sur le bras au plus près d'elle, l'autre Appel reprend ce qu'elle a pris, puis va aux flocons libres
function tenir(t) {
  const { v, m } = t, W = v.W;
  for (const n of [RICHE, PROCHE]) { const p = t.aPrendre(n); if (p !== null) t.appel(p, REPIT.vivres); }
  if (v.tic > OUVERTURE && t.libres() > 0 && v.tic - (m.tenir ?? -Infinity) > 900) {
    let i = -1, d = Infinity;
    for (let a = 0; a < v.N; a++) {
      if (v.proprio[a] !== JOUEUR) continue;
      const x = a % W, y = (a - x) / W, e = (x - GOUTTE_BLEUE.x) * (x - GOUTTE_BLEUE.x) + (y - GOUTTE_BLEUE.y) * (y - GOUTTE_BLEUE.y);
      if (e < d) { d = e; i = a; }
    }
    if (i >= 0) { m.tenir = v.tic; t.jouer({ type: 'appeler', x: i % W, y: (i - i % W) / W, ordre: 'tenir' }); }
  }
  for (const n of [5, 4]) { const p = t.aPrendre(n); if (p !== null && !azurPres(v, p.x, p.y)) t.appel(p, REPIT.vivres); }
}
// raid : dès que son bras est dehors (ou à 90 s), droit sur son cœur : un Appel au plus près de lui, la Poussée dessus, et mordre ce qui bouche
function raid(t) {
  const { v, m } = t, W = v.W, P = v.proprio;
  if (m.parti !== true && v.tic > 300) { if (v.tic > 900) m.parti = true; else for (let i = 0; i < v.N && m.parti !== true; i++) if (P[i] === AZUR && i % W < 78) m.parti = true; }
  if (m.parti === true) auCoeur(t, 0);
  riche(t);
}
// aller au cœur : un Appel au plus près de lui, la Poussée dessus, et mordre ce qui bouche ; `garder` : les jetons qu'il laisse libres pour la Lame
function auCoeur(t, garder) {
  const { v, m } = t, W = v.W, H = v.H, P = v.proprio, i0 = coeurAzur(v);
  {
    const c = i0 >= 0 ? { x: i0 % W, y: (i0 - i0 % W) / W } : GOUTTE_BLEUE;
    let bord = -1, db = Infinity, mord = -1, dm = Infinity;
    for (let i = 0; i < v.N; i++) {
      const x = i % W, y = (i - x) / W, e = (x - c.x) * (x - c.x) + (y - c.y) * (y - c.y); if (e > 400) continue;
      if (P[i] === PROPRIO_LIBRE && t.D[i] < 200 && e >= 4 && (e < db || (e === db && t.D[i] < t.D[bord]))) { db = e; bord = i; }
      if (P[i] === AZUR && i !== i0 && e < dm && v.tic - (m.morsures[i] ?? -Infinity) >= REPIT.morsure) {
        let touche = false; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) if (x + a >= 0 && y + b >= 0 && x + a < W && y + b < H && P[(y + b) * W + x + a] === JOUEUR) touche = true;
        if (touche) { dm = e; mord = i; }
      }
    }
    const e = t.epingles.find(q => (q.x - c.x) * (q.x - c.x) + (q.y - c.y) * (q.y - c.y) <= 400);
    if (e === undefined) { if (bord >= 0) t.appel({ x: bord % W, y: (bord - bord % W) / W }, REPIT.bord); else t.appel({ x: GOUTTE_BLEUE.x - 15, y: GOUTTE_BLEUE.y }, REPIT.bras); }
    else if (v.tic - m.poussee > 360 && t.libres() > garder) { m.poussee = v.tic; t.jouer({ type: 'pousser', epingle: e.n }); }
    if (mord >= 0 && t.libres() > garder) { m.morsures[mord] = v.tic; t.jouer({ type: 'mordre', cible: AZUR, x: mord % W, y: (mord - mord % W) / W }); }
  }
}

// le trait accepté ici qui sépare de son cœur (ou de sa brèche, tant qu'il n'est pas vu) le plus de cellules d'Azur parmi celles qu'on voit, `mini` au moins ; null sinon
function traitQuiSepare(v, mini) {
  const W = v.W, H = v.H, P = v.proprio, i0 = coeurAzur(v), vu = new Uint8Array(v.N), file = [], cs = [];
  let source = i0, d0 = Infinity, n = 0;
  for (let i = 0; i < v.N; i++) if (P[i] === AZUR) { n++; cs.push(i); if (i0 < 0) { const x = i % W - GOUTTE_BLEUE.x, y = (i - i % W) / W - GOUTTE_BLEUE.y, e = x * x + y * y; if (e < d0) { d0 = e; source = i; } } }
  if (n < mini) return null;
  const compter = c => {   // les cellules encore reliées à la source, le trait passé
    const ux = c.x1 - c.x0, uy = c.y1 - c.y0, uu = ux * ux + uy * uy, ote = i => { const x = i % W - c.x0, y = (i - i % W) / W - c.y0, t = Math.max(0, Math.min(1, (x * ux + y * uy) / uu)), a = x - t * ux, b = y - t * uy; return a * a + b * b < 2.25; };
    if (ote(source)) return n;
    vu.fill(0); file.length = 0; file.push(source); vu[source] = 1;
    for (let q = 0; q < file.length; q++) { const i = file[q], x = i % W; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const j = i + b * W + a; if (x + a < 0 || x + a >= W || j < 0 || j >= v.N || vu[j] === 1 || P[j] !== AZUR) continue; vu[j] = 1; if (!ote(j)) file.push(j); } }
    return file.length;
  };
  let mieux = null, sm = mini - 1;
  for (const i of cs) {
    const x = i % W, y = (i - x) / W; let pres = false;
    for (let b = -4; b <= 4 && !pres; b++) for (let a = -4; a <= 4; a++) if (x + a >= 0 && x + a < W && y + b >= 0 && y + b < H && P[(y + b) * W + x + a] === JOUEUR) { pres = true; break; }
    if (!pres) continue;
    for (const [nx, ny] of [[1, 0], [0, 1], [Math.SQRT1_2, Math.SQRT1_2], [Math.SQRT1_2, -Math.SQRT1_2]]) {
      const c = { type: 'couper', x0: Math.round(x - 2 * nx), y0: Math.round(y - 2 * ny), x1: Math.round(x + 2 * nx), y1: Math.round(y + 2 * ny), cible: AZUR };
      const non = refusCoupe(v, c); if (non !== 0 && non !== RAISONS.aucunJeton) continue;
      const s = n - compter(traitALaPortee(v, c)); if (s > sm) { sm = s; mieux = c; }
    }
  }
  return mieux;
}
// (décision 202) la coupe vraie, celle que l'écran peut proposer : un trait que la Lame porte à cet instant qui sépare de son cœur (ou, caché, de sa
// cellule vue la plus proche de lui) une part vue de son corps posée sur un flocon non vide : ce flocon la nourrissait, il ne la nourrit plus. Le trait qui
// lui ôte le plus de cellules ; { coupe, cellules, flocon } ou null. Ce qui n'est pas relié à cette cellule dans ce qu'on voit ne compte pas.
export function coupeVraie(v) {
  const W = v.W, H = v.H, P = v.proprio, i0 = coeurAzur(v), sol = new Int8Array(v.N).fill(-1), vu = new Uint8Array(v.N), avant = new Uint8Array(v.N), file = [];
  let source = i0, d0 = Infinity;
  if (i0 < 0) for (let i = 0; i < v.N; i++) if (P[i] === AZUR) { const x = i % W - GOUTTE_BLEUE.x, y = (i - i % W) / W - GOUTTE_BLEUE.y, e = x * x + y * y; if (e < d0) { d0 = e; source = i; } }
  if (source < 0) return null;
  for (let r = 0; r < GI_LIGNES; r++) {
    const b = r * GI_LARGEUR, n = v.gisements[b + GI_NUMERO], gx = v.gisements[b + GI_X], gy = v.gisements[b + GI_Y]; if (n === VIDE || !(v.gisements[b + GI_RESTE] > 0)) continue;
    for (let y = gy - 2; y <= gy + 2; y++) for (let x = gx - 2; x <= gx + 2; x++) if (x >= 0 && y >= 0 && x < W && y < H && (x - gx) * (x - gx) + (y - gy) * (y - gy) <= 4) sol[y * W + x] = n;
  }
  const suivre = (marque, ote) => {
    marque.fill(0); file.length = 0; file.push(source); marque[source] = 1;
    for (let q = 0; q < file.length; q++) { const i = file[q], x = i % W; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const j = i + b * W + a; if (x + a < 0 || x + a >= W || j < 0 || j >= v.N || marque[j] === 1 || P[j] !== AZUR || ote(j)) continue; marque[j] = 1; file.push(j); } }
    return file.length;
  };
  suivre(avant, () => false); const corps = file.slice();
  let mieux = null;
  for (const i of corps) {
    const x = i % W, y = (i - x) / W; if (!azurPresJoueur(v, x, y)) continue;
    for (const [nx, ny] of [[1, 0], [0, 1], [Math.SQRT1_2, Math.SQRT1_2], [Math.SQRT1_2, -Math.SQRT1_2]]) {
      const c = { type: 'couper', x0: Math.round(x - 2 * nx), y0: Math.round(y - 2 * ny), x1: Math.round(x + 2 * nx), y1: Math.round(y + 2 * ny), cible: AZUR };
      const non = refusCoupe(v, c); if (non !== 0 && non !== RAISONS.aucunJeton) continue;
      const ux = c.x1 - c.x0, uy = c.y1 - c.y0, uu = ux * ux + uy * uy, ote = j => { const a = j % W - c.x0, b = (j - j % W) / W - c.y0, t = Math.max(0, Math.min(1, (a * ux + b * uy) / uu)), e = a - t * ux, f = b - t * uy; return e * e + f * f < 2.25; };
      if (ote(source)) continue;
      suivre(vu, ote);
      let n = 0, flocon = -1; for (const j of corps) if (vu[j] === 0 && !ote(j)) { n++; if (sol[j] >= 0) flocon = sol[j]; }
      if (flocon >= 0 && (mieux === null || n > mieux.cellules)) mieux = { coupe: c, cellules: n, flocon };
    }
  }
  return mieux;
}
function azurPresJoueur(v, x, y) { for (let b = -4; b <= 4; b++) for (let a = -4; a <= 4; a++) if (x + a >= 0 && x + a < v.W && y + b >= 0 && y + b < v.H && v.proprio[(y + b) * v.W + x + a] === JOUEUR) return true; return false; }
/** L'écran qui propose la coupe vraie, lu toutes les secondes ; le joueur la suit REACTION tics après, si elle tient encore. Sans jeton, il lève sa plus vieille
 * épingle sans « d'abord », comme pour Relier et Tenir (suivre-ecran.mjs), et ne pose rien d'ici là, ATTENTE tics au plus. `dites` : [{ tic, suivi, cellules, flocon }]. */
function proposerCoupe(suit) {
  const dites = []; let P = null, courante = null, derniere = -Infinity, attend = -Infinity;
  return { dites, partie(p) { P = p; }, attend: tic => tic - attend < ATTENTE, voir(v) {
    if (v.tic % 10 !== 0 || v.tic - derniere < 180) return;
    const c = coupeVraie(v); if (c === null) { courante = null; attend = -Infinity; return; }
    if (courante === null) dites.push(courante = { tic: v.tic, suivi: null, cellules: c.cellules, flocon: c.flocon });
    if (!suit || v.tic - courante.tic < REACTION) return;
    if (jetonsLibres(v) > 0) { courante.suivi = derniere = v.tic; courante = null; attend = -Infinity; soumettreJoueur(P, c.coupe); return; }
    if (v.tic - attend < ATTENTE) return;
    let vieille = null; for (let e = 0; e < EP_LIGNES; e++) { const b = e * EP_LARGEUR, n = v.epingles[b + EP_NUMERO]; if (n !== VIDE && v.ordres?.[e * OR_LARGEUR + OR_DABORD] !== 1 && (vieille === null || v.epingles[b + EP_T0] < vieille.t0)) vieille = { n, t0: v.epingles[b + EP_T0] }; }
    if (vieille !== null) { attend = v.tic; soumettreJoueur(P, { type: 'rappeler', epingle: vieille.n }); }
  } };
}
// garde : le riche et le sien ; la Lame dès que son bras approche ; et, le bras repoussé (ou à 150 s), un flocon à elle, puis l'autre
function garde(t, coupe = true) {
  const { v, m } = t;
  if (coupe && t.libres() > 0 && v.tic > OUVERTURE && v.tic - (m.lame ?? -Infinity) > m.repitLame) { const c = traitQuiSepare(v, 10); if (c !== null) { m.lame = v.tic; m.repousse = true; t.jouer(c); } }
  for (const n of [RICHE, PROCHE]) { const p = t.aPrendre(n); if (p !== null) t.appel(p, REPIT.vivres); }
  if (m.repousse !== true && v.tic < 1500) return;
  if (m.cible === undefined) m.cible = azurPres(v, t.odeurs[5].x, t.odeurs[5].y) && !azurPres(v, t.odeurs[4].x, t.odeurs[4].y) ? 4 : 5;
  for (const n of [m.cible, 9 - m.cible]) { const p = t.aPrendre(n); if (p !== null && t.libres() > 1) t.appel(p, REPIT.vivres); }
}

// (décision 200, ablation) gardeSans : la même garde, sans une seule coupe : ce qui reste est l'ordre de ses Appels
function gardeSans(t) { garde(t, false); }

// (décision 202) complet : le centre et le sien ; la Lame comme garde ; puis, le bras d'Azur coupé (ou à 150 s), un flocon à elle (la seconde prise), son
// cœur (auCoeur), et l'autre flocon quand il reste des jetons. `sauf` : le geste ôté (lame, coeur, prise).
function complet(t, sauf = '') {
  const { v, m } = t;
  if (sauf !== 'lame' && t.libres() > 0 && v.tic > OUVERTURE && v.tic - (m.lame ?? -Infinity) > m.repitLame) { const c = traitQuiSepare(v, 10); if (c !== null) { m.lame = v.tic; m.repousse = true; t.jouer(c); } }
  for (const n of [RICHE, PROCHE]) { const p = t.aPrendre(n); if (p !== null) t.appel(p, REPIT.vivres); }
  if (m.repousse !== true && v.tic < 1500) return;
  if (m.cible === undefined) m.cible = azurPres(v, t.odeurs[5].x, t.odeurs[5].y) && !azurPres(v, t.odeurs[4].x, t.odeurs[4].y) ? 4 : 5;
  if (sauf !== 'prise') { const p = t.aPrendre(m.cible); if (p !== null && t.libres() > 1) t.appel(p, REPIT.vivres); }
  if (sauf !== 'coeur' && t.libres() > 0) auCoeur(t, sauf === 'lame' ? 0 : 1);
  if (sauf !== 'prise') { const p = t.aPrendre(9 - m.cible); if (p !== null && t.libres() > 1) t.appel(p, REPIT.vivres); }
}

// (décision 202, second réglage) complet2 : un geste à la fois. Le centre seul ; puis, tenu (ou à 90 s), une seconde prise à la fois : un flocon à elle, le sien,
// l'autre ; la Lame garde toujours un jeton. Le cœur, quand elle n'a plus qu'un flocon (on ne la voit plus à aucun des trois autres), ou, `tot`, dès son bras
// coupé ; la prise passe devant tant que le cœur n'a pas sa raison, et derrière ensuite. `sauf` : le geste ôté ; sans prise, il ne tient que le centre.
function complet2(t, sauf = '', tot = false) {
  const { v, m } = t, ote = k => sauf.split('+').includes(k);
  if (!ote('lame') && !ote('garde') && t.libres() > 0 && v.tic > OUVERTURE && v.tic - (m.lame ?? -Infinity) > m.repitLame) { const c = traitQuiSepare(v, 10); if (c !== null) { m.lame = v.tic; m.repousse = true; t.jouer(c); } }
  const centre = t.aPrendre(RICHE), garder = ote('lame') ? 0 : 1;
  if (centre !== null) t.appel(t.odeurs[RICHE], REPIT.vivres); else m.riche = true;
  if (m.riche !== true && v.tic < 900) return;
  if (m.cible === undefined) m.cible = azurPres(v, t.odeurs[5].x, t.odeurs[5].y) && !azurPres(v, t.odeurs[4].x, t.odeurs[4].y) ? 4 : 5;
  const seule = v.tic > 1200 && !azurPres(v, t.odeurs[4].x, t.odeurs[4].y) && !azurPres(v, t.odeurs[5].x, t.odeurs[5].y) && !azurPres(v, t.odeurs[RICHE].x, t.odeurs[RICHE].y);
  const prendre = () => { if (ote('prise')) return; for (const n of [m.cible, PROCHE, 9 - m.cible]) { const p = t.aPrendre(n); if (p === null) continue; if (t.libres() > garder) t.appel(p, REPIT.vivres); return; } };
  if (!ote('coeur') && t.libres() > 0 && (seule || (tot && m.repousse === true) || v.tic > 2400)) auCoeur(t, garder);
  prendre();
}

// (décision 202) ordresTout : `ordres`, la coupe vraie, et « va à son cœur » dès que l'écran peut le dire : ce qui reste à manger à son cœur (champ 51, le nombre
// du panneau), au débit le plus lent mesuré (1,2 S par seconde), la nourrit encore après 0:00, une fois son bras coupé (ou à 180 s). Il y va alors à chaque décision, et prend avec ce qui reste.
const DEBIT10 = 12, FIN = 6000;
function ordresTout(t) {
  const { v, m } = t, reste = v.vivres !== undefined ? v.vivres[VI_RESTE] : -1;
  if (m.versCoeur === undefined && (m.coupee === true || v.tic >= 1800) && reste >= 0 && reste * 100 > DEBIT10 * (FIN - v.tic)) m.versCoeur = v.tic;
  if (m.versCoeur !== undefined && t.libres() > 0) auCoeur(t, 0);
  vivres(t);
}
// (T2b-21) son cœur vu et nourri : le trait qui l'affame, s'il est à portée ; sinon un Appel là d'où il le sera
function approcher(t) {
  const { v, m } = t; if (v.tic < 1200 || t.libres() <= 0) return; const r = coupeQuiAffame(v, coeurAzur(v), t.D), W = v.W; if (r.etat !== 'nourri') return;
  if (r.coupe !== null) { if (v.tic - (m.lame ?? -Infinity) > m.repitLame) { m.lame = v.tic; t.jouer(r.coupe); } } else if (r.lieu >= 0) t.appel({ x: r.lieu % W, y: (r.lieu - r.lieu % W) / W }, REPIT.bras);
}
// (T2b-21) son cœur vu, deux flocons ou plus : le trait à portée qui lui en ôte
function priver(t) {
  const { v, m } = t, i0 = coeurAzur(v); if (v.tic < OUVERTURE || i0 < 0 || t.libres() <= 0 || v.tic - (m.lame ?? -Infinity) <= m.repitLame) return;
  const r = coupeQuiPrive(v, i0, t.D); if (r.coupe !== null) { m.lame = v.tic; t.jouer(r.coupe); }
}
const unSeul = n => n > 0 && (n & (n - 1)) === 0, elleEstSeule = t => t.v.tic > 1200 && t.v.vivres !== undefined && unSeul(t.v.vivres[VI_FLOCONS]), elleTiendra = t => { const r = t.v.vivres !== undefined ? t.v.vivres[VI_RESTE] : -1; return t.v.tic > 1200 && r >= 0 && r * 10 > FIN - t.v.tic; };
// vivres, et son cœur dès que `quand` le dit ; `versCoeur` : ce tic ; `sansJeton` : combien de décisions y ont manqué d'un Appel libre
function ordresCoeur(t, quand) {
  const { v, m } = t; if (m.versCoeur === undefined && quand(t)) m.versCoeur = v.tic;
  if (m.versCoeur !== undefined) { if (t.libres() > 0) auCoeur(t, 0); else m.sansJeton = (m.sansJeton ?? 0) + 1; }
  vivres(t);
}
// La phrase « Il ne lui reste qu'un flocon : va presser son cœur », à son cœur s'il le voit, sinon là où elle est partie, suivie REACTION tics après avoir paru, en plus de ce que le joueur fait déjà (`suite`).
// `quel` : tout, ou seulement quand ce flocon est celui de départ de son cœur (presse), ou un autre (suis : son cœur l'a quitté) ; `simple` : un seul Appel à l'endroit montré, ni Poussée ni Morsure
const PRES = 9, chezElle = v => v.vivres[VI_X] < 0 || Math.hypot(v.vivres[VI_X] - GOUTTE_BLEUE.x, v.vivres[VI_Y] - GOUTTE_BLEUE.y) <= PRES;
function phrase(suite, quel = 'tout', simple = false) {
  return t => {
    const { v, m } = t, oui = v.tic > 1200 && v.vivres !== undefined && unSeul(v.vivres[VI_FLOCONS]) && (quel === 'tout' || chezElle(v) === (quel === 'presse'));
    if (m.versCoeur === undefined) { if (!oui) m.dite = undefined; else { m.dite ??= v.tic; if (v.tic - m.dite >= REACTION) { m.versCoeur = v.tic; m.chezElle = chezElle(v); m.montre = v.vivres[VI_X] >= 0; } } }
    if (m.versCoeur !== undefined) {
      if (t.libres() <= 0) m.sansJeton = (m.sansJeton ?? 0) + 1;
      else if (!simple) auCoeur(t, 0);
      else { const i0 = coeurAzur(v), c = i0 >= 0 ? { x: i0 % v.W, y: (i0 - i0 % v.W) / v.W } : GOUTTE_BLEUE; if (!t.epingles.some(q => Math.hypot(q.x - c.x, q.y - c.y) <= 4)) t.appel(c, REPIT.bord); }
    }
    suite?.(t);
  };
}
// (décision 253 d, le jugement) Ce que le panneau Objectif de la tête écrit, relu à chaque trame par son propre code : `reste`, « Il ne lui reste qu'un flocon. » ; `dits`, les tics où « Elle a de quoi manger jusqu'à 0:00. »
// paraît (positifs) et disparaît (négatifs).
function lirePanneau() {
  const s = creerSuiviVivres(), p = { condition: '', progres: 0, alerte: false }, dits = []; let dite = false;
  return { dits, reste: false, voir(v) {
    p.condition = ''; p.etape = ''; suivreVivres(v, s); vivresAuPanneau(v, s, p); this.reste = /Il ne lui reste qu'un flocon/.test(p.condition);
    if (p.table !== dite) { dite = p.table; dits.push(dite ? v.tic : -v.tic); }
  } };
}
// (décision 252 b) L'état et sa cause, « Il ne lui reste qu'un flocon », sans le geste : qui prend les flocons prend aussi celui-là, REACTION tics après l'avoir lu ; un Appel, comme aux autres
function etat(suite) {
  return t => {
    const { v, m } = t, oui = m.panneau.reste && unSeul(v.vivres[VI_FLOCONS]);
    if (!oui) m.dite = undefined; else { m.dite ??= v.tic; if (v.tic - m.dite >= REACTION) { m.versCoeur ??= v.tic; const n = 31 - Math.clz32(v.vivres[VI_FLOCONS]), p = t.aPrendre(n) ?? (n === 3 ? GOUTTE_BLEUE : undefined); if (p) t.appel(p, REPIT.vivres); } }
    suite?.(t);
  };
}
// (décision 202) ordresLame : `ordres`, et la Lame quand elle peut trancher dix cellules : ce que vaudrait l'écran s'il proposait la coupe
function ordresLame(t) {
  const { v, m } = t;
  if (t.libres() > 0 && v.tic > OUVERTURE && v.tic - (m.lame ?? -Infinity) > m.repitLame) { const c = traitQuiSepare(v, 10); if (c !== null) { m.lame = v.tic; t.jouer(c); } }
  vivres(t);
}

// (décision 200, prototype) roue : garde jusqu'à ce qu'Azur annonce une conduite, puis le geste qui y répond (m.annonce, ce que l'écran dirait ; voir REPONSES)
const REPONSES = [garde, raid, centreDabord, garde];
function roue(t) { REPONSES[t.m.annonce ?? 0](t); }
// aveugle : les trois mêmes gestes, un autre toutes les 90 s, sans lire l'annonce
function aveugle(t) { [garde, raid, centreDabord][Math.floor(t.v.tic / 900) % 3](t); }

/** Les plans : les odeurs appelées à l'ouverture, et ce qu'il fait ensuite. */
export const PLANS = Object.freeze({
  attendre: { ouverture: [RICHE, PROCHE], suite: null }, attendre3: { ouverture: [RICHE, 5, 4], suite: null },
  vivres: { ouverture: [RICHE, 5, 4], suite: vivres }, trancher: { ouverture: [RICHE, PROCHE], suite: trancher }, assaut: { ouverture: [RICHE, PROCHE], suite: assaut },
  ordres: { ouverture: [RICHE, 5, 4], suite: vivres, suit: true },
  lame: { ouverture: [RICHE, PROCHE], suite: lame }, garde: { ouverture: [RICHE, PROCHE], suite: garde }, centreDabord: { ouverture: [RICHE], suite: centreDabord }, tenir: { ouverture: [RICHE, PROCHE], suite: tenir }, gardeSans: { ouverture: [RICHE, PROCHE], suite: gardeSans }, complet: { ouverture: [RICHE, PROCHE], suite: t => complet(t) },
  completSansLame: { ouverture: [RICHE, PROCHE], suite: t => complet(t, 'lame') }, completSansCoeur: { ouverture: [RICHE, PROCHE], suite: t => complet(t, 'coeur') }, completSansPrise: { ouverture: [RICHE, PROCHE], suite: t => complet(t, 'prise') },
  // (décision 207-3) `ordres` qui ne suit pas une des propositions d'aujourd'hui : laquelle lui coûte ?
  ordresSansDabord: { ouverture: [RICHE, 5, 4], suite: vivres, suit: true, sauf: ['dabord'] },
  ordresSansTenir: { ouverture: [RICHE, 5, 4], suite: vivres, suit: true, sauf: ['tenir'] },
  ordresSansRelier: { ouverture: [RICHE, 5, 4], suite: vivres, suit: true, sauf: ['relier'] },
  ordresSansRoute: { ouverture: [RICHE, 5, 4], suite: vivres, suit: true, sauf: ['route'] },
  ordresSansCoeur: { ouverture: [RICHE, 5, 4], suite: vivres, suit: true, sauf: ['coeur'] },
  ordresJeune: { ouverture: [RICHE, 5, 4], suite: vivres, suit: true, leve: 'jeune' }, ordresAttend: { ouverture: [RICHE, 5, 4], suite: vivres, suit: true, leve: 'aucune' },
  ordresJoueur: { ouverture: [RICHE, 5, 4], suite: vivres, suit: true, leve: 'joueur' }, ordresJoueurMoitie: { ouverture: [RICHE, 5, 4], suite: vivres, suit: true, leve: 'joueur', moitie: true },
  ordresJoueurSansTenir: { ouverture: [RICHE, 5, 4], suite: vivres, suit: true, leve: 'joueur', sauf: ['tenir'] },
  ordresMoitie: { ouverture: [RICHE, 5, 4], suite: vivres, suit: true, moitie: true },
  // (décision 209) l'écran sans [Tenir], et une proposition de plus ôtée
  muetDabord: { ouverture: [RICHE, 5, 4], suite: vivres, suit: true, leve: 'joueur', sauf: ['tenir', 'dabord'] }, muetCoeur: { ouverture: [RICHE, 5, 4], suite: vivres, suit: true, leve: 'joueur', sauf: ['tenir', 'coeur'] },
  // (décision 207-3) l'écran neuf : aucune des propositions d'aujourd'hui, seulement la coupe vraie et « va à son cœur »
  ordresNeuf: { ouverture: [RICHE, 5, 4], suite: ordresTout, suit: true, coupe: true, sauf: ['dabord', 'tenir', 'relier', 'route', 'coeur'] },
  ordresTout: { ouverture: [RICHE, 5, 4], suite: ordresTout, suit: true, coupe: true }, ordresCoupe: { ouverture: [RICHE, 5, 4], suite: vivres, suit: true, coupe: true }, ordresLame: { ouverture: [RICHE, 5, 4], suite: ordresLame, suit: true },
  complet2: { ouverture: [RICHE], suite: t => complet2(t) }, complet2SansLame: { ouverture: [RICHE], suite: t => complet2(t, 'lame') }, complet2SansCoeur: { ouverture: [RICHE], suite: t => complet2(t, 'coeur') }, complet2SansPrise: { ouverture: [RICHE], suite: t => complet2(t, 'prise') },
  complet3: { ouverture: [RICHE], suite: t => complet2(t, '', true) }, complet3SansLame: { ouverture: [RICHE], suite: t => complet2(t, 'lame', true) }, complet3SansCoeur: { ouverture: [RICHE], suite: t => complet2(t, 'coeur', true) }, complet3SansPrise: { ouverture: [RICHE], suite: t => complet2(t, 'prise', true) },
  // (décision 224 e) complet4 : complet3, et la Lame dans ses trois usages : la garde, le trait que l'écran propose, les ciseaux d'une coupe annoncée ; sans Lame, aucun des trois
  complet4: { ouverture: [RICHE], suite: t => complet2(t, '', true), trait: true, pare: true }, complet4SansLame: { ouverture: [RICHE], suite: t => complet2(t, 'lame', true) },
  complet4SansCoeur: { ouverture: [RICHE], suite: t => complet2(t, 'coeur', true), trait: true, pare: true }, complet4SansPrise: { ouverture: [RICHE], suite: t => complet2(t, 'prise', true), trait: true, pare: true },
  // un seul des usages de la Lame à la fois
  complet4Garde: { ouverture: [RICHE], suite: t => complet2(t, '', true) }, complet4Trait: { ouverture: [RICHE], suite: t => complet2(t, 'garde', true), trait: true }, complet4Pare: { ouverture: [RICHE], suite: t => complet2(t, 'garde', true), pare: true },
  // (après le premier tri de 224 e : la garde, seule, coûte 25 parties sous la règle de la portée) complet5 : la Lame comme l'écran la montre, le trait proposé et les ciseaux ; sans elle, complet4SansLame
  complet5: { ouverture: [RICHE], suite: t => complet2(t, 'garde', true), trait: true, pare: true }, complet5SansCoeur: { ouverture: [RICHE], suite: t => complet2(t, 'garde+coeur', true), trait: true, pare: true }, complet5SansPrise: { ouverture: [RICHE], suite: t => complet2(t, 'garde+prise', true), trait: true, pare: true },
  // (le tri sur v2 = 343e8efc) prendreUn : complet5 sans la Lame ni le cœur, le centre puis un flocon à la fois : le plan à un geste du joueur ; completLame0 : ni trait ni ciseaux, c'est complet4SansLame
  prendreUn: { ouverture: [RICHE], suite: t => complet2(t, 'lame+coeur', true) },
  // (le même tri) les plans à un geste qui lisent la coupe : le trait proposé et les ciseaux annoncés, en plus
  assautLit: { ouverture: [RICHE, PROCHE], suite: assaut, trait: true, pare: true }, vivresLit: { ouverture: [RICHE, 5, 4], suite: vivres, trait: true, pare: true }, trancherLit: { ouverture: [RICHE, PROCHE], suite: trancher, trait: true, pare: true },
  ordres4: { ouverture: [RICHE, 5, 4], suite: vivres, tout: true }, ordres4Pare: { ouverture: [RICHE, 5, 4], suite: vivres, tout: true, pare: true },
  // (207-3 au lieu c24x65) ordres qui suit tout et pare, et la phrase que l'écran ne dit pas : « va à son cœur ». Seule : dès qu'un seul flocon la nourrit (le filet, champ 51) ; Reste : dès que
  // ce qui lui reste à manger, à 1 S par seconde (le plus lent mesuré), la mène au-delà de 0:00 ; 240 : à quatre minutes, sans rien lire (le témoin)
  ordresSeule: { ouverture: [RICHE, 5, 4], suite: t => ordresCoeur(t, elleEstSeule), tout: true, pare: true }, ordresReste: { ouverture: [RICHE, 5, 4], suite: t => ordresCoeur(t, elleTiendra), tout: true, pare: true }, ordres240: { ouverture: [RICHE, 5, 4], suite: t => ordresCoeur(t, u => u.v.tic > 2400), tout: true, pare: true },
  // la phrase, en plus de ce que chacun fait : qui suit tout l'écran (ordresPhrase, et une seule des deux moitiés), un seul Appel (ordresAppel), et ceux qui ne suivent qu'elle
  ordresPhrase: { ouverture: [RICHE, 5, 4], suite: phrase(vivres), tout: true, pare: true }, ordresPresse: { ouverture: [RICHE, 5, 4], suite: phrase(vivres, 'presse'), tout: true, pare: true }, ordresSuis: { ouverture: [RICHE, 5, 4], suite: phrase(vivres, 'suis'), tout: true, pare: true },
  ordresAppel: { ouverture: [RICHE, 5, 4], suite: phrase(vivres, 'tout', true), tout: true, pare: true },
  vivresPhrase: { ouverture: [RICHE, 5, 4], suite: phrase(vivres) }, trancherPhrase: { ouverture: [RICHE, PROCHE], suite: phrase(trancher) }, assautPhrase: { ouverture: [RICHE, PROCHE], suite: phrase(assaut) }, attendre3Phrase: { ouverture: [RICHE, 5, 4], suite: phrase(null) },
  vivresAppel: { ouverture: [RICHE, 5, 4], suite: phrase(vivres, 'tout', true) }, attendre3Appel: { ouverture: [RICHE, 5, 4], suite: phrase(null, 'tout', true) },
  // (décision 252) chaque plan à un geste qui suit tout l'écran (vivres : c'est ordres4Pare) : sans la phrase (Suit), avec elle, le geste et l'instant dits (SuitGeste), ou l'état et sa cause seulement (Etat : le plan fait
  // son geste à lui sur ce que l'état nomme, un Appel au dernier flocon pour qui prend ; qui tranche, qui attaque, qui attend n'a rien de plus à faire, et joue Suit)
  trancherSuit: { ouverture: [RICHE, PROCHE], suite: trancher, tout: true, pare: true }, assautSuit: { ouverture: [RICHE, PROCHE], suite: assaut, tout: true, pare: true }, attendreSuit: { ouverture: [RICHE, PROCHE], suite: null, tout: true, pare: true }, attendre3Suit: { ouverture: [RICHE, 5, 4], suite: null, tout: true, pare: true },
  trancherSuitGeste: { ouverture: [RICHE, PROCHE], suite: phrase(trancher), tout: true, pare: true }, assautSuitGeste: { ouverture: [RICHE, PROCHE], suite: phrase(assaut), tout: true, pare: true }, attendreSuitGeste: { ouverture: [RICHE, PROCHE], suite: phrase(null), tout: true, pare: true }, attendre3SuitGeste: { ouverture: [RICHE, 5, 4], suite: phrase(null), tout: true, pare: true },
  ordresEtat: { ouverture: [RICHE, 5, 4], suite: etat(vivres), tout: true, pare: true },
  // (la phrase « Elle a de quoi manger jusqu'à 0:00 ») les mêmes, qui s'arrêtent net dès qu'elle paraît : ce qu'elle vaut si le joueur ne change plus rien
  ordresFige: { ouverture: [RICHE, 5, 4], suite: etat(vivres), tout: true, pare: true, fige: true }, assautFige: { ouverture: [RICHE, PROCHE], suite: assaut, tout: true, pare: true, fige: true }, trancherFige: { ouverture: [RICHE, PROCHE], suite: trancher, tout: true, pare: true, fige: true },
  complet5Fige: { ouverture: [RICHE], suite: t => complet2(t, 'garde', true), trait: true, pare: true, fige: true },
  // (T2b-21, couper compte) reserve : complet5 sans une coupe, mais qui garde un Appel comme lui ; pareFlocon, pareGros : il ne pare que la coupe qui lui ôte un flocon (ou quinze cellules) ; approche : son cœur vu
  // et nourri, sans trait à portée, un Appel là d'où un trait l'affamera ; prive : le trait qui lui ôte un flocon quand elle en a deux
  reserve: { ouverture: [RICHE], suite: t => complet2(t, 'garde', true) }, pareFlocon: { ouverture: [RICHE], suite: t => complet2(t, 'garde', true), trait: true, pare: { f: true, n: Infinity } }, pareGros: { ouverture: [RICHE], suite: t => complet2(t, 'garde', true), trait: true, pare: { f: true, n: 15 } },
  approche: { ouverture: [RICHE], suite: t => { approcher(t); complet2(t, 'garde', true); }, trait: true, pare: true }, prive: { ouverture: [RICHE], suite: t => { priver(t); complet2(t, 'garde', true); }, trait: true, pare: true },
  // (T2b-28, décision 273 d) troisAppels : ses trois Appels toujours posés, un par flocon qu'il ne tient pas ; dès qu'un se libère, il le repose
  troisAppels: { ouverture: [RICHE, 5, 4], suite: t => { for (const n of [RICHE, 5, 4, PROCHE]) { const p = t.aPrendre(n); if (p !== null) t.appel(p, 0); } } },
  roue: { ouverture: [RICHE, PROCHE], suite: roue }, aveugle: { ouverture: [RICHE, PROCHE], suite: aveugle }, raid: { ouverture: [RICHE, PROCHE], suite: raid },
});

/** (T2b-21) Un plan par son nom ; `X_g15` : X, qui ne pare que la coupe qui lui ôte un flocon ou quinze cellules ; `X_n15` : quinze cellules, le flocon ne compte pas ; `X_f` : un flocon seulement. */
export function planDe(nom) {
  const q = /^(.+)_(?:([gn])(\d+)|f)$/.exec(nom); if (q === null || !Object.hasOwn(PLANS, q[1])) return Object.hasOwn(PLANS, nom) ? PLANS[nom] : null;
  return { ...PLANS[q[1]], pare: { f: q[2] !== 'n', n: q[3] === undefined ? Infinity : +q[3] } };
}
/** Le joueur d'un plan : `(sortie d'observer, commandes)`, la forme `decider` de partieEcranJ2. */
export function joueurDePlan(plan, { repitLame = 180, odeurs = ODEURS } = {}) {
  if (planDe(plan) === null) throw new RangeError(`plans-contact : plan « ${plan} » (${Object.keys(PLANS).join(', ')})`);
  const vue = creerVueObservee(), m = { repitLame, appels: {}, morsures: {}, poussee: -Infinity, traite: -Infinity, ouvert: false };
  let D = new Int32Array(0);
  const entendre = ev => { for (const e of ev) if (e.type === 'essaiAnnonce') m.annonce = e.conduite; else if (e.type === 'essaiConduite') m.annonce = e.conduite; };
  return Object.assign((o, sortie) => {
    sortie.length = 0;
    if (!decide(o.tic)) return 0;
    const v = vue.lire(o);
    if (D.length !== v.N) D = new Int32Array(v.N);
    distancesCorps(v, D);
    for (let r = 0; r < ME_LIGNES; r++) {
      const b = r * MC_LARGEUR;
      if (v.mercisCicatrices[b + ME_ORG] !== AZUR || v.mercisCicatrices[b + ME_ATTAQUANT] !== JOUEUR || v.tic - m.traite <= REPIT.traiter) continue;
      m.traite = v.tic; sortie.push({ type: 'traiter', cible: AZUR, acte: 'epargner' });
      return 1;
    }
    const t = table(v, D, m, sortie, odeurs);
    if (!m.ouvert) { m.ouvert = true; for (const n of planDe(plan).ouverture) t.appel(t.odeurs[n], 0); } else planDe(plan).suite?.(t);
    return sortie.length;
  }, { entendre, memoire: m });
}

/** (T2b-21) Ce qu'une coupe annoncée par `org` détacherait du corps du joueur, lu dans le monde : `n` ses cellules que plus rien ne relie à un cœur, `f` les flocons non vides qu'elles couvrent et que rien
 * d'autre ne couvre. Ce que l'écran dirait s'il disait le prix. */
export function prixCoupe(P, org) {
  const M = mondeDe(P), moi = M.organismes[JOUEUR], l = M.organismes[org].etatJ2.telegraphes.find(t => t.genre === 6); if (l === undefined) return { n: -1, f: 0 };
  const W = M.L, ux = l.x1 - l.x, uy = l.y1 - l.y, uu = Math.max(1e-9, ux * ux + uy * uy), ote = i => { const a = i % W - l.x, b = (i - i % W) / W - l.y, t = Math.max(0, Math.min(1, (a * ux + b * uy) / uu)), e = a - t * ux, q = b - t * uy; return e * e + q * q <= 2.25; };
  const vu = new Set(), file = []; for (const h of moi.etat.coeurs) if (h.cellule >= 0) { vu.add(h.cellule); file.push(h.cellule); }
  for (let k = 0; k < file.length; k++) { const i = file[k], x = i % W; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const j = i + b * W + a; if (x + a < 0 || x + a >= W || j < 0 || vu.has(j) || M.proprio[j] !== JOUEUR || ote(j)) continue; vu.add(j); file.push(j); } }
  // ce qui était relié avant, et ne l'est plus
  const av = new Set(), f2 = []; for (const h of moi.etat.coeurs) if (h.cellule >= 0) { av.add(h.cellule); f2.push(h.cellule); }
  for (let k = 0; k < f2.length; k++) { const i = f2[k], x = i % W; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const j = i + b * W + a; if (x + a < 0 || x + a >= W || j < 0 || av.has(j) || M.proprio[j] !== JOUEUR) continue; av.add(j); f2.push(j); } }
  let n = 0; const perdus = new Set(), gardes = new Set();
  for (const i of av) { const g = M.gisement[i], plein = g !== 0 && M.reserve.reduce((s, R) => s + R[i], 0) > 0; if (vu.has(i)) { if (plein) gardes.add(g); } else { n++; if (plein) perdus.add(g); } }
  for (const g of gardes) perdus.delete(g);
  return { n, f: perdus.size };
}

/** (décision 224 e) Les ciseaux d'une coupe annoncée, touchés REACTION tics après avoir paru, si la Lame les prend et qu'un Appel est libre. `parees` : [{ tic, suivi }]. */
function parer(oui) {
  const parees = []; let P = null, ici = null;
  return { parees, partie(p) { P = p; }, voir(v) {
    if (!oui) return;
    const c = coupeAnnoncee(v); if (c === null) { ici = null; return; }
    const cle = `${c.org} ${c.tEffet}`; if (ici?.cle !== cle) parees.push(ici = { cle, tic: v.tic, suivi: null, prix: prixCoupe(P, c.org) });
    if (ici.suivi !== null || v.tic - ici.tic < REACTION) return;
    if (typeof oui === 'object' && !(oui.f && ici.prix.f > 0) && ici.prix.n < oui.n) return;
    const r = parade(v, c.org, c.x, c.y); if (r.commande !== null && r.raison === 0) { ici.suivi = v.tic; soumettreJoueur(P, r.commande); }
  } };
}

/**
 * (après 252) « Elle a de quoi manger jusqu'à 0:00 » : tous les 100 tics, ce qui reste à manger à son cœur (champ 51, le nombre du panneau) au débit de la dernière minute (la médiane des baisses :
 * une perte ou un gain d'un coup n'y compte pas) la nourrit encore à 0:00, deux lectures de suite. `dits` : les tics où la phrase paraît (positif) et se tait (négatif).
 */
export function creerManger() {
  const s = [], dits = []; let vrais = 0, dite = false;
  const oui = () => {
    const i = s.length - 1, d = []; for (let k = Math.max(1, i - 5); k <= i; k++) if (s[k - 1] > s[k]) d.push(s[k - 1] - s[k]);
    if (d.length === 0) return false; d.sort((a, b) => a - b); const h = d.length >> 1, D = d.length % 2 === 1 ? d[h] : (d[h - 1] + d[h]) / 2;
    return s[i] * 100 >= D * (6000 - i * 100);
  };
  return { dits, get dite() { return dite; }, voir(v) {
    if (v.vivres === undefined || v.tic < s.length * 100) return;
    s.push(v.vivres[VI_RESTE]); vrais = oui() ? vrais + 1 : 0;
    const n = v.tic >= 1200 && vrais >= 2; if (n !== dite) { dite = n; dits.push(n ? v.tic : -v.tic); }
  } };
}

/** Une partie de Premier contact à la graine `graine` au plan `plan` ; `fin` : arrêter à ce tic (essai rapide). */
export function mesurerPlan(plan, graine, { fin = null, source = null, relever = null, recoud = false } = {}) {
  const R249 = recoud ? creerRecoudre() : null, MG = creerManger(), PA = lirePanneau(); let fige = null;   // `fige` : le tic où un plan qui s'arrête (Fige) a lu la phrase ; il ne fait plus rien ensuite
  const joueur = joueurDePlan(plan, { repitLame: source?.roue200?.lame ?? 180, odeurs: odeursDe(source) }), r = { plan, graine, etat: null, cause: null, tic: null, ordres: 0, coupes: 0, siennes: 0, refus: {} }, Z = planDe(plan), neuf = Z.trait === true || Z.tout === true, S = neuf ? suivre224('contact', { suit: true, sauf: Z.tout === true ? [] : PROPOSITIONS.map(p => p.id).filter(id => id !== 'lame') }) : suivreEcran('contact', { suit: planDe(plan).suit === true, sauf: planDe(plan).sauf ?? [], moitie: planDe(plan).moitie === true ? graine : null, leve: planDe(plan).leve ?? 'vieille' }), D4 = parer(Z.pare ?? false), C = proposerCoupe(planDe(plan).coupe === true);
  joueur.memoire.panneau = PA;
  const p = partieEcranJ2('contact', graine, {
    duree: fin, source, decider: (o, sortie) => { if (fige !== null) { sortie.length = 0; return 0; } if (C.dites.length > 0 && C.dites[0].suivi !== null) joueur.memoire.coupee = true; let n = joueur(o, sortie); if (C.attend(o.tic)) { const garder = sortie.filter(c => c.type !== 'appeler'); sortie.length = 0; sortie.push(...garder); n = sortie.length; } r.ordres += n; return n; },
    voir: v => { MG.voir(v); PA.voir(v); if (Z.fige === true && fige === null && MG.dite) fige = v.tic; if (fige !== null) return; S.voir(v); D4.voir(v); R249?.voir(v); if (Z.suit === true) C.voir(v); },
    suivre: P => {
      const ev = evenements(P);
      S.suivre(P, ev); C.partie(P); D4.partie(P); R249?.partie(P); R249?.entendre(ev); joueur.entendre(ev);
      if (relever !== null) relever(P, ev);
      for (const e of ev) {
        if (e.type === 'coupe') { if (e.attaquant === JOUEUR) r.coupes++; else r.siennes++; }
        if (e.type === 'refus' && e.org === JOUEUR) { const k = `${e.commande} : ${e.raison}`; r.refus[k] = (r.refus[k] ?? 0) + 1; }
      }
    },
  });
  if (joueur.memoire.versCoeur !== undefined) { r.versCoeur = joueur.memoire.versCoeur; r.chezElle = joueur.memoire.chezElle; r.montre = joueur.memoire.montre; r.sansJeton = joueur.memoire.sansJeton ?? 0; }
  return { ...r, manger: MG.dits, ecranTable: PA.dits, ...(fige === null ? {} : { fige }), ...(R249 === null ? {} : { recousus: R249.recousus }), ...p.issue, ...S.mesures, propositions: S.propositions, refusSuivis: S.refus, ...(Z.pare ? { parees: D4.parees.map(q => [q.tic, q.suivi, q.prix.n, q.prix.f]) } : {}), ...(planDe(plan).suit === true ? { dites: C.dites, versCoeur: joueur.memoire.versCoeur ?? null } : {}) };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const lire = (nom, defaut) => { const i = process.argv.indexOf(`--${nom}`); return i < 0 ? defaut : process.argv[i + 1]; };
  const [a, b = a] = lire('graines', '1-20').split('-').map(Number);
  for (const plan of lire('plans', Object.keys(PLANS).join(',')).split(',')) {
    const L = [];
    for (let g = a; g <= b; g++) { L.push(mesurerPlan(plan, g)); console.log(JSON.stringify(L.at(-1))); }
    console.log(JSON.stringify({ resume: true, plan, parties: L.length, gagnees: L.filter(r => r.etat === 'gagne').length }));
  }
}
