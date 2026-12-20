// PLASMODE v2 — le bilan des raids de Carmin sur une plage de graines (lot L3, tâche 5 du J3, décision 145 b), versé au
// dépôt par les décisions 78 (f) et 86 (j) du cahier du J3. Il joue tools/sondes/carmin-l33.mjs (sonder : la première
// condition du raid qui manque, à chaque décision des rivales dès la ronde des raids) sur chaque graine, et rend :
//   decisions     le nombre de décisions de Carmin relevées (toutes graines) ;
//   jetons        celles où la condition des jetons manque (moins de `raid.jetons` jetons disponibles), et leur part ;
//   raisons       le compte de chaque raison, toutes graines ;
//   annonces      le nombre de raids annoncés (raidAnnonce de Carmin), et parties le nombre de graines avec au moins un
//                 raid annoncé ;
//   graines       par graine : décisions, jetons, annonces, l'issue et le stock de P final.
// La décision 145 (b) demande cette publication avant et après le passage des jetons de Carmin de 3 à 4 ; « si le raid reste
// sous 3 parties sur 10, le directeur rouvre `desRonde` ».
//
// Usage : node tools/sondes/raids-carmin-l35.mjs [--graines=1-10] [--variante=complet] [--duree=7210] [--json]
import { fileURLToPath } from 'node:url';
import { sonder } from './carmin-l33.mjs';
import { VARIANTES } from '../verif-carmin.mjs';

/** Le bilan des raids sur les graines `a` à `b` (voir l'en-tête). */
export function bilanRaids({ a = 1, b = 10, variante = 'complet', duree = 7210 } = {}) {
  const out = { variante, graines: [], decisions: 0, jetons: 0, partJetons: 0, raisons: {}, annonces: 0, parties: 0 };
  for (let g = a; g <= b; g++) {
    const r = sonder({ graine: g, variante, duree });
    const j = r.raid.raisons.jetons ?? 0, n = r.raid.annonces.length;
    out.graines.push({ graine: g, decisions: r.raid.verifications, jetons: j, annonces: n, etat: r.fin.etat, cause: r.fin.cause, stockP: +r.fin.stockP.toFixed(2), plantage: r.fin.plantage });
    out.decisions += r.raid.verifications; out.jetons += j; out.annonces += n; out.parties += n > 0 ? 1 : 0;
    for (const [k, v] of Object.entries(r.raid.raisons)) out.raisons[k] = (out.raisons[k] ?? 0) + v;
  }
  out.partJetons = out.decisions > 0 ? out.jetons / out.decisions : 0;
  return out;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const o = { a: 1, b: 10, variante: 'complet', duree: 7210, json: false };
  let ok = true;
  for (const x of process.argv.slice(2)) {
    const g = /^--graines=(\d+)-(\d+)$/.exec(x), d = /^--duree=(\d+)$/.exec(x), v = /^--variante=(\w+)$/.exec(x);
    if (g) { o.a = Number(g[1]); o.b = Number(g[2]); } else if (d) o.duree = Number(d[1]);
    else if (v) o.variante = v[1]; else if (x === '--json') o.json = true; else ok = false;
  }
  if (!ok || o.a < 1 || o.b < o.a || o.duree < 1 || !Object.hasOwn(VARIANTES, o.variante)) {
    console.error('usage : node tools/sondes/raids-carmin-l35.mjs [--graines=1-10] [--variante=complet] [--duree=7210] [--json]');
    process.exit(2);
  }
  const r = bilanRaids(o);
  console.log(o.json ? JSON.stringify(r) : JSON.stringify(r, null, 1));
}
