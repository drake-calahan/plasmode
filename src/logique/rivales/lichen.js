// PLASMODE v2 — le Lichen (cahier du J3, partie 2 § 2.3 ; lot R3 ; critère J3-21). Le Lichen est la rivale de la souche 4
// (etatJ2.rivale et souche 4, posés par marquerRivale, rivales/carmin.js) :
// - pouls de 12 s : P.periodePouls = 120 (DONNEES_RIVALES.lichen.periode), réfractaire 60 (décision 102 f ; posés par
//   marquerRivale, comme pour Carmin) ;
// - sucre de lumière (sucreDeLumiere) : à l'étape du lieu (étape 3, après la repousse des colonies), chaque cellule du
//   Lichen de biomasse m ≥ 0,5 gagne 0,0015·m·lum S dans sa réserve (provision), lum lu dans le champ `lumiere` du sol
//   (sol.js) ; le sucre est apporté (monde.apporte[0]), comme une source ;
// - ne mord jamais : aucun candidat Morsure (rivale.js, calculerCandidats) ;
// - épargne toujours : sortDuCoeur rend Épargner sans calcul (rivale.js) ;
// - garde du gué : hors Pacte avec le joueur, à sa première décision de chaque pouls, une coupe étrangère télégraphiée
//   sur l'arête du joueur de plus fort D qui traverse le gué (veineDuGue ; rivale.js, decider), avant tout autre
//   candidat : une coupe si D ≥ 0,25·Dmax, une entaille de cette arête sinon (décision 104 a) ; rien si le Lichen n'a pas
//   de jeton libre, et rien n'est publié ;
// - un jeton réservé à la garde quand le lieu a un gué (décision 104 b ; reserveDuGue, lue par calculerCandidats de
//   rivale.js) : ses autres actions qui prennent un jeton (Appels, coupe étrangère, Poussée) ne se proposent que s'il lui
//   reste, hors des jetons que ses télégraphes en attente prendront, plus d'un jeton libre.
//
// **Choix** du lot (portés au directeur, lot-r3.md, puis lot-r34b.md) :
// - « l'arête du joueur de plus fort D qui traverse le gué » (décision 104 a, sans seuil absolu ; forme d'avant, lot R3 :
//   « l'arête de D ≥ 0,5·Dmax la plus proche du gué en distance chanfrein ») : l'arête e = 4·i + k du joueur (organisme
//   1 ; ses deux cellules à lui, révélées au Lichen : il ne lit que ce qu'il voit, J3-23 a), de D > 0, dont les deux
//   cellules sont dans la zone du gué, le carré de demi-côté RAYON_GUE = 4 autour du point `gue` (9 × 9 cellules : les 8
//   colonnes du gué de la Mer de sel, x de 84 à 91 autour de 88, y tiennent ; partie 4), de plus fort D, départagée par
//   l'indice de l'arête (la cellule i d'abord, puis la direction k) ;
// - la coupe ou l'entaille se décide sur le D de l'arête à la décision (télégraphe), et se marque à la ligne (acte
//   ACTES_GUE.coupe ou ACTES_GUE.entaille) : à l'échéance, la coupe coupe le segment (sans l'entaille du J2 des arêtes de
//   D ≥ 0,5·Dmax), l'entaille entaille la seule arête visée (D/2), et coupe si elle est déjà entaillée (coupe.js,
//   couperDuGue) ;
// - le segment de coupe : perpendiculaire à l'arête en son milieu, de 3 cellules de long (± 1,5) : ses bouts ne sont pas
//   entiers ;
// - « le pouls » de la garde est celui du Lichen (120 tics) : sa première décision est au tic ≡ PHASE_RIVALES (mod
//   periodePouls) ;
// - le Pacte se lit dans etatJ2.pacte.fin du Lichen (contrat de la partie 2 § 5.2, posé au lot R7) : sous Pacte tant que
//   tic < fin ; sans entrée, hors Pacte ;
// - la coupe du gué est une règle du lieu : elle ne demande pas l'acceptation d'une coupe de rivale (un bout à ≤ 2
//   cellules ou dans le territoire du Lichen), seulement la notion coupe ouverte et un jeton libre, à la décision comme à
//   l'échéance ; sans jeton à l'échéance, elle tombe sans rien publier.

import { DONNEES_RIVALES } from './donnees.js';

/** La souche du Lichen, telle que le champ 23 la code (NOMS_SOUCHES, décision 49 du J2). */
export const SOUCHE_LICHEN = DONNEES_RIVALES.lichen.souche;

/** Le sucre de lumière (partie 2 § 2.3 ; § 17 du modèle) : S par tic et par unité de biomasse à lum = 1 ; biomasse minimale. */
export const SUCRE = Object.freeze({ parTic: 0.0015, mMin: 0.5 });

/** Le segment de coupe du gué : demi-longueur, en cellules (3 cellules de long). */
export const DEMI_COUPE_GUE = 1.5;

/** La zone du gué (décision 104 a, Choix du lot R34b) : le carré de demi-côté RAYON_GUE cellules autour du point `gue`. */
export const RAYON_GUE = 4;

/** La garde du gué coupe l'arête visée si D ≥ SEUIL_COUPE_GUE·Dmax, et l'entaille sinon (décision 104 a). */
export const SEUIL_COUPE_GUE = 0.25;

/** La marque (acte) de la ligne de télégraphe de la garde du gué : coupe ou entaille (une coupe ordinaire garde 0). */
export const ACTES_GUE = Object.freeze({ coupe: 1, entaille: 2 });

/** `org` est-il le Lichen (souche 4 et rivale) ? */
export function estLichen(org) {
  return org !== null && org !== undefined && org.etatJ2 !== undefined && org.etatJ2.rivale === true && (org.etatJ2.souche | 0) === SOUCHE_LICHEN;
}

/** Le Lichen r est-il sous Pacte avec le joueur (etatJ2.pacte.fin, partie 2 § 5.2 ; lot R7) ? */
export function sousPacte(monde, r) {
  const p = monde.organismes[r].etatJ2.pacte;
  return p !== undefined && p !== null && p.fin > monde.tic;
}

/**
 * Étape du lieu (étape 3, après repousserColonies) : le sucre de chaque Lichen vivant. Chaque cellule de biomasse
 * m ≥ 0,5 reçoit SUCRE.parTic·m·lum S dans sa réserve (provision[0]) ; le total est apporté (monde.apporte[0], et la ligne
 * « apporté » du Lichen, etatJ2.apporte[0] : décision 104 i, lot R5). Rien sur
 * une cellule sans lumière ni hors du Lichen. Sans allocation.
 */
export function sucreDeLumiere(monde) {
  const O = monde.organismes, nO = O.length;
  for (let o = 2; o < nO; o++) {
    const org = O[o];
    if (org.n === 0 || !estLichen(org)) continue;
    const liste = org.liste, n = org.n, m = monde.m, lum = monde.lumiere, prov = monde.provision[0];
    let total = 0;
    for (let a = 0; a < n; a++) {
      const i = liste[a], mi = m[i], l = lum[i];
      if (mi < SUCRE.mMin || !(l > 0)) continue;
      const s = SUCRE.parTic * mi * l;
      prov[i] += s; total += s;
    }
    monde.apporte[0] += total;
    // la ligne « apporté » de son bilan (décision 104 i, lot R5)
    org.etatJ2.apporte[0] += total;
  }
}

/** La cellule (x, y) est-elle dans la zone du gué `gue` (RAYON_GUE) ? */
const dansGue = (x, y, gue) => (x > gue.x ? x - gue.x : gue.x - x) <= RAYON_GUE && (y > gue.y ? y - gue.y : gue.y - y) <= RAYON_GUE;

/**
 * La veine du gué que voit le Lichen r (décision 104 a ; voir l'en-tête) : l'arête e = 4·i + k du joueur de plus fort D
 * (D > 0) dont les deux cellules sont dans la zone du gué `gue` ({ x, y }) et révélées au Lichen, départagée par
 * l'indice ; rend e, −1 sans veine ; `sortie` (4 nombres) reçoit le segment de coupe x0, y0, x1, y1 : perpendiculaire à
 * l'arête en son milieu, ± DEMI_COUPE_GUE. Sans allocation.
 */
export function veineDuGue(monde, r, gue, sortie) {
  const J = monde.organismes[1];
  if (!J || J.n === 0) return -1;
  const L = monde.L, D = monde.D, proprio = monde.proprio, voisin = monde.voisin, revele = monde.organismes[r].revele;
  const liste = J.liste;
  let best = -1, bd = 0;
  for (let a = 0; a < J.n; a++) {
    const i = liste[a];
    if (revele[i] === 0) continue;
    const xi = i % L, yi = (i - xi) / L;
    if (!dansGue(xi, yi, gue)) continue;
    for (let k = 0; k < 4; k++) {
      const e = 4 * i + k, j = i + voisin[2 * k];
      if (proprio[j] !== 1 || revele[j] === 0 || !(D[e] > 0)) continue;
      const xj = j % L, yj = (j - xj) / L;
      if (!dansGue(xj, yj, gue)) continue;
      const d = D[e];
      if (d > bd || (d === bd && e < best)) { bd = d; best = e; }
    }
  }
  if (best < 0) return -1;
  const i = best >> 2, k = best & 3, j = i + voisin[2 * k];
  const xi = i % L, yi = (i - xi) / L, xj = j % L, yj = (j - xj) / L;
  const mx = (xi + xj) / 2, my = (yi + yj) / 2, dx = xj - xi, dy = yj - yi, nn = Math.sqrt(dx * dx + dy * dy);
  const nx = -dy / nn * DEMI_COUPE_GUE, ny = dx / nn * DEMI_COUPE_GUE;
  sortie[0] = mx - nx; sortie[1] = my - ny; sortie[2] = mx + nx; sortie[3] = my + ny;
  return best;
}

/**
 * L'arête que vise un segment de coupe du gué (x0, y0)–(x1, y1) de veineDuGue : celle dont le milieu est le milieu du
 * segment et qui lui est perpendiculaire ; rend e = 4·i + k (i la cellule d'où part la direction k, voisin[2k]), ou −1 si
 * le segment ne vise aucune arête de la maille. Sans allocation.
 */
export function areteDuSegment(monde, x0, y0, x1, y1) {
  const L = monde.L, voisin = monde.voisin, sx = x1 - x0, sy = y1 - y0;
  // la direction de l'arête : (dx, dy) = (sy, −sx) au signe près, chaque composante dans {−1, 0, 1}
  const dx = sy > 0.5 ? 1 : sy < -0.5 ? -1 : 0, dy = sx > 0.5 ? -1 : sx < -0.5 ? 1 : 0;
  if (dx === 0 && dy === 0) return -1;
  const xi = Math.round((x0 + x1) / 2 - dx / 2), yi = Math.round((y0 + y1) / 2 - dy / 2), xj = xi + dx, yj = yi + dy;
  if (xi < 0 || yi < 0 || xj < 0 || yj < 0 || xi >= L || xj >= L || yi >= monde.H || yj >= monde.H) return -1;
  const i = yi * L + xi, j = yj * L + xj;
  for (let k = 0; k < 4; k++) {
    if (i + voisin[2 * k] === j) return 4 * i + k;
    if (j + voisin[2 * k] === i) return 4 * j + k;
  }
  return -1;
}

/**
 * Le nombre de jetons que le Lichen org garde pour la garde du gué (décision 104 b) : 1 si org est le Lichen, que le
 * lieu pose un gué et qu'il n'est pas sous Pacte avec le joueur (décision 110 m4), 0 sinon (toute autre rivale, un lieu
 * sans gué, ou sous Pacte).
 */
export function reserveDuGue(monde, org) {
  const lieu = monde.etatJ2.lieu;
  // (décision 110 m4, lot R7 : sous Pacte, la garde du gué est éteinte, donc la réserve du jeton aussi ; forme d'avant :
  // la même condition sans « !sousPacte(monde, org.id) »)
  return estLichen(org) && lieu !== undefined && lieu.gue !== undefined && lieu.gue !== null && !sousPacte(monde, org.id) ? 1 : 0;
}
