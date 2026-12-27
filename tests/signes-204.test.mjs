// Lot T2b-4 du J3 : la sonde des signes (tools/sondes/signes-204.mjs) compte bien ce qu'elle dit : les sauts par minute, les bras que rien n'explique, les premières fois ; et elle tourne.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mesurerSignes, resumerSignes, placeDe, parole } from '../tools/sondes/signes-204.mjs';
import { chargerEcran204 } from '../tools/sondes/carte-204.mjs';

const FL = { vives: 50, montrees: 45, touche: 30, trait: 15, perdant: 0, mots: 8, dits: 6, loin: 3 }, partie = (minutes, bras, premieres = {}, tours = minutes.map(() => 1)) => ({ plan: 'attendre3', graine: 1, orphelines: 1, tailles: [{ taille: '1400x966', images: 100, pres: 1, sur: 0, comptes: 20, muets: 1, minutes, tours, sautent: { bras: 2 }, fleches: { ...FL } }], bras, passages: { tous: 2, dits: 1 }, premieres });

test('206 f, 208 : le résumé des signes : la médiane des sauts par minute, la part des bras sans cause, l\'attente d\'une première phrase', () => {
  const cas = { numero: 1, tic: 100, fin: 125, etat: 'attente' }, R = resumerSignes([partie([0, 1, 5], { arretes: 90, sans: 9, cas: [cas] }, { attend: { montre: 10, dit: 14, fois: 1 } }), partie([1, 2], { arretes: 10, sans: 0, cas: [] }, { attend: { montre: 20, dit: null, fois: 0 } })]), T = R.tailles['1400x966'];
  assert.deepEqual(T.sauts, { mediane: 1, p95: 5, pire: 5, tenu: 80 });
  // (216 a) une flèche qui se retourne passe de l'autre côté du contact : ce n'est pas un saut, et le relevé dit les deux nombres
  assert.deepEqual(T.tours, { parMinute: 1, avec: { mediane: 2, p95: 6, pire: 6 } }); assert.deepEqual(T.fleches, { muettes: 10, touche: 66.7, trait: 33.3, perdant: 0, motsMuets: 25, motsLoin: 50 }, '(225) et le mot du combat : sans place, ou au bout d\'un trait'); assert.equal(R.orphelines, 2);
  assert.deepEqual([T.minutes, T.images, T.pres, T.sur, T.sautent.bras], [5, 200, 1, 0, 4]); assert.deepEqual([T.comptes, T.muets], [40, 5], '208 b, 1 : ce qui s\'éteint sans que son compte soit écrit');
  assert.deepEqual(R.bras, { arretes: 100, sans: 9, part: 9, cas: 1, longs: 1, attente: 1 }); assert.deepEqual(R.cas, [{ plan: 'attendre3', graine: 1, ...cas }]); assert.deepEqual(R.passages, { tous: 4, dits: 2 });
  assert.deepEqual(R.premieres.attend, { parties: 2, dites: 1, attente: 4, attenteP95: 4, redites: 0 });
});
test('la sonde des signes joue une partie à l\'écran : des signes, leur bilan 204-1 et 204-2, et leurs premières phrases', async () => {
  const q = mesurerSignes(await chargerEcran204(), 'attendre3', 1, { tailles: [[1400, 966]], fin: 1100 }), [t] = q.tailles, [b] = q.bilans;
  assert.equal(t.images, 220); assert.equal(b.images, 110); assert.ok(t.minutes.length >= 1); assert.equal(t.sur, 0); assert.equal(q.orphelines, 0, 'une phrase ne parle jamais d\'un signe absent (219 c)'); assert.ok(Object.keys(q.premieres).length >= 1); assert.ok(Object.values(q.premieres).some(p => p.dit !== null)); assert.ok(q.bras.arretes > 5); assert.equal(q.bras.sans, 0, 'un bras arrêté dit par quoi (208 ; causes-208)');
  assert.ok(Object.keys(b.genres).every(g => !/^bras\.|^combat\./.test(g)), 'plus un mot d\'un bras ni d\'un combat sur la carte');
});
test('219 b : la sonde lit où est la pointe de chaque flèche : elle touche le contact, ou un trait l\'y relie ; un retournement se compte à part', async () => {
  // (T2b-9, 215 d : une coupe parée coûte son Appel à Azur, la partie 15 n'est plus la même ; et les ciseaux, au contact depuis, y prennent des places : là, un trait relie la flèche. Elle touche le contact
  // plus souvent qu'un trait ne l'y relie sur deux parties ensemble, 15 et 2 ; le reste se lit à la graine 15. Forme d'avant : la seule graine 15)
  const E = await chargerEcran204(), jouee = g => mesurerSignes(E, 'assaut', g, { tailles: [[1400, 966]], fin: 2500 }).tailles[0], t = jouee(15), F = t.fleches, D = jouee(2).fleches; assert.equal(D.touche + D.trait, D.montrees);
  assert.ok(F.vives > 100 && F.montrees <= F.vives && F.montrees > 0.8 * F.vives, JSON.stringify(F)); assert.equal(F.touche + F.trait, F.montrees, 'l\'un ou l\'autre'); assert.ok(F.touche + D.touche > F.trait + D.trait); assert.ok(F.perdant < 0.05 * F.montrees, `${F.perdant} couvrent le perdant`); assert.ok(t.tours.reduce((a, b) => a + b, 0) > 3); assert.equal(t.tours.length, t.minutes.length);
});
// (249 a) « Vu il y a N s » vient et s'en va à côté du losange de son cœur, qui ne bouge pas : la sonde y comptait un saut
test('249 a, la sonde des sauts : un mot qui paraît à côté d\'une pastille immobile n\'est pas un saut ; la pastille bougée, si', () => {
  const seul = { x: 100, y: 50, l: 24, ax: 100, ay: 50, large: 12, azur: true }, droite = { ...seul, x: 176, l: 176 }, gauche = { ...seul, x: 24, l: 176 }, bas = { ...droite, y: 95 }, loin = { ...seul, x: 134 }, mot = { ...droite, large: 0 };
  for (const [a, b] of [[seul, droite], [droite, seul], [droite, gauche], [droite, { ...droite, x: 181, l: 186 }]]) assert.equal(parole(placeDe(a), b), true); for (const [a, b] of [[seul, bas], [droite, bas], [seul, loin], [mot, { ...mot, x: 24 }]]) assert.equal(parole(placeDe(a), b), false);
});
