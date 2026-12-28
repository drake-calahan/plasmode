// Un corps sans cœur n'absorbe pas (arbitrage 1 a du directeur sur la correction du lot A, cahier du jalon 1, fin du
// § 7.5) : l'absorption d'un gisement demande une cellule d'un corps qui porte un cœur (de départ ou provisoire) ; un
// corps délié se nourrit seulement de ce qu'il contient, ses cellules maigrissent et meurent par les règles existantes, la
// matière reste exacte (pertesDelie). Un délié de 30 cellules ou plus garde son droit au cœur provisoire, et l'absorption
// revient avec lui.
// Tenir un gisement (arbitrage 1 b) : au moins une cellule vivante d'un corps qui porte un cœur est sur le gisement ; le
// drapeau « atteint » de sol.js reste pour la révélation et l'événement gisementAtteint, jamais pour tenir (J1-08 compte
// les gisements tenus, tools/morceaux.mjs, cibleJ108).
import test from 'node:test';
import assert from 'node:assert/strict';
import { creerMonde, avancer, matiere, soumettre } from '../src/logique/monde.js';
import { installerRegles } from '../src/logique/regles.js';
import { creerCorps, naitre } from '../src/logique/corps.js';
import { placerCoeur, gisementTenu } from '../src/logique/coeur.js';
import { cibleJ108, compteurJ108 } from '../tools/morceaux.mjs';
import { poserGisement, deposerDetritus } from '../src/logique/sol.js';

const FIGE = { gExploratrice: 0 };   // aucune pointe ne pousse : les corps gardent leur forme
const jusquA = (monde, tic) => { while (monde.tic <= tic) avancer(monde); };
const ecartRelatif = (a, b) => Math.abs(a - b) / Math.abs(b);

/** Matière du sol posée sur les cellules du gisement g (son nutriment). */
function solDe(monde, g) {
  const f = monde.etat.gisements[g], r = monde.reserve[f.k];
  let s = 0; for (let i = 0; i < monde.N; i++) if (monde.gisement[i] === g) s += r[i];
  return s;
}

/**
 * Bande x 2 à 40, y 4 à 6, nourrie, réserve à moitié pleine ; cœur en (4, 5) ; gisement A en (5, 5) sous le côté du cœur,
 * gisement B en (25, 5) sous l'autre côté ; la coupe en x = 9 (tic 1) délie le côté de B (31 × 3 = 93 cellules).
 */
function scene() {
  const monde = creerMonde({ largeur: 46, hauteur: 12, graine: 3 });
  installerRegles(monde);
  const org = creerCorps(monde, { surcharges: FIGE }), L = monde.L;
  for (let y = 4; y <= 6; y++) for (let x = 2; x <= 40; x++) {
    const i = y * L + x;
    naitre(monde, org, i, 1);
    monde.phi[0][i] = 1; monde.provision[0][i] = org.P.capaciteReserve[0] * 0.5;
  }
  placerCoeur(monde, org, 5 * L + 4);
  const A = poserGisement(monde, { x: 5, y: 5, rayon: 1, quantite: 20 });
  const B = poserGisement(monde, { x: 25, y: 5, rayon: 1, quantite: 20 });
  jusquA(monde, 0);
  soumettre(monde, { type: 'couper', org: org.id, x0: 9, y0: 1, x1: 9, y1: 10 });
  return { monde, org, L, A, B };
}

test('délié : un corps sans cœur n\'absorbe pas le gisement sur lequel il est posé ; le corps du cœur, lui, absorbe ; matière exacte', () => {
  const { monde, org, L, A, B } = scene();
  jusquA(monde, 9);                                        // premier calcul des corps : le côté de B est délié au tic 9
  const delies = org.liste.slice(0, org.n).filter(i => i % L > 9);
  assert.ok(delies.length >= 90 && delies.every(i => monde.tDelie[i] === 9), 'le côté de B est délié au tic 9');
  const depart = matiere(monde, 0), solA = solDe(monde, A), solB = solDe(monde, B);
  const extraitG = org.etat.cumul.extraitGisement[0];
  jusquA(monde, 99);
  assert.ok(org.etat.coeurs.length === 1, 'aucun cœur provisoire avant 180 tics de délié');
  assert.ok(solDe(monde, A) < solA - 1e-6, `le corps du cœur absorbe sur A (${solA} → ${solDe(monde, A)})`);
  assert.ok(solDe(monde, B) >= solB, `le corps délié n'absorbe pas sur B (${solB} → ${solDe(monde, B)})`);
  const extrait = org.etat.cumul.extraitGisement[0] - extraitG;
  assert.ok(Math.abs(extrait - (solA - solDe(monde, A))) <= 1e-9, 'tout l\'extrait des gisements vient de A');
  assert.ok(ecartRelatif(matiere(monde, 0), depart) <= 1e-12, 'matière exacte');
});

test('délié : un délié de 30 cellules ou plus, posé sur un gisement depuis 180 tics, reçoit un cœur provisoire, et l\'absorption revient avec lui', () => {
  const { monde, org, B } = scene();
  jusquA(monde, 188);
  assert.equal(org.etat.coeurs.length, 1);
  const solB = solDe(monde, B);
  assert.ok(solB > 0);
  jusquA(monde, 189);                                      // tic 189 : délié depuis 180 tics, 93 cellules, sur B
  assert.equal(org.etat.coeurs.length, 2, 'cœur provisoire');
  assert.equal(org.etat.coeurs[1].provisoire, 1);
  const s0 = solDe(monde, B);
  jusquA(monde, 260);
  assert.ok(solDe(monde, B) < s0 - 1e-6, `l'absorption revient sur B avec le cœur provisoire (${s0} → ${solDe(monde, B)})`);
});

test('tenir : un gisement est tenu par une cellule vivante d\'un corps à cœur ; posé seulement sous un corps délié, il est « atteint » sans être tenu, et J1-08 ne le compte pas', () => {
  const { monde, org, A, B } = scene();
  jusquA(monde, 9);
  const G = monde.etat.gisements;
  assert.ok(G[A].atteint && G[B].atteint, 'les deux gisements sont « atteints » (drapeau de sol.js, gisementAtteint)');
  assert.equal(gisementTenu(monde, org, A), true, 'A, sous le corps du cœur, est tenu');
  assert.equal(gisementTenu(monde, org, B), false, 'B, sous le seul corps délié, n\'est pas tenu');
  assert.deepEqual(cibleJ108(monde, org), { cibles: 1, relies: 1 }, 'J1-08 : une cible (A), reliée');
  jusquA(monde, 189);                                      // cœur provisoire sur le délié
  assert.equal(org.etat.coeurs.length, 2);
  assert.equal(gisementTenu(monde, org, B), true, 'B est tenu par le corps du cœur provisoire');
  const lab0 = monde.corps[org.etat.coeurs[0].cellule];
  assert.equal(gisementTenu(monde, org, B, lab0), false, 'mais pas par le corps de coeurs[0]');
  assert.equal(gisementTenu(monde, org, A, lab0), true);
  assert.deepEqual(cibleJ108(monde, org), { cibles: 2, relies: 1 }, 'J1-08 : deux cibles, une reliée au corps de coeurs[0]');
});

test('tenir : un gisement épuisé ne compte pas dans J1-08, même tenu', () => {
  const { monde, org, A } = scene();
  jusquA(monde, 9);
  for (let i = 0; i < monde.N; i++) if (monde.gisement[i] === A && monde.proprio[i] === org.id) monde.reserve[0][i] = 0;
  jusquA(monde, 19);                                      // le relevé de la seconde marque A épuisé
  assert.equal(monde.etat.gisements[A].epuise, true);
  assert.equal(gisementTenu(monde, org, A), true, 'A reste tenu');
  assert.deepEqual(cibleJ108(monde, org), { cibles: 0, relies: 0 });
  // sansGisement compte aussi une seconde sans aucune cible (point 5 de la correction 4 du lot A : le mutant « relies === 0
  // et cibles > 0 » passait toute la suite) ; la seconde, sans cible, est « reliée » et ne lance pas le compte
  const c = compteurJ108();
  assert.equal(c.seconde(monde, org), null);
  assert.equal(c.sansGisement, 1, 'une seconde sans cible est une seconde sans gisement');
  assert.equal(c.vues, 0);
});

test('J1-08 : sansGisement ne compte pas une seconde où le corps de coeurs[0] tient un gisement', () => {
  const { monde, org } = scene();
  jusquA(monde, 9);
  assert.deepEqual(cibleJ108(monde, org), { cibles: 1, relies: 1 });
  const c = compteurJ108();
  assert.equal(c.seconde(monde, org), true);
  assert.equal(c.sansGisement, 0); assert.equal(c.vues, 1);
});

// Droit au cœur provisoire (arbitrage 3 du directeur sur la correction 2 du lot A, 07/12, 14 h 50) : il se lit à la
// naissance du délié (30 cellules ou plus au tic où il devient délié) et se garde tant qu'il reste au moins 15 cellules.
// Un délié n'absorbe plus : il maigrit, et sans cette règle un délié né juste au-dessus de 30 cellules passait dessous
// avant ses 180 tics et ne recevait jamais de cœur.

/** Deux corps séparés par un mur : le corps du cœur (35 cellules, à gauche) et un corps sans cœur w × 5 posé sur un
 * gisement (à droite, x 20 à 19 + w), délié au tic 9. */
function sceneDroit(w, sauf = []) {
  const monde = creerMonde({ largeur: 44, hauteur: 14, graine: 4 });
  installerRegles(monde);
  monde.etat.acte = 1;
  const L = monde.L;
  for (let y = 0; y < monde.H; y++) monde.mur[y * L + 15] = 1;
  const org = creerCorps(monde, { surcharges: FIGE });
  poserGisement(monde, { k: 0, x: 6, y: 6, rayon: 4, quantite: 400, richesse: 1.5, odorat: 0 });
  poserGisement(monde, { k: 0, x: 22, y: 6, rayon: 4, quantite: 400, richesse: 1.5, odorat: 0 });
  for (const [x0, x1] of [[3, 9], [20, 19 + w]]) for (let y = 4; y <= 8; y++) for (let x = x0; x <= x1; x++) {
    if (sauf.some(([sx, sy]) => sx === x && sy === y)) continue;
    const i = y * L + x; naitre(monde, org, i, 1);
    monde.phi[0][i] = 1; monde.provision[0][i] = org.P.capaciteReserve[0] * monde.m[i];
  }
  placerCoeur(monde, org, 6 * L + 6);
  return { monde, org, L };
}
/** Fait maigrir à la mort (m = 0,01, relevée au tic suivant) les colonnes du délié à partir de x = xDe. */
function amaigrir(monde, org, L, xDe) {
  for (let a = 0; a < org.n; a++) { const i = org.liste[a]; if (i % L >= xDe) monde.m[i] = 0.01; }
}

test('délié : le droit au cœur provisoire se lit à la naissance (30 cellules ou plus) et se garde jusqu\'à 15 cellules', () => {
  // né à 30 cellules, réduit à 20 au tic 50 : le droit reste, cœur provisoire au tic 9 + 180
  {
    const { monde, org, L } = sceneDroit(6);
    jusquA(monde, 9);
    assert.equal(org.liste.subarray(0, org.n).filter(i => i % L >= 16 && monde.tDelie[i] === 9).length, 30, 'délié de 30 cellules au tic 9');
    jusquA(monde, 49); amaigrir(monde, org, L, 24); jusquA(monde, 60);
    assert.equal(org.liste.subarray(0, org.n).filter(i => i % L >= 16).length, 20, 'il n\'en reste que 20');
    jusquA(monde, 189);
    assert.equal(org.etat.coeurs.length, 2, 'cœur provisoire au tic 189 : le droit lu à la naissance est gardé');
    assert.equal(org.etat.coeurs[1].provisoire, 1);
  }
  // né à 30 cellules, réduit à 14 : le droit est perdu
  {
    const { monde, org, L } = sceneDroit(6);
    jusquA(monde, 49); amaigrir(monde, org, L, 23); jusquA(monde, 60);
    // (colonnes 23 à 25 retirées : 15 cellules ; une de plus, la cellule (22, 4))
    monde.m[4 * L + 22] = 0.01; jusquA(monde, 70);
    assert.equal(org.liste.subarray(0, org.n).filter(i => i % L >= 16).length, 14);
    jusquA(monde, 260);
    assert.equal(org.etat.coeurs.length, 1, 'sous 15 cellules, plus de droit');
  }
  // né à 25 cellules : pas de droit
  {
    const { monde, org } = sceneDroit(5);
    jusquA(monde, 260);
    assert.equal(org.etat.coeurs.length, 1, 'né sous 30 cellules, pas de cœur provisoire');
  }
});

// Les bornes du droit au cœur provisoire (arbitrage 2 du directeur sur la correction 3 du lot A, 07/12, 16 h 10) : né à 29
// et à 30 cellules ; gardé à 15, perdu à 14 ; « toutes les cellules nouvellement déliées » et non « au moins une » ; droit
// remis à 0 quand le corps porte un cœur. Quatre mutants de composerCorps passaient toute la suite : garde à 16, naissance
// à 26 (ou 29), « au moins une cellule nouvelle », droit non remis à 0 par un cœur ; chacun fait échouer un essai ici.
const delieDe = (monde, org, L, xMin) => org.liste.subarray(0, org.n).filter(i => i % L >= xMin);

test('droit au cœur provisoire, bornes de la naissance : né à 29 cellules, pas de droit ; né à 30, le droit', () => {
  {
    const { monde, org, L } = sceneDroit(6, [[25, 8]]);
    jusquA(monde, 9);
    const d = delieDe(monde, org, L, 16);
    assert.equal(d.length, 29); assert.ok(d.every(i => monde.tDelie[i] === 9 && monde.droitProvisoire[i] === 0), 'délié de 29 cellules au tic 9, sans droit');
    jusquA(monde, 260);
    assert.equal(org.etat.coeurs.length, 1, 'né à 29 cellules : aucun cœur provisoire');
  }
  {
    const { monde, org, L } = sceneDroit(6);
    jusquA(monde, 9);
    const d = delieDe(monde, org, L, 16);
    assert.equal(d.length, 30); assert.ok(d.every(i => monde.tDelie[i] === 9 && monde.droitProvisoire[i] === 1), 'délié de 30 cellules au tic 9, avec le droit');
    jusquA(monde, 189);
    assert.equal(org.etat.coeurs.length, 2, 'né à 30 cellules : cœur provisoire au tic 189');
  }
});

test('droit au cœur provisoire, bornes de la garde : né à 30 et réduit à 15, gardé ; réduit à 14, perdu', () => {
  {
    const { monde, org, L } = sceneDroit(6);
    jusquA(monde, 49); amaigrir(monde, org, L, 23); jusquA(monde, 60);
    const d = delieDe(monde, org, L, 16);
    assert.equal(d.length, 15, 'il en reste 15');
    assert.ok(d.every(i => monde.droitProvisoire[i] === 1), 'à 15 cellules, le droit est gardé');
    jusquA(monde, 189);
    assert.equal(org.etat.coeurs.length, 2, 'cœur provisoire au tic 189');
  }
  {
    const { monde, org, L } = sceneDroit(6);
    jusquA(monde, 49); amaigrir(monde, org, L, 23); monde.m[4 * L + 22] = 0.01; jusquA(monde, 60);
    const d = delieDe(monde, org, L, 16);
    assert.equal(d.length, 14, 'il en reste 14');
    assert.ok(d.every(i => monde.droitProvisoire[i] === 0), 'à 14 cellules, le droit est perdu');
    jusquA(monde, 260);
    assert.equal(org.etat.coeurs.length, 1);
  }
});

test('droit au cœur provisoire, lecture à la naissance : un délié de 25 cellules sans droit, rejoint par 15 cellules nouvellement déliées (41 en tout), n\'a pas le droit (toutes ses cellules doivent être nouvellement déliées)', () => {
  // corps du cœur x 3 à 13 (55 cellules), une colonne vide en x = 14, corps sans cœur x 15 à 19 (25 cellules) sur un
  // gisement : délié au tic 9, sans droit. Au tic 10, une coupe en x = 9 sépare x 10 à 13 du cœur ; au tic 12, une cellule
  // née en (14, 6) relie ce morceau au délié : au tic 19, un seul corps sans cœur, dont seules les cellules venues du
  // corps du cœur sont nouvellement déliées.
  const monde = creerMonde({ largeur: 30, hauteur: 14, graine: 4 });
  installerRegles(monde);
  monde.etat.acte = 1;
  const org = creerCorps(monde, { surcharges: FIGE }), L = monde.L;
  poserGisement(monde, { k: 0, x: 17, y: 6, rayon: 2, quantite: 400, richesse: 1.5, odorat: 0 });
  const poser = i => { naitre(monde, org, i, 1); monde.phi[0][i] = 1; monde.provision[0][i] = org.P.capaciteReserve[0] * monde.m[i]; };
  for (const [x0, x1] of [[3, 13], [15, 19]]) for (let y = 4; y <= 8; y++) for (let x = x0; x <= x1; x++) poser(y * L + x);
  placerCoeur(monde, org, 6 * L + 4);
  jusquA(monde, 9);
  const vieux = delieDe(monde, org, L, 15);
  assert.equal(vieux.length, 25); assert.ok(vieux.every(i => monde.tDelie[i] === 9 && monde.droitProvisoire[i] === 0), 'délié de 25 cellules, sans droit');
  soumettre(monde, { type: 'couper', org: org.id, x0: 9, y0: 1, x1: 9, y1: 12 });
  jusquA(monde, 11);
  poser(6 * L + 14);
  jusquA(monde, 19);
  const lab = monde.corps[6 * L + 17], corps = org.liste.subarray(0, org.n).filter(i => monde.corps[i] === lab);
  const neufs = corps.filter(i => monde.tDelie[i] === 19);
  assert.ok(corps.length >= 30, `un seul corps délié de ${corps.length} cellules`);
  assert.ok(neufs.length >= 5 && neufs.length < corps.length, `${neufs.length} cellules nouvellement déliées sur ${corps.length}`);
  assert.ok(corps.every(i => monde.droitProvisoire[i] === 0), 'pas de droit : toutes ses cellules ne sont pas nouvellement déliées');
  jusquA(monde, 260);
  assert.equal(org.etat.coeurs.length, 1, 'aucun cœur provisoire (le délié a 180 tics depuis le tic 9 au tic 189)');
});

test('droit au cœur provisoire, remis à 0 par un cœur : un morceau de 15 à 29 cellules coupé plus tard du corps d\'un cœur provisoire n\'hérite pas du droit', () => {
  const { monde, org, L } = sceneDroit(12);   // délié de 60 cellules, x 20 à 31
  jusquA(monde, 189);
  assert.equal(org.etat.coeurs.length, 2, 'cœur provisoire au tic 189');
  jusquA(monde, 199);
  const d = delieDe(monde, org, L, 16);
  assert.ok(d.every(i => monde.droitProvisoire[i] === 0 && monde.tDelie[i] === -1), 'le corps porte un cœur : droit remis à 0');
  // une coupe (rayon 1,5 : trois colonnes) à deux colonnes du cœur provisoire, du côté où le morceau coupé a 3 à 5 colonnes
  const cx = org.etat.coeurs[1].cellule % L, gauche = cx - 23, droite = 28 - cx;
  const aDroite = droite >= 3 && droite <= 5, xc = aDroite ? cx + 2 : cx - 2;
  assert.ok(aDroite || (gauche >= 3 && gauche <= 5), `cœur provisoire en x = ${cx}`);
  soumettre(monde, { type: 'couper', org: org.id, x0: xc, y0: 1, x1: xc, y1: 12 });
  jusquA(monde, 209);
  assert.ok(!monde.evenements.some(e => e.type === 'refus'), 'la coupe ne touche pas le cœur');
  const loin = org.liste.subarray(0, org.n).filter(i => i % L >= 16 && (aDroite ? i % L > xc + 1 : i % L < xc - 1));
  assert.ok(loin.length >= 15 && loin.length < 30, `morceau coupé de ${loin.length} cellules`);
  assert.ok(loin.every(i => monde.tDelie[i] === 209), 'délié au tic 209');
  assert.ok(loin.every(i => monde.droitProvisoire[i] === 0), 'né sous 30 cellules, sans droit hérité');
  jusquA(monde, 209 + 200);
  assert.equal(org.etat.coeurs.length, 2, 'aucun nouveau cœur provisoire');
});

// Le cas discriminant de l'arbitrage 3 du directeur sur la correction 2 du lot A (cahier du J1) : un délié né à 30
// cellules ou plus, passé sous 30 avant son cœur, garde son droit (il reste au moins 15 cellules) et reçoit son cœur
// provisoire au 180e tic. Refonte de la décision 64 (b) du cahier du J2 : l'ancien essai « délié : scène de la
// contre-épreuve (référence, graine 2, coupe au tic 4 200 de (56, 38) à (56, 42)) : le délié de 31 cellules sur le
// gisement 1 reçoit son cœur provisoire » n'exerçait plus le cas sous le pavage centré de blocDe (la coupe y délie 62
// cellules, jamais sous 30) ; la scène ci-dessous l'exerce (graine et coupe trouvées par une recherche sur la référence :
// graines 1 à 3, tics 2 000 et 3 000, coupes de 11 cellules centrées sur les cellules paires du corps). Seuils inchangés :
// né à 30 ou plus, passé sous 30 avant son cœur, cœur au 180e tic.
test('délié : référence, graine 2, coupe au tic 3 000 de (48, 69) à (48, 79) : le délié de 32 cellules sur le gisement 8, passé sous 30, reçoit son cœur provisoire au 180e tic', async () => {
  const { sceneReference, creerJoueurPrototype } = await import('../src/logique/scenes.js');
  const { monde, org } = sceneReference({ graine: 2 }), j = creerJoueurPrototype(monde, org);
  while (monde.tic < 3000) { j.tic(); avancer(monde); }
  soumettre(monde, { type: 'couper', org: org.id, x0: 48, y0: 69, x1: 48, y1: 79 });
  while (monde.tic % 10 !== 0 || monde.tic === 3000) { j.tic(); avancer(monde); }   // jusqu'au calcul des corps suivant, joué
  // le morceau : le corps délié né à ce calcul qui touche le gisement 8
  const tailles = new Map();
  for (let a = 0; a < org.n; a++) { const i = org.liste[a]; if (monde.tDelie[i] === monde.tic - 1) tailles.set(monde.corps[i], (tailles.get(monde.corps[i]) ?? 0) + 1); }
  let lab = -1;
  for (let a = 0; a < org.n; a++) { const i = org.liste[a]; if (tailles.has(monde.corps[i]) && monde.gisement[i] === 8) lab = monde.corps[i]; }
  assert.ok(lab > 0, 'un délié né de la coupe touche le gisement 8');
  assert.equal(tailles.get(lab), 32, 'délié de 32 cellules');
  const cellules = new Set(org.liste.subarray(0, org.n).filter(i => monde.corps[i] === lab)), naissance = monde.tic - 1;
  let provisoire = null, minimum = 32;
  while (monde.tic <= naissance + 200 && provisoire === null) {
    j.tic(); avancer(monde);
    for (const e of monde.evenements) if (e.type === 'coeurProvisoire' && e.tic === monde.tic - 1 && cellules.has(e.cellule)) provisoire = e.tic;
    if (monde.tic % 10 === 0) { let n = 0; for (const i of cellules) n += monde.proprio[i] === org.id && monde.tDelie[i] >= 0 ? 1 : 0; if (provisoire === null && n < minimum) minimum = n; }
  }
  assert.ok(minimum < 30, `le délié est passé sous 30 cellules avant son cœur (${minimum})`);
  assert.ok(minimum >= 15, `le délié garde au moins 15 cellules (${minimum})`);
  assert.equal(provisoire, naissance + 180, 'cœur provisoire au 180e tic');
});

// Absorption des déliés (arbitrage 4 du directeur sur la correction 2 du lot A) : aucune, ni d'un gisement ni des détritus
// (le sol que laisse une cellule morte, hors de tout gisement). La mutation « le délié absorbe hors gisement » passait
// toute la suite : cet essai la tue.
test('délié : un corps sans cœur n\'absorbe pas les détritus (hors gisement) posés sous lui ; le corps du cœur, lui, les reprend ; matière exacte', () => {
  const { monde, org, L } = scene();
  jusquA(monde, 9);
  const sousDelie = [], sousCoeur = [];
  for (let y = 4; y <= 6; y++) {
    for (let x = 30; x <= 38; x++) sousDelie.push(y * L + x);
    sousCoeur.push(y * L + 3);
  }
  for (const i of [...sousDelie, ...sousCoeur]) { assert.equal(monde.gisement[i], 0, 'hors gisement'); deposerDetritus(monde, i, 0, 2); }
  assert.ok(sousDelie.every(i => monde.tDelie[i] === 9) && sousCoeur.every(i => monde.tDelie[i] === -1));
  const depart = matiere(monde, 0), extrait = org.etat.cumul.extrait[0], extraitG = org.etat.cumul.extraitGisement[0];
  const solSous = l => l.reduce((t, i) => t + monde.reserve[0][i], 0), d0 = solSous(sousDelie), c0 = solSous(sousCoeur);
  jusquA(monde, 99);
  assert.equal(org.etat.coeurs.length, 1, 'aucun cœur provisoire avant 180 tics de délié');
  assert.equal(solSous(sousDelie), d0, `le délié ne reprend pas les détritus (${d0} → ${solSous(sousDelie)})`);
  assert.ok(solSous(sousCoeur) < c0 - 1e-6, `le corps du cœur les reprend (${c0} → ${solSous(sousCoeur)})`);
  // tout l'extrait hors gisement vient des détritus sous le corps du cœur
  const horsG = (org.etat.cumul.extrait[0] - extrait) - (org.etat.cumul.extraitGisement[0] - extraitG);
  assert.ok(Math.abs(horsG - (c0 - solSous(sousCoeur))) <= 1e-9, `extrait hors gisement ${horsG} contre ${c0 - solSous(sousCoeur)}`);
  assert.ok(ecartRelatif(matiere(monde, 0), depart) <= 1e-12, 'matière exacte');
});

// J1-08 falsifiable (arbitrage 1 du directeur sur la correction 2 du lot A) : un corps à cœur provisoire tient des
// gisements que coeurs[0] ne tient pas ; la seconde n'est pas comptée reliée (le mutant « reliés++ sans condition » de
// cibleJ108 la compterait reliée), et le corps de coeurs[0] qui ne tient aucun gisement compte une seconde « sans gisement ».
test('J1-08 : le corps d\'un cœur provisoire tient deux gisements que coeurs[0] ne tient pas : la seconde n\'est pas comptée reliée', () => {
  const monde = creerMonde({ largeur: 46, hauteur: 12, graine: 3 });
  installerRegles(monde);
  monde.etat.acte = 1;
  const org = creerCorps(monde, { surcharges: FIGE }), L = monde.L;
  for (let y = 4; y <= 6; y++) for (let x = 2; x <= 40; x++) {
    const i = y * L + x; naitre(monde, org, i, 1);
    monde.phi[0][i] = 1; monde.provision[0][i] = org.P.capaciteReserve[0] * 0.5;
  }
  placerCoeur(monde, org, 5 * L + 4);
  poserGisement(monde, { x: 5, y: 5, rayon: 1, quantite: 20 });
  poserGisement(monde, { x: 22, y: 5, rayon: 1, quantite: 20 });
  poserGisement(monde, { x: 34, y: 5, rayon: 1, quantite: 20 });
  jusquA(monde, 0);
  soumettre(monde, { type: 'couper', org: org.id, x0: 9, y0: 1, x1: 9, y1: 10 });
  const c = compteurJ108(), relies = [];
  for (let t = 9; t <= 209; t += 10) { jusquA(monde, t); relies.push([t, c.seconde(monde, org)]); }
  assert.equal(org.etat.coeurs.length, 2, 'un cœur provisoire sur le délié');
  assert.deepEqual(cibleJ108(monde, org), { cibles: 3, relies: 1 }, 'trois gisements tenus, un par le corps de coeurs[0]');
  assert.deepEqual(relies.filter(([t]) => t < 189).map(([, r]) => r), Array(18).fill(true), 'reliée tant que seul A est tenu');
  assert.deepEqual(relies.filter(([t]) => t >= 189).map(([, r]) => r), [false, false, false], 'non reliée dès le cœur provisoire');
  assert.equal(c.vues, 21); assert.equal(c.reliees, 18); assert.equal(c.sansGisement, 0);
  // le corps de coeurs[0] perd son gisement (épuisé) : seconde « sans gisement », non reliée
  for (let i = 0; i < monde.N; i++) if (monde.gisement[i] === 1) monde.reserve[0][i] = 0;
  jusquA(monde, 219);
  assert.deepEqual(cibleJ108(monde, org), { cibles: 2, relies: 0 });
  assert.equal(c.seconde(monde, org), false);
  assert.equal(c.sansGisement, 1);
});
