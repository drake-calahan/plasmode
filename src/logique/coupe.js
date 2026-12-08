// PLASMODE v2 — la coupe : détruit les cellules d'un organisme à moins de `rayon` du segment (x0, y0)–(x1, y1).
// Une cellule coupée met tout au sol, comme détritus (corps.js : mourirAuSol ; richesse au moins richesseDetritus), et
// laisse du mucus 1, comme toute cellule morte (cahier du jalon 1, § 7.4, tâche 6 : une pointe n'y repousse que si
// quelque chose l'y attire). Jamais un cœur (cahier du jalon 1, § 7.3, tâche 2) : t*, la plus petite projection sur
// le segment d'une cellule de cœur à portée (projectionCoeur), arrête la coupe en deçà. La commande `couper` (validation,
// événement, refus partiel) se construit par-dessus.

import { mourirAuSol } from './corps.js';

/**
 * Projection sur le segment (x0, y0)–(x1, y1) de la cellule i (L : largeur de la maille), bornée à [0, 1], et carré de sa
 * distance au segment : écrits dans `sortie` [t, d²].
 */
function projeter(i, L, x0, y0, dx, dy, L2, sortie) {
  const x = i % L, y = (i / L) | 0;
  let t = L2 > 0 ? ((x - x0) * dx + (y - y0) * dy) / L2 : 0; t = t < 0 ? 0 : t > 1 ? 1 : t;
  const ex = x - x0 - t * dx, ey = y - y0 - t * dy;
  sortie[0] = t; sortie[1] = ex * ex + ey * ey;
}
const PROJECTION = new Float64Array(2);

/**
 * t* de la coupe de `org` le long du segment : la plus petite projection sur le segment (bornée à [0, 1]) d'une cellule de
 * cœur (org.etat.coeurs) à portée de la coupe (à `rayon` au plus du segment) ; Infinity s'il n'y en a pas (la règle dit
 * « t* = 1 » : rien n'arrête la coupe).
 */
export function projectionCoeur(monde, org, x0, y0, x1, y1, rayon = org.P.rayonCoupe) {
  const L = monde.L, coeurs = org.etat.coeurs, dx = x1 - x0, dy = y1 - y0, L2 = dx * dx + dy * dy, r2 = rayon * rayon;
  let tStar = Infinity;
  for (let h = 0; h < coeurs.length; h++) {
    const i = coeurs[h].cellule;
    if (i < 0 || monde.proprio[i] !== org.id) continue;
    projeter(i, L, x0, y0, dx, dy, L2, PROJECTION);
    if (PROJECTION[1] <= r2 && PROJECTION[0] < tStar) tStar = PROJECTION[0];
  }
  return tStar;
}

/**
 * Coupe le corps de `org` le long du segment. `mucus` : le mucus laissé par la plaie (1 par défaut). `tMax` : seules
 * les cellules dont la projection sur le segment est avant tMax sont coupées (t*, projectionCoeur : la coupe s'arrête en
 * deçà d'un cœur, qu'elle ne coupe jamais ; Infinity par défaut : tout le segment).
 * @returns le nombre de cellules détruites.
 */
export function couperSegment(monde, org, x0, y0, x1, y1, rayon = org.P.rayonCoupe, mucus = 1, tMax = Infinity) {
  const L = monde.L, liste = org.liste, dx = x1 - x0, dy = y1 - y0, L2 = dx * dx + dy * dy, r2 = rayon * rayon;
  let tues = 0;
  // à rebours : une cellule retirée est remplacée à sa place par la dernière de la liste, déjà vue
  for (let a = org.n - 1; a >= 0; a--) {
    const i = liste[a];
    projeter(i, L, x0, y0, dx, dy, L2, PROJECTION);
    if (PROJECTION[1] > r2 || !(PROJECTION[0] < tMax)) continue;
    mourirAuSol(monde, org, i, mucus); tues++;
  }
  // le tic de la dernière coupe qui a ôté des cellules : une séparation qu'elle cause garde la règle écrite (coeur.js,
  // composerCorps : le cœur reste dans son morceau, même petit)
  if (tues > 0) org.etat.ticCoupe = monde.tic;
  return tues;
}

/**
 * `{ type : 'couper', org, x0, y0, x1, y1, cible }`, cible ≠ org : la coupe étrangère sur l'organisme cible (cahier du
 * jalon 2, § 3.10.3 ; règle à la tâche 4 du lot 0a), appelée par commandes.js, notion coupe ouverte et organisme valide.
 * Souche de la tâche 1 : neutre, rien.
 */
export function couperEtranger(monde, commande) { void monde; void commande; }
