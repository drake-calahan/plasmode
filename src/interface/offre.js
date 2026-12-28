// PLASMODE v2 — ce qu'une décision offerte donnerait (décision 155 d du cahier du J3 ; défaut D3 du joueur neuf de S1-1).
// L'offre lit le même refus que la commande : pour chaque décision d'une feuille qui peut être refusée, une fonction relit
// dans la trame les conditions de la logique, dans leur ordre (poussee.js `pousser`, coupe.js `couperEtranger`, commandes.js
// `remplacer`), et rend le code du refus (RAISONS), 0 si rien ne s'y oppose. La feuille (hud.js) grise alors le bouton et écrit
// la cause ; le contrôle (controle.js) la redit sans rien lancer. Ce que la trame ne porte pas (deux
// cœurs dont un seul paie) reste à l'aperçu, joué dans la jumelle : il publie le refus de la commande (champ 45, fantome.js).
import {
  PL_BOUT, PL_BRAS, PL_PLAIE, PL_SOL_EN_PLAIE, PL_RENDUE, PL_TRAIT, OR_ORDRE, OR_DABORD, OR_SERVIE, OR_LARGEUR, RAISONS, EP_NUMERO, EP_X, EP_Y, EP_T0, EP_TYPE, EP_LARGEUR, EP_LIGNES, TYPES_EPINGLE, JE_LIBRES, JE_PREMIER, JE_LARGEUR, JE_LIGNES, JE_X, JE_Y, JE_TYPE, JOUEUR, PO_ORG, PO_FIN, PO_LARGEUR, PO_LIGNES,
  CO_X, CO_Y, CO_REPU, CO_TRESOR, CO_LARGEUR, CO_LIGNES, REPU_PROVISOIRE, TYPE_MORSURE, VIDE,
  ARETE_DX, ARETE_DY, VE_D, VE_LARGEUR, morceauAPortee, PREFIXES_STRUCTURE, ST_NUMERO, ST_LARGEUR, ST_LIGNES, POUSSEE_CELLULES, POUSSEE_CELLULES_MIN, PRIX_CELLULE, PROPRIO_MUR,
  SC_ORG, SC_ETAT, SC_X, SC_Y, SC_LARGEUR, SC_LIGNES, ETATS_SECOND,
} from './lecteur-trame.js';
import { coeurAzur, passageDe, tenirAttire, tenirConvient } from './vue-ecran.js';
import { corpsAtteint } from './selection.js';
import { porteeMorsure } from './portee-morsure.js';
import { corpsMarque } from './route.js';
import { finPlaie } from './plaies.js';
import { REFUS_ECRAN } from './textes/ressenti.js';

/** Une décision qui n'a pas de sens sur cette cible : elle n'est pas offerte du tout. */
export const JAMAIS = -1;
/** (J2) La portée du segment de [Trancher] de part et d'autre de la puce, en cellules (de puce − 2·n à puce + 2·n). */
export const DEMI_COUPE = 2;
const POULS = 60;

function ligneDe(vue, numero) {
  for (let r = 0; r < EP_LIGNES; r++) if (vue.epingles[r * EP_LARGEUR + EP_NUMERO] === numero && numero !== VIDE) return r * EP_LARGEUR;
  return -1;
}

// l'épingle de la ligne b attire-t-elle des veines ? (intention.js, `attire`) Ni une Morsure, ni un soin, ni celle qui tient le corps
const attire = (vue, b) => attireA(vue, vue.epingles[b + EP_TYPE], vue.epingles[b + EP_X], vue.epingles[b + EP_Y]);
function attireA(vue, type, x, y) { return type !== TYPE_MORSURE && type !== TYPES_EPINGLE.soin && !(type === TYPES_EPINGLE.tenir && !tenirAttire(vue, x, y)); }

// un Relier dont le passage est ouvert et entier : il ne pousse plus rien
function relierPlein(vue, b) { if (vue.epingles[b + EP_TYPE] !== TYPES_EPINGLE.relier) return false; const p = passageDe(vue, b / EP_LARGEUR); return p.ouvert && p.faites >= p.n; }

/**
 * (Décision 182 b, lot T2b-1a) Ton bras est-il déjà à l'épingle de la ligne b ? La règle refuse alors la Poussée (chemin-poussee.js, `deja`) : une cellule à toi, reliée, à moins de
 * trois cellules droites, soit deux pas au plus sans traverser un mur ni passer son coin. Le reste de ce qui bouche un chemin est à l'aperçu, qui ne coûte rien.
 * (204 a) Un bras qui se rétracte n'y est plus : la règle part du corps qui reste. Forme d'avant : il grisait [Poussée], que la règle acceptait.
 */
function brasDejaLa(vue, b) {
  const W = vue.W, x0 = vue.epingles[b + EP_X], y0 = vue.epingles[b + EP_Y];
  const libre = (x, y) => x >= 0 && y >= 0 && x < W && y < vue.H && vue.proprio[y * W + x] !== PROPRIO_MUR;
  let relie = null;   // (tes cellules reliées à un cœur, cherchées seulement si l'une des tiennes est là ; un bras coupé n'y est pas, la règle le rejoint)
  const aToi = (x, y) => vue.proprio[y * W + x] === JOUEUR && (vue.porteeLame[y * W + x] & PL_RENDUE) === 0 && (relie ??= corpsMarque(vue))[y * W + x] === 1;
  function pas(x, y, reste) {
    if (aToi(x, y)) return true;
    if (reste === 0) return false;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if ((dx !== 0 || dy !== 0) && libre(x + dx, y + dy) && libre(x + dx, y) && libre(x, y + dy) && pas(x + dx, y + dy, reste - 1)) return true;
    return false;
  }
  return libre(x0, y0) && pas(x0, y0, POUSSEE_CELLULES_MIN - 1);
}

// (Décision 276 d, lot T2b-28) à deux pas de l'épingle, une plaie arrête ton bras : elle est sur la case de l'épingle, ou une de tes cellules bute sur elle. Forme d'avant : « ton bras y arrive », qui n'avançait plus
function finDevant(vue, b) {
  const x0 = vue.epingles[b + EP_X], y0 = vue.epingles[b + EP_Y]; let fin = 0;
  for (let y = Math.max(0, y0 - 2); y <= Math.min(vue.H - 1, y0 + 2); y++) for (let x = Math.max(0, x0 - 2); x <= Math.min(vue.W - 1, x0 + 2); x++) {
    const i = y * vue.W + x, d = vue.porteeLame[i];
    if ((vue.proprio[i] === JOUEUR && (d & PL_PLAIE) !== 0) || (x === x0 && y === y0 && vue.proprio[i] === 0 && (d & PL_SOL_EN_PLAIE) !== 0)) fin = Math.max(fin, finPlaie(vue, x, y));
  }
  return fin;
}

/** [Poussée] vers l'épingle `numero`, au seuil de trésor `seuil` du lieu : JAMAIS sur une Morsure ou une épingle qui tient le corps. */
export function refusPoussee(vue, numero, seuil = 5) {
  const b = ligneDe(vue, numero);
  if (b < 0 || !attire(vue, b)) return JAMAIS;
  if (relierPlein(vue, b)) return REFUS_ECRAN.plein;   // (165) la règle la refuse (182 b), et dit que le bras y est déjà
  if (vue.jetons[JE_LIBRES] <= 0) return RAISONS.aucunJeton;
  for (let r = 0; r < PO_LIGNES; r++) if (vue.poussees[r * PO_LARGEUR + PO_ORG] === JOUEUR && vue.poussees[r * PO_LARGEUR + PO_FIN] > vue.tic) return RAISONS.verrou;
  let coeurs = 0, riche = 0;
  for (let r = 0; r < CO_LIGNES; r++) {
    const c = r * CO_LARGEUR;
    if (vue.coeurs[c + CO_X] < 0 || (vue.coeurs[c + CO_REPU] & REPU_PROVISOIRE) !== 0) continue;
    coeurs++; if (vue.coeurs[c + CO_TRESOR] >= Math.max(seuil, POUSSEE_CELLULES_MIN * PRIX_CELLULE)) riche++;   // (182 b) de quoi payer trois cellules
  }
  return coeurs === 0 ? RAISONS.invalide : riche === 0 ? RAISONS.tresorVide : vue.epingles[b + EP_TYPE] !== TYPES_EPINGLE.relier && brasDejaLa(vue, b) ? (finDevant(vue, b) > vue.tic ? RAISONS.plaieFraiche : RAISONS.brasDejaLa) : 0;
}
/** (276 d) Le tic où se ferme la plaie qui arrête le bras de l'épingle `numero` tout près d'elle ; 0 sans elle. Pour le temps que dit le refus. */
export function plaieDevant(vue, numero) { const b = ligneDe(vue, numero); return b < 0 ? 0 : finDevant(vue, b); }

/** Une épingle posée peut-elle recevoir une Poussée maintenant ? (la ligne « Trésor plein : dépense-le ») */
export function pousseePossible(vue, seuil = 5) {
  for (let r = 0; r < EP_LIGNES; r++) { const n = vue.epingles[r * EP_LARGEUR + EP_NUMERO]; if (n !== VIDE && refusPoussee(vue, n, seuil) === 0) return true; }
  return false;
}

/**
 * [D'abord] sur l'épingle `numero` : JAMAIS sur celle qui n'attire rien (intention.js, prioriserEpingle) ; (décision 163 e) refusé
 * quand elle est la seule à attirer : tout le corps y va déjà. Forme d'avant : offert, un ordre sans effet et sans un mot.
 * (186 f) Refusé aussi sur un Relier ouvert et plein, comme la Poussée : rien n'y pousserait. Forme d'avant : offert.
 * `autres` : les Appels en route (appelsEnRoute), que la trame ne montre pas encore (160 a, 161). Lu par le bouton de la feuille (hud.js),
 * par F et les deux touchers (controle.js) et par la case de la barre (ordres.js) : tous disent la même chose (164 h).
 */
export function refusDabord(vue, numero, autres = 0) {
  const b = ligneDe(vue, numero);
  if (b < 0 || !attire(vue, b)) return JAMAIS;
  if (relierPlein(vue, b)) return REFUS_ECRAN.plein;
  let n = 0;
  for (let r = 0; r < EP_LIGNES; r++) if (vue.epingles[r * EP_LARGEUR + EP_NUMERO] !== VIDE && attire(vue, r * EP_LARGEUR)) n++;
  return n + autres > 1 ? 0 : REFUS_ECRAN.seul;
}
/** (194 f) Les pointes d'un pouls à partir desquelles un bras avance à vue d'œil : dessous, « ralentira » ne se verrait pas (tools/sondes/dabord-194.mjs). */
export const BRAS_AVANCE = 20;
/**
 * (Décision 194 f) Combien d'autres bras que celui de `numero` ralentiront si celui-ci passe d'abord : les épingles Prendre, Explorer et Route qui ont reçu au
 * moins BRAS_AVANCE pointes au dernier pouls (champ 50). [D'abord] leur en ôte plus des trois quarts ; un Tenir, une Morsure et un Relier n'ont pas été mesurés, et ne se disent pas.
 * (La troisième réunion de T2b, décision 199 b.) Aucun si `numero`, posé depuis un pouls ou plus, en a reçu moins lui-même : arrivé, son bras prend peu,
 * et une fois sur trois les autres gardent leur rythme, contre une sur dix sinon (docs/v2/s1/lot-t2b-1c.md).
 */
export function brasRalentis(vue, numero) {
  const l = ligneDe(vue, numero);
  if (l >= 0 && vue.tic - vue.epingles[l + EP_T0] >= POULS && vue.ordres[l / EP_LARGEUR * OR_LARGEUR + OR_SERVIE] < BRAS_AVANCE) return 0;
  let n = 0;
  for (let r = 0; r < EP_LIGNES; r++) {
    const e = vue.epingles[r * EP_LARGEUR + EP_NUMERO], b = r * OR_LARGEUR, t = vue.ordres[b + OR_ORDRE];
    if (e !== VIDE && e !== numero && (t === TYPES_EPINGLE.gisement || t === TYPES_EPINGLE.etendue || t === TYPES_EPINGLE.route) && vue.ordres[b + OR_SERVIE] >= BRAS_AVANCE) n++;
  }
  return n;
}
/**
 * Les Appels en route que la trame ne montre pas en épingle : ceux qu'un jeton sous verrou attend (champ 10), et, dans `attendus`
 * (controle.js), ceux qui viennent d'être donnés, sauf celui qui prend la place d'une épingle, que la trame compte encore.
 */
export function appelsEnRoute(vue, attendus) {
  let n = 0;
  for (let j = 0; j < JE_LIGNES; j++) { const b = JE_PREMIER + j * JE_LARGEUR; if (vue.jetons[b + JE_X] >= 0 && attireA(vue, vue.jetons[b + JE_TYPE], vue.jetons[b + JE_X], vue.jetons[b + JE_Y])) n++; }
  if (Array.isArray(attendus)) for (let k = 0; k < attendus.length; k++) { const a = attendus[k]; if (a.genre === 'appel' && a.remplace === undefined && !(a.tenir === true && !tenirAttire(vue, a.x, a.y))) n++; }
  return n;
}

/**
 * (Décisions 163 e et 182 a) Les cellules que la Poussée vers l'épingle `numero` peut payer à cet instant avec le Trésor du cœur qui paie, quinze au plus (une carte de
 * l'acte II en permet vingt-deux : la trame ne le dit pas) ; null sans cœur. Son chemin, et donc son prix, sont à l'aperçu. Forme d'avant : les S qu'elle y prenait. Le cœur qui paie est celui de la règle (poussee.js, coeurPlusProche) : le cœur non
 * provisoire dont le corps est le plus proche de l'épingle, le premier à égalité.
 */
export function cellulesDePoussee(vue, numero) {
  const b = ligneDe(vue, numero), C = vue.coeurs, W = vue.W;
  if (b < 0) return null;
  const ex = vue.epingles[b + EP_X], ey = vue.epingles[b + EP_Y], loin = (x, y) => { const dx = Math.abs(x - ex), dy = Math.abs(y - ey); return dx > dy ? 5 * dx + 2 * dy : 5 * dy + 2 * dx; };
  const coeurs = [];
  for (let c = 0; c < CO_LIGNES * CO_LARGEUR; c += CO_LARGEUR) if (C[c + CO_X] >= 0 && (C[c + CO_REPU] & REPU_PROVISOIRE) === 0) coeurs.push(c);
  if (coeurs.length === 0) return null;
  let paie = coeurs[0], dMin = Infinity;
  if (coeurs.length > 1) for (const c of coeurs) {   // un seul cœur paie toujours ; à plusieurs, leurs corps se mesurent
    const x = C[c + CO_X], y = C[c + CO_Y], sien = corpsAtteint(vue, y * W + x);
    let d = loin(x, y);
    for (let i = 0; i < vue.N; i++) if (sien(i)) { const e = loin(i % W, (i - i % W) / W); if (e < d) d = e; }
    if (d < dMin) { dMin = d; paie = c; }
  }
  return Math.min(POUSSEE_CELLULES, Math.floor(C[paie + CO_TRESOR] / PRIX_CELLULE + 1e-6));
}

/** L'épingle qui passe « d'abord » (champ 50, OR_DABORD), par son numéro ; 0 sans elle. La commande la lui ôte (docs/v2/s1/SPEC.md § 2.2). */
export function epinglePremiere(vue) {
  if (vue.ordres !== undefined) for (let r = 0; r < EP_LIGNES; r++) if (vue.ordres[r * OR_LARGEUR + OR_DABORD] === 1 && vue.epingles[r * EP_LARGEUR + EP_NUMERO] !== VIDE) return vue.epingles[r * EP_LARGEUR + EP_NUMERO];
  return 0;
}

/** [Tenir] sur l'épingle `numero` : JAMAIS sur une Morsure ou une épingle Tenir ; sinon sa cible doit convenir. */
export function refusTenir(vue, numero) {
  const b = ligneDe(vue, numero);
  if (b < 0 || vue.epingles[b + EP_TYPE] === TYPE_MORSURE || vue.epingles[b + EP_TYPE] === TYPES_EPINGLE.tenir || vue.epingles[b + EP_TYPE] === TYPES_EPINGLE.relier) return JAMAIS;
  return tenirConvient(vue, vue.epingles[b + EP_X], vue.epingles[b + EP_Y]) ? 0 : RAISONS.ordreInvalide;
}

/**
 * (J2) La normale au squelette en (x, y) : perpendiculaire à l'arête de plus fort D parmi les 8 qui touchent la cellule
 * (la première trouvée à égalité), orientée vers y croissant (puis x croissant) ; null sans arête : [Trancher] n'y a pas de sens.
 */
export function normaleA(vue, x, y) {
  const W = vue.W, V = vue.veines;
  let dMax = 0, ax = 0, ay = 0;
  for (let k = 0; k < 4; k++) {
    for (let sens = 1; sens >= -1; sens -= 2) {
      const bx = sens > 0 ? x : x - ARETE_DX[k], by = sens > 0 ? y : y - ARETE_DY[k];
      if (bx < 0 || by < 0 || bx >= W || by >= vue.H) continue;
      const d = V[(by * W + bx) * VE_LARGEUR + VE_D + k];
      if (d > dMax) { dMax = d; ax = ARETE_DX[k]; ay = ARETE_DY[k]; }
    }
  }
  if (dMax <= 0) return null;
  const l = Math.hypot(ax, ay);
  let nx = -ay / l, ny = ax / l;
  if (ny < 0 || (ny === 0 && nx < 0)) { nx = -nx; ny = -ny; }
  return [nx, ny];
}

/**
 * La structure du champ 15 que [Rétracter] nomme à la commande : son numéro, s'il est seul à le porter ; sinon son identifiant
 * (« T1 »). Deux types comptent chacun depuis 1 : la commande refuse un numéro que deux structures portent (rendre.js).
 */
export function nomDeStructure(vue, numero, t) {
  let n = 0;
  for (let r = 0; r < ST_LIGNES; r++) if (vue.structures[r * ST_LARGEUR + ST_NUMERO] === numero) n++;
  return n > 1 ? PREFIXES_STRUCTURE[t] + numero : numero;
}

/** Le segment de [Trancher] : de la puce − 2·n à la puce + 2·n, arrondi à la cellule ; `cible` 0 : la tienne. */
export function segmentCoupe(px, py, nx, ny, cible) {
  const c = { type: 'couper', x0: Math.round(px - DEMI_COUPE * nx), y0: Math.round(py - DEMI_COUPE * ny), x1: Math.round(px + DEMI_COUPE * nx), y1: Math.round(py + DEMI_COUPE * ny) };
  if (cible) c.cible = cible;
  return c;
}

/**
 * Une coupe chez une rivale : le trait passe là où ta Lame porte (champ 53), puis un jeton libre. (Décision 172 c, point 2) La trame dit où, par le
 * juge même de la commande (coupe.js, caseAcceptee), couloirs de Morsure compris : l'écran ne relit plus la règle, il la lit. Formes d'avant : une
 * copie de sa mesure sur les cellules (décision 157 g), et rien de jugé dès qu'une Morsure était posée : son couloir ne passait pas par la trame.
 * Hors de cette zone, mais le long du bras qu'une Morsure posée va tracer : REFUS_ECRAN.pasPrise et les secondes qui l'en séparent.
 * (Décision 224 a) La Lame s'arrête où s'arrête la portée. La règle prend ce trait-là, même s'il ne touche plus rien ; l'écran, non, il coûterait un Appel pour rien : REFUS_ECRAN.courte.
 * (Décision 224 a, essai I7) Un cœur d'elle arrête la Lame aussi : le trait qui ne prend rien avant lui est refusé, « cœur », comme la règle le dirait une fois l'Appel payé. Forme d'avant :
 * il partait dès que sa part éclairée touchait une cellule d'elle, même au-delà de son cœur, où la règle ne coupe pas ; un Appel, dix-huit secondes, rien de coupé.
 * `x`, `y` : la cellule à prendre ([Trancher], une parade, une proposition) ; sans elle, une cellule de la cible, n'importe laquelle.
 */
export function refusCoupe(vue, c, x = -1, y = -1) {
  if (!(c.cible > 0) || c.cible === JOUEUR) return 0;
  if (!surLeTrait(vue, c, (i, bout) => (vue.porteeLame[i] & (bout ? PL_BOUT : PL_TRAIT)) !== 0)) return pasEncorePrise(vue, c) || RAISONS.horsTerritoire;
  const court = traitALaPortee(vue, c);
  if (x >= 0 ? !surLaLame(court, x, y) : court !== c && !prend(vue, court)) return REFUS_ECRAN.courte;
  const arret = arretDuCoeur(vue, court);
  if (arret <= 1 && (x >= 0 ? !(projection(court, x, y) < arret) : !prend(vue, court, arret))) return RAISONS.coeur;
  return vue.jetons[JE_LIBRES] <= 0 ? RAISONS.aucunJeton : 0;
}
/** (J2, décision 91 a, J2-60) Le rayon de coupe du joueur (P.rayonCoupe de parametres.js, en cellules). */
export const RAYON_COUPE = 1.5;
const MORCEAU = new Float64Array(6), RAYON2 = RAYON_COUPE * RAYON_COUPE;
/**
 * (Décision 224 a) Ce que coupera ce trait chez une rivale : `{ …c, x0, y0, x1, y1, de, a }`, arrêté où s'arrête la portée, `de` et `a` ses parts du trait (0 à 1) ; `c` même s'il coupe en entier, ou
 * dans un lieu où la portée ne l'arrête pas (PL_TRAIT nulle part) ; null s'il n'a aucune case à portée. Qui trace, montre ou propose un trait le lit ici, et nulle part ailleurs.
 */
export function traitALaPortee(vue, c) {
  if (!(c.cible > 0) || c.cible === JOUEUR) return c;
  const Z = vue.porteeLame; let suit = false;
  if (!morceauAPortee(c.x0, c.y0, c.x1, c.y1, vue.W, i => { suit ||= (Z[i] & PL_TRAIT) !== 0; return (Z[i] & (PL_TRAIT | PL_BOUT)) !== 0; }, MORCEAU)) return null;
  if (MORCEAU[4] === 0 && MORCEAU[5] === 1) return c;
  if (!suit && !Z.some(z => (z & PL_TRAIT) !== 0)) return c;
  return { ...c, x0: MORCEAU[0], y0: MORCEAU[1], x1: MORCEAU[2], y1: MORCEAU[3], de: MORCEAU[4], a: MORCEAU[5] };
}
/** La Lame qui suit ce trait prend-elle la cellule (x, y) ? À une cellule et demie au plus, comme la règle (coupe.js, projeter). */
export function surLaLame(c, x, y) {
  const t = projection(c, x, y);
  return (x - c.x0 - t * (c.x1 - c.x0)) ** 2 + (y - c.y0 - t * (c.y1 - c.y0)) ** 2 <= RAYON2;
}
// où tombe la cellule (x, y) le long du trait, de 0, là où la Lame part, à 1 (coupe.js, projeter)
function projection(c, x, y) {
  const u = c.x1 - c.x0, v = c.y1 - c.y0, d = u * u + v * v;
  return d > 0 ? Math.max(0, Math.min(1, ((x - c.x0) * u + (y - c.y0) * v) / d)) : 0;
}
// où un cœur de la cible arrête la Lame le long de ce trait (coupe.js, projectionCoeur) : le vrai, s'il est vu (champ 51), ou celui d'une part coupée de lui, une fois né (champ 58) ; Infinity sans
function arretDuCoeur(vue, c) {
  let t = Infinity; const h = coeurAzur(vue), S = vue.seconds;
  if (h >= 0 && vue.proprio[h] === c.cible) t = arretEn(c, h % vue.W, Math.floor(h / vue.W), t);
  if (S !== undefined) for (let b = 0; b < SC_LIGNES * SC_LARGEUR; b += SC_LARGEUR) if (S[b + SC_ORG] === c.cible && S[b + SC_ETAT] >= ETATS_SECOND.ne) t = arretEn(c, S[b + SC_X], S[b + SC_Y], t);
  return t;
}
const arretEn = (c, x, y, t) => (surLaLame(c, x, y) ? Math.min(t, projection(c, x, y)) : t);
const COMPTE = new Int32Array(5), CORPS = { rivale: 0, moi: false, loin: 0 };
// les cellules de chaque corps vivant sous la Lame de `c`, dans COMPTE ; `vives` : celles qui sont dans la lumière, sans regarder où elle s'arrête
function compter(vue, c, vives = false) {
  COMPTE.fill(0);
  for (let y = Math.max(0, Math.min(c.y0, c.y1) - 2); y <= Math.min(vue.H - 1, Math.max(c.y0, c.y1) + 2); y++) for (let x = Math.max(0, Math.min(c.x0, c.x1) - 2); x <= Math.min(vue.W - 1, Math.max(c.x0, c.x1) + 2); x++) {
    const p = vue.proprio[y * vue.W + x]; if (p >= 1 && p <= 4 && surLaLame(c, x, y) && (!vives || (vue.porteeLame[y * vue.W + x] & (PL_TRAIT | PL_BOUT)) !== 0)) COMPTE[p]++;
  }
}
const plusGros = () => { let q = 0; for (let p = 2; p < COMPTE.length; p++) if (COMPTE[p] > 0 && (q === 0 || COMPTE[p] > COMPTE[q])) q = p; return q; };
/**
 * (Décision 236 a) Les corps que croise un trait de la Lame, d'où qu'il parte : `rivale`, celle dont il croise une cellule dans la lumière (celle que la Lame prend, la plus prise s'il y en a deux ; sinon, celle devant qui elle s'arrête, et l'écran le dit), 0 sans ; `moi`, il prend
 * une cellule du joueur ; `loin`, une rivale croisée hors de la lumière seulement. L'objet rendu est repris. Forme d'avant : le propriétaire de la première cellule croisée ; là où deux corps se
 * touchent, le trait proposé contre Azur coupait le joueur vingt fois sur quarante et une d'un bout, dix de l'autre.
 */
export function corpsDuTrait(vue, { x0, y0, x1, y1 }) {
  const c = { type: 'couper', x0, y0, x1, y1, cible: 0 }; compter(vue, c); const moi = COMPTE[JOUEUR] > 0; let loin = plusGros(), rivale = 0;
  if (loin > 0) { const court = traitALaPortee(vue, { ...c, cible: loin }); if (court !== null) { compter(vue, court); rivale = plusGros(); } if (rivale === 0) { compter(vue, c, true); rivale = plusGros(); } }
  CORPS.rivale = rivale; CORPS.moi = moi; CORPS.loin = rivale > 0 ? 0 : loin; return CORPS;
}
/** (Décision 236 a) La commande de la Lame pour ce trait : la rivale qu'il croise dans la lumière, sinon le joueur, sinon la rivale qu'il croise plus loin (l'écran dit pourquoi elle ne se coupe pas) ; null dans le vide. */
export function coupeDuTrait(vue, t) {
  const { x0, y0, x1, y1 } = t, q = corpsDuTrait(vue, t), cible = q.rivale > 0 ? q.rivale : q.moi ? JOUEUR : q.loin;
  return cible === 0 ? null : cible === JOUEUR ? { type: 'couper', x0, y0, x1, y1 } : { type: 'couper', x0, y0, x1, y1, cible };
}
/** (Décision 236 b) La même coupe sur l'autre corps que ce trait croise dans la lumière, ou null s'il n'en croise qu'un. */
export function autreCorps(vue, c) {
  const q = corpsDuTrait(vue, c), { x0, y0, x1, y1 } = c; if (q.rivale === 0 || !q.moi) return null;
  return c.cible > 0 && c.cible !== JOUEUR ? { type: 'couper', x0, y0, x1, y1 } : { type: 'couper', x0, y0, x1, y1, cible: q.rivale };
}
// une cellule vue de la cible est-elle sous la Lame, avant `arret` (là où un cœur l'arrête) ?
function prend(vue, c, arret = Infinity) {
  for (let y = Math.max(0, Math.min(c.y0, c.y1) - 2); y <= Math.min(vue.H - 1, Math.max(c.y0, c.y1) + 2); y++) for (let x = Math.max(0, Math.min(c.x0, c.x1) - 2); x <= Math.min(vue.W - 1, Math.max(c.x0, c.x1) + 2); x++) {
    if (vue.proprio[y * vue.W + x] === c.cible && surLaLame(c, x, y) && projection(c, x, y) < arret) return true;
  }
  return false;
}
// une case du trait suffit-elle ? D'un bout à l'autre, par demi-pas, comme la commande les lit (coupe.js, acceptee)
function surLeTrait(vue, c, suffit) {
  const n = Math.max(1, Math.ceil(2 * Math.max(Math.abs(c.x1 - c.x0), Math.abs(c.y1 - c.y0))));
  for (let s = 0; s <= n; s++) {
    const x = Math.round(c.x0 + (c.x1 - c.x0) * s / n), y = Math.round(c.y0 + (c.y1 - c.y0) * s / n);
    if (x >= 0 && y >= 0 && x < vue.W && y < vue.H && suffit(y * vue.W + x, s === 0 || s === n)) return true;
  }
  return false;
}
/** Une Morsure du joueur a-t-elle pris : son bras s'ouvre-t-il à la Lame à cet instant (champ 53) ? */
export function brasDeMorsure(vue) {
  for (let i = 0; i < vue.N; i++) if ((vue.porteeLame[i] & PL_BRAS) !== 0) return true;
  return false;
}
// (décision 172 c, point 2) Une Morsure trace son bras à la fin du pouls (tic ≡ 59, intention.js, entretenirMorsures) ; sa cible en est toujours. Une
// Morsure posée dont la cible n'y est pas encore n'a pas pris : si le trait passe par le bras qu'elle va tracer (portee-morsure.js), le refus dit
// dans combien de secondes. 0 sinon.
function pasEncorePrise(vue, c) {
  for (let r = 0; r < EP_LIGNES; r++) {
    const b = r * EP_LARGEUR, E = vue.epingles, x = E[b + EP_X], y = E[b + EP_Y];
    if (E[b + EP_NUMERO] === VIDE || E[b + EP_TYPE] !== TYPE_MORSURE || (vue.porteeLame[y * vue.W + x] & PL_BRAS) !== 0) continue;
    const R = porteeMorsure(vue, c.cible, x, y);
    if (surLeTrait(vue, c, i => R.couloir[i] === R.marque)) return REFUS_ECRAN.pasPrise + Math.ceil((POULS - vue.tic % POULS - 1 || POULS) / 10);
  }
  return 0;
}
