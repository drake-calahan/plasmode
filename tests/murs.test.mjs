// Un mur en diagonale d'une cellule d'épaisseur ne se traverse pas par les coins (consigne 10 d) : une arête diagonale
// est fermée si l'une de ses deux cellules de coin est un mur, pour le transport, la croissance, l'attrait, le pouls,
// le partage de la matière d'une morte et le cœur.
import test from 'node:test';
import assert from 'node:assert/strict';
import { creerMonde, avancer, ouverte } from '../src/logique/monde.js';
import { installerRegles } from '../src/logique/regles.js';
import { creerCorps } from '../src/logique/corps.js';
import { poserGisement } from '../src/logique/sol.js';
import { semer, creerJoueurPrototype, installerVisee } from '../src/logique/scenes.js';
import { creerDistances, LOIN } from '../src/logique/distances.js';

const L = 90, audela = i => i % L + ((i / L) | 0) > 90;

/** Boîte de 90 × 90, mur x + y = 90 ; grains en (25, 25) et (62, 62) ; corps en (25, 25), joueur qui vise l'autre grain. */
function scene() {
  const monde = creerMonde({ largeur: L, hauteur: L, graine: 7 });
  installerRegles(monde); installerVisee(monde);
  for (let x = 1; x < L - 1; x++) { const y = 90 - x; if (y > 0 && y < L - 1) monde.mur[y * L + x] = 1; }
  poserGisement(monde, { k: 0, x: 25, y: 25, rayon: 3, quantite: 60 });
  poserGisement(monde, { k: 0, x: 62, y: 62, rayon: 3, quantite: 60 });
  const org = creerCorps(monde, { nom: 'joueur', joueur: true });
  semer(monde, org, 25, 25, 2);
  return { monde, org, joueur: creerJoueurPrototype(monde, org) };
}

test('mur diagonal : pas fermés par les coins, distances qui ne passent pas entre deux murs qui se touchent', () => {
  const { monde } = scene();
  const i = 44 * L + 45;                              // x + y = 89, juste avant le mur
  assert.equal(ouverte(monde, i, 4), false);          // Sud-Est, vers x + y = 91 : coins (46, 44) et (45, 45), deux murs
  assert.equal(ouverte(monde, i, 6), false);          // Sud-Ouest, du même côté : un coin, (45, 45), est un mur
  assert.equal(ouverte(monde, i, 5), true);           // Nord-Ouest : coins (44, 44) et (45, 43), libres
  assert.equal(ouverte(monde, i, 1), true);           // Ouest
  assert.equal(ouverte(monde, i, 0), false);          // Est : (46, 44) est un mur
  const calc = creerDistances(L, L), dist = calc.dist;
  calc.calculer(monde.mur, [25 * L + 25]);
  assert.equal(dist[62 * L + 62], LOIN, 'l\'autre côté du mur ne doit pas être atteint');
  assert.ok(dist[30 * L + 30] < LOIN);
});

test('mur diagonal : 600 s, aucune cellule ni matière au-delà, matrice symétrique définie positive à chaque tic', () => {
  const { monde, org, joueur } = scene();
  let sol0 = 0; for (let i = 0; i < monde.N; i++) if (audela(i)) sol0 += monde.reserve[0][i];
  const T = monde.travail;
  for (let t = 1; t <= 6000; t++) {
    joueur.tic(); avancer(monde);
    for (let a = 0; a < org.n; a++) if (audela(org.liste[a])) assert.fail(`tic ${t} : cellule ${org.liste[a]} au-delà du mur`);
    // le système du transport : diagonale strictement positive, conductances positives ou nulles (symétrique par
    // construction : une arête par paire de cellules)
    for (let a = 0; a < T.n; a++) if (!(T.dg[a] > 0)) assert.fail(`tic ${t} : dg[${a}] = ${T.dg[a]}`);
    for (let e = 0; e < T.nE; e++) if (!(T.eg[e] >= 0)) assert.fail(`tic ${t} : eg[${e}] = ${T.eg[e]}`);
    if (t % 100 === 0) {
      let sol = 0; for (let i = 0; i < monde.N; i++) if (audela(i)) sol += monde.reserve[0][i];
      assert.equal(sol, sol0, `tic ${t} : sol au-delà du mur entamé`);
    }
  }
  assert.ok(org.n > 50, `${org.n} cellules : le corps doit avoir poussé de son côté`);
});
