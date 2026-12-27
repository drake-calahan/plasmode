// Décision 211-4 du cahier du J3 (§ 0.93, lot T2b-1d) : « [Remplacer] garde l'ordre de l'épingle : une Morsure déplacée reste une Morsure. Si la nouvelle place ne peut pas la porter, l'écran le dit
// avant et ne change rien. » Un joueur neuf déplaçait sa Morsure par [Remplacer] : l'épingle devenait un Appel, sans un mot, et Azur n'était plus mordue. La règle `remplacer` tire le type de la
// cible (commandes.js) et ne change pas ; c'est l'écran qui demande l'ordre qu'elle porte. À la souris et à la croix, le mot vient avant le geste ; au doigt, la ligne vient après, et rien n'a changé.
import test from 'node:test';
import assert from 'node:assert/strict';
import { TYPES_EPINGLE, TYPE_MORSURE } from '../src/interface/lecteur-trame.js';
import { modeleHud, disposition } from '../src/interface/hud.js';
import { segment } from './aides/eveil-trame.mjs';
import { banc, resume, CORPS, NU, TOUT, MUR } from './aides/ordres-s2c1.mjs';

// Azur passe sous deux bras (60 et 64, jusqu'à y = 58), et s'en va loin d'un troisième (84, 52) : (84, 75) n'est mordue d'aucune cellule
const AZUR = [...segment(56, 59, 84, 59), ...segment(84, 59, 84, 75)].map(([x, y]) => [x, y, 2]);
const BRAS = [...CORPS, ...segment(60, 52, 60, 58), ...segment(64, 52, 64, 58), ...segment(66, 52, 84, 52)];
const ICI = [60, 59], LA = [64, 59], TROP_LOIN = [84, 75], TOUT_PRES = [70, 59];
const epingles = (type = TYPE_MORSURE, [x, y] = ICI) => [{ numero: 3, x, y, type, t0: 100 }, { numero: 9, x: 30, y: 84, t0: 200 }];
const lieu = (o = {}, plus = {}) => banc({ appelDroit: true, monde: { corps: BRAS, etrangers: AZUR, epingles: epingles(), ...o }, ...plus });
/** La feuille de l'épingle 3 ouverte, [Remplacer] touché ; la tête de la goutte est au-dessus de sa cellule : le toucher va à sa pointe. */
function attend(b, [x, y] = ICI) { b.clic([x, y - 0.5]); assert.equal(b.etat().feuille?.genre, 'epingle', resume(b)); assert.equal(b.ctl.bouton('remplacerEpingle'), true); return b; }
const mordre = ([x, y]) => ({ type: 'mordre', cible: 2, x, y }), lever = { type: 'rappeler', epingle: 3 };
const visee = b => { const v = b.etat().visee; return v === null ? null : [v.mot, v.refus]; };
const types = b => b.soumis.map(c => c.type);

test('211-4 : une Morsure déplacée reste une Morsure — un Appel libre : elle est posée là et l\'ancienne s\'en va, au même toucher ; jamais un Appel. Avant : `remplacer`, et l\'épingle devenait un Appel', () => {
  const b = attend(lieu()); b.clic(LA);
  assert.deepEqual(b.soumis, [mordre(LA), lever]); assert.equal(resume(b), 'repos', 'ni feuille ni aperçu : l\'ordre est donné');
  assert.equal(b.ligne(), null, 'rien à dire : elle y est');
});

test('211-4 : sans Appel libre, l\'ancienne se lève et la Morsure part d\'elle-même avec son Appel, un pouls après, même si autre chose s\'est ouvert ; l\'écran l\'annonce', () => {
  const o = { jetons: { libres: 0 } }, b = attend(lieu(o)); b.clic(LA);
  assert.deepEqual(b.soumis, [lever]); assert.match(b.ligne(), /^Ta Morsure change de place : elle repart là dès que son Appel se libère, en 6 s au plus\.$/);   // (208 b, 5 ; forme d'avant : « dans 1 pouls »)
  b.trame({ ...o, epingles: epingles().slice(1) }); assert.deepEqual(b.soumis, [lever], 'son Appel n\'est pas encore libre');
  b.clic([52.5, 52.5]); const ouvert = resume(b); assert.notEqual(ouvert, 'repos');
  b.trame({ epingles: epingles().slice(1), jetons: { libres: 1 } }, null, 60); assert.deepEqual(b.soumis, [lever, mordre(LA)]); assert.equal(resume(b), ouvert, 'ce que le joueur a ouvert reste ouvert');
  b.trame({ epingles: epingles().slice(1), jetons: { libres: 1 } }, null, 60); assert.equal(b.soumis.length, 2, 'une seule fois');
});

test('211-4 : quand son Appel se libère et que la place ne porte plus la Morsure, elle ne part pas sans un mot — l\'aperçu s\'ouvre (il dit pourquoi) ; Azur partie, l\'écran le dit', () => {
  const o = { jetons: { libres: 0 } }, seule = epingles().slice(1), sans = BRAS.filter(([x, y]) => !(y > 53 && (x === 60 || x === 64)));
  const b = attend(lieu(o)); b.clic(LA); b.trame({ epingles: seule, jetons: { libres: 1 }, corps: sans }, null, 60);
  assert.deepEqual(b.soumis, [lever]); assert.equal(b.etat().fantome?.type, 'mordre');
  const c = attend(lieu(o)); c.clic(LA); c.trame({ epingles: seule, jetons: { libres: 1 }, etrangers: [[84, 75, 2]] }, null, 60);
  assert.deepEqual(c.soumis, [lever]); assert.match(c.ligne(), /^Morsure annulée/);
});

test('211-4 : une place qui ne peut pas porter la Morsure — le toucher dit pourquoi, rien ne part, l\'épingle reste, et la feuille attend encore', () => {
  for (const [ou, phrase] of [[TROP_LOIN, /^Ton corps ne la touche pas ici\. Ta Morsure reste où elle est/], [NU, /^Rien à mordre ici/], [[40, 52], /^Rien à mordre ici/], [MUR, /^Rien à mordre ici/], [ICI, /^Ta Morsure est déjà ici/]]) {
    const b = attend(lieu()); b.attendre(800); b.clic(ou);
    assert.deepEqual(b.soumis, [], `${ou}`); assert.match(b.ligne() ?? '', phrase, `${ou}`); assert.equal(b.etat().feuille?.cible, 'attente', `${ou}`);
    b.clic(LA); assert.deepEqual(b.soumis, [mordre(LA), lever], `${ou} : le toucher d'après est la bonne place`);
  }
});

test('211-4 : l\'écran le dit avant, à la souris — « Mordre ici » là où elle mordrait, la cause là où elle ne le pourrait pas ; le mot et le clic disent toujours la même chose', () => {
  const b = attend(lieu());
  b.survol(LA); assert.deepEqual(visee(b), ['Mordre ici', false]); assert.deepEqual([b.etat().visee.x, b.etat().visee.y], LA);
  b.survol(TROP_LOIN); assert.deepEqual(visee(b), ['Ton corps ne la touche pas ici', true]);
  b.survol(NU); assert.deepEqual(visee(b), ['Rien à mordre ici', true]);
  b.survol(ICI); assert.deepEqual(visee(b), ['Ta Morsure est déjà ici', true]);
  // le corps pousse sous une souris immobile : le mot suit
  const c = attend(lieu({ corps: BRAS.filter(([x, y]) => !(x === 64 && y > 53)) }));
  c.survol(TROP_LOIN); assert.equal(visee(c)[1], true); c.trame({ corps: [...BRAS, ...segment(84, 52, 86, 52), ...segment(86, 52, 86, 75), [85, 75]] }); c.attendre(20); assert.deepEqual(visee(c), ['Mordre ici', false]);
  for (const ou of [LA, TOUT_PRES, TROP_LOIN, NU, ICI, [40, 52], [72, 30], [58, 59], [75, 59], [84, 66], [80, 62]]) {
    const d = attend(lieu()); d.attendre(800); d.survol(ou); const v = visee(d); d.clic(ou);
    assert.equal(types(d).includes('mordre'), v !== null && v[1] === false, `${ou} : ${v}`); assert.equal(types(d).includes('remplacer') || types(d).includes('appeler'), false, `${ou}`);
  }
});

test('211-4 : à la croix du clavier aussi, le mot, puis Entrée', () => {
  const b = attend(lieu()); b.touche('KeyC');
  for (let k = 0; k < 40 && !(b.etat().croix.x === LA[0]); k++) b.touche(b.etat().croix.x < LA[0] ? 'ArrowRight' : 'ArrowLeft');
  for (let k = 0; k < 40 && !(b.etat().croix.y === LA[1]); k++) b.touche(b.etat().croix.y < LA[1] ? 'ArrowDown' : 'ArrowUp');
  assert.equal(b.etat().feuille?.cible, 'attente'); assert.deepEqual(visee(b), ['Mordre ici', false]);
  b.touche('Enter'); assert.deepEqual(b.soumis, [mordre(LA), lever]);
});

test('211-4 : la feuille qui attend dit ce que l\'ordre vise — la rivale pour une Morsure, le corps pour un Tenir, la cible d\'avant pour un Appel', () => {
  const ligne = b => modeleHud({ vue: b.vue, etat: b.etat(), camera: b.camera, disposition: disposition(823, 707), notions: TOUT }).feuille.pourquoi[0];
  assert.match(ligne(attend(lieu())), /rivale.*Morsure/); assert.match(ligne(attend(lieu({ epingles: epingles(TYPES_EPINGLE.tenir, [80, 52]) }), [80, 52])), /ton corps.*Tenir/i);
  assert.equal(ligne(attend(lieu({ epingles: epingles(TYPES_EPINGLE.etendue, [60, 40]) }), [60, 40])), 'Touche la nouvelle cible de l\'épingle.');
});

test('211-4 : un Tenir déplacé reste un Tenir — un autre bras de ton corps, un flocon tenu ; ailleurs, le mot avant, la ligne après, rien ne part. Avant : « C\'est ton corps », et le sol nu partait pour être refusé', () => {
  const o = { epingles: epingles(TYPES_EPINGLE.tenir, [80, 52]) }, b = attend(lieu(o), [80, 52]);
  b.survol([60, 56]); assert.deepEqual(visee(b), ['Tenir ce bras', false]); b.clic([60, 56]);
  assert.deepEqual(b.soumis, [{ type: 'remplacer', epingle: 3, x: 60, y: 56, ordre: 'tenir' }]);
  const c = attend(lieu(o), [80, 52]); c.survol(NU); assert.deepEqual(visee(c), ['Rien à tenir ici', true]); c.clic(NU);
  assert.deepEqual(c.soumis, []); assert.match(c.ligne(), /^Tenir vise ton corps/); assert.equal(c.etat().feuille?.cible, 'attente');
});

test('211-4 : un Appel déplacé reste un Appel, comme avant, et son trait vient sous la souris ; trop loin, l\'écran le dit avant', () => {
  const o = { epingles: epingles(TYPES_EPINGLE.etendue, [60, 40]) }, b = attend(lieu(o), [60, 40]);
  b.survol(NU); const v = b.etat().visee; assert.ok(v.trait !== null && v.trait.length >= 4, 'son trait'); assert.equal(v.mot, null);
  b.clic(NU); assert.deepEqual(b.soumis, [{ type: 'remplacer', epingle: 3, x: NU[0], y: NU[1] }]); assert.equal(b.etat().visee, null);
  const c = attend(lieu(o), [60, 40]); c.survol(MUR); assert.equal(visee(c), null); c.clic(MUR); assert.deepEqual(c.soumis, []);
});

test('211-4 : une Route et un Relier ne se déplacent pas d\'un point — [Remplacer] arme le même ordre ; l\'ancien reste jusqu\'à ce que le nouveau parte, puis s\'en va ; Échap ne change rien', () => {
  const route = (o = {}) => attend(lieu({ epingles: epingles(TYPES_EPINGLE.route, [60, 40]), ...o }), [60, 40]);
  const b = route(); assert.equal(b.etat().arme, 'route'); assert.equal(b.etat().feuille, null); assert.match(b.ligne(), /^Touche les jalons de ta Route/);
  b.clic([60, 30]); assert.deepEqual(b.soumis, []); b.clic([44, 26]); assert.deepEqual(b.soumis, []); b.touche('Enter');
  assert.deepEqual(b.soumis, [{ type: 'appeler', ordre: 'route', jalons: [[60, 30], [44, 26]] }, lever]); assert.equal(b.etat().arme, null);
  // sans Appel libre : l'ancienne se lève, la Route part avec l'Appel qu'elle rend ; aucune question
  const c = route({ jetons: { libres: 0 } }); c.clic([60, 30]); c.clic([44, 26]); c.touche('Enter');
  assert.deepEqual(c.soumis, [lever]); assert.equal(c.etat().question, null);
  c.trame({ epingles: epingles().slice(1), jetons: { libres: 1 } }, null, 60); assert.deepEqual(types(c), ['rappeler', 'appeler']); assert.equal(c.soumis[1].ordre, 'route');
  // Échap : rien n'est parti ; la Route d'après, armée à la barre, ne remplace rien
  const d = route(); d.clic([60, 30]); d.touche('Escape'); d.touche('Escape'); assert.deepEqual(d.soumis, []); assert.equal(d.etat().arme, null);
  d.ordre('route'); d.clic([60, 30]); d.clic([44, 26]); d.touche('Enter'); assert.deepEqual(types(d), ['appeler']);
  const r = attend(lieu({ epingles: epingles(TYPES_EPINGLE.relier, [60, 40]) }), [60, 40]); assert.equal(r.etat().arme, 'relier'); assert.match(r.ligne(), /^Touche tes deux bras/);
});
