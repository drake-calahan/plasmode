#!/usr/bin/env node
// Les premières phrases d'une campagne neuve, une partie de Premier contact après l'autre (décision 249 c, 6 du cahier du J3, § 0.131, lot T2b-19) : quand vient celle de l'épingle bleue, de l'enceinte et de la
// chair sombre, et combien de temps elle reste. Une campagne neuve à chaque partie : c'est le pire cas, toutes les phrases attendent leur tour ensemble.
//   node tools/sondes/premieres-249.mjs <plan> <graine> [<graine>…]     une ligne par partie : { plan, graine, dites: { clé: [le tic où elle vient, ses secondes] }, vus: { clé: le premier tic où le signe est à l'écran } }
import { mesurerCarte, chargerEcran204 } from './carte-204.mjs';
import { SIGNES_DITS } from '../../src/interface/premieres.js';

const [plan, ...graines] = process.argv.slice(2), M = await chargerEcran204();
for (const graine of graines) {
  const dites = {}, vus = {}; let avant = -1;
  await mesurerCarte(M, plan, Number(graine), { tailles: [[1400, 966]], signes: true, suivre({ vue, signes, premieres, bulle }) {
    signes.premiers.forEach((o, k) => { if (o !== null) vus[SIGNES_DITS[k]] ??= vue.tic; });
    const b = premieres.bulle(), k = b !== null && bulle === b ? b.signe : -1;   // montrée : aucune autre bulle ne passe devant
    if (k >= 0) { const d = dites[SIGNES_DITS[k]] ??= [vue.tic, 0]; if (k === avant) d[1] += (vue.tic - d.der) / 10; d.der = vue.tic; } avant = k;
  } });
  for (const d of Object.values(dites)) { d[1] = Math.round(10 * d[1]) / 10; delete d.der; }
  console.log(JSON.stringify({ plan, graine: Number(graine), dites, vus }));
}
