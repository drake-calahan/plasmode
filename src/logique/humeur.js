// PLASMODE v2 — l'Humeur des rivales envers le joueur (cahier du jalon 2, § 3.10.2 ; lot 0a, tâche 3).
//
// Humeur d'une rivale r (organisme ≥ 2) envers le joueur (organisme 1) : entier de −10 à +10 (champ déclaré org.humeur,
// Int8), 0 à l'entrée du lieu. À chaque fin de pouls (tic ≡ 59 mod 60, étape 15) : −2 par épingle de Morsure du joueur
// active sur r ; −1 si plus de 20 cellules du joueur sont à ≤ 6 cellules (chanfrein 5-7, murs bloquants) du squelette de r
// (chevauchement). **Choix** de ce lot (au directeur) : le squelette de r est son masque des veines (monde.masqueVeine,
// état déclaré écrit par sa passe des structures). −3 par coupe étrangère du joueur acceptée sur r, au tic de la coupe
// (coupe.js). À chaque fin de ronde (tic ≡ 1 799 mod 1 800), un point vers 0, après les pertes du pouls. Épargner :
// max(H + 3 ; +3) (traiter.js). Chaque changement publie `humeur` { org, valeur, cause } ; un changement nul (borne
// atteinte) ne publie rien. À H ≤ −5, la rivale vise ton cœur (etatJ2.cibleCoeur ; la restriction des cibles est au lot R).
// Comme le contact, l'Humeur ne bouge à la fin de pouls qu'à l'acte ≥ 1 avec deux organismes au moins.

import { publier } from './monde.js';
import { etatFrontCommun } from './rivales/front-commun.js';

export const HUMEUR = Object.freeze({ min: -10, max: 10, morsure: -2, chevauchement: -1, coupe: -3, seuilChevauchement: 20, portee: 30, cibleCoeur: -5 });
const TYPE_MORSURE = 5, LOIN = 0x3fffffff;

/** Change l'Humeur de la rivale r de `delta` (cause : un nom de CAUSES_HUMEUR de trame-format.js). */
export function changerHumeur(monde, r, delta, cause) {
  const org = monde.organismes[r]; if (!org) return;
  const h = org.humeur[0];
  let v = h + delta; v = v < HUMEUR.min ? HUMEUR.min : v > HUMEUR.max ? HUMEUR.max : v;
  org.etatJ2.cibleCoeur = v <= HUMEUR.cibleCoeur;
  if (v === h) return;
  org.humeur[0] = v;
  publier(monde, 'humeur', { org: r, valeur: v, cause });
}

/** Nombre de cellules du joueur à ≤ 6 cellules du masque des veines de r (recherche bornée, murs bloquants). */
function chevauchement(monde, r) {
  const mv = monde.masqueVeine; if (mv === undefined) return 0;
  const T = monde.travail, org = monde.organismes[r], { voisin, pasX, pasY, mur, proprio } = monde;
  const de = T.dTerr, vus = T.vusTerr, seaux = T.seauxTerr, taille = T.tailleTerr, max = HUMEUR.portee;
  let nv = 0, attente = 0, compte = 0;
  for (let a = 0; a < org.n; a++) {
    const i = org.liste[a]; if (mv[i] !== 1 || de[i] === 0) continue;
    if (de[i] === LOIN) vus[nv++] = i;
    de[i] = 0; seaux[0][taille[0]++] = i; attente++;
  }
  for (let d = 0; attente > 0 && d <= max; d++) {
    const s = d & 7, seau = seaux[s], n = taille[s]; taille[s] = 0; attente -= n;
    for (let a = 0; a < n; a++) {
      const i = seau[a]; if (de[i] !== d) continue;
      for (let v = 0; v < 8; v++) {
        const j = i + voisin[v], nd = d + (v < 4 ? 5 : 7);
        if ((mur[j] | mur[i + pasX[v]] | mur[i + pasY[v]]) !== 0 || nd > max || nd >= de[j]) continue;
        if (de[j] === LOIN) vus[nv++] = j;
        de[j] = nd; const t = nd & 7; seaux[t][taille[t]++] = j; attente++;
      }
    }
  }
  for (let s = 0; s < 8; s++) taille[s] = 0;
  for (let a = 0; a < nv; a++) { const c = vus[a]; if (proprio[c] === 1) compte++; de[c] = LOIN; }
  return compte;
}

/** Étape 15, fin de pouls : Morsures, chevauchement, puis, en fin de ronde, le retour vers 0. */
export function humeurFinDePouls(monde) {
  const O = monde.organismes;
  if ((monde.etat.acte | 0) < 1 || O.length <= 2) return;
  const joueur = O[1], intentions = joueur.etat.intentions, finRonde = monde.tic % 1800 === 1799;
  for (let r = 2; r < O.length; r++) {
    if (O[r].n === 0) continue;
    let n = 0;
    for (let a = 0; a < intentions.length; a++) if (intentions[a].type === TYPE_MORSURE && intentions[a].cible === r) n++;
    if (n > 0) changerHumeur(monde, r, HUMEUR.morsure * n, 'morsure');
    if (joueur.n > HUMEUR.seuilChevauchement && chevauchement(monde, r) > HUMEUR.seuilChevauchement) changerHumeur(monde, r, HUMEUR.chevauchement, 'chevauchement');
    if (finRonde) { const h = O[r].humeur[0]; if (h !== 0) changerHumeur(monde, r, h > 0 ? -1 : 1, 'retour'); }
  }
  // le Front commun (J3-24, lot R5 ; rivales/front-commun.js), à l'acte II seulement ; l'Humeur n'y entre pas
  if ((monde.etat.acte | 0) >= 2) etatFrontCommun(monde);
}
