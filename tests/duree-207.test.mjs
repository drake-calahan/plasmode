// Décision 207-2 du J3 (cahier, § 0.89 ; docs/v2/s1/lot-t2b-2.md) : le panneau dit une durée, plus des S. « Son cœur mange : encore 910 S » ne disait ni que cela fait plus de dix
// minutes, ni que la partie en dure dix. L'écran ne promet jamais « à temps » : un flocon de plus ne peut que rallonger. Deux états : la durée et sa condition ; « attendre ne suffira
// pas » dès qu'elle passe le temps restant. Forme d'avant, un troisième : « trop tard pour l'affamer » au-delà de 2,25 fois le temps restant ; ôté : chez un joueur qui tranche ou prend un
// flocon, c'était faux une fois sur dix (8 sur 79 aux graines 1701 à 1760).
// La durée : RELIQUAT secondes (les dernières cellules, presque vides), plus ce qui reste sur ce que son cœur mange par seconde, mesuré sur vingt secondes sans saut.
// Mutations : tools/sondes/mutations-t2b2.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as F from '../src/logique/trame-format.js';
import { creerLecteur } from '../src/interface/lecteur-trame.js';
import { creerCamera, redimensionner, poserBoite } from '../src/interface/camera.js';
import { disposition, modeleHud } from '../src/interface/hud.js';
import { creerSuiviAzur, suivreAzur } from '../src/interface/vue-ecran.js';
import * as V from '../src/interface/vivres-azur.js';
import { voiesRivale } from '../src/interface/textes/acte1.js';
import { trameEveil, segment, goutte } from './aides/eveil-trame.mjs';
import { codeAzur } from './aides/gestes-s1.mjs';
import { relever, decrireManques } from './aides/lexique.mjs';

const { RELIQUAT, arrondirDuree, creerSuiviVivres, debitSuppose = () => assert.fail('vivres-azur.js, debitSuppose : pas encore'), dureeVivres, etatVivres, suivreVivres } = V;
const conforme = t => { const m = relever(t); assert.deepEqual(m, [], decrireManques(t, m)); };
const CORPS = [...goutte(52, 52), ...segment(55, 52, 62, 52)], CORPS_AZUR = segment(74, 60, 92, 60).map(([x, y]) => [x, y, 2]), A = 0b0010, B = 0b0100, NB = '\u00a0';
const lire = (tic, [reste, flocons, faim = 0, coeur = 0], compte = 0, siege = 0, fin = 6000) => creerLecteur().lire(trameEveil({ corps: CORPS, etrangers: CORPS_AZUR, epingles: [], jetons: { libres: 2 }, tic,
  objectif: { id: F.OBJECTIFS.rivale, fin }, s1: { vivres: [74, 60, reste, flocons, faim, coeur] }, j2: { ...codeAzur(CORPS.length, CORPS_AZUR.length), voies: [compte, 6, 47, siege] } }));
function modele(v, suiviAzur, [L, H]) {
  const d = disposition(L, H, { j2: true, u1: true }), c = creerCamera({ largeur: v.W, hauteur: v.H, j2: true });
  redimensionner(c, L, H, d.marges); poserBoite(c, { cx: v.W / 2, cy: v.H / 2, rayon: Math.min(v.W, v.H) / 2 - 2 });
  return modeleHud({ vue: v, etat: {}, camera: c, disposition: d, suiviAzur }, {});
}
/** Ce que l'écran dit après ces trames : au panneau aux deux grandes tailles, et à la barre du portrait aux deux petites. */
function dit(trames) {
  const s = creerSuiviAzur(); let v = null; for (const t of trames) { v = lire(...t); suivreAzur(v, s); }
  const [p, q] = [[1400, 966], [823, 707]].map(t => modele(v, s, t).bandeau.panneau.condition), [r, u] = [[390, 844], [369, 905]].map(t => modele(v, s, t).objectifVif.texte);
  assert.equal(p, q); assert.equal(r, u); for (const t of [p, r]) conforme(t); assert.ok(r.length <= 40, `deux lignes au portrait : « ${r} », ${r.length}`);
  return [p, r].map(t => t.replaceAll(NB, ' '));
}
/** Un cœur qui mange `debit` S par seconde, du tic `de` au tic `a`, une trame par seconde. */
const mange = (de, a, reste, debit, flocons = A) => Array.from({ length: (a - de) / 10 + 1 }, (_, k) => [de + 10 * k, [Math.ceil(reste - debit * k), flocons]]);

// (elle se trompe de 15 à 20 % au médian : « 110 s » en promettait plus qu'elle ne sait ; forme d'avant : à dix secondes près jusqu'à deux minutes)
test('207-2 : la durée, d\'un nombre de S et de ce que son cœur mange par seconde ; dite à dix secondes près sous une minute, à la demi-minute jusqu\'à deux, à la minute au-delà', () => {
  assert.equal(dureeVivres(0), RELIQUAT); assert.equal(dureeVivres(300), RELIQUAT + 300 / debitSuppose(300)); assert.equal(dureeVivres(300, 3), RELIQUAT + 100);
  assert.deepEqual([3, 20, 44, 46, 54].map(d => arrondirDuree(d)), [10, 20, 40, 50, 50]);
  assert.deepEqual([56, 74, 76, 104, 106].map(d => arrondirDuree(d)), [60, 60, 90, 90, 120]);
  assert.deepEqual([116, 149, 151, 330].map(d => arrondirDuree(d)), [120, 120, 180, 360]);
});

test('207-2 : deux états, au temps restant près : la durée et sa condition, « attendre ne suffira pas » ; sans fin datée, toujours la première', () => {
  assert.deepEqual([[300, 300], [301, 300], [676, 300], [5000, 300], [9999, -1], [20, 0]].map(([d, r]) => etatVivres(d, r)), [0, 1, 1, 1, 0, 1]);
});

test('207-2 : au panneau et au portrait, chaque état a sa phrase, et celle qui ne finira plus nomme l\'autre voie', () => {
  // 300 S, à 1,8 S par seconde et vingt secondes de plus : 3 min 7
  assert.deepEqual(dit([[600, [300, A]]]), ['Prive-la de flocons, 6 s de suite. Son cœur a encore à manger pour 3 min, si elle ne prend rien d\'autre.', 'Azur a 3 min de sucre sans autre flocon']);
  assert.deepEqual(dit([[4500, [300, A]]]), ['Prive-la de flocons 6 s de suite, ou presse son cœur 6 s. Il a encore à manger pour 3 min : attendre ne suffira pas.', 'Azur a 3 min de sucre : n\'attends pas']);
  // une minute avant la fin, pareil : le priver de flocons reste une voie, l'écran ne la ferme pas
  assert.deepEqual(dit([[5400, [300, A]]]), ['Prive-la de flocons 6 s de suite, ou presse son cœur 6 s. Il a encore à manger pour 3 min : attendre ne suffira pas.', 'Azur a 3 min de sucre : n\'attends pas']);
  assert.deepEqual(dit([[600, [45, A]]])[0], 'Prive-la de flocons, 6 s de suite. Son cœur a encore à manger pour 50 s, si elle ne prend rien d\'autre.');
  // la faim se dit avec la durée, tant qu'attendre peut suffire
  assert.deepEqual(dit([[600, [45, A, 1]]]), ['Prive-la de flocons, 6 s de suite. Azur a faim : plus que 50 s à manger, si elle ne prend rien d\'autre.', 'Azur a faim : plus que 50 s de sucre']);
  assert.match(dit([[5600, [45, A, 1]]])[0], /attendre ne suffira pas/);
  // le siège et la pression gardent les leurs
  assert.deepEqual(dit([[600, [0, 0, 1], 3, F.VO_ASSIEGEE]]), ['Son cœur ne mange plus : 6 s de suite (3/6)', 'Le cœur d\'Azur ne mange plus : 3 s sur 6']);
  assert.equal(dit([[600, [0, 0, 1], 0, F.VO_ASSIEGEE]])[0], 'Son cœur ne mange plus : 6 s de suite (0/6)');
  assert.deepEqual(dit([[600, [300, A], 2]]), ['Son cœur est pressé : 2 s sur 6', 'Le cœur d\'Azur est pressé : 2 s sur 6']);
});

test('207-2 : aucune masse, aucun « à temps », aucun « trop tard », nulle part dans ces phrases', () => {
  for (const reste of [1, 57, 300, 910, 1900]) for (const tic of [10, 3000, 5400, 5990]) for (const faim of [0, 1]) for (const t of dit([[tic, [reste, A, faim]]])) { assert.doesNotMatch(t, /\d S\b|à temps|[Tt]rop tard/, t); assert.match(t, /\d (s|min)\b/, t); }
});

test('207-2 : ce que son cœur mange se mesure sur les vingt dernières secondes, dix au moins ; avant, rien (0) : la durée se dit au débit supposé', () => {
  const s = creerSuiviVivres(), suivre = l => { for (const t of l) suivreVivres(lire(...t), s); return s.debit; };
  assert.equal(suivre(mange(100, 190, 500, 3)), 0, 'neuf secondes : pas assez');
  assert.ok(Math.abs(suivre(mange(200, 300, 470, 3)) - 3) < 0.1, `${s.debit}`);
  assert.ok(Math.abs(suivre(mange(310, 600, 438, 1)) - 1) < 0.1, `les vingt dernières secondes, pas la moyenne : ${s.debit}`);
  // 409 S à 1 S par seconde : 7 minutes, quand l'estimation d'avant la mesure en dirait 4
  assert.match(dit([...mange(310, 600, 438, 1)])[0], /pour 7 min/); assert.match(dit([[600, [409, A]]])[0], /pour 4 min/);
});

// (vu sur la vraie page : « Un flocon de plus : 10 min à manger », puis « 5 min » dix secondes après ; un cœur sur deux flocons a plus de cellules à table)
test('207-2 : avant la mesure, plus il a à manger, plus vite il mange', () => {
  assert.deepEqual([100, 400, 800, 1100].map(r => Math.round(10 * debitSuppose(r)) / 10), [1.5, 2, 2.6, 3.1]); assert.equal(dureeVivres(800, 0), dureeVivres(800));
  // le flocon de plus arrive entre deux relevés : la durée change dans la trame même, sans le débit d'avant
  const s = creerSuiviVivres(); for (const t of [...mange(100, 400, 500, 1), [420, [900, A | B]]]) suivreVivres(lire(...t), s);
  assert.equal(s.debit, 0); assert.equal(s.dite, arrondirDuree(dureeVivres(900)));
});

test('207-2 : un flocon de plus, un bras tranché, un autre cœur ou une partie recommencée : la mesure repart, elle ne compte pas le saut', () => {
  const apres = suite => { const s = creerSuiviVivres(); for (const t of [...mange(100, 400, 500, 2), ...suite]) suivreVivres(lire(...t), s); return s.debit; };
  assert.ok(Math.abs(apres([]) - 2) < 0.1);
  assert.equal(apres([[450, [900, A | B]]]), 0, 'un flocon de plus'); assert.equal(apres([[450, [100, A]]]), 0, 'un bras tranché');
  assert.equal(apres([[410, [430, A, 0, 1]]]), 0, 'un autre cœur'); assert.equal(apres([[10, [430, A]]]), 0, 'une partie recommencée');
  assert.equal(apres(mange(410, 600, 438, 0)), 0, 'rien de mangé : pas de durée sans fin');
  assert.ok(Math.abs(apres(mange(450, 700, 900, 4, A | B)) - 4) < 0.1, 'puis elle se mesure de nouveau');
  assert.ok(Math.abs(apres(mange(410, 560, 900, 4, A | B)) - 4) < 0.1, 'dès le troisième relevé, sans ce qu\'il mangeait avant');
  // elle couvre peu à peu plus de sucre, ou en perd peu à peu : aucun saut d'une trame à l'autre, et la mesure repart pourtant
  assert.ok(Math.abs(apres([...mange(410, 450, 443, -4), ...mange(460, 560, 457, 2)]) - 2) < 0.1, 'peu à peu plus'); assert.ok(Math.abs(apres([...mange(410, 450, 432, 8), ...mange(460, 560, 398, 2)]) - 2) < 0.1, 'peu à peu moins');
});

// (vu sur la vraie page : « 8 min », « 9 min », « 8 min », « 9 min », une fois toutes les deux secondes)
test('207-2 : la durée dite ne va pas et vient entre deux minutes : elle change quand l\'estimation s\'en écarte de huit dixièmes du cran voisin', () => {
  assert.deepEqual([[268, 240], [272, 240], [287, 240], [289, 240], [193, 240], [191, 240], [57, 50], [59, 50], [83, 60], [85, 60], [53, 60], [51, 60], [67, 90], [65, 90], [130, 90], [97, 120], [95, 120], [167, 120], [169, 120], [268, -1]].map(([d, dite]) => arrondirDuree(d, dite)), [240, 240, 240, 300, 240, 180, 50, 60, 60, 90, 60, 50, 90, 60, 120, 120, 90, 120, 180, 240]);
  // son repas ralentit d'un rien : sans la retenue, la minute dite va et vient, 6, 5, 6, 5, 6
  const s = creerSuiviVivres(), dites = [], seules = []; for (const t of [...mange(100, 400, 505, 1.5), ...mange(410, 900, 458.7, 1.3)]) { suivreVivres(lire(...t), s); if (t[0] >= 350) { dites.push(s.dite); seules.push(arrondirDuree(dureeVivres(t[1][0], s.debit))); } }
  const remonte = l => l.filter((d, k) => k > 0 && d > l[k - 1]).length; assert.ok(remonte(seules) >= 2, `sans la retenue : ${seules.join(' ')}`); assert.equal(remonte(dites), 0, dites.join(' '));
});

test('207-2 : un flocon de plus dit la durée neuve, pas des S', () => {
  assert.deepEqual(dit([[300, [330, A]], [310, [835, A | B]]]), ['Un flocon de plus : 6 min à manger', 'Un flocon de plus : 6 min à manger']);
});

test('207-2 : une trame sans suivi de la page dit la même chose, sans rien mesurer ; sans le champ 51, la phrase d\'avant', () => {
  assert.equal(modele(lire(600, [300, A]), null, [1400, 966]).bandeau.panneau.condition, 'Prive-la de flocons, 6 s de suite. Son cœur a encore à manger pour 3\u00a0min, si elle ne prend rien d\'autre.');
  assert.equal(modele(lire(5400, [300, A]), null, [1400, 966]).bandeau.panneau.condition, 'Prive-la de flocons 6 s de suite, ou presse son cœur 6 s. Il a encore à manger pour 3\u00a0min : attendre ne suffira pas.');
  assert.equal(voiesRivale(0, 6, 47, 32, false).condition, 'Prive-la de flocons : 6 s de suite (0/6)');
});
