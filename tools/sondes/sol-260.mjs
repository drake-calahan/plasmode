// PLASMODE v2 : tâche T2b-20, décision 260 (e) du cahier du J3 (§ 0.142) : près d'Azur, le doigt est pris par son fil ou par une épingle voisine alors qu'on vise le sol (un joueur neuf, 390 × 844, quatre
// ordres de suite à côté). À des instants de vraies parties, un doigt touche une case de sol libre, la carte entière à l'écran, à `ecart` px près. Rien n'est joué : chaque toucher se fait sur la trame, par le
// contrôle de la page (main, doigt-236.mjs). `pres` : ce qui dispute le sol, à 24 px au plus de la case visée : « rivale » (une case d'Azur), « epingle » (la goutte d'une épingle à lui), « epingleRivale ». « sur … » : à 4 px au plus de son dessin
// (d'une case d'Azur : à la portée de sa peau), où toucher ouvre sa feuille du premier coup, comme voulu.
//   dit : ce qui répond au premier toucher : « appel » (un Appel, ou la question « Remplacer quelle épingle ? » qui l'attend, à PRES cases au plus de la case visée), « ailleurs » (un Appel plus loin), « loupe », « feuille … », un message ;
//   coups : les touchers qu'il faut pour cet Appel : 1 ; 2, dans la loupe, ou par [Appel ici] de la feuille ouverte ; 0 : perdu.
//   node tools/sondes/sol-260.mjs [--lieu contact] [--plans assaut,trancher,vivres] [--graines 4461-4470] [--ecarts 0,8] [--tailles 390x844] [--pas 200] [--fin 4000]     une ligne JSON par partie
//   node tools/sondes/sol-260.mjs --resumer f.jsonl [g.jsonl …]
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { partieEcranJ2 } from '../arene-ecran.mjs';
import { joueurDePlan } from './plans-contact.mjs';
import { main } from './doigt-236.mjs';
import { versEcran } from '../../src/interface/camera.js';
import { RAYON_EPINGLE, RAYON_TETE, TETE_EPINGLE, floconDessine } from '../../src/interface/selection.js';
import { PORTEE_PEAU } from '../../src/interface/visee.js';
import { gisementDe } from '../../src/interface/vue-ecran.js';
import { epinglesRivales, placeEpingleRivale } from '../../src/interface/vue-ecran.js';
import { EP_LARGEUR, EP_LIGNES, EP_NUMERO, EP_X, EP_Y, VIDE } from '../../src/interface/lecteur-trame.js';

const PORTEE = 24, PRES = 3, SUR = 4, intentions = { n: 0, lignes: [] };
/** Les cases de sol libre et vues à moins de PORTEE px de ce qui les dispute, une par genre et par tranche de 4 px : [{ x, y, pres, a }], `a` : à combien de px. */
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
export function toucher(vue, lieu, taille, ecart, s, depart = 0) {
  const m = main(vue, lieu, taille, ecart, depart), but = versEcran(m.camera, s.x + 0.5, s.y + 0.5), marge = PRES + ecart / m.camera.echelle; m.toucher(s.x, s.y, 0);
  const la = () => { const c = m.soumis.find(q => q.type === 'appeler') ?? (m.ctl.etat().question?.type === 'mordre' ? undefined : m.ctl.etat().question ?? undefined); return c === undefined ? null : Math.hypot(c.x - s.x, c.y - s.y) <= marge ? 'appel' : 'ailleurs'; }, e = m.ctl.etat(), r = { dit: la() ?? (e.loupe ? 'loupe' : e.feuille ? `feuille ${e.feuille.genre}` : e.message?.cle ?? e.refus?.raison ?? 'rien'), coups: 0, second: null };
  if (r.dit === 'appel') r.coups = 1;
  else if (r.dit === 'loupe') { const l = e.loupe, [ex, ey] = m.erreur(); m.toucherEcran({ x: l.cx + (but.x - l.x) * l.facteur + ex, y: l.cy + (but.y - l.y) * l.facteur + ey }); const f = m.ctl.etat(); r.second = la() ?? (f.feuille ? `feuille ${f.feuille.genre}` : f.message?.cle ?? 'rien'); if (r.second === 'appel') r.coups = 2; }
  else if (e.feuille && e.feuille.genre !== 'epingle') { m.ctl.bouton('appel'); if (la() === 'appel') r.coups = 2; }
  return r;
}
export function mesurer(plan, graine, { lieu = 'contact', fin = 4000, pas = 200, ecarts = [0, 8], tailles = [[390, 844]] } = {}) {
  const c = {}; let k = 0;
  partieEcranJ2(lieu, graine, { duree: fin, ...(plan === null ? null : { decider: joueurDePlan(plan) }), voir: vue => {
    if (vue.tic % pas !== 5) return; k++;
    for (const t of tailles) for (const s of sols(vue, main(vue, lieu, t).camera, k)) for (const ecart of ecarts) {
      const r = toucher(vue, lieu, t, ecart, s, k), q = c[`${s.pres} ${t[0]} ${ecart}`] ??= { n: 0, coups: [0, 0, 0], dit: {}, second: {} }; q.n++; q.coups[r.coups]++; q.dit[r.dit] = (q.dit[r.dit] ?? 0) + 1; if (r.second !== null) q.second[r.second] = (q.second[r.second] ?? 0) + 1;
    }
  } });
  return { lieu, plan, graine, compte: c };
}
export function resumer(lignes) {
  const r = {}, plus = (a, b) => { for (const [k, n] of Object.entries(b)) a[k] = (a[k] ?? 0) + n; };
  for (const p of lignes) for (const [k, q] of Object.entries(p.compte)) { const c = r[k] ??= { n: 0, coups: [0, 0, 0], dit: {}, second: {} }; c.n += q.n; q.coups.forEach((n, i) => { c.coups[i] += n; }); plus(c.dit, q.dit); plus(c.second, q.second); }
  return Object.fromEntries(Object.entries(r).sort());
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const A = process.argv.slice(2), lire = (n, d) => { const i = A.indexOf(`--${n}`); return i < 0 ? d : A[i + 1]; }, pc = (a, b) => `${(100 * a / b).toFixed(0)} %`, liste = o => Object.entries(o).sort((a, b) => b[1] - a[1]).map(([d, n]) => `${d} ${n}`).join(', ');
  if (A.includes('--resumer')) for (const [k, q] of Object.entries(resumer(A.slice(A.indexOf('--resumer') + 1).flatMap(f => readFileSync(f, 'utf8').trim().split('\n').filter(x => x !== '').map(x => JSON.parse(x)))))) console.log(`${k} (${q.n}) : l'Appel voulu en 1 toucher ${pc(q.coups[1], q.n)}, en 2 ${pc(q.coups[2], q.n)}, perdu ${pc(q.coups[0], q.n)} ; répond : ${liste(q.dit)}${Object.keys(q.second).length > 0 ? ` ; dans la loupe : ${liste(q.second)}` : ''}`);
  else {
    const lieu = lire('lieu', 'contact'), [a, b = a] = lire('graines', '4461').split('-').map(Number), plans = lieu === 'contact' ? lire('plans', 'assaut').split(',') : [null];
    for (const plan of plans) for (let g = a; g <= b; g++) console.log(JSON.stringify(mesurer(plan, g, { lieu, fin: +lire('fin', '4000'), pas: +lire('pas', '200'), ecarts: lire('ecarts', '0,8').split(',').map(Number), tailles: lire('tailles', '390x844').split(',').map(t => t.split('x').map(Number)) })));
  }
}
