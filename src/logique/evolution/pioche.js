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
//
// Les pioches de l'acte II (cahier du J3, partie 3 § 2.5 ; J3-43, lot E3b ; décision 140 c) : le compte des marques
// depuis la dernière pioche vit sous monde.etatJ2.pioches { marquesDepuisPioche, ouvertes, passees } (clé neuve, à 0 hors
// de l'acte II : les empreintes du J2 ne la voient pas, J2-45) ; marques.js l'augmente à chaque marque d'un lieu à pioche
// de l'acte II, il passe d'un lieu au suivant avec l'état porté (campagne.js, partie.js). À la fin du pouls où il atteint
// MARQUES_PAR_PIOCHE (6), la pioche s'ouvre (ouvrirPiocheDue, regles.js : après evaluerMarques), en pause, passable
// (pioche.etat = 3), et il perd 6 ; différée tant qu'une expression attend ou qu'une pioche est ouverte. À lieuGagne,
// lieu.pioche n'ouvre une pioche que si elle est due (regle.js) ; due quand une expression attend, elle est gardée : le
// compte passe au lieu suivant (décision 140 c). Cartes : ouvrirPiocheActeII. pioche { passer } y est accepté :
// piochePassee { numero }, aucune marque, la pioche se ferme (état 0) et la partie reprend (décision 120 g).

import { publier } from '../monde.js';
import { refuser } from '../commandes.js';
import { LOT_PREMIERE_PIOCHE, ALLELES } from './alleles.js';
import { GREFFES } from './greffes.js';
import { hash32 } from './genome.js';
import { CARTES_MAX } from '../corps.js';
import { calculerApercusCartes } from './apercus-cartes.js';
import { acquerir, estAcquis } from './acquis.js';
import { caseLibre } from './expression.js';

/** La perte de biomasse à partir de laquelle la pioche montre 5 cartes au lieu de 4. */
export const SEUIL_PERTE = 0.4;

/** Les marques qui font une pioche de l'acte II (cahier du J3, partie 3 § 2.5 : « toutes les 6 marques »). */
export const MARQUES_PAR_PIOCHE = 6;

/** États de monde.etatJ2.pioche.etat : fermée, ouverte (la première, non passable), choisie, ouverte et passable. */
const FERMEE = 0, OUVERTE = 1, PASSABLE = 3;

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

// la perte de biomasse du lieu de l'organisme 1 (le pic relevé d'abord) et le nombre de cartes qu'elle donne
function perteEtCartes(monde, org) {
  const E = org.etatJ2.evolution, b = biomasse(monde, org);
  if (b > E.picBiomasse) E.picBiomasse = b;
  const pic = E.picBiomasse, perte = pic > 0 ? (pic - b) / pic : 0;
  return { perte, n: perte >= SEUIL_PERTE ? 5 : 4 };
}

/**
 * Une pioche de l'acte II (partie 3 § 2.5) : numéro = pioches ouvertes dans le lieu (1 pour la première), 4 cartes ou 5
 * (perte ≥ SEUIL_PERTE). La 4e carte (rang 3) est la greffe d'une souche touchée dans le lieu (org.etatJ2.touchees, bit de
 * la souche) dont la greffe n'est pas acquise ; entre plusieurs, hash32(graine, rang, 100 + numero) mod n, dans l'ordre
 * des souches. Les autres : sans remise, la carte i est de rang hash32(graine, rang, 8·numero + i) mod n parmi les n
 * allèles du lot (ALLELES, rangés par locus et allèle) non acquis et non portés, puis, faute d'eux, parmi les acquis non
 * portés ; faute de tout, vide. pioche.etat = 3 (passable) ; piocheOuverte { cartes, passable : 1, numero }. Le compte
 * n'est pas touché ici (ouvrirPiocheDue, regle.js).
 */
export function ouvrirPiocheActeII(monde) {
  const J = monde.etatJ2, Pi = J.pioche, org = monde.organismes[1];
  if (org === undefined) return;
  const S = J.pioches;
  S.ouvertes++;
  const numero = S.ouvertes, rang = J.lieu.rang | 0, { perte, n } = perteEtCartes(monde, org);
  // la greffe d'une souche touchée, non acquise
  let greffe = 0;
  const touchees = org.etatJ2.touchees | 0, candidates = [];
  for (const g of GREFFES) if ((touchees & (1 << g.souche)) !== 0 && !estAcquis(org, { greffe: g.numero })) candidates.push(g.numero);
  if (candidates.length > 0) greffe = candidates[hash32(monde.graine, rang, 100 + numero) % candidates.length];
  const nonAcquis = [], acquisNonPortes = [];
  for (const a of ALLELES) {
    if (org.genome[a.locus] === a.allele) continue;
    (estAcquis(org, a) ? acquisNonPortes : nonAcquis).push(a);
  }
  let tirees = 0;
  for (let i = 0; i < CARTES_MAX; i++) {
    const C = Pi.cartes[i];
    C.locus = -1; C.allele = -1; C.greffe = 0;
    if (i >= n) continue;
    if (i === 3 && greffe > 0) { C.greffe = greffe; tirees++; continue; }
    const reste = nonAcquis.length > 0 ? nonAcquis : acquisNonPortes;
    if (reste.length === 0) continue;
    const r = hash32(monde.graine, rang, 8 * numero + i) % reste.length, a = reste[r];
    reste.splice(r, 1);
    C.locus = a.locus; C.allele = a.allele; tirees++;
  }
  Pi.perte = perte; Pi.focus = -1; Pi.etat = PASSABLE;
  calculerApercusCartes(monde);
  publier(monde, 'piocheOuverte', { cartes: tirees, passable: 1, numero });
}

/**
 * La pioche due de l'acte II (partie 3 § 2.5 ; décision 140 c) : dans un lieu à pioche de l'acte II, le compte à 6 ou
 * plus, aucune expression en attente et aucune pioche ouverte, elle s'ouvre et le compte perd 6. Rend true si elle
 * s'est ouverte. Appelée à la fin du pouls (regles.js, après evaluerMarques) et à lieuGagne (regle.js).
 */
export function ouvrirPiocheDue(monde) {
  const J = monde.etatJ2;
  if (J === undefined || (monde.etat.acte | 0) < 2 || J.lieu.pioche !== true) return false;
  const S = J.pioches, org = monde.organismes[1];
  if (S.marquesDepuisPioche < MARQUES_PAR_PIOCHE || org === undefined || org.etatJ2.expressionEnAttente !== null) return false;
  if (J.pioche.etat === OUVERTE || J.pioche.etat === PASSABLE) return false;
  S.marquesDepuisPioche -= MARQUES_PAR_PIOCHE;
  ouvrirPiocheActeII(monde);
  return true;
}

/** Une marque de plus pour la pioche (marques.js) : dans un lieu à pioche de l'acte II seulement. */
export function compterMarque(monde) {
  const J = monde.etatJ2;
  if (J !== undefined && (monde.etat.acte | 0) >= 2 && J.lieu.pioche === true) J.pioches.marquesDepuisPioche++;
}

/**
 * La commande `{ type : 'pioche', org, carte }` ou `{ type : 'pioche', org, passer : true }`, après les contrôles de
 * commandes.js (pioche ouverte, sinon 19 ; organisme) : passer est refusé à la première pioche (5) ; une carte qui n'est
 * pas l'une des cartes tirées est refusée (5) ; sinon l'expression attend et la pioche est choisie.
 */
export function piocher(monde, c) {
  const Pi = monde.etatJ2.pioche, org = monde.organismes[c.org];
  if (c.passer === true) {
    // (décision 120 g : passer, permis sauf à la première pioche ; la pioche se ferme, aucune marque)
    if (Pi.etat !== PASSABLE) { refuser(monde, c, org.id, 'invalide'); return; }
    const S = monde.etatJ2.pioches;
    S.passees++; Pi.etat = FERMEE; Pi.focus = -1;
    publier(monde, 'piochePassee', { numero: S.ouvertes });
    return;
  }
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
