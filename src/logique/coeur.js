// PLASMODE v2 — le cœur et le trésor. Le cœur est une cellule ordinaire dont la vocation (`tissu`) vaut 1 ; le pouls
// part de lui. Il prélève le surplus qui lui parvient (voir transport.js : un puits proportionnel à ce qui dépasse
// `phiCoeur`, modulé par le battement) ; ce prélèvement tire des troncs vers lui et entre dans le TRÉSOR de
// l'organisme (`org.etat.tresor[k]`, un compte de matière), plafonné par `tresorMax[k]` : le trop-plein brûle.
// Le cœur meurt avec sa cellule (il est marqué mort sur-le-champ) et renaît au battement suivant sur la cellule aux plus
// grosses veines ; un cœur affamé se déplace d'une cellule par seconde à travers le corps, par défaut vers le barycentre
// de l'absorption de nourriture (il suit le corps qui migre ; les deux autres règles du prototype le ramenaient vers les
// zones épuisées, d'où vient le sucre recyclé). Un cœur resté sur un petit morceau quand le corps s'est coupé (moins de
// la moitié des cellules) passe dans le plus grand morceau s'il a au moins 1,5 fois plus de cellules que le sien : sinon
// le gros du corps n'a plus ni pouls ni puits qui y tire des troncs ; le rapport évite que deux morceaux de tailles
// voisines se renvoient le cœur. Ses deux sauts, mort et morceau, sont annoncés (coeurDeplace).

import { ordre, publierSi, ouverte, auDeces, VX, VY } from './monde.js';

// ---------------------------------------------------------------- trésor, Lobe gras, repu (cahier du jalon 1, § 7.3)

/**
 * Plafond du trésor d'un cœur, par acte et par nutriment (S, P, M ; 0 au-delà) : [60, 0, 0] à l'acte I (le sucre :
 * P.plafondActeI, 60 ou 120, interrupteur du repli « puits éteint »), [120, 60, 0] à l'acte II, [200, 80, 45] à l'acte III
 * et après. L'acte vient du lieu (monde.etat.acte) ; hors d'un lieu (acte 0, les scènes des tests et des outils), le
 * trésor n'a pas de plafond (Infinity : le cœur n'est jamais repu).
 */
export const PLAFONDS = [null, [60, 0, 0], [120, 60, 0], [200, 80, 45]];
/** Plafond d'un relais ou d'un cœur provisoire. */
export const PLAFOND_PROVISOIRE = [40, 20, 15];

/** Plafond du trésor du nutriment k pour le cœur de `org` (voir PLAFONDS). */
export function plafondCoeur(monde, org, k) {
  const acte = monde.etat.acte | 0;
  if (acte < 1) return Infinity;
  if (k > 2) return 0;
  if (acte === 1) return k === 0 ? org.P.plafondActeI : 0;
  return PLAFONDS[acte < 3 ? acte : 3][k];
}

// Les cellules à distance ≤ 15 (3 cellules) sur les pas nominaux 5 et 7 : 29 décalages, rangés par distance du chanfrein,
// et pour chacun l'indice de sa voisine dans chaque direction (-1 hors de la liste).
const RAYON_LOBE = 15;
const LOBE_DX = [], LOBE_DY = [];
{
  const chanfrein = (dx, dy) => { const a = Math.abs(dx), b = Math.abs(dy); return 7 * Math.min(a, b) + 5 * (Math.max(a, b) - Math.min(a, b)); };
  for (let d = 0; d <= RAYON_LOBE; d++) for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) if (chanfrein(dx, dy) === d) { LOBE_DX.push(dx); LOBE_DY.push(dy); }
}
const NL = LOBE_DX.length;   // 29
const LOBE_VOISIN = new Int32Array(8 * NL).fill(-1);
for (let o = 0; o < NL; o++) for (let d = 0; d < 8; d++) {
  for (let p = 0; p < NL; p++) if (LOBE_DX[p] === LOBE_DX[o] + VX[d] && LOBE_DY[p] === LOBE_DY[o] + VY[d]) LOBE_VOISIN[8 * o + d] = p;
}

/**
 * Le Lobe gras du cœur posé sur la cellule c : les cellules de son corps à distance ≤ 15 de c (pas nominaux 5 et 7,
 * sans bruitLongueur ; murs et cellules d'un autre organisme bloquants, une diagonale fermée si une de ses cellules de coin
 * bloque ; une cellule vide ne bloque pas), 29 au plus. Écrit leurs indices dans `sortie` (de 29 places au moins) et rend
 * leur nombre ; 0 si c n'est pas une cellule vivante. Distances : relaxation des 29 décalages jusqu'à ce qu'elles ne
 * changent plus (un chemin plus long que 15 ne compte pas : il ne passe que par ces décalages).
 */
export function lobeGras(monde, c, sortie) {
  const T = monde.travail, dist = T.lobeDist, cel = T.lobeCellule, bloque = T.lobeBloque, { L, H, mur, proprio } = monde;
  const cv = c >= 0 && c < monde.N ? c : 0, id = proprio[cv], x0 = cv % L, y0 = (cv / L) | 0;
  for (let o = 0; o < NL; o++) {
    const x = x0 + LOBE_DX[o], y = y0 + LOBE_DY[o], dedans = (x >= 0) & (x < L) & (y >= 0) & (y < H), j = dedans === 1 ? y * L + x : 0, p = proprio[j];
    cel[o] = j; bloque[o] = (dedans === 0) | mur[j] | ((p !== 0) & (p !== id)); dist[o] = 0x7fff;
  }
  dist[0] = (id !== 0) & (c === cv) ? 0 : 0x7fff;
  const pasX = monde.pasX, pasY = monde.pasY;
  for (let change = 1; change !== 0; ) {
    change = 0;
    for (let o = 0; o < NL; o++) {
      const d0 = dist[o]; if (d0 > RAYON_LOBE || bloque[o] !== 0) continue;
      const i = cel[o];
      for (let d = 0; d < 8; d++) {
        const v = LOBE_VOISIN[8 * o + d]; if (v < 0 || bloque[v] !== 0) continue;
        // diagonale : ses deux cellules de coin (dans la boîte de i et de la voisine, donc dans la maille)
        const ca = i + pasX[d], cb = i + pasY[d], pa = proprio[ca], pb = proprio[cb];
        const ferme = d < 4 ? 0 : mur[ca] | mur[cb] | ((pa !== 0) & (pa !== id)) | ((pb !== 0) & (pb !== id));
        const nd = d0 + (d < 4 ? 5 : 7);
        if (ferme === 0 && nd < dist[v]) { dist[v] = nd; change = 1; }
      }
    }
  }
  let n = 0;
  for (let o = 0; o < NL; o++) { const j = cel[o]; if (dist[o] <= RAYON_LOBE && proprio[j] === id && id !== 0) sortie[n++] = j; }
  return n;
}

/**
 * Verse `q` du nutriment k dans les réserves du Lobe gras `liste` (n cellules ; capacité Rc = 2·capR·m) : au prorata de
 * leur place libre (Rc − res)⁺ ; ce qui dépasse la place libre totale va au prorata de Rc (`bruler` = 0 : le prélèvement du
 * cœur, rien ne brûle) ou brûle (`bruler` = 1 : le trop-plein d'un trésor plein par fonte, ligne L6). Rend ce qui n'a pas
 * trouvé place (à brûler par l'appelant) : 0 sans `bruler`, sauf sans aucune cellule.
 */
export function verserAuLobe(monde, org, k, q, liste, n, bruler) {
  const prov = monde.provision[k], m = monde.m, capR2 = 2 * org.P.capaciteReserve[k];
  let libre = 0, rc = 0;
  for (let a = 0; a < n; a++) { const i = liste[a], R = capR2 * m[i], l = R - prov[i]; libre += l > 0 ? l : 0; rc += R; }
  const dans = q < libre ? q : libre, reste = q - dans, garde = (bruler === 0) & (rc > 0);
  const fL = libre > 0 ? dans / libre : 0, fR = garde === 1 ? reste / rc : 0;
  for (let a = 0; a < n; a++) { const i = liste[a], R = capR2 * m[i], l = R - prov[i]; prov[i] += (l > 0 ? l : 0) * fL + R * fR; }
  return garde === 1 ? 0 : reste;
}

/**
 * Réévalue repu de chaque nutriment pour le cœur de `org`, après les transferts : il devient vrai quand le trésor atteint
 * son plafond et que les réserves du Lobe gras atteignent 0,95 de leur capacité (Σ res ≥ 0,95·Σ Rc), ce qu'annonce
 * coeurRepu { coeur, k } ; il redevient faux dès que le trésor passe sous 0,9 du plafond (le transport éteint le puits
 * d'un cœur repu, et le rallume au tic qui suit une dépense sous ce seuil). Tout est calculé à chaque appel, sans branche
 * (seule la création de l'annonce est sous condition).
 */
export function evaluerRepu(monde, org) {
  const E = org.etat, T = monde.travail, liste = T.lobeRepu, c = E.coeur, id = org.id, P = org.P, m = monde.m;
  const vivant = (c >= 0) & (monde.proprio[c >= 0 ? c : 0] === id), n = lobeGras(monde, vivant === 1 ? c : -1, liste), tic = monde.tic;
  for (let k = 0; k < monde.K; k++) {
    const prov = monde.provision[k], capR2 = 2 * P.capaciteReserve[k];
    let res = 0, rc = 0;
    for (let a = 0; a < n; a++) { const i = liste[a]; res += prov[i]; rc += capR2 * m[i]; }
    const plafond = plafondCoeur(monde, org, k), t = E.tresor[k], avant = E.repu[k];
    const plein = vivant & (t >= plafond) & (res >= 0.95 * rc), devient = (avant === 0) & plein, garde = (avant === 1) & (t >= 0.9 * plafond);
    E.repu[k] = devient | garde;
    publierSi(monde, devient, devient === 1 ? { tic, type: 'coeurRepu', org: id, coeur: 0, k } : SANS_ANNONCE);
  }
}

/**
 * Place le cœur de `org` sur la cellule i, qui doit lui appartenir (sinon une erreur : le cœur n'est jamais posé sur un
 * mur ni sur un autre organisme) ; i = -1 : plus de cœur.
 */
export function placerCoeur(monde, org, i) {
  if (i >= 0 && monde.proprio[i] !== org.id) throw new Error(`placerCoeur : la cellule ${i} n'est pas à l'organisme ${org.id}`);
  const c = org.etat.coeur;
  if (c >= 0 && monde.proprio[c] === org.id) monde.tissu[c] = 0;
  org.etat.coeur = i;
  if (i >= 0) monde.tissu[i] = 1;
}

/**
 * Au battement : un cœur vivant reste où il est ; un cœur mort (etat.coeur = -1 depuis la mort de sa cellule : voir
 * installerCoeur) renaît sur la cellule vivante aux plus grosses veines (la première en cas d'égalité), ce qu'annonce
 * coeurDeplace (cause « mort », de : la cellule où il est mort). Tout est calculé et écrit à chaque battement, sans
 * branche (seule la création de l'annonce est sous condition : un objet littéral jamais créé ne désoptimise pas) : la
 * première mort d'un cœur, souvent tardive, ne rencontre aucun accès ni appel jamais vu (consigne 10 c).
 * @returns la cellule du cœur après le battement.
 */
export function replacerCoeur(monde, org) {
  const E = org.etat, c = E.coeur, cv = c < 0 ? 0 : c, id = org.id;
  const vivant = (c >= 0) & (monde.proprio[cv] === id) & (monde.tissu[cv] === 1), b = plusGrossesVeines(monde, org, -1, -1);
  const vers = vivant === 1 ? c : b, annonce = (vivant ^ 1) & (b >= 0), de = c >= 0 ? c : E.coeurMort, tic = monde.tic;
  placerCoeur(monde, org, vers);   // (sur place quand il vit)
  publierSi(monde, annonce, annonce === 1 ? { tic, type: 'coeurDeplace', org: id, de, vers, cause: 'mort' } : SANS_ANNONCE);
  E.coeurMort = annonce === 1 ? -1 : E.coeurMort;
  return vers;
}
const SANS_ANNONCE = {};   // (ce que publierSi range à l'écart quand il n'y a rien à annoncer)

/**
 * La cellule de `org` aux plus grosses veines (la première de org.liste en cas d'égalité), parmi celles du morceau
 * `morceau` (étiquettes de rassemblerCoeur) ou parmi toutes si `morceau` < 0 ; `defaut` si aucune. Les nombres à virgule
 * des appelants d'une fois par seconde (rassemblerCoeur) passent par elle : suivreCoeurs l'appelle à chaque tic (un essai
 * dont le résultat ne sert pas) et replacerCoeur à chaque battement, elle est donc optimisée tôt, et rassemblerCoeur, qui
 * reste longtemps interprétée, ne manipule que des entiers (l'interpréteur met en boîte chaque nombre à virgule qu'il
 * calcule : une allocation). Tout est lu et comparé pour chaque cellule, sans branche.
 */
function plusGrossesVeines(monde, org, morceau, defaut) {
  const liste = org.liste, n = org.n, vol = monde.vol, etiquette = monde.travail.morceau, tous = morceau < 0;
  let b = defaut, bv = -1;
  for (let a = 0; a < n; a++) {
    const i = liste[a], v = vol[i], p = (tous | (etiquette[i] === morceau)) & (v > bv);
    bv = p ? v : bv; b = p ? i : b;
  }
  return b;
}

/**
 * Tableaux de travail du cœur : morceau de chaque cellule (étiquette), pile du parcours, taille de chaque morceau, saut
 * de morceau de chaque organisme (par identifiant : moins de 256 organismes, monde.proprio).
 */
export function installerCoeur(monde) {
  const N = monde.N, T = monde.travail;
  // Lobe gras : relaxation des distances (lobeGras), listes du transport et de evaluerRepu, marque des cellules du Lobe
  T.lobeDist = new Int32Array(NL); T.lobeCellule = new Int32Array(NL); T.lobeBloque = new Uint8Array(NL);
  T.lobeListe = new Int32Array(NL); T.lobeRepu = new Int32Array(NL); T.lobeN = new Int32Array(4); T.lobeMarque = new Uint8Array(N);
  if (monde.etat.acte === undefined) monde.etat.acte = 0;   // acte du lieu (plafondCoeur) ; 0 hors d'un lieu
  T.morceau = new Int32Array(N).fill(-1); T.pileMorceau = new Int32Array(N); T.tailleMorceau = new Int32Array(N);
  T.sautCoeur = new Uint8Array(256);   // 1 : le cœur de cet organisme vient de changer de morceau (rassemblerCoeurs)
  // le cœur meurt avec sa cellule, sur-le-champ (etat.coeur = -1 ; la cellule est gardée dans etat.coeurMort pour
  // l'annonce) : il renaît au battement suivant (replacerCoeur), même si une cellule de l'organisme naît entre-temps sur
  // sa case (elle n'a pas la vocation du cœur) ; sans branche
  auDeces(monde, (m, org, i) => { const E = org.etat, mort = E.coeur === i; E.coeurMort = mort ? i : E.coeurMort; E.coeur = mort ? -1 : E.coeur; });
}

/** Étiquette `e` le morceau de la cellule `depart` (cellules de l'organisme reliées par des pas ouverts) ; rend sa taille. */
function etiqueter(monde, org, depart, e) {
  const { proprio, voisin, mur, pasX, pasY } = monde, T = monde.travail, etiquette = T.morceau, pile = T.pileMorceau, id = org.id;
  let h = 0, taille = 0;
  pile[h++] = depart; etiquette[depart] = e;
  while (h > 0) {
    const i = pile[--h]; taille++;
    for (let d = 0; d < 8; d++) {
      // (une cellule de l'organisme n'est pas un mur : seuls les coins d'une diagonale comptent, murs et cellules d'un
      // autre organisme ; monde.js, ouverte)
      const j = i + voisin[d], pa = proprio[i + pasX[d]], pb = proprio[i + pasY[d]];
      const ouvert = ((mur[i + pasX[d]] | mur[i + pasY[d]]) === 0) & ((pa === 0) | (pa === id)) & ((pb === 0) | (pb === id));
      if (proprio[j] === id && etiquette[j] < 0 && ouvert === 1) { etiquette[j] = e; pile[h++] = j; }
    }
  }
  return taille;
}

/**
 * Si le morceau du cœur a moins de la moitié des cellules du corps et que le plus grand morceau (le premier trouvé dans
 * l'ordre de org.liste en cas d'égalité) en a au moins RAPPORT_MORCEAU fois plus, le cœur passe dans le plus grand, sur
 * sa cellule aux plus grosses veines, comme un cœur mort qui renaît. Rend true s'il a bougé. Le rapport fait une
 * hystérésis : deux morceaux de tailles voisines dont les tailles se croisent ne se renvoient pas le cœur à chaque
 * seconde (pour revenir, l'ancien morceau devrait devenir à son tour 1,5 fois plus grand que le nouveau), alors qu'un
 * cœur resté sur un petit bout passe tout de suite dans le gros du corps. Tous les morceaux sont étiquetés, la cellule
 * visée est cherchée et le cœur est placé à chaque appel, par le même chemin qu'il bouge ou non (le morceau du cœur passe
 * le premier ; il est replacé sur lui-même quand il ne bouge pas) : le jour où le corps se coupe, la version optimisée de
 * la fonction ne rencontre aucun accès ni appel qu'elle n'aurait jamais vu (une désoptimisation). L'événement du saut
 * est publié par l'appelant (rassemblerCoeurs).
 */
export function rassemblerCoeur(monde, org) {
  const n = org.n, c = org.etat.coeur, id = org.id;
  if (c < 0 || monde.proprio[c] !== id) return false;
  const T = monde.travail, etiquette = T.morceau, taille = T.tailleMorceau, liste = org.liste;
  for (let a = 0; a < n; a++) etiquette[liste[a]] = -1;
  let nb = 0, grand = 0, tGrand = 0;
  for (let a = -1; a < n; a++) {
    const i = a < 0 ? c : liste[a];
    if (etiquette[i] >= 0) continue;
    const t = etiqueter(monde, org, i, nb);
    taille[nb] = t;
    if (t > tGrand) { tGrand = t; grand = nb; }
    nb++;
  }
  const b = plusGrossesVeines(monde, org, grand, c);
  // (comparaisons sans court-circuit : la seconde n'est jamais sautée ; le rapport 3/2 en entiers : RAPPORT_MORCEAU)
  const t0 = taille[0], bouge = ((2 * t0 < n) & (2 * tGrand >= 3 * t0)) === 1, vers = bouge ? b : c;
  placerCoeur(monde, org, vers);   // (sur place quand il ne bouge pas)
  return bouge;
}

/** Combien de fois plus de cellules que le sien doit avoir le plus grand morceau pour que le cœur y passe (rassemblerCoeur). */
export const RAPPORT_MORCEAU = 3 / 2;

/**
 * Étape d'une fois par seconde : le cœur de chaque organisme (`coeurMorceau` = 1) séparé du gros du corps passe dans le
 * plus grand morceau (rassemblerCoeur), ce qu'annonce coeurDeplace avec la cause « morceau » ; au même tic, il ne bouge
 * pas en plus parce qu'il a faim (monde.travail.sautCoeur, que lit suivreCoeurs). Sans nombre à virgule (une fonction
 * d'une fois par seconde reste longtemps interprétée, et l'interpréteur met en boîte chaque nombre à virgule qu'il
 * manipule) et sans branche jamais prise avant le premier saut (l'annonce est publiée par publierSi ; seule sa création
 * est sous condition, comme dans replacerCoeur).
 */
export function rassemblerCoeurs(monde) {
  const orgs = ordre(monde), saut = monde.travail.sautCoeur, tic = monde.tic;
  for (let o = 0; o < orgs.length; o++) {
    const org = orgs[o], id = org.id;
    if (org.P.coeurMorceau !== 1) continue;
    const de = org.etat.coeur, bouge = rassemblerCoeur(monde, org) ? 1 : 0, vers = org.etat.coeur;
    saut[id] = bouge;
    publierSi(monde, bouge, bouge === 1 ? { tic, type: 'coeurDeplace', org: id, de, vers, cause: 'morceau' } : SANS_ANNONCE);
  }
}

/**
 * Étape de chaque tic ; le cœur ne bouge qu'une fois par seconde (`agir`, le tic de reste 9 : voir regles.js). Un cœur
 * affamé (presque plus de surplus de sucre) passe sur une voisine de son corps, selon `coeurMobile` : 3, la plus proche
 * du barycentre lissé de l'absorption (org.etat.baryX / baryPoids, baryY / baryPoids : voir transport.js), s'il est plus
 * proche qu'elle ; 1, celle d'où vient le plus fort flux net entrant de sucre (flux lissé Qm de l'arête) ; 2, la plus
 * riche en sucre ; 0, il ne bouge pas. Égalité : la première voisine. Pas au tic où il vient de changer de morceau.
 * Le choix des trois règles et la faim sont calculés à chaque tic, sans branche, et le cœur est replacé (sur lui-même
 * le plus souvent) : une fonction appelée une fois par seconde resterait interprétée pendant des milliers de tics, et
 * l'interpréteur met en boîte chaque nombre à virgule qu'il calcule (une allocation) ; appelée à chaque tic par le même
 * chemin, elle est optimisée tôt, sans accès ni appel qu'elle n'aurait jamais vu le jour où le cœur a faim.
 */
export function suivreCoeurs(monde, agir) {
  const orgs = ordre(monde), { L, voisin, proprio } = monde, phi = monde.phi[0], Qm = monde.Qm[0], saut = monde.travail.sautCoeur;
  for (let o = 0; o < orgs.length; o++) {
    const org = orgs[o], P = org.P, E = org.etat, c = E.coeur, id = org.id, regle = P.coeurMobile, saute = saut[id];
    saut[id] = 0;
    if (c < 0 || proprio[c] !== id) continue;
    // règle 3 (barycentre : sans absorption, baryPoids = 0, les distances ne sont pas des nombres et ne gagnent jamais),
    // règle 2 (sucre), règle 1 (flux net entrant : l'arête d/2 de c, pour d pair, mène à la voisine, flux signé de c
    // vers elle ; pour d impair, l'arête d/2 de la voisine mène à c, flux signé de la voisine vers c)
    const bp = E.baryPoids, tx = E.baryX / bp, ty = E.baryY / bp, cx = c % L - tx, cy = ((c / L) | 0) - ty;
    let b3 = c, bd = cx * cx + cy * cy, b2 = c, bphi = phi[c], b1 = c, bq = 0;
    for (let d = 0; d < 8; d++) {
      const j = c + voisin[d], dedans = (proprio[j] === id) & ouverte(monde, c, d), k = d >> 1;
      const dx = j % L - tx, dy = ((j / L) | 0) - ty, dd = dx * dx + dy * dy, pj = phi[j];
      const qa = -Qm[4 * c + k], qb = Qm[4 * j + k], q = (d & 1) === 0 ? qa : qb;
      const p3 = dedans & (dd < bd), p2 = dedans & (pj > bphi), p1 = dedans & (q > bq);
      bd = p3 ? dd : bd; b3 = p3 ? j : b3; bphi = p2 ? pj : bphi; b2 = p2 ? j : b2; bq = p1 ? q : bq; b1 = p1 ? j : b1;
    }
    const vise = regle === 3 ? (bp > 0 ? b3 : c) : regle === 2 ? b2 : regle === 1 ? b1 : c;
    const affame = !(phi[c] - P.phiCoeur[0] >= P.faimCoeur);
    placerCoeur(monde, org, agir & affame & (saute === 0) ? vise : c);   // (sur place le plus souvent)
    plusGrossesVeines(monde, org, -2, c);   // l'essai du tic (résultat inutile : voir plusGrossesVeines)
  }
}

/**
 * Une seconde de déplacement des cœurs, d'un seul appel : saut de morceau (rassemblerCoeurs), puis cœur affamé
 * (suivreCoeurs). La partie appelle les deux étapes séparément (regles.js).
 */
export function deplacerCoeurs(monde) {
  rassemblerCoeurs(monde);
  suivreCoeurs(monde, true);
}

/**
 * Crédite le prélèvement du cœur (`quantite` du nutriment k pendant ce tic) : il remplit d'abord le trésor jusqu'à son
 * plafond (plafondCoeur), le reste va aux réserves du Lobe gras que le transport vient de calculer (monde.travail.lobeListe :
 * verserAuLobe, sans rien brûler). Rien ne brûle au cœur.
 */
export function crediterTresor(monde, org, k, quantite) {
  const e = org.etat, P = org.P, dt = monde.dt, T = monde.travail;
  const t0 = e.tresor[k], place = plafondCoeur(monde, org, k) - t0, vers = quantite < place ? quantite : place > 0 ? place : 0;
  e.tresor[k] = t0 + vers;
  e.cumul.coeur[k] += quantite;
  verserAuLobe(monde, org, k, quantite - vers, T.lobeListe, T.lobeN[0], 0);
  const taux = quantite / dt;
  e.prelevement[k] = taux;
  e.revenu[k] += (taux - e.revenu[k]) * dt / P.tauRevenu;
}

/**
 * Dépense `quantite` du nutriment k du trésor de `org` (elle brûle : c'est le prix d'un acte). Rend false, sans rien
 * débiter, si le trésor ne suffit pas ou si la quantité n'est pas un nombre positif.
 */
export function depenser(monde, org, k, quantite) {
  if (!org || (k | 0) !== k || k < 0 || k >= monde.K || typeof quantite !== 'number' || !(quantite >= 0) || quantite === Infinity) return false;
  if (org.etat.tresor[k] < quantite) return false;
  org.etat.tresor[k] -= quantite; monde.brule[k] += quantite; org.etat.cumul.depense[k] += quantite;
  return true;
}
