// Lot T3-3, point 5 (décision 250 d et e du cahier du J3) : la ligne du carnet s'arrête avec le jeu, comme les bulles. En pause, ce qu'elle dit reste lisible ; à la reprise, elle a encore toutes les secondes qui
// lui restaient. Le conseil du cul-de-sac du dédale sortait bien, et passait pendant qu'on réfléchissait. Mutations : tools/sondes/mutations-t33.mjs (A).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { avecAnnonces, creerCarnetActe1 } from '../src/interface/carnet.js';
import { avecAttente, ligneDuBas } from '../src/interface/ligne-bas.js';

const carnet = (debut, fin, plus = {}) => { let t = 0; const ligne = { id: 'l', texte: 'Une ligne.', debut, fin, ...plus }; return { trame() {}, avancer(q) { t = q; }, ligne: () => (t >= debut && t < fin ? ligne : null) }; };
const suite = c => (t, { bulle = null, feuille = false, arret = false } = {}) => { c.avancer(t); return ligneDuBas(c, bulle, t, feuille, arret)?.texte ?? null; };

test('250 (d) : en pause la ligne reste à l\'écran, si longtemps qu\'on s\'arrête, et finit après avec les secondes qui lui restaient', () => {
  const voir = suite(avecAttente(carnet(2, 8))); assert.equal(voir(4), 'Une ligne.'); assert.equal(voir(4, { arret: true }), 'Une ligne.'); assert.equal(voir(300, { arret: true }), 'Une ligne.', 'cinq minutes à réfléchir'); assert.equal(voir(300), 'Une ligne.');
  assert.equal(voir(303.9), 'Une ligne.'); assert.equal(voir(304.1), null, 'quatre secondes encore, pas plus');
  // la suivante n'arrive pas non plus : rien ne passe dans le dos de celui qui lit
  const w = suite(avecAttente(carnet(6, 12))); w(4); w(4, { arret: true }); assert.equal(w(90, { arret: true }), null); assert.equal(w(90), null); assert.equal(w(92.1), 'Une ligne.');
});
test('250 (d) : celle d\'une coupe annoncée, qui presse, s\'arrête aussi : la coupe ne s\'approche pas en pause ; sous une bulle ou une feuille, rien ne change', () => {
  const presse = suite(avecAttente(carnet(0, 6, { presse: true }))); presse(1); presse(1, { arret: true }); assert.equal(presse(60, { arret: true }), 'Une ligne.'); assert.equal(presse(60, { feuille: true, arret: true }), null, 'la feuille est ouverte'); presse(60); assert.equal(presse(64.9), 'Une ligne.'); assert.equal(presse(65.1), null);
  const f = suite(avecAttente(carnet(0, 6, { presse: true }))); f(1); f(1, { feuille: true }); assert.equal(f(5.9), 'Une ligne.'); assert.equal(f(6.1), null, 'la feuille seule n\'arrête pas une ligne qui presse');
  const b = suite(avecAttente(carnet(0, 6))); b(1); b(1, { bulle: { id: 'x' }, arret: true }); assert.equal(b(50, { bulle: { id: 'x' } }), null); assert.equal(b(50), 'Une ligne.'); assert.equal(b(54.9), 'Une ligne.'); assert.equal(b(55.1), null);
});
test('250 (d) : une annonce du ressenti attend de même', () => {
  const c = avecAttente(avecAnnonces(creerCarnetActe1({ lieu: 'detour' }))), voir = suite(c); voir(0); c.annoncer({ cle: 'a', texte: 'A' }, 1); assert.equal(voir(2), 'A'); voir(2, { arret: true }); assert.equal(voir(100, { arret: true }), 'A'); assert.equal(voir(100), 'A');
});
// (la réunion de T2b-17, 245 c : la ligne se lit sous le panneau du revenu monté ; forme d'avant : « acteII && (!!etat.feuille || !!etat.question), arrete(etat) »)
test('250 (d et e) : la page dit l\'arrêt à la ligne du bas : la pause, un aperçu, la pioche ; au banc au rythme des tics, le temps s\'arrête déjà avec le jeu, et ni la ligne ni les bulles n\'attendent une reprise qui ne vient pas', () => {
  const src = readFileSync(new URL('../src/jeu/principal.js', import.meta.url), 'utf8');
  assert.match(src, /ligneDuBas\(carnet, bulleVue, temps, acteII && \(\(!!etat\.feuille && !\(etat\.feuille\.genre === 'bilan' && revenuMonte\(d\)\)\) \|\| !!etat\.question\), arrete\(etat\)\)/); assert.match(src, /const arrete = e => auTemps\(e\)\.pause === true \|\| !!e\.fantome \|\| !!e\.pioche;/);
  assert.match(src, /const EN_TICS = BANC && q\.get\('temps'\) === 'tics', auTemps = e => \(EN_TICS && e\.pause === true \? \{ \.\.\.e, pause: false \} : e\);/); assert.match(src, /contexte\.etat = auTemps\(controle\.etat\(\)\)/); assert.match(src, /if \(rencontres\) \{ const e = auTemps\(controle\.etat\(\)\); propositions\.avancer/); assert.match(src, /creerTempsAffiche\(EN_TICS\)/);
});
