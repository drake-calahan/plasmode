// PLASMODE v2 — la règle du lieu (cahier du jalon 1, § 4.6 et § 7.5, tâche 2), jouée à l'étape « objectifs » du tic
// (étape 14 de l'ordre du § 7.4, tâche 6 : après la passe des structures, avant le bilan du pouls ; l'étape 2, règles du
// lieu, reste vide au J1). Dans cet ordre :
//   1. à chaque tic, les défaites : le joueur (organisme 1) n'a plus de cellule (« plus de cellule »), puis il n'a plus
//      de cœur non provisoire (« plus de cœur » : coeurs[0] mort sans relais, et un cœur provisoire n'empêche pas cette
//      défaite) ;
//   2. aux tics ≡ 0 (mod 10), l'évaluation de l'objectif : un flocon est tenu par au moins 8 cellules du joueur posées sur
//      un gisement non vide et reliées par ses cellules (pas ouverts entre cellules du joueur, comme les corps de
//      coeur.js) à un cœur non provisoire ; chaque passage à « tenu » publie floconTenu { gisement } ; progres = nombre de
//      flocons tenus hors `exclus` ; progres ≥ n publie objectifAtteint puis lieuGagne ;
//   3. au tic fin − 1, la fin datée (lieuPerdu « fin datée ») si l'issue est encore « enCours ». (Décision 262) Sous l'objectif rivale, une merci du joueur ouverte à 0:00 la retient : sa réponse gagne au
//      tic même ; la merci refermée, le lieu est perdu aussitôt (finDatee).
// Une mort et la fin datée au même tic donnent donc « plus de cellule ». Après l'issue, plus rien ne se décide.
// Le premier événement structure de genre premier et de type tronc du joueur publie premierTronc { identite, puce }.
// Aux tics ≡ 59 (mod 60), le débit du dernier pouls de chaque gisement : la baisse de son reste entre les deux dernières
// fins de pouls.
//
// Numéros : les événements portent le numéro du monde (gisement du lieu + 1), comme gisementRevele ; `exclus` est lu en
// numéros du lieu (§ 4.2). L'état est déclaré (monde.etat.lieu : instantane et restaurer le portent) :
//   { nom, fin (−1 sans fin datée), objectif { type, n, exclus } ou null, etatObjectif { progres, depuis, compte },
//     issue { etat, tic, cause }, premierTronc (0 ou 1), gisements { tenu[g], debit[g], resteFin[g] } (par numéro du
//     monde ; l'entrée 0, sans gisement, reste à 0) }.
// etatObjectif : progres, le progrès de la dernière évaluation ; depuis, le tic où il a pris sa valeur (−1 avant la
// première) ; compte, le nombre d'évaluations faites.

import { publier } from '../monde.js';
import { TENU_MIN, preparerTenue, compterTenus, releverTenues } from '../tenue.js';
import { P_TYPE, P_NUM, P_DEB, P_N, P_CONFIRME, P_ETEINTE, NF, E_NPISTES } from '../structures/etat.js';
import { T_TRONC } from '../structures/types.js';
import { evaluerMarques } from '../evolution/marques.js';
import { ouvrirPioche, ouvrirPiocheDue } from '../evolution/pioche.js';
import { declarerObjectif, preparerObjectif, suivreObjectif, evaluerObjectif, objectifAZero } from './objectifs.js';
import { NOMS_CAUSES_PERTE } from '../trame-format.js';

/** Le nombre de cellules qui tiennent un flocon (§ 4.6) : tenue.js, où le parcours des cellules tenues est écrit. */
export { TENU_MIN };

const liste = (n, v) => { const t = Array.from({ length: n }, () => 0.5); for (let a = 0; a < n; a++) t[a] = v(a); return t; };

/**
 * Installe la règle du lieu sur un monde chargé (chargerLieu, ou une scène de partie) : son état déclaré et ses tableaux
 * de travail. `d` : { nom, fin, objectif } du lieu (fin null ou absente : pas de fin datée ; objectif null : aucun, seules
 * les défaites arrêtent la partie). L'étape « objectifs » est posée par installerRegles (regles.js) : elle ne fait rien
 * sur un monde sans lieu.
 */
export function installerLieu(monde, d) {
  const G = monde.etat.gisements, nG = G.length;
  const o = d.objectif ?? null;
  monde.etat.lieu = {
    nom: d.nom, fin: Number.isInteger(d.fin) ? d.fin : -1,
    objectif: o === null ? null : objectifDeclare(o),
    etatObjectif: { progres: 0, depuis: -1, compte: 0 },
    issue: { etat: 'enCours', tic: -1, cause: null },
    premierTronc: 0,
    // (tenu : des entiers, lus sans boîte par l'évaluation interprétée ; debit et resteFin : des décimaux)
    gisements: { tenu: Array.from({ length: nG }, () => 0), debit: liste(nG, () => 0), resteFin: liste(nG, g => (g === 0 ? 0 : G[g].initial)) },
  };
  // (forme de l'issue : chaque champ reçoit une fois une valeur de son type final, puis la sienne. Le moteur les tient
  // dès lors pour variables et de type général ; sans cela, la première issue, tard dans la partie (la défaite du joueur
  // vers le tic 5 000 de duelMiroir), changeait la forme de l'objet et désoptimisait le code qui la lit : etapeObjectifs,
  // fluxOuvert, crediterTresor, evaluerRepu (J2-43 b, décision 59 ; mesuré par --trace-compilation-dependencies).
  // Les valeurs sont celles du départ : rien ne change pour la partie.)
  const I = monde.etat.lieu.issue;
  I.etat = 'perdu'; I.tic = 0; I.cause = 'objectif'; I.etat = 'enCours'; I.tic = -1; I.cause = null;
  preparerTravail(monde);
  // les objectifs du J2 (lieux/objectifs.js ; cahier du jalon 2, § 3.10.9) : brecheE et brecheC remis à 0 à l'entrée du
  // lieu, puis l'état neuf de l'objectif (pic, d0, serie), aucun pour les flocons
  preparerObjectif(monde, monde.etat.lieu);
}

// L'objectif déclaré : { type, n, exclus }, sans clé n quand la donnée n'en a pas (les objectifs relie, rivale et tenir
// du J2, que la tâche 2 évaluera) : une clé de valeur undefined disparaît au passage par JSON et changeait l'empreinte
// d'un instantané restauré. Sans n, la comparaison progres >= n reste fausse, comme avant.
// Les objectifs du J2 portent en plus leurs données (gisement, fenêtres, souche, brèche : objectifs.js, declarerObjectif).
function objectifDeclare(o) {
  if (o.type !== 'flocons') return declarerObjectif(o);
  const r = { type: o.type, exclus: (o.exclus ?? []).slice() };
  if (o.n !== undefined) r.n = o.n;
  return r;
}

function preparerTravail(monde) {
  const T = monde.travail;
  preparerTenue(monde);
  const nG = monde.etat.gisements.length;
  if (!T.lieuCompte || T.lieuCompte.length < nG) T.lieuCompte = new Int32Array(nG + 8);
  // (copie entière de L.gisements.tenu, écrite par l'évaluation, lue par les objectifs du J2 : lieux/objectifs.js)
  if (!T.lieuTenu || T.lieuTenu.length < nG) { T.lieuTenu = new Int32Array(nG + 8); T.lieuPlein = new Int32Array(nG + 8); }
}

/**
 * L'étape « objectifs » (posée par installerRegles) : la règle du lieu, si le monde en a un ; puis, aux tics ≡ 0 (mod 10),
 * les cellules tenues des épingles Prendre sous le service relatif (S1, § 2.3 : tenue.js), dans tout monde et même après
 * l'issue.
 */
export function etapeObjectifs(monde) {
  jouerRegle(monde);
  if (monde.tic % 10 === 0) releverTenues(monde);
}

function jouerRegle(monde) {
  const L = monde.etat.lieu;
  if (L === undefined || L === null) return;
  const org = monde.organismes[1], tic = monde.tic;
  // (lu à chaque tic, pas dans la branche rare de la succession : la lecture garde son retour de type dès le premier tic,
  // et la version optimisée ne repasse pas par l'interpréteur au premier cœur perdu, J2-43 b)
  const succession = monde.succession === true;
  if (org === undefined) return;
  if (L.premierTronc === 0) chercherPremierTronc(monde, L, org);
  debits(monde, L, tic % 60 === 59 ? 1 : 0);   // (même après l'issue : la trame continue de les montrer, outils et mode banc)
  if (L.issue.etat !== 'enCours') return;
  // 1. défaites
  if (org.n === 0) { perdre(monde, L, 'plusDeCellule'); return; }
  let coeur = 0;
  const cs = org.etat.coeurs;
  for (let h = 0; h < cs.length; h++) if (cs[h].provisoire === 0) coeur = 1;
  // décision 63 (e) du cahier du J3 : aux lieux qui portent succession: true (monde.succession, les quatre de l'acte I), le
  // premier cœur provisoire de coeurs[] devient cœur (provisoire = 0) au lieu de la défaite ; coeurSuccede est publié
  if (coeur === 0 && succession) {
    for (let h = 0; h < cs.length; h++) if (cs[h].provisoire === 1) { cs[h].provisoire = 0; coeur = 1; publier(monde, 'coeurSuccede', { org: org.id, coeur: h, cellule: cs[h].cellule }); break; }
  }
  if (coeur === 0) { perdre(monde, L, 'plusDeCoeur'); return; }
  // (le pic des cellules d'Azur, à chaque tic : objectif rivale du J2)
  suivreObjectif(monde, L);
  // 2. objectif
  if (tic % 10 === 0 && L.objectif !== null) evaluer(monde, L, org);
  if (L.issue.etat !== 'enCours') return;
  // 3. fin datée
  if (L.fin >= 0 && tic >= L.fin - 1) finDatee(monde, L, org);
}

/** La fin datée, à 0:00 (tic fin − 1), puis à chaque tic tant qu'elle est retenue (décision 262, objectifAZero) : gagné si la réponse vient d'être donnée, retenu tant qu'elle est attendue, perdu sinon. */
function finDatee(monde, L, org) {
  const a0 = objectifAZero(monde, L, L.fin - 1);
  if (a0 === 1) evaluer(monde, L, org); else if (a0 === 0) perdre(monde, L, 'finDatee');
}

function perdre(monde, L, cause) {
  L.issue.etat = 'perdu'; L.issue.tic = monde.tic; L.issue.cause = cause;
  publier(monde, 'lieuPerdu', { cause, org: 1 });
}

/**
 * Évalue l'objectif : les cellules du joueur reliées à un cœur non provisoire (parcours des pas ouverts depuis ces cœurs),
 * comptées par gisement ; un gisement non vide qui en porte au moins TENU_MIN est tenu.
 */
function evaluer(monde, L, org) {
  preparerTravail(monde);
  const T = monde.travail, compte = T.lieuCompte, id = org.id;
  compterTenus(monde, org, compte);
  const G = monde.etat.gisements, nG = G.length;
  const tenu = L.gisements.tenu, tenuI = T.lieuTenu, plein = T.lieuPlein, exclus = L.objectif.exclus;
  let progres = 0;
  for (let g = 1; g < nG; g++) {
    // (reste et exclusion sont lus pour chaque flocon, tenu ou non : lus seulement au premier flocon tenu, ils
    // désoptimisaient l'évaluation ce jour-là)
    // (« non vide » : reste > 0, relevé par debits à ce tic dans monde.travail.lieuPlein, en entiers : lu ici dans
    // G[g].reste, un décimal, il se lisait en boîte tant que l'évaluation, une fois par seconde, restait interprétée)
    const exclu = exclus.includes(g - 1), t = (compte[g] >= TENU_MIN) & plein[g];
    if (t === 1 && tenu[g] === 0) publier(monde, 'floconTenu', { gisement: g, org: id });
    tenu[g] = t; tenuI[g] = t;
    progres += t & !exclu;
  }
  // les objectifs du J2 (relie, rivale, tenir, ouvrage : objectifs.js) : progrès en millièmes, victoire ou défaite
  // « objectif manqué » (cause 4)
  if (L.objectif.type !== 'flocons') {
    const r = evaluerObjectif(monde, L, org);
    if (r === 1) gagner(monde, L, id, L.etatObjectif.progres);
    else if (r === 2) perdre(monde, L, 'objectifManque');
    // (J3-62 : les objectifs de l'acte II rendent le code de leur cause, CAUSES_PERTE 4 à 9 ; objectifs-acte2.js)
    else if (r >= 4) perdre(monde, L, NOMS_CAUSES_PERTE[r]);
    return;
  }
  const E = L.etatObjectif;
  if (E.progres !== progres || E.depuis < 0) E.depuis = monde.tic;
  E.progres = progres; E.compte++;
  if (progres >= L.objectif.n) gagner(monde, L, id, progres);
}

function gagner(monde, L, id, progres) {
  publier(monde, 'objectifAtteint', { objectif: L.objectif.type, progres, org: id });
  publier(monde, 'lieuGagne', { org: id });
  L.issue.etat = 'gagne'; L.issue.tic = monde.tic; L.issue.cause = 'objectif';
  // le fait 11 des marques (lieu gagné sans Trancher) se note au tic de la victoire (lot E, evolution/marques.js)
  evaluerMarques(monde);
  // un lieu à pioche (La lampe) : la pioche s'ouvre, la logique se met en pause (lot E, evolution/pioche.js) ; à l'acte II,
  // seulement si elle est due (6 marques, aucune expression en attente : sinon elle est gardée, le compte passe au lieu
  // suivant ; J3-43, décision 140 c)
  if (monde.etatJ2 !== undefined && monde.etatJ2.lieu.pioche === true) {
    if ((monde.etat.acte | 0) >= 2) ouvrirPiocheDue(monde); else ouvrirPioche(monde);
  }
}

/**
 * Fin de pouls (`fin` = 1) : débit du dernier pouls de chaque gisement (baisse de son reste exact depuis la fin de pouls
 * précédente). Le reste est celui que l'étape « gisements » vient de recompter à ce tic (≡ 59 mod 60, donc ≡ 9 mod 10 :
 * recompterGisement, mêmes cellules dans le même ordre, fiche.reste). Appelée à chaque tic, sans rien changer hors des fins
 * de pouls : une fonction appelée une fois par pouls reste interprétée, et l'interpréteur met en boîte chaque nombre à
 * virgule qu'il lit ou calcule (J2-43 b, rien d'alloué par tic). Relève aussi, à chaque tic, les gisements non vides
 * (monde.travail.lieuPlein, entiers), que l'évaluation lit.
 */
function debits(monde, L, fin) {
  const G = monde.etat.gisements, D = L.gisements, debit = D.debit, resteFin = D.resteFin, plein = monde.travail.lieuPlein;
  for (let g = 1; g < G.length; g++) {
    const r = G[g].reste, avant = resteFin[g];
    debit[g] = fin === 1 ? avant - r : debit[g]; resteFin[g] = fin === 1 ? r : avant;
    plein[g] = r > 0 ? 1 : 0;   // (le gisement non vide, pour l'évaluation de ce tic : evaluer)
  }
}

/** Le premier événement structure « premier » de type tronc du joueur, publié à ce tic : premierTronc { identite, puce }. */
function chercherPremierTronc(monde, L, org) {
  const ev = monde.evenements, tic = monde.tic;
  let a0 = ev.length;
  while (a0 > 0 && ev[a0 - 1].tic === tic) a0--;   // les événements de ce tic sont au bout de la liste
  for (let a = a0; a < ev.length; a++) {
    const e = ev[a];
    if (e.tic !== tic || e.type !== 'structure' || e.genre !== 'premier' || e.structure !== 'tronc' || e.org !== org.id) continue;
    L.premierTronc = 1;
    publier(monde, 'premierTronc', { identite: e.numero, puce: pucePiste(monde, org, T_TRONC, e.numero), org: org.id });
    return;
  }
}

/**
 * La puce d'une structure visible ou suivie de `org` (type t, numéro) : la cellule de son empreinte la plus proche du
 * barycentre, en entiers : (n·x − Σx)² + (n·y − Σy)² minimal, départage par indice (§ 3.5) ; −1 si la piste est absente.
 */
export function pucePiste(monde, org, t, numero) {
  const S = org.structEtat, Pi = org.structPistes;
  if (!S || !Pi) return -1;
  const np = S[E_NPISTES];
  for (let k = 0; k < np; k++) {
    const b = k * NF;
    if (Pi[b + P_TYPE] !== t || Pi[b + P_NUM] !== numero || Pi[b + P_CONFIRME] === 0 || Pi[b + P_ETEINTE] !== 0) continue;
    return puceCellules(monde.L, org.structCellules, Pi[b + P_DEB], Pi[b + P_N]);
  }
  return -1;
}

/** La puce des n cellules cel[deb..deb + n − 1] d'une maille de largeur W (voir pucePiste) ; −1 sans cellule. */
export function puceCellules(W, cel, deb, n) {
  let sx = 0, sy = 0;
  for (let a = 0; a < n; a++) { const i = cel[deb + a]; sx += i % W; sy += (i / W) | 0; }
  let meilleure = -1, bd = Infinity;
  for (let a = 0; a < n; a++) {
    const i = cel[deb + a], ex = n * (i % W) - sx, ey = n * ((i / W) | 0) - sy, d = ex * ex + ey * ey;
    if (d < bd || (d === bd && i < meilleure)) { bd = d; meilleure = i; }
  }
  return meilleure;
}
