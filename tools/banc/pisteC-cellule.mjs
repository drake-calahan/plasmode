// Piste C : regarder une cellule de près (diagnostic). Valeurs du pilote pour la cellule et ses voisines, et deux gros plans
// (image complète et matière seule) centrés sur elle.
//   node tools/conteneur.mjs tools/banc/pisteC-cellule.mjs --page v2.html --requete "mute&touch&dpr=2.6&t=300&x=47&y=73&zoom=6" --largeur 839 --hauteur 802
import { outils } from './peau-outils.mjs';
export default async (a) => {
  const { ev, pret, erreurs, aller } = outils(a);
  if (!(await pret())) return { erreurs: await erreurs() };
  const q = new URLSearchParams(await a.eval('location.search'));
  const t = Number(q.get('t') || 300), x = Number(q.get('x')), y = Number(q.get('y')), zoom = Number(q.get('zoom') || 6), ph = Number(q.get('phase') || 0.25);
  await ev('__v2.recommencer(true)');
  await aller(t, 4);
  const n = await ev(`Math.round((((${ph} - __v2.peau.phase) % 1 + 1) % 1) * 360)`); if (n > 0) await ev(`__v2.avancer(${n} / 60)`);
  const val = await ev(`(() => { const M = __v2.monde, P = __v2.peau, W = M.W, r = {};
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const i = (${y} + dy) * W + ${x} + dx;
      r[(${x} + dx) + ',' + (${y} + dy)] = { vivante: M.alive[i], m: +M.m[i].toFixed(3), D: Array.from(M.D.subarray(4 * i, 4 * i + 4), v => +v.toFixed(2)),
        aretes: Array.from(P.aretes.subarray(4 * i, 4 * i + 4), v => +v.toFixed(2)), corps: Array.from(P.corps.subarray(4 * i, 4 * i + 4)),
        dentelle: Array.from(P.dentelle.subarray(4 * i, 4 * i + 4)), orient: Array.from(P.orient.subarray(4 * i, 4 * i + 4)) }; }
    return r; })()`);
  const [X, Y] = await ev(`__v2.reel((${x} + 0.5) * 8, (${y} + 0.5) * 8)`);
  await ev(`__v2.vue(${X}, ${Y}, ${zoom})`);
  await ev(`__v2.capture("pisteC-cellule-${t}-${x}-${y}")`);
  await ev('__v2.seule(true)'); await ev(`__v2.capture("pisteC-cellule-${t}-${x}-${y}-seule")`); await ev('__v2.seule(false)');
  await ev('__v2.vue()');
  return { t, x, y, val, erreurs: await erreurs() };
};
