// PLASMODE v2 — J4-01 : le troisième nutriment M circule sur le réseau de D ≥ 100 (cahier du J4, § 3.8.1 et J4-01 ; lot
// L11, tâche 1a). Scènes construites (src/logique/scenes-j4.js), Node :
//   (a) une arête de D < 100 porte un flux de M nul à 1e-15 près, sur 600 tics ; une arête de D ≥ 100 porte un flux > 0
//       quand φ_M diffère à ses bouts (scène ligneM : une ligne de 24 cellules, le cœur à l'ouest, une calcite à l'est, une
//       seule arête capillaire tenue à D = 50 au milieu, les autres tenues à D = 200) ;
//   (b) calcite : le prélevé par tic et par gisement est ≤ 2/60 M ; la somme sur un pouls ≤ 2 M ; 156 M (13 × 12, la
//       calcite des données) s'épuisent en 78 pouls de prélèvement plein (scène disqueM, réseau tenu à D = 200) ;
//   (c) une cellule hors de V_M n'absorbe aucun M (disqueM, réseau tenu à D = 50 ; puis la calcite seule hors du réseau) ;
//   (d) plafondCoeur rend [200, 80, 45] aux actes 3 et 4, [40, 20, 15] au provisoire ; le plafond du lieu est lu à tous les
//       actes ≥ 2, M compris (§ 3.8.1, Choix) ;
//   (e) verifierLieu accepte nutriments: 3 dès l'acte 3, le refuse avant, refuse une calcite à moins de 3 nutriments ; le
//       chargeur pose la calcite (nature, k = 2, 13 × 12 M, sans odeur) et le plafond à trois valeurs.
// L'état neuf (la nature des gisements, monde.etatJ2.natures) est déclaré : un instantané pris pendant l'extraction d'une
// calcite, repris dans un monde neuf ou dans le même monde, rejoue la même partie.
// (f) (l'arène Le noir) vient avec noir.json, à l'étape 2 du lot L11.
// Mutations qui doivent faire échouer ces essais (tools/sondes/mutations-l11-1a.mjs) : le masque de M retiré du transport
// (a) ; le masque retiré des veines (a, Qm) ; le seuil pris strict (D > 100) (a, arête à 100) ; le plafond de la calcite
// retiré (b) ; l'absorption hors de V_M permise (c) ; PLAFONDS[4] absent (d) ; le plafond du lieu lu seulement à l'acte II
// (d) ; nutriments 3 admis avant l'acte III (e) ; une calcite admise à deux nutriments (e).
// Corrections après contre-épreuve (docs/v2/j4/contre-l11-1a.md, m1 à m3 et D2 ; docs/v2/j4/lot-l11-1a.md, § 8) : deux
// organismes sur une même calcite (J4-01 b, « par tic et par gisement » : le prélevé de tous les organismes ensemble) ;
// un instantané pris un tic avant, pendant l'extraction, repris et rejoué ; l'arête « de b vers a » que masquerM n'a pas
// à lire (le transport ne range que des arêtes vers l'avant) ; les refus du lot C2 du J3 à l'acte II, mot pour mot
// (règle 8 du § 8 et § 4.2 : verifierLieuActes34 aux actes III et IV seulement). Mutations qui doivent faire échouer ces
// essais (M14 à M17 de la sonde) : le tic du prélevé non retenu (le prélevé remis à 0 à chaque organisme) ; la remise du
// prélevé après une restauration ôtée ; l'assertion de masquerM ôtée ; verifierLieuActes34 appelé à tous les actes.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { avancer, instantane, restaurer, empreinteMonde, creerMonde } from '../src/logique/monde.js';
import { installerRegles } from '../src/logique/regles.js';
import { creerCorps, naitre } from '../src/logique/corps.js';
import { poserGisement } from '../src/logique/sol.js';
import { plafondCoeur, placerCoeur, PLAFONDS, PLAFOND_PROVISOIRE } from '../src/logique/coeur.js';
import { verifierLieu, chargerLieu } from '../src/logique/lieux/charger.js';
import { SEUIL_D_M, PLAFOND_CALCITE, NATURES, natureGisement, masquerM } from '../src/logique/mineraux.js';
import { sceneLigneM, sceneDisqueM, LIGNE_M } from '../src/logique/scenes-j4.js';

const M = 2;
// le M d'une liste de cellules d'un organisme : stock mobile (capacite·m + capaciteVeine·vol)·φ, réserve, chantier
function contenuM(monde, org, cellules) {
  const P = org.P; let s = 0;
  for (const i of cellules) s += (P.capacite[M] * monde.m[i] + P.capaciteVeine[M] * monde.vol[i]) * monde.phi[M][i] + monde.provision[M][i] + monde.chantier[M][i];
  return s;
}
const tresorM = org => org.etat.coeurs.reduce((s, H) => s + H.tresor[M], 0);
const solM = (monde, g) => { let s = 0; for (let i = 0; i < monde.N; i++) if (monde.gisement[i] === g) s += monde.reserve[M][i]; return s; };
const eveil = () => JSON.parse(readFileSync(new URL('../src/logique/lieux/eveil.json', import.meta.url), 'utf8'));

test('J4-01 : les constantes du § 3.8.1 (seuil D ≥ 100, plafond 2/60 M par tic, natures 0 à 3)', () => {
  assert.equal(SEUIL_D_M, 100);
  assert.equal(PLAFOND_CALCITE, 2 / 60);
  assert.deepEqual([...NATURES], ['ordinaire', 'calcite', 'carcasse', 'glucose'], '§ 3.3, champ 64 : 0 ordinaire, 1 calcite, 2 carcasse, 3 glucose');
});

test('J4-01 (a) : une arête de D < 100 porte un flux de M nul à 1e-15 près sur 600 tics ; une arête de D ≥ 100 porte un flux quand φ_M diffère à ses bouts', () => {
  const { monde, org, capillaire, aval } = sceneLigneM({ graine: 1 });
  assert.equal(monde.K, 3);
  const L = monde.L, i0 = capillaire.i, j0 = capillaire.j, xC = i0 % L;
  const ligne = Array.from({ length: LIGNE_M.n }, (_, a) => LIGNE_M.y * L + LIGNE_M.x0 + a);
  const amont = ligne.filter(i => i % L <= xC), loin = ligne.filter(i => i % L > xC && i % L <= xC + 4);
  const avant = contenuM(monde, org, amont) + tresorM(org), loinAvant = contenuM(monde, org, loin);
  let pireFlux = 0, pireAmont = 0;
  for (let t = 0; t < 600; t++) {
    avancer(monde);
    assert.ok(monde.D[capillaire.e] < SEUIL_D_M, `tic ${monde.tic} : l'arête capillaire est tenue sous 100 (${monde.D[capillaire.e]})`);
    // le flux lissé de M de l'arête (veines.js : Qm[k], g·(φ_i − φ_j) lissé) ; nul au bit près sous le masque
    pireFlux = Math.max(pireFlux, Math.abs(monde.Qm[M][capillaire.e]));
    assert.ok(Math.abs(monde.Qm[M][capillaire.e]) <= 1e-15, `tic ${monde.tic} : flux de M de l'arête capillaire ${monde.Qm[M][capillaire.e]}`);
    // le M de l'amont (cellules à l'ouest de l'arête, et le trésor du cœur) ne change pas : rien ne passe l'arête
    const e = Math.abs(contenuM(monde, org, amont) + tresorM(org) - avant) / avant;
    pireAmont = Math.max(pireAmont, e);
    assert.ok(e <= 1e-12, `tic ${monde.tic} : M de l'amont, écart relatif ${e}`);
  }
  // les bouts de l'arête capillaire ont des φ_M différents : le masque est ce qui tient le flux à zéro
  assert.ok(Math.abs(monde.phi[M][i0] - monde.phi[M][j0]) > 1e-3, `φ_M des deux bouts : ${monde.phi[M][i0]} et ${monde.phi[M][j0]}`);
  // une arête de D ≥ 100 en aval (vers la calcite) porte du M, et le M arrive aux cellules loin de la calcite
  assert.ok(monde.D[aval.e] >= SEUIL_D_M);
  assert.ok(Math.abs(monde.Qm[M][aval.e]) > 1e-9, `flux de M d'une arête de D ≥ 100 : ${monde.Qm[M][aval.e]}`);
  assert.ok(contenuM(monde, org, loin) > loinAvant + 1e-3, `M des cellules en aval loin de la calcite : ${loinAvant} → ${contenuM(monde, org, loin)}`);
  console.log(`J4-01 (a) : |flux de M| au pire ${pireFlux} sur l'arête de D = 50 ; M de l'amont, écart relatif au pire ${pireAmont.toExponential(2)}`);
});

test('J4-01 (a) : le seuil est compris (D = 100 porte M) ; sans arête capillaire, le M de la calcite atteint le cœur', () => {
  for (const Dcapillaire of [100, 200]) {
    const { monde, org, capillaire } = sceneLigneM({ graine: 1, Dcapillaire });
    const L = monde.L, xC = capillaire.i % L, amont = Array.from({ length: LIGNE_M.n }, (_, a) => LIGNE_M.y * L + LIGNE_M.x0 + a).filter(i => i % L <= xC);
    const avant = contenuM(monde, org, amont) + tresorM(org);
    let flux = 0;
    for (let t = 0; t < 600; t++) { avancer(monde); flux = Math.max(flux, Math.abs(monde.Qm[M][capillaire.e])); }
    assert.equal(monde.D[capillaire.e], Dcapillaire);
    assert.ok(flux > 1e-9, `D = ${Dcapillaire} : l'arête porte du M (${flux})`);
    assert.ok(contenuM(monde, org, amont) + tresorM(org) > avant + 1e-3, `D = ${Dcapillaire} : le M de la calcite passe à l'amont`);
  }
});

test('J4-01 (b) : calcite, au plus 2/60 M par tic et par gisement, 2 M par pouls ; 156 M (13 × 12) s\'épuisent en 78 pouls de prélèvement plein', () => {
  const { monde, calcite } = sceneDisqueM({ graine: 1 });
  assert.equal(natureGisement(monde, calcite), 'calcite');
  const fiche = monde.etat.gisements[calcite];
  assert.deepEqual([fiche.k, fiche.odorat, fiche.rayon], [M, 0, 2]);
  let cellules = 0; for (let i = 0; i < monde.N; i++) if (monde.gisement[i] === calcite) { cellules++; assert.equal(monde.reserve[M][i], 12); }
  assert.equal(cellules, 13);
  let reste = solM(monde, calcite), pouls = 0, pirePouls = 0, pireTic = 0;
  assert.equal(reste, 156);
  for (let t = 1; t <= 78 * 60; t++) {
    avancer(monde);
    const r = solM(monde, calcite), d = reste - r; reste = r;
    pireTic = Math.max(pireTic, d);
    // (le prélevé est lu par différence de deux sommes du sol proches de 156, à 3e-14 près : tolérance absolue 1e-12 ;
    // forme d'avant : d <= PLAFOND_CALCITE * (1 + 1e-12), plus fine que la lecture)
    assert.ok(d <= PLAFOND_CALCITE + 1e-12, `tic ${monde.tic} : ${d} M prélevés (plafond 2/60)`);
    pouls += d;
    if (t % 60 === 0) {
      pirePouls = Math.max(pirePouls, pouls);
      assert.ok(pouls <= 2 + 1e-9, `pouls ${t / 60} : ${pouls} M prélevés (plafond 2 par pouls)`);
      pouls = 0;
      // prélèvement plein : 2 M par pouls, exactement
      if (t <= 77 * 60) assert.ok(Math.abs(reste - (156 - 2 * t / 60)) <= 1e-9, `pouls ${t / 60} : reste ${reste}, attendu ${156 - 2 * t / 60}`);
    }
  }
  assert.ok(reste <= 1e-9, `après 78 pouls, la calcite est vide (reste ${reste})`);
  console.log(`J4-01 (b) : au pire ${pireTic} M par tic (2/60 = ${2 / 60}), ${pirePouls} M par pouls ; vide après 78 pouls`);
});

test('J4-01 (c) : une cellule hors de V_M n\'absorbe aucun M (réseau tenu sous 100 ; puis la calcite seule hors du réseau)', () => {
  for (const options of [{ D: 50 }, { D: 200, Dcalcite: 50 }]) {
    const { monde, org, calcite } = sceneDisqueM({ graine: 2, ...options });
    const avant = solM(monde, calcite);
    for (let t = 0; t < 600; t++) avancer(monde);
    assert.equal(solM(monde, calcite), avant, `${JSON.stringify(options)} : la calcite n'a rien rendu`);
    assert.equal(org.etat.cumul.extrait[M], 0, `${JSON.stringify(options)} : aucun M extrait`);
  }
  // témoin : le même disque, la calcite dans le réseau
  const { monde, calcite } = sceneDisqueM({ graine: 2 });
  const avant = solM(monde, calcite);
  for (let t = 0; t < 600; t++) avancer(monde);
  assert.ok(solM(monde, calcite) < avant - 1, 'témoin : la calcite reliée par D ≥ 100 rend du M');
});

test('J4-01 (d) : plafondCoeur rend [200, 80, 45] aux actes 3 et 4, [40, 20, 15] au provisoire ; le plafond du lieu est lu à tous les actes ≥ 2', () => {
  assert.deepEqual(PLAFONDS[3], [200, 80, 45]);
  assert.deepEqual(PLAFONDS[4], [200, 80, 45], 'PLAFONDS[4] : l\'acte IV garde [200, 80, 45] (§ 3.8.1, Choix)');
  assert.deepEqual([...PLAFOND_PROVISOIRE], [40, 20, 15]);
  for (const acte of [3, 4]) {
    const { monde, org } = sceneDisqueM({ graine: 1, acte });
    assert.deepEqual([0, 1, 2].map(k => plafondCoeur(monde, org, k)), [200, 80, 45], `acte ${acte}`);
    org.etat.coeurs[0].provisoire = 1;
    assert.deepEqual([0, 1, 2].map(k => plafondCoeur(monde, org, k)), [40, 20, 15], `acte ${acte}, provisoire`);
    org.etat.coeurs[0].provisoire = 0;
    // le plafond du lieu (posé par le chargeur, monde.etatJ2.lieu.plafond), M compris
    monde.etatJ2.lieu.plafond = [150, 70, 30];
    assert.deepEqual([0, 1, 2].map(k => plafondCoeur(monde, org, k)), [150, 70, 30], `acte ${acte}, plafond du lieu`);
  }
  // acte II : le plafond [s, p] du lieu, M à 0 (PLAFONDS[2])
  const { monde, org } = sceneDisqueM({ graine: 1, acte: 2 });
  monde.etatJ2.lieu.plafond = [150, 70];
  assert.deepEqual([0, 1, 2].map(k => plafondCoeur(monde, org, k)), [150, 70, 0]);
});

test('J4-01 (e) : verifierLieu accepte nutriments: 3 dès l\'acte 3, le refuse avant, refuse une calcite à moins de 3 nutriments', () => {
  // (le lieu d'Éveil a cinq gisements, numéros 0 à 4 : la calcite est le numéro 5 ; forme d'avant : numéro 1, rang 1 et
  // messages « gisement 1 », qui tombaient sur le contrôle des numéros du lieu)
  const calcite = { numero: 5, x: 40, y: 52, rayon: 2, parCellule: 12, richesse10: 15, odorat: 0, nature: 'calcite', k: 2 };
  const lieu = (o = {}) => { const d = eveil(); d.acte = 3; d.nutriments = 3; d.gisements.push({ ...calcite }); Object.assign(d, o); return d; };
  const refuse = (d, motif, quoi) => assert.throws(() => verifierLieu(d), motif, quoi);
  assert.equal(verifierLieu(lieu()), true, 'acte 3, nutriments 3, une calcite');
  assert.equal(verifierLieu(lieu({ acte: 4 })), true, 'acte 4');
  assert.equal(verifierLieu(lieu({ plafond: [200, 80, 45] })), true, 'plafond à trois valeurs à l\'acte III');
  for (const acte of [1, 2]) refuse(lieu({ acte, gisements: eveil().gisements }), /lieu : nutriments 3/, `nutriments 3 à l'acte ${acte}`);
  for (const nutriments of [1, 2]) refuse(lieu({ nutriments }), /lieu : la calcite du gisement 5/, `une calcite à ${nutriments} nutriments`);
  { const d = lieu(); delete d.nutriments; refuse(d, /lieu : la calcite du gisement 5/, 'une calcite sans nutriments (1 par défaut)'); }
  { const d = lieu(); d.gisements[5].odorat = 6; refuse(d, /lieu : la calcite du gisement 5/, 'une calcite qui a une odeur'); }
  { const d = lieu(); d.gisements[5].k = 1; refuse(d, /lieu : la calcite du gisement 5/, 'une calcite de P'); }
  { const d = lieu(); delete d.gisements[5].k; refuse(d, /lieu : la calcite du gisement 5/, 'une calcite sans k'); }
  { const d = lieu(); d.gisements[5].nature = 'granit'; refuse(d, /lieu : nature du gisement 5/, 'une nature inconnue'); }
  { const d = lieu(); d.gisements[5].nature = 'carcasse'; d.gisements[5].k = 1; refuse(d, /lieu : nature du gisement 5/, 'carcasse : pas avant son lot (L13)'); }
  { const d = lieu(); delete d.gisements[5].nature; refuse(d, /lieu : k du gisement 5/, 'un k sans nature'); }
  refuse(lieu({ plafond: [200, 80] }), /lieu : plafond/, 'deux valeurs à l\'acte III');
  refuse(lieu({ acte: 2, nutriments: 2, gisements: eveil().gisements, plafond: [120, 60, 0] }), /lieu : plafond/, 'trois valeurs à l\'acte II');
  // (lot C2 du J3, inchangé) une colonie de P à trois nutriments : admise (Le noir en porte une, § 4.9.1)
  { const d = lieu(); d.gisements.push({ numero: 6, x: 60, y: 52, rayon: 2, richesse10: 15, odorat: 6, colonie: { capacite: 120, taux1000: 150 } }); assert.equal(verifierLieu(d), true, 'une colonie à trois nutriments'); }
});

test('J4-01 (e) : le chargeur pose la calcite (nature, k = 2, 13 × 12 M, sans odeur) et le plafond [200, 80, 45] du lieu', () => {
  const d = eveil(); d.acte = 3; d.nutriments = 3; d.plafond = [200, 80, 45];
  // (numéro 5 : après les cinq gisements d'Éveil ; forme d'avant : numéro 1, monde 2)
  d.gisements.push({ numero: 5, x: 40, y: 52, rayon: 2, parCellule: 12, richesse10: 15, odorat: 0, nature: 'calcite', k: 2 });
  const monde = chargerLieu(d, { graine: 1 }), org = monde.organismes[1];
  assert.equal(monde.K, 3);
  const g = 6;   // numéro du monde = numéro du lieu + 1
  assert.equal(natureGisement(monde, g), 'calcite');
  assert.equal(natureGisement(monde, 1), 'ordinaire');
  assert.deepEqual([monde.etat.gisements[g].k, monde.etat.gisements[g].odorat], [M, 0]);
  assert.equal(solM(monde, g), 156);
  assert.deepEqual([0, 1, 2].map(k => plafondCoeur(monde, org, k)), [200, 80, 45]);
  // un lieu d'Éveil chargé tel quel garde ses gisements ordinaires
  const m1 = chargerLieu(eveil(), { graine: 1 });
  assert.equal(natureGisement(m1, 1), 'ordinaire');
});

test('J4-01, natures : poserGisement refuse une calcite qui n\'est pas de M ou qui a une odeur, et une nature inconnue ou à venir', () => {
  const { monde } = sceneDisqueM({ graine: 1, calcite: false });
  assert.throws(() => poserGisement(monde, { k: 1, x: 5, y: 5, rayon: 1, quantite: 12, odorat: 0, nature: 'calcite' }), /poserGisement : calcite/);
  assert.throws(() => poserGisement(monde, { k: M, x: 5, y: 5, rayon: 1, quantite: 12, odorat: 6, nature: 'calcite' }), /poserGisement : calcite/);
  assert.throws(() => poserGisement(monde, { k: 0, x: 5, y: 5, rayon: 1, quantite: 12, nature: 'granit' }), /poserGisement : nature/);
  assert.throws(() => poserGisement(monde, { k: 0, x: 5, y: 5, rayon: 1, quantite: 12, nature: 'glucose' }), /poserGisement : nature/);
  const n = monde.etat.gisements.length;
  const g = poserGisement(monde, { k: M, x: 5, y: 5, rayon: 1, quantite: 12, odorat: 0, nature: 'calcite' });
  assert.equal(g, n);
  assert.equal(natureGisement(monde, g), 'calcite');
  const h = poserGisement(monde, { k: 0, x: 8, y: 8, rayon: 1, quantite: 12 });
  assert.equal(natureGisement(monde, h), 'ordinaire');
  assert.equal(monde.etatJ2.natures.length, monde.etat.gisements.length, 'une entrée par gisement, comme sansTache');
});

test('J4-01, état : un instantané pris pendant l\'extraction d\'une calcite, repris dans un monde neuf ou dans le même monde, rejoue la même partie', () => {
  const { monde } = sceneDisqueM({ graine: 3 });
  for (let t = 0; t < 300; t++) avancer(monde);
  const s = JSON.parse(JSON.stringify(instantane(monde)));
  for (let t = 0; t < 300; t++) avancer(monde);
  const fin = empreinteMonde(monde);
  const neuf = sceneDisqueM({ graine: 3 }).monde;
  restaurer(neuf, s);
  for (let t = 0; t < 300; t++) avancer(neuf);
  assert.equal(empreinteMonde(neuf), fin, 'monde neuf');
  restaurer(monde, s);
  for (let t = 0; t < 300; t++) avancer(monde);
  assert.equal(empreinteMonde(monde), fin, 'même monde');
});

// ---- Corrections après contre-épreuve (contre-l11-1a.md, m1 à m3 et D2) ----

// Deux organismes sur une même calcite : une bande de trois rangées (y = 2 à 4, x = 2 à 21) d'une maille de 24 × 7, murs
// ailleurs, coupée par une colonne de murs en x = 11 (aucun contact) ; l'organisme ouest (x ≤ 10) et l'organisme est
// (x ≥ 12) ; un gisement inépuisable de S sous la bande ; une calcite de rayon 2 centrée sur la colonne de murs (11, 3),
// 12 M par cellule, richesse 3, sans odeur : quatre de ses cellules de chaque côté. Conductances tenues à 200 (tout le
// corps dans V_M) par une étape après les veines. `qui` : les côtés peuplés (0 ouest, 1 est). Acte 0.
function sceneDeuxSurCalcite(graine, qui = [0, 1]) {
  const Lg = 24, Hg = 7, monde = creerMonde({ largeur: Lg, hauteur: Hg, graine, nutriments: 3, bruitLongueur: 0 });
  installerRegles(monde, {});
  monde.etat.acte = 0;
  for (let i = 0; i < monde.N; i++) monde.mur[i] = 1;
  const cote = [[], []];
  for (let y = 2; y <= 4; y++) for (let x = 2; x <= 21; x++) { if (x === 11) continue; const i = y * Lg + x; monde.mur[i] = 0; cote[x < 11 ? 0 : 1].push(i); }
  poserGisement(monde, { k: 0, x: 11, y: 3, rayon: 12, quantite: 1e4, richesse: 0.8, odorat: 0 });
  const calcite = poserGisement(monde, { k: M, x: 11, y: 3, rayon: 2, quantite: 12, richesse: 3, odorat: 0, nature: 'calcite' });
  const orgs = [];
  for (const s of qui) {
    const org = creerCorps(monde, { nom: s === 0 ? 'ouest' : 'est', joueur: s === 0 });
    for (const i of cote[s]) { if (!naitre(monde, org, i, 1)) continue; for (let k = 0; k < 2; k++) { monde.phi[k][i] = 0.8; monde.provision[k][i] = org.P.capaciteReserve[k] * 0.8; } }
    placerCoeur(monde, org, 3 * Lg + (s === 0 ? 3 : 20));
    orgs.push(org);
  }
  const tenir = m => { for (const s of [0, 1]) for (const i of cote[s]) for (let d = 0; d < 4; d++) m.D[4 * i + d] = 200; };
  tenir(monde);
  monde.etapes.splice(monde.etapes.findIndex(e => e.nom === 'veines') + 1, 0, { nom: 'tenirM', fonction: tenir, periode: 1, phase: 0 });
  return { monde, orgs, calcite };
}

test('J4-01 (b), deux organismes : sur une même calcite, le prélevé de tous les organismes ensemble est au plus 2/60 M par tic et 2 M par pouls', () => {
  // témoin : chaque organisme, seul, prend le plein de la calcite à chaque tic (sans quoi l'essai n'a pas de dents)
  for (const s of [0, 1]) {
    const { monde, calcite } = sceneDeuxSurCalcite(1, [s]);
    let reste = solM(monde, calcite);
    for (let t = 0; t < 120; t++) { avancer(monde); const r = solM(monde, calcite); assert.ok(reste - r >= PLAFOND_CALCITE - 1e-12, `témoin ${s}, tic ${monde.tic} : seul, ${reste - r} M (le plein, 2/60, attendu)`); reste = r; }
  }
  const { monde, orgs, calcite } = sceneDeuxSurCalcite(1);
  assert.equal(monde.organismes.length - 1, 2);
  let reste = solM(monde, calcite), pouls = 0, pireTic = 0, pirePouls = 0;
  for (let t = 1; t <= 600; t++) {
    avancer(monde);
    const r = solM(monde, calcite), d = reste - r; reste = r;
    pireTic = Math.max(pireTic, d);
    assert.ok(d <= PLAFOND_CALCITE + 1e-12, `tic ${monde.tic} : ${d} M prélevés par les deux organismes (plafond 2/60 par gisement)`);
    pouls += d;
    if (t % 60 === 0) { pirePouls = Math.max(pirePouls, pouls); assert.ok(pouls <= 2 + 1e-9, `pouls ${t / 60} : ${pouls} M (plafond 2)`); pouls = 0; }
  }
  // (le partage entre les deux organismes n'est pas jugé ici : il n'est pas tranché, lot-l11-1a.md, § 8)
  const parOrg = orgs.map(o => o.etat.cumul.extrait[M]);
  console.log(`J4-01 (b), deux organismes : au pire ${pireTic} M par tic, ${pirePouls} M par pouls ; extrait par organisme ${parOrg.join(', ')}`);
});

test('J4-01, état : un instantané pris un tic avant, pendant l\'extraction d\'une calcite, repris dans le même monde, rejoue le même tic', () => {
  const { monde, calcite } = sceneDisqueM({ graine: 3 });
  for (let t = 0; t < 300; t++) avancer(monde);
  const s = JSON.parse(JSON.stringify(instantane(monde)));
  const avant = solM(monde, calcite);
  avancer(monde);
  const d1 = avant - solM(monde, calcite), e1 = empreinteMonde(monde);
  assert.ok(d1 > PLAFOND_CALCITE / 2, `la calcite rend du M à ce tic (${d1})`);
  restaurer(monde, s);
  avancer(monde);
  assert.equal(avant - solM(monde, calcite), d1, 'le même prélevé au tic rejoué');
  assert.equal(empreinteMonde(monde), e1, 'le même monde au tic rejoué');
});

test('J4-01 (a), masque : masquerM refuse une arête qui ne va pas vers l\'est, le sud, le sud-est ou le sud-ouest (l\'assemblage du transport n\'en range pas d\'autre)', () => {
  const { monde, org } = sceneLigneM({ graine: 1 });
  avancer(monde);
  const T = monde.travail, n = T.n, nE = T.nE, avant = new Set([0, 2, 4, 6].map(d => monde.voisin[d]));
  assert.ok(nE > 0);
  // l'assemblage du transport (transport.js, étape 1) : chaque arête va de a vers une voisine plus loin dans la maille
  for (let e = 0; e < nE; e++) assert.ok(avant.has(org.liste[T.eb[e]] - org.liste[T.ea[e]]), `arête ${e} : de ${org.liste[T.ea[e]]} vers ${org.liste[T.eb[e]]}`);
  // une arête retournée (de b vers a) n'est pas lue en silence
  const a = T.ea[0]; T.ea[0] = T.eb[0]; T.eb[0] = a;
  assert.throws(() => masquerM(monde, org, M, n, nE), /masquerM/);
});

test('J4-01 (e), acte II : verifierLieu garde mot pour mot les refus du lot C2 du J3 et refuse les clés de gisement du J4 (règle 8 : verifierLieuActes34 aux actes III et IV)', () => {
  // (les messages du bloc du lot C2 du J3 dans verifierLieu, src/logique/lieux/charger.js à 61ab479, l. 172 à 187)
  const lieu = (o = {}) => { const d = eveil(); Object.assign(d, o); return d; };
  const refuse = (d, message, quoi) => assert.throws(() => verifierLieu(d), e => e instanceof RangeError && e.message === message, quoi);
  refuse(lieu({ acte: 2, nutriments: 3 }), 'lieu : nutriments 3 (1 ou 2)', 'nutriments 3 à l\'acte II');
  refuse(lieu({ acte: 1, nutriments: 3 }), 'lieu : nutriments 3 (1 ou 2)', 'nutriments 3 à l\'acte I');
  refuse(lieu({ acte: 1, plafond: [15, 0] }), 'lieu : plafond du trésor donné à l\'acte 1 (à l\'acte II seulement)', 'un plafond à l\'acte I');
  refuse(lieu({ acte: 2, nutriments: 2, plafond: [120, 60, 0] }), 'lieu : plafond [120,60,0] ([s, p], deux entiers positifs ou nuls)', 'trois valeurs à l\'acte II');
  { const d = lieu({ acte: 2 }); d.gisements.push({ numero: 5, x: 60, y: 52, rayon: 2, richesse10: 15, odorat: 6, colonie: { capacite: 120, taux1000: 150 } });
    refuse(d, 'lieu : la colonie du gisement 5 est un gisement de P (nutriments: 2 attendu)', 'une colonie à un nutriment'); }
  assert.equal(verifierLieu(lieu({ acte: 2, nutriments: 2, plafond: [120, 60] })), true, 'acte II, deux nutriments, plafond [s, p]');
  // les clés de gisement du J4 avant l'acte III : refusées (verifierLieuActes34)
  { const d = lieu({ acte: 2, nutriments: 2 }); d.gisements.push({ numero: 5, x: 40, y: 52, rayon: 2, parCellule: 12, richesse10: 15, odorat: 0, nature: 'calcite', k: 2 });
    assert.throws(() => verifierLieu(d), /lieu : la calcite du gisement 5/, 'une calcite à l\'acte II'); }
  { const d = lieu({ acte: 2, nutriments: 2 }); d.gisements[1].k = 1;
    assert.throws(() => verifierLieu(d), /lieu : k du gisement/, 'un k sans nature à l\'acte II'); }
  // (ajout après la sonde des corrections : M8, nutriments 3 admis avant l'acte III, survivait, car le bloc du lot C2 refuse
  // seul nutriments 3 sans clé du J4 ; avec une calcite, c'est verifierLieuActes34 qui doit le refuser)
  for (const acte of [1, 2]) {
    const d = lieu({ acte, nutriments: 3 }); d.gisements.push({ numero: 5, x: 40, y: 52, rayon: 2, parCellule: 12, richesse10: 15, odorat: 0, nature: 'calcite', k: 2 });
    assert.throws(() => verifierLieu(d), /lieu : nutriments 3/, `nutriments 3 et une calcite à l'acte ${acte}`);
  }
});

// Décision 52 (c) du directeur (cahier du J4, § 0.6 ; m5 de docs/v2/j4/contre-l11-1a.md) : un cœur hors de V_M ne prélève
// pas de M (§ 3.8.1 : « Une cellule hors de V_M ne reçoit ni ne donne de M »). Scène de la contre-épreuve : sceneDisqueM,
// graine 1, sans calcite, acte 3, φ_M et réserve de M à 0,8 sur chaque cellule, 600 tics ; à D = 50 partout (aucune cellule
// dans V_M) le trésor de M reste à 0 (avant la décision : 0.030099009900990126) ; témoin à D = 200, le trésor de M monte.
// Mutation qui doit le faire échouer (M18 de tools/sondes/mutations-l11-1b.mjs) : le facteur de V_M ôté du prélèvement du cœur.
test('J4-01 (c), décision 52 (c) : un cœur hors de V_M ne prélève pas de M (trésor de M à 0 sur 600 tics à D = 50 ; témoin à D = 200)', () => {
  const tresorApres = D => {
    const { monde, org } = sceneDisqueM({ graine: 1, D, calcite: false, acte: 3 });
    for (const i of org.liste.subarray(0, org.n)) { monde.phi[M][i] = 0.8; monde.provision[M][i] = org.P.capaciteReserve[M] * 0.8; }
    let pire = 0;
    for (let t = 0; t < 600; t++) { avancer(monde); pire = Math.max(pire, tresorM(org)); }
    return pire;
  };
  const hors = tresorApres(50), dans = tresorApres(200);
  console.log(`J4-01 (c), 52 (c) : trésor de M au plus ${hors} à D = 50, ${dans} à D = 200`);
  assert.equal(hors, 0, `D = 50 : le cœur, hors de V_M, a mis ${hors} M au trésor`);
  assert.ok(dans > 0.01, `témoin D = 200 : le cœur, dans V_M, prélève du M (${dans})`);
});
