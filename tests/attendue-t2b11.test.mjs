// Lot T2b-11 (docs/v2/s1/lot-t2b-11.md), le huitième joueur neuf : « Lever une épingle que je viens de poser par erreur : tant qu'elle est en pointillés, la toucher me demande « Remplacer quelle épingle ? » ».
// La règle : une épingle en route (soumise à la pause, notée faute d'Appel libre, ou sous le verrou d'une épingle remplacée) se touche comme une épingle posée, et sa feuille propose de la lever.
import test from 'node:test';
import assert from 'node:assert/strict';
import { banc, resume, appeler, route, DEPART, FLOCON, NU, EPINGLE, JALONS, TACHE, TOUT } from './aides/ordres-s2c1.mjs';
import { modeleHud, disposition } from '../src/interface/hud.js';
import { TETE_EPINGLE } from '../src/interface/selection.js';
import { TYPES_EPINGLE } from '../src/interface/lecteur-trame.js';
import { relever } from './aides/lexique.mjs';

const POSEES = [{ numero: 3, x: 60, y: 40, t0: 100 }, { numero: 9, x: 30, y: 84, t0: 200 }];
const carte = b => modeleHud({ vue: b.vue, etat: b.etat(), camera: b.camera, disposition: disposition(823, 707), notions: TOUT }).feuille;
const mots = b => { const f = carte(b); return [...f.vu, ...f.pourquoi].join(' '); };
const tete = (b, c) => { const p = b.ecran(c); return { x: p.x, y: p.y - TETE_EPINGLE }; };
const appelsMontres = b => b.etat().attendus.filter(a => a.genre === 'appel');
const LEVER = n => ({ type: 'rappeler', epingle: n });
/** L'Appel posé en NU, à la pause : le dernier Appel libre est pris, l'épingle est en pointillés. */
const posee = (o = {}) => { const b = banc(o); b.clic(NU); assert.deepEqual(b.soumis, [appeler(NU, 'etendue')]); assert.equal(appelsMontres(b).length, 1); return b; };

test('T2b-11 (§ 1) : à la pause, toucher l\'épingle qu\'on vient de poser ouvre sa feuille et propose de la lever ; avant, « Remplacer quelle épingle ? »', () => {
  for (const ou of [b => b.ecran(NU), b => tete(b, NU)]) {
    const b = posee(); b.clicEn(ou(b));
    assert.equal(resume(b), 'feuille attendue'); assert.equal(b.soumis.length, 1, 'aucun second Appel');
    assert.deepEqual(carte(b).decisions.map(d => [d.nom, d.inactif ?? false]), [['lever', false]]); assert.match(mots(b), /pas encore posée/);
  }
});

test('T2b-11 : levée, elle s\'en va de la carte aussitôt ; posée au tic d\'après, elle se lève, une seule fois', () => {
  const b = posee(); b.clicEn(tete(b, NU)); assert.ok(b.ctl.bouton('lever'));
  assert.deepEqual([resume(b), appelsMontres(b), b.soumis.length], ['repos', [], 1]);
  b.trame({ epingles: [...POSEES, { numero: 12, x: NU[0], y: NU[1], t0: 301 }], jetons: { libres: 0 } }); assert.deepEqual(b.soumis.slice(1), [LEVER(12)]);
  b.trame({ epingles: [...POSEES, { numero: 12, x: NU[0], y: NU[1], t0: 301 }], jetons: { libres: 0 } }); b.trame(); assert.equal(b.soumis.length, 2);
});

test('T2b-11 : une ancienne épingle au même point reste ; celle qui n\'arrive pas (l\'Appel refusé) ne fait rien lever', () => {
  const vieille = { numero: 7, x: NU[0], y: NU[1], t0: 40, type: TYPES_EPINGLE.morsure ?? 5 };
  const b = posee(); b.clicEn(tete(b, NU)); b.ctl.bouton('lever'); b.trame({ epingles: [...POSEES, vieille] }); assert.equal(b.soumis.length, 1);
  // les deux au même point : toucher là ouvre la feuille de l'épingle posée
  const p = posee(); p.trame({ epingles: [...POSEES, vieille], jetons: { libres: 0, verrous: [{ fin: 9999, x: NU[0], y: NU[1], type: 'etendue' }] } }); p.clicEn(tete(p, NU)); assert.equal(resume(p), 'feuille epingle');
  for (let k = 0; k < 40; k++) b.trame(); b.trame({ epingles: [...POSEES, { numero: 14, x: NU[0], y: NU[1], t0: 340 }] }); assert.equal(b.soumis.length, 1, 'oubliée depuis longtemps');
  // le tic recule : une partie neuve
  const c = posee(); c.clicEn(tete(c, NU)); c.ctl.bouton('lever'); c.trame({ tic: 5 }); c.trame({ epingles: [...POSEES, { numero: 15, x: NU[0], y: NU[1], t0: 303 }] }); assert.equal(c.soumis.length, 1);
});

test('T2b-11 : un Appel noté, faute d\'Appel libre, se lève sans rien envoyer ; il ne part jamais', () => {
  const b = banc({ monde: { jetons: { libres: 0 } } }); b.clic(EPINGLE); b.ctl.bouton('lever'); b.clic(NU); assert.deepEqual([b.soumis, appelsMontres(b).length], [[LEVER(3)], 1]);
  b.clicEn(tete(b, NU)); assert.equal(resume(b), 'feuille attendue'); assert.match(mots(b), /attend/); assert.ok(b.ctl.bouton('lever')); assert.deepEqual(appelsMontres(b), []);
  for (let k = 0; k < 5; k++) b.trame({ jetons: { libres: 1 } }); assert.deepEqual(b.soumis, [LEVER(3)]);
});

test('T2b-11 : l\'épingle qui attend sous le verrou d\'une autre (après « Remplacer ») se touche aussi ; levée, elle attend d\'être posée, et la feuille le dit', () => {
  const attend = { jetons: { libres: 0, verrous: [{ fin: 360, x: NU[0], y: NU[1], type: 'etendue' }] }, epingles: [POSEES[1]] }, b = banc({ monde: attend });
  b.clicEn(tete(b, NU)); assert.equal(resume(b), 'feuille attendue'); assert.match(mots(b), /attend/); assert.ok(b.ctl.bouton('lever')); assert.deepEqual([b.soumis, resume(b)], [[], 'repos']);
  b.clicEn(tete(b, NU)); assert.equal(resume(b), 'feuille attendue'); assert.match(mots(b), /levée/); assert.deepEqual(carte(b).decisions, []); assert.equal(b.ctl.bouton('lever'), false);
  for (let k = 0; k < 30; k++) b.trame(); assert.deepEqual(b.soumis, []);
  b.trame({ epingles: [POSEES[1], { numero: 13, x: NU[0], y: NU[1], t0: 330 }], jetons: { libres: 0 } }); assert.deepEqual(b.soumis, [LEVER(13)]);
});

test('T2b-11 : la feuille ouverte quand le temps repart devient celle de l\'épingle posée', () => {
  const b = posee(); b.clicEn(tete(b, NU)); b.trame({ epingles: [...POSEES, { numero: 12, x: NU[0], y: NU[1], t0: 301 }], jetons: { libres: 0 } });
  assert.equal(resume(b), 'feuille epingle'); assert.equal(b.etat().feuille.numero, 12); assert.ok(b.ctl.bouton('lever')); assert.deepEqual(b.soumis.at(-1), LEVER(12));
  const c = posee(); c.clicEn(tete(c, NU)); for (let k = 0; k < 5; k++) c.trame(); assert.equal(resume(c), 'repos', 'l\'Appel refusé : la feuille se ferme');
});

test('T2b-11 (157 b) : sur un flocon, la même feuille, qui dit qu\'un Appel y part déjà', () => {
  const b = banc({ monde: { jetons: { libres: 2 } } }); b.clic(FLOCON); assert.equal(b.soumis.length, 1); b.clic(FLOCON);
  assert.equal(resume(b), 'feuille attendue'); assert.match(mots(b), /Un Appel part déjà vers ce flocon/); assert.equal(b.soumis.length, 1);
  assert.ok(b.ctl.bouton('lever')); b.trame({ epingles: [...POSEES, { numero: 12, x: b.soumis[0].x, y: b.soumis[0].y, t0: 301, type: TYPES_EPINGLE.gisement }] }); assert.deepEqual(b.soumis.at(-1), LEVER(12));
});

test('T2b-11 : une Route en route se touche à n\'importe lequel de ses jalons ; un Tenir ou un [D\'abord] promis s\'en va avec l\'épingle levée', () => {
  const r = banc(); r.ordre('route'); for (const j of JALONS.slice(0, 3)) r.clic(j); r.ctl.bouton('envoyer'); assert.deepEqual(r.soumis, [route(JALONS.slice(0, 3))]);
  r.clic(JALONS[1]); assert.equal(resume(r), 'feuille attendue'); r.ctl.bouton('lever'); r.trame({ epingles: [...POSEES, { numero: 12, x: JALONS[0][0], y: JALONS[0][1], t0: 301, type: TYPES_EPINGLE.route }] }); assert.deepEqual(r.soumis.at(-1), LEVER(12));
  // son premier jalon passé aussitôt, l'épingle paraît au deuxième : c'est encore elle
  const v = banc(); v.ordre('route'); for (const j of JALONS.slice(0, 3)) v.clic(j); v.ctl.bouton('envoyer'); v.clic(JALONS[0]); v.ctl.bouton('lever');
  v.trame({ epingles: [...POSEES, { numero: 12, x: JALONS[1][0], y: JALONS[1][1], t0: 301, type: TYPES_EPINGLE.route }] }); assert.deepEqual(v.soumis.at(-1), LEVER(12));
  for (const o of ['tenir', 'dabord']) {
    const b = banc(); b.clic(TACHE); const c = b.soumis[0]; b.ordre(o); b.clic([c.x, c.y]); b.ctl.bouton('fermer'); const n = b.soumis.length;
    b.clicEn(tete(b, [c.x, c.y])); assert.equal(resume(b), 'feuille attendue', o); b.ctl.bouton('lever');
    b.trame({ epingles: [...POSEES, { numero: 12, x: c.x, y: c.y, t0: 301 }], jetons: { libres: 0 } }); for (let k = 0; k < 20; k++) b.trame();
    assert.deepEqual(b.soumis.slice(n), [LEVER(12)], o);
  }
});

test('T2b-11 : juste après l\'avoir levée, un autre Appel se note au lieu de demander quelle épingle remplacer ; à côté de l\'épingle, le toucher pose toujours', () => {
  const b = posee(); b.clicEn(tete(b, NU)); b.ctl.bouton('lever'); b.clic([20, 30]); assert.deepEqual([b.etat().question, appelsMontres(b).length], [null, 1]);
  const c = posee({ monde: { jetons: { libres: 2 } } }); c.clic([NU[0] + 12, NU[1]]); assert.equal(c.soumis.length, 2); assert.equal(resume(c), 'repos');
  const d = posee(); d.clicEn({ x: d.ecran(NU).x + 30, y: d.ecran(NU).y }); assert.equal(resume(d), 'question');
  // une autre feuille ouverte : elle se ferme, celle de l'épingle en route s'ouvre
  const e = posee(); e.clic(EPINGLE); assert.equal(resume(e), 'feuille epingle'); e.attendre(600); e.clicEn(tete(e, NU)); assert.equal(resume(e), 'feuille attendue');
});

test('T2b-11 : la souris sur l\'épingle en route n\'annonce pas un Appel que le clic ne poserait pas (211 a)', () => {
  const b = posee({ appelDroit: true, monde: { jetons: { libres: 2 } } }); b.p('bouge', tete(b, NU), -1); b.attendre(20); assert.equal(b.etat().visee, null);
});

test('T2b-11 : au J1 aussi, où la feuille n\'a qu\'un bouton ; ses phrases passent le lexique', () => {
  const b = banc({ notions: null }); b.clic(NU); b.clicEn(tete(b, NU)); assert.equal(resume(b), 'feuille attendue');
  const f = modeleHud({ vue: b.vue, etat: b.etat(), camera: b.camera, disposition: disposition(823, 707) }).feuille; assert.equal(f.decision?.nom, 'lever');
  assert.deepEqual([...f.vu, ...f.pourquoi].flatMap(t => relever(t)), []);
});
