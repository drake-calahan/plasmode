// J3-100, l'outil `npm run verifier-ecran` (tools/verifier-ecran.mjs ; cahier du jalon 3, partie 5 § 10.D ; décision 92 h,
// lot I2b ; corrections après la contre-épreuve docs/v2/j3/contre-i2b.md). Ces essais prennent l'outil lui-même, et non
// la seule partie qu'il joue (tests/automate-ecran-acte2.test.mjs prend la chaîne) :
// - D1 : pour chaque lieu de l'acte II livré, la politique écran du lieu joue la partie de la graine 1 et les seuils du
//   § 10.D s'y appliquent ; un lieu livré sans politique est un manquement ; le couloir des aides ne se joue qu'à la place
//   d'aucun lieu livré. `verifierLieux` reçoit les lieux, ce qui dit qu'un lieu est livré, le chargeur et les politiques :
//   les essais y posent un « dédale » livré, fait du couloir, sans toucher aux données des lieux.
// - m2 : les refus « notion fermée » lus dans les événements de chaque trame sont comptés à part (compterRefus), car un
//   seuil du § 10.D en dépend (« aucun refus notion fermée ») ;
// - m3 : les commandes de l'acte II que le § 10.D veut voir paraître, avec la notion qui les ouvre : celles du § 5.3
//   (retenue, citerne, sphincter, deplacerCoeur, accepter → troc, ambition) et, pour Troc, Pacte, Tribut et Fusionner,
//   les noms des données des lieux (partie 4 § 3.2 et § 3.4 : notions `troc` et `pacte`, aides `tribut` et
//   `fusionner`). Troc, Tribut, Pacte et Fusionner se soumettent en `traiter { acte }` (partie 2), Passer en
//   `pioche { passer: true }` (partie 3) : une commande se compte par son libellé (libelleCommande), non par son type.
//   Passer n'a pas de notion au cahier (la pioche n'en est pas une) : elle est dite « notion non décidée » et non
//   comptée, au directeur ;
// - m6 : l'outil ne dépend pas des aides des essais : le couloir et sa politique écran sont des données de l'outil
//   (tools/couloir-ecran.mjs), que tests/aides/couloir-sortie.mjs et tests/aides/politique-couloir.mjs réexportent.
// Mutations qui doivent faire échouer ces essais : un lieu livré avec sa politique non joué (la boucle d'avant, contre-
// épreuve D1) ; le couloir joué alors qu'un lieu est livré ; les seuils non appliqués à un lieu ; le refus « notion
// fermée » compté parmi les autres (contre-épreuve N5) ; Passer rangé sous la notion du Troc ; un Troc compté par le type
// `traiter`.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { verifierLieux, compterRefus, COMMANDES_ACTE2, libelleCommande, commandesAbsentes, partieEcranActe2, verifierFenetre } from '../tools/verifier-ecran.mjs';
import { instantsFenetre } from '../tools/banc/fenetre-s1.mjs';
import { creerLecteur } from '../src/interface/lecteur-trame.js';
import { fabriquerTrame } from './aides/fabrique-trame.mjs';
import { lieuCouloir } from './aides/couloir-sortie.mjs';
import { creerPolitiqueCouloir } from './aides/politique-couloir.mjs';

const SUBSTITUT = Object.freeze({ nom: 'couloir', source: () => lieuCouloir(), politique: () => creerPolitiqueCouloir() });
// une politique qui ne décide rien : la partie ne peut pas se gagner
const inerte = () => (o, sortie) => { sortie.length = 0; return 0; };

test('J3-100 (D1) : un lieu livré avec sa politique écran est joué, graine 1, et une partie perdue est un manquement ; le couloir n\'est pas joué', () => {
  const charges = [], creees = [];
  const r = verifierLieux({
    lieux: ['carmin', 'dedale'], livre: nom => nom === 'dedale', charger: nom => { charges.push(nom); return lieuCouloir(); },
    politiques: { dedale: o => { creees.push(o); return inerte(); } }, duree: 200, substitut: SUBSTITUT,
  });
  assert.deepEqual(charges, ['dedale'], 'le chargeur lit le lieu livré, lui seul');
  assert.equal(creees.length, 1, 'la politique du lieu est créée une fois');
  assert.equal(creees[0].graine, 1, 'graine 1');
  assert.deepEqual(r.parties.map(p => p.nom), ['dedale'], 'le dédale est joué, le couloir ne l\'est pas');
  assert.equal(r.parties[0].graine, 1);
  assert.equal(r.parties[0].gagne, false);
  assert.ok(r.manquements.some(m => m.startsWith('dedale : partie non gagnée')), `manquements : ${r.manquements.join(' ; ')}`);
  assert.ok(!r.manquements.some(m => m.startsWith('couloir')), 'aucun manquement du couloir');
  assert.ok(r.lignes.some(l => l.lieu === 'carmin' && l.livre === false), 'carmin : pas encore livré');
  assert.ok(r.lignes.some(l => l.lieu === 'dedale' && l.livre === true && l.politique === true && Array.isArray(l.manquements)), 'la ligne du dédale joué');
});

test('J3-100 (D1) : un lieu livré gagné par sa politique tient les seuils ; un lieu livré sans politique est un manquement, sans partie', () => {
  const gagne = verifierLieux({ lieux: ['dedale'], livre: () => true, charger: () => lieuCouloir(), politiques: { dedale: () => creerPolitiqueCouloir() }, substitut: SUBSTITUT });
  assert.deepEqual(gagne.parties.map(p => [p.nom, p.gagne]), [['dedale', true]]);
  assert.deepEqual(gagne.manquements, [], `manquements : ${gagne.manquements.join(' ; ')}`);
  const sans = verifierLieux({ lieux: ['dedale'], livre: () => true, charger: () => { throw new Error('pas de partie sans politique'); }, politiques: {}, substitut: SUBSTITUT });
  assert.deepEqual(sans.parties, [], 'aucune partie : ni le dédale, ni le couloir (un lieu est livré)');
  assert.deepEqual(sans.manquements, ['dedale : politique écran absente (lot L2, tâche 4)']);
});

test('J3-100 (D1) : sans lieu livré, le couloir des aides se joue à leur place, et lui seul', () => {
  const r = verifierLieux({ lieux: ['carmin', 'dedale'], livre: () => false, charger: () => { throw new Error('aucun lieu livré'); }, politiques: { dedale: inerte }, duree: 200, substitut: SUBSTITUT });
  assert.deepEqual(r.parties.map(p => [p.nom, p.substitut]), [['couloir', true]]);
  assert.deepEqual(r.lignes.filter(l => l.livre === false).map(l => l.lieu), ['carmin', 'dedale']);
});

// Refondu au lot L2, tâche 4 (Le dédale livré, sa politique écran écrite : J3-100 joue chaque lieu livré). Forme d'avant
// (aucun lieu livré) : le nom « … joue le couloir faute de lieu livré, et rend 1 quand un seuil manque », et
//     for (const nom of ['carmin', 'merdesel', 'fievre', 'troiscoeurs', 'dedale', 'etau']) assert.match(r.stdout, new RegExp(`^${nom} : pas encore livré`, 'm'));
//     assert.match(r.stdout, /^couloir \(aucun lieu de l'acte II livré/m);
//     assert.match(r.stdout, /manquements : couloir : partie non gagnée/);
// Sur 200 tics, la partie du Dédale ne se gagne pas : le code 1 vient de ce seuil.
test('J3-100 (D1) : `npm run verifier-ecran` (principal) dit chaque lieu, joue Le dédale livré par sa politique écran (le couloir n\'est plus joué), et rend 1 quand un seuil manque', () => {
  const outil = fileURLToPath(new URL('../tools/verifier-ecran.mjs', import.meta.url));
  const r = spawnSync(process.execPath, [outil, '--duree', '200'], { encoding: 'utf8' });
  assert.equal(r.status, 1, `code ${r.status} ; ${r.stdout}${r.stderr}`);
  for (const nom of ['carmin', 'merdesel', 'fievre', 'troiscoeurs', 'etau']) assert.match(r.stdout, new RegExp(`^${nom} : pas encore livré`, 'm'));
  assert.match(r.stdout, /^dedale \(graine 1, politique écran du lieu\) : /m);
  assert.doesNotMatch(r.stdout, /^couloir/m);
  assert.match(r.stdout, /manquements : dedale : partie non gagnée/);
});

test('J3-100 (m2) : compterRefus compte les refus « notion fermée » des événements d\'une trame, à part des autres refus', () => {
  const vue = creerLecteur().lire(fabriquerTrame({ W: 8, H: 8, evenements: [
    { type: 'refus', a1: 6, a2: 1 }, { type: 'refus', a1: 1, a2: 2 }, { type: 'coupe', a1: 1, a2: 1 }, { type: 'refus', a1: 14, a2: 1 },
  ] }));
  const refus = { notion: 0, autres: 0 };
  compterRefus(vue, refus);
  assert.deepEqual(refus, { notion: 2, autres: 1 }, 'deux refus « notion fermée » (deplacerCoeur, retenue), un « aucun jeton » ; la coupe ne compte pas');
  compterRefus(vue, refus);
  assert.deepEqual(refus, { notion: 4, autres: 2 }, 'les comptes s\'ajoutent d\'une trame à l\'autre');
});

test('J3-100 (m3) : les commandes de l\'acte II du § 10.D, leur notion, et leur libellé lu sur la commande soumise', () => {
  assert.deepEqual({ ...COMMANDES_ACTE2 }, { retenue: 'retenue', vouer: 'citerne', fermer: 'sphincter', ouvrir: 'sphincter', deplacerCoeur: 'deplacerCoeur',
    troc: 'troc', accepter: 'troc', tribut: 'tribut', pacte: 'pacte', fusionner: 'fusionner', ambition: 'ambition', passer: null });
  assert.ok(Object.isFrozen(COMMANDES_ACTE2));
  const cas = [
    [{ type: 'traiter', cible: 2, acte: 'troc', k1: 0, x: 20, k2: 1, y: 3 }, 'troc'], [{ type: 'traiter', cible: 2, acte: 'tribut', x: 40 }, 'tribut'],
    [{ type: 'traiter', cible: 2, acte: 'pacte' }, 'pacte'], [{ type: 'traiter', cible: 2, acte: 'fusionner' }, 'fusionner'],
    [{ type: 'traiter', cible: 2, acte: 'devorer' }, null], [{ type: 'pioche', passer: true }, 'passer'], [{ type: 'pioche', carte: 1 }, null],
    [{ type: 'accepter', rivale: 2 }, 'accepter'], [{ type: 'retenue', gisement: 0, cran: 1 }, 'retenue'], [{ type: 'vouer', site: 0, carte: 1 }, 'vouer'],
    [{ type: 'fermer', site: 0 }, 'fermer'], [{ type: 'ouvrir', site: 0 }, 'ouvrir'], [{ type: 'deplacerCoeur', coeur: 0, x: 1, y: 1 }, 'deplacerCoeur'],
    [{ type: 'ambition', indice: 0 }, 'ambition'], [{ type: 'appeler', x: 1, y: 1 }, null],
  ];
  for (const [c, attendu] of cas) assert.equal(libelleCommande(c), attendu, JSON.stringify(c));
  // un Troc et un Pacte soumis (type traiter) paraissent ; Accepter, ouvert par la notion troc, manque ; Passer, sans notion
  // décidée, n'est jamais compté absent
  assert.deepEqual(commandesAbsentes([{ notions: ['troc', 'pacte'], soumises: { traiter: 2 }, commandes: { troc: 1, pacte: 1 } }]), ['accepter']);
  assert.deepEqual(commandesAbsentes([{ notions: ['appel', 'troc'], soumises: { pioche: 1, traiter: 1, accepter: 1 }, commandes: { troc: 1, accepter: 1 } }]), []);
  const vide = verifierLieux({ lieux: [], substitut: null });
  assert.deepEqual(vide.nonDecidees, ['passer'], 'Passer : notion non décidée, dite à part');
  assert.ok(!vide.sansNotion.includes('passer'));
  // la partie compte ses commandes par libellé
  const r = partieEcranActe2({ source: lieuCouloir(), graine: 1, decider: creerPolitiqueCouloir(), duree: 400 });
  assert.deepEqual(r.commandes, r.soumises.deplacerCoeur ? { deplacerCoeur: r.soumises.deplacerCoeur } : {}, `soumises ${JSON.stringify(r.soumises)}`);
});

test('J3-100 (m6) : l\'outil ne dépend pas des aides des essais — le couloir et sa politique sont des données de l\'outil, que les aides réexportent', async () => {
  const imports = f => [...readFileSync(new URL(f, import.meta.url), 'utf8').matchAll(/^import .* from '([^']+)';/gm)].map(m => m[1]);
  for (const f of ['../tools/verifier-ecran.mjs', '../tools/couloir-ecran.mjs']) {
    assert.deepEqual(imports(f).filter(c => c.includes('tests/')), [], `${f} : aucun import de tests/`);
  }
  const outil = await import('../tools/couloir-ecran.mjs');
  assert.equal(lieuCouloir, outil.lieuCouloir, 'tests/aides/couloir-sortie.mjs réexporte le couloir de l\'outil');
  assert.equal(creerPolitiqueCouloir, outil.creerPolitiqueCouloir, 'tests/aides/politique-couloir.mjs réexporte sa politique');
});

// Décision 118 (a) (lot L2-5 ; D1 de lot-l2-4.md) : dans un lieu, une commande ne compte que si sa notion est ouverte ET
// si le Scripté du lieu la porte (une étape ou une option qui l'émet) ; la couverture de toutes les commandes de l'acte II
// se juge sur les six lieux, en Z1. Le Scripté du Dédale dit les types qu'il émet (COMMANDES_DEDALE, relus ici dans sa
// source) ; politiques-ecran.js les range par lieu (COMMANDES_SCRIPTE_ACTE2) ; verifier-ecran les lit en libellés
// (libellesPortes) et pose sur chaque partie d'un lieu `portees`. Une partie sans `portees` (le couloir des aides, les
// essais m3 plus haut) garde la règle d'avant : toute notion ouverte compte. Forme d'avant (lot I2b) : au Dédale, vouer,
// fermer, ouvrir, Troc, Accepter, Tribut, Pacte, Fusionner, ambition et retenue, ouverts et jamais soumis, faisaient
// rendre 1 à `npm run verifier-ecran` (lot-l2-4.md, D1).
// Mutations qui doivent faire échouer ces essais : `portees` ignorée (la règle d'avant partout) ; la règle de Z1 appliquée
// avant Z1 ; un type émis par le Scripté absent de COMMANDES_DEDALE.
const DEDALE_OUVERTES = Object.freeze({ notions: ['appel', 'retenue', 'citerne', 'troc', 'pacte', 'sphincter', 'relais', 'soin', 'deplacerCoeur', 'ambition', 'tribut', 'fusionner'], portees: ['deplacerCoeur'] });
const NON_PORTEES_DEDALE = ['retenue', 'vouer', 'fermer', 'ouvrir', 'troc', 'accepter', 'tribut', 'pacte', 'fusionner', 'ambition'];
test('J3-100 (118 a) : dans un lieu, une commande compte si sa notion est ouverte et si le Scripté du lieu la porte ; en Z1, la couverture des six lieux', async () => {
  const { COMMANDES_DEDALE } = await import('../src/interface/automates/politique-dedale.js');
  const { COMMANDES_SCRIPTE_ACTE2 } = await import('../src/interface/automates/politiques-ecran.js');
  const V = await import('../tools/verifier-ecran.mjs');
  // les types émis par le Scripté du Dédale, relus dans sa source : chaque littéral de commande `{ type: '…'` (la coupe
  // d'autoCoupe est construite à part puis poussée ; forme d'avant, au commit des essais : `sortie.push({ type: '…'`
  // seulement, qui ne voyait pas la coupe)
  const source = readFileSync(new URL('../src/interface/automates/politique-dedale.js', import.meta.url), 'utf8');
  const emis = [...new Set([...source.matchAll(/\{ type: '(\w+)'/g)].map(m => m[1]))].sort();
  assert.ok(emis.includes('couper'), 'la coupe d\'autoCoupe');
  assert.ok(emis.includes('deplacerCoeur') && emis.includes('appeler'), emis.join(', '));
  assert.deepEqual([...COMMANDES_DEDALE].sort(), emis, 'COMMANDES_DEDALE : les types que le Scripté émet, sous toutes ses options');
  assert.deepEqual(COMMANDES_SCRIPTE_ACTE2.dedale, COMMANDES_DEDALE);
  assert.deepEqual(V.libellesPortes(COMMANDES_DEDALE), ['deplacerCoeur'], 'de COMMANDES_ACTE2, le Scripté du Dédale ne porte que Déplacer le cœur');
  assert.deepEqual(V.libellesPortes(['traiter', 'pioche', 'vouer', 'fermer']), ['vouer', 'fermer']);
  // au Dédale : seule Déplacer le cœur compte ; soumise, rien ne manque ; jamais soumise, elle manque
  assert.deepEqual(commandesAbsentes([{ ...DEDALE_OUVERTES, commandes: { deplacerCoeur: 3 } }]), []);
  assert.deepEqual(commandesAbsentes([{ ...DEDALE_OUVERTES, commandes: {} }]), ['deplacerCoeur']);
  // en Z1 (les six lieux joués), toute commande ouverte quelque part doit paraître
  assert.deepEqual(commandesAbsentes([{ ...DEDALE_OUVERTES, commandes: { deplacerCoeur: 3 } }], { z1: true }), NON_PORTEES_DEDALE);
  // une partie sans `portees` : la règle d'avant
  assert.deepEqual(commandesAbsentes([{ notions: ['citerne', 'deplacerCoeur'], commandes: { deplacerCoeur: 1 } }]), ['vouer']);
  // une commande portée par le Scripté d'un lieu et soumise dans un autre paraît
  assert.deepEqual(commandesAbsentes([{ notions: ['troc'], portees: ['troc'], commandes: {} }, { notions: ['troc'], portees: [], commandes: { troc: 1 } }]), []);
  // verifierLieux : la partie du Dédale (5 tics) porte `portees` ; les commandes ouvertes non portées sont dites, jugées en Z1
  const r = verifierLieux({ lieux: ['dedale'], livre: () => true, duree: 5, substitut: SUBSTITUT });
  assert.deepEqual(r.parties.map(p => p.portees), [['deplacerCoeur']]);
  assert.ok(r.manquements.includes('commande deplacerCoeur ouverte et jamais soumise'), r.manquements.join(' ; '));
  assert.deepEqual(r.manquements.filter(m => /^commande /.test(m)), ['commande deplacerCoeur ouverte et jamais soumise']);
  assert.deepEqual(r.nonPortees, NON_PORTEES_DEDALE);
  assert.equal(r.z1, false, 'un lieu joué sur six : pas encore Z1');
});

test('J3-100 (118 a) : les six lieux de l\'acte II joués (Z1) — une commande ouverte et jamais soumise sur les six est un manquement, portée ou non', async () => {
  const { LIEUX_ACTE_II } = await import('../src/jeu/campagne.js');
  const politiques = Object.fromEntries(LIEUX_ACTE_II.map(n => [n, () => inerte()]));
  const r = verifierLieux({ lieux: LIEUX_ACTE_II, livre: () => true, charger: () => lieuCouloir(), politiques, portees: {}, duree: 5, substitut: SUBSTITUT });
  assert.equal(r.parties.length, 6);
  assert.equal(r.z1, true);
  const ouvertes = Object.entries(COMMANDES_ACTE2).filter(([, n]) => n !== null && r.parties.some(p => p.notions.includes(n))).map(([l]) => l);
  assert.ok(ouvertes.length >= 1, 'le couloir ouvre au moins une notion de l\'acte II');
  assert.deepEqual(r.manquements.filter(m => /^commande /.test(m)), ouvertes.map(l => `commande ${l} jamais soumise sur les six lieux (Z1)`));
});

test('J3-100 (118 a) : `npm run verifier-ecran` rend 0 au Dédale (graine 1, durée du lieu + 60 tics)', () => {
  const outil = fileURLToPath(new URL('../tools/verifier-ecran.mjs', import.meta.url));
  const r = spawnSync(process.execPath, [outil], { encoding: 'utf8' });
  assert.equal(r.status, 0, `code ${r.status} ; ${r.stdout}${r.stderr}`);
  assert.match(r.stdout, /^dedale \(graine 1, politique écran du lieu\) : gagnée au tic \d+/m);
  assert.match(r.stdout, /ouvertes et non portées par le Scripté de leur lieu \(jugées en Z1\) : retenue, vouer, fermer, ouvrir, troc, accepter, tribut, pacte, fusionner, ambition/);
  assert.match(r.stdout, /tous les seuils tiennent/);
});

// Lot L3, tâche 4 (J3-100 pour Carmin, avant sa livraison) : POLITIQUES_ECRAN_ACTE2 porte la politique écran de Carmin.
// Carmin n'est pas livré (lot-l3-3.md : J3-64 0/10, J3-70 0/19) : `npm run verifier-ecran` le dit « pas encore livré » et
// ne le joue pas. Posé livré (comme la sonde tools/sondes/carmin-ecran-l34.mjs), sa partie de la graine 1, 650 tics, est
// jouée par gestes : la Retenue (décidée au tic 599, mesuré au lot) est soumise par controle.js et jouée par gestes,
// aucune commande n'est directe, aucun refus « notion fermée » ; ce que le Scripté porte de COMMANDES_ACTE2 : la Retenue et
// le vœu. Le Remplacer décidé avec un jeton libre n'a pas de geste (lot-l3-4.md, au directeur) : ce seuil n'est pas jugé
// ici. Mutations : la politique de Carmin ôtée de POLITIQUES_ECRAN_ACTE2 ; le geste de la Retenue ôté de jouerJ2.
test('J3-100 (L3-4) : la politique écran de Carmin — non livré, il n\'est pas joué ; posé livré, la Retenue est soumise par gestes, sans commande directe ni refus « notion fermée »', async () => {
  const V = await import('../tools/verifier-ecran.mjs');
  assert.equal(typeof V.POLITIQUES_ECRAN_ACTE2.carmin, 'function', 'POLITIQUES_ECRAN_ACTE2.carmin');
  const { lieuLivre } = await import('../tools/arene-acte2.mjs');
  assert.equal(lieuLivre('carmin'), false, 'Carmin n\'est pas livré (lot-l3-3.md)');
  const nonLivre = verifierLieux({ lieux: ['carmin'], charger: () => { throw new Error('Carmin non livré : pas de partie'); }, duree: 5, substitut: null });
  assert.deepEqual(nonLivre.parties, []);
  assert.deepEqual(nonLivre.lignes, [{ lieu: 'carmin', livre: false, lot: 'L3' }]);
  // (lot I5-carmin-b, décision 145 h : [Remplacer] sur la feuille de l'épingle, voie P2) forme d'avant : « duree: 650 ».
  // Le Remplacer décidé est joué par gestes au lieu d'être manqué ; la partie diffère dès là et la première Retenue vient
  // à la décision du tic 659 (sous 650 tics : regler 1, appeler 3, remplacer 2, pas de retenue ; 700 tics : retenue 1)
  // (refondu, lot T3-6, décision 279 a : l'Appel attend que la colonie soit tenue, la première Retenue vient après 700 tics. Forme d'avant : « duree: 700 »)
  const r = verifierLieux({ lieux: ['carmin'], livre: () => true, duree: 900, substitut: null });
  assert.equal(r.parties.length, 1);
  const p = r.parties[0];
  assert.equal(p.nom, 'carmin');
  assert.deepEqual(p.portees, ['retenue', 'vouer'], 'de COMMANDES_ACTE2, le Scripté de Carmin porte la Retenue et le vœu');
  assert.ok((p.soumises.retenue ?? 0) >= 1, `retenue soumise : ${JSON.stringify(p.soumises)}`);
  assert.equal(p.soumises.retenue, p.jouees.retenue, 'chaque Retenue soumise est jouée par gestes');
  assert.equal(p.commandes.retenue, p.soumises.retenue);
  assert.equal(p.directes, 0, 'aucune commande directe');
  assert.equal(p.refus.notion, 0, 'aucun refus « notion fermée »');
  assert.equal(p.soumises.regler, p.jouees.regler, 'le réglage de la Garde, par le bouton Pouls');
  assert.equal(typeof p.manquesTypes, 'object', 'les décisions manquées, par type');
});

// (Sprint S1, lot S1-1d, critère S1-05) `--fenetre` : le banc tools/banc/fenetre-s1.mjs joué aux six lieux ; `verifierFenetre`
// reçoit le joueur du banc (`relever(lieu)` rend ses relevés), et l'essai lui en donne de faux. Le navigateur n'est pas ouvert ici.
const bon = (lieu, instant, taille) => ({ lieu, instant, taille, tic: 1, boutons: 7, hors: [], chevauchements: [], coupes: [] });
// refondu (contre-s1-1d.md, D1 : le banc n'ouvrait jamais le panneau Pouls) : ses instants sont ceux du lieu (instantsFenetre), le
// panneau Pouls compris où [Pouls] existe ; et un texte hors de son bouton est un manquement. Forme de d815be3 :
// « ['debut', 'milieu', 'feuille'].flatMap(…) », 54 relevés, « carmin : 8 relevés, 9 attendus »
// refondu (corrections de S1-1f, m6 : compté en tics, le banc ne montrait plus jamais une bulle sur le panneau Pouls ouvert) : là où [Pouls]
// existe, une bulle au moins est relevée à sa venue, sur ce panneau (« bulle <id> »), en plus des instants fixes. Forme de 3015e19 :
// « neuf = lieu => instantsFenetre(lieu).flatMap(…) », 99 relevés, un seul manquement de compte à carmin
const TROIS = ['1400 × 966', '823 × 707', '369 × 905'], fixes = lieu => instantsFenetre(lieu).flatMap(i => TROIS.map(t => bon(lieu, i, t)));
const neuf = lieu => [...fixes(lieu), ...(lieu === 'eveil' ? [] : TROIS.map(t => bon(lieu, 'bulle repu', t)))];
test('S1-05 : verifierFenetre joue les six lieux, trois tailles et leurs instants, le panneau Pouls ouvert compris ; un bouton hors de la fenêtre, un texte hors de son bouton, un chevauchement ou un relevé absent est un manquement', async () => {
  assert.deepEqual(instantsFenetre('eveil'), ['debut', 'milieu', 'feuille']);
  for (const l of ['detour', 'contact', 'lampe', 'carmin', 'dedale']) assert.deepEqual(instantsFenetre(l), ['debut', 'milieu', 'feuille', 'pouls', 'pouls-choix', 'pouls-refus'], l);
  const joues = [];
  const r = await verifierFenetre({ relever: async lieu => { joues.push(lieu); return neuf(lieu); } });
  assert.deepEqual(joues, ['eveil', 'detour', 'contact', 'lampe', 'carmin', 'dedale']);
  assert.deepEqual([r.releves, r.boutons, r.manquements], [99 + 15, (99 + 15) * 7, []]);
  const sans = await verifierFenetre({ lieux: ['eveil', 'lampe'], relever: async lieu => fixes(lieu) });
  assert.deepEqual(sans.manquements, ['lampe : aucune bulle relevée sur le panneau Pouls ouvert']);
  const faux = await verifierFenetre({ lieux: ['carmin'], relever: async lieu => {
    const l = neuf(lieu); l[0].hors = [{ nom: 'P − 1', x: 1396, y: 10, l: 48, h: 48 }]; l[1].chevauchements = [['economie', 'carnet', 112, 46]]; l[2].debords = [{ nom: 'cran curiosite 1', y: 440, h: 77, texte: { haut: 435, bas: 522 } }]; return l.slice(0, 8); } });
  assert.deepEqual(faux.manquements, ['carmin, debut, 1400 × 966 : bouton hors de la fenêtre, « P − 1 » (x 1396 à 1444)',
    'carmin, debut, 823 × 707 : economie / carnet : 112 × 46', 'carmin, debut, 369 × 905 : texte hors de son bouton, « cran curiosite 1 » (y 435 à 522 pour 440 à 517)',
    'carmin : 8 relevés, 18 attendus', 'carmin : aucune bulle relevée sur le panneau Pouls ouvert']);
});
