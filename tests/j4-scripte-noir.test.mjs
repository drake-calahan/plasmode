// PLASMODE v2 — J4-47, le Scripté du Noir et l'outil du lieu (cahier du J4, § 4.7, § 4.9.1 « Scripté pas à pas »,
// « Parade », « Contournements », « Leviers » ; § 4.1.2 ; lot L11, tâche 3). Points éprouvés :
//   (1) les options du Scripté (parade vraie, sansOeil et sansCalibre fausses, booléens) et LU, les champs lus, figé ;
//   (2) étape 3 sur la trame du tic 0 du Noir lancé seul (graine 1, porté type) : des Appels sur les pics d'odeur (champ
//       61 à 15) des gisements non vus, chacun à 4 cellules au moins du corps et à portée ; exécutés sans refus ;
//   (3) étape 2 (trame fabriquée) : un site mûr dont une carte est l'Œil (code 7, § 3.12.1) est voué à l'Œil, une fois ;
//       jamais sous sansOeil ; un site sans la carte, jamais ;
//   (4) étape 1 : un site sur un delta pas mûr reçoit l'Appel de soin (Nourrir d'abord), une fois ;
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
// Mutations qui doivent faire échouer ces essais : l'Appel à moins de 4 cellules du corps ; le vœu sous sansOeil ; le
// flocon appelé sous sansCalibre ; la parade sous parade false ; le verdict sur 9 graines ; un levier sauté ; un coin de
// mur ouvert dans porteeCone.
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

test('J4-47 (4) : étape 1 — un site sur un delta pas mûr reçoit l\'Appel de soin à sa cellule, une fois ; un site mûr ou sur un autre type, non', async () => {
  const { politiqueNoir, creerMemoireNoir } = await PN();
  const d = baseFabrique({ j3: { sitesOrgane: [site({ type: 1, x: 11, y: 21, maturite: 8 })] } });
  const m = creerMemoireNoir();
  let { vue, distances } = vueFabriquee(d);
  let s = [], n = politiqueNoir(vue, distances, s, m);
  assert.deepEqual(appels(s.slice(0, n)).filter(c => c.typeAppel === 'soin'), [{ type: 'appeler', typeAppel: 'soin', x: 11, y: 21 }]);
  ({ vue, distances } = vueFabriquee({ ...d, tic: 119 }));
  s = []; n = politiqueNoir(vue, distances, s, m);
  assert.equal(appels(s.slice(0, n)).filter(c => c.typeAppel === 'soin').length, 0, 'une fois');
  for (const autre of [site({ type: 1, x: 11, y: 21, maturite: 10 }), site({ type: 0, x: 11, y: 21, maturite: 8 })]) {
    ({ vue, distances } = vueFabriquee(baseFabrique({ j3: { sitesOrgane: [autre] } })));
    s = []; n = politiqueNoir(vue, distances, s, creerMemoireNoir());
    assert.equal(appels(s.slice(0, n)).filter(c => c.typeAppel === 'soin').length, 0);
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
