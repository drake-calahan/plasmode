// Lot T2b-11 (docs/v2/s1/lot-t2b-11.md), le huitième joueur neuf, nº 10 : « Échap ne ferme pas « Gestes » » ; « Éteindre la Lentille ouvre d'abord un second état, avec des contours sans légende ».
import test from 'node:test';
import assert from 'node:assert/strict';
import { ecouter } from '../src/interface/ecoute.js';
import { creerEcranJ2 } from '../src/interface/ecran-j2.js';
import { creerHud } from '../src/interface/hud.js';
import { AIDE_GESTES } from '../src/interface/textes/acte1.js';
import { banc } from './aides/ordres-s2c1.mjs';
import { chercher, creerDocument, role, visible } from './aides/dom.mjs';
import { relever } from './aides/lexique.mjs';

/** La page, ses cartes et son clavier : le sélecteur que lit ecoute.js, rendu sur le document factice. */
function page() {
  const document = creerDocument(), controle = { bouton: () => true }, hud = creerHud({ document, racine: document.body, controle }), ecran = creerEcranJ2({ document, hud: hud.racine, controle });
  const F = {}, recu = [], fenetre = { document: { addEventListener() {}, removeEventListener() {}, hidden: false, querySelector: q => {
    const [, nom] = /^\.cartePleine:not\(\[hidden\]\)(?: \[data-nom="(\w+)"\])?$/.exec(q), c = chercher(document.body, e => e.className === 'cartePleine' && visible(e))[0] ?? null;
    if (c === null || nom === undefined) return c;
    const b = chercher(c, e => e.getAttribute && e.getAttribute('data-nom') === nom)[0] ?? null; return b === null ? null : { click: () => b.declencher('click') };
  } }, addEventListener: (t, f) => { F[t] = f; }, removeEventListener() {} };
  ecouter({ addEventListener() {}, removeEventListener() {} }, { touche: e => { if (e.phase === 'bas') recu.push(e.code); return true; }, annuler() {}, pointeur() {}, molette() {} }, { fenetre });
  const frapper = (code, o = {}) => { const e = { code, timeStamp: 0, pris: false, preventDefault() { e.pris = true; }, ...o }; F.keydown(e); return e.pris; };
  return { document, ecran, recu, frapper };
}
const TITRE = { rang: 1, lieu: 'detour', titre: 'Le détour', question: 'Où vas-tu ?', page: { titre: 'Jour 2', texte: 'La page.' }, boutons: ['commencer'], notions: ['appel'] };

test('T2b-11 (nº 10) : Échap ferme « Gestes » et rend la carte de titre, comme son bouton ; avant, rien ne se passait', () => {
  const p = page(); p.ecran.titre(TITRE); const carte = role(p.document.body, 'titre-j2'); chercher(carte, e => e.getAttribute && e.getAttribute('data-nom') === 'gestes')[0].declencher('click'); assert.equal(p.ecran.carteMontree(), 'aide');
  assert.equal(p.frapper('Escape', { repeat: true }), true); assert.equal(p.ecran.carteMontree(), 'aide', 'une touche tenue ne ferme rien'); assert.equal(p.frapper('Escape'), true); assert.equal(p.ecran.carteMontree(), 'titre'); assert.deepEqual(p.recu, [], 'la partie derrière ne la reçoit pas');
  // la carte de titre n'a pas de [Fermer] : Échap va au jeu, comme avant ; sans carte aussi
  p.frapper('Escape'); assert.deepEqual([p.ecran.carteMontree(), p.recu], ['titre', ['Escape']]); p.ecran.cacher(); p.frapper('Escape'); assert.equal(p.recu.length, 2);
});

test('T2b-11 (nº 10) : la Lentille allumée s\'éteint du premier coup, quelle qu\'elle soit ; touchée encore aussitôt, elle passe à la suivante ; plus tard, elle rallume la même', () => {
  const b = banc({ solidite: 2 }), lire = () => b.etat().lentille, toucher = () => { b.ctl.bouton('lentille'); return lire(); };
  b.ctl.bouton('lentille'); assert.equal(lire(), 1); b.attendre(5000); assert.equal(toucher(), 0, 'avant : la Solidité'); b.attendre(5000); assert.equal(toucher(), 1, 'la même');
  assert.equal(toucher(), 0, 'aussitôt aussi'); assert.equal(toucher(), 2, 'encore : la suivante'); b.attendre(5000); assert.equal(toucher(), 0); b.attendre(5000); assert.equal(toucher(), 2, 'la même');
  assert.equal(toucher(), 0); assert.equal(toucher(), 1, 'le tour recommence');
  // V fait comme le bouton
  b.touche('KeyV'); assert.equal(lire(), 0); b.attendre(5000); b.touche('KeyV'); assert.equal(lire(), 1);
});

test('T2b-11 : « Gestes » dit ce que fait la Lentille, dans les mots de l\'écran', () => {
  assert.match(AIDE_GESTES.lire, /V ou le bouton Lentille l'allume et l'éteint ; éteinte à l'instant, un appui de plus ouvre la suivante, s'il y en a une\./); assert.doesNotMatch(AIDE_GESTES.lire, /V change de lentille/); assert.deepEqual(relever(AIDE_GESTES.lire), []);
});
