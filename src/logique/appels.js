// PLASMODE v2 — points d'appel des règles du J2 (cahier du jalon 2, § 3.11). Chaque fichier du J1 que touchent plusieurs
// règles neuves lit une fonction de monde.appels, posée une fois par installerRegles, avant la chauffe, puis gelée
// (Object.freeze) : jamais réassignée pendant la partie. Les valeurs ci-dessous sont les valeurs neutres : avec elles, le
// tic est celui du J1, au bit près (l'empreinte du journal j1-01-g1 est inchangée). Un lot qui installe sa règle passe
// sa fonction à installerRegles (option `appels`), jamais en écrivant dans monde.appels.
//
// Les points appelés pour chaque cellule (pointsPointe, naissancePermise, arbitrageNaissance, facteurEntretien,
// facteurAbsorption, tauxPerte) ne
// coûtent rien tant qu'ils sont neutres : l'étape compare une fois la fonction posée à sa valeur neutre, et ne l'appelle
// que si elle diffère (estNeutre). Les autres (une fois par organisme ou par tic) sont toujours appelés.

import { deposerDetritus } from './sol.js';
import { estSauvage } from './evolution/genome.js';
import { sansGreffe } from './evolution/greffes.js';

/** (monde, diag, rhs) : ajoute γ_i au système de S (contact.js) ; diag et rhs dans l'ordre de org.liste, contexte dans monde.travail.systeme. */
function demandeContact(monde, diag, rhs) { void monde; void diag; void rhs; }
/** (monde, rhs) : q/dt au stock de la cellule du cœur (poussee.js) ; même contexte que demandeContact. */
function versementPoussee(monde, rhs) { void monde; void rhs; }
/** (monde, o, i) → la cellule i peut-elle naître pour l'organisme o (cicatrice, règle d'Azur) ? */
function naissancePermise(monde, o, i) { void monde; void o; void i; return true; }
/** (monde, i, o1, o2) → l'organisme qui gagne la cellule i (0 : aucun) ; o1 : le gagnant de la règle du J1. */
function arbitrageNaissance(monde, i, o1, o2) { void monde; void i; void o2; return o1; }
/** (monde, i) → facteur du dépérissement du tissu de la cellule i (attrition du territoire, lampe). */
function facteurEntretien(monde, i) { void monde; void i; return 1; }
/** (monde, i) → facteur de l'absorption de la cellule i (la lampe du laborantin, décision 88 a). */
function facteurAbsorption(monde, i) { void monde; void i; return 1; }
/**
 * (monde, k, i, taux) → la perte par seconde du nutriment k dans la cellule i (le périssable, J3-01 ; tissu.js,
 * perteCellule) ; taux : celle de l'organisme (org.P.perte[k]). La Citerne (partie 3) et l'antibiotique (partie 4) la
 * changent cellule par cellule (PERISSABLE). Neutre : taux.
 */
function tauxPerte(monde, k, i, taux) { void monde; void k; void i; return taux; }
/** (monde, o, i, cible) → points ajoutés à la note de la voisine i ; cible −1 : le facteur de gd (Poussée). */
function pointsPointe(monde, o, i, cible) { void monde; void o; void i; return cible === -1 ? 1 : 0; }
/** (monde, o, i, sortie) : les paramètres exprimés de la cellule i (lot E ; disposition de la sortie à fixer par E). */
function parametresCellule(monde, o, i, sortie) { void monde; void o; void i; void sortie; }
/** (monde, i, k, quantite, nature) : ce que laisse au sol une cellule morte ; neutre : le sol ordinaire (détritus). */
function solDe(monde, i, k, quantite, nature) { void nature; deposerDetritus(monde, i, k, quantite); }
/** (monde) : la fonte des branches rendues (rendre.js). */
function fonteRendre(monde) { void monde; }
/** (monde, org, h, H) → la cellule d'où part l'onde du cœur h (H = org.etat.coeurs[h]) ; neutre : la cellule du cœur. */
function departOnde(monde, org, h, H) { void monde; void org; void h; return H.cellule; }
/** (monde, sortie : Float64Array(2)) : Dmax et Qh lus par l'étape des veines, préremplis des valeurs de l'organisme. */
function bornesVeines(monde, sortie) { void monde; void sortie; }
/**
 * (monde, o, facteur : Float64Array(4·N)) : le facteur de τDown de chaque arête 4·i + k de l'organisme o, que l'étape des
 * veines met à 1 sur les arêtes de o avant l'appel ; une arête de facteur f descend en τDown × f (repli « moyeu », § 2.4 ;
 * décision 58 du § 0.10). Neutre : rien n'est écrit, et l'étape ne prépare ni n'appelle rien.
 */
function masqueDescente(monde, o, facteur) { void monde; void o; void facteur; }

/** Les valeurs neutres, gelées. bordFige est une option du solveur de transport (masque de région), null : aucune. */
export const APPELS_NEUTRES = Object.freeze({
  demandeContact, versementPoussee, bordFige: null, naissancePermise, arbitrageNaissance, facteurEntretien, facteurAbsorption, tauxPerte, pointsPointe,
  parametresCellule, solDe, fonteRendre, departOnde, bornesVeines, masqueDescente,
});

/** Le point `nom` de monde.appels est-il à sa valeur neutre ? */
export function estNeutre(monde, nom) { return monde.appels[nom] === APPELS_NEUTRES[nom]; }

/** Pose monde.appels : les valeurs neutres, sauf celles de `remplacements` (noms connus seulement), puis gèle l'objet. */
export function installerAppels(monde, remplacements = {}) {
  for (const nom of Object.keys(remplacements)) if (!Object.hasOwn(APPELS_NEUTRES, nom)) throw new RangeError(`installerRegles : point d'appel inconnu « ${nom} »`);
  monde.appels = Object.freeze({ ...APPELS_NEUTRES, ...remplacements });
  return monde.appels;
}

/**
 * Comment les règles lisent les paramètres exprimés de `org` à ce tic (cahier du jalon 2, § 0.9, décision 45 : le point
 * parametresCellule lu par les règles) :
 * - 0 : org.P fait foi (point neutre, ou génome sauvage sans greffe ni expression : le tic du J1, au bit près) ;
 * - 1 : un seul jeu pour tout le corps (onde finie, ou génome porté exprimé avant le tic 0), écrit dans `sortie`
 *   (Float64Array(PC_TAILLE)) : org.P en porte déjà la part que lisent les règles du J1 (alleles.js, appliquerJeu), les
 *   règles y lisent les places sans paramètre au J1 (Arythmie, coût d'exploration, Charognard) ;
 * - 2 : une onde d'expression en cours (deux jeux) : la règle appelle monde.appels.parametresCellule pour chaque cellule
 *   et lit le jeu de son côté de l'onde.
 * Sans allocation.
 */
export function modeJeu(monde, org, sortie) {
  if (monde.appels === null || monde.appels.parametresCellule === APPELS_NEUTRES.parametresCellule) return 0;
  const J = org.etatJ2; if (J === undefined) return 0;
  const L = J.parametresExprimes;
  if (L.length === 2 && J.onde.depart >= 0) return 2;
  if (L.length === 0 && estSauvage(org.genome) && sansGreffe(org.greffes)) return 0;
  monde.appels.parametresCellule(monde, org.id, -1, sortie);
  return 1;
}
