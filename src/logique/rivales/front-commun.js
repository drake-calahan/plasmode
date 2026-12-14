// PLASMODE v2 — le Front commun (cahier du jalon 3, partie 2 § 2.6 ; J3-24, lot R5).
//
// n : le nombre de souches vivantes du lieu, joueur compris (les organismes qui ont au moins une cellule) ; part : les
// cellules vivantes du joueur sur celles de tous. Seuil d'entrée : 1/n + 0,20 (70 %, 53,33 % et 45 % à 2, 3 et 4
// souches), baissé de 0,10 tant qu'une rivale porte un Pacte rompu (etatJ2.pacteRompu.fin > tic ; R7 le pose à
// tic + 9 000, soit 5 rondes). Entrée à part ≥ seuil ; sortie sous seuil − 0,05. L'état, monde.etatJ2.frontCommun
// {actif (0 ou 1), part, seuil}, se calcule à la fin de chaque pouls (humeurFinDePouls, étape 15 ; Choix de la partie 2),
// à l'acte II seulement (Choix du lot R5 : à l'acte I et au J2, il reste à sa valeur neutre {0, 0, 0}, et les empreintes
// des journaux ne bougent pas). L'entrée et la sortie publient `frontCommun {actif, part, seuil}` (code 48), une fois
// chacune.
// Effet (rivale.js, calculerCandidats) : à chaque décision, tant qu'il est actif, U de tout candidat qui vise le joueur
// (Morsure, coupe étrangère) est doublé ; U de tout candidat qui vise une autre rivale est multiplié par 0,25. L'Humeur
// n'y entre pas.
// Choix du lot R5 (au directeur) : plusieurs Pactes rompus en même temps ne cumulent pas leur baisse (0,10 au plus) ; le
// seuil de sortie suit le seuil du moment (un Pacte rompu qui expire pendant le Front commun remonte aussi la sortie).

import { publier } from '../monde.js';

export const FRONT_COMMUN = Object.freeze({ ecart: 0.20, hysteresis: 0.05, baissePacteRompu: 0.10, dureePacteRompu: 9000 });
/** Les facteurs de U d'un candidat qui vise le joueur, une autre rivale (§ 2.6). */
export const FACTEURS_FRONT = Object.freeze({ joueur: 2, rivale: 0.25 });

/** Une rivale du monde porte-t-elle un Pacte rompu en cours (fin > tic) ? */
function pacteRompuEnCours(monde) {
  const O = monde.organismes;
  for (let o = 2; o < O.length; o++) {
    const p = O[o].etatJ2.pacteRompu;
    if (p !== undefined && p !== null && p.fin > monde.tic) return true;
  }
  return false;
}

/** Le seuil d'entrée à n souches vivantes : 1/n + 0,20, moins 0,10 sous un Pacte rompu. */
export function seuilFrontCommun(monde, n) {
  return 1 / n + FRONT_COMMUN.ecart - (pacteRompuEnCours(monde) ? FRONT_COMMUN.baissePacteRompu : 0);
}

/**
 * Calcule l'état du Front commun (monde.etatJ2.frontCommun) et publie son entrée ou sa sortie ; rend actif (0 ou 1).
 * Sans allocation hors de la publication.
 */
export function etatFrontCommun(monde) {
  const O = monde.organismes, FC = monde.etatJ2.frontCommun;
  let n = 0, tous = 0;
  for (let o = 1; o < O.length; o++) { const c = O[o].n; if (c > 0) { n++; tous += c; } }
  const joueur = O[1], part = joueur && tous > 0 ? joueur.n / tous : 0;
  const seuil = seuilFrontCommun(monde, n > 0 ? n : 1);
  FC.part = part; FC.seuil = seuil;
  const avant = FC.actif;
  if (avant === 0 && part >= seuil) FC.actif = 1;
  else if (avant === 1 && part < seuil - FRONT_COMMUN.hysteresis) FC.actif = 0;
  if (FC.actif !== avant) publier(monde, 'frontCommun', { actif: FC.actif, part, seuil });
  return FC.actif;
}

/** Le facteur de U d'un candidat de genre morsure ou coupe étrangère qui vise `cible`, sous le Front commun. */
export function facteurFront(monde, cible) {
  return monde.organismes[cible].joueur ? FACTEURS_FRONT.joueur : FACTEURS_FRONT.rivale;
}
