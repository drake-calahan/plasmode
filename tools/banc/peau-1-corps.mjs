// Peau, étape 1 : le corps logique seul, en trait net (le rendu de secours), sans la matière.
//   powershell -ExecutionPolicy Bypass -File tools\banc.ps1 -Script tools\banc\peau-1-corps.mjs -Page v2.html -Requete "mute"
// Captures : shots/peau-1-corps-60.jpg, -150.jpg, -300.jpg (boîte entière), peau-1-corps-300-zoom.jpg (le centre, grossi 3 fois).
import { outils } from './peau-outils.mjs';
export default async (a) => {
  const { ev, pret, erreurs, resume, aller } = outils(a);
  if (!(await pret())) return { erreurs: await erreurs() };
  const out = {};
  await ev('__v2.auto(true)');
  await ev('__v2.voir({ matiere: 0, secours: 1 })');
  for (const t of [60, 150, 300]) {
    await aller(t, 0.5);
    await ev(`__v2.capture("peau-1-corps-${t}")`);
    out['t' + t] = await resume();
  }
  await ev('__v2.vue(484, 364, 3)');
  await ev('__v2.capture("peau-1-corps-300-zoom")');
  out.carte = (await ev('__v2.info()')).carte;
  out.erreurs = await erreurs();
  return out;
};
