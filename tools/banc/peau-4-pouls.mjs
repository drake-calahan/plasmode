// Peau, étape 4 : la matière coule le long des veines dans le sens du flux, et va et vient au rythme du pouls (6 s).
//   powershell -ExecutionPolicy Bypass -File tools\banc.ps1 -Script tools\banc\peau-4-pouls.mjs -Page v2.html -Requete "mute"
// Mesure : sur un battement entier, par demi-seconde, le déplacement moyen des agents de transport le long du flux local
// (unités/s, positif vers l'aval), pour le gros des agents et pour les porteurs de grains de lumière.
// Captures : shots/peau-4-pouls-0.jpg … -3.jpg (la plus grosse veine, toutes les 1,5 s), peau-4-tirets-a.jpg et -b.jpg
// (trait de secours seul, à une seconde d'écart : les tirets ont couru vers l'aval).
import { outils } from './peau-outils.mjs';
export default async (a) => {
  const { ev, pret, erreurs, resume, aller } = outils(a);
  if (!(await pret())) return { erreurs: await erreurs() };
  const out = {};
  await ev('__v2.recommencer(true)');
  await aller(300, 6);
  out.etat = await resume();
  const r = out.reperes = await ev('__v2.reperes()');
  await ev(`__v2.vue(${r.tronc[0]}, ${r.tronc[1]}, 4)`);
  out.serie = [];
  for (let k = 0; k < 12; k++) {
    if (k % 3 === 0) await ev(`__v2.capture("peau-4-pouls-${k / 3}")`);
    const c = await ev('__v2.courant(30)');
    out.serie.push([c.phase, c.agents, c.porteurs, c.n, c.np]);
  }
  await ev('__v2.voir({ matiere: 0, secours: 1 })');
  await ev('__v2.capture("peau-4-tirets-a")');
  await ev('__v2.avancer(1)');
  await ev('__v2.capture("peau-4-tirets-b")');
  out.erreurs = await erreurs();
  return out;
};
