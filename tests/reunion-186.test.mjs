// Tâche S1-2f, décision 186 du J3 (cahier, § 0.68 ; docs/v2/s1/lot-s1-2f.md) : la réunion de la barre d'ordres (S1-2c3) et des causes (S1-2e).
// Ce que les deux disaient chacune de leur côté, et qui se couvrait ou se contredisait une fois réuni.
import test from 'node:test';
import assert from 'node:assert/strict';
import { creerCamera, redimensionner, poserBoite } from '../src/interface/camera.js';
import { descriptionEveil } from './aides/eveil-trame.mjs';
import { codeAzur } from './aides/gestes-s1.mjs';
import { pageDe, vueDe } from './aides/viser-163.mjs';
import { GENRES_INTENTION as G } from '../src/interface/lecteur-trame.js';

const net = t => (t ?? '').replaceAll('\u00a0', ' '), TAILLES = [[1400, 966], [823, 707], [390, 844]];
const CORPS = Array.from({ length: 15 }, (_, k) => [45 + k, 52]), AZUR = Array.from({ length: 9 }, (_, k) => [62 + k, 50]);
const vue = o => vueDe(descriptionEveil({ corps: CORPS, etrangers: AZUR.map(([x, y]) => [x, y, 2]), epingles: [], gisements: [], taches: [], coeurs: [{ x: 45, y: 52 }], jetons: { libres: 1 }, tic: 300, ...o, j2: { ...codeAzur(CORPS.length, AZUR.length), ...o.j2 } }));
const camera = ([L, H]) => { const c = creerCamera({ largeur: 104, hauteur: 104, j2: true }); redimensionner(c, L, H); poserBoite(c, { cx: 56, cy: 52, rayon: 30 }); return c; };
const coupent = (a, b) => Math.abs(a.x - b.x) < (a.l + b.l) / 2 && Math.abs(a.y - b.y) < (a.h + b.h) / 2;

// (vu sur la partie refaite de tests/captures-s2c2.test.mjs, tic 3 903 : « Coupe d'Azur dans 3 s » sur « Azur dévore ton cœur dans 5 s »)
test('186, étiquettes : deux annonces d\'Azur au même endroit s\'écrivent l\'une au-dessus de l\'autre ; loin l\'une de l\'autre, chacune à sa place', () => {
  for (const taille of TAILLES) {
    const lire = (x, y) => pageDe(vue({ j2: { intentionsAutres: [[2, G.sort, 60, 50, 1, 350], [2, G.coupeEtrangere, x, y, 1, 330]] } }), camera(taille)).mots.filter(m => /^(Azur dévore|Coupe d.Azur)/.test(net(m.texte)));
    const [a, b] = lire(61, 50), [, loin] = lire(61, 70), ou = taille.join(' × ');
    assert.ok(a && b && loin, `${ou} : les deux mots`); assert.ok(!coupent(a, b), `${ou} : « ${b.texte} » sur « ${a.texte} »`);
    assert.ok(b.y < a.y && a.y - b.y <= a.h + 4, `${ou} : juste au-dessus`); assert.ok(loin.y > a.y, ou);
  }
});
