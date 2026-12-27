// Décision 224 (d) du J3 (cahier, § 0.106), lot T2b-10 : la coupe d'Azur ne change pas, mais son trait se dessine. L'annonce montre sur ton corps la ligne qu'elle va couper, pleine
// comme la tienne et à sa couleur, là où tu vois. Champ 60 de la trame, `traitsAnnonces` : écrit par la règle, raccourci à ce que tu vois par la même lecture que ta Lame (morceauAPortee).
// Mutations qui doivent faire échouer un essai : tools/sondes/mutations-t2b10.mjs, A1 à A11.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as F from '../src/interface/lecteur-trame.js';
import { mourir } from '../src/logique/corps.js';
import { COULEURS_LAME, tracerTraitLame, tracerTraitsAnnonces } from '../src/interface/trace-lame.js';
import { creerEcranJ2 } from '../src/interface/ecran-j2.js';
import { versEcran } from '../src/interface/camera.js';
import { scene, pas, jusque, lire, ix, T0 } from './aides/coupe-215.mjs';
import { cameraDe, toileQuiNote, lire as lireVue } from './aides/signes-206.mjs';
import { creerDocument, role } from './aides/dom.mjs';
import { creerHud } from '../src/interface/hud.js';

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
  const md = readFileSync(new URL('../docs/v2/trame.md', import.meta.url), 'utf8'); for (const mot of ['`traitsAnnonces`', '| 60 |', '80·N + 19 608 octets']) assert.ok(md.includes(mot), mot);
});
