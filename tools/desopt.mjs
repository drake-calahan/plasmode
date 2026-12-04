// PLASMODE v2 — désoptimisations du tic (consigne 10 c) : aucune fonction du tic ne doit être désoptimisée après le
// 1 000e tic (une version optimisée qui rencontre un cas jamais vu repasse par l'interpréteur : tic lent, allocations).
//
//   node tools/desopt.mjs [--scene partie|explo|gelose|reseau] [--graine 1] [--rayon 35] [--tics 6000] [--apres 1000]
//
// partie : partie de référence avec son joueur scripté ; explo : la même sans joueur (le corps ne fait qu'explorer) ;
// gelose, reseau : scènes de tools/perf.mjs (disque de rayon R). L'outil se relance avec `node --trace-deopt`, marque
// les tics sur sa sortie et rend chaque désoptimisation survenue après le tic `apres` : tic, fonction, raison.

import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { avancer } from '../src/logique/monde.js';
import { sceneReference, creerJoueurPrototype } from '../src/logique/scenes.js';
import { sceneGelose } from './perf.mjs';

const CHEMIN = fileURLToPath(import.meta.url);

/** Lance la scène dans un processus `node --trace-deopt` et rend les désoptimisations survenues après le tic `apres`. */
export function desoptimisations({ scene = 'partie', graine = 1, rayon = 35, tics = 6000, apres = 1000 } = {}) {
  const r = spawnSync(process.execPath, ['--trace-deopt', CHEMIN, '--enfant', scene, String(graine), String(rayon), String(tics)],
    { encoding: 'utf8', maxBuffer: 1 << 28 });
  if (r.status !== 0) throw new Error(`desopt : le processus enfant a échoué (${r.status}) ${r.stderr}`);
  const liste = []; let tic = 0;
  for (const ligne of r.stdout.split('\n')) {
    const m = ligne.match(/^@@ tic (\d+)/);
    if (m) { tic = Number(m[1]); continue; }
    if (!ligne.startsWith('[bailout') || tic < apres) continue;
    const f = ligne.match(/<JSFunction ([^ >]*)/), raison = ligne.match(/reason: ([^)]*)\)/);
    liste.push({ tic, fonction: f ? f[1] : '?', raison: raison ? raison[1] : '?' });
  }
  return liste;
}

function enfant(scene, graine, rayon, tics) {
  let monde, j = { tic() {} };
  if (scene === 'partie' || scene === 'explo') {
    const s = sceneReference({ graine });
    monde = s.monde;
    if (scene === 'partie') j = creerJoueurPrototype(s.monde, s.org);
  } else ({ monde } = sceneGelose(rayon, scene));
  // le numéro de tic précède les tics qu'il couvre : une désoptimisation lue après « @@ tic 1000 » survient au tic 1001 ou après
  for (let t = 0; t < tics; t++) { if (t % 100 === 0) process.stdout.write(`@@ tic ${t}\n`); j.tic(); avancer(monde); }
}

if (process.argv[1] === CHEMIN) {
  const args = process.argv.slice(2);
  if (args[0] === '--enfant') enfant(args[1], Number(args[2]), Number(args[3]), Number(args[4]));
  else {
    const o = { scene: 'partie', graine: 1, rayon: 35, tics: 6000, apres: 1000 };
    for (let a = 0; a < args.length; a++) {
      const cle = args[a].replace(/^--/, '');
      if (!(cle in o)) throw new Error(`desopt : option inconnue ${args[a]}`);
      o[cle] = cle === 'scene' ? args[++a] : Number(args[++a]);
    }
    const liste = desoptimisations(o);
    console.log(`${o.scene}${o.scene === 'partie' || o.scene === 'explo' ? ' graine ' + o.graine : ' rayon ' + o.rayon}, ${o.tics} tics : ` +
      `${liste.length} désoptimisation(s) après le tic ${o.apres}`);
    for (const d of liste) console.log(`  vers le tic ${d.tic} : ${d.fonction} (${d.raison})`);
  }
}
