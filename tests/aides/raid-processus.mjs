// Aide de J3-38 (d), lot R9b (m7 de contre-r9.md : la partie à trois souches, option raids, ne joue aucun raid,
// raidsAnnonces 0 ; tests/aides/trois-souches.mjs) : sceneRaid de la graine g jouée T tics dans un processus à part, sans
// geste du joueur ; rend une ligne JSON : t_A et le tic de raidFini (−1 sans), son contenu (sauve, pertes), les événements
// du raid relevés tic par tic, le nombre d'événements et l'empreinte du monde à la fin. Deux processus sont comparés par
// tests/rivales-instantane.test.mjs.
// Lancée seule : node tests/aides/raid-processus.mjs [T] [graine] → une ligne JSON.
import { fileURLToPath } from 'node:url';
import { avancer, empreinteMonde } from '../../src/logique/monde.js';
import { sceneRaid } from '../../src/logique/scenes.js';

export function jouerRaidSeul({ T = 1100, graine = 1 } = {}) {
  const { monde, carmin } = sceneRaid({ graine }), c = carmin.id;
  const r = { tA: -1, fini: -1, sauve: null, pertes: null, raid: [], evenements: 0 };
  while (monde.tic < T) {
    const t = monde.tic;
    avancer(monde);
    for (const e of monde.evenements) {
      r.evenements++;
      if (e.type === 'raidAnnonce' && r.tA < 0) r.tA = t;
      if (e.type === 'raidFini' && r.fini < 0) { r.fini = t; r.sauve = e.sauve; r.pertes = e.pertes; }
      if (e.type === 'raidAnnonce' || e.type === 'raidFini' || (e.type === 'coupe' && e.attaquant === c) || (e.type === 'poussee' && e.org === c)) r.raid.push([t, e.type]);
    }
    monde.evenements.length = 0;
  }
  r.empreinte = empreinteMonde(monde);
  return r;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const T = Number(process.argv[2] ?? 1100), graine = Number(process.argv[3] ?? 1);
  console.log(JSON.stringify(jouerRaidSeul({ T, graine })));
}
