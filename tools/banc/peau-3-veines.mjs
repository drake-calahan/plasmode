// Peau, étape 3 : la matière se concentre sur les veines (tronc = cordon, capillaires = résille, tissu = voile).
//   powershell -ExecutionPolicy Bypass -File tools\banc.ps1 -Script tools\banc\peau-3-veines.mjs -Page v2.html -Requete "mute"
// Captures : shots/peau-3-veines-large.jpg (la boîte), -tronc.jpg (la plus grosse veine, grossie 5 fois), -resille.jpg (autour d'un grain),
// -front.jpg (la cellule la plus jeune), -tronc-secours.jpg (même vue que -tronc, trait de secours seul).
// Mesure : piste moyenne sur l'axe des grosses veines, des fines, sur le tissu, hors du corps.
import { outils } from './peau-outils.mjs';
export default async (a) => {
  const { ev, pret, erreurs, resume, aller } = outils(a);
  if (!(await pret())) return { erreurs: await erreurs() };
  const out = {};
  await ev('__v2.recommencer(true)');
  await aller(300, 6);
  out.etat = await resume();
  out.contraste = await ev('__v2.contraste()');
  out.ou = await ev('__v2.compter()');
  const r = out.reperes = await ev('__v2.reperes()');
  await ev('__v2.capture("peau-3-veines-large")');
  for (const [nom, p] of [['tronc', r.tronc], ['resille', r.grain], ['front', r.front]]) {
    await ev(`__v2.vue(${p[0]}, ${p[1]}, 5)`);
    await ev(`__v2.capture("peau-3-veines-${nom}")`);
  }
  await ev(`__v2.vue(${r.tronc[0]}, ${r.tronc[1]}, 5)`);
  await ev('__v2.voir({ matiere: 0, secours: 1 })');
  await ev('__v2.capture("peau-3-veines-tronc-secours")');
  out.erreurs = await erreurs();
  return out;
};
