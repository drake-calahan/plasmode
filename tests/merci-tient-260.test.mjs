// Décision 260 (d) du cahier du J3 (lot T2b-23), « la merci tient parole », la règle.
// Un cœur de rivale que ta pression va tuer se rend au lieu de mourir : au pas de contact où sa cellule tomberait, il est à ta merci, tout de suite, et sa cellule ne perd rien. Tant qu'il est à
// ta merci, le contact ne l'use plus : il attend ton choix. Forme d'avant : six pas de pression mettaient le cœur à merci, mais la même pression usait sa cellule, et il mourait avant (partie du
// joueur neuf b : « À ta merci dans 4 s », morte une seconde après, sans choix).
// La règle ne vaut que là où tu pourrais choisir (la notion traiter ouverte, un acte encore permis), pour toi seul, et pour un cœur qui compte (décision 175). Ailleurs, rien ne change.
// Mutations qui doivent faire échouer un essai : tools/sondes/mutations-t2b23.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { creerMonde, matiere } from '../src/logique/monde.js';
import { installerRegles } from '../src/logique/regles.js';
import { creerCorps, naitre, nouveauCoeur } from '../src/logique/corps.js';
import { placerCoeur } from '../src/logique/coeur.js';
import { etapeContacts, REGLAGE_CONTACT, CONTACT } from '../src/logique/contact.js';
import { aMerci, finirMercis } from '../src/logique/traiter.js';

const W = 30, H = 15, ix = (x, y) => y * W + x, COEUR = ix(10, 7), FORT = 40;
/** Le joueur (1) en x 3..9, Azur (2) en x 10..16, y 5..9 ; les deux cœurs au front, en (9, 7) et (10, 7). `masse` : la biomasse d'une cellule, par x, y. */
function scene({ masse = () => 1, notions = null, actes = [] } = {}) {
  const monde = creerMonde({ largeur: W, hauteur: H, graine: 2 });
  installerRegles(monde, { structures: false }); monde.etat.acte = 1; monde.notions = notions; monde.etatJ2.lieu.actes = actes;
  const a = creerCorps(monde, { nom: 'joueur', joueur: true, surcharges: { gExploratrice: 0 } }), b = creerCorps(monde, { nom: 'azur', surcharges: { gExploratrice: 0 } });
  b.etatJ2.souche = 2;
  for (let y = 5; y <= 9; y++) for (let x = 3; x <= 16; x++) { const i = ix(x, y), org = x <= 9 ? a : b; naitre(monde, org, i, masse(x, y)); monde.phi[0][i] = 0.5; monde.provision[0][i] = 0.2; }
  placerCoeur(monde, a, ix(9, 7)); placerCoeur(monde, b, COEUR);
  for (let i = 0; i < monde.N; i++) { a.revele[i] = 1; b.revele[i] = 1; }
  return { monde, a, b, p: 0 };
}
/** Un pas de contact à l'échelle du cahier : `F` livré par le front de l'attaquante `o` (1 : x = 9 ; 2 : x = 10). Rend les événements du pas. */
function pas(s, F, o = 1) {
  const { monde, a, b } = s; monde.tic = 1 + 10 * s.p++; monde.evenements.length = 0; finirMercis(monde);
  a.livre.fill(0); b.livre.fill(0);
  for (let y = 5; y <= 9; y++) if (monde.proprio[ix(o === 1 ? 9 : 10, y)] === o) (o === 1 ? a : b).livre[ix(o === 1 ? 9 : 10, y)] = F;
  monde.travail.sK[0].fill(0);
  const garde = { ...REGLAGE_CONTACT }; Object.assign(REGLAGE_CONTACT, { r0: CONTACT.r0, kC: CONTACT.kC, mordant: 1, paroiPerte: 0 });
  try { etapeContacts(monde); } finally { Object.assign(REGLAGE_CONTACT, garde); }
  return monde.evenements.filter(e => e.type === 'coeurAMerci' || e.type === 'merciLeve').map(e => [e.type, e.org, e.attaquant]);
}
const vit = (s, org = s.b) => org.etat.coeurs.some(h => h.cellule >= 0);
const RENDU = [['coeurAMerci', 2, 1]];

test('260 d : au pas où ta pression tuerait son cœur, il se rend : à ta merci tout de suite, vivant, sa cellule entière ; ses voisines tombent comme avant', () => {
  const s = scene({ masse: x => (x === 10 ? 0.2 : 1) });
  assert.deepEqual(pas(s, FORT), RENDU);
  assert.equal(vit(s), true); assert.equal(s.monde.m[COEUR], 0.2, 'sa cellule n\'a rien perdu'); assert.equal(s.monde.contactN[COEUR], 255, 'l\'écran n\'annonce pas sa mort');
  assert.equal(s.monde.proprio[ix(10, 6)], 0, 'témoin : sa voisine, pressée autant, tombe');
  assert.equal(aMerci(s.monde, 2, 1), true); assert.equal(s.monde.etatJ2.mercis.find(l => l.org === 2).fin, 1 + 180, 'dix-huit secondes pour choisir');
});

test('260 d : tant qu\'il est à ta merci, le contact ne l\'use plus ; laissé sans choix et pressé encore, il se rend de nouveau', () => {
  const s = scene({ masse: x => (x === 10 ? 0.2 : 1) }); pas(s, FORT);
  for (let k = 0; k < 17; k++) assert.deepEqual(pas(s, FORT), [], `pas ${k + 2}`);
  assert.equal(s.monde.m[COEUR], 0.2);
  assert.deepEqual(pas(s, FORT), [['merciLeve', 2, 1], ['coeurAMerci', 2, 1]]); assert.equal(vit(s), true); assert.equal(s.monde.m[COEUR], 0.2);
});

test('260 d : un cœur gagné par les six pas ne s\'use plus non plus, jusqu\'à ton choix', () => {
  const s = scene({ masse: () => 3 }); for (let k = 0; k < 5; k++) assert.deepEqual(pas(s, 3), [], `pas ${k + 1}`);
  const m5 = s.monde.m[COEUR]; assert.ok(m5 < 3, 'il s\'usait'); assert.deepEqual(pas(s, 3), RENDU);
  const m = s.monde.m[COEUR]; for (let k = 0; k < 10; k++) pas(s, 3);
  assert.equal(s.monde.m[COEUR], m); assert.equal(m, m5, 'dès le pas qui le met à ta merci');
});

test('260 d : une pression qui ne tue pas compte ses six pas, comme avant ; un pas relâché en retire un', () => {
  const s = scene({ masse: () => 3 }); assert.deepEqual([9, 9, 0, 9].map(F => { pas(s, F); return s.monde.etatJ2.mercis[0].compte; }), [1, 2, 1, 2]);
});

test('260 d : là où tu ne pourrais pas choisir, il meurt comme avant : traiter fermé, aucun acte permis, déjà épargnée', () => {
  const maigre = x => (x === 10 ? 0.2 : 1), meurt = (o, dit, avant = () => {}) => { const s = scene({ masse: maigre, ...o }); avant(s); assert.deepEqual(pas(s, FORT), [], dit); assert.equal(vit(s), false, dit); };
  meurt({ notions: ['appel', 'poussee'] }, 'la notion traiter est fermée'); meurt({ actes: ['epargner'] }, 'déjà épargnée, et Dévorer fermé', s => { s.b.etatJ2.epargnee = true; });
  const vivant = (o, dit, avant = () => {}) => { const s = scene({ masse: maigre, ...o }); avant(s); assert.deepEqual(pas(s, FORT), RENDU, dit); assert.equal(vit(s), true, dit); };
  vivant({ notions: ['traiter'], actes: ['devorer', 'epargner'] }, 'le lieu de Premier contact'); vivant({ actes: ['epargner'] }, 'un seul acte'); vivant({}, 'épargnée, mais Dévorer reste', s => { s.b.etatJ2.epargnee = true; });
});

test('260 d : ton cœur à toi ne se rend pas : Azur le tue, comme avant', () => {
  const s = scene({ masse: x => (x === 9 ? 0.2 : 1) }); assert.deepEqual(pas(s, FORT, 2), []); assert.equal(vit(s, s.a), false);
});

test('260 d : le cœur provisoire d\'un bout délié meurt comme avant tant qu\'elle a un vrai cœur ; seul, il se rend', () => {
  const avec = provisoire => { const s = scene({ masse: x => (x === 10 ? 0.2 : 1) }), { monde, b } = s; b.etat.coeurs[0].provisoire = 1; b.etat.coeurs.push(nouveauCoeur(monde.K, ix(15, 7), 0, provisoire)); monde.tissu[ix(15, 7)] = 1; return s; };
  const s = avec(0); assert.deepEqual(pas(s, FORT), []); assert.equal(s.b.etat.coeurs.length, 1, 'le bout est perdu'); assert.equal(s.b.etat.coeurs[0].cellule, ix(15, 7));
  const seul = avec(1); assert.deepEqual(pas(seul, FORT), RENDU); assert.equal(seul.b.etat.coeurs.length, 2);
});

test('260 d : le compte commencé devient la merci, sur la même ligne ; sans ligne libre, il meurt comme avant', () => {
  const s = scene({ masse: x => (x === 10 ? 0.5 : 1) }); pas(s, 4); assert.equal(s.monde.etatJ2.mercis[0].compte, 1); const mAvant = s.monde.m[COEUR];
  assert.deepEqual(pas(s, FORT), RENDU); assert.equal(s.monde.m[COEUR], mAvant); assert.equal(s.monde.etatJ2.mercis.filter(l => l.org !== 0).length, 1);
  const p = scene({ masse: x => (x === 10 ? 0.2 : 1) }); for (const l of p.monde.etatJ2.mercis) { l.org = 1; l.coeur = 0; l.attaquant = 9; l.fin = 999; }
  assert.deepEqual(pas(p, FORT), []); assert.equal(vit(p), false);
});

test('260 d : la matière se garde au pas où il se rend', () => {
  const s = scene({ masse: x => (x === 10 ? 0.2 : 1) }), avant = matiere(s.monde, 0); pas(s, FORT);
  assert.equal(vit(s), true); assert.ok(Math.abs(matiere(s.monde, 0) - avant) < 1e-9, `${avant} puis ${matiere(s.monde, 0)}`);
});
