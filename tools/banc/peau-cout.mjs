// Peau : le coût au pire moment (C10). La logique joue la partie de référence depuis le début jusqu'à t = 577 s (le corps le plus
// grand : environ 960 cellules) ; la peau repart de zéro et s'installe 6 s. Rien ne repart de 300 s.
//   ordinateur : powershell -ExecutionPolicy Bypass -File tools\banc.ps1 -Script tools\banc\peau-cout.mjs -Page v2.html -Requete "mute&pleine"
//   téléphone  : … -Requete "mute&touch&dpr=2.6&toile=823x707&pleine" -Largeur 839 -Hauteur 802   (la toile de la v1 sur le même écran)
//   téléphone, cran bas : … -Requete "mute&touch&f=0&dpr=2.6&toile=823x707&pleine" -Largeur 839 -Hauteur 802
//   &pleine : toutes les places sont actives (traitées à chaque pas) : le pire cas, qu'aucune partie n'atteint d'elle-même ; le
//             pilote le sait (réglage pleine) et règle ses naissances pour toutes ces places : la population reste celle de la
//             partie (compte). Sans elle, la fenêtre de la partie
// La v1 se mesure de la même façon avec tools/banc/peau-6-v1.mjs (chauffe de 2 s, 5 tours, médiane).
// Mesures : mesure = un pas de jeu et une image, carte graphique comprise, et le temps du pilote et de la logique par tic
// pendant le jeu (__v2.mesurer) ; puis 2 s de chauffe et 5 tours de __v2.mesurerPasses (agents, dépôt, diffusion, pas, lit,
// image, sans faire avancer la logique) : médiane et meilleur de chaque. peauParImage = un pas + un sixième de lit + une image :
// ce qui se compare à la v1 (un pas + une image) ; cadence de la page laissée libre pendant 4 s.
// Capture : shots/peau-cout-<profil>-<agents>[-pleine].jpg
import { outils } from './peau-outils.mjs';
export default async (a) => {
  const { ev, pret, erreurs, resume, aller } = outils(a);
  if (!(await pret())) return { erreurs: await erreurs() };
  const q = new URLSearchParams(await a.eval('location.search'));
  const nt = Number(q.get('tours') || 5);
  await ev('__v2.recommencer(true)');
  if (q.has('pleine')) await ev('__v2.pleine(true)');
  await aller(577, 6);
  const info = await ev('__v2.info()'), out = { etat: await resume(), actives: info.actives, toile: info.toile, piste: info.piste, demande: info.demande, echelle: info.echelle, pleine: q.has('pleine') };
  out.mesure = await ev('__v2.mesurer(120)');
  const t0 = Date.now();
  while (Date.now() - t0 < 2000) await ev('__v2.mesurerPasses(30)');
  const tours = [];
  for (let k = 0; k < nt; k++) tours.push(await ev('__v2.mesurerPasses(120)'));
  const med = l => { const s = [...l].sort((x, y) => x - y); return s[s.length >> 1]; };
  out.passes = {}; out.meilleur = {};
  for (const c of ['agents', 'depot', 'diffusion', 'pas', 'lit', 'parImage', 'image', 'peauParImage']) { out.passes[c] = med(tours.map(t => t[c])); out.meilleur[c] = Math.min(...tours.map(t => t[c])); }
  out.passes.places = tours[0].places; out.passes.pleine = tours[0].pleine;
  out.tours = tours.map(t => [t.pas, t.lit, t.image, t.peauParImage]);
  out.peauParImage = out.passes.peauParImage;
  out.compte = await ev('__v2.compter()');      // les agents en vie pendant la mesure (lecture de toutes les places : hors chrono)
  out.cadence = await ev('__v2.cadence(4)');
  out.apres = await resume();
  await ev(`__v2.capture("peau-cout-${info.profil}-${info.agents}${q.has('pleine') ? '-pleine' : ''}")`);
  out.erreurs = await erreurs();
  return out;
};
