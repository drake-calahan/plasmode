// PLASMODE v2 — les objectifs des lieux et goal() (cahier du jalon 2, § 3.10.9 ; lot L, tâche 2 du § 7.7).
//
// goal(monde, o) rend { id, avancement, progres, cible } : id de OBJECTIFS (trame-format.js ; 6 pour le duel, hors de la
// trame), avancement de 0 à 1 (1 : victoire), progres et cible du champ 14 (flocons : tenus et n ; les autres :
// floor(1 000 × avancement) et 1 000, § 3.5). Il se calcule sur l'état présent, sans rien changer ; l'étape des objectifs
// (regle.js) décide victoire et défaite aux évaluations (tics ≡ 0 mod 10) et range le progrès dans l'état déclaré.
// estimerAvancement(lieu, etat, commande, H) est l'avancement estimé à H pouls si la commande est jouée (l'expert, § 2.2).
//
// Les types (§ 3.10.9 ; Choix pour les formules d'avancement, règles exactes pour la victoire et la défaite) :
// - 1 flocons (Éveil) : flocons tenus hors `exclus`/n, comme au J1 (la règle reste celle de regle.js).
// - 2 relie (Le détour) : fenêtres [t_p + 1, t_p + duree] pour chaque t_p de `prelevements` ; à chaque évaluation d'une
//   fenêtre, le gisement `gisement` doit être tenu (définition du J1), sinon défaite cause 4 (objectifManque) ; victoire à
//   la dernière évaluation de la dernière fenêtre (5 510 au Détour). Avancement 0,25·[tenu] avant que la première
//   fenêtre soit passée, 0,5 + 0,25·[tenu] ensuite, 1 à la victoire. Avec `une` (décision 87 b), une évaluation tenue suffit
//   à chaque fenêtre, dont la victoire et la défaite se disent à la dernière évaluation (6 290 au Détour). Avec `suite`
//   (décision 226 a : 200 tics au Détour), la victoire se dit dès que le gisement a été tenu autant de tics de suite dans la
//   dernière fenêtre ; l'avancement estimé à H pouls ne la voit pas venir (0,75 jusqu'à elle).
// - 3 rivale (Premier contact ; décisions 19 et 20) : max(1 − c_A/c_A0 ; 0,1·E + 0,1·C + 0,6·min(1 ; m/6) ; h), borné à 1,
//   c_A les cellules d'Azur (le premier organisme de la souche `souche`), c_A0 leur pic dans le lieu (relevé à chaque tic
//   par l'étape des objectifs, état déclaré etatObjectif.pic), m le plus grand compte de merci d'un cœur d'Azur envers le
//   joueur (monde.etatJ2.mercis), h = 1 si Azur est épargnée (etatJ2.epargnee), sinon max(0 ; H_A)/3. E et C : brecheE et
//   brecheC (coupe.js), remis à 0 à l'entrée du lieu (installerLieu). Victoire à une évaluation si Azur n'a plus de
//   cellule vivante, plus un cœur vivant (décision 176 du J3, sansCoeur ; un cœur provisoire compte), ou si elle est épargnée.
// - 4 tenir (La lampe) : 1 − d/d0, d la distance du § 0 (chanfrein 5-7 à b = 0, murs et cellules étrangères bloquants,
//   pas diagonal fermé par un coin bloqué) des cellules du joueur au centre du gisement `gisement`, d0 la même au
//   chargement (etatObjectif.d0, en unités de chanfrein) ; borné à [0 ; 1]. Victoire si ce gisement est tenu à une
//   évaluation ; avec `apres` (décision 88 c : 4 200 à La lampe, la fin de la première lampe), à une évaluation du tic
//   `apres` ou plus tard (tenu avant, l'avancement s'arrête à 999 millièmes). Avec `toucher` (décision 63 c du J3 : 6 à
//   La lampe, le garde-manger F6), la victoire demande en plus que ce gisement ait été touché une fois au moins, à une
//   évaluation, par une cellule du joueur reliée à un cœur non provisoire (etatObjectif.touche, 0 puis 1 ; tenu sans lui,
//   999 millièmes) ; l'avancement reste celui de tenir.
// - 5 ouvrage (place de référence) : 0,5 × min(1 ; pôles reliés/pôles) + 0,25·[Fragilité ≤ 0,5] + 0,25·[Longueur ≤ L*],
//   pôles reliés = la mesure gisementsRelies du tableau de bord (structures/tableau.js), pôles = `n`, L* =
//   longueurCible10/10 (monde.etatJ2.lieu) ; une mesure indéfinie (−1, ou avant la première passe) ne tient pas. Victoire
//   quand les trois tiennent (tous les pôles reliés) à chacune des 180 évaluations d'une ronde (tics 1 800·r à
//   1 800·r + 1 790 ; Choix : rondes alignées sur celles de l'observateur), au tic de la dernière (etatObjectif.serie :
//   évaluations tenues dans la ronde, −1 quand la ronde a manqué).
// - 6 duel (scène duelMiroir ; goal et estimerAvancement seulement, la scène n'a pas de règle de lieu) : Σ m de o /
//   (Σ m de o + Σ m des autres) ; 1 quand les autres n'ont plus de cellule.
//
// Sans allocation au tic : l'évaluation (une fois par seconde, donc longtemps interprétée) ne calcule qu'en entiers :
// millièmes par quotient entier sans division (milliemes), mesures du tableau de bord lues par mots de 16 bits (décision
// 60), distance par le calcul entier de distances.js. goal() et estimerAvancement, appelés hors du tic (expert, écran),
// rendent des nombres à virgule.

import { OBJECTIFS } from '../trame-format.js';
import { creerDistances, PAS, LOIN } from '../distances.js';
import { E_INIT, E_TB, M, entierEtat, negatifEtat } from '../structures/etat.js';
import { COUPE } from '../coupe.js';
import { DONNEES_RIVALES } from '../rivales/donnees.js';
import { ouverte } from '../monde.js';
import { aMerci, assiegee, choixAttendu, siegeSansBreche } from '../traiter.js';
import { brancheRendre } from '../rendre.js';
import { estActeII, declarerActeII, preparerActeII, evaluerActeII, avancementActeII, estimerActeII } from './objectifs-acte2.js';

/** Évaluations d'une ronde (1 800 tics, une évaluation tous les 10 tics). */
export const EVALUATIONS_RONDE = 180;
const RONDE = 1800;
/** Vitesse de front des estimateurs (cellules par pouls ; donnée des rivales, § 3.10.8). */
const V = DONNEES_RIVALES.estimateurs.v;
const ID_DUEL = 6;
const PETIT_BOUT = new Uint8Array(new Uint16Array([1]).buffer)[0] === 1, W3 = PETIT_BOUT ? 3 : 0, W2 = PETIT_BOUT ? 2 : 1, W1 = PETIT_BOUT ? 1 : 2, W0 = PETIT_BOUT ? 0 : 3;

// --------------------------------------------------------------------------------------------- entiers sans virgule

/** ⌊1 000·p/q⌋ pour des entiers 0 ≤ p ≤ q, q > 0, sans division (dichotomie : aucun nombre à virgule). */
export function milliemes(p, q) {
  if (p <= 0 || q <= 0) return 0;
  if (p >= q) return 1000;
  let bas = 0, haut = 1000, cible = 1000 * p;
  while (haut - bas > 1) { const m = (bas + haut) >> 1; if (m * q <= cible) bas = m; else haut = m; }
  return bas;
}

// les mots de 16 bits du nombre x (pour comparer un décimal positif de l'état des structures sans le lire en boîte)
function motsDe(x) {
  const f = new Float64Array([x]), w = new Uint16Array(f.buffer);
  return [w[W3], w[W2], w[W1], w[W0]];
}
// 1 si l'élément i (vue en mots v) est un nombre positif ou nul, au plus le seuil de mots s ; 0 sinon (négatif, dont −1
// des mesures indéfinies, plus grand, NaN). L'ordre des mots d'un décimal positif est celui des valeurs.
function auPlusMots(v, i, s) {
  const b = 4 * i, h = v[b + W3];
  if ((h & 0x8000) !== 0) return 0;
  if (h !== s[0]) return h < s[0] ? 1 : 0;
  const a2 = v[b + W2]; if (a2 !== s[1]) return a2 < s[1] ? 1 : 0;
  const a1 = v[b + W1]; if (a1 !== s[2]) return a1 < s[2] ? 1 : 0;
  return v[b + W0] <= s[3] ? 1 : 0;
}

// ----------------------------------------------------------------------------------------------- travail et état

// tableaux de travail des objectifs (alloués à l'installation du lieu, ou au premier appel hors du tic)
function travail(monde) {
  const T = monde.travail;
  let X = T.objectifs;
  if (X && X.N === monde.N) return X;
  X = T.objectifs = {
    N: monde.N, calc: creerDistances(monde.L, monde.H), bloque: new Uint8Array(monde.N),
    vu: new Int32Array(monde.N), file: new Int32Array(monde.N), gen: 0, ote: new Uint8Array(monde.N), branche: new Int32Array(monde.N),
    vue: null, vueDe: null, motsFragilite: motsDe(0.5), motsLongueur: motsDe(3.5), longueur10: 35,
  };
  return X;
}

// (décision 176 du J3) plus un cœur vivant : le joueur perd ainsi (regle.js), une rivale est vaincue ainsi ; avant, il fallait que toutes ses
// cellules fondent, et la partie se perdait au temps. Un cœur provisoire compte : c'est tout ce qui lui reste.
export function sansCoeur(org) {
  const cs = org.etat.coeurs;
  for (let h = 0; h < cs.length; h++) if (cs[h].cellule >= 0) return false;
  return true;
}
/** Le premier organisme (2 et suivants) de la souche s, ou null. */
function organismeDeSouche(monde, s) {
  const O = monde.organismes;
  for (let q = 2; q < O.length; q++) if (O[q] && O[q].etatJ2 && O[q].etatJ2.souche === s) return O[q];
  return null;
}

// la rivale visée (ou null) est-elle vaincue : partie, sans cellule, épargnée, ou sans cœur vivant
const vaincue = az => az === null || az.n === 0 || az.etatJ2.epargnee === true || sansCoeur(az);
/**
 * (Décision 262) L'objectif du lieu à 0:00, sous l'objectif rivale : 1, la rivale visée est vaincue et l'évaluation (tic ≡ 0) ne l'a pas encore lu ; 2, le joueur a l'un de ses cœurs à sa merci depuis 0:00 (tic `t`) ou avant, et peut
 * encore choisir ; 0 sinon, et sous tout autre objectif. N'écrit rien.
 */
export function objectifAZero(monde, L, t) {
  const o = L.objectif; if (o === null || o.type !== 'rivale') return 0;
  const az = organismeDeSouche(monde, o.souche); return vaincue(az) ? 1 : choixAttendu(monde, az.id, t) ? 2 : 0;
}

/**
 * L'objectif déclaré d'un type du J2 (relie, rivale, tenir, ouvrage), copié des données du lieu ; les flocons gardent la
 * forme du J1 (regle.js, objectifDeclare).
 */
export function declarerObjectif(o) {
  // les six types de l'acte II (J3-62 ; objectifs-acte2.js)
  if (estActeII(o.type)) return declarerActeII(o);
  const r = { type: o.type, exclus: (o.exclus ?? []).slice() };
  if (o.n !== undefined) r.n = o.n;
  if (o.type === 'relie') { r.gisement = o.gisement; r.prelevements = o.prelevements.slice(); r.duree = o.duree; if (o.une === true) r.une = true; if (o.suite !== undefined) r.suite = o.suite; }
  else if (o.type === 'rivale') { r.souche = o.souche ?? 2; r.breche = o.breche ? { x0: o.breche.x0, y0: o.breche.y0, x1: o.breche.x1, y1: o.breche.y1 } : null; if (o.siege !== undefined) r.siege = o.siege; }
  else if (o.type === 'tenir') { r.gisement = o.gisement; if (o.apres !== undefined) r.apres = o.apres; if (o.toucher !== undefined) r.toucher = o.toucher; }
  return r;
}

/**
 * À l'entrée du lieu (installerLieu) : brecheE et brecheC remis à 0, puis l'état neuf de l'objectif, déclaré dans
 * etatObjectif (instantané, empreinte) : pic (rivale), d0 (tenir), serie (ouvrage), vu (relie : la dernière fenêtre tenue,
 * −1 ; décision 87 b). Les flocons n'en ont aucun.
 */
export function preparerObjectif(monde, L) {
  if (monde.etatJ2 !== undefined) { monde.etatJ2.brecheE = 0; monde.etatJ2.brecheC = 0; }
  const o = L.objectif; if (o === null || o.type === 'flocons') return;
  const X = travail(monde), E = L.etatObjectif;
  if (estActeII(o.type)) { preparerActeII(monde, L); return; }
  if (o.type === 'relie') E.vu = -1;
  else if (o.type === 'rivale') { const az = organismeDeSouche(monde, o.souche); E.pic = az === null ? 0 : az.n; }
  else if (o.type === 'tenir') { E.d0 = distanceAuGisement(monde, 1, o.gisement + 1, 0); if (o.toucher !== undefined) E.touche = 0; }
  else if (o.type === 'ouvrage') {
    E.serie = 0;
    const l10 = monde.etatJ2 !== undefined ? monde.etatJ2.lieu.longueurCible10 : 35;
    X.longueur10 = l10; X.motsLongueur = motsDe(l10 / 10);
  }
}

// ------------------------------------------------------------------------------------------------- étape du tic

/** À chaque tic (étape des objectifs, issue en cours) : le pic des cellules d'Azur (objectif rivale). */
export function suivreObjectif(monde, L) {
  const o = L.objectif;
  if (o === null || o.type !== 'rivale') return;
  const az = organismeDeSouche(monde, o.souche);
  if (az !== null && az.n > L.etatObjectif.pic) L.etatObjectif.pic = az.n;
}

/**
 * L'évaluation d'un objectif du J2 (tic ≡ 0), après le compte des flocons tenus (regle.js : L.gisements.tenu, et sa copie
 * entière monde.travail.lieuTenu, lue ici : un élément du tableau tenu, de type décimal, se lit en boîte tant que
 * l'évaluation est interprétée, et un progrès calculé dessus devenait décimal, si bien que les trois champs de
 * etatObjectif se lisaient ensuite en boîte, eux aussi) : range le
 * progrès (millièmes) et rend 1 pour une victoire, 2 pour une défaite « objectif manqué », 0 sinon. En entiers seulement.
 */
export function evaluerObjectif(monde, L, org) {
  const o = L.objectif, t = o.type, tic = monde.tic, E = L.etatObjectif;
  // (les types de l'acte II rendent aussi le code de leur cause de perte, 4 à 9 : objectifs-acte2.js)
  if (estActeII(t)) return evaluerActeII(monde, L, org);
  let progres = 0, issue = 0;
  if (t === 'relie') {
    const tenu = monde.travail.lieuTenu[o.gisement + 1];
    const f = fenetre(o, tic), derniere = derniereEvaluation(o, o.prelevements.length - 1);
    if (o.une === true) {
      // décision 87 (b) : une évaluation tenue suffit à la fenêtre ; à sa dernière évaluation, défaite si aucune
      if (f >= 0 && tenu !== 0) E.vu = f;
      if (f >= 0 && tic === derniereEvaluation(o, f)) issue = E.vu !== f ? 2 : tic === derniere ? 1 : 0;
      // décision 226 (a) : tenu `suite` tics de suite dans la dernière fenêtre, gagné tout de suite (depuisSuite lit E avant qu'il change)
      if (issue === 0 && tenu !== 0) { const t0 = depuisSuite(o, E, tic, millièmesRelie(o, tic, tenu)); if (t0 >= 0 && tic - t0 >= o.suite) issue = 1; }
    } else if (f >= 0 && tenu === 0) issue = 2;
    else if (tic === derniereEvaluation(o, f) && f === o.prelevements.length - 1 && tic === derniere) issue = 1;
    progres = issue === 1 ? 1000 : millièmesRelie(o, tic, tenu);
  } else if (t === 'rivale') {
    const az = organismeDeSouche(monde, o.souche);
    if (vaincue(az)) { issue = 1; progres = 1000; }
    else progres = milliemesRivale(monde, L, org.id, az);
  } else if (t === 'tenir') {
    // (décision 88 c : avec `apres`, le flocon tenu ne gagne qu'à partir de ce tic ; tenu avant, l'avancement s'arrête à
    // 999 millièmes)
    // (décision 63 c : avec `toucher`, le fait « touché » — une cellule du joueur reliée à un cœur non provisoire sur le
    // gisement `toucher`, compte de l'évaluation, monde.travail.lieuCompte — est gardé dans etatObjectif.touche et reste ;
    // tenu sans lui, l'avancement s'arrête aussi à 999 millièmes)
    if (o.toucher !== undefined && E.touche !== 1 && monde.travail.lieuCompte[o.toucher + 1] > 0) E.touche = 1;
    const tenu = monde.travail.lieuTenu[o.gisement + 1] !== 0, touche = o.toucher === undefined || E.touche === 1;
    if (tenu && touche && (o.apres === undefined || tic >= o.apres)) { issue = 1; progres = 1000; }
    else if (tenu) progres = 999;
    else progres = milliemesTenir(E.d0, distanceAuGisement(monde, org.id, o.gisement + 1, 0));
  } else if (t === 'ouvrage') {
    const X = travail(monde), S = org.structEtat;
    let relies = 0, cf = 0, cl = 0;
    if (S !== undefined && S !== null) {
      const v = vueDe(X, S);
      if (entierEtat(v, S, E_INIT) !== 0) {
        relies = negatifEtat(v, E_TB + M.gisementsRelies) ? 0 : entierEtat(v, S, E_TB + M.gisementsRelies);
        cf = auPlusMots(v, E_TB + M.fragilite, X.motsFragilite); cl = auPlusMots(v, E_TB + M.longueur, X.motsLongueur);
      }
    }
    const n = o.n, r = relies > n ? n : relies;
    progres = (milliemes(r, n) >> 1) + 250 * cf + 250 * cl;
    if (tic % RONDE === 0) E.serie = 0;
    const tient = (r >= n ? 1 : 0) & cf & cl;
    if (E.serie >= 0) E.serie = tient === 1 ? E.serie + 1 : -1;
    if (E.serie >= EVALUATIONS_RONDE) { issue = 1; progres = 1000; }
  }
  if (E.progres !== progres || E.depuis < 0) E.depuis = tic;
  E.progres = progres; E.compte++;
  return issue;
}

// la vue en mots de l'état des structures S, gardée tant que S est le même tableau
function vueDe(X, S) {
  if (X.vueDe !== S) { X.vueDe = S; X.vue = new Uint16Array(S.buffer, S.byteOffset, 4 * S.length); }
  return X.vue;
}

// ---------------------------------------------------------------------------------------------------- relie

// première et dernière évaluation (multiples de 10) de la fenêtre k : [t_p + 1, t_p + duree]
const premiereEvaluation = (o, k) => { const a = o.prelevements[k] + 1; return a + ((10 - (a % 10)) % 10); };
function derniereEvaluation(o, k) { if (k < 0) return -1; const b = o.prelevements[k] + o.duree; return b - (b % 10); }
// la fenêtre qui contient l'évaluation du tic t, ou −1
function fenetre(o, t) {
  for (let k = 0; k < o.prelevements.length; k++) if (t >= premiereEvaluation(o, k) && t <= derniereEvaluation(o, k)) return k;
  return -1;
}
// fenêtres passées au tic t (leur dernière évaluation faite)
function passees(o, t) { let n = 0; for (let k = 0; k < o.prelevements.length; k++) if (derniereEvaluation(o, k) <= t) n++; return n; }
/**
 * (Décision 226 a) Le tic depuis lequel le gisement est tenu de suite dans la dernière fenêtre, au tic `t` d'une évaluation tenue de progrès `p` ; −1 hors de cette fenêtre, ou sans `suite`. L'état ne porte
 * rien de plus : le progrès vaut 750 tenu et 500 perdu, `depuis` est le tic où il a pris sa valeur, et ce qui était tenu avant la coupe ne compte pas.
 */
function depuisSuite(o, E, t, p) {
  const k = o.prelevements.length - 1; if (o.suite === undefined || fenetre(o, t) !== k) return -1;
  const debut = premiereEvaluation(o, k); return E.progres !== p || E.depuis < 0 ? t : E.depuis > debut ? E.depuis : debut;
}
/** (Décision 226 a) La fin que l'écran compte au tic `t` : celle du lieu, ou, tenu dans la dernière fenêtre, le tic où sa suite gagnerait, si c'est plus tôt ; gagné, celui de la victoire. */
export function finObjectif(L, t) {
  const o = L.objectif, E = L.etatObjectif; if (o === null || o.type !== 'relie' || o.suite === undefined || E.progres < 750) return L.fin;
  if (E.progres === 1000) return E.depuis;
  const t0 = depuisSuite(o, E, t - (t % 10), 750), fin = t0 + o.suite; return t0 >= 0 && fin < L.fin ? fin : L.fin;
}
function millièmesRelie(o, t, tenu) { return passees(o, t) >= 1 ? 500 + 250 * tenu : 250 * tenu; }

// ---------------------------------------------------------------------------------------------------- rivale

// le plus grand compte de merci d'un cœur de az envers l'attaquant o
function compteMerci(monde, az, o) {
  const Mc = monde.etatJ2.mercis; let m = 0;
  for (let a = 0; a < Mc.length; a++) { const l = Mc[a]; if (l.org === az.id && l.attaquant === o && l.compte > m) m = l.compte; }
  return m;
}
function milliemesRivale(monde, L, o, az) {
  const c = az.n, c0 = L.etatObjectif.pic > c ? L.etatObjectif.pic : c;
  const t1 = milliemes(c0 - c, c0);
  const m = compteMerci(monde, az, o), J = monde.etatJ2;
  const t2 = 100 * J.brecheE + 100 * J.brecheC + 100 * (m > 6 ? 6 : m);
  const H = az.humeur[0], h = az.etatJ2.epargnee === true ? 1000 : H <= 0 ? 0 : milliemes(H, 3);
  let p = t1 > t2 ? t1 : t2; if (h > p) p = h;
  return p > 1000 ? 1000 : p;
}
// la formule de l'objectif 3, en nombres à virgule
function avancementRivale(c, c0, E, C, m, H, epargnee) {
  if (c === 0 || epargnee) return 1;
  const t1 = c0 > 0 && c < c0 ? 1 - c / c0 : 0;
  const t2 = 0.1 * E + 0.1 * C + 0.6 * Math.min(1, m / 6);
  const h = H <= 0 ? 0 : H / 3;
  return Math.min(1, Math.max(t1, t2, h));
}

// ---------------------------------------------------------------------------------------------------- tenir

/**
 * La distance du § 0 (chanfrein 5-7, b = 0 ; unités : 5 par pas droit) des cellules de l'organisme o au centre du
 * gisement g (numéro du monde) ; murs et cellules des autres organismes bloquants (`vus` = 1 : seulement celles que o a
 * révélées, pour l'expert). LOIN si aucune cellule de o n'est atteinte. Laisse le champ des distances depuis le centre
 * dans le travail (calc.de).
 */
function distanceAuGisement(monde, o, g, vus) {
  const G = monde.etat.gisements[g];
  return distanceA(monde, o, G.y * monde.L + G.x, vus);
}
function distanceA(monde, o, cible, vus, avecOte = false) {
  const X = travail(monde), bloque = X.bloque, mur = monde.mur, proprio = monde.proprio, N = monde.N;
  const org = monde.organismes[o], rev = org.revele;
  // (vus = 1 : une cellule cachée à o n'est pas lue, elle ne bloque pas ; ses propres cellules lui sont révélées)
  for (let i = 0; i < N; i++) { const p = vus === 0 || rev[i] !== 0 ? proprio[i] : 0; bloque[i] = mur[i] !== 0 || (p !== 0 && p !== o) ? 1 : 0; }
  X.file[0] = cible;
  X.calc.calculer(bloque, X.file, 1);
  const de = X.calc.de, liste = org.liste;
  let d = LOIN;
  const ote = X.ote;
  for (let a = 0; a < org.n; a++) { const i = liste[a], x = de[i]; if (x < d && !(avecOte && ote[i] !== 0)) d = x; }
  return d;
}
function milliemesTenir(d0, d) {
  if (d >= LOIN || d0 <= 0 || d0 >= LOIN || d >= d0) return 0;
  return milliemes(d0 - d, d0);
}
const avancementTenir = (d0, d) => (d >= LOIN || d0 <= 0 || d0 >= LOIN ? 0 : Math.min(1, Math.max(0, 1 - d / d0)));

// -------------------------------------------------------------------------------------------------- tenu, vivant

/**
 * Le gisement g (numéro du monde) est-il tenu par o, sur l'état présent : au moins 8 cellules de o sur g non vide,
 * reliées par des pas ouverts entre cellules de o à un cœur non provisoire (définition du J1, regle.js) ; les cellules
 * marquées dans X.ote ne comptent pas (zone d'un prélèvement estimé).
 */
function tenuVivant(monde, o, g, avecOte) {
  const X = travail(monde), org = monde.organismes[o], { proprio, voisin, gisement } = monde, vu = X.vu, file = X.file, ote = X.ote;
  const G = monde.etat.gisements[g];
  if (G === undefined || G.epuise || !(G.reste > 0)) return 0;
  X.gen = X.gen >= 0x3fffffff ? 1 : X.gen + 1;
  if (X.gen === 1) vu.fill(0);
  const gen = X.gen;
  let debut = 0, fin = 0, n = 0;
  const cs = org.etat.coeurs;
  for (let h = 0; h < cs.length; h++) {
    const c = cs[h].cellule;
    if (cs[h].provisoire !== 0 || c < 0 || proprio[c] !== o || vu[c] === gen || (avecOte && ote[c] !== 0)) continue;
    vu[c] = gen; file[fin++] = c;
  }
  while (debut < fin) {
    const i = file[debut++];
    if (gisement[i] === g) n++;
    for (let d = 0; d < 8; d++) {
      const j = i + voisin[d];
      // (le pas d'abord : une voisine par un pas ouvert d'une cellule de o lui est révélée ; l'expert ne lit rien de caché)
      if (vu[j] === gen || !ouverte(monde, i, d) || proprio[j] !== o || (avecOte && ote[j] !== 0)) continue;
      vu[j] = gen; file[fin++] = j;
    }
  }
  return n >= 8 ? 1 : 0;
}

// ------------------------------------------------------------------------------------------------------ goal()

/**
 * L'objectif de l'organisme o (1 par défaut) : `{ id, avancement, progres, cible }` (voir l'en-tête). `objectif` : celui
 * du lieu par défaut ; { type : 'duel' } pour la scène duelMiroir, qui n'en déclare pas. Ne change rien au monde.
 */
export function goal(monde, o = 1, objectif = undefined) {
  const L = monde.etat.lieu ?? null;
  const ob = objectif !== undefined ? objectif : L !== null ? L.objectif : null;
  if (ob === null || ob === undefined) return { id: 0, avancement: 0, progres: 0, cible: 0 };
  const a = avancementDe(monde, L, ob, o);
  if (ob.type === 'flocons') {
    const n = ob.n ?? 0, p = L !== null ? L.etatObjectif.progres : 0;
    return { id: OBJECTIFS.flocons, avancement: a, progres: p, cible: n };
  }
  const id = ob.type === 'duel' ? ID_DUEL : OBJECTIFS[ob.type] ?? 0;
  return { id, avancement: a, progres: progresDe(monde, L, ob, o, a), cible: 1000 };
}

// le progrès en millièmes, le même que l'évaluation range (entiers), sauf pour le duel (floor de l'avancement)
function progresDe(monde, L, ob, o, a) {
  if (a >= 1) return 1000;
  const org = monde.organismes[o];
  switch (ob.type) {
    case 'relie': return millièmesRelie(ob, monde.tic, tenuVivant(monde, o, ob.gisement + 1, false));
    case 'rivale': { const az = organismeDeSouche(monde, ob.souche ?? 2); return az === null ? 1000 : milliemesRivale(monde, L, o, az); }
    case 'tenir': return milliemesTenir(L.etatObjectif.d0, distanceAuGisement(monde, o, ob.gisement + 1, 0));
    case 'ouvrage': { const s = mesuresOuvrage(monde, org, ob); return (milliemes(Math.min(s.relies, ob.n), ob.n) >> 1) + 250 * s.cf + 250 * s.cl; }
    default: return Math.floor(1000 * a);
  }
}

// les trois mesures de l'ouvrage, sur l'état présent (hors du tic : lecture directe)
function mesuresOuvrage(monde, org, ob) {
  void ob;
  const S = org ? org.structEtat : null;
  if (S === undefined || S === null || S[E_INIT] === 0) return { relies: 0, cf: 0, cl: 0, fr: -1, lg: -1, l10: 35 };
  const fr = S[E_TB + M.fragilite], lg = S[E_TB + M.longueur], r = S[E_TB + M.gisementsRelies];
  const l10 = monde.etatJ2 !== undefined ? monde.etatJ2.lieu.longueurCible10 : 35;
  return { relies: r > 0 ? r : 0, cf: fr >= 0 && fr <= 0.5 ? 1 : 0, cl: lg >= 0 && lg <= l10 / 10 ? 1 : 0, fr, lg, l10 };
}

function avancementDe(monde, L, ob, o) {
  const issue = L !== null ? L.issue : null;
  if (issue !== null && issue.etat === 'gagne' && ob === L.objectif) return 1;
  const org = monde.organismes[o];
  switch (ob.type) {
    case 'flocons': { const n = ob.n ?? 0; return n > 0 && L !== null ? Math.min(1, L.etatObjectif.progres / n) : 0; }
    case 'relie': return millièmesRelie(ob, monde.tic, tenuVivant(monde, o, ob.gisement + 1, false)) / 1000;
    case 'rivale': {
      const az = organismeDeSouche(monde, ob.souche ?? 2);
      if (az === null) return 1;
      const c0 = Math.max(L !== null && L.etatObjectif.pic !== undefined ? L.etatObjectif.pic : az.n, az.n);
      return avancementRivale(az.n, c0, monde.etatJ2.brecheE, monde.etatJ2.brecheC, compteMerci(monde, az, o), az.humeur[0], az.etatJ2.epargnee === true);
    }
    case 'tenir': return avancementTenir(L.etatObjectif.d0, distanceAuGisement(monde, o, ob.gisement + 1, 0));
    case 'ouvrage': { const s = mesuresOuvrage(monde, org, ob); return Math.min(1, 0.5 * Math.min(1, s.relies / ob.n) + 0.25 * s.cf + 0.25 * s.cl); }
    case 'duel': return avancementDuel(monde, o, 0, 0);
    default: return estActeII(ob.type) ? avancementActeII(monde, L, ob) : 0;
  }
}

// Σ m de o / (Σ m de o + Σ m des autres) ; `ajoutO`, `ajoutAutres` : matière estimée en plus
function avancementDuel(monde, o, ajoutO, ajoutAutres) {
  const O = monde.organismes, m = monde.m;
  let so = ajoutO, sa = ajoutAutres, autres = 0;
  for (let q = 1; q < O.length; q++) {
    const org = O[q]; if (!org) continue;
    let s = 0; for (let a = 0; a < org.n; a++) s += m[org.liste[a]];
    if (q === o) so += s; else { sa += s; autres += org.n; }
  }
  if (autres === 0) return 1;
  return so + sa > 0 ? Math.max(0, Math.min(1, so / (so + sa))) : 0;
}

// --------------------------------------------------------------------------------------------- estimerAvancement

/**
 * L'avancement de goal() estimé à H pouls si `commande` est jouée maintenant (null : ne rien faire), pour l'expert (§ 2.2 :
 * ΔA = estimerAvancement(c) − estimerAvancement(rien)). `lieu` : l'état du lieu (monde.etat.lieu) ou un objet
 * { objectif } (le duel) ; null : celui du monde. `etat` : le monde, lu sans rien y changer. Choix des estimations (§ 3.10.9
 * laisse les formules au cahier) : un Appel (appeler, remplacer) ou une Poussée sur une épingle rapproche le front de sa
 * cible de v cellules par pouls (2v sous la Poussée), v = 3 (données des rivales), sans dépasser la cible ; l'effet daté
 * des interventions annoncées est compté dans l'horizon : prélèvement du scalpel sur sa zone (relie), lampe annoncée
 * (tenir : l'avance des pouls qui suivent son effet est réduite de moitié), chute d'un pont entaillé au coup suivant et
 * drapeaux E et C de la brèche (rivale). Les cellules des autres organismes ne bloquent que là où o les voit.
 * `prises` (décision 75 b) : pour une Morsure sur la rivale, les cellules qu'elle prendrait sur l'horizon (n en baisse).
 * Le siège (décision 86 b) : C à 1 (posé ou prévu) et la rivale assiégée à ses yeux (cellules révélées seules), m compte 6.
 * Décision 91 (b), Choix : `rendre` ôte la branche aval (brancheRendre, rendre.js) dès maintenant — relie : le gisement
 * est-il tenu sans elle ; ouvrage : les pôles reliés dont aucune cellule de o hors de la branche ne reste sont perdus ;
 * tenir : la distance se prend depuis les cellules hors de la branche. `regler` le cran à l'Ouvrage : la Fragilité suit la
 * part des Ponts du cran (partPonts), la Longueur sa longueur des veines (longueurCran), estimateurs des rivales (§ 3.10.8).
 */
export function estimerAvancement(lieu, etat, commande, H, prises = 0) {
  if (etat === null || etat === undefined) return 0;   // (sans monde : la valeur neutre, frontiere.test.mjs)
  const monde = etat, L0 = monde.etat.lieu ?? null, L = lieu ?? L0;
  const ob = L !== null ? L.objectif : null;
  if (ob === null || ob === undefined) return 0;
  const o = commande && Number.isInteger(commande.org) ? commande.org : 1;
  if (L0 !== null && ob === L0.objectif && L0.issue.etat !== 'enCours') return L0.issue.etat === 'gagne' ? 1 : 0;
  switch (ob.type) {
    case 'flocons': return estimerFlocons(monde, L0, ob, o, commande, H);
    case 'relie': return estimerRelie(monde, L0 !== null && ob === L0.objectif ? L0 : null, ob, o, commande, H);
    case 'rivale': return estimerRivale(monde, L0, ob, o, commande, H, prises);
    case 'tenir': return estimerTenir(monde, L0, ob, o, commande, H);
    case 'ouvrage': return estimerOuvrage(monde, L0, ob, o, commande, H);
    case 'duel': {
      if (commande && commande.type === 'traiter' && commande.acte === 'devorer' && aMerci(monde, commande.cible, o)) return 1;
      return avancementDuelVu(monde, o);
    }
    // (les types de l'acte II : l'avancement de la dernière évaluation ; lot A1 : deplacerCoeur sous sortie et retenue sous
    // stock et sain ajoutent leur écart estimé, objectifs-acte2.js, estimerActeII ; les autres commandes, rien de plus)
    default: return estActeII(ob.type) ? estimerActeII(monde, L0, ob, o, commande, H) : 0;
  }
}

// Ce que l'expert lit (cahier du jalon 2, § 2.2 : aucune cellule cachée à l'organisme joué ; lot L, tâche 4) : le gisement
// en la cellule i vu de o — celui de la cellule si elle est révélée à o, sinon celui dont i est le centre s'il est révélé
// à o (sa place est publiée), sinon 0.
function gisementVu(monde, o, i) {
  const org = monde.organismes[o];
  if (org.revele[i] === 1) return monde.gisement[i];
  const Gs = monde.etat.gisements, L = monde.L, bit = 1 << (o - 1), R = monde.etat.gisementsReveles;
  for (let g = 1; g < Gs.length; g++) if (Gs[g].y * L + Gs[g].x === i && ((R[g] ?? 0) & bit) !== 0) return g;
  return 0;
}
// le duel vu de o : Σ m de o / (Σ m de o + Σ m des cellules des autres révélées à o) ; 1 quand les autres n'ont plus de
// cellule (leur nombre est publié)
function avancementDuelVu(monde, o) {
  const O = monde.organismes, m = monde.m, rev = O[o].revele;
  let so = 0, sa = 0, autres = 0;
  for (let q = 1; q < O.length; q++) {
    const org = O[q]; if (!org) continue;
    let s = 0;
    for (let a = 0; a < org.n; a++) { const i = org.liste[a]; if (q === o || rev[i] === 1) s += m[i]; }
    if (q === o) so += s; else { sa += s; autres += org.n; }
  }
  if (autres === 0) return 1;
  return so + sa > 0 ? Math.max(0, Math.min(1, so / (so + sa))) : 0;
}

// la cible (indice de cellule) et le facteur de vitesse d'une commande qui déplace le front : appeler et remplacer (1),
// pousser sur une épingle (2) ; null sinon
function cibleDe(monde, o, c) {
  if (!c) return null;
  if (c.type === 'appeler' || c.type === 'remplacer') {
    if (!(Number.isInteger(c.x) && Number.isInteger(c.y))) return null;
    return { i: c.y * monde.L + c.x, k: 1 };
  }
  if (c.type === 'pousser') {
    const it = monde.organismes[o].etat.intentions;
    for (let a = 0; a < it.length; a++) if (it[a].n === c.epingle) return { i: it[a].y * monde.L + it[a].x, k: 2 };
  }
  return null;
}
// la cible est-elle atteinte en H pouls (distance des cellules de o à la cible ≤ k·v·H cellules) ?
function atteinte(monde, o, cible, H) {
  const d = distanceA(monde, o, cible.i, 1);
  return d < LOIN && d <= cible.k * V * H * PAS;
}

function estimerFlocons(monde, L, ob, o, c, H) {
  const n = ob.n ?? 0; if (n <= 0) return 0;
  let p = L.etatObjectif.progres;
  const ci = cibleDe(monde, o, c);
  if (ci !== null) {
    const g = gisementVu(monde, o, ci.i), G = monde.etat.gisements[g];
    if (g > 0 && L.gisements.tenu[g] === 0 && !(ob.exclus ?? []).includes(g - 1) && !G.epuise && atteinte(monde, o, ci, H)) p++;
  }
  return Math.min(1, p / n);
}

function estimerOuvrage(monde, L, ob, o, c, H) {
  const org = monde.organismes[o], s = mesuresOuvrage(monde, org, ob);
  let r = s.relies, cf = s.cf, cl = s.cl;
  const ci = cibleDe(monde, o, c);
  if (ci !== null) {
    const g = gisementVu(monde, o, ci.i);
    if (g > 0 && L.gisements.tenu[g] === 0 && !monde.etat.gisements[g].epuise && atteinte(monde, o, ci, H)) r++;
  }
  // décision 91 (b), Choix : le cran à l'Ouvrage — la Fragilité (longueur des Ponts sur celle de l'ossature) suit la part
  // des Ponts de l'estimateur du cran (partPonts, § 3.10.8), la Longueur suit sa longueur des veines (longueurCran)
  if (c && c.type === 'regler' && c.parametre === 'cran' && s.fr >= 0) {
    const P = DONNEES_RIVALES.estimateurs.partPonts, Lc = DONNEES_RIVALES.estimateurs.longueurCran, r0 = rangCran(org.etat.cran), r1 = rangCran(c.valeur);
    const fr = s.fr * P[r1] / P[r0], lg = s.lg * Lc[r1] / Lc[r0];
    cf = fr >= 0 && fr <= 0.5 ? 1 : 0; cl = s.lg >= 0 && lg <= s.l10 / 10 ? 1 : 0;
  }
  // décision 91 (b), Choix : rendre — les gisements reliés dont aucune cellule de o hors de la branche aval ne reste
  if (c && c.type === 'rendre') r -= gisementsPerdus(monde, o, c.structure);
  return Math.min(1, 0.5 * Math.min(1, Math.max(0, r) / ob.n) + 0.25 * cf + 0.25 * cl);
}
const rangCran = c => (c === 1 ? 0 : c === 2 ? 1 : 2);
// la branche aval de la structure (rendre) marquée dans X.ote, ses cellules dans X.branche ; rend leur nombre (0 : refusée)
function marquerBranche(monde, o, structure) {
  const X = travail(monde), n = brancheRendre(monde, o, structure, X.branche);
  for (let a = 0; a < n; a++) X.ote[X.branche[a]] = 1;
  return n > 0 ? n : 0;
}
function effacerBranche(monde, n) { const X = travail(monde); for (let a = 0; a < n; a++) X.ote[X.branche[a]] = 0; }
// les gisements non vides que touche la branche aval de la structure et qu'aucune autre cellule de o ne touche
function gisementsPerdus(monde, o, structure) {
  const n = marquerBranche(monde, o, structure); if (n === 0) return 0;
  const X = travail(monde), org = monde.organismes[o], Gs = monde.etat.gisements, dans = new Set(), hors = new Set();
  for (let a = 0; a < org.n; a++) {
    const i = org.liste[a], g = gisementVu(monde, o, i); if (g === 0 || Gs[g].epuise || !(Gs[g].reste > 0)) continue;
    (X.ote[i] !== 0 ? dans : hors).add(g);
  }
  effacerBranche(monde, n);
  let k = 0; for (const g of dans) if (!hors.has(g)) k++;
  return k;
}

// une cellule de cœur de org (décision 87 a : le scalpel ne la prélève pas)
function estCoeurDe(org, i) { const cs = org.etat.coeurs; for (let h = 0; h < cs.length; h++) if (cs[h].cellule === i) return true; return false; }

// décision 64 (c) du J3, R1 (patch RENDRE=1 de essais/acte1-b) : un rendre dont la branche aval rapproche le corps du
// gisement (d_avec < d_sans, distances du § 0 vues de o) est pénalisé de 0,25·(1 − d_avec/d_sans) (d_sans borné à LOIN)
function estimerRelie(monde, L, ob, o, c, H) {
  let pen = 0;
  if (c && c.type === 'rendre') {
    const nb = marquerBranche(monde, o, c.structure);
    if (nb > 0) {
      const G = monde.etat.gisements[ob.gisement + 1], ic = G.y * monde.L + G.x;
      const dAvec = distanceA(monde, o, ic, 1, false), dSans = distanceA(monde, o, ic, 1, true);
      effacerBranche(monde, nb);
      if (dAvec < LOIN && dSans > dAvec) pen = 0.25 * (1 - dAvec / (dSans < LOIN ? dSans : LOIN));
    }
  }
  return estimerRelieSans(monde, L, ob, o, c, H) - pen;
}
function estimerRelieSans(monde, L, ob, o, c, H) {
  const g = ob.gisement + 1, tic = monde.tic, th = tic + 60 * H;
  let tenu = tenuVivant(monde, o, g, false);
  // décision 91 (b), Choix : rendre — le gisement reste-t-il tenu sans la branche aval (comptée rendue dès maintenant) ?
  if (c && c.type === 'rendre' && tenu === 1) { const n = marquerBranche(monde, o, c.structure); if (n > 0) { tenu = tenuVivant(monde, o, g, true); effacerBranche(monde, n); } }
  // un Appel ou une Poussée vers le gisement : tenu dès qu'il est atteint
  let tAtteint = Infinity;
  const ci = cibleDe(monde, o, c);
  if (tenu === 0 && ci !== null && gisementVu(monde, o, ci.i) === g) {
    const d = distanceA(monde, o, ci.i, 1);
    if (d < LOIN) tAtteint = tic + 60 * Math.ceil(d / (PAS * V * ci.k));
  }
  // le prélèvement annoncé du scalpel dans l'horizon : le gisement est-il encore relié sans la zone ?
  let tScalpel = Infinity, apres = 1;
  const An = monde.etatJ2.observateur.annonces, X = travail(monde);
  for (let a = 0; a < An.length; a++) {
    const z = An[a];
    if (z.genre !== 1 || z.etat !== 0 || !(z.tEffet > tic && z.tEffet <= th)) continue;
    // (une cellule de cœur n'est pas prélevée : décision 87 a)
    for (const i of [z.c0, z.c1, z.c2]) if (i >= 0 && !estCoeurDe(monde.organismes[o], i)) X.ote[i] = 1;
    apres = tenuVivant(monde, o, g, true);
    for (const i of [z.c0, z.c1, z.c2]) if (i >= 0) X.ote[i] = 0;
    tScalpel = z.tEffet;
  }
  const tenuA = t => ((tenu === 1 || t >= tAtteint) && (t < tScalpel || apres === 1)) ? 1 : 0;
  const nk = ob.prelevements.length, vu = L !== null && L.etatObjectif.vu !== undefined ? L.etatObjectif.vu : -1;
  for (let k = 0; k < nk; k++) {
    const p = premiereEvaluation(ob, k), d = derniereEvaluation(ob, k);
    if (ob.une === true) {
      // une : la fenêtre se perd dans l'horizon si sa dernière évaluation y tombe sans qu'aucune ne soit tenue
      if (d <= tic || d > th || vu === k) continue;
      let une = 0;
      for (let e = p; e <= d; e += 10) if (e > tic && tenuA(e) === 1) une = 1;
      if (une === 0) return 0;
    } else for (let e = p; e <= d; e += 10) if (e > tic && e <= th && tenuA(e) === 0) return 0;
  }
  if (th >= derniereEvaluation(ob, nk - 1)) return 1;
  return millièmesRelie(ob, th, tenuA(th)) / 1000;
}

function estimerRivale(monde, L, ob, o, c, H, prises = 0) {
  const az = organismeDeSouche(monde, ob.souche ?? 2);
  if (az === null) return 1;
  let n = az.n, E = monde.etatJ2.brecheE, C = monde.etatJ2.brecheC, m = compteMerci(monde, az, o), Hu = az.humeur[0];
  const c0 = Math.max(L !== null && L.etatObjectif.pic !== undefined ? L.etatObjectif.pic : n, n);
  if (c && c.cible === az.id) {
    if (c.type === 'traiter' && aMerci(monde, az.id, o)) return 1;
    if (c.type === 'couper') {
      const r = estimerCoupe(monde, az, c, ob.breche, monde.organismes[o].revele);
      if (r.entaille) E = E | r.breche; else { n -= r.otees; C = C | r.breche; }
      Hu -= 3;
    } else if (c.type === 'approcheBreche') {
      // décision 79 (c) : l'Appel de la bouche de la brèche (expert) vaut la coupe qu'il prépare : le drapeau C posé
      C = 1;
    } else if (c.type === 'mordre' && Number.isInteger(c.x) && Number.isInteger(c.y)) {
      if (voisineDuCoeur(monde, az, c.y * monde.L + c.x)) m = Math.min(6, m + 6 * H);
      // décision 75 (b) : les cellules que l'estimateur prévoit de prendre sur l'horizon (l'expert les passe)
      if (prises > 0) n -= Math.min(n, prises);
      Hu -= 2 * H;
    }
  }
  // décision 86 (b) : la brèche coupée (posée ou prévue), Azur assiégée à ses yeux (cellules révélées seules) : m = 6
  // (S1, § 2.9 : en siège « sansBreche », la brèche n'est plus une condition)
  if ((C === 1 || siegeSansBreche(ob)) && m < 6 && assiegee(monde, az, monde.organismes[o].revele)) m = 6;
  return avancementRivale(n, c0, E, C, m, Hu, az.etatJ2.epargnee === true);
}

// la cellule i est-elle une cellule de az voisine (pas ouvert) de la cellule d'un de ses cœurs ?
function voisineDuCoeur(monde, az, i) {
  if (monde.proprio[i] !== az.id) return false;
  const cs = az.etat.coeurs, voisin = monde.voisin;
  for (let h = 0; h < cs.length; h++) {
    const cc = cs[h].cellule; if (cc < 0) continue;
    for (let d = 0; d < 8; d++) if (cc + voisin[d] === i && ouverte(monde, cc, d)) return true;
  }
  return false;
}

// croisement du segment (x0, y0)–(x1, y1) avec le segment des centres (xa, ya)–(xb, yb) : vrai s'ils se coupent
function croise(x0, y0, x1, y1, xa, ya, xb, yb) {
  const dx = x1 - x0, dy = y1 - y0, ex = xb - xa, ey = yb - ya, den = dx * ey - dy * ex;
  if (den === 0) return false;
  const t = ((xa - x0) * ey - (ya - y0) * ex) / den, u = ((xa - x0) * dy - (ya - y0) * dx) / den;
  return t >= 0 && t <= 1 && u >= 0 && u <= 1;
}
const dansRect = (r, L, i) => { const x = i % L, y = (i / L) | 0; return x >= r.x0 && x <= r.x1 && y >= r.y0 && y <= r.y1; };

// Le coup estimé d'une coupe étrangère sur az (règle du § 3.10.3, point 5, sans l'acceptation ni la troncature devant le
// cœur) : entaille si le segment croise une arête de az de D ≥ 0,5·Dmax non entaillée (breche : une telle arête touche le
// rectangle), sinon coupe des cellules de az à moins de rayonCoupe du segment, cœurs exceptés (breche : une cellule ôtée
// a une voisine de az, elle ou la voisine dans le rectangle).
function estimerCoupe(monde, az, c, rect, rev) {
  const { L, D, entaillee, proprio, voisin } = monde, q = az.id, seuil = COUPE.entaille * az.P.Dmax;
  const { x0, y0, x1, y1 } = c;
  let entaille = false, breche = 0, otees = 0;
  for (let a = 0; a < az.n; a++) {
    const i = az.liste[a], xi = i % L, yi = (i / L) | 0;
    if (rev[i] !== 1) continue;   // (seules les cellules d'Azur révélées à celui qui coupe : lot L, tâche 4)
    for (let k = 0; k < 4; k++) {
      const e = 4 * i + k, nb = i + voisin[2 * k];
      if (rev[nb] !== 1 || proprio[nb] !== q || D[e] < seuil || entaillee[e] !== 0) continue;
      if (!croise(x0, y0, x1, y1, xi, yi, nb % L, (nb / L) | 0)) continue;
      entaille = true;
      if (rect && (dansRect(rect, L, i) || dansRect(rect, L, nb))) breche = 1;
    }
  }
  if (entaille) return { entaille, breche, otees };
  const dx = x1 - x0, dy = y1 - y0, l2 = dx * dx + dy * dy, r2 = az.P.rayonCoupe * az.P.rayonCoupe;
  const coeur = new Set(); for (const h of az.etat.coeurs) if (h.cellule >= 0) coeur.add(h.cellule);
  for (let a = 0; a < az.n; a++) {
    const i = az.liste[a]; if (rev[i] !== 1 || coeur.has(i)) continue;
    const px = i % L - x0, py = ((i / L) | 0) - y0, t = l2 > 0 ? Math.max(0, Math.min(1, (px * dx + py * dy) / l2)) : 0;
    const ex = px - t * dx, ey = py - t * dy;
    if (ex * ex + ey * ey >= r2) continue;
    otees++;
    if (rect && breche === 0) for (let d = 0; d < 8; d++) { const nb = i + voisin[d]; if (rev[nb] === 1 && proprio[nb] === q && (dansRect(rect, L, i) || dansRect(rect, L, nb))) { breche = 1; break; } }
  }
  return { entaille, breche, otees };
}

// décision 63 (c) du J3, Choix de la tâche : l'expert apprend « toucher » — tant que le garde-manger n'est pas touché, la
// moitié de l'estimation de tenir plus la moitié de l'avance vers le garde-manger (même formule, même d0), comptée
// seulement s'il est révélé à o (gisementsReveles) ; touché, l'estimation de tenir
function estimerTenir(monde, L, ob, o, c, H) {
  const d0 = L.etatObjectif.d0, a = avancementTenir(d0, distanceEstimee(monde, o, ob.gisement + 1, c, H));
  if (ob.toucher === undefined || L.etatObjectif.touche === 1) return a;
  const g6 = ob.toucher + 1, R = monde.etat.gisementsReveles;
  const a6 = ((R[g6] ?? 0) & (1 << (o - 1))) !== 0 ? avancementTenir(d0, distanceEstimee(monde, o, g6, c, H)) : 0;
  return 0.5 * a + 0.5 * a6;
}
// la distance du § 0 vue de o au centre du gisement g dans H pouls, sous la commande c
function distanceEstimee(monde, o, g, c, H) {
  const G = monde.etat.gisements[g];
  // décision 91 (b), Choix : rendre — la distance des cellules de o hors de la branche aval
  const nb = c && c.type === 'rendre' ? marquerBranche(monde, o, c.structure) : 0;
  const d = distanceA(monde, o, G.y * monde.L + G.x, 1, nb > 0);
  if (nb > 0) effacerBranche(monde, nb);
  const ci = cibleDe(monde, o, c);
  let dp = d;
  if (ci !== null && d < LOIN) {
    const dc = monde.travail.objectifs.calc.de[ci.i];   // distance de la cible au centre du gisement (même champ)
    if (dc < d) {
      // l'avance (cellules) : v·k par pouls, la moitié après l'effet d'une lampe annoncée dans l'horizon
      const tic = monde.tic, An = monde.etatJ2.observateur.annonces;
      let avant = H;
      for (let a = 0; a < An.length; a++) {
        const z = An[a];
        if (z.genre === 2 && z.etat === 0 && z.tEffet > tic && z.tEffet <= tic + 60 * H) avant = Math.min(avant, (z.tEffet - tic) / 60);
      }
      const avance = V * ci.k * (avant + (H - avant) / 2);
      dp = Math.max(dc, d - avance * PAS);
    }
  }
  return dp;
}
