// PLASMODE v2 : décision 260 (e) du cahier du J3 (§ 0.142), lot T2b-20. La loupe s'ouvre plus souvent près d'Azur ; la feuille voulue vient-elle encore en un ou deux touchers ? La même trame est touchée par le contrôle
// d'un autre dépôt (« avant ») et par celui-ci (« apres »), par la même main : loupe-240.mjs, une fois pour chacun. Les parties sont jouées par celui-ci.
//   node tools/sondes/deux-controles-260.mjs --avant <dossier du dépôt d'avant> [--plans assaut,trancher,vivres] [--graines 501-520] [--ecarts 0,8]     une ligne JSON par partie : { plan, graine, c }
//   node tools/sondes/deux-controles-260.mjs --resumer f.jsonl [g.jsonl …]     { « version geste largeur écart » : { n, coups: [perdu, 1, 2, 3] } }
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { partieEcranJ2 } from '../arene-ecran.mjs';
import { joueurDePlan } from './plans-contact.mjs';
import { TAILLES, main } from './doigt-236.mjs';
import * as ici from './loupe-240.mjs';

const GESTES = ['rivale', 'epingleRivale', 'tete', 'coeur'];
/** Une partie : `avant` et `apres`, deux modules loupe-240.mjs. */
export function comparer(plan, graine, avant, { apres = ici, fin = 6000, pas = 100, ecarts = [0, 8] } = {}) {
  const c = {}; let k = 0; const noter = (v, r) => { const q = c[`${v} ${r.geste} ${r.l} ${r.ecart}`] ??= { n: 0, coups: [0, 0, 0, 0] }; q.n++; q.coups[r.coups]++; };
  partieEcranJ2('contact', graine, { duree: fin, decider: joueurDePlan(plan), voir: vue => {
    if (vue.tic % pas !== 5) return; k++;
    for (const t of TAILLES) for (const v of apres.vises(vue, main(vue, 'contact', t).camera.echelle, k)) if (GESTES.includes(v.geste)) for (const e of ecarts) {
      const a = avant.toucher(vue, 'contact', t, e, v, k), b = apres.toucher(vue, 'contact', t, e, v, k); if (a !== null && b !== null) { noter('avant', a); noter('apres', b); }
    }
  } });
  return { plan, graine, c };
}
export function resumer(L) {
  const r = {}; for (const l of L) for (const [k, q] of Object.entries(l.c)) { const s = r[k] ??= { n: 0, coups: [0, 0, 0, 0] }; s.n += q.n; q.coups.forEach((n, i) => { s.coups[i] += n; }); } return r;
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const a = process.argv.slice(2), o = (n, d) => (a.includes(n) ? a[a.indexOf(n) + 1] : d);
  if (a[0] === '--resumer') for (const [k, q] of Object.entries(resumer(a.slice(1).flatMap(f => readFileSync(f, 'utf8').split('\n').filter(l => l.startsWith('{')).map(l => JSON.parse(l)))))) console.log(`${k} : ${q.n} touchers ; en un ou deux ${(100 * (q.coups[1] + q.coups[2]) / q.n).toFixed(1)} %, perdu ${(100 * q.coups[0] / q.n).toFixed(1)} % ; ${q.coups}`);
  else {
    const avant = await import(pathToFileURL(resolve(o('--avant', '.'), 'tools/sondes/loupe-240.mjs')).href), [g0, g1 = g0] = o('--graines', '501-520').split('-').map(Number);
    for (const plan of o('--plans', 'assaut,trancher,vivres').split(',')) for (let g = g0; g <= g1; g++) console.log(JSON.stringify(comparer(plan, g, avant, { ecarts: o('--ecarts', '0,8').split(',').map(Number) })));
  }
}
