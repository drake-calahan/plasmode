// PLASMODE v2 — la pioche de fin de lieu (cahier du jalon 2, § 3.10.14 ; lot E).
//
// À lieuGagne d'un lieu à pioche (donnée `pioche` du lieu, copiée par le chargeur dans monde.etatJ2.lieu.pioche ; La
// lampe à l'acte I), lieux/regle.js appelle ouvrirPioche : pioche.etat = 1, événement piocheOuverte, et la logique est
// en pause (partie.js : avancerPartie rend 0). 4 cartes, 5 si perte ≥ 0,4, où perte = (pic de biomasse du lieu −
// biomasse à la victoire)/pic (Choix du cahier) ; le pic est relevé à chaque fin de pouls (suivrePic, appelée par
// etapeExpression, dans un lieu à pioche seulement) et à l'ouverture (**Choix** de lecture : le cahier ne date pas le relevé). Tirage : la carte de rang i
// est l'allèle de rang hash32(graine, rang du lieu, i) mod n parmi les n allèles du lot de la première pioche (les 11 du
// J2, LOT_PREMIERE_PIOCHE : elle reste celle du J2, cahier du J3, partie 3 § 2.5) ni portés ni déjà tirés, rangés
// par (locus, allèle). La 4e carte serait une greffe d'une souche touchée dans le lieu ; l'acte I n'en a aucune (les
// greffes sont du J3) : elle vient des locus, comme les autres.
// pioche { carte } pose expressionEnAttente { locus, allele } et pioche.etat = 2 ; le génome ne change qu'à
// l'expression. La première pioche, garantie, ne se passe pas : pioche { passer } y est refusé (raison 5).

import { publier } from '../monde.js';
import { refuser } from '../commandes.js';
import { LOT_PREMIERE_PIOCHE } from './alleles.js';
import { hash32 } from './genome.js';
import { CARTES_MAX } from '../corps.js';
import { calculerApercusCartes } from './apercus-cartes.js';
import { acquerir } from './acquis.js';
import { caseLibre } from './expression.js';

/** La perte de biomasse à partir de laquelle la pioche montre 5 cartes au lieu de 4. */
export const SEUIL_PERTE = 0.4;

/** La biomasse de l'organisme `org` du monde (Σ m sur ses cellules). */
export function biomasse(monde, org) {
  const m = monde.m, liste = org.liste;
  let b = 0;
  for (let a = 0; a < org.n; a++) b += m[liste[a]];
  return b;
}

/** Fin de pouls : le pic de biomasse du lieu de chaque organisme. */
export function suivrePic(monde) {
  if (monde.etatJ2 === undefined || monde.etatJ2.lieu.pioche !== true) return;
  for (let o = 1; o < monde.organismes.length; o++) {
    const org = monde.organismes[o], E = org.etatJ2.evolution;
    if (E === undefined) continue;
    const b = biomasse(monde, org);
    if (b > E.picBiomasse) E.picBiomasse = b;
  }
}

/** lieuGagne d'un lieu à pioche : ouvre la pioche (voir l'en-tête). Rien si elle a déjà été ouverte. */
export function ouvrirPioche(monde) {
  const Pi = monde.etatJ2.pioche, org = monde.organismes[1];
  if (Pi.etat !== 0 || org === undefined) return;
  const E = org.etatJ2.evolution, b = biomasse(monde, org);
  if (b > E.picBiomasse) E.picBiomasse = b;
  const pic = E.picBiomasse, perte = pic > 0 ? (pic - b) / pic : 0, n = perte >= SEUIL_PERTE ? 5 : 4;
  const restants = LOT_PREMIERE_PIOCHE.filter(a => org.genome[a.locus] !== a.allele);
  const rang = monde.etatJ2.lieu.rang | 0;
  for (let i = 0; i < CARTES_MAX; i++) {
    const C = Pi.cartes[i];
    if (i < n && restants.length > 0) {
      const r = hash32(monde.graine, rang, i) % restants.length, a = restants[r];
      restants.splice(r, 1);
      C.locus = a.locus; C.allele = a.allele; C.greffe = 0;
    } else { C.locus = -1; C.allele = -1; C.greffe = 0; }
  }
  let tirees = 0; for (let i = 0; i < CARTES_MAX; i++) tirees += Pi.cartes[i].locus >= 0 ? 1 : 0;
  Pi.perte = perte; Pi.focus = -1; Pi.etat = 1;   // la progression du fantôme : progressionCarte (décision 47)
  calculerApercusCartes(monde);
  publier(monde, 'piocheOuverte', { cartes: tirees });
}

/**
 * La commande `{ type : 'pioche', org, carte }` ou `{ type : 'pioche', org, passer : true }`, après les contrôles de
 * commandes.js (pioche ouverte, sinon 19 ; organisme) : passer est refusé à la première pioche (5) ; une carte qui n'est
 * pas l'une des cartes tirées est refusée (5) ; sinon l'expression attend et la pioche est choisie.
 */
export function piocher(monde, c) {
  const Pi = monde.etatJ2.pioche, org = monde.organismes[c.org];
  if (c.passer === true) { refuser(monde, c, org.id, 'invalide'); return; }
  const k = c.carte;
  if (!(Number.isInteger(k) && k >= 0 && k < CARTES_MAX) || (Pi.cartes[k].locus < 0 && !(Pi.cartes[k].greffe > 0))) { refuser(monde, c, org.id, 'invalide'); return; }
  const C = Pi.cartes[k];
  // (une greffe, lot E2 du J3 : elle attend dans la première case vide, caseLibre ; la pioche ne vérifie pas l'exclusion,
  // qui se vérifie au paiement : partie 3 § 2.4, le tirage n'écarte pas une greffe exclue)
  org.etatJ2.expressionEnAttente = C.greffe > 0 ? { locus: -1, allele: -1, greffe: C.greffe, case: caseLibre(org) } : { locus: C.locus, allele: C.allele };
  // la carte choisie devient acquise (partie 3 § 2.3) ; à l'acte II seulement : à l'acte I, l'écrire change les empreintes
  // des journaux du J2 (J2-45, mesuré au lot E2) ; la carte de La lampe entre dans l'acquis avec l'état porté (partie.js)
  if (monde.etat.acte >= 2) acquerir(org, C.greffe > 0 ? { greffe: C.greffe } : C);
  Pi.etat = 2;
}
