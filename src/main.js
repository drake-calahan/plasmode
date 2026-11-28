import { createGL } from './gl.js';
import { Sim, SIM_W, SIM_H } from './sim.js';
import { Renderer } from './render.js';
import { Game, PALETTES } from './game.js';
import { LEVELS } from './levels.js';

const canvas = document.getElementById('c');
const gl = createGL(canvas);
const q = new URLSearchParams(location.search);
const sim = new Sim(gl, Number(q.get('aw') || 1024), Number(q.get('ah') || 1024));
const ren = new Renderer(gl, canvas);
const game = new Game(sim);
window.__g = { game, sim, ren, gl };
for (let s = 0; s < 4; s++) { ren.deep.set(PALETTES[s].deep, s * 3); ren.mid.set(PALETTES[s].mid, s * 3); ren.hot.set(PALETTES[s].hot, s * 3); }

let forced = null;
function fit() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = forced ? forced[0] : Math.round(innerWidth * dpr), h = forced ? forced[1] : Math.round(innerHeight * dpr);
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  ren.resize();
  ren.view[0] = SIM_W / 2; ren.view[1] = SIM_H / 2; ren.view[2] = ren.baseScale();
}
addEventListener('resize', fit); fit();

const input = { x: 0, y: 0, l: false, r: false, radius: 150 };
canvas.addEventListener('mousemove', e => { input.x = e.clientX; input.y = e.clientY; });
canvas.addEventListener('mousedown', e => { if (e.button === 0) input.l = true; if (e.button === 2) input.r = true; });
addEventListener('mouseup', e => { if (e.button === 0) input.l = false; if (e.button === 2) input.r = false; });
canvas.addEventListener('contextmenu', e => e.preventDefault());
canvas.addEventListener('wheel', e => { input.radius = Math.max(50, Math.min(420, input.radius * (e.deltaY > 0 ? 0.88 : 1.14))); e.preventDefault(); }, { passive: false });

game.load(LEVELS[0]);
const dbg = document.createElement('div'); dbg.id = 'dbg'; document.body.appendChild(dbg);

let last = performance.now(), acc = 0, fps = 60, time = 0, auto = null;
function frame(now) {
  const rdt = Math.min(0.1, (now - last) / 1000); last = now;
  fps += (1 / Math.max(rdt, 1e-4) - fps) * 0.05;
  time += rdt;
  acc += rdt; let steps = 0;
  while (acc >= 1 / 60 && steps < 3) { update(); acc -= 1 / 60; steps++; }
  if (acc > 0.1) acc = 0;
  render();
  requestAnimationFrame(frame);
}
let wx = 0, wy = 0;
function update() {
  const dpr = canvas.width / innerWidth;
  if (auto) { wx = auto.x; wy = auto.y; input.l = auto.mode > 0; input.r = auto.mode < 0; input.radius = auto.r || input.radius; }
  else [wx, wy] = ren.screenToWorld(input.x * dpr, input.y * dpr);
  game.setPlayerWill(wx, wy, input.l ? 1 : input.r ? -1 : 0, input.radius);
  game.step(1 / 60);
}
function render() {

  ren.clearSprites();
  for (const n of game.nodes) {
    const col = n.owner >= 0 ? PALETTES[n.owner].mid : [0.30, 0.52, 0.28];
    const cc = n.capBy >= 0 ? PALETTES[n.capBy].mid : col;
    ren.sprite(n.x, n.y, n.r * 2.2, n.isHeart ? 1 : 0, cc[0] * 0.4 + col[0] * 0.6, cc[1] * 0.4 + col[1] * 0.6, cc[2] * 0.4 + col[2] * 0.6,
      n.prog, n.phase, n.owner < 0 || n.connected ? 1 : 0, 0, 0);
  }
  const pc = PALETTES[0].hot;
  ren.sprite(wx, wy, input.radius, 2, pc[0], pc[1], pc[2], 0, input.l ? 1 : input.r ? -1 : 0, input.l || input.r ? 1 : 0.35);
  ren.draw(sim, time, game.P.loss, game.P.lights, game.P.lightsB, game.P.lightN);
  dbg.textContent = `${fps.toFixed(0)} fps  ` + game.species.filter(s => s.active).map(s => `${PALETTES[s.s].name}:${Math.round(s.count)}/${Math.round(s.cap)}`).join('  ') + `  ${game.state}`;
}
requestAnimationFrame(frame);

// ---- outils de développement ----
Object.assign(window.__g, {
  view(x, y, z) { ren.view[0] = x; ren.view[1] = y; ren.view[2] = ren.baseScale() * z; },
  size(w, h) { forced = w ? [w, h] : null; fit(); },
  auto(a) { auto = a; },
  async advance(sec) { const n = Math.round(sec * 60); for (let i = 0; i < n; i++) { update(); if (i % 4 === 3) { gl.flush(); await new Promise(r => setTimeout(r, 0)); } } time += sec; },
  async shot(name, q = 0.9) { render(); const b = await new Promise(r => canvas.toBlob(r, 'image/jpeg', q)); await fetch('/__shot/' + name, { method: 'POST', body: b }); return name; },
  async series(prefix, times) { let t = 0; for (const x of times) { await this.advance(x - t); t = x; await this.shot(prefix + x); } return this.info(); },
  info() { return { fps: Math.round(fps), t: +game.time.toFixed(1), state: game.state, sp: game.species.filter(s => s.active).map(s => ({ s: s.s, n: Math.round(s.count), cap: Math.round(s.cap), nodes: s.nodeCount, alive: s.alive })) }; },
});
