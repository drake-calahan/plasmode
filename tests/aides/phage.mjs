// PLASMODE v2 — la partie du point 6 de J3-22 (cahier du J3, partie 2 § 2.4 et § 4 ; lot R4) : scenePhage, T tics, puis
// l'empreinte (FNV-1a 32 bits, alea.js) de ι et de tPhage sur toute la maille, et celle du monde.
// Lancée seule : node tests/aides/phage.mjs [T] [graine] [sphincter 0|1] → une ligne JSON (deux processus comparés par
// tests/phage.test.mjs).
import { fileURLToPath } from 'node:url';
import { avancer, empreinteMonde } from '../../src/logique/monde.js';
import { empreinte } from '../../src/logique/alea.js';
import { scenePhage } from '../../src/logique/scenes.js';

/** Joue T tics de scenePhage ; rend { iota, tPhage, monde, infectees, max }. */
export function jouerPhage(T, graine, sphincter) {
  const { monde } = scenePhage({ graine, sphincter });
  for (let t = 0; t < T; t++) { avancer(monde); monde.evenements.length = 0; }
  let infectees = 0, max = 0;
  for (let i = 0; i < monde.N; i++) { const v = monde.iota[i]; if (v > 0) infectees++; if (v > max) max = v; }
  return { tic: monde.tic, iota: empreinte(monde.iota), tPhage: empreinte(monde.tPhage), monde: empreinteMonde(monde), infectees, max };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const T = Number(process.argv[2] ?? 1200), graine = Number(process.argv[3] ?? 1), sph = process.argv[4] === '1';
  console.log(JSON.stringify(jouerPhage(T, graine, sph)));
}
