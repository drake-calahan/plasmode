// Peau : le sens du flux se voit-il ? (C8) Huit gros plans rapprochés dans le temps, pour suivre à l'œil les crêtes du pouls.
// La suite de la planche prend ses huit images à un huitième de battement (0,75 s) d'écart : la crête du pouls, qui descend le
// flux à 22 unités/s et revient toutes les 40 unités, avance alors de 0,41 longueur d'onde d'une image à la suivante, et l'œil ne
// peut pas dire si elle avance de 0,41 ou recule de 0,59. Ici les images sont à 0,1 s (6 pas de peau) pendant la systole.
// Cadre : la plus grosse veine (comme la suite de la planche) ou &x=&y= (monde affiché). Rend aussi, pour le cadre, les douze
// arêtes de veine au plus fort débit net (milieu et sens à l'écran, onde du pouls aux deux bouts : elle croît vers l'aval).
//   au banc du PC : powershell -ExecutionPolicy Bypass -File tools\banc.ps1 -Script tools\banc\peau-suite.mjs -Page v2.html -Requete "mute&touch&dpr=2.6&t=300" -Largeur 839 -Hauteur 802
//   options : t (s, défaut 300), zoom (défaut 4), phase (de la première image, défaut 0,12), pas (pas de peau entre deux images,
//   défaut 6), n (défaut 8), x, y, nom (défaut peau-suite)
// Captures : shots/<nom>-<t>-<k>.jpg
import { outils } from './peau-outils.mjs';
export default async (a) => {
  const { ev, pret, erreurs, aller } = outils(a);
  if (!(await pret())) return { erreurs: await erreurs() };
  const q = new URLSearchParams(await a.eval('location.search'));
  const t = Number(q.get('t') || 300), zoom = Number(q.get('zoom') || 4), ph = Number(q.get('phase') || 0.12), pas = Number(q.get('pas') || 6), n = Number(q.get('n') || 8), nom = q.get('nom') || 'peau-suite';
  await ev('__v2.recommencer(true)');
  await aller(t, 4);
  const r = await ev('__v2.reperes()');
  const cx = q.has('x') ? Number(q.get('x')) : r.tronc[0], cy = q.has('y') ? Number(q.get('y')) : r.tronc[1];
  const k0 = await ev(`Math.round((((${ph} - __v2.peau.phase) % 1 + 1) % 1) * 360)`); if (k0 > 0) await ev(`__v2.avancer(${k0} / 60)`);
  await ev(`__v2.vue(${cx}, ${cy}, ${zoom})`);
  const sens = await ev(`(() => { const M = __v2.monde, P = __v2.peau, ren = __v2.ren, W = M.W, C = 8, DX = [1, 0, 1, -1], DY = [0, 1, 1, 1];
    const w = ren.w, h = ren.h, [vx, vy, z] = ren.view, ecran = (x, y) => { const [X, Y] = P.versEcran(x, y); return [(X - vx) * z + w / 2, (Y - vy) * z + h / 2]; };
    const l = [];
    for (let a = 0; a < M.n; a++) { const i = M.list[a]; for (let k = 0; k < 4; k++) { const D = M.D[4 * i + k]; if (D < P.R.Dvis) continue; const j = i + DX[k] + W * DY[k], qn = P.qNet[4 * i + k];
      const A = ecran((i % W + 0.5) * C, (Math.floor(i / W) + 0.5) * C), B = ecran((j % W + 0.5) * C, (Math.floor(j / W) + 0.5) * C), mx = (A[0] + B[0]) / 2, my = (A[1] + B[1]) / 2;
      if (mx < 0 || my < 0 || mx >= w || my >= h) continue;
      const L = Math.hypot(B[0] - A[0], B[1] - A[1]), s = Math.sign(qn);
      l.push({ milieu: [Math.round(mx), Math.round(my)], sens: [+(s * (B[0] - A[0]) / L).toFixed(2), +(s * (B[1] - A[1]) / L).toFixed(2)], debit: +Math.abs(qn).toFixed(1), D: +D.toFixed(0),
        onde: s >= 0 ? [+P.onde[i].toFixed(1), +P.onde[j].toFixed(1)] : [+P.onde[j].toFixed(1), +P.onde[i].toFixed(1)] }); } }
    l.sort((u, v) => v.debit - u.debit);
    return { vue: [vx, vy, z], fortes: l.slice(0, 12) }; })()`);
  const images = [];
  for (let k = 0; k < n; k++) {
    if (k > 0) await ev(`__v2.avancer(${pas} / 60)`);
    images.push({ k, phase: await ev('+__v2.peau.phase.toFixed(3)'), tic: await ev('__v2.monde.tick') });
    await ev(`__v2.capture("${nom}-${t}-${k}")`);
  }
  await ev('__v2.vue()');
  return { t, centre: [cx, cy], zoom, pas, dt: +(pas / 60).toFixed(3), images, ...sens, erreurs: await erreurs() };
};
