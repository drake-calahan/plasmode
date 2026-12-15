// PLASMODE v2 — structures du réseau : tronçons du squelette (cahier du jalon 1, § 3.5 et § 7.4, tâche 7).
// Un tronçon est un morceau d'un segment du squelette (chaîne de cellules entre deux nœuds). Un segment de L cellules se
// coupe en p = floor(L/8) morceaux égaux, de 8 à 15 cellules (bornes floor(r·L/p), r = 0..p) ; sous 8 cellules, il reste
// entier. La découpe est commune à l'outil d'anisotropie (longueurMin 8 : seuls les segments d'au moins 8 cellules) et aux
// tronçons épais de la trame (Dmin 16 : un morceau dont le D moyen atteint 16).
// Le squelette est le contexte de travail des structures après l'extraction (extraction.js), ou tout objet de même forme :
// nS segments, cellules du segment k dans segCells de scDeb[k] à scFin[k] (exclu), section de la cellule q en X5[5q]
// (conductance des veines : la moitié de la somme des D de ses arêtes de veine, plus ce que lui ont légué les cellules
// retirées par l'amincissement) et, à défaut, en X5[5q + 4] (celle du tissu), largeur de la maille L.
// Rien n'est alloué par couperTroncons : la sortie est faite une fois (creerTroncons) et réutilisée.

/** Une sortie de `capacite` tronçons : segment, première cellule et fin (positions dans segCells), D moyen. */
export function creerTroncons(capacite) {
  return { n: 0, deborde: 0, seg: new Int32Array(capacite), deb: new Int32Array(capacite), fin: new Int32Array(capacite), D: new Float64Array(capacite) };
}

/**
 * Coupe les segments du squelette en tronçons et range dans `sortie` ceux d'un segment d'au moins `longueurMin` cellules
 * dont le D moyen (moyenne de la section de leurs cellules) atteint `Dmin`, par segment puis le long du segment. Rend
 * leur nombre (sortie.n) ; sortie.deborde compte ceux qui n'ont pas trouvé de place.
 */
// La boucle des segments ne manie que des entiers (décision 60 du cahier du jalon 2) : appelée une fois par passe, elle
// peut n'avoir que son code compilé en cours d'exécution (OSR), et chaque appel fait alors son début sans code compilé ;
// la somme des sections et la moyenne d'un morceau, des décimaux, sont faites par garderMorceau, appelée pour chaque
// morceau (avant : 16 octets par passe sous un délai de compilation imposé, de 5 à 6,5 Kio quand elle n'est jamais compilée).
export function couperTroncons(squelette, sortie, { longueurMin = 0, Dmin = 0 } = {}) {
  const { nS, scDeb, scFin } = squelette, { seg, deb, fin } = sortie, cap = seg.length;
  let n = 0, deborde = 0;
  for (let k = 0; k < nS; k++) {
    const d0 = scDeb[k], L = scFin[k] - d0;
    if (L < longueurMin || L === 0) continue;
    // (quotients entiers sans décimal : ⌊x/p⌋ = (x − x mod p)/p, division exacte, pour x ≥ 0 ; ⌊L/8⌋ = L >> 3)
    const p = L < 8 ? 1 : L >> 3;
    for (let r = 0; r < p; r++) {
      const xa = r * L, xb = xa + L, a = d0 + (xa - xa % p) / p, b = d0 + (xb - xb % p) / p, place = n < cap ? 1 : 0;
      const garde = garderMorceau(squelette, sortie, a, b, n, place, Dmin);
      deborde += garde & (1 - place);
      if ((garde & place) === 1) { seg[n] = k; deb[n] = a; fin[n] = b; n++; }
    }
  }
  sortie.n = n; sortie.deborde = deborde;
  return n;
}
// morceau [a, b[ d'un segment : 1 si son D moyen (section des veines de ses cellules, à défaut celle du tissu) atteint
// Dmin, 0 sinon ; gardé et avec une place, son D moyen est rangé en D[n]
// (sans branche jamais prise : la section du tissu est lue à chaque cellule, le débordement compté à chaque morceau ;
// la passe la fait à chaque seconde, et une opération vue pour la première fois au milieu d'une partie — une cellule
// sans veine dans un segment, une place qui manque — désoptimisait la fonction ce jour-là)
function garderMorceau(squelette, sortie, a, b, n, place, Dmin) {
  const segCells = squelette.segCells, X5 = squelette.X5; let s = 0;
  for (let c = a; c < b; c++) { const o = 5 * segCells[c], x = X5[o], y = X5[o + 4]; s += x > 0 ? x : y; }
  const moyenne = s / (b - a), garde = moyenne >= Dmin ? 1 : 0;
  if ((garde & place) === 1) sortie.D[n] = moyenne;
  return garde;
}

/**
 * Anisotropie des tronçons (hors du tic) : A4 = |Σ L·(cos 4θ, sin 4θ)|/Σ L et A8 de même avec 8θ, θ la direction de la
 * corde (dx, dy) d'un tronçon, de sa première à sa dernière cellule, et L son nombre de cellules. Angles doubles : avec
 * ℓ² = dx² + dy², cos 2θ = (dx² − dy²)/ℓ² et sin 2θ = 2·dx·dy/ℓ² (c² − s² et 2cs pour c = dx/ℓ, s = dy/ℓ), cos 4θ =
 * cos² 2θ − sin² 2θ, sin 4θ = 2·sin 2θ·cos 2θ, et 8θ de 4θ de même. Rapport axes/diagonales : longueur des tronçons plus
 * près d'un axe que d'une diagonale (cos 4θ > 0) sur celle des tronçons plus près d'une diagonale (cos 4θ < 0) ; 1 sans
 * direction préférée, l'infini sans diagonale. Rend `sortie` : { n, longueur (Σ L), A4, A8, axesDiagonales, et les sommes
 * c4 = Σ L·cos 4θ, s4, c8, s8, axes, diagonales (pour réunir plusieurs parties) }.
 */
export function anisotropie(squelette, troncons, sortie = {}) {
  const { segCells } = squelette, Lm = squelette.L, { deb, fin } = troncons;
  let c4 = 0, s4 = 0, c8 = 0, s8 = 0, somme = 0, axes = 0, diagonales = 0, n = 0;
  for (let a = 0; a < troncons.n; a++) {
    const q0 = segCells[deb[a]], q1 = segCells[fin[a] - 1], dx = q1 % Lm - q0 % Lm, dy = ((q1 / Lm) | 0) - ((q0 / Lm) | 0), l2 = dx * dx + dy * dy;
    if (l2 === 0) continue;
    const L = fin[a] - deb[a], cos2 = (dx * dx - dy * dy) / l2, sin2 = 2 * dx * dy / l2;
    const cos4 = cos2 * cos2 - sin2 * sin2, sin4 = 2 * sin2 * cos2, cos8 = cos4 * cos4 - sin4 * sin4, sin8 = 2 * sin4 * cos4;
    c4 += L * cos4; s4 += L * sin4; c8 += L * cos8; s8 += L * sin8; somme += L; n++;
    if (cos4 > 0) axes += L; else if (cos4 < 0) diagonales += L;
  }
  sortie.n = n; sortie.longueur = somme;
  sortie.A4 = somme > 0 ? Math.sqrt(c4 * c4 + s4 * s4) / somme : 0;
  sortie.A8 = somme > 0 ? Math.sqrt(c8 * c8 + s8 * s8) / somme : 0;
  sortie.axesDiagonales = diagonales > 0 ? axes / diagonales : axes > 0 ? Infinity : 0;
  sortie.c4 = c4; sortie.s4 = s4; sortie.c8 = c8; sortie.s8 = s8; sortie.axes = axes; sortie.diagonales = diagonales;
  return sortie;
}
