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
//   sur la veine du joueur la plus proche du gué (veineDuGue ; rivale.js, decider), avant tout autre candidat ; rien si
//   le Lichen n'a pas de jeton libre, et rien n'est publié.
//
// **Choix** du lot (portés au directeur, lot-r3.md) :
// - « la veine du joueur la plus proche du gué » : l'arête e = 4·i + k du joueur (organisme 1 ; ses deux cellules à lui,
//   révélées au Lichen : il ne lit que ce qu'il voit, J3-23 a) de D ≥ 0,5·Dmax (Dmax du joueur, le seuil d'entaille de
//   couperEtranger), de plus petite distance du chanfrein au gué (poussee.js, chanfrein ; la plus petite des deux
//   cellules de l'arête), départagée par l'indice de l'arête (la cellule i d'abord, puis la direction k) ;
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
import { chanfrein } from '../poussee.js';

/** La souche du Lichen, telle que le champ 23 la code (NOMS_SOUCHES, décision 49 du J2). */
export const SOUCHE_LICHEN = DONNEES_RIVALES.lichen.souche;

/** Le sucre de lumière (partie 2 § 2.3 ; § 17 du modèle) : S par tic et par unité de biomasse à lum = 1 ; biomasse minimale. */
export const SUCRE = Object.freeze({ parTic: 0.0015, mMin: 0.5 });

/** Le segment de coupe du gué : demi-longueur, en cellules (3 cellules de long). */
export const DEMI_COUPE_GUE = 1.5;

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
 * m ≥ 0,5 reçoit SUCRE.parTic·m·lum S dans sa réserve (provision[0]) ; le total est apporté (monde.apporte[0]). Rien sur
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
  }
}

/**
 * La veine du joueur la plus proche du gué `gue` ({ x, y }) que voit le Lichen r (voir l'en-tête) : rend l'arête
 * e = 4·i + k, −1 sans veine ; `sortie` (4 nombres) reçoit le segment de coupe x0, y0, x1, y1 : perpendiculaire à
 * l'arête en son milieu, ± DEMI_COUPE_GUE. Sans allocation.
 */
export function veineDuGue(monde, r, gue, sortie) {
  const J = monde.organismes[1];
  if (!J || J.n === 0) return -1;
  const L = monde.L, D = monde.D, proprio = monde.proprio, voisin = monde.voisin, revele = monde.organismes[r].revele;
  const seuil = 0.5 * J.P.Dmax, liste = J.liste, gx = gue.x, gy = gue.y;
  let best = -1, bd = Infinity;
  for (let a = 0; a < J.n; a++) {
    const i = liste[a];
    if (revele[i] === 0) continue;
    const xi = i % L, yi = (i - xi) / L, di = chanfrein(xi - gx, yi - gy);
    for (let k = 0; k < 4; k++) {
      const e = 4 * i + k, j = i + voisin[2 * k];
      if (proprio[j] !== 1 || revele[j] === 0 || D[e] < seuil) continue;
      const xj = j % L, yj = (j - xj) / L, dj = chanfrein(xj - gx, yj - gy), d = di < dj ? di : dj;
      if (d < bd || (d === bd && e < best)) { bd = d; best = e; }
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
