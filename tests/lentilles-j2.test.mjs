// I4 (cahier du jalon 2, § 5.2, § 5.7 ; lot I) : lentilles.js au J2, sous Node. La lentille Solidité, réduite (Le détour :
// Ponts en contour plein, Boucles et Anneaux, cible du scalpel en tirets avec son décompte) et complète (Premier contact :
// en plus Charnières et Isthmes, Fragilité en haut, « tombe dans N pouls » sur les fronts, contours de territoire de 2 px
// par souche, structures des autres souches) ; et ce qui se voit sans lentille : les épingles des rivales et leur
// décompte, les épingles de Poussée et leur reste, les cicatrices. En portrait, les étiquettes ne s'écrivent qu'au palier × 3.
// (208 b, 5, 26/12) une durée se dit en secondes, « en moins de 6 s », « dans 6 s » ; forme d'avant : « dans 1 pouls », « dans 0:05 »
import test from 'node:test';
import assert from 'node:assert/strict';
import { couchesJ2, scene, TRAIT_TERRITOIRE } from '../src/interface/lentilles.js';
import { creerCamera, redimensionner, poserBoite, allerAuPalier, animer } from '../src/interface/camera.js';
import { disposition } from '../src/interface/hud.js';
import { creerLecteur, coderStructure, coderEtat, TYPES_STRUCTURE, GENRES_INTENTION, GENRES_ANNONCE, VIDE } from '../src/interface/lecteur-trame.js';
import { relever, decrireManques } from './aides/lexique.mjs';
import { trameEveil, segment } from './aides/eveil-trame.mjs';

const W = 104;
const CORPS = [...segment(52, 52, 66, 52), ...segment(52, 53, 66, 53), [52, 51], [51, 52]];
const AZUR = [...segment(67, 52, 80, 52), ...segment(67, 53, 80, 53)].map(([x, y]) => [x, y, 2]);
const PONT = { numero: 4, t: 'pont', cellules: segment(56, 52, 60, 52) };
const BOUCLE = { numero: 5, t: 'boucle', cellules: segment(61, 53, 63, 53) };
const CHARNIERE = { numero: 6, t: 'charniere', cellules: [[64, 52], [64, 53]] };
const TB = new Array(24).fill(0); TB[3] = 0.42; TB[23] = -1;
// le front avec Azur : x 66 (toi) et 67 (Azur) ; « tombe dans 3 pouls » en (66, 52), 7 en (66, 53) ; un second front, sans perte
const contact = (x, y) => (x === 66 && y === 52 ? 3 : x === 66 && y === 53 ? 7 : x === 67 ? 255 : 0);
const territoire = (x, y) => (y >= 50 && y <= 55 && x >= 50 && x <= 66 ? 1 : y >= 50 && y <= 55 && x >= 67 && x <= 82 ? 2 : 0);
function vue(o = {}) {
  const tic = 600;
  return creerLecteur().lire(trameEveil({
    tic, corps: CORPS, etrangers: AZUR, structures: [PONT, BOUCLE, CHARNIERE], epingles: [{ numero: 3, x: 60, y: 40, t0: 100 }],
    j2: {
      territoire, contact,
      souches: [[1, 1, 60, 0, 0, 0, 1, CORPS.length, 0, 0], [2, 2, 54, 0, 0, 0, 1, AZUR.length, 5000, 2000]],
      structuresAutres: [[2, 9, coderStructure(TYPES_STRUCTURE.pont, 0), 74, 52, coderEtat(false, 6), 0, 1000, 1, 5]],
      intentionsAutres: [[2, GENRES_INTENTION.morsure, 66, 52, 1, tic + 100], [2, GENRES_INTENTION.appelEtendue, 85, 60, 0, -1]],
      annonces: o.annonces ?? [[0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]],
      poussees: [[1, 0, 3, 30, tic + 600]],
      mercisCicatrices: [[VIDE, 0, 0, 0], [VIDE, 0, 0, 0], [VIDE, 0, 0, 0], [VIDE, 0, 0, 0], [40, 40, 3, tic + 900]],
      tableauBord: [TB],
    },
    s1: { cheminsPoussee: o.chemin ?? [[3, 5, 2, 750, 1500, tic + 600]] },
  }));
}
function camera(L = 823, H = 707) {
  const d = disposition(L, H, { j2: true }), c = creerCamera({ largeur: 104, hauteur: 104, j2: true });
  redimensionner(c, L, H, d.marges);
  return poserBoite(c, { cx: 60, cy: 52, rayon: 20 });
}
const numeros = s => s.contours.map(c => c.numero).sort((a, b) => a - b);

test('I4 : Solidité réduite — Ponts en contour plein, Boucles ; pas de Charnière, ni territoire, ni « tombe » ; la cible du scalpel en tirets et son décompte', () => {
  const v = vue({ annonces: [[GENRES_ANNONCE.prelevement, 600, 1000, 1100, 4, 58, 52, 3, 52 * W + 57, 52 * W + 58, 52 * W + 59, 0]] });
  const s = couchesJ2(v, { lentille: 2 }, camera(), { solidite: 1 });
  assert.equal(s.solidite.niveau, 'reduite');
  assert.deepEqual(numeros(s.solidite), [4, 5]);
  assert.equal(s.solidite.contours.find(c => c.numero === 4).plein, true, 'le Pont en contour plein');
  assert.equal(s.solidite.contours.find(c => c.numero === 5).plein, false, 'la Boucle : le contour de sa face');
  assert.deepEqual([s.solidite.territoires.length, s.solidite.tombe.length, s.solidite.fragilite], [0, 0, null]);
  assert.equal(s.menaces.length, 1);
  assert.equal(s.menaces[0].cellules.length, 3); assert.equal(s.menaces[0].tirets, true);
  assert.equal(s.menaces[0].texte, '0:40');
  // sans lentille, la cible du scalpel se voit aussi (marqueur de menace, § 5.1), la Solidité non
  const sans = couchesJ2(v, { lentille: 0 }, camera(), { solidite: 1 });
  assert.equal(sans.solidite, null); assert.equal(sans.menaces.length, 1);
});

test('I4 : Solidité complète — Charnières, Fragilité, « tombe dans N pouls » par front, contours de territoire de 2 px, structures des autres souches', () => {
  const s = couchesJ2(vue(), { lentille: 2 }, camera(), { solidite: 2 });
  assert.equal(s.solidite.niveau, 'complete');
  assert.deepEqual(numeros(s.solidite), [4, 5, 6]);
  assert.equal(s.solidite.fragilite, 'Fragilité 0,42');
  // un front, une étiquette : sur la cellule de plus petit N ; le contact sans perte (255) n'écrit rien
  assert.deepEqual(s.solidite.tombe.map(e => [e.cx, e.cy, e.texte]), [[66, 52, 'Ta cellule tombe en moins de 18 s']]);   // (refondu à la décision 172 (c), point 3 : à qui elle est ; avant : « tombe dans 3 pouls »)
  // territoires : un contour par souche, trait de 2 px de sa couleur ; personne, rien
  assert.equal(TRAIT_TERRITOIRE, 2);
  assert.deepEqual(s.solidite.territoires.map(t => t.org).sort(), [1, 2]);
  assert.ok(s.solidite.territoires.every(t => t.trait === 2 && t.segments.length >= 4));
  // le Pont d'Azur, par sa puce
  assert.deepEqual(s.solidite.autres.map(a => [a.org, a.numero, a.nom]), [[2, 9, 'Pont']]);
});

test('I4 : « tombe dans N pouls » — une étiquette cachée si elle chevauche ; en portrait, seulement dès le palier × 3', () => {
  // deux fronts côte à côte : leurs étiquettes se chevauchent au palier × 1, la plus petite N reste
  const deux = vue();
  const s = couchesJ2(deux, { lentille: 2 }, camera(), { solidite: 2 });
  assert.equal(s.solidite.tombe.length, 1);
  const p = camera(369, 905);
  assert.equal(p.palier, 0);
  assert.deepEqual(couchesJ2(deux, { lentille: 2 }, p, { solidite: 2 }).solidite.tombe, [], 'portrait × 1 : rien');
  allerAuPalier(p, 1); for (let k = 0; k < 50 && p.cible; k++) animer(p, 0.1);
  assert.equal(couchesJ2(deux, { lentille: 2 }, p, { solidite: 2 }).solidite.tombe.length, 1, 'portrait × 3');
  // les étiquettes de Flux aussi : rien en portrait au palier × 1 (§ 5.7)
  const q = camera(369, 905);
  assert.equal(scene(deux, { lentille: 1 }, q).etiquettes, null);
  assert.notEqual(scene(deux, { lentille: 1 }, camera()).etiquettes, null);
});

test('I4 : sans lentille — les épingles des rivales (décompte « dans 10 s » quand elles sont télégraphiées), les épingles de Poussée et leur reste ; une plaie n\'a plus de disque', () => {
  const c = camera(), s = couchesJ2(vue(), { lentille: 0 }, c, { solidite: 2 });
  // (T2b-16, décision 244) Formes d'avant : « Morsure d'Azur dans 3 s »
  assert.deepEqual(s.epinglesRivales.map(e => [e.org, e.genre, e.texte]), [[2, 'morsure', 'Azur te mord dans 10 s'], [2, 'appel', null]]);   // (157 k) avant : « dans 10 s »
  // (refondu à la décision 182 (c) du J3 : ce que la Poussée a fait de son chemin, champ 56 ; forme d'avant : « ['30 S'] », le reste à verser)
  assert.deepEqual(s.poussees.map(e => e.texte.replaceAll('\u00a0', ' ')), ['2 cellules sur 5']);
  assert.deepEqual(couchesJ2(vue({ chemin: [] }), { lentille: 0 }, c, { solidite: 2 }).poussees, [], 'sans chemin, aucun mot');
  // (refondu, décision 208, retouche 3 du 26/12 : une plaie a sa croix, ou rien ; forme d'avant : un disque pâle de son rayon)
  assert.equal(s.cicatrices, undefined);
  const textes = [s.solidite?.fragilite, ...s.epinglesRivales.map(e => e.texte), ...s.poussees.map(e => e.texte),
    ...couchesJ2(vue(), { lentille: 2 }, c, { solidite: 2 }).solidite.tombe.map(e => e.texte), 'Fragilité 0,42'];
  for (const t of textes.filter(Boolean)) { const m = relever(t); assert.equal(m.length, 0, decrireManques(t, m)); }
});

test('I4, décision 77 (h) : une Fragilité −1 (mesure indéfinie au champ 29) n\'écrit rien, comme NaN', () => {
  const avant = TB[3];
  try {
    TB[3] = -1;
    assert.equal(couchesJ2(vue(), { lentille: 2 }, camera(), { solidite: 2 }).solidite.fragilite, null);
  } finally { TB[3] = avant; }
  assert.equal(couchesJ2(vue(), { lentille: 2 }, camera(), { solidite: 2 }).solidite.fragilite, 'Fragilité 0,42');
});
