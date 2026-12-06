// Règles de la version finale du prototype : déplacement du cœur affamé (trois règles), barycentre de l'absorption,
// plaie sans mucus, départ extrapolé du solveur ; et le cœur séparé du gros du corps qui passe dans le plus grand morceau.
import test from 'node:test';
import assert from 'node:assert/strict';
import { creerMonde, avancer, matiere, soumettre, retirer } from '../src/logique/monde.js';
import { installerRegles } from '../src/logique/regles.js';
import { creerCorps, naitre, mourir } from '../src/logique/corps.js';
import { poserGisement } from '../src/logique/sol.js';
import { deplacerCoeurs, placerCoeur } from '../src/logique/coeur.js';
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

test('cœur : affamé, il va vers le barycentre de l\'absorption (règle 3, par défaut), une cellule à la fois, sans quitter le corps', () => {
  const { monde, org, xy } = petitCorps();
  assert.equal(org.P.coeurMobile, 3);
  const E = org.etat, c0 = E.coeur;
  E.baryPoids = 2; E.baryX = 2 * 15; E.baryY = 2 * 10;     // barycentre en (15, 10), à l'est
  monde.phi[0][c0] = 1;                                    // rassasié : il ne bouge pas
  deplacerCoeurs(monde); assert.equal(E.coeur, c0);
  monde.phi[0].fill(0);                                    // affamé
  deplacerCoeurs(monde); assert.deepEqual(xy(E.coeur), [11, 10]);
  assert.equal(monde.tissu[E.coeur], 1); assert.equal(monde.tissu[c0], 0);
  deplacerCoeurs(monde); assert.deepEqual(xy(E.coeur), [12, 10]);
  deplacerCoeurs(monde); assert.deepEqual(xy(E.coeur), [12, 10], 'le bord du corps l\'arrête');
  E.baryX = 2 * 12; E.baryY = 2 * 10;                      // barycentre sur lui : il reste
  deplacerCoeurs(monde); assert.deepEqual(xy(E.coeur), [12, 10]);
  E.baryPoids = 0;                                         // aucune absorption : il reste
  E.baryX = 0; deplacerCoeurs(monde); assert.deepEqual(xy(E.coeur), [12, 10]);
  assert.equal(monde.proprio[E.coeur], org.id);
});

test('cœur : règle 1 (plus fort flux net entrant de sucre), règle 2 (voisine la plus riche), règle 0 (fixe)', () => {
  {
    const { monde, org, xy } = petitCorps({ coeurMobile: 1 }), c = org.etat.coeur, Qm = monde.Qm[0];
    monde.phi[0].fill(0);
    Qm[4 * c + 1] = -2;              // arête Sud de c : flux signé de c vers (10, 11) négatif = 2 entrent par le sud
    Qm[4 * (c - 1) + 0] = 1;         // arête Est de (9, 10) : 1 entre par l'ouest
    deplacerCoeurs(monde); assert.deepEqual(xy(org.etat.coeur), [10, 11]);
  }
  {
    const { monde, org, L, xy } = petitCorps({ coeurMobile: 2 }), c = org.etat.coeur;
    monde.phi[0].fill(0.1); monde.phi[0][c] = 0.2; monde.phi[0][c + 1 - L] = 0.5;
    deplacerCoeurs(monde); assert.deepEqual(xy(org.etat.coeur), [11, 9]);
  }
  {
    const { monde, org } = petitCorps({ coeurMobile: 0 }), c = org.etat.coeur;
    monde.phi[0].fill(0); org.etat.baryPoids = 1; org.etat.baryX = 15; org.etat.baryY = 10;
    deplacerCoeurs(monde); assert.equal(org.etat.coeur, c);
  }
  assert.throws(() => petitCorps({ coeurMobile: 4 }), RangeError);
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

test('cœur : séparé du gros du corps (son morceau a moins de la moitié des cellules), il passe dans le plus grand morceau', () => {
  const { monde, org, L } = deuxMorceaux();
  assert.equal(org.P.coeurMorceau, 1);
  deplacerCoeurs(monde);
  assert.equal(org.etat.coeur, 5 * L + 14, 'sur la cellule aux plus grosses veines du plus grand morceau');
  assert.equal(monde.tissu[5 * L + 14], 1); assert.equal(monde.tissu[5 * L + 3], 0);
  assert.deepEqual(monde.evenements, [{ tic: 0, type: 'coeurDeplace', org: org.id, de: 5 * L + 3, vers: 5 * L + 14, cause: 'morceau' }], 'le saut est annoncé');
  deplacerCoeurs(monde);
  assert.equal(org.etat.coeur, 5 * L + 14, 'il y reste');
  assert.equal(monde.evenements.length, 1);
  // règle éteinte : il reste dans le petit morceau
  const b = deuxMorceaux({ coeurMorceau: 0 });
  deplacerCoeurs(b.monde); assert.equal(b.org.etat.coeur, 5 * b.L + 3);
  // morceaux de même taille : il ne bouge pas (le sien n'a pas moins de la moitié des cellules)
  const c = deuxMorceaux({}, 3);
  deplacerCoeurs(c.monde); assert.equal(c.org.etat.coeur, 5 * c.L + 3);
  // les deux morceaux rejoints : un seul morceau, il ne bouge pas
  const d = deuxMorceaux();
  for (let x = 5; x < 10; x++) naitre(d.monde, d.org, 5 * d.L + x, 0.6);
  deplacerCoeurs(d.monde); assert.equal(d.org.etat.coeur, 5 * d.L + 3);
  assert.throws(() => petitCorps({ coeurMorceau: 2 }), RangeError);
});

// Hystérésis : deux morceaux dont les tailles se croisent ne se renvoient pas le cœur. Un corps en trois morceaux sur une
// ligne (un débris de 2 cellules, pour que ni A ni B n'aient la moitié des cellules), dont on fait varier les tailles
// d'une seconde à l'autre : le cœur ne quitte A que quand B en a 1,5 fois plus, et n'y revient pas quand A repasse devant.
test('cœur : deux morceaux dont les tailles se croisent ne se renvoient pas le cœur (au moins 1,5 fois plus de cellules pour qu\'il passe)', () => {
  const monde = creerMonde({ largeur: 60, hauteur: 9, graine: 3 });
  installerRegles(monde);
  const org = creerCorps(monde), L = monde.L, y = 4;
  const poser = (x0, nb) => { for (let x = x0; x < x0 + nb; x++) naitre(monde, org, y * L + x, 0.6); };
  const ote = (x0, nb) => { for (let x = x0; x < x0 + nb; x++) retirer(monde, y * L + x); };
  poser(2, 10); poser(20, 10); poser(40, 2);                // A (x 2 à 11), B (x 20 à 29), débris (x 40, 41)
  for (let a = 0; a < org.n; a++) monde.phi[0][org.liste[a]] = 1;   // rassasié : la règle du cœur affamé ne joue pas
  placerCoeur(monde, org, y * L + 5); monde.vol[y * L + 24] = 2;
  const dansB = () => org.etat.coeur >= y * L + 20 && org.etat.coeur < y * L + 40;
  const sauts = () => monde.evenements.filter(e => e.type === 'coeurDeplace' && e.cause === 'morceau').length;
  // les tailles se croisent : (10, 11), (11, 10), (10, 11), (11, 10) : le cœur reste dans A
  for (const [a, b] of [[10, 11], [11, 10], [10, 11], [11, 10]]) {
    ote(2, 13); ote(20, 13); poser(2, a); poser(20, b);
    for (let i = 0; i < org.n; i++) monde.phi[0][org.liste[i]] = 1;
    if (monde.proprio[org.etat.coeur] !== org.id) placerCoeur(monde, org, y * L + 5);
    deplacerCoeurs(monde);
    assert.ok(!dansB(), `tailles ${a} et ${b} : le cœur reste dans A`);
  }
  assert.equal(sauts(), 0);
  // B a 1,5 fois plus de cellules que A (15 contre 10) : le cœur y passe, une fois, et l'annonce
  ote(2, 13); ote(20, 13); poser(2, 10); poser(20, 15); for (let i = 0; i < org.n; i++) monde.phi[0][org.liste[i]] = 1;
  placerCoeur(monde, org, y * L + 5);
  deplacerCoeurs(monde); assert.ok(dansB(), 'B a 1,5 fois plus de cellules : le cœur y passe');
  assert.equal(sauts(), 1);
  // A repasse devant (16 contre 15), sans en avoir 1,5 fois plus : le cœur reste dans B
  ote(2, 13); poser(2, 16); for (let i = 0; i < org.n; i++) monde.phi[0][org.liste[i]] = 1;
  deplacerCoeurs(monde); assert.ok(dansB(), 'A repasse devant sans avoir 1,5 fois plus de cellules : le cœur reste dans B');
  assert.equal(sauts(), 1);
});

// Le cas rapporté : partie de référence jusqu'à 420 s, coupe verticale à 6 cases à l'est du cœur ; deux gros morceaux de
// tailles voisines (graine 2 : sauts à 11, 24, 26, 28 et 30 s ; graine 5 : 8 sauts en 120 s, avant l'hystérésis).
test('cœur : après une coupe qui partage le corps en deux morceaux voisins, au plus un saut de morceau en 120 s, et chaque saut est annoncé (graines 2 et 5)', () => {
  for (const graine of [2, 5]) {
    const { monde, org } = sceneReference({ graine }), j = creerJoueurPrototype(monde, org), L = monde.L;
    for (let t = 0; t < 4200; t++) { j.tic(); avancer(monde); }
    const cx = org.etat.coeur % L + 6;
    soumettre(monde, { type: 'couper', org: org.id, x0: cx, y0: 1, x1: cx, y1: monde.H - 2 });
    const tic0 = monde.tic;
    let sauts = 0, prec = org.etat.coeur, morts = 0, mortEn = -1;
    for (let t = 0; t < 1200; t++) {
      j.tic(); avancer(monde);
      const c = org.etat.coeur, ev = monde.evenements.filter(e => e.type === 'coeurDeplace' && e.tic === monde.tic - 1);
      if (c === -1 && prec >= 0) { assert.equal(ev.length, 0); mortEn = prec; }   // sa cellule est morte : il attend le battement
      else if (c !== prec) {
        // sans annonce, seul le cœur affamé bouge : d'une case, vers une voisine ; un cœur mort renaît, annoncé
        if (ev.length === 0) assert.ok(prec >= 0 && Math.abs(c % L - prec % L) <= 1 && Math.abs(((c / L) | 0) - ((prec / L) | 0)) <= 1, `graine ${graine}, tic ${monde.tic - 1} : le cœur saute de ${prec} à ${c} sans annonce`);
        else { assert.equal(ev.length, 1); assert.deepEqual([ev[0].de, ev[0].vers], [prec >= 0 ? prec : mortEn, c]); if (ev[0].cause === 'morceau') sauts++; else morts++; }
      } else assert.equal(ev.length, 0, `graine ${graine}, tic ${monde.tic - 1} : annonce sans saut`);
      prec = c;
    }
    const annonces = monde.evenements.filter(e => e.type === 'coeurDeplace' && e.cause === 'morceau' && e.tic >= tic0).length;
    assert.ok(sauts <= 1, `graine ${graine} : ${sauts} sauts de morceau en 120 s`);
    assert.equal(annonces, sauts);
  }
});

// La cellule du cœur meurt et une cellule du même organisme renaît sur sa case avant le battement suivant (graine 70 des
// parties tirées au sort, avant correction : un cœur tenu pour vivant sur une cellule neuve de vocation 0, sans annonce).
// Le cœur est marqué mort dès la mort de sa cellule et le reste jusqu'au battement, où il renaît, annoncé.
test('cœur : sa cellule meurt puis renaît avant le battement : marqué mort jusqu\'au battement, il renaît alors avec sa vocation, annoncé', () => {
  const { monde, org } = petitCorps(), E = org.etat, per = org.P.periodePouls;
  // un cœur tenu pour vivant (etat.coeur ≥ 0) est toujours sur une cellule de l'organisme, de vocation 1
  const sain = () => E.coeur < 0 || (monde.proprio[E.coeur] === org.id && monde.tissu[E.coeur] === 1);
  for (let t = 0; t < 3 * per + 1; t++) avancer(monde);   // (juste après un battement)
  const c = E.coeur, n0 = monde.evenements.length;
  assert.ok(c >= 0 && sain());
  mourir(monde, org, c); naitre(monde, org, c, 0.5);       // la case du cœur meurt, puis renaît au même organisme
  assert.equal(monde.tissu[c], 0);
  assert.ok(sain(), `après la mort de sa cellule : cœur ${E.coeur}, vocation ${monde.tissu[E.coeur]}`);
  assert.equal(E.coeur, -1, 'marqué mort');
  for (let t = 0; t < per; t++) { avancer(monde); assert.ok(sain(), `tic ${monde.tic - 1} : cœur ${E.coeur}, vocation ${monde.tissu[E.coeur]}`); }
  const ev = monde.evenements.slice(n0).filter(e => e.type === 'coeurDeplace');
  assert.equal(ev.length, 1, 'une annonce');
  assert.equal(ev[0].cause, 'mort'); assert.equal(ev[0].de, c); assert.equal(ev[0].vers, E.coeur);
  assert.ok(E.coeur >= 0, 'il renaît au battement');
});

test('cœur : le barycentre lissé de l\'absorption rejoint la seule cellule qui absorbe', () => {
  const { monde, org } = petitCorps({ coeurMobile: 0 });
  poserGisement(monde, { k: 0, x: 12, y: 10, rayon: 0, quantite: 1e6, richesse: 1.5, odorat: 0 });
  for (let t = 0; t < 2000; t++) avancer(monde);
  const E = org.etat;
  assert.ok(E.baryPoids > 0, 'le corps a absorbé');
  assert.ok(Math.abs(E.baryX / E.baryPoids - 12) < 1e-9 && Math.abs(E.baryY / E.baryPoids - 10) < 1e-9, `barycentre (${E.baryX / E.baryPoids}, ${E.baryY / E.baryPoids})`);
});

test('coupe : la plaie ne laisse pas de mucus, la matière va au sol', () => {
  const { monde, org } = petitCorps();
  const avant = matiere(monde, 0);
  const tues = couperSegment(monde, org, 8, 10, 12, 10, 0.5);
  assert.equal(tues, 5);
  for (let x = 8; x <= 12; x++) { const i = 10 * monde.L + x; assert.equal(monde.proprio[i], 0); assert.equal(monde.mucus[i], 0); }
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
  assert.equal(monde.proprio[a.etat.coeur], a.id); assert.equal(monde.tissu[a.etat.coeur], 1);
  avancer(monde); assert.ok(Number.isFinite(matiere(monde, 0)));
  const avant = matiere(monde, 0);
  for (const [cx, cy, r, quoi] of [[0, 5, 1, 'mur'], [5, 7, 1, 'cellule déjà prise'], [-3, 5, 1, 'hors de la maille'], [12, 5, 0, 'hors de la maille'], [2.5, 3, 1, 'non entier'], [2, 3, -1, 'rayon négatif'], [2, 3, 1.5, 'rayon non entier']]) {
    assert.throws(() => semer(monde, b, cx, cy, r), /semer/, quoi);
    assert.equal(b.n, 0, quoi); assert.equal(b.etat.coeur, -1, quoi);
  }
  assert.equal(matiere(monde, 0), avant);
});

test('placerCoeur : refuse une cellule qui n\'est pas à l\'organisme (mur, autre organisme, vide)', () => {
  const { monde, org } = petitCorps(), c = org.etat.coeur;
  for (const i of [0, 3 * monde.L + 3, monde.N + 5]) {
    assert.throws(() => placerCoeur(monde, org, i), /placerCoeur/, `cellule ${i}`);
    assert.equal(org.etat.coeur, c); assert.equal(monde.tissu[i] | 0, 0);
  }
  assert.equal(monde.tissu[c], 1);
});
