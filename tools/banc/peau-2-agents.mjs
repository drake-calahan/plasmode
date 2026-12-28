// Peau, étape 2 : la matière habille le corps logique. Où sont les agents : dans le corps ou dehors ?
//   powershell -ExecutionPolicy Bypass -File tools\banc.ps1 -Script tools\banc\peau-2-agents.mjs -Page v2.html -Requete "mute"
// Captures : shots/peau-2-agents-60.jpg, -150.jpg, -300.jpg ; peau-2-agents-300-nu.jpg (la matière seule, sans le trait de secours).
import { outils } from './peau-outils.mjs';
export default async (a) => {
  const { ev, pret, erreurs, resume, aller } = outils(a);
  if (!(await pret())) return { erreurs: await erreurs() };
  const out = {};
  await ev('__v2.auto(true)');
  for (const t of [60, 150, 300]) {
    await aller(t, 5);
    await ev(`__v2.capture("peau-2-agents-${t}")`);
    out['t' + t] = { ...(await resume()), ou: await ev('__v2.compter()') };
  }
  await ev('__v2.voir({ secours: 0 })');
  await ev('__v2.capture("peau-2-agents-300-nu")');
  out.erreurs = await erreurs();
  return out;
};
