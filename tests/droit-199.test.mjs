// Lot T2b-1c (décision 199 b du cahier du J3, § 0.81) : l'Appel va droit.
// Le septième joueur neuf, Premier contact, graine 41 : « le bras du milieu part vers le bas à droite, presque à 45° de l'épingle, avant de revenir vers elle ». Un pas en
// diagonale approchait de 7 quand un pas droit approche de 5 : la pointe prenait toutes ses diagonales d'abord, puis son élan de naissance lui faisait manquer son tournant.
// - La règle : un Appel a son passage, le plus court passage ouvert (ni mur, ni corps d'une autre que l'organisme a vue) de son corps à l'épingle, tendu comme un fil à la pose. Hors de lui,
//   une case coûte deux fois plus, sauf à quatre cases de l'épingle : arrivé, le bras s'étale et prend le flocon. Une Route a déjà le sien, celui que l'écran montre. La donnée `appelDroit` d'un lieu la pose, pour toutes les souches ; sans elle, la règle d'avant.
// - Le passage reste. Il ne se refait, du corps d'à présent, que si l'épingle bouge, si une autre s'y montre, ou si plus aucune de ses cellules n'est au corps. Une vieille sauvegarde le
//   prend au chargement.
// - L'écran : le trait d'un Appel part du bras qui le sert, et suit son passage là où il s'écarte de la droite ; quand il change de bras, une phrase le dit, une fois.
// Mutations qui doivent faire échouer un essai : tools/sondes/mutations-t2b1c.mjs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isDeepStrictEqual } from 'node:util';
import { creerCorps } from '../src/logique/corps.js';
import { composerCorps } from '../src/logique/coeur.js';
import { arete, avancer, instantane, restaurer, empreinteMonde, soumettre } from '../src/logique/monde.js';
import * as INTENTION from '../src/logique/intention.js';
import { creerDistances, PAS, LOIN } from '../src/logique/distances.js';
import { chargerLieu } from '../src/logique/lieux/charger.js';
import { creerPartie, avancerPartie, creerJumelle, copierDans, avancerJumelle, mondeDe, empreintePartie, soumettreJoueur, prendreTrame, rendreTrame, copierEtat, tailleEtat, instantanePartie, restaurerPartie } from '../src/jeu/partie.js';
import * as F from '../src/logique/trame-format.js';
import { creerLecteur } from '../src/interface/lecteur-trame.js';
import { creerRessenti, placerRessenti, tracerRessenti } from '../src/interface/ressenti.js';
import { essayer, resumer } from '../tools/sondes/droit-199.mjs';
import { lireLieu, petiteScene, poser, oter, coeurEn } from './aides/s1.mjs';
import { trameEveil } from './aides/eveil-trame.mjs';
import { relever, decrireManques } from './aides/lexique.mjs';

/** Hors du passage, une case en coûte tant ; le plus grand écart (cases) d'un trait droit à son passage : écrits ici, l'essai ne les lit pas dans le code. */
const HORS = 2, ECART = 2;
const DROITS = ['eveil', 'detour', 'contact', 'lampe'];
const rect = (x0, y0, x1, y1) => { const t = []; for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) t.push([x, y]); return t; };
/** Les sommets d'un passage : l'état en garde seize nombres, −1 au-delà. */
const passageDe = e => { const f = e.passage.indexOf(-1); return e.passage.slice(0, f < 0 ? e.passage.length : f); };
const net = t => (t ?? '').replaceAll('\u00a0', ' ');

/** Un corps, son cœur sur sa première cellule, sous le service relatif d'un lieu qui donne `appelDroit` (sauf `droit` 0) ; aucune cellule ne pousse d'elle-même : l'essai pose et ôte. */
function scene({ L = 90, H = 50, murs = [], cellules = rect(6, 24, 17, 25), droit = 1, bruitLongueur = 0 } = {}) {
  const s = petiteScene({ L, H, murs, bruitLongueur }), { monde: m, org } = s;
  m.etatJ2.lieu = { ...m.etatJ2.lieu, pousseChoisie: 1, ...(droit ? { appelDroit: droit } : {}) };
  poser(m, org, cellules); coeurEn(m, org, ...cellules[0]); composerCorps(m);
  INTENTION.installerService(m, { service: 'relatif', usure: 300 });
  s.appeler = (x, y, type = INTENTION.TYPE_ETENDUE, o = org) => { INTENTION.appelerEpingle(m, o, x, y, type); return o.etat.intentions[o.etat.intentions.length - 1]; };
  s.seconde = () => { composerCorps(m); m.tic += 10; INTENTION.verifierIntentions(m); };
  s.at = (x, y) => org.attrait[y * L + x];
  s.voir = (cellules, o = org) => { for (const [x, y] of cellules) o.revele[y * L + x] = 1; };
  return s;
}
/** Les cellules de la ligne brisée `S` (x0, y0, x1, y1, …), refaites ici, dans l'ordre. */
function cellulesDe(L, S) {
  const l = [];
  for (let k = 2; k < S.length; k += 2) {
    const dx = S[k] - S[k - 2], dy = S[k + 1] - S[k - 1], n = Math.max(Math.abs(dx), Math.abs(dy), 1);
    for (let q = k === 2 ? 0 : 1; q <= n; q++) l.push(Math.floor(S[k - 1] + dy * q / n + 0.5) * L + Math.floor(S[k - 2] + dx * q / n + 0.5));
  }
  return l;
}
/** La longueur (cases) d'une suite de cellules voisines, et si elle n'entre dans aucune cellule de `ferme`. */
function longueur(m, C, ferme) {
  let l = 0;
  for (let k = 0; k < C.length; k++) {
    assert.ok(!ferme(C[k]), `la cellule ${C[k] % m.L}, ${Math.floor(C[k] / m.L)} est fermée`);
    if (k === 0) continue;
    const dx = Math.abs(C[k] % m.L - C[k - 1] % m.L), dy = Math.abs(Math.floor(C[k] / m.L) - Math.floor(C[k - 1] / m.L));
    assert.ok(Math.max(dx, dy) === 1, 'des cellules voisines'); l += dx + dy === 2 ? 7 : 5;
  }
  return l;
}
/** Le plus court passage ouvert du corps du joueur à (x, y), refait ici. */
function plusCourt(m, org, x, y) {
  const f = new Uint8Array(m.N); for (let i = 0; i < m.N; i++) f[i] = m.mur[i] !== 0 || m.proprio[i] > 1 ? 1 : 0;
  const c = creerDistances(m.L, m.H); c.calculer(f, Int32Array.of(y * m.L + x), 1);
  let d = LOIN; for (let a = 0; a < org.n; a++) if (m.tDelie[org.liste[a]] < 0) d = Math.min(d, c.de[org.liste[a]]);
  return d;
}

test('199 (b) : l\'ouverture du septième joueur neuf (Premier contact, graine 41, deux Appels au tic 10) — le bras du milieu va droit au flocon ; avant, il partait à 45°, 19 de ses 41 cellules loin du passage, le contact à 87 s', () => {
  const [milieu, haut] = essayer('deux', 0, 41);
  assert.ok(milieu.ratio <= 1.15, `le bras sur le passage : ${milieu.ratio} (avant : 1,35)`);
  assert.ok(milieu.loin <= 0.1 * milieu.nees, `cellules à plus de quatre cases : ${milieu.loin} sur ${milieu.nees} (avant : 19 sur 41)`);
  assert.ok(milieu.contact <= 75, `au contact à ${milieu.contact} s (avant : 87,2 s)`);
  assert.ok(haut.ratio <= 1.15 && haut.loin === 0, 'l\'autre bras aussi');
});

test('199-2 et 199-3, en petit : un Appel seul sur les quatre flocons à portée de Premier contact, graines 1 à 3 — le bras au plus 1,4 fois le passage, la moitié à 1,15 au plus, une cellule sur dix au plus à plus de quatre cases', () => {
  const L = []; for (let g = 1; g <= 3; g++) for (let k = 0; k < 4; k++) L.push(...essayer('seul', k, g));
  const r = resumer(L);
  assert.equal(r.ordres, 12); assert.ok(r.contacts >= 10, `${r.contacts} contacts`);
  assert.ok(r.ratio[0] <= 1.15 && r.ratio[1] <= 1.4, `bras sur passage : ${r.ratio}`); assert.ok(r.loin <= 10, `${r.loin} % loin du passage`);
});

test('199 (b) : à la pose, un Appel garde son passage — de sa cellule la plus proche à l\'épingle, tendu, aussi court que le plus court passage ouvert, sans mur ; sans mur entre eux, une ligne droite', () => {
  const s = scene(), e = s.appeler(50, 38);
  assert.deepEqual(passageDe(e), [17, 25, 50, 38]); assert.equal(e.tete, 25 * 90 + 17, 'le bras qui le sert : la cellule d\'où il part');
  const murs = rect(34, 1, 35, 40), t = scene({ murs }), q = t.appeler(50, 25), C = cellulesDe(90, passageDe(q));
  assert.ok(passageDe(q).length >= 6, `il tourne au coin du mur : ${passageDe(q)}`);
  assert.equal(longueur(t.monde, C, i => t.monde.mur[i] !== 0), plusCourt(t.monde, t.org, 50, 25), 'aussi court');
  assert.deepEqual([C[0], C[C.length - 1]], [25 * 90 + 17, 25 * 90 + 50]);
});

test('199 (b) : le passage ne coupe pas le coin d\'un mur, comme le corps — devant un mur, deux diagonales aussi courtes, l\'une au coin fermé : il prend l\'autre', () => {
  for (const v of [-1, 1]) {
    const s = scene({ cellules: [[20, 20]], murs: [[22, 20], [20, 20 + v]] }), m = s.monde, C = cellulesDe(90, passageDe(s.appeler(24, 20)));
    assert.equal(longueur(m, C, i => m.mur[i] !== 0), 7 + 5 + 5 + 7);
    for (let k = 1; k < C.length; k++) { const x = C[k - 1] % 90, u = C[k] % 90; assert.equal(m.mur[C[k - 1] - x + u] + m.mur[C[k] - u + x], 0, `le pas de ${x}, ${Math.floor(C[k - 1] / 90)} à ${u}, ${Math.floor(C[k] / 90)}`); }
    assert.equal(Math.floor(C[1] / 90), 20 - v);
  }
});

test('199 (b) : hors de son passage une case coûte deux fois plus — le long du passage, une note par case ; à trois cases de lui, au moins trois notes de moins ; l\'épingle d\'un autre côté du corps n\'a pas de pointe servie', () => {
  const s = scene(); s.appeler(50, 25);
  assert.equal(s.at(17, 25), 60); assert.equal(s.at(30, 25), 73, 'une note par case');
  // de trois cases à côté : trois diagonales à 2 × 7 et trois cases gagnées, ou trois pas droits à 2 × 5 ; le moins cher
  assert.ok(Math.abs(s.at(30, 25) - s.at(30, 28) - Math.min((3 * 7 * HORS - 3 * PAS) / PAS, 3 * HORS)) < 1e-9, `${s.at(30, 28)}`);
  // (la fenêtre de service du corps, quelques notes, ne sert donc que le bout du bras) l'autre bout du corps, à onze cases de l'origine
  assert.ok(s.at(6, 24) <= 60 - 11);
  const d = scene({ droit: 0 }); d.appeler(50, 25);
  assert.equal(d.at(30, 28), 60 + 13 - 1.2, 'la règle d\'avant : trois cases à côté n\'ôtent qu\'une note et quart');
});

test('199 (b) : arrivé, l\'Appel prend son flocon comme avant — à quatre cases de l\'épingle au plus, une case en vaut une, passage ou non ; à Premier contact, graines 1 à 3, un Appel seul prend le flocon que son bras touche', () => {
  const s = scene(); s.appeler(50, 25);
  assert.deepEqual([[50, 25], [50, 21], [54, 25], [50, 30], [50, 31]].map(([x, y]) => s.at(x, y)), [93, 89, 89, 93 - 4 - HORS, 93 - 4 - 2 * HORS]);
  // (vu : un bras étroit jusqu'au bout touchait le flocon, et ne posait pas ses huit cellules en trois minutes)
  for (let g = 1; g <= 3; g++) { const [r] = essayer('seul', 2, g); assert.ok(r.contact !== null && r.pris !== null, `graine ${g} : touché à ${r.contact} s, pris à ${r.pris} s`); }
});

test('199 (b) : le grain du sol reste dans le passage comme dehors — un bras n\'est pas un trait de règle ; il se mesure en pas nominaux, comme celui de l\'écran', () => {
  const s = scene({ bruitLongueur: 0.15 }), e = s.appeler(50, 25), L = 90, f = s.monde.facteurLongueur;
  assert.deepEqual(passageDe(e), [17, 25, 50, 25]);
  assert.ok(Math.abs(s.at(49, 25) - s.at(48, 25) - f[4 * (25 * L + 48)]) < 1e-9, 'le pas de 48 à 49 vaut son facteur');
  assert.ok(new Set(Array.from({ length: 12 }, (_, k) => (s.at(31 + k, 25) - s.at(30 + k, 25)).toFixed(4))).size > 6);
});

test('199 (b) : une autre se met sur le passage — il se refait dans la seconde autour d\'elle, du bout du bras ; tout fermé, il reste, et rien ne se refait à chaque seconde', () => {
  const s = scene(), m = s.monde, e = s.appeler(50, 25), avant = passageDe(e); s.seconde(); assert.deepEqual(passageDe(e), avant, 'rien ne le bouche : le même');
  const autre = creerCorps(m, { nom: 'autre' }); poser(m, autre, rect(30, 18, 31, 30)); s.voir(rect(20, 10, 60, 40)); s.seconde();
  assert.notDeepEqual(passageDe(e), avant); assert.deepEqual(passageDe(e).slice(0, 2), [17, 25]);
  assert.equal(longueur(m, cellulesDe(90, passageDe(e)), i => m.proprio[i] > 1), plusCourt(m, s.org, 50, 25));
  const autour = passageDe(e); s.seconde(); assert.deepEqual(passageDe(e), autour);
  poser(m, autre, rect(47, 22, 53, 28).filter(([x, y]) => x === 47 || x === 53 || y === 22 || y === 28)); s.seconde();
  const ferme = passageDe(e); s.seconde(); s.seconde(); assert.deepEqual(passageDe(e), ferme, 'enfermée : gardé tel quel'); assert.deepEqual(ferme, [17, 25, 50, 25], 'par les murs seuls : tout droit');
  assert.deepEqual(passageDe(s.appeler(50, 26)), [17, 25, 50, 26], 'à la pose aussi');
});

test('199 (b) : ce que l\'ombre cache, le passage ne le contourne pas — il va droit à travers une rivale qui n\'est pas vue ; il se refait dans la seconde où elle se montre', () => {
  const s = scene(), m = s.monde, autre = creerCorps(m, { nom: 'autre' }); s.voir(rect(0, 0, 89, 49)); s.org.revele.fill(0); poser(m, autre, rect(30, 18, 31, 30));
  const e = s.appeler(50, 25), avant = passageDe(e); assert.deepEqual(avant, [17, 25, 50, 25], 'le détour dirait qu\'une rivale est là'); s.seconde(); s.seconde(); assert.deepEqual(passageDe(e), avant);
  poser(m, s.org, rect(18, 25, 20, 25)); s.org.revele.fill(0); s.seconde(); assert.equal(e.tete, 25 * 90 + 20); assert.deepEqual(passageDe(e), avant, 'le bras avance, elle est toujours dans l\'ombre : il ne se refait pas non plus');
  s.voir([[30, 26]]); s.seconde(); assert.deepEqual(passageDe(e), avant, 'une cellule vue à côté du passage ne le bouche pas');
  s.voir(rect(26, 20, 32, 30)); s.seconde(); assert.notDeepEqual(passageDe(e), avant);
  assert.ok(cellulesDe(90, passageDe(e)).every(i => m.proprio[i] !== autre.id || s.org.revele[i] === 0), 'il contourne ce qui est vu');
});
test('199 (b) : le bras recule — le passage reste tant qu\'une de ses cellules est au corps, et le bras repousse le long de lui ; quand le corps l\'a quitté, il repart du corps d\'à présent', () => {
  for (const [n, refait] of [[11, false], [13, true]]) {
    const s = scene({ cellules: rect(6, 25, 17, 25) }), m = s.monde, e = s.appeler(50, 40), avant = passageDe(e); assert.deepEqual(avant, [17, 25, 50, 40]);
    poser(m, s.org, cellulesDe(90, avant).slice(1, 13).map(i => [i % 90, Math.floor(i / 90)])); s.seconde(); assert.deepEqual(passageDe(e), avant, 'le bras avance');
    const mortes = cellulesDe(90, avant).slice(0, 13).reverse().slice(0, n).map(i => [i % 90, Math.floor(i / 90)]); oter(m, s.org, mortes); s.seconde();
    assert.equal(!isDeepStrictEqual(passageDe(e), avant), refait, `${n} cellules mortes`);
    if (refait) assert.deepEqual(passageDe(e), [16, 25, 50, 40]);
    s.seconde(); s.seconde(); assert.equal(!isDeepStrictEqual(passageDe(e), avant), refait);
  }
  // un morceau coupé du cœur n'est plus au corps (155 f)
  const s = scene({ cellules: rect(6, 25, 17, 25) }), m = s.monde, e = s.appeler(50, 25); poser(m, s.org, rect(18, 25, 24, 25)); s.seconde(); oter(m, s.org, rect(16, 25, 19, 25)); s.seconde();
  assert.deepEqual(passageDe(e), [15, 25, 50, 25]); assert.equal(e.tete, 25 * 90 + 15);
});

test('199 (b) : « et elle le reste » — un autre bras devenu plus proche de l\'épingle ne prend pas l\'Appel ; il le prend s\'il coupe son passage plus loin que lui', () => {
  const s = scene({ cellules: [...rect(6, 10, 7, 40), ...rect(8, 10, 20, 11), ...rect(8, 39, 14, 40)] }), m = s.monde, e = s.appeler(60, 14), haut = e.tete;
  assert.ok(Math.floor(haut / 90) <= 11);
  poser(m, s.org, rect(15, 39, 40, 40)); poser(m, s.org, rect(39, 29, 40, 38)); s.seconde();
  assert.equal(e.tete, haut, 'le bras du bas est à vingt-cinq cases de l\'épingle, celui du haut à quarante');
  assert.equal(s.org.attrait[haut], 60);
  poser(m, s.org, rect(39, 12, 40, 28)); s.seconde();
  assert.equal(e.tete % 90, 40, 'il est sur le passage, et plus loin'); assert.ok(Math.floor(e.tete / 90) <= 14);
});

test('199 (b) : l\'odeur se montre et l\'épingle bouge — son passage se refait du bout du bras ; Tenir un flocon a le sien aussi', () => {
  const s = scene(), e = s.appeler(44, 30); INTENTION.viserFlocon(s.monde, s.org, 0, 25 * 90 + 50);
  assert.deepEqual(passageDe(e), [17, 25, 50, 25]);
  const P = creerPartie(lireLieu('contact'), { graine: 3, journal: [{ tic: 5, commande: { type: 'appeler', org: 1, x: 22, y: 57, ordre: 'tenir' } }] }); avancerPartie(P, 8);
  assert.equal(passageDe(mondeDe(P).organismes[1].etat.intentions[0]).length % 2, 0);
});

test('199 (b) : une Route suit le chemin que l\'écran montre — dans son couloir, une case hors de lui coûte deux fois plus ; avant, un petit bras partait à côté (graine 42)', () => {
  const s = scene(); INTENTION.poserRoute(s.monde, s.org, INTENTION.jugerJalons(s.monde, s.org, [[40, 25], [60, 25]]).jalons);
  assert.equal(s.at(17, 25), 60); assert.equal(s.at(28, 25), 71);
  assert.ok(Math.abs(s.at(28, 25) - s.at(28, 28) - Math.min((3 * 7 * HORS - 3 * PAS) / PAS, 3 * HORS)) < 1e-9);
});

test('199 (b) : la donnée `appelDroit`, 0 ou 1, sous le service relatif — les quatre lieux qui l\'ont ; sans elle, ni passage ni bras ; une rivale suit la même règle', () => {
  for (const l of DROITS) assert.equal(lireLieu(l).appelDroit, 1, l);
  const d = lireLieu('eveil');
  assert.throws(() => chargerLieu({ ...d, appelDroit: 2 }, { graine: 1 }), /appelDroit/); assert.throws(() => chargerLieu({ ...d, service: 'max', usure: undefined, appelDroit: 1 }, { graine: 1 }), /appelDroit|usure/);
  const s = scene({ droit: 0 }), e = s.appeler(50, 25); assert.deepEqual(Object.keys(e), ['n', 'x', 'y', 'type', 't0']);
  const t = scene(), autre = creerCorps(t.monde, { nom: 'autre' }); poser(t.monde, autre, rect(60, 40, 63, 41)); assert.deepEqual(passageDe(t.appeler(50, 25, INTENTION.TYPE_ETENDUE, autre)), [60, 40, 50, 25]);
});

test('199 (b) : le passage et le bras se gardent — instantané repris et jumelle, au bit près, pendant qu\'un bras pousse', () => {
  const partie = () => creerPartie(lireLieu('contact'), { graine: 41, journal: [[10, 45, 61], [10, 33, 37], [300, 68, 38]].map(([tic, x, y]) => ({ tic, commande: { type: 'appeler', org: 1, x, y, typeAppel: 'etendue' } })) });
  const P = partie(), J = creerJumelle(P); avancerPartie(P, 335); copierDans(J, P);
  const N = mondeDe(creerPartie(lireLieu('contact'), { graine: 5 })); restaurer(N, JSON.parse(JSON.stringify(instantane(mondeDe(P)))));
  assert.deepEqual(N.organismes[1].etat.intentions.map(e => passageDe(e)), mondeDe(P).organismes[1].etat.intentions.map(e => passageDe(e))); assert.ok(N.organismes[1].etat.intentions.every(e => passageDe(e).length >= 4));
  const tampon = new ArrayBuffer(tailleEtat(P)); copierEtat(P, tampon); const R = restaurerPartie(lireLieu('contact'), tampon); avancerPartie(P, 200); avancerJumelle(J, 200); for (let k = 0; k < 200; k++) avancer(N); avancerPartie(R, 200);
  assert.equal(empreinteMonde(J.monde), empreinteMonde(mondeDe(P))); assert.equal(empreinteMonde(N), empreinteMonde(mondeDe(P))); assert.equal(empreintePartie(R), empreintePartie(P));
});

test('199 (b) : une sauvegarde d\'avant la règle — au chargement, le lieu la prend et chaque Appel posé a son passage, du corps de cet instant ; une d\'aujourd\'hui ne change pas', () => {
  const vieux = { ...lireLieu('contact') }; delete vieux.appelDroit;
  const journal = [{ tic: 10, commande: { type: 'appeler', org: 1, x: 45, y: 61, typeAppel: 'etendue' } }], P = creerPartie(vieux, { graine: 41, journal }); avancerPartie(P, 300);
  const e = mondeDe(P).organismes[1].etat.intentions[0]; assert.equal(e.passage, undefined);
  const Q = restaurerPartie(lireLieu('contact'), JSON.parse(JSON.stringify(instantanePartie(P)))), m = mondeDe(Q), f = m.organismes[1].etat.intentions[0];
  assert.equal(m.etatJ2.lieu.appelDroit, 1); assert.equal(f.n, e.n); assert.deepEqual(passageDe(f).slice(-2), [f.x, f.y]); assert.deepEqual(passageDe(f).slice(0, 2), [f.tete % 114, Math.floor(f.tete / 114)]);
  // le record de l'Appel repart du même bout, mesuré le long de son passage : celui d'avant, plus court, dirait dix secondes sans progrès à un bras qui avance
  const avant = mondeDe(P).organismes[1].meilleureDist[0], apres = m.organismes[1].meilleureDist[0], C = cellulesDe(114, passageDe(f)); let long = 0;
  for (let k = 1; k < C.length; k++) { const d = m.voisin.findIndex(v => v === C[k] - C[k - 1]); long += (Math.abs(C[k] - C[k - 1]) === 1 || Math.abs(C[k] - C[k - 1]) === 114 ? PAS : 7) * m.facteurLongueur[arete(m, C[k - 1], d)]; }
  assert.ok(apres > avant && Math.abs(apres - long) < 1e-9, `${avant} puis ${apres}, le passage ${long}`);
  assert.equal(m.proprio[f.tete], 1); avancerPartie(Q, 60); assert.ok(passageDe(m.organismes[1].etat.intentions[0]).length >= 4);
  const N = creerPartie(lireLieu('contact'), { graine: 41, journal }); avancerPartie(N, 300); assert.equal(empreintePartie(restaurerPartie(lireLieu('contact'), instantanePartie(N))), empreintePartie(N));
});

test('199 (b) : la trame porte le bras qui sert chaque Appel et son passage (champ 59), et l\'écran en fait partir son trait ; rien pour une épingle sans passage', () => {
  const P = creerPartie(lireLieu('contact'), { graine: 41 }); avancerPartie(P, 10); soumettreJoueur(P, { type: 'appeler', x: 45, y: 61, typeAppel: 'etendue' }); avancerPartie(P, 200);
  const T = prendreTrame(P), v = creerLecteur().lire(T.buffer), e = mondeDe(P).organismes[1].etat.intentions[0], r = creerRessenti(), l = [e.tete % 114, Math.floor(e.tete / 114), ...passageDe(e)]; r.trame(v);
  assert.deepEqual([...v.passages], [...l, ...Array(F.PS_LARGEUR * F.PS_LIGNES - l.length).fill(-1)]);
  const t = r.modele.services[0]; assert.deepEqual([t.x0, t.y0], l.slice(0, 2)); assert.equal(t.detour, null, 'une ligne droite');
  rendreTrame(P, T.buffer);
});

/** L'épingle 4 en (x, y), servie par le bras au bout `tete`, son passage `S` : le trait que l'écran pose, et la phrase. */
const ordreServi = () => { const l = Array(F.OR_LARGEUR).fill(0); for (let c = F.OR_X1; c < F.OR_SEUIL; c++) l[c] = -1; l[F.OR_ORDRE] = 2; l[F.OR_SERVIE] = 3; l[F.OR_RESTE] = 300; return l; };
test('199 (b) : l\'écran montre ce que le bras fera — son trait suit le passage dès que celui-ci s\'écarte de la droite de plus de deux cases ; en deçà, il est droit', () => {
  const corps = rect(50, 50, 60, 54), trait = (tete, S) => {
    const r = creerRessenti(); r.trame(creerLecteur().lire(trameEveil({ corps, tic: 300, epingles: [{ numero: 4, x: S[S.length - 2], y: S[S.length - 1], t0: 100 }], s1: { ordres: [ordreServi()], passages: [[...tete, ...S]] } })));
    const o = r.modele.services[0], p = placerRessenti(r.modele, { echelle: 10, largeurEcran: 2000, hauteurEcran: 2000 }, (x, y, q) => { q.x = 10 * x; q.y = 10 * y; return q; }, { mesurer: () => 50 }).traits[0];
    assert.deepEqual([o.x0, o.y0], tete); assert.deepEqual(p.detour, o.detour === null ? null : o.detour.map(v => 10 * v)); return o.detour;
  };
  assert.equal(trait([60, 52], [60, 52, 80, 52]), null);
  assert.equal(trait([60, 52], [60, 52, 70, 52 + ECART, 80, 52]), null, 'deux cases');
  assert.deepEqual(trait([60, 52], [60, 52, 70, 52 + ECART + 1, 80, 52]), [70, 55], 'trois');
  assert.deepEqual(trait([60, 53], [55, 40, 58, 46, 60, 52, 66, 64, 72, 66, 80, 52]), [66, 64, 72, 66], 'les coins déjà passés n\'y sont plus');
  // il se trace par ses coins, sans rien changer aux autres traits
  const lignes = [], ctx = new Proxy({}, { get: (_, k) => (k === 'moveTo' || k === 'lineTo' ? (x, y) => lignes.push([k, x, y]) : () => {}), set: () => true }), t = { x0: 0, y0: 0, x1: 100, y1: 0, etat: 'plein', use: false, dabord: false };
  const vide = { croix: [], ondes: [], usees: [], trous: [], sauts: [], glyphes: [], restes: [], etiquettes: [] };
  tracerRessenti(ctx, { ...vide, traits: [{ ...t, detour: [40, 30, 60, 30] }] }); assert.deepEqual(lignes.slice(0, 4), [['moveTo', 0, 0], ['lineTo', 40, 30], ['lineTo', 60, 30], ['lineTo', 100, 0]]);
  lignes.length = 0; tracerRessenti(ctx, { ...vide, traits: [{ ...t, detour: null }] }); assert.deepEqual(lignes.slice(0, 2), [['moveTo', 0, 0], ['lineTo', 100, 0]]);
});


test('199 (b), M2 : l\'Appel repart d\'un autre bras — une phrase le dit, une fois ; rien quand son bras avance ou recule', () => {
  const corps = [...rect(50, 50, 54, 54), ...rect(55, 52, 64, 52), ...rect(52, 55, 52, 70)], PHRASE = 'Ton Appel repart de ce bras : il est plus près.', S = [54, 52, 80, 52];
  const suite = (tetes, corpsDe = () => corps) => {
    const r = creerRessenti(), lecteur = creerLecteur(), dits = []; let tic = 300;
    for (const [k, tete] of tetes.entries()) { tic += 10; r.trame(lecteur.lire(trameEveil({ corps: corpsDe(k), tic, epingles: [{ numero: 4, x: 80, y: 52, t0: 100 }], s1: { ordres: [ordreServi()], passages: [[...tete, ...S]] } }))); dits.push(...r.annonces().map(a => net(a.texte)).filter(t => /repart/.test(t))); }
    return dits;
  };
  assert.deepEqual(suite([[62, 52], [64, 52], [52, 70], [52, 70]]), [PHRASE], 'un autre bras, plus près le long du passage');
  assert.deepEqual(suite([[62, 52], [64, 52], [58, 52]]), [], 'le même bras');
  assert.deepEqual(suite([[64, 52], [52, 70], [64, 52], [52, 70]]), [PHRASE], 'une fois');
  assert.deepEqual(suite([[64, 52], [52, 70]], k => (k === 0 ? corps : corps.filter(([x]) => x < 55))), [PHRASE], 'l\'ancien bras est mort : l\'Appel repart d\'un autre, le plus près de ceux qui restent');
  assert.deepEqual(suite([[64, 52], [54, 52]], k => (k === 0 ? corps : corps.filter(([x]) => x < 55))), [], 'mort jusqu\'au corps, il repousse le long du même passage');
  const manques = relever(PHRASE); assert.deepEqual(manques, [], decrireManques(PHRASE, manques));
});
