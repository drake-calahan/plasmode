// Décision 194 (f) du J3 (cahier, § 0.76 ; 170 f) : les six gardes que la contre-épreuve de la réunion 164 a vues sans essai (docs/v2/s1/contre-164-b.md, n4), un essai
// par garde. Le code était juste : chaque essai a été vu échouer sous sa mutation, pas sur le code (tools/sondes/mutations-t2b3b.mjs, famille G).
// La cinquième, une cellule à deux diagonales, a depuis un témoin dans tests/portee-164.test.mjs (170 h) ; elle garde ici le sien, nu.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as F from '../src/logique/trame-format.js';
import { creerSuiviAzur, suivreAzur } from '../src/interface/vue-ecran.js';
import { grandeursTrame } from '../src/interface/carnet.js';
import { porteeMorsure, defautPortee } from '../src/interface/portee-morsure.js';
import { PORTEE_PEAU } from '../src/interface/visee.js';
import { descriptionEveil, segment, goutte } from './aides/eveil-trame.mjs';
import { codeAzur } from './aides/gestes-s1.mjs';
import { doigt, effet, vueDe } from './aides/viser-163.mjs';

const G = F.GENRES_INTENTION, CORPS = [...goutte(40, 52), ...segment(43, 52, 60, 52)], FIL = segment(68, 40, 90, 40).map(([x, y]) => [x, y, 2]);
const monde = ({ j2 = {}, ...o } = {}) => { const corps = o.corps ?? CORPS, etrangers = o.etrangers ?? FIL;
  return vueDe(descriptionEveil({ gisements: [], taches: [], epingles: [], coeurs: [{ x: 40, y: 52 }], jetons: { libres: 1 }, tic: 300, ...o, corps, etrangers, j2: { ...codeAzur(corps.length, etrangers.filter(c => c[2] === 2).length), ...j2 } })); };

test('garde 1 (163 a, 170 a) : au glisser, l\'anneau du cœur d\'Azur la vise, plus loin d\'elle que sa peau ; hors de l\'anneau, le même geste est un Appel', () => {
  // (décision 232 d, lot T2b-13) l'anneau n'est plus que sur un cœur que tu vois : la trame le montre, au milieu d'elle. Forme d'avant : le même anneau sans l'avoir vu
  const b = doigt(monde({ s1: { vivres: [79, 40, 60, 32, 0, 0] } }), { camera: { cx: 74, cy: 42, echelle: 3.6, palier: 0 }, page: {} }), A = b.scene.azur, de = b.ecran(55, 52), vus = { dedans: 0, dehors: 0 };
  assert.equal(A.repere, false, 'l\'anneau est sur elle');
  for (let y = 30.5; y < 52; y += 0.75) for (let x = 66; x < 92; x += 0.75) {
    const p = b.ecran(x, y); if (b.proche(p, 2).d <= PORTEE_PEAU + 0.3 || b.proche(p, 1).d < b.proche(p, 2).d) continue;
    const r = Math.hypot(p[0] - A.x, p[1] - A.y), m = b.glisser(de, p), ou = `(${x}, ${y}) à ${r.toFixed(1)} px, anneau de ${A.r} px`; if (Math.abs(r - A.r) < 1.5) continue;
    if (r < A.r) { vus.dedans++; assert.deepEqual([m.ruban, effet(m)], ['morsure', 'morsure'], ou); } else { vus.dehors++; assert.deepEqual([m.ruban, effet(m)], ['appel', 'appel'], ou); }
  }
  assert.ok(vus.dedans >= 10 && vus.dehors >= 10, JSON.stringify(vus));
});

// un flocon de rayon 3 en (80, 60) ; Azur y a `cellules` ; `pierres`, des murs ; ta merci sur elle est au bout, par la faim : la carte compte les flocons de chacun
const CX = 80, CY = 60, RAYON = 3, dedans = (x, y) => (x - CX) ** 2 + (y - CY) ** 2 <= RAYON ** 2;
const CARRE = []; for (let y = CY - RAYON; y <= CY + RAYON; y++) for (let x = CX - RAYON; x <= CX + RAYON; x++) CARRE.push([x, y]);
const DISQUE = CARRE.filter(c => dedans(...c)), COINS = CARRE.filter(c => !dedans(...c));
function siens(cellules, pierres = []) {
  const elle = [...FIL, ...cellules.map(c => [...c, 2])], s = creerSuiviAzur();
  suivreAzur(monde({ tic: 3060, corps: CORPS, etrangers: [...elle, ...pierres.map(c => [...c, F.PROPRIO_MUR])], gisements: [{ numero: 0, x: 40, y: 52, reste: 300, resteInitial: 300, rayon: 3, tenu: 1 }, { numero: 1, x: 24, y: 52, reste: 300, resteInitial: 300, rayon: 3, tenu: 1 }, { numero: 4, x: CX, y: CY, reste: 300, resteInitial: 300, rayon: RAYON }],
    objectif: { id: F.OBJECTIFS.rivale, fin: 6000 }, s1: { vivres: [74, 40, 0, 0, 0, 0] }, j2: { voies: [6, 6, 47, F.VO_ASSIEGEE] } }), s);
  // lu au suivi depuis que la carte ne dit plus combien Azur en tenait (194 e, « , et Azur ne mangeait plus sur aucun ») ; la forme d'avant lisait « Azur aucun. » ou
  // « Azur 1. » dans la phrase. Le nombre décide encore de la phrase : à égalité, « Azur n'a plus trouvé de quoi manger. »
  return s.compte.siens;
}
test('garde 2 (165 b) : un flocon est un disque, pas un carré : ses coins ne le font pas tenir', () => {
  assert.ok(COINS.length >= 8 && DISQUE.length > 8);
  assert.equal(siens(DISQUE.slice(0, F.TENU_MIN)), 1, 'le témoin : huit cellules sur le flocon');
  assert.equal(siens([...DISQUE.slice(0, F.TENU_MIN - 1), ...COINS]), 0, 'sept sur le flocon, les autres aux coins');
  assert.equal(siens(COINS), 0);
});
test('garde 3 (165 b) : une pierre sur le disque d\'un flocon ne compte pas pour elle', () => {
  assert.equal(siens(DISQUE.slice(0, F.TENU_MIN - 1), DISQUE.slice(F.TENU_MIN - 1)), 0, 'sept cellules à elle, tout le reste en pierre');
  assert.equal(siens(DISQUE.slice(0, F.TENU_MIN), DISQUE.slice(F.TENU_MIN)), 1, 'le témoin');
});

test('garde 4 (168 a) : le délai de sa Morsure est celui de sa Morsure, jamais celui d\'une autre de ses annonces', () => {
  const delai = (...l) => grandeursTrame(monde({ j2: { intentionsAutres: l.map(([genre, tic]) => [2, genre, 66, 50, 0, tic]) } })).morsure;
  assert.equal(delai([G.morsure, 360]), 60, 'le témoin');
  for (const genre of Object.keys(G).filter(g => g !== 'morsure')) {
    assert.equal(delai([G[genre], 320]), null, `${genre}, seule`);
    assert.equal(delai([G[genre], 320], [G.morsure, 360]), 60, `${genre}, plus tôt que sa Morsure`);
  }
});

// une carte de 24 × 14, le bord en pierre, les lignes données en haut ; Morsure sur la cellule (x, y) d'Azur
const BORD = '#'.repeat(24), carte = l => [BORD, ...Array.from({ length: 12 }, (_, k) => `#${(l[k] ?? '').padEnd(22, '.')}#`), BORD];
const lue = (lignes, coeurs) => { const c = carte(lignes), n = o => c.join('').split(o).length - 1; return vueDe({ carte: c, revele: true, tic: 600, jetons: { libres: 2 }, coeurs: coeurs.map(([x, y]) => ({ x, y, tresor: [30, 0, 0] })), j2: codeAzur(n('1'), n('2')) }); };
const portee = (v, x, y) => { const p = porteeMorsure(v, 2, x, y); return [p.touche, p.presque, defautPortee(v, { type: 'mordre', cible: 2, x, y })]; };
test('garde 5 (164 b, 170 h) : à deux diagonales d\'elle, ton corps ne la touche pas, même à l\'image', () => {
  assert.deepEqual(portee(lue(['', '1111', '', '.....2222'], [[1, 2]]), 6, 4), [false, false, 'loin']);
  assert.deepEqual(portee(lue(['', '1111', '', '....2222'], [[1, 2]]), 5, 4), [false, true, 'presque'], 'le témoin : un pas de cavalier');
});
test('garde 6 (164 b) : de tes deux cœurs, celui dont le corps est le plus près d\'elle décide, quel que soit leur rang', () => {
  // l'un des deux corps est à une cellule d'elle, l'autre dans le couloir à deux cellules libres
  const l = ['', '1111.2222', '', '', '', '1111'];
  for (const coeurs of [[[1, 2], [1, 6]], [[1, 6], [1, 2]]]) assert.deepEqual(portee(lue(l, coeurs), 6, 2), [false, true, 'presque'], JSON.stringify(coeurs));
});
