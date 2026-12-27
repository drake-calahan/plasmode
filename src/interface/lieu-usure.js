// PLASMODE v2 — toucher « Usé contre un bras coupé d'Azur : − 7 S » mène à l'endroit (décision 251 c, 4 du J3 ; cahier, § 0.133 ; lot T2b-19). La ligne du gain sait quelle cellule à toi s'est usée le plus à ce
// pouls (gain.js, `cause.ou`) ; ici, ce qui l'use : la cellule d'une rivale qui la touche, sombre si c'est un bras coupé. Le contrôle y place la vue et ouvre sa feuille. Une lecture de la trame seule.
import { JOUEUR, SO_LIGNES, CONTACT_SANS_PERTE } from './lecteur-trame.js';
import { estReste } from './vue-ecran.js';
import { FAMILLES } from './textes/gain.js';

const VX = [1, 0, -1, 0, 1, -1, -1, 1], VY = [0, 1, 0, -1, 1, 1, -1, -1];

/** `cause` : celle de la ligne du gain (gain.js, modele.cause). Rend { org, x, y }, la cellule qui use ; `org` 0 et la place de la tienne, quand plus rien n'y use ; null, la ligne ne dit pas une usure. */
export function lieuUsure(vue, cause) {
  if (cause === null || cause.famille !== FAMILLES.combat || !(cause.ou >= 0)) return null;
  const W = vue.W, P = vue.proprio, K = vue.contact, x0 = cause.ou % W, y0 = (cause.ou - x0) / W;
  // tombée depuis, la plus proche qui s'use encore : c'est le même combat
  let i = -1, mieux = Infinity;
  for (let k = 0; k < vue.N; k++) { if (P[k] !== JOUEUR || K[k] === 0 || K[k] === CONTACT_SANS_PERTE) continue; const x = k % W, d = (x - x0) ** 2 + ((k - x) / W - y0) ** 2; if (d < mieux) { mieux = d; i = k; } }
  if (i < 0) return { org: 0, x: x0, y: y0 };
  const x = i % W, y = (i - x) / W; let autre = null;
  for (let k = 0; k < VX.length; k++) {
    const u = x + VX[k], v = y + VY[k], j = v * W + u; if (u < 0 || v < 0 || u >= W || v >= vue.H || P[j] <= JOUEUR || P[j] > SO_LIGNES) continue;
    if (estReste(vue, j) === cause.reste) return { org: P[j], x: u, y: v }; autre ??= { org: P[j], x: u, y: v };
  }
  return autre ?? { org: 0, x, y };
}
