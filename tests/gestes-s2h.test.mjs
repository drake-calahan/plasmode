// Sprint S1, lot S1-2, tâche S1-2h (décision 188 b, c et e du cahier du J3) : les reprises de la contre-épreuve de S1-2c3 à l'écran
// (docs/v2/s1/contre-s1-2c3.md, § 5).
// - m1, le doigt sur une pierre entre ton corps et Azur (les portes de Premier contact) : la cellule de [Appel ici] se cherche depuis la cellule
//   d'Azur que la Morsure vise, car aucun chemin ne part d'une pierre ; jamais une Morsure sans [Appel ici] (172 b, 1). Le ruban qui disait
//   « Appel », aussi : la feuille des deux ordres s'ouvre. Avant : la Morsure s'ouvrait seule, l'Appel était refusé d'un « mur » ;
// - m2, X20 : [Mordre] se propose dès que la Morsure demandée mordrait, même quand le corps touche Azur loin de l'endroit demandé (168 e) ;
// - m2, X9, et 188 (e) : l'ordre des lignes, relier, cœur, tenir, route, d'abord.
// Mutations qui doivent faire échouer un essai : tools/sondes/mutations-s2c3.mjs (G14 à G16, P23, P24).
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { JOUEUR, PROPRIO_LIBRE, PROPRIO_MUR, TYPES_EPINGLE } from '../src/interface/lecteur-trame.js';
import { pointVise } from '../src/interface/camera.js';
import { PORTEE_PEAU } from '../src/interface/visee.js';
import { PROPOSITIONS, proposer } from '../src/interface/propositions.js';
import { modeleHud, disposition } from '../src/interface/hud.js';
import { banc, resume, TOUT, CORPS, DEPART, COEUR } from './aides/ordres-s2c1.mjs';
import { goutte, segment } from './aides/eveil-trame.mjs';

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

// ---------------------------------------------------------------- m2 : deux gardes des propositions

const BRAS = [...goutte(52, 52), ...segment(56, 52, 76, 52), ...segment(56, 53, 76, 53)];
const s1 = (...servies) => ({ ordres: Array.from({ length: 6 }, (_, k) => (k < servies.length ? [TYPES_EPINGLE.etendue, 0, servies[k]] : [])) });
const appelEn = (numero, x, y) => ({ numero, x, y, t0: 100, type: TYPES_EPINGLE.etendue });

test('contre-s1-2c3, m2 (X20) : [Mordre] se propose quand la Morsure demandée mordrait, même si le corps touche Azur à douze cellules de l\'endroit demandé', () => {
  // le bras touche le bout du fil d'Azur ; l'endroit demandé est à l'autre bout : le couloir de la Morsure, qui suit le fil, passe par le contact
  const b = banc({ monde: { corps: [...goutte(52, 52), ...segment(55, 52, 72, 52), ...segment(72, 53, 72, 56)], etrangers: segment(72, 57, 84, 57).map(([x, y]) => [x, y, 2]), epingles: [], structures: [] } });
  const p = proposer(b.vue, { jusquici: { cible: 2, x: 84, y: 57 } }, { notions: TOUT });
  assert.deepEqual([p?.id, p?.x, p?.y], ['mordre', 84, 57]);
});

test('188 (e), contre-s1-2c3, m2 (X9) : de deux causes vraies ensemble, celle qui coupe ou affame parle d\'abord : relier, cœur, tenir, route, d\'abord', () => {
  // (lot T3-5, décision 261 b et f : « arrete » et « attend » ferment la table, après tout ce qui coupe ou affame. Forme d'avant : la même liste, finie à 'lame')
  assert.deepEqual(PROPOSITIONS.map(p => p.id), ['mordre', 'relier', 'coeur', 'tenir', 'route', 'dabord', 'lever', 'lame', 'arrete', 'attend']);
  // un cœur affamé loin de son flocon, un Tronc en sursis entre eux, et deux Appels dont un seul est servi
  const flocon = { numero: 4, x: 76, y: 52, reste: 200, resteInitial: 481 }, tronc = { numero: 7, t: 'tronc', cellules: segment(60, 52, 68, 52), sursis: true };
  const b = banc({ monde: { corps: BRAS, etrangers: [], structures: [tronc], gisements: [flocon], coeurs: [{ ...COEUR, faim: 4 }], epingles: [appelEn(3, 60, 40), appelEn(9, 30, 60)], s1: s1(12, 0) } });
  const dit = notions => proposer(b.vue, {}, { notions })?.id, sans = (...n) => TOUT.filter(q => !n.includes(q));
  // (décision 209, lot T2b-6 : [Cœur], [Tenir] et [D'abord] gardent leur rang et se taisent. Formes d'avant : ['coeur', 'tenir', 'dabord'], puis ['coeur', undefined, undefined])
  assert.deepEqual([dit(TOUT), dit(sans('deplacerCoeur')), dit(sans('deplacerCoeur', 'tenir'))], [undefined, undefined, undefined], 'des trois causes d\'avant, aucune ne parle');
});

test('fumée : tools/sondes/pierre-188.mjs (critère 188-4) glisse au hasard près des pierres sur de vraies trames, y compte des Morsures et des doutes, et aucune faute', () => {
  const noeud = (...a) => spawnSync(process.execPath, [fileURLToPath(new URL('../tools/sondes/pierre-188.mjs', import.meta.url)), ...a], { encoding: 'utf8' });
  assert.equal(noeud('--glisser=3').status, 2, 'une option inconnue est refusée');
  const s = noeud('--glissers=100', '--graines=1', '--fin=2900'); assert.equal(s.status, 0, s.stdout + s.stderr);
  const r = JSON.parse(s.stdout); assert.equal(r.glissers, 100); assert.ok(r.trames > 0 && r.pierre > 0 && r.doutePierre > 0 && r.morsures > 0 && r.feuilles > 0, s.stdout);
  assert.deepEqual([r.morsureSansAppel, r.feuilleSansAppel, r.murTait, r.partiDansLeDoute], [0, 0, 0, 0]);
});
