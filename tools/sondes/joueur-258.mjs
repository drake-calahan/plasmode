// PLASMODE v2 — lot T3-6, décision 258 (d) du J3 : le joueur simulé qui regarde l'écran. Ses gestes s'ajoutent à ceux de carmin-t34.mjs, qui reste le témoin (« joueur qui ne regarde pas ») ; aucun ne lit autre
// chose que ce que l'écran montre à ce tic : la ligne et le mot de la carte (« Carmin vient ici », « Carmin mange ici », interface/venues-rivale.js), la colonie que l'Objectif dit coupée, les cellules vues, la
// portée de la Lame, ses Appels et ses chiffres. Rien du jeu ne change.
//   va        elle vient à un flocon qu'il ne tient pas de TENU_MIN cases : un Appel y part, et une Poussée si le Trésor en a de quoi ;
//   tranche   elle mange là où il est, ou là où il allait : un trait de Lame qui sépare ce flocon du reste d'elle, sur ce qu'il en voit ;
//   choisit   une coupe annoncée dont le trait, dessiné sur son corps, ne séparerait de son cœur aucun flocon ni colonie qu'il tient : il la laisse tomber et garde son Appel. Mesuré et éteint : 287 parties gagnées avec, 296 sans, sur 400 paires ;
//   relie     une colonie coupée : [Relier] de sa part à celle du cœur, jamais lâché avant d'avoir joint ;
//   aveugle   les mêmes gestes devant l'écran d'avant la décision 258 : aucun de ces signes n'y est.
import { creerVenuesRivale } from '../../src/interface/venues-rivale.js';
import { refusCoupe, surLaLame } from '../../src/interface/offre.js';
import { apercuRelier } from '../../src/interface/relier.js';
import { corpsQuiTient } from '../../src/interface/route.js';
import { cibleGisement } from '../../src/interface/automates/politique-carmin.js';
import { jetonsLibres } from '../../src/interface/automates/scripte.js';
import { coeurAzur } from '../../src/interface/vue-ecran.js';
import { CO_TRESOR, CO_X, CO_Y, EP_LARGEUR, EP_LIGNES, EP_NUMERO, EP_TYPE, EP_X, EP_Y, GI_LARGEUR, GI_RESTE, GI_TENU_RAYON, JOUEUR, PL_BOUT, PL_TRAIT, TC_LARGEUR, TC_LIGNES, TC_ORG, TC_X0, TENU_MIN, TYPES_EPINGLE, VIDE, rayonDe } from '../../src/interface/lecteur-trame.js';

/** Les gestes, dans l'ordre où ils se décident. */
export const GESTES = Object.freeze(['relie', 'va', 'tranche', 'choisit']);
/** Sept flocons et deux colonies ; une Poussée demande ce Trésor (S) ; un trait de Lame sépare au moins PRISE cellules ; une Lame au plus toutes les REPRISE tics. */
const CIBLES = 9, TRESOR = 15, PRISE = 5, REPRISE = 60, ELLE = 2;

/** Ce que l'écran dit, relu à chaque trame : le flocon ou la colonie de la ligne (−1 : aucun), si elle le mange, et les colonies coupées. */
export function creerRegard(aveugle = false) {
  const suivi = creerVenuesRivale((vue, n) => n), R = { ici: -1, mange: false, coupees: [], lames: [], appels: [], relies: [], laissees: [], traits: new Float64Array(TC_LIGNES * TC_LARGEUR).fill(-1), derniere: -REPRISE, poussee: -1 };
  R.trame = vue => { R.traits.set(vue.traitsAnnonces); if (aveugle) return; suivi.trame(vue); const M = suivi.modele; R.ici = M.ici.numero; R.mange = M.ici.mange; R.coupees = M.colonies.filter(o => o.partie && !o.morte).map(o => o.numero); };
  return R;
}
const dans = (vue, c, f) => { const R = c.ligne < 0 ? 2 : rayonDe(vue.gisements[c.ligne * GI_LARGEUR + GI_TENU_RAYON]); for (let y = Math.max(0, c.y - R); y <= Math.min(vue.H - 1, c.y + R); y++) for (let x = Math.max(0, c.x - R); x <= Math.min(vue.W - 1, c.x + R); x++) if ((x - c.x) ** 2 + (y - c.y) ** 2 <= R * R) f(y * vue.W + x); };
const cases = (vue, c, org) => { const L = []; dans(vue, c, i => { if (vue.proprio[i] === org) L.push(i); }); return L; };
/** Les cases de `org` liées à celles de `depart`, celles que `sauf` prend mises à part. */
function lies(vue, depart, org, sauf = () => false) {
  const { W, N, proprio } = vue, vu = new Uint8Array(N), f = []; for (const i of depart) if (proprio[i] === org && vu[i] === 0 && !sauf(i)) { vu[i] = 1; f.push(i); }
  for (const i of f) for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) { const j = i + v * W + u; if (j >= 0 && j < N && vu[j] === 0 && proprio[j] === org && !sauf(j)) { vu[j] = 1; f.push(j); } }
  return { vu, f };
}
const epingleA = (vue, c, r2 = 64) => { for (let q = 0; q < EP_LIGNES; q++) { const b = q * EP_LARGEUR; if (vue.epingles[b + EP_NUMERO] !== VIDE && vue.epingles[b + EP_TYPE] !== TYPES_EPINGLE.relier && (vue.epingles[b + EP_X] - c.x) ** 2 + (vue.epingles[b + EP_Y] - c.y) ** 2 <= r2) return b; } return -1; };

// (sans Appel libre : l'épingle la plus loin de la rivale, hors [Relier] et hors `sauf`, se lève ou va ailleurs)
function moinsUtile(vue, c, sauf) {
  let p = -1, d = -1; for (let q = 0; q < EP_LIGNES; q++) { const b = q * EP_LARGEUR; if (b === sauf || vue.epingles[b + EP_NUMERO] === VIDE || vue.epingles[b + EP_TYPE] === TYPES_EPINGLE.relier) continue; const e = (vue.epingles[b + EP_X] - c.x) ** 2 + (vue.epingles[b + EP_Y] - c.y) ** 2; if (e > d) { d = e; p = b; } } return p;
}
/** « Carmin vient ici » : il y va, s'il n'y est pas. */
function aller(vue, sortie, R) {
  if (R.ici < 0 || R.mange) return; const c = cibleGisement(vue, R.ici); if (c === null || (c.ligne >= 0 && !(vue.gisements[c.ligne * GI_LARGEUR + GI_RESTE] > 0)) || cases(vue, c, JOUEUR).length >= TENU_MIN) return;
  const la = epingleA(vue, c), ailleurs = o => (o.type === 'appeler' || o.type === 'remplacer') && o.ordre !== 'relier' && (o.x - c.x) ** 2 + (o.y - c.y) ** 2 > 64;
  if (la >= 0) {
    const n = vue.epingles[la + EP_NUMERO]; for (let k = sortie.length - 1; k >= 0; k--) if ((sortie[k].type === 'remplacer' || sortie[k].type === 'rappeler') && sortie[k].epingle === n && !(sortie[k].type === 'remplacer' && !ailleurs(sortie[k]))) sortie.splice(k, 1);
    if (R.poussee !== n && vue.coeurs[CO_TRESOR] >= TRESOR && jetonsLibres(vue) - sortie.filter(o => o.type === 'appeler').length > 0) { R.poussee = n; sortie.push({ type: 'pousser', epingle: n }); }
    return;
  }
  if (sortie.some(o => (o.type === 'appeler' || o.type === 'remplacer') && !ailleurs(o))) return;
  R.appels.push([vue.tic, R.ici]); const autres = sortie.findIndex(o => o.type === 'appeler' && ailleurs(o));   // (il passe avant un autre Appel de la même décision)
  if (jetonsLibres(vue) > 0) { if (autres >= 0 && jetonsLibres(vue) <= sortie.filter(o => o.type === 'appeler').length) sortie.splice(autres, 1); sortie.push({ type: 'appeler', x: c.x, y: c.y, typeAppel: c.type }); return; }
  const p = moinsUtile(vue, c, -1); if (p >= 0) { const n = vue.epingles[p + EP_NUMERO]; for (let k = sortie.length - 1; k >= 0; k--) if (sortie[k].epingle === n) sortie.splice(k, 1); sortie.push({ type: 'remplacer', epingle: n, x: c.x, y: c.y }); }
}
/** « Carmin mange ici » : le trait qui sépare le plus de cellules d'elle, ce flocon avec, de son cœur s'il se voit et de là où son corps quitte la lumière ; null sans aucun. */
export function trait(vue, c) {
  const siennes = cases(vue, c, ELLE); if (siennes.length === 0) return null;
  const { W, H, revele, porteeLame: Z } = vue, bras = lies(vue, siennes, ELLE), h = coeurAzur(vue), bouts = [];
  for (const i of bras.f) { if (i === h) { bouts.push(i); continue; } const x = i % W, y = (i - x) / W; let bord = false; for (let v = -1; v <= 1 && !bord; v++) for (let u = -1; u <= 1; u++) { const a = x + u, b = y + v; if (a >= 0 && b >= 0 && a < W && b < H && revele[b * W + a] === 0) { bord = true; break; } } if (bord) bouts.push(i); }
  if (bouts.length === 0) return null;
  let mieux = null, prise = PRISE - 1;
  for (const i of bras.f) {
    if ((Z[i] & (PL_TRAIT | PL_BOUT)) === 0) continue; const x = i % W, y = (i - x) / W;
    for (const l of [2, 4]) for (let q = 0; q < 8; q++) {
      const a = Math.cos(q * Math.PI / 8) * l, b = Math.sin(q * Math.PI / 8) * l, k = { type: 'couper', x0: Math.round(x - a), y0: Math.round(y - b), x1: Math.round(x + a), y1: Math.round(y + b), cible: ELLE };
      if (Math.min(k.x0, k.y0, k.x1, k.y1) < 1 || Math.max(k.x0, k.x1) >= W - 1 || Math.max(k.y0, k.y1) >= H - 1 || refusCoupe(vue, k, x, y) !== 0) continue;
      const reste = lies(vue, bouts, ELLE, j => surLaLame(k, j % W, (j - j % W) / W)); if (reste.f.length === 0 || siennes.some(j => reste.vu[j] === 1)) continue;
      const n = bras.f.length - reste.f.length; if (n > prise) { prise = n; mieux = { coupe: k, n }; }
    }
  }
  return mieux;
}
/** [Relier] de la part d'une colonie coupée à celle du cœur, de leurs cellules les plus proches ; `refus` : la cause de l'écran. */
export function raccord(vue, colonie) {
  const c = cibleGisement(vue, colonie), W = vue.W, d = c === null ? [] : cases(vue, c, JOUEUR); if (d.length === 0) return null;
  const tient = corpsQuiTient(vue), part = lies(vue, d, JOUEUR).f, corps = []; if (part.some(i => tient[i] === 1)) return null; for (let i = 0; i < vue.N; i++) if (tient[i] === 1) corps.push(i);
  let a = -1, b = -1, e = Infinity; for (const i of part) for (const j of corps) { const q = (i % W - j % W) ** 2 + (((i / W) | 0) - ((j / W) | 0)) ** 2; if (q < e) { e = q; a = j; b = i; } }
  if (a < 0) return null; const r = apercuRelier(vue, [a % W, (a / W) | 0], [b % W, (b / W) | 0]);
  return { ordre: { type: 'appeler', ordre: 'relier', x: a % W, y: (a / W) | 0, x2: b % W, y2: (b / W) | 0 }, refus: r.refus === null ? 0 : r.refus.cause, cellules: r.cellules };
}
function relier(vue, sortie, R, directs) {
  const E = vue.epingles, poses = []; for (let q = 0; q < EP_LIGNES; q++) if (E[q * EP_LARGEUR + EP_NUMERO] !== VIDE && E[q * EP_LARGEUR + EP_TYPE] === TYPES_EPINGLE.relier) poses.push(E[q * EP_LARGEUR + EP_NUMERO]);
  // (un [Relier] qui n'a pas joint ne sert pas d'Appel de rechange)
  if (R.coupees.length > 0) for (let k = sortie.length - 1; k >= 0; k--) if ((sortie[k].type === 'remplacer' || sortie[k].type === 'rappeler') && poses.includes(sortie[k].epingle)) sortie.splice(k, 1);
  if (R.coupees.length === 0 || poses.length > 0) return; const r = raccord(vue, R.coupees[0]); if (r === null) return; R.relies.push([vue.tic, R.coupees[0], r.cellules, r.refus]); if (r.refus !== 0) return;
  for (let k = sortie.length - 1; k >= 0; k--) if (sortie[k].type === 'appeler') sortie.splice(k, 1);
  if (jetonsLibres(vue) > 0) { directs.push(r.ordre); return; }
  const p = moinsUtile(vue, { x: r.ordre.x, y: r.ordre.y }, -1); if (p >= 0 && !sortie.some(o => o.type === 'rappeler')) sortie.push({ type: 'rappeler', epingle: E[p + EP_NUMERO] });
}
function trancher(vue, sortie, R, directs) {
  if (R.ici < 0 || !R.mange || vue.tic - R.derniere < REPRISE) return; const c = cibleGisement(vue, R.ici); if (c === null) return;
  const t = trait(vue, c); if (t === null) return;
  if (jetonsLibres(vue) <= 0) return; R.derniere = vue.tic; R.lames.push([vue.tic, R.ici, t.n]); directs.push(t.coupe);
  for (let k = sortie.length - 1; k >= 0; k--) if (sortie[k].type === 'appeler' && jetonsLibres(vue) - 1 < sortie.filter(o => o.type === 'appeler').length) sortie.splice(k, 1);
}
/** Ce que séparerait le trait annoncé, tel que la carte le montre : `{ flocons, cellules }`, les flocons et les colonies qu'il ne tiendrait plus de son cœur ; null sans trait dessiné. */
export function separe(vue, T) {
  let b = 0; while (b < TC_LIGNES * TC_LARGEUR && !(T[b + TC_ORG] > 0)) b += TC_LARGEUR; if (b >= TC_LIGNES * TC_LARGEUR) return null;
  const k = { x0: T[b + TC_X0], y0: T[b + TC_X0 + 1], x1: T[b + TC_X0 + 2], y1: T[b + TC_X0 + 3] }, tient = corpsQuiTient(vue), h = vue.coeurs[CO_Y] * vue.W + vue.coeurs[CO_X], reste = lies(vue, [h], JOUEUR, j => surLaLame(k, j % vue.W, (j - j % vue.W) / vue.W)), flocons = [];
  for (let n = 0; n < CIBLES; n++) { const c = cibleGisement(vue, n); if (c === null || (c.ligne >= 0 && !(vue.gisements[c.ligne * GI_LARGEUR + GI_RESTE] > 0))) continue; const L = cases(vue, c, JOUEUR).filter(i => tient[i] === 1); if (L.length >= 3 && L.filter(i => reste.vu[i] === 1).length < 3) flocons.push(n); }
  return { flocons, cellules: lies(vue, [h], JOUEUR).f.length - reste.f.length };
}
/** Les gestes de `jeu` ({ relie, va, tranche }), sur la décision du témoin : `sortie` et `directs`, les ordres que le banc fait partir tels quels. */
export function regarder(vue, sortie, jeu, R, directs) {
  if (jeu.relie) relier(vue, sortie, R, directs); if (jeu.va) aller(vue, sortie, R); if (jeu.tranche) trancher(vue, sortie, R, directs);
}
