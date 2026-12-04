// Corps logique de la v2 : le prototype de base (prototype/base/reseau.mjs du 04/12/2026), porté tel quel.
// Corps sur maille, un nutriment porté par les veines (diffusion implicite pondérée par les conductances),
// veines qui s'adaptent au flux (Tero), tissu qui s'atrophie sans usage, croissance par pointes actives
// financée par le surplus local, entretien, recyclage.
// Règles de la logique : uniquement + − × ÷ et Math.sqrt (plus abs, min, max, imul, exacts partout), hasard entier à graine,
// pas de Math.random ni d'horloge. tools/construire.mjs le vérifie. Rien ici ne lit la carte graphique :
// la peau (src/v2/peau.js) lit ce corps, jamais l'inverse.
// Ce fichier est appelé à être remplacé par la logique définitive : la peau n'en lit que les champs listés dans docs/v2/peau.md.
export const DX = [1, 0, 1, -1], DY = [0, 1, 1, 1], LEN = [1, 1, Math.SQRT2, Math.SQRT2], INV = [1, 1, Math.SQRT1_2, Math.SQRT1_2];
export const NX = [1, -1, 0, 0, 1, -1, 1, -1], NY = [0, 0, 1, -1, 1, 1, -1, -1];
export const POW = { 0.5: u => Math.sqrt(u), 0.75: u => Math.sqrt(u) * Math.sqrt(Math.sqrt(u)), 1: u => u, 1.25: u => u * Math.sqrt(Math.sqrt(u)), 1.5: u => u * Math.sqrt(u), 2: u => u * u };
export function rng(seed) { let s = seed | 0 || 1; return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 16777216) / 16777216; }; }
const hash = (i, seed) => { let h = Math.imul(i ^ seed, 0x9E3779B1); h ^= h >>> 15; h = Math.imul(h, 0x85EBCA77); h ^= h >>> 13; return ((h >>> 0) % 65536) / 65536; };

export class Monde {
  constructor(W, H, seed = 1, P = {}) {
    this.W = W; this.H = H; const N = this.N = W * H; this.seed = seed;
    this.P = Object.assign({
      dt: 0.1,
      cap: 0.2,          // stock par unité de biomasse et par unité de concentration
      K: 0.2,            // demi-saturation de la consommation
      u0: 0.010,         // entretien du tissu (par biomasse, par s)
      u1: 0.002,         // entretien des veines (× L·√D, par s)
      ext: 0.15,         // conductance d'extraction par cellule posée sur un grain
      D0: 1, Dmin: 0.05, Dmax: 400,
      tau: 10,           // temps d'adaptation des veines (s)
      mu: 1.25,          // exposant de renforcement
      Qh: 3,             // flux de demi-saturation
      gCost: 1.0,        // sucre pour créer une cellule
      gRate: 2,          // conductance d'appétit d'une pointe active
      phiG: 0.25,        // réserve : une pointe ne pousse que si la concentration locale dépasse ce seuil
      width0: 1.0, width1: 4,   // largeur de sélection des pointes (plus riche = front plus large)
      m0: 0.5,           // biomasse d'une cellule neuve
      tauM: 25, useH: 0.05,        // atrophie : temps caractéristique, usage de demi-saturation
      starve: 0.08, sLow: 0.3,
      recycle: 0.6,
      tol: 1e-4, maxIt: 600,
    }, P);
    this.pow = POW[this.P.mu];
    this.alive = new Uint8Array(N); this.m = new Float64Array(N); this.phi = new Float64Array(N);
    this.wall = new Uint8Array(N); this.food = new Float64Array(N); this.foodP = new Float64Array(N);
    this.D = new Float64Array(4 * N); this.Q = new Float64Array(4 * N);
    this.G = new Float64Array(N); this.sat = new Float64Array(N); this.use = new Float64Array(N);
    this.pref = new Float64Array(N); this.slime = new Float64Array(N); this.front = new Uint8Array(N); this.score = new Float64Array(N);
    this.list = new Int32Array(N); this.n = 0; this.pos = new Int32Array(N).fill(-1);
    for (const k of ['r', 'z', 'd', 'q', 'dj', 'diag', 'rhs', 'dem', 'gd']) this[k] = new Float64Array(N);
    this.rand = rng(seed); this.t = 0; this.tick = 0; this.its = 0; this.born = 0; this.dead = 0; this.eaten = 0; this.tips = 0;
  }
  add(i, m) { if (this.alive[i] || this.wall[i]) return false; this.alive[i] = 1; this.m[i] = m; this.phi[i] = 0; this.G[i] = 0; this.use[i] = this.P.useH; this.pos[i] = this.n; this.list[this.n++] = i;
    const W = this.W, H = this.H, x = i % W, y = (i / W) | 0;
    for (let k = 0; k < 4; k++) { const X = x + DX[k], Y = y + DY[k]; if (X >= 0 && X < W && Y < H && this.alive[Y * W + X]) this.D[4 * i + k] = this.P.D0; }
    for (let k = 0; k < 4; k++) { const X = x - DX[k], Y = y - DY[k]; if (X >= 0 && X < W && Y >= 0 && this.alive[Y * W + X]) this.D[4 * (Y * W + X) + k] = this.P.D0; }
    this.born++; return true; }
  remove(i) { if (!this.alive[i]) return; this.alive[i] = 0; const p = this.pos[i], last = this.list[--this.n]; this.list[p] = last; this.pos[last] = p; this.pos[i] = -1;
    const W = this.W, x = i % W, y = (i / W) | 0;
    for (let k = 0; k < 4; k++) { this.D[4 * i + k] = 0; this.Q[4 * i + k] = 0; const X = x - DX[k], Y = y - DY[k]; if (X >= 0 && X < W && Y >= 0) { this.D[4 * (Y * W + X) + k] = 0; this.Q[4 * (Y * W + X) + k] = 0; } }
    this.m[i] = 0; this.phi[i] = 0; this.slime[i] = 1; this.dead++; }
  mul(x, y) { const { list, n, W, D, diag } = this; for (let a = 0; a < n; a++) { const i = list[a]; y[i] = diag[i] * x[i]; }
    for (let a = 0; a < n; a++) { const i = list[a], e = 4 * i; let g, f, j;
      g = D[e]; if (g > 0) { j = i + 1; f = g * (x[i] - x[j]); y[i] += f; y[j] -= f; }
      g = D[e + 1]; if (g > 0) { j = i + W; f = g * (x[i] - x[j]); y[i] += f; y[j] -= f; }
      g = D[e + 2]; if (g > 0) { j = i + W + 1; f = g * 0.7071067811865476 * (x[i] - x[j]); y[i] += f; y[j] -= f; }
      g = D[e + 3]; if (g > 0) { j = i + W - 1; f = g * 0.7071067811865476 * (x[i] - x[j]); y[i] += f; y[j] -= f; } } }
  step() {
    const P = this.P, { list, W, H, alive, wall, m, phi, D, Q, diag, rhs, food, foodP, sat, G, front, score, dem, gd, use, dj } = this, dt = P.dt; let n = this.n;
    // 1. pointes : score du meilleur voisin libre, sélection des pointes actives
    let smax = -1e9, phiSum = 0, mSum = 0;
    for (let a = 0; a < n; a++) { const i = list[a], x = i % W, y = (i / W) | 0; let best = -1e9;
      for (let k = 0; k < 8; k++) { const X = x + NX[k], Y = y + NY[k]; if (X < 0 || X >= W || Y < 0 || Y >= H) continue; const j = Y * W + X; if (alive[j] || wall[j]) continue;
        const sc = this.pref[j] + (food[j] > 0 ? 3 : 0) - 2 * this.slime[j] + 1.5 * hash(j, this.seed); if (sc > best) best = sc; }
      front[i] = best > -1e8 ? 1 : 0; score[i] = best; if (front[i] && best > smax) smax = best; phiSum += phi[i] * m[i]; mSum += m[i]; }
    const phiAvg = mSum > 0 ? phiSum / mSum : 0, seuil = smax - (P.width0 + P.width1 * phiAvg); let tips = 0;
    // 2. demandes et système linéaire
    for (let a = 0; a < n; a++) { const i = list[a], x = i % W, y = (i / W) | 0, e = 4 * i;
      let v = Math.sqrt(D[e]) + Math.sqrt(D[e + 1]) + 1.4142135623730951 * (Math.sqrt(D[e + 2]) + Math.sqrt(D[e + 3]));
      if (x > 0) v += Math.sqrt(D[e - 4]); if (y > 0) { v += Math.sqrt(D[e - 4 * W + 1]); if (x > 0) v += 1.4142135623730951 * Math.sqrt(D[e - 4 * W - 4 + 2]); if (x < W - 1) v += 1.4142135623730951 * Math.sqrt(D[e - 4 * W + 4 + 3]); }
      const d0 = P.u0 * m[i] + P.u1 * 0.5 * v; dem[i] = d0;
      let aG = 0; if (front[i] && score[i] >= seuil && phi[i] > P.phiG) { aG = P.gRate; tips++; } gd[i] = aG;
      const C = P.cap * m[i] / dt; let gs = 0, b = C * phi[i] + aG * P.phiG;
      if (food[i] > 0) { gs = P.ext; b += gs * foodP[i]; }
      diag[i] = C + d0 / (P.K + phi[i]) + aG + gs; rhs[i] = b; dj[i] = diag[i]; }
    this.tips = tips;
    for (let a = 0; a < n; a++) { const i = list[a], e = 4 * i; let g;
      g = D[e]; if (g > 0) { dj[i] += g; dj[i + 1] += g; } g = D[e + 1]; if (g > 0) { dj[i] += g; dj[i + W] += g; }
      g = D[e + 2] * 0.7071067811865476; if (g > 0) { dj[i] += g; dj[i + W + 1] += g; } g = D[e + 3] * 0.7071067811865476; if (g > 0) { dj[i] += g; dj[i + W - 1] += g; } }
    // 3. gradient conjugué préconditionné (Jacobi), départ à chaud
    const r = this.r, z = this.z, d = this.d, q = this.q;
    this.mul(phi, q); let rz = 0, bb = 0;
    for (let a = 0; a < n; a++) { const i = list[a]; r[i] = rhs[i] - q[i]; z[i] = r[i] / dj[i]; d[i] = z[i]; rz += r[i] * z[i]; bb += rhs[i] * rhs[i] / dj[i]; }
    let it = 0; const stop = P.tol * P.tol * (bb + 1e-30);
    while (it < P.maxIt && rz > stop) { this.mul(d, q); let dq = 0; for (let a = 0; a < n; a++) { const i = list[a]; dq += d[i] * q[i]; }
      const al = rz / dq; let rz2 = 0; for (let a = 0; a < n; a++) { const i = list[a]; phi[i] += al * d[i]; r[i] -= al * q[i]; z[i] = r[i] / dj[i]; rz2 += r[i] * z[i]; }
      const be = rz2 / rz; rz = rz2; for (let a = 0; a < n; a++) { const i = list[a]; d[i] = z[i] + be * d[i]; } it++; }
    this.its = it;
    // 4. bilans locaux
    for (let a = 0; a < n; a++) { const i = list[a]; if (phi[i] < 0) phi[i] = 0;
      const s = phi[i] / (P.K + phi[i]); sat[i] = s; let u = 0;
      if (food[i] > 0) { const x = Math.min(food[i], Math.max(0, P.ext * (foodP[i] - phi[i]) * dt)); food[i] -= x; this.eaten += x; u += x / dt; }
      if (gd[i] > 0) { const c = gd[i] * Math.max(0, phi[i] - P.phiG); G[i] += c * dt; u += c; }
      use[i] = u; }
    // 5. flux, adaptation des veines, usage par cellule
    const kA = dt / P.tau;
    for (let a = 0; a < n; a++) { const i = list[a], e = 4 * i;
      for (let k = 0; k < 4; k++) { const g = D[e + k]; if (g <= 0) continue; const j = i + DX[k] + W * DY[k];
        const f = Math.abs(g * INV[k] * (phi[i] - phi[j])); Q[e + k] = f; use[i] += 0.5 * f; use[j] += 0.5 * f;
        const um = this.pow(f / P.Qh); D[e + k] = g + kA * (P.Dmin + P.Dmax * um / (1 + um) - g); } }
    // 6. tissu : s'entretient par l'usage, dépérit sans usage ou dans la faim
    const kM = dt / P.tauM;
    for (let a = 0; a < n; a++) { const i = list[a]; const target = use[i] / (P.useH + use[i]); let dm = kM * (0.15 + target - m[i]);   // sans usage → 0,15 puis mort par la faim éventuelle
      if (sat[i] < P.sLow) dm -= P.starve * (1 - sat[i] / P.sLow) * dt;
      m[i] = Math.min(1, m[i] + dm); }
    // 7. croissance
    for (let a = 0; a < n; a++) { const i = list[a]; if (G[i] < P.gCost || !front[i]) continue; const x = i % W, y = (i / W) | 0;
      let best = -1, bs = -1e9; for (let k = 0; k < 8; k++) { const X = x + NX[k], Y = y + NY[k]; if (X < 0 || X >= W || Y < 0 || Y >= H) continue; const j = Y * W + X; if (alive[j] || wall[j]) continue;
        const sc = this.pref[j] + (food[j] > 0 ? 3 : 0) - 2 * this.slime[j] + 1.5 * hash(j, this.seed); if (sc > bs) { bs = sc; best = j; } }
      if (best >= 0) { G[i] -= P.gCost; this.add(best, P.m0); this.phi[best] = 0.5 * phi[i]; } }
    // 8. mort
    for (let a = this.n - 1; a >= 0; a--) { const i = list[a]; if (m[i] > 0.08) continue; this.remove(i); }
    if (this.tick % 10 === 0) for (let i = 0; i < this.N; i++) if (this.slime[i] > 0) this.slime[i] *= 0.995;
    this.t += dt; this.tick++;
  }
}
