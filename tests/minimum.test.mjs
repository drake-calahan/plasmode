// Loi du minimum (modele.md § 3.6) : construire, faire naître une cellule comme épaissir le tissu, exige chaque
// nutriment de la composition, pris dans le chantier de la cellule ; aucun chantier ne passe sous zéro. Le corps ne
// construit donc jamais avec un nutriment qu'il n'a pas : ce qu'il construit de ce nutriment ne dépasse pas ce qu'il en
// avait de libre (stock mobile, réserve, chantiers), plus ce que son tissu lui rend (tissu résorbé, mortes entourées :
// cumul recycle), plus ce qu'il extrait ; et son tissu n'en contient jamais plus qu'il n'en a eu.
// Trois cas, sur la scène à deux nutriments (composition 1,5 et 0,5 : seul le sucre entretient le tissu) :
// - aucun second nutriment nulle part, ni au sol ni dans le corps de départ : aucune naissance, et le corps n'a jamais
//   plus de tissu qu'au départ (une cellule peut s'épaissir, mais seulement de ce que rend le tissu d'une autre) ;
// - aucun gisement du second nutriment, le corps de départ en a son stock : il pousse de ce stock, puis s'arrête ;
// - le second nutriment retiré du sol à 240 s, une fois les gisements atteints : la construction ne dépasse plus le
//   stock du corps au retrait.
// Contre-épreuves (copies cassées, non gardées) : bourgeonner en n'exigeant que le sucre fait pousser le corps du premier
// cas à 226 à 255 cellules en 180 s (graines 1 à 5), chantier du second nutriment jusqu'à −6,1 ; épaissir en ne bornant
// que par le chantier de sucre fait passer ce chantier à −0,5 à −0,9, sans aucune naissance. Les deux copies échouent
// aux trois premiers tests.
import test from 'node:test';
import assert from 'node:assert/strict';
import { creerMonde, avancer } from '../src/logique/monde.js';
import { installerRegles } from '../src/logique/regles.js';
import { creerCorps } from '../src/logique/corps.js';
import { poserGisement } from '../src/logique/sol.js';
import { semer, creerJoueurIntentions, sceneDeuxNutriments, GISEMENTS2 } from '../src/logique/scenes.js';
import { CORPS_J2 } from './aides.mjs';
import { plafondCoeur } from '../src/logique/coeur.js';

/** Stock mobile et réserve de sucre du corps, recomptés depuis l'état (les bilans à 1 Hz, qui les portaient, sont retirés). */
function stockSucre(monde, org) {
  const P = org.P; let mobile = 0, provision = 0;
  for (let a = 0; a < org.n; a++) { const i = org.liste[a]; mobile += (P.capacite[0] * monde.m[i] + P.capaciteVeine[0] * monde.vol[i]) * monde.phi[0][i]; provision += monde.provision[0][i]; }
  return mobile + provision;
}

const GRAINES = [1, 2, 3, 4, 5];
// un chantier que l'épaississement vide entièrement peut finir à −2e−19 (l'arrondi de chantier − composition ×
// (chantier / composition)) ; les copies cassées le font passer à −0,05 et moins
const ARRONDI = 1e-12;

/** Biomasse de l'organisme, et son stock libre du nutriment k : stock mobile, réserve et chantiers de ses cellules. */
function etat(monde, org, k) {
  const P = org.P, { m, vol } = monde, phi = monde.phi[k], prov = monde.provision[k], chan = monde.chantier[k];
  let bio = 0, libre = 0;
  for (let a = 0; a < org.n; a++) {
    const i = org.liste[a];
    bio += m[i]; libre += (P.capacite[k] * m[i] + P.capaciteVeine[k] * vol[i]) * phi[i] + prov[i] + chan[i];
  }
  return { bio, libre };
}

/** Le relevé de départ des comptes du nutriment k : la loi est vérifiée à partir de cet instant. */
function releve(monde, org, k) {
  const cu = org.etat.cumul, e = etat(monde, org, k);
  return { ...e, construit: cu.construit[k], recycle: cu.recycle[k], extrait: cu.extrait[k], nees: org.etat.nees, n: org.n };
}

/**
 * Vérifie la loi du minimum après un tic, depuis le relevé `ref` (nutriment k) : aucun chantier négatif (tous
 * nutriments, toutes cellules) ; construit ≤ libre au relevé + rendu par le tissu + extrait depuis ; tissu gagné
 * (composition × biomasse) ≤ libre au relevé + extrait depuis.
 */
function verifier(monde, org, k, ref, m) {
  for (let q = 0; q < monde.K; q++) {
    const chan = monde.chantier[q];
    for (let a = 0; a < org.n; a++) {
      const i = org.liste[a];
      if (chan[i] < -ARRONDI) assert.fail(`${m}, tic ${monde.tic} : chantier ${q} de la cellule ${i} à ${chan[i]}`);
    }
  }
  const cu = org.etat.cumul, e = etat(monde, org, k), c = org.P.composition[k];
  const extrait = cu.extrait[k] - ref.extrait, recycle = cu.recycle[k] - ref.recycle, construit = cu.construit[k] - ref.construit;
  const tol = 1e-9 * (1 + ref.libre + c * ref.bio);
  if (construit > ref.libre + recycle + extrait + tol)
    assert.fail(`${m}, tic ${monde.tic} : construit ${construit} du nutriment ${k}, plus que le stock libre au départ ${ref.libre} + rendu ${recycle} + extrait ${extrait}`);
  if (c * (e.bio - ref.bio) > ref.libre + extrait + tol)
    assert.fail(`${m}, tic ${monde.tic} : biomasse ${e.bio} contre ${ref.bio} au départ, plus que n'en paie le nutriment ${k} (libre ${ref.libre}, extrait ${extrait})`);
  return e;
}

/**
 * La scène à deux nutriments sans aucun gisement du second ; `vide` : le corps de départ n'en a pas non plus. `acte` :
 * l'acte du lieu (0 : hors d'un lieu, trésor sans plafond ; 1 : celui des scènes de partie, plafond [60, 0, 0]).
 */
function sansSecond(graine, vide, acte = 0) {
  const monde = creerMonde({ largeur: 140, hauteur: 70, graine, nutriments: 2 });
  installerRegles(monde);
  monde.etat.acte = acte;
  for (const [k, x, y, rayon, q] of GISEMENTS2) if (k === 0) poserGisement(monde, { k, x, y, rayon, quantite: q, richesse: 1.5, odorat: 6 });
  // (refonte du lot C1 du jalon 3 : le corps du J2, CORPS_J2 ; forme d'avant : creerCorps(monde, { nom: 'joueur', joueur: true }),
  // dont les valeurs par défaut étaient alors celles-là)
  const org = creerCorps(monde, { nom: 'joueur', joueur: true, surcharges: CORPS_J2 });
  semer(monde, org, 35, 35, 3);
  if (vide) for (let a = 0; a < org.n; a++) { const i = org.liste[a]; monde.provision[1][i] = 0; monde.phi[1][i] = 0; }
  return { monde, org, joueur: creerJoueurIntentions(monde, org) };
}

test('loi du minimum : sans second nutriment nulle part, ni naissance ni tissu gagné, chantiers jamais négatifs (180 s, 5 graines)', () => {
  for (const graine of GRAINES) {
    const { monde, org, joueur } = sansSecond(graine, true), ref = releve(monde, org, 1), m = `graine ${graine}`;
    assert.equal(ref.libre, 0);
    for (let t = 0; t < 1800; t++) {
      joueur.tic(); avancer(monde);
      verifier(monde, org, 1, ref, m);
      if (org.etat.nees !== ref.nees || org.n > ref.n) assert.fail(`${m}, tic ${monde.tic} : ${org.etat.nees - ref.nees} naissance(s), ${org.n} cellules`);
    }
    // (mesuré : le corps se résorbe de 29 à 21 ou 22 cellules, et ses survivantes s'épaississent un peu de ce que rend
    // le tissu des autres : 3,9 à 4,5 du second nutriment construit pour 6,0 à 6,3 rendu)
    assert.ok(org.etat.cumul.construit[1] <= org.etat.cumul.recycle[1], `${m} : construit ${org.etat.cumul.construit[1]}, rendu ${org.etat.cumul.recycle[1]}`);
  }
});

// À l'acte I (celui des scènes de partie, cahier du jalon 1, § 2.2). Hors d'un lieu, le
// trésor n'a pas de plafond, et le cœur, qui prélève chaque nutriment pour lui-même (cahier du jalon 1, § 7.3, restes du
// contrôle), thésaurise le sucre (581 à 670 à 600 s) ; le corps affamé meurt et renaît de son tissu rendu (8 à 15
// naissances après 300 s, mesuré). Le plafond de l'acte et le repu l'en empêchent : 0 à 2 naissances après 300 s.
test('loi du minimum : sans gisement du second nutriment, le corps pousse de son stock de départ puis s\'arrête (acte I, 600 s, 5 graines)', () => {
  for (const graine of GRAINES) {
    const { monde, org, joueur } = sansSecond(graine, false, 1), ref = releve(monde, org, 1), m = `graine ${graine}`;
    let tot = 0, tard = 0;
    for (let t = 0; t < 6000; t++) {
      joueur.tic(); avancer(monde);
      verifier(monde, org, 1, ref, m);
      if (t === 1199) tot = org.etat.nees - ref.nees;
      if (t === 2999) tard = org.etat.nees;
    }
    tard = org.etat.nees - tard;
    // (mesuré : 43 à 52 naissances dans les 120 premières secondes, 0 à 4 après 300 s ; le stock libre du second
    // nutriment passe de 36 à 10 à 12)
    assert.ok(tot >= 30, `${m} : le corps n'a pas poussé de son stock (${tot} naissances en 120 s)`);
    assert.ok(tard <= 10, `${m} : ${tard} naissances après 300 s, le stock de départ épuisé`);
  }
});

test('loi du minimum : le second nutriment retiré du sol à 240 s, la construction ne dépasse plus le stock du corps (5 graines)', () => {
  for (const graine of GRAINES) {
    const { monde, org, joueurs } = sceneDeuxNutriments({ graine, surcharges: CORPS_J2 }), m = `graine ${graine}`;   // (refonte C1 : CORPS_J2, voir sansSecond)
    for (let t = 0; t < 2400; t++) {
      for (const j of joueurs) j.tic(); avancer(monde);
      verifier(monde, org, 1, releve(monde, org, 1), m);   // (les chantiers seulement : le relevé est celui du tic)
    }
    assert.ok(org.etat.cumul.extrait[1] > 0, `${m} : le second nutriment n'a pas été atteint avant le retrait`);
    const sol = monde.reserve[1];
    for (let i = 0; i < monde.N; i++) sol[i] = 0;
    const ref = releve(monde, org, 1);
    for (let t = 2400; t < 6000; t++) { for (const j of joueurs) j.tic(); avancer(monde); verifier(monde, org, 1, ref, m); }
  }
});

// Le cœur ne thésaurise pas le sucre que le corps ne peut pas employer : le plafond de l'acte l'arrête (cahier du jalon 1,
// § 7.3, tâche 1 : trésor plafonné, trop-plein aux réserves du Lobe gras, repu). Cet essai gardait la loi du minimum
// sur le prélèvement du cœur (7b0a447 : trésor de 0 à 0,2) ; le cahier la retire (restes du contrôle : le cœur prélève
// chaque nutriment pour lui-même) et la remplace par le plafond. Sans plafond (hors d'un lieu), à 600 s : sans second
// nutriment nulle part, trésor de 607 à 688 de sucre, gisement sous le corps épuisé, stock de sucre de 4 à 7 ; avec le
// seul second nutriment du corps de départ, trésor de 582 à 670. À l'acte I (plafond 60) : trésor 60, repu plus de
// 4 600 tics sur 6 000, stock de sucre de 46 à 128, 48 à 500 du gisement sous le corps encore au sol (mesuré).
test('trésor plafonné : un nutriment absent, le cœur s\'arrête au plafond de l\'acte et laisse le sucre au corps (acte I, 600 s, 5 graines)', () => {
  for (const vide of [true, false]) for (const graine of GRAINES) {
    const { monde, org, joueur } = sansSecond(graine, vide, 1), E = org.etat, m = `graine ${graine}, ${vide ? 'aucun second nutriment' : 'second nutriment du corps de départ seulement'}`;
    for (let t = 0; t < 6000; t++) { joueur.tic(); avancer(monde); }
    const sucre = stockSucre(monde, org), g = monde.etat.gisements[1];
    // (chaque cœur : le cœur de départ, plafond [60, 0] ; un cœur provisoire, [40, 20])
    const r = `${m} : trésors ${E.coeurs.map(H => H.tresor.map(v => v.toFixed(1)).join('/')).join(', ')}, stock de sucre ${sucre.toFixed(1)}, gisement sous le corps ${g.reste.toFixed(0)} sur ${g.initial}, ${org.n} cellules`;
    assert.ok(E.coeurs.length > 0 && E.coeurs[0].tresor[0] <= 60 && E.coeurs[0].tresor[1] <= 0, r);
    assert.ok(E.coeurs.every((H, h) => H.tresor[0] <= plafondCoeur(monde, org, 0, h) && H.tresor[1] <= plafondCoeur(monde, org, 1, h)), r);
    assert.ok(sucre >= 15, r);
    assert.ok(g.reste > 0, r);
  }
});
