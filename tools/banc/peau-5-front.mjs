// Peau, étape 5 : un front qui pousse s'allume (~1 s), un corps qui se rétracte s'éteint (~2 s). Chronométrage.
//   powershell -ExecutionPolicy Bypass -File tools\banc.ps1 -Script tools\banc\peau-5-front.mjs -Page v2.html -Requete "mute"
// Allumage : les cellules nées pendant une seconde de jeu, dont on suit la piste (cordons + voile) pendant 5 s.
// Extinction : on coupe un disque de corps de 5 cellules de rayon autour d'un grain ; on suit la piste des cellules mortes.
// Captures : shots/peau-5-front.jpg (le front, grossi), peau-5-extinction-0.jpg, -05.jpg, -1.jpg, -2.jpg (avant la coupe, puis 0,5 s, 1 s et 2 s après).
import { outils } from './peau-outils.mjs';
export default async (a) => {
  const { ev, pret, erreurs, resume, aller } = outils(a);
  if (!(await pret())) return { erreurs: await erreurs() };
  const out = {};
  await ev('__v2.recommencer(true)');
  await aller(250, 6);
  out.etat = await resume();
  // --- allumage ---
  const tic0 = await ev('__v2.monde.tick');
  await ev('__v2.avancer(1)');
  const nees = await ev(`__v2.neesDepuis(${tic0})`);
  out.nees = nees.length;
  const somme = v => +(v[0] + v[1]).toFixed(4);
  out.allumage = [];
  for (let k = 0; k <= 18; k++) {
    out.allumage.push([+(0.5 + k * 0.25).toFixed(2), somme(await ev(`__v2.suivre(${JSON.stringify(nees)})`))]);      // âge moyen des cellules, piste
    if (k === 2) { const p = await ev('__v2.reperes()'); await ev(`__v2.vue(${p.front[0]}, ${p.front[1]}, 4)`); await ev('__v2.capture("peau-5-front")'); }
    await ev('__v2.avancer(0.25)');
  }
  const plein = out.allumage[out.allumage.length - 1][1];
  out.allume = { plein, a50: (out.allumage.find(e => e[1] >= 0.5 * plein) || [null])[0], a80: (out.allumage.find(e => e[1] >= 0.8 * plein) || [null])[0] };
  // --- extinction ---
  const r = await ev('__v2.reperes()');
  const gx = Math.round(r.grain[0] / 8 - 0.5), gy = Math.round(r.grain[1] / 8 - 0.5);
  const zone = await ev(`__v2.autour(${gx}, ${gy}, 5)`);
  out.coupees = zone.length;
  await ev(`__v2.vue(${r.grain[0]}, ${r.grain[1]}, 3)`);
  await ev('__v2.capture("peau-5-extinction-0")');
  const avant = somme(await ev(`__v2.suivre(${JSON.stringify(zone)})`));
  await ev(`__v2.couper(${gx}, ${gy}, 5)`);
  out.extinction = [[0, 1]];
  for (let k = 1; k <= 12; k++) {
    await ev('__v2.avancer(0.25)');
    out.extinction.push([k * 0.25, +(somme(await ev(`__v2.suivre(${JSON.stringify(zone)})`)) / avant).toFixed(4)]);
    if (k === 2 || k === 4 || k === 8) await ev(`__v2.capture("peau-5-extinction-${k === 2 ? '05' : k / 4}")`);
  }
  out.eteint = { a50: (out.extinction.find(e => e[1] <= 0.5) || [null])[0], a10: (out.extinction.find(e => e[1] <= 0.1) || [null])[0], a02: (out.extinction.find(e => e[1] <= 0.02) || [null])[0] };
  out.ou = await ev('__v2.compter()');
  out.erreurs = await erreurs();
  return out;
};
