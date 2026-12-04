// Peau, étape 7 : comparer des jeux de réglages sur le même corps logique (t = 300 s, joueur scripté).
//   powershell -ExecutionPolicy Bypass -File tools\banc.ps1 -Script tools\banc\peau-7-reglages.mjs -Page v2.html -Requete "mute"
// Pour chaque variante : on repart du début du scénario (la logique est déterministe : même corps pour toutes), on applique
// les réglages du pilote (__v2.regler), la palette et l'éclat du trait de secours, on laisse la peau s'installer 5 s,
// puis : contraste (piste moyenne sur les troncs, les capillaires, le tissu, hors du corps), population, coût de chaque passe, et captures
// shots/peau-7-<variante>-large.jpg (la boîte), -tronc.jpg (la plus grosse veine, ×5), -cordon.jpg (un cordon de tissu, ×4).
import { outils } from './peau-outils.mjs';
// les réglages par défaut du pilote (REGLAGES_PEAU) sont rétablis avant chaque variante
// (variantes du dernier essai : le liseré de matière sur le bord du tissu, selon l'aversion du voile pour le bord ;
//  le pilote la multiplie par min(1, log2(agents / 262 144) / 3) : elle ne joue plus qu'au-delà de 262 144 agents.
//  Les chiffres du téléphone cités dans docs/v2/peau.md viennent du commit où elle s'appliquait telle quelle.)
const VARIANTES = [
  { nom: 'base' },
  { nom: 'bord03', regler: { bordVoile: 0.3 } },
  { nom: 'bord08', regler: { bordVoile: 0.8 } },
];
export default async (a) => {
  const { ev, pret, erreurs, aller } = outils(a);
  if (!(await pret())) return { erreurs: await erreurs() };
  const out = {};
  for (const v of VARIANTES) {
    await ev(`__v2.defaut()`);
    await ev(`__v2.regler(${JSON.stringify(v.regler || {})})`);
    if (v.palette) await ev(`(p => { for (const k of ['deep', 'mid', 'hot']) if (p[k]) __v2.ren[k].set(p[k]); })(${JSON.stringify(v.palette)})`);
    if (v.voir) await ev(`__v2.voir(${JSON.stringify(v.voir)})`);
    await ev('__v2.recommencer(true)');
    await aller(300, 5);
    const r = await ev('__v2.reperes()');
    const o = out[v.nom] = { contraste: await ev('__v2.contraste()'), estimes: (await ev('__v2.info()')).estimes, passes: await ev('__v2.mesurerPasses(60)') };
    await ev('__v2.vue()');
    await ev(`__v2.capture("peau-7-${v.nom}-large")`);
    await ev(`__v2.vue(${r.tronc[0]}, ${r.tronc[1]}, 5)`);
    await ev(`__v2.capture("peau-7-${v.nom}-tronc")`);
    await ev(`__v2.vue(${r.cordon[0]}, ${r.cordon[1]}, 4)`);
    await ev(`__v2.capture("peau-7-${v.nom}-cordon")`);
    o.cordon = r.cordon;
  }
  await ev('__v2.vue()');
  out.erreurs = await erreurs();
  return out;
};
