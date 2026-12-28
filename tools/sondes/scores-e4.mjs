// PLASMODE v2 — sonde du lot E4 du J3 (lot-e4.md, § 5) : les sites d'organe que la scène de référence fait naître à l'acte
// II (notions toutes ouvertes : citerne, sphincter, soin), leurs scores (ρ_src, ρ_pont, ρ_moy, écrits par la passe des
// structures) et leur maturité, relevés à chaque fin de pouls. Sert la proposition au directeur sur la lecture des scores
// (structures/scores.js) : combien de sites naissent, combien mûrissent, à quel tic.
//
// Usage : node tools/sondes/scores-e4.mjs [--graines=7,8] [--tics=6000] [--json]
// Rend, par graine : sites nés (par type), premier siteMur (tic), sites mûrs à la fin, et la moyenne, le minimum et le
// maximum de chaque score sur les relevés de fin de pouls. Code 2 sur un usage faux.
import { avancer } from '../../src/logique/monde.js';
import { sceneReference } from '../../src/logique/scenes.js';
import { lireSite, SITES_MAX, ETATS_SITE } from '../../src/logique/organes/sites-organe.js';
import { TYPES } from '../../src/logique/structures/types.js';

const opts = { graines: [7], tics: 6000, json: false };
for (const a of process.argv.slice(2)) {
  if (a === '--json') opts.json = true;
  else if (/^--graines=\d+(,\d+)*$/.test(a)) opts.graines = a.slice(10).split(',').map(Number);
  else if (/^--tics=\d+$/.test(a)) opts.tics = Number(a.slice(7));
  else { console.error('usage : node tools/sondes/scores-e4.mjs [--graines=7,8] [--tics=6000] [--json]'); process.exit(2); }
}

for (const graine of opts.graines) {
  const { monde, org } = sceneReference({ graine });
  monde.etat.acte = 2;
  const nes = {}, scores = { src: [], pont: [], moy: [] };
  let premierMur = -1;
  for (let t = 0; t < opts.tics; t++) {
    avancer(monde);
    for (const e of monde.evenements) {
      if (e.type === 'siteNe') { const n = TYPES[e.typeStructure].nom; nes[n] = (nes[n] ?? 0) + 1; }
      if (e.type === 'siteMur' && premierMur < 0) premierMur = e.tic;
    }
    monde.evenements.length = 0;
    if (monde.tic % 60 === 0) for (let s = 0; s < SITES_MAX; s++) {
      const L = lireSite(org, s);
      if (L.occupe) for (const k of Object.keys(scores)) scores[k].push(L.scores[k]);
    }
  }
  let murs = 0;
  for (let s = 0; s < SITES_MAX; s++) if (lireSite(org, s).occupe && lireSite(org, s).etat === ETATS_SITE.mur) murs++;
  const resume = v => (v.length === 0 ? null : { moyenne: Number((v.reduce((a, b) => a + b, 0) / v.length).toFixed(4)), min: Number(Math.min(...v).toFixed(4)), max: Number(Math.max(...v).toFixed(4)), releves: v.length });
  const l = { graine, tics: opts.tics, cellules: org.n, nes, premierMur, mursFin: murs, src: resume(scores.src), pont: resume(scores.pont), moy: resume(scores.moy) };
  console.log(opts.json ? JSON.stringify(l) : `graine ${graine} : ${org.n} cellules ; nés ${JSON.stringify(nes)} ; premier siteMur ${premierMur} ; mûrs à la fin ${murs} ; ρ_src ${JSON.stringify(l.src)} ; ρ_pont ${JSON.stringify(l.pont)} ; ρ_moy ${JSON.stringify(l.moy)}`);
}
