// Tâche S1-2f, décision 186 du J3 (cahier, § 0.68 ; docs/v2/s1/lot-s1-2f.md) : la réunion de la barre d'ordres (S1-2c3) et des causes (S1-2e).
// Ce que les deux disaient chacune de leur côté, et qui se couvrait ou se contredisait une fois réuni.
import test from 'node:test';
import assert from 'node:assert/strict';
import { creerCamera, redimensionner, poserBoite } from '../src/interface/camera.js';
import { descriptionEveil } from './aides/eveil-trame.mjs';
import { codeAzur } from './aides/gestes-s1.mjs';
import { pageDe, vueDe } from './aides/viser-163.mjs';
import { GENRES_INTENTION as G } from '../src/interface/lecteur-trame.js';
import { creerPropositions, proposer } from '../src/interface/propositions.js';
import { aFaim } from '../src/interface/textes/eveil.js';
import { relever, decrireManques } from './aides/lexique.mjs';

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

// (S1-2c3 disait « a faim » de tout cœur à trois pouls de faim ; la décision 181 (a), venue de S1-2e, ne le dit plus que d'un cœur dont le Trésor est vide et dont
// le corps ne gagne rien : sur le même cœur, l'étiquette disait « Peu de sucre arrive ici » et la bulle « Ton cœur a faim ici »)
test('186 et 181 (a) : la proposition de rapprocher le cœur ne dit « a faim » que du cœur dont l\'étiquette le dit ; de l\'autre, « Peu de sucre arrive ici »', () => {
  const BRAS = Array.from({ length: 25 }, (_, k) => [52 + k, 52]), flocon = { numero: 4, x: 76, y: 52, reste: 200, resteInitial: 481 };
  const lire = (tresor, tic = 300) => vue({ corps: BRAS, etrangers: [], gisements: [flocon], coeurs: [{ x: 52, y: 52, faim: 4, tresor: [tresor, 0, 0], plafond: [60, 0, 0] }], tic });
  const surplus = lire(0).bilan[0]; assert.ok(surplus < 0.5, 'le corps de la scène ne gagne rien');
  for (const [tresor, dit] of [[0, 'Ton cœur a faim ici : rapproche-le du flocon'], [0.4, 'Ton cœur a faim ici : rapproche-le du flocon'], [30, 'Peu de sucre arrive ici : rapproche ton cœur du flocon']]) {
    const v = lire(tresor), p = proposer(v, {}, { notions: ['deplacerCoeur'] }); assert.equal(p?.id, 'coeur'); assert.equal(net(p.texte), dit); assert.equal(/a faim/.test(p.texte), aFaim(tresor, surplus));
    const m = relever(net(p.texte)); assert.deepEqual(m, [], decrireManques(p.texte, m));
    const P = creerPropositions({ notions: ['deplacerCoeur'] }); for (let k = 0; k < 40; k++) P.trame(lire(tresor, 300 + 5 * k), k / 2, { etat: {} }); assert.equal(net(P.proposition()?.texte), dit, 'à l\'écran');
    // montrée, elle ne change pas sous les yeux du joueur
    P.trame(lire(30 - tresor, 505), 20.5, { etat: {} }); assert.equal(net(P.proposition()?.texte), dit);
  }
});
