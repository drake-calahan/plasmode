// PLASMODE v2 — la pioche passable dans les boucles des outils (J3-43, lot E3b ; décision 140 c).
//
// Une pioche de l'acte II (état 3, passable) s'ouvre au milieu d'un lieu, à la fin du pouls où le compte des marques
// atteint 6, ou à sa fin ; la logique est alors en pause (avancerPartie rend 0). Les automates de l'acte II la prennent
// comme une pioche ouverte : la carte 0 (le Choix de La lampe, cahier du J2 § 4.5). Les boucles des outils qui ne lisent
// pas la pioche par une politique d'écran (arene.mjs jouer, arene-acte2.mjs, verif-dedale.mjs) appellent
// prendrePiochePassable après l'automate de chaque tic. La première pioche (état 1, La lampe) n'est pas touchée : son
// choix reste aux outils du J2, qui le font déjà.
import { mondeDe, choisirCarte } from '../../src/jeu/partie.js';
import { PI_PASSABLE } from '../../src/logique/trame-format.js';

/** Une pioche passable ouverte : la carte 0 (choisirCarte, inscrite au journal). Rend true si elle a été prise. */
export function prendrePiochePassable(P) {
  const J = mondeDe(P).etatJ2;
  if (J === undefined || J.pioche.etat !== PI_PASSABLE) return false;
  return choisirCarte(P, { carte: 0 });
}
