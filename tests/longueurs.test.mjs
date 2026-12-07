// Consigne du 04/12 (17 h 55) : le bruit des longueurs d'arêtes (bruitLongueur) casse l'anisotropie de la maille carrée.
// À 0 (défaut), les longueurs sont exactes au bit près ; à 0,15, chaque arête a un facteur tiré à la graine dans
// [0,85 ; 1,15], la matrice du transport reste symétrique définie positive, la matière reste comptée et la partie
// reste déterministe (instantanés compris : la géométrie est recalculée depuis la graine, jamais sauvegardée).
import test from 'node:test';
import assert from 'node:assert/strict';
import { creerMonde, avancer, soumettre, matiere, empreinteMonde, instantane, restaurer, LONGUEUR, INVERSE } from '../src/logique/monde.js';
import { creerJoueurPrototype } from '../src/logique/scenes.js';
import { celluleCoeur } from '../src/logique/coeur.js';
import { reference } from './aides.mjs';

const B = 0.15;

test('longueurs : à bruitLongueur = 0, facteurs exactement 1 et longueurs exactes ; à 0,15, facteurs dans [0,85 ; 1,15]', () => {
  const nul = creerMonde({ largeur: 20, hauteur: 15, graine: 3 });
  for (let e = 0; e < 4 * nul.N; e++) {
    const k = e & 3;
    assert.ok(nul.facteurLongueur[e] === 1 && nul.inverseLongueur[e] === INVERSE[k] && nul.demiLongueur[e] === LONGUEUR[k] / 2, `arête ${e}`);
  }
  const a = creerMonde({ largeur: 60, hauteur: 40, graine: 3, bruitLongueur: B }), f = a.facteurLongueur;
  let min = 9, max = 0, s = 0;
  for (let e = 0; e < f.length; e++) { min = Math.min(min, f[e]); max = Math.max(max, f[e]); s += f[e]; assert.ok(Math.abs(a.inverseLongueur[e] * f[e] - INVERSE[e & 3]) < 1e-15); }
  assert.ok(min >= 1 - B && max <= 1 + B, `facteurs de ${min} à ${max}`);
  assert.ok(min < 1 - 0.9 * B && max > 1 + 0.9 * B, 'le tirage couvre l\'intervalle');
  assert.ok(Math.abs(s / f.length - 1) < 0.01, `moyenne ${s / f.length}`);
  assert.deepEqual(creerMonde({ largeur: 60, hauteur: 40, graine: 3, bruitLongueur: B }).facteurLongueur, f, 'même graine, mêmes longueurs');
  assert.notDeepEqual(creerMonde({ largeur: 60, hauteur: 40, graine: 4, bruitLongueur: B }).facteurLongueur, f, 'autre graine, autres longueurs');
  assert.throws(() => creerMonde({ largeur: 10, hauteur: 10, bruitLongueur: 1 }), RangeError);
  assert.throws(() => creerMonde({ largeur: 10, hauteur: 10, bruitLongueur: -0.1 }), RangeError);
});

// Cholesky dense : rend le plus petit pivot (> 0 si et seulement si la matrice symétrique est définie positive)
function plusPetitPivot(A) {
  const n = A.length; let min = Infinity;
  for (let j = 0; j < n; j++) {
    let d = A[j][j]; for (let k = 0; k < j; k++) d -= A[j][k] * A[j][k];
    if (!(d > 0)) return d; min = Math.min(min, d); const r = Math.sqrt(d); A[j][j] = r;
    for (let i = j + 1; i < n; i++) { let s = A[i][j]; for (let k = 0; k < j; k++) s -= A[i][k] * A[j][k]; A[i][j] = s / r; }
  }
  return min;
}

test('longueurs : la matrice du transport reste symétrique définie positive, conductance = D / longueur', () => {
  const { monde, org, joueur } = reference({ bruitLongueur: B });
  for (let t = 0; t < 900; t++) { joueur.tic(); avancer(monde); }
  // la matrice du transport : les arêtes de l'organisme (chacune rangée une fois, chez sa cellule de départ) de
  // conductance D / longueur, plus la diagonale propre que le dernier transport a laissée dans ses tableaux de travail
  const n = org.n, A = Array.from({ length: n }, () => new Float64Array(n)), { liste } = org, { pos, proprio, voisin, D, inverseLongueur, facteurLongueur } = monde;
  let aretes = 0;
  for (let a = 0; a < n; a++) {
    const i = liste[a];
    for (let k = 0; k < 4; k++) {
      const j = i + voisin[2 * k]; if (proprio[j] !== org.id) continue;
      const e = 4 * i + k, g = D[e] * inverseLongueur[e], b = pos[j];
      assert.ok(Math.abs(g * LONGUEUR[k] * facteurLongueur[e] - D[e]) <= 1e-12 * D[e] && g > 0, 'conductance = D / longueur');
      A[a][a] += g; A[b][b] += g; A[a][b] -= g; A[b][a] -= g; aretes++;
    }
  }
  for (let a = 0; a < n; a++) { assert.ok(monde.travail.dg[a] > 0, 'diagonale propre positive'); A[a][a] += monde.travail.dg[a]; }
  for (let u = 0; u < n; u++) for (let v = 0; v < n; v++) assert.equal(A[u][v], A[v][u]);
  assert.ok(aretes > n, `${aretes} arêtes pour ${n} cellules`);
  const pivot = plusPetitPivot(A.map(l => Array.from(l)));
  assert.ok(pivot > 0, `plus petit pivot de Cholesky ${pivot}`);
});

test('longueurs : la matière reste comptée à chaque tic (bruitLongueur = 0,15, intentions et coupes)', () => {
  const { monde, org, joueur } = reference({ bruitLongueur: B }), depart = matiere(monde, 0);
  let pire = 0;
  for (let t = 0; t < 2000; t++) {
    joueur.tic();
    if (t === 1200) { const c = celluleCoeur(org), x = c % monde.L, y = (c / monde.L) | 0; soumettre(monde, { type: 'couper', org: org.id, x0: x - 6, y0: y + 3, x1: x + 6, y1: y + 5 }); }
    avancer(monde);
    const e = Math.abs(matiere(monde, 0) - depart) / depart; if (e > pire) pire = e;
    assert.ok(e <= 1e-9, `tic ${monde.tic} : écart relatif ${e}`);
  }
  assert.ok(org.n > 100, `le corps a grandi (${org.n} cellules)`);
});

test('longueurs : déterminisme (mêmes empreintes), instantané restauré dans un monde d\'une autre graine et sans bruit', () => {
  const jouer = () => { const { monde, joueur } = reference({ bruitLongueur: B }), e = []; for (let t = 0; t < 1000; t++) { joueur.tic(); avancer(monde); if (monde.tic % 100 === 0) e.push(empreinteMonde(monde)); } return { monde, e }; };
  const a = jouer(), b = jouer();
  assert.deepEqual(a.e, b.e);
  const sans = reference(); for (let t = 0; t < 1000; t++) { sans.joueur.tic(); avancer(sans.monde); }
  assert.notEqual(empreinteMonde(sans.monde), a.e.at(-1), 'le bruit des longueurs change la partie');
  // instantané à 1 000 tics, restauré dans un monde neuf (graine 99, bruitLongueur 0) : la géométrie suit l'instantané
  const photo = instantane(a.monde), neuf = reference({ graine: 99 });
  restaurer(neuf.monde, photo);
  assert.equal(neuf.monde.bruitLongueur, B);
  assert.deepEqual(neuf.monde.facteurLongueur, a.monde.facteurLongueur);
  const j1 = creerJoueurPrototype(a.monde, a.monde.organismes[1]), j2 = creerJoueurPrototype(neuf.monde, neuf.monde.organismes[1]);
  for (let t = 0; t < 300; t++) { j1.tic(); avancer(a.monde); j2.tic(); avancer(neuf.monde); }
  assert.equal(empreinteMonde(neuf.monde), empreinteMonde(a.monde));
});
