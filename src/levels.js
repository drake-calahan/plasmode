// Boîtes de Petri : définitions des manches.
import { SIM_W as W, SIM_H as H } from './sim.js';

function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }
export function dish(ctx, margin = 22, radius = 300) {
  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = '#ff0000'; ctx.fillRect(0, 0, W, H);
  ctx.globalCompositeOperation = 'destination-out';
  ctx.fillStyle = '#000'; rr(ctx, margin, margin, W - margin * 2, H - margin * 2, radius); ctx.fill();
  ctx.globalCompositeOperation = 'destination-over';
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = '#ff0000'; ctx.strokeStyle = '#ff0000';
}
// générateur pseudo-aléatoire déterministe
export function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export function blob(ctx, x, y, r, rnd, lobes = 7, rough = 0.35) {
  ctx.beginPath();
  const n = 28, ph = []; for (let i = 0; i < lobes; i++) ph.push([rnd() * 6.28, 0.5 + rnd(), 1 + Math.floor(rnd() * 4)]);
  for (let i = 0; i <= n; i++) {
    const a = i / n * 6.2832; let k = 1;
    for (const p of ph) k += rough / lobes * 2 * p[1] * Math.sin(a * p[2] + p[0]);
    const px = x + Math.cos(a) * r * k, py = y + Math.sin(a) * r * k;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath(); ctx.fill();
}
export function salt(ctx, fn) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = '#00ff00'; ctx.strokeStyle = '#00ff00'; fn(ctx); ctx.restore(); ctx.fillStyle = '#ff0000'; }

export const LEVELS = [
  {
    id: 'test', name: 'Banc d\'essai',
    walls(ctx) {
      dish(ctx);
      const r = rng(7);
      blob(ctx, 620, 250, 70, r); blob(ctx, 860, 520, 90, r); blob(ctx, 1100, 230, 60, r);
      blob(ctx, 420, 560, 50, r); blob(ctx, 1320, 520, 55, r);
    },
    hearts: [{ x: 200, y: 360, s: 0 }, { x: 1520, y: 360, s: 1 }],
    nodes: [
      { x: 420, y: 200 }, { x: 430, y: 420 }, { x: 700, y: 420 }, { x: 760, y: 140 }, { x: 860, y: 340, v: 26000, r: 22 },
      { x: 1000, y: 600 }, { x: 1010, y: 110 }, { x: 1240, y: 360 }, { x: 1300, y: 160 }, { x: 1180, y: 600 }, { x: 620, y: 620 },
    ],
    rivals: { 1: { persona: 'balanced', aggression: 0.6, power: 0.5 } },
  },
];
