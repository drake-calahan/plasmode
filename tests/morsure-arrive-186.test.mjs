// Tâche S1-2f (décision 186 c du cahier du J3, § 0.68) : une Morsure posée hors de portée peut mordre quand même, ton corps poussant jusqu'à elle ;
// l'aperçu le sait déjà (champ 45 : le S pris au bout de 15 s, décision 168 c) et disait pourtant « Trop loin pour mordre ». Dès 0,30 S annoncés,
// « Ton corps y arrive : elle mordra d'ici 15 s » ; en dessous, « Trop loin pour mordre » reste. (Refondu, décision 189 a : tant que ce n'est pas su, « portée en
// calcul », cloture-189 ; forme d'avant : « Trop loin pour mordre », deux assertions.) La mesure du critère
// 186-2 : tools/sondes/morsure-arrive-186.mjs. Mutations qui doivent faire échouer un essai : tools/sondes/mutations-s2f.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { COMMANDES } from '../src/logique/commandes.js';
import { modeleHud, disposition, CELLULE_PRISE } from '../src/interface/hud.js';
import * as TEXTES from '../src/interface/textes/ressenti.js';
import { vueDe, doigt, NOTIONS } from './aides/viser-163.mjs';
import { codeAzur } from './aides/gestes-s1.mjs';
import { relever, decrireManques } from './aides/lexique.mjs';

const net = t => t.replaceAll('\u00a0', ' '), ARRIVE = 'Ton corps y arrive : elle mordra d\'ici 15 s';
const mordre = (x, y) => ({ type: 'mordre', cible: 2, x, y });
// une carte de 24 × 14, le bord en pierre, les lignes données en haut (comme portee-164)
const BORD = '#'.repeat(24), carte = lignes => [BORD, ...Array.from({ length: 12 }, (_, k) => `#${(lignes[k] ?? '').padEnd(22, '.')}#`), BORD];
/** Une carte, le cœur en (1, 2) ; `S` : ce que l'aperçu annonce pris au bout de `tics` tics (0 : pas encore su). */
function vue(lignes, S, tics = 150, raison = 0) {
  const c = carte(lignes);
  return vueDe({ carte: c, revele: true, tic: 600, jetons: { libres: 1 }, coeurs: [{ x: 1, y: 2, tresor: [30, 0, 0] }], j2: codeAzur(4, 4), j3: { apercuActe: [COMMANDES.mordre, 2, Math.round(1000 * S), 0, 0, tics, 0, raison] } });
}
const LOIN = ['', '1111..2222'], PRESQUE = ['', '1111.2222'], DELIE = ['', '1111...1122222'];
const TAILLES = [[1400, 966], [823, 707], [390, 844]];
const lire = (v, c, [L, H] = TAILLES[0], etat = {}) => modeleHud({ vue: v, etat: { ...doigt(v).toucher([5, 5]).ctl.etat(), feuille: null, fantome: c, ...etat }, camera: doigt(v).camera, disposition: disposition(L, H, { j2: true, u1: true }), notions: NOTIONS, actes: [] }).fantome;

const CALCUL = 'Ton corps ne la touche pas ici : portée en calcul';
test('186 (c), 189 (a) : dès 0,30 S annoncés, « Ton corps y arrive : elle mordra d\'ici 15 s » ; en dessous, « Trop loin pour mordre » reste ; pas encore su, « portée en calcul »', () => {
  assert.equal(CELLULE_PRISE, 0.3);
  for (const taille of TAILLES) {
    for (const S of [0.3, 0.31, 4.317]) assert.equal(net(lire(vue(LOIN, S), mordre(7, 2), taille).texte), ARRIVE, `${S} S`);
    for (const S of [0, 0.299]) assert.equal(lire(vue(LOIN, S), mordre(7, 2), taille).texte, TEXTES.MORSURE_LOIN, `${S} S`);
    assert.equal(net(lire(vue(LOIN, 2, 0), mordre(7, 2), taille).texte), CALCUL, 'pas encore su');
  }
  // une seule cellule manque : la même promesse, la même limite
  assert.deepEqual([0.3, 0.299].map(S => net(lire(vue(PRESQUE, S), mordre(6, 2)).texte)), [ARRIVE, net(TEXTES.MORSURE_PRESQUE)]);
  // un bout délié y mord déjà, et meurt : ce n'est pas ton corps qui arrive
  assert.equal(lire(vue(DELIE, 3), mordre(10, 2)).texte, TEXTES.MORSURE_DELIEE);
  // le champ 45 d'un autre acte, ou d'une Morsure refusée, ne promet rien
  const autre = vue(LOIN, 3); autre.apercuActe[0] = COMMANDES.couper; assert.equal(net(lire(autre, mordre(7, 2)).texte), CALCUL);
  assert.equal(lire(vue(LOIN, 3, 150, 5), mordre(7, 2)).texte, TEXTES.MORSURE_LOIN);
  const m = relever(ARRIVE); assert.deepEqual(m, [], decrireManques(ARRIVE, m));
});

test('186 (c) : les boutons et leur ordre ne changent pas', () => {
  const sans = o => Object.entries(o).filter(([k]) => k !== 'texte');
  assert.deepEqual(sans(lire(vue(LOIN, 3), mordre(7, 2))), sans(lire(vue(LOIN, 0), mordre(7, 2))));
  assert.deepEqual(Object.keys(lire(vue(LOIN, 3), mordre(7, 2))), ['nom', 'texte', 'appelJusquici', 'confirmer', 'inactif']);
});
