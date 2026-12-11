// Peau, étape 5 : un front qui pousse s'allume (~1 s), un corps qui se rétracte s'éteint (~2 s). Chronométrage.
//   powershell -ExecutionPolicy Bypass -File tools\banc.ps1 -Script tools\banc\peau-5-front.mjs -Page v2.html -Requete "mute"
//   autre départ : &debut=358 (seconde où commence la poussée suivie ; défaut 331)
// Allumage : de t = 331 à 332 s le corps du prototype « morphologie » pousse le plus vite de la partie (11 cellules en une seconde,
// autant qu'à 337 et 358 s) ; on suit les cellules nées pendant
// une seconde, de 0,5 s à 4 s d'âge moyen : leur piste (cordons + voile) rapportée à la piste voulue pour leur biomasse
// affichée (1,1 × rhoVoile × biomasse), et ce que l'on voit (luminance de l'image à leur centre) rapportée à celle d'un tissu
// mûr sans veine. Extinction : on coupe un disque de corps de 4 cellules de rayon sur un cordon de tissu, loin des grains ; on
// suit la piste et la luminance (moins celle de la gélose nue) des cellules coupées, rapportées à leur valeur d'avant la coupe.
// Captures : shots/peau-5-front-0.jpg, -1.jpg (le front, grossi, à 0,5 s puis 1,5 s d'âge moyen),
// peau-5-extinction-0.jpg, -05.jpg, -1.jpg, -2.jpg (avant la coupe, puis 0,5 s, 1 s et 2 s après).
import { outils } from './peau-outils.mjs';
export default async (a) => {
  const { ev, pret, erreurs, resume, aller } = outils(a);
  if (!(await pret())) return { erreurs: await erreurs() };
  const out = {};
  await ev('__v2.recommencer(true)');
  const debut = Number(new URLSearchParams(await a.eval('location.search')).get('debut') || 331);
  await aller(debut - 5, 5);
  out.etat = await resume();
  const rho = (await ev('__v2.regler({})')).rhoVoile;
  // --- allumage ---
  const tic0 = await ev('__v2.monde.tick');
  await ev('__v2.avancer(1)');
  const nees = await ev(`__v2.neesDepuis(${tic0})`);
  out.nees = nees.length;
  // un tissu mûr de référence : biomasse forte, sans veine, loin des grains, né il y a plus de 30 s
  const murs = await ev(`(() => { const M = __v2.monde, P = __v2.peau, l = []; for (let a = 0; a < M.n && l.length < 80; a += 3) { const i = M.list[a]; if (P.mAff[i] > 0.5 && P.corps[4 * i + 1] === 0 && P.corps[4 * i + 3] === 0 && P.ne[i] < ${tic0} - 100) l.push(i); } return l; })()`);
  out.murs = murs.length;
  const p = await ev('__v2.reperes()');
  await ev(`__v2.vue(${p.front[0]}, ${p.front[1]}, 4)`);
  out.allumage = [];
  for (let k = 0; k <= 14; k++) {
    const age = +(0.5 + k * 0.25).toFixed(2);
    const [c, v] = await ev(`__v2.suivre(${JSON.stringify(nees)})`);
    await ev('__v2.vue()');
    const [lf, bf] = await ev(`__v2.lumiere(${JSON.stringify(nees)})`), [lm] = await ev(`__v2.lumiere(${JSON.stringify(murs)})`);
    out.allumage.push({ age, piste: +((c + v) / (1.1 * rho * Math.max(0.05, bf))).toFixed(3), vu: +(lf / Math.max(1e-3, lm)).toFixed(3), biomasse: bf });
    if (k === 0 || k === 4) { await ev(`__v2.vue(${p.front[0]}, ${p.front[1]}, 4)`); await ev(`__v2.capture("peau-5-front-${k / 4}")`); }
    await ev('__v2.avancer(0.25)');
  }
  const t = (cle, s) => (out.allumage.find(e => e[cle] >= s) || { age: null }).age;
  out.allume = { piste50: t('piste', 0.5), piste80: t('piste', 0.8), vu80: t('vu', 0.8), vu100: t('vu', 1) };
  // --- extinction : un disque de 4 cellules de rayon sur un cordon de tissu, loin des grains (un grain mis à nu brillerait) ---
  await ev('__v2.vue()');
  const r = await ev('__v2.reperes()');
  const gx = Math.round(r.cordon[0] / 8 - 0.5), gy = Math.round(r.cordon[1] / 8 - 0.5);
  const zone = await ev(`__v2.autour(${gx}, ${gy}, 4)`);
  out.coupees = zone.length;
  await ev(`__v2.vue(${r.cordon[0]}, ${r.cordon[1]}, 3)`);
  await ev('__v2.capture("peau-5-extinction-0")');
  const somme = v => v[0] + v[1];
  const avant = somme(await ev(`__v2.suivre(${JSON.stringify(zone)})`)), [vuAvant] = await ev(`__v2.lumiere(${JSON.stringify(zone)})`);
  const [fond] = await ev(`(() => { const l = []; const M = __v2.monde; for (let y = 4; y < M.H - 4; y += 6) for (let x = 4; x < M.W - 4; x += 6) { const i = y * M.W + x; if (!M.wall[i] && __v2.peau.mAff[i] === 0) l.push(i); } return __v2.lumiere(l.slice(0, 80)); })()`);
  await ev(`__v2.couper(${gx}, ${gy}, 4)`);
  out.extinction = [{ t: 0, piste: 1, vu: 1 }];
  for (let k = 1; k <= 12; k++) {
    await ev('__v2.avancer(0.25)');
    const [vu] = await ev(`__v2.lumiere(${JSON.stringify(zone)})`);
    out.extinction.push({ t: k * 0.25, piste: +(somme(await ev(`__v2.suivre(${JSON.stringify(zone)})`)) / avant).toFixed(3), vu: +((vu - fond) / Math.max(1e-3, vuAvant - fond)).toFixed(3) });
    if (k === 2 || k === 4 || k === 8) await ev(`__v2.capture("peau-5-extinction-${k === 2 ? '05' : k / 4}")`);
  }
  const e = (cle, s) => (out.extinction.find(x => x[cle] <= s) || { t: null }).t;
  out.eteint = { piste10: e('piste', 0.1), vu10: e('vu', 0.1), vu05: e('vu', 0.05) };
  out.ou = await ev('__v2.compter()');
  out.erreurs = await erreurs();
  return out;
};
