// Peau : le sens du flux dans le cadre de la suite de la planche (C8). À l'instant t (défaut 300 s), cadré comme la suite
// (le plus gros tronc, ×4), les douze arêtes de veine au plus fort débit net dont le milieu tombe dans le cadre : milieu et sens
// à l'écran (pixels, y vers le bas ; le sens est celui du débit net), débit, et l'onde du pouls (distance depuis l'amont,
// unités de monde) à leurs deux bouts. Sert à légender la suite : la crête du pouls doit descendre vers les ondes croissantes.
//   au banc du PC : powershell -ExecutionPolicy Bypass -File tools\banc.ps1 -Script tools\banc\peau-sens.mjs -Page v2.html -Requete "mute&touch&dpr=2.6&t=300" -Largeur 839 -Hauteur 802
import { outils } from './peau-outils.mjs';
export default async (a) => {
  const { ev, pret, erreurs, aller } = outils(a);
  if (!(await pret())) return { erreurs: await erreurs() };
  const q = new URLSearchParams(await a.eval('location.search'));
  const t = Number(q.get('t') || 300), zoom = Number(q.get('zoom') || 4);
  await ev('__v2.recommencer(true)');
  await aller(t, 4);
  const r = await ev('__v2.reperes()');
  await ev(`__v2.vue(${r.tronc[0]}, ${r.tronc[1]}, ${zoom})`);
  await ev('__v2.avancer(1 / 60)');
  const o = await ev(`(() => { const M = __v2.monde, P = __v2.peau, ren = __v2.ren, W = M.W, C = 8, DX = [1, 0, 1, -1], DY = [0, 1, 1, 1];
    const w = ren.w, h = ren.h, [vx, vy, z] = ren.view, ecran = (x, y) => { const [X, Y] = P.versEcran(x, y); return [(X - vx) * z + w / 2, (Y - vy) * z + h / 2]; };
    const l = [];
    for (let a = 0; a < M.n; a++) { const i = M.list[a]; for (let k = 0; k < 4; k++) { const D = M.D[4 * i + k]; if (D < P.R.Dvis) continue; const j = i + DX[k] + W * DY[k], qn = P.qNet[4 * i + k];
      const A = ecran((i % W + 0.5) * C, (Math.floor(i / W) + 0.5) * C), B = ecran((j % W + 0.5) * C, (Math.floor(j / W) + 0.5) * C), mx = (A[0] + B[0]) / 2, my = (A[1] + B[1]) / 2;
      if (mx < 0 || my < 0 || mx >= w || my >= h) continue;
      const L = Math.hypot(B[0] - A[0], B[1] - A[1]), s = Math.sign(qn);
      l.push({ milieu: [Math.round(mx), Math.round(my)], sens: [+(s * (B[0] - A[0]) / L).toFixed(2), +(s * (B[1] - A[1]) / L).toFixed(2)], debit: +Math.abs(qn).toFixed(1), D: +D.toFixed(0),
        onde: s >= 0 ? [+P.onde[i].toFixed(1), +P.onde[j].toFixed(1)] : [+P.onde[j].toFixed(1), +P.onde[i].toFixed(1)] }); } }
    l.sort((u, v) => v.debit - u.debit);
    return { toile: [w, h], vue: [vx, vy, z], aretes: l.length, fortes: l.slice(0, 12) }; })()`);
  await ev(`__v2.capture("peau-sens-${t}")`);
  return { t, reperes: r, ...o, erreurs: await erreurs() };
};
