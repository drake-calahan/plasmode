// PLASMODE v2 — l'écran propose l'ordre qui répond au problème (tâche S1-2c3 ; décisions 161 h et 168 e du cahier du J3). L'autonomie du corps
// reste (le régime) ; quand la trame montre un problème qu'un ordre de la barre résout, sa case s'illumine et une bulle dit le problème, puis
// l'ordre. Rien ne part seul.
//
// La table PROPOSITIONS : une ligne par problème, dans l'ordre où elles passent quand plusieurs tombent ensemble (l'ordre du joueur, puis ce qui
// coupe, ce qui affame, ce qui allonge). Une ligne porte `id`, `ordre` (la case qui bat ; null : le bouton de la bulle),
// `bouton` (celui du contrôle ; null : aucun), `notion` (celle du lieu qui ouvre l'ordre), `texte` (textes/ordres.js), `tient` (lectures de
// suite avant de paraître), `lache` (lectures sans la cause avant de s'en aller), `revient` et `calme` (les secondes avant de se redire, une fois sa cause tue ; 0 : une fois par lieu), `tousLes` (une lecture sur combien la cherche) et `cause(vue, etat)` : { x, y } en cellules, ce que la bulle
// désigne, ou null. Une cause ne lit que la trame (et, pour [Mordre], la demande que garde le contrôle) ; la même trame rend la même réponse.
//
// (Décision 209, lot T2b-6 ; docs/v2/s1/lot-t2b-6.md) Un conseil de l'écran ne fait jamais perdre : ce qu'une ligne annonce arrive dans la minute à qui ne la
// suit pas, deux fois sur trois au moins, et la suivre aide ; sinon elle se tait (`cause` : null) et garde sa place dans la table. [Tenir], [D'abord] et [Cœur] se taisent :
// à Premier contact, l'écran ne propose plus que la Lame (décision 221 b, lot T2b-10) : tant que tu vois son cœur, un trait à portée après lequel il ne mangera plus. Le trait se dessine avec la
// bulle, et reste tant que la Lame est armée (trait) : c'est lui que tu suis.
//
// creerPropositions garde la mémoire d'une partie : chaque ligne parle une fois par lieu (vues(), que la page garde avec les bulles de première
// rencontre), DUREE_PROPOSITION secondes en tout ; [Mordre], une fois par [Appel jusqu'ici], tant que le contact dure ; [Lever] revient à un autre [Tenir]. Muette pendant une visée
// et sous une carte : son temps attend, elle reprend si sa cause tient encore. Qui passe devant (161 h, « jamais deux à la fois ») :
//   1. ce que le joueur est en train de faire : une visée, une question, un aperçu, une feuille, une carte ;
//   2. [Mordre], la réponse à l'ordre qu'il vient de donner ; puis [Repartir] (décision 261 f), quand son toucher vient d'arrêter son cœur ;
//   3. la bulle déjà là (de première rencontre, ou une des autres lignes) : elle ne change pas sous ses yeux ;
//   4. ce qu'Azur annonce contre lui (« Azur te coupe dans N s », « Azur dévore ton cœur dans N s ») : un danger daté, le conseil attend ;
//   5. les autres lignes de 161 (h). La ligne du carnet se tait sous l'une d'elles. Ce qui reste du flocon d'Azur (162 e) est un état au panneau
//      Objectif, pas un message : il reste écrit, et ne fait taire personne.
import {
  JOUEUR, VIDE, EP_NUMERO, EP_X, EP_Y, EP_TYPE, EP_T0, EP_LARGEUR, EP_LIGNES, TYPES_EPINGLE, GI_NUMERO, GI_X, GI_Y, GI_RESTE, GI_TENU_RAYON, GI_LARGEUR, GI_LIGNES, rayonDe,
  CO_X, CO_Y, CO_FAIM, CO_CIBLE_X, CO_LARGEUR, CO_LIGNES, TJ_ETAT, TJ_LARGEUR,
  AN_GENRE, AN_ETAT, AN_C0, AN_LARGEUR, AN_LIGNES, GENRES_ANNONCE, GENRES_INTENTION,
} from './lecteur-trame.js';
import { apercuRoute, corpsRelie } from './route.js';
import { apercuRelier, RELIER_MAX } from './relier.js';
import { epinglesRivales, ordreDuCoeur, appelerIci, tenirAttire } from './vue-ecran.js';
import { FAIM_AFFAME } from './observer.js';
import { coeursMobiles } from './ordres.js';
import { contactPres } from './portee-morsure.js';
import { traitQuiAffame } from './coupe-proposee.js';
import { TEXTES_PROPOSITIONS } from './textes/ordres.js';

/** Secondes d'affichage d'une ligne (161 h) ; tics entre deux lectures. */
export const DUREE_PROPOSITION = 6, PAS_PROPOSITION = 5;
/** Secondes qu'une ligne montrée reste au moins, sa cause partie : le temps de la lire (chez le joueur neuf, « Tes bras se partagent » ne durait qu'une seconde). */
export const LECTURE_MIN = 3;
/** (161 h) Le chemin d'un Appel « derrière la roche » : plus de ALLONGE fois la ligne droite, et ETAPE_MIN cellules au moins ; jugé NEUF tics après sa pose. */
export const ALLONGE = 2, ETAPE_MIN = 10, NEUF = 100;
/** À quelle distance d'une coupe, par le corps, chercher les deux bras d'un Relier : ce qu'elle sépare de moins long n'en vaut pas un. */
export const ECART_COUPE = 8;
/** La distance d'un cœur à son flocon où le déplacer sert encore. */
export const LOIN_DU_FLOCON = 6;
/** (Décision 209-3) Les tics d'un [Tenir] sur un bras avant de dire de le lever : levé alors, le bras est encore là une minute après, 34 fois sur 37 ; gardé, 34 fois sur 37 aussi. */
export const TENU_ASSEZ = 600;

const VX = [1, -1, 0, 0, 1, 1, -1, -1], VY = [0, 0, 1, -1, 1, -1, 1, -1];
// Les distances en pas, par les cellules où `passe(i)` est vrai, depuis `sources` ; −1 : pas atteinte. `de` : la source de chacune, si elle est donnée.
function parcourir(vue, sources, passe, de = null, max = Infinity) {
  const { W, H, N } = vue, pas = new Int32Array(N).fill(-1), file = [];
  for (const i of sources) if (pas[i] < 0) { pas[i] = 0; if (de) de[i] = i; file.push(i); }
  for (let q = 0; q < file.length; q++) {
    const i = file[q], x = i % W, y = (i - x) / W;
    if (pas[i] >= max) continue;
    for (let v = 0; v < 8; v++) {
      const nx = x + VX[v], ny = y + VY[v], j = ny * W + nx;
      if (nx < 0 || ny < 0 || nx >= W || ny >= H || pas[j] >= 0 || !passe(j)) continue;
      if (v >= 4 && (vue.proprio[y * W + nx] > JOUEUR || vue.proprio[ny * W + x] > JOUEUR)) continue;   // le coin d'un mur ou d'un autre
      pas[j] = pas[i] + 1; if (de) de[j] = de[i]; file.push(j);
    }
  }
  return pas;
}
const lieuDe = (vue, i) => { const x = i % vue.W; return { x, y: (i - x) / vue.W }; };
/** Les cellules de ton corps sur un flocon non vide, flocon par flocon. */
function floconsTenus(vue) {
  const G = vue.gisements, tenus = [];
  for (let r = 0; r < GI_LIGNES; r++) {
    const b = r * GI_LARGEUR;
    if (G[b + GI_NUMERO] < 0 || !(G[b + GI_RESTE] > 0)) continue;
    const gx = G[b + GI_X], gy = G[b + GI_Y], R = rayonDe(G[b + GI_TENU_RAYON]), l = [];
    for (let y = Math.max(0, gy - R); y <= Math.min(vue.H - 1, gy + R); y++) for (let x = Math.max(0, gx - R); x <= Math.min(vue.W - 1, gx + R); x++)
      if ((x - gx) ** 2 + (y - gy) ** 2 <= R * R && vue.proprio[y * vue.W + x] === JOUEUR) l.push(y * vue.W + x);
    if (l.length > 0) tenus.push(l);
  }
  return tenus;
}
const coeursDe = vue => { const l = []; for (let r = 0; r < CO_LIGNES; r++) { const c = r * CO_LARGEUR; if (vue.coeurs[c + CO_X] >= 0) l.push(vue.coeurs[c + CO_Y] * vue.W + vue.coeurs[c + CO_X]); } return l; };

// ---------------------------------------------------------------- les causes, une par ligne

/** [Mordre] : la rivale que visait le dernier [Appel jusqu'ici] se mord maintenant, près de l'endroit demandé. */
const causeMordre = (vue, etat) => (etat.jusquici ? contactPres(vue, etat.jusquici) : null);

/** Relier : un scalpel annoncé sur un pont unique (sans ses trois cellules, une part du corps perd ton cœur), et un passage possible d'une part à l'autre : les
 * deux bras du plus court (`a`, `b`, [x, y]) et `coupe`, ce que la bulle désigne ; null sinon. (Exportée pour tools/sondes/suivre-ecran.mjs, décision 189 c.) */
export function brasARelier(vue) {
  const A = vue.annonces, E = vue.epingles;
  let r = -1;
  if (A) for (let k = 0; k < AN_LIGNES && r < 0; k++) if (A[k * AN_LARGEUR + AN_GENRE] === GENRES_ANNONCE.prelevement && A[k * AN_LARGEUR + AN_ETAT] === 0 && A[k * AN_LARGEUR + AN_C0] >= 0) r = k * AN_LARGEUR;
  if (r < 0) return null;
  for (let k = 0; k < EP_LIGNES; k++) if (E[k * EP_LARGEUR + EP_NUMERO] !== VIDE && E[k * EP_LARGEUR + EP_TYPE] === TYPES_EPINGLE.relier) return null;
  const coupe = [0, 1, 2].map(k => A[r + AN_C0 + k]).filter(i => i >= 0), P = vue.proprio, mien = i => P[i] === JOUEUR, hors = i => mien(i) && !coupe.includes(i);
  const tenu = parcourir(vue, coeursDe(vue).filter(hors), hors), part = corpsRelie(vue).filter(i => tenu[i] < 0 && !coupe.includes(i));
  // de chaque côté, loin de la coupe : la plus courte traversée par les cellules libres, puis la règle de Relier la juge
  const loin = parcourir(vue, coupe, mien), depuis = part.filter(i => loin[i] >= ECART_COUPE);
  if (depuis.length === 0) return null;
  const de = new Int32Array(vue.N).fill(-1);
  const libre = parcourir(vue, depuis, i => P[i] === 0 || (tenu[i] >= 0 && loin[i] >= ECART_COUPE), de, RELIER_MAX + 1);
  let b = -1;
  for (let i = 0; i < vue.N; i++) if (libre[i] > 0 && tenu[i] >= 0 && (b < 0 || libre[i] < libre[b])) b = i;
  if (b < 0) return null;
  const p = lieuDe(vue, de[b]), q = lieuDe(vue, b);
  return apercuRelier(vue, [p.x, p.y], [q.x, q.y]).refus === null ? { a: [p.x, p.y], b: [q.x, q.y], coupe: lieuDe(vue, coupe[coupe.length >> 1]) } : null;
}
const causeRelier = vue => brasARelier(vue)?.coupe ?? null;

/** [Repartir] (décision 261 f) : il a touché la case de son propre cœur, son ordre s'est effacé, et ce cœur y est toujours. */
function causeArrete(vue, etat) {
  const a = etat.arrete ?? null, T = vue.trajets; if (a === null || T === undefined || T[a.coeur * TJ_LARGEUR + TJ_ETAT] !== 0) return null;
  return vue.coeurs[a.coeur * CO_LARGEUR + CO_X] === a.x && vue.coeurs[a.coeur * CO_LARGEUR + CO_Y] === a.y ? a : null;
}

/** (Décision 191 a) Un flocon qu'une rivale approche à moins de cellules que cela n'est pas un endroit où envoyer ton cœur : elle l'y mangerait (coeur.js, corpsEtranger). */
export const RIVALE_PRES = 6;
function rivalePres(vue, i) {
  const x = i % vue.W, y = (i - x) / vue.W;
  for (let v = Math.max(0, y - RIVALE_PRES); v <= Math.min(vue.H - 1, y + RIVALE_PRES); v++) for (let u = Math.max(0, x - RIVALE_PRES); u <= Math.min(vue.W - 1, x + RIVALE_PRES); u++) {
    const q = vue.proprio[v * vue.W + u];
    if (q > JOUEUR && q < 255 && (u - x) ** 2 + (v - y) ** 2 <= RIVALE_PRES ** 2) return true;
  }
  return false;
}
const affame = (vue, r) => vue.coeurs[r * CO_LARGEUR + CO_FAIM] >= FAIM_AFFAME, envoye = (r, vue) => ordreDuCoeur(vue, r) > 0;
/**
 * (Décision 191 a) Où envoyer un cœur affamé qui ne marche pas (`marche(r, vue)` : il va déjà quelque part) : `{ coeur, x, y }`, la cellule de ton corps la
 * plus proche de lui, par ton corps, sur un flocon tenu qu'aucune rivale n'approche ; null s'il n'a pas faim, ou si elle est à LOIN_DU_FLOCON pas ou moins.
 * `seul` : ce cœur seulement ; `M` : les cellules de tes cœurs qui se déplacent, déjà lues par la toile (J1-21 : relues toutes les dix tics, elles mettraient
 * des nombres au tas). Lue par la toile, [Cœur] armé (trace-ordres.js) : le joueur a choisi ce geste, elle lui montre où ; rien ne le lui propose (décision 209).
 */
export function conseilCoeur(vue, seul = -1, marche = envoye, M = coeursMobiles(vue)) {
  const C = vue.coeurs;
  let pas = null, de = null;
  for (let r = 0; r < M.length; r++) {
    if (M[r] < 0 || (seul >= 0 && r !== seul) || !affame(vue, r) || C[r * CO_LARGEUR + CO_CIBLE_X] >= 0 || marche(r, vue)) continue;
    if (pas === null) { de = new Int32Array(vue.N).fill(-1); pas = parcourir(vue, floconsTenus(vue).flat().filter(i => !rivalePres(vue, i)), i => vue.proprio[i] === JOUEUR, de); }
    if (pas[M[r]] > LOIN_DU_FLOCON) return { coeur: r, ...lieuDe(vue, de[M[r]]) };
  }
  return null;
}

/** Route : un Appel neuf dont le chemin, murs contournés, fait plus de ALLONGE fois la ligne droite. */
function causeRoute(vue) {
  const E = vue.epingles;
  let relie = null;
  for (let r = 0; r < EP_LIGNES; r++) {
    const b = r * EP_LARGEUR, x = E[b + EP_X], y = E[b + EP_Y];
    if (E[b + EP_NUMERO] === VIDE || (E[b + EP_TYPE] !== TYPES_EPINGLE.gisement && E[b + EP_TYPE] !== TYPES_EPINGLE.etendue) || vue.tic - E[b + EP_T0] > NEUF) continue;
    let droit = Infinity;
    for (const i of relie ??= corpsRelie(vue)) { const dx = Math.abs((i % vue.W) - x), dy = Math.abs(Math.floor(i / vue.W) - y), d = Math.max(dx, dy) + 0.4 * Math.min(dx, dy); if (d < droit) droit = d; }
    const etape = droit > 0 && droit < Infinity ? apercuRoute(vue, [[x, y]]).etapes[0] : undefined;
    if (etape !== undefined && etape.longueur >= ETAPE_MIN && etape.longueur > ALLONGE * droit) return { x, y };
  }
  return null;
}

/** Lever (209-3) : un [Tenir] posé sur un bras depuis TENU_ASSEZ tics, et ce bras tient à ton cœur ; `numero` : l'épingle que lève le bouton. Un Relier n'y est pas : son passage
 * porte ton corps jusqu'au bout dans 45 parties du Détour sur 50, et sa ligne dit déjà qu'il tient tant que son Appel y reste. */
function causeLever(vue) {
  const E = vue.epingles;
  for (let r = 0; r < EP_LIGNES; r++) {
    const b = r * EP_LARGEUR, x = E[b + EP_X], y = E[b + EP_Y];
    if (E[b + EP_NUMERO] === VIDE || E[b + EP_TYPE] !== TYPES_EPINGLE.tenir || vue.tic - E[b + EP_T0] < TENU_ASSEZ || tenirAttire(vue, x, y)) continue;
    if (corpsRelie(vue).includes(y * vue.W + x)) return { x, y, numero: E[b + EP_NUMERO] };
  }
  return null;
}

/** (209-3) La ligne d'un [Tenir] à lever revient, à un autre [Tenir], et tant de secondes au moins après la fois d'avant. */
export const REVIENT_LEVER = 60;
/** (221 b) Celle de la Lame revient quand sa cause s'est tue (le trait n'y est plus : coupé, hors de portée, son cœur caché), et tant de secondes au moins après la fois d'avant. */
export const REVIENT_LAME = 60;
/** (261 b) Celle d'un cœur qui attend son corps : il a repris sa route, puis il attend ailleurs. */
export const REVIENT_ATTEND = 10;
const ligne = o => Object.freeze({ ordre: null, bouton: null, tient: 2, lache: 2, tousLes: 1, revient: 0, calme: null, texte: TEXTES_PROPOSITIONS[o.id], ...o });
/** (161 h, 168 e) Les propositions, dans l'ordre où elles passent. Le bit k du masque vues() est PROPOSITIONS[k] : une ligne neuve s'ajoute à la fin, ou le masque gardé ment. */
export const PROPOSITIONS = Object.freeze([
  ligne({ id: 'mordre', bouton: 'mordre', notion: 'morsure', tient: 1, lache: 1, cause: causeMordre }),
  // (un passage se cherche sur toute la maille, 6 ms sous charge : toutes les deux secondes ; un scalpel s'annonce trois minutes avant, et sa cause ne clignote pas)
  ligne({ id: 'relier', ordre: 'relier', notion: 'relier', tient: 1, tousLes: 4, cause: causeRelier }),
  // (décision 209) [Cœur] est muet : « Ton cœur a faim ici : rapproche-le du flocon » disait vrai et n'aidait à rien. Un cœur du joueur qui a faim ne perd rien : arrivé au flocon, il
  // gagne autant de parties que resté chez lui (69 et 69 sur 85) ; arrêté en chemin parce que son bras est coupé, moins (8 et 11 sur 12). L'étiquette du cœur, la case et l'endroit
  // que montre [Cœur] armé restent.
  ligne({ id: 'coeur', ordre: 'coeur', notion: 'deplacerCoeur', texte: null, cause: null }),
  ligne({ id: 'tenir', ordre: 'tenir', notion: 'tenir', texte: null, cause: null }),
  // (décision 209) [Tenir] est muet : « Ce bras s'amincit : tiens-le » se disait d'un Tronc en sursis (la détection ne l'a pas revu), et le bras était toujours là une
  // minute après. Aucune lecture de sa masse n'annonce une rupture deux fois sur trois. Le geste reste dans la barre ; la ligne garde son rang, et son bit.
  ligne({ id: 'route', ordre: 'route', notion: 'route', cause: causeRoute }),
  // (décision 209) [D'abord] est muet : « Tes bras se partagent » se disait d'un Appel sans service trois secondes, et le bras y allait seul deux fois sur trois. Serrée
  // jusqu'à dire vrai, la condition vient quand l'Appel s'use : suivie ou non, le bras n'y arrive pas dans la minute. Le geste reste dans la barre et sur la feuille.
  ligne({ id: 'dabord', ordre: 'dabord', notion: 'priorite', texte: null, cause: null }),
  ligne({ id: 'lever', bouton: 'lever', notion: 'tenir', lache: 1, cause: causeLever, revient: REVIENT_LEVER, calme: vue => causeLever(vue) === null }),
  // (décision 221 b) la coupe après laquelle son cœur ne mange plus ; une recherche sur les traits à portée : une lecture sur deux
  ligne({ id: 'lame', ordre: 'lame', notion: 'coupe', tousLes: 2, cause: traitQuiAffame, revient: REVIENT_LAME, calme: (vue, etat, echelle) => traitQuiAffame(vue, etat, echelle) === null }),
  // (décision 261 f) la réponse à son geste, comme [Mordre] : elle passe devant, et se redit à chaque arrêt
  ligne({ id: 'arrete', bouton: 'repartir', notion: 'deplacerCoeur', tient: 1, lache: 1, cause: causeArrete, revient: 1, calme: (vue, etat) => causeArrete(vue, etat) === null }),
  // (décision 261 b) il attend depuis un pouls : laissé là, il n'avait pas bougé une minute après ; son corps appelé, il repartait. Elle revient quand il a avancé, et attend encore plus loin
  ligne({ id: 'attend', bouton: 'appelCorps', notion: 'deplacerCoeur', tient: 60 / PAS_PROPOSITION, lache: 1, cause: appelerIci, revient: REVIENT_ATTEND, calme: vue => appelerIci(vue) === null }),
]);
const MORDRE = 0, LAME = 7, ARRETE = 8, TOUTES = (1 << PROPOSITIONS.length) - 1;
const dite = (p, c) => ({ id: p.id, ordre: p.ordre, bouton: p.bouton, numero: c.numero ?? 0, texte: p.texte, x: c.x, y: c.y });

/** (161 h) La proposition que mérite cette trame, ou null : la première ligne de la table dont l'ordre est ouvert et la cause vraie. `etat` : celui du contrôle (sa demande `jusquici`). */
export function proposer(vue, etat = {}, { notions = null } = {}) {
  for (const p of PROPOSITIONS) {
    const c = p.cause !== null && Array.isArray(notions) && notions.includes(p.notion) ? p.cause(vue, etat) : null;
    if (c !== null) return dite(p, c);
  }
  return null;
}

// (161 h) ce que le joueur est en train de faire : rien ne se propose par-dessus
export const occupe = e => e.lame === true || !!(e.arme || e.ruban || e.question || e.fantome || e.feuille || e.loupe || e.lecture || e.pioche);
const rivales = { n: 0, lignes: [] };
/** (162) Azur annonce, avec sa date, une coupe sur toi ou la fin de ton cœur : son étiquette est sur la carte, le conseil attend. */
export function dangerDate(vue) {
  epinglesRivales(vue, rivales);
  for (let k = 0; k < rivales.n; k++) { const l = rivales.lignes[k]; if (l.decompte >= 0 && (l.genre === GENRES_INTENTION.coupeEtrangere || l.genre === GENRES_INTENTION.sort)) return true; }
  return false;
}

/**
 * Les propositions d'une partie d'un lieu. `notions` : celles du lieu ; `vues` : le masque des lignes déjà dites ici. Rend `{ trame(vue, temps,
 * ctx), avancer(temps, ctx), proposition(), fermer(), vues(), version() }` ; ctx : `{ etat (du contrôle), rencontre (vrai : une bulle de première
 * rencontre est montrée), carte (vrai : une carte pleine), echelle (236 c : les px d'une case à l'écran) }`. proposition() rend la même forme que la bulle de rencontres.js, plus
 * `ordre` (la case qui bat) et `bouton`, un objet repris, ou null ; version() change dès que ce qu'elle rend change.
 */
export function creerPropositions({ notions = null, vues = 0 } = {}) {
  const n = PROPOSITIONS.length, ouverte = PROPOSITIONS.map(p => p.cause !== null && Array.isArray(notions) && notions.includes(p.notion));
  const dite = new Float64Array(n).fill(-Infinity), calme = new Uint8Array(n);   // (191 a) l'instant où une ligne qui revient a fini, et si sa cause s'est tue depuis
  const tient = new Int32Array(n), manque = new Int32Array(n), reste = new Float64Array(n).fill(DUREE_PROPOSITION), lieux = PROPOSITIONS.map(() => ({ x: 0, y: 0, numero: 0, coupe: null }));
  const sortie = { id: '', titre: '', texte: '', ordre: null, bouton: null, numero: 0, partante: false, ancre: { genre: 'monde', x: 0, y: 0, place: null } };
  let vu = (Number.isInteger(vues) ? vues : 0) & TOUTES & ~(1 << MORDRE);
  for (let k = 0; k < n; k++) if ((vu & (1 << k)) !== 0) reste[k] = 0;   // déjà dite ici, avant ce chargement
  const guide = { tic: -Infinity, coupe: null };   // (221 b) la Lame armée, le trait à suivre
  let montree = -1, tic = -Infinity, instant = null, version = 0, demande = null, demandeVue = null, danger = false, lecture = -1;

  const finie = k => (k === MORDRE ? demande === null : reste[k] <= 0);
  function finir(k) { if (k === MORDRE) demande = null; else { reste[k] = 0; vu |= 1 << k; dite[k] = instant ?? -Infinity; calme[k] = 0; } tient[k] = 0; }
  // celle qui se montre : personne pendant une visée ; [Mordre] d'abord ; puis celle qui est déjà là, puis la première de la table
  function choisir(ctx) {
    const etat = ctx.etat ?? {}, avant = montree;
    let k = -1;
    if (!occupe(etat) && ctx.carte !== true) {
      if (tient[MORDRE] >= PROPOSITIONS[MORDRE].tient && !finie(MORDRE)) k = MORDRE; else if (tient[ARRETE] > 0 && !finie(ARRETE)) k = ARRETE;
      else if (!danger && (!ctx.rencontre || (avant > MORDRE && !finie(avant)))) {
        if (avant > MORDRE && tient[avant] > 0 && !finie(avant)) k = avant;
        else for (let q = 1; q < n && k < 0; q++) if (tient[q] >= PROPOSITIONS[q].tient && !finie(q)) k = q;
      }
    }
    if (k > MORDRE) vu |= 1 << k;
    if (k !== avant) { montree = k; version++; }
  }
  return {
    trame(vue, temps, ctx = {}) {
      if (!vue) return;
      const etat = ctx.etat ?? {};
      if (vue.tic < tic) { tic = -Infinity; tient.fill(0); demande = null; }   // une partie rejouée : ce qui a été dit ici reste dit
      if ((etat.jusquici ?? null) !== demandeVue) { demandeVue = etat.jusquici ?? null; demande = demandeVue; tient[MORDRE] = 0; }
      if (vue.tic - tic >= PAS_PROPOSITION) {
        tic = vue.tic; danger = dangerDate(vue); lecture++;
        for (let k = 0; k < n; k++) {
          const p = PROPOSITIONS[k];
          if (ouverte[k] && p.revient > 0 && finie(k)) {
            if (p.calme(vue, etat, ctx.echelle)) calme[k] = 1;
            if (calme[k] === 1 && temps - dite[k] >= p.revient) { reste[k] = DUREE_PROPOSITION; vu &= ~(1 << k); manque[k] = 0; }
          }
          if (!ouverte[k] || finie(k) || lecture % p.tousLes !== 0) continue;
          const c = p.cause(vue, etat, ctx.echelle); lieux[k].coupe = c?.coupe ?? null;
          if (c !== null) { lieux[k].numero = c.numero ?? 0; manque[k] = 0; tient[k]++; if (lieux[k].x !== c.x || lieux[k].y !== c.y) { lieux[k].x = c.x; lieux[k].y = c.y; if (k === montree) version++; } }
          else if (tient[k] < p.tient) tient[k] = 0;
          else if (++manque[k] >= p.lache && !(p.bouton === null && k === montree && DUREE_PROPOSITION - reste[k] < LECTURE_MIN)) { manque[k] = 0; if (k === montree || (vu & (1 << k)) !== 0) finir(k); else tient[k] = 0; }   // montrée, elle est dite
        }
      }
      choisir(ctx);
    },
    /** Le temps passe : la ligne montrée s'use, hors de la pause ; l'ordre qu'elle propose, armé, la ferme. */
    avancer(temps, ctx = {}) {
      if (!Number.isFinite(temps)) return;
      const etat = ctx.etat ?? {}, dt = instant === null ? 0 : Math.max(0, temps - instant), arme = etat.lame === true ? 'lame' : etat.arme;
      instant = temps;
      if (arme) for (let k = 1; k < n; k++) if (PROPOSITIONS[k].ordre === arme && (vu & (1 << k)) !== 0 && !finie(k)) finir(k);
      if (montree > MORDRE && !occupe(etat) && etat.pause !== true) { reste[montree] -= dt; if (reste[montree] <= 1e-9) finir(montree); }
      choisir(ctx);
    },
    /** La proposition montrée (un objet repris), ou null. */
    proposition() {
      if (montree < 0) return null;
      const p = PROPOSITIONS[montree], o = sortie;
      o.id = p.id; o.texte = p.texte; o.ordre = p.ordre; o.bouton = p.bouton; o.numero = lieux[montree].numero; o.ancre.x = lieux[montree].x; o.ancre.y = lieux[montree].y;
      return o;
    },
    /**
     * (Décision 221 b) Le trait à suivre, { x0, y0, x1, y1 } en cellules, ou null : avec sa bulle, puis tant que la Lame est armée, même sans la bulle, s'il y en a un ; pas pendant l'aperçu d'une
     * coupe, qui montre la sienne. Relu tous les PAS_PROPOSITION tics. (236 c) `echelle` : les px d'une case, il en fait 24 au moins.
     */
    trait(vue, etat, echelle) {
      if (montree === LAME) return lieux[LAME].coupe;
      if (!vue || !ouverte[LAME] || etat?.lame !== true || etat.fantome) { guide.tic = -Infinity; return null; }
      if (Math.abs(vue.tic - guide.tic) >= PAS_PROPOSITION) { guide.tic = vue.tic; guide.coupe = traitQuiAffame(vue, etat, echelle)?.coupe ?? null; }
      return guide.coupe;
    },
    /** La croix : elle s'en va, et reste dite. */
    fermer() { if (montree >= 0) { finir(montree); montree = -1; version++; } },
    vues: () => vu,
    version: () => version,
  };
}
