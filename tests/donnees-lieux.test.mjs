// PLASMODE v2 — les données des lieux de l'acte I et leur chargeur (cahier du jalon 2, § 4, § 4.1 à § 4.5 ; § 7.7, tâche 1 du
// lot L ; J2-50). Décisions du directeur portées : 26 (b) (sansTache copié), 32 et 42 (a) (plafond de l'acte I à 15 S ; il
// était dans les données communes des lieux, P.plafondActeI ; décision 6 du J3 : la ligne PLAFONDS[1] de la table), 47 (pioche, marquesOffertes, longueurCible10 copiés dans
// monde.etatJ2.lieu), 61 (actes recopiés, défaut ['devorer', 'epargner'] ; observateur configuré ; Traiter par une rivale
// suit les actes du lieu ; 4 lignes de merci ; colonnes 0 à 5 du champ 29 écrites depuis le tableau de bord).
// - J2-50 : au plus 3 notions jouables neuves par lieu (une quatrième est refusée) ; chaque notion neuve a sa phrase de
//   nécessité, le critère qui la mesure et une règle ou une métrique du lieu qui existe ; aucune métrique ni aucun objectif
//   ne nomme une notion ; les aides hors du plafond ; une notion ouverte le reste ; chaque JSON ouvre exactement les notions
//   cumulées de la table.
// - Les champs neufs du § 4 : roche, anneau et brèche de 3 cellules, numéros des gisements, maille paire, F6 de La lampe
//   (numéro 6, 1 404 S, distances du § 4.5), F1, F2, F4 et F5 dans les bornes des décisions 25 et 28 ; rivale d'Azur.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { chargerLieu, verifierNotions, NECESSITES_REPORTEES } from '../src/logique/lieux/charger.js';
import { avancer, matiere, empreinteMonde, instantane, restaurer, creerMonde } from '../src/logique/monde.js';
import { notionOuverte, NOTIONS_J1, NOTIONS_J2 } from '../src/logique/commandes.js';
import { MERCIS_MAX, etatMondeJ2, creerCorps, naitre, nouveauCoeur } from '../src/logique/corps.js';
import { PLAFONDS, plafondCoeur } from '../src/logique/coeur.js';
import { installerRegles } from '../src/logique/regles.js';
import { JETONS_ACTE_I } from '../src/logique/intention.js';
import { estSauvage } from '../src/logique/evolution/genome.js';
import { MESURES, E_TB, E_INIT, M } from '../src/logique/structures/etat.js';
import { deciderRivale } from '../src/logique/rivales/rivale.js';
import * as F from '../src/logique/trame-format.js';
import { creerPartie, avancerPartie, prendreTrame, rendreTrame, republierTrame, mondeDe, copierEtat, tailleEtat, restaurerPartie, empreintePartie } from '../src/jeu/partie.js';
import { rangLieu } from '../src/interface/textes/campagne.js';
import * as SOL from '../src/logique/sol.js';
import { sansS1 } from '../tools/moteurs/lieux-s1.js';

const lire = nom => JSON.parse(readFileSync(new URL(`../src/logique/lieux/${nom}.json`, import.meta.url), 'utf8'));
const LIEUX = ['eveil', 'detour', 'contact', 'lampe'];
const NOTIONS = () => lire('notions');
// les lignes de la table des lieux de l'acte I (J2-50 ; refonte du lot L2 du J3, voir l'essai J2-50)
const ACTE_I = T => ({ ...T, lieux: T.lieux.filter(l => LIEUX.includes(l.nom)) });
const TOUTES_NOTIONS = [...new Set([...NOTIONS_J1, ...NOTIONS_J2, 'deplacerCoeur', 'phaseRelais'])];

// la distance du § 0 (chanfrein 5-7) : max + 0,4·min
const d0 = (dx, dy) => { const a = Math.abs(dx), b = Math.abs(dy); return Math.max(a, b) + 0.4 * Math.min(a, b); };
// la distance du § 0 d'un point au segment [A, B] (échantillonné finement ; le segment du § 4.5 est vertical)
function d0Segment(x, y, ax, ay, bx, by) {
  let m = Infinity;
  for (let t = 0; t <= 4000; t++) { const u = t / 4000, px = ax + u * (bx - ax), py = ay + u * (by - ay); m = Math.min(m, d0(x - px, y - py)); }
  return m;
}

// ------------------------------------------------------------------------------------------------- J2-50

// Les règles du code qu'un chemin de règle de notions.json peut nommer (décision 68 b du J3) : la fonction de la règle et
// la donnée du lieu sur laquelle elle agit. revelerParExploratrices (décision 63 b) révèle les gisements sansTache.
const REGLES_DU_CODE = Object.freeze({
  revelerParExploratrices: { regle: SOL.revelerParExploratrices, donnee: d => Array.isArray(d.gisements) && d.gisements.some(g => g.sansTache === true) },
});

// Refondu par la décision 66 du J3 : la table de nécessité du J2 (§ 4.1) retire les lignes « Poussée » et « Cran du pouls »
// du Détour ; ces deux notions restent jouables neuves au Détour, sans phrase ni critère de l'acte I : leur nécessité est
// reportée à l'acte II (Poussée à Carmin, lot L3 ; cran à Trois cœurs, lot L6 ; mesurées par J3-71), et la table
// NECESSITES_REPORTEES du chargeur le dit. Forme d'avant 66 : chaque notion neuve, sans exception, « avec sa phrase, son
// critère (J1-xx ou J2-xx) et une règle du lieu » ; le Détour portait cran ['J2-33', 'J2-41'] et poussee ['J2-33', 'J2-41'].
// Refondu au lot L2 du J3 (tâche 1, ligne du Dédale de J3-60 (3)) : notions.json porte désormais des lignes de l'acte II
// (partie 4 § 5, J3-60 (3) : « six lignes neuves », mesurées par des critères J3) ; J2-50 est un critère des lieux de
// l'acte I, et l'essai se lit sur leurs lignes (ACTE_I : les lignes des lieux de LIEUX, en tête de la table). Les lignes de
// l'acte II sont éprouvées par tests/lieux-acte2.test.mjs (J3-60 (3)). Forme d'avant : `const T = NOTIONS();` (toutes les
// lignes) et « assert.deepEqual(T.lieux.map(l => l.nom), LIEUX, 'un lieu par rang, dans l'ordre de la campagne') ».
test('J2-50 : notions.json, au plus 3 notions jouables neuves par lieu, chacune avec sa phrase, son critère et une règle du lieu qui existe', () => {
  const T = ACTE_I(NOTIONS());
  assert.deepEqual(NOTIONS().lieux.slice(0, LIEUX.length).map(l => l.nom), LIEUX, 'les lieux de l\'acte I en tête de la table');
  assert.deepEqual(JSON.parse(JSON.stringify(NECESSITES_REPORTEES)), {
    detour: {
      cran: { decision: '66 du J3', lieu: 'troiscoeurs', lot: 'L6', critere: 'J3-71' },
      poussee: { decision: '66 du J3', lieu: 'carmin', lot: 'L3', critere: 'J3-71' },
    },
  });
  assert.deepEqual(T.lieux.map(l => l.nom), LIEUX, 'un lieu par rang, dans l\'ordre de la campagne');
  // refondu au lot S1-1a (docs/v2/s1/SPEC.md § 0.4 : la notion priorite s'ouvre à Éveil, mesurée par S1-08) ; forme d'avant : « const attendu = { eveil: [['appel'], []], detour: [['cran', 'poussee'], ['rendre']], contact: [['coupe', 'morsure', 'traiter'], []], lampe: [['curiosite'], ['garde']] }; »
  // refondu au lot S1-1b (décision 151 a : Tenir s'ouvre à Premier contact ; une aide, car trois notions neuves y sont déjà, le
  // plafond du § 4.1) ; forme d'avant : « contact: [['coupe', 'morsure', 'traiter'], []] »
  // refondu à la tâche S1-2a1 (docs/v2/s1/SPEC.md § 2.8, décision 158 c : la Route s'ouvre au Détour, sa troisième notion neuve, au
  // plafond) ; forme d'avant : « detour: [['cran', 'poussee'], ['rendre']] »
  // refondu à la tâche S1-2a2 (décision 158 b : Relier s'ouvre au Détour, une aide, hors du plafond) ; forme d'avant : « detour: [['cran',
  // 'poussee', 'route'], ['rendre']] »
  // refondu à la tâche S1-2a2 (décision 158 b et e : Déplacer le cœur s'ouvre à Premier contact, une aide) ; forme d'avant : « contact: [['coupe',
  // 'morsure', 'traiter'], ['tenir']] »
  const attendu = { eveil: [['appel', 'priorite'], []], detour: [['cran', 'poussee', 'route'], ['rendre', 'relier']], contact: [['coupe', 'morsure', 'traiter'], ['tenir', 'deplacerCoeur']], lampe: [['curiosite'], ['garde']] };
  for (const l of T.lieux) {
    assert.deepEqual([l.neuves, l.aides], attendu[l.nom], `table du § 4.1, ${l.nom}`);
    assert.ok(l.neuves.length <= 3, `${l.nom} : ${l.neuves.length} notions neuves`);
    const d = lire(l.nom);
    const reportees = NECESSITES_REPORTEES[l.nom] ?? {};
    for (const n of l.neuves) {
      if (Object.hasOwn(reportees, n)) {
        assert.equal(l.necessite[n], undefined, `${l.nom}, ${n} : nécessité reportée (décision 66), pas de phrase`);
        assert.equal(l.criteres[n], undefined, `${l.nom}, ${n} : nécessité reportée (décision 66), pas de critère de l'acte I`);
        assert.equal(typeof l.regles[n], 'string', `${l.nom}, ${n} : la règle du lieu reste`);
        continue;
      }
      assert.equal(typeof l.necessite[n], 'string', `${l.nom}, ${n} : phrase de nécessité`);
      assert.ok(l.necessite[n].length >= 20, `${l.nom}, ${n} : phrase de nécessité`);
      // refondu au lot S1-1a (docs/v2/s1/SPEC.md § 0.4 : la notion priorite s'ouvre à Éveil, mesurée par S1-08) ; forme d'avant : « assert.ok(Array.isArray(l.criteres[n]) && l.criteres[n].length >= 1 && l.criteres[n].every(c => /^J[12]-\d\d$/.test(c)), `${l.nom}, ${n} : critère qui la mesure`); »
      assert.ok(Array.isArray(l.criteres[n]) && l.criteres[n].length >= 1 && l.criteres[n].every(c => /^(J[12]|S1)-\d\d$/.test(c)), `${l.nom}, ${n} : critère qui la mesure`);
      // la règle ou la métrique du lieu, un chemin dans le JSON du lieu, qui existe et n'est pas vide ; ou (décision 68 b du
      // J3) une règle du code nommée dans REGLES_DU_CODE, qui existe et dont le lieu porte la donnée sur laquelle elle agit
      // (avant la décision 68 b, seul le chemin dans le JSON du lieu était lu)
      const chemin = l.regles[n];
      if (Object.hasOwn(REGLES_DU_CODE, chemin)) {
        const r = REGLES_DU_CODE[chemin];
        assert.equal(typeof r.regle, 'function', `${l.nom}, ${n} : la règle du code « ${chemin} » existe`);
        assert.ok(r.donnee(d), `${l.nom}, ${n} : le lieu porte la donnée de la règle « ${chemin} »`);
        continue;
      }
      const v = chemin.split('.').reduce((o, k) => (o === undefined || o === null ? undefined : o[k]), d);
      assert.ok(v !== undefined && v !== null && v !== 0 && v !== false && !(Array.isArray(v) && v.length === 0), `${l.nom}, ${n} : la règle « ${chemin} » existe dans le lieu`);
    }
    assert.deepEqual(Object.keys(l.necessite).sort(), l.neuves.filter(n => !Object.hasOwn(reportees, n)).sort(), `${l.nom} : une phrase par notion neuve non reportée, aucune pour une aide`);
    for (const a of l.aides) assert.ok(!l.neuves.includes(a), `${l.nom} : l'aide ${a} est hors du plafond des notions`);
  }
  assert.doesNotThrow(() => verifierNotions(T));
});

// Décision 68 (b) du J3 : la phrase de nécessité de la Curiosité à La lampe, son chemin de règle (revelerParExploratrices,
// décision 63 b), ses critères inchangés ; « exploratrice » reste refusé à l'écran (décision 93 b du J2) et n'est pas dans
// la phrase. Avant : « Vigilance de départ 8. Au cran 1, les exploratrices portent ta part visible à 24 % dès la ronde 1,
// soit 2 points, et la lampe tombe. Au cran 0, non (données du lieu) », chemin « vigilanceDepart ». Mutation : remettre
// l'ancienne phrase ou l'ancien chemin fait échouer cet essai ; un chemin de règle du code sans la donnée du lieu
// (aucun gisement sansTache) fait échouer le précédent.
test('décision 68 (b) du J3 : la Curiosité à La lampe — phrase de nécessité de la décision, chemin de règle revelerParExploratrices', () => {
  const l = NOTIONS().lieux.find(x => x.nom === 'lampe');
  assert.equal(l.necessite.curiosite, 'Au cran 1, tes cellules en quête trouvent le garde-manger sans odeur (F6) à 16 cellules ; il faut l\'avoir touché pour gagner. Au cran 0, il ne se révèle jamais');
  assert.equal(l.regles.curiosite, 'revelerParExploratrices');
  assert.deepEqual(l.criteres.curiosite, ['J2-33', 'J2-41']);
  assert.ok(!/exploratrice/i.test(l.necessite.curiosite));
  assert.equal(SOL.RAYON_EXPLORATRICE, 16, 'les 16 cellules de la phrase');
  // la donnée de la règle : sans gisement sansTache, le chemin de règle du code ne vaut pas
  assert.equal(REGLES_DU_CODE.revelerParExploratrices.donnee(lire('lampe')), true);
  assert.equal(REGLES_DU_CODE.revelerParExploratrices.donnee(lire('detour')), false);
});

// Décision 76 (c) du J3 : la phrase de nécessité de la coupe à Premier contact suit la fin datée de 6 000 (décision 72).
// Avant : « … La coupe l'ouvre en 2 coups ; la Morsure seule n'y perce pas avant la ronde 4 » (la ronde 4 commence à
// 5 400 et la partie finit à 6 000). Preuve citée par la décision : privé de Trancher, le novice perd 212 parties sur 240 à
// 6 000 (run 48905713030 ; docs/v2/j3/batteries/t5-2026-12-12/, `node tools/bilan-t5.mjs`). Le chemin de règle et les
// critères ne changent pas. Mutation : remettre l'ancienne phrase fait échouer cet essai.
test('décision 76 (c) du J3 : la coupe à Premier contact — « la Morsure seule n\'y perce presque jamais avant la fin datée »', () => {
  const l = NOTIONS().lieux.find(x => x.nom === 'contact');
  assert.equal(l.necessite.coupe, 'Le cœur d\'Azur est derrière un mur dont la seule brèche porte son pont principal. La coupe l\'ouvre en 2 coups ; la Morsure seule n\'y perce presque jamais avant la fin datée');
  assert.ok(!/ronde 4/.test(l.necessite.coupe));
  assert.equal(l.regles.coupe, 'murs.anneaux');
  assert.deepEqual(l.criteres.coupe, ['J2-33', 'J2-41']);
});

test('J2-50 : le chargeur de la table refuse une quatrième notion neuve, une phrase manquante, une notion qui se referme', () => {
  const quatre = NOTIONS(); quatre.lieux[2].neuves.push('curiosite'); quatre.lieux[2].necessite.curiosite = 'une phrase assez longue pour passer'; quatre.lieux[2].criteres.curiosite = ['J2-33']; quatre.lieux[2].regles.curiosite = 'rivales';
  assert.throws(() => verifierNotions(quatre), /au plus 3/);
  // (refondu par la décision 66 du J3 : le cran du Détour n'a plus de phrase, sa nécessité est reportée ; la phrase ôtée est
  // celle de Trancher à Premier contact. Forme d'avant 66 : « delete sans.lieux[1].necessite.cran »)
  const sans = NOTIONS(); delete sans.lieux[2].necessite.coupe;
  assert.throws(() => verifierNotions(sans), /nécessité/);
  const double = NOTIONS(); double.lieux[3].neuves.push('appel'); double.lieux[3].necessite.appel = 'déjà ouverte au premier lieu, refusée'; double.lieux[3].criteres.appel = ['J2-33']; double.lieux[3].regles.appel = 'fin';
  assert.throws(() => verifierNotions(double), /déjà ouverte/);
});

// Décision 66 du J3 : une notion dont la nécessité est reportée (NECESSITES_REPORTEES) n'a ni phrase ni critère dans la
// table ; le chargeur refuse une phrase ou un critère remis, une notion reportée qui n'est pas neuve dans son lieu, et une
// autre notion sans phrase. Mutations : table vide ; phrase ou critère remis acceptés ; reportée non neuve acceptée.
test('décision 66 du J3 : la table refuse une phrase ou un critère pour une notion à nécessité reportée, une reportée qui n\'est pas neuve ici, une autre notion sans phrase', () => {
  assert.doesNotThrow(() => verifierNotions(NOTIONS()));
  const phrase = NOTIONS(); phrase.lieux[1].necessite.poussee = 'Trésor plein vers 4:40 : le puits s\'éteint, et la suite';
  assert.throws(() => verifierNotions(phrase), /reportée/);
  const critere = NOTIONS(); critere.lieux[1].criteres.cran = ['J2-33'];
  assert.throws(() => verifierNotions(critere), /reportée/);
  // une autre notion sans phrase reste refusée (la table ne vaut que pour ses notions)
  const autre = NOTIONS(); delete autre.lieux[0].necessite.appel;
  assert.throws(() => verifierNotions(autre), /appel.*nécessité/);
  // une reportée qui n'est pas neuve dans son lieu : refusée
  const pasNeuve = NOTIONS(); pasNeuve.lieux[1].neuves = ['cran'];
  assert.throws(() => verifierNotions(pasNeuve), /reportée/);
  // (décision 74 (e) du J3, mineur m1 de contre-t4.md : la mutation « ouvertes.add ôté » de la branche des reportées
  // survivait) une notion reportée reste ouverte : rouverte neuve dans un lieu suivant, avec phrase, critère et règle, elle
  // est refusée « déjà ouverte »
  for (const n of ['cran', 'poussee']) {
    const rouverte = NOTIONS(); const L = rouverte.lieux[3];
    L.neuves.push(n); L.necessite[n] = 'rouverte à La lampe, refusée : déjà ouverte au Détour'; L.criteres[n] = ['J2-33']; L.regles[n] = 'fin';
    assert.throws(() => verifierNotions(rouverte), /déjà ouverte/, n);
  }
});

// Refondu au lot L2 du J3 (comme l'essai J2-50 ci-dessus) : sur les lignes de l'acte I (ACTE_I) ; l'égalité des notions
// cumulées d'un lieu de l'acte II attend les lignes de Carmin à Trois cœurs (lots L3 à L6) et se lit dans
// tests/lieux-acte2.test.mjs (J3-60 (3)). Forme d'avant : `const T = NOTIONS();` (toutes les lignes de la table).
test('J2-50 : chaque lieu ouvre exactement les notions et les aides cumulées de la table ; une notion ouverte le reste ; exprimer reste fermée', () => {
  const T = ACTE_I(NOTIONS());
  let notions = [], aides = [];
  for (const l of T.lieux) {
    notions = [...notions, ...l.neuves]; aides = [...aides, ...l.aides];
    const d = lire(l.nom);
    assert.deepEqual(d.notions, notions, `${l.nom} : notions cumulées`);
    assert.deepEqual(d.aides ?? [], aides, `${l.nom} : aides cumulées`);
    assert.ok(!d.notions.includes('exprimer') && !(d.aides ?? []).includes('exprimer'), `${l.nom} : exprimer fermée`);
    // le monde chargé : les notions et les aides ouvertes, rien d'autre
    const monde = chargerLieu(d, { graine: 1 });
    for (const n of TOUTES_NOTIONS) assert.equal(notionOuverte(monde, n), notions.includes(n) || aides.includes(n), `${l.nom} : ${n}`);
  }
});

test('J2-50 : aucune métrique du tableau de bord ni aucun objectif ne nomme une notion', () => {
  const nomme = texte => TOUTES_NOTIONS.find(n => texte.toLowerCase().includes(n.toLowerCase()));
  for (const m of MESURES) assert.equal(TOUTES_NOTIONS.includes(m), false, `métrique ${m}`);
  for (const nom of LIEUX) {
    const o = lire(nom).objectif;
    assert.equal(nomme(JSON.stringify(o)), undefined, `${nom} : l'objectif ${JSON.stringify(o)} nomme une notion`);
  }
});

// ------------------------------------------------------------------------------------------------- les champs du § 4

test('lieux : les quatre JSON sont faits d\'entiers, maille paire, numéros 0, 1, 2…, rang de la campagne, données communes des lieux 2 à 4', () => {
  const entiers = v => typeof v === 'number' ? Number.isInteger(v) : Array.isArray(v) ? v.every(entiers) : v && typeof v === 'object' ? Object.values(v).every(entiers) : true;
  for (const nom of LIEUX) {
    const d = lire(nom);
    assert.ok(entiers(d), `${nom} : entiers`);
    assert.equal(d.nom, nom);
    assert.equal(d.largeur % 2, 0); assert.equal(d.hauteur % 2, 0);
    assert.deepEqual(d.gisements.map(g => g.numero), d.gisements.map((g, a) => a), `${nom} : numéros`);
    assert.equal(d.rang, rangLieu(nom), `${nom} : rang dans la campagne`);
    // décision 6 du J3 : le plafond de l'acte I n'est plus une donnée du lieu (ancienne forme : d.plafondActeI === 15,
    // décisions 32 et 42 a) ; c'est la ligne PLAFONDS[1] = [15, 0, 0] de la table, lue à l'acte du lieu
    assert.equal(d.acte, 1); assert.equal(d.goutte, 40); assert.equal(d.plafondActeI, undefined, `${nom} : plus de plafondActeI (décision 6 du J3)`);
    assert.deepEqual(PLAFONDS[d.acte], [15, 0, 0], `${nom} : plafond de l'acte I (décisions 32 et 42 a du J2, 6 du J3)`);
    assert.equal(d.pioche, nom === 'lampe', `${nom} : pioche`);
    assert.ok(Array.isArray(d.marquesOffertes));
    if (nom === 'eveil') { assert.deepEqual(d.marquesOffertes, []); continue; }
    assert.deepEqual([d.largeur, d.hauteur], [114, 114]);
    assert.deepEqual(d.murs.boiteRonde, { cx: 57, cy: 57, rayon: 55 });
    assert.equal(d.refLieu, nom === 'lampe' ? 300 : 2000, `${nom} : refLieu (décision 76)`); assert.equal(d.curiositeDepart, 1); assert.deepEqual(d.zonesCachees, []); assert.equal(d.longueurCible10, 35);
    for (const g of d.gisements) { assert.equal(g.rayon, 2); assert.equal(g.odorat, 6); }
  }
  assert.deepEqual(lire('detour').marquesOffertes, [1, 2, 3, 4, 8, 9, 10, 12, 13]);
  assert.deepEqual(lire('contact').marquesOffertes, [1, 2, 3, 4, 5, 6, 8, 9, 10, 11, 12, 13, 17]);
  assert.deepEqual(lire('lampe').marquesOffertes, [1, 2, 3, 4, 8, 9, 10, 11, 12, 13]);
  assert.deepEqual(['eveil', 'detour', 'contact', 'lampe'].map(n => lire(n).actes ?? null), [null, [], ['devorer', 'epargner'], ['devorer', 'epargner']]);
  // refondé (décision 87 c) : avant, le Détour finissait à 5 520 et son objectif était { relie, 3, [3 599, 5 399], duree 120 }
  // refondé (décision 226 a, lot T2b-12) : avant, sans `suite` ; gagné vingt secondes tenues après la dernière coupe
  // refondé (décision 72 du J3) : avant, [6300, 7200, 7200] ; Premier contact finit à 6 000
  assert.deepEqual(['detour', 'contact', 'lampe'].map(n => lire(n).fin), [6300, 6000, 7200]);
  assert.deepEqual(lire('detour').objectif, { type: 'relie', gisement: 3, prelevements: [3599, 5399], duree: 900, une: true, suite: 200 });
  // refondu au lot S1-1b (sprint S1, § 2.9, décision 151 b : le siège sans brèche) ; forme d'avant : sans `siege`
  assert.deepEqual(lire('contact').objectif, { type: 'rivale', souche: 2, siege: 'sansBreche', breche: { x0: 78, y0: 56, x1: 82, y1: 57 } }); // décision 79 (a) : 2 cellules
  // refondé (décision 88 c) : avant, { type: 'tenir', gisement: 3 } ; désormais gagné seulement après la première lampe
  // refondé (décision 63 c du J3) : avant, { type: 'tenir', gisement: 3, apres: 4320 } ; le garde-manger F6 à toucher
  assert.deepEqual(lire('lampe').objectif, { type: 'tenir', gisement: 3, apres: 4320, toucher: 6 });
  assert.equal(lire('detour').vigilanceDepart, 0); assert.equal(lire('lampe').vigilanceDepart, 8);
});

// Refondé (décision 87 c) : avant, F1 et F2 à 55 S par cellule et F3 en (57, 80) ; désormais 76 S par cellule (988 S de
// départ, tache moyenne) et (57, 72).
test('lieux : le détour, la roche x 46 à 67, y 50 à 63 est en murs (22 × 14 cellules) ; les gisements du § 4.3', () => {
  const d = lire('detour'), monde = chargerLieu(d, { graine: 1 }), W = monde.L;
  let roche = 0;
  for (let y = 50; y <= 63; y++) for (let x = 46; x <= 67; x++) roche += monde.mur[y * W + x];
  assert.equal(roche, 22 * 14);
  for (const [x, y] of [[45, 56], [68, 56], [57, 49], [57, 64]]) assert.equal(monde.mur[y * W + x], 0, `(${x}, ${y}) libre autour de la roche`);
  assert.deepEqual(d.gisements.map(g => [g.x, g.y, g.parCellule, g.richesse10]), [[57, 20, 23, 15], [37, 32, 76, 15], [80, 38, 76, 15], [57, 72, 108, 20], [20, 60, 7, 15], [94, 60, 7, 15]]);
  for (const g of d.gisements) {
    assert.equal(monde.gisement[g.y * W + g.x], g.numero + 1, `F${g.numero} : numéro ${g.numero + 1} dans le monde`);
    assert.equal(monde.etat.gisements[g.numero + 1].initial, 13 * g.parCellule, `F${g.numero} : ${13 * g.parCellule} S`);
  }
});

// Refondé (décision 79 a, repli de la décision 75) : avant, « une brèche de 3 cellules à l'ouest (x 78 à 82, y 56 à 58) » ;
// désormais 2 cellules (y 56 à 57). Mutation : remettre y1 à 58 dans contact.json fait tomber l'essai (58 libre).
test('lieux : Premier contact, l\'anneau de rayons 11 et 13 autour de (92, 57) est en murs, hors d\'une brèche de 2 cellules à l\'ouest (x 78 à 82, y 56 à 57)', () => {
  const d = lire('contact'), monde = chargerLieu(d, { graine: 1 }), W = monde.L;
  let ouvertes = 0;
  for (let y = 0; y < monde.H; y++) for (let x = 0; x < W; x++) {
    const r2 = (x - 92) ** 2 + (y - 57) ** 2;
    if (!(121 < r2 && r2 <= 169)) continue;
    const breche = x >= 78 && x <= 82 && y >= 56 && y <= 57;
    assert.equal(monde.mur[y * W + x], breche ? 0 : 1, `(${x}, ${y}) de l'anneau`);
    ouvertes += breche ? 1 : 0;
  }
  assert.ok(ouvertes > 0, 'la brèche ôte des cellules de l\'anneau');
  // la brèche fait 2 cellules de large : sur les colonnes de l'anneau à l'ouest, y de 56 à 57 libres, 55 et 58 en murs
  for (const x of [80, 81]) { for (let y = 56; y <= 57; y++) assert.equal(monde.mur[y * W + x], 0); assert.equal(monde.mur[55 * W + x], 1); assert.equal(monde.mur[58 * W + x], 1); }
  // l'intérieur de l'anneau ne communique avec l'extérieur que par la brèche (remplissage 4-connexe depuis le cœur d'Azur,
  // sans les cellules de la brèche : il reste dans le disque de rayon 11)
  const vu = new Uint8Array(monde.N), pile = [57 * W + 92]; vu[pile[0]] = 1;
  while (pile.length) {
    const i = pile.pop(), x = i % W, y = (i - x) / W;
    for (const j of [i - 1, i + 1, i - W, i + W]) {
      const xj = j % W, yj = (j - xj) / W;
      if (vu[j] || monde.mur[j] || (xj >= 78 && xj <= 82 && yj >= 56 && yj <= 58)) continue;
      assert.ok((xj - 92) ** 2 + (yj - 57) ** 2 <= 121, `(${xj}, ${yj}) atteinte depuis l'intérieur sans la brèche (depuis (${x}, ${y}))`);
      vu[j] = 1; pile.push(j);
    }
  }
  // Refondé (décision 86 e) : avant, F2 en (57, 57) et F3 à 23 S par cellule ; désormais F2 en (49, 57), F3 à 40.
  assert.deepEqual(d.gisements.map(g => [g.x, g.y, g.parCellule, g.richesse10]), [[22, 57, 23, 15], [34, 36, 55, 15], [49, 57, 24, 20], [92, 57, 65, 15], [68, 38, 55, 15], [68, 76, 55, 15]]);   // (décision 253 a : le centre, 312 S, ne nourrit plus un camp toute la partie, et le flocon sous le cœur d'Azur, 845 S, le nourrit plus longtemps ; avant : 108 et 40)
  for (const g of d.gisements) assert.equal(monde.gisement[g.y * W + g.x], g.numero + 1);
});

test('lieux : Premier contact charge Azur, organisme 2, souche 2, rivale, sa goutte de 40 cellules sur A0, son cœur, 2 jetons, Humeur 0, génome sauvage, révélée depuis sa goutte', () => {
  const d = lire('contact'), monde = chargerLieu(d, { graine: 1 }), W = monde.L;
  assert.equal(monde.organismes.length, 3, 'le joueur et Azur');
  const a = monde.organismes[2], r = d.rivales[0];
  assert.deepEqual(r, { souche: 2, numero: 2, depart: { x: 92, y: 57 }, goutte: 40, gisementSous: 3, jetons: 2, humeur: 0, genome: 'sauvage', notions: ['appel', 'cran', 'poussee', 'coupe', 'morsure', 'rendre', 'traiter'] });
  assert.equal(a.id, 2); assert.equal(a.joueur, false);
  assert.equal(a.etatJ2.souche, 2); assert.equal(a.etatJ2.rivale, true);
  assert.equal(a.n, 40);
  // les 40 cellules libres les plus proches de son départ, rangées par (dx² + dy², indice)
  const d2 = i => (i % W - 92) ** 2 + (((i / W) | 0) - 57) ** 2, libres = [];
  for (let i = 0; i < monde.N; i++) if (!monde.mur[i] && monde.proprio[i] !== 1) libres.push(i);
  libres.sort((x, y) => d2(x) - d2(y) || x - y);
  assert.deepEqual(Array.from(a.liste.subarray(0, a.n)).sort((x, y) => x - y), libres.slice(0, 40).sort((x, y) => x - y));
  for (let k = 0; k < a.n; k++) { const i = a.liste[k]; assert.equal(monde.m[i], 0.6); assert.equal(monde.phi[0][i], 0.5); }
  assert.equal(a.etat.coeurs.length, 1); assert.equal(a.etat.coeurs[0].cellule, 57 * W + 92); assert.equal(a.etat.coeurs[0].tresor[0], 0);
  assert.equal(monde.gisement[57 * W + 92], r.gisementSous + 1, 'le gisement sous sa goutte (A0)');
  assert.equal(a.etat.jetons.length, JETONS_ACTE_I); assert.equal(JETONS_ACTE_I, r.jetons);
  assert.equal(a.humeur[0], 0); assert.ok(estSauvage(a.genome));
  // ancienne forme (décision 6 du J3) : a.P.plafondActeI et monde.organismes[1].P.plafondActeI valaient 15
  for (const o of [a, monde.organismes[1]]) { assert.equal('plafondActeI' in o.P, false); assert.equal(plafondCoeur(monde, o, 0), 15); }
  assert.equal(a.revele[57 * W + 92], 1, 'A0 révélé à Azur au chargement');
  assert.equal(monde.organismes[1].revele[57 * W + 92], 0, 'A0 caché au joueur');
  assert.ok(monde.evenements.some(e => e.type === 'gisementRevele' && e.tic === 0 && e.org === 2 && e.gisement === r.gisementSous + 1), 'gisementRevele d\'Azur au tic 0');
  // rien de tout cela dans les lieux sans rivale
  for (const nom of ['eveil', 'detour', 'lampe']) assert.equal(chargerLieu(lire(nom), { graine: 1 }).organismes.length, 2, nom);
});

test('lieux : une rivale mal formée fait refuser le lieu (numéro, notion fermée dans le lieu, génome, jetons, gisement sous la goutte)', () => {
  const cas = [
    [r => { r.numero = 3; }, /numéro/],
    [r => { r.notions.push('curiosite'); }, /notion/],
    [r => { r.genome = 'eclaireuse'; }, /génome/],
    [r => { r.jetons = 3; }, /jetons/],
    [r => { r.gisementSous = 2; }, /gisement/],
    [r => { r.depart = { x: 80, y: 57 }; }, /départ/],
  ];
  for (const [f, motif] of cas) { const d = lire('contact'); f(d.rivales[0]); assert.throws(() => chargerLieu(d, { graine: 1 }), motif); }
});

// Refondu par la décision 6 du J3. Ancienne forme : « lieux : le plafond de l'acte I vient des données du lieu (15 par
// défaut, 60 et 120 permis), pour chaque organisme » (plafondActeI 15, 60 ou 120 dans contact.json porté par les deux
// organismes ; 15 sans le champ ; 30 refusé). Nouvelle forme : le plafond est la règle de l'acte, le même pour chaque
// organisme ; un lieu qui porte encore le champ retiré est refusé, quelle que soit sa valeur.
test('lieux : le plafond de l\'acte I est la règle de l\'acte (PLAFONDS[1], 15 S), pour chaque organisme ; un lieu qui porte encore plafondActeI est refusé (décision 6 du J3)', () => {
  const monde = chargerLieu(lire('contact'), { graine: 1 });
  for (const id of [1, 2]) for (let k = 0; k < 3; k++) assert.equal(plafondCoeur(monde, monde.organismes[id], k), PLAFONDS[1][k], `organisme ${id}, nutriment ${k}`);
  for (const v of [15, 60, 120, 30]) {
    const d = lire('detour'); d.plafondActeI = v;
    assert.throws(() => chargerLieu(d, { graine: 1 }), /plafondActeI/, `plafondActeI ${v}`);
  }
});

// Refondu par la décision 63 (a) du J3 (variante S8S) : F6 passe de (10, 43) à (46, 64), place retenue sans les distances
// de la décision 25 du J2 (la tâche T2 les mesure : segment 11, F1 26,4, F2 28,8, F3 20,4, F4 28,4 ; au directeur).
// Ancienne forme : « aux distances du § 4.5 » — F6 à au moins 20 cellules du segment départ–F3 et à au moins 30 cellules
// de F1 à F5 (chanfrein du § 0), dans la boîte.
test('lieux : La lampe, F6 numéro 6, 1 404 S, sansTache, en (46, 64) (décision 63 a du J3) ; F1, F2, F4, F5 dans les bornes des décisions 25 et 28 ; F0 inchangé, F3 en (57, 80) (décision 84)', () => {
  const d = lire('lampe'), G = d.gisements;
  assert.equal(G.length, 7);
  const f6 = G[6];
  assert.equal(f6.numero, 6); assert.equal(13 * f6.parCellule, 1404); assert.equal(f6.sansTache, true);
  assert.ok(f6.richesse10 >= 20 && f6.richesse10 <= 25, `richesse10 de F6 ${f6.richesse10} (20 à 25, levier 2 bis)`);
  assert.deepEqual([f6.x, f6.y], [46, 64], 'décision 63 (a)');
  assert.equal(Math.round(10 * d0Segment(f6.x, f6.y, 57, 14, G[3].x, G[3].y)) / 10, 11, 'à 11 cellules du segment départ–F3 (décision 25 : 20 au moins)');
  assert.deepEqual([1, 2, 3, 4, 5].map(n => Math.round(10 * d0(f6.x - G[n].x, f6.y - G[n].y)) / 10), [26.4, 28.8, 20.4, 28.4, 57.6], 'distances à F1..F5 (décision 25 : 30 au moins)');
  assert.ok((f6.x - 57) ** 2 + (f6.y - 57) ** 2 <= 53 * 53, 'F6 dans la boîte, disque compris');
  assert.deepEqual([G[0].x, G[0].y, G[0].parCellule, G[0].richesse10, G[0].sansTache ?? false], [57, 14, 23, 15, false]);
  // Refondé à la décision 84 (a) : l'ancienne forme attendait F3 en (57, 100) (« [57, 100, 108, 20, false] ») ; F3 passe en
  // (57, 80), à 66 cellules du départ au lieu de 86 ; sa quantité, sa richesse et sa tache visible ne changent pas.
  assert.deepEqual([G[3].x, G[3].y, G[3].parCellule, G[3].richesse10, G[3].sansTache ?? false], [57, 80, 108, 20, false], 'F3 visible dès 0:00');
  const table = { 1: [40, 40, 715], 2: [74, 62, 715], 4: [20, 70, 91], 5: [94, 40, 91] };
  for (const [n, [x, y, q]] of Object.entries(table)) {
    const g = G[n];
    assert.deepEqual([g.x, g.y], [x, y], `F${n} : centre`);
    assert.ok(g.richesse10 >= 8 && g.richesse10 <= 15, `F${n} : richesse10 ${g.richesse10} (8 à 15)`);
    assert.ok(13 * g.parCellule >= 0.6 * q - 1e-9 && 13 * g.parCellule <= q, `F${n} : ${13 * g.parCellule} S (60 % à 100 % de ${q})`);
    assert.equal(g.sansTache ?? false, false);
  }
  // au chargement : numéro du monde 7, quantité, drapeau sansTache de l'état déclaré
  const monde = chargerLieu(d, { graine: 1 }), W = monde.L;
  assert.equal(monde.gisement[f6.y * W + f6.x], 7);
  assert.equal(monde.etat.gisements[7].initial, 1404);
  assert.deepEqual([...monde.etatJ2.sansTache], [0, 0, 0, 0, 0, 0, 0, 1], 'sansTache[numéro du monde] : F6 seul');
  for (const nom of ['eveil', 'detour', 'contact']) assert.ok(chargerLieu(lire(nom), { graine: 1 }).etatJ2.sansTache.every(v => v === 0), nom);
});

// ------------------------------------------------------------------------------------------------- l'état déclaré

test('lieux : le chargeur copie rang, actes (défaut devorer, epargner), brèche, pioche, marquesOffertes et longueurCible10 dans monde.etatJ2.lieu', () => {
  const lu = nom => { const L = chargerLieu(lire(nom), { graine: 1 }).etatJ2.lieu; return [L.rang, L.actes, L.breche, L.pioche, L.marquesOffertes, L.longueurCible10]; };
  assert.deepEqual(lu('eveil'), [0, ['devorer', 'epargner'], null, false, [], 35]);
  assert.deepEqual(lu('detour'), [1, [], null, false, [1, 2, 3, 4, 8, 9, 10, 12, 13], 35]);
  assert.deepEqual(lu('contact'), [2, ['devorer', 'epargner'], { x0: 78, y0: 56, x1: 82, y1: 57 }, false, [1, 2, 3, 4, 5, 6, 8, 9, 10, 11, 12, 13, 17], 35]);
  assert.deepEqual(lu('lampe'), [3, ['devorer', 'epargner'], null, true, [1, 2, 3, 4, 8, 9, 10, 11, 12, 13], 35]);
  // la valeur de chargement de l'état déclaré (une scène sans lieu) : celle d'Éveil
  const neutre = etatMondeJ2({ K: 1, etat: { gisements: [] } }).lieu;
  assert.deepEqual([neutre.rang, neutre.actes, neutre.breche, neutre.pioche, neutre.marquesOffertes, neutre.longueurCible10], [0, ['devorer', 'epargner'], null, false, [], 35]);
  // la brèche copiée n'est pas l'objet du JSON
  const d = lire('contact'), m = chargerLieu(d, { graine: 1 });
  d.objectif.breche.x0 = 0; assert.equal(m.etatJ2.lieu.breche.x0, 78);
});

test('lieux : l\'empreinte d\'Éveil ne change pas (état du J2 à sa valeur de chargement) ; celle des lieux neufs le compte', () => {
  const e = chargerLieu(lire('eveil'), { graine: 1 });
  // une scène construite sans les champs neufs : la même empreinte que le chargement d'Éveil
  const d = lire('eveil');
  for (const k of ['rang', 'aides', 'lentilles', 'marquesOffertes', 'pioche', 'plafondActeI']) delete d[k];
  assert.equal(empreinteMonde(chargerLieu(d, { graine: 1 })), empreinteMonde(e), 'les champs neufs d\'Éveil sont à leur valeur de chargement');
});

test('lieux : l\'observateur est configuré depuis les données (scalpel du Détour, laborantin de La lampe, Vigilance de départ, refLieu) ; aucun ailleurs', () => {
  const det = chargerLieu(lire('detour'), { graine: 1 }).etatJ2.observateur;
  assert.equal(det.genre, 1); assert.deepEqual([...det.tAnnonces], [1799, 3599]); assert.deepEqual([...det.tPrelevements], [3599, 5399]);
  assert.equal(det.cellules, 3); assert.equal(det.points, 0); assert.equal(det.refLieu, 2000);
  const lam = chargerLieu(lire('lampe'), { graine: 1 }).etatJ2.observateur;
  assert.equal(lam.genre, 2); assert.equal(lam.points, 8); assert.equal(lam.vigilanceDepart, 8); assert.equal(lam.plafond, 1);
  // refondé (décision 89 a) : avant (décision 88 a), « lam.fu10, 40 », « lam.absorption10, 0 » et l'abri [57, 80, 10] (la
  // lampe vivante coupait l'absorption hors de la paillasse) ; la lampe de La lampe brûle maintenant F3 (gisement 3 du lieu,
  // 4 du monde) : disque de rayon 4, cicatrice 600 tics
  assert.equal(lam.seuilNiveau, 6); assert.equal(lam.duree, 720); assert.equal(lam.refLieu, 300); // décision 76 : échelle du lieu calée sur le corps qu'on y a
  assert.equal(lam.forme, 1); assert.equal(lam.lampeGisement, 4); assert.equal(lam.lampeRayon, 4); assert.equal(lam.lampeCicatrice, 600);
  assert.equal(det.absorption10, 10); assert.equal(det.abriX, -1);
  for (const nom of ['eveil', 'contact']) assert.equal(chargerLieu(lire(nom), { graine: 1 }).etatJ2.observateur.genre, undefined, nom);
});

test('lieux : chaque lieu se joue 300 tics, matière exacte à 1e-12, deux chargements identiques ; instantané et copierEtat le reprennent à l\'empreinte près', () => {
  for (const nom of ['detour', 'contact', 'lampe']) {
    const d = lire(nom), a = chargerLieu(d, { graine: 2 }), b = chargerLieu(d, { graine: 2 }), m0 = matiere(a, 0);
    for (let t = 0; t < 300; t++) {
      avancer(a); avancer(b); a.evenements.length = 0; b.evenements.length = 0;
      const m = matiere(a, 0);
      assert.ok(Math.abs(m - m0) <= 1e-12 * Math.max(1, Math.abs(m0)), `${nom}, tic ${a.tic} : matière ${m} pour ${m0}`);
    }
    assert.equal(empreinteMonde(a), empreinteMonde(b), `${nom} : déterminisme`);
    const s = JSON.parse(JSON.stringify(instantane(a))), c = chargerLieu(d, { graine: 2 });
    restaurer(c, s);
    assert.equal(empreinteMonde(c), empreinteMonde(a), `${nom} : instantané repris`);
    for (let t = 0; t < 60; t++) { avancer(a); avancer(c); }
    assert.equal(empreinteMonde(c), empreinteMonde(a), `${nom} : la reprise suit la partie`);
    // le format creux de la sauvegarde (copierEtat, restaurerPartie)
    const P = creerPartie(d, { graine: 3 }); avancerPartie(P, 120);
    const tampon = new ArrayBuffer(tailleEtat(P)); copierEtat(P, tampon);
    const Q = restaurerPartie(d, tampon);
    assert.equal(empreintePartie(Q), empreintePartie(P), `${nom} : copierEtat et restaurerPartie`);
    assert.deepEqual(mondeDe(Q).etatJ2.lieu, mondeDe(P).etatJ2.lieu, `${nom} : etatJ2.lieu repris`);
  }
});

// ------------------------------------------------------------------------------------------------- décision 61, suites

test('décision 61 : 4 lignes de merci au plus (la taille de la trame)', () => {
  assert.equal(MERCIS_MAX, 4); assert.equal(F.ME_LIGNES, 4);
});

// une rivale (Azur) qui tient un cœur du joueur à merci, au tic de sa décision (comme tests/rivale.test.mjs)
function merciRivale({ cellules, tresor, H, actes }) {
  const monde = creerMonde({ largeur: 60, hauteur: 40, graine: 1, notions: null });
  installerRegles(monde, { structures: false });
  const joueur = creerCorps(monde, { nom: 'joueur', joueur: true }), azur = creerCorps(monde, { nom: 'azur' });
  azur.etatJ2.souche = 2; azur.etatJ2.rivale = true;
  for (let y = 10; y <= 14; y++) for (let x = 10; x <= 14; x++) naitre(monde, azur, y * 60 + x, 1);
  for (let k = 0; k < cellules; k++) naitre(monde, joueur, (10 + (k % 10)) * 60 + 15 + Math.floor(k / 10), 1);
  joueur.etat.coeurs.push(nouveauCoeur(monde.K)); joueur.etat.coeurs[0].cellule = 10 * 60 + 15; joueur.etat.coeurs[0].tresor[0] = tresor;
  azur.humeur[0] = H;
  const m = monde.etatJ2.mercis[0]; m.org = joueur.id; m.coeur = 0; m.fin = 4 + 180; m.attaquant = azur.id;
  if (actes !== undefined) monde.etatJ2.lieu.actes = actes;
  monde.tic = 4;
  return { monde, joueur, azur };
}

test('décision 61 : Traiter par une rivale suit les actes du lieu (un acte fermé n\'est jamais annoncé ni joué ; l\'autre, ouvert, le remplace ; aucun sort sans acte ouvert)', () => {
  const s = new Int32Array(8);
  // la formule dit dévorer (40 ≥ 12)
  { const { monde, azur } = merciRivale({ cellules: 20, tresor: 25, H: 0 }); assert.equal(deciderRivale(monde, azur.id, s), F.GENRES_INTENTION.sort); assert.equal(s[7], F.ACTES_SORT.devorer); }
  { const { monde, azur } = merciRivale({ cellules: 20, tresor: 25, H: 0, actes: ['epargner'] });
    assert.equal(deciderRivale(monde, azur.id, s), F.GENRES_INTENTION.sort); assert.equal(s[7], F.ACTES_SORT.epargner, 'dévorer fermé : épargner');
    assert.ok(monde.evenements.some(e => e.type === 'sortAnnonce' && e.acte === 'epargner')); }
  // la formule dit épargner (3 < 0,6 × 40)
  { const { monde, azur } = merciRivale({ cellules: 4, tresor: 0, H: 2, actes: ['devorer'] });
    assert.equal(deciderRivale(monde, azur.id, s), F.GENRES_INTENTION.sort); assert.equal(s[7], F.ACTES_SORT.devorer, 'épargner fermé : dévorer'); }
  // les deux fermés (une liste qui ne nomme aucun des deux) : aucun sort annoncé
  { const { monde, azur } = merciRivale({ cellules: 20, tresor: 25, H: 0, actes: ['troc'] });
    assert.notEqual(deciderRivale(monde, azur.id, s), F.GENRES_INTENTION.sort);
    assert.ok(!monde.evenements.some(e => e.type === 'sortAnnonce')); }
  // un sort d'épargner annoncé, puis l'acte fermé avant l'échéance : refusé « notion fermée », la merci tient
  { const { monde, azur, joueur } = merciRivale({ cellules: 4, tresor: 0, H: 2 });
    deciderRivale(monde, azur.id, s); assert.equal(s[7], F.ACTES_SORT.epargner);
    monde.etatJ2.lieu.actes = ['devorer']; monde.evenements.length = 0; monde.tic = 64;
    deciderRivale(monde, azur.id, s);
    assert.ok(monde.evenements.some(e => e.type === 'refus' && e.commande === 'traiter' && e.org === azur.id && e.raison === 'notion fermée'));
    assert.ok(!monde.evenements.some(e => e.type === 'merciLeve'));
    assert.equal(monde.etatJ2.mercis[0].org, joueur.id, 'la merci tient'); }
});

test('décision 61 : les colonnes 0 à 5 du champ 29 (Coût, Longueur, Détour, Fragilité, Dépendance au cœur, α) sont écrites depuis le tableau de bord du joueur', () => {
  // (le journal enregistré de la graine 1 de J1-01 : sans commande, le corps ne relie pas encore assez de gisements à
  // 1 200 tics pour définir plusieurs mesures ; Dépendance au cœur y reste indéfinie et éprouve l'écriture de −1)
  const journal = JSON.parse(readFileSync(new URL('./donnees/j1-01-g1.json', import.meta.url), 'utf8')).journal;
  // (S1 § 0.4 : un journal d'avant les données S1 ; ancienne forme : lire('eveil') tel quel)
  const P = creerPartie(sansS1(lire('eveil')), { graine: 1, journal }), monde = mondeDe(P);
  avancerPartie(P, 1200, { auDela: true });
  republierTrame(P);
  const t = prendreTrame(P), d = F.disposition(monde.L, monde.H), tb = new Float32Array(t.buffer.slice(0), d.parties.tableauBord.decalage, d.parties.tableauBord.nombre);
  rendreTrame(P, t.buffer);
  const S = monde.organismes[1].structEtat;
  assert.equal(S[E_INIT], 1, 'une passe des structures a eu lieu');
  const noms = ['cout', 'longueur', 'detour', 'fragilite', 'dependanceCoeur', 'maillage'], cols = [F.TB_COUT, F.TB_LONGUEUR, F.TB_DETOUR, F.TB_FRAGILITE, F.TB_DEPENDANCE, F.TB_ALPHA];
  let definies = 0;
  for (let c = 0; c < 6; c++) {
    const v = S[E_TB + M[noms[c]]];
    assert.equal(tb[cols[c]], Math.fround(v >= 0 ? v : -1), `colonne ${cols[c]} (${noms[c]}) : ${tb[cols[c]]} pour ${v}`);
    definies += v >= 0 ? 1 : 0;
  }
  assert.ok(definies >= 3, `au moins trois mesures définies à 1 200 tics (${definies})`);
});
