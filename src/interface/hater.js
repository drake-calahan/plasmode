// PLASMODE v2 : ce que [Hâter] offre à l'écran (décision 266 a et d, lot T2b-22). Une seule lecture pour le bouton (hud.js) et pour la commande qu'il envoie (controle.js) : le prix et les tics sont ceux de la
// règle (trame-format.js, jugerHate), le compte est celui du tic où la commande sera jouée. Pur ; `o`, l'objet écrit, est gardé par l'appelant : rien ne s'alloue par image.
import { CI_PREMIERE, CO_LARGEUR, CO_LIGNES, CO_TRESOR, CO_X, EJ_LARGEUR, JE_LARGEUR, JE_PREMIER, JE_X, JJ_ETAT, JJ_FIN, JJ_LIGNES, JJ_PREMIERE, MC_LARGEUR, PL_SOL_EN_PLAIE, PROPRIO_LIBRE, jugerHate } from './lecteur-trame.js';
import { rangPlaie } from './plaies.js';

const IMMOBILISE = 2, VERROUILLE = 3, JUGE = { s: 0, ote: 0, entier: false };   // (champ 35, JJ_ETAT)
/** Combien de tics un second appui ne prend rien : le bouton montre déjà l'Appel d'après, et son prix à lui. */
export const GARDE_HATE = 5;

/** Ce que l'écran écrit d'un compte à rebours qui finit au tic `fin` : `avant`, ses secondes ; `s`, le prix (0 : le Trésor n'a pas 1 S) ; `apres`, ce qu'il en restera ; `entier`, tout est ôté. Rend `o`,
 * ou null : la donnée du lieu manque, ou il finit de lui-même au tic suivant. */
export function offreDuCompte(vue, fin, o) {
  const taux = vue.tauxHate === undefined ? 0 : vue.tauxHate[0], reste = fin - vue.tic - 1;   // la commande se joue au tic suivant
  if (taux <= 0 || reste <= 0) return null;
  let h = 0; while (h < CO_LIGNES && vue.coeurs[h * CO_LARGEUR + CO_X] < 0) h++;   // le premier cœur vivant : celui qui paie (hater.js, coeurPayeur), et dont le Trésor s'écrit
  jugerHate(JUGE, taux, h < CO_LIGNES ? vue.coeurs[h * CO_LARGEUR + CO_TRESOR] : 0, reste);
  o.fin = fin; o.s = JUGE.s; o.entier = JUGE.entier; o.avant = Math.ceil((reste + 1) / 10) | 0; o.apres = JUGE.entier ? 0 : JUGE.s === 0 ? o.avant : Math.ceil((reste - JUGE.ote) / 10) | 0;
  return o;
}
/** L'Appel que le bouton hâte : de ceux qui reviennent (la Lame, une Poussée, [Lever], une épingle qui se pose), le plus proche. Écrit `jeton`, son rang, `pose`, s'il se pose, et l'offre ; null sans lui. */
export function offreHate(vue, o) {
  const T = vue.epinglesJetons; if (T === undefined || vue.tauxHate === undefined || vue.tauxHate[0] <= 0) return null;
  let r = -1, fin = 0;
  for (let j = 0; j < JJ_LIGNES; j++) {
    const b = (JJ_PREMIERE + j) * EJ_LARGEUR, e = T[b + JJ_ETAT], f = T[b + JJ_FIN];
    if ((e === IMMOBILISE || e === VERROUILLE) && f > vue.tic + 1 && (r < 0 || f < fin)) { r = j; fin = f; }
  }
  if (r < 0 || offreDuCompte(vue, fin, o) === null) return null;
  o.jeton = r; o.pose = T[(JJ_PREMIERE + r) * EJ_LARGEUR + JJ_ETAT] === VERROUILLE && vue.jetons[JE_PREMIER + r * JE_LARGEUR + JE_X] >= 0;
  return o;
}
/**
 * La plaie que [Hâter] ferme à la case (x, y) : du sol haché que tu vois (plaies.js), d'une plaie qu'une de tes cellules touche. Écrit `c`, la case que la commande nomme (champ 63, plaiesTouchees : la fiche peut être
 * ouverte sur une autre, trop loin de toi), et l'offre ; null sans elle.
 */
export function offrePlaie(vue, x, y, o) {
  if (vue.tauxHate === undefined || vue.tauxHate[0] <= 0 || !(x >= 0 && y >= 0 && x < vue.W && y < vue.H)) return null;
  const i = y * vue.W + x; if ((vue.porteeLame[i] & PL_SOL_EN_PLAIE) === 0 || vue.proprio[i] !== PROPRIO_LIBRE || vue.revele[i] !== 1) return null;
  const r = rangPlaie(vue, x, y), c = r < 0 ? -1 : vue.plaiesTouchees[r]; if (c < 0 || offreDuCompte(vue, vue.mercisCicatrices[(CI_PREMIERE + r) * MC_LARGEUR + 3], o) === null) return null;
  o.c = c; return o;
}
