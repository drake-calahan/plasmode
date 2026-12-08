import test from 'node:test';
import assert from 'node:assert/strict';
import { creerMonde, champ, champOrganisme, etape, executeur, aLaNaissance, auDeces, apresRestauration, compte, creerOrganisme, arete, ajouter, retirer, ordre,
  soumettre, publier, avancer, matiere, empreinteMonde, instantane, restaurer, VX, VY, LONGUEUR, INVERSE } from '../src/logique/monde.js';
import { creerAlea } from '../src/logique/alea.js';

// Un jeu de règles jouet, pour exercer le monde sans dépendre des vraies règles : chaque cellule porte une charge,
// les arêtes une valeur ; une étape déplace de la charge vers le sol, une commande fait naître ou mourir des cellules.
function mondeJouet(graine = 1, L = 24, H = 16) {
  const monde = creerMonde({ largeur: L, hauteur: H, graine, nutriments: 2 });
  champ(monde, 'charge', { nutriment: true });
  champ(monde, 'lien', { par: 'arete' });
  champ(monde, 'sol', { nutriment: true, vivant: false });
  champ(monde, 'age', { type: Int32Array, defaut: -1 });
  champOrganisme(monde, 'envie');
  aLaNaissance(monde, (m, org, i) => { m.age[i] = m.tic; for (let d = 0; d < 8; d++) if (m.proprio[i + m.voisin[d]] === org.id) m.lien[arete(m, i, d)] = 1; });
  auDeces(monde, (m, org, i) => { for (let k = 0; k < m.K; k++) { m.sol[k][i] += m.charge[k][i]; } org.etat.morts = (org.etat.morts || 0) + 1; });
  compte(monde, 'corps', (m, k) => { let s = 0; for (let i = 0; i < m.N; i++) s += m.charge[k][i]; return s; });
  compte(monde, 'sol', (m, k) => { let s = 0; for (let i = 0; i < m.N; i++) s += m.sol[k][i]; return s; });
  executeur(monde, 'naitre', (m, c) => { if (ajouter(m, m.organismes[c.org], c.i)) { m.charge[0][c.i] = 1; m.apporte[0] += 1; } });
  executeur(monde, 'mourir', (m, c) => { retirer(m, c.i); });
  etape(monde, 'bruler', m => { for (const org of ordre(m)) for (let a = 0; a < org.n; a++) { const i = org.liste[a], x = 0.125 * m.charge[0][i] * m.alea.suivant(); m.charge[0][i] -= x; m.brule[0] += x; org.envie[i] += x; } });
  etape(monde, 'compter', m => { m.etat.secondes = (m.etat.secondes || 0) + 1; }, { periode: 10, phase: 3 });
  creerOrganisme(monde, { nom: 'un', joueur: true, parametres: { a: 1, liste: [1, 2] } });
  creerOrganisme(monde, { nom: 'deux' });
  return monde;
}
const libre = (m, alea) => { for (;;) { const i = alea.entier(m.N); if (!m.mur[i]) return i; } };
function jouer(monde, tics, graineJoueur) {
  const alea = creerAlea(graineJoueur), empreintes = [];
  for (let t = 0; t < tics; t++) {
    for (let c = 0; c < 3; c++) soumettre(monde, { type: 'naitre', org: 1 + alea.entier(2), i: libre(monde, alea) });
    if (t % 3 === 0) soumettre(monde, { type: 'mourir', i: libre(monde, alea) });
    avancer(monde); empreintes.push(empreinteMonde(monde));
  }
  return empreintes;
}

test('monde : la maille est bordée de murs et les constantes de voisinage sont cohérentes', () => {
  const m = creerMonde({ largeur: 9, hauteur: 7 });
  for (let y = 0; y < 7; y++) for (let x = 0; x < 9; x++) assert.equal(m.mur[y * 9 + x], (x === 0 || y === 0 || x === 8 || y === 6) ? 1 : 0);
  for (let d = 0; d < 8; d++) {
    assert.equal(VX[d] + VX[d ^ 1], 0); assert.equal(VY[d] + VY[d ^ 1], 0);
    assert.equal(m.voisin[d], VX[d] + 9 * VY[d]);
    const diagonale = VX[d] !== 0 && VY[d] !== 0;
    assert.equal(LONGUEUR[d >> 1], diagonale ? Math.SQRT2 : 1); assert.equal(INVERSE[d >> 1], diagonale ? Math.SQRT1_2 : 1);
  }
  assert.throws(() => creerMonde({ largeur: 2, hauteur: 9 }), RangeError);
  assert.throws(() => creerMonde({ largeur: 9, hauteur: 9, nutriments: 0 }), RangeError);
  // de 1 à 4 nutriments, comme parametres() : un monde qu'aucun organisme ne pourrait habiter est refusé dès sa création
  for (const nutriments of [5, 2.5, '2', NaN]) assert.throws(() => creerMonde({ largeur: 9, hauteur: 9, nutriments }), RangeError, String(nutriments));
  for (const nutriments of [1, 4]) assert.equal(creerMonde({ largeur: 9, hauteur: 9, nutriments }).K, nutriments);
});

test('monde : une arête a le même indice vue de ses deux cellules, et deux arêtes distinctes ont deux indices', () => {
  const m = creerMonde({ largeur: 11, hauteur: 9 }), vus = new Map();
  for (let y = 1; y < 8; y++) for (let x = 1; x < 10; x++) { const i = y * 11 + x;
    for (let d = 0; d < 8; d++) { const j = i + m.voisin[d], e = arete(m, i, d);
      assert.equal(e, arete(m, j, d ^ 1));
      const cle = Math.min(i, j) + ':' + Math.max(i, j);
      for (const [autre, indice] of vus) if (indice === e) assert.equal(autre, cle);
      vus.set(cle, e);
      assert.ok(e >= 0 && e < 4 * m.N);
    } }
});

test('monde : les champs se déclarent une fois, avant les organismes', () => {
  const m = creerMonde({ largeur: 8, hauteur: 8, nutriments: 3 });
  const a = champ(m, 'a'), b = champ(m, 'b', { par: 'arete', type: Float32Array, defaut: 2 }), c = champ(m, 'c', { nutriment: true, type: Uint8Array });
  assert.equal(a.length, 64); assert.equal(b.length, 256); assert.equal(b[17], 2); assert.equal(c.length, 3); assert.ok(c[2] instanceof Uint8Array);
  assert.throws(() => champ(m, 'a'), /existe déjà/);
  champOrganisme(m, 'x'); assert.throws(() => champOrganisme(m, 'x'), /existe déjà/);
  const org = creerOrganisme(m, {});
  assert.equal(org.id, 1); assert.equal(org.x.length, 64);
  assert.throws(() => champ(m, 'tard'), /avant de créer les organismes/);
  assert.throws(() => champOrganisme(m, 'tard'), /avant de créer les organismes/);
  creerOrganisme(m, {}); creerOrganisme(m, {}); creerOrganisme(m, {});
  assert.throws(() => creerOrganisme(m, {}), RangeError);
});

test('monde : naissances et morts tiennent les listes à jour et remettent les champs vivants à zéro', () => {
  const m = mondeJouet(3), alea = creerAlea(11);
  for (let t = 0; t < 4000; t++) {
    const i = libre(m, alea);
    if (alea.suivant() < 0.6) { const org = m.organismes[1 + alea.entier(2)], avant = m.proprio[i]; assert.equal(ajouter(m, org, i), avant === 0); }
    else { const avait = m.proprio[i] !== 0; assert.equal(retirer(m, i), avait); }
    if (t % 97) continue;
    const vues = new Uint8Array(m.N);
    for (let id = 1; id <= 2; id++) { const org = m.organismes[id];
      for (let a = 0; a < org.n; a++) { const c = org.liste[a]; assert.equal(m.proprio[c], id); assert.equal(m.pos[c], a); assert.equal(vues[c], 0); vues[c] = 1; } }
    for (let c = 0; c < m.N; c++) {
      assert.equal(vues[c] === 1, m.proprio[c] !== 0);
      if (m.proprio[c]) { assert.ok(!m.mur[c]); assert.ok(m.age[c] >= 0); continue; }
      assert.equal(m.pos[c], -1); assert.equal(m.age[c], -1); assert.equal(m.charge[0][c], 0); assert.equal(m.charge[1][c], 0);
      if (!m.mur[c] || (c % m.L > 0 && c % m.L < m.L - 1 && c >= m.L && c < m.N - m.L)) for (let d = 0; d < 8; d++) { const j = c + m.voisin[d]; if (j >= 0 && j < m.N) assert.equal(m.lien[arete(m, c, d)], 0); }
    }
    // une arête ne vit qu'entre deux cellules du même organisme
    for (let c = 0; c < m.N; c++) for (let k = 0; k < 4; k++) if (m.lien[4 * c + k]) { const j = c + m.voisin[2 * k]; assert.ok(m.proprio[c] && m.proprio[c] === m.proprio[j]); }
  }
  assert.equal(ajouter(m, m.organismes[1], 0), false, 'un mur ne se colonise pas');
  assert.ok(m.organismes[1].etat.morts > 0);
});

test('monde : les commandes s\'appliquent au tic suivant, dans l\'ordre, et le journal les garde', () => {
  const m = mondeJouet(1), i = 3 * m.L + 3;
  soumettre(m, { type: 'naitre', org: 1, i }); soumettre(m, { type: 'mourir', i }); soumettre(m, { type: 'naitre', org: 2, i });
  assert.equal(m.proprio[i], 0);
  avancer(m);
  assert.equal(m.proprio[i], 2); assert.equal(m.tic, 1); assert.equal(m.attente.length, 0);
  assert.deepEqual(m.journal.map(c => [c.type, c.tic]), [['naitre', 0], ['mourir', 0], ['naitre', 0]]);
  // une commande inconnue, ou sans type, ne lève plus (cahier du jalon 1, § 7.4, tâche 10 : réécriture décidée par le
  // directeur le 06/12) : avancer ne lève pas, la commande entre au journal et le refus « commande inconnue » est publié
  const n = m.evenements.length;
  soumettre(m, { type: 'inconnue' }); assert.doesNotThrow(() => avancer(m));
  assert.doesNotThrow(() => soumettre(m, {})); assert.doesNotThrow(() => avancer(m));
  assert.deepEqual(m.evenements.slice(n).map(e => [e.type, e.commande, e.raison]), [['refus', 'inconnue', 'commande inconnue'], ['refus', null, 'commande inconnue']]);
  assert.deepEqual(m.journal.slice(-2).map(c => [c.type ?? null, c.tic]), [['inconnue', 1], [null, 2]]);
  publier(m, 'essai', { x: 4 }); assert.deepEqual(m.evenements.at(-1), { tic: m.tic, type: 'essai', x: 4 });
});

test('monde : les étapes périodiques passent au bon tic et l\'ordre des organismes tourne', () => {
  const m = mondeJouet(1);
  for (let t = 0; t < 34; t++) avancer(m);
  assert.equal(m.etat.secondes, 4, 'tics 3, 13, 23, 33');
  const noms = []; for (let t = 0; t < 4; t++) { noms.push(ordre(m).map(o => o.nom).join('')); m.tic++; }
  assert.deepEqual(noms, ['undeux', 'deuxun', 'undeux', 'deuxun']);
});

test('monde : la matière est comptée (corps + sol + brûlé − apporté ne bouge pas)', () => {
  const m = mondeJouet(5); jouer(m, 300, 9);
  assert.ok(m.brule[0] > 1 && m.apporte[0] > 100);
  assert.ok(Math.abs(matiere(m, 0)) < 1e-9, `écart ${matiere(m, 0)}`);
  assert.equal(matiere(m, 1), 0);
});

test('monde : même graine et mêmes commandes donnent la même partie ; une autre graine, une autre partie', () => {
  const a = jouer(mondeJouet(7), 200, 4), b = jouer(mondeJouet(7), 200, 4), c = jouer(mondeJouet(8), 200, 4);
  assert.deepEqual(a, b);
  assert.notDeepEqual(a, c);
  assert.equal(new Set(a).size, a.length, 'l\'empreinte change à chaque tic');
});

test('monde : un instantané restauré dans un monde neuf continue la partie à l\'identique', () => {
  const m = mondeJouet(2); jouer(m, 120, 6);
  const photo = instantane(m), empreinteAvant = empreinteMonde(m);
  const suite = jouer(m, 80, 12);
  assert.equal(photo.tic, 120);
  const n = restaurer(mondeJouet(99), JSON.parse(JSON.stringify(photo, (k, v) => ArrayBuffer.isView(v) ? { __t: v.constructor.name, v: Array.from(v) } : v),
    (k, v) => v && v.__t ? new globalThis[v.__t](v.v) : v));
  assert.equal(empreinteMonde(n), empreinteAvant);
  assert.deepEqual(n.organismes[1].P, { a: 1, liste: [1, 2] });
  assert.deepEqual(jouer(n, 80, 12), suite);
  assert.equal(n.journal.length, m.journal.length);
  // l'instantané est une copie : modifier le monde ne le change pas
  const p2 = instantane(n), v = p2.champs.charge[0][5 * n.L + 5]; n.charge[0][5 * n.L + 5] += 1; assert.equal(p2.champs.charge[0][5 * n.L + 5], v);
  assert.throws(() => restaurer(creerMonde({ largeur: 10, hauteur: 10 }), photo), /autre maille/);
});

test('monde : l\'empreinte couvre l\'état simple du monde et des organismes, et la restauration rappelle les règles', () => {
  const m = mondeJouet(3); jouer(m, 40, 5);
  const e = empreinteMonde(m);
  m.etat.secondes += 1; assert.notEqual(empreinteMonde(m), e); m.etat.secondes -= 1;
  m.organismes[2].etat.humeur = 'calme'; assert.notEqual(empreinteMonde(m), e); delete m.organismes[2].etat.humeur;
  m.organismes[1].P.a = 2; assert.notEqual(empreinteMonde(m), e); m.organismes[1].P.a = 1;
  assert.equal(empreinteMonde(m), e);
  const n = mondeJouet(4); let rappels = 0;
  apresRestauration(n, monde => { rappels++; assert.equal(monde.tic, 40, 'l\'état est déjà restauré quand la règle est rappelée'); });
  restaurer(n, instantane(m));
  assert.equal(rappels, 1);
  assert.equal(empreinteMonde(n), e);
});

test('monde : ajouter refuse un indice qui n\'est pas un entier de la maille (rien ne change)', () => {
  const m = mondeJouet(1), org = m.organismes[1], avant = empreinteMonde(m);
  for (const i of [-1, m.N, m.N + 7, 1e6, 2.5, NaN, Infinity, -Infinity, '30', null, undefined, 2 ** 32 + 30]) {
    assert.equal(ajouter(m, org, i), false, `ajouter(${String(i)})`);
  }
  assert.equal(org.n, 0); assert.equal(empreinteMonde(m), avant);
  assert.equal(ajouter(m, org, 3 * m.L + 3), true, 'une cellule libre de la maille naît');
});

test('monde : un champ d\'organisme de taille fixe est créé avec l\'organisme, résumé, sauvegardé et restauré', () => {
  const fabrique = () => {
    const m = creerMonde({ largeur: 10, hauteur: 8 });
    champOrganisme(m, 'table', { taille: 37, defaut: -1 });
    champOrganisme(m, 'pistes', { type: Int32Array, taille: 5 });
    creerOrganisme(m, {}); creerOrganisme(m, {});
    return m;
  };
  const m = fabrique(), org = m.organismes[2];
  assert.equal(org.table.length, 37); assert.equal(org.table[36], -1); assert.ok(org.pistes instanceof Int32Array); assert.equal(org.pistes.length, 5);
  assert.throws(() => champOrganisme(creerMonde({ largeur: 5, hauteur: 5 }), 'nul', { taille: 0 }), RangeError);
  // un champ ne peut pas prendre le nom d'une propriété de tout organisme (la liste de ses cellules, son état...)
  for (const nom of ['liste', 'n', 'etat']) assert.throws(() => champOrganisme(creerMonde({ largeur: 5, hauteur: 5 }), nom, { taille: 3 }), /nom réservé/);
  const e0 = empreinteMonde(m);
  org.table[3] = 2.5; org.pistes[4] = 7;
  assert.notEqual(empreinteMonde(m), e0, 'l\'empreinte couvre les tableaux de taille fixe');
  const photo = instantane(m), e1 = empreinteMonde(m);
  org.table[3] = 0; org.pistes[4] = 0;
  const n = restaurer(fabrique(), JSON.parse(JSON.stringify(photo, (k, v) => ArrayBuffer.isView(v) ? { __t: v.constructor.name, v: Array.from(v) } : v),
    (k, v) => v && v.__t ? new globalThis[v.__t](v.v) : v));
  assert.equal(n.organismes[2].table[3], 2.5); assert.equal(n.organismes[2].pistes[4], 7); assert.equal(empreinteMonde(n), e1);
  // un instantané dont le tableau n'a pas la taille déclarée est refusé
  photo.organismes[1].table = photo.organismes[1].table.slice(0, 36);
  assert.throws(() => restaurer(fabrique(), photo), /organismes\[1\]\.table a 36 valeurs au lieu de 37/);
});
