// Le portrait du J2 (cahier du jalon 2, § 5.7 ; lot I, tâche I2) : paliers [1, 3, 4] en portrait (le paysage garde
// [1, 1,5, 2]), loupe de sélection × 3 en portrait, disposition de la révision 3 (bandeau au-dessus du disque, la rangée
// Lentille, Pouls et Lame à gauche, + et − à droite, Temps dessous, la feuille du bas dans les 344 px restants). Le J1
// garde ses paliers en portrait : la caméra suit le J2 quand elle est créée avec `j2`.
import test from 'node:test';
import assert from 'node:assert/strict';
import { creerCamera, redimensionner, poserBoite, echellePalier, changerPalier, palierProche, animer, versEcran, PALIERS, PALIERS_PORTRAIT, paliersDe } from '../src/interface/camera.js';
import { creerControle, LOUPE_FACTEUR, LOUPE_FACTEUR_PORTRAIT, HAUTEUR_FEUILLE, HAUTEUR_FEUILLE_PORTRAIT, facteurLoupe } from '../src/interface/controle.js';
import { disposition, BOUTON } from '../src/interface/hud.js';
import { creerLecteur } from '../src/interface/lecteur-trame.js';
import { trameEveil, segment } from './aides/eveil-trame.mjs';

const proche = (a, b, e = 1e-9, quoi = '') => assert.ok(Math.abs(a - b) <= e, `${quoi} ${a} au lieu de ${b}`);
const BOITE = { cx: 52, cy: 52, rayon: 50 };
function camera(L, H, { j2 = true, boite = BOITE } = {}) {
  const d = disposition(L, H, { j2 }), c = creerCamera({ largeur: 104, hauteur: 104, j2 });
  redimensionner(c, L, H, d.marges);
  return { c: poserBoite(c, boite), d };
}
const finir = c => { for (let i = 0; i < 100 && c.cible; i++) animer(c, 0.1); return c; };

test('portrait : les paliers [1, 3, 4] (3,69, 11,07 et 14,76 px à Éveil), le paysage garde [1, 1,5, 2]', () => {
  assert.deepEqual(PALIERS_PORTRAIT, [1, 3, 4]); assert.ok(Object.isFrozen(PALIERS_PORTRAIT));
  assert.deepEqual(PALIERS, [1, 1.5, 2]);
  const { c } = camera(369, 905);
  assert.deepEqual(paliersDe(c), [1, 3, 4]);
  proche(echellePalier(c, 0), 3.69); proche(echellePalier(c, 1), 11.07); proche(echellePalier(c, 2), 14.76);
  // dans les boîtes de 110 cellules : 3,35, 10,06 et 13,42
  const b = camera(369, 905, { boite: { cx: 55, cy: 55, rayon: 55 } }).c;
  assert.deepEqual([0, 1, 2].map(n => Math.round(100 * echellePalier(b, n)) / 100), [3.35, 10.06, 13.42]);
  // dès × 3, une cellule fait au moins 8 px dans toute boîte de 132 cellules ou moins
  assert.ok(echellePalier(camera(369, 905, { boite: { cx: 66, cy: 66, rayon: 66 } }).c, 1) >= 8);
  // le paysage du J2 garde les paliers du J1
  const p = camera(823, 707).c;
  assert.deepEqual(paliersDe(p), [1, 1.5, 2]);
  proche(echellePalier(p, 2), 14.14, 1e-12);
  // le J1 garde les siens en portrait
  const j1 = camera(369, 905, { j2: false }).c;
  assert.deepEqual(paliersDe(j1), [1, 1.5, 2]); proche(echellePalier(j1, 2), 7.38);
});

test('portrait : + et − passent de × 1 à × 3 puis × 4, bornés ; le palier le plus proche suit les paliers du portrait', () => {
  const { c } = camera(369, 905);
  changerPalier(c, 1); finir(c); assert.equal(c.palier, 1); proche(c.echelle, 11.07);
  changerPalier(c, 1); finir(c); assert.equal(c.palier, 2); proche(c.echelle, 14.76);
  changerPalier(c, 1); finir(c); assert.equal(c.palier, 2, 'déjà au plus près');
  assert.equal(palierProche(c, 10), 1); assert.equal(palierProche(c, 4), 0); assert.equal(palierProche(c, 16), 2);
});

test('portrait : la loupe de sélection grossit × 3 en portrait (8 px par cellule au palier × 1), × 2 ailleurs', () => {
  assert.equal(LOUPE_FACTEUR_PORTRAIT, 3); assert.equal(LOUPE_FACTEUR, 2);
  assert.equal(facteurLoupe(camera(369, 905).c, true), 3);
  assert.equal(facteurLoupe(camera(823, 707).c, true), 2);
  assert.equal(facteurLoupe(camera(369, 905, { j2: false }).c, false), 2, 'le J1 garde × 2');
  assert.ok(3 * echellePalier(camera(369, 905).c, 0) >= 8);
  // au toucher : deux structures voisines au palier × 1 du portrait ouvrent la loupe, de facteur 3
  const TRONC = { numero: 7, t: 'tronc', cellules: segment(52, 52, 66, 52) };
  const DELTA = { numero: 9, t: 'delta', cellules: [[64, 50], [65, 50], [66, 51], [66, 52], [66, 53], [65, 54], [64, 54]] };
  const corps = [...segment(52, 52, 66, 52), ...segment(64, 50, 66, 50), ...segment(64, 54, 66, 54), [66, 51], [66, 53], [52, 51], [52, 53]];
  const vue = creerLecteur().lire(trameEveil({ corps, structures: [TRONC, DELTA] }));
  for (const [L, H, f] of [[369, 905, 3], [823, 707, 2]]) {
    const { c, d } = camera(L, H), ctl = creerControle({ camera: c, notions: ['appel', 'coupe'], hauteurFeuille: d.places.feuille.h });
    ctl.trame(vue);
    const p = versEcran(c, 65.5, 52.5);
    ctl.gestes.pointeur({ phase: 'bas', id: 1, x: p.x, y: p.y, t: 1000, genre: 'doigt', bouton: 0 }); ctl.image(1050, 0.05);
    ctl.gestes.pointeur({ phase: 'haut', id: 1, x: p.x, y: p.y, t: 1050, genre: 'doigt', bouton: 0 }); ctl.image(1100, 0.05);
    assert.equal(ctl.etat().loupe?.facteur, f, `${L} × ${H}`);
  }
});

test('portrait : la disposition de la révision 3 — bandeau, disque de 369 px, Lentille, Pouls et Lame à gauche, + et − à droite, Temps dessous, feuille de 344 px', () => {
  assert.equal(HAUTEUR_FEUILLE_PORTRAIT, 344);
  const d = disposition(369, 905, { j2: true }), P = d.places, B = BOUTON;
  assert.equal(d.portrait, true);
  assert.deepEqual(d.disque, { cx: 184.5, cy: 80 + 184.5, rayon: 184.5 });
  const bas = 80 + 369;
  assert.deepEqual([P.lentille, P.pouls, P.lame].map(r => [r.x, r.y, r.l, r.h]), [[0, bas, B, B], [B, bas, B, B], [2 * B, bas, B, B]]);
  assert.deepEqual([P.moins.x, P.moins.y, P.plus.x, P.plus.y], [369 - 2 * B, bas, 369 - B, bas]);
  assert.deepEqual([P.temps.x, P.temps.y, P.temps.l], [369 - 2 * B, bas + B, 2 * B]);
  assert.deepEqual([P.feuille.x, P.feuille.y, P.feuille.l, P.feuille.h], [0, bas + 2 * B, 369, 344]);
  const recouvre = (a, b) => a.x < b.x + b.l && b.x < a.x + a.l && a.y < b.y + b.h && b.y < a.y + a.h;
  for (const nom of ['lentille', 'pouls', 'lame', 'moins', 'plus', 'temps']) assert.ok(!recouvre(P[nom], P.feuille), `${nom} hors de la feuille`);
  assert.ok(P.feuille.y >= d.disque.cy + d.disque.rayon, 'la feuille ne couvre pas le disque');
  for (const [nom, r] of Object.entries(P)) assert.ok(r.x >= 0 && r.y >= 0 && r.x + r.l <= 369 && r.y + r.h <= 905, `${nom} dans l'écran`);
  // en paysage : Pouls au-dessus de Lentille (en bas à gauche), Lame à côté de Temps ; la feuille ne couvre aucun bouton
  const q = disposition(823, 707, { j2: true }).places;
  assert.deepEqual([q.pouls.x, q.pouls.y, q.lame.x, q.lame.y], [0, 707 - 2 * B, 823 - 3 * B, 707 - B]);
  assert.equal(q.feuille.h, HAUTEUR_FEUILLE);
  for (const nom of ['lentille', 'pouls', 'lame', 'moins', 'plus', 'temps']) assert.ok(!recouvre(q[nom], q.feuille), `paysage : ${nom} hors de la feuille`);
  // le J1 n'a ni Pouls ni Lame, et sa feuille garde 200 px en portrait
  const j1 = disposition(369, 905).places;
  assert.deepEqual([j1.pouls, j1.lame, j1.feuille.h], [undefined, undefined, HAUTEUR_FEUILLE]);
});
