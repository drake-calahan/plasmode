// Une cellule seule, nourrie, avec du sol voisin, fait naître une voisine (arbitrage 1 du directeur sur la correction 4
// du lot A, 07/12, 17 h 35). La contre-épreuve 4 lisait un chantier qui « plafonne à 0,7495 pour un prix de 0,75 » dans la
// boîte de J1-08 (graine 5, tics 9 361 à 9 961). Ce chiffre est relevé après le tic entier : quand le transport porte le
// chantier d'une pointe au prix, la croissance du même tic (étape « croissance », après le transport et le tissu) le
// dépense aussitôt (la cellule neuve reçoit le prix, la mère le reste) ; un chantier vu au prix ou au-dessus à la fin
// d'un tic est donc rare par construction. La boîte a bien des naissances sur cette fenêtre (2, aux tics 9 520 et 9 737,
// contre 14 morts : chaque cellule n'a pas d'autre chantier que celui de l'exploratrice élue de son bloc, à
// gExploratrice·(φ − phiExploratrice) ≈ 0,3 × 0,15 par seconde, et des cellules sans flux qui se résorbent vers une
// cible nulle). Cet essai juge la règle elle-même : prix compris, la pointe bourgeonne.
import test from 'node:test';
import assert from 'node:assert/strict';
import { creerMonde, avancer } from '../src/logique/monde.js';
import { installerRegles } from '../src/logique/regles.js';
import { creerCorps, naitre } from '../src/logique/corps.js';
import { placerCoeur } from '../src/logique/coeur.js';
import { poserGisement } from '../src/logique/sol.js';

// une cellule (m = 1, φ = 1, réserve pleine) portant le cœur, au centre d'une boîte de 24 × 24 ; le sol : un gisement
// sous elle (rayon 3), ou seulement à côté (centré deux cases à l'est, rayon 1 : la voisine est sur le sol, pas elle)
function seule(ou) {
  const monde = creerMonde({ largeur: 24, hauteur: 24, graine: 1 });
  installerRegles(monde); monde.etat.acte = 1;
  const L = monde.L, org = creerCorps(monde, {}), c = 12 * L + 12;
  if (ou === 'dessous') poserGisement(monde, { k: 0, x: 12, y: 12, rayon: 3, quantite: 200, richesse: 1.5, odorat: 0 });
  else poserGisement(monde, { k: 0, x: 14, y: 12, rayon: 1, quantite: 50, richesse: 1.5, odorat: 0 });
  naitre(monde, org, c, 1); monde.phi[0][c] = 1; monde.provision[0][c] = org.P.capaciteReserve[0];
  placerCoeur(monde, org, c);
  return { monde, org, c, L };
}

for (const [ou, borne] of [['dessous', 150], ['voisin', 200]]) {
  test(`croissance : une cellule seule, nourrie, avec du sol ${ou === 'dessous' ? 'sous elle et autour' : 'à la cellule voisine seulement'}, fait naître une voisine (en ${borne} tics au plus)`, () => {
    const { monde, org, c, L } = seule(ou);
    assert.equal(org.n, 1);
    assert.ok(monde.reserve[0][c + 1] > 0, 'du sol à la cellule voisine');
    assert.equal(ou === 'dessous' ? monde.reserve[0][c] > 0 : monde.reserve[0][c] === 0, true);
    const prix = org.P.composition[0] * org.P.mNeuve;
    let ne = -1, chAvant = 0;
    for (let t = 0; t < borne && ne < 0; t++) {
      chAvant = monde.chantier[0][c];
      avancer(monde);
      if (org.n > 1) ne = monde.tic;
    }
    assert.ok(ne > 0, `aucune naissance en ${borne} tics (chantier ${monde.chantier[0][c].toFixed(4)}, prix ${prix})`);
    assert.equal(org.n, 2, 'une seule cellule neuve');
    const j = org.liste[0] === c ? org.liste[1] : org.liste[0];
    assert.ok(Math.max(Math.abs(j % L - c % L), Math.abs(((j / L) | 0) - ((c / L) | 0))) === 1, 'la cellule neuve est une voisine');
    assert.equal(monde.ne[j], ne - 1, 'née à ce tic (ne : le tic joué, monde.tic avance après)');
    assert.equal(monde.m[j], org.P.mNeuve, 'la cellule neuve reçoit le prix comme tissu');
    assert.ok(chAvant < prix, 'au tic d\'avant, le chantier était sous le prix (il l\'atteint et le dépense dans le même tic)');
  });
}
