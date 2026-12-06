// Peau : la planche de comparaison, la même pour toutes les pistes de rendu (mêmes instants, mêmes phases, mêmes cadrages).
//   sans carte graphique : node tools/conteneur.mjs tools/banc/peau-planche.mjs --page v2.html --requete "mute&touch&dpr=2.6" --largeur 839 --hauteur 802
//   ordinateur           : node tools/conteneur.mjs tools/banc/peau-planche.mjs --page v2.html --requete "mute" --largeur 1280 --hauteur 720
//   au banc du PC        : powershell -ExecutionPolicy Bypass -File tools\banc.ps1 -Script tools\banc\peau-planche.mjs -Page v2.html -Requete "mute&touch&dpr=2.6" -Largeur 839 -Hauteur 802
// Partie de référence (joueur scripté). Pour chaque instant (60, 180, 300, 420 et 577 s) : la logique seule y va, la peau
// repart de zéro et s'installe 4 s, puis la boîte entière à la phase 0,25 du pouls (le plus fort de la systole). À 300 et
// 577 s, en plus : la boîte au creux du pouls (phase 0,8), et quatre gros plans (×4) à la phase 0,25 : la plus grosse veine
// (tronc), le grain le plus entouré de veines (grain), la poussée la plus vive (front) et le cordon de tissu le plus long sans
// veine (cordon). À 300 s enfin, huit gros plans du tronc à un huitième de battement d'écart (suite-0 à suite-7), pour juger
// à l'œil le sens du flux et le pouls.
// La page doit garder les crochets de banc de src/v2/demo.js : __v2.recommencer, sauter, avancer, vue, capture, reperes,
// info, et __v2.peau.phase (de 0 à 1 sur un battement de 360 pas de peau).
// Captures : shots/planche-<profil>-<agents>-<t>.jpg, -<t>-creux, -<t>-tronc, -<t>-grain, -<t>-front, -<t>-cordon, -300-suite-<k>
import { outils } from './peau-outils.mjs';
export default async (a) => {
  const { ev, pret, erreurs, resume, aller } = outils(a);
  if (!(await pret())) return { erreurs: await erreurs() };
  await ev('__v2.recommencer(true)');
  const info = await ev('__v2.info()');
  const nom = `planche-${info.profil}-${info.agents}`;
  // amène le pouls à la phase voulue (en avançant, jamais en reculant)
  const phase = async ph => { const n = await ev(`Math.round((((${ph} - __v2.peau.phase) % 1 + 1) % 1) * 360)`); if (n > 0) await ev(`__v2.avancer(${n} / 60)`); };
  const out = { profil: info.profil, agents: info.agents, toile: info.toile, carte: info.carte, instants: {} };
  // &instants=300,577 : une partie seulement des instants (au banc du PC, chaque essai dure moins de 90 s)
  const instants = (new URLSearchParams(await a.eval('location.search')).get('instants') || '60,180,300,420,577').split(',').map(Number);
  for (const t of instants) {
    await aller(t, 4);
    await phase(0.25);
    await ev('__v2.vue()');
    await ev(`__v2.capture("${nom}-${t}")`);
    const o = out.instants[t] = { ...(await resume()), phase: await ev('+__v2.peau.phase.toFixed(3)') };
    if (t !== 300 && t !== 577) continue;
    const r = await ev('__v2.reperes()');
    o.reperes = r;
    for (const cle of ['tronc', 'grain', 'front', 'cordon']) {
      const p = r && r[cle];
      if (!p) { o[cle] = 'absent'; continue; }
      await ev(`__v2.vue(${p[0]}, ${p[1]}, 4)`);
      await ev(`__v2.capture("${nom}-${t}-${cle}")`);
    }
    if (t === 300 && r && r.tronc) {
      await ev(`__v2.vue(${r.tronc[0]}, ${r.tronc[1]}, 4)`);
      for (let k = 0; k < 8; k++) {
        await phase(k / 8);
        await ev(`__v2.capture("${nom}-300-suite-${k}")`);
      }
    }
    await ev('__v2.vue()');
    await phase(0.8);
    await ev(`__v2.capture("${nom}-${t}-creux")`);
  }
  out.erreurs = await erreurs();
  return out;
};
