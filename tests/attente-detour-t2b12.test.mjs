// Lot T2b-12, décision 226 (a) (docs/v2/s1/lot-t2b-12.md) : au Détour, après la dernière coupe du scalpel, la partie est gagnée dès que le flocon riche a tenu vingt secondes de suite ; sinon, la règle
// d'avant (87 b : une évaluation tenue dans la dernière fenêtre, dite à sa fin, au tic 6 290). La durée est une donnée du lieu (objectif.suite, 200 tics) ; l'objectif dit le nouveau compte.
import './aides/attente-avant-278.mjs';   // (décision 278 a, lot T2b-28) ses parties se rejouent sous l'usure où elles ont été vues ; à importer en premier
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { creerMonde, avancer, instantane, restaurer, empreinteMonde } from '../src/logique/monde.js';
import { installerRegles } from '../src/logique/regles.js';
import { creerCorps, naitre, mourir } from '../src/logique/corps.js';
import { placerCoeur } from '../src/logique/coeur.js';
import { poserGisement } from '../src/logique/sol.js';
import { installerLieu } from '../src/logique/lieux/regle.js';
import * as OBJ from '../src/logique/lieux/objectifs.js';
import { creerLecteur } from '../src/interface/lecteur-trame.js';
import { modeleHud, disposition } from '../src/interface/hud.js';
import { creerCamera, redimensionner } from '../src/interface/camera.js';
import * as A1 from '../src/interface/textes/acte1.js';
import { trameEveil, goutte } from './aides/eveil-trame.mjs';
import { rejouer } from './aides/detour-45.mjs';

const DETOUR = JSON.parse(readFileSync(new URL('../src/logique/lieux/detour.json', import.meta.url), 'utf8')), W = 40, SUITE = 200;
/** Un petit Détour : une goutte de x 3 à 14 sur le flocon riche (12, 10), son cœur en (4, 10) ; les fenêtres du vrai lieu, `suite` en plus (null : la règle d'avant). */
function scene(suite = SUITE) {
  const monde = creerMonde({ largeur: W, hauteur: 20, graine: 3 }); installerRegles(monde, { structures: false }); monde.etat.acte = 1;
  poserGisement(monde, { k: 0, x: 12, y: 10, rayon: 2, quantite: 400, richesse: 1.5, odorat: 6 });
  const a = creerCorps(monde, { nom: 'joueur', joueur: true, surcharges: { gExploratrice: 0 } }), ix = (x, y) => y * W + x;
  for (let y = 7; y <= 13; y++) for (let x = 3; x <= 14; x++) vivre(monde, a, ix(x, y));
  placerCoeur(monde, a, ix(4, 10));
  const objectif = { type: 'relie', gisement: 0, prelevements: [3599, 5399], duree: 900, une: true }; if (suite !== null) objectif.suite = suite;
  installerLieu(monde, { nom: 'detour', fin: 6300, objectif });
  return { monde, a, L: monde.etat.lieu, ix };
}
function vivre(monde, a, i) { naitre(monde, a, i, 1); monde.phi[0][i] = 0.5; monde.provision[0][i] = 0.2; }
const jusqua = (monde, t) => { while (monde.tic < t) avancer(monde); };
/** Le flocon perdu : tout ce qui est à droite de x = 9 meurt ; rendu, tout y revient. */
const lacher = r => { for (let k = r.a.n - 1; k >= 0; k--) { const i = r.a.liste[k]; if (i % W >= 9) mourir(r.monde, r.a, i); } };
const rendre = r => { for (let y = 7; y <= 13; y++) for (let x = 9; x <= 14; x++) if (r.monde.proprio[r.ix(x, y)] === 0) vivre(r.monde, r.a, r.ix(x, y)); };
/** La scène menée au tic `t`, la première fenêtre tenue. */
function apres(t, suite) { const r = scene(suite); r.monde.tic = 3590; jusqua(r.monde, 3601); r.monde.tic = 4480; jusqua(r.monde, 4501); r.monde.tic = t; return r; }
const issue = r => [r.L.issue.etat, r.L.issue.tic, r.L.issue.cause];

test('226 (a) : detour.json donne la durée, vingt secondes ; l\'objectif déclaré la porte, et rien ne s\'ajoute à l\'état ; l\'écran sait la même', () => {
  assert.equal(DETOUR.objectif.suite, SUITE); assert.equal(A1.SUITE_DETOUR, SUITE);
  const r = scene(), sans = scene(null); assert.deepEqual(r.L.objectif, { type: 'relie', exclus: [], gisement: 0, prelevements: [3599, 5399], duree: 900, une: true, suite: SUITE });
  assert.equal('suite' in sans.L.objectif, false); assert.deepEqual(Object.keys(r.L.etatObjectif), Object.keys(sans.L.etatObjectif));
});

test('226 (a) : tenu à la dernière coupe, gagné vingt secondes plus tard, au tic 5 600, pas avant ; ce qui était tenu avant la coupe ne compte pas ; sans la donnée, la fin d\'avant, 6 290', () => {
  const r = apres(5000); jusqua(r.monde, 5600); assert.deepEqual(issue(r), ['enCours', -1, null], 'pas à 5 590');
  jusqua(r.monde, 5601); assert.deepEqual(issue(r), ['gagne', 5600, 'objectif']); assert.equal(r.L.etatObjectif.progres, 1000);
  const v = apres(5000, null); jusqua(v.monde, 5700); assert.deepEqual(issue(v), ['enCours', -1, null]); v.monde.tic = 6280; jusqua(v.monde, 6291); assert.deepEqual(issue(v), ['gagne', 6290, 'objectif']);
});

test('226 (a) : perdu puis relié, le compte repart de zéro ; les vingt secondes de la première fenêtre ne gagnent rien', () => {
  const r = apres(5390); jusqua(r.monde, 5495); lacher(r); jusqua(r.monde, 5515); assert.equal(r.L.etatObjectif.progres, 500); rendre(r);
  jusqua(r.monde, 5720); assert.deepEqual(issue(r), ['enCours', -1, null], 'relié à 5 520 : pas à 5 710'); jusqua(r.monde, 5721); assert.deepEqual(issue(r), ['gagne', 5720, 'objectif']);
  const p = scene(); p.monde.tic = 3590; jusqua(p.monde, 3900); assert.deepEqual(issue(p), ['enCours', -1, null]);
});

test('226 (a) : sinon, la règle d\'avant : une évaluation tenue puis plus rien, ou tenu trop tard pour vingt secondes, gagné au tic 6 290 ; jamais tenu, perdu au tic 6 290', () => {
  const une = apres(5390); jusqua(une.monde, 5405); lacher(une); jusqua(une.monde, 5640); assert.deepEqual(issue(une), ['enCours', -1, null]); une.monde.tic = 6280; jusqua(une.monde, 6291); assert.deepEqual(issue(une), ['gagne', 6290, 'objectif']);
  const tard = apres(5390); lacher(tard); jusqua(tard.monde, 5411); tard.monde.tic = 6145; rendre(tard); jusqua(tard.monde, 6290); assert.deepEqual(issue(tard), ['enCours', -1, null]); jusqua(tard.monde, 6291); assert.deepEqual(issue(tard), ['gagne', 6290, 'objectif']);
  const non = apres(5390); lacher(non); jusqua(non.monde, 5411); non.monde.tic = 6280; jusqua(non.monde, 6291); assert.deepEqual(issue(non), ['perdu', 6290, 'objectifManque']);
});

test('226 (a) : une sauvegarde au milieu des vingt secondes reprend le compte : même fin, même empreinte', () => {
  const r = apres(5390); jusqua(r.monde, 5505); const q = scene(); restaurer(q.monde, instantane(r.monde)); jusqua(r.monde, 5601); jusqua(q.monde, 5601);
  assert.deepEqual([q.monde.etat.lieu.issue.etat, q.monde.etat.lieu.issue.tic], ['gagne', 5600]); assert.equal(empreinteMonde(q.monde), empreinteMonde(r.monde));
});

test('226 (a) : la fin que la trame dit (champ 14) : celle du lieu jusqu\'à la dernière coupe ; tenu, vingt secondes après qu\'il l\'est ; perdu, ou tenu trop tard, celle du lieu', () => {
  const r = apres(5390); jusqua(r.monde, 5399); assert.equal(OBJ.finObjectif(r.L, r.monde.tic - 1), 6300, 'avant la coupe'); jusqua(r.monde, 5401); assert.equal(OBJ.finObjectif(r.L, 5400), 5600);
  jusqua(r.monde, 5495); assert.equal(OBJ.finObjectif(r.L, 5494), 5600); lacher(r); jusqua(r.monde, 5501); assert.equal(OBJ.finObjectif(r.L, 5500), 6300, 'perdu');
  rendre(r); jusqua(r.monde, 5511); assert.equal(OBJ.finObjectif(r.L, 5510), 5710);
  const tard = apres(5390); lacher(tard); jusqua(tard.monde, 5411); tard.monde.tic = 6145; rendre(tard); jusqua(tard.monde, 6151); assert.equal(OBJ.finObjectif(tard.L, 6150), 6300, 'la partie finit avant');
  const un = scene(); un.monde.tic = 3590; jusqua(un.monde, 3701); assert.equal(OBJ.finObjectif(un.L, 3700), 6300, 'tenu après la première coupe : rien de plus à compter'); un.monde.tic = 4480; jusqua(un.monde, 4491); assert.deepEqual([un.L.etatObjectif.progres, OBJ.finObjectif(un.L, 4490)], [750, 6300], 'ni à la fin de sa fenêtre');
  const v = apres(5390, null); jusqua(v.monde, 5401); assert.equal(OBJ.finObjectif(v.L, 5400), 6300);
});

const panneau = (v, [l, h] = [1400, 966]) => {
  const c = creerCamera({ largeur: v.W, hauteur: v.H, j2: true }); redimensionner(c, l, h);
  const b = modeleHud({ vue: v, etat: {}, camera: c, disposition: disposition(l, h, { j2: true, u1: true, portraitU1: true }), notions: ['appel', 'poussee'] }).bandeau;
  return { ...b.panneau, pastilles: { ...b.panneau.pastilles }, abrege: [...b.objectif] };
};

test('226 (a) : la partie du huitième joueur neuf — « Reste relié : 0:20 » à la dernière coupe, le compte descend d\'une seconde par seconde, la barre monte ; gagnée à 9:20, soixante-neuf secondes plus tôt', () => {
  const T = new Map(); let fin = -1; rejouer(6290, v => { fin = v.tic; if (v.tic === 5390 || v.tic >= 5400) T.set(v.tic, v.tic % 10 === 0 ? { ...panneau(v), portrait: panneau(v, [390, 844]).abrege } : null); });
  assert.equal(fin, 5600); assert.equal(T.get(5390).temps, ''); assert.equal(T.get(5390).condition, 'Coupé ? Relie-le en 1:30.');
  assert.deepEqual([5400, 5410, 5500, 5590].map(t => T.get(t).temps), ['Reste relié : 0:20', 'Reste relié : 0:19', 'Reste relié : 0:10', 'Reste relié : 0:01']);
  // (vu à 390 × 844) au téléphone, « 0:11 » seul sous « Flocon riche relié après 2 prélèvements » ne disait pas jusqu'à quoi ; forme d'avant : ['0:20', '0:20']
  assert.deepEqual([5400, 5590].map(t => T.get(t).portrait[1]), ['Reste relié : 0:20', 'Reste relié : 0:01']); assert.deepEqual(T.get(5400).abrege, T.get(5400).portrait);
  const B = [5390, 5400, 5410, 5500, 5590].map(t => T.get(t).progres); for (let k = 2; k < B.length; k++) assert.ok(B[k] > B[k - 1], `${B}`); assert.ok(B[1] === 750 && B[4] >= 980 && B[4] < 1000, `${B}`);
  assert.deepEqual([T.get(5600).temps, T.get(5600).progres], ['Reste relié : 0:00', 1000], 'à la victoire');
});

test('226 (a) : relié de nouveau, la barre repart de zéro pour vingt secondes, pas du coup ; dans les dernières secondes du lieu, elle dit le même temps que le compte', () => {
  const v = (tic, fin, progres = 750) => creerLecteur().lire(trameEveil({ corps: goutte(52, 52), epingles: [], jetons: { libres: 1 }, tic, objectif: { id: 2, progres, cible: 1000, fin, gisement: 3, etape: 2 }, j2: { annonces: [[1, 3599, 5399, 5399, 3, 52, 40, 3, -1, -1, -1, 2]] } }));
  assert.deepEqual([panneau(v(6000, 6200)).temps, panneau(v(6000, 6200)).progres], ['Reste relié : 0:20', 750]); assert.deepEqual([panneau(v(6100, 6200)).temps, panneau(v(6100, 6200)).progres], ['Reste relié : 0:10', 875]);
  assert.deepEqual([panneau(v(6150, 6300)).temps, panneau(v(6150, 6300)).progres], ['Reste relié : 0:15', 813]); assert.deepEqual([panneau(v(6000, 6300, 500)).temps, panneau(v(6000, 6300, 500)).progres], ['Relie-le : 0:30', 500]); assert.equal(panneau(v(6000, 6300, 500), [390, 844]).abrege[1], 'Relie-le : 0:30');
});
