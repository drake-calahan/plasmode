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
