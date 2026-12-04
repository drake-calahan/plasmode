// Peau : le coût au pire moment (2f). La logique joue la partie de référence depuis le début jusqu'à t = 577 s (le corps le plus
// grand : environ 960 cellules) ; la peau repart de zéro et s'installe 6 s, le temps que sa fenêtre de places actives rejoigne la
// population voulue. Rien ne repart de 300 s.
//   ordinateur : powershell -ExecutionPolicy Bypass -File tools\banc.ps1 -Script tools\banc\peau-cout.mjs -Page v2.html -Requete "mute"
//   téléphone  : … -Requete "mute&touch&dpr=2.6&toile=823x707" -Largeur 839 -Hauteur 802   (la toile de la v1 sur le même écran)
//   téléphone, cran bas : … -Requete "mute&touch&f=0&dpr=2.6&toile=823x707" -Largeur 839 -Hauteur 802
// La v1 se mesure de la même façon avec tools/banc/peau-6-v1.mjs (boucle serrée, lecture d'un texel pour attendre la carte).
// Mesures : un pas de peau et une image, carte graphique comprise (__v2.mesurer) ; chaque passe (__v2.mesurerPasses) ; places
// actives ; cadence de la page laissée libre pendant 4 s.
// Capture : shots/peau-cout-<profil>-<agents>.jpg
import { outils } from './peau-outils.mjs';
export default async (a) => {
  const { ev, pret, erreurs, resume, aller } = outils(a);
  if (!(await pret())) return { erreurs: await erreurs() };
  await ev('__v2.recommencer(true)');
  await aller(577, 6);
  const info = await ev('__v2.info()'), out = { etat: await resume(), actives: info.actives, toile: info.toile, piste: info.piste };
  out.mesure = await ev('__v2.mesurer(120)');
  out.passes = await ev('__v2.mesurerPasses(120)');
  out.cadence = await ev('__v2.cadence(4)');
  out.apres = await resume();
  await ev(`__v2.capture("peau-cout-${info.profil}-${info.agents}")`);
  out.erreurs = await erreurs();
  return out;
};
