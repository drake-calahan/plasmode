// PLASMODE v2 : tâche T2b-20, décision 260 (e) du cahier du J3 (§ 0.142) : près d'Azur, le doigt est pris par son fil ou par une épingle voisine alors qu'on vise le sol (un joueur neuf, 390 × 844, quatre
// ordres de suite à côté). À des instants de vraies parties, un doigt touche une case de sol libre, la carte entière à l'écran, à `ecart` px près. Rien n'est joué : chaque toucher se fait sur la trame, par le
// contrôle de la page (main, doigt-236.mjs). `pres` : ce qui dispute le sol, à 24 px au plus de la case visée : « rivale » (une case d'Azur), « epingle » (la goutte d'une épingle à lui), « epingleRivale ». « sur … » : à 4 px au plus de son dessin
// (d'une case d'Azur : à la portée de sa peau), où toucher ouvre sa feuille du premier coup, comme voulu.
//   dit : ce qui répond au premier toucher : « appel » (un Appel, ou la question « Remplacer quelle épingle ? » qui l'attend, à PRES cases au plus de la case visée), « ailleurs » (un Appel plus loin), « loupe », « feuille … », un message ;
//   coups : les touchers qu'il faut pour cet Appel : 1 ; 2, dans la loupe, ou par [Appel ici] de la feuille ouverte ; 0 : perdu.
//   porte : (T2b-25) quand une fiche s'ouvre, son bouton d'Appel : « ici » (il part à PRES cases au plus), « flocon » (il part plus loin, au flocon que l'aimant prend et que le bouton nomme, comme un toucher sur le sol), « loin » (il part ailleurs), « gris » (le sol nu refuserait aussi, la fiche dit pourquoi ; à T2b-25 : aucun Appel libre), « non » (elle n'en a pas).
//   juge : (T2b-27, décisions 272 c et 274 c) chaque Appel parti, ou que la question va poser, demandé à la vraie règle à cet instant : « doigt » ou « bouton » (un bouton offert en clair), et « refus N » (RAISONS ; 35 : ton corps y est déjà) si elle le refuse ; « colonie » : l'[Appel] de la fiche d'une colonie, offert en clair ; « sur lui » : à quelques pixels près, le doigt est tombé sur une case du flocon ou de ton corps, où la réponse d'avant reste. La borne est zéro ailleurs.
// (T2b-25) --lieux : les cases de sol à côté de ton cœur, d'un site, d'un organe ou d'une colonie (« coeur N », N px au moins de son dessin). --tous : à chaque image, toutes celles de chaque tranche, et non une.
// (T2b-24) --corps : les cases de sol à côté de ton corps, au lieu de ce qui est à d'autres : « forme » ou « bras » (une cellule sans forme), la plus proche du doigt, par tranche de 4 px. --avant : la main d'un autre dépôt, sur les mêmes images.
//   node tools/sondes/sol-260.mjs [--corps | --lieux] [--avant <dossier>] [--lieu contact] [--plans assaut,trancher,vivres] [--graines 4461-4470] [--ecarts 0,8] [--tailles 390x844] [--pas 200] [--fin 4000]     une ligne JSON par partie
//   node tools/sondes/sol-260.mjs --resumer f.jsonl [g.jsonl …]
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { partieEcranJ2 } from '../arene-ecran.mjs';
import { joueurDePlan } from './plans-contact.mjs';
import { main } from './doigt-236.mjs';
import { versEcran, versMonde } from '../../src/interface/camera.js';
import { RAYON_COEUR_GONFLE, RAYON_EPINGLE, RAYON_SITE, RAYON_TETE, TETE_EPINGLE, floconDessine } from '../../src/interface/selection.js';
import { feuilleDe } from '../../src/interface/hud.js';
import { siteDe } from '../../src/interface/vue-ecran.js';
import { lireLieu } from '../automates/scriptes.mjs';
import { PORTEE_PEAU } from '../../src/interface/visee.js';
import { gisementDe } from '../../src/interface/vue-ecran.js';
import { refusPrevu } from '../../src/jeu/fantome.js';
import { epinglesRivales, placeEpingleRivale } from '../../src/interface/vue-ecran.js';
import { CO_LARGEUR, CO_LIGNES, CO_X, CO_Y, EP_LARGEUR, EP_LIGNES, EP_NUMERO, EP_X, EP_Y, ETATS_SITE, GI_LARGEUR, GI_LIGNES, GI_NUMERO, GI_TENU_RAYON, GI_X, GI_Y, RAISONS, RE_CRAN, RE_LARGEUR, SG_LIGNES, VIDE, rayonDe } from '../../src/interface/lecteur-trame.js';

const PORTEE = 24, PRES = 3, SUR = 4, intentions = { n: 0, lignes: [] };
// (T2b-27) où va l'[Appel] de la fiche de la colonie `numero` : la case que dit l'écran, ou son centre dans un dépôt d'avant
const { cibleColonie = null } = await import('../../src/interface/appel-ici.js');
function cibleElle(vue, numero) { let r = 0; while (vue.gisements[r * GI_LARGEUR + GI_NUMERO] !== numero) r++; return cibleColonie !== null ? cibleColonie(vue, r) : { x: vue.gisements[r * GI_LARGEUR + GI_X], y: vue.gisements[r * GI_LARGEUR + GI_Y], typeAppel: 'gisement' }; }
/** Les cases de sol libre et vues à moins de PORTEE px de ce qui les dispute, une par genre et par tranche de 4 px : [{ x, y, pres, a }], `a` : à combien de px. */
/** (T2b-24) Les cases de sol libre et vues à moins de PORTEE px de ton corps, sans rien d'autre à cette portée, une par genre et par tranche de 4 px : « forme N » ou « bras N », la cellule la plus proche, à N px au moins de son bord. */
export function solsDuCorps(vue, camera, k = 0, tous = false) {
  const W = vue.W, e = camera.echelle, R = Math.ceil(PORTEE / e) + 1, par = {}, loin = []; epinglesRivales(vue, intentions);
  for (let b = 0; b < EP_LIGNES * EP_LARGEUR; b += EP_LARGEUR) if (vue.epingles[b + EP_NUMERO] !== VIDE) loin.push([vue.epingles[b + EP_X] + 0.5, vue.epingles[b + EP_Y] + 0.5 - TETE_EPINGLE / e]);
  for (let r = 0; r < intentions.n; r++) loin.push([...placeEpingleRivale(vue, intentions.lignes[r], e, [0, 0])]);
  for (let r = 0; r < CO_LIGNES; r++) if (vue.coeurs[r * CO_LARGEUR + CO_X] >= 0) loin.push([vue.coeurs[r * CO_LARGEUR + CO_X] + 0.5, vue.coeurs[r * CO_LARGEUR + CO_Y] + 0.5]);
  for (let y = 1; y < vue.H - 1; y++) for (let x = 1; x < W - 1; x++) {
    const i = y * W + x; if (vue.proprio[i] !== 0 || vue.revele[i] !== 1 || gisementDe(vue, i) >= 0 || loin.some(q => Math.hypot(q[0] - x - 0.5, q[1] - y - 0.5) * e < 2 * PORTEE)) continue;
    let dm = PORTEE, est = null; for (let v = -R; v <= R; v++) for (let u = -R; u <= R; u++) {
      const j = (y + v) * W + x + u; if (x + u < 0 || x + u >= W || y + v < 0 || y + v >= vue.H || vue.proprio[j] === 0) continue; const l = Math.hypot(Math.max(0, Math.abs(u) - 0.5), Math.max(0, Math.abs(v) - 0.5)) * e;   // du doigt au bord de la cellule
      if (vue.proprio[j] === 1 ? l < dm : l < PORTEE && vue.proprio[j] <= 4) { if (vue.proprio[j] !== 1) { est = null; dm = -1; break; } dm = l; est = vue.structure[j] > 0 ? 'forme' : 'bras'; } }
    if (est === null || floconDessine(vue, x + 0.5, y + 0.5, null) !== null) continue; const n = `${est} ${4 * Math.floor(dm / 4)}`; (par[n] ??= []).push({ x, y, pres: n, a: Math.round(dm) });
  }
  return tous ? Object.values(par).flat() : Object.values(par).map(l => l[(7919 * (k + 1)) % l.length]);
}
/** (T2b-25) Les mêmes, à côté de ce qui prend plus large que lui : ton cœur, un site, un organe, une colonie ; à N px au moins de son dessin, loin de toute épingle. */
export function solsDesLieux(vue, camera, k = 0, tous = false) {
  const W = vue.W, e = camera.echelle, par = {}, loin = [], C = []; epinglesRivales(vue, intentions);
  for (let b = 0; b < EP_LIGNES * EP_LARGEUR; b += EP_LARGEUR) if (vue.epingles[b + EP_NUMERO] !== VIDE) loin.push([vue.epingles[b + EP_X] + 0.5, vue.epingles[b + EP_Y] + 0.5 - TETE_EPINGLE / e]);
  for (let r = 0; r < intentions.n; r++) loin.push([...placeEpingleRivale(vue, intentions.lignes[r], e, [0, 0])]);
  for (let r = 0; r < CO_LIGNES; r++) if (vue.coeurs[r * CO_LARGEUR + CO_X] >= 0) C.push(['coeur', vue.coeurs[r * CO_LARGEUR + CO_X], vue.coeurs[r * CO_LARGEUR + CO_Y], RAYON_COEUR_GONFLE]);
  if (vue.sitesOrgane) for (let r = 0; r < SG_LIGNES; r++) { const l = siteDe(vue, r); if (l !== null) C.push([l.etat <= ETATS_SITE.mur ? 'site' : 'organe', l.x, l.y, RAYON_SITE]); }
  if (vue.retenue) for (let r = 0; r < GI_LIGNES; r++) { const b = r * GI_LARGEUR; if (vue.gisements[b + GI_NUMERO] >= 0 && vue.retenue[r * RE_LARGEUR + RE_CRAN] >= 0) C.push(['colonie', vue.gisements[b + GI_X], vue.gisements[b + GI_Y], Math.max(0.5, rayonDe(vue.gisements[b + GI_TENU_RAYON]))]); }
  for (const [genre, cx, cy, rayon] of C) { const R = Math.ceil(rayon + PORTEE / e); for (let y = Math.max(1, cy - R); y <= Math.min(vue.H - 2, cy + R); y++) for (let x = Math.max(1, cx - R); x <= Math.min(W - 2, cx + R); x++) {
    const i = y * W + x, d = Math.max(0, Math.hypot(x - cx, y - cy) - rayon) * e; if (d >= PORTEE || vue.proprio[i] !== 0 || vue.revele[i] !== 1 || loin.some(q => Math.hypot(q[0] - x - 0.5, q[1] - y - 0.5) * e < 2 * PORTEE)) continue;
    const n = `${genre} ${4 * Math.floor(d / 4)}`; (par[n] ??= []).push({ x, y, pres: n, a: Math.round(d) });
  } }
  return tous ? Object.values(par).flat() : Object.values(par).map(l => l[(7919 * (k + 1)) % l.length]);
}
export function sols(vue, camera, k = 0) {
  const W = vue.W, e = camera.echelle, R = Math.ceil(PORTEE / e), S = [], dispute = [];
  for (let i = 0; i < vue.N; i++) if (vue.proprio[i] >= 2 && vue.proprio[i] <= 4 && vue.revele[i] === 1) dispute.push(['rivale', i % W, Math.floor(i / W), PORTEE_PEAU * e - SUR]);
  for (let b = 0; b < EP_LIGNES * EP_LARGEUR; b += EP_LARGEUR) if (vue.epingles[b + EP_NUMERO] !== VIDE) dispute.push(['epingle', vue.epingles[b + EP_X], vue.epingles[b + EP_Y], RAYON_EPINGLE]);
  epinglesRivales(vue, intentions); for (let r = 0; r < intentions.n; r++) { const xy = placeEpingleRivale(vue, intentions.lignes[r], e, [0, 0]); dispute.push(['epingleRivale', xy[0] - 0.5, xy[1] - 0.5, RAYON_EPINGLE]); }
  // à combien de px de son dessin : la goutte d'une épingle à lui (sa pointe ou sa tête), le rond de celle d'une rivale, la peau d'une rivale
  const ecart = (d, x, y) => { const u = (x - d[1]) * e, v = (y - d[2]) * e, l = Math.hypot(u, v) - d[3]; return Math.max(0, d[0] === 'epingle' ? Math.min(l, Math.hypot(u, v + TETE_EPINGLE) - RAYON_TETE) : l); }, par = {};
  for (let y = 1; y < vue.H - 1; y++) for (let x = 1; x < W - 1; x++) {
    const i = y * W + x; if (vue.proprio[i] !== 0 || vue.revele[i] !== 1 || gisementDe(vue, i) >= 0 || floconDessine(vue, x + 0.5, y + 0.5, null) !== null) continue;
    let sien = false; for (let v = -R; v <= R && !sien; v++) for (let u = -R; u <= R; u++) { const j = (y + v) * W + x + u; if (j >= 0 && j < vue.N && vue.proprio[j] === 1 && Math.hypot(u, v) * e < 12) { sien = true; break; } } if (sien) continue;   // tout contre son propre bras, c'est son bras qu'il touche (257)
    let d0 = null, dm = PORTEE; for (const d of dispute) { const l = ecart(d, x, y); if (l < dm) { dm = l; d0 = d; } } if (d0 === null) continue;
    (par[`${d0[0]} ${Math.floor(dm / 4)}`] ??= []).push({ x, y, pres: dm <= SUR ? `sur ${d0[0]}` : d0[0], a: Math.round(dm) });
  }
  for (const l of Object.values(par)) S.push(l[(7919 * (k + 1)) % l.length]);
  return S;
}
export function toucher(vue, lieu, taille, ecart, s, depart = 0, M = main, juger = null) {
  const m = M(vue, lieu, taille, ecart, depart, juger), but = versEcran(m.camera, s.x + 0.5, s.y + 0.5), marge = PRES + ecart / m.camera.echelle; m.toucher(s.x, s.y, 0);
  const la = () => { const c = m.soumis.find(q => q.type === 'appeler') ?? (m.ctl.etat().question?.type === 'mordre' ? undefined : m.ctl.etat().question ?? undefined); return c === undefined ? null : Math.hypot(c.x - s.x, c.y - s.y) <= marge ? 'appel' : 'ailleurs'; }, e = m.ctl.etat(), r = { porte: null, dit: la() ?? (e.loupe ? 'loupe' : e.feuille ? `feuille ${e.feuille.genre}` : e.message?.cle ?? e.refus?.raison ?? 'rien'), coups: 0, second: null };
  // (T2b-25) le bouton d'Appel de la fiche ouverte, tel qu'elle le montre : pressé, l'Appel part-il ici ?
  const L = lireLieu(lieu), presser = () => {
    const { refusIci = null, refusElle = null, feuille } = m.ctl.etat(), f = feuilleDe(vue, feuille, lieu === 'eveil' ? { refusIci } : { notions: [...L.notions, ...(L.aides ?? [])], actes: L.actes, u1: true, refusIci, refusElle });
    // (274 c) l'[Appel] d'une colonie, qu'il soit seul sur sa fiche ou à côté de [Appel ici] : offert en clair, que dirait la règle ?
    if (juger !== null && f?.appel && !f.appel.inactif && feuille.genre === 'gisement') { const non = juger({ type: 'appeler', ...cibleElle(vue, feuille.numero) }); r.elle = `colonie${non === null || non.raison === RAISONS.aucunJeton ? '' : ` refus ${non.raison}`}`; }
    const b = [...(f?.decisions ?? []), f?.appel].find(d => d?.nom.startsWith('appel')); if (b === undefined) return 'non'; if (b.inactif) return 'gris'; m.ctl.bouton(b.nom); return la() === 'appel' ? 'ici' : b.nom === 'appelFlocon' ? 'flocon' : 'loin';
  };
  if (r.dit === 'appel') r.coups = 1;
  else if (r.dit === 'loupe') { const l = e.loupe, [ex, ey] = m.erreur(); m.toucherEcran({ x: l.cx + (but.x - l.x) * l.facteur + ex, y: l.cy + (but.y - l.y) * l.facteur + ey }); const f = m.ctl.etat(); r.second = la() ?? (f.feuille ? `feuille ${f.feuille.genre}` : f.message?.cle ?? 'rien'); if (r.second === 'appel') r.coups = 2; else if (f.feuille && la() === null) { r.porte = presser(); if (r.porte === 'ici') r.coups = 3; } }
  else if (e.feuille && la() === null) { r.porte = presser(); if (r.porte === 'ici') r.coups = 2; }
  // la case sous le doigt, dans la loupe la carte grossie, est-elle d'un flocon, ou de ton corps ? La réponse d'avant y est voulue (272 b)
  const surLui = () => { const q = m.dernier, l = e.loupe, k = r.second !== null && l ? { x: l.x + (q.x - l.cx) / l.facteur, y: l.y + (q.y - l.cy) / l.facteur } : q, w = versMonde(m.camera, k.x, k.y), i = Math.floor(w.y) * vue.W + Math.floor(w.x); return gisementDe(vue, i) >= 0 || vue.proprio[i] === 1; };
  // (T2b-27) l'Appel parti, ou celui que la question va poser, demandé à la règle ; ou celui que l'écran, qui la demande d'abord (254 b 4), a refusé de lui-même. Sans Appel libre, la question est là pour cela
  const f = m.ctl.etat(), der = m.soumis.filter(q => q.type === 'appeler').at(-1), q = f.question, c = der ?? (q && q.type !== 'mordre' ? { type: 'appeler', x: q.x, y: q.y, typeAppel: q.typeAppel } : null);
  if (juger !== null && (c !== null || f.refus)) { const non = c === null ? f.refus : juger(c); r.juge = `${r.porte === null ? 'doigt' : 'bouton'}${non === null || (der === undefined && c !== null && non.raison === RAISONS.aucunJeton) ? '' : ` refus ${non.raison}${surLui() ? ' sur lui' : ''}`}`; }
  return r;
}
export function mesurer(plan, graine, { lieu = 'contact', fin = 4000, pas = 200, ecarts = [0, 8], tailles = [[390, 844]], corps = false, lieux = false, tous = false, avant = null } = {}) {
  const c = {}; let k = 0, P = null; const juger = d => refusPrevu(P, d, null);
  partieEcranJ2(lieu, graine, { duree: fin, ...(plan === null ? null : { decider: joueurDePlan(plan) }), suivre: p => { P = p; }, voir: vue => {
    if (vue.tic % pas !== 5) return; k++;
    for (const t of tailles) for (const s of (lieux ? solsDesLieux : corps ? solsDuCorps : sols)(vue, main(vue, lieu, t).camera, k, tous)) for (const ecart of ecarts) for (const [v, M] of [['', main], ...(avant === null ? [] : [['avant, ', avant]])]) {
      const r = toucher(vue, lieu, t, ecart, s, k, M, juger), q = c[`${v}${s.pres} ${t[0]} ${ecart}`] ??= { n: 0, coups: [0, 0, 0, 0], dit: {}, second: {}, porte: {}, juge: {} }; q.n++; for (const j of [r.juge, r.elle]) if (j) q.juge[j] = (q.juge[j] ?? 0) + 1; q.coups[r.coups]++; if (r.porte !== null) { const o = `${r.second ?? r.dit} : ${r.porte}`; q.porte[o] = (q.porte[o] ?? 0) + 1; } q.dit[r.dit] = (q.dit[r.dit] ?? 0) + 1; if (r.second !== null) q.second[r.second] = (q.second[r.second] ?? 0) + 1;
    }
  } });
  return { lieu, plan, graine, compte: c };
}
export function resumer(lignes) {
  const r = {}, plus = (a, b) => { for (const [k, n] of Object.entries(b)) a[k] = (a[k] ?? 0) + n; };
  for (const p of lignes) for (const [k, q] of Object.entries(p.compte)) { const c = r[k] ??= { n: 0, coups: [0, 0, 0, 0], dit: {}, second: {}, porte: {}, juge: {} }; c.n += q.n; q.coups.forEach((n, i) => { c.coups[i] += n; }); plus(c.dit, q.dit); plus(c.second, q.second); plus(c.porte, q.porte ?? {}); plus(c.juge, q.juge ?? {}); }
  return Object.fromEntries(Object.entries(r).sort());
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const A = process.argv.slice(2), lire = (n, d) => { const i = A.indexOf(`--${n}`); return i < 0 ? d : A[i + 1]; }, pc = (a, b) => `${(100 * a / b).toFixed(0)} %`, liste = o => Object.entries(o).sort((a, b) => b[1] - a[1]).map(([d, n]) => `${d} ${n}`).join(', ');
  if (A.includes('--resumer')) for (const [k, q] of Object.entries(resumer(A.slice(A.indexOf('--resumer') + 1).flatMap(f => readFileSync(f, 'utf8').trim().split('\n').filter(x => x !== '').map(x => JSON.parse(x)))))) console.log(`${k} (${q.n}) : l'Appel voulu en 1 toucher ${pc(q.coups[1], q.n)}, en 2 ${pc(q.coups[2], q.n)}, en 3 ${pc(q.coups[3] ?? 0, q.n)}, perdu ${pc(q.coups[0], q.n)} ; répond : ${liste(q.dit)}${Object.keys(q.second).length > 0 ? ` ; dans la loupe : ${liste(q.second)}` : ''}${Object.keys(q.porte).length > 0 ? ` ; l'Appel de la fiche : ${liste(q.porte)}` : ''}${Object.keys(q.juge).length > 0 ? ` ; la règle : ${liste(q.juge)}` : ''}`);
  else {
    const avant = A.includes('--avant') ? (await import(pathToFileURL(resolve(lire('avant', '.'), 'tools/sondes/doigt-236.mjs')).href)).main : null;
    const lieu = lire('lieu', 'contact'), [a, b = a] = lire('graines', '4461').split('-').map(Number), plans = lieu === 'contact' ? lire('plans', 'assaut').split(',') : [null];
    for (const plan of plans) for (let g = a; g <= b; g++) console.log(JSON.stringify(mesurer(plan, g, { lieu, corps: A.includes('--corps'), lieux: A.includes('--lieux'), tous: A.includes('--tous'), avant, fin: +lire('fin', '4000'), pas: +lire('pas', '200'), ecarts: lire('ecarts', '0,8').split(',').map(Number), tailles: lire('tailles', '390x844').split(',').map(t => t.split('x').map(Number)) })));
  }
}
