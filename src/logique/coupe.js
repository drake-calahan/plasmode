// PLASMODE v2 — la coupe : détruit les cellules d'un organisme à moins de `rayon` du segment (x0, y0)–(x1, y1).
// Leur matière reste au sol, comme détritus (corps.js : mourirAuSol) ; la plaie ne laisse pas de mucus (une pointe
// peut y repousser tout de suite). La commande `couper` (validation, événement) se construit par-dessus.

import { mourirAuSol } from './corps.js';

/**
 * Coupe le corps de `org` le long du segment. `mucus` : le mucus laissé par la plaie (aucun par défaut).
 * @returns le nombre de cellules détruites.
 */
export function couperSegment(monde, org, x0, y0, x1, y1, rayon = org.P.rayonCoupe, mucus = 0) {
  const L = monde.L, liste = org.liste, dx = x1 - x0, dy = y1 - y0, L2 = dx * dx + dy * dy, r2 = rayon * rayon;
  let tues = 0;
  // à rebours : une cellule retirée est remplacée à sa place par la dernière de la liste, déjà vue
  for (let a = org.n - 1; a >= 0; a--) {
    const i = liste[a], x = i % L, y = (i / L) | 0;
    let t = L2 > 0 ? ((x - x0) * dx + (y - y0) * dy) / L2 : 0; t = t < 0 ? 0 : t > 1 ? 1 : t;
    const ex = x - x0 - t * dx, ey = y - y0 - t * dy;
    if (ex * ex + ey * ey > r2) continue;
    mourirAuSol(monde, org, i, mucus); tues++;
  }
  return tues;
}
