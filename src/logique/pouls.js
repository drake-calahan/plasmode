// PLASMODE v2 — le pouls : une onde excitable partie des cœurs. Chaque cœur bat à son tic `prochain` (cahier du jalon 1,
// § 7.3, tâche 2 : sa cellule s'allume, son rang augmente de 1, et il battra de nouveau `periodePouls` tics plus tard) ;
// à chaque tic, l'onde gagne les voisines (du même organisme) qui ne sont plus réfractaires. L'âge de l'onde dans une
// cellule (tics depuis son passage) module sa réserve (systole, diastole) ; le prélèvement d'un cœur suit l'onde de sa
// propre phase (transport.js). Le front de l'onde n'est pas gardé d'un tic à l'autre : c'est l'ensemble des cellules
// allumées au tic précédent, que l'on relit dans tFeu (champ déclaré). Un cœur mort ne renaît jamais (coeur.js).

import { ordre } from './monde.js';
import { modeJeu } from './appels.js';
import { PC, PC_TAILLE, periodeArythmie } from './evolution/alleles.js';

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
  // le jeu de paramètres de l'organisme ou d'une cellule (décision 45 : point d'appel parametresCellule ; appels.js,
  // modeJeu), et celui d'une cellule que l'onde gagne
  monde.travail.jeuPouls = new Float64Array(PC_TAILLE);
  monde.travail.jeuPoulsCellule = new Float64Array(PC_TAILLE);
}

/**
 * La période du battement du cœur h de `org` (rang H.rang : celle qui sépare son battement de rang H.rang du suivant),
 * selon le mode de lecture des paramètres (appels.js, modeJeu ; cahier du jalon 2, § 0.9, décision 45) : org.P (mode 0) ;
 * la période du jeu à la cellule du cœur (mode 2, onde d'expression) ; sous l'Arythmie (place arythmie du jeu à 1), la
 * période tirée T_c = periodeArythmie(o, h, rang, graine) (alleles.js, § 3.10.14).
 */
function periodeCoeur(monde, org, h, H, mode, jeu, perP) {
  if (mode === 0) return perP;
  if (mode === 2) monde.appels.parametresCellule(monde, org.id, H.cellule, jeu);
  return jeu[PC.arythmie] === 1 ? periodeArythmie(org.id, h, H.rang, monde.graine) : mode === 2 ? jeu[PC.periode] | 0 : perP;
}

/** Étape du tic : les cœurs de chaque organisme battent, puis l'onde avance de `vitesseOnde` couches. */
export function battre(monde) {
  const orgs = ordre(monde);
  for (let o = 0; o < orgs.length; o++) battreOrganisme(monde, orgs[o]);
}

function departCoeur(monde, org, h, H) { void monde; void org; void h; return H.cellule; }

function battreOrganisme(monde, org) {
  const n = org.n; if (n === 0) return;
  const P = org.P, per = P.periodePouls | 0, refract = P.refractaire, tick = monde.tic, id = org.id;
  const liste = org.liste, tFeu = monde.tFeu, proprio = monde.proprio, voisin = monde.voisin, mur = monde.mur, pasX = monde.pasX, pasY = monde.pasY;
  let fA = monde.travail.frontA, fB = monde.travail.frontB, nA = 0;
  // front : les cellules allumées au tic précédent, sauf un cœur qui venait de battre (ses voisines l'ont relayé) : au
  // plus quatre cœurs (coeurs[] ; -1 : pas de cœur, ou il n'a pas battu au tic précédent)
  const coeurs = org.etat.coeurs, nH = coeurs.length < 4 ? coeurs.length : 4, avant = tick - 1;
  const depart = monde.appels === null ? departCoeur : monde.appels.departOnde;
  // (décision 45 : la période de chaque cœur et le réfractaire de chaque cellule suivent le jeu exprimé, appels.js)
  const jeu = monde.travail.jeuPouls, jc = monde.travail.jeuPoulsCellule, mode = monde.travail.jeuPouls === undefined ? 0 : modeJeu(monde, org, jeu);
  let x0 = -1, x1 = -1, x2 = -1, x3 = -1;
  for (let h = 0; h < nH; h++) {
    const H = coeurs[h], x = H.prochain - periodeCoeur(monde, org, h, H, mode, jeu, per) === avant ? H.cellule : -1;
    x0 = h === 0 ? x : x0; x1 = h === 1 ? x : x1; x2 = h === 2 ? x : x2; x3 = h === 3 ? x : x3;
  }
  for (let a = 0; a < n; a++) { const i = liste[a]; if (tFeu[i] === avant && i !== x0 && i !== x1 && i !== x2 && i !== x3) fA[nA++] = i; }
  // chaque cœur bat à son tic `prochain` (un tic qui passe son prochain battement, celui d'un monde dont on a avancé
  // l'horloge à la main, le fait battre aussitôt) : sa cellule s'allume, son rang augmente de 1, son prochain battement
  // est dans `per` tics. Tout ce que fait le battement est lu et écrit à chaque tic, hors des branches (la cellule 0, un
  // mur, reçoit sa propre valeur quand rien ne s'allume) : une version optimisée avant le premier battement ne garde ainsi
  // aucun accès sans retour de type, que désoptimiserait le battement suivant (consigne 10 c)
  for (let h = 0; h < nH; h++) {
    // (point d'appel departOnde du J2 : la cellule d'où part l'onde ; neutre, celle du cœur : appels.js)
    const H = coeurs[h], c = depart(monde, org, h, H), bat = (tick >= H.prochain) & (proprio[c] === id), ci = bat === 1 ? c : 0;
    tFeu[ci] = bat === 1 ? tick : tFeu[ci]; fA[nA] = ci; nA += bat;
    H.rang += bat; H.prochain = bat === 1 ? tick + periodeCoeur(monde, org, h, H, mode, jeu, per) : H.prochain;
  }
  const couches = P.vitesseOnde;
  for (let s = 0; s < couches; s++) {
    let nB = 0;
    for (let a = 0; a < nA; a++) {
      const i = fA[a];
      for (let d = 0; d < 8; d++) {
        // (pas par une diagonale fermée par un mur ou par une cellule d'un autre organisme : monde.js, ouverte)
        const j = i + voisin[d], pa = proprio[i + pasX[d]], pb = proprio[i + pasY[d]];
        const ouvert = ((mur[i + pasX[d]] | mur[i + pasY[d]]) === 0) & ((pa === 0) | (pa === id)) & ((pb === 0) | (pb === id));
        // (onde d'expression en cours : le réfractaire du jeu de la cellule j, la moitié de sa période, 20 tics sous
        // l'Arythmie ; alleles.js, appliquerJeu)
        let rj = refract;
        if (mode === 2 && proprio[j] === id) { monde.appels.parametresCellule(monde, id, j, jc); rj = jc[PC.arythmie] === 1 ? 20 : jc[PC.periode] / 2; }
        if (proprio[j] === id && ouvert === 1 && tick - tFeu[j] >= rj) { tFeu[j] = tick; fB[nB++] = j; }
      }
    }
    const t = fA; fA = fB; fB = t; nA = nB;
  }
}
