// Sprint S1, lot S1-2, tâche S1-2h (décision 188 b du cahier du J3) : les reprises de la contre-épreuve de S1-2c3 à l'écran
// (docs/v2/s1/contre-s1-2c3.md, § 5).
// - m1, le doigt sur une pierre entre ton corps et Azur (les portes de Premier contact) : la cellule de [Appel ici] se cherche depuis la cellule
//   d'Azur que la Morsure vise, car aucun chemin ne part d'une pierre ; jamais une Morsure sans [Appel ici] (172 b, 1). Le ruban qui disait
//   « Appel », aussi : la feuille des deux ordres s'ouvre. Avant : la Morsure s'ouvrait seule, l'Appel était refusé d'un « mur ».
// Mutations qui doivent faire échouer un essai : tools/sondes/mutations-s2c3.mjs (G14, G15).
import test from 'node:test';
import assert from 'node:assert/strict';
import { JOUEUR, PROPRIO_LIBRE, PROPRIO_MUR } from '../src/interface/lecteur-trame.js';
import { pointVise } from '../src/interface/camera.js';
import { PORTEE_PEAU } from '../src/interface/visee.js';
import { modeleHud, disposition } from '../src/interface/hud.js';
import { banc, resume, TOUT, CORPS, DEPART } from './aides/ordres-s2c1.mjs';
import { segment } from './aides/eveil-trame.mjs';

// ---------------------------------------------------------------- m1 : le doigt sur une pierre

// un bras (ligne 67) qui longe Azur (ligne 70, colonnes 72 à 84) et la touche aux colonnes 74 et 80 ; entre eux, une pierre de deux lignes, colonnes 76 à 78, et des cellules libres autour
const PIERRE = segment(76, 68, 78, 68).concat(segment(76, 69, 78, 69)).map(([x, y]) => [x, y, PROPRIO_MUR]), AZUR = segment(72, 70, 84, 70).map(([x, y]) => [x, y, 2]);
const PORTE = { corps: [...CORPS, ...segment(66, 53, 66, 67), ...segment(66, 67, 80, 67), [74, 68], [74, 69], [80, 68], [80, 69]], etrangers: [...AZUR, ...PIERRE], epingles: [], gisements: [] };
const net = t => t.replaceAll('\u00a0', ' ').replaceAll('’', '\'');
const modele = b => modeleHud({ vue: b.vue, etat: b.etat(), camera: b.camera, disposition: disposition(823, 707, true, false), notions: TOUT });
const offerts = m => (m.fantome !== null ? [m.fantome.appelJusquici, m.fantome.confirmer, m.fantome.appelIci] : (m.feuille?.decisions ?? []).map(d => d.texte)).filter(t => typeof t === 'string').map(net);
const surPierre = (b, a) => { const q = b.ecran(a), w = pointVise(b.camera, q.x, q.y); return b.vue.proprio[Math.floor(w.y) * b.vue.W + Math.floor(w.x)] === PROPRIO_MUR; };
const ecartA = (b, a, org) => { const q = b.ecran(a), w = pointVise(b.camera, q.x, q.y); let d = Infinity; b.vue.proprio.forEach((p, i) => { if (p === org) { const x = i % b.vue.W; d = Math.min(d, Math.hypot(x + 0.5 - w.x, (i - x) / b.vue.W + 0.5 - w.y)); } }); return d; };
/** Glisse de ton corps jusqu'en `a`, et rend ce que le ruban disait juste avant le relâcher. */
function glisser(b, a) {
  const d = b.ecran(DEPART), f = b.ecran(a);
  b.p('bas', d); for (let k = 1; k <= 5; k++) { b.attendre(20); b.p('bouge', { x: d.x + (f.x - d.x) * k / 5, y: d.y + (f.y - d.y) * k / 5 }); }
  b.attendre(20); const { genre, valide } = b.etat().ruban;
  b.p('haut', f); b.attendre(10); return valide ? genre : `${genre} refusé`;
}

test('188 (b) : le doigt sur une pierre, les deux peaux à sa portée : jamais une Morsure sans [Appel ici], ni un « mur » qui tait la Morsure ; l\'ordre du ruban d\'abord', () => {
  const vus = { appel: 0, morsure: 0 };
  for (const genre of ['souris', 'doigt']) for (const libres of [1, 0]) for (const x of [75.7, 76.4, 77, 77.8]) for (const y of [67.7, 68.1, 68.4, 68.8, 69.2]) {
    const b = banc({ genre, monde: { ...PORTE, jetons: { libres }, epingles: [{ numero: 9, x: 30, y: 84, t0: 100 }] } }), a = [x, y], ou = `${genre} (${a}), ${libres} libre`;
    if (!surPierre(b, a) || !(ecartA(b, a, JOUEUR) <= PORTEE_PEAU && ecartA(b, a, 2) <= PORTEE_PEAU)) continue;
    const r = glisser(b, a); assert.deepEqual(b.soumis, [], ou);
    const l = offerts(modele(b)), appel = l.indexOf('Appel ici'), mordre = l.findIndex(t => t === 'Mordre' || t === 'Morsure');
    assert.ok(appel >= 0 && mordre >= 0, `${ou}, ruban ${r} : ${l.join(' | ')} ; ${b.ligne()}`); assert.equal(Math.min(appel, mordre), r === 'appel' ? appel : mordre, `${ou}, ruban ${r} : ${l.join(' | ')}`);
    vus[r]++;
  }
  assert.ok(vus.appel >= 4 && vus.morsure >= 4, JSON.stringify(vus));
});

test('188 (b) : [Appel ici] y pose l\'Appel sur une cellule libre, au bord de la cellule d\'Azur que la Morsure visait', () => {
  for (const [a, bouton, vise] of [[[77, 69], 'appelIci', b => b.etat().fantome], [[77.4, 68.3], 'appel', b => b.etat().feuille]]) {
    const b = banc({ monde: PORTE }); assert.equal(surPierre(b, a), true); glisser(b, a);
    const m = vise(b); assert.ok(m !== null, `${a} : ${resume(b)}`); const { x, y } = m; assert.equal(b.vue.proprio[y * b.vue.W + x], 2, 'elle vise Azur');
    assert.equal(b.ctl.bouton(bouton), true); assert.equal(b.soumis.length, 1);
    const c = b.soumis[0]; assert.deepEqual([c.type, c.typeAppel, b.vue.proprio[c.y * b.vue.W + c.x]], ['appeler', 'etendue', PROPRIO_LIBRE]);
    assert.equal(Math.max(Math.abs(c.x - x), Math.abs(c.y - y)), 1, `(${c.x}, ${c.y}) touche (${x}, ${y})`);
  }
});
