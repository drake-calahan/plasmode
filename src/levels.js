// Boîtes de Petri : définitions des manches de la campagne et générateur de culture libre.
import { SIM_W as W, SIM_H as H } from './sim.js';

function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }
export function dish(ctx, margin = 22, radius = 300) {
  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = '#ff00ff'; ctx.fillRect(0, 0, W, H);   // magenta : hors de la boîte (verre)
  ctx.globalCompositeOperation = 'destination-out';
  ctx.fillStyle = '#000'; rr(ctx, margin, margin, W - margin * 2, H - margin * 2, radius); ctx.fill();
  ctx.globalCompositeOperation = 'destination-over';
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = '#ff0000'; ctx.strokeStyle = '#ff0000'; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
}
export function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function blobPath(ctx, x, y, r, rnd, lobes = 7, rough = 0.35) {
  ctx.beginPath();
  const n = 32, ph = []; for (let i = 0; i < lobes; i++) ph.push([rnd() * 6.28, 0.5 + rnd(), 1 + Math.floor(rnd() * 4)]);
  for (let i = 0; i <= n; i++) {
    const a = i / n * 6.2832; let k = 1;
    for (const p of ph) k += rough / lobes * 2 * p[1] * Math.sin(a * p[2] + p[0]);
    const px = x + Math.cos(a) * r * k, py = y + Math.sin(a) * r * k;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
}
export function blob(ctx, x, y, r, rnd, lobes, rough) { blobPath(ctx, x, y, r, rnd, lobes, rough); ctx.fill(); }
function line(ctx, pts, w) { ctx.lineWidth = w; ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.stroke(); }
// le sel se dessine en vert, par-dessus, sans effacer la roche
export function salt(ctx, fn) {
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = '#00ff00'; ctx.strokeStyle = '#00ff00'; ctx.lineCap = 'round';
  fn(ctx); ctx.restore(); ctx.fillStyle = '#ff0000'; ctx.strokeStyle = '#ff0000';
}

// lampe tournante
const spin = (speed, phase = 0) => (l, t) => { l.angle = phase + t * speed; };
// lampe qui balaie entre deux angles
const sweep = (a0, a1, period, phase = 0) => (l, t) => { const k = 0.5 - 0.5 * Math.cos((t / period + phase) * 6.2832); l.angle = a0 + (a1 - a0) * k; };
// lampe qui clignote
const blink = (on, off, phase = 0, power = 1.6) => (l, t) => { const c = (t + phase) % (on + off); const k = c < on ? Math.min(1, c / 0.6, (on - c) / 0.6) : 0; l.power = power * Math.max(0, k); };

export const RIVALS = {
  azur:   { name: 'Azur',   organs: { epine: 1, sporange: 1 }, traits: {} },
  carmin: { name: 'Carmin', surge: 22, organs: { sporange: 2 }, traits: { sat: 1.15, speed: 80, sensorAngle: 0.40, sensorDist: 14, tough: 0.95, attack: 1.2, hunger: 0.10, fertility: 0.11 } },
  lichen: { name: 'Lichen', toxin: 30, organs: { epine: 3 }, traits: { sat: 1.6, speed: 46, sensorAngle: 0.8, tough: 1.6, attack: 0.9, capBase: 44000, fertility: 0.085, loss: 0.984 } },
};
const rival = (kind, ai = {}, traits = {}) => ({ kind, surge: RIVALS[kind].surge || 0, toxin: RIVALS[kind].toxin || 0, organs: RIVALS[kind].organs, ...ai, traits: { ...RIVALS[kind].traits, ...traits } });

export const LEVELS = [
  {
    id: 'eveil', tint: [1.0, 1.0, 1.0], name: 'Éveil', sub: 'Une spore s\'ouvre dans le noir.',
    brief: 'Tu n\'es pas un être. Tu es l\'instinct d\'une chose qui pousse.\nMaintiens le clic gauche : la matière afflue vers toi. Déplace la souris sans lâcher : tu traces un courant, et elle le suit.\nMène-la jusqu\'aux nœuds de nourriture.',
    unlock: ['attract'],
    hints: [
      { at: 1.5, text: 'Maintiens le clic gauche sur ta matière, puis tire un trait vers un nœud.' },
      { at: 13, text: 'Le courant que tu traces reste quelques secondes : la matière continue de le suivre.' },
      { at: 26, text: 'La molette change la taille de ton appel et la largeur de tes courants.' },
      { when: g => g.species[0].nodeCount >= 3, text: 'Chaque nœud relié au cœur nourrit l\'organisme et le fait grandir.' },
    ],
    goalText: 'Relie tous les nœuds.',
    walls(ctx) { dish(ctx); const r = rng(3); blob(ctx, 930, 150, 46, r); blob(ctx, 1130, 590, 54, r); },
    hearts: [{ x: 260, y: 360, s: 0 }],
    nodes: [{ x: 540, y: 250 }, { x: 760, y: 480 }, { x: 1010, y: 330, v: 22000, r: 20 }, { x: 1270, y: 200 }, { x: 1440, y: 440 }],
    traits: { scent: 0.22 },
  },
  {
    id: 'detour', tint: [0.75, 0.9, 1.3], name: 'Le détour', sub: 'La roche ne se traverse pas. Le sel ronge.',
    brief: 'Une veine coupée, et tout ce qui est derrière dépérit.\nClic droit : tu repousses la matière. Sers-t\'en pour la retirer du sel, ou pour élaguer.',
    unlock: ['attract', 'repel'],
    hints: [
      { at: 2, text: 'Contourne la roche. Le sel (cristaux pâles) tue ce qui s\'y attarde.' },
      { at: 16, text: 'Clic droit : repousser. La matière fuit ton curseur, et tes courants s\'effacent dessous.' },
      { when: g => g.nodes.some(n => n.owner === 0 && !n.isHeart && !n.connected), text: 'Un nœud clignote : il n\'est plus relié au cœur. Rétablis la veine avant qu\'il ne s\'épuise.' },
    ],
    goalText: 'Relie tous les nœuds.',
    walls(ctx) {
      dish(ctx);
      line(ctx, [[610, 0], [610, 430]], 46);
      line(ctx, [[1090, 720], [1090, 290]], 46);
      const r = rng(11); blob(ctx, 850, 120, 44, r); blob(ctx, 1380, 560, 50, r);
      salt(ctx, c => { c.beginPath(); c.ellipse(610, 560, 70, 100, 0, 0, 6.3); c.fill(); c.beginPath(); c.ellipse(1090, 150, 70, 90, 0, 0, 6.3); c.fill(); c.beginPath(); c.ellipse(1400, 300, 60, 60, 0, 0, 6.3); c.fill(); });
    },
    hearts: [{ x: 230, y: 250, s: 0 }],
    nodes: [{ x: 400, y: 500 }, { x: 830, y: 330, v: 22000, r: 20 }, { x: 870, y: 600 }, { x: 1300, y: 150 }, { x: 1500, y: 420 }, { x: 1250, y: 500 }],
    traits: { scent: 0.55 },
  },
  {
    id: 'contact', tint: [1.0, 1.05, 0.95], name: 'Premier contact', sub: 'Tu n\'es pas seul dans la boîte.',
    brief: 'Une autre colonie pousse en face. Là où deux matières se touchent, la plus dense dévore l\'autre.\nTranche ses veines pour affamer ses nœuds, puis submerge son cœur.',
    unlock: ['attract', 'repel'],
    hints: [
      { at: 2, text: 'Les cœurs sont enkystés pendant la première minute : étends-toi, chaque nœud relié augmente ta masse.' },
      { at: 22, text: 'Concentre ta matière : au contact, la densité l\'emporte.' },
      { at: 48, text: 'Maj + clic : appel total. Toute ta matière répond, même celle qui tient tes veines. À doser.' },
      { when: g => g.species[1].nodeCount >= 3 && g.time > 30, text: 'Ses veines sont son point faible. Trace un courant en travers : ses nœuds s\'éteindront.' },
    ],
    goalText: 'Dévore le cœur d\'Azur.',
    walls(ctx) { dish(ctx); const r = rng(7); blob(ctx, 620, 250, 66, r); blob(ctx, 860, 540, 84, r); blob(ctx, 1100, 230, 58, r); blob(ctx, 420, 570, 46, r); blob(ctx, 1320, 520, 52, r); },
    hearts: [{ x: 200, y: 360, s: 0 }, { x: 1520, y: 360, s: 1 }],
    nodes: [{ x: 420, y: 200 }, { x: 430, y: 420 }, { x: 700, y: 420 }, { x: 760, y: 140 }, { x: 860, y: 340, v: 26000, r: 22 },
      { x: 1000, y: 600 }, { x: 1010, y: 110 }, { x: 1240, y: 360 }, { x: 1300, y: 160 }, { x: 1180, y: 600 }, { x: 620, y: 620 }],
    rivals: { 1: rival('azur', { aggression: 0.35, power: 0.4, delay: 12, tempo: 2.2, prongs: 1 }, { fertility: 0.065, capBase: 24000 }) },
  },
  {
    id: 'lampe', tint: [1.35, 1.05, 0.7], name: 'La lampe', sub: 'La lumière brûle tout ce qu\'elle touche.',
    brief: 'Une lampe tourne au centre de la boîte. Le nœud le plus riche est juste dessous : tiens-le, malgré la brûlure, et la boîte est à toi.\nEspace : le Sursaut. Pendant quelques secondes, ta matière file et mord plus fort.',
    unlock: ['attract', 'repel', 'surge'],
    hints: [
      { at: 2, text: 'Le faisceau tourne. Traverse derrière lui, jamais devant.' },
      { at: 18, text: 'Espace : Sursaut. Vitesse et morsure décuplées, un court instant.' },
    ],
    goalText: 'Tiens le nœud sous la lampe 60 secondes. Ou dévore Azur.',
    goal(g, dt) { const n = g.nodes.find(k => k.v > 40000); if (n && n.owner === 0 && n.connected) g.goalT += dt; return g.goalT >= 60; },
    progress(g) { return { k: g.goalT / 60, text: Math.max(0, Math.ceil(60 - g.goalT)) + ' s' }; },
    walls(ctx) { dish(ctx); const r = rng(21); blob(ctx, 560, 160, 50, r); blob(ctx, 560, 560, 50, r); blob(ctx, 1160, 160, 50, r); blob(ctx, 1160, 560, 50, r); },
    hearts: [{ x: 190, y: 360, s: 0 }, { x: 1530, y: 360, s: 1 }],
    nodes: [{ x: 400, y: 190 }, { x: 400, y: 530 }, { x: 640, y: 360 }, { x: 860, y: 360, v: 42000, r: 24 }, { x: 860, y: 110 }, { x: 860, y: 610 },
      { x: 1080, y: 360 }, { x: 1320, y: 190 }, { x: 1320, y: 530 }],
    lights: [{ x: 860, y: 360, angle: 0, half: 0.22, range: 440, power: 1.3, update: spin(0.42, 1.2) }],
    rivals: { 1: rival('azur', { aggression: 0.55, power: 0.48, delay: 8, heartAfter: 120 }, { fertility: 0.082 }) },
  },
  {
    id: 'carmin', tint: [1.3, 0.8, 1.0], name: 'Carmin', sub: 'Elle est rapide. Elle ne s\'arrête jamais.',
    events: { sugar: 55, sugarMax: 3 },
    brief: 'Carmin lance de longs fouets fragiles et frappe tôt.\nTiens tes couloirs, laisse-la s\'user sur ta masse, puis remonte à sa source.',
    unlock: ['attract', 'repel', 'surge'],
    hints: [{ at: 3, text: 'Carmin attaque vite mais sa matière est fragile. Ne te disperse pas.' }],
    goalText: 'Dévore le cœur de Carmin.',
    walls(ctx) {
      dish(ctx);
      line(ctx, [[520, 240], [1200, 240]], 40);
      line(ctx, [[520, 480], [1200, 480]], 40);
      const r = rng(5); blob(ctx, 860, 360, 40, r);
    },
    hearts: [{ x: 200, y: 360, s: 0 }, { x: 1520, y: 360, s: 2 }],
    nodes: [{ x: 390, y: 140 }, { x: 390, y: 580 }, { x: 640, y: 120 }, { x: 640, y: 360 }, { x: 640, y: 600 },
      { x: 860, y: 120, v: 22000, r: 20 }, { x: 860, y: 600, v: 22000, r: 20 },
      { x: 1080, y: 120 }, { x: 1080, y: 360 }, { x: 1080, y: 600 }, { x: 1330, y: 140 }, { x: 1330, y: 580 }],
    rivals: { 2: rival('carmin', { aggression: 0.9, power: 0.56, delay: 6, tempo: 1.3, heartAfter: 90 }, { fertility: 0.108 }) },
  },
  {
    id: 'sel', tint: [0.85, 1.0, 1.2], name: 'Mer de sel', sub: 'Lichen ne bouge presque pas. Lichen ne meurt presque pas.',
    brief: 'Le sel découpe la boîte en gués étroits. En face, Lichen : lent, épais, patient. Il était là avant toi, et tient déjà trois nœuds.\nE : la Toxine. Un nuage qui dissout tout ce qui n\'est pas toi.',
    unlock: ['attract', 'repel', 'surge', 'toxin'],
    hints: [
      { at: 3, text: 'Passe par les gués entre les bancs de sel.' },
      { at: 20, text: 'E : Toxine, là où pointe ton curseur. Idéale pour trancher une veine épaisse.' },
    ],
    goalText: 'Dévore le cœur de Lichen.',
    walls(ctx) {
      dish(ctx);
      const r = rng(31); blob(ctx, 860, 360, 60, r); blob(ctx, 300, 130, 40, r); blob(ctx, 1420, 590, 40, r);
      salt(ctx, c => {
        c.lineWidth = 86;
        c.beginPath(); c.moveTo(600, 30); c.lineTo(560, 250); c.stroke();
        c.beginPath(); c.moveTo(560, 400); c.lineTo(620, 690); c.stroke();
        c.beginPath(); c.moveTo(1120, 30); c.lineTo(1160, 330); c.stroke();
        c.beginPath(); c.moveTo(1150, 480); c.lineTo(1100, 690); c.stroke();
        c.lineWidth = 60;
        c.beginPath(); c.moveTo(800, 200); c.lineTo(920, 200); c.stroke();
        c.beginPath(); c.moveTo(800, 530); c.lineTo(920, 530); c.stroke();
      });
    },
    hearts: [{ x: 200, y: 360, s: 0 }, { x: 1520, y: 360, s: 3 }],
    nodes: [{ x: 380, y: 250 }, { x: 380, y: 520 }, { x: 560, y: 325 }, { x: 760, y: 110 }, { x: 760, y: 620 }, { x: 860, y: 250, v: 24000, r: 21 }, { x: 860, y: 480, v: 24000, r: 21 },
      { x: 980, y: 110 }, { x: 980, y: 620 }, { x: 1155, y: 405, o: 3 }, { x: 1340, y: 200, o: 3 }, { x: 1340, y: 470, o: 3 }],
    rivals: { 3: rival('lichen', { aggression: 0.45, power: 0.5, delay: 8, tempo: 2.0 }) },
  },
  {
    id: 'trois', tint: [1.1, 0.9, 1.25], name: 'Trois cœurs', sub: 'Deux rivales. Elles se haïssent autant qu\'elles te haïssent.',
    events: { sugar: 60, sugarMax: 3, antibiotic: 50 },
    brief: 'Azur et Carmin se disputent la même gélose. Laisse-les se saigner, ou frappe celle qui tourne le dos.\nA : le Bourgeon. Une source temporaire posée sur ta matière, pour nourrir un assaut loin du cœur.',
    unlock: ['attract', 'repel', 'surge', 'toxin', 'bud'],
    hints: [{ at: 3, text: 'Une colonie qui se bat sur deux fronts a toujours une veine mal gardée.' }, { at: 24, text: 'A : Bourgeon. Pose-le sur ta matière, loin du cœur : elle ne mourra plus de faim pendant un moment.' }],
    goalText: 'Dévore les deux cœurs rivaux.',
    walls(ctx) {
      dish(ctx, 22, 240); const r = rng(77);
      blob(ctx, 860, 400, 80, r); blob(ctx, 520, 300, 54, r); blob(ctx, 1200, 300, 54, r); blob(ctx, 700, 600, 40, r); blob(ctx, 1020, 600, 40, r);
    },
    hearts: [{ x: 220, y: 540, s: 0 }, { x: 860, y: 110, s: 1 }, { x: 1500, y: 540, s: 2 }],
    nodes: [{ x: 300, y: 250 }, { x: 480, y: 500 }, { x: 560, y: 140 }, { x: 700, y: 380 }, { x: 860, y: 270, v: 24000, r: 21 }, { x: 860, y: 580, v: 30000, r: 23 },
      { x: 1020, y: 380 }, { x: 1160, y: 140 }, { x: 1240, y: 500 }, { x: 1420, y: 250 }, { x: 640, y: 250 }, { x: 1080, y: 250 }, { x: 420, y: 640 }, { x: 1300, y: 640 }],
    rivals: { 1: rival('azur', { aggression: 0.55, power: 0.5, delay: 8, heartAfter: 110 }, { fertility: 0.085 }), 2: rival('carmin', { aggression: 0.8, power: 0.55, delay: 8, tempo: 1.4, heartAfter: 110 }, { fertility: 0.09 }) },
  },
  {
    id: 'dedale', tint: [0.7, 0.8, 1.1], name: 'Le dédale', sub: 'Des couloirs, des lampes, et quelque chose qui court dedans.',
    brief: 'La roche impose ses chemins. Trois passages seulement mènent en face, et chacun a sa lampe.\nCarmin connaît déjà le dédale. Apprends-le plus vite qu\'elle.',
    unlock: ['attract', 'repel', 'surge', 'toxin', 'bud'],
    hints: [{ at: 3, text: 'Trois passages vers l\'autre moitié, tous gardés par une lampe. Passe dans le noir.' }],
    goalText: 'Dévore le cœur de Carmin.',
    walls(ctx) {
      dish(ctx, 22, 120);
      const w = 34;
      line(ctx, [[430, 0], [430, 250]], w); line(ctx, [[430, 470], [430, 720]], w);
      line(ctx, [[430, 250], [700, 250]], w); line(ctx, [[640, 470], [640, 720]], w);
      line(ctx, [[860, 130], [860, 295]], w); line(ctx, [[860, 425], [860, 590]], w); line(ctx, [[640, 470], [760, 470]], w);
      line(ctx, [[1290, 0], [1290, 250]], w); line(ctx, [[1290, 470], [1290, 720]], w);
      line(ctx, [[1020, 470], [1290, 470]], w); line(ctx, [[1080, 0], [1080, 250]], w);
      line(ctx, [[960, 250], [1080, 250]], w);
    },
    hearts: [{ x: 210, y: 360, s: 0 }, { x: 1510, y: 360, s: 2 }],
    nodes: [{ x: 300, y: 140 }, { x: 300, y: 590 }, { x: 540, y: 130 }, { x: 540, y: 600 }, { x: 560, y: 360 }, { x: 750, y: 120 }, { x: 750, y: 600 },
      { x: 760, y: 360, v: 22000, r: 20 }, { x: 960, y: 360, v: 22000, r: 20 }, { x: 970, y: 120 }, { x: 970, y: 600 }, { x: 1180, y: 110 }, { x: 1180, y: 360 }, { x: 1170, y: 600 }, { x: 1420, y: 140 }, { x: 1420, y: 590 }],
    lights: [
      { x: 860, y: 60, angle: 1.5708, half: 0.5, range: 230, power: 1.4, update: blink(3, 6, 0, 1.4) },
      { x: 860, y: 660, angle: -1.5708, half: 0.5, range: 230, power: 1.4, update: blink(3, 6, 4.5, 1.4) },
      { x: 860, y: 360, angle: 0, half: 0.2, range: 170, power: 1.4, update: spin(0.55, 0.8) },
    ],
    rivals: { 2: rival('carmin', { aggression: 0.8, power: 0.6, delay: 5, tempo: 1.3 }, { capBase: 34000 }) },
  },
  {
    id: 'etau', tint: [0.9, 1.2, 0.85], name: 'L\'étau', sub: 'Au milieu. Entre deux faims.',
    events: { antibiotic: 40 }, shield: 100,
    brief: 'Tu germes au centre. Lichen à gauche, Azur à droite, déjà étendus, et pas un mur pour te couvrir.\nTiens quatre minutes et elles s\'épuiseront l\'une sur l\'autre. Ou choisis qui meurt en premier.',
    unlock: ['attract', 'repel', 'surge', 'toxin', 'bud'],
    hints: [{ at: 3, text: 'Tu ne tiendras pas deux fronts longtemps. Frappe d\'un côté, tiens de l\'autre.' }],
    goalText: 'Survis quatre minutes. Ou dévore les deux cœurs.',
    goal(g) { return g.time >= 240; },
    progress(g) { const r = Math.max(0, 240 - g.time); return { k: g.time / 240, text: Math.floor(r / 60) + ':' + String(Math.floor(r % 60)).padStart(2, '0') }; },
    walls(ctx) {
      dish(ctx); const r = rng(13);
      blob(ctx, 560, 200, 50, r); blob(ctx, 560, 520, 50, r); blob(ctx, 1160, 200, 50, r); blob(ctx, 1160, 520, 50, r);
      salt(ctx, c => { c.beginPath(); c.ellipse(860, 90, 120, 40, 0, 0, 6.3); c.fill(); c.beginPath(); c.ellipse(860, 630, 120, 40, 0, 0, 6.3); c.fill(); });
    },
    hearts: [{ x: 860, y: 360, s: 0, v: 18000 }, { x: 190, y: 360, s: 3 }, { x: 1530, y: 360, s: 1 }],
    nodes: [{ x: 720, y: 220 }, { x: 720, y: 500 }, { x: 1000, y: 220 }, { x: 1000, y: 500 }, { x: 560, y: 360, v: 22000, r: 20 }, { x: 1160, y: 360, v: 22000, r: 20 },
      { x: 380, y: 170, o: 3 }, { x: 380, y: 550, o: 3 }, { x: 1340, y: 170, o: 1 }, { x: 1340, y: 550, o: 1 }, { x: 860, y: 190 }, { x: 860, y: 530 }, { x: 400, y: 360 }, { x: 1320, y: 360 }],
    rivals: { 3: rival('lichen', { aggression: 0.7, power: 0.55, delay: 7, heartAfter: 110 }), 1: rival('azur', { aggression: 0.8, power: 0.58, delay: 6, heartAfter: 110 }, { fertility: 0.105 }) },
  },
  {
    id: 'finale', tint: [1.4, 0.75, 0.7], name: 'Culture finale', sub: 'Une seule souche sortira de cette boîte.',
    events: { sugar: 50, sugarMax: 4, antibiotic: 45 }, shield: 110,
    brief: 'Trois colonies déjà installées. Une lampe. Du sel. Et toi, avec tout ce que tu es devenu.',
    unlock: ['attract', 'repel', 'surge', 'toxin', 'bud'],
    hints: [{ at: 3, text: 'Tout ce que tu as appris. Tout ce que tu as muté.' }],
    goalText: 'Sois la dernière colonie.',
    walls(ctx) {
      dish(ctx, 22, 200); const r = rng(101);
      blob(ctx, 480, 360, 56, r); blob(ctx, 1240, 360, 56, r); blob(ctx, 860, 160, 44, r); blob(ctx, 860, 560, 44, r);
      blob(ctx, 660, 120, 30, r); blob(ctx, 1060, 600, 30, r);
      salt(ctx, c => { c.beginPath(); c.ellipse(660, 560, 80, 50, 0.4, 0, 6.3); c.fill(); c.beginPath(); c.ellipse(1060, 160, 80, 50, 0.4, 0, 6.3); c.fill(); });
    },
    hearts: [{ x: 200, y: 360, s: 0 }, { x: 1520, y: 360, s: 1 }, { x: 860, y: 70, s: 2, v: 12000 }, { x: 860, y: 650, s: 3, v: 12000 }],
    nodes: [{ x: 340, y: 180 }, { x: 340, y: 540 }, { x: 560, y: 220 }, { x: 560, y: 500 }, { x: 700, y: 360 }, { x: 860, y: 360, v: 44000, r: 25 }, { x: 1020, y: 360 },
      { x: 1160, y: 220 }, { x: 1160, y: 500 }, { x: 1380, y: 180 }, { x: 1380, y: 540 }, { x: 700, y: 200 }, { x: 1020, y: 200 }, { x: 700, y: 520 }, { x: 1020, y: 520 },
      { x: 480, y: 100 }, { x: 480, y: 620 }, { x: 1240, y: 100 }, { x: 1240, y: 620 }],
    pre: [[1380, 180, 1], [1380, 540, 1], [700, 200, 2], [1020, 200, 2], [700, 520, 3], [1020, 520, 3]],
    lights: [{ x: 860, y: 360, angle: 0, half: 0.2, range: 420, power: 1.5, update: spin(-0.5, 0.4) }],
    rivals: {
      1: rival('azur', { aggression: 0.7, power: 0.56, delay: 6, heartAfter: 150 }, { fertility: 0.11, capBase: 34000 }),
      2: rival('carmin', { aggression: 0.95, power: 0.62, delay: 5, tempo: 1.2, heartAfter: 150 }, { capBase: 32000 }),
      3: rival('lichen', { aggression: 0.6, power: 0.55, delay: 7, heartAfter: 150 }),
    },
  },
  {
    id: 'fievre', tint: [1.15, 0.8, 1.3], name: 'La fièvre', sub: 'Quelque chose est entré dans tes veines.',
    events: { phage: { at: 32, every: 52, n: 2200, target: 'any' } }, phage: { s: 3 },
    brief: 'Le laborantin a versé une goutte trouble sur la gélose. Un phage : il ne pousse pas, il ne tient rien, il dévore de proche en proche ce qui est relié.\nTes veines sont ses routes. Tranche-les avant lui, au clic droit, et il meurt de faim. Azur brûle de la même fièvre.',
    unlock: ['attract', 'repel', 'surge', 'toxin'],
    hints: [{ at: 3, text: 'Étends-toi, mais garde un œil sur tes veines.' }],
    goalText: 'Dévore le cœur d\'Azur.',
    walls(ctx) { dish(ctx); const r = rng(41); blob(ctx, 600, 200, 52, r); blob(ctx, 1120, 520, 52, r); blob(ctx, 860, 360, 46, r); blob(ctx, 620, 560, 38, r); blob(ctx, 1100, 170, 38, r); },
    hearts: [{ x: 200, y: 360, s: 0 }, { x: 1520, y: 360, s: 1 }],
    nodes: [{ x: 400, y: 190 }, { x: 400, y: 530 }, { x: 620, y: 380 }, { x: 760, y: 170 }, { x: 760, y: 560 }, { x: 860, y: 110 }, { x: 860, y: 620, v: 24000, r: 21 },
      { x: 960, y: 170 }, { x: 960, y: 560 }, { x: 1100, y: 350 }, { x: 1320, y: 190 }, { x: 1320, y: 530 }],
    rivals: { 1: rival('azur', { aggression: 0.6, power: 0.52, delay: 7 }, { fertility: 0.095 }) },
  },
];

// ---- Culture libre : boîte aléatoire ----
export function randomLevel(seed, nRivals = 2, hard = 1, plain = false) {
  const r = rng(seed);
  const kinds = ['azur', 'carmin', 'lichen'];
  const spots = [[200, 360], [1520, 360], [860, 80], [860, 640]];
  if (nRivals === 2) { spots[1] = [1480, 160]; spots[2] = [1480, 560]; }
  const hearts = [{ x: spots[0][0], y: spots[0][1], s: 0 }];
  const rivals = {};
  const order = [0, 1, 2].sort(() => r() - 0.5);
  for (let i = 0; i < nRivals; i++) {
    const s = i + 1, k = kinds[order[i]];
    hearts.push({ x: spots[s][0], y: spots[s][1], s: k === 'azur' ? 1 : k === 'carmin' ? 2 : 3 });
    rivals[k === 'azur' ? 1 : k === 'carmin' ? 2 : 3] = rival(k, { aggression: 0.5 + 0.3 * r() + 0.1 * hard, power: 0.5 + 0.08 * hard, delay: 7 - hard },
      { fertility: (RIVALS[k].traits.fertility || 0.1) * (0.9 + 0.15 * hard) });
  }
  const rocks = [], nodes = [], salts = [];
  const far = (x, y, list, d) => list.every(p => Math.hypot(p.x - x, p.y - y) > d);
  const nr = 4 + Math.floor(r() * 5);
  for (let i = 0; i < 200 && rocks.length < nr; i++) {
    const x = 240 + r() * 1240, y = 90 + r() * 540, rad = 34 + r() * 50;
    if (far(x, y, hearts, 170 + rad) && far(x, y, rocks, 150)) rocks.push({ x, y, rad, seed: Math.floor(r() * 1e6) });
  }
  const ns = plain ? 0 : Math.floor(r() * 4);
  for (let i = 0; i < 100 && salts.length < ns; i++) {
    const x = 300 + r() * 1120, y = 100 + r() * 520;
    if (far(x, y, hearts, 230) && far(x, y, salts, 200)) salts.push({ x, y, rx: 50 + r() * 60, ry: 36 + r() * 50, a: r() * 3 });
  }
  const nn = 13 + Math.floor(r() * 6);
  for (let i = 0; i < 2000 && nodes.length < nn; i++) {
    const x = 130 + r() * 1460, y = 80 + r() * 560;
    const edge = Math.min(x - 22, W - 22 - x) < 150 && Math.min(y - 22, H - 22 - y) < 120;
    if (edge) continue;
    if (!far(x, y, hearts, 150) || !far(x, y, nodes, 150)) continue;
    if (!rocks.every(k => Math.hypot(k.x - x, k.y - y) > k.rad * 1.5 + 30)) continue;
    if (!salts.every(k => Math.hypot(k.x - x, k.y - y) > Math.max(k.rx, k.ry) + 30)) continue;
    const rich = r() < 0.2;
    nodes.push({ x, y, v: rich ? 26000 : 16000, r: rich ? 22 : 17 });
  }
  const lights = [];
  if (!plain && r() < 0.45) lights.push({ x: 860, y: 360, angle: 0, half: 0.2, range: 420, power: 1.6, update: spin((r() < 0.5 ? -1 : 1) * (0.3 + r() * 0.25), r() * 6) });
  return {
    id: 'libre', name: 'Culture libre', sub: 'Souche n° ' + seed, free: true, seed,
    brief: 'Une boîte tirée au hasard. En face : ' + Object.values(rivals).map(v => RIVALS[v.kind].name).join(', ') + '.' + (lights.length ? ' Une lampe tourne au centre.' : ''),
    unlock: ['attract', 'repel', 'surge', 'toxin', 'bud'], hints: [], goalText: 'Sois la dernière colonie.',
    walls(ctx) {
      dish(ctx, 22, 220);
      for (const k of rocks) blob(ctx, k.x, k.y, k.rad, rng(k.seed));
      salt(ctx, c => { for (const k of salts) { c.beginPath(); c.ellipse(k.x, k.y, k.rx, k.ry, k.a, 0, 6.3); c.fill(); } });
    },
    hearts, nodes, rivals, lights,
    events: plain ? null : { sugar: 55, sugarMax: 3, ...(r() < 0.5 ? { antibiotic: 45 } : {}) },
  };
}

// boîte d'ambiance pour l'écran titre : trois colonies qui jouent seules
export function demoLevel(n = 2) {
  const l = randomLevel(4242 + Math.floor(Math.random() * 500), n, 1, true);
  l.id = 'demo'; l.demo = true;
  return l;
}
