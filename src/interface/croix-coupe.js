// PLASMODE v2 — la croix d'un corps coupé dit vrai (lot T2b-15, décisions 237 b et 238 d du cahier du J3, § 0.119 et 0.120). Elle dit « plus relié à ton cœur » : elle vaut tant que la part qu'elle a
// séparée est là, détachée, et s'en va au tic même où il n'en reste rien, morte ou recousue. Forme d'avant : dix-huit secondes, quoi qu'il arrive, et un quart de ce temps rien n'était plus détaché
// derrière elle (tools/sondes/croix-237.mjs). Une part se suit d'un tic à l'autre par les cellules qu'elle garde : une autre, détachée ailleurs, ne retient pas sa croix. Une part qui vit d'un second
// cœur est toujours détachée du tien. Des lectures de la trame seule ; le mot de la croix est dans signes.js, son dessin dans ressenti.js.
import { CE_LARGEUR, CE_M } from './lecteur-trame.js';
import { partsDe } from './route.js';

/** Ôte de `ruptures` les croix qui disent une coupe (`coupe`) et n'ont plus de part détachée ; des autres, garde la part (`part`, ses cellules) et sa matière (`masse`, 228 a). */
export function suivreCroix(vue, ruptures) {
  for (let k = ruptures.length - 1; k >= 0; k--) {
    const o = ruptures[k]; if (o.coupe !== true) continue;
    o.part = partsDe(vue, o.part ?? autour(vue, o.x, o.y)); o.masse = 0;
    for (let j = 0; j < o.part.length; j++) o.masse += vue.cellules[CE_LARGEUR * o.part[j] + CE_M];
    if (o.part.length === 0) ruptures.splice(k, 1);
  }
}
// à sa naissance : la cellule de la croix et ses huit voisines
function autour({ W, H }, x, y) {
  const L = []; for (let v = Math.max(0, y - 1); v <= Math.min(H - 1, y + 1); v++) for (let u = Math.max(0, x - 1); u <= Math.min(W - 1, x + 1); u++) L.push(v * W + u);
  return L;
}
