// Lot T2b-11 (docs/v2/s1/lot-t2b-11.md), le huitième joueur neuf, nº 6 : « Une Route disparaît sans un mot. Mes deux Routes visaient le même flocon. La droite arrive, les deux épingles s'effacent. La gauche reste
// 4 cellules trop courte, et rien ne le dit. Depuis 1:50 environ, son second trait partait déjà du bras droit, sans explication. » Le cas est rejoué ici : Le détour, graine 45, ses ordres à leurs tics (son corps rejoué est celui de son relevé, case pour case, de 0:01 à la fin).
import test from 'node:test';
import assert from 'node:assert/strict';
import * as F from '../src/interface/lecteur-trame.js';
import { avancerPartie, creerPartie, mondeDe, prendreTrame, rendreTrame, soumettreJoueur } from '../src/jeu/partie.js';
import { lireLieu } from '../tools/automates/scriptes.mjs';
import { creerCamera, redimensionner, poserBoite, versMonde } from '../src/interface/camera.js';
import { ordresDans } from '../src/interface/trace-ordres.js';
import { creerRessenti } from '../src/interface/ressenti.js';
import { cheminRouteDans } from '../src/interface/route.js';
import { trameEveil, goutte, segment } from './aides/eveil-trame.mjs';
import { codeAzur } from './aides/gestes-s1.mjs';
import { relever, decrireManques } from './aides/lexique.mjs';

const net = t => t.replaceAll('\u00a0', ' '), conforme = t => { const m = relever(t); assert.deepEqual(m, [], decrireManques(t, m)); };
const ORDRES = [[1, { type: 'appeler', x: 37, y: 36, typeAppel: 'etendue' }], [41, { type: 'appeler', x: 84, y: 37, typeAppel: 'etendue' }], [331, { type: 'appeler', ordre: 'route', jalons: [[35, 55], [57, 73]] }],
  [771, { type: 'appeler', ordre: 'route', jalons: [[78, 56], [59, 76]] }], [1291, { type: 'appeler', x: 93, y: 62, typeAppel: 'etendue' }], [1491, { type: 'regler', parametre: 'cran', valeur: 2 }]];
/** Sa partie, jusqu'au tic `fin` : `lire(vue, monde)` à chaque tic. */
function rejouer(fin, lire) {
  const P = creerPartie(lireLieu('detour'), { graine: 45 }), L = F.creerLecteur(), m = mondeDe(P), O = [...ORDRES];
  while (m.tic < fin) { while (O.length > 0 && O[0][0] <= m.tic) soumettreJoueur(P, O.shift()[1]); avancerPartie(P, 1); const t = prendreTrame(P); lire(L.lire(t.buffer), m); rendreTrame(P, t.buffer); m.evenements.length = 0; }
}
/** Le premier point du trait de chaque Route posée, en cases, comme la toile le dessine. */
function departs(vue) {
  const camera = creerCamera({ largeur: 112, hauteur: 112, j2: true }); redimensionner(camera, 1400, 966); poserBoite(camera, { cx: 56, cy: 56, rayon: 50 });
  return ordresDans({}, vue, {}, camera, t => 8 * t.length).chemins.filter(c => c.genre === 'route' || c.genre === 'attente').map(c => { const p = versMonde(camera, c.xs[0], c.ys[0]); return [Math.floor(p.x), Math.floor(p.y)]; });
}

test('T2b-11 (nº 6) : son cas rejoué — le second trait de sa Route de gauche part du bras gauche, qui a passé le premier jalon, même quand le droit est plus près ; elle s\'efface quand le droit arrive, et l\'écran dit ce qui lui manque', () => {
  const R = creerRessenti(), vus = [], dits = []; let fin = null;
  rejouer(1840, vue => {
    R.trame(vue); if ([1150, 1400, 1600].includes(vue.tic)) vus.push(departs(vue));
    for (const a of R.annonces()) if (a.cle === 'route') dits.push([vue.tic, net(a.texte)]);
    if (dits.length > 0 && fin === null) fin = { proprio: Uint8Array.from(vue.proprio), W: vue.W, mots: R.modele.parees.filter(p => p.t0 === vue.tic).map(p => [p.x, p.y, net(p.texte)]) };
  });
  for (const [gauche, droite] of vus) { assert.ok(gauche[0] <= 53, `le trait de gauche part en ${gauche}`); assert.ok(droite[0] >= 60, `celui de droite en ${droite}`); }
  assert.equal(vus.length, 3); assert.equal(dits.length, 1, JSON.stringify(dits)); assert.equal(dits[0][0], 1829);
  // la vérité, refaite sans le module, à la trame où elle s'efface : les cases vides entre le bras gauche (ton corps à gauche de la case 56, sous le rocher) et ce qui est déjà au flocon (à 3 cases de la cible)
  const P = fin.proprio, moi = (x, y) => P[y * fin.W + x] === F.JOUEUR; let mieux = Infinity, ou = null;
  for (let y = 62; y < 70; y++) for (let x = 44; x < 55; x++) if (moi(x, y)) for (let v = 69; v < 78; v++) for (let u = 53; u < 62; u++) if ((u - 57) ** 2 + (v - 73) ** 2 <= 9 && moi(u, v)) { const d = Math.max(Math.abs(u - x), Math.abs(v - y)) - 1; if (d < mieux) { mieux = d; ou = [x, y]; } }
  const n = Number(/reste (\d+) cellules? trop courte/.exec(dits[0][1])[1]); assert.equal(n, mieux); assert.deepEqual(fin.mots, [[...ou, `Route finie : ${n} cellules trop courte`]]);
  assert.equal(dits[0][1], `Route finie : un autre bras est arrivé le premier. Celle-ci reste ${n} cellules trop courte.`); conforme(dits[0][1]); conforme(fin.mots[0][2]);
});

// des trames fabriquées : un cœur en (52, 30), un bras gauche qui a passé le jalon (40, 40), un bras droit jusqu'au flocon (52, 60)
const W = 104, G = [...segment(49, 30, 40, 30), ...segment(40, 31, 40, 48)], D = [...segment(55, 30, 64, 30), ...segment(64, 31, 64, 59), ...segment(54, 59, 63, 59)], FLOCON = { numero: 0, x: 52, y: 60, reste: 200, resteInitial: 299, rayon: 2 };
const ligne = (ordre, jalon, jalons) => { const l = new Array(F.OR_LARGEUR).fill(0); l[F.OR_ORDRE] = ordre; l[F.OR_JALON] = jalon; l[F.OR_NB_JALONS] = jalons.length; jalons.forEach(([x, y], k) => { l[F.OR_X1 + 2 * k] = x; l[F.OR_X1 + 2 * k + 1] = y; }); return l; };
const JALONS = [[40, 40], [52, 60]];
const lire = (tic, corps, { posee = true, evenements = [], jalon = 2, jalons = JALONS } = {}) => F.creerLecteur().lire(trameEveil({ corps: [...goutte(52, 30), ...corps], epingles: posee ? [{ numero: 4, x: jalons[jalon - 1][0], y: jalons[jalon - 1][1], t0: 100, type: 'route' }] : [], coeurs: [{ x: 52, y: 30 }], jetons: { libres: 1 },
  gisements: [FLOCON], tic, evenements, s1: { ordres: posee ? [ligne(F.TYPES_EPINGLE.route, jalon, jalons)] : [] }, j2: codeAzur(corps.length, 0) }));
const ATTEINTE = [{ type: 'intentionAtteinte', a1: 4, a2: 1, a3: 60 * W + 52 }];
function dit(avant, apres, o = {}) { const R = creerRessenti(); R.trame(lire(300, avant, o)); R.annonces(); R.trame(lire(301, apres, { ...o, posee: false, evenements: ATTEINTE, ...o.fin })); return R.annonces().filter(a => a.cle === 'route' || a.cle === 'trou').map(a => net(a.texte)); }

test('T2b-11 : arrivée par son propre bras, la Route s\'efface sans un mot ; à une cellule, le singulier ; son bras mort, la phrase sans le nombre ; levée par le joueur, rien', () => {
  const pres = [...G, ...segment(40, 49, 49, 49), ...segment(49, 50, 49, 56)], bout = [...pres, [49, 57], [50, 58]];
  assert.deepEqual(dit([...G, ...D], [...G, ...D]), ['Route finie : un autre bras est arrivé le premier. Celle-ci reste 11 cellules trop courte.'], 'de (40, 48) à (51, 59), au bord du flocon');
  assert.deepEqual(dit([...pres, ...D], [...pres, ...D]), ['Route finie : un autre bras est arrivé le premier. Celle-ci reste 3 cellules trop courte.'], 'de (49, 56) à (51, 59)');
  assert.deepEqual(dit([...bout, ...D], [...bout, ...D]), ['Route finie : un autre bras est arrivé le premier. Celle-ci reste 1 cellule trop courte.'], 'de (50, 58) à (51, 59)');
  const la = [...bout, [51, 59]]; assert.deepEqual(dit(la, la), [], 'arrivée'); assert.deepEqual(dit([...la, ...D], [...la, ...D]), [], 'les deux arrivées');
  assert.deepEqual(dit([...G, ...D], D), ['Route finie : un autre bras est arrivé le premier.'], 'son bras est mort');
  assert.deepEqual(dit([...G, ...D], [...G, ...D], { fin: { evenements: [] } }), [], 'levée');
  // une Route dont aucun jalon n'était passé : le monde ne la finit pas ; sans bras à elle, rien ne se dit de lui
  assert.deepEqual(dit([...G, ...D], [...G, ...D], { jalon: 1 }), []);
});

test('T2b-11 : le trait d\'une Route part du bras qui a passé son dernier jalon ; ce bras mort, du bras le plus près, comme avant ; avant le premier jalon, du bras le plus près', () => {
  const de = (corps, avant) => { const v = lire(300, corps), c = cheminRouteDans(v, [JALONS[1]], [], avant); return [c[0] % W, Math.floor(c[0] / W)]; }, p = 40 * W + 40;
  assert.deepEqual(de([...G, ...D], p), [40, 48]); assert.deepEqual(de([...G, ...D]), [54, 59]); assert.deepEqual(de(D, p), [54, 59]);
  // la cellule du jalon a maigri, le bras passe à côté : c'est encore lui
  assert.deepEqual(de([...G.filter(([x, y]) => x !== 40 || y !== 40), [39, 40], [41, 40], ...D], p), [40, 48]);
});
