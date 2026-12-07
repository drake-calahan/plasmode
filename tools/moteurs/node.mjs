// PLASMODE v2 — lanceur Node du harnais des moteurs (J1-05a) et comparaison des environnements.
//
//   node tools/moteurs/node.mjs [--graines 1-3] [--tics 4800] [--sortie moteurs-node22.json]
//       joue le harnais sous ce Node ; écrit { environnement, tics, parties: [{ graine, empreintes, chargementsIdentiques }] }
//   node tools/moteurs/node.mjs --comparer a.json b.json …
//       compare les environnements au premier : mêmes empreintes à chaque seconde, et deux chargements identiques dans
//       chacun ; sort en erreur (code 1) au premier écart, après les avoir tous listés.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { harnais } from './harnais.js';

/** Le lieu Éveil, lu ici (le harnais le reçoit en objet). */
export const lireEveil = () => JSON.parse(readFileSync(new URL('../../src/logique/lieux/eveil.json', import.meta.url), 'utf8'));

/** Graines « a-b » ou « a,b,c ». */
export function lireGraines(texte) {
  if (texte.includes('-')) { const [a, b] = texte.split('-').map(Number), l = []; for (let g = a; g <= b; g++) l.push(g); return l; }
  return texte.split(',').map(Number);
}

/**
 * Compare des résultats du harnais (le premier sert de référence).
 * @returns { identiques, ecarts: [{ environnement, graine, seconde, attendu, trouve }], chargements: [{ environnement, graine }] }
 */
export function comparer(resultats) {
  const ref = resultats[0], ecarts = [], chargements = [];
  for (const r of resultats) {
    for (const p of r.parties) if (!p.chargementsIdentiques) chargements.push({ environnement: r.environnement, graine: p.graine });
    if (r === ref) continue;
    for (const p of r.parties) {
      const q = ref.parties.find(x => x.graine === p.graine);
      if (!q) { ecarts.push({ environnement: r.environnement, graine: p.graine, seconde: -1, attendu: null, trouve: null }); continue; }
      const n = Math.max(p.empreintes.length, q.empreintes.length);
      for (let s = 0; s < n; s++) {
        if (p.empreintes[s] !== q.empreintes[s]) {
          ecarts.push({ environnement: r.environnement, graine: p.graine, seconde: s, attendu: q.empreintes[s] ?? null, trouve: p.empreintes[s] ?? null });
          break;
        }
      }
    }
  }
  return { identiques: ecarts.length === 0 && chargements.length === 0, ecarts, chargements };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const args = process.argv.slice(2);
  if (args[0] === '--comparer') {
    const resultats = args.slice(1).map(f => JSON.parse(readFileSync(f, 'utf8')));
    const r = comparer(resultats);
    console.log(JSON.stringify({ environnements: resultats.map(x => x.environnement), ...r }, null, 1));
    process.exit(r.identiques ? 0 : 1);
  }
  const o = { graines: [1, 2, 3], tics: 4800, sortie: null };
  for (let a = 0; a < args.length; a++) {
    if (args[a] === '--graines') o.graines = lireGraines(args[++a]);
    else if (args[a] === '--tics') o.tics = Number(args[++a]);
    else if (args[a] === '--sortie') o.sortie = args[++a];
    else throw new Error(`moteurs : option inconnue ${args[a]}`);
  }
  const t0 = Date.now();
  const r = { environnement: `node ${process.version} (V8 ${process.versions.v8})`, ...harnais(lireEveil(), o), secondes: (Date.now() - t0) / 1000 };
  if (o.sortie) writeFileSync(o.sortie, JSON.stringify(r));
  console.log(`${r.environnement} : ${r.parties.map(p => `graine ${p.graine} ${p.empreintes.length} s, chargements ${p.chargementsIdentiques ? 'identiques' : 'DIFFÉRENTS'}, dernière empreinte ${p.empreintes[p.empreintes.length - 1]}`).join(' ; ')} (${r.secondes.toFixed(1)} s)`);
}
