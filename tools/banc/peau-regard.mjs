// Peau : regarder ce que la peau fait du corps logique à plusieurs instants de la partie de référence (joueur scripté).
//   ordinateur : powershell -ExecutionPolicy Bypass -File tools\banc.ps1 -Script tools\banc\peau-regard.mjs -Page v2.html -Requete "mute"
//   téléphone  : … -Requete "mute&touch&dpr=2.6" -Largeur 839 -Hauteur 802        (512 × 512 = 262 144 agents ; fenêtre utile 823 × 707)
//   téléphone, cran bas : … -Requete "mute&touch&f=0&dpr=2.6" -Largeur 839 -Hauteur 802      (512 × 256 = 131 072 agents)
// Pour chaque instant (60, 180, 300, 420 s et 577 s, le corps le plus grand de la partie) : la logique seule y va, la peau
// repart de zéro et s'installe 4 s, puis une capture de la boîte entière. À 300 et 577 s, deux gros plans (×4) : la plus
// grosse veine et le grain le plus entouré de veines.
// Captures : shots/peau-regard-<profil>-<agents>-<t>.jpg, -<t>-tronc.jpg, -<t>-grain.jpg
import { outils } from './peau-outils.mjs';
export default async (a) => {
  const { ev, pret, erreurs, resume, aller } = outils(a);
  if (!(await pret())) return { erreurs: await erreurs() };
  const out = { instants: {} };
  await ev('__v2.recommencer(true)');
  const info = await ev('__v2.info()');
  const nom = `peau-regard-${info.profil}-${info.agents}`;
  const q = new URLSearchParams(await a.eval('location.search'));
  const instants = (q.get('instants') || '60,180,300,420,577').split(',').map(Number);
  for (const t of instants) {
    await aller(t, 4);
    await ev('__v2.vue()');
    await ev(`__v2.capture("${nom}-${t}")`);
    const o = out.instants[t] = { ...(await resume()), phase: await ev('+__v2.peau.phase.toFixed(3)') };
    if (t === 300 || t === 577) {
      const r = await ev('__v2.reperes()');
      o.reperes = r;
      for (const [cle, p] of [['tronc', r.tronc], ['grain', r.grain]]) {
        await ev(`__v2.vue(${p[0]}, ${p[1]}, 4)`);
        await ev(`__v2.capture("${nom}-${t}-${cle}")`);
      }
      await ev('__v2.vue()');
    }
  }
  out.carte = info.carte;
  out.erreurs = await erreurs();
  return out;
};
