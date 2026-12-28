// Cahier du jalon 2, § 3.10.7 et J2-09 : le cœur tué hors de Traiter, et le refuge du cœur (R7), pour le joueur et pour
// une rivale (lot 0a, tâche 7). Le cœur est tué quand sa cellule est coupée (étape 2), tuée au pas de contact (étape 11),
// isolée, ou quand elle meurt de maigreur sans voisine de refuge : son trésor tombe au sol de sa cellule (deposerTresor :
// richesse ≥ 2, Pertes L7, nutriment par nutriment) ; un relais devient coeurs[0] avec son seul trésor, inchangé ; sans
// relais, le corps devient délié ; coeurPerdu ; matière à 1e-12. Refuge : un cœur dont la cellule meurt de maigreur passe,
// au même tic, sur la voisine de son corps la plus épaisse après la phase 2 (pas ouvert, départage par indice ; une
// cellule ne porte qu'un cœur, les cœurs se servent par rang), avec son trésor, sans ligne au bilan ; coeurDeplace, cause
// refuge, et aucun coeurPerdu. Dévorer tue le cœur sans refuge (J2-10 c).
import test from 'node:test';
import assert from 'node:assert/strict';
import { creerMonde, avancer, matiere } from '../src/logique/monde.js';
import { installerRegles } from '../src/logique/regles.js';
import { creerCorps, naitre, nouveauCoeur } from '../src/logique/corps.js';
import { placerCoeur } from '../src/logique/coeur.js';
import { couperSegment } from '../src/logique/coupe.js';
import { sceneContact } from '../src/logique/scenes.js';

const evs = (monde, type, depuis = 0) => monde.evenements.slice(depuis).filter(e => e.type === type);
const ecart = (a, b) => Math.abs(a - b) / Math.abs(b);
const voisines = (monde, i) => { const r = []; for (let d = 0; d < 8; d++) r.push(i + monde.voisin[d]); return r; };

/** Enveloppe l'étape `nom` : rend { avant, apres }, les trésors (nutriment 0) des cœurs de org juste avant et juste après. */
function suivreTresors(monde, org, nom) {
  const e = monde.etapes.find(x => x.nom === nom), f = e.fonction, r = { avant: null, apres: null, coeurs: null };
  e.fonction = m => { r.avant = org.etat.coeurs.map(H => H.tresor[0]); r.coeurs = org.etat.coeurs.slice(); f(m); r.apres = org.etat.coeurs.map(H => H.tresor[0]); };
  return r;
}

/** La voisine attendue du refuge de la cellule c (relue après le tic : m ne change pas depuis la phase 2), ou -1. */
function refugeAttendu(monde, org, c) {
  let b = -1, bm = -Infinity;
  for (let d = 0; d < 8; d++) {
    const j = c + monde.voisin[d], ca = c + monde.pasX[d], cb = c + monde.pasY[d];
    const ouvert = !monde.mur[j] && !monde.mur[ca] && !monde.mur[cb] && [ca, cb].every(x => monde.proprio[x] === 0 || monde.proprio[x] === org.id);
    if (monde.proprio[j] !== org.id || !ouvert) continue;
    if (monde.m[j] > bm || (monde.m[j] === bm && j < b)) { bm = monde.m[j]; b = j; }
  }
  return b;
}

/** La scène contact, jusqu'au premier tic ≡ 1 où les corps se touchent ; le cœur d'Azur posé sur une cellule du front. */
function contactSurLeCoeur({ relais = false } = {}) {
  const { monde, orgs } = sceneContact({ graine: 1 }), [a, b] = orgs;
  const touche = () => { for (let k = 0; k < b.n; k++) if (voisines(monde, b.liste[k]).some(j => monde.proprio[j] === 1)) return true; return false; };
  while (!(touche() && monde.tic % 10 === 1)) { avancer(monde); assert.ok(monde.tic < 1500, 'contact avant 1 500 tics'); }
  // la cellule d'Azur au front de plus petit indice, qui a aussi une voisine d'Azur
  let j = -1;
  for (let k = 0; k < b.n; k++) {
    const i = b.liste[k], v = voisines(monde, i);
    if (v.some(x => monde.proprio[x] === 1) && v.some(x => monde.proprio[x] === 2) && (j < 0 || i < j)) j = i;
  }
  placerCoeur(monde, b, j);
  b.etat.coeurs[0].tresor[0] = 6;
  monde.m[j] = 0.2;
  for (const i of voisines(monde, j)) if (monde.proprio[i] === 1) a.livre[i] = 50;   // une pression qui l'emporte
  let H1 = null;
  if (relais) {
    let r = -1; for (let k = 0; k < b.n; k++) { const i = b.liste[k]; if (i % monde.L === 50 && (r < 0 || i < r)) r = i; }
    H1 = nouveauCoeur(monde.K, r, b.etat.coeurs[0].prochain, 1); H1.tresor[0] = 4; b.etat.coeurs.push(H1); monde.tissu[r] = 1;
  }
  return { monde, a, b, j, H1 };
}

test('J2-09 : la cellule du cœur d\'Azur meurt au pas de contact — trésor au sol (richesse ≥ 2), coeurPerdu, corps délié sans relais, matière à 1e-12', () => {
  const { monde, b, j } = contactSurLeCoeur();
  const M0 = matiere(monde, 0), sol0 = monde.reserve[0][j], tic = monde.tic, n0 = monde.evenements.length, mortes0 = b.etatJ2.contact.mortes;
  const det0 = b.etat.cumul.detritus[0];
  avancer(monde);   // le tic ≡ 1 : le pas de contact
  assert.notEqual(monde.proprio[j], 2, 'la cellule du cœur est morte');
  assert.ok(b.etatJ2.contact.mortes > mortes0, 'morte au pas de contact');
  assert.equal(b.etat.coeurs.length, 0, 'le cœur est tué');
  assert.ok(monde.reserve[0][j] - sol0 >= 6 - 1e-12, `le trésor est au sol de sa cellule (${monde.reserve[0][j] - sol0})`);
  assert.ok(monde.richesse[0][j] >= 2, 'richesse au moins 2');
  assert.ok(b.etat.cumul.detritus[0] - det0 >= 6 - 1e-12, 'compté dans les Pertes (L7)');
  assert.deepEqual(evs(monde, 'coeurPerdu', n0).map(e => [e.tic, e.org, e.cellule]), [[tic, 2, j]]);
  assert.equal(evs(monde, 'coeurDeplace', n0).length, 0, 'pas de refuge au contact');
  assert.ok(ecart(matiere(monde, 0), M0) <= 1e-12, 'matière à 1e-12');
  while (monde.tic % 10 !== 0) avancer(monde);
  assert.ok(evs(monde, 'delie', n0).some(e => e.org === 2), 'le corps sans cœur devient délié');
  assert.ok(b.n > 0);
  for (let k = 0; k < b.n; k++) assert.ok(monde.tDelie[b.liste[k]] >= 0, 'délié');
});

test('J2-09 : avec un relais, le relais devient coeurs[0] et son trésor ne change pas ; pas de corps délié', () => {
  const { monde, b, j, H1 } = contactSurLeCoeur({ relais: true });
  const suivi = suivreTresors(monde, b, 'contacts'), M0 = matiere(monde, 0), n0 = monde.evenements.length;
  avancer(monde);
  assert.notEqual(monde.proprio[j], 2);
  assert.equal(b.etat.coeurs.length, 1); assert.equal(b.etat.coeurs[0], H1, 'le relais est coeurs[0]');
  assert.deepEqual(suivi.apres, [suivi.avant[1]], 'son seul trésor, inchangé'); assert.equal(suivi.avant[1], 4);
  assert.equal(evs(monde, 'coeurPerdu', n0).length, 1);
  assert.ok(ecart(matiere(monde, 0), M0) <= 1e-12, 'matière à 1e-12');
  while (monde.tic % 10 !== 0) avancer(monde);
  assert.equal(evs(monde, 'delie', n0).filter(e => e.org === 2).length, 0, 'pas délié : le relais le tient');
});

/** Deux organismes (acte I) séparés : le joueur en x 2..8, Azur (souche 2) en x 14..20, y 3..9 ; cœurs au centre. */
function deuxCorps() {
  const monde = creerMonde({ largeur: 25, hauteur: 13, graine: 3 });
  installerRegles(monde, { structures: false });
  monde.etat.acte = 1;
  const fige = { gExploratrice: 0 };
  const a = creerCorps(monde, { nom: 'joueur', joueur: true, surcharges: fige }), b = creerCorps(monde, { nom: 'azur', surcharges: fige });
  b.etatJ2.souche = 2;
  const L = monde.L;
  for (let y = 3; y <= 9; y++) for (let x = 2; x <= 20; x++) {
    if (x > 8 && x < 14) continue;
    const i = y * L + x; naitre(monde, x <= 8 ? a : b, i, 0.8); monde.phi[0][i] = 0.5; monde.provision[0][i] = 0.1;
  }
  placerCoeur(monde, a, 6 * L + 5); placerCoeur(monde, b, 6 * L + 17);
  for (let t = 0; t < 30; t++) avancer(monde);
  return { monde, a, b, L };
}

test('J2-09 : une cellule de cœur coupée (joueur et rivale) — trésor au sol, relais promu avec son seul trésor, coeurPerdu, matière à 1e-12', () => {
  const { monde, a, b, L } = deuxCorps();
  for (const org of [a, b]) {
    const c = org.etat.coeurs[0].cellule, r = c + 2 * L;
    const H1 = nouveauCoeur(monde.K, r, org.etat.coeurs[0].prochain, 1); H1.tresor[0] = 3; org.etat.coeurs.push(H1); monde.tissu[r] = 1;
    org.etat.coeurs[0].tresor[0] = 5;
    const M0 = matiere(monde, 0), sol0 = monde.reserve[0][c], n0 = monde.evenements.length;
    const x = c % L, y = (c - x) / L;
    couperSegment(monde, org, x, y, x, y, 0.5);
    assert.equal(monde.proprio[c], 0, 'la cellule du cœur est coupée');
    assert.equal(org.etat.coeurs.length, 1); assert.equal(org.etat.coeurs[0], H1); assert.equal(H1.tresor[0], 3, 'trésor du relais inchangé');
    assert.ok(monde.reserve[0][c] - sol0 >= 5 - 1e-12, 'le trésor au sol de sa cellule');
    assert.ok(monde.richesse[0][c] >= 2);
    assert.deepEqual(evs(monde, 'coeurPerdu', n0).map(e => [e.org, e.cellule]), [[org.id, c]]);
    assert.ok(ecart(matiere(monde, 0), M0) <= 1e-12, 'matière à 1e-12');
  }
});

test('J2-09 : refuge (R7), joueur et rivale au même tic — chaque cœur passe sur sa voisine la plus épaisse, trésor suivi, coeurDeplace cause refuge, matière à 1e-12', () => {
  const { monde, a, b, L } = deuxCorps();
  const ca = a.etat.coeurs[0].cellule, cb = b.etat.coeurs[0].cellule;
  a.etat.coeurs[0].tresor[0] = 9; b.etat.coeurs[0].tresor[0] = 11;
  monde.m[ca] = 0.01; monde.m[cb] = 0.01;
  // deux voisines bien plus épaisses que les autres (m bouge pendant le tic : la plus épaisse après la phase 2 se relit)
  monde.m[ca - L + 1] = 0.95; monde.m[ca + L - 1] = 0.95;
  monde.m[cb + L + 1] = 0.97; monde.m[cb - 1] = 0.97;
  const sa = suivreTresors(monde, a, 'enterrer'), M0 = matiere(monde, 0), n0 = monde.evenements.length, tic = monde.tic;
  const sb = { avant: b.etat.coeurs[0].tresor[0] };
  avancer(monde);
  assert.notEqual(monde.proprio[ca], 1); assert.notEqual(monde.proprio[cb], 2);
  const va = refugeAttendu(monde, a, ca), vb = refugeAttendu(monde, b, cb);
  assert.ok([ca - L + 1, ca + L - 1].includes(va) && [cb + L + 1, cb - 1].includes(vb), 'une des deux voisines épaisses');
  assert.equal(a.etat.coeurs[0].cellule, va); assert.equal(b.etat.coeurs[0].cellule, vb);
  assert.deepEqual(evs(monde, 'coeurDeplace', n0).map(e => [e.tic, e.org, e.coeur, e.vers, e.cause]), [[tic, 1, 0, va, 'refuge'], [tic, 2, 0, vb, 'refuge']]);
  assert.equal(evs(monde, 'coeurPerdu', n0).length, 0);
  assert.deepEqual(sa.apres, sa.avant, 'le trésor du joueur suit son cœur');
  assert.ok(b.etat.coeurs[0].tresor[0] >= sb.avant - 1e-12, 'le trésor de la rivale suit son cœur');
  assert.ok(ecart(matiere(monde, 0), M0) <= 1e-12, 'matière à 1e-12');
});

test('J2-09 : refuge d\'une rivale — deux cœurs voisins ne prennent pas la même cellule (le plus petit rang se sert d\'abord)', () => {
  const { monde, b } = deuxCorps(), L = monde.L;
  const c0 = b.etat.coeurs[0].cellule, c1 = c0 + 1, commune = c0 - L + 1;
  const H1 = nouveauCoeur(monde.K, c1, b.etat.coeurs[0].prochain, 1); H1.tresor[0] = 2; b.etat.coeurs.push(H1); monde.tissu[c1] = 1;
  monde.m[c0] = 0.01; monde.m[c1] = 0.01; monde.m[commune] = 0.99;
  monde.m[c1 + L + 1] = 0.98;   // la plus épaisse des autres voisines de c1
  const n0 = monde.evenements.length, M0 = matiere(monde, 0);
  avancer(monde);
  assert.deepEqual(b.etat.coeurs.map(H => H.cellule), [commune, c1 + L + 1]);
  assert.deepEqual(evs(monde, 'coeurDeplace', n0).map(e => [e.org, e.coeur, e.vers, e.cause]), [[2, 0, commune, 'refuge'], [2, 1, c1 + L + 1, 'refuge']]);
  assert.equal(evs(monde, 'coeurPerdu', n0).length, 0);
  assert.ok(ecart(matiere(monde, 0), M0) <= 1e-12);
});

test('J2-09 : sans voisine éligible (isolée, voisines mortes au même tic, ou reliée par une diagonale fermée), le cœur d\'une rivale est tué, trésor au sol', () => {
  for (const cas of ['isolée', 'voisines mortes', 'diagonale fermée']) {
    const { monde, a, b } = deuxCorps(), L = monde.L;
    let c = b.etat.coeurs[0].cellule;
    if (cas === 'isolée' || cas === 'diagonale fermée') {
      // isolée : une cellule d'Azur seule en (17, 11), le cœur y passe ; diagonale fermée : la cellule (12, 1), dont la
      // seule voisine d'Azur est (13, 2), par une diagonale dont les deux coins (13, 1) et (12, 2) sont au joueur
      c = cas === 'isolée' ? 11 * L + 17 : 1 * L + 12;
      naitre(monde, b, c, 0.5);
      if (cas === 'diagonale fermée') { naitre(monde, b, 2 * L + 13, 0.9); naitre(monde, a, 1 * L + 13, 0.9); naitre(monde, a, 2 * L + 12, 0.9); }
      placerCoeur(monde, b, c);
    }
    b.etat.coeurs[0].tresor[0] = 5;
    monde.m[c] = 0.01;
    if (cas === 'voisines mortes') for (const j of voisines(monde, c)) if (monde.proprio[j] === 2) monde.m[j] = 0.01;
    const M0 = matiere(monde, 0), sol0 = monde.reserve[0][c], n0 = monde.evenements.length;
    avancer(monde);
    assert.equal(b.etat.coeurs.length, 0, `${cas} : tué`);
    assert.ok(monde.reserve[0][c] - sol0 >= 5 - 1e-12, `${cas} : trésor au sol`);
    assert.equal(evs(monde, 'coeurDeplace', n0).length, 0, `${cas} : pas de refuge`);
    assert.deepEqual(evs(monde, 'coeurPerdu', n0).map(e => e.org), [2], cas);
    assert.ok(ecart(matiere(monde, 0), M0) <= 1e-12, `${cas} : matière`);
  }
});

test('J2-09 : Dévorer tue le cœur sans refuge, même sur une cellule maigre qui aurait une voisine de refuge', () => {
  const { monde, b } = deuxCorps();
  const c = b.etat.coeurs[0].cellule;
  monde.m[c] = 0.01; monde.m[c - 1] = 0.99;
  const l = monde.etatJ2.mercis[0]; l.org = 2; l.coeur = 0; l.attaquant = 1; l.fin = monde.tic + 100; l.compte = 6;
  const n0 = monde.evenements.length, M0 = matiere(monde, 0);
  monde.executeurs.traiter(monde, { type: 'traiter', org: 1, cible: 2, acte: 'devorer' });
  avancer(monde);
  assert.equal(b.n, 0); assert.equal(b.etat.coeurs.length, 0);
  assert.equal(evs(monde, 'coeurDeplace', n0).length, 0, 'sans refuge');
  assert.ok(monde.richesse[0][c] >= 2 && monde.reserve[0][c] > 0);
  assert.ok(ecart(matiere(monde, 0), M0) <= 1e-12);
});
