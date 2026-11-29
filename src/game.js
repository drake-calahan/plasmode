// Logique de partie : espèces, nœuds, capture, connectivité des veines, naissances, IA rivales, capacités.
import { SIM_W, SIM_H, LOW_W, LOW_H, MAX_SRC, MAX_WILL, MAX_LIGHT, SPAWN_N, MAX_TOX, setWorld } from './sim.js';
import { RIVALS } from './levels.js';
import { Hosts } from './hosts.js';

export const PALETTES = [
  { name: 'or',      deep: [0.26, 0.09, 0.00], mid: [1.00, 0.60, 0.05], hot: [1.00, 0.95, 0.62], css: '#ffb21a' },
  { name: 'cyan',    deep: [0.00, 0.07, 0.24], mid: [0.05, 0.62, 1.00], hot: [0.72, 0.97, 1.00], css: '#2fb4ff' },
  { name: 'magenta', deep: [0.24, 0.00, 0.13], mid: [1.00, 0.10, 0.52], hot: [1.00, 0.76, 0.90], css: '#ff3a94' },
  { name: 'vert',    deep: [0.00, 0.20, 0.06], mid: [0.32, 1.00, 0.26], hot: [0.86, 1.00, 0.72], css: '#62f24c' },
];

export const PHAGE_PALETTE = { name: 'phage', deep: [0.10, 0.00, 0.16], mid: [0.78, 0.22, 1.00], hot: [1.00, 0.86, 1.00], css: '#c86bff' };

export function baseTraits() {
  return {
    speed: 62, sensorDist: 11, sensorAngle: 0.55, turn: 0.42,
    attack: 1, tough: 1, hunger: 0.085, repel: 0.6,
    scent: 0.9, jitter: 0.12, resist: 1, regen: 0.7,
    loss: 0.980, decay: 0.90, dep: 0.11, sat: 1.3, fertility: 0.10, capBase: 30000, nodeBonus: 1,
    willPower: 0.62, willRadius: 150, obedience: 0.55,
  };
}

// le phage : pas de cœur, pas de nœuds ; il suit la piste des autres, s'en nourrit et convertit ce qu'il tue
export const PHAGE_TRAITS = { speed: 76, sensorDist: 12, sensorAngle: 0.6, turn: 0.5, attack: 1.3, tough: 9, hunger: 0.42, repel: -1.6,
  scent: 0, jitter: 0.22, resist: 0.6, regen: 1.15, sat: 3, fertility: 0, capBase: 0, flowObey: 0 };

let CELL = SIM_W / LOW_W;   // côté d'une cellule de la grille basse résolution, en unités de monde (change avec l'échelle)

export class Game {
  constructor(sim) {
    this.sim = sim;
    this.listeners = [];
    this.P = {
      dt: 1 / 60, time: 0, spawnP: 0,
      traitA: new Float32Array(16), traitB: new Float32Array(16), traitC: new Float32Array(16),
      wills: new Float32Array(MAX_WILL * 4), willsB: new Float32Array(MAX_WILL * 4), willN: 0,
      lights: new Float32Array(MAX_LIGHT * 4), lightsB: new Float32Array(MAX_LIGHT * 4), lightN: 0,
      toxins: new Float32Array(MAX_TOX * 4), toxinsB: new Float32Array(MAX_TOX * 4), toxinN: 0,
      kind: new Float32Array(4), phageConv: 0.45, phageLife: 16, eyes: new Float32Array(18), eyeN: 0, front: [0, 0],
      doom: new Float32Array(4),
      src: new Float32Array(MAX_SRC * 4), srcN: 0,
      nodes: new Float32Array(MAX_SRC * 4), nodeN: 0,
      loss: new Float32Array(4), decay: new Float32Array(4), dep: new Float32Array(4),
      strokes: [], wipes: [], flowDecay: 0.994, flowP: new Float32Array(12),
      diff: 0.42, scentRange: 48, nutrIters: 3, sat: new Float32Array([1.3, 1.3, 1.3, 1.3]), combat: 3.0,
    };
    this.hosts = new Hosts(this);
    this.reach = new Uint8Array(LOW_W * LOW_H);
    this.queue = new Int32Array(LOW_W * LOW_H);
    this.species = [];
    this.nodes = [];
    this.lights = [];
    this.toxins = [];
    this.playerWill = { x: SIM_W / 2, y: SIM_H / 2, mode: 0, radius: 150 };
    this.time = 0;
    this.state = 'idle';
    this.agentScale = sim.N / 1048576;   // agents réels par unité de matière
  }

  on(fn) { this.listeners.push(fn); }
  // couleur et nom d'une espèce dans la boîte en cours (le phage et certaines boîtes ont les leurs)
  pal(s) {
    if (this.species[s] && this.species[s].phage) return PHAGE_PALETTE;
    if (s === 0 && this.playerPal && !(this.level && this.level.demo)) return this.playerPal;   // la souche du joueur change de teinte en mutant
    return (this.level && this.level.palette && this.level.palette[s]) || PALETTES[s];
  }
  nameOf(s) {
    if (s === 0) return 'Toi';
    if (this.species[s] && this.species[s].phage) return 'Phage';
    if (this.level && this.level.names && this.level.names[s]) return this.level.names[s];
    const rv = this.level && this.level.rivals && this.level.rivals[s];
    return rv && RIVALS[rv.kind] ? RIVALS[rv.kind].name : ['Toi', 'Azur', 'Carmin', 'Lichen'][s];
  }
  emit(type, data = {}) { for (const f of this.listeners) f(type, data); }

  // level : { walls(ctx), nodes:[{x,y,v,r}], hearts:[{x,y,s}], rivals:{s:{persona, traits}}, lights:[...] }
  load(level, playerTraits) {
    this.level = level;
    setWorld(level.world || 1); CELL = SIM_W / LOW_W;
    this.time = 0; this.state = 'playing'; this.tick = 0; this.result = null;
    this.species = [];
    for (let s = 0; s < 4; s++) {
      const heart = level.hearts.find(h => h.s === s);
      const tr = baseTraits();
      if (s === 0 && playerTraits) Object.assign(tr, playerTraits);
      if (s === 0 && level.traits) Object.assign(tr, level.traits);
      const rv = level.rivals && level.rivals[s];
      if (rv && rv.traits) Object.assign(tr, rv.traits);
      if (s > 0 && !level.demo) {
        const k = this.difficulty ?? 1;   // 0 douce, 1 normale, 2 féroce
        tr.fertility *= [0.78, 1, 1.2][k]; tr.attack *= [0.9, 1, 1.1][k]; tr.capBase *= [0.85, 1, 1.12][k];
        // après chaque défaite sur une boîte, les rivales y sont un peu moins vives (jusqu'à quatre crans)
        const ease = Math.min(4, this.ease || 0);
        tr.fertility *= 1 - 0.07 * ease; tr.attack *= 1 - 0.05 * ease;
        // les rivales mutent elles aussi, boîte après boîte
        const tier = this.tier || 0;
        tr.attack *= 1 + 0.03 * tier; tr.tough *= 1 + 0.03 * tier; tr.fertility *= 1 + 0.035 * tier; tr.capBase *= 1 + 0.03 * tier;
      }
      const isPhage = !!level.phage && level.phage.s === s && !heart;
      if (isPhage) Object.assign(tr, PHAGE_TRAITS, level.phage.traits || {});
      this.species.push({ s, active: !!heart || isPhage, alive: !!heart || isPhage, phage: isPhage, traits: tr, count: 0, cap: 0, doom: 0,
        ai: (s > 0 || level.demo) && heart ? makeAI({ ...(rv || {}), ...(level.organsAI || (this.tier || 0) >= 3 ? {} : { organs: null }), ...(s > 0 && !level.demo ? { delay: ((rv && rv.delay) ?? 6) + [5, 0, -2][this.difficulty ?? 1], heartAfter: ((rv && rv.heartAfter) ?? 75) + [45, 0, -30][this.difficulty ?? 1], ...((this.difficulty ?? 1) === 2 ? { push: { every: 42, dur: 11 } } : {}) } : {}) }) : null, will: [], boost: 1, surge: 0, peak: 0 });
    }
    this.nodes = [];
    for (const h of level.hearts) this.nodes.push({ x: h.x, y: h.y, r: 26, v: h.v || 14000, owner: h.s, home: h.s, isHeart: true,
      prog: 0, capBy: -1, connected: true, reserve: 1, phase: Math.random() * 6.28, dens: [0, 0, 0, 0] });
    // n.o : nœud déjà tenu par une colonie au début de la boîte
    for (const n of level.nodes) this.nodes.push({ x: n.x, y: n.y, r: n.r || 17, v: n.v || 16000, owner: n.o ?? -1, home: -1, isHeart: false,
      prog: 0, capBy: -1, connected: n.o !== undefined, reserve: n.o !== undefined ? 1 : 0, pre: n.o !== undefined, exit: !!n.exit, kyste: !!n.kyste, rack: !!n.rack, station: !!n.station, vent: n.vent || 0, carnet: !!n.carnet, phase: Math.random() * 6.28, dens: [0, 0, 0, 0] });
    // level.pre : [x, y, espèce] désigne des nœuds déjà tenus au début de la boîte
    for (const [px, py, po] of (level.pre || [])) {
      const n = this.nodes.find(m => !m.isHeart && Math.abs(m.x - px) < 2 && Math.abs(m.y - py) < 2);
      if (n) { n.owner = po; n.connected = true; n.reserve = 1; n.pre = true; }
    }
    this.lights = (level.lights || []).map(l => ({ ...l }));
    this.toxins = [];
    this.bursts = [];   // naissances ponctuelles hors plafond : spores, foyers de phage
    this.spores = [];   // volées de sporange en vol
    this.amoebas = (level.amoebas || []).map(a => ({ x: a.x, y: a.y, vx: 0, vy: 0, r: a.r || 34, indig: 0, phase: Math.random() * 6.28, t: 0 }));
    this.P.dark = !!level.dark;
    // le laborantin : il entre à level.man.at secondes par level.man.door, et traque ce que le joueur a de plus dense
    this.men = []; this.menCfg = (level.men || (level.man ? [level.man] : [])).map(c => ({ ...c, came: false })); this.manGone = false; this.man = null; this.takenAt = undefined; this.escaped = false; this._hrT = -9;
    this.flowDirty = [false, false, false, false]; this.memoT = 0;
    for (const n of this.nodes) { n.organ = null; n.growing = 0; n.cdS = 6; n.memo = null; }
    this.cd = { surge: 0, toxin: 0, bud: 0 };
    this.buds = [];
    this.goalT = 0;
    this.band = 1;
    this.fled = false;
    this.warnings = [];
    this.history = []; this.histStep = 1; this.histNext = 1;   // instantanés de densité pour l'accéléré de fin de boîte
    const ev0 = level.events || {};
    this.ev = { sugarN: 0, sugarT: (ev0.sugar || 60) * 0.75, antiT: (ev0.antibiotic || 60) * 0.9, phageT: ev0.phage ? (ev0.phage.at ?? 40) : 1e9, phageN: 0, amoebaT: ev0.amoeba ? (ev0.amoeba.at ?? 30) : 1e9, amoebaN: 0 };
    this.combat = 0; this.danger = 0;
    this.unlock = level.unlock || ['attract', 'repel', 'surge', 'toxin'];
    // murs
    const c = document.createElement('canvas'); c.width = SIM_W; c.height = SIM_H;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, SIM_W, SIM_H);
    level.walls(ctx, SIM_W, SIM_H);
    const c2 = document.createElement('canvas'); c2.width = SIM_W; c2.height = SIM_H;
    const ctx2 = c2.getContext('2d');
    ctx2.fillStyle = '#000'; ctx2.fillRect(0, 0, SIM_W, SIM_H);
    ctx2.filter = 'blur(2.5px)';
    ctx2.drawImage(c, 0, 0);
    this.sim.clear();
    this.sim.setWalls(c2);
    this.wallData = ctx.getImageData(0, 0, SIM_W, SIM_H).data;
    // zones de température (laboratoire) : dessinées à basse résolution, rouge = froid, vert = chaud
    if (level.zones) {
      const zc = document.createElement('canvas'); zc.width = SIM_W / 4; zc.height = SIM_H / 4;
      const zx = zc.getContext('2d'); zx.fillStyle = '#000'; zx.fillRect(0, 0, zc.width, zc.height);
      zx.scale(0.25, 0.25); zx.globalCompositeOperation = 'lighter'; level.zones(zx);
      const zb = document.createElement('canvas'); zb.width = zc.width; zb.height = zc.height;
      const zbx = zb.getContext('2d'); zbx.filter = 'blur(6px)'; zbx.drawImage(zc, 0, 0);
      this.sim.setZones(zb);
    } else this.sim.setZones(null);
    this.buildWallGrid();
    this.hosts.reset(level);
    this.updateCaps();
    this.emit('load', { level });
  }

  buildWallGrid() {
    // grille basse résolution de la roche, pour l'IA (chemins) et la connectivité
    const g = this.wallGrid = new Uint8Array(LOW_W * LOW_H);
    for (let j = 0; j < LOW_H; j++) for (let i = 0; i < LOW_W; i++) {
      let n = 0;
      for (let y = 1; y < CELL; y += 3) for (let x = 1; x < CELL; x += 3)
        { const o = ((j * CELL + y) * SIM_W + i * CELL + x) * 4; if (this.wallData[o] > 127 || this.wallData[o + 1] > 127) n++; }   // roche ou sel : l'IA contourne
      g[j * LOW_W + i] = n >= 5 ? 1 : 0;
    }
    // les flaques de lumière fixes (réverbères) : la matière n'y passe pas, les chemins les contournent
    for (const l of this.lights) if (l.half > 3 && !l.update) {
      const rc = Math.ceil(l.range * 0.9 / CELL), ci = Math.floor(l.x / CELL), cj = Math.floor(l.y / CELL);
      for (let dj = -rc; dj <= rc; dj++) for (let di = -rc; di <= rc; di++) { const i = ci + di, j = cj + dj; if (i >= 0 && j >= 0 && i < LOW_W && j < LOW_H && di * di + dj * dj <= rc * rc) g[j * LOW_W + i] = 1; }
    }
    this.buildPaths();
  }

  // distances de marche entre nœuds (BFS sur la grille) ; refait quand un nœud apparaît
  buildPaths() {
    const g = this.wallGrid;
    const N = this.nodes.length;
    this.pathDist = [];
    for (let a = 0; a < N; a++) {
      let dist = this.nodes[a].distField;
      if (!dist) {
        dist = new Float32Array(LOW_W * LOW_H).fill(1e9);
        const q = this.queue; let qh = 0, qt = 0;
        const ci = Math.min(LOW_W - 1, Math.floor(this.nodes[a].x / CELL)), cj = Math.min(LOW_H - 1, Math.floor(this.nodes[a].y / CELL));
        dist[cj * LOW_W + ci] = 0; q[qt++] = cj * LOW_W + ci;
        while (qh < qt) {
          const k = q[qh++], i = k % LOW_W, j = (k - i) / LOW_W, d = dist[k] + 1;
          if (i > 0 && !g[k - 1] && dist[k - 1] > d) { dist[k - 1] = d; q[qt++] = k - 1; }
          if (i < LOW_W - 1 && !g[k + 1] && dist[k + 1] > d) { dist[k + 1] = d; q[qt++] = k + 1; }
          if (j > 0 && !g[k - LOW_W] && dist[k - LOW_W] > d) { dist[k - LOW_W] = d; q[qt++] = k - LOW_W; }
          if (j < LOW_H - 1 && !g[k + LOW_W] && dist[k + LOW_W] > d) { dist[k + LOW_W] = d; q[qt++] = k + LOW_W; }
        }
        this.nodes[a].distField = dist;
      }
      this.pathDist.push(this.nodes.map(n => dist[Math.min(LOW_H - 1, Math.floor(n.y / CELL)) * LOW_W + Math.min(LOW_W - 1, Math.floor(n.x / CELL))] * CELL));
    }
  }

  // ---- événements de boîte : gouttes de sucre (nouveau nœud riche) et d'antibiotique (nuage qui tue tout) ----
  freeSpot(minNode = 130) {
    for (let tries = 0; tries < 80; tries++) {
      const x = 120 + Math.random() * (SIM_W - 240), y = 90 + Math.random() * (SIM_H - 180);
      const ci = Math.floor(x / CELL), cj = Math.floor(y / CELL);
      let ok = true;
      for (let dj = -4; dj <= 4 && ok; dj++) for (let di = -4; di <= 4; di++) {
        const i = ci + di, j = cj + dj;
        if (i < 0 || j < 0 || i >= LOW_W || j >= LOW_H || this.wallGrid[j * LOW_W + i]) { ok = false; break; }
      }
      if (!ok) continue;
      if (this.nodes.some(n => Math.hypot(n.x - x, n.y - y) < minNode)) continue;
      if (this.lights.some(l => Math.hypot(l.x - x, l.y - y) < 90)) continue;
      return { x, y };
    }
    return null;
  }
  updateEvents(dt) {
    const ev = this.level.events; if (!ev || this.state !== 'playing') return;
    const E = this.ev;
    if (ev.sugar && E.sugarN < (ev.sugarMax || 3)) {
      E.sugarT -= dt;
      if (E.sugarT <= 0) {
        E.sugarT = ev.sugar * (0.8 + Math.random() * 0.4);
        const p = this.freeSpot(140);
        if (p && this.nodes.length < MAX_SRC - 6) {
          E.sugarN++;
          this.nodes.push({ x: p.x, y: p.y, r: 21, v: 28000, owner: -1, home: -1, isHeart: false, prog: 0, capBy: -1, connected: false, reserve: 0,
            phase: Math.random() * 6.28, dens: [0, 0, 0, 0], sugar: true, organ: null, growing: 0, cdS: 6, memo: null });
          this.buildPaths();
          this.emit('sugar', { x: p.x, y: p.y });
        }
      }
    }
    if (ev.phage && this.species.some(sp => sp.phage)) {
      E.phageT -= dt;
      if (E.phageT <= 0 && E.phageN < (ev.phage.max ?? 99)) {
        E.phageT = (ev.phage.every ?? 60) * (0.8 + Math.random() * 0.4);
        // le foyer naît sur une veine : de préférence chez le joueur, loin de son cœur
        const D = this.sim.density; let best = null, bs = -1;
        const tgt = (E.phageN === 0 && ev.phage.first === 'player') ? 0 : ev.phage.target === 'any' ? -1 : 0;
        for (let t = 0; t < 60; t++) {
          const x = 100 + Math.random() * (SIM_W - 200), y = 80 + Math.random() * (SIM_H - 160);
          const k = (Math.floor(y / CELL) * LOW_W + Math.floor(x / CELL)) * 4;
          const d = tgt < 0 ? D[k] + D[k + 1] + D[k + 2] + D[k + 3] : D[k];
          if (d < 5) continue;
          if (this.nodes.some(n => n.isHeart && Math.hypot(n.x - x, n.y - y) < 170)) continue;
          const sc = Math.min(d, 30) + Math.random() * 10;
          if (sc > bs) { bs = sc; best = { x, y }; }
        }
        if (best) { E.phageN++; this.outbreak(best.x, best.y, ev.phage.n ?? 2200); }
        else E.phageT = 4;
      }
    }
    if (ev.amoeba) {
      E.amoebaT -= dt;
      if (E.amoebaT <= 0 && E.amoebaN < (ev.amoeba.max ?? 3) && this.amoebas.length < 4) {
        E.amoebaT = (ev.amoeba.every ?? 60) * (0.8 + Math.random() * 0.4);
        let p = null;
        for (let t = 0; t < 30 && !p; t++) { const q = this.freeSpot(90); if (q && !this.nodes.some(n => n.isHeart && Math.hypot(n.x - q.x, n.y - q.y) < 260)) p = q; }
        if (p) { E.amoebaN++; this.amoebas.push({ x: p.x, y: p.y, vx: 0, vy: 0, r: 34, indig: 0, phase: Math.random() * 6.28, t: 0 }); this.emit('amoeba', p); }
      }
    }
    if (ev.antibiotic) {
      E.antiT -= dt;
      if (E.antiT <= 0) {
        E.antiT = ev.antibiotic * (0.75 + Math.random() * 0.5);
        // vise de préférence là où il y a de la matière
        let best = null, bd = -1;
        const D = this.sim.density;
        for (let t = 0; t < 14; t++) {
          const x = 140 + Math.random() * (SIM_W - 280), y = 100 + Math.random() * (SIM_H - 200);
          if (this.nodes.some(n => n.isHeart && Math.hypot(n.x - x, n.y - y) < 190)) continue;
          const k = (Math.floor(y / CELL) * LOW_W + Math.floor(x / CELL)) * 4;
          const d = D[k] + D[k + 1] + D[k + 2] + D[k + 3] + Math.random() * 3;
          if (d > bd) { bd = d; best = { x, y }; }
        }
        if (best) { this.warnings.push({ x: best.x, y: best.y, r: 115, t: 0, max: 4.5 }); this.emit('warn', best); }
      }
    }
    for (let i = this.warnings.length - 1; i >= 0; i--) {
      const w = this.warnings[i]; w.t += dt;
      if (w.t >= w.max) { this.warnings.splice(i, 1); this.toxin(w.x, w.y, w.r, 9, 2.6, 6.5); }
    }
  }

  // ---- lecture de la densité : comptes, capture, connectivité ----
  analyse(dt) {
    const D = this.sim.density;
    const counts = [0, 0, 0, 0];
    for (let k = 0; k < D.length; k += 4) { counts[0] += D[k]; counts[1] += D[k + 1]; counts[2] += D[k + 2]; counts[3] += D[k + 3]; }
    for (let s = 0; s < 4; s++) { this.species[s].count = counts[s]; if (counts[s] > this.species[s].peak) this.species[s].peak = counts[s]; }
    // intensité des combats autour du joueur
    let clash = 0;
    for (let k = 0; k < D.length; k += 4) { const e = D[k + 1] + D[k + 2] + D[k + 3]; if (D[k] > 1 && e > 1) clash += Math.min(D[k], e); }
    this.combat += (Math.min(1, clash / 2500) - this.combat) * 0.35;

    // mémoire de la boîte : un instantané basse résolution par seconde (puis de plus en plus espacés)
    if (!this.level.demo && this.state === 'playing' && this.time >= this.histNext) {
      this.histNext = this.time + this.histStep;
      const h = new Uint8Array(D.length);
      for (let k = 0; k < D.length; k++) { const v = D[k] * 3; h[k] = v > 255 ? 255 : v; }
      this.history.push(h);
      if (this.history.length > 420) { this.history = this.history.filter((_, i) => i % 2 === 0); this.histStep *= 2; }
    }

    // connectivité
    for (const sp of this.species) {
      if (!sp.active || !sp.alive || sp.phage) continue;
      const heart = this.nodes.find(n => n.isHeart && n.home === sp.s);
      const reach = this.reach; reach.fill(0);
      const q = this.queue; let qh = 0, qt = 0;
      const s = sp.s, thr = 2.5;
      const hi = Math.floor(heart.x / CELL), hj = Math.floor(heart.y / CELL);
      for (let dj = -2; dj <= 2; dj++) for (let di = -2; di <= 2; di++) {
        const k = (hj + dj) * LOW_W + hi + di; if (k >= 0 && k < reach.length && !reach[k]) { reach[k] = 1; q[qt++] = k; }
      }
      if (s === 0 && this.hosts.on) for (const c of this.hosts.list) if (c.state === 'mine') {
        const ci = Math.floor(c.x / CELL), cj = Math.floor(c.y / CELL);
        for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { const k = (cj + dj) * LOW_W + ci + di; if (k >= 0 && k < reach.length && !reach[k]) { reach[k] = 1; q[qt++] = k; } }
      }
      const flood = () => {
        while (qh < qt) {
          const k = q[qh++], i = k % LOW_W, j = (k - i) / LOW_W;
          for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
            const ni = i + di, nj = j + dj;
            if (ni < 0 || nj < 0 || ni >= LOW_W || nj >= LOW_H) continue;
            const nk = nj * LOW_W + ni;
            if (reach[nk]) continue;
            if (D[nk * 4 + s] >= thr) { reach[nk] = 1; q[qt++] = nk; }
          }
        }
      };
      flood();
      // conduits d'aération : deux bouches tenues par la même colonie sont reliées entre elles, où qu'elles soient
      const vents = this.nodes.filter(n => n.vent && n.owner === s);
      for (let pass = 0; pass < 3 && vents.length > 1; pass++) {
        let grew = false;
        const cellOf = n => Math.floor(n.y / CELL) * LOW_W + Math.floor(n.x / CELL);
        const hit = n => { const c = cellOf(n); for (let dj = -2; dj <= 2; dj++) for (let di = -2; di <= 2; di++) { const k = c + dj * LOW_W + di; if (k >= 0 && k < reach.length && reach[k]) return true; } return false; };
        for (const a of vents) for (const b of vents) {
          if (a === b || a.vent !== b.vent || !hit(a) || hit(b)) continue;
          const c = cellOf(b);
          for (let dj = -2; dj <= 2; dj++) for (let di = -2; di <= 2; di++) { const k = c + dj * LOW_W + di; if (k >= 0 && k < reach.length && !reach[k]) { reach[k] = 1; q[qt++] = k; } }
          grew = true;
        }
        if (!grew) break;
        flood();
      }
      sp.reachCount = qt;
      for (const n of this.nodes) {
        if (n.owner !== s) continue;
        if (n.isHeart && n.home === s) { n.connected = true; continue; }
        if (n.pre && this.time < 30) { n.connected = true; continue; }   // nœuds tenus d'avance : le temps que le réseau les rejoigne
        const ci = Math.floor(n.x / CELL), cj = Math.floor(n.y / CELL);
        let ok = false;
        for (let dj = -2; dj <= 2 && !ok; dj++) for (let di = -2; di <= 2; di++) {
          const k = (cj + dj) * LOW_W + ci + di;
          if (k >= 0 && k < reach.length && reach[k]) { ok = true; break; }
        }
        if (ok !== n.connected) { n.connected = ok; this.emit(ok ? 'reconnect' : 'sever', { node: n }); }
      }
    }

    // capture
    for (const n of this.nodes) {
      const ci = Math.floor(n.x / CELL), cj = Math.floor(n.y / CELL);
      const rc = Math.max(1, Math.round(n.r / CELL));
      const d = n.dens; d[0] = d[1] = d[2] = d[3] = 0;
      for (let dj = -rc; dj <= rc; dj++) for (let di = -rc; di <= rc; di++) {
        const i = ci + di, j = cj + dj;
        if (i < 0 || j < 0 || i >= LOW_W || j >= LOW_H) continue;
        const k = (j * LOW_W + i) * 4;
        d[0] += D[k]; d[1] += D[k + 1]; d[2] += D[k + 2]; d[3] += D[k + 3];
      }
      const tot = d[0] + d[1] + d[2] + d[3];
      let dom = -1, best = 0;
      for (let s = 0; s < 4; s++) if (d[s] > best && !this.species[s].phage) { best = d[s]; dom = s; }
      // étouffé : l'ennemi pèse assez sur le nœud pour bloquer les naissances
      const own = n.owner >= 0 ? d[n.owner] : 0;
      n.choked = n.owner >= 0 && (tot - own) > 40 && (tot - own) > tot * 0.38;
      // siège : la part d'ennemis dans un large anneau autour du nœud étrangle ses naissances
      if (n.owner >= 0) {
        let o2 = 0, t2 = 0;
        for (let s2 = 0; s2 < 4; s2++) { if (!this.species[s2].active) continue; const v = this.presence(s2, n.x, n.y, 112); t2 += v; if (s2 === n.owner) o2 = v; }
        const foe = t2 - o2;
        const sf = foe > 150 ? Math.max(0, Math.min(1, (foe / t2 - 0.3) / 0.45)) : 0;
        // les nœuds reliés desserrent l'étau autour du cœur
        const relief = n.isHeart ? 1 / (1 + 0.28 * this.nodes.reduce((a, m) => a + (m.owner === n.owner && !m.isHeart && m.connected && m.reserve > 0 ? 1 : 0), 0)) : 1;
        n.siege = (n.siege || 0) + (sf * relief - (n.siege || 0)) * 0.3;
      } else n.siege = 0;
      const need = n.isHeart ? 90 : 45;
      // début de boîte : les cœurs sont encore enkystés, rien ne peut les prendre ni les étouffer
      const shielded = n.isHeart && n.home >= 0 && this.time < (this.level.shield ?? 70);
      if (shielded) { n.siege = 0; n.choked = false; }
      const contender = (!shielded && !(n.sterile > 0) && dom >= 0 && dom !== n.owner && best > need && best > tot * 0.6) ? dom : -1;
      // un cœur entouré de ses nœuds reliés résiste : il faut d'abord trancher le corps
      const guard = n.isHeart && n.owner >= 0 ? this.nodes.reduce((a, m) => a + (m.owner === n.owner && !m.isHeart && m.connected && m.reserve > 0 ? 1 : 0), 0) : 0;
      n.guard = guard;
      const big = (this.level.world || 1) > 1 ? 1.8 : 1;
      const capTime = n.isHeart ? Math.min(34, 10 + 3 * guard) : (n.organ === 'epine' && n.growing <= 0 ? 5.2 : 2.6) * big;
      if (contender >= 0) {
        if (n.capBy === contender) {
          n.prog += dt / capTime;
          if (n.prog >= 1) this.capture(n, contender);
        } else {
          n.prog -= dt / capTime * 2;
          if (n.prog <= 0) { n.capBy = contender; n.prog = 0; }
        }
      } else {
        n.prog = Math.max(0, n.prog - dt * 0.35);
        if (n.prog === 0) n.capBy = -1;
      }
      // réserve
      if (n.owner >= 0) {
        if (n.connected) { n.reserve = Math.min(1, n.reserve + dt / 3); n.mature = Math.min(1, (n.mature ?? 1) + dt / ((this.level.world || 1) > 1 ? 50 : 28)); }
        else n.reserve = Math.max(0, n.reserve - dt / 15);
        // épuisé depuis trop longtemps, il n'appartient plus à personne
        if (!n.isHeart && n.reserve <= 0 && !n.pre) { n.lapse = (n.lapse || 0) + dt; if (n.lapse > 22) { const prev = n.owner; n.lapse = 0; n.owner = -1; n.organ = null; n.memo = null; n.growing = 0; n.prog = 0; n.capBy = -1; this.emit('lapse', { node: n, prev }); } }
        else n.lapse = 0;
      }
    }

    this.updateCaps();
    // élastique : les rivales ralentissent un peu quand le joueur est à la peine, accélèrent quand il domine
    {
      let tot = 0, alive = 0;
      for (const sp of this.species) if (sp.active && sp.alive && !sp.phage) { tot += sp.count; alive++; }
      const k = tot > 0 && alive > 1 ? (this.species[0].count / tot) * alive : 1;
      // en retard : les rivales ralentissent ; à égalité ou légère avance : elles accélèrent un peu ; quand le joueur écrase, elles lâchent prise
      const curve = k < 1 ? 0.62 + 0.38 * k : k < 1.1 ? 1 + 0.6 * (k - 1) : Math.max(0.6, 1.06 - 0.9 * (k - 1.1));
      const target = this.level.demo || this.difficulty === 2 ? 1 : Math.max(0.6, curve);
      this.band += (target - this.band) * 0.04;
    }
    // domination : une rivale écrasée depuis longtemps finit par s'effondrer d'elle-même
    if (this.state === 'playing' && !this.level.demo) {
      const me = this.species[0];
      for (const sp of this.species) {
        if (sp.s === 0 || !sp.active || !sp.alive || sp.phage) continue;
        const crushed = this.time > (this.level.shield ?? 70) + 50 && me.count > 2.5 * Math.max(4000, sp.count) && (me.nodeCount || 0) >= 2.5 * Math.max(1, sp.nodeCount || 1);
        const before = sp.despair || 0;
        sp.despair = crushed ? before + dt : Math.max(0, before - dt * 2);
        if (before < 15 && sp.despair >= 15) this.emit('falter', { species: sp.s });
        if (sp.despair >= 45) {
          const heart = this.nodes.find(n => n.isHeart && n.home === sp.s);
          if (heart) this.capture(heart, 0);
        }
      }
    }
    let danger = 0;
    for (const n of this.nodes) if (n.owner === 0 && n.capBy > 0) danger = Math.max(danger, (n.isHeart ? 1 : 0.45) * (0.4 + 0.6 * n.prog));
    this.danger = danger;

    // IA
    for (const sp of this.species) if (sp.ai && sp.alive) sp.ai.think(this, sp, dt);

    // fin de partie
    if (this.state === 'playing') {
      const me = this.species[0];
      const rivals = this.species.filter(sp => sp.s > 0 && sp.active && !sp.phage);
      const rivalsDead = rivals.length > 0 && rivals.every(r => !r.alive);
      const custom = this.level.goal ? this.level.goal(this, dt) : false;
      const noBody = this.hosts.on && this.hosts.heartHp <= 0;
      if (!me.alive || noBody || (this.level.fail && this.level.fail(this))) { this.state = 'lost'; this.emit('lost', { why: noBody ? 'host' : me.alive ? 'fail' : 'heart' }); }
      else if (custom || (rivalsDead && !this.level.noRivalWin) || (!rivals.length && !this.level.goal && this.nodes.every(n => n.owner === 0))) { this.state = 'won'; this.emit('won', {}); }
    }
  }

  updateCaps() {
    for (const sp of this.species) {
      if (!sp.active) continue;
      let cap = sp.alive ? sp.traits.capBase : 0;
      for (const n of this.nodes) if (n.owner === sp.s && !n.isHeart && n.reserve > 0) cap += n.v * sp.traits.nodeBonus * (n.mature ?? 1) * (n.organ ? 0.45 : 1);   // un organe se nourrit sur son nœud
      if (sp.s === 0 && this.hosts.on) for (const c of this.hosts.list) if (c.state === 'mine') cap += c.kind === 'queen' ? 70000 : c.kind === 'soldier' ? 5000 : c.kind === 'person' || c.kind === 'agent' || c.kind === 'man' ? 9000 : 2500;
      sp.cap = cap;
      sp.nodeCount = this.nodes.filter(n => n.owner === sp.s).length;
    }
  }

  capture(n, by) {
    const prev = n.owner;
    if (n.organ) this.emit('organLost', { node: n, organ: n.organ, prev });
    n.organ = null; n.memo = null; n.growing = 0;
    n.owner = by; n.prog = 0; n.capBy = -1; n.connected = true; n.reserve = Math.max(n.reserve * 0.3, 0.35); n.mature = 0.25;
    if (n.isHeart && n.home >= 0 && n.home !== by) {
      const dead = this.species[n.home];
      dead.alive = false; dead.doom = 1.2;
      for (const m of this.nodes) if (m.owner === dead.s && m !== n) { m.owner = -1; m.reserve = 0; m.connected = false; }
      n.home = -1; n.isHeart = false; n.r = 20; n.v = 20000;
      this.emit('eliminated', { species: dead.s, by, node: n });
    } else this.emit('capture', { node: n, by, prev });
  }

  setPlayerWill(x, y, mode, radius, all = false) {
    const w = this.playerWill; w.x = x; w.y = y; w.mode = mode; w.radius = radius; w.all = all;
  }

  // ---- un pas de simulation ----
  step(dt) {
    const P = this.P, sim = this.sim;
    this.time += dt; this.tick++;
    this.updateEvents(dt);
    this.cd.surge = Math.max(0, this.cd.surge - dt); this.cd.toxin = Math.max(0, this.cd.toxin - dt); this.cd.bud = Math.max(0, this.cd.bud - dt);
    if (sim.densityFresh) {
      sim.densityFresh = false;
      // la densité lue est en agents réels : on la ramène en unités de matière
      const inv = 1 / this.agentScale, D = sim.density;
      if (inv !== 1) for (let k = 0; k < D.length; k++) D[k] *= inv;
      this.analyse(5 / 60);
    }

    for (let s = 0; s < 4; s++) {
      const sp = this.species[s], t = sp.traits, b = s * 4;
      const surge = sp.surge > 0 ? 1.0 : 0.0;
      if (sp.surge > 0) sp.surge -= dt;
      P.traitA[b] = t.speed * (1 + 0.9 * surge); P.traitA[b + 1] = t.sensorDist; P.traitA[b + 2] = t.sensorAngle; P.traitA[b + 3] = t.turn;
      P.traitB[b] = t.attack * (1 + 0.6 * surge); P.traitB[b + 1] = t.tough; P.traitB[b + 2] = t.hunger; P.traitB[b + 3] = t.repel;
      P.traitC[b] = t.scent; P.traitC[b + 1] = t.jitter; P.traitC[b + 2] = t.resist; P.traitC[b + 3] = t.regen;
      P.loss[s] = t.loss; P.decay[s] = t.decay; P.dep[s] = t.dep * sim.R * sim.R / this.agentScale;
      P.doom[s] = sp.doom; P.sat[s] = t.sat; P.kind[s] = sp.phage ? 1 : 0;
    }

    // volontés
    let wn = 0;
    const pw = this.playerWill;
    if (pw.mode !== 0 && this.species[0].alive) {
      const t = this.species[0].traits;
      P.wills[0] = pw.x; P.wills[1] = pw.y; P.wills[2] = pw.mode * t.willPower; P.wills[3] = pw.radius;
      P.willsB[0] = 0; P.willsB[1] = pw.mode > 0 ? 1.7 : 1.7; P.willsB[2] = Math.min(18, pw.radius * 0.12); P.willsB[3] = pw.all ? 1 : t.obedience;
      wn = 1;
    }
    for (const sp of this.species) {
      if (!sp.ai || !sp.alive) continue;
      for (const w of sp.will) {
        if (wn >= MAX_WILL) break;
        const b = wn * 4;
        P.wills[b] = w.x; P.wills[b + 1] = w.y; P.wills[b + 2] = w.str; P.wills[b + 3] = w.r;
        P.willsB[b] = sp.s; P.willsB[b + 1] = w.boost ?? 1.35; P.willsB[b + 2] = Math.min(18, w.r * 0.1); P.willsB[b + 3] = w.frac ?? sp.traits.obedience;
        wn++;
      }
    }
    P.willN = wn;

    // lampes
    let ln = 0;
    for (const l of this.lights) {
      if (ln >= MAX_LIGHT) break;
      if (l.update) l.update(l, this.time, dt);
      const b = ln * 4;
      P.lights[b] = l.x; P.lights[b + 1] = l.y; P.lights[b + 2] = l.angle; P.lights[b + 3] = l.half;
      P.lightsB[b] = l.range; P.lightsB[b + 1] = l.power; P.lightsB[b + 2] = 0; ln++;
    }
    // les pulvérisateurs : un cône de javel par homme, traité comme une lumière mortelle
    for (const mn of this.men) if (mn.spray > 0 && ln < MAX_LIGHT) {
      const b = ln * 4, k = Math.min(1, mn.spray / 0.4) * Math.min(1, (mn.sprayMax - mn.spray) / 0.3 + 0.2);
      P.lights[b] = mn.x + Math.cos(mn.angle) * 70; P.lights[b + 1] = mn.y + Math.sin(mn.angle) * 70; P.lights[b + 2] = mn.angle; P.lights[b + 3] = mn.cfg.half ?? 0.36;
      P.lightsB[b] = mn.cfg.range ?? 420; P.lightsB[b + 1] = (mn.cfg.power ?? 2.4) * k; P.lightsB[b + 2] = 1; ln++;
    }
    P.lightN = ln;

    this.hosts.update(dt);
    if (this.hosts.on && this.hosts.ctrl) { const hh = this.nodes.find(n => n.isHeart && n.home === 0); if (hh) { hh.x = this.hosts.ctrl.x; hh.y = this.hosts.ctrl.y; } }
    this.updateOrgans(dt);
    this.updateAmoebas(dt);
    this.updateMen(dt);
    if (this.level.onStep && this.state === 'playing') this.level.onStep(this);
    // front de vapeur (boîte finale) : il part après un délai et avance à vitesse constante
    const fr = this.level.front;
    const frStart = fr ? fr.start + 12 * Math.min(4, this.ease || 0) : 0;   // chaque défaite laisse un peu plus d'avance
    this.frontX = fr ? Math.max(-60, (this.time - frStart) * fr.speed) : -1e9;
    P.front[0] = this.frontX; P.front[1] = fr && this.time > frStart - 4 ? fr.power : 0;
    // exode : le cœur du joueur migre vers le prochain kyste, s'il le tient relié assez longtemps
    if (fr && this.state === 'playing') {
      const heart = this.nodes.find(n => n.isHeart && n.home === 0);
      if (heart) {
        const ahead = this.nodes.filter(n => (n.kyste || n.exit) && n.x > heart.x + 40).sort((a, b) => a.x - b.x);
        const next = ahead[0];
        for (const n of ahead) n.hold = (n === next && n.owner === 0 && n.connected) ? (n.hold || 0) + dt : Math.max(0, (n.hold || 0) - dt * 2);
        if (next && next.hold >= (fr.settle ?? 18)) { next.hold = 0; this.moveHeart(heart, next); }
      }
    }
    // yeux du joueur : ils éclairent le noir et dévoilent les courants ennemis
    let en = 0;
    for (const n of this.nodes) if (n.owner === 0 && n.organ === 'oeil' && n.growing <= 0 && en < 6) { P.eyes[en * 3] = n.x; P.eyes[en * 3 + 1] = n.y; P.eyes[en * 3 + 2] = 440; en++; }
    // dans le noir des galeries, les corps contaminés voient : le corps piloté loin, la meute tout près
    if (this.hosts.on && this.level.dark) {
      const H = this.hosts, list = H.mine().sort((a, b) => (b === H.ctrl ? 1 : 0) - (a === H.ctrl ? 1 : 0));
      for (const c of list) { if (en >= 6) break; if (c !== H.ctrl && c.kind !== 'queen' && H.ctrl && Math.hypot(c.x - H.ctrl.x, c.y - H.ctrl.y) < 240) continue; P.eyes[en * 3] = c.x; P.eyes[en * 3 + 1] = c.y; P.eyes[en * 3 + 2] = c === H.ctrl ? 430 : c.kind === 'queen' ? 380 : 230; en++; }
    }
    P.eyeN = en;

    // toxines
    let tn = 0;
    for (let i = this.toxins.length - 1; i >= 0; i--) {
      const x = this.toxins[i]; x.life -= dt;
      if (x.life <= 0) { this.toxins.splice(i, 1); continue; }
      if (tn < MAX_TOX) {
        const b = tn * 4, k = Math.min(1, x.life / 0.6) * Math.min(1, (x.max - x.life) / 0.25);
        P.toxins[b] = x.x; P.toxins[b + 1] = x.y; P.toxins[b + 2] = x.r; P.toxins[b + 3] = x.power * k;
        P.toxinsB[b] = x.s; tn++;
      }
    }
    // épines et amibes : nuages permanents
    for (const n of this.nodes) if (n.organ === 'epine' && n.growing <= 0 && n.owner >= 0 && tn < MAX_TOX) {
      const b = tn * 4; P.toxins[b] = n.x; P.toxins[b + 1] = n.y; P.toxins[b + 2] = 100; P.toxins[b + 3] = 1.15 * (this.species[n.owner].traits.epinePow ?? 1); P.toxinsB[b] = n.owner; tn++;
    }
    // il écrase ce sur quoi il marche
    for (const mn of this.men) if (tn < MAX_TOX && !mn.host) { const b = tn * 4; P.toxins[b] = mn.x; P.toxins[b + 1] = mn.y; P.toxins[b + 2] = 64; P.toxins[b + 3] = 3.2; P.toxinsB[b] = 9; tn++; }
    for (const a of this.amoebas) if (tn < MAX_TOX) {
      const b = tn * 4; P.toxins[b] = a.x; P.toxins[b + 1] = a.y; P.toxins[b + 2] = a.r + 12; P.toxins[b + 3] = 2.6 * Math.min(1, a.t / 1.5); P.toxinsB[b] = 9; tn++;
    }
    P.toxinN = tn;

    // sources nourricières et nœuds odorants
    let sn = 0, nn = 0;
    for (const n of this.nodes) {
      if (n.owner >= 0 && n.reserve > 0 && this.species[n.owner].alive && sn < MAX_SRC) {
        const b = sn * 4;
        P.src[b] = n.x; P.src[b + 1] = n.y; P.src[b + 2] = n.r * 0.8; P.src[b + 3] = n.owner; sn++;
      }
      if (nn < MAX_SRC) {
        const b = nn * 4;
        P.nodes[b] = n.x; P.nodes[b + 1] = n.y; P.nodes[b + 2] = n.isHeart ? 0.7 : 1.0; P.nodes[b + 3] = n.owner; nn++;
      }
    }
    if (this.hosts.on) for (const c of this.hosts.list) if (c.state === 'mine' && c !== this.hosts.ctrl && sn < MAX_SRC) {
      const b = sn * 4; P.src[b] = c.x; P.src[b + 1] = c.y; P.src[b + 2] = c.r + 6; P.src[b + 3] = 0; sn++;
    }
    // bourgeons : sources temporaires posées par le joueur
    for (let i = this.buds.length - 1; i >= 0; i--) {
      const bd = this.buds[i]; bd.life -= dt;
      if (bd.life <= 0) { this.buds.splice(i, 1); this.emit('budEnd', { bud: bd }); continue; }
      if (sn < MAX_SRC) { const b = sn * 4; P.src[b] = bd.x; P.src[b + 1] = bd.y; P.src[b + 2] = 15; P.src[b + 3] = bd.s; sn++; }
    }
    P.srcN = sn; P.nodeN = nn;

    // naissances : chaque source pèse selon sa nature, et d'autant moins qu'elle est assiégée
    const want = [0, 0, 0, 0], srcOf = [[], [], [], []]; let total = 0, alive = 0;
    for (const sp of this.species) {
      alive += sp.count;
      if (!sp.active || !sp.alive || sp.phage) continue;
      const deficit = sp.cap - sp.count;
      if (deficit <= 0 && !(sp.s === 0 && this.hosts.on && this.hosts.ctrl)) continue;
      const srcs = []; let wBase = 0, wEff = 0;
      for (const n of this.nodes) {
        if (n.owner !== sp.s || n.reserve <= 0) continue;
        const base = n.isHeart ? 1.6 : 1, w = (n.choked || n.growing > 0) ? 0 : base * (1 - (n.siege || 0));
        wBase += base; wEff += w;
        if (w > 0.01) srcs.push({ n, w });
      }
      if (sp.s === 0 && this.hosts.on) for (const c of this.hosts.list) if (c.state === 'mine' && c !== this.hosts.ctrl) {
        const w = c.kind === 'queen' ? 2.2 : 0.4; wBase += w; wEff += w; srcs.push({ n: { x: c.x, y: c.y, r: c.r + 8 }, w });
      }
      // le cœur porté par un hôte exhale sa matière là où il passe, même au plafond, tant qu'il n'est pas entouré
      if (sp.s === 0 && this.hosts.on && this.hosts.ctrl && this.hosts.ctrl.dens < 150) {
        const c = this.hosts.ctrl, extra = 0.028 * sp.cap * dt * (1 - c.dens / 150);
        want[0] += extra; srcOf[0].push({ x: c.x, y: c.y, r: 10, w: extra });
      }
      if (!srcs.length) continue;
      const early = this.time < 4 ? 3 : 1;
      const amount = sp.traits.fertility * (sp.s > 0 ? this.band : 1) * early * sp.cap * Math.max(0, Math.min(1, deficit / (0.06 * sp.cap))) * dt * (wEff / wBase);
      want[sp.s] += amount;
      for (const k of srcs) srcOf[sp.s].push({ x: k.n.x, y: k.n.y, r: k.n.r * 0.7, w: amount * k.w / wEff });
    }
    // naissances ponctuelles, hors plafond : volées de spores, foyers de phage
    for (let i = this.bursts.length - 1; i >= 0; i--) {
      const bu = this.bursts[i];
      if (bu.delay > 0) { bu.delay -= dt; continue; }
      const amount = Math.min(bu.left, bu.rate * dt);
      bu.left -= amount;
      want[bu.s] += amount; srcOf[bu.s].push({ x: bu.x, y: bu.y, r: bu.r, w: amount });
      if (bu.left <= 0.5) this.bursts.splice(i, 1);
    }
    for (let k = 0; k < 4; k++) total += want[k];
    const dead = Math.max(1, sim.N - alive * this.agentScale);
    P.spawnP = Math.min(1, total * this.agentScale / dead);
    const sd = sim.spawnData;
    let slot = 0;
    if (total > 0) {
      for (let sidx = 0; sidx < 4; sidx++) {
        if (want[sidx] <= 0) continue;
        const slots = Math.max(1, Math.round(SPAWN_N * want[sidx] / total));
        const srcs = srcOf[sidx], wsum = want[sidx];
        let acc = 0, ni = 0;
        for (let k = 0; k < slots && slot < SPAWN_N; k++) {
          const target = (k + 0.5) / slots * wsum;
          while (ni < srcs.length - 1 && acc + srcs[ni].w < target) { acc += srcs[ni].w; ni++; }
          const n = srcs[ni];
          const b = slot * 4;
          sd[b] = n.x; sd[b + 1] = n.y; sd[b + 2] = sidx; sd[b + 3] = n.r; slot++;
        }
      }
    }
    for (; slot < SPAWN_N; slot++) sd[slot * 4 + 2] = -1;

    for (let s = 0; s < 4; s++) {
      const t = this.species[s].traits, all = s === 0 && this.playerWill.all;
      P.flowP[s * 3] = all ? 1 : (t.flowObey ?? 0.7); P.flowP[s * 3 + 1] = t.flowPower ?? 0.85; P.flowP[s * 3 + 2] = t.flowSpeed ?? 1.6;
    }
    // durée de vie d'un courant : la force tombe sous le seuil après flowLife secondes
    P.flowDecay = Math.pow(0.04, 1 / (60 * (this.species[0].traits.flowLife ?? 9)));
    P.dt = dt; P.time = this.time;
    sim.step(P);
  }

  // ---- courants tracés ----
  // trait de courant de (x0,y0) à (x1,y1) ; erase = gomme
  stroke(x0, y0, x1, y1, width, erase = false, s = 0) {
    if (this.P.strokes.length < 160) this.P.strokes.push([x0, y0, x1, y1, width, 1, erase ? 1 : 0, s]);
  }

  // un nœud apparaît en cours de partie (la porte du laboratoire, par exemple)
  addNode(def) {
    this.nodes.push({ x: def.x, y: def.y, r: def.r || 17, v: def.v || 16000, owner: -1, home: -1, isHeart: false, prog: 0, capBy: -1, connected: false, reserve: 0,
      exit: !!def.exit, kyste: !!def.kyste, phase: Math.random() * 6.28, dens: [0, 0, 0, 0], organ: null, growing: 0, cdS: 6, memo: null });
    this.buildPaths();
    this.emit('sugar', { x: def.x, y: def.y, quiet: true });
  }

  // le cœur change de nœud : l'ancien devient un nœud ordinaire, le nouveau porte désormais la colonie
  moveHeart(from, to) {
    from.isHeart = false; from.home = -1; from.r = 17;
    to.isHeart = true; to.home = from.owner; to.r = 26; to.organ = null; to.memo = null; to.growing = 0; to.connected = true; to.reserve = 1;
    this.emit('migrate', { from, to });
  }

  // ---- organes : un nœud tenu peut se spécialiser ----
  // 'epine' (nuage défensif), 'sporange' (bombarde le nœud ennemi le plus proche), 'ganglion' (mémorise un courant), null (retirer)
  setOrgan(n, organ, s = 0, force = false) {
    if (!n || n.owner !== s || n.isHeart) return false;
    if (organ && !force && !this.unlock.includes(organ)) return false;
    if (n.organ === organ) return false;
    n.organ = organ; n.memo = null; n.growing = organ ? 7 : 0; n.cdS = 5;
    this.emit('organ', { node: n, organ, s });
    return true;
  }
  updateOrgans(dt) {
    for (const n of this.nodes) {
      if (!n.organ || n.owner < 0) continue;
      if (n.growing > 0) { n.growing -= dt; if (n.growing <= 0) this.emit('organReady', { node: n }); continue; }
      if (n.organ === 'sporange' && n.connected) {
        n.cdS -= dt;
        if (n.cdS <= 0) {
          // cible : le nœud d'une colonie ennemie le plus proche, à portée
          let best = null, bd = 580 * (this.species[n.owner].traits.sporeRange ?? 1);
          for (const t of this.nodes) {
            if (t === n || t.owner < 0 || t.owner === n.owner || this.species[t.owner].phage) continue;
            const d = Math.hypot(t.x - n.x, t.y - n.y) * (t.isHeart ? 1.25 : 1);
            if (d < bd) { bd = d; best = t; }
          }
          if (best) {
            n.cdS = 13 * (this.species[n.owner].traits.sporeCd ?? 1);
            const d = Math.hypot(best.x - n.x, best.y - n.y), a = Math.random() * 6.28, off = 18 + Math.random() * 22;
            this.spores.push({ x0: n.x, y0: n.y, x1: best.x + Math.cos(a) * off, y1: best.y + Math.sin(a) * off, t: 0, dur: Math.max(0.7, d / 400), s: n.owner });
            this.emit('spore', { from: n, to: best, s: n.owner });
          } else n.cdS = 2;
        }
      }
    }
    // spores en vol : à l'arrivée, une poignée de matière éclot dans un petit nuage corrosif
    for (let i = this.spores.length - 1; i >= 0; i--) {
      const sp = this.spores[i]; sp.t += dt;
      if (sp.t >= sp.dur) {
        this.spores.splice(i, 1);
        const amt = 2400 * (this.species[sp.s].traits.sporeMass ?? 1);
        this.bursts.push({ x: sp.x1, y: sp.y1, r: 24, s: sp.s, left: amt, rate: amt / 0.5, delay: 0 });
        this.toxins.push({ x: sp.x1, y: sp.y1, r: 58, s: sp.s, power: 1.5, life: 1.8, max: 1.8 });
        this.emit('sporeLand', { x: sp.x1, y: sp.y1, s: sp.s });
      }
    }
    // ganglions : le courant mémorisé est repeint en continu
    this.memoT -= dt;
    for (let s = 0; s < 4; s++) {
      if (this.memoT > 0 && !this.flowDirty[s]) continue;
      this.flowDirty[s] = false;
      for (const n of this.nodes) if (n.owner === s && n.organ === 'ganglion' && n.growing <= 0 && n.memo && n.connected) for (const k of n.memo) this.stroke(k[0], k[1], k[2], k[3], k[4], false, s);
    }
    if (this.memoT <= 0) this.memoT = 0.8;
  }
  // mémorise un tracé (liste de segments [x0, y0, x1, y1, largeur]) dans un ganglion
  memorize(n, segs) {
    if (!n || n.organ !== 'ganglion' || n.growing > 0) return false;
    n.memo = segs.slice(0, 70);
    this.flowDirty[n.owner] = true;
    this.emit('memo', { node: n });
    return true;
  }

  // ---- le laborantin : une silhouette géante qui marche entre les meubles, vise la matière la plus dense et pulvérise ----
  manGrid() {
    // cellules où il peut poser le pied : libres de tout mur dans un rayon de trois cellules
    if (this._manGrid) return this._manGrid;
    const g = this.wallGrid, m = new Uint8Array(LOW_W * LOW_H), R = 3;
    for (let j = 0; j < LOW_H; j++) for (let i = 0; i < LOW_W; i++) {
      let blocked = 0;
      for (let dj = -R; dj <= R && !blocked; dj++) for (let di = -R; di <= R; di++) {
        const ii = i + di, jj = j + dj;
        if (ii < 0 || jj < 0 || ii >= LOW_W || jj >= LOW_H || g[jj * LOW_W + ii]) { blocked = 1; break; }
      }
      m[j * LOW_W + i] = blocked;
    }
    // les portes sont plus étroites que lui : on rouvre un couloir d'une cellule là où le mur seul gênait
    for (let j = 1; j < LOW_H - 1; j++) for (let i = 1; i < LOW_W - 1; i++) {
      const k = j * LOW_W + i;
      if (m[k] && !g[k]) { let free = 0; for (let d = -4; d <= 4; d++) { if (!g[k + d] && i + d > 0 && i + d < LOW_W) free++; } let free2 = 0; for (let d = -4; d <= 4; d++) { const jj = j + d; if (jj > 0 && jj < LOW_H && !g[jj * LOW_W + i]) free2++; } if (free >= 9 || free2 >= 9) m[k] = 0; }
    }
    return (this._manGrid = m);
  }
  manField(tx, ty) {
    const m = this.manGrid(), dist = new Float32Array(LOW_W * LOW_H).fill(1e9), q = this.queue;
    let ci = Math.max(0, Math.min(LOW_W - 1, Math.floor(tx / CELL))), cj = Math.max(0, Math.min(LOW_H - 1, Math.floor(ty / CELL)));
    // si la cible est dans un meuble ou trop près d'un mur, on prend la cellule praticable la plus proche
    if (m[cj * LOW_W + ci]) { let bd = 1e9, bi = ci, bj = cj; for (let dj = -8; dj <= 8; dj++) for (let di = -8; di <= 8; di++) { const ii = ci + di, jj = cj + dj; if (ii < 0 || jj < 0 || ii >= LOW_W || jj >= LOW_H || m[jj * LOW_W + ii]) continue; const d = di * di + dj * dj; if (d < bd) { bd = d; bi = ii; bj = jj; } } ci = bi; cj = bj; }
    let qh = 0, qt = 0; dist[cj * LOW_W + ci] = 0; q[qt++] = cj * LOW_W + ci;
    while (qh < qt) {
      const k = q[qh++], i = k % LOW_W, j = (k - i) / LOW_W, d = dist[k] + 1;
      if (i > 0 && !m[k - 1] && dist[k - 1] > d) { dist[k - 1] = d; q[qt++] = k - 1; }
      if (i < LOW_W - 1 && !m[k + 1] && dist[k + 1] > d) { dist[k + 1] = d; q[qt++] = k + 1; }
      if (j > 0 && !m[k - LOW_W] && dist[k - LOW_W] > d) { dist[k - LOW_W] = d; q[qt++] = k - LOW_W; }
      if (j < LOW_H - 1 && !m[k + LOW_W] && dist[k + LOW_W] > d) { dist[k + LOW_W] = d; q[qt++] = k + LOW_W; }
    }
    return dist;
  }
  updateMen(dt) {
    if (this.state !== 'playing') return;
    // nœuds javellisés : stériles un moment, personne ne peut les reprendre
    for (const n of this.nodes) if (n.sterile > 0) n.sterile -= dt;
    if (!this.menCfg.length || this.manGone) return;
    for (const cfg of this.menCfg) if (!cfg.came && (cfg.afterTaken !== undefined ? this.takenAt !== undefined && this.time >= this.takenAt + cfg.afterTaken : this.time >= (cfg.at ?? 30))) {
      cfg.came = true; this._manGrid = null;
      this.men.push({ inf: cfg.inf0 || 0, cfg, x: cfg.door[0], y: cfg.door[1] + (this.men.length ? 60 : 0), angle: Math.PI, think: this.men.length * 1.1, spray: 0, sprayMax: 2.8, cd: 2, field: null, tx: 0, ty: 0, step: 0, flee: false, walk: 0, name: cfg.name || 'Le laborantin' });
      this.emit('man', { x: cfg.door[0], y: cfg.door[1], name: cfg.name || null, first: this.men.length === 1 });
    }
    this.man = this.men[0] || null;
    const D = this.sim.density, me = this.species[0];
    for (let mi = this.men.length - 1; mi >= 0; mi--) {
      const m = this.men[mi], cfg = m.cfg;
      // contaminé : il n'est plus qu'un corps, mené par le joueur ou par la meute
      if (m.host) {
        const c = m.host;
        if (c.hp <= 0) { this.men.splice(mi, 1); continue; }
        if (Math.hypot(c.x - m.x, c.y - m.y) > 0.2) { m.walk += dt; m.step -= dt; if (m.step <= 0) { m.step = 0.5; this.emit('step', { x: c.x, y: c.y }); } }
        m.x = c.x; m.y = c.y; m.angle = c.a; m.spray = 0; m.inf = 1;
        continue;
      }
      if (cfg.infect && this.hosts.on) {
        // chaque corps qui le touche laisse quelque chose sous sa blouse ; la matière sous ses pas aussi, un peu
        let add = 0;
        let touch = 0, manTouch = 0;
        for (const c of this.hosts.list) if (c.state === 'mine' && c.kind !== 'queen') { const d = Math.hypot(c.x - m.x, c.y - m.y); if (d < (c.kind === 'man' ? 120 : 86)) { if (c.kind === 'man') manTouch = 0.14; else touch += c.kind === 'soldier' ? 0.009 : 0.0045; } }
        // la matière sous ses pas n'entre que par les morsures : sans corps contre lui, elle ne fait que l'engluer
        add = Math.min(0.036, touch) + manTouch + (touch > 0 ? Math.min(0.012, this.presence(0, m.x, m.y, 70) / 2600 * 0.012) : 0);
        // il se débat : ce qui s'accroche à lui est écrasé, par à-coups
        m.stomp = (m.stomp || 0) - dt;
        if (touch > 0 && !m.flee && m.stomp <= 0) { m.stomp = 1.1; let vic = null, vd = 62; for (const c of this.hosts.list) if (c.state === 'mine' && c.kind !== 'man' && c.kind !== 'queen') { const d = Math.hypot(c.x - m.x, c.y - m.y); if (d < vd) { vd = d; vic = c; } } if (vic) { vic.hp -= 32 * this.hosts.hurtK; vic.hurt = 1; } this.emit('step', { x: m.x, y: m.y, stomp: true }); }
        // à moitié pris, il lâche son pulvérisateur et titube vers la porte : s'il sort avant la fin, tout est perdu
        if (!m.flee && (m.inf || 0) >= (cfg.panic ?? 0.5)) { m.flee = true; m.think = 0; m.spray = 0; this.emit('manPanic', { man: m }); }
        m.inf = Math.max(0, Math.min(1, (m.inf || 0) + (add > 0.001 ? add * (me.traits.hostInfect || 1) * this.hosts.infK : -0.006) * dt));
        if (m.inf >= 1) {
          const c = this.hosts.spawn('man', m.x, m.y, { mine: true, a: m.angle });
          m.host = c; c.viaMan = true; m.spray = 0;
          const first = this.takenAt === undefined; if (first) this.takenAt = this.time;
          if (!this.hosts.ctrl || this.hosts.ctrl.kind !== 'man') this.hosts.take(c);
          this.emit('manTaken', { man: m, first });
          continue;
        }
      }
      if (!m.flee && cfg.fleeAt && me.count >= cfg.fleeAt) { m.flee = true; m.think = 0; m.spray = 0; if (!this.fled) { this.fled = true; this.emit('manFlee', {}); } }
      m.think -= dt;
      if (m.think <= 0) {
        m.think = 2.0;
        if (m.flee) { m.tx = cfg.door[0]; m.ty = cfg.door[1]; m.has = false; }
        else {
          // la cible : d'abord les nœuds du joueur (les plus riches, les plus proches), sinon sa plus grosse masse
          let best = -1, bx = m.x, by = m.y, node = null;
          for (const n of this.nodes) {
            if (n.owner !== 0 || n.isHeart || n.reserve <= 0) continue;
            if (this.men.some(o => o !== m && o.node === n)) continue;   // chacun son nœud
            const sc = (n.v / 16000) * (n === m.lastNode ? 0.3 : 1) * 900 / (1 + Math.hypot(n.x - m.x, n.y - m.y) / 500);
            if (sc > best) { best = sc; bx = n.x; by = n.y; node = n; }
          }
          for (let j = 3; j < LOW_H - 3; j += 4) for (let i = 3; i < LOW_W - 3; i += 4) {
            let d = 0; for (let dj = -2; dj <= 2; dj++) for (let di = -2; di <= 2; di++) d += D[((j + dj) * LOW_W + i + di) * 4];
            if (d < 200) continue;
            const x = (i + 0.5) * CELL, y = (j + 0.5) * CELL;
            const sc = Math.min(d, 2500) / (1 + Math.hypot(x - m.x, y - m.y) / 500);
            if (sc > best) { best = sc; bx = x; by = y; node = null; }
          }
          // il chasse aussi ce qui marche : les corps contaminés, la reine, l'autre homme
          if (cfg.hunt && this.hosts.on) for (const c of this.hosts.list) if (c.state === 'mine') {
            const sc = (c.kind === 'queen' ? 1000 : c.kind === 'man' ? 2600 : 1500) / (1 + Math.hypot(c.x - m.x, c.y - m.y) / 400);
            if (sc > best) { best = sc; bx = c.x; by = c.y; node = null; }
          }
          m.tx = bx; m.ty = by; m.has = best > 0; m.node = node;
        }
        m.field = this.manField(m.tx, m.ty);
      }
      const dT = Math.hypot(m.tx - m.x, m.ty - m.y);
      if (m.spray > 0) {
        m.spray -= dt;
        const want = Math.atan2(m.ty - m.y, m.tx - m.x); const da = ((want - m.angle + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
        m.angle += Math.max(-dt * 1.1, Math.min(dt * 1.1, da));
        // les corps pris dans le jet brûlent
        if (this.hosts.on) for (const c of this.hosts.list) if (c.state === 'mine') {
          const dx = c.x - m.x, dy = c.y - m.y, dl = Math.hypot(dx, dy);
          if (dl > (cfg.range ?? 420) * 0.85 || dl < 30) continue;
          const an = Math.abs((((Math.atan2(dy, dx) - m.angle) + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
          if (an < (cfg.half ?? 0.36)) { c.hp -= (cfg.burn ?? 45) * dt * this.hosts.hurtK; c.hurt = Math.max(c.hurt, 0.6); }
        }
        // ce qu'il arrose assez longtemps est javellisé : le nœud redevient libre et stérile un moment
        for (const n of this.nodes) {
          if (n.owner !== 0 || n.isHeart) continue;
          const dx = n.x - m.x, dy = n.y - m.y, dl = Math.hypot(dx, dy);
          if (dl > (cfg.range ?? 420) * 0.85) continue;
          const an = Math.abs((((Math.atan2(dy, dx) - m.angle) + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
          if (an > (cfg.half ?? 0.36)) continue;
          n.clean = (n.clean || 0) + dt / (cfg.cleanTime ?? 2.0);
          if (n.clean >= 1) {
            n.clean = 0; if (n.organ) this.emit('organLost', { node: n, organ: n.organ, prev: 0 });
            n.owner = -1; n.reserve = 0; n.connected = false; n.organ = null; n.memo = null; n.growing = 0; n.prog = 0; n.capBy = -1; n.sterile = cfg.sterile ?? 16;
            this.emit('cleaned', { node: n }); m.lastNode = n; m.think = 0;
          }
        }
        if (m.spray <= 0) m.cd = cfg.cd ?? 1.6;
        continue;
      }
      for (const n of this.nodes) if (n.clean > 0) n.clean = Math.max(0, n.clean - dt * 0.15);
      m.cd -= dt;
      if (!m.flee && m.has && dT < (cfg.range ?? 420) * 0.7 && m.cd <= 0) { m.spray = m.sprayMax = cfg.spray ?? 2.8; this.emit('spray', {}); continue; }
      if (m.field && (dT > 150 || m.flee)) {
        const ci = Math.floor(m.x / CELL), cj = Math.floor(m.y / CELL);
        let bi = ci, bj = cj, bd = m.field[cj * LOW_W + ci];
        for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
          const ii = ci + di, jj = cj + dj; if (ii < 0 || jj < 0 || ii >= LOW_W || jj >= LOW_H) continue;
          const d = m.field[jj * LOW_W + ii] + (di && dj ? 0.4 : 0);
          if (d < bd) { bd = d; bi = ii; bj = jj; }
        }
        const gx = (bi + 0.5) * CELL, gy = (bj + 0.5) * CELL, dl = Math.hypot(gx - m.x, gy - m.y) || 1;
        // il patauge : plus la matière est épaisse sous ses pas, plus il ralentit
        const under = this.presence(0, m.x, m.y, 70);
        m.bog = Math.min(0.65, under / 2600);
        const speed = cfg.infect && m.flee ? (cfg.stagger ?? 56) * (1 - m.bog) : (m.flee ? 110 : (cfg.speed ?? 64)) * (1 - (m.flee ? 0 : m.bog));
        m.x += (gx - m.x) / dl * speed * dt; m.y += (gy - m.y) / dl * speed * dt;
        // ce qu'il foule, il l'écrase
        if (this.hosts.on && !m.flee) for (const c of this.hosts.list) if (c.state === 'mine' && c.kind !== 'man' && c.kind !== 'queen' && Math.hypot(c.x - m.x, c.y - m.y) < 36) { c.hp -= 60 * dt; c.hurt = 1; }
        const want = Math.atan2(gy - m.y, gx - m.x); const da = ((want - m.angle + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
        m.angle += Math.max(-dt * 2.5, Math.min(dt * 2.5, da));
        m.walk += dt;
        m.step -= dt; if (m.step <= 0) { m.step = m.flee ? 0.3 : 0.5; this.emit('step', { x: m.x, y: m.y }); }
        if (m.flee && Math.hypot(cfg.door[0] - m.x, cfg.door[1] - m.y) < 40) { if (cfg.infect) this.escaped = true; this.men.splice(mi, 1); if (!this.men.length && this.menCfg.every(c => c.came)) { this.manGone = true; this.emit('manGone', {}); } }
      }
    }
    this.man = this.men[0] || null;
  }

  // ---- amibes : prédatrices errantes, elles vont vers la matière et la dissolvent ; gavées trop vite, elles éclatent ----
  updateAmoebas(dt) {
    if (!this.amoebas.length) return;
    const D = this.sim.density, g = this.wallGrid;
    for (let i = this.amoebas.length - 1; i >= 0; i--) {
      const a = this.amoebas[i]; a.t += dt;
      a.sense = (a.sense || 0) - dt;
      if (a.sense <= 0) {
        a.sense = 0.5;
        let best = -1e9, bx = 0, by = 0;
        for (let k = 0; k < 12; k++) {
          const ang = k / 12 * 6.2832 + a.phase; let sc = Math.random() * 3;
          for (const dist of [70, 150, 240]) {
            const x = a.x + Math.cos(ang) * dist, y = a.y + Math.sin(ang) * dist;
            const ci = Math.floor(x / CELL), cj = Math.floor(y / CELL);
            if (ci < 2 || cj < 2 || ci >= LOW_W - 2 || cj >= LOW_H - 2 || g[cj * LOW_W + ci]) { sc -= 25; break; }
            const q = (cj * LOW_W + ci) * 4; let d = 0;
            for (let s2 = 0; s2 < 4; s2++) if (!this.species[s2].phage) d += D[q + s2];
            sc += Math.min(d, 60) / (1 + dist / 120);
          }
          // les cœurs encore enkystés les repoussent
          if (sc > best) { best = sc; bx = Math.cos(ang); by = Math.sin(ang); }
        }
        a.tx = bx; a.ty = by;
      }
      const speed = 25;
      a.vx += ((a.tx || 0) * speed - a.vx) * Math.min(1, dt * 1.5); a.vy += ((a.ty || 0) * speed - a.vy) * Math.min(1, dt * 1.5);
      const nx = a.x + a.vx * dt, ny = a.y + a.vy * dt;
      const ci = Math.floor((nx + Math.sign(a.vx) * a.r * 0.7) / CELL), cj = Math.floor((ny + Math.sign(a.vy) * a.r * 0.7) / CELL);
      if (ci < 1 || cj < 1 || ci >= LOW_W - 1 || cj >= LOW_H - 1 || g[cj * LOW_W + ci]) { a.vx *= -0.6; a.vy *= -0.6; a.sense = 0; a.phase += 1.3; }
      else { a.x = nx; a.y = ny; }
      // ce qu'elle est en train de digérer
      const rc = Math.ceil(a.r / CELL), c0 = Math.floor(a.x / CELL), c1 = Math.floor(a.y / CELL);
      let inside = 0; const by = [0, 0, 0, 0];
      for (let dj = -rc; dj <= rc; dj++) for (let di = -rc; di <= rc; di++) {
        if (di * di + dj * dj > rc * rc) continue;
        const ii = c0 + di, jj = c1 + dj; if (ii < 0 || jj < 0 || ii >= LOW_W || jj >= LOW_H) continue;
        const q = (jj * LOW_W + ii) * 4;
        for (let s2 = 0; s2 < 4; s2++) if (!this.species[s2].phage) { inside += D[q + s2]; by[s2] += D[q + s2]; }
      }
      a.inside = inside;
      a.indig = Math.max(0, a.indig + dt * (Math.min(inside, 3600) / 1500 - 0.3));
      a.r = Math.min(46, a.r + dt * inside / 9000);
      if (a.indig >= 6) {
        this.amoebas.splice(i, 1);
        let dom = 0; for (let s2 = 1; s2 < 4; s2++) if (by[s2] > by[dom]) dom = s2;
        // elle éclate : un nœud riche à sa place s'il y a la place, sinon une giclée de matière pour qui l'a gavée
        if (!this.nodes.some(n => Math.hypot(n.x - a.x, n.y - a.y) < 120) && this.nodes.length < MAX_SRC - 6) {
          this.nodes.push({ x: a.x, y: a.y, r: 21, v: 26000, owner: -1, home: -1, isHeart: false, prog: 0, capBy: -1, connected: false, reserve: 0,
            phase: Math.random() * 6.28, dens: [0, 0, 0, 0], sugar: true, organ: null, growing: 0, cdS: 6, memo: null });
          this.buildPaths();
        } else this.bursts.push({ x: a.x, y: a.y, r: 30, s: dom, left: 6000, rate: 6000, delay: 0 });
        this.emit('amoebaDead', { x: a.x, y: a.y, by: dom });
      }
    }
  }

  // foyer de phage : n unités apparaissent en (x, y)
  outbreak(x, y, n = 2200) {
    const ph = this.species.find(sp => sp.phage);
    if (!ph) return;
    this.bursts.push({ x, y, r: 22, s: ph.s, left: n, rate: n / 0.8, delay: 0 });
    this.emit('outbreak', { x, y });
  }

  // efface vite tous les courants (un nouveau geste remplace le précédent)
  wipeFlows(s = 0) { if (!this.P.wipes.includes(s)) this.P.wipes.push(s); if (this.flowDirty) this.flowDirty[s] = true; }

  // matière d'une espèce autour d'un point (en unités de matière)
  // ce qui tient au cœur du joueur, et à lui seul (sans les foyers des corps postés) : dit si l'organisme est d'un seul tenant
  heartReach() {
    if (this._hr && this.time - this._hrT >= 0 && this.time - this._hrT < 0.5) return this._hr;
    const D = this.sim.density, r = this._hr || (this._hr = new Uint8Array(LOW_W * LOW_H)), q = this._hq || (this._hq = new Int32Array(LOW_W * LOW_H));
    r.fill(0); this._hrT = this.time;
    const heart = this.nodes.find(n => n.isHeart && n.home === 0); if (!heart) return r;
    let qh = 0, qt = 0;
    const seed = (x, y, R) => { const ci = Math.floor(x / CELL), cj = Math.floor(y / CELL); for (let dj = -R; dj <= R; dj++) for (let di = -R; di <= R; di++) { const i = ci + di, j = cj + dj; if (i < 0 || j < 0 || i >= LOW_W || j >= LOW_H) continue; const k = j * LOW_W + i; if (!r[k]) { r[k] = 1; q[qt++] = k; } } };
    const flood = () => { while (qh < qt) { const k = q[qh++], i = k % LOW_W, j = (k - i) / LOW_W; for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { const ni = i + di, nj = j + dj; if (ni < 0 || nj < 0 || ni >= LOW_W || nj >= LOW_H) continue; const nk = nj * LOW_W + ni; if (!r[nk] && D[nk * 4] >= 2.5) { r[nk] = 1; q[qt++] = nk; } } } };
    const hit = n => { const ci = Math.floor(n.x / CELL), cj = Math.floor(n.y / CELL); for (let dj = -2; dj <= 2; dj++) for (let di = -2; di <= 2; di++) { const k = (cj + dj) * LOW_W + ci + di; if (k >= 0 && k < r.length && r[k]) return true; } return false; };
    seed(heart.x, heart.y, 2); flood();
    const vents = this.nodes.filter(n => n.vent && n.owner === 0);
    for (let pass = 0; pass < 4 && vents.length > 1; pass++) {
      let grew = false;
      for (const a of vents) for (const b of vents) if (a !== b && a.vent === b.vent && hit(a) && !hit(b)) { seed(b.x, b.y, 2); grew = true; }
      if (!grew) break; flood();
    }
    return r;
  }
  linkedAt(x, y) { const r = this.heartReach(), ci = Math.floor(x / CELL), cj = Math.floor(y / CELL); for (let dj = -2; dj <= 2; dj++) for (let di = -2; di <= 2; di++) { const k = (cj + dj) * LOW_W + ci + di; if (k >= 0 && k < r.length && r[k]) return true; } return false; }

  presence(s, x, y, r) {
    const D = this.sim.density, ci = Math.floor(x / CELL), cj = Math.floor(y / CELL), rc = Math.ceil(r / CELL);
    let sum = 0;
    for (let dj = -rc; dj <= rc; dj++) for (let di = -rc; di <= rc; di++) {
      const i = ci + di, j = cj + dj;
      if (i < 0 || j < 0 || i >= LOW_W || j >= LOW_H || di * di + dj * dj > rc * rc) continue;
      sum += D[(j * LOW_W + i) * 4 + s];
    }
    return sum;
  }

  // ---- capacités du joueur ----
  surge(s = 0, dur = 3.5) { this.species[s].surge = dur; this.emit('surge', { s }); }
  toxin(x, y, r, s = 0, power = 2.2, life = 4) {
    this.toxins.push({ x, y, r, s, power, life, max: life });
    this.emit('toxin', { x, y, r, s });
  }
  useSurge() {
    if (this.state !== 'playing' || !this.unlock.includes('surge')) return false;
    if (this.cd.surge > 0) { this.emit('deny', {}); return false; }
    const t = this.species[0].traits;
    this.cd.surge = t.surgeCd || 20; this.surge(0, t.surgeDur || 3.5); return true;
  }
  useBud(x, y) {
    if (this.state !== 'playing' || !this.unlock.includes('bud')) return false;
    if (this.cd.bud > 0) { this.emit('deny', {}); return false; }
    // il faut de la matière à soi sous le curseur
    const ci = Math.floor(x / CELL), cj = Math.floor(y / CELL); let d = 0;
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { const k = ((cj + dj) * LOW_W + ci + di) * 4; if (k >= 0 && k < this.sim.density.length) d += this.sim.density[k]; }
    if (d < 12) { this.emit('deny', { why: 'bud' }); return false; }
    const t = this.species[0].traits;
    this.cd.bud = t.budCd || 34;
    const life = t.budLife || 22;
    this.buds.push({ x, y, s: 0, life, max: life });
    if (this.buds.length > 3) this.buds.shift();
    this.emit('bud', { x, y }); return true;
  }
  useToxin(x, y) {
    if (this.state !== 'playing' || !this.unlock.includes('toxin')) return false;
    if (this.cd.toxin > 0) { this.emit('deny', {}); return false; }
    const t = this.species[0].traits;
    this.cd.toxin = t.toxinCd || 26; this.toxin(x, y, t.toxinR || 95, 0, t.toxinPow || 2.4, 4.5); return true;
  }
}

// ---- IA d'une colonie rivale ----
export function makeAI(cfg) {
  const ai = {
    persona: cfg.persona || 'balanced',
    aggression: cfg.aggression ?? 0.5,
    tempo: cfg.tempo ?? 1.6,
    power: cfg.power ?? 0.5,
    delay: cfg.delay ?? 6,
    surge: cfg.surge ?? 0, surgeCd: 8 + Math.random() * 8,
    heartAfter: cfg.heartAfter ?? 75,
    toxin: cfg.toxin ?? 0, toxinCd: 15 + Math.random() * 10,
    flow: cfg.flow ?? 1,
    organs: cfg.organs || null, organT: 30 + Math.random() * 15,
    prongs: cfg.prongs ?? 2, slots: [],
    push: cfg.push || null,   // { every, dur } : assauts périodiques où toute la colonie se jette sur une cible
    timer: 0, target: null, mode: 'grow',
    think(game, sp, dt) {
      ai.timer -= dt; ai.surgeCd -= dt; ai.toxinCd -= dt;
      if (game.time < ai.delay) { sp.will = []; return; }
      if (ai.timer > 0) return;
      ai.timer = ai.tempo * (0.8 + Math.random() * 0.4);
      const nodes = game.nodes, s = sp.s;
      const mine = nodes.filter(n => n.owner === s && n.reserve > 0);
      if (!mine.length) { sp.will = []; return; }
      sp.will = [];
      // défense : un de mes nœuds est contesté
      let threatened = null, worst = 0;
      for (const n of nodes) if (n.owner === s && ((n.capBy >= 0 && n.capBy !== s) || (n.isHeart && n.siege > 0.12))) {
        const sev = (n.isHeart ? 3 : 1) * (0.3 + Math.max(n.prog, n.siege || 0));
        if (sev > worst) { worst = sev; threatened = n; }
      }
      if (threatened) {
        sp.will.push({ x: threatened.x, y: threatened.y, str: Math.min(0.9, ai.power + 0.25), r: threatened.isHeart ? 330 : 240, frac: threatened.isHeart ? 0.9 : undefined });
        if (threatened.isHeart) game.wipeFlows(s);
        // nuage toxique sur le nœud assiégé
        if (ai.toxin > 0 && ai.toxinCd <= 0 && threatened.prog > 0.25) { ai.toxinCd = ai.toxin; game.toxin(threatened.x, threatened.y, 85, s, 1.9, 4); }
        ai.mode = 'defend';
        if (threatened.isHeart) return;
      }
      // organes : de temps en temps, la rivale spécialise un de ses nœuds
      ai.organT -= ai.tempo;
      if (ai.organs && ai.organT <= 0 && !threatened) {
        ai.organT = 16 + Math.random() * 12;
        const free = mine.filter(n => !n.isHeart && !n.organ && n.connected);
        const foes = nodes.filter(n => n.owner >= 0 && n.owner !== s && !game.species[n.owner].phage);
        for (const type of ['epine', 'sporange']) {
          const have = mine.filter(n => n.organ === type).length;
          if (have >= (ai.organs[type] || 0) || !free.length || !foes.length) continue;
          // le nœud le plus exposé : le plus proche d'un nœud ennemi
          let pick = null, pd = 1e9;
          for (const n of free) for (const f of foes) { const d = Math.hypot(n.x - f.x, n.y - f.y); if (d < pd) { pd = d; pick = n; } }
          if (pick && (type !== 'sporange' || pd < 560)) { game.setOrgan(pick, type, s, true); break; }
        }
      }
      // expansion / attaque
      const strength = sp.count / Math.max(1, sp.cap);
      // mise à mort : une rivale qui écrase quelqu'un depuis assez longtemps jette tout sur son cœur
      let prey = null;
      if (game.time > ai.heartAfter) for (const o of game.species) {
        if (o.s === s || !o.active || !o.alive) continue;
        if (sp.count > 2.2 * Math.max(5000, o.count) && (sp.nodeCount || 0) >= 2 * (o.nodeCount || 1)) prey = o;
      }
      ai.killT = prey ? (ai.killT || 0) + ai.tempo : 0;
      const killing = prey && ai.killT > 25;
      const pushing = killing || (ai.push && game.time > ai.delay + 25 && (game.time % ai.push.every) < ai.push.dur);
      // plusieurs fronts : chaque « bras » garde sa cible, son nœud d'origine et l'avancée de son point d'appel
      const prongs = Math.min(ai.prongs, mine.length >= 3 ? 2 : 1, pushing ? 1 : 2);
      const taken = [];
      if (ai.flow !== 0) game.wipeFlows(s);
      for (let pi = 0; pi < prongs; pi++) {
        const slot = ai.slots[pi] || (ai.slots[pi] = { target: null, from: null, lead: 70 });
        let best = null, bestScore = -1, bestFrom = null;
        for (let ti = 0; ti < nodes.length; ti++) {
          const t = nodes[ti];
          if (t.owner === s || taken.includes(t)) continue;
          let dmin = 1e9, from = null;
          for (const m of mine) { const d = game.pathDist[nodes.indexOf(m)][ti]; if (d < dmin) { dmin = d; from = m; } }
          if (dmin > 1e8) continue;
          let score = (t.v / 16000) / (dmin + 60);
          if (t.owner < 0) score *= pushing ? 0.5 : 1.5;
          else {
            if (pushing) score *= 3;
            const foe = game.species[t.owner];
            const ratio = sp.count / Math.max(2000, foe.count);
            score *= ai.aggression * (0.4 + Math.min(2.2, ratio)) * (t.isHeart ? (killing && t.home === prey.s ? 12 : ratio > 1.3 && game.time > ai.heartAfter && (t.guard || 0) <= 2 ? 1.8 : 0.12) : 1);
            if (strength < 0.55) score *= 0.4;
          }
          if (slot.target === t) score *= 1.35;
          score *= 0.9 + Math.random() * 0.2;
          if (score > bestScore) { bestScore = score; best = t; bestFrom = from; }
        }
        if (!best) break;
        taken.push(best);
        if (slot.target !== best || slot.from !== bestFrom) { slot.lead = 70; slot.from = bestFrom; }
        slot.target = best;
        if (pi === 0) { ai.target = best; ai.mode = best.owner < 0 ? 'grow' : 'attack'; }
        // point d'appel : descend le champ de distance de la cible depuis le nœud d'origine,
        // et n'avance que si la colonie est déjà présente à son niveau
        const field = best.distField;
        let ci = Math.floor(bestFrom.x / CELL), cj = Math.floor(bestFrom.y / CELL);
        let steps = Math.round(slot.lead / CELL), x = bestFrom.x, y = bestFrom.y;
        const trail = [[ci, cj]];
        while (steps-- > 0) {
          let bi = ci, bj = cj, bd = field[cj * LOW_W + ci];
          for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
            const ni = ci + di, nj = cj + dj;
            if (ni < 0 || nj < 0 || ni >= LOW_W || nj >= LOW_H) continue;
            const d = field[nj * LOW_W + ni] + (di && dj ? 0.4 : 0);
            if (d < bd) { bd = d; bi = ni; bj = nj; }
          }
          if (bi === ci && bj === cj) break;
          ci = bi; cj = bj; trail.push([ci, cj]);
        }
        x = (ci + 0.5) * CELL; y = (cj + 0.5) * CELL;
        const D = game.sim.density;
        let here = 0;
        for (let dj = -2; dj <= 2; dj++) for (let di = -2; di <= 2; di++) {
          const k = ((cj + dj) * LOW_W + ci + di) * 4 + s; if (k >= 0 && k < D.length) here += D[k];
        }
        const total = game.pathDist[nodes.indexOf(bestFrom)][nodes.indexOf(best)];
        if (here > 60) slot.lead = Math.min(total + 20, slot.lead + 105 * ai.tempo);
        else if (here < 8) slot.lead = Math.max(70, slot.lead - 30);
        if (field[cj * LOW_W + ci] * CELL < 50) { x = best.x; y = best.y; }
        // nette supériorité : la colonie jette tout dans l'assaut
        const foe = best.owner >= 0 ? game.species[best.owner] : null;
        const crush = foe && (pushing || sp.count > 1.6 * Math.max(3000, foe.count));
        const share = prongs > 1 ? 0.8 : 1;
        sp.will.push({ x, y, str: (crush ? Math.min(0.85, ai.power + 0.2) : ai.power) * share, r: killing ? 320 : pushing ? 400 : crush ? 280 : 190, frac: killing ? 0.8 : pushing ? 1 : crush ? 0.9 : undefined });
        // la rivale trace elle aussi : un courant le long de son chemin, du réseau vers le point d'appel
        if (ai.flow !== 0) {
          const i0 = Math.max(0, trail.length - 1 - 30);
          let px = (trail[i0][0] + 0.5) * CELL, py = (trail[i0][1] + 0.5) * CELL;
          for (let k = i0 + 3; k < trail.length; k += 3) {
            const qx = (trail[k][0] + 0.5) * CELL, qy = (trail[k][1] + 0.5) * CELL;
            game.stroke(px, py, qx, qy, 26, false, s); px = qx; py = qy;
          }
          if (Math.hypot(x - px, y - py) > 6) game.stroke(px, py, x, y, 26, false, s);
        }
        // sursaut : quand l'attaque est engagée au contact
        if (pi === 0 && ai.surge > 0 && ai.surgeCd <= 0 && best.owner >= 0 && here > 40 && (pushing || field[cj * LOW_W + ci] * CELL < 160)) {
          ai.surgeCd = ai.surge; game.surge(s, 3.2);
        }
      }
    },
  };
  return ai;
}
