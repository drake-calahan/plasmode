// Règles du lot qu'aucun autre test ne visait : l'onde du pouls (vitesseOnde, refractaire), l'élection de l'exploratrice
// d'un bloc et sa prime à la jeunesse (wJeune, ageJeune), le mucus qui arrête les pointes (mucusBloquant), la largeur
// du front des pointes dirigées servies (largeur0) et la richesse du sol que laissent les détritus (richesseDetritus).
// Chaque test appelle l'étape du tic qui porte la règle, sur un petit corps posé à la main.
// Contre-épreuves (copies cassées, non gardées) : chaque test échoue quand sa règle est retirée du code (modele.md § 3).
import test from 'node:test';
import assert from 'node:assert/strict';
import { creerMonde } from '../src/logique/monde.js';
import { installerRegles } from '../src/logique/regles.js';
import { creerCorps, naitre, mourir } from '../src/logique/corps.js';
import { placerCoeur } from '../src/logique/coeur.js';
import { battre } from '../src/logique/pouls.js';
import { evaluerPointes } from '../src/logique/pointes.js';
import { transporter } from '../src/logique/transport.js';
import { couperSegment } from '../src/logique/coupe.js';
import { poserGisement } from '../src/logique/sol.js';
import { semer } from '../src/logique/scenes.js';

/** Une bande d'une cellule de haut, de x = 2 à x = 41 sur la ligne 4, le cœur à son bout ouest (x = 2). */
function bande(surcharges) {
  const monde = creerMonde({ largeur: 50, hauteur: 9, graine: 1 });
  installerRegles(monde);
  const org = creerCorps(monde, { surcharges });
  for (let x = 2; x <= 41; x++) naitre(monde, org, 4 * monde.L + x, 0.5);
  placerCoeur(monde, org, 4 * monde.L + 2);
  return { monde, org, c: x => 4 * monde.L + x };
}

test('pouls : l\'onde part du cœur au battement, franchit vitesseOnde couches par tic et ne rallume pas une cellule réfractaire', () => {
  // au battement (tic T0, multiple de periodePouls), le cœur et sa première couche s'allument ; la couche r (r ≥ 1)
  // s'allume au tic T0 + ⌈r / vitesseOnde⌉ − 1
  for (const v of [1, 3]) {
    const { monde, c } = bande({ vitesseOnde: v }), T0 = 600;
    for (let t = T0; t < T0 + 50; t++) { monde.tic = t; battre(monde); }
    assert.equal(monde.tFeu[c(2)], T0, `vitesseOnde ${v} : le cœur`);
    for (let r = 1; r <= 39; r++) assert.equal(monde.tFeu[c(2 + r)], T0 + Math.ceil(r / v) - 1, `vitesseOnde ${v}, cellule à ${r} du cœur`);
  }
  // un battement toutes les 20 tics, période réfractaire de 30 tics : au battement suivant, la première couche est encore
  // réfractaire (20 < 30) et l'onde meurt au cœur ; celle d'après (40 ≥ 30) repasse. La cellule à 5 du cœur ne s'allume
  // donc qu'un battement sur deux, et une seule fois par onde (l'onde ne revient pas en arrière).
  {
    const { monde, c } = bande({ periodePouls: 20, refractaire: 30 }), T0 = 600, feux = [], coeur = [];
    for (let t = T0; t < T0 + 100; t++) {
      monde.tic = t; battre(monde);
      if (monde.tFeu[c(7)] === t) feux.push(t - T0);
      if (monde.tFeu[c(2)] === t) coeur.push(t - T0);
    }
    assert.deepEqual(coeur, [0, 20, 40, 60, 80], 'le cœur bat toutes les 20 tics');
    assert.deepEqual(feux, [4, 44, 84]);
  }
});

/** Un disque de rayon 2 (13 cellules) centré en (10, 10), sur une maille de 21 × 21 ; c(x, y) : l'indice de la cellule. */
function disque(surcharges = {}, regles = {}) {
  const monde = creerMonde({ largeur: 21, hauteur: 21, graine: 3 });
  installerRegles(monde, regles);
  const org = creerCorps(monde, { surcharges });
  semer(monde, org, 10, 10, 2);
  return { monde, org, c: (x, y) => y * monde.L + x };
}

test('exploratrice : dans un bloc, l\'élue est la candidate à la meilleure note, et la prime à la jeunesse (wJeune) fait gagner la plus jeune', () => {
  // deux pointes non dirigées du même bloc, au-dessus de phiExploratrice : A, vieille, note 1 ; B, née il y a 10 tics,
  // note 0 (avec la prime : 0 + wJeune × (1 − 10 / ageJeune) = 2,85). (Depuis le pavage symétrique des blocs, décision
  // 44 du cahier du jalon 2, la maille de 21 × 21 se pave en moitiés depuis chaque bord et une bande au milieu : A et B,
  // en (10, 8) et (10, 9), sont dans le bloc de la colonne du milieu, y sous 10 ; avant, en (12, 10) et (8, 10), dans le
  // bloc 16 qui partait de 0.)
  const elire = (surcharges, ageB) => {
    const { monde, org, c } = disque(surcharges), A = c(10, 8), B = c(10, 9), T = 1000;
    for (const [i, note, age] of [[A, 1, 1000], [B, 0, ageB]]) {
      monde.front[i] = 1; monde.dirige[i] = 0; monde.score[i] = note; monde.phi[0][i] = 0.8; monde.ne[i] = T - age;
    }
    monde.tic = T;
    transporter(monde);
    let elues = 0; for (let a = 0; a < org.n; a++) elues += monde.elu[org.liste[a]];
    assert.equal(elues, 1, 'une seule élue par bloc');
    return monde.elu[A] === 1 ? 'A' : monde.elu[B] === 1 ? 'B' : '?';
  };
  assert.equal(elire({}, 10), 'B', 'wJeune 3 : la jeune gagne');
  assert.equal(elire({ wJeune: 0 }, 10), 'A', 'wJeune 0 : la meilleure note gagne');
  assert.equal(elire({}, 300), 'A', 'au-delà de ageJeune, plus de prime');
  assert.equal(elire({ wJeune: 0.5 }, 10), 'A', 'une prime de 0,475 ne rattrape pas un point de note');
});

test('pointes : une pointe n\'entre pas dans un mucus plus frais que mucusBloquant, sauf vers un attrait', () => {
  const pointes = (mucus, attraits = []) => {
    const { monde, org, c } = disque();
    for (let i = 0; i < monde.N; i++) if (!monde.mur[i] && monde.proprio[i] === 0) monde.mucus[i] = mucus(i % monde.L, (i / monde.L) | 0);
    for (const [x, y] of attraits) org.attrait[c(x, y)] = 5;
    for (let t = 0; t < 4; t++) { monde.tic = t; evaluerPointes(monde); }   // (un quart des cellules à chaque tic)
    const l = [];
    for (let a = 0; a < org.n; a++) { const i = org.liste[a]; if (monde.front[i] === 1) l.push(i + monde.voisin[monde.bdir[i]]); }
    return { monde, cibles: l, c };
  };
  // mucus 1 partout autour (mucusBloquant 0,5) : aucune pointe ; 0,4 : les cellules du bord poussent
  assert.equal(pointes(() => 1).cibles.length, 0);
  assert.ok(pointes(() => 0.4).cibles.length >= 4);
  // mucus 1 sauf à l'est (x ≥ 13) : chaque pointe vise une cellule de mucus 0
  {
    const { monde, cibles } = pointes((x) => (x >= 13 ? 0 : 1));
    assert.ok(cibles.length > 0);
    for (const j of cibles) assert.equal(monde.mucus[j], 0, `pointe vers (${j % monde.L}, ${(j / monde.L) | 0})`);
  }
  // mucus 1 partout, mais un attrait en (10, 13) : les seules pointes la visent
  {
    const { cibles, c } = pointes(() => 1, [[10, 13]]);
    assert.ok(cibles.length > 0);
    assert.deepEqual([...new Set(cibles)], [c(10, 13)]);
  }
});

test('pointes dirigées : servies si leur note est à moins de largeur0 (+ largeur1 × phiMoy) de la meilleure du tic précédent', () => {
  // deux pointes dirigées au-dessus de phiPointe, notes 1 et 0,4 ; meilleure note du tic précédent 1, phiMoy 0 :
  // seuil = 1 − largeur0
  const servies = (surcharges, phiMoy = 0) => {
    const { monde, org, c } = disque(surcharges);
    for (const [i, note] of [[c(12, 10), 1], [c(8, 10), 0.4]]) { monde.front[i] = 1; monde.dirige[i] = 1; monde.score[i] = note; monde.phi[0][i] = 0.8; }
    org.etat.smax = 1; org.etat.phiMoy = phiMoy;
    monde.tic = 1000;
    transporter(monde);
    return org.etat.pointes;
  };
  assert.equal(servies({}), 1, 'largeur0 0,5 : seuil 0,5, seule la meilleure est servie');
  assert.equal(servies({ largeur0: 0.6 }), 2, 'largeur0 0,6 : seuil 0,4, les deux');
  assert.equal(servies({ largeur0: 0.1 }), 1, 'largeur0 0,1 : seuil 0,9');
  assert.equal(servies({ largeur0: 0 }), 1, 'largeur0 0 : la meilleure seulement (note ≥ seuil)');
  // un corps riche élargit le front : seuil = 1 − (0,1 + largeur1 2 × phiMoy 0,3) = 0,3
  assert.equal(servies({ largeur0: 0.1 }, 0.3), 2, 'largeur1 × phiMoy élargit le front');
  assert.equal(servies({ largeur0: 0.1, largeur1: 0 }, 0.3), 1, 'largeur1 0 : phiMoy ne change rien');
});

test('détritus : une cellule morte seule ou coupée laisse sa matière au sol, avec une richesse d\'au moins richesseDetritus', () => {
  const R = 2.5;
  // une cellule seule meurt : toute sa matière (tissu, stock, réserve, chantier) au sol, richesse R
  {
    const monde = creerMonde({ largeur: 12, hauteur: 12, graine: 3 });
    installerRegles(monde, { richesseDetritus: R });
    const org = creerCorps(monde), i = 5 * monde.L + 5, P = org.P;
    naitre(monde, org, i, 0.8); monde.phi[0][i] = 0.3; monde.provision[0][i] = 0.2; monde.chantier[0][i] = 0.1;
    const matiere = P.composition[0] * 0.8 + P.capacite[0] * 0.8 * 0.3 + 0.2 + 0.1;
    mourir(monde, org, i);
    assert.ok(Math.abs(monde.reserve[0][i] - matiere) < 1e-12, `${monde.reserve[0][i]} au sol pour ${matiere}`);
    assert.equal(monde.richesse[0][i], R);
  }
  // une cellule qui a des voisines : sa matière va à leurs réserves, le sol ne change pas
  {
    const { monde, org, c } = disque({}, { richesseDetritus: R }), i = c(12, 10);
    mourir(monde, org, i);
    assert.equal(monde.reserve[0][i], 0); assert.equal(monde.richesse[0][i], 0);
  }
  // une coupe : la matière des cellules coupées reste au sol, richesse R ; sur un gisement plus riche, sa richesse reste
  {
    const { monde, org, c } = disque({}, { richesseDetritus: R });
    poserGisement(monde, { k: 0, x: 10, y: 9, rayon: 0, quantite: 1, richesse: 4, odorat: 0 });
    const n0 = org.n;
    couperSegment(monde, org, 9, 9, 11, 9, 0.5);                 // les trois cellules de la ligne 9
    assert.equal(org.n, n0 - 3);
    for (const x of [9, 11]) { assert.ok(monde.reserve[0][c(x, 9)] > 0, `(${x}, 9)`); assert.equal(monde.richesse[0][c(x, 9)], R); }
    assert.ok(monde.reserve[0][c(10, 9)] > 1); assert.equal(monde.richesse[0][c(10, 9)], 4);
  }
});
