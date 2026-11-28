// Hôtes : fourmis sauvages, soldats, reine. Contamination par la matière, pilotage direct d'un corps,
// essaim d'hôtes contaminés qui suivent ou restent postés, saut d'un corps à l'autre.
import { SIM_W, SIM_H } from './sim.js';

export const KINDS = {
  ant:     { r: 11, speed: 120, hp: 60,  need: 110, time: 1.5, ctrlSpeed: 215, name: 'Ouvrière' },
  soldier: { r: 16, speed: 150, hp: 150, need: 320, time: 4.5, ctrlSpeed: 190, name: 'Soldat' },
  queen:   { r: 44, speed: 0,   hp: 900, need: 900, time: 11,  ctrlSpeed: 0,   name: 'Reine' },
};

export class Hosts {
  constructor(game) { this.game = game; this.list = []; this.ctrl = null; this.order = 'follow'; this.had = false; this.move = [0, 0]; }

  reset(level) {
    this.list = []; this.ctrl = null; this.order = 'follow'; this.had = false; this.move = [0, 0];
    this.on = !!level.host;
    if (!this.on) return;
    for (const c of (level.critters || [])) this.spawn(c.kind || 'ant', c.x, c.y, c);
  }

  spawn(kind, x, y, o = {}) {
    const K = KINDS[kind];
    const c = { kind, x, y, a: Math.random() * 6.28, r: K.r, hp: K.hp, state: 'wild', inf: 0, leg: Math.random() * 6, home: { x, y }, route: o.route || null, ri: 0, rdir: 1,
      tx: x, ty: y, wait: Math.random() * 2, bite: 0, flee: 0, hold: null, born: 0, id: Math.random() };
    if (o.mine) { c.state = 'mine'; c.inf = 1; }
    this.list.push(c);
    return c;
  }

  // la roche : on teste le centre et huit points du contour dans le dessin des murs
  blocked(x, y, r) {
    const g = this.game, d = g.wallData;
    if (x < r || y < r || x > SIM_W - r || y > SIM_H - r) return true;
    if (d[((y | 0) * SIM_W + (x | 0)) * 4] > 127) return true;
    for (let k = 0; k < 8; k++) {
      const px = (x + Math.cos(k * 0.7854) * r) | 0, py = (y + Math.sin(k * 0.7854) * r) | 0;
      if (d[(py * SIM_W + px) * 4] > 127) return true;
    }
    return false;
  }

  // déplacement avec glissement le long des parois
  walk(c, vx, vy, dt) {
    const nx = c.x + vx * dt, ny = c.y + vy * dt;
    if (!this.blocked(nx, ny, c.r)) { c.x = nx; c.y = ny; return true; }
    if (!this.blocked(nx, c.y, c.r)) { c.x = nx; return true; }
    if (!this.blocked(c.x, ny, c.r)) { c.y = ny; return true; }
    return false;
  }
  face(c, vx, vy, dt, rate = 10) {
    if (vx * vx + vy * vy < 1) return;
    const want = Math.atan2(vy, vx), da = ((want - c.a + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
    c.a += Math.max(-rate * dt, Math.min(rate * dt, da));
  }

  mine() { return this.list.filter(c => c.state === 'mine'); }
  bodies() { return this.list.filter(c => c.state === 'mine' && c.kind !== 'queen'); }

  // prendre le contrôle d'un corps contaminé
  take(c) {
    if (!c || c.state !== 'mine' || c.kind === 'queen') return false;
    this.ctrl = c; c.hold = null; this.had = true;
    this.game.emit('hostTake', { host: c });
    return true;
  }
  switchNext() {
    const b = this.bodies(); if (b.length < 2) return false;
    const i = b.indexOf(this.ctrl);
    return this.take(b[(i + 1) % b.length]);
  }
  // ordre à l'essaim : suivre l'hôte piloté, ou rester postés là où ils sont
  toggleOrder() {
    this.order = this.order === 'follow' ? 'hold' : 'follow';
    for (const c of this.list) if (c.state === 'mine' && c !== this.ctrl) c.hold = this.order === 'hold' ? { x: c.x, y: c.y } : null;
    this.game.emit('hostOrder', { order: this.order });
  }

  update(dt) {
    if (!this.on) return;
    const g = this.game, playing = g.state === 'playing';
    for (let i = this.list.length - 1; i >= 0; i--) {
      const c = this.list[i], K = KINDS[c.kind];
      c.born += dt;
      let vx = 0, vy = 0;
      const dens = g.presence(0, c.x, c.y, c.r + 18);
      if (c.state === 'wild') {
        // contamination : assez de matière autour d'elle, assez longtemps
        if (playing && dens > K.need) c.inf = Math.min(1, c.inf + dt / K.time); else c.inf = Math.max(0, c.inf - dt * 0.4);
        if (c.inf >= 1) {
          c.state = 'mine'; c.hp = K.hp; c.hold = null;
          g.emit('infect', { host: c, first: !this.had });
          if (!this.ctrl && c.kind !== 'queen') this.take(c);
          else if (this.order === 'hold') c.hold = { x: c.x, y: c.y };
          continue;
        }
        if (c.kind === 'ant') {
          // l'ouvrière fuit la matière qui la touche ; sinon elle suit sa piste, ou flâne autour de chez elle
          if (dens > 25 && c.inf < 0.85) {
            let gx = 0, gy = 0;
            for (let k = 0; k < 8; k++) { const ax = Math.cos(k * 0.7854), ay = Math.sin(k * 0.7854); const d2 = g.presence(0, c.x + ax * 46, c.y + ay * 46, 22); gx -= ax * d2; gy -= ay * d2; }
            const gl = Math.hypot(gx, gy) || 1; vx = gx / gl * K.speed * 1.35; vy = gy / gl * K.speed * 1.35; c.flee = 0.6;
          } else if (c.flee > 0) { c.flee -= dt; vx = Math.cos(c.a) * K.speed * 1.2; vy = Math.sin(c.a) * K.speed * 1.2; }
          else {
            const dx = c.tx - c.x, dy = c.ty - c.y, dl = Math.hypot(dx, dy);
            if (dl < 14 || c.stuck > 0.8) {
              c.stuck = 0; c.wait -= dt;
              if (c.wait <= 0) {
                c.wait = Math.random() * 1.2;
                if (c.route) { c.ri += c.rdir; if (c.ri >= c.route.length || c.ri < 0) { c.rdir *= -1; c.ri += c.rdir * 2; } const p = c.route[Math.max(0, Math.min(c.route.length - 1, c.ri))]; c.tx = p[0] + (Math.random() - 0.5) * 50; c.ty = p[1] + (Math.random() - 0.5) * 50; }
                else { const a = Math.random() * 6.28, d = 60 + Math.random() * 200; c.tx = c.home.x + Math.cos(a) * d; c.ty = c.home.y + Math.sin(a) * d; }
              }
            } else { vx = dx / dl * K.speed; vy = dy / dl * K.speed; }
          }
        } else if (c.kind === 'soldier') {
          // le soldat garde son poste, charge tout corps contaminé qui approche, et mord
          let prey = null, pd = 330;
          for (const o of this.list) if (o.state === 'mine' && o.kind !== 'queen') { const d = Math.hypot(o.x - c.x, o.y - c.y); if (d < pd) { pd = d; prey = o; } }
          if (prey && Math.hypot(prey.x - c.home.x, prey.y - c.home.y) < 520) {
            const dx = prey.x - c.x, dy = prey.y - c.y, dl = Math.hypot(dx, dy) || 1;
            if (dl > c.r + prey.r + 2) { vx = dx / dl * K.speed; vy = dy / dl * K.speed; }
            else { c.bite -= dt; if (c.bite <= 0) { c.bite = 0.35; prey.hp -= 16; g.emit('bite', { host: prey, by: c }); } }
            this.face(c, dx, dy, dt);
          } else { const dx = c.home.x - c.x, dy = c.home.y - c.y, dl = Math.hypot(dx, dy); if (dl > 20) { vx = dx / dl * K.speed * 0.6; vy = dy / dl * K.speed * 0.6; } }
        }
      } else {
        // corps contaminé
        if (c === this.ctrl) {
          const m = this.move, ml = Math.hypot(m[0], m[1]);
          if (ml > 0.01) { vx = m[0] / ml * K.ctrlSpeed; vy = m[1] / ml * K.ctrlSpeed; }
        } else if (c.kind !== 'queen') {
          let tx, ty;
          if (c.hold) { tx = c.hold.x; ty = c.hold.y; }
          else if (this.ctrl) {
            // en meute derrière l'hôte piloté : chacun sa place sur un cercle
            const b = this.bodies(), k = b.indexOf(c), n = Math.max(1, b.length - 1), ring = 46 + 16 * Math.floor(k / 8), ang = this.ctrl.a + Math.PI + (k - n / 2) * 0.55;
            tx = this.ctrl.x + Math.cos(ang) * ring; ty = this.ctrl.y + Math.sin(ang) * ring;
          } else { tx = c.x; ty = c.y; }
          const dx = tx - c.x, dy = ty - c.y, dl = Math.hypot(dx, dy);
          if (dl > 10) { const sp = Math.min(K.ctrlSpeed * 1.15, 40 + dl * 2.2); vx = dx / dl * sp; vy = dy / dl * sp; }
        }
        // la matière alentour le soigne lentement
        if (dens > 60) c.hp = Math.min(K.hp, c.hp + dt * 4);
        if (c.hp <= 0) {
          this.list.splice(i, 1);
          g.emit('hostDead', { host: c, ctrl: c === this.ctrl });
          if (c === this.ctrl) { this.ctrl = null; const b = this.bodies().sort((p, q) => Math.hypot(p.x - c.x, p.y - c.y) - Math.hypot(q.x - c.x, q.y - c.y)); if (b.length) this.take(b[0]); }
          continue;
        }
      }
      const sp = Math.hypot(vx, vy);
      if (sp > 1) {
        const ok = this.walk(c, vx, vy, dt);
        if (!ok) c.stuck = (c.stuck || 0) + dt; else c.stuck = Math.max(0, (c.stuck || 0) - dt);
        if (c.kind !== 'soldier' || c.state !== 'wild') this.face(c, vx, vy, dt);
        c.leg += dt * sp * 0.16;
      }
    }
  }
}
