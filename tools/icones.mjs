// Fabrique les icônes de l'application (PNG) sans aucune dépendance : un réseau doré sur fond de nuit.
// Usage : node tools/icones.mjs   (écrit icons/icone-192.png, icone-512.png, icone-masque-512.png)
import { deflateSync } from 'node:zlib';
import { writeFileSync, mkdirSync } from 'node:fs';

const crcTable = new Uint32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = buf => { let c = 0xffffffff; for (const b of buf) c = crcTable[(c ^ b) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const chunk = (type, data) => { const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const td = Buffer.concat([Buffer.from(type), data]); const cr = Buffer.alloc(4); cr.writeUInt32BE(crc(td)); return Buffer.concat([len, td, cr]); };
function png(size, rgba) {
  const raw = Buffer.alloc((size * 4 + 1) * size);
  for (let y = 0; y < size; y++) { raw[y * (size * 4 + 1)] = 0; rgba.copy(raw, y * (size * 4 + 1) + 1, y * size * 4, (y + 1) * size * 4); }
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4); ihdr[8] = 8; ihdr[9] = 6;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}

// le dessin, en coordonnées 0..1 : un cœur, des veines qui partent vers des nœuds
const heart = [0.34, 0.56];
const nodes = [[0.70, 0.28], [0.76, 0.66], [0.50, 0.82], [0.22, 0.26], [0.52, 0.40]];
const veins = [[heart, nodes[4]], [nodes[4], nodes[0]], [nodes[4], nodes[1]], [heart, nodes[2]], [heart, nodes[3]], [nodes[1], nodes[2]], [nodes[3], nodes[4]]];
const seg = (px, py, a, b) => { const vx = b[0] - a[0], vy = b[1] - a[1], t = Math.max(0, Math.min(1, ((px - a[0]) * vx + (py - a[1]) * vy) / (vx * vx + vy * vy))); return Math.hypot(px - a[0] - vx * t, py - a[1] - vy * t); };

function draw(size, pad, round) {
  const out = Buffer.alloc(size * size * 4);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const u = (x + 0.5) / size, v = (y + 0.5) / size;
    // coins arrondis (icône ordinaire) ou plein cadre (icône « masquable »)
    const r = round, dx = Math.max(0, Math.abs(u - 0.5) - (0.5 - r)), dy = Math.max(0, Math.abs(v - 0.5) - (0.5 - r));
    const alpha = round ? Math.max(0, Math.min(1, (r - Math.hypot(dx, dy)) * size)) : 1;
    const px = (u - 0.5) / (1 - pad * 2) + 0.5, py = (v - 0.5) / (1 - pad * 2) + 0.5;
    let d = 1e9; for (const [a, b] of veins) d = Math.min(d, seg(px, py + 0.012 * Math.sin(px * 19), a, b));
    const vein = Math.exp(-d * d * 2600), glow = Math.exp(-d * 13) * 0.42;
    let nd = 0; for (const n of nodes) nd += Math.exp(-((px - n[0]) ** 2 + (py - n[1]) ** 2) * 900);
    const hd = Math.hypot(px - heart[0], py - heart[1]), hc = Math.exp(-hd * hd * 240), ring = Math.exp(-((hd - 0.105) ** 2) * 5200) * 0.8;
    const vig = 1 - 0.55 * Math.min(1, Math.hypot(u - 0.5, v - 0.5) * 1.5);
    let R = 0.006 * vig + 0.002, G = 0.011 * vig + 0.003, B = 0.018 * vig + 0.005;
    const k = vein + glow;
    R += 1.00 * k + 1.0 * hc + 0.9 * ring + 0.9 * nd; G += 0.66 * k + 0.9 * hc + 0.6 * ring + 0.78 * nd; B += 0.12 * k + 0.55 * hc + 0.12 * ring + 0.35 * nd;
    const o = (y * size + x) * 4, tm = c => Math.round(255 * Math.pow(Math.min(1, c / (1 + c * 0.35) * 1.3), 1 / 2.2));
    out[o] = tm(R); out[o + 1] = tm(G); out[o + 2] = tm(B); out[o + 3] = Math.round(alpha * 255);
  }
  return png(size, out);
}

mkdirSync('icons', { recursive: true });
writeFileSync('icons/icone-192.png', draw(192, 0.02, 0.22));
writeFileSync('icons/icone-512.png', draw(512, 0.02, 0.22));
writeFileSync('icons/icone-masque-512.png', draw(512, 0.14, 0));
console.log('icônes écrites dans icons/');
