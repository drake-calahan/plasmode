// Le relevé et le verdict de Carmin, tools/verif-carmin.mjs (cahier du jalon 3, partie 4 § 3.1 « Lieu 5, Carmin », § 5 ;
// J3-64, J3-70, J3-71, J3-80, J3-84 ; lot L3, tâche 1 « relevé et données »). Sur le modèle de tests/verif-dedale.test.mjs.
// Points éprouvés :
//   (1) les données d'un essai : la base est carmin.json ; le levier 1 (seuil `quantite`), le levier 2 (plafond du
//       laborantin à 2) et le levier 3 (C2 rapprochée du départ par pas de 5 cellules) ne changent que les clés que le
//       tableau « Leviers » du registre des recalages (docs/v2/j3/recalages.md, J3-84) donne à Carmin ; le levier 4
//       (`raids.desRonde` à 4) y est une règle du lieu (« directeur », sans décision au cahier : « au directeur ») ; le
//       levier 5 (« G3 et G5 en richesse 1,5 ») y est au directeur (G5 est déjà à 1,5, et G3 passerait de 2 à 1,5 : la
//       valeur ne dit pas le sens) ; hors de leurs valeurs, refus ;
//   (1) bis les places de C2 du levier 3 : à 5, 10 et 15 cellules du centre de départ (arrondies à la cellule), chaque
//       disque dans la boîte, libre de mur, sans toucher un autre gisement ;
//   (1) ter la valeur du levier 1 : le plus grand entier sous 0,9 × S* mesuré, au-dessus de 89 P (1,1 × 80,8), et sous le
//       seuil en cours ; sinon aucune ;
//   (2) le stock compté de l'objectif (stockCompte, objectifs-acte2.js) : il rend le progrès de l'évaluation du type
//       `stock` ; la part en Citerne ne compte que les cellules de Citerne (facteurC 4) ;
//   (2) bis une partie jouée rend sa ligne : stock de P, revenu, colonies à chaque fin de pouls ; à chaque fin de ronde,
//       stock de P et de S, part en Citerne, N des colonies, portée et vitesse du front, cellules, largeur des branches,
//       revenu par pouls ; événements du § 3.1 (J3-80) ; matière exacte ; deux parties de la même graine ont la même
//       empreinte ;
//   (2) ter (lot L3, tâche 2 ; m1 et m2 de contre-l3-1.md) le naïf sur deux rondes : revenus de P positifs, revenu et
//       vitesse de la ronde 2 relus, événements égaux aux gisementAtteint et gisementRevele publiés (c2Revele lu sur C2) ;
//   (3) les variantes du Scripté (complet, sansParade, jardinier, sansCiterne, cueillirSansCiterne) jouent le Scripté de
//       tools/automates/scriptes.mjs avec leurs options (forme d'avant, tâche 1 : elles attendaient la tâche 2 du lot L3,
//       refus qui la nommait) ; une fabrique de Scripté passée par un essai est jouée, avec les options de la variante ;
//   (4) le verdict sur des lignes fabriquées : J3-64 (victoire au tic 7 200 sur les graines 1 à 10), J3-70 (gradient sur
//       11 à 30), J3-71 (sansCiterne perd ≥ 18 sur 1 à 20 et son stock de P moyen à la fin ≤ 85 P ; cueillirSansCiterne
//       perd ≥ 18) ; un critère sans ses lignes n'est pas jugé ; sans J3-64, refus ; la publication (S*, part en Citerne,
//       antibiotiques, raids, événements) ;
//   (5) le levier suivant : 1 (stock insuffisant, une valeur admise), puis 2 (antibiotique dans plus de 30 % des parties),
//       puis 3 (C2 prise dans plus de 50 % des graines), puis 4 (directeur, C2 encore prise au dernier pas), puis 5
//       (directeur, la Citerne active après 6:00 dans plus de la moitié des parties) ; trois leviers sans succès, ou 8
//       essais, vont au directeur ; (5) ter c2Tenu lu sur C2 (finirRaid) ; (5) quater l'antibiotique et C2 prise ensemble :
//       le levier 2 avant le 3 ;
//   (6) la ligne de commande : --verdict (code 0 ou 1), --places, une option inconnue (code 2), la variante complet
//       jouée par le Scripté (code 0, une ligne ; forme d'avant, tâche 1 : refusée tant que le Scripté manquait, code 2).
// Mutations qui doivent faire échouer ces essais : la borne 89 lue « au moins 89 » ; 0,9 × S* lu « au plus » (≤) ; la
// part en Citerne comptée sur facteurC > 0 ; le pas de C2 à 4 cellules ; les colonies lues sur le numéro du lieu au lieu
// du numéro du monde ; l'ordre des leviers 1 et 2 inversé ; le levier 4 rendu comme un essai de données ; le seuil de
// l'antibiotique lu à 50 % ; J3-71 sans la borne de 85 P ; la vitesse du front lue sur la portée entière ; trois leviers
// sans succès qui ne vont pas au directeur (V1 à V10 et O1 de tools/sondes/mutations-l31.mjs) ; le signe du revenu de P
// par pouls, porteeAvant ou rP et rS non mis à jour, c1Atteint lu sur C1 + 1, c2Tenu lu sur C1, le levier 3 avant le 2
// (M1 à M5 de contre-l3-1.md, rejouées par tools/sondes/mutations-l32.mjs).
//   (7) (lot L3, tâche 5, décision 145 a) la graine 26 du Scripté complet se joue jusqu'au bout (remplacer sur l'épingle
//       d'une Morsure ne plante plus) ;
//   (8) (lot L3, tâche 5, décision 145 b) Carmin a 4 jetons, le raid en demande 3, desRonde 3 ; la clé a sa ligne au
//       registre des recalages ;
//   (9) (lot L3, tâche 5, décision 145 c) graine 3 : C2 survit à la ronde 4 sous deux preneurs, la somme de leurs permises
//       bornée par r·K/4 ;
//   (11) (lot L3, tâche 6, décisions 145 g et 146) J3-35 lu sur un relevé : premier raid de chaque partie, une graine
//       sans raid ou un raid sans issue en échec dans les deux bras, parade ≥ 50 % sauvés et sans parade ≥ 80 % tombés ;
//       publié sans verdict ;
//   (12) (lot L3, tâche 6, décision 145 g) J3-75 lu sur un relevé : le premier cran du Scripté complet, présents, avant
//       le tic 1 200, médiane et quartiles ; publié sans verdict ;
//   (3) bis (lot L3, tâche 3) la variante pillerPartout, le contournement « Piller partout » du § 3.1 : le Scripté au cran
//       2 ; publiée sans verdict (mutation Q1 de tools/sondes/mutations-l33.mjs).
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as VC from '../tools/verif-carmin.mjs';
import * as OA from '../src/logique/lieux/objectifs-acte2.js';
import { chargerLieu } from '../src/logique/lieux/charger.js';
import { clesChangees, lireRegistre } from '../tools/verifier-recalages.mjs';

const {
  DONNEES_BASE, donneesEssai, donneesDuLieu, lieuCarmin, placeC2, quantiteLevier1, jouerCarmin, verdictCarmin,
  publicationCarmin, prochainEssai, RefusVerif, VARIANTES, ESSAIS_MAX, QUANTITE_MIN, PAS_C2, PAS_C2_MAX,
} = VC;
const OUTIL = fileURLToPath(new URL('../tools/verif-carmin.mjs', import.meta.url));
const REGISTRE = fileURLToPath(new URL('../docs/v2/j3/recalages.md', import.meta.url));

test('verif-carmin (1) : la base est carmin.json ; les leviers 1, 2 et 3 ne changent que les clés que le registre des recalages (tableau « Leviers ») donne à Carmin ; 4 y est une règle au directeur, 5 au directeur (valeur ambiguë)', () => {
  const base = lieuCarmin();
  assert.deepEqual(DONNEES_BASE, { quantite: 100, plafond: 3, pasC2: 0 });
  assert.deepEqual(donneesDuLieu(base), DONNEES_BASE);
  assert.deepEqual(clesChangees(base, donneesEssai(base, DONNEES_BASE)), [], 'l\'essai de base est le lieu');
  const leviers = lireRegistre(readFileSync(REGISTRE, 'utf8')).leviers.filter(l => l.lieu === 'carmin');
  const de = n => leviers.find(l => l.levier.replace(/\s*\(directeur\)/, '') === n);
  assert.deepEqual(leviers.map(l => l.levier), ['1', '2', '3', '4 (directeur)', '5']);
  const l1 = donneesEssai(base, { quantite: 95 }), l2 = donneesEssai(base, { plafond: 2 }), l3 = donneesEssai(base, { pasC2: 1 });
  assert.equal(l1.objectif.quantite, 95);
  assert.deepEqual(l1.objectifVariante, base.objectifVariante, 'la variante garde ses 90 P');
  assert.equal(l2.observateur.plafond, 2);
  assert.deepEqual([l3.gisements[8].x, l3.gisements[8].y], [43, 88]);
  assert.deepEqual(clesChangees(base, l1).sort(), de('1').cles.sort(), 'levier 1 : ses clés au registre');
  assert.deepEqual(clesChangees(base, l2).sort(), de('2').cles.sort(), 'levier 2 : ses clés au registre');
  for (let p = 1; p <= PAS_C2_MAX; p++) assert.deepEqual(clesChangees(base, donneesEssai(base, { pasC2: p })).sort(), de('3').cles.sort(), `levier 3, pas ${p} : ses clés au registre`);
  assert.match(de('4').decision, /au directeur/);
  assert.match(de('4').pas, /desRonde/);
  assert.match(de('5').decision, /au directeur/);
  for (const n of ['1', '2', '3']) assert.doesNotMatch(de(n).decision, /au directeur/, `levier ${n} : une donnée, sans décision à attendre`);
  for (const d of [{ quantite: 89 }, { quantite: 101 }, { quantite: 95.5 }, { plafond: 1 }, { plafond: 4 }, { pasC2: -1 }, { pasC2: PAS_C2_MAX + 1 }, { pasC2: 0.5 }]) {
    assert.throws(() => donneesEssai(base, d), RangeError, JSON.stringify(d));
  }
  assert.equal(QUANTITE_MIN, 90, 'au-dessus de 1,1 × 80,8 = 89 P');
  assert.doesNotThrow(() => donneesEssai(base, { quantite: 90 }));
});

test('verif-carmin (1) bis : les places de C2 du levier 3, par pas de 5 cellules vers le départ ; chaque disque dans la boîte, libre de mur, loin des autres gisements', () => {
  const base = lieuCarmin(), d0 = Math.hypot(46 - 22, 92 - 57);
  assert.equal(PAS_C2, 5);
  assert.deepEqual(placeC2(0), [46, 92]);
  assert.deepEqual([1, 2, 3].map(placeC2), [[43, 88], [40, 84], [38, 80]]);
  for (let p = 1; p <= PAS_C2_MAX; p++) {
    const d = donneesEssai(base, { pasC2: p }), c = d.gisements[8], m = chargerLieu(d, { graine: 1 }), L = m.L;
    assert.ok(Math.abs(Math.hypot(c.x - 22, c.y - 57) - (d0 - 5 * p)) <= 1, `pas ${p} : ${Math.hypot(c.x - 22, c.y - 57).toFixed(2)} du départ`);
    for (let y = c.y - 2; y <= c.y + 2; y++) for (let x = c.x - 2; x <= c.x + 2; x++) {
      if ((x - c.x) ** 2 + (y - c.y) ** 2 > 4) continue;
      assert.ok((x - 57) ** 2 + (y - 57) ** 2 < 55 * 55);
      assert.equal(m.mur[y * L + x], 0);
    }
    for (const g of d.gisements) if (g.numero !== 8) assert.ok(Math.hypot(g.x - c.x, g.y - c.y) > 4, `pas ${p} : disque de C2 loin du gisement ${g.numero}`);
  }
});

test('verif-carmin (1) ter : la valeur du levier 1, le plus grand entier sous 0,9 × S*, au-dessus de 89 P, sous le seuil en cours ; sinon aucune', () => {
  assert.equal(quantiteLevier1(110, 100), 98, '0,9 × 110 = 99 : 98');
  assert.equal(quantiteLevier1(100.5, 100), 90, '0,9 × 100,5 = 90,45 : 90');
  assert.equal(quantiteLevier1(100, 100), null, '0,9 × 100 = 90 : 89, sous la borne de 90');
  assert.equal(quantiteLevier1(95, 100), null, '0,9 × 95 = 85,5 : sous 89, aucune valeur');
  assert.equal(quantiteLevier1(120, 100), null, '0,9 × 120 = 108 : le seuil en cours tient déjà sous la borne');
  assert.equal(quantiteLevier1(108, 95), null, '0,9 × 108 = 97,2 : 97 n\'est pas sous 95');
  assert.equal(quantiteLevier1(null, 100), null);
});

test('verif-carmin (2) : stockCompte rend le stock de l\'objectif « stock » (progrès de l\'évaluation) ; la part en Citerne ne compte que les cellules de Citerne (facteurC 4)', () => {
  const { stockCompte, evaluerActeII } = OA;
  assert.equal(typeof stockCompte, 'function', 'stockCompte exporté par objectifs-acte2.js');
  const d = lieuCarmin(); d.objectif.quantite = 1000;   // (S/q sous 1 : le progrès lit S)
  const m = chargerLieu(d, { graine: 1 }), L = m.etat.lieu, org = m.organismes[1];
  assert.equal(evaluerActeII(m, L, org), 0);
  const S = stockCompte(m, org, 1);
  assert.ok(S > 0, `la goutte porte du P (${S})`);
  assert.equal(L.etatObjectif.progres, Math.floor(1000 * (0.5 * Math.min(1, S / 1000) + 0.5)), 'colonies à 120 > 60 : la moitié');
  assert.equal(stockCompte(m, org, 1, true), 0, 'aucune Citerne au départ');
  // trois cellules du corps en Citerne (facteurC 4, FACTEUR_C_CITERNE) : la part en Citerne est leur stock, le stock
  // total grandit de 3 × leur capacité
  const cel = [org.liste[0], org.liste[1], org.liste[2]], P = org.P, k = 1;
  const part = i => m.provision[k][i] + (P.capacite[k] * m.m[i] + P.capaciteVeine[k] * m.vol[i]) * 4 * m.phi[k][i] + m.chantier[k][i];
  const ajout = cel.reduce((s, i) => s + 3 * (P.capacite[k] * m.m[i] + P.capaciteVeine[k] * m.vol[i]) * m.phi[k][i], 0);
  for (const i of cel) m.facteurC[i] = 4;
  assert.ok(Math.abs(stockCompte(m, org, 1, true) - cel.reduce((s, i) => s + part(i), 0)) < 1e-9);
  assert.ok(Math.abs(stockCompte(m, org, 1) - (S + ajout)) < 1e-9);
  // une cellule hors du corps ne compte pas, même en Citerne
  const hors = m.N - m.L - 2; m.facteurC[hors] = 4;
  assert.ok(Math.abs(stockCompte(m, org, 1, true) - cel.reduce((s, i) => s + part(i), 0)) < 1e-9);
});

test('verif-carmin (2) bis : une partie rend sa ligne (pouls, rondes, événements, colonies, matière) ; même graine, même empreinte', () => {
  const a = jouerCarmin({ graine: 1, variante: 'inerte', duree: 1810 }), b = jouerCarmin({ graine: 1, variante: 'inerte', duree: 300 }), c = jouerCarmin({ graine: 1, variante: 'inerte', duree: 300 });
  assert.equal(b.empreinteFin, c.empreinteFin);
  assert.deepEqual([a.lieu, a.variante, a.graine, a.tics, a.fin], ['carmin', 'inerte', 1, 1810, 7210]);
  assert.deepEqual(a.donnees, DONNEES_BASE);
  assert.equal(a.issue.etat, 'enCours');
  assert.equal(a.ticGagne, null);
  for (const c of ['stockP', 'revenuP', 'revenuS', 'c1', 'c2']) assert.equal(a.pouls[c].length, 30, `${c} : une valeur par fin de pouls (60 à 1 800)`);
  assert.ok(a.pouls.c1.every(n => n > 119 && n <= 120 + 1e-9), 'sans extraction, C1 reste à 120');
  assert.ok(a.pouls.revenuP.every(x => x === 0), 'l\'inerte n\'extrait aucun P');
  assert.equal(a.rondes.length, 1);
  const r = a.rondes[0];
  assert.equal(r.tic, 1800);
  for (const c of ['stockP', 'stockS', 'partCiterne', 'c1', 'c2', 'portee', 'vitesse', 'cellules', 'largeur', 'revenuP', 'revenuS', 'prise', 'cellulesCarmin']) assert.ok(Object.hasOwn(r, c), `ronde : ${c}`);
  assert.equal(r.stockP, a.pouls.stockP[29]);
  assert.equal(r.partCiterne, 0);
  assert.ok(a.portee0 > 0 && r.portee >= a.portee0, `portée ${a.portee0} puis ${r.portee}`);
  assert.equal(r.vitesse, (r.portee - a.portee0) / 3, 'vitesse du front : la portée gagnée par minute (3 min la ronde)');
  assert.ok(r.cellules > 0 && r.cellulesCarmin > 0);
  for (const e of ['c1Atteint', 'retenueAcceptee', 'c2Atteint', 'siteMurCiterne', 'citerneActive', 'raidAnnonce', 'lieuGagne']) assert.ok(Object.hasOwn(a.evenements, e), `événement ${e}`);
  assert.equal(a.evenements.citerneActive, null);
  assert.deepEqual([a.raids, a.interventions.filter(i => i.genre === 4)], [[], []], 'aucun raid avant la ronde 3');
  assert.ok(a.matiere.ecartMax < 1e-9, `matière ${a.matiere.ecartMax}`);
  assert.equal(a.score, Math.min(a.avancement, 0.999));
  assert.ok(Number.isFinite(a.stockFin) && a.stockFin >= 0, 'le stock compté au dernier tic joué');
});

// (lot L3, tâche 2) refondu : le Scripté est là. Forme d'avant (tâche 1) : « les variantes du Scripté attendent la tâche 2
// du lot L3 (refus qui la nomme) » — assert.throws(() => jouerCarmin({ graine: 1, variante: v, duree: 10 }), e => e
// instanceof RefusVerif && /tâche 2 du lot L3/.test(e.message), v). Aujourd'hui chaque variante joue le Scripté de
// tools/automates/scriptes.mjs, sans refus, avec les options de la variante.
test('verif-carmin (3) : les variantes du Scripté jouent le Scripté de scriptes.mjs (sans refus) avec leurs options ; une fabrique passée par un essai est jouée avec les options de la variante', () => {
  const options = { complet: {}, sansParade: { parade: false }, jardinier: { jardinier: true }, sansCiterne: { sansCiterne: true }, cueillirSansCiterne: { cran: 0, sansCiterne: true } };
  for (const [v, o] of Object.entries(options)) {
    assert.equal(VARIANTES[v].automate, 'scripte');
    assert.deepEqual(VARIANTES[v].options, o, v);
    const l = jouerCarmin({ graine: 1, variante: v, duree: 10 });
    assert.equal(l.variante, v);
    assert.equal(l.commandes.regler, 1, `${v} : le regler garde du tic 0 du Scripté`);
    const m = VC.scripteCarmin(o).memoire;
    assert.deepEqual([m.parade, m.jardinier, m.sansCiterne, m.cran], [o.parade !== false && !o.jardinier, !!o.jardinier, !!o.sansCiterne, o.cran ?? 1], v);
  }
  for (const v of ['naif', 'aleatoire', 'inerte', 'expert', 'novice']) assert.ok(Object.hasOwn(VARIANTES, v), v);
  const recues = [];
  const politique = o => { recues.push(o); return { avant() {}, apres() {} }; };
  const l = jouerCarmin({ graine: 1, variante: 'cueillirSansCiterne', duree: 60, politique });
  assert.deepEqual(recues, [{ cran: 0, sansCiterne: true }]);
  assert.equal(l.variante, 'cueillirSansCiterne');
});

// des lignes fabriquées
const ligne = (variante, graine, o = {}) => ({
  lieu: 'carmin', variante, graine, donnees: { ...DONNEES_BASE }, fin: 7210,
  ticGagne: o.gagne === false ? null : 7200, issue: { etat: o.gagne === false ? 'perdu' : 'gagne', cause: o.gagne === false ? (o.cause ?? 'stockInsuffisant') : null, tic: 7200 },
  stockFin: o.stockFin ?? 120, partCiterneFin: o.part ?? 0.5, interventions: o.antibio ? [{ tic: 5400, genre: 4, gisement: 8 }] : [],
  raids: o.raid ? [{ tA: 3900, sauve: o.raid === 'sauve', c2Tenu: o.raid === 'sauve' }] : [],
  evenements: { c1Atteint: 400, retenueAcceptee: 420, c2Atteint: 1500, siteMurCiterne: 2400, citerneActive: o.citerne ?? 3000, raidAnnonce: o.raid ? 3900 : null, lieuGagne: o.gagne === false ? null : 7200 },
});
const plage = (v, a, b, f = () => ({})) => Array.from({ length: b - a + 1 }, (_, k) => ligne(v, a + k, f(a + k)));

// (lot L3, tâche 3) le contournement « Piller partout » du § 3.1 (« Contournements à mesurer », le Glouton : « il doit
// perdre ») : le Scripté au cran 2 (Piller) sur chaque colonie tenue, le reste du Scripté gardé ; publié sans verdict
// (J3-36 a, le Glouton de politique-glouton.js, est au lot R10 et ne se juge pas ici). Mutation qui doit faire échouer
// l'essai : la variante jouée au cran 1 (Q1 de tools/sondes/mutations-l33.mjs).
test('verif-carmin (3) bis : la variante pillerPartout joue le Scripté au cran 2 (Piller) ; publiée sans verdict', () => {
  assert.equal(VARIANTES.pillerPartout.automate, 'scripte');
  assert.deepEqual(VARIANTES.pillerPartout.options, { cran: 2 });
  const recues = [];
  const politique = o => { recues.push(o); return { avant() {}, apres() {} }; };
  const l = jouerCarmin({ graine: 1, variante: 'pillerPartout', duree: 60, politique });
  assert.deepEqual(recues, [{ cran: 2 }]);
  assert.equal(l.variante, 'pillerPartout');
  assert.equal(VC.scripteCarmin(VARIANTES.pillerPartout.options).memoire.cran, 2);
  // la publication la donne parmi les variantes ; le verdict ne la juge pas
  const L = [...plage('complet', 1, 10), ...plage('pillerPartout', 1, 10, () => ({ gagne: false, stockFin: 4 }))];
  assert.deepEqual(publicationCarmin(L).variantes.pillerPartout, { n: 10, victoires: 0, stockMoyen: 4 });
  assert.deepEqual(verdictCarmin(L).juges, ['J3-64']);
});

test('verif-carmin (4) : le verdict — J3-64 (victoire au tic 7 200 sur les graines 1 à 10), J3-70, J3-71 (sansCiterne : perd ≥ 18 et stock moyen ≤ 85 P ; cueillirSansCiterne : perd ≥ 18) ; un critère sans ses lignes n\'est pas jugé ; sans J3-64, refus', () => {
  assert.throws(() => verdictCarmin(plage('complet', 1, 9)), RangeError);
  assert.throws(() => verdictCarmin([...plage('complet', 1, 10), ligne('complet', 3)]), RangeError, 'une graine deux fois');
  let v = verdictCarmin(plage('complet', 1, 10));
  assert.deepEqual([v.passe, v.juges, v.absents], [true, ['J3-64'], ['J3-70', 'J3-71 sansCiterne', 'J3-71 cueillirSansCiterne']]);
  v = verdictCarmin(plage('complet', 1, 10, g => (g === 4 ? { gagne: false } : {})));
  assert.deepEqual([v.passe, v.manques, v.detail.j364.victoires, v.detail.j364.causes], [false, ['J3-64'], 9, { stockInsuffisant: 1 }]);
  // J3-71
  const C = plage('complet', 1, 20);
  const sc = (perd, stock) => plage('sansCiterne', 1, 20, g => (g <= perd ? { gagne: false, stockFin: stock } : { stockFin: stock }));
  v = verdictCarmin([...C, ...sc(18, 80)]);
  assert.equal(v.tient.j371sansCiterne, true);
  assert.equal(verdictCarmin([...C, ...sc(17, 80)]).tient.j371sansCiterne, false, '17 défaites');
  v = verdictCarmin([...C, ...sc(20, 86)]);
  assert.equal(v.tient.j371sansCiterne, false, 'stock moyen 86 P > 85');
  assert.equal(v.detail.j371sansCiterne.stockMoyen, 86);
  assert.equal(verdictCarmin([...C, ...sc(20, 85)]).tient.j371sansCiterne, true, '85 P tient');
  const cs = perd => plage('cueillirSansCiterne', 1, 20, g => (g <= perd ? { gagne: false } : {}));
  assert.equal(verdictCarmin([...C, ...cs(18)]).tient.j371cueillirSansCiterne, true);
  assert.equal(verdictCarmin([...C, ...cs(17)]).tient.j371cueillirSansCiterne, false);
  // J3-70
  // victoires sur 11 à 30 : le Scripté c, le naïf n, l'aléatoire a, l'inerte i (les premières graines de la plage)
  const gagnees = k => g => (g - 11 < k ? {} : { gagne: false });
  const V = (c, n, a, i) => [...plage('complet', 1, 10), ...plage('complet', 11, 30, gagnees(c)), ...plage('naif', 11, 30, gagnees(n)), ...plage('aleatoire', 11, 30, gagnees(a)), ...plage('inerte', 11, 30, gagnees(i))];
  assert.equal(verdictCarmin(V(18, 10, 6, 0)).tient.j370, true);
  assert.equal(verdictCarmin(V(17, 10, 6, 0)).tient.j370, false, 'le Scripté sous 18');
  assert.equal(verdictCarmin(V(18, 10, 7, 0)).tient.j370, false, 'l\'aléatoire perd 13');
  assert.equal(verdictCarmin(V(18, 10, 2, 1)).tient.j370, false, 'l\'inerte gagne une graine');
  assert.equal(verdictCarmin(V(18, 4, 6, 0)).tient.j370, false, 'naïf sous aléatoire de deux graines');
});

test('verif-carmin (4) bis : la publication — S* (stock médian à la fin du Scripté complet), part en Citerne, antibiotiques, raids, C2 prise, Citerne tardive, événements médians', () => {
  const L = plage('complet', 1, 10, g => ({ stockFin: 100 + g, part: 0.4, antibio: g <= 4, raid: g <= 6 ? (g <= 3 ? 'tombe' : 'sauve') : null, citerne: g <= 6 ? 3000 : 4000 }));
  const p = publicationCarmin(L).livraison;
  assert.equal(p.n, 10);
  assert.equal(p.sEtoile, 105.5);
  assert.ok(Math.abs(p.partCiterne - 0.4) < 1e-12);
  assert.equal(p.antibiotique, 0.4);
  assert.equal(p.c2Prise, 0.3);
  assert.equal(p.citerneTardive, 0.4);
  assert.equal(p.raids, 6);
  assert.equal(p.evenements.citerneActive, 3000);
  const v = verdictCarmin(L);
  assert.deepEqual([v.detail.j364.sEtoile, v.detail.j364.antibiotique, v.detail.j364.c2Prise, v.detail.j364.citerneTardive], [105.5, 0.4, 0.3, 0.4]);
});

test('verif-carmin (5) : le levier suivant — 1 (stock insuffisant, une valeur admise), 2 (antibiotique > 30 %), 3 (C2 prise > 50 %), 4 (directeur), 5 (directeur) ; trois leviers sans succès ou 8 essais : au directeur', () => {
  const essai = (donnees, f) => ({ donnees: { ...DONNEES_BASE, ...donnees }, verdict: verdictCarmin(plage('complet', 1, 10, f)) });
  assert.equal(prochainEssai([essai({}, () => ({}))]).action, 'tenu');
  // levier 1 : S* médian 110 (0,9 × 110 = 99) : 98
  let p = prochainEssai([essai({}, g => ({ gagne: g > 3, stockFin: 110 }))]);
  assert.deepEqual([p.action, p.levier, p.donnees], ['essai', '1', { quantite: 98, plafond: 3, pasC2: 0 }]);
  // aucune valeur du levier 1 (S* 95) ; antibiotique dans 4 parties sur 10 : levier 2
  p = prochainEssai([essai({}, g => ({ gagne: g > 3, stockFin: 95, antibio: g <= 4 }))]);
  assert.deepEqual([p.action, p.levier, p.donnees], ['essai', '2', { quantite: 100, plafond: 2, pasC2: 0 }]);
  // l'antibiotique dans 3 parties sur 10 (30 %, pas plus) : pas de levier 2
  p = prochainEssai([essai({}, g => ({ gagne: g > 3, stockFin: 95, antibio: g <= 3 }))]);
  assert.equal(p.action, 'directeur');
  // C2 prise dans 6 graines : levier 3, un pas
  p = prochainEssai([essai({}, g => ({ gagne: g > 6, stockFin: 95, cause: 'colonieSousSeuil', raid: g <= 6 ? 'tombe' : 'sauve' }))]);
  assert.deepEqual([p.action, p.levier, p.donnees], ['essai', '3', { quantite: 100, plafond: 3, pasC2: 1 }]);
  // au dernier pas, C2 encore prise : levier 4 (directeur)
  p = prochainEssai([essai({}, () => ({})), essai({ pasC2: PAS_C2_MAX }, g => ({ gagne: g > 6, stockFin: 95, cause: 'colonieSousSeuil', raid: g <= 6 ? 'tombe' : 'sauve' }))]);
  assert.deepEqual([p.action, p.levier], ['directeur', '4 (directeur)']);
  assert.match(p.raison, /desRonde/);
  // Citerne active après 6:00 dans 6 parties : levier 5 (directeur, valeur ambiguë)
  p = prochainEssai([essai({}, g => ({ gagne: g > 6, stockFin: 95, citerne: g <= 6 ? 4000 : 3000 }))]);
  assert.deepEqual([p.action, p.levier], ['directeur', '5']);
  assert.match(p.raison, /ambigu/);
  // trois leviers essayés (1, 2, 3) sans succès : au directeur
  const tous = [essai({}, g => ({ gagne: g > 3, stockFin: 110 })), essai({ quantite: 98 }, g => ({ gagne: g > 3, stockFin: 95, antibio: g <= 4 })),
    essai({ quantite: 98, plafond: 2 }, g => ({ gagne: g > 6, stockFin: 95, raid: g <= 6 ? 'tombe' : 'sauve' })), essai({ quantite: 98, plafond: 2, pasC2: 1 }, g => ({ gagne: g > 6, stockFin: 95, raid: g <= 6 ? 'tombe' : 'sauve' }))];
  p = prochainEssai(tous);
  assert.equal(p.action, 'directeur');
  assert.match(p.raison, /trois leviers/);
  // 8 essais
  const huit = Array.from({ length: ESSAIS_MAX }, () => essai({}, g => ({ gagne: g > 3, stockFin: 110 })));
  p = prochainEssai(huit);
  assert.equal(p.action, 'directeur');
  assert.match(p.raison, /8 essais/);
});

// (lot L3, tâche 2) refondu : la dernière commande jouait la variante complet refusée tant que le Scripté manquait. Forme
// d'avant : assert.equal(r.status, 2) ; assert.match(r.stderr, /tâche 2 du lot L3/). Aujourd'hui elle joue la partie
// (code 0) et rend sa ligne.
test('verif-carmin (6) : la ligne de commande — --verdict (code 0 ou 1), --places, une option inconnue (code 2), la variante complet jouée par le Scripté (code 0, une ligne)', () => {
  const d = mkdtempSync(join(tmpdir(), 'verif-carmin-'));
  try {
    const f = join(d, 'r.jsonl'), g = join(d, 'p.jsonl');
    writeFileSync(f, plage('complet', 1, 10).map(l => JSON.stringify(l)).join('\n') + '\n');
    writeFileSync(g, plage('complet', 1, 10, k => (k === 1 ? { gagne: false, stockFin: 110 } : { stockFin: 110 })).map(l => JSON.stringify(l)).join('\n') + '\n');
    let r = spawnSync(process.execPath, [OUTIL, '--verdict', f], { encoding: 'utf8' });
    assert.equal(r.status, 0, r.stderr);
    const o = JSON.parse(r.stdout);
    assert.deepEqual([o.passe, o.juges], [true, ['J3-64']]);
    assert.ok(o.publication && o.publication.livraison);
    r = spawnSync(process.execPath, [OUTIL, '--verdict', g], { encoding: 'utf8' });
    assert.equal(r.status, 1);
    r = spawnSync(process.execPath, [OUTIL, '--prochain', g], { encoding: 'utf8' });
    assert.equal(r.status, 0, r.stderr);
    assert.equal(JSON.parse(r.stdout).action, 'essai');
    r = spawnSync(process.execPath, [OUTIL, '--places'], { encoding: 'utf8' });
    assert.equal(r.status, 0, r.stderr);
    assert.deepEqual(r.stdout.trim().split('\n').map(x => JSON.parse(x).c2), [[46, 92], [43, 88], [40, 84], [38, 80]]);
    r = spawnSync(process.execPath, [OUTIL, '--inconnue'], { encoding: 'utf8' });
    assert.equal(r.status, 2);
    r = spawnSync(process.execPath, [OUTIL, '--variante', 'complet', '--graines', '1-1', '--duree', '10'], { encoding: 'utf8' });
    assert.equal(r.status, 0, r.stderr);
    const l = JSON.parse(r.stdout.trim());
    assert.deepEqual([l.variante, l.graine, l.tics], ['complet', 1, 10]);
  } finally { rmSync(d, { recursive: true, force: true }); }
});

// (lot L3, tâche 1, avec la sonde des mutations : l'ordre « dans cet ordre, un à la fois » du § 3.1) quand le stock manque
// avec une valeur admise et que l'antibiotique tombe aussi, le levier 1 passe avant le levier 2. Mutation qui doit faire
// échouer l'essai : l'ordre des leviers 1 et 2 inversé (V6 de tools/sondes/mutations-l31.mjs).
test('verif-carmin (5) bis : le levier 1 passe avant le levier 2 quand les deux conditions tiennent', () => {
  const v = verdictCarmin(plage('complet', 1, 10, g => ({ gagne: g > 3, stockFin: 110, antibio: g <= 5 })));
  const p = prochainEssai([{ donnees: { ...DONNEES_BASE }, verdict: v }]);
  assert.deepEqual([p.action, p.levier, p.donnees], ['essai', '1', { quantite: 98, plafond: 3, pasC2: 0 }]);
  const p2 = prochainEssai([{ donnees: { ...DONNEES_BASE }, verdict: v }, { donnees: { ...DONNEES_BASE, quantite: 98 }, verdict: v }]);
  assert.deepEqual([p2.action, p2.levier, p2.donnees], ['essai', '2', { quantite: 98, plafond: 2, pasC2: 0 }], 'le seuil à 98 et S* 110 : le levier 1 n\'a plus de valeur, le 2 vient');
});

// (lot L3, tâche 2 ; m1 et m2 de contre-l3-1.md, avant le premier --prochain joué) une partie de deux rondes qui extrait
// du P (le naïf, 3 610 tics, graine 1, joué par la fabrique d'un essai pour relever les événements publiés) : revenus de
// P positifs ; le revenu de la ronde 2 est la moyenne de ses 30 pouls ; la vitesse de chaque ronde, la portée gagnée sur
// la ronde / 3 ; c1Atteint, c2Atteint et c2Revele égaux aux premiers gisementAtteint et gisementRevele publiés pour le
// joueur (numéros du lieu ; m1 : c2Revele lu sur C2 + 1 restait nul). Mutations qui doivent faire échouer l'essai : le
// signe du revenu de P par pouls (M1), porteeAvant non mis à jour (M3), rP et rS non mis à jour (M3b), c1Atteint lu sur
// C1 + 1 (M4), c2Revele lu sur C2 + 1 (m1).
test('verif-carmin (2) ter : le naïf sur deux rondes (graine 1, 3 610 tics) — revenus de P positifs, revenu et vitesse de la ronde 2 relus ; événements égaux aux gisementAtteint et gisementRevele publiés', { timeout: 120000 }, async () => {
  const { creerNaif } = await import('../src/jeu/automates/naif.js');
  const publies = [];
  const politique = () => {
    const n = creerNaif(1);
    return { ...n, avant: P => n.avant?.(P), apres(P, ev) { for (const e of ev) if ((e.type === 'gisementAtteint' || e.type === 'gisementRevele') && e.org === 1) publies.push(e); return n.apres(P, ev); }, get derniereDecision() { return n.derniereDecision; } };
  };
  const l = jouerCarmin({ graine: 1, variante: 'complet', duree: 3610, politique });
  assert.equal(l.rondes.length, 2);
  assert.ok(l.pouls.revenuP.every(x => x >= 0) && l.pouls.revenuP.some(x => x > 0), 'revenus de P par pouls positifs');
  const r2 = l.pouls.revenuP.slice(30, 60).reduce((a, b) => a + b, 0) / 30;
  assert.ok(l.rondes[1].revenuP > 0);
  assert.ok(Math.abs(l.rondes[1].revenuP - r2) < 1e-9, `revenu de la ronde 2 ${l.rondes[1].revenuP} contre ${r2}`);
  assert.ok(Math.abs(l.rondes[0].vitesse - (l.rondes[0].portee - l.portee0) / 3) < 1e-9);
  assert.ok(Math.abs(l.rondes[1].vitesse - (l.rondes[1].portee - l.rondes[0].portee) / 3) < 1e-9);
  const premier = (type, cle, n) => publies.find(e => e.type === type && e[cle] === n)?.tic ?? null;
  assert.equal(l.evenements.c1Atteint, premier('gisementAtteint', 'numero', 7));
  assert.equal(l.evenements.c2Atteint, premier('gisementAtteint', 'numero', 8));
  assert.notEqual(l.evenements.c1Atteint, null, 'C1 atteinte par le naïf');
  assert.equal(l.c2Revele, premier('gisementRevele', 'gisement', 8));
  assert.notEqual(l.c2Revele, null, 'C2 révélée au naïf (m1 : tic 3 089)');
});

// (m2 de contre-l3-1.md) c2Tenu se lit sur C2 : finirRaid, sur une partie du Scripté où C1 seule est tenue, note c2Tenu
// faux (et vrai sur C1 : la colonie lue est bien C2). Mutation qui doit faire échouer l'essai : c2Tenu lu sur C1 (M5).
test('verif-carmin (5) ter : finirRaid lit c2Tenu sur C2 (une partie où seule C1 est tenue : faux)', { timeout: 120000 }, async () => {
  const { creerPartie, avancerPartie, evenements, mondeDe } = await import('../src/jeu/partie.js');
  const { gisementTenu } = await import('../src/logique/coeur.js');
  const P = creerPartie(lieuCarmin(), { graine: 2 }), monde = mondeDe(P), org = monde.organismes[1], A = VC.scripteCarmin({});
  let t = 0;
  for (; t < 3000 && !gisementTenu(monde, org, 8); t++) { avancerPartie(P, 1); A.apres(P, evenements(P)); }
  assert.ok(gisementTenu(monde, org, 8) && !gisementTenu(monde, org, 9), `C1 seule tenue (tic ${monde.tic})`);
  const raids = [{ tA: 1, fin: null, sauve: null, pertes: null, c2Tenu: null }];
  VC.finirRaid(raids, { tic: monde.tic, sauve: 0, pertes: 3 }, monde, org);
  assert.deepEqual(raids[0], { tA: 1, fin: monde.tic, sauve: 0, pertes: 3, c2Tenu: false });
});

// (m2 de contre-l3-1.md) l'antibiotique (> 30 %) et C2 prise (> 50 %) ensemble, le stock sans manque : le levier 2 passe
// avant le 3. Mutation qui doit faire échouer l'essai : le levier 3 avant le 2 (M2).
test('verif-carmin (5) quater : antibiotique et C2 prise ensemble — le levier 2 vient avant le 3', () => {
  const v = verdictCarmin(plage('complet', 1, 10, g => ({ gagne: g > 6, cause: 'plusDeCoeur', stockFin: 110, antibio: g <= 4, raid: g <= 6 ? 'pris' : 'sauve' })));
  assert.ok(v.detail.j364.antibiotique > 0.3 && v.detail.j364.c2Prise > 0.5);
  const p = prochainEssai([{ donnees: { ...DONNEES_BASE }, verdict: v }]);
  assert.deepEqual([p.action, p.levier, p.donnees], ['essai', '2', { quantite: 100, plafond: 2, pasC2: 0 }]);
});

// Décision 145 (a) du J3 (lot L3, tâche 5) : la graine 26 du Scripté complet se joue jusqu'au bout. Avant la décision,
// `remplacer` visant l'épingle d'une Morsure (tic 4 560, épingle 31) plantait la logique (`TypeError` à `verrouiller`,
// lot-l3-3.md § 4.1) : la partie n'avait pas de ligne.
test('verif-carmin (7) : décision 145 (a) — la graine 26 du Scripté complet se joue jusqu\'au bout (issue au tic 7 200, sans plantage)', { timeout: 600000 }, () => {
  const l = jouerCarmin({ graine: 26, variante: 'complet' });
  assert.notEqual(l.issue.etat, 'enCours', `issue ${JSON.stringify(l.issue)}`);
  assert.equal(l.issue.tic, 7200, 'jugée au tic 7 200');
  assert.ok(l.tics >= 7200, `tics joués ${l.tics}`);
  assert.ok(l.matiere.ecartMax < 1e-6, `matière ${l.matiere.ecartMax}`);
});

// Décision 145 (b) du J3 (lot L3, tâche 5 ; D3 de lot-l3-2.md, D2 de lot-l3-3.md) : les jetons de Carmin passent de 3 à 4,
// une donnée inscrite au registre des recalages (J3-84) ; le raid en demande toujours 3, `raids.desRonde` reste 3.
test('verif-carmin (8) : décision 145 (b) — Carmin a 4 jetons au lieu, le raid en demande 3, desRonde 3 ; la clé changée a sa ligne au registre des recalages', async () => {
  const { DONNEES_RIVALES } = await import('../src/logique/rivales/donnees.js');
  const l = lieuCarmin();
  assert.equal(l.rivales[0].jetons, 4);
  assert.equal(DONNEES_RIVALES.raid.jetons, 3, 'raid.jetons reste à 3');
  assert.deepEqual(l.raids, { desRonde: 3 });
  const lignes = lireRegistre(readFileSync(REGISTRE, 'utf8')).lignes.filter(x => x.lieu === 'carmin' && x.cle === 'rivales[0].jetons');
  // (décision 256, lot T3-6 : la place A lui en rend 3, et l'écrit à sa ligne ; ce lieu-ci est celui d'avant. Forme d'avant : « une ligne au tableau »)
  assert.equal(lignes.length, 2, 'deux lignes au tableau « Recalages » : 3 vers 4, puis 4 vers 3');
  assert.deepEqual([lignes[0].avant, lignes[0].apres], ['3', '4']); assert.deepEqual([lignes[1].avant, lignes[1].apres], ['4', '3']);
  assert.match(lignes[0].decision, /décision 145/); assert.match(lignes[1].decision, /256/);
});

// Décision 145 (c) du J3 (lot L3, tâche 5 ; D2 de lot-l3-2.md) : la co-extraction d'une colonie est bornée par sa repousse
// la plus forte, r·K/4 (4,5 P par pouls) ; le premier preneur (le joueur, servi d'abord au tic) garde sa permise, le
// suivant reçoit le reste. À la graine 3 du Scripté complet, C2 (gisement 8 du lieu) est tenue par le joueur et prise par
// Carmin à la ronde 4 : C2 survit jusqu'au tic 7 200, et à chaque pouls de la ronde 4 où les deux prennent, la somme de
// leurs permises ne dépasse pas max(4,5 ; la permise du joueur). Avant la règle, après le passage à 4 jetons de Carmin
// (145 b), C2 survivait déjà (72,4 P au tic 7 200 : tools/sondes/carmin-l32.mjs --graine=3 --pas=600) mais la somme
// valait 4 + 0,78 P par pouls ; à 3 jetons, C2 mourait (lot-l3-2.md § 5.2).
test('verif-carmin (9) : décision 145 (c) — graine 3 : C2 survit à la ronde 4 sous deux preneurs, la somme de leurs permises bornée par r·K/4', { timeout: 600000 }, async () => {
  const { mondeDe } = await import('../src/jeu/partie.js');
  const { SU_PERMISE_DER, SUIVI_LARGEUR, populationColonie } = await import('../src/logique/retenue.js'), { pousser } = await import('../src/logique/poussee.js');
  const o = 8 * SUIVI_LARGEUR + SU_PERMISE_DER, releve = [];
  let C2fin = null, sterile = null;
  const politique = opts => {
    const s = VC.scripteCarmin(opts);
    return { ...s, avant(P) { mondeDe(P).executeurs.pousser = (monde, c) => pousser(monde, c, 40); s.avant?.(P); }, apres(P, ev) {
      const m = mondeDe(P);
      if (m.tic % 60 === 0 && m.tic > 5400 && m.tic <= 7200) releve.push({ tic: m.tic, joueur: m.organismes[1].retenueSuivi[o], carmin: m.organismes[2].retenueSuivi[o] });
      if (m.tic === 7200) { C2fin = populationColonie(m, 9); sterile = m.etatJ2.sterile[9]; }
      return s.apres(P, ev);
    }, get derniereDecision() { return s.derniereDecision; } };
  };
  // (refondu au lot S1-1f, décision 154 a : les deux preneurs de la graine 3 sont un relevé d'avant la pousse choisie ; la borne se
  // juge sur les données de son temps. Forme d'avant : sans `lieu`)
  // (refondu, lot T2b-1a, décision 182 a : ses Poussées aussi sont celles de son temps, versées au cœur en 60 tics (poussee.js, `quantiteRaid`). Sous la Poussée qui fait son chemin,
  // aucune graine de 1 à 26 n'a deux preneurs sur C2 à la ronde 4, et l'essai ne jugerait rien. Forme d'avant : la commande `pousser` telle que la règle la joue)
  // (refondu, lot T3-6, décision 279 a : les règles de commande de Premier contact, écrites dans Carmin, sont ôtées ici comme la pousse choisie, puisque ces deux preneurs sont un relevé d'avant elles. Forme d'avant :
  // seules `pousseChoisie` et `usureMorsure` l'étaient)
  const { pousseChoisie, usureMorsure, usure, service, appelDroit, tresorMinJoueur, ...lieu } = VC.lieuCarmin();
  jouerCarmin({ graine: 3, variante: 'complet', politique, lieu });
  assert.equal(sterile, 0, 'C2 n\'est pas un lysat au tic 7 200');
  assert.ok(C2fin > 0, `C2 au tic 7 200 : ${C2fin}`);
  const deux = releve.filter(r => r.joueur > 0 && r.carmin > 0);
  assert.ok(deux.length > 0, 'deux preneurs sur C2 à la ronde 4');
  for (const r of deux) assert.ok(r.joueur + r.carmin <= Math.max(0.15 * 120 / 4, r.joueur) + 1e-9, `tic ${r.tic} : joueur ${r.joueur}, Carmin ${r.carmin}`);
});

// Décision 145 (e) du J3 (lot L3, tâche 5) : les variantes du Scripté que la règle de choix mesure, chacune en complet et
// en sansCiterne (c1 sous sansCiterne n'a aucune Citerne : c'est sansCiterne lui-même) ; et les combinaisons c1 + b1.
test('verif-carmin (10) : décision 145 (e) — les variantes c1 (secondeCiterne), b1 (pillerSeul), b1SansCiterne et c1b1 jouent le Scripté avec leurs options', () => {
  const options = { c1: { secondeCiterne: true }, b1: { pillerSeul: true }, b1SansCiterne: { pillerSeul: true, sansCiterne: true }, c1b1: { secondeCiterne: true, pillerSeul: true } };
  for (const [v, o] of Object.entries(options)) {
    assert.equal(VARIANTES[v]?.automate, 'scripte', v);
    assert.deepEqual(VARIANTES[v].options, o, v);
    const l = jouerCarmin({ graine: 1, variante: v, duree: 10 });
    assert.equal(l.variante, v);
    const m = VC.scripteCarmin(o).memoire;
    assert.deepEqual([m.secondeCiterne, m.pillerSeul, m.sansCiterne], [!!o.secondeCiterne, !!o.pillerSeul, !!o.sansCiterne], v);
  }
});

// (lot L3, tâche 6 ; décisions 145 g et 146 : J3-35 et J3-75 rejugés après 145 e, publiés) la lecture du raid de J3-35
// sur un relevé (partie 2, J3-35 : « l'issue est lue au premier raid de chaque partie » ; « une graine sans raid compte
// comme échec dans les deux bras ») : le bras parade est le Scripté complet, le bras sans parade la variante sansParade,
// sur les mêmes graines (1 à 10 par défaut) ; pont sauvé ≥ 50 % avec la parade, tombé ≥ 80 % sans. Un raid sans
// issue (la partie finit avant raidFini, sauve null) compte comme échec dans les deux bras (Choix de la tâche, comme une
// graine sans raid). Publiée sans verdict : J3-35 est une batterie de 100 graines (R10), dont le préalable est J3-64.
// Mutations qui doivent faire échouer l'essai : l'issue lue au dernier raid ; une graine sans raid comptée sauvée au
// bras parade ; un raid sans issue compté tombé au bras sans parade ; le seuil de la parade lu « > 0,5 » ; les deux bras
// lus sur la même variante.
test('verif-carmin (11) : J3-35 lu sur un relevé — premier raid de chaque partie, graine sans raid ou raid sans issue en échec dans les deux bras ; parade ≥ 50 % sauvés, sans parade ≥ 80 % tombés ; publié', () => {
  assert.equal(typeof VC.lectureRaids, 'function');
  const issue = { s: 'sauve', t: 'tombe' };
  // bras : une chaîne de 10 lettres (s sauvé, t tombé, i raid sans issue, - sans raid), une par graine 1 à 10
  const bras = (v, motif) => plage(v, 1, 10, g => ({ raid: issue[motif[g - 1]] ?? null })).map((l, k) => {
    const c = motif[k];
    if (c === 'i') l.raids = [{ tA: 3900, sauve: null, c2Tenu: null }];
    if (c === 'S') l.raids = [{ tA: 3900, sauve: false, c2Tenu: false }, { tA: 5900, sauve: true, c2Tenu: true }];
    return l;
  });
  let r = VC.lectureRaids([...bras('complet', 'sssss-----'), ...bras('sansParade', 'tttttttt--')]);
  assert.deepEqual(r.parade, { n: 10, raids: 5, sauves: 5, tombes: 0, sansRaid: 5, sansIssue: 0, part: 0.5 });
  assert.deepEqual(r.sansParade, { n: 10, raids: 8, sauves: 0, tombes: 8, sansRaid: 2, sansIssue: 0, part: 0.8 });
  assert.equal(r.aLaLettre, true, '5 sauvés sur 10 et 8 tombés sur 10 tiennent la lettre');
  assert.deepEqual([r.graines, r.seuils], [[1, 10], { parade: 0.5, sansParade: 0.8 }]);
  // le premier raid fait l'issue : un raid tombé puis un raid sauvé compte tombé
  r = VC.lectureRaids([...bras('complet', 'ssssS-----'), ...bras('sansParade', 'tttttttt--')]);
  assert.deepEqual([r.parade.sauves, r.parade.tombes, r.parade.part, r.aLaLettre], [4, 1, 0.4, false]);
  // un raid sans issue : échec dans les deux bras
  r = VC.lectureRaids([...bras('complet', 'ssssi-----'), ...bras('sansParade', 'tttttttii-')]);
  assert.deepEqual([r.parade.sauves, r.parade.sansIssue, r.sansParade.tombes, r.sansParade.sansIssue, r.sansParade.part], [4, 1, 7, 2, 0.7]);
  assert.equal(r.aLaLettre, false);
  // aucun raid : 0 dans les deux bras
  r = VC.lectureRaids([...bras('complet', '----------'), ...bras('sansParade', '----------')]);
  assert.deepEqual([r.parade.part, r.sansParade.part, r.parade.sansRaid, r.aLaLettre], [0, 0, 10, false]);
  // un bras incomplet : pas de lecture ; une autre plage
  assert.equal(VC.lectureRaids([...bras('complet', 'ssssssssss'), ...bras('sansParade', 'tttttttttt').slice(1)]), null);
  assert.equal(VC.lectureRaids(bras('complet', 'ssssssssss')), null);
  r = VC.lectureRaids([...plage('complet', 11, 12, () => ({ raid: 'sauve' })), ...plage('sansParade', 11, 12, () => ({ raid: 'tombe' }))], [11, 12]);
  assert.deepEqual([r.parade.part, r.sansParade.part, r.aLaLettre], [1, 1, true]);
  // la publication la porte (graines 1 à 10), et null sans le bras sans parade
  assert.equal(publicationCarmin([...bras('complet', 'sssss-----'), ...bras('sansParade', 'tttttttt--')]).j335.aLaLettre, true);
  assert.equal(publicationCarmin(plage('complet', 1, 10)).j335, null);
});

// (lot L3, tâche 6 ; décision 145 g) J3-75, Carmin, publié sans verdict (§ 3.1 « Notion servie avant 2:00 » ; partie 4,
// J3-75 : « tic où la notion devient jouable avec une cible, médiane et quartiles »), lu sur les parties du Scripté
// complet du relevé (le novice de J3-76 n'est pas joué : écart) : le premier changement de cran du joueur
// (evenements.retenueAcceptee), son nombre, combien avant le tic 1 200 (2:00, strictement), ses quartiles (interpolation
// linéaire entre rangs, q = x[(n − 1)·p]). Mutations qui doivent faire échouer l'essai : « avant 2:00 » lu ≤ 1 200 ; les
// quartiles au rang le plus proche ; les parties sans retenue comptées au tic 0 ; une autre variante que complet lue.
test('verif-carmin (12) : J3-75 lu sur un relevé — premier cran du Scripté complet : présents, avant le tic 1 200, médiane et quartiles ; publié', () => {
  assert.equal(typeof VC.lectureNotion, 'function');
  const avec = tics => tics.map((t, k) => { const l = ligne('complet', k + 1); l.evenements.retenueAcceptee = t; return l; });
  let n = VC.lectureNotion(avec([600, 700, 800, 900, 1000]));
  assert.deepEqual(n, { evenement: 'retenueAcceptee', n: 5, presents: 5, avant1200: 5, q1: 700, mediane: 800, q3: 900, min: 600, max: 1000 });
  n = VC.lectureNotion(avec([400, 100, 300, 200]));
  assert.deepEqual([n.q1, n.mediane, n.q3], [175, 250, 325], 'interpolation linéaire entre rangs');
  n = VC.lectureNotion(avec([1199, 1200, null, 1500]));
  assert.deepEqual([n.n, n.presents, n.avant1200, n.min, n.max], [4, 3, 1, 1199, 1500], '1 200 n\'est pas avant 2:00 ; une partie sans retenue est absente');
  const autres = plage('naif', 1, 3).map(l => { l.evenements.retenueAcceptee = 10; return l; });
  assert.deepEqual(VC.lectureNotion([...avec([600, 700, 800, 900, 1000]), ...autres]).q1, 700, 'seul le Scripté complet est lu');
  assert.equal(VC.lectureNotion(autres), null, 'sans partie du Scripté complet');
  assert.equal(publicationCarmin(avec([600, 700, 800, 900, 1000])).j375.mediane, 800);
});
