// PLASMODE v2 — sonde des places du bandeau à K ≥ 2 dans la disposition du J2 (J3-86 ; défaut D1 de
// docs/v2/j3/contre-i1.md). Versée au dépôt par la décision 78 (f) du cahier du J3, à la correction du lot I1 ; réécrite
// d'après les sondes de la contre-épreuve (chevauche.mjs et dom-portrait-j2.mjs, hors dépôt) : même trame, mêmes écrans.
//
// Usage : node tools/sondes/bandeau-places.mjs [<dépôt>] [--json]
//   <dépôt> : la racine du dépôt dont on lit src/ et tests/aides/ (par défaut, celui de la sonde). Pour K = 2 et K = 3,
//   paysage (823 × 707) et portrait (369 × 905), disposition du J2 (disposition(l, h, { j2: true }), celle que la page
//   pose par ecranJ2.disposer) : la place de chaque puce et des icônes chiffrées rendue par bandeau(), ses chevauchements
//   (px²) avec toute autre place de la disposition (l'alternance exceptée, que les icônes remplacent) et entre elles, et
//   son aire sur le disque (px² de pixels dont le centre tombe dans le cercle du disque). Puis, au portrait, des places
//   candidates pour le directeur (lot-i1.md, corrections après contre-épreuve), mesurées de même.
//   (Décision 82 h du cahier du J3) Le portrait à K = 2 livré est la puce à l'étage 2 (x 90) et les icônes de 64 px
//   sous la menace ; K = 3 reste celui de 5f7609c (tranché à I6). Les candidats gardent leurs places d'origine.
//   --json : une ligne JSON par cas ({ genre: 'cas', K, largeur, hauteur, puces, icones, chevauchements, disque }) et par
//   candidat ({ genre: 'candidat', nom, places, chevauchements, disque }).
import { fileURLToPath, pathToFileURL } from 'node:url';

const args = process.argv.slice(2);
const pos = args.filter(a => !a.startsWith('--'));
const R = pos[0] ?? fileURLToPath(new URL('../..', import.meta.url));
const opts = {};
let ok = pos.length <= 1;
for (const a of args.filter(x => x.startsWith('--'))) { if (a === '--json') opts.json = true; else ok = false; }
if (!ok) { console.error('usage : node tools/sondes/bandeau-places.mjs [<dépôt>] [--json]'); process.exit(2); }
const url = f => pathToFileURL(`${R}/${f}`).href;
const { disposition, bandeau } = await import(url('src/interface/hud.js'));
const { creerLecteur } = await import(url('src/interface/lecteur-trame.js'));
const { trameEveil } = await import(url('tests/aides/eveil-trame.mjs'));

const coupe = (a, b) => Math.max(0, Math.min(a.x + a.l, b.x + b.l) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
function surDisque(r, D) {
  let n = 0;
  for (let i = Math.floor(r.x); i < r.x + r.l; i++) for (let j = Math.floor(r.y); j < r.y + r.h; j++) {
    const dx = i + 0.5 - D.cx, dy = j + 0.5 - D.cy;
    if (dx * dx + dy * dy < D.rayon * D.rayon) n++;
  }
  return n;
}
const sans = (r) => ({ x: r.x, y: r.y, l: r.l, h: r.h });
function mesurer(miens, d) {
  const chevauchements = [];
  for (const [n, r] of miens) for (const [m, q] of Object.entries(d.places)) {
    if (m === 'alterne') continue;
    const a = coupe(r, q);
    if (a > 0) chevauchements.push({ de: n, avec: m, aire: a });
  }
  for (let i = 0; i < miens.length; i++) for (let j = i + 1; j < miens.length; j++) {
    const a = coupe(miens[i][1], miens[j][1]);
    if (a > 0) chevauchements.push({ de: miens[i][0], avec: miens[j][0], aire: a });
  }
  return { chevauchements, disque: d.portrait ? miens.reduce((s, [, r]) => s + surDisque(r, d.disque), 0) : 0 };
}
const ligne = o => console.log(opts.json ? JSON.stringify(o) : o.genre === 'cas'
  ? `K = ${o.K}, ${o.largeur} × ${o.hauteur} : puces ${JSON.stringify(o.puces)} icônes ${JSON.stringify(o.icones)} ; ${o.chevauchements.length ? o.chevauchements.map(c => `${c.de} ∩ ${c.avec} = ${c.aire} px²`).join(' ; ') : 'aucun chevauchement'} ; sur le disque ${o.disque} px²`
  : `candidat « ${o.nom} » : ${o.chevauchements.length ? o.chevauchements.map(c => `${c.de} ∩ ${c.avec} = ${c.aire} px²`).join(' ; ') : 'aucun chevauchement'} ; sur le disque ${o.disque} px²`);

const T = (r, e) => ({ revenu: r, entretien: e, pertes: 0, echanges: 0, surplus: r + e });
for (const K of [2, 3]) {
  const bilan = K === 2 ? { S: T(15, -2), P: T(5, -1) } : { S: T(15, -2), P: T(5, -1), M: T(1, -9) };
  const coeurs = [{ x: 52, y: 52, tresor: [50, 20, 9], plafond: K === 2 ? [120, 60, 0] : [200, 80, 45], repu: [true, true, true] }];
  const v = creerLecteur().lire(trameEveil({ tic: 600, bilan, coeurs, delie: { n: 3, x: 20 }, objectif: { id: 1, progres: 0, cible: 3, fin: 6000 } }));
  for (const [L, H] of [[823, 707], [369, 905]]) {
    const d = disposition(L, H, { j2: true }), b = bandeau(v, 0, { portrait: d.portrait, j2: true, disposition: d });
    const miens = [...b.acte2.puces.map((p, j) => [`puce ${j}`, sans(p.place)]), ['icônes', sans(b.acte2.icones.place)]];
    ligne({ genre: 'cas', K, largeur: L, hauteur: H, puces: b.acte2.puces.map(p => sans(p.place)), icones: sans(b.acte2.icones.place), ...mesurer(miens, d) });
  }
}
// au portrait (369 × 905), les places candidates mises au directeur : 48 × 40 par puce, les icônes à 72 ou 64 px
const d = disposition(369, 905, { j2: true }), P = d.places;
const pc = (x, y) => ({ x, y, l: 48, h: 40 }), ic = (x, y, l) => ({ x, y, l, h: 40 });
const CANDIDATS = [
  ['forme de 1adc282, K = 2 : puce à l\'étage 2 (x 90), icônes à sa suite (72 px)', [['puce 0', pc(90, 40)], ['icônes', ic(146, 40, 72)]]],
  ['forme de 1adc282, K = 3', [['puce 0', pc(90, 40)], ['puce 1', pc(146, 40)], ['icônes', ic(202, 40, 72)]]],
  ['forme de 5f7609c (livrée à I1, avant la décision 82 h), K = 2 : icônes à l\'alternance, puce sous la menace', [['icônes', P.alterne], ['puce 0', pc(0, 80)]]],
  ['livrée, K = 3 : la seconde puce à sa droite', [['icônes', P.alterne], ['puce 0', pc(0, 80)], ['puce 1', pc(56, 80)]]],
  ['K = 3 : la seconde puce sous la première', [['icônes', P.alterne], ['puce 0', pc(0, 80)], ['puce 1', pc(0, 128)]]],
  ['K = 3 : la seconde puce au coin droit, sous l\'objectif', [['icônes', P.alterne], ['puce 0', pc(0, 80)], ['puce 1', pc(369 - 48, P.objectif.y + P.objectif.h)]]],
  ['K = 2 : puce à l\'étage 2 (x 90), icônes sous la menace (64 px) ; livrée par la décision 82 h', [['puce 0', pc(90, 40)], ['icônes', ic(0, 80, 64)]]],
  ['K = 2 : puce à l\'étage 2 (x 90), icônes sous la menace (72 px)', [['puce 0', pc(90, 40)], ['icônes', ic(0, 80, 72)]]],
  ['K = 2 : puce à la place de la menace (quand elle est vide), icônes à l\'alternance', [['puce 0', pc(0, 40)], ['icônes', P.alterne]]],
];
for (const [nom, places] of CANDIDATS) {
  const m = mesurer(places.map(([n, r]) => [n, sans(r)]), d);
  // la place de la menace occupée par une puce n'est un chevauchement que quand la menace est montrée : écrit tel quel
  ligne({ genre: 'candidat', nom, places: Object.fromEntries(places.map(([n, r]) => [n, sans(r)])), ...m });
}
