// Tâche S1-2d (décision 189 a du cahier du J3, § 0.71) : quatre phrases fausses qui partent avant la mise en ligne de T2a.
// - l'aide du [Cœur] disait « gratuit s'il a faim » partout ; à La lampe, un cœur ne marche jamais de lui-même et chacun de ses pas se paie ;
// Mutations qui doivent faire échouer un essai : tools/sondes/mutations-s2f.mjs, série Q.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { creerPartie, mondeDe } from '../src/jeu/partie.js';
import { pasGratuit } from '../src/logique/coeur.js';
import { casesBarre } from '../src/interface/ordres.js';
import { aideOrdre } from '../src/interface/textes/ordres.js';
import { creerHud, disposition, modeleHud } from '../src/interface/hud.js';
import { creerEcranJ2 } from '../src/interface/ecran-j2.js';
import { lireLieu } from './aides/s1.mjs';
import { creerDocument, role } from './aides/dom.mjs';
import { banc, TOUT } from './aides/ordres-s2c1.mjs';
import { relever, decrireManques } from './aides/lexique.mjs';

const net = t => t.replaceAll('\u00a0', ' '), conforme = t => { const m = relever(net(t)); assert.deepEqual(m, [], decrireManques(t, m)); };

// ---------------------------------------------------------------- le prix d'un pas, lieu par lieu

const PAYE = 'Cœur : touche une cellule éclairée de ton corps · 2 S par pas', GRATUIT = `${PAYE}, gratuit s'il a faim`;
/** La règle : au lieu `L`, le pas ordonné d'un cœur qui a faim est-il gratuit ? */
function gratuitAffame(L) {
  const m = mondeDe(creerPartie(L, { graine: 1 })), org = m.organismes[1], H = org.etat.coeurs[0];
  H.faim = 9; while (m.tic % (org.P.periodePouls | 0) === (org.P.periodePouls | 0) - 1) m.tic++;
  return pasGratuit(m, org, H);
}
/** La ligne d'aide que l'écran écrit, [Cœur] armé, au lieu `L` : comme la page, qui donne à l'écran la donnée `coeurFixe` du lieu. */
function aideEcrite(L) {
  const document = creerDocument(), controle = { bouton: () => true, etat: () => ({}) }, hud = creerHud({ document, racine: document.body, controle });
  const ecran = creerEcranJ2({ document, hud: hud.racine, controle, coeurFixe: L.coeurFixe === 1 }), d = { j2: true, u1: true, barre: casesBarre(TOUT) }, b = banc();
  hud.disposer(1400, 966, d); ecran.disposer(1400, 966, d); assert.ok(b.ordre('coeur'));
  const M = modeleHud({ vue: b.vue, etat: b.etat(), camera: b.camera, disposition: disposition(1400, 966, d), notions: TOUT });
  hud.image(M); ecran.image(M, b.vue, b.camera, b.etat(), {});
  return net(role(document.body, 'aide-ordre').textContent);
}

test('189 (a) : l\'aide du [Cœur] ne promet un pas gratuit que là où la règle le donne ; à La lampe, « 2 S par pas » et rien de plus', () => {
  const dits = {};
  for (const nom of ['contact', 'lampe', 'dedale']) {
    const L = lireLieu(nom); assert.ok([...L.notions, ...(L.aides ?? [])].includes('deplacerCoeur'), `${nom} : [Cœur] y est ouvert`);
    const gratuit = gratuitAffame(L), t = aideEcrite(L); dits[nom] = gratuit;
    assert.equal(t, gratuit ? GRATUIT : PAYE, nom); conforme(t);
  }
  assert.deepEqual(dits, { contact: true, lampe: false, dedale: true }, 'les deux cas existent');
  assert.equal(net(aideOrdre({ arme: 'coeur', lame: false, jalons: [] }, 1, false, true).texte), PAYE);
  assert.doesNotMatch(aideOrdre({ arme: 'coeur', lame: false, jalons: [] }, 1, false, true).texte, / ·/, 'le prix ne se sépare pas de son point');
  // la page donne à l'écran la donnée du lieu qu'elle joue
  assert.match(readFileSync(new URL('../src/jeu/principal.js', import.meta.url), 'utf8'), /creerEcranJ2\(\{\n\s+document, hud: hud\.racine, controle, coeurFixe: lieu\.coeurFixe === 1,/);
});
