// Sprint S1, décision 162 du directeur (cahier du jalon 3, § 0.44), points (e) et (f), côté trame : l'écran sait où en est le
// cœur d'Azur. Champ 51, `vivres` (Int32 × 6, à la suite du champ 49 : 78·N + 18 080 ; la trame fait 78·N + 18 104 octets) : la
// place du cœur que vise le siège (−1 tant que le joueur n'a pas révélé sa cellule), ce qui reste à manger sous le corps qui le
// porte, les flocons qui le nourrissent, sa faim (la règle de la conduite), son rang. Événement 63, `annonceTombee`.
// Mutations qui doivent faire échouer un essai : tools/sondes/mutations-162.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as F from '../src/logique/trame-format.js';
import { creerMonde, publier } from '../src/logique/monde.js';
import { installerRegles } from '../src/logique/regles.js';
import { creerCorps, naitre, nouveauCoeur } from '../src/logique/corps.js';
import { placerCoeur, composerCorps } from '../src/logique/coeur.js';
import { poserGisement } from '../src/logique/sol.js';
import { installerLieu } from '../src/logique/lieux/regle.js';
import { chargerLieu } from '../src/logique/lieux/charger.js';
import { creerEcrivain, ecrireTrame } from '../src/logique/trame.js';
import { creerLecteur } from '../src/interface/lecteur-trame.js';
import { assiegee, vivresDuCoeur } from '../src/logique/traiter.js';
import { fabriquerTrame } from './aides/fabrique-trame.mjs';
import { lireLieu } from './aides/s1.mjs';

const OBJECTIF = { type: 'rivale', souche: 2, siege: 'sansBreche', breche: { x0: 28, y0: 1, x1: 28, y1: 2 } };

/** Azur (x 28..32, y 18..22, cœur en (30, 20)) et le joueur loin ; `flocons` : [x, y, rayon, S par cellule] ; `conduite` : la donnée du
 * lieu, 1 comme à Premier contact, null pour un lieu qui ne la donne pas. */
function scene({ flocons = [], conduite = 1, objectif = OBJECTIF } = {}) {
  const monde = creerMonde({ largeur: 120, hauteur: 60, graine: 1, notions: ['appel', 'coupe', 'morsure'] });
  installerRegles(monde, { structures: false });
  monde.etat.acte = 1;
  const joueur = creerCorps(monde, { nom: 'joueur', joueur: true }), azur = creerCorps(monde, { nom: 'azur' }), L = monde.L;
  azur.etatJ2.souche = 2; azur.etatJ2.rivale = true;
  for (const [x, y, rayon, quantite] of flocons) poserGisement(monde, { k: 0, x, y, rayon, quantite, richesse: 1.5 });
  for (let y = 18; y <= 22; y++) for (let x = 28; x <= 32; x++) naitre(monde, azur, y * L + x, 1);
  for (let y = 18; y <= 22; y++) for (let x = 4; x <= 8; x++) naitre(monde, joueur, y * L + x, 1);
  placerCoeur(monde, azur, 20 * L + 30); placerCoeur(monde, joueur, 20 * L + 6);
  if (objectif !== null) installerLieu(monde, { nom: 'contact', fin: 7200, objectif });
  if (conduite !== null) monde.etatJ2.lieu.conduite = conduite;
  monde.tic = 9; composerCorps(monde);
  const s = { monde, joueur, azur, L, ix: (x, y) => y * L + x };
  return s;
}
const vue = s => { const tampon = new ArrayBuffer(F.tailleTrame(s.monde.L, s.monde.H)), E = creerEcrivain(s.monde, [tampon]); ecrireTrame(E, 0); return creerLecteur().lire(tampon); };
const champ = s => Array.from(vue(s).vivres);

test('162 (e), trame : le champ 51 suit le champ 49, Int32 × 6, 78·N + 18 104 octets ; colonnes nommées ; fabrique puis lecteur ; docs/v2/trame.md le dit', () => {
  for (const [W, H] of [[2, 2], [104, 104], [120, 90]]) {
    // refondu à la décision 172 (c) (cahier du J3, § 0.54 : les champs 52, « Chemins des cœurs », Int32 × 9 × 4, et 53, « Portée de la Lame », Uint8 × N, suivent le champ 51 ; la trame fait 79·N + 18 248 octets) ; forme d'avant : « c = d.champs[d.champs.length - 1] »
    const d = F.disposition(W, H), N = W * H, c = d.champs.find(k => k.numero === 51);
    // refondu à la décision 194 (b et d) (cahier du J3, § 0.76 : le champ 54, « Coups du joueur sur la rivale », Int32 × 9, suit le champ 53 ; le champ 55, « Comptes du gain », Float32 × 44, le suit ; puis à la décision 182 (c), § 0.64 : le champ 56, « Chemins de la Poussée », Int32 × 30 × 2, suit le champ 55 ; la trame fait 79·N + 18 700 octets) ; forme d'avant : « assert.deepEqual(d.champs.map(k => k.numero).slice(-4), [49, 51, 52, 53]); »
    // refondu à la décision 203 (d) (cahier du J3, § 0.85 : le champ 58, « Seconds cœurs et cœur pressé », Int32 8 × 8 puis × 6, suit le champ 56 ; la trame fait 79·N + 18 980 octets) ; forme d'avant : « 54, 55, 56] », « slice(-7), [49 »
    // refondu à la décision 199 (b) (cahier du J3, § 0.81 : le champ 59, « Passages des Appels », Int32 × 18 × 6, suit le champ 56 ; la trame fait 79·N + 19 132 octets) ; forme d'avant : « assert.deepEqual(d.champs.map(k => k.numero).slice(-7), [49, 51, 52, 53, 54, 55, 56]); »
    // à la quatrième réunion (T2b-5 et T2b-1c), les deux ensemble : 58, puis 59, 79·N + 19 412 octets
    // à la réunion de T3-1 (décision 230 a : le champ 60, trajets) et de T2b-10 (décisions 218 et 224 d), les champs 57 et 61 suivent le champ 60 : 61 champs, 80·N + 20 208 octets
    // à la décision 266 (c) (lot T2b-22), le champ 63 suit le champ 61 : 62 champs, 80·N + 20 324 octets
    assert.deepEqual(d.champs.map(k => k.numero).slice(-13), [49, 51, 52, 53, 54, 55, 56, 58, 59, 60, 57, 61, 63]);
    assert.deepEqual([c.numero, c.nom, c.titre, c.decalage, c.longueur], [51, 'vivres', 'Vivres de la rivale', 78 * N + 18080, 24]);
    assert.deepEqual(c.parties.map(p => [p.nom, p.type, p.lignes, p.largeur]), [['vivres', 'Int32', 1, 6]]);
    // refondu à la décision 172 (c) (cahier du J3, § 0.54 : les champs 52, « Chemins des cœurs », Int32 × 9 × 4, et 53, « Portée de la Lame », Uint8 × N, suivent le champ 51 ; la trame fait 79·N + 18 248 octets) ; forme d'avant : « assert.equal(d.taille, 78 * N + 18104); »
    // refondu à la décision 194 (b et d) (cahier du J3, § 0.76 : le champ 54, « Coups du joueur sur la rivale », Int32 × 9, suit le champ 53 ; le champ 55, « Comptes du gain », Float32 × 44, le suit ; puis à la décision 182 (c), § 0.64 : le champ 56, « Chemins de la Poussée », Int32 × 30 × 2, suit le champ 55 ; la trame fait 79·N + 18 700 octets) ; forme d'avant : « assert.equal(d.taille, 79 * N + 18248); »
    // refondu à la décision 203 (d) (cahier du J3, § 0.85 : le champ 58, « Seconds cœurs et cœur pressé », Int32 8 × 8 puis × 6, suit le champ 56 ; la trame fait 79·N + 18 980 octets) ; forme d'avant : « 79 * N + 18700 »
    // refondu à la décision 199 (b) (cahier du J3, § 0.81 : le champ 59, « Passages des Appels », Int32 × 18 × 6, suit le champ 56 ; la trame fait 79·N + 19 132 octets) ; forme d'avant : « assert.equal(d.taille, 79 * N + 18700); »
    // à la quatrième réunion (T2b-5 et T2b-1c), les deux ensemble : 58, puis 59, 79·N + 19 412 octets
    // à la réunion de T3-1 (décision 230 a : le champ 60, trajets) et de T2b-10 (décisions 218 et 224 d), les champs 57 et 61 suivent le champ 60 : 61 champs, 80·N + 20 208 octets
    // à la décision 266 (c) (lot T2b-22), le champ 63 suit le champ 61 : 62 champs, 80·N + 20 324 octets
    assert.equal(d.taille, 80 * N + 20324);
  }
  assert.deepEqual([F.VI_X, F.VI_Y, F.VI_RESTE, F.VI_FLOCONS, F.VI_FAIM, F.VI_COEUR, F.VI_LARGEUR], [0, 1, 2, 3, 4, 5, 6]);
  assert.equal(F.EVENEMENTS.annonceTombee, 63);
  const v = creerLecteur().lire(fabriquerTrame({ W: 10, H: 6, tic: 5, s1: { vivres: [7, 3, 165, 5, 1, 0] } }));
  assert.ok(v.vivres instanceof Int32Array); assert.deepEqual(Array.from(v.vivres), [7, 3, 165, 5, 1, 0]);
  assert.deepEqual(Array.from(creerLecteur().lire(fabriquerTrame({ W: 10, H: 6, tic: 5 })).vivres), [-1, -1, -1, -1, -1, -1], 'sans description : hors de l\'objectif rivale');
  const doc = readFileSync(new URL('../docs/v2/trame.md', import.meta.url), 'utf8');
  // refondu à la décision 172 (c) (cahier du J3, § 0.54 : les champs 52, « Chemins des cœurs », Int32 × 9 × 4, et 53, « Portée de la Lame », Uint8 × N, suivent le champ 51 ; la trame fait 79·N + 18 248 octets) ; forme d'avant : « for (const mot of ['`vivres`', '18 080 + 78N', '| annonceTombee | 63 |', '18 104 octets']) assert.ok(doc.includes(mot), `trame.md dit ${mot}`); »
  // refondu à la décision 194 (b et d) (cahier du J3, § 0.76 : le champ 54, « Coups du joueur sur la rivale », Int32 × 9, suit le champ 53 ; le champ 55, « Comptes du gain », Float32 × 44, le suit ; puis à la décision 182 (c), § 0.64 : le champ 56, « Chemins de la Poussée », Int32 × 30 × 2, suit le champ 55 ; la trame fait 79·N + 18 700 octets) ; forme d'avant : « for (const mot of ['`vivres`', '18 080 + 78N', '| annonceTombee | 63 |', '18 248 octets']) assert.ok(doc.includes(mot), `trame.md dit ${mot}`); »
  // refondu à la décision 203 (d) (cahier du J3, § 0.85 : le champ 58, « Seconds cœurs et cœur pressé », Int32 8 × 8 puis × 6, suit le champ 56 ; la trame fait 79·N + 18 980 octets) ; forme d'avant : « '18 700 octets']) assert »
  // à la réunion de T3-1 (décision 230 a : le champ 60, trajets) et de T2b-10 (décisions 218 et 224 d), les champs 57 et 61 suivent le champ 60 : 61 champs, 80·N + 20 208 octets
  // à la décision 266 (c) (lot T2b-22), le champ 63 suit le champ 61 : 62 champs, 80·N + 20 324 octets
  for (const mot of ['`vivres`', '18 080 + 78N', '| annonceTombee | 63 |', '20 324 octets']) assert.ok(doc.includes(mot), `trame.md dit ${mot}`);
});

test('162 (e), trame : le reste sous le corps du cœur, les flocons qui le nourrissent, et sa place seulement une fois vue', () => {
  // deux flocons : (29, 20) rayon 1, 5 cellules à 10 S sous elle ; (60, 20), loin d'elle
  const s = scene({ flocons: [[29, 20, 1, 10], [60, 20, 1, 40]] }), { monde, joueur, ix } = s;
  assert.deepEqual(champ(s), [-1, -1, 50, 1, 1, 0], 'cœur caché : pas de place, mais ce qu\'il mange (la règle du siège ne lit pas le masque)');
  joueur.revele[ix(30, 20)] = 1;
  assert.deepEqual(champ(s), [30, 20, 50, 1, 1, 0]);
  // un reste de moins d'une unité ne se lit jamais 0 : 0 veut dire « son cœur ne mange plus »
  for (let i = 0; i < monde.N; i++) if (monde.gisement[i] === 1) monde.reserve[0][i] = i === ix(29, 20) ? 0.25 : 0;
  assert.deepEqual(champ(s).slice(2, 4), [1, 1]);
  monde.reserve[0][ix(29, 20)] = 0;
  assert.deepEqual(champ(s).slice(2, 4), [0, 0]);
  assert.equal(assiegee(monde, s.azur), true, 'reste 0 : assiégée, la même règle');
});

test('162 (e), trame : un lambeau délié sur un flocon ne compte pas dans les vivres du cœur ; vivresDuCoeur et assiegee disent la même chose', () => {
  const s = scene({ flocons: [[40, 20, 2, 10]] }), { monde, azur, ix } = s;
  for (let y = 19; y <= 21; y++) for (let x = 39; x <= 41; x++) naitre(monde, azur, ix(x, y), 1);
  monde.tic = 9; composerCorps(monde);
  assert.deepEqual(champ(s).slice(2, 4), [0, 0], 'le lambeau mange seul');
  for (let x = 33; x <= 38; x++) naitre(monde, azur, ix(x, 20), 1);
  composerCorps(monde);
  assert.deepEqual(champ(s).slice(2, 4), [100, 1], 'relié : 9 cellules du lambeau et la dernière du pont, à 10 S');
  const sortie = new Int32Array(2); vivresDuCoeur(monde, azur, ix(30, 20), sortie);
  assert.deepEqual([...sortie], [100, 1]);
});

test('162 (e), trame : le cœur montré est celui que le joueur presse le plus ; sinon le moins nourri', () => {
  const s = scene({ flocons: [[29, 20, 1, 10], [50, 20, 2, 10]] }), { monde, joueur, azur, ix } = s;
  for (let y = 19; y <= 21; y++) for (let x = 49; x <= 51; x++) naitre(monde, azur, ix(x, y), 1);
  azur.etat.coeurs.push(nouveauCoeur(monde.K, ix(50, 20), azur.etat.coeurs[0].prochain, 0)); composerCorps(monde); joueur.revele.fill(1);
  assert.deepEqual(champ(s), [30, 20, 50, 1, 1, 0], 'le premier est le moins nourri (50 S contre 90)');
  Object.assign(monde.etatJ2.mercis[0], { coeur: 1, org: azur.id, attaquant: 1, compte: 2, fin: -1 });
  assert.deepEqual(champ(s), [50, 20, 90, 2, 1, 1], 'pressé 2 s : c\'est lui');
  // le premier pressé : il reste montré, un cœur que rien ne presse ne prend pas sa place
  monde.etatJ2.mercis[0].coeur = 0;
  assert.deepEqual(champ(s), [30, 20, 50, 1, 1, 0], 'le premier, pressé 2 s');
});

test('162 (e), trame : la faim est celle de la règle, à 200 S ou moins ; −1 partout sans la donnée `conduite` (second amendement) et hors de l\'objectif rivale', () => {
  const faim = (quantite, conduite) => champ(scene({ flocons: [[29, 20, 1, quantite]], conduite }))[F.VI_FAIM];
  assert.deepEqual([faim(41, 1), faim(40, 1)], [0, 1], '205 S : non ; 200 S : oui');
  for (const conduite of [null, 0]) assert.deepEqual(champ(scene({ flocons: [[29, 20, 1, 40]], conduite })), [-1, -1, -1, -1, -1, -1], `conduite ${conduite} : l'écran d'avant`);
  assert.deepEqual(champ(scene({ flocons: [[29, 20, 1, 10]], objectif: null })), [-1, -1, -1, -1, -1, -1]);
  assert.deepEqual(champ(scene({ flocons: [[29, 20, 1, 10]], objectif: { type: 'flocons', n: 2, exclus: [] } })), [-1, -1, -1, -1, -1, -1]);
  // sans Azur vivante : rien à dire non plus
  const s = scene({ flocons: [[29, 20, 1, 10]] }); s.azur.etat.coeurs.length = 0;
  assert.equal(champ(s)[F.VI_COEUR], -1);
});

test('162 (f), trame : annonceTombee porte l\'organisme, la cellule et le genre', () => {
  const s = scene();
  publier(s.monde, 'annonceTombee', { org: s.azur.id, x: 10, y: 18, genre: F.GENRES_INTENTION.coupeEtrangere });
  const E = Array.from(vue(s).evenements), k = [0, 1, 2, 3].findIndex(r => E[4 * r] === 63);
  assert.ok(k >= 0, 'dans la trame');
  assert.deepEqual(E.slice(4 * k + 1, 4 * k + 4), [s.azur.id, 18 * s.L + 10, F.GENRES_INTENTION.coupeEtrangere]);
});

test('162 (e), trame : Premier contact, graine 1 — au départ, le cœur d\'Azur mange sur le flocon 3 et se cache', () => {
  const monde = chargerLieu(lireLieu('contact'), { graine: 1 });
  const v = champ({ monde });
  assert.deepEqual([v[F.VI_X], v[F.VI_Y]], [-1, -1]);
  assert.ok(v[F.VI_RESTE] > 200, `encore ${v[F.VI_RESTE]} S`);
  assert.equal(v[F.VI_FLOCONS], 1 << (monde.gisement[92 + 57 * monde.L] - 1));
  assert.equal(v[F.VI_FAIM], 0);
});
