// Décision 210 (c) du cahier du J3 (lot T2b-7), les deux règles de la merci, pour les deux camps.
// 210-1 : un pas sans pression retire un pas au compte (4, 3, 2…) ; il ne retombe plus à zéro d'un coup. Le siège garde sa règle (86 a, « 6 s de suite ») : les pas qu'il a donnés seul
//   tombent ensemble au premier pas sans lui, et ne rendent rien au compte de la pression.
// 210-2 : une cellule à toi qui touche le cœur le presse, comme si la voisine pressée était le cœur lui-même : la même comparaison, force contre tenue, sur sa cellule.
// Forme d'avant : la cellule pressée mourait, et le compte, presque plein, repartait de zéro ; le cœur touché lui-même ne comptait pas.
// Mutations qui doivent faire échouer un essai : tools/sondes/mutations-t2b7.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { creerMonde, instantane, restaurer, empreinteMonde } from '../src/logique/monde.js';
import { installerRegles } from '../src/logique/regles.js';
import { creerCorps, naitre } from '../src/logique/corps.js';
import { placerCoeur, coeurPresse } from '../src/logique/coeur.js';
import { poserGisement } from '../src/logique/sol.js';
import { etapeContacts, REGLAGE_CONTACT, CONTACT } from '../src/logique/contact.js';

const W = 30, H = 15, ix = (x, y) => y * W + x;
/** Le joueur (1) en x 3..9, Azur (2) en x 10..16, y 5..9 ; cœurs à une colonne du front, en (8, 7) et (11, 7), ou au front (`auFront`). `m` : la biomasse d'une cellule, par [x, y]. */
function scene({ auFront = false, masse = () => 1 } = {}) {
  const monde = creerMonde({ largeur: W, hauteur: H, graine: 2 });
  installerRegles(monde, { structures: false }); monde.etat.acte = 1;
  const a = creerCorps(monde, { nom: 'joueur', joueur: true, surcharges: { gExploratrice: 0 } }), b = creerCorps(monde, { nom: 'azur', surcharges: { gExploratrice: 0 } });
  b.etatJ2.souche = 2;
  for (let y = 5; y <= 9; y++) for (let x = 3; x <= 16; x++) { const i = ix(x, y), org = x <= 9 ? a : b; naitre(monde, org, i, masse(x, y)); monde.phi[0][i] = 0.5; monde.provision[0][i] = 0.2; }
  placerCoeur(monde, a, ix(auFront ? 9 : 8, 7)); placerCoeur(monde, b, ix(auFront ? 10 : 11, 7));
  for (let i = 0; i < monde.N; i++) { a.revele[i] = 1; b.revele[i] = 1; }
  return { monde, a, b, p: 0 };
}
/** Un pas de contact : `F` livré par le front de l'attaquante `o` (1 : x = 9 ; 2 : x = 10) ; la perte est nulle (kC 0), seule la règle de la merci est jugée. */
function pas(s, F, o = 1) {
  const { monde, a, b } = s; monde.tic = 1 + 10 * s.p++; monde.evenements.length = 0;
  a.livre.fill(0); b.livre.fill(0);
  for (let y = 5; y <= 9; y++) if (monde.proprio[ix(o === 1 ? 9 : 10, y)] === o) (o === 1 ? a : b).livre[ix(o === 1 ? 9 : 10, y)] = F;
  monde.travail.sK[0].fill(0);
  const garde = { ...REGLAGE_CONTACT }; Object.assign(REGLAGE_CONTACT, { r0: CONTACT.r0, kC: 0, mordant: 1, paroiPerte: 0 });
  try { etapeContacts(monde); } finally { Object.assign(REGLAGE_CONTACT, garde); }
  const l = monde.etatJ2.mercis.find(v => v.org === 3 - o && v.attaquant === o); return l === undefined ? 0 : l.compte;
}
const FORT = 6;
const suite = (s, F, o) => F.map(f => pas(s, f, o));

test('210-1 : un pas sans pression retire un pas au compte, et un seul ; dans les deux camps', () => {
  for (const o of [1, 2]) {
    assert.deepEqual(suite(scene(), [FORT, FORT, FORT, 0, FORT, 0, 0, 0, 0, FORT], o), [1, 2, 3, 2, 3, 2, 1, 0, 0, 1], `attaquante ${o}`);
    // à merci au sixième pas gagné, non au sixième de suite
    const s = scene(); suite(s, [FORT, FORT, FORT, FORT, 0, FORT], o); assert.equal(pas(s, FORT, o), 5); assert.equal(pas(s, FORT, o), 6);
    assert.deepEqual(s.monde.evenements.filter(e => e.type === 'coeurAMerci').map(e => [e.org, e.attaquant]), [[3 - o, o]]);
  }
});

test('210-1 : la ligne d\'un compte revenu à zéro est rendue ; le compte est un état qui se garde', () => {
  const s = scene(), neuve = JSON.stringify(s.monde.etatJ2.mercis); suite(s, [FORT, FORT, 0, 0]); assert.equal(JSON.stringify(s.monde.etatJ2.mercis), neuve);
  const u = scene(), v = scene(); suite(u, [FORT, FORT, FORT, 0]); restaurer(v.monde, JSON.parse(JSON.stringify(instantane(u.monde)))); v.p = u.p; v.a = v.monde.organismes[1]; v.b = v.monde.organismes[2];
  assert.deepEqual(suite(v, [0, FORT, FORT]), [1, 2, 3]); suite(u, [0, FORT, FORT]); assert.equal(empreinteMonde(v.monde), empreinteMonde(u.monde));
});

test('210-1 : un compte qui redescend ne dit plus que le cœur est pressé (165 e : le cœur affamé et pressé court, affamé il marche)', () => {
  const s = scene(); suite(s, [FORT, FORT, FORT], 2); assert.equal(coeurPresse(s.monde, s.a, 0), true);
  assert.equal(pas(s, 0, 2), 2); assert.equal(coeurPresse(s.monde, s.a, 0), false); pas(s, FORT, 2); assert.equal(coeurPresse(s.monde, s.a, 0), true);
});

test('210-1 : le siège garde sa règle, « de suite » : ses pas tombent ensemble ; ceux de la pression restent, un de moins', () => {
  // un flocon sous Azur ; vide : le siège compte (86 a) ; nourri : non
  const assiege = () => { const s = scene(), g = poserGisement(s.monde, { x: 14, y: 7, rayon: 1, k: 0, quantite: 10 }); s.monde.etatJ2.brecheC = 1;
    s.faim = oui => { for (let i = 0; i < s.monde.N; i++) if (s.monde.gisement[i] === g) s.monde.reserve[0][i] = oui ? 0 : 1; }; return s; };
  const s = assiege(); s.faim(true); assert.deepEqual(suite(s, [0, 0, 0, 0]), [1, 2, 3, 4]); s.faim(false); assert.equal(pas(s, 0), 0, 'le siège seul : à zéro'); s.faim(true); assert.equal(pas(s, 0), 1);
  // trois pas pressés, deux de siège, puis rien : 5, puis 2
  const u = assiege(); u.faim(false); assert.deepEqual(suite(u, [FORT, FORT, FORT]), [1, 2, 3]); u.faim(true); assert.deepEqual(suite(u, [0, 0]), [4, 5]); u.faim(false); assert.equal(pas(u, 0), 2); assert.equal(pas(u, 0), 1);
  // pressé et affamé au même pas : c'est la pression qui compte
  const v = assiege(); v.faim(true); assert.deepEqual(suite(v, [FORT, FORT]), [1, 2]); v.faim(false); assert.equal(pas(v, 0), 1);
});

test('210-1 : les pas de faim (194, point 4 : la carte de fin) suivent le compte : la carte ne dit « sans flocon » que d\'un compte qui l\'est tout entier', () => {
  const s = scene(), g = poserGisement(s.monde, { x: 14, y: 7, rayon: 1, k: 0, quantite: 10 }), F = () => s.b.etatJ2.coups.faims[s.monde.etatJ2.mercis.findIndex(l => l.org === 2)];
  s.monde.etatJ2.brecheC = 1; s.monde.etatJ2.lieu.conduite = 1; s.monde.etat.lieu = { objectif: { type: 'rivale', souche: 2 }, issue: { etat: 'enCours' } };
  const faim = oui => { for (let i = 0; i < s.monde.N; i++) if (s.monde.gisement[i] === g) s.monde.reserve[0][i] = oui ? 0 : 1; };
  faim(false); suite(s, [FORT, FORT]); assert.equal(F(), 0); faim(true); suite(s, [FORT, 0, 0]); assert.equal(F(), 3, 'cinq pas, trois de faim');
  faim(false); assert.equal(pas(s, 0), 2); assert.equal(F(), 0, 'deux du siège et un pressé s\'en vont : restent deux pas pressés, sans faim');
  // il n'a plus rien à manger, mais le siège ne compte pas (la brèche n'est pas coupée) : le compte redescend, et le pas perdu n'est pas un pas de faim
  const u = scene(); poserGisement(u.monde, { x: 14, y: 7, rayon: 1, k: 0, quantite: 10 }); u.monde.etatJ2.brecheC = 1; u.monde.etatJ2.lieu.conduite = 1; u.monde.etat.lieu = { objectif: { type: 'rivale', souche: 2 }, issue: { etat: 'enCours' } };
  const G = () => u.b.etatJ2.coups.faims[u.monde.etatJ2.mercis.findIndex(l => l.org === 2)]; suite(u, [FORT, FORT, FORT]); assert.equal(G(), 0);
  for (let i = 0; i < u.monde.N; i++) if (u.monde.gisement[i] !== 0) u.monde.reserve[0][i] = 0; u.monde.etatJ2.brecheC = 0; assert.equal(pas(u, 0), 2); assert.equal(G(), 0);
});

test('210-2 : une cellule à toi qui touche son cœur le presse, si ta force passe sa tenue à lui ; dans les deux camps ; sous elle, rien', () => {
  // son cœur au front, faible ; ses voisines, fortes, tiennent
  const masse = (x, y) => ((x === 9 || x === 10) && y === 7 ? 0.5 : 8);
  for (const o of [1, 2]) {
    const s = scene({ auFront: true, masse }), c = ix(o === 1 ? 10 : 9, 7), R = i => s.monde.contactTenue[i], F = i => s.monde.contactPression[i];
    let f = 0.05; for (; f < 50; f *= 1.2) { const u = scene({ auFront: true, masse }); pas(u, f, o); if (u.monde.contactPression[c] > u.monde.contactTenue[c]) break; }
    assert.equal(pas(s, f, o), 1, `attaquante ${o}`);
    assert.ok(F(c) > R(c)); for (const y of [6, 8]) { const j = c + (y - 7) * W; assert.ok(F(j) < R(j), 'ses voisines tiennent'); }
    assert.deepEqual(suite(s, [f, f, 0], o), [2, 3, 2]);
    const u = scene({ auFront: true, masse }); assert.equal(pas(u, f / 1.5, o), 0, 'sous sa tenue');
  }
});

test('210-2 : touché par le coin seulement, il est pressé aussi, sauf à travers un coin de pierre', () => {
  const masse = (x, y) => (x === 10 && y === 7 ? 0.05 : 8);
  for (const [pierre, compte] of [[false, 1], [true, 0]]) {
    const s = scene({ auFront: true, masse }), { monde, a } = s;
    for (const y of [7, 8, 9]) { const i = ix(9, y); monde.executeurs === undefined || 0; monde.proprio[i] = 0; let k = 0; for (let q = 0; q < a.n; q++) if (a.liste[q] !== i) a.liste[k++] = a.liste[q]; a.n = k; if (pierre && y === 7) monde.mur[i] = 1; }
    assert.equal(pas(s, 1.5), compte, pierre ? 'le coin est fermé' : 'le coin est ouvert');
  }
});
