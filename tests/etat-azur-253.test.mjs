// Décision 253 (d) du J3 (cahier, § 0.135) : l'Objectif de Premier contact dit l'état d'Azur, jamais un sucre ni un geste. « Son cœur mange sur 2 flocons. », « Il ne lui reste qu'un flocon. »,
// et « Elle a de quoi manger jusqu'à 0:00. », qui reste écrit jusqu'à ce qu'elle perde un flocon. Le geste dit (« va presser son cœur ») faisait gagner 83 fois sur 100 qui ne sait qu'attaquer ; l'état, 47.
// Mutations qui doivent faire échouer un essai : tools/sondes/mutations-t2b2.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as F from '../src/logique/trame-format.js';
import { creerLecteur } from '../src/interface/lecteur-trame.js';
import { creerCamera, redimensionner, poserBoite } from '../src/interface/camera.js';
import { disposition, modeleHud } from '../src/interface/hud.js';
import { creerSuiviAzur, suivreAzur } from '../src/interface/vue-ecran.js';
import { creerSuiviVivres, suivreVivres, PERTE_SURE } from '../src/interface/vivres-azur.js';
import * as A1 from '../src/interface/textes/acte1.js';
import { trameEveil, segment, goutte } from './aides/eveil-trame.mjs';
import { codeAzur } from './aides/gestes-s1.mjs';
import { relever, decrireManques } from './aides/lexique.mjs';

const net = t => t.replaceAll('\u00a0', ' '), conforme = t => { const m = relever(t); assert.deepEqual(m, [], decrireManques(t, m)); };
const CORPS = [...goutte(52, 52), ...segment(55, 52, 62, 52)], CORPS_AZUR = segment(74, 60, 92, 60).map(([x, y]) => [x, y, 2]);
const A = 0b0010, B = 0b0100, C = 0b1000, TAILLES = [[1400, 966], [823, 707], [390, 664]];
/** Une trame de Premier contact : [reste, flocons, cœur, en vue], le compte de pas et le siège. */
const lire = (tic, [reste, flocons, coeur = 0, vu = 1], compte = 0, siege = flocons === 0 ? F.VO_ASSIEGEE : 0) => creerLecteur().lire(trameEveil({ corps: CORPS, etrangers: CORPS_AZUR, epingles: [], jetons: { libres: 2 }, tic,
  objectif: { id: F.OBJECTIFS.rivale, fin: 6000 }, s1: { vivres: [vu ? 74 : -1, vu ? 60 : -1, reste, flocons, 0, coeur] }, j2: { ...codeAzur(CORPS.length, CORPS_AZUR.length), voies: [compte, 6, 47, siege] } }));
function ecran(v, suiviAzur, [L, H] = TAILLES[0]) {
  const d = disposition(L, H, { j2: true, u1: true }), c = creerCamera({ largeur: v.W, hauteur: v.H, j2: true });
  redimensionner(c, L, H, d.marges); poserBoite(c, { cx: v.W / 2, cy: v.H / 2, rayon: Math.min(v.W, v.H) / 2 - 2 });
  const m = modeleHud({ vue: v, etat: {}, camera: c, disposition: d, suiviAzur }, {}), p = m.bandeau.panneau;
  return { condition: net(p.condition), etape: net(p.etape), alerte: p.alerte, bref: m.objectifVif === null ? null : net(m.objectifVif.texte), barres: [p.progres, m.objectifVif === null ? p.progres : m.objectifVif.progres] };
}
/** L'écran après chacune de ces trames, vues par la page dans l'ordre. */
const suite = (trames, taille) => { const s = creerSuiviAzur(); return trames.map(t => { const v = lire(...t); suivreAzur(v, s); return ecran(v, s, taille); }); };
/** Une trame toutes les dix secondes de `a` à `b`, `reste(t)` à manger sur `flocons`. */
const long = (a, b, reste, flocons) => { const l = []; for (let t = a; t <= b; t += 100) l.push([t, [reste(t), typeof flocons === 'function' ? flocons(t) : flocons]]); return l; };
const PRIVE = 'Prive-la de flocons, 6 s de suite.', TABLE = `${PRIVE} Elle en a 2, assez jusqu'à 0:00.`;
// (refondu, décision 260 d : la phrase se dit à la voie qu'elle ferme, avec leur nombre, et l'autre reste écrite. Forme d'avant : « Elle a de quoi manger jusqu'à 0:00. », à la place de l'autre voie)
const dite = x => /assez jusqu'à 0:00\.$|lui suffit jusqu'à 0:00\.$|, il durera\.$/.test(x.condition);

test('253 (d) : le panneau dit sur combien de flocons son cœur mange, et quand il ne lui en reste qu\'un ; plus aucun sucre, à aucune taille', () => {
  const dites = suite([[1300, [800, A | B | C]], [1310, [500, A | B]], [1340, [500, A | B]], [1350, [300, A]], [1380, [298, A]]]).map(e => e.condition);
  assert.deepEqual([dites[0], dites[2], dites[4]], [`${PRIVE} Son cœur mange sur 3 flocons.`, `${PRIVE} Son cœur mange sur 2 flocons.`, `${PRIVE} Il ne lui reste qu'un flocon.`]);
  for (const taille of TAILLES) for (const e of suite([[1300, [800, A | B]], [1340, [500, A]], [1400, [400, A]], [1410, [900, A | B]], [1480, [900, A | B]], [1500, [0, 0]]], taille)) {
    for (const t of [e.condition, e.etape, e.bref ?? '']) assert.doesNotMatch(t, /\d+ S\b|sucre/, t);
  }
});

test('253 (d) : « reste » ne se dit que si elle en a eu plus d\'un : au départ, « Un seul flocon nourrit son cœur. »', () => {
  assert.equal(suite([[10, [800, C]]])[0].condition, `${PRIVE} Un seul flocon nourrit son cœur.`);
  assert.equal(suite([[10, [800, C]], [900, [600, C]]])[1].condition, `${PRIVE} Un seul flocon nourrit son cœur.`);
  // une partie recommencée oublie ce qu'elle avait
  assert.equal(suite([[1300, [800, A | C]], [1400, [600, C]], [10, [800, C]]])[2].condition, `${PRIVE} Un seul flocon nourrit son cœur.`);
});

// (refondu, décision 260 d : qu'il soit caché se dit à l'autre voie : on ne presse pas un cœur caché. Formes d'avant : « Son cœur est caché. Il mange sur 2 flocons. », « Son cœur est caché. Il ne lui reste qu'un flocon. », « Son cœur est caché. Il ne mange plus : … »)
test('253 (d) : son cœur hors de vue, l\'état se dit encore, et qu\'il est hors de vue (238 a) ; plus de flocon : le compte, comme avant', () => {
  const caches = suite([[1300, [800, A | B, 0, 0]], [1400, [300, A, 0, 0]], [1410, [0, 0, 0, 0], 1]]), [deux, un, rien] = caches.map(e => e.condition); for (const e of caches) assert.equal(e.etape, 'ou presse son cœur, 6 s : il est caché.');
  assert.equal(deux, `${PRIVE} Son cœur mange sur 2 flocons.`);
  assert.equal(un, `${PRIVE} Il ne lui reste qu'un flocon.`);
  assert.equal(rien, 'Son cœur ne mange plus : 6 s de suite (1/6)');
  assert.equal(suite([[1300, [800, A | B]], [1310, [0, 0], 1]])[1].condition, 'Son cœur ne mange plus : 6 s de suite (1/6)');
  assert.equal(suite([[1300, [800, A | B]], [1310, [700, A | B], 2]])[1].condition, 'Son cœur est pressé : 2 s sur 6');
});

// Graines 504 et 505 au nouveau lieu : au bord d'un flocon disputé, une cellule de son bras meurt au contact et repousse ; le flocon la nourrit et ne la nourrit plus deux fois par seconde, des minutes durant.
test('253 (d) : un flocon disputé ne fait pas clignoter le compte : il n\'est perdu qu\'après 3 s sans elle, et le retrouver plus tôt n\'est pas « un flocon de plus »', () => {
  assert.equal(PERTE_SURE, 30);
  const l = [[1300, [800, A | C]]]; for (let t = 1310; t < 1600; t += 10) l.push([t, [t % 20 === 0 ? 500 : 480, t % 20 === 0 ? A | C : C]]);
  for (const e of suite(l)) { assert.equal(e.condition, `${PRIVE} Son cœur mange sur 2 flocons.`); assert.equal(e.alerte, false); }
  const p = suite([[1300, [800, A | C]], [1310, [480, C]], [1330, [480, C]], [1340, [478, C]]]).map(e => e.condition);
  assert.deepEqual(p.slice(1), [`${PRIVE} Son cœur mange sur 2 flocons.`, `${PRIVE} Son cœur mange sur 2 flocons.`, `${PRIVE} Il ne lui reste qu'un flocon.`], 'vu la dernière fois à 2:10, perdu à 2:14');
});

test('253 (d) : un flocon de plus se dit 6 s, avec le compte ; retrouvé après la faim, « de nouveau » ; et couvrir plus de sucre ne se dit plus', () => {
  const p = suite([[1300, [330, A]], [1310, [835, A | B]], [1369, [828, A | B]], [1370, [827, A | B]]]);
  assert.deepEqual(p.map(e => [e.condition, e.alerte]), [[`${PRIVE} Un seul flocon nourrit son cœur.`, false], ['Son cœur a un flocon de plus : 2 en tout', true], ['Son cœur a un flocon de plus : 2 en tout', true], [`${PRIVE} Son cœur mange sur 2 flocons.`, false]]);
  assert.equal(suite([[1300, [90, A]], [1310, [0, 0]], [1320, [57, A]]])[2].condition, 'Son cœur mange de nouveau');
  // disputé dès qu'elle l'atteint, il la nourrit et ne la nourrit plus : la phrase ne clignote pas non plus (graine 2, plan vivres : six fois en une minute) ; perdu pour de bon, elle part
  const dispute = suite([[1300, [330, A]], [1310, [835, A | B]], [1320, [329, A]], [1330, [834, A | B]], [1340, [328, A]], [1360, [327, A]], [1361, [327, A]]]).map(e => e.condition);
  assert.deepEqual(dispute.slice(1), [...Array(5).fill('Son cœur a un flocon de plus : 2 en tout'), `${PRIVE} Il ne lui reste qu'un flocon.`]);
  // le même flocon, plus de ses cellules dessus : l'état ne change pas
  assert.equal(suite([[1300, [330, A]], [1310, [385, A]]])[1].condition, `${PRIVE} Un seul flocon nourrit son cœur.`);
});

test('253 (d) : « Elle a de quoi manger jusqu\'à 0:00. » se dit à la seconde lecture de suite, dix secondes après la première, et l\'autre voie reste', () => {
  // 1 S par dix secondes, 700 S à 2:10 : elle finirait bien après 0:00 ; de 2:00 au plus tôt
  const l = long(600, 1500, t => 800 - t / 100, A | C), e = suite(l), dit = e.map((x, i) => [l[i][0], x.condition === TABLE]);
  assert.deepEqual(dit.filter(x => x[1]).map(x => x[0]), [1200, 1300, 1400, 1500]);
  for (const x of e) assert.equal(x.etape, 'ou presse son cœur, 6 s : tu ne le touches pas.', 'avec la phrase ou sans elle');
  // elle mange trop vite : 12 S par dix secondes, 500 S à 3:20, elle serait à sec vers 10:15 ; une de plus, et la phrase se tait
  const vite = (q, d) => suite(long(600, 2000, t => q - d * (t - 600) / 100, A | C)).some(dite);
  assert.equal(vite(668, 12), true); assert.equal(vite(600, 12), false);
});

test('253 (d) : une perte ou un gain d\'un coup ne compte pas dans ce qu\'elle mange ; il faut deux lectures de suite', () => {
  // elle perd 300 S d'un coup à 2:20 (une médiane, pas une moyenne) : ce qui reste, au même train, la mène encore à 0:00
  const e = suite(long(600, 1700, t => (t < 1400 ? 800 : 500) - t / 100, A | C)); assert.equal(e.at(-1).condition, TABLE);
  // la même perte à 1:50, avant que la phrase ait pu se dire : elle se dit quand même dès 2:00, la perte encore dans la dernière minute
  assert.equal(suite(long(600, 1300, t => (t < 1100 ? 800 : 500) - t / 100, A | C)).at(-1).condition, TABLE);
  // elle monte sans cesse : on ne sait pas ce qu'elle mange, rien ne se dit
  assert.ok(suite(long(600, 1700, t => 300 + t / 10, A | C)).every(x => !dite(x)));
  // une seule bonne lecture, entre deux mauvaises
  const l = [], q = t => (t === 1500 ? 900 : 200 - (t - 600) / 100 * 12); for (let t = 600; t <= 1700; t += 100) l.push([t, [Math.max(1, q(t)), A | C]]);
  assert.ok(suite(l).every(x => !dite(x)));
});

test('253 (d) : la phrase dite reste, même quand le calcul change d\'avis ; elle part quand Azur perd un flocon, pour de bon, et pas quand il clignote', () => {
  const s = (reste, flocons) => { const l = long(600, 2400, reste, flocons); return suite(l).map((x, i) => [l[i][0], dite(x)]).filter(x => x[1]).map(x => x[0]); };
  // à partir de 3:00 elle mange trois fois trop vite pour tenir : la phrase tient quand même (jugée ainsi : tools/sondes)
  assert.deepEqual(s(t => (t < 1800 ? 800 - t / 100 : 782 - (t - 1800) / 100 * 40), A | C).at(-1), 2400);
  // un flocon perdu à 3:00, et trop peu ensuite : elle part
  assert.deepEqual(s(t => (t < 1800 ? 900 - t / 100 * 8 : 200 - (t - 1800) / 100 * 8), t => (t < 1800 ? A | C : C)).at(-1), 1700);
  // le même flocon perdu, mais assez dans l'autre : elle revient après deux lectures neuves, pas avant
  assert.deepEqual(s(t => 800 - t / 100, t => (t < 1800 ? A | C : C)).filter(t => t >= 1700), [1700, 1900, 2000, 2100, 2200, 2300, 2400]);
  // un trou de 2 s n'est pas une perte
  const l = [...long(600, 1500, t => 800 - t / 100, A | C), [1510, [480, C]], [1530, [784, A | C]], [1540, [784, A | C]]];
  assert.equal(suite(l).at(-1).condition, TABLE);
});

test('253 (d) : la phrase se tait sous le compte, d\'un autre cœur, et dans une partie recommencée', () => {
  const l = long(600, 1500, t => 800 - t / 100, A | C); assert.equal(suite(l).at(-1).condition, TABLE);
  assert.equal(suite([...l, [1510, [784, A | C], 2]]).at(-1).condition, 'Son cœur est pressé : 2 s sur 6');
  assert.equal(dite(suite([...l, [1510, [0, 0], 1]]).at(-1)), false, 'à sec');
  assert.equal(dite(suite([...l, [1510, [784, A | C, 1]]]).at(-1)), false, 'un autre cœur, le moins nourri');
  assert.equal(dite(suite([...l, [10, [800, C]]]).at(-1)), false, 'une partie recommencée');
  const s = creerSuiviVivres(); for (const t of l) suivreVivres(lire(...t), s); assert.equal(s.table, true); suivreVivres(lire(10, [800, C]), s); assert.equal(s.table, false);
});

// Sans nombre au-dessus d'elle, une barre jaune aux trois quarts pleine se lisait « j'ai presque gagné » pendant qu'Azur mangeait encore.
test('253 (d) : la barre montre la victoire elle-même : vide tant que son cœur mange, puis les secondes tenues sur 6, qu\'il soit affamé ou pressé', () => {
  for (const taille of TAILLES) {
    const e = suite([[1300, [800, A | B]], [1400, [40, A]], [1500, [1, A]], [1510, [0, 0], 0], [1520, [0, 0], 1], [1540, [0, 0], 3], [1550, [57, A], 0], [1560, [300, A], 2], [1570, [300, A], 5]], taille);
    assert.deepEqual(e.map(x => x.barres), [0, 0, 0, 0, 167, 500, 0, 333, 833].map(q => [q, q]), taille.join(' × '));
  }
});

test('253 (d) : au téléphone, une seule phrase tient dans la barre : l\'état, ou l\'état et 0:00 ensemble ; deux lignes au plus', () => {
  const T = TAILLES[2], bref = l => suite(l, T).at(-1).bref;
  // (253 d, après les images : à cette taille le panneau n'a pas de titre, chaque phrase nomme Azur. Formes d'avant : « Son cœur mange… », « Il ne lui reste qu'un flocon », « Cœur hors de vue… », « Ses 2 flocons lui suffisent jusqu'à 0:00 »)
  // (refondu, décision 260 d : en vue, elle dit aussi que rien ne le presse. Formes d'avant : « Le cœur d'Azur mange sur 2 flocons », « Azur n'a plus qu'un flocon », « Le cœur d'Azur mange sur un seul flocon », « Azur a 2 flocons, assez jusqu'à 0:00 »)
  assert.equal(bref([[1300, [800, A | B]]]), 'Azur a 2 flocons, rien ne presse son cœur'); assert.equal(bref([[1300, [800, A | B]], [1400, [300, A]]]), 'Azur : plus qu\'un flocon, rien ne la presse'); assert.equal(bref([[10, [800, C]]]), 'Azur a un flocon, rien ne presse son cœur');
  assert.equal(bref([[1300, [800, A | B, 0, 0]]]), 'Cœur d\'Azur caché, il mange sur 2 flocons'); assert.equal(bref([[1300, [800, A | B]], [1400, [300, A, 0, 0]]]), 'Cœur d\'Azur caché, plus qu\'un flocon'); assert.equal(bref([[10, [800, C, 0, 0]]]), 'Cœur d\'Azur caché, un seul flocon');
  for (const f of [A | C, C]) assert.equal(bref(long(600, 1500, t => 800 - t / 100, f)), 'Azur mange jusqu\'à 0:00, rien ne la presse');
  assert.equal(bref([[1300, [800, A]], [1310, [900, A | B]]]), 'Azur a un flocon de plus : 2 en tout'); assert.equal(bref([[1300, [800, A]], [1310, [0, 0]], [1320, [500, A]]]), 'Le cœur d\'Azur mange de nouveau');
  assert.equal(bref([[1300, [800, A | B]], [1310, [0, 0], 1]]), 'Le cœur d\'Azur ne mange plus : 1 s sur 6');
  const toutes = [0, 1, 2, 3, 4, 5].flatMap(n => [false, true].flatMap(cache => [false, true].flatMap(avant => [false, true].flatMap(table => [false, true].map(loin => A1.conditionBreve(0, 6, n === 0, n, 0, cache, avant, table, loin && !cache))))));
  for (const t of [...toutes, A1.FLOCON_DE_PLUS_BREF(5), A1.MANGE_DE_NOUVEAU_BREF]) { conforme(t); assert.match(t, /Azur/, 'chaque phrase nomme Azur'); assert.ok(t.length <= 44, `${t} : ${t.length} signes`); }
  for (const t of [A1.FLOCON_DE_PLUS(5), A1.MANGE_DE_NOUVEAU]) conforme(t);
  for (const n of [1, 2, 5]) for (const table of [false, true]) for (const avant of [false, true]) conforme(A1.etatFlocons(n, avant, table));
});
