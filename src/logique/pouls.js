// PLASMODE v2 — le pouls : une onde excitable partie du cœur. À chaque battement (toutes les `periodePouls` tics),
// le cœur s'allume ; à chaque tic, l'onde gagne les voisines (du même organisme) qui ne sont plus réfractaires.
// L'âge de l'onde dans une cellule (tics depuis son passage) module sa réserve (systole, diastole) et le prélèvement
// du cœur. Le front de l'onde n'est pas gardé d'un tic à l'autre : c'est l'ensemble des cellules allumées au tic
// précédent, que l'on relit dans tFeu (champ déclaré).

import { ordre } from './monde.js';
import { replacerCoeur } from './coeur.js';

/** Forme de l'onde à l'âge `age` (0 ≤ age < per) : un sinus parabolique dans [−1, 1], positif puis négatif. */
export function onde(age, per) {
  const x = age / per;
  return x < 0.5 ? 16 * x * (0.5 - x) : -16 * (x - 0.5) * (1 - x);
}

/** Valeur de l'onde dans une cellule allumée au tic tFeu (elle dure deux périodes, puis vaut 0). */
export function ondeCellule(tick, tFeu, per) {
  const age = tick - tFeu;
  return age < per ? onde(age, per) : age < 2 * per ? onde(age - per, per) : 0;
}

/** Déclare les tableaux de travail du pouls. */
export function installerPouls(monde) {
  monde.travail.frontA = new Int32Array(monde.N);
  monde.travail.frontB = new Int32Array(monde.N);
}

/** Étape du tic : le cœur de chaque organisme bat, puis l'onde avance de `vitesseOnde` couches. */
export function battre(monde) {
  const orgs = ordre(monde);
  for (let o = 0; o < orgs.length; o++) battreOrganisme(monde, orgs[o]);
}

function battreOrganisme(monde, org) {
  const n = org.n; if (n === 0) return;
  const P = org.P, per = P.periodePouls | 0, refract = P.refractaire, tick = monde.tic, id = org.id;
  const liste = org.liste, tFeu = monde.tFeu, proprio = monde.proprio, voisin = monde.voisin, mur = monde.mur, pasX = monde.pasX, pasY = monde.pasY;
  let fA = monde.travail.frontA, fB = monde.travail.frontB, nA = 0;
  // front : les cellules allumées au tic précédent (sauf le cœur s'il venait de battre : ses voisines l'ont relayé)
  const coeur = org.etat.coeur, avant = tick - 1, coeurAvant = avant % per === 0 ? coeur : -1;
  for (let a = 0; a < n; a++) { const i = liste[a]; if (tFeu[i] === avant && i !== coeurAvant) fA[nA++] = i; }
  // le cœur bat (un tic sur `per`), replacé s'il est mort (replacerCoeur, sans branche) ; tout ce que fait le battement
  // est lu et écrit à chaque tic, hors des branches (la cellule 0, un mur, reçoit sa propre valeur quand rien ne
  // s'allume) : une version optimisée avant le premier battement, ou avant la première mort du cœur, ne garde ainsi
  // aucun accès sans retour de type, que désoptimiserait le battement suivant (consigne 10 c)
  let c = -1;
  if (tick % per === 0) c = replacerCoeur(monde, org);
  const allume = c >= 0, ci = allume ? c : 0;
  tFeu[ci] = allume ? tick : tFeu[ci]; fA[nA] = ci; nA += allume ? 1 : 0;
  const couches = P.vitesseOnde;
  for (let s = 0; s < couches; s++) {
    let nB = 0;
    for (let a = 0; a < nA; a++) {
      const i = fA[a];
      for (let d = 0; d < 8; d++) {
        // (pas par une diagonale fermée par un mur ou par une cellule d'un autre organisme : monde.js, ouverte)
        const j = i + voisin[d], pa = proprio[i + pasX[d]], pb = proprio[i + pasY[d]];
        const ouvert = ((mur[i + pasX[d]] | mur[i + pasY[d]]) === 0) & ((pa === 0) | (pa === id)) & ((pb === 0) | (pb === id));
        if (proprio[j] === id && ouvert === 1 && tick - tFeu[j] >= refract) { tFeu[j] = tick; fB[nB++] = j; }
      }
    }
    const t = fA; fA = fB; fB = t; nA = nB;
  }
}
