// PLASMODE v2 — la partie du point 6 de J3-22 (cahier du J3, partie 2 § 2.4 et § 4 ; lot R4) : scenePhage, T tics, puis
// l'empreinte (FNV-1a 32 bits, alea.js) de ι et de tPhage sur toute la maille, et celle du monde.
// Lancée seule : node tests/aides/phage.mjs [T] [graine] [sphincter 0|1] → une ligne JSON (deux processus comparés par
// tests/phage.test.mjs).
// (ajout après contre-r4.md, m1 : la forme d'avant ne jouait que la graine 1 et ne relevait qu'au tic 1 200, où tPhage est
// nul sur toute la maille dans les 20 parties) node tests/aides/phage.mjs serie [T] → une ligne JSON : la liste des 20
// parties (graines 1 à 10, sans puis avec Sphincter), chacune avec le relevé du tic T, celui du tic 20 (les trois sources
// y ont tPhage = 20), la suite des empreintes de ι et de tPhage à chaque tic (enchaînées) et le nombre de tics où tPhage
// n'est pas nul partout.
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

// le relevé d'un tic : empreintes de ι, de tPhage et du monde ; cellules infectées, ι max, cellules à tPhage non nul
function relever(monde) {
  let infectees = 0, max = 0, tPhageNonNuls = 0;
  for (let i = 0; i < monde.N; i++) { const v = monde.iota[i]; if (v > 0) infectees++; if (v > max) max = v; if (monde.tPhage[i] !== 0) tPhageNonNuls++; }
  return { tic: monde.tic, iota: empreinte(monde.iota), tPhage: empreinte(monde.tPhage), monde: empreinteMonde(monde), infectees, max, tPhageNonNuls };
}

/**
 * Joue T tics de scenePhage pour une graine et un Sphincter ; rend le relevé du tic T (champs de jouerPhage, plus
 * tPhageNonNuls), `t20` (le relevé du tic 20), `suite` (les empreintes de ι et de tPhage de chaque tic, enchaînées) et
 * `ticsTPhage` (les tics où une cellule au moins a tPhage > 0).
 */
export function seriePhage(T, graine, sphincter) {
  const { monde } = scenePhage({ graine, sphincter });
  let suite = 0, ticsTPhage = 0, t20 = null;
  for (let t = 1; t <= T; t++) {
    avancer(monde); monde.evenements.length = 0;
    suite = empreinte(suite, monde.iota, monde.tPhage);
    let nz = 0; for (let i = 0; i < monde.N; i++) if (monde.tPhage[i] !== 0) { nz = 1; break; }
    ticsTPhage += nz;
    if (t === 20) t20 = relever(monde);
  }
  return { graine, sphincter, ...relever(monde), t20, suite, ticsTPhage };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (process.argv[2] === 'serie') {
    const T = Number(process.argv[3] ?? 1200), l = [];
    for (let g = 1; g <= 10; g++) for (const s of [false, true]) l.push(seriePhage(T, g, s));
    console.log(JSON.stringify(l));
  } else {
    const T = Number(process.argv[2] ?? 1200), graine = Number(process.argv[3] ?? 1), sph = process.argv[4] === '1';
    console.log(JSON.stringify(jouerPhage(T, graine, sph)));
  }
}
