// PLASMODE v2 — lot T3-5, décision 261 (a et c) : le dernier pas ne change rien ailleurs. La même partie, le même plan : son empreinte, à comparer d'une version de la règle à l'autre (docs/v2/s1/lot-t3-5.md, § 7).
//
//   nice -n 19 node tools/sondes/dernier-pas-t35.mjs <lieu> <a-b> [--coeur | --sans] [--duree n]
//
// Le Scripté du lieu, tel quel. `--coeur` : en plus, tous les cinq pouls, son premier cœur est envoyé à un endroit tiré au sort (la graine de la partie) à vingt cases de lui au plus. `--sans` : le Scripté n'envoie plus son cœur.
// Une ligne par partie : l'issue, son tic, l'empreinte de chaque minute, les ordres donnés, et combien de pouls il a attendu son corps.
import { pathToFileURL } from 'node:url';
import { mondeDe } from '../../src/jeu/partie.js';
import { coeurAttend, coeurDeDepart } from '../../src/logique/coeur.js';
import { jouerScripte } from '../automates/scriptes.mjs';

export const LIEUX = Object.freeze(['detour', 'contact', 'lampe', 'dedale', 'carmin']);
export function jouer(lieu, graine, { coeur = false, sans = false, duree = 7200 } = {}) {
  const o = { lieu, graine, coeur, sans, ordres: 0, attend: 0 }; let P = null, s = graine; const hasard = n => { s = (s * 1103515245 + 12345) % 2147483648; return Math.floor(s / 2147483648 * n); };
  const r = jouerScripte(lieu, { graine, duree, options: sans ? { changer: l => l.filter(c => c.type !== 'deplacerCoeur') } : coeur ? { changer(l, vue, tic) {
    if (P === null || tic % 300 >= 60 || o.ordres > tic / 300) return l; const m = mondeDe(P), H = m.organismes[1] ? coeurDeDepart(m.organismes[1]) : null; if (!H) return l;
    const x = H.cellule % m.L, y = (H.cellule - x) / m.L; o.ordres++; return [...l, { type: 'deplacerCoeur', coeur: 0, x: x + hasard(41) - 20, y: y + hasard(41) - 20 }];
  } } : {}, suivre(Q) { P = Q; const m = mondeDe(Q), org = m.organismes[1], H = org ? coeurDeDepart(org) : null; if (m.tic % 60 === 0 && H && H.deplacement.actif !== 0 && coeurAttend(m, org, H)) o.attend++; } });
  return { ...o, etat: r.issue.etat, tic: r.ticGagne ?? r.issue.tic ?? duree, empreintes: r.empreintes };
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const Q = process.argv.slice(2), g = /^(\d+)-(\d+)$/.exec(Q[1] ?? ''), k = Q.indexOf('--duree'), duree = k < 0 ? 7200 : Number(Q[k + 1]);
  if (g === null || !LIEUX.includes(Q[0]) || !(duree > 0)) { console.error('usage : node tools/sondes/dernier-pas-t35.mjs <detour|contact|lampe|dedale|carmin> <a-b> [--coeur | --sans] [--duree n]'); process.exit(2); }
  for (let n = Number(g[1]); n <= Number(g[2]); n++) console.log(JSON.stringify(jouer(Q[0], n, { coeur: Q.includes('--coeur'), sans: Q.includes('--sans'), duree })));
}
