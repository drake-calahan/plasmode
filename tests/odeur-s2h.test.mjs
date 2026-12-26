// Sprint S1, lot S1-2, tâche S1-2h (décision 188 a et c du cahier du J3) : un Appel posé sur une odeur ne suit pas un flocon qui est sous une
// lampe. À La lampe, 161 (k) emmenait l'Appel posé au bord de l'odeur du flocon riche jusque sous la lampe annoncée (docs/v2/s1/contre-s1-2c3.md,
// § 6, 1) : la leçon du lieu, attendre à côté, s'y perdait, et un bras partait où le joueur ne l'avait pas envoyé.
// - sous une lampe qui brûle (un disque autour d'un flocon), annoncée ou allumée au tic où il se révèle : l'épingle reste où elle est, vers le
//   sol, et rien ne dit qu'elle a suivi ; la cible qui attend la fin d'un verrou de même ; la lampe éteinte ne compte plus ;
// - ailleurs, rien ne change (tests/odeur-s2c3.test.mjs), ni dans un lieu dont la lampe n'a pas de place à l'écran (Le dédale, Carmin : deux octants) ;
// - contre-s1-2c3, m2 : X13, X22 et X23, trois gardes de 161 (k) sans essai.
// Mutations qui doivent faire échouer un essai : tools/sondes/mutations-s2c3.mjs (O9 à O15).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { soumettre, avancer as unTic } from '../src/logique/monde.js';
import { poserGisement, tache, gisementRevele } from '../src/logique/sol.js';
import { configurerObservateur } from '../src/logique/observateur.js';
import * as INTENTION from '../src/logique/intention.js';
import { partieEcranJ2 } from '../tools/arene-ecran.mjs';
import { mondeDe } from '../src/jeu/partie.js';
import { petiteScene, poser, coeurEn } from './aides/s1.mjs';

const VERROUILLE = 3, PRENDRE = 1, EXPLORER = 2, ANNONCEE = 0, ALLUMEE = 1, FINIE = 2, RAYON = 4;
const rect = (x0, y0, x1, y1) => { const t = []; for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) t.push([x, y]); return t; };
const avancer = (m, n) => { for (let k = 0; k < n; k++) unTic(m); };
const epingles = org => org.etat.intentions.map(t => [t.n, t.x, t.y, t.type]);
const suivies = m => m.evenements.filter(e => e.type === 'odeurSuivie').map(({ epingle, gisement }) => [epingle, gisement]);
const BRULE = { type: 'laborantin', plafond: 1, seuilNiveau: 6, lampe: { forme: 'gisement', gisement: 0, rayon: RAYON, duree: 720, cicatrice: 600 } };
const OCTANTS = { type: 'laborantin', plafond: 1, seuilNiveau: 6, lampe: { fu10: 40, duree: 720, octants: 2, absorption10: 0 } };

/**
 * Un corps en ligne vers l'est, son cœur à l'ouest, des flocons cachés, et un laborantin. `lampe` : l'état de la lampe quand le flocon se révèle, écrit
 * comme le laborantin l'annonce (centre du flocon 0, tic d'effet, fin) ; null, aucune annonce.
 */
function scene({ gisements, lampe = null, observateur = BRULE }) {
  const s = petiteScene({ L: 90, H: 50 }), m = s.monde;
  m.etatJ2.lieu = { ...m.etatJ2.lieu, pousseChoisie: 1 };
  s.nums = gisements.map(g => poserGisement(m, { k: 0, quantite: 40, rayon: 2, ...g }));
  configurerObservateur(m, observateur, { vigilanceDepart: 0, refLieu: 300 });
  if (lampe !== null) {
    const a = m.etatJ2.observateur.annonces[0], [tEffet, fin] = [[900, 1620], [0, 720], [-900, -180]][lampe];
    Object.assign(a, { genre: 2, tAnnonce: tEffet - 1800, tEffet, fin, cible: observateur === BRULE ? RAYON : 0xff, cx: gisements[0].x, cy: gisements[0].y, n: 0, c0: gisements[0].y * m.L + gisements[0].x, c1: -1, c2: -1, etat: lampe });
  }
  poser(m, s.org, rect(6, 24, 17, 25)); coeurEn(m, s.org, 7, 24);
  INTENTION.installerService(m, { service: 'relatif', usure: 300 });
  s.tache = a => tache(m, s.nums[a]);
  s.poser = (x, y) => { soumettre(m, { type: 'appeler', org: 1, x, y, typeAppel: 'etendue' }); avancer(m, 1); };
  /** La révélation : une cellule du corps naît à dix cellules du flocon, puis un tic. */
  s.pousser = () => { poser(m, s.org, rect(18, 24, 25, 24)); avancer(m, 1); };
  s.revele = a => gisementRevele(m, s.nums[a], s.org);
  s.lampe = () => m.etatJ2.observateur.annonces[0].etat;
  return s;
}
const SEUL = [{ x: 36, y: 24 }];
/** Un point de la tache du flocon `a`, à plus de `loin` cellules de son centre : à côté de la lampe. */
function aCote(s, a, loin = RAYON + 1) {
  const m = s.monde, t = s.tache(a), f = m.etat.gisements[s.nums[a]];
  for (let y = 0; y < m.H; y++) for (let x = 0; x < m.L; x++) if ((x - t.cx) ** 2 + (y - t.cy) ** 2 <= t.rayon ** 2 && (x - f.x) ** 2 + (y - f.y) ** 2 >= loin * loin) return [x, y];
  throw new Error('aucun point à côté');
}

test('188 (a) : un flocon sous une lampe annoncée, ou allumée : l\'Appel posé sur son odeur reste où il est, et rien ne dit qu\'il a suivi', () => {
  for (const lampe of [ANNONCEE, ALLUMEE]) {
    const s = scene({ gisements: SEUL, lampe }), { monde: m, org } = s, [x, y] = aCote(s, 0);
    s.poser(x, y); assert.equal(s.revele(0), false); s.pousser();
    assert.equal(s.revele(0), true, 'le flocon est révélé'); assert.equal(s.lampe(), lampe);
    assert.deepEqual([epingles(org), suivies(m)], [[[1, x, y, EXPLORER]], []], `lampe ${lampe}`);
    avancer(m, 30); assert.deepEqual([epingles(org), suivies(m)], [[[1, x, y, EXPLORER]], []], 'ni plus tard');
  }
});

test('188 (a) : sans annonce, ou la lampe éteinte, l\'Appel suit le flocon comme avant (161 k)', () => {
  for (const lampe of [null, FINIE]) {
    const s = scene({ gisements: SEUL, lampe }), { monde: m, org } = s, [x, y] = aCote(s, 0);
    s.poser(x, y); s.pousser();
    assert.deepEqual([epingles(org)[0][3], m.gisement[epingles(org)[0][2] * m.L + epingles(org)[0][1]], suivies(m)], [PRENDRE, s.nums[0], [[1, s.nums[0]]]], `lampe ${lampe}`);
  }
});

test('188 (a) : la cible qui attend la fin d\'un verrou ne va pas sous la lampe non plus', () => {
  const s = scene({ gisements: SEUL, lampe: ANNONCEE }), { monde: m, org } = s, [x, y] = aCote(s, 0);
  s.poser(20, 40); soumettre(m, { type: 'remplacer', org: 1, epingle: 1, x, y }); avancer(m, 1);
  const j = org.etat.jetons.find(v => v.etat === VERROUILLE); assert.deepEqual([j.x, j.y, j.type], [x, y, EXPLORER]);
  s.pousser(); assert.equal(s.revele(0), true);
  assert.deepEqual([j.x, j.y, j.type, suivies(m)], [x, y, EXPLORER, []]);
  avancer(m, 60); assert.deepEqual(epingles(org), [[2, x, y, EXPLORER]], 'posée là où le joueur l\'a demandée');
});

test('188 (a) : de deux flocons révélés au même tic, celui que la lampe ne vise pas se suit encore, même plus loin', () => {
  const s = scene({ gisements: [{ x: 36, y: 20 }, { x: 36, y: 30 }], lampe: ANNONCEE }), { monde: m, org } = s, a = s.tache(0), b = s.tache(1);
  const d = ([x, y], g) => (x - m.etat.gisements[s.nums[g]].x) ** 2 + (y - m.etat.gisements[s.nums[g]].y) ** 2, dans = (t, [x, y]) => (x - t.cx) ** 2 + (y - t.cy) ** 2 <= t.rayon ** 2;
  const c = rect(0, 0, m.L - 1, m.H - 1).find(p => dans(a, p) && dans(b, p) && m.gisement[p[1] * m.L + p[0]] === 0 && d(p, 0) + 9 < d(p, 1));
  s.poser(...c); s.pousser();
  assert.deepEqual([s.revele(0), s.revele(1)], [true, true]); assert.deepEqual(suivies(m), [[1, s.nums[1]]]);
  assert.equal(epingles(org)[0][3], PRENDRE);
});

test('188 (a) : une lampe sans place à l\'écran (deux octants : Le dédale, Carmin) ne change rien à 161 (k)', () => {
  const s = scene({ gisements: SEUL, lampe: ANNONCEE, observateur: OCTANTS }), { monde: m } = s;
  s.poser(...aCote(s, 0)); s.pousser(); assert.equal(s.lampe(), ANNONCEE);
  assert.deepEqual(suivies(m), [[1, s.nums[0]]]);
});

test('188 (a) : La lampe, graine 11 (contre-s1-2c3, § 6, 1) : le flocon riche se révèle sous la lampe annoncée, l\'Appel posé à côté y reste', () => {
  const lus = []; let avant = [], M = null;
  partieEcranJ2('lampe', 11, { duree: 2500, suivre(P) {
    M = mondeDe(P); const org = M.organismes[1], vus = M.evenements.filter(e => e.type === 'gisementRevele' && e.gisement === 4 && e.org === 1 && e.tic === M.tic - 1);
    if (vus.length > 0) lus.push({ avant, apres: epingles(org), lampe: M.etatJ2.observateur.annonces.filter(a => a.genre === 2 && a.etat < FINIE).length });
    avant = epingles(org);
  } });
  assert.equal(lus.length, 1, 'le flocon riche se révèle avant le tic 2500'); assert.equal(lus[0].lampe, 1, 'une lampe est annoncée');
  const t = tache(M, 4), [riche] = lus[0].avant.filter(([, x, y, type]) => type === EXPLORER && (x - t.cx) ** 2 + (y - t.cy) ** 2 <= t.rayon ** 2);
  assert.ok(riche !== undefined, 'un Appel est posé sur l\'odeur du flocon riche');
  assert.deepEqual(lus[0].apres.find(e => e[0] === riche[0]), riche, 'il n\'a pas bougé');
});

// ---------------------------------------------------------------- contre-s1-2c3, m2 : trois gardes de 161 (k)

test('contre-s1-2c3, m2 (X13) : au tic où l\'Appel suit le flocon, le corps pousse vers sa nouvelle place, pas vers l\'ancienne', () => {
  const s = scene({ gisements: SEUL }), { monde: m, org } = s;
  s.poser(...aCote(s, 0)); s.pousser(); assert.deepEqual(suivies(m), [[1, s.nums[0]]]);
  const pose = org.attrait.slice(); INTENTION.recalculerAttrait(m, org);
  assert.deepEqual(pose, org.attrait.slice(), 'l\'attrait est celui de l\'épingle d\'après');
  const [, x, y] = epingles(org)[0]; assert.equal(pose.indexOf(Math.max(...pose)), y * m.L + x, 'son sommet est sur le flocon');
});

test('contre-s1-2c3, m2 (X22) : un flocon qui n\'a montré aucune odeur (`sansTache`) ne se suit pas : l\'écran n\'en avait rien dit', () => {
  const s = scene({ gisements: SEUL }), { monde: m, org } = s, [x, y] = aCote(s, 0);
  m.etatJ2.sansTache[s.nums[0]] = 1; org.P.gExploratrice = org.P.gExploratrice || 1;
  s.poser(x, y); poser(m, org, rect(18, 24, 25, 24)); m.elu[24 * m.L + 25] = 1; avancer(m, 1);   // une exploratrice à onze cellules le révèle (décision 63 b)
  assert.equal(s.revele(0), true); assert.deepEqual([epingles(org), suivies(m)], [[[1, x, y, EXPLORER]], []]);
});

test('contre-s1-2c3, m2 (X23) : deux cibles attendent la fin de leur verrou sur la même odeur : une seule suit le flocon', () => {
  const s = scene({ gisements: SEUL }), { monde: m, org } = s, t = s.tache(0), but = [[t.cx, t.cy - 5], [t.cx, t.cy + 5]];
  s.poser(20, 40); s.poser(20, 10);
  but.forEach(([x, y], k) => soumettre(m, { type: 'remplacer', org: 1, epingle: k + 1, x, y })); avancer(m, 1);
  const J = org.etat.jetons.filter(v => v.etat === VERROUILLE); assert.deepEqual(J.map(j => [j.x, j.y, j.type]), but.map(b => [...b, EXPLORER]));
  s.pousser(); assert.deepEqual(J.map(j => j.type), [PRENDRE, EXPLORER]); assert.deepEqual(suivies(m), [[0, s.nums[0]]]);
});
