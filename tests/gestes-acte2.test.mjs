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
import { creerCamera, redimensionner, poserBoite, versEcran } from '../src/interface/camera.js';
import { creerControle } from '../src/interface/controle.js';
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
    trame() { ctl.trame(lecteur.lire(fabriquerTrame({ carte: CARTE, tic: 600, revele: true, gisements: GISEMENTS, coeurs: [{ x: 1, y: 1, tresor: [40, 12, 0], plafond: [120, 60, 0] }], jetons: { libres: 2 }, j3: { retenue: RETENUE } }))); return b; },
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
// { type: 'deplacerCoeur', coeur, x, y } (src/logique/commandes.js) ; [Confirmer] la soumet. Un toucher hors du corps
// annule, avec le refus « hors du corps » écrit dans la feuille (feuille.refus = 'horsCorps'), sans fantôme ni commande.
// Mutations qui doivent faire échouer ces essais : le bouton accepté sans la notion deplacerCoeur ; la cible hors du corps
// acceptée ; le glisser pendant l'attente qui pose un Appel.
const NOTIONS_DEPLACER = ['appel', 'retenue', 'deplacerCoeur'];
function bancFantome(notions = NOTIONS_DEPLACER) {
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
    trame() { ctl.trame(lecteur.lire(fabriquerTrame({ carte: CARTE, tic: 600, revele: true, gisements: GISEMENTS, coeurs: [{ x: 1, y: 1, tresor: [40, 12, 0], plafond: [120, 60, 0] }], jetons: { libres: 2 }, j3: { retenue: RETENUE } }))); return b; },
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

test('J3-91 (Déplacer le cœur) : un toucher hors du corps annule avec le refus « hors du corps » ; rien sans la notion ni sans feuille du cœur', () => {
  for (const [x, y] of [[8, 4], [6, 1], [0, 0]]) {
    const b = bancFantome();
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
  assert.deepEqual(b.soumis, [], 'aucun Appel');
  assert.deepEqual(b.lances, [], 'aucun fantôme');
  assert.notEqual(b.ctl.etat().feuille?.cible, 'attente', 'l\'attente annulée');
  // (ajout après la sonde mutations-i2b, C3) le glisser n'est consommé que par l'annulation : la feuille du cœur reste
  // ouverte, sans attente (le geste ordinaire l'aurait fermée)
  assert.equal(b.ctl.etat().feuille?.genre, 'coeur', 'la feuille du cœur reste ouverte');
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
