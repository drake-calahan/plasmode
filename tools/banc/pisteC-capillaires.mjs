// Piste C : les capillaires de la mesure de hiérarchie, en détail (diagnostic) : position, D, profil vu, et gros plans.
//   node tools/conteneur.mjs tools/banc/pisteC-capillaires.mjs --page v2.html --requete "mute&touch&dpr=2.6&t=300" --largeur 839 --hauteur 802
import { outils } from './peau-outils.mjs';
export default async (a) => {
  const { ev, pret, erreurs, aller } = outils(a);
  if (!(await pret())) return { erreurs: await erreurs() };
  const q = new URLSearchParams(await a.eval('location.search'));
  const t = Number(q.get('t') || 300), ph = Number(q.get('phase') || 0.25), zoom = Number(q.get('zoom') || 4);
  await ev('__v2.recommencer(true)');
  await aller(t, 4);
  const n = await ev(`Math.round((((${ph} - __v2.peau.phase) % 1 + 1) % 1) * 360)`); if (n > 0) await ev(`__v2.avancer(${n} / 60)`);
  const hi = await ev(`__v2.hierarchie(${q.has('isoles')})`);
  const liste = await ev(`(() => { const M = __v2.monde, P = __v2.peau, W = M.W, Dv = P.R.Dvis, ar = [];
    for (let a = 0; a < M.n; a++) { const i = M.list[a]; for (let k = 0; k < 4; k++) if (M.D[4 * i + k] >= Dv && Math.floor(P.aretes[4 * i + k]) > 0) ar.push([M.D[4 * i + k], i, k]); }
    ar.sort((u, v) => v[0] - u[0]);
    const DX = [1, 0, 1, -1], DY = [0, 1, 1, 1];
    const GR = __v2.scenario.grains;
    const seul = ([D, i, k]) => { if (!${q.has('isoles')}) return true; const j = i + DX[k] + W * DY[k], A = 255 * P.amplitude((P.force(D) - 1) / 254);
      for (const c of [i, j]) { const cx = c % W, cy = Math.floor(c / W); if (GR.some(([gx, gy, gr]) => Math.hypot(cx - gx, cy - gy) <= gr + 2)) return false; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const x = cx + dx, y = cy + dy; if (x < 0 || y < 0 || x >= W || y >= M.H) continue; if (P.dentelle[4 * (y * W + x) + 1] > 1.5 * A) return false; } }
      return true; };
    const fines = ar.filter(e => e[0] >= 1.5 * Dv && e[0] <= 4 * Dv && seul(e)), cap = [];
    for (let k = 0; k < Math.min(24, fines.length); k++) cap.push(fines[Math.floor(k * fines.length / Math.min(24, fines.length))]);
    return cap.map(([D, i, k]) => ({ D: +D.toFixed(1), x: i % W, y: Math.floor(i / W), k, ecran: __v2.reel((i % W + 0.5 + DX[k] / 2) * 8, (Math.floor(i / W) + 0.5 + DY[k] / 2) * 8), amp: P.dentelle[4 * i + 1], tissu: P.dentelle[4 * i + 3] })); })()`);
  const DXk = [1, 0, 1, -1], DYk = [0, 1, 1, 1];
  const geo = await ev(`(${JSON.stringify(liste.map(e => [e.x, e.y, e.k]))}).map(([x, y, k]) => { const DX = [1, 0, 1, -1], DY = [0, 1, 1, 1]; const A = __v2.reel((x + 0.5) * 8, (y + 0.5) * 8), B = __v2.reel((x + 0.5 + DX[k]) * 8, (y + 0.5 + DY[k]) * 8), l = Math.hypot(B[0] - A[0], B[1] - A[1]); return [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2, -(B[1] - A[1]) / l, (B[0] - A[0]) / l]; })`);
  const pn = await ev(`__v2.profils(${JSON.stringify(geo)}, false)`), ps = await ev(`__v2.profils(${JSON.stringify(geo)}, true)`);
  liste.forEach((e, k) => { e.profil = pn[k]; e.profilSeule = ps[k]; });
  for (let k = 0; k < Math.min(4, liste.length); k++) { const e = liste[k * Math.floor(liste.length / 4)].ecran; await ev(`__v2.vue(${e[0]}, ${e[1]}, ${zoom})`); await ev(`__v2.capture("pisteC-cap-${t}-${k}")`); }
  await ev('__v2.vue()');
  return { t, rapportVue: hi.rapportVue, tronc: hi.tronc, capillaire: hi.capillaire, liste, erreurs: await erreurs() };
};
