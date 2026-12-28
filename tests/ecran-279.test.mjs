// Lot T3-6, décisions 279 (d) et 265 (d) du J3 (docs/v2/s1/lot-t3-6.md, « Ce que l'écran promet ») : ce que trois joueurs neufs ont lu de faux à La moisson. Un rond plein sans qu'il ait rien fait ; « 120 S restent » pour une
// réserve de P ; « cible (26, 32) » ; l'épingle de Carmin qui prenait le doigt posé sur sa colonie ; un prévu au dixième là où la mesure n'est juste qu'à peu près. Mutations : tools/sondes/mutations-t36.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { creerLecteur, GI_LARGEUR, GI_LIGNES, GI_NUMERO, GI_X, GI_Y, GI_RESTE, GI_RESTE_INITIAL, GI_TENU_RAYON, IA_LARGEUR, IA_ORG, IA_GENRE, IA_X, IA_Y, IA_CIBLE, GENRES_INTENTION, JOUEUR, RE_LARGEUR, RE_CRAN, RE_COLONIE, RE_PREVU } from '../src/interface/lecteur-trame.js';
import { modeleHud, disposition, feuilleDe, carteDe } from '../src/interface/hud.js';
import { creerCamera, redimensionner, versEcran } from '../src/interface/camera.js';
import { ecranDuLieu } from '../src/jeu/page.js';
import { selectionnerJ2 } from '../src/interface/selection.js';
import { carteLectureU1 } from '../src/interface/textes/eveil.js';
import { feuilleGisement } from '../src/interface/textes/acte2.js';
import { feuilleEpingleRivale } from '../src/interface/textes/acte1.js';
import { creerPartie, prendreTrame, avancerPartie } from '../src/jeu/partie.js';
import { lireLieu } from '../tools/automates/scriptes.mjs';

const net = t => t.replace(/[\u00a0\u202f]/g, ' '), HAUT = 7, RAYON = 2;
/** La moisson à son départ ; `tient` : son corps couvre la colonie du haut. */
function vue({ tient = false } = {}) {
  const P = creerPartie(lireLieu('carmin'), { graine: 113 }); avancerPartie(P, 1); const v = creerLecteur().lire(prendreTrame(P).buffer), G = v.gisements, x = 20, y = 32; let r = 0; while (G[r * GI_LARGEUR + GI_NUMERO] >= 0) assert.ok(++r < GI_LIGNES);
  const b = r * GI_LARGEUR; G[b + GI_NUMERO] = HAUT; G[b + GI_X] = x; G[b + GI_Y] = y; G[b + GI_RESTE] = 100; G[b + GI_TENU_RAYON] = 2 * RAYON;   // (cachée au départ : vue ici)
  if (tient) { G[b + GI_TENU_RAYON] = 2 * RAYON + 1; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if (dx * dx + dy * dy <= 4) v.proprio[(y + dy) * v.W + x + dx] = JOUEUR; }
  const q = r * RE_LARGEUR; v.retenue[q + RE_CRAN] = 2; v.retenue[q + RE_COLONIE] = 80; v.retenue[q + RE_PREVU] = 5.23;
  return { v, x, y, r };
}
/** Une épingle de Carmin : son Appel, ou la coupe qui vise ton corps. */
function epingler(v, x, y, genre, cible) { const T = v.intentionsAutres; T.fill(0, 0, IA_LARGEUR); T[IA_ORG] = 2; T[IA_GENRE] = genre; T[IA_X] = x; T[IA_Y] = y; T[IA_CIBLE] = cible; }

test('279 (d) : un rond se remplit quand tu tiens la colonie et qu\'elle passe 60 P, pas quand elle est seulement vue', () => {
  const d = disposition(1400, 966, { j2: true, u1: true }), camera = creerCamera({ largeur: 114, hauteur: 114, j2: true }); redimensionner(camera, 1400, 966);
  const faites = o => modeleHud({ vue: vue(o).v, camera, disposition: d, lieuEcran: ecranDuLieu(lireLieu('carmin')) }, {}).bandeau.panneau.pastilles;
  assert.deepEqual([faites({}).faites, faites({}).total], [0, 2]); assert.equal(faites({ tient: true }).faites, 1);
});

test('279 (d) : au survol, une réserve de P se compte en P, un flocon de sucre en S', () => {
  const f = { reste: 120, resteInitial: 120, debit: 3, tenu: false, distance: 4 };
  assert.deepEqual(carteLectureU1({ flocon: { ...f, lettre: 'P' } }).slice(0, 2).map(net), ['Flocon petit, pas tenu : 120 P restent', '3 P par pouls']);
  assert.deepEqual(carteLectureU1({ flocon: f }).slice(0, 2).map(net), ['Flocon petit, pas tenu : 120 S restent', '3 S par pouls']);
  // et sur la vraie page : la même colonie sous la souris
  const { v, x, y } = vue(), L = 1400, d = disposition(L, 966, { j2: true, u1: true }), camera = creerCamera({ largeur: v.W, hauteur: v.H, j2: true }); redimensionner(camera, L, 966); v.gisements[v.gisements.lastIndexOf(100) + GI_RESTE_INITIAL - GI_RESTE] = 100;
  const p = versEcran(camera, x + 0.5, y + 0.5), c = carteDe(v, { x: p.x, y: p.y }, camera, d); assert.match(net(c.lignes.join(' / ')), /: 100 P restent \/ 0 P par pouls/);
});

test('265 (d) : le doigt sur ta colonie ouvre ta colonie, même sous l\'épingle de Carmin ; la coupe à parer reste devant ; sans toi sur la colonie, l\'épingle d\'abord', () => {
  // le cas du joueur neuf : 390 px, 3,4 px par cellule, l'épingle à six cellules du centre
  const { v, x, y } = vue({ tient: true }), premier = (w, dx) => selectionnerJ2(w, x + dx, y + 0.5, 3.4, 14).candidats[0].genre;
  epingler(v, x + 6, y, GENRES_INTENTION.appelEtendue, 0); assert.equal(premier(v, 1.5), 'gisement'); assert.equal(premier(v, 6), 'epingleRivale', 'sur l\'épingle même, l\'épingle');
  epingler(v, x + 6, y, GENRES_INTENTION.coupeEtrangere, -JOUEUR); assert.equal(premier(v, 1.5), 'epingleRivale');
  const s = vue(); epingler(s.v, x + 6, y, GENRES_INTENTION.appelEtendue, 0); assert.equal(premier(s.v, 1.5), 'epingleRivale');
});

test('défaut 14 : la fiche d\'une épingle de Carmin ne donne plus de coordonnées', () => {
  assert.equal(net(feuilleEpingleRivale({ souche: 3, genre: GENRES_INTENTION.appelEtendue, x: 26, y: 32 }).vu[0]), 'Appel de Carmin');
});

test('exigence du directeur sur [Piller] : colonie entière et seul dessus, le prévu au dixième ; sinon « environ », en P entiers', () => {
  const g = { reste: 100, colonie: 80, cran: 2, prevu: 5.23, equilibre: 60, epuisement: -1 };
  assert.equal(net(feuilleGisement(g).pourquoi[0]), 'Retenue Piller : prévu 5,2 P par pouls.'); assert.equal(net(feuilleGisement({ ...g, environ: true }).pourquoi[0]), 'Retenue Piller : environ 5 P par pouls.');
  const dit = v => net(feuilleDe(v, { genre: 'gisement', numero: HAUT }, { notions: ['appel', 'retenue'] }).pourquoi[0]), { v, x, y, r } = vue({ tient: true }); assert.doesNotMatch(dit(v), /environ/);
  v.proprio[y * v.W + x + 2] = 2; assert.match(dit(v), /environ/); v.retenue[r * RE_LARGEUR + RE_CRAN] = 1; assert.doesNotMatch(dit(v), /environ/, 'seul [Piller] a été mesuré');
});
