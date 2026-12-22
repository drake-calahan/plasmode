// PLASMODE v2 — J4-47, le Scripté du Noir et l'outil du lieu (cahier du J4, § 4.7, § 4.9.1 « Scripté pas à pas »,
// « Parade », « Contournements », « Leviers » ; § 4.1.2 ; lot L11, tâche 3). Points éprouvés :
//   (1) les options du Scripté (parade vraie, sansOeil et sansCalibre fausses, booléens) et LU, les champs lus, figé ;
//   (2) étape 3 sur la trame du tic 0 du Noir lancé seul (graine 1, porté type) : des Appels sur les pics d'odeur (champ
//       61 à 15) des gisements non vus, chacun à 4 cellules au moins du corps et à portée ; exécutés sans refus ;
//   (3) étape 2 (trame fabriquée) : un site mûr dont une carte est l'Œil (code 7, § 3.12.1) est voué à l'Œil, une fois ;
//       jamais sous sansOeil ; un site sans la carte, jamais ;
//   (4) étape 1 : un site sur un delta pas mûr reçoit l'Appel de soin (Nourrir d'abord), une fois ; (refondu après la
//       contre-épreuve, m3 : l'Éventail seul, lu au champ 15 par la piste du site ; forme d'avant ci-dessous, à l'essai) ;
//   (5) étape 4 : une calcite vue (champ 64, nature 1) non tenue reçoit un Appel de gisement, puis le flocon vu le plus
//       proche d'elle (forcer le flux) ; sous sansCalibre, la calcite seule ;
//   (6) étape 6 : à 6 gisements vus (hors ceux du départ), tous les jetons libres vers la calcite non tenue ;
//   (7) parade : une intention d'une autre souche (champ 24) sur le chemin du cœur à une calcite épinglée : un Appel
//       d'étendue à ECART_PARADE cellules du milieu du chemin, du côté opposé ; aucune sous parade false ;
//   (8) l'outil : les variantes du Scripté (relevé = sans parade, complet, sansOeil, sansCalibre) ; le verdict de J4-47
//       (graines 1 à 10, victoire avant 7 200 sur chacune) ; le levier suivant (§ 4.9.1, dans l'ordre ; le directeur après
//       trois leviers sans succès, § 4.1.2) ;
//   (9) le relevé du dessin (porteeCone) : la plus courte distance de Dial (pas 5 et 7, murs et coins fermés) d'une origine
//       possible du cône (le disque du gisement, ou sa couronne ]r + 1,5 ; r + 4,5]) à une cellule d'une calcite.
// Corrections après la contre-épreuve (docs/v2/j4/contre-l11-3.md) :
//   (10) D1 : porteeCone prend aussi une autre calcite pour origine (une calcite touchée porte un delta : deltas.js et
//        etatSites de sites.js ne filtrent pas la nature du gisement), jamais la calcite elle-même ;
//   (11) m1 : une trame fabriquée met un pic d'odeur à 3 cellules du corps (distance d'écran 15), un autre à 4 (20,
//        accepté) : le premier n'est jamais appelé ; la borne est écrite ici (4 cellules, 20 cinquièmes), non lue au module ;
//   (12) m2 : le relevé de J4-47 — cheminLePlusLarge (le D du chemin le plus large du cœur à une cellule, sur les veines
//        du champ 5) et frontDuCorps (la plus grande distance d'une cellule du joueur au départ), sur des données fabriquées ;
//   (13) m3 : enveloppe de la vue (comme J3-90) sur des trames fabriquées qui passent par chaque étape et sur la trame du
//        tic 0 du Noir : chaque clé lue est un champ de LU, chaque champ de LU est lu (le 15 par l'étape 1) ;
//   (14) m6 : `--levier n` applique le levier n de LEVIERS_NOIR aux données du lieu (appliquerLevier ; le 5, que la
//        fiche ne situe pas, est refusé) ; `garder` laisse le nom de l'automate dans la ligne (automateGarde à part).
// Mutations qui doivent faire échouer ces essais : l'Appel à moins de 4 cellules du corps ; le vœu sous sansOeil ; le
// flocon appelé sous sansCalibre ; la parade sous parade false ; le verdict sur 9 graines ; un levier sauté ; un coin de
// mur ouvert dans porteeCone ; (après la contre-épreuve) les calcites sautées comme origines ; une calcite origine
// d'elle-même ; le D du chemin pris au max ; le front pris sur un seul axe ; le soin d'un delta qui n'est pas un Éventail ;
// le champ 15 ôté de LU ; le levier lu sans être appliqué ; un levier appliqué aux données lues (non copiées) ; la clé
// `automate` écrasée par l'objet.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fabriquerTrame } from './aides/fabrique-trame.mjs';
import { creerLecteur, GI_LARGEUR, GI_LIGNES, GI_NUMERO, GI_X, GI_Y, GJ_LARGEUR, GJ_NATURE, MJ_ODEUR, VIDE } from '../src/interface/lecteur-trame.js';
import { distancesCorps } from '../src/interface/vue-ecran.js';

const racine = new URL('../', import.meta.url);
const noir = () => JSON.parse(readFileSync(new URL('src/logique/lieux/noir.json', racine), 'utf8'));
const lecteur = creerLecteur();
const PN = () => import('../src/interface/automates/politique-noir.js');
const VL = () => import('../tools/verif-lieux-j4.mjs');

// une trame fabriquée lue, avec ses distances d'écran ; `apres(vue)` écrit les champs du J4 que la fabrique ne connaît pas
function vueFabriquee(d, apres = null) {
  const t = fabriquerTrame(d), vue = lecteur.lire(t);
  for (let r = 0; r < vue.gisementsJ4.length / GJ_LARGEUR; r++) vue.gisementsJ4[r * GJ_LARGEUR + GJ_NATURE] = -1;
  if (apres !== null) apres(vue);
  return { vue, distances: distancesCorps(vue, new Int32Array(vue.N)) };
}
// un corps carré de 5 × 5 centré en (cx, cy), un cœur au centre
const corps = (cx, cy) => (x, y) => (Math.abs(x - cx) <= 2 && Math.abs(y - cy) <= 2 ? 1 : 0);
const proprioDe = (W, H, f) => { const p = new Array(W * H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) p[y * W + x] = x === 0 || y === 0 || x === W - 1 || y === H - 1 ? 255 : f(x, y); return p; };
const appels = sortie => sortie.filter(c => c.type === 'appeler');

test('J4-47 (1) : les options du Scripté du Noir — parade vraie, sansOeil et sansCalibre fausses, booléens ; LU figé (champs 1, 3, 7, 9, 10, 11, 15, 24, 30, 41, 61, 64)', async () => {
  const { creerMemoireNoir, LU, COMMANDES_NOIR } = await PN();
  const m = creerMemoireNoir();
  assert.deepEqual([m.parade, m.sansOeil, m.sansCalibre], [true, false, false]);
  const n = creerMemoireNoir({ parade: false, sansOeil: true, sansCalibre: true });
  assert.deepEqual([n.parade, n.sansOeil, n.sansCalibre], [false, true, true]);
  for (const cle of ['parade', 'sansOeil', 'sansCalibre']) assert.throws(() => creerMemoireNoir({ [cle]: 1 }), RangeError, cle);
  assert.throws(() => creerMemoireNoir({ inconnue: true }), RangeError);
  assert.ok(Object.isFrozen(LU) && LU.every(l => Object.isFrozen(l)));
  assert.deepEqual(LU.map(l => l.champ), [1, 3, 7, 9, 10, 11, 15, 24, 30, 41, 61, 64]);
  assert.deepEqual([...COMMANDES_NOIR].sort(), ['appeler', 'pioche', 'vouer']);
});

test('J4-47 (2) : étape 3 au tic 0 du Noir (graine 1, porté type) — des Appels sur les pics d\'odeur des gisements non vus, à 4 cellules au moins du corps et à portée ; exécutés sans refus', async () => {
  const { politiqueNoir, creerMemoireNoir, DISTANCE_MIN_APPEL, PORTEE_APPEL } = await PN();
  const { partieSeuleActes34 } = await import('../src/jeu/campagne-actes34.js');
  const { avancerPartie, prendreTrame, rendreTrame, soumettreJoueur, evenements } = await import('../src/jeu/partie.js');
  const P = partieSeuleActes34(noir(), { graine: 1 });
  avancerPartie(P, 1);
  const t = prendreTrame(P), vue = lecteur.lire(t.buffer), distances = distancesCorps(vue, new Int32Array(vue.N));
  const sortie = [], n = politiqueNoir(vue, distances, sortie, creerMemoireNoir());
  const A = appels(sortie.slice(0, n));
  assert.ok(A.length >= 1, 'au moins un Appel');
  const vus = new Set();
  for (let r = 0; r < GI_LIGNES; r++) if (vue.gisements[r * GI_LARGEUR + GI_NUMERO] !== VIDE) vus.add(vue.gisements[r * GI_LARGEUR + GI_NUMERO]);
  for (const c of A) {
    const i = c.y * vue.W + c.x;
    assert.equal(vue.marquesJ4[i] >> MJ_ODEUR, 15, `(${c.x}, ${c.y}) sur un pic d'odeur`);
    assert.ok(distances[i] >= DISTANCE_MIN_APPEL && distances[i] <= PORTEE_APPEL, `(${c.x}, ${c.y}) à ${distances[i]}`);
    const g = noir().gisements.find(G => (G.x - c.x) ** 2 + (G.y - c.y) ** 2 <= G.rayon * G.rayon);
    assert.ok(g && !vus.has(g.numero) && g.nature !== 'calcite', `(${c.x}, ${c.y}) sur un gisement non vu`);
    assert.equal(c.typeAppel, 'etendue');
  }
  rendreTrame(P, t.buffer);
  evenements(P);
  for (const c of sortie.slice(0, n)) soumettreJoueur(P, c);
  avancerPartie(P, 1);
  assert.deepEqual(evenements(P).filter(e => e.type === 'refus'), [], 'aucun refus');
});

const W = 40, H = 40;
// refondu avant le code (lot L11, tâche 3 ; la fabrique exige W et H avec `proprio`) ; forme d'avant, au commit 9f255c5 :
// « const baseFabrique = (extra = {}) => ({ proprio: proprioDe(W, H, corps(10, 20)), coeurs: … »
const baseFabrique = (extra = {}) => ({ W, H, proprio: proprioDe(W, H, corps(10, 20)), coeurs: [{ x: 10, y: 20 }], jetons: { libres: 4 }, revele: true, tic: 59, ...extra });
// une ligne du champ 41 : piste, type, x, y, maturité, vocation, état, construit, cartes 1 à 3, scores 1 à 3, verrou, drapeaux
const site = ({ type = 1, x = 10, y = 20, maturite = 10, vocation = 0, cartes = [1, 4, 0], verrou = -1, drapeaux = 0 }) => [3, type, x, y, maturite, vocation, 1, 0, ...cartes, 0, 0, 0, verrou, drapeaux];

test('J4-47 (3) : étape 2 — un site mûr dont une carte est l\'Œil (code 7) est voué à l\'Œil, une fois ; jamais sous sansOeil ; un site sans la carte, jamais', async () => {
  const { politiqueNoir, creerMemoireNoir, VOCATION_OEIL } = await PN();
  assert.equal(VOCATION_OEIL, 7);
  const d = baseFabrique({ j3: { sitesOrgane: [null, site({ cartes: [1, 7, 0] })] } });
  const m = creerMemoireNoir();
  let { vue, distances } = vueFabriquee(d);
  let s = [], n = politiqueNoir(vue, distances, s, m);
  assert.deepEqual(s.slice(0, n).filter(c => c.type === 'vouer'), [{ type: 'vouer', site: 1, carte: 'oeil' }]);
  ({ vue, distances } = vueFabriquee({ ...d, tic: 119 }));
  s = []; n = politiqueNoir(vue, distances, s, m);
  assert.deepEqual(s.slice(0, n).filter(c => c.type === 'vouer'), [], 'une fois');
  ({ vue, distances } = vueFabriquee(d));
  s = []; n = politiqueNoir(vue, distances, s, creerMemoireNoir({ sansOeil: true }));
  assert.deepEqual(s.slice(0, n).filter(c => c.type === 'vouer'), [], 'sansOeil');
  ({ vue, distances } = vueFabriquee(baseFabrique({ j3: { sitesOrgane: [null, site({ cartes: [1, 4, 0] })] } })));
  s = []; n = politiqueNoir(vue, distances, s, creerMemoireNoir());
  assert.deepEqual(s.slice(0, n).filter(c => c.type === 'vouer'), [], 'sans la carte');
});

// (refondu après la contre-épreuve, m3 ; « l'Éventail » de la fiche, étape 1, lu au champ 15 : la ligne de même numéro que
// la piste du site, de code delta et de classe Éventail) ; forme d'avant, au commit 6800d60, lignes 115 et 124 :
//   « const d = baseFabrique({ j3: { sitesOrgane: [site({ type: 1, x: 11, y: 21, maturite: 8 })] } }); »
//   « ({ vue, distances } = vueFabriquee(baseFabrique({ j3: { sitesOrgane: [autre] } }))); »
// (sans le champ 15) ; les assertions d'avant restent, deux s'ajoutent : un delta de classe delta, et un site sans sa ligne au
// champ 15, ne reçoivent pas de soin.
const EVENTAIL = [{ numero: 3, t: 'delta', c: 'eventail', x: 11, y: 21 }];
test('J4-47 (4) : étape 1 — un site sur un delta pas mûr reçoit l\'Appel de soin à sa cellule, une fois ; un site mûr ou sur un autre type, non', async () => {
  const { politiqueNoir, creerMemoireNoir } = await PN();
  const d = baseFabrique({ structures: EVENTAIL, j3: { sitesOrgane: [site({ type: 1, x: 11, y: 21, maturite: 8 })] } });
  const m = creerMemoireNoir();
  let { vue, distances } = vueFabriquee(d);
  let s = [], n = politiqueNoir(vue, distances, s, m);
  assert.deepEqual(appels(s.slice(0, n)).filter(c => c.typeAppel === 'soin'), [{ type: 'appeler', typeAppel: 'soin', x: 11, y: 21 }]);
  ({ vue, distances } = vueFabriquee({ ...d, tic: 119 }));
  s = []; n = politiqueNoir(vue, distances, s, m);
  assert.equal(appels(s.slice(0, n)).filter(c => c.typeAppel === 'soin').length, 0, 'une fois');
  for (const autre of [site({ type: 1, x: 11, y: 21, maturite: 10 }), site({ type: 0, x: 11, y: 21, maturite: 8 })]) {
    ({ vue, distances } = vueFabriquee(baseFabrique({ structures: EVENTAIL, j3: { sitesOrgane: [autre] } })));
    s = []; n = politiqueNoir(vue, distances, s, creerMemoireNoir());
    assert.equal(appels(s.slice(0, n)).filter(c => c.typeAppel === 'soin').length, 0);
  }
  // (après la contre-épreuve) un delta de classe delta (pas un Éventail), puis un site sans sa ligne au champ 15 : pas de soin
  for (const structures of [[{ ...EVENTAIL[0], c: 'delta' }], [{ ...EVENTAIL[0], numero: 4 }], []]) {
    ({ vue, distances } = vueFabriquee(baseFabrique({ structures, j3: { sitesOrgane: [site({ type: 1, x: 11, y: 21, maturite: 8 })] } })));
    s = []; n = politiqueNoir(vue, distances, s, creerMemoireNoir());
    assert.equal(appels(s.slice(0, n)).filter(c => c.typeAppel === 'soin').length, 0, JSON.stringify(structures));
  }
});

// une calcite vue en (30, 20) (numéro 9) et un flocon vu en (34, 26) (numéro 1), un autre plus loin en (30, 34) (numéro 2)
const avecCalcite = (vue, { calciteTenue = false } = {}) => {
  const G = [[9, 30, 20, 1], [1, 34, 26, 0], [2, 30, 34, 0]];
  G.forEach(([num, x, y, nature], r) => {
    const o = r * GI_LARGEUR; vue.gisements[o + GI_NUMERO] = num; vue.gisements[o + GI_X] = x; vue.gisements[o + GI_Y] = y;
    vue.gisements[o + 3] = 100; vue.gisements[o + 4] = 100; vue.gisements[o + 6] = 2 * 2 + (nature === 1 && calciteTenue ? 1 : 0);
    vue.gisementsJ4[num * GJ_LARGEUR + GJ_NATURE] = nature;
  });
};

test('J4-47 (5) : étape 4 — une calcite vue non tenue reçoit un Appel de gisement, puis le flocon vu le plus proche d\'elle ; sous sansCalibre, la calcite seule', async () => {
  const { politiqueNoir, creerMemoireNoir } = await PN();
  let { vue, distances } = vueFabriquee(baseFabrique(), avecCalcite);
  let s = [], n = politiqueNoir(vue, distances, s, creerMemoireNoir());
  const A = appels(s.slice(0, n)).filter(c => c.typeAppel === 'gisement');
  assert.deepEqual(A.slice(0, 2).map(c => [c.x, c.y]), [[30, 20], [34, 26]]);
  ({ vue, distances } = vueFabriquee(baseFabrique(), avecCalcite));
  s = []; n = politiqueNoir(vue, distances, s, creerMemoireNoir({ sansCalibre: true }));
  const B = appels(s.slice(0, n)).filter(c => c.typeAppel === 'gisement');
  assert.deepEqual(B.map(c => [c.x, c.y]).filter(([x, y]) => x === 34 && y === 26), [], 'pas de flocon sous sansCalibre');
  assert.ok(B.some(c => c.x === 30 && c.y === 20));
});

test('J4-47 (6) : étape 6 — à 6 gisements vus hors ceux du départ, tous les jetons libres vers la calcite non tenue', async () => {
  const { politiqueNoir, creerMemoireNoir } = await PN();
  const m = creerMemoireNoir();
  // première décision : rien de vu (le départ fixe les gisements vus au départ)
  let { vue, distances } = vueFabriquee(baseFabrique({ tic: 0 }));
  politiqueNoir(vue, distances, [], m);
  ({ vue, distances } = vueFabriquee(baseFabrique({ jetons: { libres: 3 } }), v => {
    avecCalcite(v);
    [[3, 5, 5], [4, 5, 35], [5, 35, 5], [6, 35, 35]].forEach(([num, x, y], k) => {
      const o = (3 + k) * GI_LARGEUR; v.gisements[o + GI_NUMERO] = num; v.gisements[o + GI_X] = x; v.gisements[o + GI_Y] = y; v.gisements[o + 6] = 4;
      v.gisementsJ4[num * GJ_LARGEUR + GJ_NATURE] = 0;
    });
  }));
  const s = [], n = politiqueNoir(vue, distances, s, m);
  const A = appels(s.slice(0, n));
  assert.equal(A.length, 3);
  for (const c of A) assert.deepEqual([c.typeAppel, c.x, c.y], ['gisement', 30, 20]);
});

test('J4-47 (7) : parade — une intention d\'une autre souche sur le chemin du cœur à une calcite épinglée : un Appel d\'étendue à ECART_PARADE cellules du milieu du chemin, du côté opposé ; aucune sous parade false', async () => {
  const { politiqueNoir, creerMemoireNoir, ECART_PARADE } = await PN();
  const d = baseFabrique({ epingles: [{ numero: 1, x: 30, y: 20, type: 'gisement' }], jetons: { libres: 2 }, j2: { intentionsAutres: [[2, 1, 20, 22, 0, 0]] } });
  let { vue, distances } = vueFabriquee(d, v => avecCalcite(v, { calciteTenue: true }));
  let s = [], n = politiqueNoir(vue, distances, s, creerMemoireNoir());
  const E = appels(s.slice(0, n)).filter(c => c.typeAppel === 'etendue');
  assert.deepEqual(E.map(c => [c.x, c.y]), [[20, 20 - ECART_PARADE]], 'du côté opposé à l\'intention (au sud du chemin), au nord');
  ({ vue, distances } = vueFabriquee(d, v => avecCalcite(v, { calciteTenue: true })));
  s = []; n = politiqueNoir(vue, distances, s, creerMemoireNoir({ parade: false }));
  assert.deepEqual(appels(s.slice(0, n)).filter(c => c.typeAppel === 'etendue' && c.x === 20), [], 'parade false');
});

test('J4-47 (8) : l\'outil — variantes du Scripté ; verdict de J4-47 (graines 1 à 10, victoire avant 7 200 sur chacune) ; levier suivant dans l\'ordre du § 4.9.1, le directeur après trois leviers sans succès', async () => {
  const { VARIANTES, verdictNoir, prochainLevier, LEVIERS_NOIR } = await VL();
  for (const v of ['sansJoueur', 'minimal', 'releve', 'complet', 'sansOeil', 'sansCalibre']) assert.ok(Object.hasOwn(VARIANTES, v), v);
  assert.deepEqual(VARIANTES.releve.options, { parade: false });
  assert.deepEqual(VARIANTES.complet.options, { parade: true });
  assert.deepEqual(VARIANTES.sansOeil.options, { parade: true, sansOeil: true });
  assert.deepEqual(VARIANTES.sansCalibre.options, { parade: true, sansCalibre: true });
  const ligne = (graine, ticGagne) => ({ variante: 'complet', graine, ticGagne });
  const tout = Array.from({ length: 10 }, (_, k) => ligne(k + 1, 5000 + k));
  assert.equal(verdictNoir(tout).ok, true);
  assert.equal(verdictNoir(tout).mediane, 5004.5);
  assert.equal(verdictNoir(tout.slice(0, 9)).ok, false, 'neuf graines');
  const perdu = tout.map(l => (l.graine === 4 ? ligne(4, null) : l));
  assert.deepEqual([verdictNoir(perdu).ok, verdictNoir(perdu).perdues], [false, [4]]);
  assert.equal(verdictNoir(tout.map(l => (l.graine === 2 ? ligne(2, 7200) : l))).ok, false, 'à 7 200, trop tard');
  assert.deepEqual(LEVIERS_NOIR.map(l => l.numero), [1, 2, 3, 4, 5]);
  assert.deepEqual(prochainLevier([]), { levier: 0 }, 'l\'essai de base d\'abord');
  assert.deepEqual(prochainLevier([{ levier: 0, ok: false }]), { levier: 1 });
  assert.deepEqual(prochainLevier([{ levier: 0, ok: false }, { levier: 1, ok: false }]), { levier: 2 });
  assert.deepEqual(prochainLevier([{ levier: 0, ok: false }, { levier: 1, ok: false }, { levier: 2, ok: false }]), { levier: 3 });
  assert.deepEqual(prochainLevier([{ levier: 0, ok: true }]), { levier: null });
  assert.deepEqual(prochainLevier([{ levier: 0, ok: false }, { levier: 1, ok: false }, { levier: 2, ok: false }, { levier: 3, ok: false }]), { directeur: true });
  assert.deepEqual(prochainLevier([{ levier: 0, ok: true, sansOeilGagne: true }]), { levier: 5 });
});

test('J4-47 (9) : relevé du dessin — porteeCone, la plus courte distance de Dial d\'une origine possible du cône (disque du gisement, ou sa couronne) à une calcite ; murs et coins fermés', async () => {
  const { porteeCone } = await VL();
  const L = 60, Hh = 30, mur = new Uint8Array(L * Hh);
  for (let x = 0; x < L; x++) { mur[x] = 1; mur[(Hh - 1) * L + x] = 1; }
  for (let y = 0; y < Hh; y++) { mur[y * L] = 1; mur[y * L + L - 1] = 1; }
  const gis = [{ numero: 0, x: 10, y: 15, rayon: 2 }, { numero: 1, x: 40, y: 15, rayon: 2, nature: 'calcite' }];
  const r = porteeCone({ L, H: Hh, mur, gisements: gis });
  const l0 = r.find(e => e.calcite === 1 && e.gisement === 0);
  // disque : de (12, 15) à (38, 15), 26 pas droits ; couronne (r + 4,5 = 6,5) : de (16, 15), 22 pas
  assert.deepEqual([l0.disque, l0.couronne, l0.porte], [130, 110, true]);
  // un mur plein en x = 25, sauf une porte en (25, 3) : le détour allonge ; un coin fermé ne laisse pas passer en diagonale
  for (let y = 1; y < Hh - 1; y++) if (y !== 3) mur[y * L + 25] = 1;
  const r2 = porteeCone({ L, H: Hh, mur, gisements: gis }).find(e => e.calcite === 1);
  assert.ok(r2.couronne > 110 && r2.porte === false, `détour : ${r2.couronne}`);
  // la porte n'est plus qu'un passage en diagonale entre deux coins de mur : fermé (sol.js, revelerDial)
  mur[3 * L + 25] = 1; mur[10 * L + 25] = 0; mur[10 * L + 24] = 1;
  const r3 = porteeCone({ L, H: Hh, mur, gisements: gis }).find(e => e.calcite === 1);
  assert.deepEqual([r3.disque, r3.couronne, r3.porte], [Infinity, Infinity, false]);
});

// ------------------------------------------------------------------------------- corrections après la contre-épreuve

test('J4-47 (10) : porteeCone — une autre calcite est une origine possible du cône (une calcite touchée porte un delta), jamais la calcite elle-même', async () => {
  const { porteeCone } = await VL();
  const L = 60, Hh = 30, mur = new Uint8Array(L * Hh);
  for (let x = 0; x < L; x++) { mur[x] = 1; mur[(Hh - 1) * L + x] = 1; }
  for (let y = 0; y < Hh; y++) { mur[y * L] = 1; mur[y * L + L - 1] = 1; }
  const gis = [{ numero: 0, x: 10, y: 15, rayon: 2 }, { numero: 1, x: 40, y: 15, rayon: 2, nature: 'calcite' }, { numero: 2, x: 52, y: 15, rayon: 2, nature: 'calcite' }];
  const r = porteeCone({ L, H: Hh, mur, gisements: gis });
  // de la calcite 2 à la calcite 1 : disque de (50, 15) à (42, 15), 8 pas droits ; couronne (6,5) : de (46, 15), 4 pas
  const c12 = r.find(e => e.calcite === 1 && e.gisement === 2), c21 = r.find(e => e.calcite === 2 && e.gisement === 1);
  assert.ok(c12 && c21, 'chaque calcite est une origine pour l\'autre');
  assert.deepEqual([c12.disque, c12.couronne, c12.porte], [40, 20, true]);
  assert.deepEqual([c21.disque, c21.couronne, c21.porte], [40, 20, true]);
  assert.equal(r.filter(e => e.calcite === e.gisement).length, 0, 'jamais d\'elle-même');
  assert.equal(r.length, 2 * 2, 'deux calcites × deux autres gisements');
  assert.deepEqual(r.filter(e => e.gisement === 0).map(e => [e.calcite, e.couronne]), [[1, 110], [2, 170]]);
});

test('J4-47 (11) : étape 3 sur une trame fabriquée — un pic d\'odeur à 3 cellules du corps (distance d\'écran 15) n\'est jamais appelé ; à 4 cellules (20), il l\'est', async () => {
  const { politiqueNoir, creerMemoireNoir } = await PN();
  // la borne de la fiche, écrite ici et non lue au module : 4 cellules, soit 20 cinquièmes de distance d'écran
  const BORNE = 4 * 5;
  const pic = (v, x, y) => { v.marquesJ4[y * v.W + x] = 15 << MJ_ODEUR; };
  // corps 5 × 5 en (10, 20) (x 8 à 12, y 18 à 22) : (15, 20) à 3 cellules, (10, 26) à 4, (30, 30) loin
  const { vue, distances } = vueFabriquee(baseFabrique({ jetons: { libres: 4 } }), v => { pic(v, 15, 20); pic(v, 10, 26); pic(v, 30, 30); });
  assert.deepEqual([distances[20 * W + 15], distances[26 * W + 10]], [15, 20], 'les distances d\'écran de la scène');
  const s = [], n = politiqueNoir(vue, distances, s, creerMemoireNoir());
  const A = appels(s.slice(0, n));
  for (const c of A) assert.ok(distances[c.y * W + c.x] >= BORNE, `(${c.x}, ${c.y}) à ${distances[c.y * W + c.x]}, sous la borne de 4 cellules`);
  assert.deepEqual(A.map(c => [c.typeAppel, c.x, c.y]), [['etendue', 10, 26], ['etendue', 30, 30]]);
  // le pic proche seul : aucun Appel
  const seul = vueFabriquee(baseFabrique({ jetons: { libres: 4 } }), v => pic(v, 15, 20));
  const s2 = [], n2 = politiqueNoir(seul.vue, seul.distances, s2, creerMemoireNoir());
  assert.deepEqual(appels(s2.slice(0, n2)), [], 'le pic à 3 cellules seul');
});

test('J4-47 (12) : le relevé de J4-47 — cheminLePlusLarge (D du chemin le plus large du cœur, champ 5) et frontDuCorps, sur des données fabriquées', async () => {
  const { cheminLePlusLarge, frontDuCorps } = await VL();
  const L = 20;
  // un anneau : rangée y = 10 (x 5 à 10), rangée y = 12 (x 5 à 10), (5, 11) et (10, 11) ; le cœur en (5, 10)
  const cellules = new Set();
  for (let x = 5; x <= 10; x++) { cellules.add(10 * L + x); cellules.add(12 * L + x); }
  cellules.add(11 * L + 5); cellules.add(11 * L + 10);
  // arêtes : en haut 9, 2, 9, 9, 9 (le goulet de 2) ; à gauche 6, 6 ; en bas 6, 6, 5, 6, 6 ; à droite 8, 8 (k : 0 E, 1 S)
  const aretes = [
    ...[9, 2, 9, 9, 9].map((D, a) => ({ x: 5 + a, y: 10, k: 0, D })),
    { x: 5, y: 10, k: 1, D: 6 }, { x: 5, y: 11, k: 1, D: 6 },
    ...[6, 6, 5, 6, 6].map((D, a) => ({ x: 5 + a, y: 12, k: 0, D })),
    { x: 10, y: 10, k: 1, D: 8 }, { x: 10, y: 11, k: 1, D: 8 },
  ];
  const d = { W: L, H: L, proprio: proprioDe(L, L, (x, y) => (cellules.has(y * L + x) ? 1 : 0)), relier: false, aretes, coeurs: [{ x: 5, y: 10 }], revele: true };
  const { vue } = vueFabriquee(d);
  assert.equal(cheminLePlusLarge(vue, [10 * L + 10]), 5, 'par le bas : le plus petit D du chemin est 5 (le haut passe par 2)');
  assert.equal(cheminLePlusLarge(vue, [10 * L + 7]), 5, '(7, 10) : le haut coûte 2, le tour par le bas et la droite 5');
  assert.equal(cheminLePlusLarge(vue, [10 * L + 6]), 9, '(6, 10) : une arête de 9');
  assert.equal(cheminLePlusLarge(vue, [15 * L + 15]), null, 'une cellule hors du corps : sans chemin');
  // une arête du bas coupée (D = 0) : le seul chemin vers (10, 10) passe par le goulet
  const coupe = vueFabriquee({ ...d, aretes: [...aretes, { x: 7, y: 12, k: 0, D: 0 }] });
  assert.equal(cheminLePlusLarge(coupe.vue, [10 * L + 10]), 2);
  // le front : la plus grande distance d'une cellule du joueur au départ (euclidienne, en cellules)
  const org = { n: 3, liste: Int32Array.from([5 * L + 5, 9 * L + 8, 5 * L + 9]) };
  assert.equal(frontDuCorps(org, L, 5, 5), 5, '(8, 9) : hypot(3, 4)');
  assert.equal(frontDuCorps({ n: 1, liste: Int32Array.from([5 * L + 5, 19 * L + 19]) }, L, 5, 5), 0, 'seules les n premières cellules');
  assert.equal(frontDuCorps(null, L, 5, 5), 0, 'sans organisme');
});

test('J4-47 (13) : enveloppe de la vue (comme J3-90) — chaque clé lue par politiqueNoir est un champ de LU, chaque champ de LU est lu', async () => {
  const { politiqueNoir, creerMemoireNoir, LU } = await PN();
  const { disposition } = await import('../src/logique/trame-format.js');
  const D = disposition(8, 8), champDe = Object.fromEntries(D.champs.flatMap(c => c.parties.map(p => [p.nom, c.numero])));
  for (const k of ['tic', 'W', 'H', 'N']) champDe[k] = 1;
  const lus = new Set();
  const envelopper = vue => new Proxy(vue, { get(c, k) { if (typeof k === 'string') lus.add(k); return c[k]; } });
  const jouer = (vue, distances, m = creerMemoireNoir()) => politiqueNoir(envelopper(vue), distances, [], m);
  // la pioche ouverte
  { const { vue, distances } = vueFabriquee(baseFabrique({ j2: { pioche: [1] } })); jouer(vue, distances); }
  // un site Œil et un Éventail pas mûr (étapes 1 et 2)
  { const { vue, distances } = vueFabriquee(baseFabrique({ structures: [{ ...EVENTAIL[0], numero: 5 }], j3: { sitesOrgane: [site({ cartes: [1, 7, 0] }), site({ type: 1, x: 11, y: 21, maturite: 8 })] } })); jouer(vue, distances); }
  // la parade (calcite tenue, épinglée, une intention sur le chemin)
  { const { vue, distances } = vueFabriquee(baseFabrique({ epingles: [{ numero: 1, x: 30, y: 20, type: 'gisement' }], jetons: { libres: 2 }, j2: { intentionsAutres: [[2, 1, 20, 22, 0, 0]] } }), v => avecCalcite(v, { calciteTenue: true })); jouer(vue, distances); }
  // les odeurs, sur la trame du tic 0 du Noir (graine 1)
  {
    const { partieSeuleActes34 } = await import('../src/jeu/campagne-actes34.js');
    const { avancerPartie, prendreTrame } = await import('../src/jeu/partie.js');
    const P = partieSeuleActes34(noir(), { graine: 1 }); avancerPartie(P, 1);
    const vue = lecteur.lire(prendreTrame(P).buffer);
    jouer(vue, distancesCorps(vue, new Int32Array(vue.N)));
  }
  const champsLU = new Set(LU.map(l => l.champ)), vusChamps = new Set();
  for (const k of lus) {
    const c = champDe[k];
    assert.ok(c !== undefined && champsLU.has(c), `« ${k} » (champ ${c}) lu, absent de LU`);
    vusChamps.add(c);
  }
  assert.deepEqual([...champsLU].filter(c => !vusChamps.has(c)), [], 'chaque champ de LU est lu');
});

test('J4-47 (14) : --levier n applique le levier n aux données du lieu (copie) ; le 5 est refusé ; garder laisse le nom de l\'automate dans la ligne', async () => {
  const { appliquerLevier, lireOptions, lieuDesOptions } = await VL();
  const d = noir(), avant = JSON.stringify(d);
  const pos = (x, n) => { const g = x.gisements.find(G => G.numero === n); return [g.x, g.y]; };
  // levier 1 : chaque calcite rapprochée de 5 cellules du départ (57, 57), sur la droite, arrondie
  const l1 = appliquerLevier(d, 1);
  assert.deepEqual([pos(l1, 9), pos(l1, 10)], [[26, 33], [33, 18]]);
  assert.equal(JSON.stringify(d), avant, 'les données lues ne sont pas touchées');
  assert.deepEqual(pos(l1, 3), pos(d, 3), 'les autres gisements restent');
  // levier 2 : flocon 3 à 715 S (13 cellules × 55) ; levier 3 : vue 8 ; levier 4 : n à 5 (objectif et sa variante)
  assert.equal(appliquerLevier(d, 2).gisements.find(g => g.numero === 3).parCellule, 55);
  assert.equal(appliquerLevier(d, 3).vue, 8);
  const l4 = appliquerLevier(d, 4);
  assert.deepEqual([l4.objectif.n, l4.objectifVariante.n], [5, 5]);
  assert.equal(JSON.stringify(appliquerLevier(d, 0)), avant, 'levier 0 : la base');
  assert.throws(() => appliquerLevier(d, 5), RangeError, 'levier 5 : la fiche ne le situe pas');
  // l'outil lit --levier et l'applique aux données qu'il joue
  const o = lireOptions(['--lieu', 'noir', '--variante', 'complet', '--levier', '1']);
  assert.deepEqual([pos(lieuDesOptions(o), 9), pos(lieuDesOptions(o), 10)], [[26, 33], [33, 18]]);
  assert.deepEqual(pos(lieuDesOptions(lireOptions(['--lieu', 'noir', '--dessin'])), 9), [22, 30]);
  // garder : la ligne garde le nom de l'automate, l'automate à part
  const { jouerPartieActes34 } = await import('../tools/arene-actes34.mjs');
  const l = jouerPartieActes34({ source: d, graine: 1, automate: 'scripte', duree: 1, garder: true });
  assert.equal(l.automate, 'scripte');
  assert.ok(Array.isArray(l.automateGarde.decisions) && l.automateGarde.decisions.length >= 1, 'les décisions de l\'automate gardé');
});
