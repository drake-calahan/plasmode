// Décision 204 (a) du cahier du J3 (§ 0.86), lot T2b-4 : [Poussée] ne se grise pas « ton bras y est déjà » quand le seul bras près de l'épingle est un bras que le joueur
// rétracte : la règle (chemin-poussee.js, `reliee`) ne compte pas ces cellules, et la Poussée passe. La trame dit lesquelles : PL_RENDUE, au champ 53, sur ses cellules.
// Mutations qui doivent faire échouer un essai : tools/sondes/mutations-t2b4.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { composerCorps } from '../src/logique/coeur.js';
import { soumettre, empreinteMonde } from '../src/logique/monde.js';
import { poserGisement } from '../src/logique/sol.js';
import * as F from '../src/interface/lecteur-trame.js';
import { refusPoussee } from '../src/interface/offre.js';
import { petiteScene, poser, coeurEn } from './aides/s1.mjs';
import { segment } from './aides/eveil-trame.mjs';
import { lecteurDuMonde } from './aides/rejeu-neuf.mjs';

const R = F.RAISONS, etape = (m, nom) => m.etapes.find(e => e.nom === nom).fonction(m);
const commander = (m, c) => { const e0 = m.evenements.length; soumettre(m, { org: 1, ...c }); etape(m, 'commandes'); return m.evenements.slice(e0); };
const refusDe = (m, c) => commander(m, c).filter(e => e.type === 'refus').map(e => e.code);
// un tronc du cœur (20, 28) à (60, 28), qui mange ; un bras vers le sud depuis (40, 28), qui ne mène à rien
const TRONC = [[20, 28], ...segment(21, 28, 60, 28)], BRAS = segment(40, 29, 40, 48);
function scene({ rentre = true, plus = [] } = {}) {
  const s = petiteScene({ L: 90, H: 70 }), m = s.monde, org = s.org; poserGisement(m, { k: 0, x: 60, y: 28, rayon: 2, quantite: 40, richesse: 1, odorat: 6 });
  poser(m, org, [...TRONC, ...BRAS]); coeurEn(m, org, 20, 28); composerCorps(m, org); m.etat.gisementsReveles[0] |= 1; m.notions = null; org.etat.coeurs[0].tresor[0] = 40;
  if (rentre) assert.deepEqual(refusDe(m, { type: 'rendre', x: 40, y: 40 }), []);
  poser(m, org, plus); composerCorps(m, org);
  assert.deepEqual(refusDe(m, { type: 'appeler', x: 40, y: 50, typeAppel: 'etendue' }), []);
  return { m, org, n: org.etat.intentions.at(-1).n, v: lecteurDuMonde(m)() };
}

test('204 (a) : la trame marque chaque cellule d\'un bras que le joueur rétracte, et elles seules ; l\'écrire ne touche pas à l\'état', () => {
  const { m } = scene(), avant = empreinteMonde(m), v = lecteurDuMonde(m)(); let n = 0;
  assert.equal(F.PL_RENDUE, 64);   // (221 e ; forme d'avant : 16, le bit de PL_SANS_APPEL dans la version en ligne)
  for (let i = 0; i < m.N; i++) { const dit = (v.porteeLame[i] & F.PL_RENDUE) !== 0; assert.equal(dit, m.proprio[i] === 1 && m.rendue[i] !== 0, `(${i % m.L}, ${(i / m.L) | 0})`); n += dit; }
  assert.ok(n >= BRAS.length - 2, `${n} marquées`); assert.equal(empreinteMonde(m), avant);
  assert.ok(scene({ rentre: false }).v.porteeLame.every(b => (b & F.PL_RENDUE) === 0), 'aucun bras ne rentre : aucune marque');
});

test('204 (a) : quand seul un bras qui se rétracte est à l\'épingle, [Poussée] est offerte, et la règle l\'accepte ; un bras qui reste la grise toujours', () => {
  const s = scene(); assert.equal(refusPoussee(s.v, s.n, 5), 0, 'l\'écran'); assert.deepEqual(refusDe(s.m, { type: 'pousser', epingle: s.n }), [], 'la règle');
  const vif = scene({ rentre: false }); assert.equal(refusPoussee(vif.v, vif.n, 5), R.brasDejaLa, 'l\'écran'); assert.deepEqual(refusDe(vif.m, { type: 'pousser', epingle: vif.n }), [R.brasDejaLa], 'la règle');
  // un second bras, qui reste, arrive au même endroit que celui qui part : ton bras y est bien
  const deux = scene({ plus: [...segment(46, 29, 46, 50), ...segment(42, 50, 45, 50)] }); assert.equal(refusPoussee(deux.v, deux.n, 5), R.brasDejaLa, 'l\'écran'); assert.deepEqual(refusDe(deux.m, { type: 'pousser', epingle: deux.n }), [R.brasDejaLa], 'la règle');
});
