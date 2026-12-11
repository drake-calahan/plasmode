// Lot P du J2 (§ 7.8, tâche 5 ; J2-61 a) : la corrélation de Pearson entre la biomasse de chaque cellule vivante (le corps lu par
// l'adaptateur, corps.m) et la densité d'agents de la peau sur elle (agents en vie dont la position, ramenée à la maille par
// peau.versLogique, tombe dans la cellule), sur la partie de référence (v2.html?partie=reference&graine=n), à 60, 180 et 360 s.
// **Choix** (au directeur) : l'ensemble des cellules est celui des cellules vivantes (alive > 0) ; une cellule morte ne compte pas.
//   powershell -ExecutionPolicy Bypass -File tools\banc.ps1 -Script tools\banc\correlation.mjs -Page v2.html -Requete "partie=reference&graine=1&mute&touch&dpr=2.6&toile=823x707" -Largeur 839 -Hauteur 802
//   options : &instants=60,180,360 &pose=4 (secondes de peau sur le corps tel qu'il est avant la mesure)
import { outils } from './peau-outils.mjs';
import { pearson } from './peau-mesures.mjs';
export default async (a) => {
  const { ev, pret, erreurs, resume } = outils(a);
  if (!(await pret())) return { erreurs: await erreurs() };
  const q = new URLSearchParams(await a.eval('location.search'));
  const instants = (q.get('instants') || '60,180,360').split(',').map(Number), pose = Number(q.get('pose') || 4);
  await ev('__v2.recommencer(false)');
  const out = { partie: q.get('partie'), graine: q.get('graine'), pose, instants: {} };
  for (const t of instants) {
    // la logique jusqu'à t − pose, puis logique et peau ensemble pendant pose secondes : la mesure tombe à t
    await ev(`__v2.sauter(${t - pose} - __v2.monde.tick / 10)`);
    await ev(`__v2.avancer(${pose})`);
    const r = await ev(`(() => { const M = __v2.monde, P = __v2.peau, s = __v2.sim, { A, B } = s.lireAgents(), W = M.W, H = M.H, c = P.cell;
      const d = new Uint32Array(W * H); let libres = 0;
      for (let i = 0; i < s.N; i++) { if (B[4 * i] < -0.5) { libres++; continue; } const [lx, ly] = P.versLogique(A[4 * i], A[4 * i + 1]), x = Math.floor(lx / c), y = Math.floor(ly / c); if (x >= 0 && y >= 0 && x < W && y < H) d[y * W + x]++; }
      const m = [], n = []; for (let k = 0; k < M.n; k++) { const i = M.list[k]; m.push(+M.m[i].toFixed(4)); n.push(d[i]); }
      return { tic: M.tick, cellules: M.n, agents: s.N - libres, m, n }; })()`);
    out.instants[t] = { tic: r.tic, cellules: r.cellules, agents: r.agents, r: (x => x === null ? null : +x.toFixed(4))(pearson(r.m, r.n)) };
    await ev(`__v2.capture("p-correlation-g${q.get('graine') || 1}-${t}")`);
  }
  out.etat = await resume();
  out.erreurs = await erreurs();
  return out;
};
