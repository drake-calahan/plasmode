// Peau : le coût au pire moment (C10). La logique joue la partie de référence depuis le début jusqu'à t = 577 s (le corps le plus
// grand : environ 960 cellules) ; la peau repart de zéro et s'installe 6 s. Rien ne repart de 300 s.
//   ordinateur : powershell -ExecutionPolicy Bypass -File tools\banc.ps1 -Script tools\banc\peau-cout.mjs -Page v2.html -Requete "mute&pleine"
//   téléphone  : … -Requete "mute&touch&dpr=2.6&toile=823x707&pleine" -Largeur 839 -Hauteur 802   (la toile de la v1 sur le même écran)
//   téléphone, cran bas : … -Requete "mute&touch&f=0&dpr=2.6&toile=823x707&pleine" -Largeur 839 -Hauteur 802
//   &pleine : la fenêtre de places actives est imposée pleine (toutes les places traitées à chaque pas, quelle que soit la
//             population voulue) : le pire cas, qu'aucune partie n'atteint d'elle-même ; sans elle, la fenêtre de la partie
// La v1 se mesure de la même façon avec tools/banc/peau-6-v1.mjs (boucle serrée, lecture d'un texel pour attendre la carte).
// Mesures : un pas de peau et une image, carte graphique comprise (__v2.mesurer) ; chaque passe, et la passe du lit (une par tic)
// (__v2.mesurerPasses) ; parImage = un pas + un sixième de lit ; peauParImage = parImage + l'image (la pyramide de la piste,
// la composition, le halo) : ce qui se compare à la v1 (un pas + une image) ; cadence de la page laissée libre pendant 4 s.
// Capture : shots/peau-cout-<profil>-<agents>.jpg
import { outils } from './peau-outils.mjs';
export default async (a) => {
  const { ev, pret, erreurs, resume, aller } = outils(a);
  if (!(await pret())) return { erreurs: await erreurs() };
  const q = new URLSearchParams(await a.eval('location.search'));
  await ev('__v2.recommencer(true)');
  if (q.has('pleine')) await ev('__v2.pleine(true)');
  await aller(577, 6);
  const info = await ev('__v2.info()'), out = { etat: await resume(), actives: info.actives, toile: info.toile, piste: info.piste, demande: info.demande, echelle: info.echelle, pleine: q.has('pleine') };
  out.mesure = await ev('__v2.mesurer(120)');
  out.passes = await ev('__v2.mesurerPasses(120)');
  out.peauParImage = +(out.passes.parImage + out.mesure.msImage).toFixed(3);
  out.cadence = await ev('__v2.cadence(4)');
  out.apres = await resume();
  await ev(`__v2.capture("peau-cout-${info.profil}-${info.agents}${q.has('pleine') ? '-pleine' : ''}")`);
  out.erreurs = await erreurs();
  return out;
};
