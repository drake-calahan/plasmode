// PLASMODE v2 — lot T3-5, décision 261 (a et c) : le dernier pas ne change rien ailleurs. La même partie, le même plan : son empreinte, à comparer d'une version de la règle à l'autre (docs/v2/s1/lot-t3-5.md, § 7).
//
//   nice -n 19 node tools/sondes/dernier-pas-t35.mjs <lieu> <a-b> [--coeur | --sans | --appeler] [--duree n]
//
// Le Scripté du lieu, tel quel. `--coeur` : en plus, tous les cinq pouls, son premier cœur est envoyé à un endroit tiré au sort (la graine de la partie) à vingt cases de lui au plus. `--sans` : le Scripté n'envoie plus son cœur.
// Une ligne par partie : l'issue, son tic, l'empreinte de chaque minute, les ordres donnés, et combien de pouls il a attendu son corps.
// `--appeler` (décision 261 b) : là où il attend son corps depuis un pouls, sans un ordre à moins de cinq cases de l'endroit demandé et un jeton libre, deux fois au plus par partie, la même partie est rejouée deux fois sans plus un
// ordre, dont une avec un Appel à cet endroit : ses pas en trente secondes et en une minute, et ce qu'il lui reste à faire.
import { pathToFileURL } from 'node:url';
import { mondeDe } from '../../src/jeu/partie.js';
import { coeurAttend, coeurDeDepart } from '../../src/logique/coeur.js';
import { EP_LIGNES, EP_LARGEUR, EP_NUMERO, EP_X, EP_Y, JE_LIBRES, TJ_X, TJ_Y, TJ_AU_DELA, CO_TRESOR, VIDE } from '../../src/interface/lecteur-trame.js';
import { cibleAppel } from '../../src/interface/selection.js';
import { coeurCoupe } from '../../src/interface/vue-ecran.js';
import { jouerScripte } from '../automates/scriptes.mjs';

const POULS = 60;

export const LIEUX = Object.freeze(['detour', 'contact', 'lampe', 'dedale', 'carmin']);
/** Le Scripté et ses endroits au hasard, jusqu'au tic `T` ; là, `appel` (ou rien), puis plus un ordre pendant `apres` tics. Rend ses pas, et la distance qu'il lui reste jusqu'à l'endroit demandé, à 300 et à 600 tics. */
function apres(lieu, graine, T, appel, apres = 600) {
  let P = null, s = graine, ordres = 0, x0 = -1, y0 = -1, pas = 0; const o = { pas30: 0, pas60: 0, reste30: null, reste60: null }, hasard = n => { s = (s * 1103515245 + 12345) % 2147483648; return Math.floor(s / 2147483648 * n); };
  jouerScripte(lieu, { graine, duree: T + apres + 2, options: { changer(l, vue, tic) {
    if (tic >= T) return tic === T && appel !== null ? [appel] : []; const q = envoyer(P, tic, ordres, hasard); if (q === null) return l; ordres++; return [...l, q];
  } }, suivre(Q) { P = Q; const m = mondeDe(Q), H = m.organismes[1] ? coeurDeDepart(m.organismes[1]) : null; if (!H || m.tic <= T) return; const x = H.cellule % m.L, y = (H.cellule - x) / m.L, D = H.deplacement;
    if (x0 >= 0) pas += Math.max(Math.abs(x - x0), Math.abs(y - y0)); x0 = x; y0 = y; const reste = D.actif !== 0 ? Math.max(Math.abs(D.x - x), Math.abs(D.y - y)) : 0;
    if (m.tic === T + 300) { o.pas30 = pas; o.reste30 = reste; } if (m.tic === T + 600) { o.pas60 = pas; o.reste60 = reste; } } });
  return o;
}
function envoyer(P, tic, ordres, hasard) {
  if (P === null || tic % 300 >= 60 || ordres > tic / 300) return null; const m = mondeDe(P), H = m.organismes[1] ? coeurDeDepart(m.organismes[1]) : null; if (!H) return null;
  const x = H.cellule % m.L, y = (H.cellule - x) / m.L; return { type: 'deplacerCoeur', coeur: 0, x: x + hasard(41) - 20, y: y + hasard(41) - 20 };
}
/** Les moments de `--appeler` d'une partie, chacun rejoué. */
export function appeler(lieu, graine, { duree = 7200, fois = 2 } = {}) {
  let P = null, s = graine, ordres = 0, depuis = 0, dernier = -1e9; const vus = [], hasard = n => { s = (s * 1103515245 + 12345) % 2147483648; return Math.floor(s / 2147483648 * n); };
  jouerScripte(lieu, { graine, duree, options: { changer(l, vue, tic) {
    if (depuis >= POULS && tic - dernier >= 600 && vus.length < fois) {
      const T = vue.trajets, x = T[TJ_X], y = T[TJ_Y], E = vue.epingles; let pres = false, n = 0;
      for (let r = 0; r < EP_LIGNES; r++) { const b = r * EP_LARGEUR; if (E[b + EP_NUMERO] === VIDE) continue; n++; if (Math.max(Math.abs(E[b + EP_X] - x), Math.abs(E[b + EP_Y] - y)) <= 5) pres = true; }
      const c = cibleAppel(vue, x + 0.5, y + 0.5, 8, 0); if (!pres && vue.jetons[JE_LIBRES] > 0 && c !== null) { dernier = tic; vus.push({ T: tic, x, y, coupe: coeurCoupe(vue, 0), auDela: T[TJ_AU_DELA], epingles: n, tresor: Math.round(vue.coeurs[CO_TRESOR]), appel: { type: 'appeler', typeAppel: c.typeAppel, x: c.x, y: c.y } }); }
    }
    const q = envoyer(P, tic, ordres, hasard); if (q === null) return l; ordres++; return [...l, q];
  } }, suivre(Q) { P = Q; const m = mondeDe(Q), org = m.organismes[1], H = org ? coeurDeDepart(org) : null; depuis = H && H.deplacement.actif !== 0 && coeurAttend(m, org, H) ? depuis + 1 : 0; } });
  return vus.map(v => ({ lieu, graine, ...v, sans: apres(lieu, graine, v.T, null), avec: apres(lieu, graine, v.T, v.appel) }));
}
export function jouer(lieu, graine, { coeur = false, sans = false, duree = 7200 } = {}) {
  const o = { lieu, graine, coeur, sans, ordres: 0, attend: 0 }; let P = null, s = graine; const hasard = n => { s = (s * 1103515245 + 12345) % 2147483648; return Math.floor(s / 2147483648 * n); };
  const r = jouerScripte(lieu, { graine, duree, options: sans ? { changer: l => l.filter(c => c.type !== 'deplacerCoeur') } : coeur ? { changer(l, vue, tic) { const q = envoyer(P, tic, o.ordres, hasard); if (q === null) return l; o.ordres++; return [...l, q]; } } : {}, suivre(Q) { P = Q; const m = mondeDe(Q), org = m.organismes[1], H = org ? coeurDeDepart(org) : null; if (m.tic % 60 === 0 && H && H.deplacement.actif !== 0 && coeurAttend(m, org, H)) o.attend++; } });
  return { ...o, etat: r.issue.etat, tic: r.ticGagne ?? r.issue.tic ?? duree, empreintes: r.empreintes };
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const Q = process.argv.slice(2), g = /^(\d+)-(\d+)$/.exec(Q[1] ?? ''), k = Q.indexOf('--duree'), duree = k < 0 ? 7200 : Number(Q[k + 1]);
  if (g === null || !LIEUX.includes(Q[0]) || !(duree > 0)) { console.error('usage : node tools/sondes/dernier-pas-t35.mjs <detour|contact|lampe|dedale|carmin> <a-b> [--coeur | --sans | --appeler] [--duree n]'); process.exit(2); }
  for (let n = Number(g[1]); n <= Number(g[2]); n++) if (Q.includes('--appeler')) for (const x of appeler(Q[0], n, { duree })) console.log(JSON.stringify(x)); else console.log(JSON.stringify(jouer(Q[0], n, { coeur: Q.includes('--coeur'), sans: Q.includes('--sans'), duree })));
}
