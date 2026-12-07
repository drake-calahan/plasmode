// Corps logique de la v2 : le prototype « morphologie » (version finale, prototype/morphologie/reseau.mjs du 04/12/2026),
// porté tel quel (seul cet en-tête change). Troncs d'une cellule bordés de capillaires, pouls (onde partie du cœur),
// réserve locale, exploration financée par le surplus, recyclage, empreintes.
// Règles de la logique : uniquement + − × ÷ et Math.sqrt (plus abs, min, max, floor, round, imul, exacts partout), hasard
// entier à graine, pas de Math.random ni d'horloge. tools/construire.mjs le vérifie. Rien ici ne lit la carte graphique :
// la peau (src/v2/peau.js) lit ce corps, jamais l'inverse.
// Ce fichier sera remplacé par le corps porté dans src/logique/ : la peau n'en lit que les champs listés dans docs/v2/peau.md
// (W, H, tick, alive, m, D, Q, phi, sat, food), à travers un adaptateur quand ce sera le portage.
// DÉTERMINISME : uniquement + − × ÷, Math.sqrt, Math.abs/min/max/floor/round/imul et des opérations entières.
// Ni hasard système, ni exponentielle, puissance, trigonométrie, logarithme ou horloge dans ce fichier. Aucune allocation dans step().

// 4 arêtes « avant » par cellule : E, S, SE, SO (k = 0..3). L'arête k de la cellule i relie i à i + DX[k] + W·DY[k].
export const DX = [1, 0, 1, -1], DY = [0, 1, 1, 1];
export const LEN = [1, 1, 1.4142135623730951, 1.4142135623730951];
export const INV = [1, 1, 0.7071067811865476, 0.7071067811865476];
// 8 voisins : d pair = direction d'une arête « avant » (k = d >> 1), d impair = direction opposée (d ^ 1).
export const VX = [1, -1, 0, 0, 1, -1, -1, 1], VY = [0, 0, 1, -1, 1, -1, 1, -1];
// angle (en huitièmes de tour, sens horaire, y vers le bas) de chaque direction d
const ANG = [0, 4, 2, 6, 1, 5, 3, 7];
const JAMAIS = -(1 << 30);

// hachage entier (bruit fixe par cellule) : 32 bits non signés
export function hash32(i, seed) { let h = Math.imul(i ^ seed, 0x9E3779B1); h ^= h >>> 15; h = Math.imul(h, 0x85EBCA77); h ^= h >>> 13; h = Math.imul(h, 0xC2B2AE3D); h ^= h >>> 16; return h >>> 0; }

export const DEFAUTS = {
  dt: 0.1,
  // --- transport ---
  cap: 0.2,          // stock mobile par unité de biomasse et par unité de concentration
  capV: 0.05,        // stock mobile par unité de volume de veine (L·√D) : les troncs contiennent du sucre
  K: 0.2,            // demi-saturation de la consommation (Michaelis-Menten linéarisé)
  u0: 0.010,         // entretien du tissu (par unité de biomasse, par s)
  u1: 0.001,         // entretien des veines (× volume L·√D, par s)
  // --- nourriture : le tissu posé sur un grain l'absorbe dans sa réserve, jusqu'à satiété ---
  ext: 0.3,          // absorption par cellule posée sur un grain (sucre/s, réserve vide)
  // --- veines (Tero à saturation) : D → Dmin + Dmax·u^mu/(1+u^mu), u = |Q|/Qh ---
  D0: 1, Dmin: 0.05, Dmax: 3600, Qh: 9,
  mu: 1.25,          // exposant de renforcement (multiple de 1/8)
  tauUp: 2,          // temps de croissance d'une veine (s)
  tauDown: 4,        // temps de décroissance d'une veine sans empreinte (s)
  // --- empreinte (mémoire de service d'une veine) ---
  tauImp: 60,        // temps de marquage (s) : une veine doit servir longtemps pour être marquée
  tauOubli: 150,     // temps d'oubli de l'empreinte (s)
  pI: 0.6,           // l'empreinte protège le tissu : biomasse cible au moins pI × empreinte (le tracé d'un ancien tronc survit un temps)
  kImp: 8,           // une empreinte pleine ralentit la décroissance d'un facteur 1 + kImp
  Dimp: 150,          // conductance de demi-marquage
  // --- tissu ---
  eM: 1.5,           // sucre par unité de biomasse (coût de construction)
  m0: 0.5,           // biomasse d'une cellule neuve (coût d'une cellule = eM·m0)
  tauM: 10,          // temps d'ajustement du tissu (s)
  tauQ: 6,           // lissage du flux net (s) : l'usage du tissu est le flux net, pas le va-et-vient du pouls
  use0: 0.05,        // usage (flux net) en dessous duquel le tissu n'est pas entretenu
  useH: 0.1,         // usage de demi-saturation
  kGaine: 0.3, qGaine: 0.1,   // gaine : la voisine d'un tronc (flux net > qGaine) est entretenue
  pV: 0.6, Dprot: 25, DprotH: 90,   // une veine épaisse (D > Dprot) protège sa cellule même sans flux net
  mAlim: 0.8,        // le tissu posé sur de la nourriture est entretenu au moins à ce niveau (masse de réserve)
  mMort: 0.08,       // seuil de mort
  recycle: 0.6,      // part de la matière rendue (en sucre, vers la réserve) quand le tissu se résorbe ou meurt
  // --- réserve locale ---
  capR: 1.0,         // capacité de réserve par unité de biomasse et par unité de concentration
  tauRin: 20,        // temps de remplissage passif de la réserve quand les veines sont plus riches qu'elle (s)
  tauRout: 4,        // temps de restitution quand les veines sont plus pauvres qu'elle (s)
  // --- famine ---
  sLow: 0.3,         // satisfaction en dessous de laquelle la cellule se digère
  kFaim: 0.02,       // vitesse d'autodigestion à jeun complet (par s)
  // --- croissance dirigée (intention du joueur : champ pref) ---
  gRate: 2,          // conductance d'appétit d'une pointe active
  phiG: 0.25,        // une pointe dirigée ne puise qu'au-dessus de cette concentration
  width0: 0.5, width1: 2,   // largeur de sélection du front (riche = front large)
  // --- exploration sans cible (financée par le surplus) ---
  gX: 0.3,           // appétit d'une pointe exploratrice
  phiX: 0.4,         // elle ne puise qu'au-dessus de ce niveau (surplus)
  blocX: 16,         // une seule exploratrice par bloc de blocX × blocX cellules (inhibition latérale)
  sBloc: 0.5,        // une exploratrice n'entre pas dans le mucus encore frais (mémoire externe)
  wFood: 3, wOdeur: 2, wSlime: 2, wBruit: 1, wInertie: 2,
  wJeune: 3, ageJeune: 200,   // prime à la jeunesse dans l'élection de l'exploratrice (décroît en ageJeune tics)
  epoque: 1200,       // le bruit d'exploration est retiré toutes les « epoque » tics
  // --- pouls ---
  periode: 60,       // tics entre deux battements du cœur
  refract: 30,       // période réfractaire d'une cellule (tics)
  vOnde: 1,          // couches de cellules franchies par l'onde à chaque tic
  pompe: 0.15,       // systole : part de sa réserve qu'une masse injecte dans les veines par seconde (au pic de l'onde)
  aspire: 1,       // diastole : la masse aspire le sucre des veines vers sa réserve (conductance par unité de capacité, au creux de l'onde)
  mP0: 0.4, mP1: 0.8,   // seules les masses pompent : facteur 0 sous mP0, 1 au-dessus de mP1 (biomasse)
  coutPompe: 0.03,   // part du sucre pompé qui est brûlée (prix du pouls)
  gCoeur: 8,         // appétit du cœur : il prend gCoeur × (phi − phiC) sucre/s (le « produit » de l'économie)
  phiC: 0.6,         // le cœur ne prend que le surplus au-dessus de cette concentration
  pCoeur: 0.5,       // modulation de l'appétit du cœur par le battement (collecte / relâche)
  coeurMobile: 3,    // déplacement d'un cœur affamé, une cellule par seconde, à travers le corps : 3 = vers le barycentre (lissé) de l'absorption de nourriture ;
                     // 1 = remonte la veine qui le nourrit (plus grand flux net entrant) ; 2 = vers la voisine la plus riche ; 0 = fixe
  tauBary: 20,       // lissage du barycentre de l'absorption (s)
  faimCoeur: 0.05,   // le cœur est affamé quand phi − phiC passe sous ce seuil
  // --- solveur ---
  tol: 1e-3, maxIt: 200,
  // --- optimisations (expérience 6) ---
  demiVeines: 0,     // 1 : chaque arête n'adapte sa conductance qu'un tic sur deux (pas doublé) ; sqrt(D) mis en cache
  f32: 0,            // 1 : vecteurs de travail du gradient conjugué en simple précision
  extrap: 1,         // 1 : départ du gradient conjugué extrapolé (phi + variation de la solution au tic précédent) : −11 % d'itérations
};

export class Monde {
  constructor(W, H, seed = 1, P = {}) {
    this.W = W; this.H = H; const N = this.N = W * H; this.seed = seed | 0;
    this.P = Object.assign({}, DEFAUTS, P);
    const f64 = () => new Float64Array(N);
    // --- par cellule ---
    this.alive = new Uint8Array(N); this.wall = new Uint8Array(N);
    this.m = f64(); this.phi = f64(); this.res = f64(); this.G = f64();
    this.food = f64(); this.foodP = f64(); this.odeur = f64(); this.pref = f64(); this.slime = f64(); this.puits = f64();
    this.use = f64(); this.uP = f64(); this.sup = f64(); this.vol = f64(); this.dmx = f64(); this.imx = f64(); this.sat = f64(); this.mC = f64();
    this.front = new Uint8Array(N); this.dirige = new Uint8Array(N); this.bdir = new Uint8Array(N); this.dir = new Uint8Array(N).fill(255);
    this.score = f64(); this.noise = f64(); this.nv = new Uint8Array(N); this.blk = new Int32Array(N);
    this.tFeu = new Int32Array(N).fill(JAMAIS); this.ne0 = new Int32Array(N);
    this.list = new Int32Array(N); this.pos = new Int32Array(N).fill(-1); this.n = 0;
    // --- par arête (4 par cellule) ---
    this.D = new Float64Array(4 * N); this.Q = new Float64Array(4 * N); this.Qm = new Float64Array(4 * N); this.imp = new Float64Array(4 * N);
    this.ePos = new Int32Array(4 * N).fill(-1); this.eS = new Int32Array(4 * N); this.eI = new Int32Array(4 * N); this.eJ = new Int32Array(4 * N);
    this.eg = new Float64Array(4 * N); this.sD = new Float64Array(4 * N); this.nE = 0;
    // --- solveur ---
    for (const k of ['dj', 'diag', 'rhs', 'dem', 'demT', 'kc', 'gd', 'gref', 'krv', 'psiE', 'Cc', 'jP']) this[k] = f64();
    for (const k of ['r', 'z', 'd', 'q']) this[k] = this.P.f32 ? new Float32Array(N) : f64();
    this.phiS = f64(); this.dphi = f64();
    // --- pouls ---
    this.fA = new Int32Array(N); this.fB = new Int32Array(N); this.nA = 0; this.coeur = -1;
    this.onde = new Float64Array(this.P.periode);
    this.off = new Int32Array(8); for (let d = 0; d < 8; d++) this.off[d] = VX[d] + W * VY[d];
    this.offk = new Int32Array(4); for (let k = 0; k < 4; k++) this.offk[k] = DX[k] + W * DY[k];
    // --- compteurs et comptabilité du sucre ---
    this.t = 0; this.tick = 0; this.its = 0; this.born = 0; this.dead = 0; this.tips = 0; this.tipsX = 0;
    this.aExt = 0; this.aBrule = 0; this.aRecycle = 0; this.aPerte = 0; this.aPuits = 0; this.aCoeur = 0; this.aInit = 0; this.aRogne = 0; this.livre = 0; this.satCoeur = 1;
    this.smax = -1e9; this.phiAvg = 0; this.pret = false; this.bx = 0; this.by = 0; this.bw = 0;
    // le bord de la maille est toujours un mur : aucune cellule vivante n'a de voisin hors maille
    for (let x = 0; x < W; x++) { this.wall[x] = 1; this.wall[(H - 1) * W + x] = 1; }
    for (let y = 0; y < H; y++) { this.wall[y * W] = 1; this.wall[y * W + W - 1] = 1; }
  }

  // À appeler après avoir posé les murs (fait automatiquement au premier step) : voisinages, blocs, bruit, table d'onde.
  preparer() {
    const { W, H, P, alive, wall, nv, off, blk } = this;
    for (let x = 0; x < W; x++) { wall[x] = 1; wall[(H - 1) * W + x] = 1; }
    for (let y = 0; y < H; y++) { wall[y * W] = 1; wall[y * W + W - 1] = 1; }
    nv.fill(8);
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const i = y * W + x; let c = 0; for (let d = 0; d < 8; d++) { const j = i + off[d]; if (alive[j] || wall[j]) c++; } nv[i] = c; }
    const B = P.blocX | 0, nbx = ((W + B - 1) / B) | 0, nby = ((H + B - 1) / B) | 0;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) blk[y * W + x] = ((y / B) | 0) * nbx + ((x / B) | 0);
    if (!this.bS || this.bS.length !== nbx * nby) { this.bS = new Float64Array(nbx * nby); this.bA = new Int32Array(nbx * nby); this.bS2 = new Float64Array(nbx * nby); this.bA2 = new Int32Array(nbx * nby); }
    this.bS.fill(-1e9); this.bA.fill(-1); this.bS2.fill(-1e9); this.bA2.fill(-1);
    this._bruit();
    // onde du pouls : sinus parabolique (aucune fonction trigonométrique), valeur dans [−1, 1]
    const per = P.periode | 0; if (this.onde.length !== per) this.onde = new Float64Array(per);
    for (let k = 0; k < per; k++) { const x = k / per; this.onde[k] = x < 0.5 ? 16 * x * (0.5 - x) : -16 * (x - 0.5) * (1 - x); }
    this.muCode = Math.round(P.mu * 8) | 0;
    this.pret = true;
  }
  _bruit() { const { N, noise, seed } = this, s = seed ^ Math.imul(((this.tick / this.P.epoque) | 0) + 1, 0x632BE5AB); for (let i = 0; i < N; i++) noise[i] = (hash32(i, s) % 65536) / 65536; }

  // --- arêtes actives (liste compacte tenue à jour) ---
  _addEdge(s, i, j) { const p = this.nE++; this.ePos[s] = p; this.eS[p] = s; this.eI[p] = i; this.eJ[p] = j; this.sD[s] = Math.sqrt(this.D[s]) * ((s & 2) ? 0.7071067811865476 : 0.5); }
  _delEdge(s) { const p = this.ePos[s]; if (p < 0) return; const last = --this.nE; if (p !== last) { const sl = this.eS[last]; this.eS[p] = sl; this.eI[p] = this.eI[last]; this.eJ[p] = this.eJ[last]; this.ePos[sl] = p; } this.ePos[s] = -1; this.D[s] = 0; this.Q[s] = 0; this.Qm[s] = 0; this.imp[s] = 0; this.sD[s] = 0; }

  // Crée une cellule vivante de biomasse m (sans sucre). Relie aux voisines vivantes par des capillaires D0.
  add(i, m) {
    if (this.alive[i] || this.wall[i]) return false;
    const { offk, off, nv, D } = this, D0 = this.P.D0;
    this.alive[i] = 1; this.m[i] = m; this.mC[i] = m; this.phi[i] = 0; this.res[i] = 0; this.G[i] = 0; this.use[i] = 0; this.uP[i] = 0; this.sup[i] = 0;
    this.vol[i] = 0; this.dmx[i] = 0; this.imx[i] = 0; this.sat[i] = 1; this.front[i] = 0; this.dir[i] = 255; this.tFeu[i] = JAMAIS; this.ne0[i] = this.tick;
    this.pos[i] = this.n; this.list[this.n++] = i;
    for (let k = 0; k < 4; k++) {
      const j = i + offk[k]; if (this.alive[j]) { D[4 * i + k] = D0; this._addEdge(4 * i + k, i, j); }
      const h = i - offk[k]; if (this.alive[h]) { D[4 * h + k] = D0; this._addEdge(4 * h + k, h, i); }
    }
    for (let d = 0; d < 8; d++) nv[i + off[d]]++;
    this.born++; return true;
  }
  // Retire une cellule sans rien rendre (voir mourir() pour la mort avec recyclage).
  remove(i) {
    if (!this.alive[i]) return;
    const { offk, off, nv } = this;
    this.alive[i] = 0; const p = this.pos[i], last = this.list[--this.n]; this.list[p] = last; this.pos[last] = p; this.pos[i] = -1;
    for (let k = 0; k < 4; k++) { this._delEdge(4 * i + k); this._delEdge(4 * (i - offk[k]) + k); }
    for (let d = 0; d < 8; d++) nv[i + off[d]]--;
    this.m[i] = 0; this.phi[i] = 0; this.res[i] = 0; this.G[i] = 0; this.front[i] = 0; this.slime[i] = 1; this.dead++;
  }
  // Sucre que contient une cellule (mobile + réserve + points de croissance), hors biomasse.
  _stock(i) { const P = this.P; return (P.cap * this.m[i] + P.capV * this.vol[i]) * this.phi[i] + this.res[i] + this.G[i]; }
  // Mort d'une cellule : sa matière (× recycle) et ses stocks passent à la réserve des voisines vivantes.
  mourir(i) {
    const P = this.P, { off, alive, res } = this; let nb = 0;
    for (let d = 0; d < 8; d++) if (alive[i + off[d]]) nb++;
    const bio = P.eM * this.m[i], stocks = this._stock(i);
    if (nb === 0) this.aPerte += bio + stocks;
    else { this.aRecycle += P.recycle * bio; const part = (P.recycle * bio + stocks) / nb; for (let d = 0; d < 8; d++) { const j = i + off[d]; if (alive[j]) res[j] += part; } this.aPerte += (1 - P.recycle) * bio; }
    this.remove(i);
  }
  // Coupe : détruit les cellules à moins de « rayon » du segment (x0,y0)-(x1,y1). La matière est perdue ; la plaie ne laisse pas de mucus.
  couper(x0, y0, x1, y1, rayon = 1.5) {
    const W = this.W, P = this.P; let tue = 0; const dx = x1 - x0, dy = y1 - y0, L2 = dx * dx + dy * dy;
    for (let a = this.n - 1; a >= 0; a--) { const i = this.list[a], x = i % W, y = (i / W) | 0;
      let t = L2 > 0 ? ((x - x0) * dx + (y - y0) * dy) / L2 : 0; t = Math.max(0, Math.min(1, t));
      const ex = x - x0 - t * dx, ey = y - y0 - t * dy; if (ex * ex + ey * ey > rayon * rayon) continue;
      this.aPerte += P.eM * this.m[i] + this._stock(i); this.remove(i); this.slime[i] = 0; tue++; }
    return tue;
  }
  // Stocks de sucre (pour la comptabilité) : mobile, réserve, points de croissance, biomasse (en équivalent sucre).
  stocks() { const P = this.P, { list, n, m, phi, res, G, vol } = this; let mob = 0, rs = 0, g = 0, bio = 0;
    for (let a = 0; a < n; a++) { const i = list[a]; mob += (P.cap * m[i] + P.capV * vol[i]) * phi[i]; rs += res[i]; g += G[i]; bio += P.eM * m[i]; }
    return { mobile: mob, reserve: rs, G: g, biomasse: bio, total: mob + rs + g + bio }; }

  // y = A·x (diagonale + laplacien pondéré par les conductances)
  _mul(x, y) {
    const { list, eI, eJ, eg, diag } = this, n = this.n, nE = this.nE;
    for (let a = 0; a < n; a++) { const i = list[a]; y[i] = diag[i] * x[i]; }
    for (let e = 0; e < nE; e++) { const i = eI[e], j = eJ[e], f = eg[e] * (x[i] - x[j]); y[i] += f; y[j] -= f; }
  }

  step() {
    if (!this.pret) this.preparer();
    const P = this.P, dt = P.dt, tick = this.tick;
    const { list, alive, wall, m, phi, res, G, food, foodP, D, Q, Qm, imp, eS, eI, eJ, eg, off, front, dirige, bdir, score, noise, pref, odeur, slime, nv, blk,
      use, uP, sup, vol, dmx, imx, sat, mC, ne0, diag, rhs, dj, dem, demT, kc, gd, gref, krv, psiE, Cc, jP, tFeu, onde, puits } = this;
    const n = this.n, per = P.periode | 0;

    // ---------- 0. pouls : le cœur bat, l'onde gagne les voisines non réfractaires ----------
    if (tick % per === 0) {
      let c = this.coeur; if (c < 0 || !alive[c]) c = this._replacerCoeur();
      if (c >= 0) { tFeu[c] = tick; this.fA[this.nA++] = c; }
    }
    for (let s = 0; s < P.vOnde; s++) {
      const fA = this.fA, fB = this.fB, nA = this.nA; let nB = 0;
      for (let a = 0; a < nA; a++) { const i = fA[a]; if (!alive[i]) continue;
        for (let d = 0; d < 8; d++) { const j = i + off[d]; if (alive[j] && tick - tFeu[j] >= P.refract) { tFeu[j] = tick; fB[nB++] = j; } } }
      this.fA = fB; this.fB = fA; this.nA = nB;
    }
    if (tick % P.epoque === 0 && tick > 0) this._bruit();

    // ---------- 1. pointes : meilleur voisin libre (un quart des cellules à chaque tic) ----------
    const wF = P.wFood, wO = P.wOdeur, wS = P.wSlime, wB = P.wBruit, wI = P.wInertie, sBloc = P.sBloc;
    for (let a = tick & 3; a < n; a += 4) { const i = list[a];
      if (nv[i] === 8) { front[i] = 0; continue; }
      let best = -1e9, bd = 0; const di = this.dir[i], ai = di < 8 ? ANG[di] : -1;
      for (let d = 0; d < 8; d++) { const j = i + off[d]; if (alive[j] || wall[j]) continue;
        if (slime[j] > sBloc && pref[j] <= 0 && food[j] <= 0 && odeur[j] <= 0) continue;
        let sc = pref[j] + wO * odeur[j] - wS * slime[j] + wB * noise[j]; if (food[j] > 0) sc += wF;
        if (ai >= 0) { let da = ANG[d] - ai; if (da < 0) da = -da; if (da > 4) da = 8 - da; sc += da === 0 ? wI : da === 1 ? 0.5 * wI : da >= 3 ? -wI : 0; }
        if (sc > best) { best = sc; bd = d; } }
      if (best < -1e8) { front[i] = 0; continue; }
      front[i] = 1; score[i] = best; bdir[i] = bd; dirige[i] = pref[i + off[bd]] > 0 ? 1 : 0; }

    // ---------- 2. assemblage du système linéaire (implicite en phi) ----------
    const iDt = 1 / dt, cap = P.cap, capV = P.capV, K = P.K, u0 = P.u0, u1 = P.u1, eM = P.eM, iTauM = 1 / P.tauM, capR = P.capR, iTauIn = 1 / P.tauRin, iTauOut = 1 / P.tauRout;
    const pompe = P.pompe, aspire = P.aspire, gainP = 1 - P.coutPompe, mP0 = P.mP0, iMP = 1 / (P.mP1 - P.mP0);
    const wJ = P.wJeune, ageJ = P.ageJeune;
    const seuil = this.smax - (P.width0 + P.width1 * this.phiAvg), phiG = P.phiG, phiX = P.phiX, gRate = P.gRate, gX = P.gX;
    const bS = this.bS, bA = this.bA, bS2 = this.bS2, bA2 = this.bA2; bS2.fill(-1e9); bA2.fill(-1);
    let smaxN = -1e9, phiSum = 0, mSum = 0, tips = 0, tipsX = 0;
    for (let a = 0; a < n; a++) { const i = list[a], mi = m[i], ph = phi[i];
      const age = tick - tFeu[i], w = age < per ? onde[age] : age < 2 * per ? onde[age - per] : 0;
      const Cm = cap * mi + capV * vol[i], C = Cm * iDt; Cc[i] = Cm;
      const d0 = u0 * mi + u1 * vol[i], dT = mC[i] > mi ? eM * (mC[i] - mi) * iTauM : 0; dem[i] = d0; demT[i] = dT;
      const iK = 1 / (K + ph), c = (d0 + dT) * iK; kc[i] = iK;
      let aG = 0, pr = 0;
      if (front[i]) { const sc = score[i];
        if (dirige[i]) { if (sc > smaxN) smaxN = sc; if (sc >= seuil && ph > phiG) { aG = gRate; pr = phiG; tips++; } }
        else if (ph > phiX) { const b = blk[i]; if (bA[b] === i) { aG = gX; pr = phiX; tipsX++; }
          // élection de l'exploratrice du bloc : les cellules jeunes sont favorisées (le pseudopode qui avance garde le rôle)
          const ag = tick - ne0[i], sx = ag < ageJ ? sc + wJ * (1 - ag / ageJ) : sc; if (sx > bS2[b]) { bS2[b] = sx; bA2[b] = i; } } }
      gd[i] = aG; gref[i] = pr;
      // réserve : échange passif lent ; en systole (w > 0) une masse injecte une part de sa réserve dans les veines
      const cR = capR * mi, psi = res[i] / cR; let kr = cR * (ph < psi ? iTauOut : iTauIn), J = 0;
      if (mi > mP0 && w !== 0) { let fm = (mi - mP0) * iMP; if (fm > 1) fm = 1; if (w > 0) J = pompe * res[i] * w * fm; else kr -= cR * aspire * w * fm; }
      krv[i] = kr; psiE[i] = psi; jP[i] = J;
      const dg = C + c + aG + kr + puits[i]; diag[i] = dg; dj[i] = dg;
      rhs[i] = C * ph + aG * pr + kr * psi + gainP * J;
      phiSum += ph * mi; mSum += mi; }
    // le cœur : puits de surplus (au-dessus de phiC), modulé par le battement
    const hc = this.coeur; let hK = 0;
    if (hc >= 0 && alive[hc] && P.gCoeur > 0 && phi[hc] > P.phiC) { hK = P.gCoeur * (1 + P.pCoeur * onde[tick % per]); diag[hc] += hK; dj[hc] += hK; rhs[hc] += hK * P.phiC; }
    this.tips = tips; this.tipsX = tipsX; this.smax = smaxN; this.phiAvg = mSum > 0 ? phiSum / mSum : 0;
    this.bS = bS2; this.bA = bA2; this.bS2 = bS; this.bA2 = bA;
    const nE = this.nE;
    for (let e = 0; e < nE; e++) { const s = eS[e], g = (s & 2) ? D[s] * 0.7071067811865476 : D[s]; eg[e] = g; dj[eI[e]] += g; dj[eJ[e]] += g; }

    // ---------- 3. gradient conjugué préconditionné (Jacobi), départ à chaud ----------
    // Trois passes par itération : (cellules) direction d et partie diagonale de A·d, (arêtes) partie laplacienne de A·d
    // avec le produit d·A·d = Σ diag·d² + Σ g·(d_i − d_j)², (cellules) mise à jour de phi, du résidu et du préconditionné.
    const r = this.r, z = this.z, dd = this.d, q = this.q, phiS = this.phiS, dphi = this.dphi, ex = P.extrap ? 1 : 0;
    if (ex) for (let a = 0; a < n; a++) { const i = list[a], v = phi[i] + dphi[i]; phi[i] = v > 0 ? v : 0; }
    this._mul(phi, q); let rz = 0, bb = 0;
    for (let a = 0; a < n; a++) { const i = list[a], id = 1 / dj[i]; dj[i] = id; const ri = rhs[i] - q[i]; r[i] = ri; const zi = ri * id; z[i] = zi; dd[i] = zi; rz += ri * zi; bb += rhs[i] * rhs[i] * id; }
    let it = 0, be = 0; const stop = P.tol * P.tol * (bb + 1e-30), maxIt = P.maxIt;
    while (it < maxIt && rz > stop) {
      let dq = 0;
      for (let a = 0; a < n; a++) { const i = list[a], di = z[i] + be * dd[i]; dd[i] = di; const y = diag[i] * di; q[i] = y; dq += y * di; }
      for (let e = 0; e < nE; e++) { const i = eI[e], j = eJ[e], x = dd[i] - dd[j], f = eg[e] * x; q[i] += f; q[j] -= f; dq += f * x; }
      const al = rz / dq; let rz2 = 0;
      for (let a = 0; a < n; a++) { const i = list[a]; phi[i] += al * dd[i]; const ri = r[i] - al * q[i]; r[i] = ri; const zi = ri * dj[i]; z[i] = zi; rz2 += ri * zi; }
      be = rz2 / rz; rz = rz2; it++; }
    this.its = it;
    if (ex) for (let a = 0; a < n; a++) { const i = list[a], v = phi[i]; dphi[i] = this.ne0[i] < tick ? v - phiS[i] : 0; phiS[i] = v; }

    // ---------- 4. bilans locaux : consommation, épaississement, absorption, pointes, réserve ----------
    const ext = P.ext * dt, perteP = (1 - gainP) * dt;
    let aExt = 0, aBrule = 0, aPuits = 0, aRogne = 0, bxS = 0, byS = 0; const W = this.W;
    const phH = hK > 0 && phi[hc] > 0 ? phi[hc] : 0;   // concentration au cœur avant la correction du résidu
    // Le résidu r du solveur est le défaut de bilan de chaque cellule : on le rend au stock mobile (phi += r·dt/C),
    // si bien que la comptabilité du sucre est exacte quel que soit le nombre d'itérations.
    for (let a = 0; a < n; a++) { const i = list[a]; let ph = phi[i]; if (ph < 0) { aRogne -= ph * diag[i] * dt; ph = 0; }
      phi[i] = ph + r[i] * dt / Cc[i];
      const s = ph * kc[i]; sat[i] = s < 1 ? s : 1;
      aBrule += dem[i] * s * dt;
      if (demT[i] > 0) m[i] += s * demT[i] * dt / eM;
      let u = 0;
      const ag = gd[i]; if (ag > 0) { const c = ag * (ph - gref[i]) * dt; let g = G[i] + c; if (g < 0) { aRogne -= g; g = 0; } G[i] = g; if (c > 0) u += c * iDt; }
      const J = jP[i]; if (J > 0) aBrule += perteP * J;
      let rs = res[i] + (krv[i] * (ph - psiE[i]) - J) * dt; if (rs < 0) { aRogne -= rs; rs = 0; }
      // absorption : le tissu posé sur un grain remplit sa réserve, d'autant moins vite qu'elle est pleine (satiété)
      if (food[i] > 0) { let x = ext * (1 - psiE[i] / foodP[i]); if (x > 0) { if (x > food[i]) x = food[i]; food[i] -= x; rs += x; aExt += x; u += x * iDt; bxS += x * (i % W); byS += x * ((i / W) | 0); } }
      res[i] = rs;
      const pz = puits[i]; if (pz > 0) { aPuits += pz * ph * dt; u += pz * ph; }
      uP[i] = use[i]; use[i] = u; vol[i] = 0; dmx[i] = 0; imx[i] = 0; sup[i] = 0; }
    if (hK > 0) { const liv = hK * (phH - P.phiC); this.aCoeur += liv * dt; this.livre = liv; if (liv > 0) use[hc] += liv; } else this.livre = 0;
    this.aExt += aExt; this.aBrule += aBrule; this.aPuits += aPuits; this.aRogne += aRogne;
    { const kB = dt / P.tauBary; this.bx += kB * (bxS - this.bx); this.by += kB * (byS - this.by); this.bw += kB * (aExt - this.bw); }   // barycentre lissé de l'absorption

    // ---------- 5. flux, adaptation des veines (Tero), empreinte, usage ----------
    const demi = P.demiVeines ? 1 : 0, par = tick & 1, pas = demi ? 2 * dt : dt, sD = this.sD;
    const kQ = dt / P.tauQ, kUp = pas / P.tauUp, kDown = pas / P.tauDown, kImp = P.kImp, kI = pas / P.tauImp, kO = pas / P.tauOubli, Dimp = P.Dimp, Dmin = P.Dmin, Dmax = P.Dmax, iQh = 1 / P.Qh;
    const mc = this.muCode, mInt = mc >> 3, mH = (mc & 4) !== 0, mQ = (mc & 2) !== 0, mE = (mc & 1) !== 0, mRac = (mc & 7) !== 0;
    for (let e = 0; e < nE; e++) { const s = eS[e], i = eI[e], j = eJ[e]; let Dv = D[s];
      let f = eg[e] * (phi[i] - phi[j]); let qm = Qm[s]; qm += kQ * (f - qm); Qm[s] = qm; if (f < 0) f = -f; Q[s] = f;
      const hf = qm < 0 ? -0.5 * qm : 0.5 * qm; use[i] += hf; use[j] += hf;
      if (uP[j] > sup[i]) sup[i] = uP[j]; if (uP[i] > sup[j]) sup[j] = uP[i];
      let im = imp[s];
      if (demi === 0 || ((s ^ par) & 1) === 0) {
        // u^mu par produits de racines carrées (mu multiple de 1/8)
        const u = f * iQh; let p = mInt === 0 ? 1 : mInt === 1 ? u : u * u;
        if (mRac) { const r1 = Math.sqrt(u); if (mH) p *= r1; if (mQ || mE) { const r2 = Math.sqrt(r1); if (mQ) p *= r2; if (mE) p *= Math.sqrt(r2); } }
        const T = Dmin + Dmax * p / (1 + p);
        if (T > Dv) Dv += kUp * (T - Dv); else Dv += kDown * (T - Dv) / (1 + kImp * im);
        const x = Dv / (Dv + Dimp); im += (x > im ? kI : kO) * (x - im); imp[s] = im; D[s] = Dv;
        sD[s] = Math.sqrt(Dv) * ((s & 2) ? 0.7071067811865476 : 0.5); }
      const sq = sD[s]; vol[i] += sq; vol[j] += sq;
      if (Dv > dmx[i]) dmx[i] = Dv; if (Dv > dmx[j]) dmx[j] = Dv; if (im > imx[i]) imx[i] = im; if (im > imx[j]) imx[j] = im; }

    // ---------- 6. tissu : suit l'usage, se résorbe sans usage (recyclage), se digère dans la faim ----------
    const kM = dt / P.tauM, use0 = P.use0, useH = P.useH, kGa = P.kGaine, qGa = P.qGaine, pV = P.pV, Dprot = P.Dprot, DprotH = P.DprotH, recy = P.recycle, pI = P.pI, sLow = P.sLow, kFaim = P.kFaim * dt, mAlim = P.mAlim;
    let aPerte = 0, aBr2 = 0, aRec = 0;
    for (let a = 0; a < n; a++) { const i = list[a]; let mi = m[i];
      let s = use[i]; const g = kGa * (sup[i] - qGa); if (g > s) s = g; s -= use0;
      let t = s > 0 ? s / (useH + s) : 0;
      const v = dmx[i] - Dprot; if (v > 0) { const pv = pV * v / (DprotH + v); if (pv > t) t = pv; }
      const pim = pI * imx[i]; if (pim > t) t = pim;
      if (food[i] > 0 && t < mAlim) t = mAlim;
      mC[i] = t;
      if (t < mi) { const dm = (mi - t) * kM; mi -= dm; res[i] += recy * eM * dm; aRec += recy * eM * dm; aPerte += (1 - recy) * eM * dm; }
      if (sat[i] < sLow) { const dm = kFaim * (1 - sat[i] / sLow) * mi; mi -= dm; aBr2 += eM * dm; }
      m[i] = mi; phi[i] *= Cc[i] / (cap * mi + capV * vol[i]); }
    this.aPerte += aPerte; this.aBrule += aBr2; this.aRecycle += aRec;

    // ---------- 7. croissance : une pointe qui a accumulé le prix d'une cellule la crée ----------
    const gCost = eM * P.m0;
    for (let a = 0; a < n; a++) { const i = list[a]; if (G[i] < gCost || !front[i]) continue;
      const d = bdir[i], j = i + off[d]; if (alive[j] || wall[j]) { front[i] = 0; continue; }
      const reste = G[i] - gCost; G[i] = 0; this.add(j, P.m0); this.dir[j] = d; G[j] = reste;
      const Ci = cap * m[i] + capV * vol[i], Cj = cap * P.m0, pm = Ci * phi[i] / (Ci + Cj); phi[i] = pm; phi[j] = pm; }

    // ---------- 8. mort (avec recyclage vers les voisines) ----------
    const mMort = P.mMort;
    for (let a = this.n - 1; a >= 0; a--) { const i = list[a]; if (m[i] > mMort) continue; this.mourir(i); }

    // ---------- 9. toutes les secondes : mucus qui s'efface, cœur affamé qui se déplace d'une cellule (vers le barycentre de l'absorption) ----------
    if (tick % 10 === 9) { const N = this.N; for (let i = 0; i < N; i++) if (slime[i] > 0) slime[i] *= 0.995; this._deplacerCoeur(); }
    this.t += dt; this.tick++;
  }

  // Un cœur affamé (presque plus de surplus chez lui) se déplace d'une cellule par seconde à travers le corps. Règle par défaut (coeurMobile = 3) :
  // vers le barycentre lissé de l'absorption de nourriture (le cœur suit le corps qui migre). Variantes : 1 = vers la voisine d'où vient le plus grand
  // flux net entrant (flux lissé Qm) ; 2 = vers la voisine la plus riche en phi (ancienne règle).
  _deplacerCoeur() { const c = this.coeur, P = this.P; if (c < 0 || !this.alive[c] || !P.coeurMobile) return; const { off, offk, alive, phi, Qm, ePos, W } = this;
    if (phi[c] - P.phiC >= P.faimCoeur) return; let b = c;
    if (P.coeurMobile === 3) { if (this.bw <= 0) return; const tx = this.bx / this.bw, ty = this.by / this.bw; let bd = (c % W - tx) * (c % W - tx) + (((c / W) | 0) - ty) * (((c / W) | 0) - ty);
      for (let d = 0; d < 8; d++) { const j = c + off[d]; if (!alive[j]) continue; const dx = j % W - tx, dy = ((j / W) | 0) - ty, dd = dx * dx + dy * dy; if (dd < bd) { bd = dd; b = j; } } }
    else if (P.coeurMobile === 2) { let bp = phi[c]; for (let d = 0; d < 8; d++) { const j = c + off[d]; if (alive[j] && phi[j] > bp) { bp = phi[j]; b = j; } } }
    else { let bq = 0;
      for (let k = 0; k < 4; k++) { const sF = 4 * c + k, j = c + offk[k]; if (ePos[sF] >= 0 && -Qm[sF] > bq) { bq = -Qm[sF]; b = j; }
        const h = c - offk[k], sB = 4 * h + k; if (ePos[sB] >= 0 && Qm[sB] > bq) { bq = Qm[sB]; b = h; } } }
    this.coeur = b; }
  // Si le cœur est mort : il renaît sur la cellule vivante aux plus grosses veines.
  _replacerCoeur() { const { list, n, vol } = this; let b = -1, bv = -1; for (let a = 0; a < n; a++) { const i = list[a]; if (vol[i] > bv) { bv = vol[i]; b = i; } } this.coeur = b; return b; }

  // Empreinte entière de l'état (déterminisme) : mélange des bits de phi, m, res, G, D, imp, food, slime et de l'ordre des cellules.
  empreinte() {
    let h = 0x811C9DC5 ^ this.tick; const mix = v => { h = Math.imul(h ^ v, 0x01000193); h ^= h >>> 15; };
    const { list, n, eS, nE } = this;
    const vues = this._vues || (this._vues = ['phi', 'm', 'res', 'G', 'food', 'slime'].map(k => new Int32Array(this[k].buffer)));
    const vD = this._vD || (this._vD = new Int32Array(this.D.buffer)), vI = this._vI || (this._vI = new Int32Array(this.imp.buffer));
    mix(n); mix(nE); mix(this.coeur);
    for (let a = 0; a < n; a++) { const i = list[a]; mix(i); for (let k = 0; k < 4; k++) { const v = vues[k]; mix(v[2 * i]); mix(v[2 * i + 1]); } mix(this.tFeu[i]); }
    for (let e = 0; e < nE; e++) { const s = eS[e]; mix(s); mix(vD[2 * s]); mix(vD[2 * s + 1]); mix(vI[2 * s]); mix(vI[2 * s + 1]); }
    const N = this.N; for (let k = 4; k < 6; k++) { const v = vues[k]; for (let i = 0; i < 2 * N; i++) if (v[i] !== 0) mix(v[i] ^ i); }
    return h >>> 0;
  }
}
