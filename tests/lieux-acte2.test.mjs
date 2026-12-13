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
import { chargerLieu, verifierLieu, AMBITIONS_RESERVE, LENTILLES } from '../src/logique/lieux/charger.js';
import { empreinteMonde } from '../src/logique/monde.js';
import { LIEUX_ACTE_II } from '../src/jeu/campagne.js';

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
  const d = lireJSON('eveil');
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
