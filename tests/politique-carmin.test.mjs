// Le Scripté de Carmin, src/interface/automates/politique-carmin.js (cahier du jalon 3, partie 4 § 3.1 « Lieu 5, Carmin »,
// « Scripté » et « Parade écrite contre le défi », § 2.6 « Scripté de lieu » ; J3-64 ; lot L3, tâche 2). Points éprouvés :
//   (1) les options nommées (parade, jardinier, sansCiterne, cran) et leurs refus ;
//   (2) le tic 0 de Carmin (graine 1, la vraie trame) : regler garde à la Garde Moyenne, un Appel d'étendue au centre de la
//       tache de C1 (gisement 7, caché), puis un Appel sur G1 ; aucun refus à l'exécution ;
//   (3) étape 1 : C1 révélée sous l'épingle d'étendue de sa tache, l'épingle remplacée par l'Appel de gisement ; C2 et G3
//       Appelés seulement quand C1 est tenue ; un gisement tenu n'est plus Appelé ;
//   (4) étapes 2 et 7 : la Retenue au cran de l'option sur une colonie tenue (rien si le champ 38 y est déjà, rien sur une
//       colonie révélée non tenue) ; l'antibiotique annoncé sur une colonie (numéro du monde) : cran 0 sur elle, et sur
//       elle seule ;
//   (5) étape 4 : vouer le site mûr qui offre la Citerne près d'une colonie (12 cellules) ; un site loin attend 5:00 ; rien
//       sous sansCiterne, ni tant qu'une Citerne vit ; une Citerne étiolée en laisse vouer une autre ; un site sans la carte
//       Citerne, jamais ;
//   (6) étape 6 : le raid vu (champ 24, genre raid) — Appel de gisement sur C2, pousser son épingle à t_A + 180, mordre la
//       cellule de Carmin la plus proche de l'épingle du raid à t_A + 240, une fois chacun ; rien sous parade false ni
//       jardinier ;
//   (7) étape 5 : avant 6:00, un Pont près de C2 tenue : un Appel d'étendue à 8 cellules du pont, du côté opposé à Carmin,
//       une fois ; rien après 6:00 ;
//   (8) étape 8 : après 9:00, rendre une structure près d'un gisement vide, une fois ; rien avant, rien près d'un gisement
//       plein ;
//   (9) la pioche ouverte : la carte 0, même hors des fins de pouls ; rien hors du tic 0 et des fins de pouls ;
//   (10) partie réelle (graine 1, 1 900 tics) : le Scripté est connu de tools/automates/scriptes.mjs ; décisions au tic 0,
//       aux fins de pouls et aux pioches seulement.
// Mutations qui doivent faire échouer ces essais : l'antibiotique lu sur le numéro du lieu (AN_CIBLE sans − 1) ; C2 Appelée
// avant que C1 soit tenue ; le seuil de 5:00 lu à 6:00 ; la distance de colonie à 15 ; la Citerne étiolée comptée vivante ;
// le pousser à t_A + 120 ; la Morsure sur la cellule de Carmin la plus loin ; le détour du côté de Carmin ; le rendre
// avant 9:00 ; la pioche ignorée hors des fins de pouls (sonde tools/sondes/mutations-l32.mjs).
import test from 'node:test';
import assert from 'node:assert/strict';
import { fabriquerTrame } from './aides/fabrique-trame.mjs';
import { creerLecteur } from '../src/interface/lecteur-trame.js';
import { distancesCorps } from '../src/interface/vue-ecran.js';
import * as PC from '../src/interface/automates/politique-carmin.js';
import { SCRIPTES, creerScripteLieu } from '../tools/automates/scriptes.mjs';
import { creerPartie, prendreTrame, rendreTrame, avancerPartie, evenements, soumettreJoueur } from '../src/jeu/partie.js';
import { lieuCarmin } from '../tools/verif-carmin.mjs';
import { GENRES_INTENTION, GENRES_ANNONCE, VOCATIONS_SITE, ETATS_SITE, TYPES_STRUCTURE } from '../src/logique/trame-format.js';

const { politiqueCarmin, creerMemoireCarmin, C1, C2, G1, G3, CARMIN, GARDE_MOYENNE, DIST_COLONIE, TIC_CITERNE, TIC_PARADE, DETOUR_PONT, TIC_RENDRE, DELAI_POUSSER, DELAI_MORDRE } = PC;
const lecteur = creerLecteur();
const W = 120, H = 120;

// une trame fabriquée de Carmin : bords en murs, le joueur en disque autour de (22, 57), Carmin autour de (90, 57) ;
// `o` complète la description (gisements, taches, épingles, jetons, j2, j3, structures)
function proprio({ carmin = [[90, 57, 4]] } = {}) {
  const P = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x;
    if (x === 0 || y === 0 || x === W - 1 || y === H - 1) P[i] = 255;
    else if ((x - 22) ** 2 + (y - 57) ** 2 <= 9) P[i] = 1;
    else for (const [cx, cy, r] of carmin) if ((x - cx) ** 2 + (y - cy) ** 2 <= r * r) P[i] = CARMIN;
  }
  return P;
}
function vueDe({ tic = 59, carmin, ...o } = {}) {
  const t = fabriquerTrame({ W, H, tic, proprio: proprio({ carmin }), coeurs: [{ x: 22, y: 57 }], jetons: { libres: o.libres ?? 2 }, ...o });
  return lecteur.lire(t);
}
const decider = (vue, m) => { const s = []; const n = politiqueCarmin(vue, null, s, m); assert.equal(n, s.length); return s; };
const sans = (s, ...types) => s.filter(c => !types.includes(c.type));
const ligneSite = ({ x, y, etat = ETATS_SITE.mur, vocation = 0, cartes = [VOCATIONS_SITE.citerne, 0, 0] }) => [0, 0, x, y, 10, vocation, etat, 0, ...cartes];
const memoireVue = (o = {}) => { const m = creerMemoireCarmin(o); m.debut = true; return m; };   // (le regler du tic 0 déjà fait)

test('politique-carmin (1) : options nommées parade, jardinier, sansCiterne, cran ; une valeur hors de son domaine ou une option inconnue lèvent une RangeError', () => {
  const m = creerMemoireCarmin();
  assert.deepEqual([m.parade, m.jardinier, m.sansCiterne, m.cran], [true, false, false, 1]);
  assert.equal(creerMemoireCarmin({ jardinier: true }).parade, false, 'le jardinier ne pare pas');
  assert.equal(creerMemoireCarmin({ cran: 0, sansCiterne: true }).cran, 0);
  for (const o of [{ cran: 3 }, { cran: '1' }, { parade: 'oui' }, { jardinier: 1 }, { sansCiterne: null }, { ambition: 0 }]) assert.throws(() => creerMemoireCarmin(o), RangeError, JSON.stringify(o));
  assert.deepEqual([C1, C2, G1, G3, CARMIN, GARDE_MOYENNE, DIST_COLONIE, TIC_CITERNE, TIC_PARADE, DETOUR_PONT, TIC_RENDRE, DELAI_POUSSER, DELAI_MORDRE], [7, 8, 1, 3, 2, 0.6, 12, 3000, 3600, 8, 5400, 180, 240]);
});

test('politique-carmin (2) : le tic 0 de Carmin (graine 1) — regler garde Moyenne, Appel d\'étendue au centre de la tache de C1, puis Appel sur G1 ; aucun refus', () => {
  const P = creerPartie(lieuCarmin(), { graine: 1 });
  avancerPartie(P, 1);
  evenements(P);
  const t = prendreTrame(P), vue = lecteur.lire(t.buffer), d = distancesCorps(vue, new Int32Array(vue.N));
  assert.equal(vue.tic, 0);
  assert.equal(PC.cibleGisement(vue, C1).type, 'etendue', 'C1 cachée au tic 0');
  const m = creerMemoireCarmin(), s = [];
  const n = politiqueCarmin(vue, d, s, m);
  const c1 = PC.cibleGisement(vue, C1), g1 = PC.cibleGisement(vue, G1);
  rendreTrame(P, t.buffer);
  assert.deepEqual(s.slice(0, n), [
    { type: 'regler', parametre: 'garde', valeur: GARDE_MOYENNE },
    { type: 'appeler', x: c1.x, y: c1.y, typeAppel: 'etendue' },
    { type: 'appeler', x: g1.x, y: g1.y, typeAppel: g1.type },
  ]);
  for (const c of s) soumettreJoueur(P, c);
  avancerPartie(P, 2);
  assert.deepEqual(evenements(P).filter(e => e.type === 'refus'), []);
});

test('politique-carmin (3) : C1 révélée sous l\'épingle d\'étendue de sa tache — remplacée par l\'Appel de gisement ; C2 et G3 attendent C1 tenue ; un gisement tenu n\'est plus Appelé', () => {
  const gC1 = { numero: C1, x: 20, y: 32, reste: 120 }, gC2 = { numero: C2, x: 46, y: 92, reste: 120 }, gG3 = { numero: G3, x: 57, y: 57, reste: 1404 };
  // l'épingle d'étendue sur le centre de la tache de C1 (24, 36), à 5,7 cellules du gisement
  let s = decider(vueDe({ gisements: [gC1, gC2, gG3], epingles: [{ numero: 4, x: 24, y: 36, type: 'etendue' }], libres: 1 }), memoireVue());
  assert.deepEqual(s.find(c => c.type === 'remplacer'), { type: 'remplacer', epingle: 4, x: 20, y: 32 });
  assert.ok(!s.some(c => (c.type === 'appeler' || c.type === 'remplacer') && ((c.x === 46 && c.y === 92) || (c.x === 57 && c.y === 57))), 'C2 et G3 avant C1 tenue');
  // C1 tenue : C2 puis G3 (deux jetons)
  s = decider(vueDe({ gisements: [{ ...gC1, tenu: 1 }, gC2, gG3], libres: 2 }), memoireVue());
  const appels = s.filter(c => c.type === 'appeler');
  assert.deepEqual(appels.map(c => [c.x, c.y, c.typeAppel]), [[46, 92, 'gisement'], [57, 57, 'gisement']], 'C2 puis G3 dès C1 tenue');
  assert.ok(!appels.some(c => c.x === 20 && c.y === 32), 'C1 tenue n\'est plus Appelée');
});

test('politique-carmin (4) : la Retenue au cran de l\'option sur une colonie tenue ; l\'antibiotique annoncé sur une colonie (numéro du monde) la met au cran 0, elle seule', () => {
  const gis = [{ numero: C1, x: 20, y: 32, reste: 120, tenu: 1 }, { numero: C2, x: 46, y: 92, reste: 120 }];
  const re = cran => [[cran, -1, 100], [2, -1, 120]];
  let s = decider(vueDe({ gisements: gis, j3: { retenue: re(2) } }), memoireVue());
  assert.deepEqual(s.filter(c => c.type === 'retenue'), [{ type: 'retenue', gisement: C1, cran: 1 }], 'C1 tenue au cran 1 ; C2 révélée non tenue : rien');
  s = decider(vueDe({ gisements: gis, j3: { retenue: re(1) } }), memoireVue());
  assert.deepEqual(s.filter(c => c.type === 'retenue'), [], 'déjà au cran 1');
  s = decider(vueDe({ gisements: gis, j3: { retenue: re(2) } }), memoireVue({ cran: 0 }));
  assert.deepEqual(s.filter(c => c.type === 'retenue'), [{ type: 'retenue', gisement: C1, cran: 0 }]);
  // l'antibiotique sur C2 (monde 9) : C1 garde son cran ; sur C1 (monde 8) : C1 au cran 0
  const ann = cible => ({ j2: { annonces: [[GENRES_ANNONCE.antibiotique, 3600, 5400, 5700, cible]] } });
  const gis2 = [gis[0], { ...gis[1], tenu: 1 }];
  s = decider(vueDe({ gisements: gis2, j3: { retenue: [[1, 4, 100], [1, 4, 100]] }, ...ann(C2 + 1) }), memoireVue());
  assert.deepEqual(s.filter(c => c.type === 'retenue'), [{ type: 'retenue', gisement: C2, cran: 0 }]);
  const m = memoireVue();
  s = decider(vueDe({ gisements: gis2, j3: { retenue: [[1, 4, 100], [1, 4, 100]] }, ...ann(C1 + 1) }), m);
  assert.deepEqual(s.filter(c => c.type === 'retenue'), [{ type: 'retenue', gisement: C1, cran: 0 }]);
  s = decider(vueDe({ tic: 119, gisements: gis2, j3: { retenue: [[1, 4, 100], [1, 4, 100]] } }), m);
  assert.deepEqual(s.filter(c => c.type === 'retenue'), [{ type: 'retenue', gisement: C1, cran: 0 }], 'jusqu\'à la fin, l\'annonce passée');
});

test('politique-carmin (5) : la Citerne — le site mûr près d\'une colonie ; un site loin attend 5:00 ; rien sous sansCiterne ni tant qu\'une Citerne vit ; étiolée, une autre ; sans la carte, jamais', () => {
  const gis = [{ numero: C1, x: 20, y: 32, reste: 120, tenu: 1 }];
  const vouer = (tic, sites, o = {}) => decider(vueDe({ tic, gisements: gis, j3: { sitesOrgane: sites, retenue: [[1, 4, 100]] } }), memoireVue(o)).filter(c => c.type === 'vouer');
  const pres = ligneSite({ x: 28, y: 38 }), loin = ligneSite({ x: 70, y: 70 }), bord = ligneSite({ x: 20 + DIST_COLONIE, y: 32 }), hors = ligneSite({ x: 21 + DIST_COLONIE, y: 32 });
  assert.deepEqual(vouer(1259, [pres]), [{ type: 'vouer', site: 0, carte: 'citerne' }]);
  assert.deepEqual(vouer(1259, [loin, bord]), [{ type: 'vouer', site: 1, carte: 'citerne' }], 'à 12 cellules : près');
  assert.deepEqual(vouer(1259, [loin, hors]), [], 'à 13 cellules, avant 5:00 : rien');
  assert.deepEqual(vouer(TIC_CITERNE - 1, [loin]), [], 'avant 5:00');
  assert.deepEqual(vouer(TIC_CITERNE + 59, [loin]), [{ type: 'vouer', site: 0, carte: 'citerne' }], 'après 5:00, tout site mûr');
  assert.deepEqual(vouer(1259, [pres], { sansCiterne: true }), []);
  const vive = ligneSite({ x: 50, y: 50, etat: ETATS_SITE.construction, vocation: VOCATIONS_SITE.citerne });
  const etiolee = ligneSite({ x: 50, y: 50, etat: ETATS_SITE.etiole, vocation: VOCATIONS_SITE.citerne });
  assert.deepEqual(vouer(1259, [vive, pres]), [], 'une Citerne vit');
  assert.deepEqual(vouer(1259, [etiolee, pres]), [{ type: 'vouer', site: 1, carte: 'citerne' }], 'étiolée : une autre');
  assert.deepEqual(vouer(TIC_CITERNE + 59, [ligneSite({ x: 28, y: 38, cartes: [VOCATIONS_SITE.sphincter, VOCATIONS_SITE.relais, 0] })]), [], 'sans la carte Citerne');
});

test('politique-carmin (6) : le raid — Appel de gisement sur C2, pousser à t_A + 180, mordre la cellule de Carmin la plus proche de l\'épingle du raid à t_A + 240, une fois chacun ; rien sous parade false ni jardinier', () => {
  const tA = 3600, raid = { j2: { intentionsAutres: [[CARMIN, GENRES_INTENTION.raid, 50, 80, 1, tA + 180]] } };
  const carmin = [[90, 57, 4], [56, 82, 2]];   // une poche de Carmin près de l'épingle du raid (50, 80)
  const gis = [{ numero: C1, x: 20, y: 32, reste: 120, tenu: 1 }, { numero: C2, x: 46, y: 92, reste: 120 }];
  const m = memoireVue();
  let s = decider(vueDe({ tic: tA + 59, carmin, gisements: gis, ...raid, libres: 1 }), m);
  assert.deepEqual(sans(s, 'retenue'), [{ type: 'appeler', x: 46, y: 92, typeAppel: 'gisement' }]);
  const ep = { epingles: [{ numero: 6, x: 46, y: 92, type: 'gisement' }] };
  s = decider(vueDe({ tic: tA + DELAI_POUSSER - 61, carmin, gisements: gis, ...raid, ...ep, libres: 1 }), m);
  assert.deepEqual(sans(s, 'retenue'), [], 'avant t_A + 180');
  s = decider(vueDe({ tic: tA + DELAI_POUSSER - 1, carmin, gisements: gis, ...raid, ...ep, libres: 1 }), m);
  assert.deepEqual(sans(s, 'retenue'), [{ type: 'pousser', epingle: 6 }]);
  s = decider(vueDe({ tic: tA + DELAI_MORDRE - 1, carmin, gisements: gis, ...raid, ...ep, libres: 1 }), m);
  assert.deepEqual(sans(s, 'retenue'), [{ type: 'mordre', cible: CARMIN, x: 54, y: 82 }], 'la cellule de Carmin la plus proche de (50, 80)');
  s = decider(vueDe({ tic: tA + DELAI_MORDRE + 59, carmin, gisements: gis, ...raid, ...ep, libres: 1 }), m);
  assert.deepEqual(sans(s, 'retenue'), [], 'une fois chacun');
  for (const o of [{ parade: false }, { jardinier: true }]) {
    const m2 = memoireVue(o);
    assert.deepEqual(sans(decider(vueDe({ tic: tA + 59, carmin, gisements: gis, ...raid, libres: 1 }), m2), 'retenue'), [{ type: 'appeler', x: 46, y: 92, typeAppel: 'gisement' }], `${JSON.stringify(o)} : l'Appel de l'étape 1 seul`);
    assert.deepEqual(sans(decider(vueDe({ tic: tA + DELAI_POUSSER - 1, carmin, gisements: gis, ...raid, ...ep, libres: 1 }), m2), 'retenue'), [], JSON.stringify(o));
    assert.deepEqual(sans(decider(vueDe({ tic: tA + DELAI_MORDRE - 1, carmin, gisements: gis, ...raid, ...ep, libres: 1 }), m2), 'retenue'), [], JSON.stringify(o));
  }
});

test('politique-carmin (7) : avant 6:00, un Pont près de C2 tenue — un Appel d\'étendue à 8 cellules du pont, du côté opposé à Carmin, une fois ; rien après 6:00', () => {
  const gis = [{ numero: C1, x: 20, y: 32, reste: 120, tenu: 1 }, { numero: C2, x: 46, y: 92, reste: 120, tenu: 1 }];
  const st = { structures: [{ numero: 11, t: TYPES_STRUCTURE.pont, x: 50, y: 84 }] }, carmin = [[50, 64, 4]];
  const m = memoireVue();
  let s = decider(vueDe({ tic: 2459, carmin, gisements: gis, ...st, libres: 1, j3: { retenue: [[1, 4, 100], [1, 4, 100]] } }), m);
  assert.deepEqual(s, [{ type: 'appeler', x: 50, y: 84 + DETOUR_PONT, typeAppel: 'etendue' }], 'Carmin au nord du pont : le détour au sud');
  s = decider(vueDe({ tic: 2519, carmin, gisements: gis, ...st, libres: 1, j3: { retenue: [[1, 4, 100], [1, 4, 100]] } }), m);
  assert.deepEqual(s, [], 'une fois par pont');
  s = decider(vueDe({ tic: TIC_PARADE + 59, carmin, gisements: gis, ...st, libres: 1, j3: { retenue: [[1, 4, 100], [1, 4, 100]] } }), memoireVue());
  assert.deepEqual(s, [], 'après 6:00');
  s = decider(vueDe({ tic: 2459, carmin, gisements: gis, ...st, libres: 1, j3: { retenue: [[1, 4, 100], [1, 4, 100]] } }), memoireVue({ jardinier: true }));
  assert.deepEqual(s, [], 'le jardinier');
});

test('politique-carmin (8) : après 9:00, rendre une structure près d\'un gisement vide, une fois ; rien avant, rien près d\'un gisement plein', () => {
  const gis = [{ numero: 0, x: 22, y: 57, reste: 0, rayon: 2 }, { numero: 2, x: 34, y: 84, reste: 300, rayon: 2 }];
  const st = { structures: [{ numero: 12, t: 'tronc', x: 24, y: 59 }, { numero: 13, t: 'tronc', x: 35, y: 85 }] };
  const m = memoireVue({ sansCiterne: true });
  assert.deepEqual(decider(vueDe({ tic: TIC_RENDRE - 1, gisements: gis, ...st }), m).filter(c => c.type === 'rendre'), []);
  assert.deepEqual(decider(vueDe({ tic: TIC_RENDRE + 59, gisements: gis, ...st }), m).filter(c => c.type === 'rendre'), [{ type: 'rendre', structure: 12 }]);
  assert.deepEqual(decider(vueDe({ tic: TIC_RENDRE + 119, gisements: gis, ...st }), m).filter(c => c.type === 'rendre'), [], 'une fois');
});

test('politique-carmin (9) : la pioche ouverte — la carte 0, même hors des fins de pouls ; rien hors du tic 0 et des fins de pouls', () => {
  const m = memoireVue();
  assert.deepEqual(decider(vueDe({ tic: 30, j2: { pioche: [1] } }), m), [{ type: 'pioche', carte: 0 }]);
  assert.deepEqual(decider(vueDe({ tic: 31, j2: { pioche: [3] } }), m), [{ type: 'pioche', carte: 0 }], 'la pioche passable');
  assert.deepEqual(decider(vueDe({ tic: 30 }), m), []);
  assert.deepEqual(decider(vueDe({ tic: 58 }), memoireVue()), []);
});

test('politique-carmin (10) : partie réelle (graine 1, 1 900 tics) — le Scripté est connu de scriptes.mjs ; décisions au tic 0, aux fins de pouls et aux pioches seulement ; la Retenue posée', { timeout: 120000 }, () => {
  assert.ok(SCRIPTES.includes('carmin'));
  const P = creerPartie(lieuCarmin(), { graine: 1 }), A = creerScripteLieu('carmin', {});
  for (let t = 0; t < 1900; t++) { avancerPartie(P, 1); A.apres(P, evenements(P)); }
  assert.ok(A.decisions.length > 0);
  for (const d of A.decisions) assert.ok(d.tic === 0 || d.tic % 60 === 59 || d.commandes.every(c => c.type === 'pioche'), `tic ${d.tic}`);
  assert.deepEqual(A.decisions[0].commandes[0], { type: 'regler', parametre: 'garde', valeur: GARDE_MOYENNE });
  assert.ok(A.decisions.some(d => d.commandes.some(c => c.type === 'retenue' && c.gisement === C1 && c.cran === 1)), 'la Retenue de C1 au cran 1');
});

// (Décision 145 e du J3, lot L3, tâche 5 : variante c1, une étape du Scripté adoptée au § 3.1) Option `secondeCiterne` :
// une Citerne vivante, et la part du stock de P en Citerne sous PART_CITERNE (0,39) — le stock de P des cellules du
// joueur (champ 36, CP_STOCK) sur tissu organe (champ 37, code 1) rapporté à tout leur stock — : vouer le premier site mûr
// qui offre la Citerne (sans condition de distance ni d'heure) ; jamais une troisième, rien sans l'option, rien à 0,39 ou
// plus. Mutations : le seuil lu ≤ ; la part comptée sur toutes les cellules ; une troisième Citerne vouée.
test('politique-carmin (11) : option secondeCiterne (variante c1, décision 145 e) — une seconde Citerne quand un site mûr l\'offre et que la part en Citerne est sous 0,39 ; jamais une troisième', () => {
  assert.equal(PC.PART_CITERNE, 0.39);
  assert.equal(creerMemoireCarmin().secondeCiterne, false);
  assert.throws(() => creerMemoireCarmin({ secondeCiterne: 1 }), RangeError);
  const gis = [{ numero: C1, x: 20, y: 32, reste: 120, tenu: 1 }];
  const vive = ligneSite({ x: 50, y: 50, etat: ETATS_SITE.actif, vocation: VOCATIONS_SITE.citerne }), loin = ligneSite({ x: 70, y: 70 });
  // le disque du joueur en (22, 57), rayon 3 : 29 cellules ; celles de x ≤ 21 en tissu organe (11 cellules, 18 ailleurs)
  const organe = (x) => x <= 21 ? 1 : 0;
  const stock = (enCiterne, ailleurs) => (x) => [0, 0, organe(x) ? enCiterne : ailleurs];
  const vouer = (cellulesP, sites, o = { secondeCiterne: true }) => decider(vueDe({ tic: 1259, gisements: gis, j3: { sitesOrgane: sites, retenue: [[1, 4, 100]], tissus: (x) => organe(x), cellulesP } }), memoireVue(o)).filter(c => c.type === 'vouer');
  // part : 11·a / (11·a + 18·b)
  assert.deepEqual(vouer(stock(1, 2), [vive, loin]), [{ type: 'vouer', site: 1, carte: 'citerne' }], 'part 11/47 = 0,23 : la seconde');
  assert.deepEqual(vouer(stock(2, 1), [vive, loin]), [], 'part 22/40 = 0,55 : rien');
  assert.deepEqual(vouer(stock(1, 2), [vive, loin], {}), [], 'sans l\'option : rien tant qu\'une Citerne vit');
  assert.deepEqual(vouer(stock(1, 2), [vive, vive, loin]), [], 'deux Citernes vivent : jamais une troisième');
  assert.deepEqual(vouer(stock(1, 2), [vive]), [], 'aucun site mûr');
  const etiolee = ligneSite({ x: 50, y: 50, etat: ETATS_SITE.etiole, vocation: VOCATIONS_SITE.citerne });
  assert.deepEqual(vouer(stock(1, 2), [vive, etiolee, loin]), [{ type: 'vouer', site: 2, carte: 'citerne' }], 'une étiolée ne compte pas');
  // la limite : part 0,39 exactement (11·a = 0,39·(11·a + 18·b) ⇔ a/b = 0,39·18/(0,61·11))
  const a = 0.39 * 18 / (0.61 * 11);
  assert.deepEqual(vouer(stock(a * 1.001, 1), [vive, loin]), [], 'à 0,39 ou plus : rien');
  assert.deepEqual(vouer(stock(a * 0.999, 1), [vive, loin]), [{ type: 'vouer', site: 1, carte: 'citerne' }]);
});

// (Décision 145 e du J3 : variante b1) Option `pillerSeul` : le cran 2 (Piller) sur une colonie tenue que le joueur tient
// seul — aucune cellule de Carmin (champ 3) dans le disque du gisement (rayon du champ 7) ; sinon le cran de l'option.
// L'antibiotique garde le cran 0. Mutations : la présence de Carmin ignorée ; le disque pris trop petit.
test('politique-carmin (12) : option pillerSeul (variante b1, décision 145 e) — Piller sur une colonie tenue sans Carmin dans son disque ; le cran de l\'option sinon ; l\'antibiotique au cran 0', () => {
  assert.equal(creerMemoireCarmin().pillerSeul, false);
  assert.throws(() => creerMemoireCarmin({ pillerSeul: 'oui' }), RangeError);
  const gis = [{ numero: C1, x: 20, y: 32, reste: 120, tenu: 1, rayon: 2 }, { numero: C2, x: 46, y: 92, reste: 120, tenu: 1, rayon: 2 }];
  const crans = (carmin, o = { pillerSeul: true }, extra = {}) => decider(vueDe({ gisements: gis, carmin, j3: { retenue: [[1, 4, 100], [1, 4, 100]] }, ...extra }), memoireVue(o)).filter(c => c.type === 'retenue');
  assert.deepEqual(crans([[90, 57, 4]]), [{ type: 'retenue', gisement: C1, cran: 2 }, { type: 'retenue', gisement: C2, cran: 2 }], 'seul sur les deux');
  assert.deepEqual(crans([[90, 57, 4], [47, 93, 0]]), [{ type: 'retenue', gisement: C1, cran: 2 }], 'une cellule de Carmin dans le disque de C2 (à √2 ; dx² + dy² ≤ rayon²) : C2 garde le cran 1');
  assert.deepEqual(crans([[90, 57, 4], [49, 92, 0]]), [{ type: 'retenue', gisement: C1, cran: 2 }, { type: 'retenue', gisement: C2, cran: 2 }], 'à 3 cellules : hors du disque');
  assert.deepEqual(crans([[90, 57, 4]], {}), [], 'sans l\'option : le cran 1, déjà posé');
  const ann = { j2: { annonces: [[GENRES_ANNONCE.antibiotique, 3600, 5400, 5700, C1 + 1]] } };
  assert.deepEqual(crans([[90, 57, 4]], { pillerSeul: true }, ann), [{ type: 'retenue', gisement: C1, cran: 0 }, { type: 'retenue', gisement: C2, cran: 2 }]);
});
