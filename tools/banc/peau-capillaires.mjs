// C5 de près : les capillaires « isolés » de __v2.hierarchie(true) (D de 1,5 à 4 fois Dvis, aucune veine 1,5 fois plus forte à
// moins de deux cellules de leurs bouts, à plus de deux cellules du bord des grains) et les six plus grosses veines, à un instant
// et une phase du pouls. Pour chacune : D, cellule, âge de ses deux cellules (tics depuis leur naissance), biomasse affichée, et
// le profil de luminance en travers (33 points de −16 à 16 unités, comme hierarchie) sur l'image affichée et sur la matière
// seule, avec fond, pic et largeur vue (points à mi-hauteur au-dessus du fond). Un gros plan ×6 sur chaque capillaire (cinq au
// plus) : shots/peau-capillaires-<t>-<phase × 100>-<k>.jpg.
//   node tools/conteneur.mjs tools/banc/peau-capillaires.mjs --page v2.html --requete "mute&touch&dpr=2.6&t=300&phase=0" --largeur 839 --hauteur 802
import { outils } from './peau-outils.mjs';
export default async (a) => {
  const { ev, pret, erreurs, resume, aller } = outils(a);
  if (!(await pret())) return { erreurs: await erreurs() };
  const q = new URLSearchParams(await a.eval('location.search'));
  const t = Number(q.get('t') || 300), ph = Number(q.get('phase') || 0);
  await ev('__v2.recommencer(true)');
  await aller(t, 4);
  await ev('__v2.vue()');
  const n = await ev(`Math.round((((${ph} - __v2.peau.phase) % 1 + 1) % 1) * 360)`);
  if (n > 0) await ev(`__v2.avancer(${n} / 60)`);
  const r = await ev(`(() => {
    const M = __v2.monde, peau = __v2.peau, GR = __v2.scenario.grains, W = M.W, C = 8, DXk = [1, 0, 1, -1], DYk = [0, 1, 1, 1], Dv = peau.R.Dvis;
    const ar = [];
    for (let a = 0; a < M.n; a++) { const i = M.list[a]; for (let k = 0; k < 4; k++) if (M.D[4 * i + k] >= Dv && Math.floor(peau.aretes[4 * i + k]) > 0) ar.push([M.D[4 * i + k], i, k]); }
    ar.sort((u, v) => v[0] - u[0]);
    // le même filtre que hierarchie(true)
    const seul = ([D, i, k]) => { const j = i + DXk[k] + W * DYk[k], A = 255 * peau.amplitude((peau.force(D) - 1) / 254);
      for (const c of [i, j]) { const cx = c % W, cy = Math.floor(c / W); if (GR.some(([gx, gy, gr]) => Math.hypot(cx - gx, cy - gy) <= gr + 2)) return false;
        for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const x = cx + dx, y = cy + dy; if (x < 0 || y < 0 || x >= W || y >= M.H) continue; if (peau.dentelle[4 * (y * W + x) + 1] > 1.5 * A) return false; } }
      return true; };
    const fines = ar.filter(e => e[0] >= 1.5 * Dv && e[0] <= 4 * Dv && seul(e)), cap = [];
    for (let k = 0; k < Math.min(24, fines.length); k++) cap.push(fines[Math.floor(k * fines.length / Math.min(24, fines.length))]);
    const geo = ([D, i, k]) => { const ax = (i % W + 0.5) * C, ay = (Math.floor(i / W) + 0.5) * C, j = i + DXk[k] + W * DYk[k];
      const [rax, ray] = peau.versEcran(ax, ay), [rbx, rby] = peau.versEcran(ax + DXk[k] * C, ay + DYk[k] * C), l = Math.hypot(rbx - rax, rby - ray) || 1;
      return { D: +D.toFixed(1), cellule: [i % W, Math.floor(i / W)], k, age: [M.tick - peau.ne[i], M.tick - peau.ne[j]], biomasse: [+peau.mAff[i].toFixed(2), +peau.mAff[j].toFixed(2)],
        g: [(rax + rbx) / 2, (ray + rby) / 2, -(rby - ray) / l, (rbx - rax) / l] }; };
    return { capillaires: cap.map(geo), troncs: ar.slice(0, 6).map(geo) };
  })()`);
  const L = r.capillaires.map(c => c.g).concat(r.troncs.map(c => c.g));
  const pv = await ev(`__v2.profils(${JSON.stringify(L)}, false)`), ps = await ev(`__v2.profils(${JSON.stringify(L)}, true)`);
  const largeur = p => { const fond = Math.min((p[0] + p[1]) / 2, (p[p.length - 1] + p[p.length - 2]) / 2), pic = Math.max(...p); let n = 0; for (const v of p) if (v - fond >= (pic - fond) / 2) n++; return { fond: +fond.toFixed(3), pic: +pic.toFixed(3), largeurVue: n }; };
  const nc = r.capillaires.length;
  [...r.capillaires, ...r.troncs].forEach((c, k) => { c.vu = { ...largeur(pv[k]), profil: pv[k] }; c.seule = { ...largeur(ps[k]), profil: ps[k] }; });
  const captures = [];
  for (let k = 0; k < Math.min(5, nc); k++) { const [x, y] = r.capillaires[k].g; await ev(`__v2.vue(${x}, ${y}, 6)`); captures.push(await ev(`__v2.capture("peau-capillaires-${t}-${Math.round(ph * 100)}-${k}")`)); }
  await ev('__v2.vue()');
  for (const c of [...r.capillaires, ...r.troncs]) delete c.g;
  return { etat: await resume(), phase: await ev('+__v2.peau.phase.toFixed(3)'), ...r, captures, erreurs: await erreurs() };
};
