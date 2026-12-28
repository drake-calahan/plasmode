// J3-60 (cahier du jalon 3, partie 4 § 5 ; § 2.1 et § 2.5) : données des lieux de l'acte II et chargeur. Lot L1 : le
// chargeur et l'essai, sur un lieu de l'acte II fabriqué (aucun des six lieux n'est livré par L1 : leurs lignes viennent
// avec leurs lots, L2 à L7). Points portés ici :
//   (1) un lieu de l'acte II se charge aux graines 1 et 2 ; deux chargements de la même graine donnent la même empreinte ;
//       la goutte compte 40 cellules ; le joueur a 3 jetons (§ 2.1, Choix : « 3 dès que acte ≥ 2 ») et un trésor 0 en S
//       et en P (décision 5) ; une rivale reçoit les jetons et le cran de Retenue de départ de ses données ;
//   (2) verifierLieu accepte les champs neufs et refuse, avec un message en français : un nombre non entier, un type
//       d'objectif inconnu, une colonie sans `capacite`, une zone de sel ou de lumière hors maille, `departSimule.tics`
//       > 1 200, un fait > 23, une rivale sans jetons (et, à la suite, les autres champs du § 2.1 : objectifVariante,
//       ambitions, lentilles, retenue d'une rivale, observateur de l'acte II) ;
//   (4) aucune métrique ne nomme une notion : aucune clé ni valeur de `objectif` et de `objectifVariante` n'est un
//       identifiant de notion ou d'aide ;
//   (7) `ambitions` ⊂ réserve de la partie 3 (ids 1 à 8, § 2.7), au moins 3, ni Affamer (3) ni Bon voisin (4) sans rivale.
// Les points (3), (5), (6) et (8), et (1), (6), (7) sur les six lieux, sont les lignes de chaque lieu dans son lot (la
// boucle « lieux présents » ci-dessous les joue sur chaque JSON livré, aucun à L1).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { chargerLieu, verifierLieu, verifierNotions, AMBITIONS_RESERVE, LENTILLES } from '../src/logique/lieux/charger.js';
import { empreinteMonde } from '../src/logique/monde.js';
import { LIEUX_ACTE_II } from '../src/jeu/campagne.js';
import { sansS1 } from '../tools/moteurs/lieux-s1.js';

const lireJSON = nom => JSON.parse(readFileSync(new URL(`../src/logique/lieux/${nom}.json`, import.meta.url), 'utf8'));
const copie = o => JSON.parse(JSON.stringify(o));

// le laborantin commun aux six lieux (§ 2.2), tel que le cahier l'écrit
const LABORANTIN = {
  type: 'laborantin', plafond: 3, seuilNiveau: 6,
  lampe: { fu10: 40, duree: 720, octants: 2, absorption10: 0 },
  sel: { rayon: 12, duree: 1800 },
  antibiotique: { rayon: 20, duree: 1800, perte10: 30 },
};
// (le cahier écrit "abri": null dans la lampe commune ; le chargeur du J2 lit abri absent comme « sans abri » et refuse
// null : la lampe commune s'écrit sans la clé, ce qui est la même lampe. Choix du lot L1, au rapport.)

// Un lieu de l'acte II fabriqué sur la maille d'Éveil : deux nutriments, une colonie de P (gisement 5), une rivale Carmin
// (souche 3) sur un gisement 6 à l'est, l'objectif stock et sa variante, le laborantin commun.
function lieuActe2(o = {}) {
  const d = sansS1(lireJSON('eveil'));  // (S1 : un lieu de l'acte II fabriqué, sans les données S1 d'Éveil)
  d.nom = 'essaiActe2'; d.rang = 4; d.acte = 2; d.nutriments = 2; d.refLieu = 300; d.succession = false;
  d.gisements.push({ numero: 5, x: 30, y: 52, rayon: 2, richesse10: 15, odorat: 6, colonie: { capacite: 120, taux1000: 150 } });
  d.gisements.push({ numero: 6, x: 86, y: 52, rayon: 2, parCellule: 40, richesse10: 15, odorat: 6 });
  d.notions = ['appel', 'cran', 'poussee', 'coupe', 'morsure', 'traiter', 'curiosite', 'retenue'];
  d.aides = ['rendre', 'garde', 'exprimer'];
  d.lentilles = ['flux', 'solidite', 'besoins'];
  d.rivales = [{ souche: 3, numero: 2, depart: { x: 86, y: 52 }, goutte: 40, gisementSous: 6, jetons: 3, humeur: 0, genome: 'sauvage', retenue: 1,
    notions: ['appel', 'cran', 'poussee', 'coupe', 'morsure', 'rendre', 'traiter', 'retenue'] }];
  d.fin = 7210;
  d.objectif = { type: 'stock', k: 1, quantite: 100, colonies: 60, a: 7200 };
  d.objectifVariante = { type: 'stock', k: 1, quantite: 90, colonies: 60, a: 5400 };
  d.observateur = copie(LABORANTIN); d.vigilanceDepart = 0;
  d.ambitions = [1, 3, 4, 5, 6, 7];
  d.marquesOffertes = [1, 2, 3, 4, 5, 6, 8, 9, 10, 11, 12, 13, 17, 18, 21]; d.pioche = true;
  return Object.assign(d, o);
}

test('J3-60 (1) : un lieu de l\'acte II se charge aux graines 1 et 2, même empreinte à la même graine ; goutte de 40, 3 jetons, trésor 0', () => {
  const e = [];
  for (const graine of [1, 2]) {
    const a = chargerLieu(lieuActe2(), { graine }), b = chargerLieu(lieuActe2(), { graine });
    assert.equal(empreinteMonde(a), empreinteMonde(b), `graine ${graine} : deux chargements, même empreinte`);
    e.push(empreinteMonde(a));
    const j = a.organismes[1];
    assert.equal(a.etat.acte, 2);
    assert.equal(j.n, 40, 'goutte de 40 (§ 19 du modèle)');
    assert.equal(j.etat.jetons.length, 3, '3 jetons dès que acte ≥ 2 (§ 2.1, Choix ; § 19 du modèle)');
    for (const H of j.etat.coeurs) assert.deepEqual([...H.tresor], [0, 0], 'trésor 0 en S et en P (décision 5)');
    const r = a.organismes[2];
    assert.equal(r.etatJ2.souche, 3);
    assert.equal(r.etat.jetons.length, 3, 'les jetons de la rivale sont ceux de ses données');
    assert.equal(r.retenue[5], 1, 'rivales[].retenue : le cran de départ de la rivale sur la colonie (gisement 5 du lieu)');
    assert.equal(j.retenue[5], 2, 'le joueur part en Piller (§ 19)');
  }
  assert.notEqual(e[0], e[1], 'les graines 1 et 2 donnent deux mondes');
});

test('J3-60 (1) : un lieu de l\'acte I garde ses 2 jetons (JETONS_ACTE_I) ; Éveil se charge comme avant', () => {
  const m = chargerLieu(lireJSON('eveil'), { graine: 1 });
  assert.equal(m.organismes[1].etat.jetons.length, 2);
});

test('J3-60 (2) : verifierLieu accepte les champs neufs du § 2.1 (sel, lumière, gué, Phage, étendue, raids, départ pré-simulé)', () => {
  const d = lieuActe2({
    sel: { zones: [{ x0: 40, y0: 60, x1: 50, y1: 70 }], valeur10: 10 },
    // (refondu au lot R34b, décision 104 g : verifierLieu refuse une lumière valeur10 > 10 (lum = valeur10/10 dans
    // [0 ; 1], partie 2 § 2.3) ; forme d'avant, du lot L1 : « lumiere: [{ x0: 60, y0: 30, x1: 70, y1: 40, valeur10: 20 }] »)
    lumiere: [{ x0: 60, y0: 30, x1: 70, y1: 40, valeur10: 10 }],
    gue: { x: 52, y: 70 }, phage: { source: [{ x: 40, y: 40 }, { x: 41, y: 40 }, { x: 42, y: 40 }] },
    etendue: { souches: [2, 3], facteur10: 20 }, raids: { desRonde: 3 }, plafond: [120, 60],
    // (refondu au lot C3, J3-11 : le journal a le format de journal(partie), une liste [{ tic, commande }] ; ancienne
    // forme, du lot L1 : departSimule: { journal: 'journal-essai', tics: 1200 }, que verifierLieu refuse désormais)
    departSimule: { journal: [{ tic: 0, commande: { type: 'appeler', x: 30, y: 52, typeAppel: 'gisement' } }], tics: 1200 },
  });
  assert.equal(verifierLieu(d), true);
});

test('J3-60 (2) : verifierLieu refuse, en français, ce que le § 2.1 interdit', () => {
  const refuse = (modif, motif, quoi) => {
    const d = lieuActe2(); modif(d);
    assert.throws(() => verifierLieu(d), motif, quoi);
    assert.throws(() => chargerLieu(d), motif, `${quoi} (au chargement)`);
  };
  refuse(d => { d.gisements[1].parCellule = 18.5; }, /lieu : .*entier/, 'un nombre non entier');
  refuse(d => { d.objectif = { type: 'tresor', k: 1, quantite: 100, a: 7200 }; }, /lieu : type d'objectif « tresor » inconnu/, 'un type d\'objectif inconnu');
  refuse(d => { d.objectifVariante = { type: 'flocon', n: 3 }; }, /lieu : objectifVariante : type d'objectif « flocon » inconnu/, 'une variante d\'un type inconnu');
  refuse(d => { delete d.gisements[5].colonie.capacite; }, /lieu : colonie du gisement 5/, 'une colonie sans capacite');
  refuse(d => { d.sel = { zones: [{ x0: 90, y0: 10, x1: 110, y1: 20 }], valeur10: 10 }; }, /lieu : zone de sel .* hors de la maille/, 'une zone de sel hors maille');
  refuse(d => { d.lumiere = [{ x0: -2, y0: 10, x1: 20, y1: 20, valeur10: 20 }]; }, /lieu : zone de lumière .* hors de la maille/, 'une zone de lumière hors maille');
  // (refondu au lot C3 : journal [] au lieu de 'j', ancienne forme ; le refus de tics > 1 200 est le même)
  refuse(d => { d.departSimule = { journal: [], tics: 1201 }; }, /lieu : departSimule\.tics 1201 \(au plus 1 200\)/, 'departSimule.tics > 1 200');
  refuse(d => { d.marquesOffertes.push(24); }, /lieu : marquesOffertes, des numéros de faits \(1 à 23\)/, 'un fait > 23');
  refuse(d => { delete d.rivales[0].jetons; }, /lieu : .*jetons de rivale/, 'une rivale sans jetons');
  refuse(d => { d.rivales[0].retenue = 3; }, /lieu : retenue de rivale 3 \(0, 1 ou 2\)/, 'un cran de Retenue de rivale hors de 0 à 2');
  refuse(d => { d.lentilles = ['flux', 'loupe']; }, /lieu : lentille « loupe » inconnue/, 'une lentille inconnue');
  refuse(d => { d.objectif = { type: 'stock', k: 1, quantite: 100, colonies: 60 }; }, /lieu : objectif stock : a manquant/, 'un objectif stock sans son tic');
  refuse(d => { d.objectif = { type: 'rive', zone: { x0: 10, y0: 10, x1: 200, y1: 20 }, cellules: 10, duree: 600 }; }, /lieu : objectif rive : zone .* hors de la maille/, 'une rive hors maille');
  refuse(d => { d.observateur.antibiotique.perte10 = 0; }, /observateur : antibiotique\.perte10 0/, 'un antibiotique sans perte');
  refuse(d => { d.observateur.sel.rayon = 0; }, /observateur : sel\.rayon 0/, 'un sel de rayon nul');
  // un objectif des types 7 à 12 n'est permis qu'à l'acte II
  const a1 = lireJSON('eveil'); a1.objectif = { type: 'sortie', zone: { cx: 52, cy: 52, rayon: 42 } };
  assert.throws(() => verifierLieu(a1), /lieu : objectif sortie à l'acte 1 \(types 7 à 12 : acte II\)/);
});

// (lot R34b, décision 104 g : verifierLieu refuse une lumière valeur10 > 10, comme chargerLieu le faisait déjà par
// poserLumiereLieu ; lum = valeur10/10 dans [0 ; 1], partie 2 § 2.3)
test('J3-60 (2, décision 104 g) : verifierLieu refuse une lumière valeur10 > 10 (11, 20), et chargerLieu de même ; 0 et 10 passent', () => {
  for (const v of [11, 20]) {
    const d = lieuActe2({ lumiere: [{ x0: 60, y0: 30, x1: 70, y1: 40, valeur10: v }] });
    assert.throws(() => verifierLieu(d), new RegExp(`lieu : lumière : valeur10 ${v} \\(un entier de 0 à 10\\)`), `valeur10 ${v}`);
    assert.throws(() => chargerLieu(d), new RegExp(`lumière : valeur10 ${v}`), `valeur10 ${v} (au chargement)`);
  }
  for (const v of [0, 10]) assert.equal(verifierLieu(lieuActe2({ lumiere: [{ x0: 60, y0: 30, x1: 70, y1: 40, valeur10: v }] })), true, `valeur10 ${v}`);
});

test('J3-60 (4) : aucune métrique ne nomme une notion ni une aide (clés et valeurs de objectif et objectifVariante)', () => {
  for (const [champ, cle] of [['objectif', 'citerne'], ['objectifVariante', 'retenue'], ['objectif', 'exprimer']]) {
    const d = lieuActe2(); d[champ][cle] = 1;
    assert.throws(() => verifierLieu(d), new RegExp(`lieu : ${champ} nomme « ${cle} »`), `${champ}.${cle}`);
  }
  const v = lieuActe2(); v.objectif.zone = 'deplacerCoeur';
  assert.throws(() => verifierLieu(v), /lieu : objectif nomme « deplacerCoeur »/, 'une valeur qui nomme une notion');
});

test('J3-60 (7) : ambitions ⊂ réserve (1 à 8), au moins 3, ni Affamer ni Bon voisin sans rivale', () => {
  assert.deepEqual([...AMBITIONS_RESERVE], [1, 2, 3, 4, 5, 6, 7, 8]);
  const hors = lieuActe2({ ambitions: [1, 2, 9] });
  assert.throws(() => verifierLieu(hors), /lieu : ambition 9 hors de la réserve \(1 à 8\)/);
  const peu = lieuActe2({ ambitions: [1, 2] });
  assert.throws(() => verifierLieu(peu), /lieu : 2 ambitions \(au moins 3\)/);
  const seul = lieuActe2({ ambitions: [1, 3, 5] }); seul.rivales = [];
  assert.throws(() => verifierLieu(seul), /lieu : ambition 3 \(Affamer\) sans rivale/);
  const seul4 = lieuActe2({ ambitions: [1, 4, 5] }); seul4.rivales = [];
  assert.throws(() => verifierLieu(seul4), /lieu : ambition 4 \(Bon voisin\) sans rivale/);
  const ok = lieuActe2({ ambitions: [1, 5, 6] }); ok.rivales = [];
  assert.equal(verifierLieu(ok), true);
  assert.ok(LENTILLES.includes('besoins') && LENTILLES.includes('traces') && LENTILLES.includes('tracesComplete'), 'les lentilles de l\'acte II (§ 2.5)');
});

test('J3-60 : les lieux de l\'acte II présents au dépôt (aucun à L1) se chargent aux graines 1 et 2, rangs 4 à 9 dans l\'ordre de LIEUX_ACTE_II', () => {
  assert.deepEqual([...LIEUX_ACTE_II], ['carmin', 'merdesel', 'fievre', 'troiscoeurs', 'dedale', 'etau']);
  for (let r = 0; r < LIEUX_ACTE_II.length; r++) {
    const nom = LIEUX_ACTE_II[r];
    if (!existsSync(new URL(`../src/logique/lieux/${nom}.json`, import.meta.url))) continue;
    const d = lireJSON(nom);
    assert.equal(d.rang, 4 + r, `${nom} : rang ${4 + r}`);
    for (const graine of [1, 2]) assert.equal(chargerLieu(d, { graine }).organismes[1].n, 40, `${nom}, graine ${graine}`);
  }
});

// ------------------------------------------------------------------------------------------------- Le dédale (lot L2)
// J3-60, ligne du Dédale (lot L2, tâche 1 « relevé et données » ; partie 4 § 3.5 « Lieu 9, Le dédale » ; § 5 ; § 8.1) :
// les points (1), (3), (4), (5), (6), (7) et (8) sur src/logique/lieux/dedale.json, et les repères du § 3.5 (longueurs
// mesurées par le script de géométrie du cahier, rejouées ici sur la grille chargée avec la distance du § 0 du modèle :
// 8 voisines, diagonale fermée si une cellule de coin est un mur, comme longueursSortie de objectifs-acte2.js).
// Mutations qui doivent faire échouer ces essais : une brèche déplacée (longueurs), un gisement déplacé ou mal dosé, une
// ambition 3 ou 4 sans rivale, un rang autre que 8, une phrase de nécessité qui n'est pas celle de la conception (l. 802
// à 812), une notion de la table absente du lieu.
const PAS_DEDALE = (m, x0, y0) => {
  const { mur, voisin, pasX, pasY, N } = m, d = new Int32Array(N).fill(-1), f = new Int32Array(N);
  let a = 0, b = 0; d[y0 * m.L + x0] = 0; f[b++] = y0 * m.L + x0;
  while (a < b) {
    const i = f[a++];
    for (let k = 0; k < 8; k++) {
      const j = i + voisin[k];
      if (j < 0 || j >= N || d[j] >= 0 || (mur[j] | mur[i + pasX[k]] | mur[i + pasY[k]]) !== 0) continue;
      d[j] = d[i] + 1; f[b++] = j;
    }
  }
  return d;
};

test('J3-60 (1) et (8), Le dédale : dedale.json se charge aux graines 1 et 2 (même empreinte à la même graine), goutte de 40, 3 jetons, trésor 0, rang 8 de LIEUX_ACTE_II, maille 124 × 124 de boîte ronde (62, 62, 60)', () => {
  const d = lireJSON('dedale');
  assert.equal(verifierLieu(d), true);
  assert.equal(d.rang, 4 + LIEUX_ACTE_II.indexOf('dedale'));
  assert.equal(d.rang, 8);
  assert.deepEqual([d.nom, d.acte, d.nutriments, d.largeur, d.hauteur, d.refLieu, d.fin], ['dedale', 2, 2, 124, 124, 300, 7200]);
  assert.deepEqual(d.murs.boiteRonde, { cx: 62, cy: 62, rayon: 60 });
  assert.deepEqual(d.rivales, []);
  assert.deepEqual(d.observateur, LABORANTIN, 'le laborantin commun du § 2.2 (sans « abri », Choix du lot L1)');
  const e = [];
  for (const graine of [1, 2]) {
    const a = chargerLieu(lireJSON('dedale'), { graine }), b = chargerLieu(lireJSON('dedale'), { graine });
    assert.equal(empreinteMonde(a), empreinteMonde(b), `graine ${graine} : deux chargements, même empreinte`);
    e.push(empreinteMonde(a));
    const j = a.organismes[1];
    assert.equal(j.n, 40, 'goutte de 40');
    assert.equal(j.etat.jetons.length, 3);
    for (const H of j.etat.coeurs) assert.deepEqual([...H.tresor], [0, 0], 'trésor 0 en S et en P (décision 5)');
    assert.equal(a.organismes.length, 2, 'aucune rivale');
  }
  assert.notEqual(e[0], e[1]);
});

// Refondu au lot L2D (décision 112 a et b : la borne de J3-60 (5) devient « L0 adopté ± 3 », soit 148 à 154 pas pour L0
// 151 ; b1 et b2 au bord du chemin, G3 dans le dédale, trois relais de 598 S sur le chemin). Forme d'avant : le nom
// « … vaut 151 pas (borne 150 à 158), en (103, 72) ; repères du § 3.5 (b1 30, b2 81, G3 158, G5 202, G4 221, G6 263) », et
//     assert.ok(l0 >= 150 && l0 <= 158, `L0 ${l0} (150 à 158)`);
//     const attendu = { 0: 0, 1: 30, 2: 81, 3: 158, 4: 221, 5: 202, 6: 263 };
test('J3-60 (5), Le dédale : le plus court chemin à pied du départ au premier pas hors du disque de rayon 42 vaut 151 pas (borne : L0 adopté ± 3, 148 à 154, décision 112 a), en (103, 72) ; repères de la refonte L2D (b1 22, b2 64, relais 41, 76, 109, G3 128, G5 202, G4 221, G6 263)', async () => {
  const { longueursSortie } = await import('../src/logique/lieux/objectifs-acte2.js');
  const d = lireJSON('dedale'), m = chargerLieu(d, { graine: 1 }), L = m.L;
  assert.deepEqual(d.objectif, { type: 'sortie', zone: { cx: 62, cy: 62, rayon: 42 } });
  assert.deepEqual(d.objectifVariante, { type: 'sortie', zone: { cx: 62, cy: 62, rayon: 42 }, avant: 6300 });
  const ls = longueursSortie(m, d.objectif.zone), l0 = ls[d.depart.y * L + d.depart.x];
  assert.ok(l0 >= 148 && l0 <= 154, `L0 ${l0} (148 à 154)`);
  assert.equal(l0, 151, 'le script du § 3.5, la géométrie gardée par la refonte');
  // la même mesure par un parcours depuis le départ : le premier pas hors du disque, et sa cellule
  const p = PAS_DEDALE(m, d.depart.x, d.depart.y);
  let best = Infinity, cel = -1;
  for (let i = 0; i < m.N; i++) {
    if (p[i] < 0) continue;
    const dx = i % L - 62, dy = ((i / L) | 0) - 62;
    if (dx * dx + dy * dy > 42 * 42 && p[i] < best) { best = p[i]; cel = i; }
  }
  assert.equal(best, 151);
  assert.deepEqual([cel % L, (cel / L) | 0], [103, 72]);
  const attendu = { 0: 0, 1: 22, 2: 64, 3: 128, 4: 221, 5: 202, 6: 263, 7: 41, 8: 76, 9: 109 };
  for (const g of d.gisements) assert.equal(p[g.y * L + g.x], attendu[g.numero], `gisement ${g.numero} : ${p[g.y * L + g.x]} pas`);
  // G3 et les relais 7 et 9 sur le chemin (pas + longueur de sortie = L0), le relais 8 à 2 pas de plus ; b1 et b2, des
  // culs-de-sac ouverts sur lui (14 et 9 pas de détour : ils ne mènent pas à la sortie)
  const detour = n => { const g = d.gisements.find(x => x.numero === n); return p[g.y * L + g.x] + ls[g.y * L + g.x] - l0; };
  assert.deepEqual([3, 7, 8, 9, 1, 2].map(detour), [0, 0, 2, 0, 14, 9]);
});

// Refondu au lot L2D (décision 112 b : les relais du levier 5 au lieu, gisements 7 à 9 de 598 S). Forme d'avant :
//     const quantite = { 0: 299, 1: 299, 2: 299, 3: 1404, 4: 988, 5: 988, 6: 988 }, richesse = { 3: 20 };
//     assert.deepEqual(d.gisements.map(g => g.numero), [0, 1, 2, 3, 4, 5, 6]);
// et le nom « … quantités du § 3.5 (299, 1 404 et 988 S) ».
test('J3-60 (6), Le dédale : chaque gisement est dans la boîte, son disque de rayon 2 est libre de mur (13 cellules) ; quantités du § 3.5 (299, 1 404 et 988 S) et des relais de la refonte L2D (598 S)', () => {
  const d = lireJSON('dedale'), m = chargerLieu(d, { graine: 1 }), L = m.L;
  const quantite = { 0: 299, 1: 299, 2: 299, 3: 1404, 4: 988, 5: 988, 6: 988, 7: 598, 8: 598, 9: 598 }, richesse = { 3: 20 };
  assert.deepEqual(d.gisements.map(g => g.numero), [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
  for (const g of d.gisements) {
    let cellules = 0;
    for (let y = g.y - g.rayon; y <= g.y + g.rayon; y++) for (let x = g.x - g.rayon; x <= g.x + g.rayon; x++) {
      if ((x - g.x) ** 2 + (y - g.y) ** 2 > g.rayon * g.rayon) continue;
      assert.ok((x - 62) ** 2 + (y - 62) ** 2 < 60 * 60, `gisement ${g.numero} : (${x}, ${y}) dans la boîte`);
      assert.equal(m.mur[y * L + x], 0, `gisement ${g.numero} : (${x}, ${y}) libre de mur`);
      cellules++;
    }
    assert.equal(cellules, 13);
    assert.equal(cellules * g.parCellule, quantite[g.numero], `gisement ${g.numero} : quantité`);
    assert.equal(g.richesse10, richesse[g.numero] ?? 15);
    assert.equal(g.odorat, 6);
  }
});

test('J3-60 (4) et (7), Le dédale : aucune métrique ne nomme une notion ; ambitions [1, 5, 6, 7, 8] dans la réserve, sans Affamer ni Bon voisin (aucune rivale) ; notions, aides, actes, lentilles et marques du § 3.5', () => {
  const d = lireJSON('dedale');
  const interdits = new Set([...d.notions, ...d.aides]);
  const noms = v => (typeof v === 'string' ? [v] : Array.isArray(v) ? v.flatMap(noms) : v && typeof v === 'object' ? Object.entries(v).flatMap(([c, x]) => [c, ...noms(x)]) : []);
  for (const champ of ['objectif', 'objectifVariante']) for (const n of noms(d[champ])) assert.ok(!interdits.has(n), `${champ} nomme ${n}`);
  assert.deepEqual(d.ambitions, [1, 5, 6, 7, 8]);
  assert.ok(d.ambitions.every(a => AMBITIONS_RESERVE.includes(a)) && !d.ambitions.includes(3) && !d.ambitions.includes(4));
  // refondu à la tâche S1-2a1 (docs/v2/s1/SPEC.md § 2.8, décision 158 c : Le dédale ouvre la Route, à la fin de la liste : une seule
  // clé de plus au registre des recalages, J3-84) ; forme d'avant : la même liste sans 'route'
  assert.deepEqual(d.notions, ['appel', 'cran', 'poussee', 'coupe', 'morsure', 'traiter', 'curiosite', 'retenue', 'citerne', 'troc', 'pacte', 'sphincter', 'relais', 'soin', 'deplacerCoeur', 'route', 'priorite']);
  // (et refondu au lot T3-1, décision 230 f : [D'abord], [Tenir], et la Curiosité du départ à 0 ; formes d'avant : sans 'priorite', sans 'tenir', et 1)
  // refondu à la tâche S1-2a2 (décision 158 b : Le dédale ouvre Relier, une aide) ; forme d'avant : la même liste sans 'relier'
  assert.deepEqual(d.aides, ['rendre', 'garde', 'exprimer', 'ambition', 'tribut', 'fusionner', 'relier', 'tenir']);
  assert.deepEqual(d.actes, ['devorer', 'epargner', 'troc', 'pacte', 'tribut', 'fusionner']);
  assert.deepEqual(d.lentilles, ['flux', 'solidite', 'besoins', 'traces', 'tracesComplete']);
  assert.deepEqual(d.marquesOffertes, [1, 2, 3, 4, 8, 9, 10, 11, 12, 13, 18]);
  assert.deepEqual([d.pioche, d.curiositeDepart, d.vigilanceDepart, d.longueurCible10, d.goutte], [true, 0, 0, 35, 40]);
  assert.deepEqual(d.zonesCachees, []);
  assert.equal(d.plafond, undefined, 'plafond du trésor : le défaut de l\'acte II, 120 S (§ 3.5)');
});

// Refondu au lot S1-1a du sprint S1 (docs/v2/s1/SPEC.md § 2.2) : la table ouvre `priorite` à Éveil ; elle n'a de sens que sous le
// service relatif, que Carmin et Le dédale reçoivent à la tâche T2 du sprint (leurs JSON sont inchangés en T1). Les notions
// cumulées de ces deux lieux se lisent donc sans elle jusque-là. Forme d'avant : `…flatMap(x => x.neuves)` tel quel.
const sansPriorite = l => l.filter(n => n !== 'priorite');
test('J3-60 (3), Le dédale : notions.json porte la ligne du Dédale (deplacerCoeur neuve, aucune aide neuve), la phrase de nécessité de la conception, ses critères (J3-73, J3-58) et sa règle (chemin dans dedale.json) ; la table reste valide', () => {
  const T = lireJSON('notions'), l = T.lieux.find(x => x.nom === 'dedale');
  assert.ok(l, 'la ligne du Dédale');
  assert.deepEqual([l.neuves, l.aides], [['deplacerCoeur'], []]);
  assert.equal(l.necessite.deplacerCoeur, 'La faim seule met 15 min ; couper refuse la cellule du cœur. Seul compte le cœur de départ : sa mort perd le lieu, même si un relais devient coeurs[0]. Un cœur provisoire ne compte jamais');
  assert.deepEqual(l.criteres.deplacerCoeur, ['J3-73', 'J3-58']);
  const d = lireJSON('dedale'), chemin = l.regles.deplacerCoeur;
  const v = chemin.split('.').reduce((o, k) => (o === undefined || o === null ? undefined : o[k]), d);
  assert.ok(Array.isArray(v) && v.length > 0, `la règle « ${chemin} » existe dans dedale.json`);
  assert.ok(l.neuves.every(n => d.notions.includes(n)), 'la notion neuve est ouverte au Dédale');
  // les lignes de l'acte II viennent après celles de l'acte I, dans l'ordre de LIEUX_ACTE_II
  const noms = T.lieux.map(x => x.nom), acteII = noms.filter(n => LIEUX_ACTE_II.includes(n));
  assert.deepEqual(acteII, LIEUX_ACTE_II.filter(n => acteII.includes(n)));
  assert.ok(noms.indexOf('dedale') > noms.indexOf('lampe'));
  // les notions cumulées de la table jusqu'au Dédale sont ouvertes au Dédale (égalité quand les lignes de Carmin à Trois
  // cœurs seront là, lots L3 à L6)
  const cumul = sansPriorite(T.lieux.slice(0, noms.indexOf('dedale') + 1).flatMap(x => x.neuves));
  for (const n of cumul) assert.ok(d.notions.includes(n), `${n} ouverte au Dédale`);
  if (['carmin', 'merdesel', 'fievre', 'troiscoeurs'].every(n => noms.includes(n))) assert.deepEqual(d.notions, cumul);
  assert.equal(verifierNotions(T), true);
});

// Lot R9 (cahier du J3, partie 2 § 2.8 ; J3-34) : `raids` sort des champs en attente ; chargerLieu pose lieu.raids, que lit
// le raid de Carmin (rivales/carmin.js). Avant R9, un lieu qui donnait `raids` ne se chargeait pas (« raids n'est pas joué
// avant la partie 2 (raid, rang 18) »).
test('lot R9, J3-34 : chargerLieu pose raids (desRonde) dans monde.etatJ2.lieu.raids ; sans le champ, rien', () => {
  const m = chargerLieu(lieuActe2({ raids: { desRonde: 3 } }), { graine: 1 });
  assert.deepEqual(m.etatJ2.lieu.raids, { desRonde: 3 });
  const m0 = chargerLieu(lieuActe2(), { graine: 1 });
  assert.equal(m0.etatJ2.lieu.raids, undefined);
  // (l'étendue reste en attente : son lot n'est pas venu)
  assert.throws(() => chargerLieu(lieuActe2({ etendue: { souches: [2, 3], facteur10: 20 } }), { graine: 1 }), /étendue/);
});

// Décision 130 (d) du J3 (décision 16 ; partie 2 § 2.5) : sans cran du lieu (rivales[].retenue absent), le Lichen
// récolte (cran 1, Récolter) sur toute colonie ; Carmin garde le cran de départ (2, Piller) ; un cran donné par le lieu
// vaut pour toute rivale, Lichen compris.
test('décision 130 (d) : le Lichen à Récolter par défaut ; Carmin à Piller ; le cran du lieu prime', () => {
  const lichen = (o = {}) => ({ souche: 4, numero: 2, depart: { x: 86, y: 52 }, goutte: 40, gisementSous: 6, jetons: 3, humeur: 0, genome: 'sauvage',
    notions: ['appel', 'cran', 'poussee', 'coupe', 'morsure', 'rendre', 'traiter', 'retenue'], ...o });
  const m = chargerLieu(lieuActe2({ rivales: [lichen()] }), { graine: 1 }), L = m.organismes[2];
  assert.equal(L.etatJ2.souche, 4);
  assert.ok(L.retenue.every(c => c === 1), `Lichen sans cran du lieu : Récolter partout (${Array.from(L.retenue)})`);
  assert.equal(L.etatJ2.retenueLieu, false, 'le cran par défaut n\'est pas un cran du lieu');
  const m2 = chargerLieu(lieuActe2({ rivales: [lichen({ retenue: 2 })] }), { graine: 1 });
  assert.ok(m2.organismes[2].retenue.every(c => c === 2), 'Lichen au cran du lieu (2)');
  const carmin = lieuActe2(); delete carmin.rivales[0].retenue;
  const m3 = chargerLieu(carmin, { graine: 1 });
  assert.ok(m3.organismes[2].retenue.every(c => c === 2), 'Carmin sans cran du lieu : Piller (cran de départ)');
});

// ------------------------------------------------------------------------------------------------- Carmin (lot L3)
// J3-60, ligne de Carmin (lot L3, tâche 1 « relevé et données » ; partie 4 § 3.1 « Lieu 5, Carmin » ; § 5 ; § 2.2) : les
// points (1), (3), (4), (6), (7) et (8) sur src/logique/lieux/carmin.json, écrit tel que le § 3.1 le donne, l'observateur
// remplacé par le laborantin commun du § 2.2 (sans « abri », Choix du lot L1). Repères du § 3.1 : distances au départ
// (table « Repère, Centre, Distance au départ »), quantités (× 13 cellules), colonies de K 120 et N 120.
// Mutations qui doivent faire échouer ces essais : un gisement déplacé ou mal dosé, une colonie sans capacité ou à N ≠ 120,
// la rivale à un autre cran de Retenue ou sans raids, un rang autre que 4, une ambition hors de la liste, une phrase de
// nécessité qui n'est pas celle de la conception (l. 802 et 803), une notion de la table absente du lieu, le laborantin
// au plafond 2 (le levier 2 appliqué sans essai).
// Décision 145 (b) du J3 (lot L3, tâche 5) : les jetons de Carmin passent de 3 à 4 (registre J3-84, docs/v2/j3/recalages.md) ;
// le raid en demande toujours 3 (`raid.jetons`), `raids.desRonde` reste 3. Forme d'avant de l'essai : « Carmin (souche 3)
// à Récolter, 3 jetons », `jetons: 3` dans la rivale du lieu et `[3, 40, 3]` au chargement.
// Décisions 256, 263 et 264 (lot T3-6) : « La moisson » se gagne en 9:00 et sa rivale vient ; lignes au registre J3-84. Formes d'avant : fin 7 210 ; le joueur à 3 jetons, Carmin à 4 sans Curiosité à elle ; [100, 60].
test('J3-60 (1) et (8), Carmin : carmin.json se charge aux graines 1 et 2 (même empreinte à la même graine), goutte de 40, 4 jetons (décision 256), trésor 0 ; rang 4 de LIEUX_ACTE_II, maille 114 × 114 de boîte ronde (57, 57, 55) ; Carmin (souche 3) à Récolter, 3 jetons (décision 256 ; 4 depuis la 145 b), raids dès la ronde 3 ; le laborantin commun', () => {
  const d = lireJSON('carmin');
  assert.equal(verifierLieu(d), true);
  assert.equal(d.rang, 4 + LIEUX_ACTE_II.indexOf('carmin'));
  assert.equal(d.rang, 4);
  assert.deepEqual([d.nom, d.acte, d.nutriments, d.largeur, d.hauteur, d.refLieu, d.fin], ['carmin', 2, 2, 114, 114, 300, 5410]);
  assert.deepEqual(d.murs, { boiteRonde: { cx: 57, cy: 57, rayon: 55 } });
  assert.deepEqual([d.depart, d.goutte], [{ x: 22, y: 57 }, 40]);
  assert.deepEqual(d.raids, { desRonde: 3 });
  assert.deepEqual(d.rivales, [{ souche: 3, numero: 2, depart: { x: 92, y: 57 }, goutte: 40, gisementSous: 4, jetons: 3, humeur: 0, genome: 'sauvage', retenue: 1, curiositeDepart: 1,
    notions: ['appel', 'cran', 'poussee', 'coupe', 'morsure', 'rendre', 'traiter', 'retenue'] }]);
  assert.deepEqual([d.jetonsJoueur, d.coeurFixe, d.coeurCourt, d.coupeAnnoncee, d.appelDeCoupe, d.prixCoupe], [4, 1, 1, 1, 1, 0]);
  assert.deepEqual(d.observateur, LABORANTIN, 'le laborantin commun du § 2.2 (sans « abri », Choix du lot L1)');
  const e = [];
  for (const graine of [1, 2]) {
    const a = chargerLieu(lireJSON('carmin'), { graine }), b = chargerLieu(lireJSON('carmin'), { graine });
    assert.equal(empreinteMonde(a), empreinteMonde(b), `graine ${graine} : deux chargements, même empreinte`);
    e.push(empreinteMonde(a));
    const j = a.organismes[1];
    assert.equal(j.n, 40, 'goutte de 40');
    assert.equal(j.etat.jetons.length, 4);
    for (const H of j.etat.coeurs) assert.deepEqual([...H.tresor], [0, 0], 'trésor 0 en S et en P (décision 5)');
    assert.equal(a.organismes.length, 3, 'le joueur et Carmin');
    const c = a.organismes[2];
    assert.deepEqual([c.etatJ2.souche, c.n, c.etat.jetons.length], [3, 40, 3]);
    assert.ok(c.retenue.every(x => x === 1), `Carmin au cran du lieu, Récolter (${Array.from(c.retenue)})`);
    assert.deepEqual(a.etatJ2.lieu.raids, { desRonde: 3 });
    assert.deepEqual([a.etat.lieu.objectif.type, a.etat.lieu.objectif.quantite, a.etat.lieu.objectif.colonies], ['stock', 75, 60]);   // (décision 267 b ; forme d'avant : 90)
  }
  assert.notEqual(e[0], e[1]);
});

// (décisions 256 et 263, lot T3-6 : les trois flocons du joueur à 1 105 S, et celui d'en haut du côté de Carmin en (76, 35). Formes d'avant : 299, 715 et 715 S ; (80, 30), à 64 du départ)
test('J3-60 (6), Carmin : chaque gisement est dans la boîte, son disque de rayon 2 est libre de mur (13 cellules) ; quantités de la décision 256 (1 105, 1 404, 988 et 715 S), richesses, distances au départ ; C1 et C2 des colonies de K 120, N 120 au chargement', async () => {
  const { estColonie, populationColonie } = await import('../src/logique/retenue.js');
  const d = lireJSON('carmin'), m = chargerLieu(d, { graine: 1 }), L = m.L;
  const quantite = { 0: 1105, 1: 1105, 2: 1105, 3: 1404, 4: 988, 5: 715, 6: 715 }, richesse = { 3: 20 };
  const place = { 0: [22, 57], 1: [34, 30], 2: [34, 84], 3: [57, 57], 4: [92, 57], 5: [76, 35], 6: [80, 84], 7: [20, 32], 8: [46, 92] };
  const distance = { 0: 0, 1: 29.5, 2: 29.5, 3: 35, 4: 70, 5: 58.3, 6: 64, 7: 25.1, 8: 42.4 };
  assert.deepEqual(d.gisements.map(g => g.numero), [0, 1, 2, 3, 4, 5, 6, 7, 8]);
  for (const g of d.gisements) {
    assert.deepEqual([g.x, g.y], place[g.numero], `gisement ${g.numero} : centre du § 3.1`);
    assert.equal(+Math.hypot(g.x - d.depart.x, g.y - d.depart.y).toFixed(1), distance[g.numero], `gisement ${g.numero} : distance au départ`);
    let cellules = 0;
    for (let y = g.y - g.rayon; y <= g.y + g.rayon; y++) for (let x = g.x - g.rayon; x <= g.x + g.rayon; x++) {
      if ((x - g.x) ** 2 + (y - g.y) ** 2 > g.rayon * g.rayon) continue;
      assert.ok((x - 57) ** 2 + (y - 57) ** 2 < 55 * 55, `gisement ${g.numero} : (${x}, ${y}) dans la boîte`);
      assert.equal(m.mur[y * L + x], 0, `gisement ${g.numero} : (${x}, ${y}) libre de mur`);
      cellules++;
    }
    assert.equal(cellules, 13);
    assert.equal(g.richesse10, richesse[g.numero] ?? 15);
    assert.equal(g.odorat, 6);
    if (g.numero <= 6) { assert.equal(cellules * g.parCellule, quantite[g.numero], `gisement ${g.numero} : quantité`); assert.equal(g.colonie, undefined); }
    else {
      assert.deepEqual(g.colonie, { capacite: 120, taux1000: 150 }, `colonie ${g.numero}`);
      assert.equal(g.parCellule, undefined, 'une colonie n\'a pas de parCellule (N vient de sa capacité)');
      assert.ok(estColonie(m, g.numero + 1), `gisement ${g.numero} : une colonie (numéro du monde ${g.numero + 1})`);
      assert.ok(Math.abs(populationColonie(m, g.numero + 1) - 120) < 1e-9, `colonie ${g.numero} : N 120 au chargement`);
    }
  }
  assert.equal(+Math.hypot(46 - 92, 92 - 57).toFixed(1), 57.8, 'C2 à 57,8 de R');
});

test('J3-60 (4) et (7), Carmin : aucune métrique ne nomme une notion ; ambitions [1, 3, 4, 5, 6, 7] dans la réserve (Affamer et Bon voisin permis : Carmin est là) ; objectif et variante, notions, aides, actes, lentilles et marques du § 3.1', () => {
  const d = lireJSON('carmin');
  const interdits = new Set([...d.notions, ...d.aides]);
  const noms = v => (typeof v === 'string' ? [v] : Array.isArray(v) ? v.flatMap(noms) : v && typeof v === 'object' ? Object.entries(v).flatMap(([c, x]) => [c, ...noms(x)]) : []);
  for (const champ of ['objectif', 'objectifVariante']) for (const n of noms(d[champ])) assert.ok(!interdits.has(n), `${champ} nomme ${n}`);
  // (décisions 256 et 263, lot T3-6. Formes d'avant : 100 P au tic 7 200 ; aides sans tenir, relier ni deplacerCoeur, et aucun ordre ; curiositeDepart 1)
  // (décision 267 b : 75 P, dès 1:00. Forme d'avant : { type: 'stock', k: 1, quantite: 90, colonies: 60, a: 5400 })
  assert.deepEqual(d.objectif, { type: 'stock', k: 1, quantite: 75, colonies: 60, ouvre: 4800, a: 5400 });
  assert.deepEqual(d.objectifVariante, { type: 'stock', k: 1, quantite: 90, colonies: 60, a: 5400 });
  assert.deepEqual(d.ambitions, [1, 3, 4, 5, 6, 7]);
  assert.ok(d.ambitions.length >= 3 && d.ambitions.every(a => AMBITIONS_RESERVE.includes(a)));
  assert.ok(d.rivales.length > 0, 'Affamer (3) et Bon voisin (4) supposent une rivale');
  assert.deepEqual(d.notions, ['appel', 'cran', 'poussee', 'coupe', 'morsure', 'traiter', 'curiosite', 'retenue', 'citerne']);
  assert.deepEqual(d.aides, ['rendre', 'garde', 'exprimer', 'ambition', 'tenir', 'relier', 'deplacerCoeur']);
  assert.deepEqual(d.ordres, ['prendre', 'explorer', 'tenir', 'relier']);
  assert.deepEqual(d.actes, ['devorer', 'epargner']);
  assert.deepEqual(d.lentilles, ['flux', 'solidite', 'besoins']);
  assert.ok(d.lentilles.every(l => LENTILLES.includes(l)));
  assert.deepEqual(d.marquesOffertes, [1, 2, 3, 4, 5, 6, 8, 9, 10, 11, 12, 13, 17, 18, 21]);
  assert.deepEqual([d.pioche, d.curiositeDepart, d.vigilanceDepart, d.longueurCible10, d.goutte], [true, 0, 0, 35, 40]);
  assert.deepEqual(d.zonesCachees, []);
  assert.equal(d.plafond, undefined, 'plafond du trésor : le défaut de l\'acte II');
  assert.equal(d.departSimule, undefined, 'aucun départ pré-simulé (§ 3.1, « Notion servie avant 2:00 »)');
});

test('J3-60 (3), Carmin : notions.json porte la ligne de Carmin (retenue et citerne neuves, aides exprimer et ambition), les phrases de nécessité de la conception (l. 802 et 803), leurs critères (J3-71, J3-58) et leurs règles (chemins dans carmin.json), après La lampe et avant Le dédale ; la table reste valide', () => {
  const T = lireJSON('notions'), l = T.lieux.find(x => x.nom === 'carmin');
  assert.ok(l, 'la ligne de Carmin');
  assert.deepEqual([l.neuves, l.aides], [['retenue', 'citerne'], ['exprimer', 'ambition']]);
  assert.equal(l.necessite.retenue, 'Piller, cran de départ : un Delta de 6 cellules tue une colonie en moins de 3 min');
  assert.equal(l.necessite.citerne, 'Hors Citerne, le P perd 10 % par pouls, et 5 % dans une Citerne. En Récolter, les 2 colonies rendent 8 P par pouls : sans Citerne, le stock tend vers 80 P, sous les 90 P de la métrique');   // (décision 263 ; avant, « sous les 100 P »)
  assert.deepEqual([l.criteres.retenue, l.criteres.citerne], [['J3-71', 'J3-58'], ['J3-71', 'J3-58']]);
  const d = lireJSON('carmin');
  for (const n of l.neuves) {
    const v = l.regles[n].split('.').reduce((o, k) => (o === undefined || o === null ? undefined : o[k]), d);
    assert.ok(v !== undefined && v !== null, `la règle « ${l.regles[n]} » de ${n} existe dans carmin.json`);
  }
  assert.ok(l.neuves.every(n => d.notions.includes(n)), 'les notions neuves sont ouvertes à Carmin');
  const noms = T.lieux.map(x => x.nom);
  assert.ok(noms.indexOf('carmin') > noms.indexOf('lampe') && noms.indexOf('carmin') < noms.indexOf('dedale'), 'après La lampe, avant Le dédale (ordre de LIEUX_ACTE_II)');
  // les notions cumulées de la table jusqu'à Carmin sont exactement celles de Carmin (premier lieu de l'acte II)
  // refondu à la tâche S1-2a1 (décision 158 c : la Route s'ouvre au Détour ; Carmin reçoit ses données S1 à T3, comme « priorite ») ;
  // forme d'avant : « const cumul = sansPriorite(T.lieux.slice(0, noms.indexOf('carmin') + 1).flatMap(x => x.neuves)); »
  const cumul = sansPriorite(T.lieux.slice(0, noms.indexOf('carmin') + 1).flatMap(x => x.neuves)).filter(n => n !== 'route');
  assert.deepEqual([...d.notions].sort(), [...cumul].sort());
  assert.equal(verifierNotions(T), true);
});

// Décision 145 (b) du J3 (lot L3, tâche 5) : Carmin a 4 jetons, plus que les 3 de l'acte II ; une rivale de l'acte II a
// donc au moins les jetons de l'acte et au plus JETONS_MAX (6, les lignes de jetons de l'état). Avant, le chargeur exigeait
// exactement les jetons de l'acte (« lieu : 4 jetons de rivale (3 à l'acte 2) »).
test('décision 145 (b) : une rivale de l\'acte II a de 3 à 6 jetons ; 2 ou 7 sont refusés, en français ; 4 se charge (4 jetons posés)', () => {
  for (const n of [3, 4, 6]) {
    const d = lireJSON('carmin'); d.rivales[0].jetons = n;
    assert.equal(verifierLieu(d), true, `${n} jetons`);
    assert.equal(chargerLieu(d, { graine: 1 }).organismes[2].etat.jetons.length, n);
  }
  for (const n of [2, 7]) {
    const d = lireJSON('carmin'); d.rivales[0].jetons = n;
    assert.throws(() => verifierLieu(d), /lieu : .*jetons de rivale/, `${n} jetons`);
    assert.throws(() => chargerLieu(d, { graine: 1 }), /lieu : .*jetons de rivale/, `${n} jetons (au chargement)`);
  }
  // (un nombre non entier est refusé avant, par la règle des données entières du lieu)
  const d = lireJSON('carmin'); d.rivales[0].jetons = 3.5;
  assert.throws(() => verifierLieu(d), /lieu : .*entier/, '3,5 jetons');
});
