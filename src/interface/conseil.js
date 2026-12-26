// PLASMODE v2 — un conseil que tu peux suivre (lot T2b-4 ; décisions 199 d et 204 e du J3, cahier § 0.81 et 0.86) : sans Appel libre, « Pose un Appel » demandait un geste refusé. La
// phrase se relit quand elle s'écrit : au carnet et à la ligne du bas, à l'instant de ce qu'elle dit ; à la souris et dans une feuille, à chaque trame.
import { JE_LIBRES } from './lecteur-trame.js';
import { nombreEpingles } from './numeros.js';
import { conseilLibre } from './textes/ressenti.js';

export const conseilDe = (vue, texte) => (texte === null || vue.jetons[JE_LIBRES] > 0 ? texte : conseilLibre(texte, 0, nombreEpingles(vue)));
