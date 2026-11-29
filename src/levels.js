// Les lieux : la campagne en six actes et un épilogue, la culture libre et la boîte d'ambiance du titre.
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
// anneau de verre (une autre boîte) avec une ouverture : centre, rayon, épaisseur, angle et largeur de l'ouverture
function ring(ctx, x, y, R, thick, gapAt, gapW) { ctx.lineWidth = thick; ctx.lineCap = 'butt'; ctx.beginPath(); ctx.arc(x, y, R, gapAt + gapW / 2, gapAt - gapW / 2 + 6.2832); ctx.stroke(); ctx.lineCap = 'round'; }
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
  azur:      { name: 'Azur',      organs: { epine: 1, sporange: 1 }, traits: {} },
  carmin:    { name: 'Carmin',    surge: 22, organs: { sporange: 2 }, traits: { sat: 1.15, speed: 80, sensorAngle: 0.40, sensorDist: 14, tough: 0.95, attack: 1.2, hunger: 0.10, fertility: 0.11 } },
  lichen:    { name: 'Lichen',    toxin: 30, organs: { epine: 3 }, traits: { sat: 1.6, speed: 46, sensorAngle: 0.8, tough: 1.6, attack: 0.9, capBase: 44000, fertility: 0.085, loss: 0.984 } },
  leviathan: { name: 'Léviathan', toxin: 18, organs: { epine: 6 }, traits: { sat: 2.2, speed: 40, sensorAngle: 0.85, tough: 1.9, attack: 1.0, capBase: 60000, fertility: 0.07, loss: 0.99, hunger: 0.06 } },
};
const rival = (kind, ai = {}, traits = {}) => ({ kind, surge: RIVALS[kind].surge || 0, toxin: RIVALS[kind].toxin || 0, organs: RIVALS[kind].organs, ...ai, traits: { ...RIVALS[kind].traits, ...traits } });

const ALL = ['attract', 'repel', 'surge', 'toxin', 'bud', 'epine', 'sporange', 'ganglion'];
const ALL3 = [...ALL, 'oeil'];   // l'Œil s'ajoute à l'acte III
const HOSTK = [...ALL3.filter(k => k !== 'bud'), 'host'];   // acte V : le corps de l'hôte remplace le bourgeon

// ---- la rue : des pâtés de maisons vus de haut, comme sur un plan, et une chaussée marquée ----
function cityPlan(ctx) {
  const C = '#ff0080', M = '#000050';
  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
  // marquage : ligne médiane en pointillés, passages piétons, le rond du métro (dessinés d'abord, les immeubles passent dessus)
  ctx.fillStyle = M; ctx.strokeStyle = M;
  for (let x = 20; x < W; x += 130) ctx.fillRect(x, 716, 70, 8);
  for (const cx of [830, 2130]) for (let y = 300 - 280; y < 500; y += 130) ctx.fillRect(cx - 4, y, 8, 70);
  for (const cx of [1430, 2830]) for (let y = 960; y < 1420; y += 130) ctx.fillRect(cx - 4, y, 8, 70);
  for (const x0 of [640, 1000, 1240, 1600, 1940, 2300, 2640, 3000]) for (let k = 0; k < 9; k++) ctx.fillRect(x0, 590 + k * 30, 46, 14);   // passages piétons
  ctx.lineWidth = 10; ctx.beginPath(); ctx.arc(3250, 720, 84, 0, 6.2832); ctx.stroke();
  for (let k = 0; k < 7; k++) ctx.fillRect(3250 - 60 + k * 18, 690, 8, 60);   // les marches du métro
  // immeubles
  ctx.fillStyle = C;
  for (const b of [[0, 0, 700, 520], [960, 0, 1040, 520], [2260, 0, 1180, 520], [0, 920, 1300, 520], [1560, 920, 1140, 520], [2960, 920, 480, 520]]) ctx.fillRect(b[0], b[1], b[2], b[3]);
  // voitures garées, abribus, arbres
  for (const c of [[1090, 536, 180, 76], [1530, 536, 180, 76], [2420, 828, 180, 76], [560, 828, 180, 76], [1780, 828, 180, 76], [2700, 536, 180, 76], [760, 60, 70, 170], [1466, 1000, 70, 170], [2866, 1010, 70, 170]]) { rr(ctx, c[0], c[1], c[2], c[3], 26); ctx.fill(); }
  for (const t of [[420, 548], [1400, 548], [1900, 892], [2300, 548], [3120, 892], [1000, 892], [2140, 892]]) { ctx.beginPath(); ctx.arc(t[0], t[1], 26, 0, 6.2832); ctx.fill(); }
  ctx.fillStyle = '#ff0000'; ctx.strokeStyle = '#ff0000';
}

// ---- la ville vue de haut : un quadrillage de rues, une avenue, un boulevard en biais, une place ----
function cityGrid(ctx) {
  const C = '#ff0080', M = '#000050';
  const xs = [300, 860, 1420, 1980, 2540, 3100], ys = [200, 720, 1240];
  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
  // marquage : l'axe de l'avenue, les passages aux carrefours, le rond des stations
  ctx.fillStyle = M; ctx.strokeStyle = M;
  for (let x = 20; x < W; x += 120) ctx.fillRect(x, 716, 64, 8);
  for (const x of xs) for (const y of ys) for (let k = 0; k < 5; k++) { ctx.fillRect(x - 100, y - 30 + k * 14, 26, 7); ctx.fillRect(x + 74, y - 30 + k * 14, 26, 7); }
  ctx.lineWidth = 9;
  for (const [x, y] of [[300, 200], [3100, 1240], [300, 1240], [3100, 200], [860, 200], [2540, 720], [1420, 1240], [1980, 1240], [1420, 720]]) { ctx.beginPath(); ctx.arc(x, y, 62, 0, 6.2832); ctx.stroke(); }
  // pâtés de maisons entre les rues
  ctx.fillStyle = C;
  const bx = [[0, 252], [348, 812], [908, 1372], [1468, 1932], [2028, 2492], [2588, 3052], [3148, W]], by = [[0, 152], [248, 655], [785, 1192], [1288, H]];
  for (const [x0, x1] of bx) for (const [y0, y1] of by) { rr(ctx, x0, y0, x1 - x0, y1 - y0, 14); ctx.fill(); }
  // le boulevard en biais, de la station centrale vers le nord-est, et la place ronde à l'est
  ctx.globalCompositeOperation = 'destination-out';
  ctx.strokeStyle = '#000'; ctx.fillStyle = '#000'; ctx.lineCap = 'round';
  line(ctx, [[1420, 720], [1980, 200]], 92);
  ctx.beginPath(); ctx.arc(2540, 720, 150, 0, 6.2832); ctx.fill();
  ctx.globalCompositeOperation = 'destination-over';
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
  ctx.globalCompositeOperation = 'source-over';
  // la fontaine de la place, un kiosque, quelques arbres le long de l'avenue
  ctx.fillStyle = C;
  ctx.beginPath(); ctx.arc(2540, 640, 30, 0, 6.2832); ctx.fill();
  for (const x of [560, 1120, 2250, 2820]) { ctx.beginPath(); ctx.arc(x, 668, 13, 0, 6.2832); ctx.fill(); ctx.beginPath(); ctx.arc(x + 30, 772, 13, 0, 6.2832); ctx.fill(); }
  ctx.fillStyle = '#ff0000'; ctx.strokeStyle = '#ff0000';
}

// ---- la fourmilière : des galeries creusées dans la terre, à l'échelle du laboratoire ----
// rooms : [x, y, rayon] ; tunnels : [[points], largeur]
function nest(ctx, rooms, tunnels, seed = 7, trails = []) {
  const rnd = rng(seed);
  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = '#ff0000'; ctx.fillRect(0, 0, W, H);
  ctx.globalCompositeOperation = 'destination-out';
  ctx.fillStyle = '#000'; ctx.strokeStyle = '#000'; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const [pts, w] of tunnels) {
    line(ctx, pts, w);
    // parois irrégulières : des renflements le long de chaque tronçon
    for (let i = 0; i < pts.length - 1; i++) {
      const len = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]), n = Math.max(1, Math.round(len / 150));
      for (let k = 0; k < n; k++) { const u = (k + rnd()) / n; blob(ctx, pts[i][0] + (pts[i + 1][0] - pts[i][0]) * u + (rnd() - 0.5) * w * 0.35, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * u + (rnd() - 0.5) * w * 0.35, w * (0.46 + rnd() * 0.2), rnd, 5, 0.3); }
    }
  }
  for (const r of rooms) blob(ctx, r[0], r[1], r[2], rnd, 6, 0.26);
  ctx.globalCompositeOperation = 'destination-over';
  // les pistes des fourmis : un pointillé usé sur la terre, seulement là où la galerie est creusée
  ctx.strokeStyle = '#0000a0'; ctx.setLineDash([6, 22]);   // le flou des murs mange les traits fins : un bleu plus fort, un trait plus large
  for (const t of trails) line(ctx, t, 9);
  ctx.setLineDash([]);
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = '#ff0000'; ctx.strokeStyle = '#ff0000';
}

// ---- le laboratoire : un plan vu de haut, deux fois plus grand qu'une boîte dans chaque sens ----
// portes : les passages listés dans `shut` sont murés (pièces pas encore accessibles)
const LAB = {
  T: 30,
  rooms: {
    humide: { x: 30, y: 30, w: 870, h: 730, name: 'Salle humide' },
    froide: { x: 30, y: 760, w: 870, h: 650, name: 'Chambre froide' },
    couloir: { x: 900, y: 30, w: 300, h: 1380, name: 'Couloir' },
    culture: { x: 1200, y: 30, w: 1100, h: 670, name: 'Salle de culture' },
    machines: { x: 1200, y: 700, w: 1100, h: 710, name: 'Salle des machines' },
    reserve: { x: 2300, y: 30, w: 1110, h: 590, name: 'Réserve' },
    bureau: { x: 2300, y: 620, w: 1110, h: 790, name: 'Bureau' },
  },
};
function labPlan(ctx, shut = []) {
  const T = LAB.T, C = '#ff0080';   // rouge + demi-bleu : rendu « plan »
  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = C; ctx.strokeStyle = C; ctx.lineCap = 'butt'; ctx.lineJoin = 'miter';
  // enceinte
  ctx.fillRect(0, 0, W, T); ctx.fillRect(0, H - T, W, T); ctx.fillRect(0, 0, T, H); ctx.fillRect(W - T, 0, T, H);
  // cloison verticale ou horizontale avec des portes : [début, fin, nom]
  const wallV = (x, y0, y1, doors) => { let y = y0; for (const [a, b, name] of doors) { if (!shut.includes(name)) { ctx.fillRect(x - T / 2, y, T, a - y); y = b; } } ctx.fillRect(x - T / 2, y, T, y1 - y); };
  const wallH = (y, x0, x1, doors) => { let x = x0; for (const [a, b, name] of doors) { if (!shut.includes(name)) { ctx.fillRect(x, y - T / 2, a - x, T); x = b; } } ctx.fillRect(x, y - T / 2, x1 - x, T); };
  wallV(900, 30, 1410, [[330, 480, 'humide'], [1010, 1160, 'froide']]);
  wallV(1200, 30, 1410, [[290, 440, 'culture'], [990, 1140, 'machines']]);
  wallV(2300, 30, 1410, [[240, 390, 'reserve'], [1040, 1190, 'bureau']]);
  wallH(760, 30, 900, []);
  wallH(700, 1200, 2300, [[1650, 1800, 'cm']]);
  wallH(620, 2300, 3410, [[2800, 2950, 'rb']]);
  const box = (x, y, w, h, r = 10) => { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill(); };
  const disc = (x, y, r) => { ctx.beginPath(); ctx.arc(x, y, r, 0, 6.3); ctx.fill(); };
  // salle humide : paillasse de l'évier, îlot
  box(130, 60, 620, 86); box(430, 500, 330, 96); box(60, 560, 90, 150);
  // chambre froide : rayonnages
  box(150, 860, 86, 430); box(440, 860, 86, 430); box(720, 1180, 120, 180);
  // couloir : chariot
  box(1010, 640, 96, 130, 16); box(960, 1250, 180, 60);
  // salle de culture : deux paillasses, incubateurs
  box(1360, 170, 760, 80); box(1360, 470, 760, 80); box(2050, 60, 200, 70);
  // salle des machines : baies, centrifugeuse
  box(1340, 830, 96, 450); box(1580, 830, 96, 300); disc(2060, 1180, 92); box(1880, 760, 300, 70);
  // réserve : rayonnages de sucre
  box(2480, 110, 70, 380); box(2760, 180, 70, 340); box(3060, 110, 70, 380); box(3300, 60, 80, 200);
  // bureau : table, armoire
  box(2680, 880, 420, 110); disc(2890, 1070, 44); box(2350, 1250, 90, 140); box(3200, 680, 180, 80);
  ctx.fillStyle = '#ff0000'; ctx.strokeStyle = '#ff0000';
}
const labZones = ctx => { ctx.fillStyle = '#ff0000'; ctx.fillRect(30, 760, 870, 650); ctx.fillStyle = '#00ff00'; ctx.fillRect(1200, 700, 1100, 710); };
const labLabels = (rooms) => [
  ...rooms.map(k => ({ x: LAB.rooms[k].x + LAB.rooms[k].w / 2, y: LAB.rooms[k].y + LAB.rooms[k].h - 46, text: LAB.rooms[k].name })),
  { x: 440, y: 103, text: 'évier' },
  ...(rooms.includes('culture') ? [{ x: 1500, y: 210, text: '· boîte 7 ·' }, { x: 1900, y: 510, text: 'grand bac' }] : []),
  ...(rooms.includes('bureau') ? [{ x: 2890, y: 935, text: 'un vieux carnet' }, { x: 3320, y: 1110, text: 'porte' }, { x: 210, y: 740, text: 'aération' }, { x: 3340, y: 890, text: 'aération' }] : []),
];

export const ACTS = [
  { name: 'La boîte', sub: 'Jours 1 à 5' },
  { name: 'L\'incubateur', sub: 'Jours 6 à 15',
    page: { day: 'Jour 6', text: 'J’ai déménagé la 7 dans l’incubateur, à trente degrés, dans le noir. C’est là qu’on met ce qu’on veut voir grandir. Je me suis coupé le pouce en refermant la porte. Rien de grave. J’ai remis un gant par-dessus.' } },
  { name: 'Dehors', sub: 'Nuits 16 et 17',
    page: { day: 'Nuit 16', text: 'Plus de courant. L’incubateur a fait un bruit de frigo qui s’arrête. J’ai cherché la lampe de poche à tâtons, j’ai ouvert des boîtes pour vérifier, je ne sais plus lesquelles. Tout au fond, derrière les autres, il y en a une que je n’ai jamais ouverte. L’étiquette n’est pas de mon écriture.' } },
  { name: 'Le laboratoire', sub: 'Nuit 17 et Jour 18',
    page: { day: 'Nuit 17, vingt-trois heures', text: 'La vapeur a tourné quarante minutes. J’ai regardé par le hublot : le bac est blanc, propre, mort. J’ai signé la fiche de stérilisation. Puis j’ai vu le couvercle, entrouvert d’un doigt. Je l’ai refermé.' } },
  { name: 'L’hôte', sub: 'Jours 19 à 21',
    page: { day: 'Nuit 18', text: 'Chez moi. J’ai scellé la porte du laboratoire avec du ruban. Du ruban. En partant j’ai pris dans le bureau un vieux carnet, le même modèle que celui-ci. Initiales R. D., il a onze ans. Il parle d’une boîte 0, d’une souche qui « apprend ». La dernière page dit seulement : elle est dans l’évier. Je n’ai jamais su pourquoi le poste était libre. Mon pouce me lance, là où je m’étais coupé. La fatigue.' } },
  { name: 'Lui', sub: 'Jours 22 et 23',
    page: { day: 'Jour 22, au réveil', text: 'Sous l’ongle du pouce, là où je m’étais coupé le jour 6 : un point jaune. Seize jours qu’il attendait là. Il ne part pas. Il ne fait pas mal.' } },
  { name: 'La ville', sub: 'Nuit 24', epilogue: true,
    page: { day: 'Nuit 24', penche: true, text: 'Nous avons fermé le laboratoire à clé, par habitude. Mercier marche devant. Nous n’avons pas froid. Nous ne nous souvenons plus du nom des rues, mais nous savons où elles descendent.' } },
];

export const LEVELS = [
  // ===================== ACTE I : LA BOÎTE =====================
  {
    id: 'eveil', tier: 0, asides: [{ at: 20, text: 'Elle a bougé. Déjà.' }, { when: g => g.species[0].nodeCount >= 5, text: 'Cinq flocons. Elle les veut tous.' }], act: 0, tint: [1.0, 1.0, 1.0], name: 'Éveil', sub: 'Une spore s\'ouvre dans le noir.', par: 55,
    day: 'Jour 1', note: 'Ensemencé la boîte 7 ce matin. Une spore de Physarum, cinq flocons d\'avoine. Rien d\'autre à signaler.',
    brief: 'Tu n\'es pas un être. Tu es l\'instinct d\'une chose qui pousse.\nMaintiens le clic gauche : la matière afflue vers toi. Déplace la souris sans lâcher : tu traces un courant, et elle le suit.\nMène-la jusqu\'aux nœuds de nourriture.',
    unlock: ['attract'],
    hints: [
      { at: 1.5, text: 'Maintiens le clic gauche sur ta matière, puis tire un trait vers un nœud.' },
      { at: 13, text: 'Le courant que tu traces reste quelques secondes : la matière continue de le suivre.' },
      { at: 26, text: 'La molette change la taille de ton appel et la largeur de tes courants.' },
      { when: g => g.species[0].nodeCount >= 3, text: 'Chaque nœud relié au cœur nourrit l\'organisme et le fait grandir.' },
    ],
    goalText: 'Relie tous les nœuds.',
    winText: 'Cinq flocons, un seul réseau. La gélose est à toi.',
    walls(ctx) { dish(ctx); const r = rng(3); blob(ctx, 930, 150, 46, r); blob(ctx, 1130, 590, 54, r); },
    hearts: [{ x: 260, y: 360, s: 0 }],
    nodes: [{ x: 540, y: 250 }, { x: 760, y: 480 }, { x: 1010, y: 330, v: 22000, r: 20 }, { x: 1270, y: 200 }, { x: 1440, y: 440 }],
    traits: { scent: 0.22 },
  },
  {
    id: 'detour', tier: 0, asides: [{ at: 26, text: 'Elle longe le verre. Elle évite le sel, on dirait.' }], act: 0, tint: [0.75, 0.9, 1.3], name: 'Le détour', sub: 'La roche ne se traverse pas. Le sel ronge.', par: 80,
    day: 'Jour 2', note: 'Elle a trouvé les cinq flocons en une nuit. J\'ai ajouté des éclats de verre et un peu de sel, pour voir.',
    brief: 'Une veine coupée, et tout ce qui est derrière dépérit.\nClic droit : tu repousses la matière. Sers-t\'en pour la retirer du sel, ou pour élaguer.',
    unlock: ['attract', 'repel'],
    hints: [
      { at: 2, text: 'Contourne la roche. Le sel (cristaux pâles) tue ce qui s\'y attarde.' },
      { at: 16, text: 'Clic droit : repousser. La matière fuit ton curseur, et tes courants s\'effacent dessous.' },
      { when: g => g.nodes.some(n => n.owner === 0 && !n.isHeart && !n.connected), text: 'Un nœud clignote : il n\'est plus relié au cœur. Rétablis la veine avant qu\'il ne s\'épuise.' },
    ],
    goalText: 'Relie tous les nœuds.',
    winText: 'Tu as appris à lâcher ce qui te ronge.',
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
    id: 'contact', tier: 0, asides: [{ at: 16, text: 'Voyons laquelle recule.' }, { when: g => g.nodes.some(n => n.owner === 1 && !n.isHeart && !n.connected), text: 'Elle a coupé la bleue de son cœur. Un hasard ?' }], act: 0, tint: [1.0, 1.05, 0.95], name: 'Premier contact', sub: 'Tu n\'es pas seul dans la boîte.', par: 170,
    day: 'Jour 4', note: 'Introduit une seconde souche, la bleue, dans la même boîte. D\'ordinaire elles s\'évitent.',
    brief: 'Une autre colonie pousse en face. Là où deux matières se touchent, la plus dense dévore l\'autre.\nTranche ses veines pour affamer ses nœuds, puis submerge son cœur.',
    unlock: ['attract', 'repel'],
    hints: [
      { at: 2, text: 'Les cœurs sont enkystés pendant la première minute : étends-toi, chaque nœud relié augmente ta masse.' },
      { at: 22, text: 'Concentre ta matière : au contact, la densité l\'emporte.' },
      { at: 48, text: 'Maj + clic : appel total. Toute ta matière répond, même celle qui tient tes veines. À doser.' },
      { when: g => g.species[1].nodeCount >= 3 && g.time > 30, text: 'Ses veines sont son point faible. Trace un courant en travers : ses nœuds s\'éteindront.' },
    ],
    goalText: 'Dévore le cœur d\'Azur.',
    winText: 'La bleue pâlit, puis se tait. Il ne reste que toi.',
    walls(ctx) { dish(ctx); const r = rng(7); blob(ctx, 620, 250, 66, r); blob(ctx, 860, 540, 84, r); blob(ctx, 1100, 230, 58, r); blob(ctx, 420, 570, 46, r); blob(ctx, 1320, 520, 52, r); },
    hearts: [{ x: 200, y: 360, s: 0 }, { x: 1520, y: 360, s: 1 }],
    nodes: [{ x: 420, y: 200 }, { x: 430, y: 420 }, { x: 700, y: 420 }, { x: 760, y: 140 }, { x: 860, y: 340, v: 26000, r: 22 },
      { x: 1000, y: 600 }, { x: 1010, y: 110 }, { x: 1240, y: 360 }, { x: 1300, y: 160 }, { x: 1180, y: 600 }, { x: 620, y: 620 }],
    rivals: { 1: rival('azur', { aggression: 0.35, power: 0.4, delay: 12, tempo: 2.2, prongs: 1 }, { fertility: 0.065, capBase: 24000 }) },
  },
  {
    id: 'lampe', tier: 1, asides: [{ at: 30, text: 'Elle attend que le faisceau passe. Elle attend.' }, { when: g => g.goalT > 30, text: 'Trente secondes sous la lampe. Aucune souche ne fait ça.' }], act: 0, tint: [1.35, 1.05, 0.7], name: 'La lampe', sub: 'La lumière brûle tout ce qu\'elle touche.', par: 150,
    day: 'Jour 5', note: 'La souche 7 a dévoré la bleue. Dévoré. J\'installe la lampe : la lumière, elles détestent ça.',
    brief: 'Une lampe tourne au centre de la boîte. Le nœud le plus riche est juste dessous : tiens-le relié, malgré la brûlure, et la boîte est à toi.\nEspace : le Sursaut. Pendant quelques secondes, ta matière file et mord plus fort.',
    unlock: ['attract', 'repel', 'surge'],
    hints: [
      { at: 2, text: 'Le faisceau tourne. Traverse derrière lui, jamais devant.' },
      { at: 18, text: 'Espace : Sursaut. Plus vite, plus fort, un court instant.' },
    ],
    goalText: 'Tiens le nœud sous la lampe 60 secondes. Ou dévore Azur.',
    winText: 'Sous la lampe, quelque chose tient. La lumière n’a pas suffi.',
    goal(g, dt) { const n = g.nodes.find(k => k.v > 40000); if (n && n.owner === 0 && n.connected) g.goalT += dt; return g.goalT >= 60; },
    progress(g) { return { k: g.goalT / 60, text: Math.max(0, Math.ceil(60 - g.goalT)) + ' s' }; },
    walls(ctx) { dish(ctx); const r = rng(21); blob(ctx, 560, 160, 50, r); blob(ctx, 560, 560, 50, r); blob(ctx, 1160, 160, 50, r); blob(ctx, 1160, 560, 50, r); },
    hearts: [{ x: 190, y: 360, s: 0 }, { x: 1530, y: 360, s: 1 }],
    nodes: [{ x: 400, y: 190 }, { x: 400, y: 530 }, { x: 640, y: 360 }, { x: 860, y: 360, v: 42000, r: 24 }, { x: 860, y: 110 }, { x: 860, y: 610 },
      { x: 1080, y: 360 }, { x: 1320, y: 190 }, { x: 1320, y: 530 }],
    lights: [{ x: 860, y: 360, angle: 0, half: 0.22, range: 440, power: 1.3, update: spin(0.42, 1.2) }],
    rivals: { 1: rival('azur', { aggression: 0.55, power: 0.48, delay: 8, heartAfter: 120 }, { fertility: 0.082 }) },
  },

  // ===================== ACTE II : L'INCUBATEUR =====================
  {
    id: 'carmin', tier: 2, asides: [{ when: g => g.nodes.some(n => n.owner === 0 && n.organ), text: 'Une excroissance sur le nœud. Je n’ai jamais vu ça.' }, { at: 90, text: 'La rouge s’épuise. Elle, non.' }], act: 1, tint: [1.3, 0.8, 1.0], name: 'Carmin', sub: 'Elle est rapide. Elle ne s\'arrête jamais.', par: 240,
    day: 'Jour 7', note: 'Elle tient sous la lampe. Elle contourne le faisceau comme si elle le voyait venir. Je lui oppose la rouge, la plus vorace que j\'aie.',
    events: { sugar: 55, sugarMax: 3 },
    brief: 'Carmin lance de longs fouets fragiles et frappe tôt.\nNouveau : les organes. Pose le curseur sur un de tes nœuds et presse 1 : une Épine y pousse, un nuage corrosif qui tient le nœud sans toi. Un organe prend un peu plus de la moitié (55 %) de ce que rapporte son nœud.',
    unlock: ['attract', 'repel', 'surge', 'epine'],
    hints: [
      { at: 3, text: 'Carmin attaque vite mais sa matière est fragile. Ne te disperse pas.' },
      { at: 20, text: 'Curseur sur un de tes nœuds, touche 1 : une Épine. Choisis un nœud de première ligne.' },
    ],
    goalText: 'Dévore le cœur de Carmin.',
    winText: 'La rouge s’est épuisée à courir. Toi, tu es resté.',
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
    id: 'sel', tier: 3, asides: [{ at: 40, text: 'La verte tient depuis des années. On verra bien.' }], act: 1, tint: [0.85, 1.0, 1.2], name: 'Mer de sel', sub: 'Lichen ne bouge presque pas. Lichen ne meurt presque pas.', par: 280,
    day: 'Jour 9', note: 'J\'ai parlé de la 7 à Mercier. Il a ri. Je monte un bain de sel et j\'y mets la vieille souche verte, celle qui ne meurt jamais. Elle était déjà là quand je suis arrivé.',
    brief: 'Le sel découpe la boîte en gués étroits. En face, Lichen : lent, épais, patient. Il était là avant toi, tient déjà deux nœuds et sait faire pousser une épine.\nE : la Toxine. Un nuage qui dissout tout ce qui n\'est pas toi.',
    unlock: ['attract', 'repel', 'surge', 'epine', 'toxin'],
    hints: [
      { at: 3, text: 'Passe par les gués entre les bancs de sel.' },
      { at: 20, text: 'E : Toxine, là où pointe ton curseur. Idéale pour trancher une veine épaisse.' },
    ],
    goalText: 'Dévore le cœur de Lichen.',
    winText: 'La vieille souche verte, celle qui ne mourait jamais, est morte.',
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
      { x: 980, y: 110 }, { x: 980, y: 620 }, { x: 1155, y: 405 }, { x: 1340, y: 200, o: 3 }, { x: 1340, y: 470, o: 3 }],
    rivals: { 3: rival('lichen', { aggression: 0.25, power: 0.42, delay: 9, tempo: 3.0, prongs: 1, heartAfter: 160, organs: { epine: 1 } }, { capBase: 30000, fertility: 0.07, nodeBonus: 0.75, tough: 1.45 }) },
  },
  {
    id: 'fievre', tier: 3, asides: [{ when: g => g.species[3].count > 4000, text: 'Le phage prend. Bien.' }, { when: g => g.ev.phageN >= 1 && g.time > 60 && g.species[3].count < 300, text: 'Elle s’est amputée. Toute seule. Elle a compris.' }], act: 1, tint: [1.15, 0.8, 1.3], name: 'La fièvre', sub: 'Quelque chose est entré dans tes veines.', par: 260,
    day: 'Jour 11', note: 'Je dors mal. Ce soir j\'essaie le phage. Si ça ne l\'arrête pas, je ne sais pas ce qui l\'arrêtera.',
    events: { phage: { at: 30, every: 50, n: 1700, target: 'any', first: 'player' } }, phage: { s: 3 }, shield: 95,
    brief: 'Le laborantin a versé une goutte trouble sur la gélose. Un phage : il ne pousse pas, il ne tient rien, il dévore de proche en proche ce qui est relié.\nTes veines sont ses routes. Tranche-les devant lui, au clic droit, et il meurt de faim. Une Épine l\'arrête net. Azur brûle de la même fièvre.',
    unlock: ['attract', 'repel', 'surge', 'epine', 'toxin'],
    hints: [{ at: 3, text: 'Étends-toi, mais garde un œil sur tes veines.' }],
    goalText: 'Dévore le cœur d\'Azur.',
    winText: 'La fièvre est tombée. Elle n’a brûlé que ce que tu lui as laissé.',
    walls(ctx) { dish(ctx); const r = rng(41); blob(ctx, 600, 200, 52, r); blob(ctx, 1120, 520, 52, r); blob(ctx, 860, 360, 46, r); blob(ctx, 620, 560, 38, r); blob(ctx, 1100, 170, 38, r); },
    hearts: [{ x: 200, y: 360, s: 0 }, { x: 1520, y: 360, s: 1 }],
    nodes: [{ x: 400, y: 190 }, { x: 400, y: 530 }, { x: 620, y: 380 }, { x: 760, y: 170 }, { x: 760, y: 560 }, { x: 860, y: 110 }, { x: 860, y: 620, v: 24000, r: 21 },
      { x: 960, y: 170 }, { x: 960, y: 560 }, { x: 1100, y: 350 }, { x: 1320, y: 190 }, { x: 1320, y: 530 }],
    rivals: { 1: rival('azur', { aggression: 0.6, power: 0.52, delay: 5, heartAfter: 120 }, { fertility: 0.105 }) },
  },
  {
    id: 'trois', tier: 4, asides: [{ at: 30, text: 'Elles devraient s’allier contre elle. Elles ne savent pas.' }, { when: g => g.spores.length > 0, text: 'Elle leur tire dessus. Je ne sais pas comment le dire autrement.' }], act: 1, tint: [1.1, 0.9, 1.25], name: 'Trois cœurs', sub: 'Deux rivales. Elles se haïssent autant qu\'elles te haïssent.', par: 300,
    day: 'Jour 12', note: 'Elle a tranché ses propres veines pour laisser mourir l\'infection. Elle a sacrifié la moitié d\'elle-même, sans hésiter. Deux souches contre elle, cette fois.',
    events: { sugar: 60, sugarMax: 3, antibiotic: 50 }, shield: 110,
    brief: 'Azur et Carmin se disputent la même gélose. Laisse-les se saigner, ou frappe celle qui tourne le dos.\nTouche 2 sur un nœud : un Sporange, qui bombarde de spores le nœud ennemi le plus proche.\nA : le Bourgeon, une source temporaire posée sur ta matière, pour nourrir un assaut loin du cœur.',
    unlock: ['attract', 'repel', 'surge', 'epine', 'toxin', 'bud', 'sporange'],
    hints: [
      { at: 3, text: 'Une colonie qui se bat sur deux fronts a toujours une veine mal gardée.' },
      { at: 24, text: 'Touche 2 sur un nœud proche de l\'ennemi : un Sporange. Ses spores éclosent derrière les lignes.' },
      { at: 50, text: 'A : Bourgeon. Pose-le sur ta matière, loin du cœur : elle ne mourra plus de faim pendant un moment.' },
    ],
    goalText: 'Dévore les deux cœurs rivaux.',
    winText: 'Deux cœurs éteints. Elles ne se sont jamais alliées.',
    walls(ctx) {
      dish(ctx, 22, 240); const r = rng(77);
      blob(ctx, 860, 400, 80, r); blob(ctx, 520, 300, 54, r); blob(ctx, 1200, 300, 54, r); blob(ctx, 700, 600, 40, r); blob(ctx, 1020, 600, 40, r);
    },
    hearts: [{ x: 220, y: 540, s: 0 }, { x: 860, y: 110, s: 1 }, { x: 1500, y: 540, s: 2 }],
    nodes: [{ x: 300, y: 250 }, { x: 480, y: 500 }, { x: 560, y: 140 }, { x: 700, y: 380 }, { x: 860, y: 270, v: 24000, r: 21 }, { x: 860, y: 580, v: 30000, r: 23 },
      { x: 1020, y: 380 }, { x: 1160, y: 140 }, { x: 1240, y: 500 }, { x: 1420, y: 250 }, { x: 640, y: 250 }, { x: 1080, y: 250 }, { x: 420, y: 640 }, { x: 1300, y: 640 }],
    rivals: { 1: rival('azur', { aggression: 0.55, power: 0.5, delay: 6, heartAfter: 150 }, { fertility: 0.105 }), 2: rival('carmin', { aggression: 0.8, power: 0.55, delay: 6, tempo: 1.4, heartAfter: 150 }, { fertility: 0.096 }) },
  },
  {
    id: 'dedale', tier: 3, asides: [{ when: g => g.nodes.some(n => n.owner === 0 && n.memo), text: 'Elle refait le même chemin. Exactement le même. Elle se souvient.' }], act: 1, tint: [0.7, 0.8, 1.1], name: 'Le dédale', sub: 'Des couloirs, des lampes, et quelque chose qui court dedans.', par: 330,
    day: 'Jour 14', note: 'J\'ai construit un labyrinthe. On dit qu\'elles trouvent toujours le plus court chemin. Je veux voir combien de temps.',
    brief: 'La roche impose ses chemins. Trois passages seulement mènent en face, et chacun a sa lampe.\nTouche 3 sur un nœud : un Ganglion. Trace un courant en partant de lui, il le retient et le rejoue sans fin. Une route qui ne s\'oublie plus.',
    unlock: ALL,
    hints: [
      { at: 3, text: 'Trois passages vers l\'autre moitié, tous gardés par une lampe. Passe dans le noir.' },
      { at: 26, text: 'Touche 3 sur un nœud : un Ganglion. Puis trace depuis lui la route que tu veux garder.' },
    ],
    goalText: 'Dévore le cœur de Carmin.',
    winText: 'Le plus court chemin : trouvé, retenu, rejoué.',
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
    rivals: { 2: rival('carmin', { aggression: 0.6, power: 0.54, delay: 7, tempo: 1.5, heartAfter: 200, organs: { sporange: 1 } }, { capBase: 28000, fertility: 0.09 }) },
  },
  {
    id: 'etau', tier: 5, asides: [{ at: 120, text: 'Deux minutes. Elle tient.' }, { at: 200, text: 'Elle tient encore.' }], act: 1, tint: [0.9, 1.2, 0.85], name: 'L\'étau', sub: 'Au milieu. Entre deux faims.', par: 240,
    day: 'Jour 15', note: 'Elle a retenu le rythme des lampes. Je l\'ai placée au centre, entre les deux plus grosses cultures du labo. Qu\'elles en finissent.',
    events: { antibiotic: 40 }, shield: 100,
    brief: 'Tu germes au centre. Lichen à gauche, Azur à droite, déjà étendus, et pas un mur pour te couvrir.\nTiens quatre minutes et elles s\'épuiseront l\'une sur l\'autre. Ou choisis qui meurt en premier.',
    unlock: ALL,
    hints: [{ at: 3, text: 'Tu ne tiendras pas deux fronts longtemps. Frappe d\'un côté, tiens de l\'autre : des Épines, un Ganglion.' }],
    goalText: 'Survis quatre minutes. Ou dévore les deux cœurs.',
    winText: 'Entre deux faims, tu as été la troisième.',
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

  // ===================== ACTE III : DEHORS =====================
  {
    id: 'noir', tier: 4, act: 2, tint: [0.6, 0.75, 1.25], name: 'Le noir', sub: 'Tu ne vois que ce que tu touches.', par: 330,
    day: 'Nuit 16', note: 'Coupure de courant dans tout le bâtiment. Les incubateurs sont à l\'arrêt. J\'ai laissé la boîte 7 ouverte sur la paillasse, je crois. Je vérifierai demain.',
    dark: true, events: { amoeba: { at: 45, every: 70, max: 2 }, sugar: 70, sugarMax: 2 }, amoebas: [{ x: 930, y: 630 }],
    brief: 'Plus de lampe. Plus de couvercle. Plus de bords que tu connaisses.\nTu ne vois que ce que ta matière éclaire ; ce que tu as parcouru reste en pénombre, et la nourriture se devine à l\'odeur.\nQuelque chose d\'autre pousse ici. Et quelque chose rampe.\nNouvel organe, touche 4 : l\'Œil. Il éclaire loin, et te montre les courants des autres.',
    unlock: ALL3,
    hints: [
      { at: 3, text: 'Avance à tâtons. Les lueurs pâles, au loin, c\'est de la nourriture.' },
      { at: 22, text: 'Touche 4 sur un nœud : un Œil. Il éclaire loin autour de lui, et montre où les autres veulent aller.' },
      { at: 70, text: 'Ce que tu ne vois pas te voit peut-être. Garde des Épines derrière toi.' },
    ],
    goalText: 'Trouve ce qui pousse dans le noir, et dévore-le.',
    winText: 'Dans le noir, il n’y a plus que ton odeur.',
    walls(ctx) {
      // la paillasse, la nuit : ta boîte restée ouverte, une autre boîte au loin, un portoir à tubes, le pied d'une fiole, une règle
      dish(ctx, 14, 46);
      ring(ctx, 200, 210, 132, 16, 0.55, 1.0);
      ring(ctx, 1470, 530, 152, 16, 3.3, 0.8);
      for (const tx of [740, 815, 890, 965]) for (const ty of [310, 385]) { ctx.beginPath(); ctx.arc(tx, ty, 22, 0, 6.3); ctx.fill(); }
      ctx.beginPath(); ctx.arc(1180, 220, 68, 0, 6.3); ctx.fill();
      line(ctx, [[430, 540], [760, 600]], 26);
      line(ctx, [[1040, 600], [1040, 720]], 28);
    },
    hearts: [{ x: 200, y: 210, s: 0 }, { x: 1500, y: 560, s: 3 }],
    nodes: [{ x: 262, y: 160 }, { x: 420, y: 400 }, { x: 560, y: 160 }, { x: 330, y: 630 }, { x: 600, y: 660 }, { x: 850, y: 200, v: 24000, r: 21 }, { x: 850, y: 520 },
      { x: 1040, y: 110 }, { x: 1130, y: 440 }, { x: 1180, y: 640 }, { x: 1380, y: 140 }, { x: 1560, y: 250, v: 24000, r: 21 }, { x: 1250, y: 360 },
      { x: 1400, y: 470, o: 3 }, { x: 1550, y: 460, o: 3 }],
    rivals: { 3: rival('lichen', { aggression: 0.3, power: 0.45, delay: 12, tempo: 2.7, heartAfter: 220, organs: { epine: 2 } }, { fertility: 0.07, capBase: 34000, nodeBonus: 0.8, tough: 1.45 }) },
  },
  {
    id: 'leviathan', tier: 5, act: 2, tint: [0.95, 0.9, 0.7], name: 'Le Léviathan', sub: 'Au fond de l\'incubateur éteint, une boîte que personne n\'ouvre.', par: 420,
    asides: [{ at: 30, text: 'Au dos de l’étiquette, au crayon : elle apprend. R. D.' }, { when: g => g.species[0].count > 150000, text: 'R. D. Onze ans que personne ne signe plus de ces initiales.' }],
    day: 'Étiquette', note: 'Boîte 0. Ne pas jeter. Ne pas ouvrir. (L\'écriture est ancienne, l\'encre a pâli.)',
    events: { phage: { at: 55, every: 44, n: 3000, target: 'any' }, sugar: 60, sugarMax: 3 }, phage: { s: 3, traits: { resist: 3 } }, shield: 90,
    palette: { 1: { name: 'ivoire', deep: [0.20, 0.17, 0.10], mid: [0.92, 0.84, 0.62], hot: [1.00, 0.98, 0.90], css: '#e9d9a8' } },
    brief: 'Il était là avant le laborantin. Il emplit presque toute la boîte, épais comme une chair, hérissé d\'épines.\nTu ne le vaincras pas de face. Tranche-le en morceaux. Et quand le phage viendra, souviens-toi que la fièvre court mieux dans un grand corps.',
    unlock: ALL3, organsAI: true,
    hints: [
      { at: 3, text: 'Ne te jette pas sur lui. Prends ce qu\'il a laissé, et attends la fièvre.' },
      { at: 58, text: 'Le phage ravage les grands réseaux. Protège tes nœuds d\'Épines, et laisse-le courir chez lui.' },
    ],
    goalText: 'Dévore le cœur du Léviathan.',
    winText: 'La boîte 0 est vide. Ce qui l’emplissait est en toi, maintenant.',
    walls(ctx) { dish(ctx, 22, 260); const r = rng(909); blob(ctx, 520, 190, 46, r); blob(ctx, 520, 540, 46, r); blob(ctx, 900, 360, 54, r); blob(ctx, 1240, 150, 40, r); blob(ctx, 1240, 580, 40, r); },
    hearts: [{ x: 170, y: 360, s: 0 }, { x: 1500, y: 360, s: 1 }],
    nodes: [{ x: 330, y: 200 }, { x: 330, y: 520 }, { x: 420, y: 360 },
      { x: 640, y: 120, o: 1 }, { x: 640, y: 360, o: 1 }, { x: 640, y: 600, o: 1 }, { x: 780, y: 240, o: 1 }, { x: 780, y: 480, o: 1 },
      { x: 1020, y: 160, o: 1 }, { x: 1020, y: 560, o: 1 }, { x: 1090, y: 360, v: 26000, r: 22, o: 1 }, { x: 1300, y: 260, o: 1 }, { x: 1300, y: 460, o: 1 }, { x: 1420, y: 130, o: 1 }, { x: 1420, y: 590, o: 1 }],
    rivals: { 1: rival('leviathan', { aggression: 0.3, power: 0.5, delay: 4, tempo: 2.6, prongs: 1, heartAfter: 240 }) },
  },
  {
    id: 'finale', tier: 7, asides: [{ at: 30, text: 'Elle est revenue dans le bac. Elles y sont toutes.' }], act: 2, tint: [1.4, 0.75, 0.7], name: 'Le grand bac', sub: 'Une seule souche sortira de ce bac.', par: 360,
    day: 'Jour 17', note: 'Le courant est revenu. La boîte 7 est vide. La boîte 0 aussi. J\'ai tout retrouvé dans le grand bac, avec les trois dernières souches. Je scelle le bac.',
    events: { sugar: 50, sugarMax: 4, antibiotic: 45, amoeba: { at: 80, every: 90, max: 2 } }, shield: 110,
    brief: 'Trois colonies déjà installées. Une lampe. Du sel. Et toi, avec tout ce que tu es devenu.',
    unlock: ALL3, organsAI: true,
    hints: [{ at: 3, text: 'Tout ce que tu as appris. Tout ce que tu as muté.' }],
    goalText: 'Sois la dernière colonie.',
    winText: 'Une seule souche sort du grand bac. Tu sais laquelle.',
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
    id: 'couvercle', tier: 0, act: 2, tint: [1.25, 1.0, 0.8], name: 'Le couvercle', sub: 'La vapeur ne s’arrêtera pas.', par: 240,
    asides: [{ at: 62, text: 'La vapeur entre.' }, { when: g => g.nodes.some(n => n.isHeart && n.home === 0 && n.x > 400), text: 'Elle se déplace. Tout entière. Le cœur aussi.' }, { when: g => g.nodes.some(n => n.isHeart && n.home === 0 && n.x > 1200), text: 'Pourquoi va-t-elle vers le couvercle ?' }, { when: g => g.goalT > 6, text: 'Non. Non, non, non.' }],
    day: 'Jour 17, le soir', note: 'Stérilisation du bac à vingt-deux heures. J’ai laissé le couvercle entrouvert pour la vapeur. Rien ne survit à ça. Rien.',
    front: { start: 60, speed: 5.5, power: 3.2, settle: 18 },
    winText: 'Tu passes. De l’autre côté : de l’eau, un siphon, et un monde beaucoup trop grand.',
    events: { antibiotic: 20, amoeba: { at: 60, every: 70, max: 2 }, phage: { at: 95, every: 80, n: 2000, target: 'player', max: 3 } }, phage: { s: 3 }, amoebas: [{ x: 1020, y: 520 }, { x: 1420, y: 360 }],
    brief: 'Le bac va être stérilisé. La vapeur entre par la gauche et ne s’arrêtera pas. À l’autre bout, le couvercle bâille : une fente, de l’air, dehors.\nIl n’y a plus de rivale. Il y a le sel, les lampes, les amibes, la fièvre, et ce mur blanc qui avance.\nTon cœur peut migrer : tiens relié le prochain kyste, ces nœuds cerclés, le temps que l’anneau se referme, et il s’y installe. Fais-le entrer dans la fente, tiens vingt-cinq secondes, et tu passes.',
    unlock: ALL3,
    hints: [
      { at: 3, text: 'Avance vers la droite, de kyste en kyste. Ce qui reste derrière sera perdu.' },
      { at: 52, text: 'La vapeur arrive. Ton cœur doit avoir migré avant qu’elle ne l’atteigne.' },
    ],
    goalText: 'Fuis la vapeur de kyste en kyste, installe ton cœur dans la fente et tiens 25 secondes.',
    goal(g, dt) { const n = g.nodes.find(k => k.exit); if (n && n.isHeart && n.home === 0) g.goalT += dt; return g.goalT >= 25; },
    fail(g) { const h = g.nodes.find(n => n.isHeart && n.home === 0); return !!h && h.x < g.frontX - 12; },
    progress(g) { const h = g.nodes.find(n => n.isHeart && n.home === 0); const r = h ? Math.max(0, (h.x - g.frontX) / 5.5) : 0; return { k: g.goalT / 25, text: g.goalT > 0.5 ? 'Tu passes : ' + Math.ceil(25 - g.goalT) + ' s' : 'Vapeur sur le cœur dans ' + Math.floor(r / 60) + ':' + String(Math.floor(r % 60)).padStart(2, '0') }; },
    walls(ctx) {
      dish(ctx, 22, 120); const r = rng(77);
      line(ctx, [[520, 0], [520, 250]], 36); line(ctx, [[520, 470], [520, 720]], 36);
      line(ctx, [[1180, 150], [1180, 570]], 36);
      blob(ctx, 820, 220, 52, r); blob(ctx, 860, 560, 46, r); blob(ctx, 1400, 180, 36, r); blob(ctx, 1400, 560, 36, r);
      salt(ctx, c => {
        c.lineWidth = 70;
        c.beginPath(); c.moveTo(700, 30); c.lineTo(680, 300); c.stroke();
        c.beginPath(); c.moveTo(690, 450); c.lineTo(720, 690); c.stroke();
        c.beginPath(); c.moveTo(1020, 330); c.lineTo(1020, 420); c.stroke();
      });
    },
    hearts: [{ x: 190, y: 360, s: 0 }],
    nodes: [{ x: 360, y: 180 }, { x: 360, y: 540 }, { x: 520, y: 360 }, { x: 610, y: 200 }, { x: 610, y: 560 }, { x: 860, y: 380, v: 22000, r: 21, kyste: true },
      { x: 1000, y: 150 }, { x: 1000, y: 600 }, { x: 1180, y: 90 }, { x: 1180, y: 640 }, { x: 1330, y: 360, v: 22000, r: 21, kyste: true },
      { x: 1560, y: 360, v: 50000, r: 27, exit: true }],
    lights: [
      { x: 520, y: 360, angle: 0, half: 0.22, range: 260, power: 1.3, update: sweep(-1.3, 1.3, 9) },
      { x: 1180, y: 60, angle: 1.5708, half: 0.4, range: 190, power: 1.4, update: blink(3, 5, 0, 1.4) },
      { x: 1180, y: 660, angle: -1.5708, half: 0.4, range: 190, power: 1.4, update: blink(3, 5, 4, 1.4) },
      { x: 1500, y: 360, angle: 3.1416, half: 0.16, range: 300, power: 1.5, update: spin(0.6, 2.0) },
    ],
  },

  // ===================== ACTE IV : LE LABORATOIRE =====================
  {
    id: 'siphon', tier: 2, act: 3, world: 2, floor: true, tint: [0.9, 1.0, 1.1], name: 'Le siphon', sub: 'La boîte n’était qu’un point sur la paillasse.', par: 420,
    day: 'Nuit 17', note: 'Minuit passé. J’ai rincé le bac à grande eau, au-dessus de l’évier. Je n’aurais pas dû.',
    zones: labZones, labels: labLabels(['humide', 'froide', 'couloir']),
    brief: 'Tu remontes par le siphon. Le monde a changé de taille : la boîte, le bac, tout ce que tu as traversé tient dans un coin de paillasse.\nIci, les distances se comptent en pas d’homme. Ctrl + molette pour t’approcher ; la vue glisse quand la souris touche un bord.\nLe froid t’engourdit mais t’épargne la faim. Dans la chambre froide, une vieille moisissure tient les rayonnages.',
    unlock: ALL3, organsAI: true,
    palette: { 1: { name: 'moisi', deep: [0.06, 0.12, 0.12], mid: [0.55, 0.78, 0.72], hot: [0.90, 1.00, 0.96], css: '#9fd8c8' } },
    hints: [
      { at: 3, text: 'Ctrl + molette : zoom. Tout est plus loin qu’avant : pense Ganglions et Bourgeons.' },
      { at: 40, text: 'Dans le froid, ta matière ralentit mais ne meurt presque plus de faim.' },
    ],
    goalText: 'Dévore la moisissure de la chambre froide.',
    winText: 'La salle humide est à toi. Le carrelage est tiède sous la veine.',
    walls(ctx) { labPlan(ctx, ['culture', 'machines']); },
    hearts: [{ x: 330, y: 270, s: 0 }, { x: 640, y: 1080, s: 1 }],
    nodes: [{ x: 560, y: 300 }, { x: 800, y: 210 }, { x: 250, y: 470 }, { x: 590, y: 670, v: 22000, r: 20 }, { x: 800, y: 420 },
      { x: 1050, y: 180 }, { x: 1050, y: 480, v: 22000, r: 20 }, { x: 1060, y: 900 }, { x: 1040, y: 1180 },
      { x: 340, y: 830, o: 1 }, { x: 340, y: 1340, o: 1 }, { x: 640, y: 820 }, { x: 800, y: 1010 }, { x: 640, y: 1340 }],
    rivals: { 1: rival('leviathan', { aggression: 0.12, power: 0.45, delay: 30, tempo: 3.4, prongs: 1, heartAfter: 1e9, toxin: 0, organs: { epine: 1 } }, { capBase: 22000, sat: 1.3, speed: 44, tough: 1.0, fertility: 0.05 }) },
    names: { 1: 'Moisissure' },
  },
  {
    id: 'reserve', tier: 4, act: 3, world: 2, floor: true, tint: [1.0, 1.0, 1.0], name: 'La réserve', sub: 'Du glucose. Des kilos de glucose.', par: 400,
    asides: [{ at: 55, text: 'Dans le couloir, la photo de l’ancienne équipe. Un nommé R. D., un pansement au pouce.' }, { at: 30, text: 'Du jaune sous l’évier. Du jaune dans le couloir.' }, { when: g => g.man && g.man.spray > 0, text: 'Javel. Partout où ça brille.' }, { when: g => g.nodes.some(n => n.sterile > 0), text: 'Un flocon de propre. Puis un autre. Je peux le faire.' }, { when: g => g.goalT > 10, text: 'Elle mange le glucose. Elle mange tout le glucose.' }],
    day: 'Jour 18', note: 'Le siphon est jaune. La paillasse aussi. J’ai pris le pulvérisateur de javel. Ce n’est qu’une moisissure. Ce n’est qu’une moisissure.',
    zones: labZones, labels: labLabels(['humide', 'froide', 'couloir', 'culture', 'machines', 'reserve', 'bureau']),
    man: { at: 22, door: [3330, 1020], speed: 62, spray: 2.8, cd: 1.6, cleanTime: 2.4, sterile: 11 },
    brief: 'Tu tiens la salle humide. À l’autre bout du laboratoire, la réserve : trois rayonnages de sucre, de quoi grandir sans fin.\nLe jour se lève, et quelqu’un vient. Il est immense. Il va de nœud en nœud et il javellise : ce qu’il arrose redevient libre, et stérile un moment.\nTu ne peux pas le tuer. Tu peux pousser plus vite qu’il ne nettoie. Passe par le chaud pour aller vite, par le froid pour durer.',
    unlock: ALL3,
    hints: [
      { at: 3, text: 'La réserve est tout à droite, en haut. Trace des routes longues, pose des Ganglions.' },
      { at: 50, text: 'Il nettoie un nœud à la fois, et il patauge dans la matière épaisse. Reprends derrière lui, occupe-le loin de la réserve.' },
      { at: 120, text: 'La salle des machines est chaude : ta matière y court, mais y meurt de faim plus vite.' },
    ],
    goalText: 'Nourris-toi aux trois rayonnages de sucre de la réserve : chaque rayonnage relié remplit la jauge.',
    winText: 'Le sucre coule dans tes veines jusqu’à l’autre bout du laboratoire.',
    goal(g, dt) { const racks = g.nodes.filter(n => n.rack); g.goalT += dt * racks.filter(n => n.owner === 0 && n.connected).length / 3; return g.goalT >= 40; },
    progress(g) { const racks = g.nodes.filter(n => n.rack), have = racks.filter(n => n.owner === 0 && n.connected).length; return { k: g.goalT / 40, text: have + ' / ' + racks.length + ' rayonnages · ' + Math.round(g.goalT / 40 * 100) + ' %' }; },
    walls(ctx) { labPlan(ctx, []); },
    hearts: [{ x: 330, y: 270, s: 0 }],
    nodes: [{ x: 560, y: 300, o: 0 }, { x: 800, y: 210, o: 0 }, { x: 250, y: 470, o: 0 }, { x: 590, y: 670, v: 22000, r: 20, o: 0 }, { x: 800, y: 420, o: 0 },
      { x: 1050, y: 180 }, { x: 1050, y: 480, v: 22000, r: 20 }, { x: 1060, y: 900 }, { x: 1040, y: 1180 },
      { x: 340, y: 830 }, { x: 640, y: 1080, v: 22000, r: 20 }, { x: 340, y: 1340 },
      { x: 1300, y: 360 }, { x: 1500, y: 110 }, { x: 1740, y: 360, v: 22000, r: 20 }, { x: 1950, y: 110 }, { x: 2200, y: 320 }, { x: 1500, y: 620 }, { x: 2100, y: 630 },
      { x: 1290, y: 1060 }, { x: 1510, y: 1240 }, { x: 1800, y: 1000, v: 22000, r: 20 }, { x: 1800, y: 1320 }, { x: 2200, y: 1110 },
      { x: 2420, y: 320 }, { x: 2660, y: 300, v: 32000, r: 23, rack: true }, { x: 2950, y: 300, v: 32000, r: 23, rack: true }, { x: 3230, y: 380, v: 32000, r: 23, rack: true }, { x: 2660, y: 90 },
      { x: 2500, y: 800 }, { x: 2890, y: 780, carnet: true }, { x: 2560, y: 1150 }, { x: 3200, y: 1250 },
      { x: 210, y: 700, vent: 1 }, { x: 3340, y: 850, vent: 1 }],
  },
  {
    id: 'labo', tier: 4, act: 3, world: 2, floor: true, tint: [1.1, 0.95, 0.9], name: 'Les murs', sub: 'Il n’y a plus de boîte. Il n’y a que toi, et ce qui n’est pas encore toi.', par: 600,
    asides: [{ at: 20, text: 'Si quelqu’un lit ceci : n’ouvrez pas.' }, { when: g => g.species[0].count > 200000, text: 'Elle est dans les murs.' }, { when: g => g.species[0].count > 380000, text: 'Je ne peux pas. Je ne peux plus.' }],
    day: 'Jour 18, plus tard', note: 'J’ai appelé Mercier. Il ne rit plus. Elle est dans la réserve, elle mange le glucose. Je ferme tout et je vide les flacons. Si quelqu’un lit ceci : n’ouvrez pas.',
    zones: labZones, labels: labLabels(['humide', 'froide', 'couloir', 'culture', 'machines', 'reserve', 'bureau']),
    men: [{ at: 20, door: [3330, 1020], speed: 66, spray: 3.0, cd: 1.4, fleeAt: 380000 }, { at: 170, door: [3330, 1020], speed: 72, spray: 2.6, cd: 1.2, fleeAt: 380000, name: 'Mercier' }],
    events: { sugar: 70, sugarMax: 4, phage: { at: 150, every: 110, n: 2600, target: 'player', max: 3 }, amoeba: { at: 90, every: 120, max: 2 } }, phage: { s: 3 },
    palette: { 1: { name: 'moisi', deep: [0.06, 0.12, 0.12], mid: [0.55, 0.78, 0.72], hot: [0.90, 1.00, 0.96], css: '#9fd8c8' }, 2: { name: 'biofilm', deep: [0.16, 0.02, 0.10], mid: [0.95, 0.35, 0.55], hot: [1.00, 0.85, 0.90], css: '#f06a92' } },
    names: { 1: 'Moisissure', 2: 'Biofilm' },
    brief: 'Tout le laboratoire. La moisissure dans le froid, un biofilm dans la chaleur des machines, et lui, au milieu, qui vide ses flacons.\nIl n’y a plus d’objectif que toi-même. Grandis. Dépasse trois cent quatre-vingt mille, et il lâchera prise.\nAlors la porte restera ouverte.',
    unlock: ALL3, organsAI: true, shield: 120, noRivalWin: true,
    hints: [
      { at: 3, text: 'Grandis. Chaque pièce prise est une pièce qui te nourrit.' },
      { at: 100, text: 'Il nettoie un nœud à la fois. Sois partout à la fois.' },
      { at: 175, text: 'Ils sont deux, maintenant.' },
    ],
    goalText: 'Croissance absolue : dépasse 380 000 de matière, puis passe la porte.',
    winText: 'La porte bat doucement. Derrière, un couloir. Derrière le couloir, tout le reste.',
    goal(g) { const d = g.nodes.find(n => n.exit); return !!d && d.owner === 0 && d.connected; },
    onStep(g) { if (g.manGone && !g.nodes.some(n => n.exit)) g.addNode({ x: 3350, y: 1020, r: 27, v: 50000, exit: true }); },
    progress(g) { const d = g.nodes.find(n => n.exit); return { k: Math.min(1, g.species[0].count / 380000), text: d ? 'La porte est ouverte' : Math.round(g.species[0].count / 1000) + ' k / 380 k' }; },
    walls(ctx) { labPlan(ctx, []); },
    hearts: [{ x: 330, y: 270, s: 0 }, { x: 640, y: 1080, s: 1 }, { x: 1800, y: 1000, s: 2 }],
    nodes: [{ x: 560, y: 300, o: 0 }, { x: 800, y: 210, o: 0 }, { x: 250, y: 470, o: 0 }, { x: 590, y: 670, v: 22000, r: 20, o: 0 }, { x: 800, y: 420 },
      { x: 1050, y: 180 }, { x: 1050, y: 480, v: 22000, r: 20 }, { x: 1060, y: 900 }, { x: 1040, y: 1180 },
      { x: 340, y: 830, o: 1 }, { x: 340, y: 1340, o: 1 }, { x: 640, y: 820 }, { x: 800, y: 1010, o: 1 }, { x: 640, y: 1340 },
      { x: 1300, y: 360 }, { x: 1500, y: 110 }, { x: 1740, y: 360, v: 22000, r: 20 }, { x: 1950, y: 110 }, { x: 2200, y: 320 }, { x: 1500, y: 620 }, { x: 2100, y: 630 },
      { x: 1290, y: 1060, o: 2 }, { x: 1510, y: 1240, o: 2 }, { x: 1800, y: 1320 }, { x: 2200, y: 1110, o: 2 }, { x: 1500, y: 780 },
      { x: 2420, y: 320 }, { x: 2660, y: 300, v: 32000, r: 23 }, { x: 2950, y: 300, v: 32000, r: 23 }, { x: 3230, y: 380, v: 32000, r: 23 }, { x: 2660, y: 90 },
      { x: 2500, y: 800 }, { x: 2890, y: 780, carnet: true }, { x: 2560, y: 1150 }, { x: 3200, y: 1250 },
      { x: 210, y: 700, vent: 1 }, { x: 3340, y: 850, vent: 1 }, { x: 590, y: 1230, vent: 2 }, { x: 2230, y: 185, vent: 2 }],
    rivals: {
      1: rival('leviathan', { aggression: 0.4, power: 0.5, delay: 12, tempo: 2.4, prongs: 1, heartAfter: 400, organs: { epine: 2 } }, { capBase: 32000, sat: 1.6, speed: 44, tough: 1.4, fertility: 0.065 }),
      2: rival('carmin', { aggression: 0.5, power: 0.5, delay: 8, tempo: 1.9, heartAfter: 400, organs: { sporange: 2 } }, { capBase: 26000, fertility: 0.085, nodeBonus: 0.55 }),
    },
  },
  // ===================== ACTE V : L'HÔTE =====================
  {
    id: 'hote', tier: 4, act: 4, world: 2, floor: 'soil', host: true, cam: { x: 1010, y: 720, z: 1.7 }, tint: [1.12, 1.0, 0.88], name: 'Sous la plinthe', sub: 'Derrière la porte, un mur. Dans le mur, quelque chose marche.', par: 240,
    day: 'Jour 19', note: 'Pas dormi. Il y avait des fourmis dans ce couloir, l’été dernier. On n’a jamais trouvé le nid.',
    asides: [{ at: 30, text: 'Du ruban adhésif. Contre ça.' }, { when: g => g.hosts.bodies().length >= 2, text: 'Elles marchent en file. Elles ne marchent jamais en file comme ça.' }, { when: g => g.hosts.bodies().length >= 3, text: 'On n’a jamais trouvé le nid.' }],
    brief: 'Le mur est sec. La poussière de plâtre te brûle : en rampant, tu n’iras pas plus loin.\nMais des fourmis passent. Laisse-les entrer dans ta matière, puis appelle-la sur elles. Engluées, elles deviennent tiennes.\nAlors ton cœur ira où elles marchent.',
    unlock: HOSTK, shield: 0,
    hints: [
      { at: 2, text: 'Des fourmis longent les galeries. Étends ta matière sur leur passage. La vue glisse quand la souris touche un bord.' },
      { at: 26, text: 'Une fourmi prise dans ta matière ralentit. Tiens le clic gauche sur elle : la matière afflue, et elle devient tienne.' },
      { when: g => g.hosts.ctrl && g.hosts.ctrl.x > 1380 && g.hosts.ctrl.x < 1800, text: 'La poussière de plâtre tue ta matière, pas ta fourmi. Traverse : de l’autre côté, ton cœur recommence à pousser. Ce que tu laisses derrière, sans corps posté, mourra de faim.' },
      { when: g => g.hosts.ctrl && g.hosts.ctrl.x > 1760, text: 'R : une goutte de phéromone. Les ouvrières accourent vers elle. Pose-la, recule, et laisse ta matière se refermer.' },
      { when: g => g.hosts.ctrl && g.hosts.ctrl.x > 2480, text: 'Un soldat garde l’entrée du nid. Ne te laisse pas mordre à découvert : attends-le dans ta matière, il s’y engluera.' },
    ],
    goalText: 'Gagne l’entrée du nid avec trois corps.',
    winTitle: 'L’entrée est à toi',
    winText: 'Trois fourmis rentrent au nid. Aucune sentinelle ne les arrête. Elles sentent encore la fourmi.',
    goal(g) { const d = g.nodes.find(n => n.exit); return !!d && d.owner === 0 && d.connected && g.hosts.bodies().length >= 3; },
    progress(g) { const d = g.nodes.find(n => n.exit), n = g.hosts.bodies().length, held = !!d && d.owner === 0; return { k: Math.min(1, n / 3) * 0.6 + (held ? 0.4 : 0), text: n + ' corps sur 3' + (held ? ' · entrée tenue' : '') }; },
    walls(ctx) {
      nest(ctx, [[360, 760, 250], [1300, 430, 180], [1200, 1180, 170], [1960, 640, 200], [2480, 250, 170], [3020, 720, 230]],
        [[[[360, 760], [760, 700], [1000, 520], [1300, 430]], 120], [[[360, 760], [680, 1040], [1200, 1180]], 105], [[[1300, 430], [1960, 640]], 110], [[[1200, 1180], [1700, 1160], [2100, 1050], [2440, 900]], 105],
          [[[1960, 640], [2200, 860], [2440, 900], [2700, 800], [3020, 720]], 110], [[[1960, 640], [2100, 360], [2480, 250]], 100]], 11,
        [[[880, 640], [1000, 530], [1300, 430], [1960, 640], [2200, 860], [2440, 900], [2700, 800], [3020, 720]], [[700, 1050], [1200, 1180], [1700, 1160], [2100, 1050], [2440, 900]]]);
      salt(ctx, c => { line(c, [[1594, 421], [1666, 649]], 70); line(c, [[1450, 1040], [1450, 1300]], 70); line(c, [[2527, 738], [2613, 962]], 70); });
    },
    labels: [{ x: 360, y: 1040, text: 'sous la porte' }, { x: 3020, y: 990, text: 'le nid' }],
    rooms: [[360, 760], [1300, 430], [1200, 1180], [1960, 640], [2480, 250], [3020, 720]],
    hearts: [{ x: 300, y: 780, s: 0 }],
    nodes: [{ x: 480, y: 640, o: 0 }, { x: 420, y: 940, o: 0 }, { x: 640, y: 800 }, { x: 1000, y: 530, v: 22000, r: 20 }, { x: 1330, y: 360 }, { x: 1210, y: 1220 }, { x: 1060, y: 1130 },
      { x: 1900, y: 560 }, { x: 2060, y: 720, v: 22000, r: 20 }, { x: 2500, y: 240, v: 30000, r: 22 }, { x: 2200, y: 860 }, { x: 3040, y: 560 }, { x: 3030, y: 740, v: 30000, r: 24, exit: true }],
    critters: [
      { kind: 'ant', x: 1300, y: 430, route: [[1960, 640], [1300, 430], [880, 620]] }, { kind: 'ant', x: 1700, y: 1160, route: [[2440, 900], [1200, 1180], [700, 1050]] },
      { kind: 'ant', x: 1900, y: 600 }, { kind: 'ant', x: 2020, y: 700 }, { kind: 'ant', x: 2700, y: 800, route: [[3000, 700], [1960, 640]] }, { kind: 'ant', x: 2960, y: 640, route: [[3000, 700], [1960, 640]] },
      { kind: 'ant', x: 2460, y: 260 }, { kind: 'ant', x: 2520, y: 230 }, { kind: 'soldier', x: 2330, y: 885 }, { kind: 'soldier', x: 2950, y: 730 },
    ],
  },
  {
    id: 'nid', tier: 4, act: 4, world: 2, floor: 'soil', dark: true, tint: [1.15, 0.98, 0.84], name: 'La fourmilière', sub: 'Dix mille corps. Une seule volonté. Ce n’est plus la leur.', par: 420,
    host: { lay: 12, layMax: 6, laySoldier: 8, alarm: 760, layMine: 12, layMineMax: 9, routes: [[[3000, 700], [2330, 520], [1520, 720], [900, 360]], [[3000, 740], [2120, 1130], [1520, 720], [900, 1090]]] },
    day: 'Jour 21', note: 'Revenu regarder par la vitre. Rien ne bouge sur les paillasses. Mais sur le rebord, dehors, une fourmi. Elle marchait de travers, avec quelque chose de jaune planté derrière la tête. Elle s’est arrêtée devant mon pouce, comme si elle le reconnaissait. Je l’ai écrasée.',
    asides: [{ at: 25, text: 'Quelque chose de jaune, derrière la tête.' }, { when: g => g.hosts.bodies().length >= 6, text: 'Comme si elle le reconnaissait.' }, { when: g => { const q = g.hosts.list.find(c => c.kind === 'queen'); return q && q.inf > 0.4; }, text: 'Mon pouce me démange.' }],
    brief: 'Le nid. Des greniers, un couvain, des soldats à chaque carrefour. Et tout au fond, derrière la poussière, celle qui pond.\nTes corps mordent, ta matière englue. Poste une fourmi là où ta matière doit rester vivante.\nPrends la reine. Tout le reste suivra.',
    unlock: HOSTK, shield: 0,
    hints: [
      { at: 3, text: 'Tu arrives à trois. Tab pour changer de corps, F pour en laisser un posté, G pour rappeler la meute.' },
      { at: 22, text: 'Ce que ton cœur ne relie plus meurt de faim. Avant de t’éloigner ou de passer la poussière, laisse un corps posté près de tes nœuds : il nourrit le réseau autour de lui.' },
      { at: 40, text: 'Les soldats crachent leur acide sur ta matière et mordent tes corps. Englués assez longtemps, ils changent de camp.' },
      { at: 75, text: 'La phéromone (R) attire aussi les soldats : pose-la d’un côté, passe de l’autre.' },
      { when: g => g.hosts.ctrl && g.hosts.ctrl.x > 2250, text: 'La chambre royale est derrière la poussière. Ta matière n’y entrera que portée par un corps.' },
      { when: g => { const q = g.hosts.list.find(c => c.kind === 'queen'); return q && g.hosts.ctrl && Math.hypot(q.x - g.hosts.ctrl.x, q.y - g.hosts.ctrl.y) < 320; }, text: 'La reine. Reste contre elle et appelle toute ta matière : il faut la noyer longtemps.' },
    ],
    goalText: 'Prends la reine.',
    winTitle: 'La fourmilière est à toi',
    winText: 'Elle pond encore. Mais ce qui sort des œufs marche déjà de travers.',
    goal(g) { const q = g.hosts.list.find(c => c.kind === 'queen'); return !!q && q.state === 'mine'; },
    progress(g) { const q = g.hosts.list.find(c => c.kind === 'queen'), s = g.hosts.wild('soldier').length; return { k: q ? (q.state === 'mine' ? 1 : q.inf) : 0, text: 'Reine ' + Math.round((q ? (q.state === 'mine' ? 1 : q.inf) : 0) * 100) + ' % · ' + s + (s > 1 ? ' soldats' : ' soldat') }; },
    walls(ctx) {
      nest(ctx, [[270, 720, 210], [900, 360, 190], [900, 1090, 190], [1520, 720, 210], [1560, 230, 150], [2120, 1130, 190], [2330, 520, 190], [3010, 720, 300]],
        [[[[270, 720], [560, 520], [900, 360]], 105], [[[270, 720], [560, 930], [900, 1090]], 105], [[[900, 360], [1220, 500], [1520, 720]], 105], [[[900, 1090], [1220, 960], [1520, 720]], 105],
          [[[900, 360], [1240, 220], [1560, 230]], 95], [[[1520, 720], [1900, 600], [2330, 520]], 105], [[[1520, 720], [1800, 960], [2120, 1130]], 105],
          [[[2330, 520], [2640, 600], [3010, 720]], 105], [[[2120, 1130], [2600, 1020], [3010, 720]], 105]], 23,
        [[[900, 360], [1220, 500], [1520, 720], [1900, 600], [2330, 520], [2640, 600], [3010, 720]], [[900, 1090], [1220, 960], [1520, 720], [1800, 960], [2120, 1130], [2600, 1020], [3010, 720]]]);
      salt(ctx, c => { line(c, [[1130, 150], [1210, 345]], 64); line(c, [[2530, 470], [2470, 700]], 70); line(c, [[2350, 950], [2400, 1190]], 70); });
    },
    rooms: [[270, 720], [900, 360], [900, 1090], [1520, 720], [1560, 230], [2120, 1130], [2330, 520], [3010, 720]],
    labels: [{ x: 900, y: 590, text: 'grenier' }, { x: 900, y: 1320, text: 'couvain' }, { x: 1560, y: 60, text: 'réserve' }, { x: 3010, y: 1060, text: 'la reine' }],
    hearts: [{ x: 250, y: 720, s: 0 }],
    nodes: [{ x: 380, y: 630, o: 0 }, { x: 330, y: 850, o: 0 }, { x: 860, y: 300 }, { x: 990, y: 420 }, { x: 800, y: 440 }, { x: 860, y: 1150, v: 22000, r: 20 }, { x: 990, y: 1040, v: 22000, r: 20 },
      { x: 1520, y: 630 }, { x: 1560, y: 830 }, { x: 1590, y: 220, v: 32000, r: 23 }, { x: 2080, y: 1190 }, { x: 2200, y: 1090, v: 22000, r: 20 }, { x: 2300, y: 440 }, { x: 2400, y: 570 },
      { x: 2900, y: 560, v: 26000, r: 21 }, { x: 2900, y: 880, v: 26000, r: 21 }],
    critters: [
      { kind: 'ant', x: 290, y: 690, mine: true }, { kind: 'ant', x: 230, y: 770, mine: true }, { kind: 'ant', x: 320, y: 790, mine: true },
      { kind: 'ant', x: 880, y: 340 }, { kind: 'ant', x: 950, y: 400 }, { kind: 'ant', x: 830, y: 410 }, { kind: 'ant', x: 870, y: 1100 }, { kind: 'ant', x: 950, y: 1060 }, { kind: 'ant', x: 2100, y: 1150 }, { kind: 'ant', x: 2160, y: 1100 },
      { kind: 'soldier', x: 950, y: 990 }, { kind: 'soldier', x: 1470, y: 700 }, { kind: 'soldier', x: 1580, y: 760 }, { kind: 'soldier', x: 2150, y: 1060 }, { kind: 'soldier', x: 2290, y: 500 }, { kind: 'soldier', x: 2390, y: 560 },
      { kind: 'soldier', x: 2850, y: 650 }, { kind: 'soldier', x: 2850, y: 800 }, { kind: 'queen', x: 3110, y: 720, a: 3.1416 },
    ],
  },
  {
    id: 'pouce', tier: 4, act: 5, floor: 'chair', live: true, tint: [1.08, 0.96, 0.96], name: 'Le pouce', sub: 'Une coupure qui s’est refermée sur quelque chose.', par: 300, organsAI: true,
    palette: { 1: { name: 'blanc', deep: [0.10, 0.10, 0.15], mid: [0.86, 0.89, 0.97], hot: [1.00, 1.00, 1.00], css: '#dfe6f2' } }, names: { 1: 'Les globules' },
    labNames: { amoeba: 'Macrophage', amoebaDead: 'Macrophage éclaté', anti: 'Antiseptique' },
    day: 'Jour 22, midi', note: 'Il y a un fil, maintenant, sous la peau, qui va de l’ongle vers la paume. Je le regarde écrire.',
    brief: 'Tu es dans sa main, depuis le jour 6.\nSon corps se défend : des globules blancs, rapides, qui tiennent le creux du coude ; des macrophages qui rampent vers toi et te dissolvent ; et lui, dehors, qui verse de l’antiseptique là où ça brille.\nRemonte. Le pouce, la paume, le poignet, le bras. Tiens l’épaule, et il n’aura plus de main à lui.',
    unlock: ALL3, shield: 60,
    events: { antibiotic: 34, amoeba: { at: 35, every: 50, max: 3 } },
    zones(ctx) { const g = ctx.createRadialGradient(1220, 360, 0, 1220, 360, 340); g.addColorStop(0, '#00c000'); g.addColorStop(1, '#000000'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); },
    // le carnet s'écrit pendant la partie, et de plus en plus mal à mesure que la souche gagne du terrain
    liveK: g => Math.min(1, g.species[0].nodeCount / 13),
    asides: [
      { at: 9, text: 'Ça remonte sous la peau. Je le vois bouger quand je serre le poing.' },
      { when: g => g.species[0].nodeCount >= 4, text: 'Désinfectant, compresse, sparadrap. Ça ne pique même pas.' },
      { when: g => g.presence(0, 900, 360, 120) > 200, text: 'J’ai serré un garrot au poignet. Je ne sens plus ma main. Elle, si.' },
      { when: g => g.species[0].nodeCount >= 8, text: 'R. D. portait un pansement au pouce, sur la photo du couloir. Je viens de comprendre.' },
      { when: g => !g.species[1].alive, text: 'La fièvre est tombée d’un coup. Je me sens bien. Beaucoup trop bien.' },
      { when: g => g.species[0].nodeCount >= 11, text: 'Je n’ai plus très envie d’appeler qui que ce soit.' },
      { when: g => g.presence(0, 1560, 360, 120) > 150, text: 'nous avons faim' },
    ],
    hints: [
      { at: 3, text: 'Remonte de la pulpe du pouce vers la paume. Les doigts sont des culs-de-sac, mais ils nourrissent.' },
      { at: 38, text: 'Un macrophage. Il rampe vers ta matière et la dissout ; gavé d’un coup par un courant épais, il éclate.' },
      { at: 70, text: 'Le creux du coude est chaud : la fièvre. Tu y vas plus vite, tu y as plus faim. Les globules y ont leur cœur.' },
    ],
    goalText: 'Remonte le bras jusqu’à l’épaule, ou dévore le cœur des globules.',
    winTitle: 'La main est à toi',
    winText: 'Il regarde sa main. Elle s’ouvre et se ferme sans qu’il l’ait demandé.',
    goal(g) { const d = g.nodes.find(n => n.exit); return !!d && d.owner === 0 && d.connected; },
    progress(g) { const d = g.nodes.find(n => n.exit); const x = Math.max(...g.nodes.filter(n => n.owner === 0 && n.connected).map(n => n.x), 150); return { k: Math.min(1, (x - 150) / 1420), text: x < 420 ? 'le pouce' : x < 800 ? 'la paume' : x < 1000 ? 'le poignet' : x < 1400 ? 'le bras' : d && d.owner === 0 ? 'l’épaule est tenue' : 'l’épaule' }; },
    walls(ctx) {
      nest(ctx, [[170, 380, 92], [560, 360, 175], [1220, 360, 150], [1570, 360, 96]],
        [[[[170, 380], [380, 400], [560, 360]], 92], [[[560, 360], [470, 120]], 62], [[[560, 360], [620, 90]], 62], [[[560, 360], [700, 610]], 62], [[[560, 360], [520, 640]], 62],
          [[[560, 360], [800, 250], [1000, 270], [1220, 360]], 72], [[[560, 360], [800, 470], [1000, 450], [1220, 360]], 72], [[[1220, 360], [1570, 360]], 84]], 41);
    },
    labels: [{ x: 170, y: 520, text: 'le pouce' }, { x: 560, y: 590, text: 'la paume' }, { x: 900, y: 360, text: 'le poignet' }, { x: 1220, y: 560, text: 'le creux du coude' }, { x: 1570, y: 500, text: 'l’épaule' }],
    hearts: [{ x: 150, y: 380, s: 0 }, { x: 1250, y: 360, s: 1 }],
    nodes: [{ x: 300, y: 395, o: 0 }, { x: 470, y: 330 }, { x: 650, y: 380, v: 22000, r: 20 }, { x: 470, y: 140 }, { x: 618, y: 110 }, { x: 698, y: 590 }, { x: 522, y: 620 },
      { x: 800, y: 255 }, { x: 800, y: 465 }, { x: 1000, y: 272, o: 1 }, { x: 1000, y: 448, o: 1 }, { x: 1150, y: 290, o: 1 }, { x: 1300, y: 440, o: 1 }, { x: 1420, y: 360 }, { x: 1580, y: 360, v: 30000, r: 24, exit: true }],
    rivals: { 1: rival('carmin', { aggression: 0.7, power: 0.55, delay: 10, tempo: 1.5, heartAfter: 200, organs: { sporange: 1 } }, { capBase: 34000, fertility: 0.105 }) },
  },
  {
    id: 'lui', tier: 4, act: 5, world: 2, floor: true, tint: [1.06, 0.98, 0.94], name: 'Lui', sub: 'Il est revenu pour tout brûler. Il repartira autrement.', par: 300,
    host: { layMine: 9, layMineMax: 10 },
    day: 'Jour 23', penche: true, note: 'Mercier a fini par rappeler. Il vient avec un second pulvérisateur. J’ai remis le carnet de R. D. sur le bureau. J’y retourne avec vingt litres de javel. Je brûle tout : les paillasses, le mur du couloir, tout. Si cette page s’arrête ici, c’est que',
    asides: [{ at: 52, text: 'Cette fois je brûle tout.' }, { when: g => g.men[0] && g.men[0].inf > 0.25, text: 'Ça gratte. Sous la blouse.' }, { when: g => g.men[0] && g.men[0].inf > 0.6, text: 'Je n’ai plus très envie de' },
      { when: g => g.takenAt !== undefined, text: 'Dehors. Il faut aller dehors.' }, { when: g => g.men.length > 1 && g.men[1].host, text: 'Mercier vient avec nous.' }],
    brief: 'Il est revenu. Seul, avec son pulvérisateur, pour tout brûler. Tu tiens déjà sa main ; il te manque le reste.\nIl écrase ce qu’il foule et brûle ce qu’il vise. Mais chaque corps qui le touche laisse quelque chose sous sa blouse.\nPasse dans son dos. Reste contre lui. Et quand il sera à toi, marche jusqu’à la porte.',
    unlock: HOSTK, shield: 0,
    zones: labZones, labels: labLabels(['humide', 'froide', 'couloir', 'culture', 'machines', 'reserve', 'bureau']),
    men: [{ at: 45, door: [3330, 1020], speed: 74, spray: 2.6, cd: 1.6, hunt: true, infect: true, half: 0.34, inf0: 0.22 }, { afterTaken: 6, door: [3330, 1020], speed: 62, spray: 3.0, cd: 1.2, hunt: true, infect: true, half: 0.34, panic: 2, name: 'Mercier' }],
    fail: g => g.escaped,
    failText: { banner: 'Il est sorti', kicker: 'Il a passé la porte', title: 'Échappé', sub: 'Ils reviendront nombreux, et avec le feu.', margin: 'Je suis dehors. Je ne sais pas comment. J’ai appelé tout le monde.' },
    hints: [
      { at: 3, text: 'La reine pond pour toi au bout du couloir. Grandis, et garde ta meute près de toi.' },
      { at: 47, text: 'Laisse-le venir. Plus il sera loin de la porte quand il lâchera prise, plus tu auras de temps.' },
      { at: 62, text: 'Il vise là où tu étais. Ne reste pas devant lui : tourne, passe dans son dos, colle-toi à lui.' },
      { when: g => g.men[0] && g.men[0].inf > 0.1 && !g.men[0].host, text: 'Chaque corps contre lui remplit l’anneau, et ta matière sous ses pas aussi. Il se débat : ceux qui s’accrochent meurent, la reine en pond d’autres.' },
      { when: g => g.men[0] && g.men[0].flee && !g.men[0].host, text: 'Il a lâché le pulvérisateur. Il titube vers la porte. Englue ses pas, accroche-toi à lui : s’il sort avant la fin, tout est perdu.' },
      { when: g => g.takenAt !== undefined && g.time > g.takenAt + 4, text: 'Z Q S D : il marche. Ton cœur bat sous sa blouse. La porte est au fond du bureau, à droite.' },
      { when: g => g.men.length > 1 && !g.men[1].host, text: 'Mercier, avec un autre pulvérisateur. Va jusqu’à lui. Touche-le.' },
    ],
    goalText: 'Prends-le tout entier. Prends Mercier quand il viendra. Puis marche jusqu’à la porte.',
    winTitle: 'Il est à toi',
    winText: 'La porte s’ouvre. Il sort. Il marche un peu de travers, comme quelqu’un qui écoute.',
    goal(g) { const c = g.hosts.ctrl; return !!c && c.kind === 'man' && Math.hypot(3335 - c.x, 1020 - c.y) < 90 && g.men.length >= 2 && g.men.every(m => m.host); },
    progress(g) { const m = g.men[0], c = g.hosts.ctrl; if (c && c.kind === 'man') { const d = Math.hypot(3335 - c.x, 1020 - c.y); return { k: Math.max(0, 1 - d / 2400), text: 'La porte : ' + Math.round(d / 40) + ' m' }; } return { k: m ? (m.inf || 0) : 0, text: m ? 'Lui : ' + Math.round((m.inf || 0) * 100) + ' %' : 'Il n’est pas encore là' }; },
    walls(ctx) { labPlan(ctx, []); },
    hearts: [{ x: 1050, y: 700, s: 0 }],
    nodes: [{ x: 1050, y: 480, v: 22000, r: 20, o: 0 }, { x: 1060, y: 900, o: 0 }, { x: 1050, y: 180 }, { x: 1040, y: 1180, o: 0 },
      { x: 560, y: 300 }, { x: 800, y: 420 }, { x: 250, y: 470 }, { x: 640, y: 820 }, { x: 340, y: 1340 },
      { x: 1300, y: 360 }, { x: 1740, y: 360, v: 22000, r: 20 }, { x: 1500, y: 620 }, { x: 2100, y: 630 }, { x: 1290, y: 1060 }, { x: 1800, y: 1320 }, { x: 1500, y: 780 }, { x: 2200, y: 1110 },
      { x: 2660, y: 300, v: 32000, r: 23 }, { x: 2950, y: 300 }, { x: 2500, y: 800 }, { x: 2890, y: 780 }, { x: 2560, y: 1150 }, { x: 3200, y: 1250 }],
    critters: [
      { kind: 'ant', x: 1050, y: 700, mine: true }, { kind: 'ant', x: 1000, y: 650, mine: true }, { kind: 'ant', x: 1100, y: 650, mine: true }, { kind: 'ant', x: 1000, y: 760, mine: true }, { kind: 'ant', x: 1100, y: 760, mine: true },
      { kind: 'soldier', x: 1050, y: 600, mine: true }, { kind: 'queen', x: 1050, y: 1310, mine: true, a: -1.5708 },
    ],
  },
  // ===================== ÉPILOGUE : LA VILLE =====================
  {
    id: 'rue', tier: 4, act: 6, world: 2, floor: 'road', tint: [0.92, 1.0, 1.14], name: 'La rue', sub: 'Il pleut. Il fait bon quand même.', par: 300,
    host: { noLure: true, spawn: { kind: 'person', every: 7, max: 9, routes: [[[40, 566], [3400, 566]], [[40, 874], [3400, 874]], [[830, 40], [830, 566], [1430, 874], [1430, 1400]], [[2130, 40], [2130, 566], [2830, 874], [2830, 1400]]] },
      waves: [{ bodies: 5, kind: 'agent', n: 2, x: 3300, y: 700, route: [[3300, 700], [2500, 720], [1700, 720]] }, { bodies: 9, kind: 'agent', n: 3, x: 2130, y: 80, route: [[2130, 80], [2130, 700], [1200, 720]] },
        { bodies: 13, kind: 'agent', n: 3, x: 80, y: 700, route: [[80, 700], [1200, 720], [2400, 720]] }, { bodies: 15, kind: 'agent', n: 2, x: 3300, y: 740, route: [[3300, 740], [2500, 720]] }] },
    day: 'Nuit 24, plus tard', penche: true, note: 'Il pleut. Il fait bon quand même. Il y a des gens. Je ne me souviens plus pourquoi j’avais peur. Je voudrais leur serrer la main, à tous.',
    asides: [{ at: 12, text: 'Bonsoir.' }, { when: g => g.hosts.bodies().length >= 4, text: 'Vous permettez ?' }, { when: g => g.hosts.bodies().length >= 14, text: 'Nous descendons à la prochaine.' }],
    brief: 'La rue, la nuit, sous la pluie. Des passants, qui s’écartent sans savoir pourquoi.\nLa lumière des réverbères brûle encore ta matière, pas ceux qui te portent. Marche. Rattrape-les. Une main serrée suffit.\nPuis descendez, tous ensemble, là où il fait noir et humide.',
    unlock: HOSTK, shield: 0,
    hints: [
      { at: 3, text: 'Z Q S D : tu marches. Rattrape un passant et reste contre lui : une main serrée, et il te suit. Espace pour courir.' },
      { at: 26, text: 'Les réverbères brûlent ta matière. Tes corps les traversent, et ton cœur repousse de l’autre côté.' },
      { when: g => g.hosts.bodies().length >= 4, text: 'Plus vous êtes nombreux contre quelqu’un, plus vite il cède. F laisse un corps posté : il garde ta matière vivante derrière toi.' },
      { when: g => g.hosts.bodies().length >= 16, text: 'Vous êtes seize. Le métro est au bout de la rue, à droite : que ta matière en prenne la bouche.' },
    ],
    goalText: 'Prends la bouche du métro, à seize.',
    winTitle: 'La rue est à toi',
    winText: 'La rame arrive. Les portes s’ouvrent. Seize personnes montent, sans un mot, et se tiennent très droites.',
    goal(g) { const d = g.nodes.find(n => n.exit); return !!d && d.owner === 0 && d.connected && g.hosts.bodies().length >= 16; },
    progress(g) { const d = g.nodes.find(n => n.exit), n = g.hosts.bodies().length, held = !!d && d.owner === 0; return { k: Math.min(1, n / 16) * 0.7 + (held ? 0.3 : 0), text: n + ' corps sur 16' + (held ? ' · métro tenu' : '') }; },
    walls(ctx) { cityPlan(ctx); },
    labels: [{ x: 350, y: 400, text: 'laboratoire' }, { x: 3250, y: 590, text: 'métro' }, { x: 1700, y: 480, text: 'rue des Tanneurs' }, { x: 2230, y: 1000, text: 'pharmacie' }],
    lights: [{ x: 1250, y: 720, angle: 0, half: 6, range: 215, power: 1.5 }, { x: 2130, y: 720, angle: 0, half: 6, range: 215, power: 1.5 }, { x: 2830, y: 720, angle: 0, half: 6, range: 215, power: 1.5 }, { x: 830, y: 300, angle: 0, half: 6, range: 150, power: 1.5 }],
    hearts: [{ x: 350, y: 640, s: 0 }],
    nodes: [{ x: 470, y: 600, o: 0 }, { x: 240, y: 820, o: 0 }, { x: 620, y: 830 }, { x: 900, y: 620, v: 22000, r: 20 }, { x: 830, y: 120 }, { x: 1500, y: 800 }, { x: 1760, y: 620 }, { x: 1430, y: 1150, v: 22000, r: 20 }, { x: 1430, y: 1360 },
      { x: 2130, y: 250 }, { x: 2420, y: 640 }, { x: 2600, y: 830, v: 22000, r: 20 }, { x: 2830, y: 1180 }, { x: 3050, y: 630 }, { x: 3250, y: 720, v: 30000, r: 24, exit: true }],
    critters: [
      { kind: 'man', x: 350, y: 640, mine: true, a: 0 }, { kind: 'man', x: 290, y: 700, mine: true, a: 0 },
      { kind: 'person', x: 1000, y: 566, route: [[40, 566], [3400, 566]] }, { kind: 'person', x: 1700, y: 566, route: [[3400, 566], [40, 566]] }, { kind: 'person', x: 2500, y: 566, route: [[40, 566], [3400, 566]] },
      { kind: 'person', x: 800, y: 874, route: [[3400, 874], [40, 874]] }, { kind: 'person', x: 1900, y: 874, route: [[40, 874], [3400, 874]] }, { kind: 'person', x: 3000, y: 874, route: [[3400, 874], [40, 874]] },
      { kind: 'person', x: 830, y: 200, route: [[830, 40], [830, 566], [1430, 874], [1430, 1400]] }, { kind: 'person', x: 2830, y: 1200, route: [[2830, 1400], [2830, 874], [2130, 566], [2130, 40]] },
    ],
  },
  {
    ventWord: { open: 'Ligne ouverte', both: 'Les deux bouches de la ligne sont à toi : le tunnel les relie. Ce qui est nourri d’un côté l’est de l’autre.', one: 'Une bouche de métro. Tiens aussi l’autre bout de la ligne, et le tunnel les reliera.' },
    id: 'ville', tier: 4, act: 6, world: 2, floor: 'road', tint: [0.90, 1.0, 1.16], name: 'La ville', sub: 'C’est une boîte. Ce n’a jamais été qu’une boîte.', par: 380, organsAI: true, noRivalWin: true,
    palette: { 3: { name: 'égout', deep: [0.02, 0.10, 0.08], mid: [0.25, 0.80, 0.60], hot: [0.85, 1.00, 0.92], css: '#58c9a0' } }, names: { 3: 'L’Égout' },
    host: { passive: true, spawn: { kind: 'person', every: 6, max: 9, routes: [[[40, 720], [3400, 720]], [[300, 40], [300, 1400]], [[3100, 40], [3100, 1400]], [[40, 200], [3400, 200]], [[40, 1240], [3400, 1240]], [[860, 40], [860, 1400]], [[2540, 40], [2540, 1400]]] } },
    day: 'Avant l’aube', note: '(La page est collée à la précédente. Entre les deux, un fil d’or.)',
    brief: 'La ville dort. Ils sont descendus dans le métro ; ils ressortent partout, chacun avec un peu de toi.\nMais tu n’es pas la première chose à pousser sous ces rues. Il y a onze ans, quelque chose est parti par un évier du même laboratoire. Depuis, cela tient l’est de la ville, par les égouts.\nRelie toutes les stations à ton cœur avant que le jour ne se lève. C’est une boîte. Ce n’a jamais été qu’une boîte.',
    unlock: ALL3, shield: 80,
    hints: [
      { at: 3, text: 'Chaque corps sorti du métro est un foyer de ta matière. Relie-les à ton cœur, et prends les stations.' },
      { at: 28, text: 'Les deux bouches d’une même ligne sont reliées par le tunnel : ce qui tient à l’une tient à l’autre.' },
      { at: 60, text: 'Les réverbères brûlent toujours, et trois carrefours sont à eux. Passe par les rues voisines, ou par le métro.' },
      { at: 75, text: 'Elle te reconnaît. Vous avez poussé dans le même carnet, à onze ans d’écart.' },
      { at: 95, text: 'L’Égout tient les stations de l’est. Tranche ses veines, puis dévore son cœur sur la place : la ville n’a de place que pour un seul.' },
      { when: g => g.time > g.level.dawn(g) - 80, text: 'Le ciel pâlit. Ce qui ne sera pas relié au lever du jour séchera sur le trottoir.' },
    ],
    goalText: 'Dévore le cœur de l’Égout et relie toutes les stations à ton cœur, avant l’aube.',
    winTitle: 'La ville est à toi',
    winText: 'La boîte 0 est en toi, tout entière cette fois. R. D. n’avait jamais quitté la ville.',
    dawn: g => 600 + 25 * Math.min(4, g.ease || 0),
    linked: g => g.nodes.filter(n => n.station && n.owner === 0 && g.linkedAt(n.x, n.y)).length,
    goal(g) { return !g.species[3].alive && this.linked(g) >= g.nodes.filter(n => n.station).length; },
    fail(g) { return g.time > this.dawn(g); },
    failText: { banner: 'Le jour se lève', kicker: 'Le soleil est monté', title: 'Desséché', sub: 'Ce qui n’était pas relié a séché sur le trottoir. Le reste attendra une autre nuit.', margin: '(Une tache jaune pâle, au bord de la page. Elle s’effrite sous le doigt.)' },
    progress(g) { const n = this.linked(g), N = g.nodes.filter(x => x.station).length, left = Math.max(0, this.dawn(g) - g.time); return { k: n / N * (g.species[3].alive ? 0.8 : 1), text: (g.species[3].alive ? '' : 'Égout dévoré · ') + n + ' stations sur ' + N + ' · l’aube dans ' + Math.floor(left / 60) + ':' + String(Math.floor(left % 60)).padStart(2, '0') }; },
    // la nuit pâlit : le bleu du ciel vire au rose dans la dernière minute et demie
    tintAt(g) { const k = Math.max(0, Math.min(1, 1 - (this.dawn(g) - g.time) / 90)); const e = k * k; return [0.90 + 0.80 * e, 1.0 + 0.24 * e, 1.16 - 0.22 * e]; },
    walls(ctx) { cityGrid(ctx); },
    labels: [{ x: 1420, y: 640, text: 'Tanneurs' }, { x: 300, y: 120, text: 'ligne 1' }, { x: 3100, y: 1320, text: 'ligne 1' }, { x: 300, y: 1320, text: 'ligne 2' }, { x: 3100, y: 120, text: 'ligne 2' }, { x: 2540, y: 900, text: 'la place' }],
    lights: [{ x: 860, y: 720, angle: 0, half: 6, range: 118, power: 1.5 }, { x: 2540, y: 1240, angle: 0, half: 6, range: 104, power: 1.5 }, { x: 1420, y: 200, angle: 0, half: 6, range: 104, power: 1.5 }],
    hearts: [{ x: 1420, y: 720, s: 0 }, { x: 2540, y: 760, s: 3 }],
    nodes: [{ x: 300, y: 200, station: true, vent: 1, r: 21, v: 22000 }, { x: 3100, y: 1240, station: true, vent: 1, r: 21, v: 22000, o: 3 }, { x: 300, y: 1240, station: true, vent: 2, r: 21, v: 22000 }, { x: 3100, y: 200, station: true, vent: 2, r: 21, v: 22000, o: 3 },
      { x: 860, y: 200, station: true, r: 21, v: 22000 }, { x: 2540, y: 200, station: true, r: 21, v: 22000, o: 3 }, { x: 1420, y: 1240, station: true, r: 21, v: 22000 }, { x: 1980, y: 1240, station: true, r: 21, v: 22000 },
      { x: 300, y: 720 }, { x: 3100, y: 720, o: 3 }, { x: 1980, y: 200 }, { x: 860, y: 1240 }, { x: 1150, y: 720 }, { x: 1700, y: 460 }, { x: 2260, y: 720, o: 3 }, { x: 2540, y: 1000, o: 3 }],
    rivals: { 3: rival('lichen', { aggression: 0.55, power: 0.54, delay: 8, tempo: 1.9, heartAfter: 200, toxin: 26, organs: { epine: 2, sporange: 1 } }, { capBase: 50000, fertility: 0.09, tough: 1.45 }) },
    critters: [
      { kind: 'person', x: 300, y: 740, mine: true }, { kind: 'person', x: 860, y: 1220, mine: true },
      { kind: 'person', x: 700, y: 720, route: [[40, 720], [3400, 720]] }, { kind: 'person', x: 2300, y: 200, route: [[3400, 200], [40, 200]] }, { kind: 'person', x: 300, y: 500, route: [[300, 40], [300, 1400]] }, { kind: 'person', x: 2540, y: 1000, route: [[2540, 1400], [2540, 40]] },
    ],
  },
];

// ---- Culture libre : boîte aléatoire, avec tout ce que la campagne a montré ----
export function randomLevel(seed, nRivals = 2, hard = 1, plain = false) {
  const r = rng(seed);
  const kinds = ['azur', 'carmin', 'lichen'];
  const slotOf = { azur: 1, carmin: 2, lichen: 3 };
  const spots = [[200, 360], [1520, 360], [860, 80], [860, 640]];
  if (nRivals === 2) { spots[1] = [1480, 160]; spots[2] = [1480, 560]; }
  const hearts = [{ x: spots[0][0], y: spots[0][1], s: 0 }];
  const rivals = {};
  const order = [0, 1, 2].sort(() => r() - 0.5);
  for (let i = 0; i < nRivals; i++) {
    const k = kinds[order[i]];
    hearts.push({ x: spots[i + 1][0], y: spots[i + 1][1], s: slotOf[k] });
    rivals[slotOf[k]] = rival(k, { aggression: 0.5 + 0.3 * r() + 0.1 * hard, power: 0.5 + 0.08 * hard, delay: 7 - hard },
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
  // aléas : sucre presque toujours, puis au hasard antibiotique, amibes, phage (s'il reste une place), obscurité
  const events = plain ? null : { sugar: 55, sugarMax: 3 };
  const twists = [];
  let phage = null, dark = false;
  if (!plain) {
    if (r() < 0.5) { events.antibiotic = 45; twists.push('des frappes d\'antibiotique'); }
    if (r() < 0.45) { events.amoeba = { at: 50, every: 80, max: 2 }; twists.push('des amibes'); }
    if (!rivals[3] && r() < 0.5) { phage = { s: 3 }; events.phage = { at: 60, every: 65, n: 1800, target: 'any' }; twists.push('le phage'); }
    if (r() < 0.22) { dark = true; twists.push('le noir'); }
    if (lights.length) twists.push('une lampe');
  }
  return {
    id: 'libre', name: 'Culture libre', sub: 'Souche n° ' + seed, free: true, seed,
    brief: 'Une boîte tirée au hasard. En face : ' + Object.values(rivals).map(v => RIVALS[v.kind].name).join(', ') + '.' + (twists.length ? '\nAu programme : ' + twists.join(', ') + '.' : ''),
    unlock: ALL3, organsAI: true, hints: [], goalText: 'Sois la dernière colonie.',
    walls(ctx) {
      dish(ctx, 22, 220);
      for (const k of rocks) blob(ctx, k.x, k.y, k.rad, rng(k.seed));
      salt(ctx, c => { for (const k of salts) { c.beginPath(); c.ellipse(k.x, k.y, k.rx, k.ry, k.a, 0, 6.3); c.fill(); } });
    },
    hearts, nodes, rivals, lights, events, phage, dark,
    tint: [0.8 + r() * 0.5, 0.8 + r() * 0.4, 0.8 + r() * 0.5],
  };
}

// boîte d'ambiance pour l'écran titre : des colonies qui jouent seules
export function demoLevel(n = 2) {
  const l = randomLevel(4242 + Math.floor(Math.random() * 500), n, 1, true);
  l.id = 'demo'; l.demo = true;
  return l;
}
