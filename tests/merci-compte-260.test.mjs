// Décision 260 (d) du cahier du J3 (lot T2b-23), « la merci tient parole », ce que l'écran en dit.
// (1) Le compte à rebours dit la plus proche des deux fins : les pas qui manquent à six, ou les pas que la cellule de son cœur tient encore ; au pas où elle tomberait, il se rend (traiter.js).
//   Forme d'avant : « À ta merci dans 4 s », et son cœur mourait une seconde après, sans choix (joueur neuf b, 3:45).
// Mutations qui doivent faire échouer un essai : tools/sondes/mutations-t2b23.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as F from '../src/interface/lecteur-trame.js';
import { creerPression } from '../src/interface/pression.js';
import { motMerci } from '../src/interface/textes/signes.js';
import { phrasePression } from '../src/interface/textes/ressenti.js';
import { MASSE_MORTE } from '../src/interface/front.js';
import { REGLAGE_CONTACT } from '../src/logique/contact.js';
import { SCALAIRES } from '../src/logique/parametres.js';
import { trameEveil, goutte, segment } from './aides/eveil-trame.mjs';
import { codeAzur } from './aides/gestes-s1.mjs';

const AZUR = 2, W = 104, net = t => (t === null || t === undefined ? t : t.replaceAll('\u00a0', ' ')), MORT = 0.08;
// son cœur en (72, 52), au bord ; ton bras contre lui ; et une autre de ses cellules, (72, 53), que tu presses aussi
const ELLE = [...segment(72, 52, 84, 52), [72, 53]], BRAS = [...goutte(52, 52), ...segment(55, 52, 71, 52), [71, 51], [71, 53]], COEUR = 52 * W + 72;
/** Son cœur pressé : `compte` pas, `tient` pas avant que sa cellule tombe (null : elle ne perd rien) ; `pouls` : ce que dit le champ 21. */
function lire({ tic = 101, compte = 3, tient = null, pouls = tient === null ? F.CONTACT_SANS_PERTE : Math.ceil(tient / 6), siege = 0, reste = 300, cellule = COEUR, m = 0.6, vu = true } = {}) {
  const l = F.creerLecteur().lire(trameEveil({ corps: BRAS, etrangers: ELLE.map(([x, y]) => [x, y, AZUR]), coeurs: [{ x: 52, y: 52, tresor: [12, 0, 0], plafond: [15, 0, 0] }], gisements: [], taches: [], epingles: [], jetons: { libres: 2 }, tic, delie: { n: 0, x: 0 },
    j2: { ...codeAzur(BRAS.length, ELLE.length), voies: [compte, 6, ELLE.length, siege], contact: (x, y) => (y * W + x === cellule ? pouls : 0) }, s1: { vivres: vu ? [72, 52, reste, 1, 0, 0] : [-1, -1, reste, 1, 0, 0], presse: [72, 52, 3, 40, 9, 1] } }));
  l.revele.fill(1); l.contactIndices.fill(F.VIDE);
  if (tient !== null) { l.cellules[F.CE_LARGEUR * cellule + F.CE_M] = m; l.contactIndices[0] = cellule; l.contactForces[F.CT_TENUE] = 0.05; l.contactForces[F.CT_PRESSION] = 0.05 + (m - MORT) / (REGLAGE_CONTACT.kC * (tient - 0.5)); }
  return l;
}
const etat = (...L) => { const p = creerPression(); for (const o of L) p.trame(lire(o)); return p.etat; }, mot = (...L) => net(motMerci(etat(...L)));

test('260 d, 1 : le compte à rebours dit la plus proche des deux fins : six pas, ou sa cellule qui cède', () => {
  assert.equal(mot({ compte: 2 }), 'À ta merci dans 4 s', 'sa cellule ne perd rien : les pas qui manquent');
  assert.equal(mot({ compte: 2, tient: 1 }), 'À ta merci dans 1 s', 'la partie de b'); assert.equal(mot({ compte: 2, tient: 3 }), 'À ta merci dans 3 s');
  assert.equal(mot({ compte: 2, tient: 4 }), 'À ta merci dans 4 s'); assert.equal(mot({ compte: 2, tient: 9 }), 'À ta merci dans 4 s', 'elle tient plus longtemps que le compte'); assert.equal(mot({ compte: 5, tient: 3 }), 'À ta merci dans 1 s');
  assert.equal(etat({ compte: 2, tient: 1 }).dans, 1); assert.equal(etat({ compte: 2 }).dans, 4);
  assert.equal(mot({ compte: 6, tient: 1 }), 'À ta merci', 'il y est');
});

test('260 d, 1 : seule la cellule de son cœur compte ; affamé sans être touché, les pas qui manquent ; un compte qui redescend n\'a pas de compte à rebours', () => {
  assert.equal(mot({ compte: 2, tient: 1, cellule: 53 * W + 72 }), 'À ta merci dans 4 s', 'une autre cellule d\'Azur qui tombe ne le livre pas');
  assert.equal(mot({ compte: 3, siege: F.VO_ASSIEGEE, reste: 0 }), 'À ta merci dans 3 s'); assert.equal(mot({ compte: 3, siege: F.VO_REDESCEND, tient: 2 }), 'Le compte redescend'); assert.equal(etat({ compte: 3, siege: F.VO_REDESCEND, tient: 2 }).dans, 0, 'il redescend : aucune fin à dire');
  assert.equal(etat({ compte: 0 }).dans, 0); assert.equal(etat({ compte: 2, tient: 1 }, { tic: 102, vu: false }).dans, 0, 'hors de vue, rien');
});

test('260 d, 1 : une cellule meurt à la masse de la règle, et non à zéro', () => assert.equal(MASSE_MORTE, SCALAIRES.mMort[0]));

test('260 d, 1 : sans les forces de cette cellule (champ 34 plein), le champ 21 borne : au plus tôt dans le pouls qu\'il dit', () => {
  const s = lire({ compte: 1, tient: 2, pouls: 1 }), p = creerPression(); s.contactIndices.fill(F.VIDE); p.trame(s); assert.equal(p.etat.dans, 5);
  // une paroi plus épaisse : les forces la disent tombée au premier pouls, le champ 21 au second ; il a raison
  assert.equal(etat({ compte: 1, tient: 2, pouls: 1 }).dans, 2); assert.equal(etat({ compte: 1, tient: 2, pouls: 2 }).dans, 5);
});

test('260 d, 1 : à la souris, pourquoi si tôt : son cœur ne tient plus ; sinon, « À 6 »', () => {
  assert.equal(net(phrasePression(AZUR, etat({ compte: 2, tient: 1 }))), 'Cœur d\'Azur pressé : 2/6. Il cède dans 1 s : à ta merci.');
  assert.equal(net(phrasePression(AZUR, etat({ compte: 2 }))), 'Cœur d\'Azur pressé : 2/6. À 6, il est à ta merci.'); assert.equal(net(phrasePression(AZUR, etat({ compte: 2, tient: 9 }))), 'Cœur d\'Azur pressé : 2/6. À 6, il est à ta merci.');
});
