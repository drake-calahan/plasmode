// Décision 224 (d) du J3 (cahier, § 0.106), lot T2b-10 : la coupe d'Azur ne change pas, mais son trait se dessine. L'annonce montre sur ton corps la ligne qu'elle va couper, pleine
// comme la tienne et à sa couleur, là où tu vois. Champ 60 de la trame, `traitsAnnonces` : écrit par la règle, raccourci à ce que tu vois par la même lecture que ta Lame (morceauAPortee).
// Mutations qui doivent faire échouer un essai : tools/sondes/mutations-t2b10.mjs, A1 à A18.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as F from '../src/interface/lecteur-trame.js';
import { mourir } from '../src/logique/corps.js';
import { COULEURS_LAME, tracerTraitLame, tracerTraitsAnnonces } from '../src/interface/trace-lame.js';
import { creerEcranJ2 } from '../src/interface/ecran-j2.js';
import { versEcran } from '../src/interface/camera.js';
import { scene, pas, jusque, lire, ix, T0 } from './aides/coupe-215.mjs';
import { AZUR, CORPS, cameraDe, pageDe, toileQuiNote, lire as lireVue } from './aides/signes-206.mjs';
import { segment } from './aides/eveil-trame.mjs';
import { codeAzur } from './aides/gestes-s1.mjs';
import { creerDocument, role } from './aides/dom.mjs';
import { creerHud } from '../src/interface/hud.js';
import { poserMotTrait, poserRuban } from '../src/interface/trace-ordres.js';
import { creerLentilles } from '../src/interface/lentilles.js';

const ANNONCE = 60, PORTEUSE = ix(22, 25), VIDE = [-1, -1, -1, -1, -1, -1];
const annoncee = o => { const s = scene(o); pas(s); return s; };
const lignes = v => Array.from({ length: F.TC_LIGNES }, (_, r) => Array.from(v.traitsAnnonces.subarray(F.TC_LARGEUR * r, F.TC_LARGEUR * (r + 1))));

test('224 (d) : la trame porte le trait de la coupe annoncée, d\'un bout à l\'autre, à la ligne de sa rivale ; sans annonce, rien ; faite ou parée, il n\'y est plus', () => {
  assert.deepEqual(lignes(lire(scene().monde)), [VIDE, VIDE, VIDE, VIDE]);
  const s = annoncee(); assert.deepEqual(lignes(lire(s.monde)), [[2, T0 + ANNONCE, 27, 24, 23, 24], VIDE, VIDE, VIDE]);
  // aussi là où elle ne se pare pas : le trait dit où elle coupe, pas qui la porte
  assert.deepEqual(lignes(lire(annoncee({ conduite: 0 }).monde))[0], [2, T0 + ANNONCE, 27, 24, 23, 24]);
  const faite = jusque(annoncee(), T0 + ANNONCE + 1); assert.ok(faite.dits.some(e => e.type === 'coupe')); assert.deepEqual(lignes(lire(faite.monde))[0], VIDE);
  const paree = jusque(annoncee(), 40); mourir(paree.monde, paree.azur, PORTEUSE); pas(paree); assert.deepEqual(lignes(lire(paree.monde))[0], VIDE);
});

test('224 (d) et 217-2 : il s\'arrête où s\'arrête ce que tu vois, et rien de caché ne le change', () => {
  const s = annoncee(), J = s.joueur.revele, cache = (...x) => { J.fill(1); for (const u of x) J[ix(u, 24)] = 0; return lignes(lire(s.monde))[0]; };
  assert.deepEqual(cache(23), [2, T0 + ANNONCE, 27, 24, 24, 24]); assert.deepEqual(cache(27, 26), [2, T0 + ANNONCE, 25, 24, 23, 24]);
  assert.deepEqual(cache(25), [2, T0 + ANNONCE, 27, 24, 26, 24], 'son premier morceau en vue');
  assert.deepEqual(cache(23, 24, 25, 26, 27), VIDE, 'rien en vue : rien');
  // l'annonce cachée (sa porteuse et son bout) : la trame ne dit pas qu'elle coupe, son trait non plus
  J.fill(1); J[PORTEUSE] = 0; J[ix(27, 24)] = 0; const v = lire(s.monde); assert.ok(!Array.from({ length: F.IA_LIGNES }, (_, r) => v.intentionsAutres[r * F.IA_LARGEUR + F.IA_GENRE]).includes(F.GENRES_INTENTION.coupeEtrangere)); assert.deepEqual(lignes(v)[0], VIDE);
  // deux coupes qui ne diffèrent que par un bout caché : la même trame
  J.fill(1); J[ix(23, 24)] = 0; const a = lignes(lire(s.monde)); s.azur.etatJ2.telegraphes.find(t => t.genre !== 0).x1 = 22; J[ix(22, 24)] = 0; assert.deepEqual(lignes(lire(s.monde)), a);
});

test('224 (d) : la Morsure annoncée, ou la coupe d\'une autre, n\'ont pas de trait', () => {
  const s = annoncee(), t = s.azur.etatJ2.telegraphes.find(l => l.genre !== 0);
  t.cible = 2; assert.deepEqual(lignes(lire(s.monde))[0], VIDE, 'une coupe qui ne te vise pas'); t.cible = 1;
  t.genre = F.GENRES_INTENTION.morsure; assert.deepEqual(lignes(lire(s.monde))[0], VIDE);
});

// (refondu le jour même, vu sur la vraie page à 823 px : ton trait tenu sous le doigt et le sien, sur le même bras, étaient deux traits pareils, saumon et pleins ; en croix, rien ne disait lequel était
// le tien. Forme d'avant : « dessiné dans l'écriture du tien, plein, à la même couleur »)
test('224 (d) : plein, comme tout ce qui coupera, mais à elle : deux rails de sa couleur sur un fond noir, sur la case de chaque bout ; le tien est un seul trait, d\'une autre couleur ; sans annonce, rien ne se trace', () => {
  const camera = cameraDe({ W: 90, H: 50 }, 823, 707), tracer = (L, e = 1) => { const { c, N } = toileQuiNote(); tracerTraitsAnnonces(c, camera, { traitsAnnonces: Float32Array.from([...L, ...Array(4 - L.length).fill(VIDE)].flat()) }, e); return N; };
  assert.equal(tracer([]).traits?.length ?? 0, 0);
  for (const [x0, y0, x1, y1] of [[27, 24, 23, 24], [27, 24, 25, 28], [27, 24, 27, 28]]) for (const e of [1, 1.6]) {
    const a = versEcran(camera, x0 + 0.5, y0 + 0.5), b = versEcran(camera, x1 + 0.5, y1 + 0.5), N = tracer([[2, 72, x0, y0, x1, y1]], e), un = c => N.traits.filter(t => t.couleur === c).flatMap(t => t.chemins.map(points => ({ points, largeur: t.epais }))), rails = un(COULEURS_LAME.sienne), fond = un(COULEURS_LAME.noir);
    assert.equal(rails.length, 2, 'deux rails'); assert.equal(fond.length, 1); assert.ok(N.traits.every(t => t.tirets.length === 0 && t.couleur !== COULEURS_LAME.trait && t.couleur !== COULEURS_LAME.pale)); assert.equal(N.traits[0].couleur, COULEURS_LAME.noir, 'le fond dessous');
    const bouts = t => [t.points[0], t.points.at(-1)], l = Math.hypot(b.x - a.x, b.y - a.y), ecart = p => ((p[0] - a.x) * (b.y - a.y) - (p[1] - a.y) * (b.x - a.x)) / l;
    assert.ok(Math.hypot(bouts(fond[0])[0][0] - a.x, bouts(fond[0])[0][1] - a.y) < 1e-3 && Math.hypot(bouts(fond[0])[1][0] - b.x, bouts(fond[0])[1][1] - b.y) < 1e-3, 'de la case d\'un bout à celle de l\'autre');
    const c = rails.map(t => bouts(t).map(ecart)); for (const [u, v] of c) assert.ok(Math.abs(u - v) < 1e-3, 'droits, dans le sens du trait'); assert.ok(Math.abs(c[0][0] + c[1][0]) < 1e-3 && Math.abs(c[0][0]) > rails[0].largeur / 2 + 0.7 * e, `du noir entre les deux : ${JSON.stringify(c)}`);
    assert.ok(fond[0].largeur > 2 * Math.abs(c[0][0]) + rails[0].largeur, 'du noir autour');
  }
  const { c, N } = toileQuiNote(); tracerTraitLame(c, { x0: 10, y0: 10, x1: 60, y1: 10, de: 0, a: 1, valide: true }, 1); assert.equal(N.traits.filter(t => t.couleur === COULEURS_LAME.trait).length, 1); assert.ok(N.traits.every(t => t.couleur !== COULEURS_LAME.sienne));
});

test('224 (d) : l\'écran le dessine à chaque annonce, la Lame armée ou non, et trame.md dit le champ', () => {
  const document = creerDocument(), controle = { bouton: () => true, etat: () => ({}) }, d = { j2: true, u1: true }, hud = creerHud({ document, racine: document.body, controle }), ecran = creerEcranJ2({ document, hud: hud.racine, controle });
  hud.disposer(1400, 966, d); ecran.disposer(1400, 966, d);
  const vif = (traits, lame) => {
    const v = lireVue([], { s1: { traitsAnnonces: traits } }), J2 = role(hud.racine, 'couches-j2').getContext('2d'); J2.appels.length = 0;
    ecran.image({ boutons: { pouls: false, lame: false, lameArmee: false }, menace: null, feuille: null, pouls: null, fantome: null, pioche: null }, v, cameraDe(v), { lentille: 0, lame, fantome: null }, {});
    return J2.appels.filter(a => a[0] === '=strokeStyle' && a[1] === COULEURS_LAME.sienne).length;
  };
  for (const lame of [false, true]) assert.deepEqual([vif([], lame), vif([[2, 360, 60, 50, 56, 50]], lame)], [0, 1]);
  const md = readFileSync(new URL('../docs/v2/trame.md', import.meta.url), 'utf8'); for (const mot of ['`traitsAnnonces`', '| 61 |', '80·N + 20 324 octets']) assert.ok(md.includes(mot), mot);
});

// les ciseaux d'une coupe annoncée en (67, 52), au contact, et la page qui les pose ; `loin` : d'un point à un segment
const PORTEE = [67, 52], ELLE = [...AZUR, ...segment(68, 52, 80, 52).map(([x, y]) => [x, y, 2])], pose = (trait, l, h, cadre = null, boites = [], mots = []) => {
  const v = lireVue([], { etrangers: ELLE, s1: trait === null ? {} : { traitsAnnonces: [trait] }, j2: { ...codeAzur(CORPS.length, ELLE.length), contact: () => 0, intentionsAutres: [[2, F.GENRES_INTENTION.coupeEtrangere, ...PORTEE, -F.JOUEUR, 360]] } });
  const q = pageDe(v, { l, h, cadre, boites, mots }), s = q.signes.pose.find(o => o.genre === 'coupeAzur'); assert.ok(s, 'les ciseaux sont là'); return { q, s, e: q.d.e > 1 ? q.d.e : 1 };
};
const loin = (px, py, a, b) => { const dx = b.x - a.x, dy = b.y - a.y, t = Math.max(0, Math.min(1, ((px - a.x) * dx + (py - a.y) * dy) / (dx * dx + dy * dy))); return Math.hypot(px - a.x - t * dx, py - a.y - t * dy); };
// (vu sur la vraie page à 823 et à 390 px : la tige des ciseaux passait sur le trait, et le cachait à moitié)
test('224 (d) : la tige des ciseaux laisse voir le trait : une autre place, quand il y en a une ; sans trait, la place d\'avant', () => {
  // du plus près de la cellule au plus loin : ce qui touche encore les ciseaux ne compte pas
  const cache = ({ q, s, e }, [, , x0, y0, x1, y1], pres = 7.5) => {
    const a = versEcran(q.camera, x0 + 0.5, y0 + 0.5), b = versEcran(q.camera, x1 + 0.5, y1 + 0.5), pied = { x: s.ax, y: s.ay }, tete = { x: s.x + (s.dx >= 0 ? -1 : 1) * (s.l / 2 - s.large), y: s.y }; let n = 0;
    for (let k = 0; k <= 20; k++) { const x = a.x + (b.x - a.x) * k / 20, y = a.y + (b.y - a.y) * k / 20; if (Math.hypot(x - pied.x, y - pied.y) > 11 * e && (loin(x, y, pied, tete) < pres * e || (Math.abs(x - s.x) < s.l / 2 && Math.abs(y - s.y) < s.h / 2))) n++; }
    return n;
  };
  let changees = 0;
  // aux trois tailles, puis la vue de près : le trait est plus long que la tige
  for (const [l, h, cadre] of [[1400, 966], [823, 707], [390, 844], [823, 707, { cx: 66, cy: 52, rayon: 16 }]]) {
    const avant = pose(null, l, h, cadre).s;
    for (const [dx, dy] of [[0, -1], [0, 1], [-1, 0], [-1, -1], [-1, 1], [-1, 2], [-1, -2], [3, -1], [3, -2], [3, 1]]) {
      const n = Math.hypot(dx, dy), trait = [2, 360, 66 + dx / n, 52 + dy / n, 66 + 5 * dx / n, 52 + 5 * dy / n], o = pose(trait, l, h, cadre);
      assert.equal(cache(o, trait), 0, `${l} px, trait vers ${dx}, ${dy}`); const la = { ...o, s: { ...avant } }; if (cache(la, trait) > 0) changees++; else if (cache(la, trait, 12) === 0) assert.deepEqual([o.s.dx, o.s.dy], [avant.dx, avant.dy], 'elle ne le cachait pas : elle reste');
    }
  }
  assert.ok(changees >= 3, `${changees} places changées`);
  // une seule place, à son aplomb, sur le trait : ils s'y montrent quand même ; l'alerte passe avant le trait
  const l = 1400, h = 966, { s } = pose(null, l, h), x = s.ax, y = s.ay, B = (a, b, c, d) => ({ x: a, y: b, l: c - a, h: d - b }), bas = [2, 360, 67, 53, 67, 57];
  const serre = pose(bas, l, h, null, [B(0, 0, l, y + 6), B(0, 0, x - s.large - 6, h), B(x - s.large + s.l + 8, 0, l, h)]); assert.ok(cache(serre, bas) > 0); assert.ok(serre.s.y > y);
});

// (décision 227, vu sur trois images : la tige passait sur le mot « Coupe » du trait que tu traces) un mot ne se fait jamais barrer par un signe
const touche = (a, b) => Math.abs(a.x - b.x) < (a.l + b.l) / 2 && Math.abs(a.y - b.y) < (a.h + b.h) / 2;
const tige = ({ s }) => [{ x: s.ax, y: s.ay }, { x: s.x + (s.dx >= 0 ? -1 : 1) * (s.l / 2 - s.large), y: s.y }];
const passe = ([a, b], m) => { for (let k = 0; k <= 60; k++) if (touche({ x: a.x + (b.x - a.x) * k / 60, y: a.y + (b.y - a.y) * k / 60, l: 2, h: 2 }, m)) return true; return false; };
const barre = (o, m) => passe(tige(o), m) || touche(o.s, m);
test('227 : le mot du trait que tu traces se met où ni les ciseaux, ni leur tige, ni le trait d\'Azur ne passent, aux trois tailles, le doigt n\'importe où autour', () => {
  let changes = 0, n = 0;
  for (const [l, h] of [[1400, 966], [823, 707], [390, 844]]) {
    const o = pose([2, 360, 66, 52, 63, 55], l, h), sien = [versEcran(o.q.camera, 66.5, 52.5), versEcran(o.q.camera, 63.5, 55.5)], prises = o.q.signes.prises([]); assert.ok(prises.length > 3);
    for (let a = 0; a < 16; a++) for (const r of [10, 30, 60]) {
      const x1 = o.s.ax + r * Math.cos(a * Math.PI / 8), y1 = o.s.ay + r * Math.sin(a * Math.PI / 8), ruban = { x0: x1 - 40, y0: y1, x1, y1 }, mot = () => ({ x: 0, y: 0, l: 48, h: 20 });
      const m = poserRuban(mot(), ruban, 28, l, h, prises), avant = poserRuban(mot(), ruban, 28, l, h, []); n++;
      assert.ok(!barre(o, m) && !passe(sien, m), `${l} px, le doigt à ${r} px, ${a}`); assert.ok(Math.hypot(m.x - x1, m.y - y1) < 110, 'près du doigt'); if (barre(o, avant)) changes++; else if (!prises.some(p => touche({ x: p.x + p.l / 2, y: p.y + p.h / 2, l: p.l, h: p.h }, avant))) assert.deepEqual(m, avant, 'rien ne le barrait : il reste');
    }
  }
  assert.ok(changes > n / 10, `${changes} sur ${n}`);
  // la page donne ces places au mot, à chaque image d'un trait tenu ; la toile s'en sert (`eviterRuban`), et le reste de la carte n'en bouge pas
  assert.match(readFileSync(new URL('../src/jeu/principal.js', import.meta.url), 'utf8'), /if \(ecrit\) \{ for \(const p of entreeLentilles\.eviterRessenti\) entreeLentilles\.eviterRuban\.push\(p\); if \(signesMontres\) signes\.prises\(entreeLentilles\.eviterRuban\); \}/);
  const ecrit = (eviterRuban) => {
    const v = lireVue([], {}), camera = cameraDe(v, 823, 707), mots = [], ctx = new Proxy({}, { get: (_, k) => (k === 'measureText' ? q => ({ width: 7 * q.length }) : (...q) => { if (k === 'fillText') mots.push(q); return { addColorStop() {} }; }), set: () => true });
    creerLentilles({ toile: { getContext: () => ctx, width: 0, height: 0 }, densite: () => 1 }).dessiner(v, { lentille: 0, ruban: { x0: 300, y0: 340, x: 400, y: 340, genre: 'lame', valide: true, de: 0, a: 1 } }, camera, { largeur: 823, hauteur: 707, u1: true, eviter: [], eviterRessenti: [], eviterRuban });
    const m = mots.find(q => q[0] === 'Coupe'); return [m[1], m[2]];
  };
  assert.deepEqual(ecrit([]), [400, 312]); assert.notDeepEqual(ecrit([{ x: 390, y: 200, l: 8, h: 120 }]), [400, 312]);
});
// (lot T2b-17, vu sur la vraie page à 1 400 et 823 px : la phrase « Coupe ici : son cœur ne mangera plus » entourait de ses quatre coins ce qu'elle désigne, et ils barraient le mot « Coupe ici »)
test('227 : les quatre coins de ce que la phrase du bas désigne sont tenus : « Coupe ici » s\'écrit à côté ; la phrase partie, ils ne tiennent plus rien', () => {
  for (const [l, h] of [[1400, 966], [823, 707], [390, 844]]) {
    const o = pose(null, l, h), { c } = toileQuiNote(), centre = [l / 2, h / 2], vise = { x: centre[0], y: centre[1] }, S = o.q.signes, nu = S.prises([]).length;
    const trait = { x0: vise.x - 30, y0: vise.y + 6, x1: vise.x + 30, y1: vise.y - 6 }, mot = () => ({ x: 0, y: 0, l: 72, h: 18 }), cadre = { ...vise, l: 30, h: 30 };
    const avant = mot(); poserMotTrait(avant, trait, l, h, S.prises([])); assert.ok(touche(avant, cadre), 'sans eux, contre son trait');
    S.tracer(c, { vise, signe: -1, partante: false }); const prises = S.prises([]); assert.equal(prises.length, nu + 1);
    const m = mot(); assert.ok(poserMotTrait(m, trait, l, h, prises) >= 0); assert.ok(!touche(m, cadre), `${l} px`);
    S.tracer(c, { vise, signe: -1, partante: true }); assert.equal(S.prises([]).length, nu); S.tracer(c, { vise, signe: -1, partante: false }); S.tracer(c, null); assert.equal(S.prises([]).length, nu);
  }
});
test('227 : la tige des ciseaux ne barre pas un mot de la carte, quand une autre place existe', () => {
  let changes = 0;
  for (const [l, h] of [[1400, 966], [823, 707], [390, 844]]) {
    const avant = pose(null, l, h), [a, b] = tige(avant);
    for (const part of [0.35, 0.5, 0.65]) { const m = { x: a.x + (b.x - a.x) * part, y: a.y + (b.y - a.y) * part, l: 44, h: 12 }; assert.ok(barre(avant, m)); const o = pose(null, l, h, null, [], [m]); assert.ok(!barre(o, m), `${l} px, ${part}`); changes++; }
  }
  assert.equal(changes, 9);
});

// (décision 235, vu sur la vraie page à 1 400 px : « Coupe » s'écrivait à trente pixels de son trait, entre un flocon et des ciseaux) barré là où il va d'abord, au-dessus du doigt, le mot de la Lame
// se met contre son trait ; celui des autres gestes garde les places de 211
test('235 : le mot du trait que tu traces reste contre son trait, à moins de 20 px, hors du doigt et hors des signes, aux trois tailles', () => {
  const loin = (m, { x0, y0, x1, y1 }) => { let d = Infinity; for (let k = 0; k <= 200; k++) { const x = x0 + (x1 - x0) * k / 200, y = y0 + (y1 - y0) * k / 200; d = Math.min(d, Math.hypot(Math.max(0, Math.abs(x - m.x) - m.l / 2), Math.max(0, Math.abs(y - m.y) - m.h / 2))); } return d; };
  const cache = (m, x, y) => Math.hypot(Math.max(0, Math.abs(x - m.x) - m.l / 2), Math.max(0, Math.abs(y - m.y) - m.h / 2)) < 22; let bouges = 0, plusPres = 0, loins = 0, n = 0;
  for (const [l, h] of [[1400, 966], [823, 707], [390, 844]]) {
    const o = pose([2, 360, 66, 52, 63, 55], l, h), prises = o.q.signes.prises([]), milieu = versEcran(o.q.camera, 65, 54);
    for (let a = 0; a < 16; a++) for (const long of [46, 90, 140]) {
      const u = Math.cos(a * Math.PI / 8), w = Math.sin(a * Math.PI / 8), ruban = { genre: 'lame', x0: milieu.x - u * long / 2, y0: milieu.y - w * long / 2, x1: milieu.x + u * long / 2, y1: milieu.y + w * long / 2 }, mot = () => ({ x: 0, y: 0, l: 48, h: 20 });
      const m = poserRuban(mot(), ruban, 28, l, h, prises), libre = poserRuban(mot(), ruban, 28, l, h, []), avant = poserRuban(mot(), { ...ruban, genre: 'appel' }, 28, l, h, prises), ou = `${l} px, ${long} px, ${a}`; n++;
      assert.deepEqual([libre.x, libre.y], [ruban.x1, ruban.y1 - 28], `${ou} : rien ne le barre, il est au-dessus du doigt`); assert.ok(!barre(o, m), ou); const bouge = m.x !== libre.x || m.y !== libre.y; if (bouge) assert.ok(!cache(m, ruban.x1, ruban.y1), `${ou} : sous le doigt`);
      if (l > 390) assert.ok(loin(m, ruban) < 20, `${ou} : à ${loin(m, ruban).toFixed(0)} px de son trait`); else if (loin(m, ruban) >= 20) loins++;
      if (bouge) { bouges++; if (loin(m, ruban) < loin(avant, ruban) - 1) plusPres++; }
    }
  }
  assert.ok(bouges > n / 10 && plusPres > bouges / 2, `${n} traits, ${bouges} mots déplacés, ${plusPres} plus près qu'avant`); assert.ok(loins <= 5, `${loins} sur 48 restent loin au portrait, faute de place`);
});
