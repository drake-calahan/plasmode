// Hôtes : fourmis sauvages, soldats, reine. Contamination par la matière, pilotage direct d'un corps,
// essaim d'hôtes contaminés qui suivent ou restent postés, saut d'un corps à l'autre.
import { SIM_W, SIM_H, LOW_W, LOW_H } from './sim.js';

// need : densité moyenne de matière (agents par cellule) autour du corps ; time : secondes à tenir
export const KINDS = {
  ant:     { r: 11, speed: 118, hp: 60,  need: 45, time: 2.0, ctrlSpeed: 215, bite: 7,  civil: true, name: 'Ouvrière' },
  soldier: { r: 16, speed: 150, hp: 170, need: 150, time: 6.0, ctrlSpeed: 195, bite: 18, name: 'Soldat' },
  queen:   { r: 44, speed: 0,   hp: 900, need: 220, time: 14,  ctrlSpeed: 0,   bite: 0,  name: 'Reine' },
  man:     { r: 34, speed: 0,   hp: 520, need: 1e9, time: 1,  ctrlSpeed: 150, bite: 0,  name: 'Lui' },
  // la rue : les passants se contaminent au contact d'un corps (une main serrée), les agents en combinaison brûlent tout au pulvérisateur
  person:  { r: 30, speed: 104, hp: 130, need: 70,  time: 2.5, ctrlSpeed: 165, bite: 0, touch: 0.22, civil: true, name: 'Passant' },
  agent:   { r: 32, speed: 118, hp: 300, need: 500, time: 10,  ctrlSpeed: 150, bite: 0, touch: 0.07, name: 'Agent' },
};

const SLIDE = [0, 0.55, -0.55, 1.05, -1.05, 1.5, -1.5];

export class Hosts {
  constructor(game) { this.hurtK = 1; this.infK = 1; this.passive = false; this.game = game; this.list = []; this.ctrl = null; this.order = 'follow'; this.had = false; this.move = [0, 0]; this.on = false; this.sprint = 0; }

  reset(level) {
    this.passive = false;
    this.list = []; this.ctrl = null; this.order = 'follow'; this.had = false; this.move = [0, 0]; this.sprint = 0; this.alarm = 0; this.kills = 0; this.taken = 0; this.heartHp = 100; this.alarmed = 0; this.lure = null; this.lureCd = 0; this.lureMax = 16; this.spawnT = undefined; this.laidSoldiers = 0;
    this.on = !!level.host;
    // après des défaites, ou en férocité basse, les morsures pèsent moins et la contamination va plus vite
    const ease = Math.min(4, this.game.ease || 0), diff = this.game.difficulty ?? 1;
    this.hurtK = (1 - 0.12 * ease) * [0.75, 1, 1.25][diff]; this.infK = (1 + 0.15 * ease) * [1.2, 1, 0.9][diff];
    if (!this.on) return;
    this.cfg = typeof level.host === 'object' ? { ...level.host, waves: (level.host.waves || []).map(w => ({ ...w })) } : {};
    if (this.cfg.waves && !this.cfg.waves.length) delete this.cfg.waves;
    this.passive = !!this.cfg.passive;   // une foule qui ne se pilote pas : chaque corps est un foyer posté
    const C = this.C = SIM_W / LOW_W, d = this.game.wallData, grid = this.grid = new Uint8Array(LOW_W * LOW_H);
    // grille praticable : la roche bloque, la poussière non (elles marchent dessus)
    for (let j = 0; j < LOW_H; j++) for (let i = 0; i < LOW_W; i++) {
      let n = 0;
      for (let b = 0; b < 3; b++) for (let a = 0; a < 3; a++) { const x = Math.min(SIM_W - 1, ((i + (a + 0.5) / 3) * C) | 0), y = Math.min(SIM_H - 1, ((j + (b + 0.5) / 3) * C) | 0); if (d[(y * SIM_W + x) * 4] > 127) n++; }
      grid[j * LOW_W + i] = n >= 1 ? 1 : 0;
    }
    this.fields = new Map(); this.packField = null; this.packT = 0; this.queue = new Int32Array(LOW_W * LOW_H); this.layT = this.cfg.lay || 0;
    for (const c of (level.critters || [])) this.spawn(c.kind || 'ant', c.x, c.y, c);
    // des corps déjà contaminés au départ : le premier porte le cœur
    const first = this.list.find(c => c.state === 'mine' && c.kind !== 'queen');
    if (first && !this.passive) { this.ctrl = first; this.had = true; }
    if (this.passive) for (const c of this.list) if (c.state === 'mine') c.hold = { x: c.x, y: c.y };
  }

  spawn(kind, x, y, o = {}) {
    const K = KINDS[kind];
    const c = { kind, x, y, a: o.a ?? Math.random() * 6.28, r: K.r, hp: K.hp, maxHp: K.hp, state: 'wild', inf: 0, leg: Math.random() * 6, home: { x, y }, route: o.route || null, ri: 0, rdir: 1,
      goal: null, scare: 0, from: null, wait: Math.random() * 2, bite: 0, flee: 0, hold: null, born: 0, id: Math.random(), acid: 2 + Math.random() * 3, ft: 0, pf: null, stuck: 0, dens: 0, hurt: 0 };
    if (o.mine) { c.state = 'mine'; c.inf = 1; c.maxHp = c.hp = K.hp * (this.game.species[0].traits.hostHp || 1); }
    this.list.push(c);
    return c;
  }

  cell(x, y) { const C = this.C; return Math.max(0, Math.min(LOW_H - 1, (y / C) | 0)) * LOW_W + Math.max(0, Math.min(LOW_W - 1, (x / C) | 0)); }

  // champ de distances vers un point, à travers les galeries
  fieldTo(x, y, cache = true) {
    let k0 = this.cell(x, y);
    const grid = this.grid;
    if (grid[k0]) { let bd = 1e9; const ci = k0 % LOW_W, cj = (k0 - ci) / LOW_W; for (let dj = -4; dj <= 4; dj++) for (let di = -4; di <= 4; di++) { const i = ci + di, j = cj + dj; if (i < 0 || j < 0 || i >= LOW_W || j >= LOW_H || grid[j * LOW_W + i]) continue; const dd = di * di + dj * dj; if (dd < bd) { bd = dd; k0 = j * LOW_W + i; } } }
    if (cache && this.fields.has(k0)) return this.fields.get(k0);
    const f = new Float32Array(LOW_W * LOW_H).fill(1e9), q = this.queue;
    let qh = 0, qt = 0; f[k0] = 0; q[qt++] = k0;
    while (qh < qt) {
      const k = q[qh++], i = k % LOW_W, j = (k - i) / LOW_W, dd = f[k] + 1;
      if (i > 0 && !grid[k - 1] && f[k - 1] > dd) { f[k - 1] = dd; q[qt++] = k - 1; }
      if (i < LOW_W - 1 && !grid[k + 1] && f[k + 1] > dd) { f[k + 1] = dd; q[qt++] = k + 1; }
      if (j > 0 && !grid[k - LOW_W] && f[k - LOW_W] > dd) { f[k - LOW_W] = dd; q[qt++] = k - LOW_W; }
      if (j < LOW_H - 1 && !grid[k + LOW_W] && f[k + LOW_W] > dd) { f[k + LOW_W] = dd; q[qt++] = k + LOW_W; }
    }
    if (cache) { if (this.fields.size > 60) this.fields.clear(); this.fields.set(k0, f); }
    return f;
  }
  // direction à prendre pour descendre un champ ; tout près du but, on y va tout droit
  steer(c, f, tx, ty) {
    const C = this.C, grid = this.grid, ci = Math.max(0, Math.min(LOW_W - 1, (c.x / C) | 0)), cj = Math.max(0, Math.min(LOW_H - 1, (c.y / C) | 0)), k = cj * LOW_W + ci;
    let ax = tx, ay = ty;
    if (f && f[k] >= 2) {
      // dans une cellule de paroi (hors champ), on élargit la recherche pour regagner la galerie
      const lost = f[k] > 1e8, R = lost ? 3 : 1;
      let bd = f[k], bi = -1, bj = -1;
      for (let dj = -R; dj <= R; dj++) for (let di = -R; di <= R; di++) {
        if (!di && !dj) continue;
        const i = ci + di, j = cj + dj; if (i < 0 || j < 0 || i >= LOW_W || j >= LOW_H) continue;
        if (grid[j * LOW_W + i]) continue;
        if (!lost && di && dj && (grid[cj * LOW_W + i] || grid[j * LOW_W + ci])) continue;
        const dd = f[j * LOW_W + i] + (lost ? 0.5 * Math.hypot(di, dj) : di && dj ? 0.4 : 0);
        if (dd < bd) { bd = dd; bi = i; bj = j; }
      }
      if (bi >= 0) { ax = (bi + 0.5) * C; ay = (bj + 0.5) * C; }
    }
    const dx = ax - c.x, dy = ay - c.y, l = Math.hypot(dx, dy) || 1;
    return [dx / l, dy / l];
  }

  // la roche : on teste le centre et huit points du contour dans le dessin des murs
  blocked(x, y, r) {
    const d = this.game.wallData;
    if (x < r || y < r || x > SIM_W - r || y > SIM_H - r) return true;
    if (d[((y | 0) * SIM_W + (x | 0)) * 4] > 127) return true;
    for (let k = 0; k < 8; k++) {
      const px = (x + Math.cos(k * 0.7854) * r) | 0, py = (y + Math.sin(k * 0.7854) * r) | 0;
      if (d[(py * SIM_W + px) * 4] > 127) return true;
    }
    return false;
  }
  // déplacement avec glissement le long des parois : si la voie est fermée, on essaie de biais, des deux côtés
  walk(c, vx, vy, dt, ghost = false) {
    const r = Math.min(c.r, 13) * 0.8, sp = Math.hypot(vx, vy), a0 = Math.atan2(vy, vx);
    let rr = r;
    if (this.blocked(c.x, c.y, r)) {
      // le centre dans la roche : elle regagne la galerie sans collision ; sinon elle frôle la paroi, et seul son centre compte
      if (this.blocked(c.x, c.y, 0.5)) {
        if (!ghost) { const C = this.C, ci = (c.x / C) | 0, cj = (c.y / C) | 0; let bd = 1e9, bx = c.x, by = c.y; for (let dj = -3; dj <= 3; dj++) for (let di = -3; di <= 3; di++) { const i = ci + di, j = cj + dj; if (i < 0 || j < 0 || i >= LOW_W || j >= LOW_H || this.grid[j * LOW_W + i]) continue; const d = Math.hypot((i + 0.5) * C - c.x, (j + 0.5) * C - c.y); if (d < bd) { bd = d; bx = (i + 0.5) * C; by = (j + 0.5) * C; } } if (bd < 1e8 && bd > 0.5) { c.x += (bx - c.x) / bd * Math.max(80, sp) * dt; c.y += (by - c.y) / bd * Math.max(80, sp) * dt; return true; } }
        c.x += vx * dt; c.y += vy * dt; return true;
      }
      rr = 0.5;
    }
    for (let t = 0; t < 7; t++) {
      const da = SLIDE[t], k = t < 3 ? 1 : t < 5 ? 0.75 : 0.45;
      const nx = c.x + Math.cos(a0 + da) * sp * k * dt, ny = c.y + Math.sin(a0 + da) * sp * k * dt;
      if (!this.blocked(nx, ny, rr)) { c.x = nx; c.y = ny; return t < 5; }
    }
    return false;
  }
  face(c, vx, vy, dt, rate = 10) {
    if (vx * vx + vy * vy < 1) return;
    const want = Math.atan2(vy, vx), da = ((want - c.a + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
    c.a += Math.max(-rate * dt, Math.min(rate * dt, da));
  }
  // densité moyenne de la matière du joueur autour d'un point (agents par cellule)
  dens(x, y, r) {
    const rc = Math.max(1, Math.round(r / this.C)); let n = 0;
    for (let dj = -rc; dj <= rc; dj++) for (let di = -rc; di <= rc; di++) if (di * di + dj * dj <= rc * rc) n++;
    return this.game.presence(0, x, y, rc * this.C) / n;
  }

  // une ouvrière libre sent un corps contaminé à moins de 190 : elle fuit une seconde, puis réévalue
  scared(c, bodies) {
    let bd = c.kind === 'person' ? 150 : 190, from = null;
    for (const o of bodies) { const d = Math.hypot(o.x - c.x, o.y - c.y); if (d < bd) { bd = d; from = o; } }
    c.from = from;
    return from ? 0.9 : 0;
  }
  mine() { return this.list.filter(c => c.state === 'mine'); }
  bodies() { return this.list.filter(c => c.state === 'mine' && c.kind !== 'queen'); }
  wild(kind) { return this.list.filter(c => c.state === 'wild' && (!kind || c.kind === kind)); }

  // prendre le contrôle d'un corps contaminé
  take(c) {
    if (!c || c.state !== 'mine' || c.kind === 'queen') return false;
    const prev = this.ctrl, wasHeld = !!c.hold;
    this.ctrl = c; c.hold = null; this.had = true; this.taken++; this.heartHp = 100;
    // on saute dans un corps posté : celui qu'on quitte reste posté là où il est
    if (prev && prev !== c && prev.state === 'mine' && (wasHeld || Math.hypot(prev.x - c.x, prev.y - c.y) > 520)) prev.hold = { x: prev.x, y: prev.y };
    this.game.emit('hostTake', { host: c, prev });
    return true;
  }
  switchNext() {
    const b = this.bodies(); if (b.length < 2 || this.passive) return false;
    const i = b.indexOf(this.ctrl);
    return this.take(b[(i + 1) % b.length]);
  }
  // phéromone : une goutte posée là où se tient l'hôte. Les ouvrières libres accourent, les soldats quittent leur poste pour voir
  useLure() {
    if (!this.ctrl || !['ant', 'soldier'].includes(this.ctrl.kind) || this.game.state !== 'playing') return false;
    if (this.lureCd > 0) { this.game.emit('deny', {}); return false; }
    const T = this.game.species[0].traits;
    this.lure = { x: this.ctrl.x, y: this.ctrl.y, t: 10 + 3 * ((T.lureRange || 700) > 700 ? 1 : 0), f: this.fieldTo(this.ctrl.x, this.ctrl.y, false) }; this.lureCd = this.lureMax = T.lureCd || 16;
    this.game.emit('lure', { x: this.lure.x, y: this.lure.y });
    return true;
  }
  // poster un corps : le suiveur le plus proche reste là où il est, et garde le réseau vivant autour de lui
  postOne() {
    if (!this.ctrl) return false;
    const f = this.bodies().filter(c => c !== this.ctrl && !c.hold).sort((p, q) => Math.hypot(p.x - this.ctrl.x, p.y - this.ctrl.y) - Math.hypot(q.x - this.ctrl.x, q.y - this.ctrl.y));
    if (!f.length) { this.game.emit('deny', {}); return false; }
    f[0].hold = { x: f[0].x, y: f[0].y };
    this.game.emit('hostOrder', { order: 'hold', host: f[0] });
    return true;
  }
  // rappeler la meute : tous les corps postés rejoignent l'hôte piloté
  recall() {
    let n = 0;
    for (const c of this.bodies()) if (c.hold) { c.hold = null; n++; }
    if (!n) { this.game.emit('deny', {}); return false; }
    this.game.emit('hostOrder', { order: 'follow', n });
    return true;
  }
  posted() { return this.bodies().filter(c => c.hold).length; }

  update(dt) {
    if (!this.on) return;
    const g = this.game, playing = g.state === 'playing', cfg = this.cfg, T = g.species[0].traits;
    this.lureCd = Math.max(0, this.lureCd - dt); if (this.lure && (this.lure.t -= dt) <= 0) this.lure = null;
    const lure = this.lure;
    this.sprint = Math.max(0, this.sprint - dt); this.alarm = Math.max(0, this.alarm - dt); this.alarmed = Math.max(0, (this.alarmed || 0) - dt);
    // la meute suit l'hôte piloté par les galeries : un champ de distances rafraîchi souvent
    this.packT -= dt;
    if (this.ctrl && this.packT <= 0) { this.packT = 0.35; this.packField = this.fieldTo(this.ctrl.x, this.ctrl.y, false); }
    const bodies = this.bodies();
    if (playing && cfg.spawn) {
      // des passants entrent dans la rue par ses bouts, tant qu'il en manque
      this.spawnT = (this.spawnT ?? cfg.spawn.every) - dt;
      if (this.spawnT <= 0) { this.spawnT = cfg.spawn.every; if (this.wild(cfg.spawn.kind).length < cfg.spawn.max) { const r = cfg.spawn.routes[(Math.random() * cfg.spawn.routes.length) | 0]; const rev = Math.random() < 0.5 ? r.slice().reverse() : r; this.spawn(cfg.spawn.kind, rev[0][0], rev[0][1], { route: rev }); } }
    }
    if (playing && cfg.waves) for (const w of cfg.waves) if (!w.done && (w.bodies !== undefined ? bodies.length >= w.bodies : g.time >= w.at)) {
      w.done = true;
      for (let k = 0; k < w.n; k++) this.spawn(w.kind, w.x + (k % 2) * 70, w.y + Math.floor(k / 2) * 70 - 35, { route: w.route, a: Math.PI }).alert = 8;
      g.emit('wave', { x: w.x, y: w.y, kind: w.kind, n: w.n, first: w === cfg.waves[0] });
    }
    // sans corps, le cœur gît à terre : les soldats le trouvent et le déchirent
    const hn = g.nodes.find(n => n.isHeart && n.home === 0);
    const ground = !this.ctrl && this.had && hn ? { x: hn.x, y: hn.y, r: 16, ground: true } : null;
    const preys = ground ? [...bodies, ground] : bodies;
    this.heartHp = Math.min(100, this.heartHp + dt * 2.5);
    for (let i = this.list.length - 1; i >= 0; i--) {
      const c = this.list[i], K = KINDS[c.kind];
      c.born += dt; c.hurt = Math.max(0, c.hurt - dt * 3);
      let vx = 0, vy = 0;
      const dens = c.dens = this.dens(c.x, c.y, c.r + 14);
      if (c.state === 'wild') {
        // contamination : assez de matière autour d'elle, assez longtemps
        let gain = playing && dens > K.need ? 1 / K.time : 0;
        if (K.touch && playing) { let n = 0; for (const o of bodies) if (Math.hypot(o.x - c.x, o.y - c.y) < o.r + c.r + 14) n++; gain += Math.min(3, n) * K.touch; c.touched = n; }
        if (gain > 0) c.inf = Math.min(1, c.inf + gain * dt * (T.hostInfect || 1) * this.infK); else c.inf = Math.max(0, c.inf - dt * (c.kind === 'ant' ? 0.35 : c.kind === 'queen' ? 0.03 : c.kind === 'person' ? 0.2 : c.kind === 'agent' ? 0.02 : 0.12));
        if (c.inf >= 1) {
          c.state = 'mine'; c.maxHp = c.hp = K.hp * (T.hostHp || 1); c.hold = null; c.goal = null;
          g.emit('infect', { host: c, first: !this.had });
          if (this.passive) c.hold = { x: c.x, y: c.y };
          else if (!this.ctrl && c.kind !== 'queen') this.take(c);
          else if (c.kind !== 'queen' && this.ctrl && Math.hypot(c.x - this.ctrl.x, c.y - this.ctrl.y) > 520) c.hold = { x: c.x, y: c.y };   // contaminée loin de l'hôte : elle reste postée
          continue;
        }
        const heavy = c.kind === 'soldier' || c.kind === 'agent';
        const slow = Math.max(heavy ? 0.35 : c.kind === 'person' ? 0.4 : 0.25, 1 - dens / (heavy ? 180 : c.kind === 'person' ? 60 : 22));
        if (K.civil) {
          // l'ouvrière (ou le passant) fuit la matière qui la touche, engluée ; sinon elle suit sa piste, ou flâne autour de chez elle
          if (dens > (c.kind === 'person' ? 45 : 30)) {
            let gx = 0, gy = 0;
            for (let k = 0; k < 8; k++) { const ax = Math.cos(k * 0.7854), ay = Math.sin(k * 0.7854); const d2 = g.presence(0, c.x + ax * 48, c.y + ay * 48, 24); gx -= ax * d2; gy -= ay * d2; }
            const gl = Math.hypot(gx, gy);
            if (gl > 1) { vx = gx / gl * K.speed * 1.3 * slow; vy = gy / gl * K.speed * 1.3 * slow; }
            c.flee = 0.7; c.goal = null;
          } else if (c.flee > 0) { c.flee -= dt; vx = Math.cos(c.a) * K.speed * 1.2; vy = Math.sin(c.a) * K.speed * 1.2; }
          else if (lure && c.kind === 'ant' && Math.hypot(lure.x - c.x, lure.y - c.y) < (T.lureRange || 700)) {
            c.goal = null;
            if (Math.hypot(lure.x - c.x, lure.y - c.y) > 34) { const s = this.steer(c, lure.f, lure.x, lure.y); vx = s[0] * K.speed * 1.2 * slow; vy = s[1] * K.speed * 1.2 * slow; }
          }
          else if (c.scare > 0 || (c.scare = this.scared(c, bodies)) > 0) {
            // un corps contaminé approche : elle le sent, et détale à l'opposé
            c.scare -= dt; c.goal = null;
            const o = c.from, fs = c.kind === 'person' ? 1.25 : 1.4; if (o) { const dx = c.x - o.x, dy = c.y - o.y, dl = Math.hypot(dx, dy) || 1; vx = dx / dl * K.speed * fs * slow; vy = dy / dl * K.speed * fs * slow; }
          }
          else {
            if (!c.goal || c.stuck > 1.2) {
              c.stuck = 0;
              if (c.route) { c.ri += c.rdir; if (c.ri >= c.route.length || c.ri < 0) { c.rdir *= -1; c.ri += c.rdir * 2; } const p = c.route[Math.max(0, Math.min(c.route.length - 1, c.ri))]; c.goal = [p[0] + (Math.random() - 0.5) * 40, p[1] + (Math.random() - 0.5) * 40]; }
              else { for (let t = 0; t < 8; t++) { const a = Math.random() * 6.28, d = 50 + Math.random() * 230, x = c.home.x + Math.cos(a) * d, y = c.home.y + Math.sin(a) * d; if (!this.blocked(x, y, 14)) { c.goal = [x, y]; break; } } if (!c.goal) c.goal = [c.home.x, c.home.y]; }
              c.pf = this.fieldTo(c.goal[0], c.goal[1]);
            }
            const dl = Math.hypot(c.goal[0] - c.x, c.goal[1] - c.y);
            if (dl < 26) { c.wait -= dt; if (c.wait <= 0) { c.wait = 0.3 + Math.random() * 1.6; c.goal = null; } }
            else { const s = this.steer(c, c.pf, c.goal[0], c.goal[1]); vx = s[0] * K.speed * slow; vy = s[1] * K.speed * slow; }
          }
        } else if (c.kind === 'soldier') {
          // le soldat garde son poste, charge tout corps contaminé qui approche, mord, et crache son acide sur la matière
          c.alert = Math.max(0, (c.alert || 0) - dt);
          const see = c.alert > 0 ? (cfg.alarm || 520) : 340, leash = c.alert > 0 ? Math.max(780, (cfg.alarm || 0) + 200) : 560;
          let prey = null, pd = see;
          // noyé à son poste, il remonte la matière jusqu'au corps le plus proche
          if (dens > 20) { c.alert = 6; c.prov = 5; } else c.prov = Math.max(0, (c.prov || 0) - dt);
          if (c.prov > 0) pd = 900;
          for (const o of preys) { const d = Math.hypot(o.x - c.x, o.y - c.y); if (d < pd && Math.hypot(o.x - c.home.x, o.y - c.home.y) < leash + (c.prov > 0 ? 300 : 0)) { pd = d; prey = o; } }
          if (prey && playing) {
            const dx = prey.x - c.x, dy = prey.y - c.y, dl = Math.hypot(dx, dy) || 1;
            if (this.alarm <= 0) g.emit('alarm', { by: c });
            this.alarm = 4; this.alarmed = 40;
            // l'alerte gagne les soldats voisins
            for (const o of this.list) if (o.kind === 'soldier' && o.state === 'wild' && Math.hypot(o.x - c.x, o.y - c.y) < (cfg.alarm || 520)) o.alert = 6;
            if (dl > c.r + prey.r + 3) {
              let s;
              if (dl < 110) s = [dx / dl, dy / dl];
              else { c.ft -= dt; if (c.ft <= 0 || !c.pf) { c.ft = 0.5; c.pf = this.fieldTo(prey.x, prey.y, false); } s = this.steer(c, c.pf, prey.x, prey.y); }
              vx = s[0] * K.speed * slow; vy = s[1] * K.speed * slow;
            } else { c.bite -= dt; if (c.bite <= 0) { c.bite = 0.45; if (prey.ground) this.heartHp -= (K.bite * 0.75 + 2.5 * 0.45) * this.hurtK; else { prey.hp -= K.bite * this.hurtK; prey.hurt = 1; } g.emit('bite', { host: prey, by: c, heart: !!prey.ground }); } this.face(c, dx, dy, dt); }
          } else if (lure && Math.hypot(lure.x - c.home.x, lure.y - c.home.y) < (T.lureRange || 700) + 60) {
            if (Math.hypot(lure.x - c.x, lure.y - c.y) > 40) { const s = this.steer(c, lure.f, lure.x, lure.y); vx = s[0] * K.speed * 0.8 * slow; vy = s[1] * K.speed * 0.8 * slow; }
          } else {
            const dl = Math.hypot(c.home.x - c.x, c.home.y - c.y);
            if (dl > 26) { const s = this.steer(c, this.fieldTo(c.home.x, c.home.y), c.home.x, c.home.y); vx = s[0] * K.speed * 0.6 * slow; vy = s[1] * K.speed * 0.6 * slow; }
          }
          c.acid -= dt;
          if (playing && dens > 20 && c.acid <= 0 && c.inf < 0.85) { c.acid = 4.4; g.toxin(c.x, c.y, 82, 9, 3.6, 2.4); for (const o of bodies) if (Math.hypot(o.x - c.x, o.y - c.y) < 74) { o.hp -= 12; o.hurt = 1; } }
        } else if (c.kind === 'agent') {
          // l'agent en combinaison : il s'approche à portée de lance, s'arrête, et arrose. Il tourne lentement : on passe dans son dos
          let prey = null, pd = c.alert > 0 ? 900 : 520;
          c.alert = Math.max(0, (c.alert || 0) - dt);
          if (dens > 20 || c.touched) c.alert = 8;
          for (const o of preys) { const d = Math.hypot(o.x - c.x, o.y - c.y); if (d < pd) { pd = d; prey = o; } }
          c.sprayCd = (c.sprayCd || 0) - dt;
          if (c.spray > 0) {
            c.spray -= dt; c.puff = (c.puff || 0) - dt;
            if (prey) this.face(c, prey.x - c.x, prey.y - c.y, dt, 1.5);
            const fx = Math.cos(c.a), fy = Math.sin(c.a);
            if (c.puff <= 0) { c.puff = 0.3; for (const k of [110, 210]) g.toxins.push({ x: c.x + fx * k, y: c.y + fy * k, r: 62 + k * 0.2, s: 9, power: 3.4, life: 0.75, max: 0.75, tint: [0.62, 0.95, 0.88] }); }
            for (const o of preys) {
              const dx = o.x - c.x, dy = o.y - c.y, dl = Math.hypot(dx, dy); if (dl > 300 || dl < 20) continue;
              const an = Math.abs((((Math.atan2(dy, dx) - c.a) + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
              if (an < 0.36) { if (o.ground) this.heartHp -= 14 * dt * this.hurtK; else { o.hp -= (o.kind === 'man' ? 36 : 30) * dt * this.hurtK; o.hurt = Math.max(o.hurt, 0.6); } }
            }
            if (c.spray <= 0) c.sprayCd = 1.5;
          } else if (prey && playing) {
            const dx = prey.x - c.x, dy = prey.y - c.y, dl = Math.hypot(dx, dy) || 1;
            if (this.alarm <= 0) g.emit('alarm', { by: c, agent: true });
            this.alarm = 4; c.alert = 8; c.goal = null;   // la patrouille reprendra son propre chemin
            if (dl > 240) { c.ft -= dt; if (c.ft <= 0 || !c.pf) { c.ft = 0.5; c.pf = this.fieldTo(prey.x, prey.y, false); } const st = this.steer(c, c.pf, prey.x, prey.y); vx = st[0] * K.speed * slow; vy = st[1] * K.speed * slow; }
            else { this.face(c, dx, dy, dt, 2.4); if (c.sprayCd <= 0) { const an = Math.abs((((Math.atan2(dy, dx) - c.a) + Math.PI * 3) % (Math.PI * 2)) - Math.PI); if (an < 0.3) { c.spray = 2.4; g.emit('spray', { by: c }); } } }
          } else if (c.route) {
            // en patrouille
            if (!c.goal || c.stuck > 1.2) { c.stuck = 0; c.ri = (c.ri + 1) % c.route.length; c.goal = c.route[c.ri]; c.pf = this.fieldTo(c.goal[0], c.goal[1]); }
            if (Math.hypot(c.goal[0] - c.x, c.goal[1] - c.y) < 40) c.goal = null;
            else { const st = this.steer(c, c.pf, c.goal[0], c.goal[1]); vx = st[0] * K.speed * 0.6 * slow; vy = st[1] * K.speed * 0.6 * slow; }
          }
        } else if (c.kind === 'queen' && playing && cfg.lay) {
          // tant qu'elle est libre, la reine pond : la fourmilière se repeuple
          this.layT -= dt;
          if (this.layT <= 0) {
            this.layT = cfg.lay;
            // en alerte, elle pond des soldats
            if (cfg.laySoldier && this.alarmed > 0 && this.wild('soldier').length < cfg.laySoldier && this.laidSoldiers < (cfg.laySoldierMax ?? 6)) { this.laidSoldiers++; const n = this.spawn('soldier', c.x - c.r - 20, c.y + (Math.random() - 0.5) * 60); n.home = { x: c.x - 150 - Math.random() * 120, y: c.y + (Math.random() - 0.5) * 240 }; g.emit('lay', { host: n, mine: false, soldier: true }); }
            else if (this.wild('ant').length < (cfg.layMax ?? 6) && this.list.filter(o => o.kind === 'ant').length < (cfg.popMax ?? 13)) { const routes = cfg.routes || [null]; const n = this.spawn('ant', c.x + c.r + 12, c.y + (Math.random() - 0.5) * 40, { route: routes[(Math.random() * routes.length) | 0] }); g.emit('lay', { host: n, mine: false }); }
          }
        }
      } else {
        // corps contaminé
        if (c === this.ctrl) {
          const m = this.move, ml = Math.hypot(m[0], m[1]);
          if (ml > 0.01) { const sp = K.ctrlSpeed * (this.sprint > 0 ? 1.7 : 1); vx = m[0] / ml * sp; vy = m[1] / ml * sp; }
        } else if (c.kind === 'queen') {
          // la reine contaminée pond pour le joueur
          if (playing && cfg.layMine) { c.acid -= dt; if (c.acid <= 0) { c.acid = cfg.layMine; if (bodies.length < (cfg.layMineMax ?? 9)) { const n = this.spawn('ant', c.x + c.r + 12, c.y + (Math.random() - 0.5) * 40, { mine: true }); if (this.ctrl && Math.hypot(n.x - this.ctrl.x, n.y - this.ctrl.y) > 900) n.hold = { x: n.x + 40, y: n.y }; g.emit('lay', { host: n, mine: true }); } } }
        } else {
          let tx, ty, f = null;
          if (c.hold) { tx = c.hold.x; ty = c.hold.y; if (Math.hypot(tx - c.x, ty - c.y) > 60) f = this.fieldTo(tx, ty); }
          else if (this.ctrl) {
            // en meute derrière l'hôte piloté : chacun sa place sur un arc
            // les grands corps (les gens) se tiennent plus au large que les fourmis
            const big = c.r > 20, per = big ? 5 : 7, k = bodies.indexOf(c), n = Math.max(1, bodies.length - 1), ring = (big ? 84 : 44) + (big ? 64 : 18) * Math.floor(k / per), ang = this.ctrl.a + Math.PI + ((k % per) - Math.min(n, per) / 2) * (big ? 0.8 / (1 + 0.5 * Math.floor(k / per)) : 0.5);
            tx = this.ctrl.x + Math.cos(ang) * ring; ty = this.ctrl.y + Math.sin(ang) * ring;
            if (this.blocked(tx, ty, 8)) { tx = this.ctrl.x; ty = this.ctrl.y; }
            if (Math.hypot(tx - c.x, ty - c.y) > 80) f = this.packField;
          } else { tx = c.x; ty = c.y; }
          const dl = Math.hypot(tx - c.x, ty - c.y);
          if (dl > 9) { const s = this.steer(c, f, tx, ty), sp = Math.min(K.ctrlSpeed * 1.2 * (this.sprint > 0 ? 1.5 : 1), 40 + dl * 2.4); vx = s[0] * sp; vy = s[1] * sp; }
        }
        // au contact d'un soldat libre, le corps mord
        if (playing && K.bite) for (const o of this.list) if (o.state === 'wild' && o.kind === 'soldier' && Math.hypot(o.x - c.x, o.y - c.y) < o.r + c.r + 5) {
          c.bite -= dt;
          if (c.bite <= 0) { c.bite = 0.5; o.hp -= K.bite; o.hurt = 1; g.emit('bite', { host: o, by: c }); }
          break;
        }
        // la matière alentour le soigne lentement
        if (dens > 5) c.hp = Math.min(c.maxHp, c.hp + dt * 4 * (T.hostHp || 1));
      }
      if (c.hp <= 0) {
        this.list.splice(i, 1);
        if (c.state === 'wild') { this.kills++; g.emit('hostKill', { host: c }); continue; }
        g.emit('hostDead', { host: c, ctrl: c === this.ctrl });
        if (c === this.ctrl) { this.ctrl = null; const b = this.bodies().sort((p, q) => Math.hypot(p.x - c.x, p.y - c.y) - Math.hypot(q.x - c.x, q.y - c.y)); if (b.length) this.take(b[0]); }
        continue;
      }
      const sp = Math.hypot(vx, vy);
      if (sp > 1) {
        const ok = this.walk(c, vx, vy, dt);
        if (!ok) c.stuck += dt; else c.stuck = Math.max(0, c.stuck - dt);
        this.face(c, vx, vy, dt);
        c.leg += dt * sp * 0.16;
      }
    }
  }
}
