// Scénario d'essai du corps logique : la partie de référence du prototype « morphologie » (prototype/morphologie/scenes.mjs
// et partie.mjs du 04/12/2026), portée telle quelle : une boîte ronde de 42 cellules de rayon dans une maille de 120 × 90,
// neuf grains avec leur odeur, un corps semé au centre (disque de rayon 2, réserve pleine, cœur au centre), et un joueur
// scripté qui vise le grain non touché le plus proche (intention : distance géodésique à la cible).
// Mêmes règles que la logique : + − × ÷ et Math.sqrt seulement, aucun hasard du moteur, aucune horloge.
import { Monde, VX, VY } from './reseau.js';

export const NEUF_GRAINS = {
  W: 120, H: 90, graine: 7,
  centre: [60, 45], rayon: 42,
  P: {},                       // réglages du modèle : ceux du prototype (DEFAUTS de reseau.js)
  // [x, y, rayon, quantité par cellule]
  grains: [[60, 45, 2, 60], [38, 30, 3, 60], [84, 28, 3, 60], [88, 62, 3, 60], [40, 66, 3, 60], [60, 14, 2, 50], [26, 48, 2, 50], [62, 78, 2, 50], [96, 44, 2, 50]],
  satiete: 1.5,                // niveau de satiété de la réserve qui absorbe un grain
  odorat: 6,                   // l'odeur d'un grain porte à tant de cellules de son bord
  semis: 2,                    // rayon du corps semé au centre
  portee: 60,                  // portée de l'intention (cellules)
};

export function creerScenario(def = NEUF_GRAINS, reglages = {}) {
  const { W, H, grains } = def, [cx, cy] = def.centre, R = def.rayon;
  const M = new Monde(W, H, def.graine, { ...def.P, ...reglages });
  // boîte ronde (murs hors du disque)
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if ((x - cx) * (x - cx) + (y - cy) * (y - cy) > R * R) M.wall[y * W + x] = 1;
  // grains : disque de nourriture et odeur qui porte à « odorat » cellules du bord
  for (const [gx, gy, gr, q] of grains) {
    const p = def.satiete, odorat = def.odorat, Ro = gr + odorat;
    for (let y = -Ro; y <= Ro; y++) for (let x = -Ro; x <= Ro; x++) {
      const X = gx + x, Y = gy + y; if (X < 1 || Y < 1 || X >= W - 1 || Y >= H - 1) continue;
      const i = Y * W + X, d2 = x * x + y * y;
      if (d2 <= gr * gr) { if (!M.wall[i]) { M.food[i] = q; M.foodP[i] = p; } }
      if (odorat > 0) { const o = 1 - (Math.sqrt(d2) - gr) / odorat; if (o > M.odeur[i]) M.odeur[i] = Math.min(1, o); }
    }
  }
  // corps semé : disque nourri (phi 1,2), biomasse 1, réserve pleine ; le cœur au centre
  { const r = def.semis; for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r) { const i = (cy + y) * W + cx + x; if (M.add(i, 1)) { M.phi[i] = 1.2; M.res[i] = M.P.capR; } }
    M.coeur = cy * W + cx; M.aInit = M.stocks().total; }

  // intention : distance géodésique (chanfrein 5-7) depuis une cible ; pref = max(0, portée − distance)
  const dist = new Int32Array(M.N), file = new Int32Array(M.N * 4);
  function intention(tx, ty) {
    dist.fill(1 << 28); let h = 0, t = 0; const s = ty * W + tx; dist[s] = 0; file[t++] = s;
    while (h < t) { const i = file[h++]; for (let k = 0; k < 8; k++) { const j = i + VX[k] + W * VY[k]; if (M.wall[j]) continue; const nd = dist[i] + (k < 4 ? 5 : 7); if (nd < dist[j]) { dist[j] = nd; if (t < file.length) file[t++] = j; } } }
    for (let i = 0; i < M.N; i++) M.pref[i] = Math.max(0, def.portee - dist[i] / 5);
  }
  // quantité de nourriture qui reste sur un grain
  const somme = g => { const [gx, gy, gr] = grains[g]; let s = 0; for (let y = -gr; y <= gr; y++) for (let x = -gr; x <= gr; x++) s += M.food[(gy + y) * W + gx + x]; return s; };
  const initial = grains.map((_, g) => somme(g));

  const sc = {
    def, monde: M, grains,
    cible: -1,          // grain visé par le joueur scripté (-1 : aucun)
    visee: null,        // cible posée à la main : [x, y] en cellules, ou null
    scripte: false,     // le joueur scripté tient-il la barre ?
    touche(g) { return M.alive[grains[g][1] * W + grains[g][0]] === 1; },
    // ce qu'il reste d'un grain, de 0 à 1
    reste(g) { return initial[g] > 0 ? somme(g) / initial[g] : 0; },
    // le joueur scripté du prototype : vise le grain non touché (et non vide) le plus proche du corps
    choisir() {
      let best = -1, bd = 1e9;
      for (let g = 0; g < grains.length; g++) { if (sc.touche(g) || somme(g) <= 0) continue; let d = 1e9;
        for (let a = 0; a < M.n; a++) { const i = M.list[a], dx = i % W - grains[g][0], dy = ((i / W) | 0) - grains[g][1], dd = dx * dx + dy * dy; if (dd < d) d = dd; }
        if (d < bd) { bd = d; best = g; } }
      sc.cible = best; if (best >= 0) intention(grains[best][0], grains[best][1]); else M.pref.fill(0);
      return best;
    },
    // une cible posée par le joueur (un clic) : la cellule visée, ramenée dans la boîte
    viser(x, y) {
      x = Math.round(x); y = Math.round(y);
      const dx = x - cx, dy = y - cy, d2 = dx * dx + dy * dy, lim = (R - 1) * (R - 1);
      if (d2 > lim) { const k = Math.sqrt(lim / d2); x = cx + Math.trunc(dx * k); y = cy + Math.trunc(dy * k); }
      sc.visee = [x, y]; sc.cible = -1; intention(x, y);
    },
    relacher() { sc.visee = null; sc.cible = -1; M.pref.fill(0); },
    // un tic de logique ; l'ordre est celui du prototype : le joueur scripté regarde toutes les 2 s (si sa cible est atteinte,
    // vide ou absente), puis le monde avance
    tic() {
      if (sc.scripte && !sc.visee && M.tick % 20 === 1 && (sc.cible < 0 || sc.touche(sc.cible) || somme(sc.cible) <= 0)) sc.choisir();
      M.step();
    },
    // couper : toutes les cellules vivantes à moins de r cellules de (x, y) meurent (le geste « rétracter » du joueur, ici pour l'essai)
    couper(x, y, r) { return M.couper(x, y, x, y, r); },
  };
  return sc;
}
