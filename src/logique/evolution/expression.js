// PLASMODE v2 — l'expression du génome (cahier du jalon 2, § 3.10.14 ; lot E).
//
// Une expression attend dans org.etatJ2.expressionEnAttente { locus, allele } (posée par la pioche, ou par la commande
// exprimer, fermée dans les lieux de l'acte I). À l'étape 15, en fin de pouls (tic ≡ 59 mod 60) :
//   1. l'onde en cours avance : au k-ième pouls après le prix, les cellules à au plus 4k cellules (distance du § 0 du
//      J1 : chanfrein 5-7, facteurs de longueur, murs et cellules d'une autre souche bloquants) de la cellule de départ
//      ont le jeu neuf ; quand toutes les cellules de l'organisme l'ont (une cellule que rien n'atteint ne retient pas
//      l'onde), il ne reste qu'un jeu, écrit dans org.P (alleles.js, appliquerJeu) ;
//   2. une expression en attente, sans onde en cours (deux jeux au plus : la nouvelle attend que l'onde ait couvert le
//      corps ; elle part au plus tôt à la fin de pouls qui suit celle où l'onde finit, décision 62 du directeur), se paie si le trésor du cœur de départ (coeurs[0]) atteint le prix de l'acte : 40 S à l'acte I, 80 S à
//      l'acte II, 30 M ensuite. Le prix est pris au trésor et brûlé, compté dans la ligne Pertes du bilan
//      (cumul.pertes) ; le génome prend l'allèle ; l'onde part de la cellule du cœur (rayon 0 : la cellule elle-même) ;
//      l'événement expression { org, locus, allele } est publié.
// L'état est déclaré : org.genome, org.etatJ2.parametresExprimes (liste de 0 à 2 jeux, l'ancien puis le neuf ; vide :
// org.P fait foi), org.etatJ2.onde { depart (−1 sans onde), rayon (cellules) }, expressionEnAttente.
// parametresCellule(monde, o, i, sortie) rend le jeu de la cellule i : c'est la règle du point d'appel du même nom
// (appels.js), dont les sites d'appel des règles du J1 sont à poser (voir alleles.js).
// L'appartenance d'une cellule à l'onde se lit sur l'état courant (distances recalculées au plus une fois par tic et par
// organisme, dans des tableaux de travail alloués à la première onde, ou par la chauffe) : elle ne dépend d'aucun état
// caché, et l'instantané repris au milieu d'une onde la redonne au bit près.
// Aucune allocation dans le tic (§ 8) : le prix est une valeur gelée ; la liste des jeux est gardée ; l'onde finie rend
// l'ancien jeu à une réserve de travail (monde.travail.evoLibres), où l'expression suivante reprend le tableau de son jeu
// neuf (rempli en entier : la réserve n'est pas un état).

import { publier, ORGANISMES_MAX } from '../monde.js';
import { creerDistances, LOIN, PAS } from '../distances.js';
import { refuser } from '../commandes.js';
import { LOCUS, ALLELE_MAX } from './genome.js';
import { PC_TAILLE, jeuGenome, appliquerJeu } from './alleles.js';
import { suivrePic } from './pioche.js';
import { fluxOuvert } from '../coeur.js';
import { installerMarques } from './marques.js';

/** L'onde gagne 4 cellules par pouls. */
export const RAYON_PAR_POULS = 4;

// les prix, gelés : prixExpression les rend sans copie (aucune allocation dans le tic)
const PRIX = Object.freeze([
  null, Object.freeze({ k: 0, quantite: 40 }), Object.freeze({ k: 0, quantite: 80 }), Object.freeze({ k: 2, quantite: 30 }),
]);
/** Le prix d'une expression à l'acte `acte` : { k (nutriment : 0 sucre, 2 minéraux), quantite }, objet gelé. */
export function prixExpression(acte) {
  return PRIX[acte >= 3 ? 3 : acte >= 1 ? acte : 1];
}

// tableaux de travail de l'onde (alloués une fois par monde)
function travail(monde) {
  const T = monde.travail;
  if (T.evoDist === undefined || T.evoDist.length !== monde.N) {
    T.evoDist = new Float64Array(monde.N);
    T.evoBloque = new Uint8Array(monde.N);
    T.evoSource = new Int32Array(1);
    T.evoCle = new Float64Array(2).fill(-1);   // tic et organisme des distances gardées
    T.evoJeu = new Float64Array(PC_TAILLE);
    if (T.evoLibres === undefined) T.evoLibres = [];   // jeux (listes de PC_TAILLE nombres) libres, repris par l'expression
    if (T.distances === undefined) T.distances = creerDistances(monde.L, monde.H);
  }
  return T;
}

/**
 * Installation du lot E (au chargement du lieu ; le lot 0a l'appelle depuis installerRegles ; idempotente) : les
 * tableaux de travail de l'onde et des marques, et une réserve de 2 × ORGANISMES_MAX jeux (deux par organisme : le jeu
 * en place et le jeu neuf d'une onde), où l'expression prend ses jeux : aucun tableau n'est créé dans un tic (mineur 8
 * de la contre-épreuve du lot E). Un jeu libéré par une onde finie revient à la réserve.
 */
export function installerEvolution(monde) {
  const T = travail(monde);
  if (T.evoReserve !== 1) {
    for (let k = 0; k < 2 * ORGANISMES_MAX; k++) T.evoLibres.push(new Array(PC_TAILLE).fill(0));
    T.evoReserve = 1;
  }
  installerMarques(monde);
}

// les distances depuis le départ de l'onde de o (unités de chanfrein), recalculées au plus une fois par tic
function distancesOnde(monde, o) {
  const T = travail(monde), cle = T.evoCle, org = monde.organismes[o];
  if (cle[0] === monde.tic && cle[1] === o) return T.evoDist;
  const { N, mur, proprio } = monde, bloque = T.evoBloque;
  for (let i = 0; i < N; i++) { const p = proprio[i]; bloque[i] = mur[i] | ((p !== 0) & (p !== o) ? 1 : 0); }
  T.evoSource[0] = org.etatJ2.onde.depart;
  T.distances.calculer(bloque, T.evoSource, 1, LOIN, monde.bruitLongueur > 0 ? monde.facteurLongueur : null);
  T.evoDist.set(T.distances.dist);
  cle[0] = monde.tic; cle[1] = o;
  return T.evoDist;
}

/**
 * Le jeu de la cellule i de l'organisme o : 1 si elle a le jeu neuf d'une onde en cours, 0 sinon (l'ancien jeu, ou le
 * seul jeu hors d'une onde).
 */
export function jeuDeCellule(monde, o, i) {
  const org = monde.organismes[o], onde = org.etatJ2.onde;
  if (onde.depart < 0 || org.etatJ2.parametresExprimes.length < 2) return 0;
  const d = distancesOnde(monde, o)[i];
  return d !== LOIN && d <= PAS * onde.rayon ? 1 : 0;
}

/**
 * Le point d'appel parametresCellule (§ 3.11) : écrit dans `sortie` (Float64Array(PC_TAILLE), disposition PC de
 * alleles.js) les paramètres exprimés de la cellule i de l'organisme o : le jeu de son côté de l'onde, ou le seul jeu.
 */
export function parametresCellule(monde, o, i, sortie) {
  const org = monde.organismes[o], jeux = org.etatJ2.parametresExprimes;
  if (jeux.length === 0) { jeuGenome(org.genome, sortie, org.greffes); return sortie; }
  const j = jeux[jeux.length === 2 ? jeuDeCellule(monde, o, i) : 0];
  for (let c = 0; c < PC_TAILLE; c++) sortie[c] = j[c];
  return sortie;
}

// l'onde a-t-elle couvert toutes les cellules de l'organisme ?
function couvert(monde, o) {
  const org = monde.organismes[o], d = distancesOnde(monde, o), r = PAS * org.etatJ2.onde.rayon;
  for (let a = 0; a < org.n; a++) { const x = d[org.liste[a]]; if (x !== LOIN && x > r) return false; }
  return true;
}

// un jeu (liste de PC_TAILLE nombres, état déclaré) rempli depuis `jeu` : un jeu de la réserve (installerEvolution) ou
// libéré par une onde finie ; un tableau neuf seulement sur un monde que installerEvolution n'a pas préparé, ou dont la
// réserve est partie dans des instantanés (restaurer copie les jeux)
function jeuListe(T, jeu) {
  const t = T.evoLibres.length > 0 ? T.evoLibres.pop() : new Array(PC_TAILLE).fill(0);
  for (let c = 0; c < PC_TAILLE; c++) t[c] = jeu[c];
  return t;
}

/** Étape 15, fin de pouls : l'onde de chaque organisme avance, puis son expression en attente se paie (voir l'en-tête). */
export function etapeExpression(monde) {
  if (monde.tic % 60 !== 59) return;
  suivrePic(monde);
  const nO = monde.organismes.length;
  for (let o = 1; o < nO; o++) {
    const org = monde.organismes[o], J = org.etatJ2;
    if (J === undefined || J.onde === undefined) continue;
    // 1. l'onde en cours ; une onde qui finit à cette fin de pouls laisse un pouls au corps couvert d'un seul jeu :
    // l'expression en attente part à la fin de pouls suivante (lot 0a, décision 45 ; J2-28 c)
    let finie = false;
    if (J.onde.depart >= 0) {
      J.onde.rayon += RAYON_PAR_POULS;
      if (org.n === 0 || couvert(monde, o)) {
        // l'ancien jeu quitte la liste (gardée) et attend l'expression suivante
        const L = J.parametresExprimes;
        if (L.length === 2) travail(monde).evoLibres.push(L.shift());
        appliquerJeu(org.P, L[0], org.etat.entretien1, org.etat.curiosite);
        J.onde.depart = -1; J.onde.rayon = 0; finie = true;
      }
    }
    // 2. l'expression en attente
    const X = J.expressionEnAttente;
    if (X === null || J.onde.depart >= 0 || finie || org.n === 0) continue;
    const H = org.etat.coeurs[0];
    if (H === undefined || H.cellule < 0 || monde.proprio[H.cellule] !== o) continue;
    const prix = prixExpression(monde.etat.acte ?? 1), k = prix.k, q = prix.quantite;
    if (k >= monde.K || !(H.tresor[k] >= q)) continue;
    H.tresor[k] -= q; monde.brule[k] += q; org.etat.cumul.pertes[k] += q;
    J.accusFlux.depense += q * fluxOuvert(monde);   // J2-23 (lot 0a) : exprimer, quand il s'exécute, est une dépense
    // l'ancien jeu : celui en place, sinon (aucune expression encore) celui du génome ; le jeu neuf, celui du génome changé
    const T = travail(monde), L = J.parametresExprimes;
    if (L.length === 0) L.push(jeuListe(T, jeuGenome(org.genome, T.evoJeu, org.greffes)));
    org.genome[X.locus] = X.allele;
    L.push(jeuListe(T, jeuGenome(org.genome, T.evoJeu, org.greffes)));
    J.onde.depart = H.cellule; J.onde.rayon = 0;
    J.expressionEnAttente = null;
    publier(monde, 'expression', { org: o, locus: X.locus, allele: X.allele });
  }
}

/**
 * La commande `{ type : 'exprimer', org, locus, allele }`, après les contrôles de commandes.js (notion, organisme,
 * expression déjà en attente : 20) : refus « lieu gagné » (12) après lieuGagne, « valeur invalide » (5) pour un locus
 * hors de 0 à 7 ou un allèle hors de 0 à 3 ; sinon l'expression attend. Revenir à l'allèle d'avant est une expression
 * neuve, au prix plein.
 */
export function exprimer(monde, c) {
  const org = monde.organismes[c.org], L = monde.etat.lieu;
  if (L !== undefined && L !== null && L.issue.etat === 'gagne') { refuser(monde, c, org.id, 'lieu gagné'); return; }
  const l = c.locus, a = c.allele;
  if (!(Number.isInteger(l) && l >= 0 && l < LOCUS && Number.isInteger(a) && a >= 0 && a <= ALLELE_MAX)) { refuser(monde, c, org.id, 'valeur invalide'); return; }
  org.etatJ2.expressionEnAttente = { locus: l, allele: a };
}
