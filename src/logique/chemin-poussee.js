// PLASMODE v2 — le chemin d'une Poussée (décisions 182 a, b, d et 191 b du cahier du J3, lot T2b-1a) : ce module le cherche et dit ce qui le bouche, sans
// rien changer à l'état ; poussee.js le pousse. Il part d'une cellule du corps du cœur, passe par des cellules libres et finit aussi près de l'épingle que
// son nombre de cellules le permet.
// - Une cellule libre : ni mur, ni corps, ni plaie, le pas ouvert (un coin de mur ou d'un autre organisme ferme une diagonale, comme les pas du corps), et
//   aucune cellule d'une rivale autour d'elle (191 b : 135 des 153 cellules mortes d'une Poussée mouraient usées à ce contact). La règle de naissance d'Azur
//   (rivales/azur.js, un seul arc) se juge le long du chemin : sa première cellule touche le corps d'un seul côté, les suivantes pas du tout.
// - Près de l'épingle : la distance qui contourne les murs (distances.js, chanfrein 5-7 en pas nominaux), des cellules que l'ordre pourrait atteindre.
// - Ce qu'il gagne, avant de payer (décision 197 b) : par le passage ouvert, ni mur ni corps d'une autre, la distance de 180-1. Un chemin qui va buter sur le flanc d'une
//   rivale rapproche à vol d'oiseau et ne mène nulle part : il se refuse, et c'est elle qui bouche.
// - La Poussée contourne une rivale, comme l'Appel (décision 211 d) : quand elle seule bouche ce chemin, il se cherche encore, vers l'épingle par le passage ouvert, sans la toucher non
//   plus. Pour le joueur, là où son Appel va droit (`contourne`) : une rivale garde la règle d'avant. Un chemin accepté sans cela ne change pas. Forme d'avant : refusé, « rivale devant »,
//   sous un trait qui en faisait le tour.
// - À distance égale, le chemin le plus court ; à longueur égale, la cellule d'indice le plus petit. Il se remonte de son bout, en gardant sa direction tant
//   qu'il peut : l'aperçu montre une ligne, pas un zigzag.
// - Le chemin d'un Relier est son passage (relier.js), depuis son bout relié.
// - Un bras qui se rétracte (`rendue`, rendre.js) s'en va : aucun chemin n'en part, la distance du corps se compte sans lui, et s'il est seul à boucher le chemin, le
//   refus le dit (la réunion de T2b-1b, § 0.83). Avant, un chemin partait de son bout : payé, puis coupé du corps quand le bras était parti.
// - (lot T2b-22, décision 266 c : la trame redit la réponse deux fois par seconde) Les distances par les murs seuls se gardent, tant que les murs ne changent pas ; celles du passage ouvert s'arrêtent au
//   corps, et plus loin pour un tour seulement. Les réponses sont les mêmes, cellule pour cellule (tests/poussee-vraie-266.test.mjs).
// Sans allocation : des tableaux de travail, remis à −1 après chaque recherche.
import { PP_CELLULES } from './trame-format.js';
import { LOIN, PAS, DIAGONALE } from './distances.js';
import { enPlaie } from './coupe.js';
import { arcsAzur, touchePlusieursCorps, SOUCHE_AZUR } from './rivales/azur.js';
import { appelDroit } from './passage.js';

/** Le plus de cellules d'un chemin (celui du Trésor gonflé, evolution/greffes.js : 60 S au lieu de 40, soit 22 cellules au lieu de 15). */
export const CHEMIN_MAX = PP_CELLULES;
/** Ce qui bouche le chemin, dans l'ordre où le refus le dit (182 b) ; `rentre`, un bras qui se rétracte, quand lui seul bouche, avant la plaie ; 0 : il est ouvert. */
export const CAUSES_POUSSEE = Object.freeze({ deja: 1, coupe: 2, plaie: 3, rivale: 4, mur: 5, rentre: 6 });
/** Combien d'épingles gardent leurs distances par les murs seuls (monde.travail.murs) : les trois Appels d'un joueur, et l'ordre d'une rivale. */
const MURS_GARDES = 4;
// ce que la recherche ignore, pour nommer ce qui bouche
const SANS_PLAIE = 1, SANS_RIVALE = 2, SANS_RENTRE = 4;

/** Les tableaux de travail (jamais l'état). `cellules`, `n`, `depart` : le chemin trouvé ; `cause`, `detail` : ce qui le bouche ; `ouvert` : les distances à l'épingle par le passage ouvert,
 * `dOuvert` celle du corps. */
export function installerCheminPoussee(monde) {
  const N = monde.N;
  monde.travail.murs = { mur: new Uint8Array(N), vers: new Int32Array(MURS_GARDES).fill(-1), de: Array.from({ length: MURS_GARDES }, () => new Int32Array(N)), suivant: 0 };
  monde.travail.cheminPoussee = { couche: new Int16Array(N).fill(-1), file: new Int32Array(N), cellules: new Int32Array(CHEMIN_MAX), but: new Int32Array(1), ferme: new Uint8Array(N), moi: new Uint8Array(N), ouvert: new Int32Array(N), n: 0, depart: -1, dCorps: LOIN, dOuvert: LOIN, rentre: false, cause: 0, detail: 0, coeur: -1 };
}

/** Les distances à la cellule c, les murs seuls comptés : calculées une fois, et gardées tant que les murs sont les mêmes. */
export function parLesMurs(monde, c) {
  const G = monde.travail.murs, mur = monde.mur, vu = G.mur;
  let i = 0; while (i < vu.length && vu[i] === mur[i]) i++;
  if (i < vu.length) { vu.set(mur); G.vers.fill(-1); }
  for (let k = 0; k < MURS_GARDES; k++) if (G.vers[k] === c) return G.de[k];
  const k = G.suivant, D = monde.travail.distances, but = monde.travail.cheminPoussee.but; G.suivant = (k + 1) % MURS_GARDES;
  but[0] = c; D.calculer(mur, but, 1); G.de[k].set(D.de); G.vers[k] = c;
  return G.de[k];
}

// la cellule c ferme-t-elle le coin d'un pas de l'organisme `id` ?
function ferme(monde, id, c, sans) { const p = monde.proprio[c]; return monde.mur[c] !== 0 || (p !== 0 && p !== id && (sans & SANS_RIVALE) === 0); }
// le numéro d'un autre organisme qui touche la cellule j (0 : aucun)
function autreAuContact(monde, id, j) {
  const proprio = monde.proprio, voisin = monde.voisin;
  for (let d = 0; d < 8; d++) { const p = proprio[j + voisin[d]]; if (p !== 0 && p !== id) return p; }
  return 0;
}
// le pas de i vers j = i + voisin[d], la k-ième cellule du chemin : est-elle libre pour `org` ?
function pasLibre(monde, org, i, d, k, sans) {
  const id = org.id, j = i + monde.voisin[d], p = monde.proprio[j];
  if (monde.mur[j] !== 0 || (p === id ? (sans & SANS_RENTRE) === 0 || monde.rendue[j] === 0 : p !== 0 && (sans & SANS_RIVALE) === 0)) return false;
  if (ferme(monde, id, i + monde.pasX[d], sans) || ferme(monde, id, i + monde.pasY[d], sans)) return false;
  if ((sans & SANS_PLAIE) === 0 && enPlaie(monde.cicatrice[j], monde.tic) === 1) return false;
  if ((sans & SANS_RIVALE) === 0 && autreAuContact(monde, id, j) !== 0) return false;
  if (org.etatJ2 === undefined || org.etatJ2.souche !== SOUCHE_AZUR) return true;
  const arcs = arcsAzur(monde, id, j);
  return k === 1 ? arcs === 1 && !touchePlusieursCorps(monde, id, j) : arcs === 0;
}

/**
 * Le pas de la cellule i à sa voisine j est-il libre à cet instant, pour la prochaine cellule d'une Poussée de `org` ? Rend sa direction (0 à 7), −1 sinon.
 */
export function directionLibre(monde, org, i, j) {
  const voisin = monde.voisin;
  for (let d = 0; d < 8; d++) if (i + voisin[d] === j) return pasLibre(monde, org, i, d, 1, 0) ? d : -1;
  return -1;
}

// Cherche le chemin de `org` vers la cellule d'où partent les distances `de` (les murs seuls, ou le passage ouvert) : `max` cellules au plus, son bout plus près que le corps
// (étiquette `lab` ; 0 : toutes les cellules reliées) d'au moins `gain`. Rend son nombre de cellules (0 : aucun), et l'écrit dans le travail.
function chercher(monde, org, lab, max, gain, sans, de) {
  const W = monde.travail.cheminPoussee, couche = W.couche, file = W.file, voisin = monde.voisin, liste = org.liste, corps = monde.corps, id = org.id;
  let q = 0, dCorps = LOIN;
  W.n = 0; W.depart = -1;
  for (let a = 0; a < org.n; a++) { const i = liste[a]; if (reliee(monde, id, i) && (lab === 0 || corps[i] === lab) && de[i] < dCorps) dCorps = de[i]; }
  W.dCorps = dCorps;
  if (dCorps >= LOIN) return 0;
  // (une cellule d'où `max` pas ne suffisent plus à gagner `gain` n'est pas suivie : un pas rapproche de 7 au plus)
  const seuil = dCorps - gain;
  for (let a = 0; a < org.n; a++) { const i = liste[a]; if (reliee(monde, id, i) && (lab === 0 || corps[i] === lab) && de[i] - 7 * max <= seuil) { couche[i] = 0; file[q++] = i; } }
  let best = -1, dB = seuil + 1;
  for (let t = 0; t < q; t++) {
    const i = file[t], k = couche[i] + 1;
    if (k > max) break;
    for (let d = 0; d < 8; d++) {
      const j = i + voisin[d], dj = de[j];
      if (couche[j] >= 0 || dj - 7 * (max - k) > seuil || !pasLibre(monde, org, i, d, k, sans)) continue;
      couche[j] = k; file[q++] = j;
      if (dj < dB || (dj === dB && best >= 0 && couche[best] === k && j < best)) { dB = dj; best = j; }
    }
  }
  if (best >= 0) remonter(monde, org, W, best, sans, de === W.ouvert ? de : null);
  for (let t = 0; t < q; t++) couche[file[t]] = -1;
  return W.n;
}
// le chemin, de son bout jusqu'au corps : la même direction tant qu'elle mène à la couche d'avant, sinon un pas droit, sinon la cellule la plus petite. Pour un tour (`de`, le passage
// ouvert), la cellule la plus proche de l'épingle passe d'abord : sans cela il partait du coin opposé du corps, et reculait de deux cellules avant de tourner
function remonter(monde, org, W, bout, sans, de) {
  const couche = W.couche, voisin = monde.voisin;
  let j = bout, dir = -1;
  W.n = couche[bout];
  for (let k = couche[bout]; k > 0; k--) {
    W.cellules[k - 1] = j;
    let v = -1;
    for (let d = 0; d < 8; d++) {
      const i = j - voisin[d];
      if (couche[i] !== k - 1 || !pasLibre(monde, org, i, d, k, sans)) continue;
      const plus = v < 0 || de === null ? 0 : de[i] - de[j - voisin[v]];
      if (v < 0 || plus < 0 || (plus === 0 && (d === dir || (v !== dir && d < 4 && v >= 4)))) v = d;
    }
    dir = v; j -= voisin[v];
  }
  W.depart = j;
}

// une cellule de l'organisme `id` qui tient à un cœur, et qui ne se rétracte pas : un chemin peut en partir
function reliee(monde, id, i) { return monde.proprio[i] === id && monde.tDelie[i] < 0 && monde.rendue[i] === 0; }
// Le passage d'un Relier, depuis celui de ses bouts qui tient au cœur : ses cellules libres à la suite, `max` au plus. Rend leur nombre.
function suivrePassage(monde, org, t, max, sans) {
  const W = monde.travail.cheminPoussee, c = t.chemin, n = c.length, id = org.id;
  const debut = reliee(monde, id, c[0]) ? 0 : n - 1, s = debut === 0 ? 1 : -1;
  W.n = 0; W.depart = -1;
  if (!reliee(monde, id, c[debut])) return 0;
  let k = 0;
  while (k + 1 < n && reliee(monde, id, c[debut + s * (k + 1)])) k++;
  W.depart = c[debut + s * k];
  let i = W.depart;
  for (k++; k < n && W.n < max; k++) {
    const j = c[debut + s * k];
    let d = 0;
    while (d < 8 && i + monde.voisin[d] !== j) d++;
    // (le passage peut longer le corps : la règle d'un seul arc y est celle de l'ordre, pas du chemin)
    if (d === 8 || !pasLibre(monde, org, i, d, W.n + 1, sans)) break;
    W.cellules[W.n++] = j; i = j;
  }
  return W.n;
}
// la cellule i est-elle d'un bras de `id` qui se rétracte ?
function rentre(monde, id, i) { return monde.proprio[i] === id && monde.tDelie[i] < 0 && monde.rendue[i] !== 0; }
// les cellules qui manquent au passage d'un Relier
function manque(monde, id, t) { let m = 0; for (let k = 0; k < t.chemin.length; k++) m += monde.proprio[t.chemin[k]] === id ? 0 : 1; return m; }

/**
 * Le chemin d'une Poussée de `org` vers son épingle `e` : `max` cellules au plus, plus près d'au moins `gain` (chanfrein) que son corps (étiquette `lab`). Rend son
 * nombre de cellules ; le chemin et sa cellule de départ sont dans monde.travail.cheminPoussee. `passage` : l'épingle est un Relier.
 */
export function tracerPoussee(monde, org, e, lab, max, gain, passage) {
  if (passage) return suivrePassage(monde, org, e, max, 0);
  return chercher(monde, org, lab, max, gain, 0, parLesMurs(monde, e.y * monde.L + e.x));
}
// (décision 211 d) la Poussée de `org` contourne-t-elle une rivale qui la bouche ? celle du joueur, là où son Appel va droit (passage.js)
function contourne(monde, org) { return org.id === 1 && appelDroit(monde); }
/**
 * La suite d'une Poussée en cours, quand son chemin ne vaut plus : tracerPoussee ; s'il ne gagne pas `gain` par le passage ouvert et que la Poussée contourne (211 d), le tour ; sans
 * tour non plus, tracerPoussee quand même, comme avant. Sans cela, une Poussée à mi-tour revenait buter sur la rivale dès que son chemin se refaisait.
 */
export function retracerPoussee(monde, org, e, lab, max, gain, passage) {
  if (passage || !contourne(monde, org)) return tracerPoussee(monde, org, e, lab, max, gain, passage);
  const W = monde.travail.cheminPoussee;
  mesurerPassage(monde, org, e, lab);
  const n = tracerPoussee(monde, org, e, lab, max, gain, false);
  if (n > 0 && avance(W, gain)) return n;
  const tour = chercherTour(monde, org, e, lab, max, gain);
  return tour > 0 ? tour : tracerPoussee(monde, org, e, lab, max, gain, false);
}

// (décision 197 b) Les distances à l'épingle `e` par le passage ouvert, dans W.ouvert, et celle du corps (étiquette `lab`), W.dOuvert (LOIN : fermé) : ni mur ni corps d'une
// autre, l'épingle elle-même toujours ouverte (180-1). Justes jusqu'au corps : tout ce qui se compare à lui est plus près que lui.
function mesurerPassage(monde, org, e, lab) {
  const W = monde.travail.cheminPoussee, F = W.ferme, M = W.moi, mur = monde.mur, proprio = monde.proprio, id = org.id, liste = org.liste, c = e.y * monde.L + e.x;
  for (let i = 0; i < F.length; i++) { const p = proprio[i]; F[i] = mur[i] !== 0 || (p !== 0 && p !== id) ? 1 : 0; }
  F[c] = 0; M.fill(0); W.rentre = false;
  for (let a = 0; a < org.n; a++) { const i = liste[a]; if (monde.rendue[i] !== 0) W.rentre = true; if (reliee(monde, id, i) && (lab === 0 || monde.corps[i] === lab)) M[i] = 1; }
  lirePassage(monde, c, 0);
}
function lirePassage(monde, c, marge) { const W = monde.travail.cheminPoussee, D = monde.travail.distances; W.dOuvert = D.jusqua(W.ferme, c, W.moi, marge); W.ouvert.set(D.de); }
// Le tour, après mesurerPassage : un chemin cherché par ce passage. Il peut partir d'une cellule plus loin que le corps, de `max` pas moins `gain` au plus (chercher) : les distances vont jusque là.
function chercherTour(monde, org, e, lab, max, gain) {
  lirePassage(monde, e.y * monde.L + e.x, Math.max(0, DIAGONALE * max - gain));
  return chercher(monde, org, lab, max, gain, 0, monde.travail.cheminPoussee.ouvert);
}
// Le bout du chemin trouvé est-il plus près de l'épingle que le corps d'au moins `gain`, par ce passage ? Faux s'il est fermé.
function avance(W, gain) { return W.dOuvert < LOIN && W.dOuvert - W.ouvert[W.cellules[W.n - 1]] >= gain; }

/**
 * Juge une Poussée avant de la payer (182 b) : tracerPoussee, puis, sans chemin utile (`gain` par le passage ouvert, 197 b), ce qui le bouche dans `cause`
 * (CAUSES_POUSSEE) et `detail` : le tic où la plaie se referme, ou le numéro de la rivale ; une rivale seule, le tour d'abord (211 d). Rend le nombre de cellules du chemin.
 */
export function jugerChemin(monde, org, e, lab, max, gain, passage) {
  const W = monde.travail.cheminPoussee, C = CAUSES_POUSSEE, id = org.id;
  W.cause = 0; W.detail = 0;
  // (un passage plus court que `gain` se pousse en entier)
  const murs = passage ? null : parLesMurs(monde, e.y * monde.L + e.x), manquent = passage ? manque(monde, id, e) : 0, assez = manquent < 3 ? manquent : 3;
  // (un chemin qui passe outre les rivales n'a pas à gagner par le passage qu'elles laissent ; sans bras qui se rétracte, passer outre lui serait la recherche qui vient d'échouer)
  const essai = sans => (passage ? suivrePassage(monde, org, e, max, sans) >= assez && W.n > 0 : (sans !== SANS_RENTRE || W.rentre) && chercher(monde, org, lab, max, gain, sans, murs) > 0 && ((sans & SANS_RIVALE) !== 0 || avance(W, gain)));
  if (!passage) mesurerPassage(monde, org, e, lab);
  const n = passage ? suivrePassage(monde, org, e, max, 0) : chercher(monde, org, lab, max, gain, 0, murs);
  if (n > 0 && n >= assez && (passage || avance(W, gain))) return n;
  if (passage) {
    if (manquent === 0) W.cause = C.deja;
    else if (W.depart < 0) W.cause = rentre(monde, id, e.chemin[0]) || rentre(monde, id, e.chemin[e.chemin.length - 1]) ? C.rentre : C.coupe;
  } else if (W.dCorps < gain) W.cause = C.deja;
  else {
    // (197 b) un reste coupé, plus près par ce passage ; du même côté d'une rivale que le corps, c'est elle qui bouche. Avant : plus près, murs seuls comptés
    const liste = org.liste;
    for (let a = 0; a < org.n; a++) { const i = liste[a]; if (monde.tDelie[i] >= 0 && W.ouvert[i] < W.dOuvert) W.cause = C.coupe; }
  }
  if (W.cause === 0) {
    if (essai(SANS_RENTRE)) W.cause = C.rentre;
    else if (essai(SANS_RENTRE | SANS_PLAIE)) { W.cause = C.plaie; W.detail = finDesPlaies(monde, W); }
    else if (essai(SANS_RENTRE | SANS_PLAIE | SANS_RIVALE)) {
      W.cause = C.rivale; W.detail = premiereRivale(monde, id, W, murs);
      // (211 d) elle seule bouche : le tour, s'il gagne autant
      if (!passage && contourne(monde, org) && chercherTour(monde, org, e, lab, max, gain) > 0) { W.cause = 0; W.detail = 0; return W.n; }
    }
    else W.cause = C.mur;
  }
  W.n = 0;
  return 0;
}
// le tic où la dernière plaie du chemin se referme
function finDesPlaies(monde, W) {
  let fin = 0;
  for (let k = 0; k < W.n; k++) { const c = monde.cicatrice[W.cellules[k]]; if (enPlaie(c, monde.tic) === 1) { const f = monde.tic + ((c - monde.tic) & 0xffff); if (f > fin) fin = f; } }
  return fin;
}
// la première rivale sur le chemin, ou à son contact ; sinon, au-delà de son bout, la première sur le plus court chemin vers l'épingle, ou qui en ferme un coin
function premiereRivale(monde, id, W, de) {
  for (let k = 0; k < W.n; k++) { const j = W.cellules[k], p = monde.proprio[j], q = p !== 0 && p !== id ? p : autreAuContact(monde, id, j); if (q !== 0) return q; }
  for (let i = W.cellules[W.n - 1]; de[i] > 0;) {
    let v = 0;
    while (v < 8 && (de[i + monde.voisin[v]] !== de[i] - (v < 4 ? PAS : DIAGONALE) || monde.mur[i + monde.pasX[v]] !== 0 || monde.mur[i + monde.pasY[v]] !== 0)) v++;
    if (v === 8) return 0;
    const j = i + monde.voisin[v], a = monde.proprio[j], b = monde.proprio[i + monde.pasX[v]], c = monde.proprio[i + monde.pasY[v]];
    if (a !== 0 && a !== id) return a;
    if (b !== 0 && b !== id) return b;
    if (c !== 0 && c !== id) return c;
    i = j;
  }
  return 0;
}
