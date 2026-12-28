// J3-91, touchers par commande, la Retenue (cahier du jalon 3, partie 5 § 10.B et § 3.1 ; lot I1) : la suite de touchers
// la plus courte qui produit la commande `retenue` est rejouée par controle.js sur une trame fabriquée
// (tests/aides/fabrique-trame.mjs, clé `j3`) : toucher la source d'un gisement à colonie, puis [Cueillir], [Récolter] ou
// [Piller] (2 touchers, § 3.1). Les autres commandes de l'acte II sont aux lots I2 à I4.
// Seuil (§ 10.B) : 4 touchers au plus (2 pour la Retenue), plus 1 si la loupe s'ouvre ; la commande produite égale la
// commande attendue champ par champ : { type: 'retenue', gisement: GI_NUMERO, cran } (cran 0 Cueillir, 1 Récolter,
// 2 Piller ; src/logique/retenue.js, CRANS).
import test from 'node:test';
import assert from 'node:assert/strict';
import { CRANS } from '../src/logique/retenue.js';
import { creerLecteur } from '../src/interface/lecteur-trame.js';
import { creerCamera, redimensionner, poserBoite, versEcran, versMonde } from '../src/interface/camera.js';
import { creerControle } from '../src/interface/controle.js';
import { feuilleDe } from '../src/interface/hud.js';
import { fabriquerTrame } from './aides/fabrique-trame.mjs';

const CARTE = [
  '############',
  '#1111......#',
  '#1111......#',
  '#11........#',
  '#..........#',
  '#..........#',
  '#..........#',
  '############',
];
const W = 12, H = 8;
const GISEMENTS = [
  { numero: 0, x: 8, y: 2, reste: 104.25, rayon: 2 },
  { numero: 3, x: 8, y: 5, reste: 40, rayon: 2 },
  { numero: 1, x: 4, y: 5, reste: 33.3, rayon: 2 },
];
const RETENUE = [[1, 4, 80.5, 79.6, -1, 3.94], null, [2, -1, 33.3, -1, 17, 6.46]];
const BOUTONS = ['cueillir', 'recolter', 'piller'];

function banc(notions = ['appel', 'retenue']) {
  const camera = creerCamera({ largeur: W, hauteur: H });
  redimensionner(camera, 823, 707);
  poserBoite(camera, { cx: 6, cy: 4, rayon: 5 });
  const soumis = [], ctl = creerControle({ camera, notions, soumettre: c => soumis.push(c) }), lecteur = creerLecteur();
  let t = 1000, touchers = 0;
  const p = (phase, q) => ctl.gestes.pointeur({ phase, id: 1, x: q.x, y: q.y, t, genre: 'doigt', bouton: 0 });
  const attendre = ms => { t += ms; ctl.image(t, ms / 1000); };
  const b = {
    camera, ctl, soumis, touchers: () => touchers,
    trame(tic = 600) { ctl.trame(b.vue = lecteur.lire(fabriquerTrame({ carte: CARTE, tic, revele: true, gisements: GISEMENTS, coeurs: [{ x: 1, y: 1, tresor: [40, 12, 0], plafond: [120, 60, 0] }], jetons: { libres: 2 }, j3: { retenue: RETENUE } }))); return b; },
    toucher(x, y) { const q = versEcran(camera, x + 0.5, y + 0.5); p('bas', q); attendre(50); p('haut', q); attendre(50); touchers++; },
    bouton(nom) { touchers++; return ctl.bouton(nom); },
    glisser(a, c) {
      const qa = versEcran(camera, a[0] + 0.5, a[1] + 0.5), qc = versEcran(camera, c[0] + 0.5, c[1] + 0.5);
      p('bas', qa);
      for (let k = 1; k <= 5; k++) { attendre(30); p('bouge', { x: qa.x + (qc.x - qa.x) * k / 5, y: qa.y + (qc.y - qa.y) * k / 5 }); }
      p('haut', qc); attendre(20);
    },
  };
  return b.trame();
}

test('J3-91 (Retenue) : toucher la source, puis [Cueillir], [Récolter] ou [Piller] — 2 touchers, la commande champ par champ', () => {
  for (const [numero, x, y] of [[0, 8, 2], [1, 4, 5]]) {
    for (const [cran, nom] of BOUTONS.entries()) {
      const b = banc();
      b.toucher(x, y);
      assert.equal(b.ctl.etat().feuille?.genre, 'gisement', `gisement ${numero} : la feuille ouverte`);
      assert.ok(b.bouton(nom), `[${nom}] accepté`);
      assert.deepEqual(b.soumis, [{ type: 'retenue', gisement: numero, cran }], `gisement ${numero}, ${nom}`);
      assert.equal(cran, CRANS[nom], 'le cran de la règle');
      assert.ok(b.touchers() <= 2, `${b.touchers()} touchers`);
    }
  }
});

test('J3-91 (Retenue) : rien sans la notion retenue, sans feuille de gisement, ni sur un gisement sans colonie', () => {
  const sans = banc(['appel']);
  sans.toucher(8, 2);
  assert.equal(sans.ctl.etat().feuille?.genre, 'gisement', 'la feuille s\'ouvre');
  for (const nom of BOUTONS) assert.equal(sans.ctl.bouton(nom), false, `[${nom}] refusé sans la notion`);
  assert.deepEqual(sans.soumis, []);
  const rien = banc();
  for (const nom of BOUTONS) assert.equal(rien.ctl.bouton(nom), false, `[${nom}] refusé sans feuille`);
  rien.toucher(8, 5);
  assert.notEqual(rien.ctl.etat().feuille?.genre, 'gisement', 'pas de feuille de Retenue sans colonie');
  for (const nom of BOUTONS) assert.equal(rien.ctl.bouton(nom), false, `[${nom}] refusé hors d'une feuille de gisement`);
  assert.ok(rien.soumis.every(c => c.type !== 'retenue'), 'aucune Retenue');
});

test('J3-91 (Retenue) : l\'Appel sur un gisement à colonie reste au glisser depuis le corps', () => {
  const b = banc();
  b.glisser([3, 2], [8, 2]);
  assert.deepEqual(b.soumis.map(c => c.type), ['appeler'], 'le ruban donne l\'Appel');
  assert.deepEqual([b.soumis[0].x, b.soumis[0].y], [8, 2]);
});

// ---------------------------------------------------------------- lot I2b : Déplacer le cœur (§ 3.3, § 10.B)
// J3-91 (Déplacer le cœur), lot I2b (décision 92 h) : « toucher le cœur, [Déplacer le cœur], toucher la cible, [Confirmer] »,
// 4 touchers (partie 5 § 3.3, table des gestes). Après [Déplacer le cœur], la feuille attend la cible (état transitoire,
// Choix du § 3.3) : le prochain toucher sur une cellule de ton corps est la cible et lance le fantôme
// { type: 'deplacerCoeur', coeur, x, y } (src/logique/commandes.js) ; [Confirmer] la soumet. Le sol qu'un passage relie au
// corps est une cible lui aussi (décisions 230 a et 231 a, lot T3-1) ; un toucher où aucun passage ne mène annule, avec le
// refus écrit dans la feuille (feuille.refus = 'horsCorps'), sans fantôme ni commande. (Forme d'avant : hors du corps.)
// Mutations qui doivent faire échouer ces essais : le bouton accepté sans la notion deplacerCoeur ; la cible sans passage
// acceptée ; le glisser pendant l'attente qui pose un Appel.
const NOTIONS_DEPLACER = ['appel', 'retenue', 'deplacerCoeur'];
function bancFantome(notions = NOTIONS_DEPLACER, carte = CARTE) {
  const lances = [], annules = [], confirmes = [];
  const camera = creerCamera({ largeur: W, hauteur: H });
  redimensionner(camera, 823, 707);
  poserBoite(camera, { cx: 6, cy: 4, rayon: 5 });
  const soumis = [], lecteur = creerLecteur();
  const ctl = creerControle({ camera, notions, soumettre: c => soumis.push(c), lancerFantome: c => lances.push(c), annulerFantome: () => annules.push(1), confirmerFantome: c => confirmes.push(c) });
  let t = 1000, touchers = 0;
  const p = (phase, q) => ctl.gestes.pointeur({ phase, id: 1, x: q.x, y: q.y, t, genre: 'doigt', bouton: 0 });
  const attendre = ms => { t += ms; ctl.image(t, ms / 1000); };
  const b = {
    ctl, soumis, lances, annules, confirmes, touchers: () => touchers,
    trame() { ctl.trame(lecteur.lire(fabriquerTrame({ carte, tic: 600, revele: true, gisements: GISEMENTS, coeurs: [{ x: 1, y: 1, tresor: [40, 12, 0], plafond: [120, 60, 0] }], jetons: { libres: 2 }, j3: { retenue: RETENUE } }))); return b; },
    toucher(x, y) { const q = versEcran(camera, x + 0.5, y + 0.5); p('bas', q); attendre(50); p('haut', q); attendre(50); touchers++; },
    bouton(nom) { touchers++; return ctl.bouton(nom); },
    glisser(a, c) {
      const qa = versEcran(camera, a[0] + 0.5, a[1] + 0.5), qc = versEcran(camera, c[0] + 0.5, c[1] + 0.5);
      p('bas', qa);
      for (let k = 1; k <= 5; k++) { attendre(30); p('bouge', { x: qa.x + (qc.x - qa.x) * k / 5, y: qa.y + (qc.y - qa.y) * k / 5 }); }
      p('haut', qc); attendre(20);
    },
  };
  return b.trame();
}

test('J3-91 (Déplacer le cœur) : toucher le cœur, [Déplacer le cœur], toucher la cible, [Confirmer] — 4 touchers, la commande champ par champ', () => {
  for (const [x, y] of [[3, 2], [2, 3], [4, 1]]) {
    const b = bancFantome();
    b.toucher(1, 1);
    assert.equal(b.ctl.etat().feuille?.genre, 'coeur', 'la feuille du cœur ouverte');
    assert.equal(b.ctl.etat().feuille.rang, 0);
    assert.ok(b.bouton('deplacerCoeur'), '[Déplacer le cœur] accepté');
    assert.equal(b.ctl.etat().feuille?.cible, 'attente', 'la feuille attend la cible');
    assert.equal(b.ctl.etat().fantome, null, 'aucun fantôme avant la cible');
    b.trame();   // une trame passe : l'attente reste
    assert.equal(b.ctl.etat().feuille?.cible, 'attente', 'l\'attente survit à la trame');
    b.toucher(x, y);
    const attendu = { type: 'deplacerCoeur', coeur: 0, x, y };
    assert.deepEqual(b.ctl.etat().fantome, attendu, `le fantôme en attente (${x}, ${y})`);
    assert.deepEqual(b.lances, [attendu], 'lancerFantome appelé une fois');
    assert.equal(b.ctl.etat().feuille?.genre, 'coeur', 'la feuille du cœur reste pour l\'aperçu');
    assert.notEqual(b.ctl.etat().feuille.cible, 'attente', 'l\'attente finie');
    assert.deepEqual(b.soumis, [], 'rien de soumis avant [Confirmer]');
    assert.ok(b.bouton('confirmer'));
    assert.deepEqual(b.soumis, [attendu], 'la commande soumise');
    assert.deepEqual(b.confirmes, [attendu]);
    assert.ok(b.touchers() <= 4, `${b.touchers()} touchers`);
  }
});

// Le sol à droite du mur (x de 8 à 10) est fermé : aucun passage n'y mène
const CLOS = CARTE.map((l, y) => y === 0 || y === H - 1 ? l : `${l.slice(0, 7)}#${l.slice(8)}`);
test('J3-91 (Déplacer le cœur) : un toucher où aucun passage ne mène annule avec le refus écrit ; le sol qu\'un passage relie est une cible (230 a) ; rien sans la notion ni sans feuille du cœur', () => {
  // (refondu au lot T3-1, décisions 230 a et 231 a : le cœur s'envoie plus loin que le corps. Forme d'avant : [8, 4], [7, 1] et [4, 6], du sol nu, étaient refusés « hors du corps »)
  for (const [x, y] of [[8, 4], [7, 1], [4, 6]]) {
    const b = bancFantome(), attendu = { type: 'deplacerCoeur', coeur: 0, x, y };
    b.toucher(1, 1);
    assert.ok(b.bouton('deplacerCoeur'));
    b.toucher(x, y);
    assert.deepEqual([b.ctl.etat().fantome, b.lances, b.ctl.etat().feuille?.refus], [attendu, [attendu], undefined], `(${x}, ${y}) : le sol, une cible`);
  }
  // (refondu à la tâche S1-2c3 : ton corps se vise là où il est dessiné, jusqu'à 1,75 cellule du bord des siennes, décision 163 a ; formes d'avant : la cellule [6, 1], à
  // une cellule et demie du corps, et le mur [0, 0] à son coin, hors de lui)
  for (const [x, y] of [[9, 4], [10, 1], [8, 6]]) {
    const b = bancFantome(NOTIONS_DEPLACER, CLOS);
    b.toucher(1, 1);
    assert.ok(b.bouton('deplacerCoeur'));
    b.toucher(x, y);
    const f = b.ctl.etat().feuille;
    assert.equal(f?.genre, 'coeur', `(${x}, ${y}) : la feuille du cœur reste`);
    assert.equal(f.refus, 'horsCorps', `(${x}, ${y}) : le refus écrit`);
    assert.notEqual(f.cible, 'attente', `(${x}, ${y}) : l'attente annulée`);
    assert.equal(b.ctl.etat().fantome, null, 'aucun fantôme');
    assert.deepEqual(b.lances, []);
    assert.deepEqual(b.soumis, [], 'aucune commande');
    // le toucher suivant est un toucher ordinaire : sur le cœur, la feuille du cœur sans refus
    b.toucher(1, 1);
    assert.equal(b.ctl.etat().feuille?.refus, undefined, 'le refus ne reste pas');
  }
  const sans = bancFantome(['appel', 'retenue']);
  sans.toucher(1, 1);
  assert.equal(sans.ctl.etat().feuille?.genre, 'coeur', 'la feuille du cœur s\'ouvre sans la notion');
  assert.equal(sans.ctl.bouton('deplacerCoeur'), false, 'refusé sans la notion deplacerCoeur');
  assert.equal(sans.ctl.etat().feuille?.cible, undefined);
  const rien = bancFantome();
  assert.equal(rien.ctl.bouton('deplacerCoeur'), false, 'refusé sans feuille');
  rien.toucher(8, 2);
  assert.equal(rien.ctl.bouton('deplacerCoeur'), false, 'refusé sur une autre feuille');
  assert.deepEqual([rien.lances, rien.soumis], [[], []]);
});

test('J3-91 (Déplacer le cœur) : pendant l\'attente de la cible, un glisser ne pose aucun Appel et annule l\'attente', () => {
  const b = bancFantome();
  b.toucher(1, 1);
  assert.ok(b.bouton('deplacerCoeur'));
  b.glisser([3, 2], [8, 2]);
  // refondu (décision 155 b, D1) : le glisser annule l'attente, ferme la feuille et pose son Appel ; ancienne forme :
  //   assert.deepEqual(b.soumis, [], 'aucun Appel');
  assert.deepEqual(b.soumis.map(c => c.type), ['appeler'], 'l\'ordre donné part');
  assert.deepEqual(b.lances, [], 'aucun fantôme');
  assert.notEqual(b.ctl.etat().feuille?.cible, 'attente', 'l\'attente annulée');
  // (ajout après la sonde mutations-i2b, C3 ; refondu, décision 155 b) ancienne forme : le glisser n'était consommé que par
  // l'annulation, la feuille du cœur restait ouverte, sans attente : assert.equal(b.ctl.etat().feuille?.genre, 'coeur', …);
  assert.equal(b.ctl.etat().feuille, null, 'la feuille se ferme avec l\'ordre');
  // sans attente, le même glisser pose l'Appel (non-régression du geste du J2)
  const a = bancFantome();
  a.glisser([3, 2], [8, 2]);
  assert.deepEqual(a.soumis.map(c => c.type), ['appeler']);
});

// J3-88 (objectif), lot I2b : toucher l'objectif abrégé (bouton 'objectif' du contrôle, posé par la page sur l'objectif du
// bandeau) ouvre la fiche de l'objectif des types 7 à 12 en 1 toucher ; le même toucher la ferme. À un objectif d'un autre
// type (champ 44 à 0), rien.
test('J3-88 (objectif) : toucher l\'objectif abrégé ouvre et ferme la fiche des types 7 à 12 ; rien hors de l\'acte II', () => {
  const ouvrir = objectifActe => {
    const camera = creerCamera({ largeur: W, hauteur: H });
    redimensionner(camera, 823, 707); poserBoite(camera, { cx: 6, cy: 4, rayon: 5 });
    const ctl = creerControle({ camera, notions: NOTIONS_DEPLACER, soumettre: () => {} });
    ctl.trame(creerLecteur().lire(fabriquerTrame({ carte: CARTE, tic: 600, revele: true, coeurs: [{ x: 1, y: 1 }], j3: { objectifActe } })));
    return ctl;
  };
  for (const type of [7, 8, 9, 10, 11, 12]) {
    const ctl = ouvrir([type, 500, 0, 10, 0, 0, 0, 3600]);
    assert.equal(ctl.bouton('objectif'), true, `type ${type} : accepté`);
    assert.equal(ctl.etat().feuille?.genre, 'objectif', `type ${type} : la fiche ouverte`);
    assert.equal(ctl.bouton('objectif'), true);
    assert.equal(ctl.etat().feuille, null, `type ${type} : le même toucher la ferme`);
  }
  const ctl = ouvrir([0, 0, 0, 0, 0, 0, 0, 0]);
  assert.equal(ctl.bouton('objectif'), false, 'aucun objectif de l\'acte II : refusé');
  assert.equal(ctl.etat().feuille, null);
});

// ---------------------------------------------------------------- lot I3 : vouer, Sphincter, Soin (§ 3.1, § 10.B)
// J3-91, lot I3 : « toucher le site, la carte, [Confirmer] » (vouer, 3 touchers) ; « toucher l'organe, [Fermer] ou
// [Ouvrir], [Confirmer] » (Sphincter, 3) ; « [Nourrir d'abord] sur la feuille d'un site ou d'un germe » (Soin, 2). vouer,
// fermer et ouvrir sont des actes à fantôme (§ 3.1) : la carte ou [Fermer] lance le fantôme, [Confirmer] soumet. Le Soin
// est un Appel de soin (partie 3 § 2.8 : `appeler {typeAppel: 'soin'}` sur une cellule du corps) : sa cible est la cellule
// du corps de la structure du site (champ 4 au rang de la ligne du champ 15 qui porte la piste et le type du site) la plus
// proche de la place du site (x, y du champ 41), à égalité le plus petit indice ; pour un site sans piste, la place du
// site si c'est une cellule du corps (Choix du lot I3 : la trame ne porte pas l'empreinte d'un site). Sans cellule, ou
// sans jeton libre, [Nourrir d'abord] est grisé et ne soumet rien.
// Mutations qui doivent faire échouer ces essais : la carte acceptée sans la notion de sa vocation ; [Fermer] sur un
// Sphincter fermé ; la cible du Soin prise à la place du site hors du corps.
const TS = { pont: 3, delta: 1 };
// [piste, type, x, y, maturité, vocation, état, construit, c1, c2, c3, s1, s2, s3, fin du verrou, drapeaux]
const SITES_GESTES = [
  [4, TS.pont, 6, 5, 4, 0, 0, 0, 0, 0, 0, 0, 0, 0, -1, 0],            // 0 : germe sur le Pont 4 (hors du corps)
  [2, TS.delta, 9, 3, 10, 0, 1, 0, 1, 4, 0, 930, 610, 0, -1, 0],      // 1 : mûr, Citerne et Bouche
  [6, TS.pont, 7, 6, 10, 2, 3, 1000, 2, 0, 0, 810, 0, 0, -1, 0],      // 2 : Sphincter actif, ouvert
  [7, TS.pont, 10, 4, 10, 2, 3, 1000, 2, 0, 0, 810, 0, 0, -1, 1],     // 3 : Sphincter actif, fermé
  [-1, TS.pont, 2, 2, 3, 0, 0, 0, 0, 0, 0, 0, 0, 0, -1, 0],           // 4 : germe fabriqué, sa place dans le corps
  [-1, TS.pont, 9, 6, 3, 0, 0, 0, 0, 0, 0, 0, 0, 0, -1, 0],           // 5 : germe fabriqué, sa place hors du corps
];
// le Pont 4 au champ 15 (ligne 0) ; ses cellules au champ 4 (rang 1) : (3, 2), (4, 2), (4, 1)
const PONT4 = new Set([2 * W + 3, 2 * W + 4, 1 * W + 4]);
const NOTIONS_SITES = ['appel', 'citerne', 'bouche', 'sphincter', 'soin'];
function bancSites(notions = NOTIONS_SITES, { libres = 2 } = {}) {
  const b = bancFantome(notions);
  // (corrigé avant le code, lot I3 : le bouton de bancFantome ne passe pas k, la carte de vouer ; forme d'avant : le
  // bouton de bancFantome, « bouton(nom) { touchers++; return ctl.bouton(nom); } », gardé tel quel)
  let ajout = 0;
  const avant = b.touchers;
  b.touchers = () => avant() + ajout;
  b.bouton = (nom, k) => { ajout++; return k === undefined ? b.ctl.bouton(nom) : b.ctl.bouton(nom, k); };
  b.trame = () => {
    b.ctl.trame(creerLecteur().lire(fabriquerTrame({
      carte: CARTE, tic: 600, revele: true, gisements: GISEMENTS, coeurs: [{ x: 1, y: 1, tresor: [40, 12, 0], plafond: [120, 60, 0] }], jetons: { libres },
      structures: [{ numero: 4, t: 'pont', x: 4, y: 2 }], structure: (x, y, i) => (PONT4.has(i) ? 1 : 0), j3: { retenue: RETENUE, sitesOrgane: SITES_GESTES },
    })));
    return b;
  };
  return b.trame();
}

test('J3-91 (vouer) : toucher le site, la carte, [Confirmer] — 3 touchers, la commande champ par champ', () => {
  for (const [k, carte] of [[0, 'citerne'], [1, 'bouche']]) {
    const b = bancSites();
    b.toucher(9, 3);
    const f = b.ctl.etat().feuille;
    assert.deepEqual([f?.genre, f?.numero], ['site', 1], 'la feuille du site mûr');
    assert.ok(b.bouton('vouer', k), `la carte ${k}`);
    const attendu = { type: 'vouer', site: 1, carte };
    assert.deepEqual(b.ctl.etat().fantome, attendu, 'le fantôme du vœu');
    assert.deepEqual(b.lances, [attendu]);
    assert.deepEqual(b.soumis, [], 'rien avant [Confirmer]');
    assert.ok(b.bouton('confirmer'));
    assert.deepEqual(b.soumis, [attendu]);
    assert.ok(b.touchers() <= 3, `${b.touchers()} touchers`);
  }
});

test('J3-91 (vouer) : rien sans la notion de la vocation, hors d\'un site mûr, ni pour une carte absente', () => {
  const sans = bancSites(['appel', 'bouche']);
  sans.toucher(9, 3);
  assert.equal(sans.ctl.bouton('vouer', 0), false, 'Citerne refusée sans la notion citerne');
  assert.ok(sans.ctl.bouton('vouer', 1), 'Bouche acceptée avec la notion bouche');
  const b = bancSites();
  b.toucher(9, 3);
  for (const k of [2, -1, 3, undefined, 0.5]) assert.equal(b.ctl.bouton('vouer', k), false, `carte ${k}`);
  b.toucher(0, 0); b.toucher(6, 5);
  assert.deepEqual([b.ctl.etat().feuille?.genre, b.ctl.etat().feuille?.numero], ['site', 0], 'la feuille du germe');
  assert.equal(b.ctl.bouton('vouer', 0), false, 'un germe n\'a pas de carte');
  const rien = bancSites();
  assert.equal(rien.ctl.bouton('vouer', 0), false, 'sans feuille');
  assert.deepEqual([sans.soumis, b.soumis, b.lances, rien.lances], [[], [], [], []]);
});

test('J3-91 (Sphincter) : toucher l\'organe, [Fermer] ou [Ouvrir], [Confirmer] — 3 touchers ; [Fermer] sur un Sphincter fermé refusé', () => {
  for (const [x, y, site, nom, type] of [[7, 6, 2, 'fermerSphincter', 'fermer'], [10, 4, 3, 'ouvrirSphincter', 'ouvrir']]) {
    const b = bancSites();
    b.toucher(x, y);
    assert.deepEqual([b.ctl.etat().feuille?.genre, b.ctl.etat().feuille?.numero], ['organe', site], 'la feuille de l\'organe');
    assert.equal(b.ctl.bouton(nom === 'fermerSphincter' ? 'ouvrirSphincter' : 'fermerSphincter'), false, 'l\'autre bascule refusée');
    assert.ok(b.bouton(nom));
    const attendu = { type, site };
    assert.deepEqual(b.lances, [attendu]);
    assert.ok(b.bouton('confirmer'));
    assert.deepEqual(b.soumis, [attendu]);
    assert.ok(b.touchers() <= 3, `${b.touchers()} touchers`);
  }
  const sans = bancSites(['appel', 'citerne']);
  sans.toucher(7, 6);
  assert.equal(sans.ctl.bouton('fermerSphincter'), false, 'sans la notion sphincter');
  assert.deepEqual(sans.lances, []);
});

test('J3-91 (Soin) : [Nourrir d\'abord] sur la feuille d\'un site — 2 touchers ; la cible est une cellule du corps de la structure du site', () => {
  for (const [x, y, cible] of [[6, 5, [4, 2]], [2, 2, [2, 2]]]) {
    const b = bancSites();
    b.toucher(x, y);
    assert.equal(b.ctl.etat().feuille?.genre, 'site', `(${x}, ${y}) : la feuille du site`);
    assert.ok(b.bouton('nourrir'), '[Nourrir d\'abord] accepté');
    assert.deepEqual(b.soumis, [{ type: 'appeler', typeAppel: 'soin', x: cible[0], y: cible[1] }], `(${x}, ${y})`);
    assert.deepEqual(b.lances, [], 'sans fantôme');
    assert.ok(b.touchers() <= 2, `${b.touchers()} touchers`);
  }
  // un site sans piste dont la place est hors du corps, sans jeton libre, sans la notion : rien
  const hors = bancSites();
  hors.toucher(9, 6);
  assert.equal(hors.ctl.etat().feuille?.numero, 5);
  assert.equal(hors.ctl.bouton('nourrir'), false, 'aucune cellule du corps');
  const sansJeton = bancSites(NOTIONS_SITES, { libres: 0 });
  sansJeton.toucher(6, 5);
  assert.equal(sansJeton.ctl.bouton('nourrir'), false, 'sans jeton libre');
  const sans = bancSites(['appel', 'citerne']);
  sans.toucher(6, 5);
  assert.equal(sans.ctl.bouton('nourrir'), false, 'sans la notion soin');
  assert.deepEqual([hors.soumis, sansJeton.soumis, sans.soumis], [[], [], []]);
});

// Ajout après la sonde mutations-i3 (S2 survivait : le germe de SITES_GESTES n'a pas de carte, et l'essai plus haut ne
// voyait que « carte absente ») : un germe dont la ligne du champ 41 porte des cartes (sites-organe.js garde les cartes
// d'un site non voué à chaque pouls) n'est pas voué non plus — vouer attend un site mûr (partie 3 § 5).
test('J3-91 (vouer) : un germe qui porte des cartes au champ 41 est refusé', () => {
  const avant = [...SITES_GESTES[0]];
  SITES_GESTES[0] = [4, TS.pont, 6, 5, 4, 0, 0, 0, 1, 4, 0, 500, 400, 0, -1, 0];   // germe, Citerne et Bouche en cartes
  try {
    const b = bancSites();
    b.toucher(6, 5);
    assert.deepEqual([b.ctl.etat().feuille?.genre, b.ctl.etat().feuille?.numero], ['site', 0], 'la feuille du germe');
    assert.equal(b.ctl.bouton('vouer', 0), false, 'germe : vouer refusé');
    assert.deepEqual([b.soumis, b.lances], [[], []]);
  } finally { SITES_GESTES[0] = avant; }
});

// ---------------------------------------------------------------- corrections après contre-épreuve (contre-i3.md)
// D1 (majeur) : la feuille suit sa ligne du champ 41 (lot-i3.md § 1.2, controle.js, trame) — une feuille ouverte sur un
// site mûr devient celle de l'organe, mêmes ligne et piste, quand la ligne passe à l'état 2 (voué, en construction) ; elle
// se ferme quand la piste de sa ligne change (une autre structure a pris la ligne), et quand la ligne se vide.
// Mutations qui doivent faire échouer cet essai : C5 (le passage de « site » à « organe » ôté) et C6 (la fermeture au
// changement de piste ôtée), toutes deux dans tools/sondes/mutations-i3.mjs.
test('J3-88 (suivi, contre-i3 D1) : la feuille d\'un site mûr devient celle de l\'organe quand il est voué, et se ferme quand sa piste change', () => {
  const avant = [...SITES_GESTES[1]];
  try {
    const b = bancSites();
    b.toucher(9, 3);
    const f0 = b.ctl.etat().feuille;
    assert.deepEqual([f0?.genre, f0?.numero, f0?.piste], ['site', 1, 2], 'la feuille du site mûr, ligne 1, piste 2');
    // la ligne 1 vouée Citerne : état 2 (construction), vocation 1, construit 120 ‰, cartes effacées
    SITES_GESTES[1] = [2, TS.delta, 9, 3, 10, 1, 2, 120, 0, 0, 0, 0, 0, 0, -1, 0];
    b.trame();
    const f1 = b.ctl.etat().feuille;
    assert.deepEqual([f1?.genre, f1?.numero, f1?.piste], ['organe', 1, 2], 'vouée : la feuille de l\'organe, même ligne, même piste');
    // la même ligne, une autre piste (la Citerne disparue, une autre structure sur la ligne) : la feuille se ferme
    SITES_GESTES[1] = [5, TS.delta, 9, 3, 10, 1, 2, 120, 0, 0, 0, 0, 0, 0, -1, 0];
    b.trame();
    assert.equal(b.ctl.etat().feuille, null, 'piste changée : la feuille se ferme');
    // une feuille d'organe ouverte, puis la ligne vidée : la feuille se ferme aussi
    SITES_GESTES[1] = [2, TS.delta, 9, 3, 10, 1, 2, 120, 0, 0, 0, 0, 0, 0, -1, 0];
    const c = bancSites();
    c.toucher(9, 3);
    assert.deepEqual([c.ctl.etat().feuille?.genre, c.ctl.etat().feuille?.numero], ['organe', 1]);
    SITES_GESTES[1] = [-1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
    c.trame();
    assert.equal(c.ctl.etat().feuille, null, 'ligne vide : la feuille se ferme');
    assert.deepEqual([b.soumis, b.lances, c.soumis, c.lances], [[], [], [], []], 'le suivi ne soumet ni ne lance rien');
  } finally { SITES_GESTES[1] = avant; }
});

// m1 : deux gardes écrites au § 1.2 de lot-i3.md — [Fermer] et [Ouvrir] ne passent que pour un Sphincter actif (un
// Sphincter en construction, état 2, est refusé ; la logique le refuse aussi, « invalide ») ; [Nourrir d'abord] est
// refusé sur un site déjà soigné (drapeau SG_SOIN du champ 41). Mutations qui doivent faire échouer cet essai : C9 (l'état
// actif ôté de la garde du Sphincter) et C10 (le soin en cours ôté de la garde de [Nourrir d'abord]).
test('J3-91 (gardes, contre-i3 m1) : [Fermer] et [Ouvrir] refusés sur un Sphincter en construction ; [Nourrir d\'abord] refusé sur un site déjà soigné', () => {
  const avant2 = [...SITES_GESTES[2]], avant0 = [...SITES_GESTES[0]];
  try {
    SITES_GESTES[2] = [6, TS.pont, 7, 6, 10, 2, 2, 400, 0, 0, 0, 0, 0, 0, -1, 0];   // Sphincter en construction, ouvert
    const b = bancSites();
    b.toucher(7, 6);
    assert.deepEqual([b.ctl.etat().feuille?.genre, b.ctl.etat().feuille?.numero], ['organe', 2], 'la feuille de l\'organe');
    assert.equal(b.ctl.bouton('fermerSphincter'), false, 'en construction : [Fermer] refusé');
    assert.equal(b.ctl.bouton('ouvrirSphincter'), false, 'en construction : [Ouvrir] refusé');
    assert.deepEqual([b.soumis, b.lances], [[], []]);
    SITES_GESTES[0] = [4, TS.pont, 6, 5, 4, 0, 0, 0, 0, 0, 0, 0, 0, 0, -1, 2];        // germe du Pont 4, déjà soigné (SG_SOIN)
    const s = bancSites();
    s.toucher(6, 5);
    assert.deepEqual([s.ctl.etat().feuille?.genre, s.ctl.etat().feuille?.numero], ['site', 0], 'la feuille du germe');
    assert.equal(s.ctl.bouton('nourrir'), false, 'déjà soigné : [Nourrir d\'abord] refusé');
    assert.deepEqual([s.soumis, s.lances], [[], []]);
  } finally { SITES_GESTES[2] = avant2; SITES_GESTES[0] = avant0; }
});

// ---------------------------------------------------------------- lot I3b (décision 106 h)
// n1 de la seconde contre-épreuve d'I3 (contre-i3-b.md § 2) : la feuille d'un site mûr reste celle du site tant que sa
// ligne du champ 41 reste mûre. L'essai de D1 passe tout de suite à une trame où la ligne est vouée ; aucun essai ne jouait
// une trame sans changement sous une feuille ouverte. Ici : le toucher, une trame identique, la feuille toujours
// ['site', 1, 2], puis [Vouer] accepté après cette trame. Mutation qui doit faire échouer l'essai : X1
// (`l.etat <= ETATS_SITE.mur` → `l.etat < ETATS_SITE.mur` dans le suivi de controle.js, le site mûr passé à « organe »),
// dans tools/sondes/mutations-i3b.mjs.
test('J3-88 (suivi, contre-i3-b n1) : une trame sans changement laisse la feuille d\'un site mûr à « site », et [Vouer] passe après elle', () => {
  const b = bancSites();
  b.toucher(9, 3);
  b.trame();
  const f = b.ctl.etat().feuille;
  assert.deepEqual([f?.genre, f?.numero, f?.piste], ['site', 1, 2], 'la ligne reste mûre : la feuille reste celle du site');
  b.trame();
  assert.ok(b.bouton('vouer', 0), '[Vouer] accepté après deux trames sans changement');
  assert.deepEqual(b.lances, [{ type: 'vouer', site: 1, carte: 'citerne' }]);
});

// Décision 96 (g) : la cible de Déplacer le cœur s'aimante à la cellule du corps la plus proche à 14 px (AIMANT_DOIGT),
// comme l'Appel. Essai sur un couloir du corps d'une case de large, au palier × 1 (la boîte de 50 cellules dans l'écran
// de 823 × 707 : une cellule y fait environ 7 px) : 13 touchers en travers du couloir, de −12 à +12 px par pas de 2 px,
// sur un couloir horizontal (écart en y) et sur un couloir vertical (écart en x). Seuil : au moins 12 sur 13 lancent le
// fantôme du déplacement sur la cellule du couloir sous le doigt (la cellule du couloir la plus proche du toucher). Un
// toucher à 30 px du couloir reste hors du corps (refus écrit). Mutation qui doit faire échouer l'essai : l'aimant ôté
// (la cible prise sous le doigt seulement, comme avant la décision 96 g).
const CW = 104, CH = 104;
const COULOIRS = Array.from({ length: CH }, (_, y) => Array.from({ length: CW }, (_, x) => (x === 0 || y === 0 || x === CW - 1 || y === CH - 1 ? '#'
  : (y === 52 && x >= 20 && x <= 90) || (x === 30 && y >= 20 && y <= 90) ? '1' : '.')).join(''));
function bancCouloirs() {
  const camera = creerCamera({ largeur: CW, hauteur: CH });
  redimensionner(camera, 823, 707);
  poserBoite(camera, { cx: 52, cy: 52, rayon: 50 });
  const lances = [], ctl = creerControle({ camera, notions: NOTIONS_DEPLACER, soumettre: () => {}, lancerFantome: c => lances.push(c), annulerFantome: () => {} });
  ctl.trame(creerLecteur().lire(fabriquerTrame({ carte: COULOIRS, tic: 600, revele: true, coeurs: [{ x: 50, y: 52, tresor: [40, 0, 0], plafond: [120, 0, 0] }], jetons: { libres: 2 } })));
  let t = 1000;
  const p = (phase, q) => ctl.gestes.pointeur({ phase, id: 1, x: q.x, y: q.y, t, genre: 'doigt', bouton: 0 });
  const toucherEcran = q => { p('bas', q); t += 50; ctl.image(t, 0.05); p('haut', q); t += 50; ctl.image(t, 0.05); };
  return { camera, ctl, lances, toucherEcran, toucher: (x, y, dx = 0, dy = 0) => { const q = versEcran(camera, x + 0.5, y + 0.5); toucherEcran({ x: q.x + dx, y: q.y + dy }); } };
}
test('J3-91 (Déplacer le cœur, décision 96 g) : la cible s\'aimante au corps à 14 px — couloir d\'une case, ± 12 px, au moins 12 sur 13', () => {
  const b0 = bancCouloirs();
  assert.ok(b0.camera.echelle < 8, `palier × 1 : ${b0.camera.echelle} px par cellule`);
  for (const [nom, x, y, ex, ey] of [['horizontal', 70, 52, 0, 1], ['vertical', 30, 70, 1, 0]]) {
    let justes = 0;
    for (let k = -6; k <= 6; k++) {
      const b = bancCouloirs();
      b.toucher(50, 52);
      assert.equal(b.ctl.etat().feuille?.genre, 'coeur', 'la feuille du cœur');
      assert.ok(b.ctl.bouton('deplacerCoeur'));
      b.toucher(x, y, 2 * k * ex, 2 * k * ey);
      const f = b.ctl.etat().fantome;
      if (f && f.type === 'deplacerCoeur' && f.x === x && f.y === y) justes++;
    }
    assert.ok(justes >= 12, `couloir ${nom} : ${justes} sur 13 touchers lancent le déplacement sur la cellule du couloir`);
    // à 30 px du couloir, l'aimant n'attire plus : la cible est le sol touché (refondu au lot T3-1, décision 230 a ; forme d'avant : aucun fantôme, le refus « hors du corps »)
    const loin = bancCouloirs();
    loin.toucher(50, 52); loin.ctl.bouton('deplacerCoeur');
    const q = versEcran(loin.camera, x + 0.5, y + 0.5), sol = versMonde(loin.camera, q.x + 30 * ex, q.y + 30 * ey);
    loin.toucher(x, y, 30 * ex, 30 * ey);
    assert.deepEqual(loin.ctl.etat().fantome, { type: 'deplacerCoeur', coeur: 0, x: Math.floor(sol.x), y: Math.floor(sol.y) }, `couloir ${nom}, 30 px : le sol sous le doigt`);
    assert.ok(Math.abs(Math.floor(sol.x) - x) + Math.abs(Math.floor(sol.y) - y) >= 3, 'hors du corps');
  }
});

// Décision 120 (b) (lot L2-5) : l'aimant de 96 (g) est adopté, y compris sur un mur ; à égalité de distance, la cellule de
// plus petit indice (Choix du lot I3b, gardé par aucun essai : M4 de contre-i3b.md, `c < meilleure` → `c > meilleure`,
// survivait, m2). Deux couloirs parallèles du corps séparés d'une case vide, verticaux (x = 30 et x = 32) puis horizontaux
// (y = 60 et y = 62) : un point au milieu de la case vide est à égale distance (0,5 cellule) des deux couloirs ; la cible
// est la cellule du couloir de plus petit indice (x = 30 ; y = 60). Par celluleCorpsAimantee (selection.js) et par le geste
// de Déplacer le cœur au contrôle (palier × 1, toucher sans bruit au point d'égalité). Mutation qui doit faire échouer
// l'essai : M4 (tools/sondes/mutations-l25.mjs).
const EGAL = Array.from({ length: CH }, (_, y) => Array.from({ length: CW }, (_, x) => (x === 0 || y === 0 || x === CW - 1 || y === CH - 1 ? '#'
  : ((x === 30 || x === 32) && y >= 20 && y <= 50) || ((y === 60 || y === 62) && x >= 40 && x <= 90) || (y === 50 && x >= 30 && x <= 40) || (x === 40 && y >= 50 && y <= 62) ? '1' : '.')).join(''));
test('J3-91 (aimant, décision 120 b) : à égalité de distance entre deux couloirs, la cible est la cellule de plus petit indice', async () => {
  const { celluleCorpsAimantee } = await import('../src/interface/selection.js');
  const vue = creerLecteur().lire(fabriquerTrame({ carte: EGAL, tic: 600, revele: true, coeurs: [{ x: 31, y: 50, tresor: [40, 0, 0], plafond: [120, 0, 0] }], jetons: { libres: 2 } }));
  const W = vue.W;
  assert.equal(vue.proprio[40 * W + 31] === 1, false, 'la case entre les deux couloirs verticaux est vide');
  assert.equal(vue.proprio[61 * W + 60] === 1, false, 'la case entre les deux couloirs horizontaux est vide');
  // verticaux : (31,5 ; 40,5) à 0,5 de (30, 40) et de (32, 40) ; horizontaux : (60,5 ; 61,5) à 0,5 de (60, 60) et de (60, 62)
  assert.equal(celluleCorpsAimantee(vue, 31.5, 40.5, 7, 14), 40 * W + 30, 'couloirs verticaux : x = 30, le plus petit indice');
  assert.equal(celluleCorpsAimantee(vue, 60.5, 61.5, 7, 14), 60 * W + 60, 'couloirs horizontaux : y = 60, le plus petit indice');
  // au contrôle : le geste de Déplacer le cœur, toucher sans bruit au point d'égalité
  for (const [px, py, ex, ey] of [[31.5, 40.5, 30, 40], [60.5, 61.5, 60, 60]]) {
    const camera = creerCamera({ largeur: CW, hauteur: CH });
    redimensionner(camera, 823, 707);
    poserBoite(camera, { cx: 52, cy: 52, rayon: 50 });
    const lances = [], ctl = creerControle({ camera, notions: NOTIONS_DEPLACER, soumettre: () => {}, lancerFantome: c => lances.push(c), annulerFantome: () => {} });
    ctl.trame(creerLecteur().lire(fabriquerTrame({ carte: EGAL, tic: 600, revele: true, coeurs: [{ x: 31, y: 50, tresor: [40, 0, 0], plafond: [120, 0, 0] }], jetons: { libres: 2 } })));
    let t = 1000;
    const toucherEcran = q => { for (const phase of ['bas', 'haut']) { ctl.gestes.pointeur({ phase, id: 1, x: q.x, y: q.y, t, genre: 'doigt', bouton: 0 }); t += 50; ctl.image(t, 0.05); } };
    toucherEcran(versEcran(camera, 31.5, 50.5));
    assert.equal(ctl.etat().feuille?.genre, 'coeur', 'la feuille du cœur');
    assert.ok(ctl.bouton('deplacerCoeur'));
    toucherEcran(versEcran(camera, px, py));
    const f = ctl.etat().fantome;
    assert.deepEqual(f && [f.type, f.x, f.y], ['deplacerCoeur', ex, ey], `toucher en (${px} ; ${py}) : la cellule (${ex}, ${ey})`);
  }
});

// (Lot P1 du J3, décision 122 d) La cible bruitée ou aimantée de Déplacer le cœur ne tombe jamais sur une cellule que la
// logique refuse (« cible invalide », commandes.js deplacerCoeur, alors : une cellule que le cœur n'atteint pas dans son corps,
// coeur.js distanceDansCorps — huit voisines, une diagonale fermée par un coin de mur ou d'un autre organisme). Vu à la
// sonde dedale-ecran-l24, graine 9, tic 6 180 (lot L2-5). L'aimant garde la cellule valide la plus proche ; sans elle, le
// refus écrit « hors du corps ». (Lot T3-1, décision 230 a : le fragment est un sol comme un autre ; le doigt posé sur lui y
// envoie le cœur, qui attendra que le corps y mène. Forme d'avant : (51,5 ; 55,5), aucun fantôme.) Carte : le corps sur la rangée y = 52 (x de 40 à 60, le cœur en (50, 52)) ; un fragment
// détaché en y = 55 (x de 48 à 54 ; deux rangées vides entre eux) ; une cellule (61, 53) reliée à (60, 52) par la seule
// diagonale, fermée par le mur en (61, 52).
const FRAG = Array.from({ length: CH }, (_, y) => Array.from({ length: CW }, (_, x) => (x === 0 || y === 0 || x === CW - 1 || y === CH - 1 || (x === 61 && y === 52) ? '#'
  : (y === 52 && x >= 40 && x <= 60) || (y === 55 && x >= 48 && x <= 54) || (x === 61 && y === 53) ? '1' : '.')).join(''));
const trameFrag = () => creerLecteur().lire(fabriquerTrame({ carte: FRAG, tic: 600, revele: true, coeurs: [{ x: 50, y: 52, tresor: [40, 0, 0], plafond: [120, 0, 0] }], jetons: { libres: 2 } }));
test('décision 122 (d) : la cible aimantée de Déplacer le cœur reste dans la part du corps que le cœur atteint (fragment détaché, coin de mur)', async () => {
  const { celluleCorpsAimantee } = await import('../src/interface/selection.js');
  const vue = trameFrag(), W = vue.W, coeur = 52 * W + 50;
  assert.equal(vue.proprio[55 * W + 51], 1, 'le fragment est au joueur');
  assert.equal(vue.proprio[53 * W + 61], 1, 'la cellule du coin est au joueur');
  // le point à 0,8 cellule du fragment et à 1,2 cellule du corps (8,4 px au palier de 7 px) : le corps, pas le fragment
  assert.equal(celluleCorpsAimantee(vue, 51.5, 54.2, 7, 14, coeur), 52 * W + 51, 'près du fragment : la cellule du corps la plus proche');
  // sur le fragment, à 2,5 cellules du corps (17,5 px, au-delà des 14 px de l'aimant) : aucune cellule valide
  assert.equal(celluleCorpsAimantee(vue, 51.5, 55.5, 7, 14, coeur), -1, 'sur le fragment, loin du corps : rien');
  // sur la cellule du coin : (60, 52), à 0,71 cellule, la plus proche que le cœur atteint
  assert.equal(celluleCorpsAimantee(vue, 61.5, 53.5, 7, 14, coeur), 52 * W + 60, 'au coin de mur : la cellule du corps voisine');
  // une cellule valide sous le doigt reste la cible
  assert.equal(celluleCorpsAimantee(vue, 45.5, 52.5, 7, 14, coeur), 52 * W + 45);
  // au contrôle : le geste, palier × 1, toucher au centre de la cellule
  for (const [px, py, attendu] of [[61.5, 53.5, [60, 52]], [51.5, 54.2, [51, 52]], [51.5, 55.5, [51, 55]]]) {
    const camera = creerCamera({ largeur: CW, hauteur: CH });
    redimensionner(camera, 823, 707);
    poserBoite(camera, { cx: 52, cy: 52, rayon: 50 });
    const ctl = creerControle({ camera, notions: NOTIONS_DEPLACER, soumettre: () => {}, lancerFantome: () => {}, annulerFantome: () => {} });
    ctl.trame(trameFrag());
    let t = 1000;
    const toucherEcran = q => { for (const phase of ['bas', 'haut']) { ctl.gestes.pointeur({ phase, id: 1, x: q.x, y: q.y, t, genre: 'doigt', bouton: 0 }); t += 50; ctl.image(t, 0.05); } };
    toucherEcran(versEcran(camera, 50.5, 52.5));
    assert.equal(ctl.etat().feuille?.genre, 'coeur', 'la feuille du cœur');
    assert.ok(ctl.bouton('deplacerCoeur'));
    toucherEcran(versEcran(camera, px, py));
    const f = ctl.etat().fantome;
    assert.deepEqual(f && [f.type, f.x, f.y], ['deplacerCoeur', ...attendu], `(${px} ; ${py}) : la cellule (${attendu})`);
  }
});

test('S1-01 (sprint S1, lot S1-1d) : le cran choisi de la Retenue se voit à l\'image qui suit, avant la trame du tic suivant (banc des gestes, Carmin : retour au tic 1) ; une trame plus tard, la feuille redit le cran de la logique', () => {
  const b = banc(), tenu = () => feuilleDe(b.vue, b.ctl.etat().feuille, { notions: ['appel', 'retenue'] }).decisions.filter(d => d.tenu).map(d => d.nom);
  b.toucher(8, 2); const avant = tenu(), autre = BOUTONS.find(n => n !== avant[0]);
  assert.equal(avant.length, 1); assert.ok(b.bouton(autre)); assert.deepEqual(tenu(), [autre]);
  b.trame(); assert.deepEqual(tenu(), [autre], 'la même trame, en pause : le choix reste');
  b.trame(601); assert.deepEqual(tenu(), avant, 'la trame suivante dit ce que la logique a fait');
});
