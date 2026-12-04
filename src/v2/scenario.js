// Scénario d'essai du corps logique : celui du prototype de base (prototype/base/essai2.mjs), porté tel quel.
// Une boîte ronde de 42 cellules de rayon dans une maille de 120 × 90, neuf grains, une goutte posée au centre,
// une intention de croissance (distance géodésique à une cible) et un joueur scripté qui vise le grain non touché le plus proche.
// Mêmes règles que la logique : + − × ÷ seulement, aucun hasard du moteur, aucune horloge.
import { Monde, NX, NY } from './reseau.js';

export const NEUF_GRAINS = {
  W: 120, H: 90, graine: 7,
  centre: [60, 45], rayon: 42,
  // réglages du lancement de référence du prototype : P="width0=0.5,width1=2,ext=0.3,gCost=0.6", mu = 1.25
  P: { mu: 1.25, width0: 0.5, width1: 2, ext: 0.3, gCost: 0.6 },
  // [x, y, rayon, quantité par cellule]
  grains: [[60, 45, 2, 60], [38, 30, 3, 60], [84, 28, 3, 60], [88, 62, 3, 60], [40, 66, 3, 60], [60, 14, 2, 50], [26, 48, 2, 50], [62, 78, 2, 50], [96, 44, 2, 50]],
  pression: 1.5,
};

export function creerScenario(def = NEUF_GRAINS, reglages = {}) {
  const { W, H, grains } = def, [cx, cy] = def.centre, R = def.rayon;
  const M = new Monde(W, H, def.graine, { ...def.P, ...reglages });
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if ((x - cx) * (x - cx) + (y - cy) * (y - cy) > R * R) M.wall[y * W + x] = 1;
  for (const [gx, gy, gr, q] of grains) for (let y = -gr; y <= gr; y++) for (let x = -gr; x <= gr; x++) if (x * x + y * y <= gr * gr) { const i = (gy + y) * W + gx + x; M.food[i] = q; M.foodP[i] = def.pression; }
  for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) if (x * x + y * y <= 4) { const i = (cy + y) * W + cx + x; M.add(i, 1); M.phi[i] = 1.2; }

  // intention : distance géodésique (chanfrein 5-7) depuis une cible ; pref = max(0, portée − distance)
  const dist = new Int32Array(M.N), file = new Int32Array(M.N * 4);
  function intention(tx, ty, portee = 60) {
    dist.fill(1 << 28); let h = 0, t = 0; const s = ty * W + tx; dist[s] = 0; file[t++] = s;
    while (h < t) { const i = file[h++], x = i % W, y = (i / W) | 0; for (let k = 0; k < 8; k++) { const X = x + NX[k], Y = y + NY[k]; if (X < 0 || X >= W || Y < 0 || Y >= H) continue; const j = Y * W + X; if (M.wall[j]) continue; const nd = dist[i] + (k < 4 ? 5 : 7); if (nd < dist[j]) { dist[j] = nd; if (t < file.length) file[t++] = j; } } }
    for (let i = 0; i < M.N; i++) M.pref[i] = Math.max(0, portee - dist[i] / 5);
  }

  const sc = {
    def, monde: M, grains,
    cible: -1,          // grain visé par le joueur scripté (-1 : aucun)
    visee: null,        // cible posée à la main : [x, y] en cellules, ou null
    scripte: false,     // le joueur scripté tient-il la barre ?
    touche(g) { return M.alive[grains[g][1] * W + grains[g][0]] === 1; },
    // ce qu'il reste d'un grain, de 0 à 1
    reste(g) { const [gx, gy, gr, q] = grains[g]; let s = 0, n = 0; for (let y = -gr; y <= gr; y++) for (let x = -gr; x <= gr; x++) if (x * x + y * y <= gr * gr) { s += M.food[(gy + y) * W + gx + x]; n++; } return s / (n * q); },
    // le joueur scripté du prototype : vise le grain non touché le plus proche du corps
    choisir() {
      let best = -1, bd = 1e9;
      for (let g = 0; g < grains.length; g++) { if (sc.touche(g) || M.food[grains[g][1] * W + grains[g][0]] <= 0) continue; let d = 1e9; for (let a = 0; a < M.n; a++) { const i = M.list[a], dx = i % W - grains[g][0], dy = ((i / W) | 0) - grains[g][1]; const dd = dx * dx + dy * dy; if (dd < d) d = dd; } if (d < bd) { bd = d; best = g; } }
      sc.cible = best; if (best >= 0) intention(grains[best][0], grains[best][1]); else M.pref.fill(0);
    },
    // une cible posée par le joueur (un clic) : la cellule visée, ramenée dans la boîte
    viser(x, y) {
      x = Math.round(x); y = Math.round(y);
      const dx = x - cx, dy = y - cy, d2 = dx * dx + dy * dy, lim = (R - 1) * (R - 1);
      if (d2 > lim) { const k = Math.sqrt(lim / d2); x = cx + Math.trunc(dx * k); y = cy + Math.trunc(dy * k); }
      sc.visee = [x, y]; sc.cible = -1; intention(x, y);
    },
    relacher() { sc.visee = null; sc.cible = -1; M.pref.fill(0); },
    // un tic de logique ; l'ordre est celui du prototype : le joueur scripté regarde tous les 20 tics, puis le monde avance
    tic() {
      const k = M.tick + 1;
      if (sc.scripte && !sc.visee && k % 20 === 1 && (sc.cible < 0 || sc.touche(sc.cible))) sc.choisir();
      M.step();
    },
    // couper : toutes les cellules vivantes à moins de r cellules de (x, y) meurent (le geste « rétracter » du joueur, ici pour l'essai)
    couper(x, y, r) {
      let n = 0;
      for (let Y = Math.max(0, Math.floor(y - r)); Y <= Math.min(H - 1, Math.ceil(y + r)); Y++) for (let X = Math.max(0, Math.floor(x - r)); X <= Math.min(W - 1, Math.ceil(x + r)); X++) {
        const i = Y * W + X; if (M.alive[i] && (X - x) * (X - x) + (Y - y) * (Y - y) <= r * r) { M.remove(i); n++; }
      }
      return n;
    },
  };
  return sc;
}
