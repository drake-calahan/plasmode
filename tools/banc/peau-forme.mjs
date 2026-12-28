// Peau : la forme (2b). Mesure chiffrée de l'allure « circuit imprimé », avant et après la courbure de la maille à l'affichage.
//   ordinateur : powershell -ExecutionPolicy Bypass -File tools\banc.ps1 -Script tools\banc\peau-forme.mjs -Page v2.html -Requete "mute"
//   téléphone  : … -Requete "mute&touch&dpr=2.6" -Largeur 839 -Hauteur 802        (512 × 512 = 262 144 agents)
//   autre instant : &instant=300
// La logique joue la partie de référence jusqu'à t = 577 s (le corps le plus grand), la peau repart de zéro et s'installe 4 s.
// Puis, la forme courbée (courbe 1, le défaut) et la maille telle quelle (courbe 0 : ce que montrait la passe 1, 3 s après le
// changement) : directions de la piste des cordons (__v2.directions : part du gradient à moins de 7,5° d'un axe ou d'une
// diagonale de la maille ; 1/3 pour des directions quelconques), matière hors du corps et tissu sans matière (__v2.matiere).
// Enfin la forme courbée sans grains de lumière (grainEcart immense), pour voir ce qui revient aux grains dans l'allure d'un tronc.
// Captures : shots/peau-forme-<profil>-<agents>-c1.jpg, -c1-tronc.jpg, -c0.jpg, -c0-tronc.jpg, -sansgrains-tronc.jpg
import { outils } from './peau-outils.mjs';
export default async (a) => {
  const { ev, pret, erreurs, resume, aller } = outils(a);
  if (!(await pret())) return { erreurs: await erreurs() };
  await ev('__v2.recommencer(true)');
  const t = Number(new URLSearchParams(await a.eval('location.search')).get('instant') || 577);
  await aller(t, 4);
  const info = await ev('__v2.info()'), nom = `peau-forme-${info.profil}-${info.agents}`;
  const r = await ev('__v2.reperes()');
  const out = { t, etat: await resume(), tronc: r.tronc };
  for (const c of [1, 0]) {
    if (c === 0) { await ev('__v2.regler({ courbe: 0 })'); await ev('__v2.avancer(3)'); }
    out['courbe' + c] = { tic: await ev('__v2.monde.tick'), directions: await ev('__v2.directions()'), matiere: await ev('__v2.matiere()') };
    await ev('__v2.vue()'); await ev(`__v2.capture("${nom}-c${c}")`);
    await ev(`__v2.vue(${r.tronc[0]}, ${r.tronc[1]}, 4)`); await ev(`__v2.capture("${nom}-c${c}-tronc")`);
  }
  await ev('__v2.regler({ courbe: 1, grainEcart: 1e9 })'); await ev('__v2.avancer(3)');
  await ev(`__v2.capture("${nom}-sansgrains-tronc")`);
  await ev('__v2.defaut()'); await ev('__v2.vue()');
  out.erreurs = await erreurs();
  return out;
};
