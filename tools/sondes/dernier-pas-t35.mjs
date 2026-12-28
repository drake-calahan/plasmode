// PLASMODE v2 — lot T3-5, décision 261 (a et c) : le dernier pas ne change rien ailleurs. La même partie, le même plan : son empreinte, à comparer d'une version de la règle à l'autre (docs/v2/s1/lot-t3-5.md, § 7).
//
//   nice -n 19 node tools/sondes/dernier-pas-t35.mjs <lieu> <a-b> [--coeur | --sans | --appeler [--loin]] [--duree n]
//
// Le Scripté du lieu, tel quel. `--coeur` : en plus, tous les cinq pouls, son premier cœur est envoyé à un endroit tiré au sort (la graine de la partie) à vingt cases de lui au plus. `--sans` : le Scripté n'envoie plus son cœur.
// Une ligne par partie : l'issue, son tic, l'empreinte de chaque minute, les ordres donnés, et combien de pouls il a attendu son corps.
// `--appeler` (décision 261 b) : là où l'écran dirait où appeler son corps (ouAppeler de vue-ecran.js) depuis un pouls, deux fois au plus par partie, la même partie est rejouée deux fois sans plus un ordre, dont une avec
// cet Appel : ses pas en trente secondes et en une minute, et ce qu'il lui reste à faire. `--loin` : au dédale, il est envoyé dehors, pas au hasard.
import { pathToFileURL } from 'node:url';
import { mondeDe } from '../../src/jeu/partie.js';
import { butDuCoeur, coeurAttend, coeurDeDepart } from '../../src/logique/coeur.js';
import { TJ_X, TJ_Y, TJ_AU_DELA, CO_TRESOR } from '../../src/interface/lecteur-trame.js';
import { cibleAppel } from '../../src/interface/selection.js';
import { ouAppeler } from '../../src/interface/vue-ecran.js';
import { jouerScripte } from '../automates/scriptes.mjs';

const POULS = 60;

export const LIEUX = Object.freeze(['detour', 'contact', 'lampe', 'dedale', 'carmin']);
/** Le Scripté et ses endroits au hasard, jusqu'au tic `T` ; là, `appel` (ou rien), puis plus un ordre pendant `apres` tics. Rend ses pas, et la distance qu'il lui reste jusqu'à l'endroit demandé, à 300 et à 600 tics. */
function apres(lieu, graine, T, appel, loin, apres = 600) {
  let P = null, s = graine, ordres = 0, x0 = -1, y0 = -1, pas = 0; const o = { pas30: 0, pas60: 0, reste30: null, reste60: null }, hasard = n => { s = (s * 1103515245 + 12345) % 2147483648; return Math.floor(s / 2147483648 * n); };
  jouerScripte(lieu, { graine, duree: T + apres + 2, options: { changer(l, vue, tic) {
    if (tic >= T) return tic === T && appel !== null ? [appel] : []; const q = envoyer(P, tic, ordres, hasard, loin); if (q === null) return l; ordres++; return [...l, q];
  } }, suivre(Q) { P = Q; const m = mondeDe(Q), H = m.organismes[1] ? coeurDeDepart(m.organismes[1]) : null; if (!H || m.tic <= T) return; const x = H.cellule % m.L, y = (H.cellule - x) / m.L, D = H.deplacement;
    if (x0 >= 0) pas += Math.max(Math.abs(x - x0), Math.abs(y - y0)); x0 = x; y0 = y; const reste = D.actif !== 0 ? Math.max(Math.abs(D.x - x), Math.abs(D.y - y)) : 0;
    if (m.tic === T + 300) { o.pas30 = pas; o.reste30 = reste; } if (m.tic === T + 600) { o.pas60 = pas; o.reste60 = reste; } } });
  return o;
}
function envoyer(P, tic, ordres, hasard, loin = false) {
  if (P === null || tic % 300 >= 60 || ordres > tic / 300) return null; const m = mondeDe(P), H = m.organismes[1] ? coeurDeDepart(m.organismes[1]) : null; if (!H) return null;
  const x = H.cellule % m.L, y = (H.cellule - x) / m.L, z = m.etat.lieu.objectif.zone;
  if (loin) { for (let k = 0; k < 200; k++) { const a = hasard(628) / 100, u = Math.round(z.cx + (z.rayon + 3) * Math.cos(a)), v = Math.round(z.cy + (z.rayon + 3) * Math.sin(a)), i = v * m.L + u; if (u > 0 && v > 0 && u < m.L && v < m.H && m.mur[i] === 0 && butDuCoeur(m, m.organismes[1], H.cellule, i) >= 0) return { type: 'deplacerCoeur', coeur: 0, x: u, y: v }; } return null; }
  return { type: 'deplacerCoeur', coeur: 0, x: x + hasard(41) - 20, y: y + hasard(41) - 20 };
}
/** Les moments de `--appeler` d'une partie, chacun rejoué. */
export function appeler(lieu, graine, { duree = 7200, fois = 2, loin = false } = {}) {
  let P = null, s = graine, ordres = 0, depuis = -1, dernier = -1e9; const vus = [], hasard = n => { s = (s * 1103515245 + 12345) % 2147483648; return Math.floor(s / 2147483648 * n); };
  jouerScripte(lieu, { graine, duree, options: { changer(l, vue, tic) {
    const ou = ouAppeler(vue, 0); if (ou === null) depuis = -1; else if (depuis < 0) depuis = tic;
    if (ou !== null && tic - depuis >= POULS && tic - dernier >= 600 && vus.length < fois) {
      const T = vue.trajets, c = cibleAppel(vue, ou.x + 0.5, ou.y + 0.5, 8, 0); if (c !== null) { dernier = tic; vus.push({ T: tic, x: T[TJ_X], y: T[TJ_Y], auDela: T[TJ_AU_DELA], tresor: Math.round(vue.coeurs[CO_TRESOR]), appel: { type: 'appeler', typeAppel: c.typeAppel, x: c.x, y: c.y } }); }
    }
    const q = envoyer(P, tic, ordres, hasard, loin); if (q === null) return l; ordres++; return [...l, q];
  } }, suivre(Q) { P = Q; } });
  return vus.map(v => ({ lieu, graine, loin, ...v, sans: apres(lieu, graine, v.T, null, loin), avec: apres(lieu, graine, v.T, v.appel, loin) }));
}
export function jouer(lieu, graine, { coeur = false, sans = false, duree = 7200 } = {}) {
  const o = { lieu, graine, coeur, sans, ordres: 0, attend: 0 }; let P = null, s = graine; const hasard = n => { s = (s * 1103515245 + 12345) % 2147483648; return Math.floor(s / 2147483648 * n); };
  const r = jouerScripte(lieu, { graine, duree, options: sans ? { changer: l => l.filter(c => c.type !== 'deplacerCoeur') } : coeur ? { changer(l, vue, tic) { const q = envoyer(P, tic, o.ordres, hasard); if (q === null) return l; o.ordres++; return [...l, q]; } } : {}, suivre(Q) { P = Q; const m = mondeDe(Q), org = m.organismes[1], H = org ? coeurDeDepart(org) : null; if (m.tic % 60 === 0 && H && H.deplacement.actif !== 0 && coeurAttend(m, org, H)) o.attend++; } });
  return { ...o, etat: r.issue.etat, tic: r.ticGagne ?? r.issue.tic ?? duree, empreintes: r.empreintes };
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const Q = process.argv.slice(2), g = /^(\d+)-(\d+)$/.exec(Q[1] ?? ''), k = Q.indexOf('--duree'), duree = k < 0 ? 7200 : Number(Q[k + 1]);
  if (g === null || !LIEUX.includes(Q[0]) || !(duree > 0)) { console.error('usage : node tools/sondes/dernier-pas-t35.mjs <detour|contact|lampe|dedale|carmin> <a-b> [--coeur | --sans | --appeler [--loin]] [--duree n]'); process.exit(2); }
  for (let n = Number(g[1]); n <= Number(g[2]); n++) if (Q.includes('--appeler')) for (const x of appeler(Q[0], n, { duree, loin: Q.includes('--loin') && Q[0] === 'dedale' })) console.log(JSON.stringify(x)); else console.log(JSON.stringify(jouer(Q[0], n, { coeur: Q.includes('--coeur'), sans: Q.includes('--sans'), duree })));
}
