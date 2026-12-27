// PLASMODE v2 — décision 254 (b) 3 du cahier du J3 (§ 0.136), lot T2b-20 : un bras à toi s'ouvre du premier toucher, quel que soit son âge ou sa maigreur. Combien de touchers sur son corps n'ouvrent rien ?
// À des instants de vraies parties, un doigt touche des cellules de ton corps reliées à ton cœur, tirées au sort (la même suite à chaque relevé), la carte entière à l'écran ou grossie de `zoom`, aux trois
// tailles de téléphone, à `ecart` px près. Rien n'est joué : chaque toucher se fait sur la trame, par le contrôle de la page. On note ce qui répond (`dit`) : la feuille ouverte, la loupe, un ordre parti, le refus,
// le mot de la ligne d'état, ou rien ; et, si c'est la feuille d'un bras ou d'une forme de ton corps, si elle offre [Rétracter] ou dit pourquoi elle ne le peut pas (`rend` : 'offre', 'dit', 'tait').
// Chaque cellule dit ce qu'elle est (`est`) : flocon (un flocon à manger sous elle), cœur (à RAYON_COEUR pas de lui), et sinon le bras qui part d'elle : seul (il ne mène à rien), sert, moignon (moins de
// BRANCHE_MIN cellules), boucle (rien ne tombe si on l'y coupe).
//
//   node tools/sondes/bras-254.mjs [--lieu contact] [--plans assaut] [--graines 4471-4474] [--ecarts 0,4] [--zoom 1] [--pas 200] [--par 6] [--fin 6000]     une ligne JSON par partie
//   node tools/sondes/bras-254.mjs --resumer f.jsonl [g.jsonl …]
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { partieEcranJ2 } from '../arene-ecran.mjs';
import { lireLieu } from '../automates/scriptes.mjs';
import { joueurDePlan } from './plans-contact.mjs';
import { main } from './doigt-236.mjs';
import { disposition, modeleHud } from '../../src/interface/hud.js';
import { gisementDe, tacheDe } from '../../src/interface/vue-ecran.js';
import { BRANCHE_MIN, RAYON_COEUR, brancheMorte } from '../../src/interface/branche.js';
import { CO_LARGEUR, CO_LIGNES, CO_X, CO_Y, GI_LARGEUR, GI_RESTE, JOUEUR, PAS_X, PAS_Y } from '../../src/interface/lecteur-trame.js';

export const TELEPHONES = Object.freeze([[390, 844], [360, 740], [412, 915]]);

// ---------------------------------------------------------------- ton corps, lu à part : la sonde ne demande pas à l'écran ce qu'elle juge
function voisines(vue, i) {
  const { W, H, proprio } = vue, x = i % W, y = (i - x) / W, l = [];
  for (let d = 0; d < 8; d++) { const u = x + PAS_X[d], v = y + PAS_Y[d]; if (u < 0 || v < 0 || u >= W || v >= H || proprio[v * W + u] !== JOUEUR) continue; if (d >= 4 && (proprio[y * W + u] > JOUEUR || proprio[v * W + x] > JOUEUR)) continue; l.push(v * W + u); }
  return l;
}
/** Les pas de chaque cellule de ton corps à ton cœur le plus proche (−1 : pas reliée), sans passer par les cellules de `sans`. */
export function pasDe(vue, sans = null) {
  const pas = new Int32Array(vue.N).fill(-1), file = [];
  for (let r = 0; r < CO_LIGNES; r++) { const b = r * CO_LARGEUR, c = vue.coeurs[b + CO_Y] * vue.W + vue.coeurs[b + CO_X]; if (vue.coeurs[b + CO_X] >= 0 && vue.proprio[c] === JOUEUR && pas[c] < 0 && !sans?.has(c)) { pas[c] = 0; file.push(c); } }
  for (let q = 0; q < file.length; q++) for (const j of voisines(vue, file[q])) if (pas[j] < 0 && !sans?.has(j)) { pas[j] = pas[file[q]] + 1; file.push(j); }
  return pas;
}
/**
 * Le bras qui part de la cellule i de ton corps : la tranche de ton corps à ses pas du cœur (les cellules du même rang, d'un seul tenant), et tout ce qu'elle tient. Rend ses cellules ; [] si rien n'en
 * tombe : ton corps y fait une boucle.
 */
export function brasDe(vue, i, pas) {
  const tranche = new Set([i]); for (const j of tranche) for (const k of voisines(vue, j)) if (pas[k] === pas[i]) tranche.add(k);
  const reste = pasDe(vue, tranche), l = []; let aval = 0; for (let j = 0; j < vue.N; j++) if (pas[j] >= 0 && reste[j] < 0) { l.push(j); if (pas[j] > pas[i]) aval++; }
  return aval === 0 && [...tranche].some(j => voisines(vue, j).some(k => pas[k] > pas[i])) ? [] : l;
}
/** Ce qu'est la cellule i de ton corps. */
export function estQuoi(vue, i, pas) {
  const g = gisementDe(vue, i); if (g >= 0 && vue.gisements[g * GI_LARGEUR + GI_RESTE] > 0) return 'flocon';
  if (pas[i] <= RAYON_COEUR) return 'cœur';
  if (brancheMorte(vue, i % vue.W, (i - i % vue.W) / vue.W) !== null) return 'seul';
  const n = brasDe(vue, i, pas).length; return n === 0 ? 'boucle' : n < BRANCHE_MIN ? 'moignon' : 'sert';
}
// une suite au hasard, toujours la même
const melange = g => { let a = g >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const POURQUOI = /\[?Rétracter\]?|Rétracté|rendre/;

// où va l'ordre parti, ou celui que l'écran demande : un flocon où il reste à manger, un flocon vide, une tache, ton corps, ou le sol nu
function vers(vue, c) {
  if (c.type !== undefined && c.type !== 'appeler') return c.type; const i = c.y * vue.W + c.x, g = gisementDe(vue, i);
  return g >= 0 ? (vue.gisements[g * GI_LARGEUR + GI_RESTE] > 0 ? 'flocon' : 'flocon vide') : tacheDe(vue, i) >= 0 ? 'tache' : vue.proprio[i] === JOUEUR ? 'corps' : 'sol';
}
/** Un toucher sur la cellule (x, y), et ce qui répond : { dit, rend }. */
export function toucherBras(vue, lieu, taille, ecart, x, y, { zoom = 1, depart = 0 } = {}) {
  const m = main(vue, lieu, taille, ecart, depart); if (zoom !== 1) { m.camera.echelle *= zoom; m.camera.cx = x + 0.5; m.camera.cy = y + 0.5; }
  m.toucher(x, y, 0); const e = m.ctl.etat(), r = { dit: m.soumis.length > 0 ? `ordre ${vers(vue, m.soumis[0])}` : e.question ? `question ${vers(vue, e.question)}` : e.feuille ? `feuille ${e.feuille.genre}` : e.loupe ? 'loupe' : e.refus?.raison ?? e.message?.cle ?? 'rien', rend: '' };
  if (e.feuille === null || (e.feuille.genre !== 'branche' && e.feuille.genre !== 'structure')) return r;
  const L = lireLieu(lieu), h = modeleHud({ vue, etat: e, camera: m.camera, disposition: disposition(taille[0], taille[1], { j2: true, u1: true }), notions: [...L.notions, ...(L.aides ?? [])], actes: L.actes }).feuille;
  r.rend = h.decisions.some(q => q.nom === 'retracter' && q.inactif !== true) ? 'offre' : POURQUOI.test([h.vu, h.pourquoi].flat().join(' ')) ? 'dit' : 'tait'; return r;
}
export function mesurer(plan, graine, { lieu = 'contact', fin = 6000, pas = 200, par = 6, ecarts = [0], zoom = 1, tailles = TELEPHONES } = {}) {
  const c = {}, alea = melange(graine); let rates = [];
  partieEcranJ2(lieu, graine, { duree: fin, ...(plan === null ? null : { decider: joueurDePlan(plan) }), voir: vue => {
    if (vue.tic % pas !== 7) return; const P = pasDe(vue), corps = []; for (let i = 0; i < vue.N; i++) if (P[i] > 0) corps.push(i);
    for (let k = 0; k < par && corps.length > 0; k++) {
      const i = corps[Math.floor(alea() * corps.length)], x = i % vue.W, y = (i - x) / vue.W, est = estQuoi(vue, i, P);
      for (const t of tailles) for (const ecart of ecarts) {
        const r = toucherBras(vue, lieu, t, ecart, x, y, { zoom, depart: k }), q = c[`${est} ${ecart}`] ??= { n: 0, dit: {} }, cle = r.rend === '' ? r.dit : `${r.dit}, ${r.rend}`; q.n++; q.dit[cle] = (q.dit[cle] ?? 0) + 1; if (/^corps|^ordre (?!flocon$)/.test(cle) && est === 'sert' && ecart === 0 && t === tailles[0]) { const B = brasDe(vue, i, P); (q.bras ??= []).push([B.length, corps.length, P[i]]); }
        if ((!/^(feuille|loupe|ordre flocon$)/.test(r.dit) && est !== 'flocon') || r.rend === 'tait') rates.push({ tic: vue.tic, l: t[0], ecart, x, y, est, ...r });
      }
    }
  } });
  if (rates.length > 40) rates = rates.slice(0, 40);
  return { lieu, plan, graine, zoom, compte: c, rates };
}
export function resumer(lignes) {
  const r = {}; for (const p of lignes) for (const [k, q] of Object.entries(p.compte)) for (const cle of [k, `tout ${k.split(' ').at(-1)}`]) { const c = r[cle] ??= { n: 0, dit: {} }; c.n += q.n; for (const [d, n] of Object.entries(q.dit)) c.dit[d] = (c.dit[d] ?? 0) + n; }
  return Object.fromEntries(Object.entries(r).sort());
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const A = process.argv.slice(2), lire = (n, d) => { const i = A.indexOf(`--${n}`); return i < 0 ? d : A[i + 1]; };
  if (A.includes('--resumer')) for (const [k, q] of Object.entries(resumer(A.slice(A.indexOf('--resumer') + 1).flatMap(f => readFileSync(f, 'utf8').trim().split('\n').filter(x => x !== '').map(x => JSON.parse(x)))))) console.log(`${k} px (${q.n}) : ${Object.entries(q.dit).sort((a, b) => b[1] - a[1]).map(([d, n]) => `${d} ${n}`).join(' ; ')}`);
  else {
    const lieu = lire('lieu', 'contact'), [a, b = a] = lire('graines', '4471').split('-').map(Number), plans = lieu === 'contact' ? lire('plans', 'assaut').split(',') : [null];
    for (const plan of plans) for (let g = a; g <= b; g++) console.log(JSON.stringify(mesurer(plan, g, { lieu, fin: +lire('fin', '6000'), pas: +lire('pas', '200'), par: +lire('par', '6'), zoom: +lire('zoom', '1'), ecarts: lire('ecarts', '0').split(',').map(Number) })));
  }
}
