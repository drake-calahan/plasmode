// Le cœur affamé et le barycentre de l'absorption (la migration de faim du cahier du jalon 1, § 7.3, tâche 2, a remplacé
// les trois règles de coeurMobile, retiré du jeu), plaie sans mucus, départ extrapolé du solveur ; le cœur séparé du gros
// du corps qui passe dans le plus grand morceau (rassemblerCoeurs, l'ancienne règle des outils de mesure) ; le cœur dont la cellule meurt
// ne renaît jamais.
import test from 'node:test';
import assert from 'node:assert/strict';
import { creerMonde, avancer, matiere, soumettre, retirer } from '../src/logique/monde.js';
import { installerRegles } from '../src/logique/regles.js';
import { creerCorps, naitre, mourir } from '../src/logique/corps.js';
import { poserGisement } from '../src/logique/sol.js';
import { placerCoeur, celluleCoeur, etapeCoeurs, rassemblerCoeurs } from '../src/logique/coeur.js';
import { couperSegment } from '../src/logique/coupe.js';
import { semer, sceneReference, creerJoueurPrototype } from '../src/logique/scenes.js';

// un corps de 13 cellules (disque de rayon 2) centré en (10, 10), cœur au centre
function petitCorps(surcharges = {}) {
  const monde = creerMonde({ largeur: 21, hauteur: 21, graine: 3 });
  installerRegles(monde);
  const org = creerCorps(monde, { surcharges });
  semer(monde, org, 10, 10, 2);
  return { monde, org, L: monde.L, xy: i => [i % monde.L, (i / monde.L) | 0] };
}

test('cœur : affamé trois pouls, il va vers le barycentre de l\'absorption (migration de faim), une cellule par pouls, sans quitter le corps', () => {
  const { monde, org, xy } = petitCorps();
  const E = org.etat, H = E.coeurs[0], c0 = H.cellule;
  E.baryPoids = 2; E.baryX = 2 * 15; E.baryY = 2 * 10;     // barycentre en (15, 10), à l'est
  const etape = tic => { monde.tic = tic; etapeCoeurs(monde); };
  monde.phi[0][c0] = 1;                                    // rassasié : sa faim revient à 0, il ne bouge pas
  H.faim = 2; etape(59); assert.equal(H.faim, 0); assert.equal(H.cellule, c0);
  monde.phi[0].fill(0);                                    // affamé
  etape(119); etape(179); assert.equal(H.faim, 2); assert.equal(H.cellule, c0, 'deux pouls de faim : il attend');
  etape(239); assert.equal(H.faim, 3); assert.deepEqual(xy(H.cellule), [11, 10], 'au troisième, un pas');
  assert.equal(monde.tissu[H.cellule], 1); assert.equal(monde.tissu[c0], 0);
  etape(249); etape(269); assert.deepEqual(xy(H.cellule), [11, 10], 'un pas par pouls, jamais plus');
  etape(299); assert.deepEqual(xy(H.cellule), [12, 10]);
  etape(359); assert.deepEqual(xy(H.cellule), [12, 10], 'le bord du corps l\'arrête');
  E.baryX = 2 * 12; E.baryY = 2 * 10;                      // barycentre sur lui : il reste
  etape(419); assert.deepEqual(xy(H.cellule), [12, 10]);
  E.baryPoids = 0; E.baryX = 0;                            // aucune absorption : il reste
  etape(479); assert.deepEqual(xy(H.cellule), [12, 10]);
  assert.equal(monde.proprio[H.cellule], org.id);
});

test('cœur : coeurMobile est retiré du jeu (paramètre inconnu) ; un seuil de faim négatif garde le cœur fixe', () => {
  assert.throws(() => petitCorps({ coeurMobile: 3 }), /paramètre inconnu/);
  const { monde, org } = petitCorps({ faimCoeur: -1 }), H = org.etat.coeurs[0], c = H.cellule;
  monde.phi[0].fill(0); org.etat.baryPoids = 1; org.etat.baryX = 15; org.etat.baryY = 10;
  for (const t of [59, 119, 179, 239, 299]) { monde.tic = t; etapeCoeurs(monde); }
  assert.equal(H.faim, 0); assert.equal(H.cellule, c);
});

// deux morceaux sur une maille de 30 × 12 : un petit (3 cellules, x 2 à 4) qui porte le cœur, un grand (x 10 à 19)
function deuxMorceaux(surcharges = {}, grand = 10) {
  const monde = creerMonde({ largeur: 30, hauteur: 12, graine: 3 });
  installerRegles(monde);
  const org = creerCorps(monde, { surcharges }), L = monde.L;
  for (let x = 2; x <= 4; x++) naitre(monde, org, 5 * L + x, 0.6);
  for (let x = 10; x < 10 + grand; x++) naitre(monde, org, 5 * L + x, 0.6);
  for (let a = 0; a < org.n; a++) monde.phi[0][org.liste[a]] = 1;   // rassasié : la règle du cœur affamé ne joue pas
  placerCoeur(monde, org, 5 * L + 3);
  monde.vol[5 * L + 14] = 3; monde.vol[5 * L + 16] = 2;               // la cellule aux plus grosses veines du grand morceau
  return { monde, org, L };
}

test('cœur (outils de mesure, coeurMorceau = 1) : séparé du gros du corps (son morceau a moins de la moitié des cellules), il passe dans le plus grand morceau', () => {
  // (coeurMorceau vaut 1 par défaut depuis l'arbitrage 1 du directeur sur le rapport de correction du corps : en jeu, la
  // règle est celle du corps séparé sans coupe, dans composerCorps ; tests/morceau.test.mjs. rassemblerCoeurs, l'ancienne
  // règle des outils, n'est plus une étape du tic : elle ne joue qu'appelée)
  assert.equal(petitCorps().org.P.coeurMorceau, 1, 'allumé par défaut (arbitrage 1 sur le rapport de correction du corps)');
  const { monde, org, L } = deuxMorceaux({ coeurMorceau: 1 });
  rassemblerCoeurs(monde);
  assert.equal(celluleCoeur(org), 5 * L + 14, 'sur la cellule aux plus grosses veines du plus grand morceau');
  assert.equal(monde.tissu[5 * L + 14], 1); assert.equal(monde.tissu[5 * L + 3], 0);
  assert.deepEqual(monde.evenements, [{ tic: 0, type: 'coeurDeplace', org: org.id, coeur: 0, de: 5 * L + 3, vers: 5 * L + 14, cause: 'morceau' }], 'le saut est annoncé');
  rassemblerCoeurs(monde);
  assert.equal(celluleCoeur(org), 5 * L + 14, 'il y reste');
  assert.equal(monde.evenements.length, 1);
  // règle éteinte (coeurMorceau = 0) : il reste dans le petit morceau
  const b = deuxMorceaux({ coeurMorceau: 0 });
  rassemblerCoeurs(b.monde); assert.equal(celluleCoeur(b.org), 5 * b.L + 3);
  // morceaux de même taille : il ne bouge pas (le sien n'a pas moins de la moitié des cellules)
  const c = deuxMorceaux({ coeurMorceau: 1 }, 3);
  rassemblerCoeurs(c.monde); assert.equal(celluleCoeur(c.org), 5 * c.L + 3);
  // les deux morceaux rejoints : un seul morceau, il ne bouge pas
  const d = deuxMorceaux({ coeurMorceau: 1 });
  for (let x = 5; x < 10; x++) naitre(d.monde, d.org, 5 * d.L + x, 0.6);
  rassemblerCoeurs(d.monde); assert.equal(celluleCoeur(d.org), 5 * d.L + 3);
  assert.throws(() => petitCorps({ coeurMorceau: 2 }), RangeError);
});

// Hystérésis : deux morceaux dont les tailles se croisent ne se renvoient pas le cœur. Un corps en trois morceaux sur une
// ligne (un débris de 2 cellules, pour que ni A ni B n'aient la moitié des cellules), dont on fait varier les tailles
// d'une seconde à l'autre : le cœur ne quitte A que quand B en a 1,5 fois plus, et n'y revient pas quand A repasse devant.
test('cœur (outils de mesure, coeurMorceau = 1) : deux morceaux dont les tailles se croisent ne se renvoient pas le cœur (au moins 1,5 fois plus de cellules pour qu\'il passe)', () => {
  const monde = creerMonde({ largeur: 60, hauteur: 9, graine: 3 });
  installerRegles(monde);
  const org = creerCorps(monde, { surcharges: { coeurMorceau: 1 } }), L = monde.L, y = 4;
  const poser = (x0, nb) => { for (let x = x0; x < x0 + nb; x++) naitre(monde, org, y * L + x, 0.6); };
  const ote = (x0, nb) => { for (let x = x0; x < x0 + nb; x++) retirer(monde, y * L + x); };
  poser(2, 10); poser(20, 10); poser(40, 2);                // A (x 2 à 11), B (x 20 à 29), débris (x 40, 41)
  for (let a = 0; a < org.n; a++) monde.phi[0][org.liste[a]] = 1;   // rassasié : la règle du cœur affamé ne joue pas
  placerCoeur(monde, org, y * L + 5); monde.vol[y * L + 24] = 2;
  const dansB = () => celluleCoeur(org) >= y * L + 20 && celluleCoeur(org) < y * L + 40;
  const sauts = () => monde.evenements.filter(e => e.type === 'coeurDeplace' && e.cause === 'morceau').length;
  // les tailles se croisent : (10, 11), (11, 10), (10, 11), (11, 10) : le cœur reste dans A
  for (const [a, b] of [[10, 11], [11, 10], [10, 11], [11, 10]]) {
    ote(2, 13); ote(20, 13); poser(2, a); poser(20, b);
    for (let i = 0; i < org.n; i++) monde.phi[0][org.liste[i]] = 1;
    if (monde.proprio[celluleCoeur(org)] !== org.id) placerCoeur(monde, org, y * L + 5);   // (tué avec sa cellule : posé de nouveau)
    rassemblerCoeurs(monde);
    assert.ok(!dansB(), `tailles ${a} et ${b} : le cœur reste dans A`);
  }
  assert.equal(sauts(), 0);
  // B a 1,5 fois plus de cellules que A (15 contre 10) : le cœur y passe, une fois, et l'annonce
  ote(2, 13); ote(20, 13); poser(2, 10); poser(20, 15); for (let i = 0; i < org.n; i++) monde.phi[0][org.liste[i]] = 1;
  placerCoeur(monde, org, y * L + 5);
  rassemblerCoeurs(monde); assert.ok(dansB(), 'B a 1,5 fois plus de cellules : le cœur y passe');
  assert.equal(sauts(), 1);
  // A repasse devant (16 contre 15), sans en avoir 1,5 fois plus : le cœur reste dans B
  ote(2, 13); poser(2, 16); for (let i = 0; i < org.n; i++) monde.phi[0][org.liste[i]] = 1;
  rassemblerCoeurs(monde); assert.ok(dansB(), 'A repasse devant sans avoir 1,5 fois plus de cellules : le cœur reste dans B');
  assert.equal(sauts(), 1);
});

// Le cas rapporté : partie de référence jusqu'à 420 s, coupe verticale à 6 cases à l'est du cœur ; deux gros morceaux de
// tailles voisines (graine 2 : sauts à 11, 24, 26, 28 et 30 s ; graine 5 : 8 sauts en 120 s, avant l'hystérésis). Le saut
// de morceau ne joue plus que dans les outils de mesure (coeurMorceau = 1) ; la migration de faim fait aussi ses pas, d'une
// case, annoncés ; un cœur dont la cellule meurt est perdu (coeurPerdu) et ne renaît pas.
test('cœur (coeurMorceau = 1) : après une coupe qui partage le corps en deux morceaux voisins, au plus un saut de morceau en 120 s, et chaque pas est annoncé (graines 2 et 5)', () => {
  for (const graine of [2, 5]) {
    const { monde, org } = sceneReference({ graine, surcharges: { coeurMorceau: 1 } }), j = creerJoueurPrototype(monde, org), L = monde.L;
    for (let t = 0; t < 4200; t++) { j.tic(); avancer(monde); }
    const H = org.etat.coeurs[0], cx = H.cellule % L + 6;
    soumettre(monde, { type: 'couper', org: org.id, x0: cx, y0: 1, x1: cx, y1: monde.H - 2 });
    const tic0 = monde.tic, voisine = (a, b) => Math.abs(a % L - b % L) <= 1 && Math.abs(((a / L) | 0) - ((b / L) | 0)) <= 1;
    let sauts = 0, prec = H.cellule, vivant = true;
    for (let t = 0; t < 1200 && vivant; t++) {
      j.tic(); avancer(monde);
      const tic = monde.tic - 1, rang = org.etat.coeurs.indexOf(H);
      const ev = monde.evenements.filter(e => e.tic === tic && (e.type === 'coeurDeplace' || e.type === 'coeurPerdu'));
      if (rang < 0) { assert.deepEqual(ev.filter(e => e.type === 'coeurPerdu').map(e => e.cellule), [prec], `graine ${graine}, tic ${tic}`); vivant = false; continue; }
      // les pas du tic, dans l'ordre : un saut de morceau part de sa cellule, un pas de faim va sur une voisine
      let pos = prec;
      for (const e of ev.filter(e => e.type === 'coeurDeplace' && e.coeur === rang)) {
        if (e.cause === 'morceau') { assert.equal(e.de, pos, `graine ${graine}, tic ${tic}`); sauts++; } else { assert.equal(e.cause, 'faim'); assert.ok(voisine(pos, e.vers), `graine ${graine}, tic ${tic} : pas de faim de ${pos} à ${e.vers}`); }
        pos = e.vers;
      }
      assert.equal(H.cellule, pos, `graine ${graine}, tic ${tic} : le cœur va de ${prec} à ${H.cellule} sans annonce`);
      prec = H.cellule;
    }
    const annonces = monde.evenements.filter(e => e.type === 'coeurDeplace' && e.cause === 'morceau' && e.tic >= tic0).length;
    assert.ok(sauts <= 1, `graine ${graine} : ${sauts} sauts de morceau en 120 s`);
    assert.equal(annonces, sauts);
  }
});

// La cellule du cœur meurt et une cellule du même organisme renaît sur sa case (graine 70 des parties tirées au sort, avant
// correction : un cœur tenu pour vivant sur une cellule neuve de vocation 0, sans annonce). Le cœur est tué sur-le-champ,
// et aucun cœur mort ne renaît (cahier du jalon 1, § 7.3, tâche 2 : pouls.js n'appelle plus replacerCoeur).
test('cœur : sa cellule meurt puis une cellule renaît sur sa case : le cœur est tué sur-le-champ, la case renaît sans vocation, et aucun cœur ne renaît', () => {
  const { monde, org } = petitCorps(), E = org.etat, per = org.P.periodePouls;
  // un cœur de coeurs[] est toujours sur une cellule de l'organisme, de vocation 1
  const sain = () => E.coeurs.every(H => monde.proprio[H.cellule] === org.id && monde.tissu[H.cellule] === 1);
  for (let t = 0; t < 3 * per + 1; t++) avancer(monde);   // (juste après un battement)
  const c = celluleCoeur(org), n0 = monde.evenements.length;
  assert.ok(c >= 0 && sain());
  mourir(monde, org, c); naitre(monde, org, c, 0.5);       // la case du cœur meurt, puis renaît au même organisme
  assert.equal(monde.tissu[c], 0);
  assert.equal(E.coeurs.length, 0, 'tué');
  for (let t = 0; t < 2 * per; t++) { avancer(monde); assert.ok(sain()); assert.equal(E.coeurs.length, 0, `tic ${monde.tic - 1} : aucun cœur ne renaît`); }
  const ev = monde.evenements.slice(n0);
  assert.deepEqual(ev.filter(e => e.type === 'coeurPerdu').map(e => [e.org, e.coeur, e.cellule]), [[org.id, 0, c]], 'une annonce');
  assert.equal(ev.filter(e => e.type === 'coeurDeplace' || e.type === 'coeurProvisoire').length, 0);
});

test('cœur : le barycentre lissé de l\'absorption rejoint la seule cellule qui absorbe', () => {
  const { monde, org } = petitCorps({ faimCoeur: -1 });   // (le cœur ne migre pas)
  poserGisement(monde, { k: 0, x: 12, y: 10, rayon: 0, quantite: 1e6, richesse: 1.5, odorat: 0 });
  for (let t = 0; t < 2000; t++) avancer(monde);
  const E = org.etat;
  assert.ok(E.baryPoids > 0, 'le corps a absorbé');
  assert.ok(Math.abs(E.baryX / E.baryPoids - 12) < 1e-9 && Math.abs(E.baryY / E.baryPoids - 10) < 1e-9, `barycentre (${E.baryX / E.baryPoids}, ${E.baryY / E.baryPoids})`);
});

// (règle changée par le cahier du jalon 1, § 7.4, tâche 6 : « une cellule isolée, coupée ou tuée met tout au sol : richesse
// ≥ 1, mucus 1 » ; l'essai d'avant le lot vérifiait une plaie sans mucus)
test('coupe : la plaie laisse du mucus 1, la matière va au sol (richesse au moins richesseDetritus)', () => {
  const { monde, org } = petitCorps();
  const avant = matiere(monde, 0), rDet = monde.etat.regles.richesseDetritus;
  const tues = couperSegment(monde, org, 8, 10, 12, 10, 0.5);
  assert.equal(tues, 5);
  for (let x = 8; x <= 12; x++) {
    const i = 10 * monde.L + x;
    assert.equal(monde.proprio[i], 0); assert.equal(monde.mucus[i], 1);
    assert.ok(monde.richesse[0][i] >= rDet && monde.reserve[0][i] > 0, `x = ${x} : richesse ${monde.richesse[0][i]}, sol ${monde.reserve[0][i]}`);
  }
  assert.ok(Math.abs(matiere(monde, 0) - avant) <= 1e-12 * avant);
});

test('solveur : le départ extrapolé économise des itérations (avec Jacobi comme avec le DIC), sans toucher à la matière', () => {
  const iterations = (ex, preconditionneur) => {
    const { monde, org } = sceneReference({ surcharges: { departExtrapole: ex, preconditionneur } }), j = creerJoueurPrototype(monde, org), depart = matiere(monde, 0);
    let it = 0;
    for (let t = 0; t < 1500; t++) { j.tic(); avancer(monde); if (t >= 300) it += org.etat.iterations; }
    assert.ok(Math.abs(matiere(monde, 0) - depart) <= 1e-9 * depart);
    return it / 1200;
  };
  const avecJ = iterations(1, 0), sansJ = iterations(0, 0), avec = iterations(1, 1), sans = iterations(0, 1);
  // (à la tolérance de production, 1e-3 : environ 22,2 contre 23,4 avec Jacobi, 6,15 contre 6,31 avec le DIC)
  assert.ok(avecJ < sansJ, `Jacobi, itérations par tic : ${avecJ.toFixed(2)} avec, ${sansJ.toFixed(2)} sans`);
  assert.ok(avec < sans, `DIC, itérations par tic : ${avec.toFixed(2)} avec, ${sans.toFixed(2)} sans`);
  assert.ok(avec < 0.5 * avecJ, `départ extrapolé, itérations par tic : DIC ${avec.toFixed(2)}, Jacobi ${avecJ.toFixed(2)}`);
});

test('semer : le disque est rogné à la maille ; centre hors de la maille, sur un mur ou déjà pris, ou rayon invalide : erreur, rien n\'est semé', () => {
  const monde = creerMonde({ largeur: 10, hauteur: 10, graine: 1 });
  installerRegles(monde);
  const a = creerCorps(monde, { nom: 'a' }), b = creerCorps(monde, { nom: 'b' }), depart = matiere(monde, 0);
  semer(monde, a, 5, 7, 3);   // le disque déborde sous la maille (y = 10) et sur la bordure de murs
  const liste = Array.from(a.liste.subarray(0, a.n));
  assert.ok(liste.every(i => Number.isInteger(i) && i >= 0 && i < monde.N && !monde.mur[i]), 'rien hors de la maille');
  assert.ok(Number.isFinite(matiere(monde, 0)) && matiere(monde, 0) > depart);
  assert.equal(monde.proprio[celluleCoeur(a)], a.id); assert.equal(monde.tissu[celluleCoeur(a)], 1);
  avancer(monde); assert.ok(Number.isFinite(matiere(monde, 0)));
  const avant = matiere(monde, 0);
  for (const [cx, cy, r, quoi] of [[0, 5, 1, 'mur'], [5, 7, 1, 'cellule déjà prise'], [-3, 5, 1, 'hors de la maille'], [12, 5, 0, 'hors de la maille'], [2.5, 3, 1, 'non entier'], [2, 3, -1, 'rayon négatif'], [2, 3, 1.5, 'rayon non entier']]) {
    assert.throws(() => semer(monde, b, cx, cy, r), /semer/, quoi);
    assert.equal(b.n, 0, quoi); assert.equal(celluleCoeur(b), -1, quoi);
  }
  assert.equal(matiere(monde, 0), avant);
});

test('placerCoeur : refuse une cellule qui n\'est pas à l\'organisme (mur, autre organisme, vide)', () => {
  const { monde, org } = petitCorps(), c = celluleCoeur(org);
  for (const i of [0, 3 * monde.L + 3, monde.N + 5]) {
    assert.throws(() => placerCoeur(monde, org, i), /placerCoeur/, `cellule ${i}`);
    assert.equal(celluleCoeur(org), c); assert.equal(monde.tissu[i] | 0, 0);
  }
  assert.equal(monde.tissu[c], 1);
});
