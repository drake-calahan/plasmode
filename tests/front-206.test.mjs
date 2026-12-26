// Décision 206 du J3 (cahier, § 0.88), lot T2b-4 : le combat se dessine. Au contact de deux corps, une ligne claire ; des dents entrent dans celui qui perd ; leur taille et leur
// nombre disent si le combat est dur ; plus aucun mot de combat sur la carte. Les mots sont à la souris au repos et au doigt posé, en secondes. Le temps de la première
// cellule qui tombe est derrière un réglage.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { creerFront, DENTS } from '../src/interface/front.js';
import { creerSignes, MUETS } from '../src/interface/signes.js';
import { phraseCombat, frontCalme } from '../src/interface/textes/signes.js';
import { carteDe, disposition } from '../src/interface/hud.js';
import { creerLecteur } from '../src/interface/lecteur-trame.js';
import { creerRessenti } from '../src/interface/ressenti.js';
import { creerCamera, redimensionner, poserBoite, versEcran } from '../src/interface/camera.js';
import { creerLentilles } from '../src/interface/lentilles.js';
import { trameEveil, segment, goutte } from './aides/eveil-trame.mjs';
import { codeAzur } from './aides/gestes-s1.mjs';

const CORPS = [...goutte(52, 52), ...segment(55, 52, 66, 52), ...segment(66, 49, 66, 56)], AZUR = [...segment(67, 48, 67, 57), ...segment(68, 60, 84, 60)].map(([x, y]) => [x, y, 2]);
const lire = (contacts, o = {}) => creerLecteur().lire(trameEveil({ corps: CORPS, etrangers: AZUR, epingles: [], jetons: { libres: 1 }, tic: 300, j2: { ...codeAzur(CORPS.length, AZUR.length), contact: (x, y) => contacts.find(c => c[0] === x && c[1] === y)?.[2] ?? 0 }, ...o }));
const cameraDe = (v, l = 1400, h = 966) => { const c = creerCamera({ largeur: v.W, hauteur: v.H, j2: true }); redimensionner(c, l, h); poserBoite(c, { cx: v.W / 2, cy: v.H / 2, rayon: v.W / 2 - 2 }); return c; };
/** Une toile qui note : chaque triangle rempli ({ couleur, base, pointe }), chaque trait, chaque mot. */
function toileQuiNote() {
  const N = { triangles: [], traits: [], mots: [] }; let chemins = [];
  const c = { fillStyle: '', strokeStyle: '', lineWidth: 1, setLineDash() {}, beginPath() { chemins = []; }, moveTo(x, y) { chemins.push([[x, y]]); }, lineTo(x, y) { chemins.at(-1).push([x, y]); }, closePath() {}, arc() {}, save() {}, restore() {}, translate() {}, scale() {},
    fill() { for (const [a, b, p] of chemins.filter(q => q.length === 3)) N.triangles.push({ couleur: c.fillStyle, base: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], pointe: p, large: Math.hypot(a[0] - b[0], a[1] - b[1]), haut: Math.hypot(p[0] - (a[0] + b[0]) / 2, p[1] - (a[1] + b[1]) / 2) }); },
    stroke() { N.traits.push({ couleur: c.strokeStyle, epais: c.lineWidth, n: chemins.length, chemins }); }, fillText(t) { N.mots.push(t); }, strokeText(t) { N.mots.push(t); } };
  return { c, N };
}
const OR = '#ffd84a', BLEU = '#5fc8ff', BLANC = '#fdfaf0';
const dessiner = v => { const f = creerFront(), cam = cameraDe(v), { c, N } = toileQuiNote(); f.lire(v); f.tracer(c, v, cam, 1); return { N, cam, f: f.modele, dents: N.triangles.filter(t => t.couleur === OR || t.couleur === BLEU) }; };
/** La page, sans navigateur : la scène, le ressenti et les signes d'une trame. */
function pageDe(v, { chiffres = false, l = 1400, h = 966, signes = creerSignes({ chiffres }) } = {}) {
  const r = creerRessenti(), camera = cameraDe(v, l, h), d = disposition(l, h, { j2: true, u1: l > h, portraitU1: l <= h }); r.trame(v);
  const s = creerLentilles({ toile: { getContext: () => null, width: 0, height: 0 }, densite: () => 1 }).dessiner(v, { lentille: 0 }, camera, { largeur: l, hauteur: h, ressenti: r.modele, muets: signes.muets, echelle: d.e });
  const { c, N } = toileQuiNote(); signes.image(c, { vue: v, camera, d, m: { emergences: [] }, s, modele: r.modele, mots: [] });
  return { s, signes, camera, d, N, au: (x, y) => { const p = versEcran(camera, x + 0.5, y + 0.5); return signes.phraseSous(p.x, p.y); } };
}

test('206 b : les dents entrent dans le corps qui perd ; celles d\'Azur sont bleues et portent une fente, les tiennes sont dorées et pleines', () => {
  const v = lire([[66, 50, 5], [67, 55, 5]]), { dents, N, cam } = dessiner(v);
  assert.equal(dents.length, 2);
  const sienne = dents.find(t => t.couleur === BLEU), tienne = dents.find(t => t.couleur === OR), bord = versEcran(cam, 67, 0).x;
  assert.ok(sienne.pointe[0] < bord - 4 && Math.abs(sienne.base[0] - bord) < 1, 'ta cellule 66, 50 perd : la dent d\'Azur part du contact et entre chez toi');
  assert.ok(tienne.pointe[0] > bord + 4 && Math.abs(tienne.base[0] - bord) < 1, 'la cellule 67, 55 d\'Azur perd : ta dent entre chez elle');
  const fentes = N.traits.at(-1); assert.equal(fentes.n, 1, 'une fente, sur la seule dent d\'Azur');
  assert.ok(fentes.chemins[0].every(([x, y]) => Math.abs(y - versEcran(cam, 0, 50.5).y) < 1 && x <= bord + 1), 'et elle est sur elle');
});
test('206 b : au contact sans perte, la ligne claire et aucune dent ; loin d\'Azur, rien', () => {
  const v = lire([[66, 50, 255], [67, 50, 255]]), { dents, N, f } = dessiner(v);
  assert.equal(dents.length, 0); assert.ok(N.traits.some(t => t.couleur === BLANC && t.n >= 8), 'la ligne du contact'); assert.deepEqual([f.soi, f.elle, f.nSoi, f.nElle], [-1, -1, 0, 0]);
  const seul = dessiner(creerLecteur().lire(trameEveil({ corps: CORPS, epingles: [], jetons: { libres: 1 }, tic: 300 }))); assert.equal(seul.N.traits.length + seul.N.triangles.length, 0);
});
test('206 b : la taille et le nombre des dents disent si le combat est dur : une cellule qui tombe en 5 pouls, une en 1, trois en 1', () => {
  const mou = dessiner(lire([[66, 52, 5]])).dents, vif = dessiner(lire([[66, 52, 1]])).dents, dur = dessiner(lire([[66, 51, 1], [66, 52, 1], [66, 53, 1]])).dents;
  assert.deepEqual([mou.length, vif.length, dur.length], [1, 1, 6], 'au plus dur, deux dents l\'une derrière l\'autre par cellule');
  assert.ok(vif[0].haut > 1.4 * mou[0].haut && vif[0].large > 1.2 * mou[0].large, `${mou[0].haut} puis ${vif[0].haut}`); assert.ok(dur[0].haut > vif[0].haut);
  assert.equal(dessiner(lire([[66, 49, 1], [66, 56, 1]])).dents.length, 2, 'deux cellules à plus de quatre cases ne font pas un combat dur');
  assert.ok(DENTS.every((D, k) => k === 0 || (D.haut > DENTS[k - 1].haut && D.hautMin > DENTS[k - 1].hautMin)));
});
test('206 b : aucune perte ne se tait : chaque cellule vue qui perd au contact a sa dent, même pressée par un seul coin ; les voisines regardent du même côté', () => {
  const v = lire([[66, 49, 3], [66, 50, 3], [66, 51, 3], [66, 52, 3], [66, 53, 3], [66, 54, 3], [67, 48, 9], [67, 57, 9]]), { f, dents } = dessiner(v);
  assert.equal(f.nSoi, 6); assert.equal(f.nElle, 2); assert.equal(f.dents.n, 8, '67, 48 et 67, 57 ne touchent ton corps que par un coin');
  const bleues = dents.filter(t => t.couleur === BLEU); assert.ok(bleues.every(t => Math.abs(t.pointe[1] - t.base[1]) < 0.01 && t.pointe[0] < t.base[0]), 'une scie, et non un buisson');
  const [bas] = dents.filter(t => t.couleur === OR).sort((p, q) => q.base[1] - p.base[1]); assert.ok(bas.pointe[0] > bas.base[0] && bas.pointe[1] > bas.base[1], 'pressée par le coin en haut à gauche, sa dent entre vers le bas à droite');
});
test('206 b, 4 : le mot d\'un combat est à la souris, en secondes, et la carte ne l\'écrit plus', () => {
  const v = lire([[66, 51, 2], [66, 52, 1], [67, 55, 3]]), q = pageDe(v);
  assert.ok(MUETS.has('tombe')); assert.deepEqual(q.s.ressenti.etiquettes.filter(o => o.genre === 'tombe'), []); assert.deepEqual(q.N.mots, [], 'pas un mot, pas un chiffre');
  assert.equal(q.au(66, 52), '2 cellules à toi et 1 d\'Azur s\'usent, une à toi tombe en moins de 6 s.'); assert.equal(q.au(67, 52), q.au(66, 52), 'des deux côtés du contact');
  assert.equal(q.au(60, 52), null, 'loin du contact, rien'); assert.equal(pageDe(lire([[66, 52, 9]])).au(66, 52), 'Ta cellule tombe en moins de 54 s contre Azur.', 'un combat lent se dit aussi');
  assert.equal(pageDe(lire([[66, 52, 255]])).au(66, 52), frontCalme(2)); assert.equal(frontCalme(2), 'Tu touches Azur ici : personne n\'y perd.');
  assert.equal(phraseCombat({ n: 3, soi: false, miennes: 0, leurs: 1, souche: 2, parToi: true }), 'Une cellule d\'Azur mordue par toi tombe en moins de 18 s.');
});
test('206 b, 4 : la carte de lecture porte ce mot en tête, à la souris et au doigt', () => {
  const v = lire([[66, 52, 1]]), q = pageDe(v), p = versEcran(q.camera, 66.5, 52.5);
  for (const doigt of [false, true]) { const c = carteDe(v, { x: p.x, y: p.y, doigt }, q.camera, q.d, [], [], q.signes.phraseSous(p.x, p.y)); assert.equal(c.lignes[0], 'Ta cellule tombe en moins de 6 s contre Azur.'); assert.equal(c.mots, 1); assert.ok(c.lignes.length > 1); }
});
test('206 b, 2 : le réglage écrit le temps de la première cellule de chaque côté, au plus, hors du contact ; sans lui, aucun chiffre', () => {
  const v = lire([[66, 51, 2], [66, 52, 1], [67, 55, 3], [67, 49, 9]]), q = pageDe(v, { chiffres: true }), c = q.camera.echelle;
  assert.deepEqual(q.N.mots.map(t => t.replace(/\u00a0/g, ' ')).sort(), ['< 18 s', '< 6 s']); assert.equal(q.signes.pose.length, 2);
  for (const o of q.signes.pose) for (let y = 48; y <= 57; y++) for (const x of [66, 67]) { const p = versEcran(q.camera, x + 0.5, y + 0.5); assert.ok(Math.hypot(Math.max(0, Math.abs(o.x - p.x) - o.l / 2), Math.max(0, Math.abs(o.y - p.y) - o.h / 2)) >= 1.39 * c, `${o.chiffre} sur ${x}, ${y}`); }
  assert.deepEqual(pageDe(lire([[66, 52, 4]]), { chiffres: true }).N.mots, [], 'au-delà de 18 s, rien ne presse');
});
test('206 f : l\'écusson tient en place quand la première cellule change, et ne bouge qu\'après une seconde entière de meilleure place', () => {
  const signes = creerSignes({ chiffres: true }), a = tic => lire([[66, 50, 1], [66, 54, 3]], { tic }), b = tic => lire([[66, 50, 3], [66, 54, 1]], { tic });
  const place = () => { const [o] = signes.pose; return [Math.round(o.x), Math.round(o.y)]; };
  pageDe(a(300), { signes }); const P = place(); for (let t = 301; t < 330; t++) { pageDe(t % 2 ? a(t) : b(t), { signes }); assert.deepEqual(place(), P, `tic ${t}`); }
  // un combat s'ouvre sous lui : sa place ne vaut plus ; il y reste une seconde, puis il s'en va, et ne revient pas
  const cam = cameraDe(a(300)), x = Math.floor((P[0] - 700) / cam.echelle + cam.cx), y = Math.floor((P[1] - 483) / cam.echelle + cam.cy), dessous = tic => { const moi = [...CORPS, [x, y]], elle = [...AZUR, [x + 1, y, 2]]; return creerLecteur().lire(trameEveil({ corps: moi, etrangers: elle, epingles: [], jetons: { libres: 1 }, tic, j2: { ...codeAzur(moi.length, elle.length), contact: (u, w) => (u === 66 && w === 50 ? 1 : 0) } })); };
  for (let t = 330; t < 340; t++) { pageDe(dessous(t), { signes }); assert.deepEqual(place(), P, `tic ${t} : moins d'une seconde`); }
  pageDe(dessous(340), { signes }); const Q = place(); assert.ok(Math.hypot(Q[0] - P[0], Q[1] - P[1]) > cam.echelle, `${P} puis ${Q}`);
  for (let t = 341; t < 360; t++) { pageDe(t % 2 ? a(t) : dessous(t), { signes }); assert.deepEqual(place(), Q, `tic ${t}`); }
});
