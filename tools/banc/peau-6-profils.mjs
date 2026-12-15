// Peau, étape 6 : cadence et coût par profil de qualité.
//   ordinateur : powershell -ExecutionPolicy Bypass -File tools\banc.ps1 -Script tools\banc\peau-6-profils.mjs -Page v2.html -Requete "mute"
//   téléphone  : … -Page v2.html -Requete "mute&touch&dpr=2.6" -Largeur 839 -Hauteur 802      (512 × 512 agents, finesse 0,75 ; fenêtre utile 823 × 707)
//   téléphone, cran bas : … -Requete "mute&touch&f=0&dpr=2.6" -Largeur 839 -Hauteur 802       (512 × 256 agents, finesse 0,5)
// Mesures : coût d'un pas de peau et d'une image, carte graphique comprise (lecture d'un texel pour attendre la fin) ;
// 5 s de jeu d'affilée ; cadence réelle de la page laissée libre.
// Captures : shots/peau-6-<profil>-<agents>.jpg (la toile), peau-6-<profil>-<agents>-page.jpg (la page entière, avec ses boutons).
import { outils } from './peau-outils.mjs';
export default async (a) => {
  const { ev, pret, erreurs, aller } = outils(a);
  if (!(await pret())) return { erreurs: await erreurs() };
  const out = {};
  await ev('__v2.recommencer(true)');
  await aller(300, 6);
  const info = out.info = await ev('__v2.info()');
  const nom = `peau-6-${info.profil}-${info.agents}`;
  out.fenetre = await ev('[innerWidth, innerHeight, devicePixelRatio]');
  const t0 = Date.now();
  await ev('__v2.avancer(5)'); await ev('__v2.sonder(4, 4, 1)');
  out.ms_pour_5s_de_jeu = Date.now() - t0;
  out.mesure = await ev('__v2.mesurer(120)');
  out.passes = await ev('__v2.mesurerPasses(120)');
  out.ou = await ev('__v2.compter()');
  out.contraste = await ev('__v2.contraste()');
  out.cadence = await ev('__v2.cadence(4)');
  await ev(`__v2.capture("${nom}")`);
  await ev('__v2.libre(true)');
  await a.sleep(400);
  await a.shot(nom + '-page');
  out.erreurs = await erreurs();
  return out;
};
