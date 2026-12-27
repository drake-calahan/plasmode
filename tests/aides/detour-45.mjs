// La partie du huitième joueur neuf au Détour, graine 45, rejouée hors écran : ses ordres aux mêmes tics. Ses 629 relevés d'écran, un par seconde de 0:01 à la fin, se rejouent sans un écart de cellule
// sur la règle de claude/t2b-11 comme sur celle qu'il a jouée ; une règle qui change la partie la fait diverger après. Le tic d'un ordre est celui où le monde le reçoit.
import { creerLecteur } from '../../src/interface/lecteur-trame.js';
import { avancerPartie, creerPartie, mondeDe, prendreTrame, rendreTrame, soumettreJoueur } from '../../src/jeu/partie.js';
import { lireLieu } from './s1.mjs';

const appel = (x, y, typeAppel = 'etendue') => ({ type: 'appeler', x, y, typeAppel }), route = (...jalons) => ({ type: 'appeler', ordre: 'route', jalons }), relier = (x, y, x2, y2) => ({ type: 'appeler', ordre: 'relier', x, y, x2, y2 });
/** `[tic, commande]` : deux Routes au même flocon (0:33, 1:17), le Relier de ses deux bras (3:05), son détour autour du scalpel (4:03), la moitié recousue (9:10) et sa Poussée (9:13), le Relier à son cœur (9:25). */
export const ORDRES = [[1, appel(37, 36)], [41, appel(84, 37)], [331, route([35, 55], [57, 73])], [771, route([78, 56], [59, 76])], [1291, appel(93, 62)], [1491, { type: 'regler', parametre: 'cran', valeur: 2 }],
  [1851, relier(50, 66, 62, 69)], [1851, appel(94, 60, 'gisement')], [2001, appel(29, 61)], [2031, { type: 'remplacer', epingle: 8, x: 20, y: 60 }], [2431, relier(27, 59, 35, 39)], [3671, { type: 'rappeler', epingle: 10 }],
  [5501, appel(45, 64)], [5531, { type: 'pousser', epingle: 11 }], [5651, relier(47, 28, 57, 20)]];
/** Rejoue jusqu'au tic `fin` au plus : `lire(vue, monde)` à chaque trame ; la vue est reprise d'un tic à l'autre. */
export function rejouer(fin, lire) {
  const P = creerPartie(lireLieu('detour'), { graine: 45 }), L = creerLecteur(), m = mondeDe(P); let k = 0;
  while (m.tic < fin) {
    while (k < ORDRES.length && ORDRES[k][0] <= m.tic) soumettreJoueur(P, { ...ORDRES[k++][1] });
    avancerPartie(P, 1); const t = prendreTrame(P); if (t === null) return;
    lire(L.lire(t.buffer), m); rendreTrame(P, t.buffer); m.evenements.length = 0;
  }
}
