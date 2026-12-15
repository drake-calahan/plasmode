// PLASMODE v2 — le lot des allèles et le jeu de paramètres d'un génome (cahier du jalon 2, § 3.10.14 ; lot E du J2 ;
// cahier du jalon 3, partie 3 § 2.1 et § 2.2 ; lot E1 du J3).
//
// Le jeu d'un génome est un Float64Array(PC_TAILLE) rangé selon PC : c'est la disposition des paramètres par cellule que
// rend le point d'appel parametresCellule (appels.js ; expression.js en donne la règle, deux jeux au plus pendant
// l'onde). Les facteurs (coutPompe, coutExploration, entretienVeine, floconsFrais, paroi, mucus, entretienSombre,
// faimDelie, plafondTresor, morsure) multiplient la valeur de la règle qui les lit ; les autres places portent la valeur
// elle-même, ou un drapeau de règle propre (horloge, quorum, greffeArbo, greffeTresor, greffeSymbiose : 0 ou 1).
//
// Lot E1 du J3 : le jeu passe à une place par grandeur que touche un allèle ou une greffe de l'acte II (partie 3 § 2.2 :
// les 16 places du J2 gardent leur rang, les 25 du tableau du § 2.2 suivent ; evitementMucus en prend deux, étrangères
// et siennes). Le cahier écrit « 32 places » ; son tableau en compte 16 + 25 = 41 : le tableau fait foi ici, et l'écart va
// au directeur (docs/v2/j3/lot-e1.md). Une greffe portée est un jeu, comme un allèle (greffes.js) : jeuGenome écrit le
// sauvage, puis les places de l'allèle de chaque locus, puis celles des greffes des deux cases.
//
// Le lot (ALLELES) est celui de l'acte II : les 11 allèles du J2 (acte 1) et les 10 neufs (acte 2), sans Myéline,
// Réflexe médullaire ni Sporulation aisée (J4, divergence D-2). La première pioche, à la fin de La lampe, reste celle du
// J2 (partie 3 § 2.5) : elle tire dans LOT_PREMIERE_PIOCHE, les 11 de l'acte I.
//
// appliquerJeu écrit dans org.P la part du jeu que les règles du J1 lisent déjà (μ, Qh, battement et réfractaire, prix
// de la pompe, front, inertie, bloc, entretien, extraction, entretien des veines). Les autres places (rayons de la
// Filamenteuse, coût de l'exploration de l'Éclaireuse, période par battement de l'Arythmie, richesse des détritus et
// flocons frais du Charognard, places de l'acte II) ne jouent que par les sites d'appel de parametresCellule.

import { LOCUS, L_PLASTICITE, L_RYTHME, L_LARGEUR, L_PAROI, L_METABOLISME, L_MEMOIRE, L_CONDUCTION, L_REPRODUCTION, hash32, estSauvage } from './genome.js';
import { appliquerGreffe, sansGreffe } from './greffes.js';
import { SCALAIRES, PAR_NUTRIMENT } from '../parametres.js';

/** Les places du jeu de paramètres d'une cellule : les 16 du J2, puis les 25 de l'acte II (partie 3 § 2.2). */
export const PC = Object.freeze({
  mu: 0, Qh: 1, periode: 2, coutPompe: 3, largeur0: 4, largeur1: 5, inertie: 6, rayons: 7, bloc: 8, coutExploration: 9,
  entretien: 10, extraction: 11, entretienVeine: 12, richesseDetritus: 13, floconsFrais: 14, arythmie: 15,
  // acte II (lot E1 du J3)
  paroi: 16, tissuS: 17, mucus: 18, evitementMucusEtr: 19, evitementMucusSien: 20, facteurLampe: 21, vigilanceRonde: 22,
  gainPhoto: 23, entretienSombre: 24, oubli: 25, tissuAncien: 26, horloge: 27, habGain: 28, habPerte: 29, quorum: 30,
  glyphesFusion: 31, masseTolerance: 32, recyclage: 33, faimDelie: 34, greffeArbo: 35, greffeTresor: 36,
  greffeSymbiose: 37, plafondTresor: 38, poussee: 39, morsure: 40,
});
export const PC_TAILLE = 41;

// le jeu sauvage (§ 3.10.14 du J2 : μ 1,25, Qh 9 ; battement 6 s ; front 0,5 + 2φ ; entretien 0,010), et les valeurs du J1
// pour le reste ; puis les valeurs sauvages du tableau du § 2.2 de la partie 3 du J3 : paroi 1, comp[S] du tissu 1,5,
// mucus 1, évitement du mucus 0 et 0, lampe × 4, vigilance de ronde 0, gain photo 0, entretien à l'ombre × 1, oubli 150 s
// (tauOubli), tissu ancien 0,6 (pEmpreinte), horloge 0, habituation 0,1 et 0,02 par pouls, quorum 0, 3 glyphes à la
// fusion, tolérance de masse 0,4, recyclage du Rétracter 0,8 (RENDRE.recyclage), faim du délié × 1, trois drapeaux de
// greffe à 0, plafond du trésor × 1, Poussée 40 S (POUSSEE.quantite), Morsure × 1
export const SAUVAGE = Object.freeze([
  1.25, 9, 60, 1, 0.5, 2, 2, 5, 16, 1, 0.01, 0.3, 1, 1, 1, 0,
  1, 1.5, 1, 0, 0, 4, 0, 0, 1, 150, 0.6, 0, 0.1, 0.02, 0, 3, 0.4, 0.8, 1, 0, 0, 0, 1, 40, 1,
]);

/**
 * Le lot de l'acte II (partie 3 § 2.1), dans l'ordre (locus, allèle). `valeurs` : les places du jeu que l'allèle change ;
 * `acte` : 1 pour les 11 de la première pioche (J2), 2 pour les 10 neufs.
 */
export const ALLELES = Object.freeze([
  { locus: L_PLASTICITE, allele: 1, nom: 'Maillée', acte: 1, valeurs: { mu: 0.75, Qh: 38.9 } },
  { locus: L_PLASTICITE, allele: 2, nom: 'Fidèle', acte: 1, valeurs: { mu: 1, Qh: 15.57 } },
  { locus: L_PLASTICITE, allele: 3, nom: 'Tranchante', acte: 1, valeurs: { mu: 2, Qh: 3.95 } },
  // Rythme : la diastole est la seconde moitié du battement
  { locus: L_RYTHME, allele: 1, nom: 'Tachycarde', acte: 1, valeurs: { periode: 30, coutPompe: 2 } },
  { locus: L_RYTHME, allele: 2, nom: 'Bradycarde', acte: 1, valeurs: { periode: 120, coutPompe: 0.5 } },
  { locus: L_RYTHME, allele: 3, nom: 'Arythmie', acte: 1, valeurs: { arythmie: 1, entretienVeine: 1.15 } },
  { locus: L_LARGEUR, allele: 1, nom: 'Filamenteuse', acte: 1, valeurs: { largeur0: 0.2, largeur1: 1, inertie: 3, rayons: 3 } },
  { locus: L_LARGEUR, allele: 2, nom: 'Nappe', acte: 1, valeurs: { largeur0: 1, largeur1: 3 } },
  { locus: L_LARGEUR, allele: 3, nom: 'Éclaireuse', acte: 1, valeurs: { bloc: 10, coutExploration: 2 } },
  // Paroi (acte II)
  { locus: L_PAROI, allele: 1, nom: 'Chitineuse', acte: 2, valeurs: { paroi: 1.5, tissuS: 1.8 } },
  { locus: L_PAROI, allele: 2, nom: 'Mucilage', acte: 2, valeurs: { mucus: 3, evitementMucusEtr: -4, evitementMucusSien: -2 } },
  { locus: L_PAROI, allele: 3, nom: 'Pigmentée', acte: 2, valeurs: { facteurLampe: 2.5, vigilanceRonde: 1 } },
  { locus: L_METABOLISME, allele: 1, nom: 'Fermentation', acte: 1, valeurs: { entretien: 0.0085, extraction: 0.24 } },
  { locus: L_METABOLISME, allele: 2, nom: 'Charognard', acte: 1, valeurs: { richesseDetritus: 1.5, floconsFrais: 0.7 } },
  // le Phototrophe : Métabolisme 3 (divergence D-1 : Charognard garde le 2) ; son gain est divisé par 2 sous la Pigmentée
  { locus: L_METABOLISME, allele: 3, nom: 'Phototrophe', acte: 2, valeurs: { gainPhoto: 0.006, entretienSombre: 1.4 } },
  // Mémoire (acte II) ; Accoutumance vive : l'habituation gagnée × 10/3 (3 pouls au lieu de 10), perdue × 3
  { locus: L_MEMOIRE, allele: 1, nom: 'Empreintes longues', acte: 2, valeurs: { oubli: 450, tissuAncien: 0.8 } },
  { locus: L_MEMOIRE, allele: 2, nom: 'Horloge interne', acte: 2, valeurs: { horloge: 1 } },
  { locus: L_MEMOIRE, allele: 3, nom: 'Accoutumance vive', acte: 2, valeurs: { habGain: 0.1 * 10 / 3, habPerte: 0.02 * 3 } },
  // Conduction : Myéline (1) et Réflexe médullaire (2) au J4 (divergence D-2)
  { locus: L_CONDUCTION, allele: 3, nom: 'Quorum', acte: 2, valeurs: { quorum: 1 } },
  // Reproduction : Sporulation aisée (2) au J4 (divergence D-2)
  { locus: L_REPRODUCTION, allele: 1, nom: 'Anastomose', acte: 2, valeurs: { glyphesFusion: 2, masseTolerance: 0.2 } },
  { locus: L_REPRODUCTION, allele: 3, nom: 'Autotomie', acte: 2, valeurs: { recyclage: 0.95, faimDelie: 2 } },
].map(a => Object.freeze({ ...a, valeurs: Object.freeze(a.valeurs) })));

/** Le lot de la première pioche (fin de La lampe), celui du J2 : les 11 allèles de l'acte I (partie 3 § 2.5). */
export const LOT_PREMIERE_PIOCHE = Object.freeze(ALLELES.filter(a => a.acte === 1));

// ALLELES rangés par (locus, allèle) : PAR_LOCUS[4·locus + allèle], ou null
const PAR_LOCUS = new Array(4 * LOCUS).fill(null);
for (const a of ALLELES) PAR_LOCUS[4 * a.locus + a.allele] = a;

/** L'allèle `a` du locus `locus` dans le lot, ou null. */
export function allele(locus, a) {
  return Number.isInteger(locus) && Number.isInteger(a) && locus >= 0 && locus < LOCUS && a >= 0 && a < 4 ? PAR_LOCUS[4 * locus + a] : null;
}

/** L'allèle (locus, a) est-il dans le lot de l'acte II (ALLELES) ? */
export function dansLot(locus, a) { return allele(locus, a) !== null; }

/** L'allèle (locus, a) est-il dans le lot de la première pioche (LOT_PREMIERE_PIOCHE) ? */
export function dansPremierePioche(locus, a) { const x = allele(locus, a); return x !== null && x.acte === 1; }

/** Écrit le jeu sauvage dans `sortie` (Float64Array(PC_TAILLE)). */
export function jeuSauvage(sortie) {
  for (let c = 0; c < PC_TAILLE; c++) sortie[c] = SAUVAGE[c];
  return sortie;
}

/**
 * Écrit dans `sortie` le jeu du génome `genome` et des greffes `greffes` (Uint8 × 2, numéros de greffe, 0 : case vide ;
 * absent : aucune) : le sauvage, puis les places de l'allèle de chaque locus du lot, puis le gain photo divisé par 2 sous
 * la Pigmentée (§ 2.2), puis les places des greffes (greffes.js, appliquerGreffe). Sans allocation.
 */
export function jeuGenome(genome, sortie, greffes) {
  jeuSauvage(sortie);
  for (let l = 0; l < LOCUS; l++) {
    const a = allele(l, genome[l]); if (a === null) continue;
    for (const nom in a.valeurs) sortie[PC[nom]] = a.valeurs[nom];
  }
  if (genome[L_PAROI] === 3) sortie[PC.gainPhoto] *= 0.5;
  if (greffes !== undefined && greffes !== null) for (let c = 0; c < greffes.length; c++) appliquerGreffe(greffes[c], sortie, PC);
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
 * Exprime d'un coup tout le génome de `org` et ses greffes (sans onde ni prix) : le jeu écrit dans org.P. Sert à l'état
 * porté appliqué avant le tic 0 (partie.js) et aux outils (allèle exprimé dès le tic 0, J2-27). Rien pour un génome
 * sauvage sans greffe.
 */
export function exprimerGenome(org) {
  if (estSauvage(org.genome) && sansGreffe(org.greffes)) return false;
  const jeu = jeuGenome(org.genome, new Float64Array(PC_TAILLE), org.greffes);
  appliquerJeu(org.P, jeu, org.etat.entretien1, org.etat.curiosite);
  return true;
}
