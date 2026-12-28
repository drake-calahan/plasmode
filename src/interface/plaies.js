// PLASMODE v2 — la plaie d'une coupe, sur la carte (décision 260 d du cahier du J3, § 0.142 ; lot T2b-23). Rien ne pousse sur le sol d'une coupe tant que sa plaie est ouverte (coupe.js, cicatriser), et
// rien ne le montrait : un joueur neuf a attendu la sienne dix-sept secondes en regardant si « la porte était rouverte ». Le sol fermé est haché, et son mot dit dans combien il s'ouvre (signes.js).
// Les cases sont celles de la règle, au tic même (champ 53, PL_SOL_EN_PLAIE), libres, et que le joueur voit ; le temps vient du champ 28, une ligne par coupe : sur six parties, 98 cases sur 100 s'ouvrent au
// tic que dit leur ligne (docs/v2/s1/lot-t2b-23.md) ; les autres sont sous deux plaies à la fois.
import { PointEcran, versEcranDans } from './camera.js';
import { CI_PREMIERE, CI_LIGNES, MC_LARGEUR, PL_SOL_EN_PLAIE, VIDE } from './lecteur-trame.js';

/** Une hachure toutes les deux cases en diagonale ; le rayon d'une case de la tache, en cases. */
const PAS = 2, RAYON = 0.62, TAU = 2 * Math.PI, PLEIN = [];
export const TACHE = 'rgba(214, 72, 92, 0.24)';

/**
 * La ligne du champ 28 de la plaie la plus proche de la case (x, y), de 0 à CI_LIGNES − 1 ; −1 sans plaie. De plusieurs qui la couvrent, la dernière à se fermer : une plaie neuve s'ouvre sur l'ancienne (187 a). Ses cercles
 * sont en entiers (le centre y perd jusqu'à un demi, le rayon jusqu'à un) : ils donnent le temps, pas la plaie, que la règle dit elle-même (champ 53, décisions 185 et 211-5).
 */
export function rangPlaie(vue, x, y) {
  const T = vue.mercisCicatrices; let rang = -1, fin = 0, pres = Infinity;
  for (let r = 0; r < CI_LIGNES; r++) {
    const b = (CI_PREMIERE + r) * MC_LARGEUR; if (T[b] === VIDE) continue;
    const dx = x - T[b] - 0.25, dy = y - T[b + 1] - 0.25, d = Math.max(0, Math.sqrt(dx * dx + dy * dy) - T[b + 2]);
    if (d < pres || (d === pres && T[b + 3] > fin)) { pres = d; fin = T[b + 3]; rang = r; }
  }
  return rang;
}
/** Le tic où se ferme la plaie de cette case ; 0 sans plaie. */
export function finPlaie(vue, x, y) { const r = rangPlaie(vue, x, y); return r < 0 ? 0 : vue.mercisCicatrices[(CI_PREMIERE + r) * MC_LARGEUR + 3]; }

/** Un tableau d'entiers qui grandit, gardé d'une trame à l'autre. */
class Cases {
  constructor() { this.t = new Int32Array(256); this.n = 0; }
  poser(i) { if (this.n >= this.t.length) { const t = new Int32Array(2 * this.t.length); t.set(this.t); this.t = t; } this.t[this.n++] = i; }
}
/** Une plaie : le tic où elle se ferme, ses cases que le joueur voit, et leur milieu, en cases. */
class Plaie { constructor() { this.fin = 0; this.n = 0; this.x = 0.5; this.y = 0.5; } }

const COIN = new PointEcran();
/** Un sol fermé, les `n` premières cases de T sur une maille large de W : sa tache, puis ses hachures. La carte, et la page « Les signes » (legende-signes.js). */
export function hacherSol(ctx, T, n, W, camera, e, couleur) {
  const c = camera.echelle; ctx.setLineDash(PLEIN);
  ctx.fillStyle = TACHE; ctx.beginPath(); for (let k = 0; k < n; k++) { const x = T[k] % W, y = (T[k] - x) / W; versEcranDans(camera, 2 * x + 1, 2 * y + 1, COIN, 0.5); ctx.moveTo(COIN.x + RAYON * c, COIN.y); ctx.arc(COIN.x, COIN.y, RAYON * c, 0, TAU); } ctx.fill();
  ctx.strokeStyle = couleur; ctx.lineWidth = 1.3 * e; ctx.beginPath();
  for (let k = 0; k < n; k++) { const x = T[k] % W, y = (T[k] - x) / W; if ((x + y) % PAS !== 0) continue; versEcranDans(camera, 2 * x + 1, 2 * y + 1, COIN, 0.5); ctx.moveTo(COIN.x - c / 2, COIN.y + c / 2); ctx.lineTo(COIN.x + c / 2, COIN.y - c / 2); }
  ctx.stroke();
}

/** Les plaies d'une partie : `lire(vue)` à chaque image, une trame déjà lue ne se relit pas ; `n` et `lignes`, celles qui se voient ; `cases`, leur sol ; `tracer(ctx, camera, e, couleur)`. Sans allocation. */
export function creerPlaies() {
  const cases = new Cases(), toutes = Array.from({ length: CI_LIGNES }, () => new Plaie()), lignes = []; let lue = null, tic = -1;
  const S = {
    cases, lignes, n: 0,
    lire(vue) {
      if (vue === lue && vue.tic === tic) return S;
      lue = vue; tic = vue.tic; cases.n = 0; lignes.length = 0; S.n = 0; const T = vue.mercisCicatrices, L = vue.porteeLame; let ouverte = false;
      if (T === undefined || L === undefined) return S;
      for (let r = 0; r < CI_LIGNES; r++) { const q = toutes[r], b = (CI_PREMIERE + r) * MC_LARGEUR; q.fin = T[b] === VIDE ? 0 : T[b + 3]; q.n = 0; q.x = 0; q.y = 0; if (q.fin > 0) ouverte = true; }
      if (!ouverte) return S;
      const { W, N, proprio, revele } = vue;
      for (let i = 0; i < N; i++) {
        if ((L[i] & PL_SOL_EN_PLAIE) === 0 || proprio[i] !== 0 || revele[i] !== 1) continue;
        const x = i % W, y = (i - x) / W, r = rangPlaie(vue, x, y); if (r < 0) continue; const q = toutes[r]; q.n++; q.x += x; q.y += y; cases.poser(i);
      }
      for (let r = 0; r < CI_LIGNES; r++) { const q = toutes[r]; if (q.n === 0) continue; q.x /= q.n; q.y /= q.n; lignes.push(q); S.n++; }
      return S;
    },
    /** Le sol fermé, à l'écran. */
    tracer(ctx, camera, e, couleur) { if (cases.n > 0) hacherSol(ctx, cases.t, cases.n, lue.W, camera, e, couleur); },
  };
  return S;
}
