// PLASMODE v2 — lot T3-1, décision 243 : ce que l'Objectif du Dédale dit de l'allure de ton cœur est-il vrai, et sa cause aussi ? (docs/v2/s1/lot-t3-1.md)
//
//   nice -n 19 node tools/sondes/allure-t31.mjs <a-b> [--gardes moyenne,forte,faible,puis] [--regard s] [--sans tic] [--duree n]
//   node tools/sondes/allure-t31.mjs --resume <relevé.jsonl>
//
// « La route » (tools/automates/la-route.mjs) joue le lieu livré, sous les Gardes de garde-t31.mjs ; on lit l'écran à chaque trame (creerSortie, reperes.js). Une ligne par partie : etat, tic, `dits` ([tic, allure]
// à chaque changement ; ALLURES, allure.js), `pas` (les tics des pas du premier cœur), `heure` ([tic, secondes dites] à chaque pouls où l'heure se dit), `comptes` (par pouls : [les pas dits, le plus court chemin à
// pied, le Trésor en dixièmes de S]), `monte` (combien de fois le compte dit a monté, et du plus haut). `--sans` : à ce tic, il lève ses Routes et ses Appels et ne fait plus rien ; ce que la cause promet.
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { mondeDe } from '../../src/jeu/partie.js';
import { longueursSortie } from '../../src/logique/lieux/objectifs-acte2.js';
import { creerSortie } from '../../src/interface/reperes.js';
import { ALLURES as A } from '../../src/interface/allure.js';
import { creerLaRoute } from '../automates/la-route.mjs';
import { lieuDedale } from '../verif-dedale.mjs';
import { partieEcranActe2 } from '../verifier-ecran.mjs';
import { GARDES } from './garde-t31.mjs';
import { creerHeure } from './tenir-t35.mjs';

const POULS = 60, POUSSENT = new Set(['route', 'etendue', 'gisement']);

/** Une partie de « la route » sous la garde `garde` : sa ligne. */
export function jouer(graine, garde, { regard = 60, duree = null, sans = null } = {}) {
  const lieu = lieuDedale(), S = creerSortie(lieu.objectif.zone), heure = creerHeure(), o = { garde, graine, sans, etat: null, tic: null, dits: [], pas: [], heure: [], comptes: [], monte: [0, 0] }, route = creerLaRoute({ regard, ...GARDES[garde] }); let P = null, de = null, avant = null;
  const decider = (e, sortie) => {
    if (sans === null || e.tic < sans) return route(e, sortie);
    sortie.length = 0; if (e.pioche.etat === 1 || e.pioche.etat === 2) sortie.push({ type: 'pioche', carte: 0 }); else for (const p of e.epingles) if (POUSSENT.has(p.type)) sortie.push({ type: 'rappeler', epingle: p.numero });
    return sortie.length;
  };
  const p = partieEcranActe2({ source: lieu, graine, decider, duree,
    suivre(Q, ev) { P = Q; for (const e of ev) if (e.type === 'coeurDeplace' && e.org === 1 && (e.coeur ?? 0) === 0) o.pas.push(mondeDe(Q).tic); },
    suivreTrame(vue) {
      const q = S.lire(vue), m = mondeDe(P), h = m.organismes[1]?.etat.coeurs[0]; if (q === null || !h) return; const dans = heure(vue.tic, q, o.pas);   // (T3-5) l'écran ne la dit plus : la sonde la refait, pour que son relevé se rejoue
      if (o.dits.length === 0 || o.dits.at(-1)[1] !== q.allure) o.dits.push([vue.tic, q.allure]);
      if (avant !== null && q.pas > avant) { o.monte[0]++; o.monte[1] = Math.max(o.monte[1], q.pas - avant); } avant = q.pas;
      if (vue.tic % POULS !== 0) return; de ??= longueursSortie(m, lieu.objectif.zone);
      o.comptes.push([q.pas, de[h.cellule], Math.round(10 * h.tresor[0])]); if (dans >= 0) o.heure.push([vue.tic, dans]);
    } });
  o.etat = p.gagne ? 'gagne' : p.issue.etat; o.tic = p.ticGagne ?? p.issue.tic; return o;
}

const centile = (v, q) => { const s = [...v].sort((a, b) => a - b); return s.length === 0 ? null : s[Math.min(s.length - 1, Math.floor(q * s.length))]; }, part = (n, t) => [n, t];
const entre = (T, a, b) => T.filter(t => t > a && t <= b).length;   // les pas des tics a + 1 à b
/**
 * Le résumé, par Garde. Toutes les trois secondes où une allure se lit : `vite`, au moins quatre pas dans les six secondes autour ; `court`, de deux à cinq ; `lent` (bras, vide, revient), trois au plus. `promis` : après « il
 * courra », le bras arrivé (`revient`), a-t-il fait quatre pas en six secondes dans les dix pouls, ou la partie s'est-elle finie avant ? `vide` : son Trésor sous 6 S. `changes` : combien de fois la phrase change, par
 * partie ; `courtes`, celles qui restent moins de trois secondes. `heure` : à trente secondes près. `compte` : le compte dit, contre les pas vraiment faits de là à la sortie, et l'ancien ; `monte`, les parties où il a monté.
 */
export function resumer(T) {
  const R = {};
  for (const g of new Set(T.filter(t => t.sans === null).map(t => t.garde))) {
    const L = T.filter(t => t.garde === g && t.sans === null), G = L.filter(t => t.etat === 'gagne'), v = { vite: [0, 0], court: [0, 0], lent: [0, 0], vide: [0, 0], promis: [0, 0] }, H = [], neuf = [], vieux = [], changes = [], tenues = [];
    const voir = (k, ok) => { v[k][1]++; if (ok) v[k][0]++; };
    for (const t of L) {
      const fin = t.tic, code = x => { let c = 0; for (const [q, a] of t.dits) { if (q > x) break; c = a; } return c; };
      for (let x = 30; x + 30 <= fin; x += 30) { const c = code(x), n = entre(t.pas, x - 30, x + 30); if (c === A.vite) voir('vite', n >= 4); else if (c === A.court) voir('court', n >= 2 && n <= 5); else if (c === A.bras || c === A.vide || c === A.revient) voir('lent', n <= 3); if (c === A.vide) voir('vide', (t.comptes[Math.floor(x / POULS) - 1]?.[2] ?? 0) < 60); }
      for (const [q, a] of t.dits) if (a === A.revient) { let ok = fin - q < 10 * POULS && t.etat === 'gagne'; for (let x = q; x < q + 10 * POULS && !ok; x++) ok = entre(t.pas, x, x + POULS) >= 4; voir('promis', ok); }
      changes.push(t.dits.length - 1); t.dits.forEach((d, k) => { if (k > 0) tenues.push((t.dits[k + 1]?.[0] ?? fin) - d[0]); });
    }
    for (const t of G) { for (const [q, s] of t.heure) H.push(Math.abs(s - (t.tic - q) / 10)); t.comptes.forEach(([a, b], k) => { const vrai = entre(t.pas, POULS * (k + 1), t.tic); if (vrai > 0) { neuf.push(Math.abs(a - vrai)); vieux.push(Math.abs(b - vrai)); } }); }
    R[g] = { parties: L.length, gagnees: G.length, ...v, changes: centile(changes, 0.5), courtes: part(tenues.filter(x => x < 30).length, tenues.length), heure: { lues: H.length, mediane: Math.round(centile(H, 0.5)), c95: Math.round(centile(H, 0.95)), a30: H.filter(x => x <= 30).length },
      compte: { neuf: [centile(neuf, 0.5), centile(neuf, 0.95)], vieux: [centile(vieux, 0.5), centile(vieux, 0.95)], monte: L.filter(t => t.monte[0] > 0).length, plus: Math.max(...L.map(t => t.monte[1])) } };
  }
  // la cause : sans ses Routes ni ses Appels, au tic où l'écran disait que son bras prend le sucre, court-il dans les dix pouls ? Et la même partie, qui les garde ?
  const base = new Map(T.filter(t => t.sans === null).map(t => [`${t.garde} ${t.graine}`, t])), C = [];
  for (const t of T.filter(x => x.sans !== null)) { const b = base.get(`${t.garde} ${t.graine}`); if (b === undefined) continue; let c = 0; for (const [q, a] of b.dits) if (q <= t.sans) c = a; if (c === A.bras) C.push([t.sans, entre(t.pas, t.sans, t.sans + 10 * POULS), entre(b.pas, t.sans, t.sans + 10 * POULS)]); }
  if (C.length > 0) R.cause = Object.fromEntries([...new Set(C.map(c => c[0]))].map(s => { const D = C.filter(c => c[0] === s); return [s, { parties: D.length, plusVite: D.filter(c => c[1] > c[2]).length, moinsVite: D.filter(c => c[1] < c[2]).length, pasSans: centile(D.map(c => c[1]), 0.5), pasAvec: centile(D.map(c => c[2]), 0.5) }]; }));
  return R;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (process.argv[2] === '--resume') { console.log(JSON.stringify(resumer(readFileSync(process.argv[3], 'utf8').trim().split('\n').map(l => JSON.parse(l))), null, 1)); process.exit(0); }
  const Q = process.argv.slice(2), opt = n => { const k = Q.indexOf(n); return k < 0 ? null : Q[k + 1]; }, nombre = n => (opt(n) === null ? null : Number(opt(n))), g = /^(\d+)-(\d+)$/.exec(Q[0] ?? ''), gardes = (opt('--gardes') ?? 'moyenne').split(',');
  if (g === null || gardes.some(x => !Object.hasOwn(GARDES, x))) { console.error('usage : node tools/sondes/allure-t31.mjs <a-b> [--gardes moyenne,forte] [--regard s] [--sans tic] [--duree n]'); process.exit(2); }
  for (let k = Number(g[1]); k <= Number(g[2]); k++) for (const x of gardes) console.log(JSON.stringify(jouer(k, x, { regard: nombre('--regard') ?? 60, duree: nombre('--duree') ?? (nombre('--sans') === null ? null : nombre('--sans') + 11 * POULS), sans: nombre('--sans') })));
}
