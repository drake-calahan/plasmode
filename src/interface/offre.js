// PLASMODE v2 — ce qu'une décision offerte donnerait (décision 155 d du cahier du J3 ; défaut D3 du joueur neuf de S1-1).
// L'offre lit le même refus que la commande : pour chaque décision d'une feuille qui peut être refusée, une fonction relit
// dans la trame les conditions de la logique, dans leur ordre (poussee.js `pousser`, coupe.js `couperEtranger`, commandes.js
// `remplacer`), et rend le code du refus (RAISONS), 0 si rien ne s'y oppose. La feuille (hud.js) grise alors le bouton et écrit
// la cause ; le contrôle (controle.js) la redit sans rien lancer. Ce que la trame ne porte pas (le couloir d'une Morsure, deux
// cœurs dont un seul paie) reste à l'aperçu, joué dans la jumelle : il publie le refus de la commande (champ 45, fantome.js).
import {
  BP_SEUL, OR_DABORD, OR_LARGEUR, RAISONS, EP_NUMERO, EP_X, EP_Y, EP_TYPE, EP_LARGEUR, EP_LIGNES, TYPES_EPINGLE, JE_LIBRES, JE_PREMIER, JE_LARGEUR, JE_LIGNES, JE_X, JE_Y, JE_TYPE, JOUEUR, PROPRIO_LIBRE, PROPRIO_MUR, PO_ORG, PO_FIN, PO_LARGEUR, PO_LIGNES,
  CO_X, CO_Y, CO_REPU, CO_TRESOR, CO_LARGEUR, CO_LIGNES, REPU_PROVISOIRE, TYPE_MORSURE, VIDE,
  ARETE_DX, ARETE_DY, VE_D, VE_LARGEUR, PREFIXES_STRUCTURE, ST_NUMERO, ST_LARGEUR, ST_LIGNES,
} from './lecteur-trame.js';
import { passageDe, tenirAttire, tenirConvient } from './vue-ecran.js';
import { corpsAtteint } from './selection.js';
import { REFUS_ECRAN } from './textes/ressenti.js';

/** Une décision qui n'a pas de sens sur cette cible : elle n'est pas offerte du tout. */
export const JAMAIS = -1;
/** (J2) La portée du segment de [Trancher] de part et d'autre de la puce, en cellules (de puce − 2·n à puce + 2·n). */
export const DEMI_COUPE = 2;
const PAS_DROITS = [[1, 0], [-1, 0], [0, 1], [0, -1]];

function ligneDe(vue, numero) {
  for (let r = 0; r < EP_LIGNES; r++) if (vue.epingles[r * EP_LARGEUR + EP_NUMERO] === numero && numero !== VIDE) return r * EP_LARGEUR;
  return -1;
}

// l'épingle de la ligne b attire-t-elle des veines ? (intention.js, `attire`) Ni une Morsure, ni un soin, ni celle qui tient le corps
const attire = (vue, b) => attireA(vue, vue.epingles[b + EP_TYPE], vue.epingles[b + EP_X], vue.epingles[b + EP_Y]);
function attireA(vue, type, x, y) { return type !== TYPE_MORSURE && type !== TYPES_EPINGLE.soin && !(type === TYPES_EPINGLE.tenir && !tenirAttire(vue, x, y)); }

/** [Poussée] vers l'épingle `numero`, au seuil de trésor `seuil` du lieu : JAMAIS sur une Morsure ou une épingle qui tient le corps. */
export function refusPoussee(vue, numero, seuil = 5) {
  const b = ligneDe(vue, numero);
  if (b < 0 || !attire(vue, b)) return JAMAIS;
  const p = vue.epingles[b + EP_TYPE] === TYPES_EPINGLE.relier ? passageDe(vue, b / EP_LARGEUR) : null;
  if (p !== null && p.ouvert && p.faites >= p.n) return REFUS_ECRAN.plein;   // (165) la règle la prend, et ne pousse rien
  if (vue.jetons[JE_LIBRES] <= 0) return RAISONS.aucunJeton;
  for (let r = 0; r < PO_LIGNES; r++) if (vue.poussees[r * PO_LARGEUR + PO_ORG] === JOUEUR && vue.poussees[r * PO_LARGEUR + PO_FIN] > vue.tic) return RAISONS.verrou;
  let coeurs = 0, riche = 0;
  for (let r = 0; r < CO_LIGNES; r++) {
    const c = r * CO_LARGEUR;
    if (vue.coeurs[c + CO_X] < 0 || (vue.coeurs[c + CO_REPU] & REPU_PROVISOIRE) !== 0) continue;
    coeurs++; if (vue.coeurs[c + CO_TRESOR] >= seuil) riche++;
  }
  return coeurs === 0 ? RAISONS.invalide : riche === 0 ? RAISONS.tresorVide : 0;
}

/** Une épingle posée peut-elle recevoir une Poussée maintenant ? (la ligne « Trésor plein : dépense-le ») */
export function pousseePossible(vue, seuil = 5) {
  for (let r = 0; r < EP_LIGNES; r++) { const n = vue.epingles[r * EP_LARGEUR + EP_NUMERO]; if (n !== VIDE && refusPoussee(vue, n, seuil) === 0) return true; }
  return false;
}

/**
 * [D'abord] sur l'épingle `numero` : JAMAIS sur celle qui n'attire rien (intention.js, prioriserEpingle) ; (décision 163 e) refusé
 * quand elle est la seule à attirer : tout le corps y va déjà. Forme d'avant : offert, un ordre sans effet et sans un mot.
 * `autres` : les Appels en route (appelsEnRoute), que la trame ne montre pas encore (160 a, 161). Lu par le bouton de la feuille (hud.js),
 * par F et les deux touchers (controle.js) et par la case de la barre (ordres.js) : tous disent la même chose (164 h).
 */
export function refusDabord(vue, numero, autres = 0) {
  const b = ligneDe(vue, numero);
  if (b < 0 || !attire(vue, b)) return JAMAIS;
  let n = 0;
  for (let r = 0; r < EP_LIGNES; r++) if (vue.epingles[r * EP_LARGEUR + EP_NUMERO] !== VIDE && attire(vue, r * EP_LARGEUR)) n++;
  return n + autres > 1 ? 0 : REFUS_ECRAN.seul;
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

/** (Poussée, poussee.js, POUSSEE.quantite) Ce qu'elle prend au plus. Une carte de l'acte II le porte à 60 : la trame ne le dit pas. */
export const POUSSEE_MAX = 40;
/**
 * (Décision 163 e) Ce que coûterait la Poussée vers l'épingle `numero` à cet instant : `{ s, tout }`, les S pris au Trésor du cœur qui
 * paie, et s'il n'y reste rien ; null sans cœur. Le cœur qui paie est celui de la règle (poussee.js, coeurPlusProche) : le cœur non
 * provisoire dont le corps est le plus proche de l'épingle, le premier à égalité.
 */
export function coutDePoussee(vue, numero) {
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
  const t = C[paie + CO_TRESOR];
  return { s: Math.round(Math.min(POUSSEE_MAX, t)), tout: t <= POUSSEE_MAX };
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
 * Une coupe chez une rivale : le trait passe dans ton territoire (champ 20) ou à 2 cellules de ton corps, puis un jeton libre
 * (décision 157 g ; avant : un de ses bouts). Une Morsure posée ouvre aussi son couloir, que la trame ne porte pas : le lieu n'est alors pas jugé ici, l'aperçu le dira.
 */
export function refusCoupe(vue, c) {
  if (!(c.cible > 0) || c.cible === JOUEUR) return 0;
  if (!traitChezToi(vue, c) && !morsurePosee(vue)) return RAISONS.horsTerritoire;
  return vue.jetons[JE_LIBRES] <= 0 ? RAISONS.aucunJeton : 0;
}
function morsurePosee(vue) {
  for (let r = 0; r < EP_LIGNES; r++) if (vue.epingles[r * EP_LARGEUR + EP_NUMERO] !== VIDE && vue.epingles[r * EP_LARGEUR + EP_TYPE] === TYPE_MORSURE) return true;
  return false;
}
// les cases du trait, d'un bout à l'autre, par demi-pas, comme la commande les lit (coupe.js, acceptee) ; ses deux bouts dans un
// lieu d'avant la pousse choisie (champ 49, BP_SEUL à 0)
function traitChezToi(vue, c) {
  const n = Math.max(1, Math.ceil(2 * Math.max(Math.abs(c.x1 - c.x0), Math.abs(c.y1 - c.y0))));
  const tout = vue.budget !== undefined && vue.budget[BP_SEUL] > 0, pas = tout ? 1 : n;
  for (let s = 0; s <= n; s += pas) if (pointChezToi(vue, c.x0 + (c.x1 - c.x0) * s / n, c.y0 + (c.y1 - c.y0) * s / n, s === 0 || s === n)) return true;
  return false;
}
// le point (x, y) est dans le territoire du joueur, ou à 2 cellules d'une des siennes (COUPE.acceptation, 10), comme la commande la mesure (coupe.js,
// chercherBorne : 5 par pas droit, 7 en diagonale) : les murs et les cellules d'une autre bloquent, et leur coin ferme la diagonale.
// Forme d'avant : à vol d'oiseau, un bout derrière le mur de la brèche passait, et la commande le refusait. À 2 cellules, seuls un
// pas droit, une diagonale ou deux pas droits tiennent dans la portée. Un mur entre les deux bouts du trait n'est pas lu ; un bout posé
// sur un mur l'est, comme par la commande (le trait qui barre une brèche va d'un mur à l'autre).
function pointChezToi(vue, x, y, bout) {
  const cx = Math.round(x), cy = Math.round(y), W = vue.W;
  if (!(cx >= 0 && cy >= 0 && cx < W && cy < vue.H)) return false;
  if (vue.territoire[cy * W + cx] === JOUEUR || vue.proprio[cy * W + cx] === JOUEUR) return true;
  if (!bout && vue.proprio[cy * W + cx] === PROPRIO_MUR) return false;
  const en = (i, j) => (i >= 0 && j >= 0 && i < W && j < vue.H ? vue.proprio[j * W + i] : PROPRIO_MUR);
  const passe = q => q === PROPRIO_LIBRE || q === JOUEUR;
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
    if (i === 0 && j === 0) continue;
    const q = en(cx + i, cy + j);
    if (i !== 0 && j !== 0) { if (q === JOUEUR && passe(en(cx + i, cy)) && passe(en(cx, cy + j))) return true; continue; }
    if (q === JOUEUR) return true;
    if (q !== PROPRIO_LIBRE) continue;
    for (const [a, b] of PAS_DROITS) if (en(cx + i + a, cy + j + b) === JOUEUR) return true;
  }
  return false;
}
