// Lot L, tâche 7, première partie (cahier du jalon 2, § 7.7 ; J2-32 préalable ; § 0.5, décision 10 ; § 0.6, décision 21 ;
// § 0.7, décision 26 e) : la vérification de Premier contact, faite par tools/verif-contact.mjs.
// - Le relevé d'une partie : les instants (tic joué) de l'entaille de la brèche (drapeau E à 1), de la coupe (drapeau C à
//   1), de la merci (coeurAMerci, org Azur, attaquant 1) et de l'extinction d'Azur (plus de cellule) ; le premier instant
//   de chacun est gardé ; une merci donnée par Azur au joueur ne compte pas ; une extinction avant la merci compte comme
//   merci atteinte (décision 26 e).
// - Le verdict : l'expert coupe et met à merci sur chacune des graines 1 à 5 ; le novice coupe sur chacune et met à merci
//   sur au moins 3 des 5 ; chaque manque est nommé (graine, automate, ce qui manque).
// - Une partie jouée : aucun état neuf (l'empreinte et la suite de la partie sont celles de l'expert joué seul, relevé et
//   diagnostic compris), déterministe, matière gardée à 1e-12.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { creerPartie, avancerPartie, mondeDe, empreintePartie, etatPartie } from '../src/jeu/partie.js';
import { creerExpert } from '../src/jeu/automates/expert.js';
import * as V from '../tools/verif-contact.mjs';

const contact = () => JSON.parse(readFileSync(new URL('../src/logique/lieux/contact.json', import.meta.url), 'utf8'));

// un monde fabriqué réduit à ce que lit le relevé : le tic à jouer, les drapeaux de la brèche, les tailles des organismes
const mondeFaux = () => ({ tic: 0, etatJ2: { brecheE: 0, brecheC: 0 }, organismes: [null, { n: 40 }, { n: 40 }] });
// joue un « tic » fabriqué : le monde passe au tic suivant, comme après avancerPartie(P, 1)
function tic(r, m, evs = [], change = null) { if (change) change(m); m.tic++; V.suivreContact(r, m, evs); }

test('relevé : instants de E, de C, de la merci et de l\'extinction, au tic joué ; le premier gardé', () => {
  const r = V.nouveauReleve(), m = mondeFaux();
  assert.deepEqual([r.ticE, r.ticC, r.ticMerci, r.ticExtinction], [-1, -1, -1, -1]);
  for (let t = 0; t < 100; t++) tic(r, m);
  tic(r, m, [{ tic: 100, type: 'entaille', org: 2, attaquant: 1, cellule: 7 }], w => { w.etatJ2.brecheE = 1; });
  assert.equal(r.ticE, 100); assert.equal(r.ticEntaille, 100);
  for (let t = 101; t < 130; t++) tic(r, m);
  tic(r, m, [{ tic: 130, type: 'coupe', org: 2, attaquant: 1, cellules: 5 }], w => { w.etatJ2.brecheC = 1; });
  assert.equal(r.ticC, 130); assert.equal(r.ticCoupe, 130); assert.equal(r.ticE, 100);
  // une merci d'Azur sur le joueur (attaquant 2) ne compte pas
  tic(r, m, [{ tic: 131, type: 'coeurAMerci', coeur: 0, org: 1, attaquant: 2 }]);
  assert.equal(r.ticMerci, -1);
  tic(r, m, [{ tic: 132, type: 'coeurAMerci', coeur: 0, org: 2, attaquant: 1 }]);
  assert.equal(r.ticMerci, 132);
  tic(r, m, [{ tic: 133, type: 'coeurAMerci', coeur: 0, org: 2, attaquant: 1 }, { tic: 133, type: 'devore', org: 2, attaquant: 1 }]);
  assert.equal(r.ticMerci, 132, 'la première merci est gardée');
  assert.equal(r.acte, 'devore'); assert.equal(r.ticTraite, 133);
  tic(r, m, [], w => { w.organismes[2].n = 0; });
  assert.equal(r.ticExtinction, 134);
  tic(r, m);
  assert.equal(r.ticExtinction, 134, 'la première extinction est gardée');
  assert.equal(V.mercieAtteinte(r), true); assert.equal(V.extinctionAvantMerci(r), false);
  assert.equal(r.azurMin, 0);
});

test('relevé : une entaille ou une coupe hors de la brèche (drapeaux à 0) ne lève ni E ni C ; une entaille du joueur par Azur n\'est pas relevée', () => {
  const r = V.nouveauReleve(), m = mondeFaux();
  tic(r, m, [{ tic: 0, type: 'entaille', org: 1, attaquant: 2, cellule: 3 }]);
  assert.equal(r.ticEntaille, -1);
  tic(r, m, [{ tic: 1, type: 'entaille', org: 2, attaquant: 1, cellule: 9 }]);
  tic(r, m, [{ tic: 2, type: 'coupe', org: 2, attaquant: 1, cellules: 4 }]);
  assert.equal(r.ticEntaille, 1); assert.equal(r.ticCoupe, 2);
  assert.equal(r.ticE, -1); assert.equal(r.ticC, -1);
  assert.equal(V.mercieAtteinte(r), false);
});

test('relevé : Azur sans cellule avant la merci compte comme merci atteinte (décision 26 e), instant publié', () => {
  const r = V.nouveauReleve(), m = mondeFaux();
  for (let t = 0; t < 50; t++) tic(r, m, [], w => { w.organismes[2].n = 40 - t / 2; });
  tic(r, m, [], w => { w.organismes[2].n = 0; });
  assert.equal(r.ticExtinction, 50); assert.equal(r.ticMerci, -1);
  assert.equal(V.mercieAtteinte(r), true); assert.equal(V.extinctionAvantMerci(r), true);
});

// une ligne fabriquée d'une partie
const ligne = (automate, graine, { C = 1000, merci = 4000, ext = -1 } = {}) => ({
  lieu: 'contact', automate, graine, ticE: C < 0 ? -1 : C - 30, ticC: C, ticMerci: merci, ticExtinction: ext,
});
const cinq = (automate, f = () => ({})) => [1, 2, 3, 4, 5].map(g => ligne(automate, g, f(g)));

test('verdict : l\'expert coupe et met à merci sur chaque graine, le novice coupe sur chaque graine et met à merci sur 3 des 5', () => {
  const ok = V.verdictContact([...cinq('expert'), ...cinq('novice', g => (g <= 2 ? { merci: -1 } : {}))]);
  assert.equal(ok.passe, true, JSON.stringify(ok.manques));
  assert.deepEqual(ok.manques, []);
  assert.deepEqual([ok.expert.coupes, ok.expert.mercis, ok.novice.coupes, ok.novice.mercis], [5, 5, 5, 3]);
  // une extinction avant la merci compte
  const ext = V.verdictContact([...cinq('expert', g => (g === 4 ? { merci: -1, ext: 3000 } : {})), ...cinq('novice')]);
  assert.equal(ext.passe, true); assert.equal(ext.expert.mercis, 5); assert.equal(ext.expert.extinctions, 1);
});

test('verdict : chaque manque est nommé (automate, graine, ce qui manque)', () => {
  const v1 = V.verdictContact([...cinq('expert', g => (g === 3 ? { C: -1 } : {})), ...cinq('novice')]);
  assert.equal(v1.passe, false);
  assert.deepEqual(v1.manques, [{ automate: 'expert', graine: 3, manque: 'coupe' }]);
  const v2 = V.verdictContact([...cinq('expert', g => (g === 5 ? { merci: -1 } : {})), ...cinq('novice')]);
  assert.deepEqual(v2.manques, [{ automate: 'expert', graine: 5, manque: 'merci' }]);
  const v3 = V.verdictContact([...cinq('expert'), ...cinq('novice', g => (g <= 3 ? { merci: -1 } : {}))]);
  assert.equal(v3.passe, false);
  assert.deepEqual(v3.manques, [{ automate: 'novice', graine: null, manque: 'merci sur 2 graines sur 5 (au moins 3)' }]);
  const v4 = V.verdictContact([...cinq('expert'), ...cinq('novice', g => (g === 2 ? { C: -1, merci: -1 } : {}))]);
  assert.deepEqual(v4.manques, [{ automate: 'novice', graine: 2, manque: 'coupe' }]);
  assert.equal(v4.passe, false);
});

test('verdict : il faut les graines 1 à 5 de chaque automate, une fois chacune', () => {
  assert.throws(() => V.verdictContact(cinq('expert')), RangeError);
  assert.throws(() => V.verdictContact([...cinq('expert').slice(0, 4), ...cinq('novice')]), RangeError);
  assert.throws(() => V.verdictContact([...cinq('expert'), ligne('expert', 2), ...cinq('novice')]), RangeError);
});

test('partie jouée : aucun état neuf (même empreinte que l\'expert joué seul), déterministe, matière à 1e-12, ligne bien formée', () => {
  const duree = 1200;
  const a = V.jouerContact({ graine: 2, automate: 'novice', duree });
  const b = V.jouerContact({ graine: 2, automate: 'novice', duree });
  // l'expert à l'horizon 1, joué seul, sans relevé ni diagnostic
  const P = creerPartie(contact(), { graine: 2 }), X = creerExpert(1, { horizon: 1 });
  for (let t = 0; t < duree; t++) { if (avancerPartie(P, 1) === 0) break; X.apres(P); if (etatPartie(P).etat !== 'enCours') break; }
  assert.equal(a.empreinteFin, empreintePartie(P));
  assert.equal(mondeDe(P).tic, a.tics);
  const sans = o => { const c = { ...o }; delete c.secondes; return c; };
  assert.deepEqual(sans(a), sans(b));
  assert.ok(a.matiere.ecartMax <= 1e-12, `matière : ${a.matiere.ecartMax}`);
  assert.equal(a.lieu, 'contact'); assert.equal(a.automate, 'novice'); assert.equal(a.horizon, 1); assert.equal(a.graine, 2);
  for (const k of ['ticE', 'ticC', 'ticMerci', 'ticExtinction', 'ticEntaille', 'ticCoupe', 'ticContact', 'tics']) assert.ok(Number.isInteger(a[k]), k);
  assert.ok(['gagne', 'perdu', 'enCours'].includes(a.issue.etat));
  assert.ok(a.decisions.total >= 1 && a.decisions.total <= duree / 60);
  assert.equal(Object.values(a.decisions.parCode).reduce((s, n) => s + n, 0), a.decisions.total);
  assert.ok(Number.isInteger(a.azur.cellulesFin) && Number.isInteger(a.azur.cellulesMin));
  assert.throws(() => V.jouerContact({ graine: 0, automate: 'novice' }), RangeError);
  assert.throws(() => V.jouerContact({ graine: 1, automate: 'scripte' }), RangeError);
});

// Décision 76 (b) du J3 : tools/verif-contact.mjs lit la fin dans les données du lieu (contact.json), plus jamais en dur
// (forme d'avant : `const FIN = 7200`, horizon par défaut des parties ; le verdict ne lisait aucune fin). La fin de Premier
// contact est 6 000 (décision 72) : une merci (ou une extinction d'Azur) au tic 6 100 vient après la fin datée, la partie
// est une défaite, et le verdict la compte comme une merci manquée ; avant 6 000, elle compte. Une fin passée au verdict
// (option `fin`) l'emporte, pour relire des relevés d'une autre fin. Mutations : la fin remise en dur à 7 200 ; le verdict
// qui ne lit pas la fin ; la borne prise au sens large (merci au tic de la fin comptée).
test('décision 76 (b) du J3 : la vérification lit la fin dans contact.json ; une partie mise à merci au tic 6 100 est une défaite au verdict', () => {
  assert.equal(typeof V.finContact, 'function', 'tools/verif-contact.mjs doit exporter finContact');
  assert.equal(V.finContact(), contact().fin);
  assert.equal(V.finContact(), 6000);
  const fin = contact().fin;
  // une merci au tic 6 100 : défaite ; au tic 5 999 : merci
  const tard = V.verdictContact([...cinq('expert', g => (g === 3 ? { merci: 6100 } : {})), ...cinq('novice')]);
  assert.equal(tard.passe, false);
  assert.deepEqual(tard.manques, [{ automate: 'expert', graine: 3, manque: 'merci' }]);
  assert.equal(tard.expert.mercis, 4);
  const juste = V.verdictContact([...cinq('expert', g => (g === 3 ? { merci: fin - 1 } : {})), ...cinq('novice')]);
  assert.equal(juste.passe, true, JSON.stringify(juste.manques));
  const auBord = V.verdictContact([...cinq('expert', g => (g === 3 ? { merci: fin } : {})), ...cinq('novice')]);
  assert.deepEqual(auBord.manques, [{ automate: 'expert', graine: 3, manque: 'merci' }], 'au tic de la fin, la partie est déjà perdue');
  // une extinction d'Azur après la fin ne compte pas non plus ; le novice à 3 mercis dont une après la fin : 2 sur 5
  const ext = V.verdictContact([...cinq('expert', g => (g === 4 ? { merci: -1, ext: 6100 } : {})), ...cinq('novice')]);
  assert.deepEqual(ext.manques, [{ automate: 'expert', graine: 4, manque: 'merci' }]);
  const nov = V.verdictContact([...cinq('expert'), ...cinq('novice', g => (g <= 2 ? { merci: -1 } : g === 5 ? { merci: 6100 } : {}))]);
  assert.deepEqual(nov.manques, [{ automate: 'novice', graine: null, manque: 'merci sur 2 graines sur 5 (au moins 3)' }]);
  // la merci atteinte d'un relevé suit la même fin
  const r = V.nouveauReleve(); r.ticMerci = 6100;
  assert.equal(V.mercieAtteinte(r), false);
  assert.equal(V.mercieAtteinte(r, 7200), true);
  // une fin passée au verdict l'emporte (relevés d'une autre fin)
  assert.equal(V.verdictContact([...cinq('expert', g => (g === 3 ? { merci: 6100 } : {})), ...cinq('novice')], { fin: 7200 }).passe, true);
  // plus aucune fin écrite en dur dans l'outil
  assert.doesNotMatch(readFileSync(new URL('../tools/verif-contact.mjs', import.meta.url), 'utf8'), /\b(FIN\s*=\s*7200|7200\b)/);
});
