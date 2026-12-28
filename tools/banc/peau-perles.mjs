// Peau : le chapelet. Sur un tronc, la matière se tasse-t-elle aux sommets (une perle par cellule) ? Et qu'est-ce qui l'y tasse ?
//   téléphone : powershell -ExecutionPolicy Bypass -File tools\banc.ps1 -Script tools\banc\peau-perles.mjs -Page v2.html -Requete "mute&touch&dpr=2.6" -Largeur 839 -Hauteur 802
// À t = 577 s, la peau installée 4 s : __v2.perles (piste aux sommets / piste au milieu des arêtes, sur les 24 plus grosses veines),
// puis la même chose 3 s après chaque essai de réglage (&essais=JSON, une liste d'objets de réglages ; par défaut ceux ci-dessous).
// Captures : shots/peau-perles-<profil>-<agents>-<n>.jpg (gros plan ×4 sur la plus grosse veine, n = numéro de l'essai)
import { outils } from './peau-outils.mjs';
export default async (a) => {
  const { ev, pret, erreurs, resume, aller } = outils(a);
  if (!(await pret())) return { erreurs: await erreurs() };
  const q = new URLSearchParams(await a.eval('location.search'));
  const essais = q.get('essais') ? JSON.parse(q.get('essais')) : [{}, { remplirPoids: 0 }, { lent: 14 }, { remplirPoids: 0, lent: 14 }];
  await ev('__v2.recommencer(true)');
  await aller(577, 4);
  const info = await ev('__v2.info()'), nom = `peau-perles-${info.profil}-${info.agents}`, r = await ev('__v2.reperes()');
  const out = { etat: await resume(), essais: [] };
  await ev(`__v2.vue(${r.tronc[0]}, ${r.tronc[1]}, 4)`);
  for (const [n, e] of essais.entries()) {
    await ev('__v2.defaut()'); await ev(`__v2.regler(${JSON.stringify(e)})`);
    if (n > 0) await ev('__v2.avancer(3)');
    out.essais.push({ reglages: e, perles: await ev('__v2.perles()') });
    await ev(`__v2.capture("${nom}-${n}")`);
  }
  await ev('__v2.defaut()'); await ev('__v2.vue()');
  out.erreurs = await erreurs();
  return out;
};
