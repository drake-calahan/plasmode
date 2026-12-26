// PLASMODE v2 — ce que sont les formes que l'écran nomme sans qu'elles aient de décision (lot T2b-4 ; décisions 193 c et 204 e du J3, cahier § 0.75 et 0.86) : la puce d'une Boucle, d'un
// Pont, d'une Charnière, d'une Fourche ou d'un Isthme se touchait, et rien ne s'ouvrait. Chaque phrase dit ce que la règle cherche (src/logique/structures : mailles.js, coupes.js,
// carrefours.js, tissus.js), et rien de plus : un Isthme n'est pas toujours le seul passage, sa phrase ne dit donc pas que ton corps s'y sépare.
import { insecable } from './typographie.js';
import { TYPES_STRUCTURE as T } from '../lecteur-trame.js';

const PHRASES = Object.freeze({
  [T.boucle]: 'Ton corps fait ici le tour : coupé d\'un côté, il tient encore par l\'autre.',
  [T.pont]: 'Un seul chemin entre deux parts de ton corps : coupé, il en détache un flocon au moins.',
  [T.charniere]: 'Des flocons ne sont reliés entre eux que par ici : coupé là, ton corps se sépare.',
  [T.fourche]: 'Trois bras de ton corps partent d\'ici.',
  [T.isthme]: 'Le passage étroit entre deux grandes parts de ton corps.',
});
/** Ce qu'est la forme de type `t` (champ 15) ; null pour une forme qui a sa feuille à elle, ou que l'écran ne nomme pas. */
export const phraseForme = t => (PHRASES[t] === undefined ? null : insecable(PHRASES[t]));
