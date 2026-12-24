// Cahier du jalon 3, § 0.41, décision 159 (c) : la parade de Dévorer.
// La merci d'une rivale sur un cœur du joueur dure tant qu'elle le presse : au premier pas de contact sans pression, elle tombe
// (merciLeve), et le sort annoncé (télégraphe de genre sort) tombe avec elle. La merci du joueur sur une rivale garde ses 180
// tics (J2-10 a), et la merci entre rivales aussi. Avant, une merci acquise courait 180 tics quoi que fasse le joueur : l'alerte
// « Azur va dévorer ton cœur dans 0:06 » conseillait une parade sans effet, et la Lame même, qui ôtait toute pression à l'instant,
// ne sauvait personne (campagne 3 des vingt, tic 2 482).
import test from 'node:test';
import assert from 'node:assert/strict';
import { creerMonde, instantane, restaurer, empreinteMonde } from '../src/logique/monde.js';
import { installerRegles } from '../src/logique/regles.js';
import { creerCorps, naitre } from '../src/logique/corps.js';
import { placerCoeur } from '../src/logique/coeur.js';
import { etapeContacts, REGLAGE_CONTACT, CONTACT } from '../src/logique/contact.js';
import { GENRES_INTENTION, ACTES_SORT } from '../src/logique/trame-format.js';

const W = 30, H = 15, ix = (x, y) => y * W + x;
/** Le joueur (1) en x 3..9, son cœur en (8, 7), au front ; Azur (2) en x 10..16 ; `entre` : le corps de gauche est une rivale. */
function scene({ entre = false } = {}) {
  const monde = creerMonde({ largeur: W, hauteur: H, graine: 2 });
  installerRegles(monde, { structures: false });
  monde.etat.acte = 1;
  const joueur = creerCorps(monde, { nom: 'joueur', joueur: true, surcharges: { gExploratrice: 0 } });
  const b = creerCorps(monde, { nom: 'azur', surcharges: { gExploratrice: 0 } }); b.etatJ2.souche = 2;
  let a = joueur;
  if (entre) { a = creerCorps(monde, { nom: 'carmin', surcharges: { gExploratrice: 0 } }); a.etatJ2.souche = 3; naitre(monde, joueur, ix(26, 12), 1); placerCoeur(monde, joueur, ix(26, 12)); }
  for (let y = 5; y <= 9; y++) for (let x = 3; x <= 16; x++) {
    const i = ix(x, y); naitre(monde, x <= 9 ? a : b, i, x <= 9 ? 3 : 1);
    monde.phi[0][i] = 0.5; monde.provision[0][i] = 0.2;
  }
  placerCoeur(monde, a, ix(8, 7)); placerCoeur(monde, b, ix(15, 7));
  return { monde, a, b };
}
/** Un pas de contact fabriqué au tic t (≡ 1), à l'échelle du cahier du J2 (traiter.test.mjs) : le front d'Azur livre F. */
function pas({ monde, a, b }, t, F) {
  monde.tic = t;
  a.livre.fill(0); b.livre.fill(0);
  for (let y = 5; y <= 9; y++) b.livre[ix(10, y)] = F;
  // (le tissu du corps pressé est remis à 3 : sans cela, son front meurt au neuvième pas et la pression quitte le cœur)
  for (let k = 0; k < a.n; k++) { monde.travail.sK[0][a.liste[k]] = 0; monde.m[a.liste[k]] = 3; }
  const garde = { ...REGLAGE_CONTACT };
  Object.assign(REGLAGE_CONTACT, { r0: CONTACT.r0, kC: CONTACT.kC, mordant: 1, paroiPerte: 0 });
  try { etapeContacts(monde); } finally { Object.assign(REGLAGE_CONTACT, garde); }
}
const evs = (monde, type) => monde.evenements.filter(e => e.type === type);
const tenue = (monde, q, o) => monde.etatJ2.mercis.find(l => l.org === q && l.attaquant === o && l.fin >= 0);
function aMerci(s) { for (let p = 0; p < 6; p++) pas(s, 1 + 10 * p, 3); }

test('159 (c) : le cœur du joueur à la merci d\'une rivale y reste tant qu\'elle le presse, et en sort au premier pas sans pression (merciLeve) ; il lui faut alors six nouveaux pas', () => {
  const s = scene(), { monde, a, b } = s;
  aMerci(s);
  assert.deepEqual(evs(monde, 'coeurAMerci').map(e => [e.tic, e.org, e.attaquant]), [[51, a.id, b.id]], 'le montage tient : à merci au sixième pas');
  pas(s, 61, 3); pas(s, 71, 3);
  assert.equal(tenue(monde, a.id, b.id)?.fin, 51 + 180, 'pressée, la merci garde sa fin');
  assert.equal(evs(monde, 'merciLeve').length, 0);
  pas(s, 81, 0);
  assert.equal(tenue(monde, a.id, b.id), undefined, 'dégagé, il n\'est plus à sa merci');
  assert.deepEqual(evs(monde, 'merciLeve').map(e => [e.tic, e.coeur, e.org, e.attaquant]), [[81, 0, a.id, b.id]]);
  assert.ok(monde.etatJ2.mercis.every(l => l.org === 0 && l.compte === 0 && l.fin === -1), 'la ligne est libre');
  for (let p = 0; p < 6; p++) pas(s, 91 + 10 * p, 3);
  assert.deepEqual(evs(monde, 'coeurAMerci').map(e => e.tic), [51, 141], 'six nouveaux pas');
});

test('159 (c) : le sort annoncé tombe avec la merci (son télégraphe est vidé) ; ses autres télégraphes restent', () => {
  const s = scene(), { monde, a, b } = s, t = b.etatJ2.telegraphes;
  aMerci(s);
  Object.assign(t[0], { genre: GENRES_INTENTION.morsure, x: 9, y: 6, cible: a.id, tEffet: 90, x1: -1, y1: -1, acte: 0 });
  Object.assign(t[1], { genre: GENRES_INTENTION.sort, x: 8, y: 7, cible: a.id, tEffet: 112, x1: -1, y1: -1, acte: ACTES_SORT.devorer });
  pas(s, 61, 3);
  assert.equal(t[1].genre, GENRES_INTENTION.sort, 'pressé, le sort tient');
  pas(s, 71, 0);
  assert.deepEqual([t[0].genre, t[0].tEffet], [GENRES_INTENTION.morsure, 90], 'sa Morsure reste');
  assert.deepEqual({ ...t[1] }, { genre: 0, x: -1, y: -1, cible: -1, tEffet: -1, x1: -1, y1: -1, acte: 0 }, 'le sort est tombé');
});

test('159 (c) : entre deux rivales, la merci garde ses 180 tics sans pression (la règle du J3 ne change pas)', () => {
  const s = scene({ entre: true }), { monde, a, b } = s;
  aMerci(s);
  assert.deepEqual(evs(monde, 'coeurAMerci').map(e => [e.org, e.attaquant]), [[a.id, b.id]], 'le montage tient');
  pas(s, 61, 0); pas(s, 71, 0);
  assert.equal(tenue(monde, a.id, b.id)?.fin, 51 + 180);
  assert.equal(evs(monde, 'merciLeve').length, 0);
});

test('159 (c) : la merci qui tombe se rejoue au bit près après un instantané (aucun état hors de l\'état déclaré)', () => {
  const s1 = scene(), s2 = scene();
  aMerci(s1); pas(s1, 61, 3);
  restaurer(s2.monde, JSON.parse(JSON.stringify(instantane(s1.monde))));
  for (const [t, F] of [[71, 0], [81, 3], [91, 3]]) { pas(s1, t, F); pas(s2, t, F); }
  assert.equal(empreinteMonde(s2.monde), empreinteMonde(s1.monde));
  assert.equal(s1.monde.etatJ2.mercis.find(l => l.org !== 0)?.compte, 2, 'le compte repart de zéro');
});
