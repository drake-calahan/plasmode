// PLASMODE v2 — le lot des 11 allèles de la première pioche (cahier du jalon 2, § 3.10.14 ; lot E) et le jeu de
// paramètres d'un génome.
//
// Le jeu d'un génome est un Float64Array(PC_TAILLE) rangé selon PC : c'est la disposition des paramètres par cellule que
// rend le point d'appel parametresCellule (appels.js ; expression.js en donne la règle, deux jeux au plus pendant
// l'onde). Les facteurs (coutPompe, coutExploration, entretienVeine, floconsFrais) multiplient la valeur du J1 ; les
// autres places portent la valeur elle-même.
//
// appliquerJeu écrit dans org.P la part du jeu que les règles du J1 lisent déjà (μ, Qh, battement et réfractaire, prix
// de la pompe, front, inertie, bloc, entretien, extraction, entretien des veines). Les autres places (rayons de la
// Filamenteuse, coût de l'exploration de l'Éclaireuse, période par battement de l'Arythmie, richesse des détritus et
// flocons frais du Charognard) n'ont pas de paramètre au J1 : elles ne jouent que par les sites d'appel de
// parametresCellule, que le cahier (§ 3.1) donne à la tâche 1 du lot 0a (veines, pouls, pointes, tissu) et qui ne sont pas
// encore branchés (docs/v2/j2/lot-e.md, « Au directeur »).

import { LOCUS, L_PLASTICITE, L_RYTHME, L_LARGEUR, L_METABOLISME, hash32, estSauvage } from './genome.js';
import { SCALAIRES, PAR_NUTRIMENT } from '../parametres.js';

/** Les places du jeu de paramètres d'une cellule. */
export const PC = Object.freeze({
  mu: 0, Qh: 1, periode: 2, coutPompe: 3, largeur0: 4, largeur1: 5, inertie: 6, rayons: 7, bloc: 8, coutExploration: 9,
  entretien: 10, extraction: 11, entretienVeine: 12, richesseDetritus: 13, floconsFrais: 14, arythmie: 15,
});
export const PC_TAILLE = 16;

// le jeu sauvage (§ 3.10.14 : μ 1,25, Qh 9 ; battement 6 s ; front 0,5 + 2φ ; entretien 0,010), et les valeurs du J1
// pour le reste
export const SAUVAGE = Object.freeze([1.25, 9, 60, 1, 0.5, 2, 2, 5, 16, 1, 0.01, 0.3, 1, 1, 1, 0]);

/**
 * Le lot de la première pioche (Choix du cahier : les locus qui ont un aperçu analytique dans la révision 3, 11 allèles),
 * dans l'ordre (locus, allèle). `valeurs` : les places du jeu que l'allèle change.
 */
export const ALLELES = Object.freeze([
  { locus: L_PLASTICITE, allele: 1, nom: 'Maillée', valeurs: { mu: 0.75, Qh: 38.9 } },
  { locus: L_PLASTICITE, allele: 2, nom: 'Fidèle', valeurs: { mu: 1, Qh: 15.57 } },
  { locus: L_PLASTICITE, allele: 3, nom: 'Tranchante', valeurs: { mu: 2, Qh: 3.95 } },
  // Rythme : la diastole est la seconde moitié du battement
  { locus: L_RYTHME, allele: 1, nom: 'Tachycarde', valeurs: { periode: 30, coutPompe: 2 } },
  { locus: L_RYTHME, allele: 2, nom: 'Bradycarde', valeurs: { periode: 120, coutPompe: 0.5 } },
  { locus: L_RYTHME, allele: 3, nom: 'Arythmie', valeurs: { arythmie: 1, entretienVeine: 1.15 } },
  { locus: L_LARGEUR, allele: 1, nom: 'Filamenteuse', valeurs: { largeur0: 0.2, largeur1: 1, inertie: 3, rayons: 3 } },
  { locus: L_LARGEUR, allele: 2, nom: 'Nappe', valeurs: { largeur0: 1, largeur1: 3 } },
  { locus: L_LARGEUR, allele: 3, nom: 'Éclaireuse', valeurs: { bloc: 10, coutExploration: 2 } },
  { locus: L_METABOLISME, allele: 1, nom: 'Fermentation', valeurs: { entretien: 0.0085, extraction: 0.24 } },
  // (le Phototrophe attend la lumière du J3)
  { locus: L_METABOLISME, allele: 2, nom: 'Charognard', valeurs: { richesseDetritus: 1.5, floconsFrais: 0.7 } },
].map(a => Object.freeze({ ...a, valeurs: Object.freeze(a.valeurs) })));

// ALLELES rangés par (locus, allèle) : PAR_LOCUS[4·locus + allèle], ou null
const PAR_LOCUS = new Array(4 * LOCUS).fill(null);
for (const a of ALLELES) PAR_LOCUS[4 * a.locus + a.allele] = a;

/** L'allèle `a` du locus `locus` dans le lot, ou null. */
export function allele(locus, a) {
  return Number.isInteger(locus) && Number.isInteger(a) && locus >= 0 && locus < LOCUS && a >= 0 && a < 4 ? PAR_LOCUS[4 * locus + a] : null;
}

/** L'allèle (locus, a) est-il dans le lot de la première pioche ? */
export function dansLot(locus, a) { return allele(locus, a) !== null; }

/** Écrit le jeu sauvage dans `sortie` (Float64Array(PC_TAILLE)). */
export function jeuSauvage(sortie) {
  for (let c = 0; c < PC_TAILLE; c++) sortie[c] = SAUVAGE[c];
  return sortie;
}

/** Écrit dans `sortie` le jeu du génome `genome` : le sauvage, puis les places de l'allèle de chaque locus du lot. */
export function jeuGenome(genome, sortie) {
  jeuSauvage(sortie);
  for (let l = 0; l < LOCUS; l++) {
    const a = allele(l, genome[l]); if (a === null) continue;
    for (const nom in a.valeurs) sortie[PC[nom]] = a.valeurs[nom];
  }
  return sortie;
}

/**
 * Période du battement de rang `rang` du cœur c de l'organisme o sous l'Arythmie (§ 3.10.14) : T_c = 40 +
 * hash32(o, c, rang_c, graine) mod 41 tics, lu en hash32(hash32(hash32(o, c), rang), graine) (Choix de l'ordre à quatre
 * entiers).
 */
export function periodeArythmie(o, c, rang, graine) {
  return 40 + (hash32(hash32(hash32(o, c), rang), graine) % 41);
}

const COUT_POMPE = SCALAIRES.coutPompe[0], ENTRETIEN_VEINE = PAR_NUTRIMENT.entretienVeine[0];

/**
 * Écrit dans les paramètres P d'un organisme la part du jeu que lisent les règles du J1 (voir l'en-tête). `entretien1` :
 * l'entretien de base du sucre (org.etat.entretien1), que la Curiosité multiplie (parametres.js, appliquerReglage) ;
 * `curiosite` : le cran de Curiosité de l'organisme (1 par défaut), pour garder sa part de l'entretien et du bloc.
 * Le réfractaire suit le battement (la moitié : 30 tics pour 60, comme au J1) ; sous l'Arythmie, la moitié de la plus
 * courte période, 20 tics (Choix).
 */
export function appliquerJeu(P, jeu, entretien1, curiosite = 1) {
  P.mu = jeu[PC.mu]; P.Qh = jeu[PC.Qh];
  const per = jeu[PC.periode];
  P.periodePouls = per; P.refractaire = jeu[PC.arythmie] === 1 ? 20 : per / 2;
  P.coutPompe = COUT_POMPE * jeu[PC.coutPompe];
  P.largeur0 = jeu[PC.largeur0]; P.largeur1 = jeu[PC.largeur1]; P.wInertie = jeu[PC.inertie];
  // le bloc de la Curiosité (16, ou 12 au cran 2), sauf l'Éclaireuse qui fixe le sien
  P.bloc = jeu[PC.bloc] !== SAUVAGE[PC.bloc] ? jeu[PC.bloc] : curiosite === 2 ? 12 : 16;
  entretien1[0] = jeu[PC.entretien];
  P.entretien[0] = curiosite === 2 ? entretien1[0] * 1.15 : entretien1[0];
  P.absorption = jeu[PC.extraction];
  P.entretienVeine[0] = ENTRETIEN_VEINE * jeu[PC.entretienVeine];
  return P;
}

/**
 * Exprime d'un coup tout le génome de `org` (sans onde ni prix) : le jeu du génome écrit dans org.P. Sert à l'état porté
 * appliqué avant le tic 0 (partie.js) et aux outils (allèle exprimé dès le tic 0, J2-27). Rien pour un génome sauvage.
 */
export function exprimerGenome(org) {
  if (estSauvage(org.genome)) return false;
  const jeu = jeuGenome(org.genome, new Float64Array(PC_TAILLE));
  appliquerJeu(org.P, jeu, org.etat.entretien1, org.etat.curiosite);
  return true;
}
