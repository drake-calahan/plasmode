// PLASMODE v2 — la toile 2D au-dessus de la toile WebGL (cahier du J1, § 5.4, § 5.7, § 7.6) : la lentille Flux, les
// épingles, les taches floues, la flèche du cœur affamé, les contours des structures, et ce que la peau ne reçoit pas :
// le cœur (un disque centré sur sa cellule, de 0,6 cellule, porté à 1 cellule quand trésor_S ≥ plafond_S) et le Lobe gras
// (le contour des cellules que rend lobeDe). Les positions viennent de la caméra ; tout se lit dans la trame.
//
// Deux couches, comme le bandeau : scene(vue, etat, camera, options) dit ce qui se dessine, en px de l'écran (Node le
// lit) ; creerLentilles({ toile }).dessiner(...) le pose sur la toile. La lentille Flux (etat.lentille === 1) écrit le
// débit de chaque tronçon épais en son milieu, le reste de chaque gisement révélé sur son centre et le Revenu du dernier
// pouls sous le cœur (suivi de « repu » tant qu'il l'est) ; les restes et le Revenu se posent d'abord, puis les tronçons
// par débit décroissant, et une étiquette qui en chevauche une déjà posée se cache (toujours la plus faible). Rien
// n'est écrit sur une tache floue. La flèche du cœur affamé se voit toujours, sans lentille.
import { tracerFils } from './nom-a-cote.js';
import { COULEURS_LAME, tracerTraitLame } from './trace-lame.js';
import { versEcran, versEcranDans, estPortrait } from './camera.js';
import { RAYON_EPINGLE, TETE_EPINGLE, RAYON_TETE, SOMMET_EPINGLE, RAYON_JALON, SOMMET_JALON, tetesDe, tetesNeuves, RAYON_SITE, rayonCoeur, ligneStructure } from './selection.js';
import { tenirAttire, RAYON_Z, jetonsVus, lobeDe, LOBE_MAX, epinglesRivales, placeEpingleRivale, observateurDe, resteMenace, poussees, structuresAutres, siteDe, celluleAzur, coeurAzur, etatAzur, soucheDe, soucheMontree, relationsDe, contactAvec, FAIM_MUETTE, marcheDuCoeur, ordreDuCoeur, coeurAttendCorps, coeurCoupe, suitCoeur } from './vue-ecran.js';
import { insecable } from './textes/typographie.js';
import { partFrontCommun } from './textes/acte2.js';
import { motEpingleRivale, motPoussee, aPoussee, boitesAnnonces } from './annonces.js';
import { FAIM_AFFAME } from './observer.js';
import {
  VIDE, OB_GISEMENT, GI_NUMERO, GI_X, GI_Y, GI_RESTE, GI_RESTE_INITIAL, GI_DEBIT, GI_TENU_RAYON, GI_LARGEUR, rayonDe, GI_LIGNES, TA_NUMERO, TA_CX, TA_CY, TA_RAYON, TA_CLASSE, TA_LARGEUR,
  TA_LIGNES, EP_NUMERO, EP_X, EP_Y, EP_TYPE, EP_T0, EP_LARGEUR, EP_LIGNES, CO_X, CO_Y, CO_REPU, CO_FAIM, CO_TRESOR, REPU_PROVISOIRE, CM_PAS, CM_PREMIER, CM_LARGEUR, TJ_ETAT, TJ_PAS, TJ_AU_DELA, TJ_PREMIER, TJ_LARGEUR, TJ_CHEMIN, PAS_X, PAS_Y, PAS_PAR_ENTIER,
  CO_LARGEUR, CO_LIGNES, BI_REVENU, BI_SURPLUS, ST_NUMERO, ST_LARGEUR, ST_LIGNES, TR_X0, TR_Y0, TR_X1, TR_Y1, TR_DEBIT, TR_LARGEUR,
  TR_LIGNES, NOMS_TYPES_EPINGLE, TYPES_EPINGLE, ST_TYPE, TYPES_STRUCTURE, TB_FRAGILITE, GENRES_INTENTION, GENRES_ANNONCE, VI_FAIM, CONTACT_SANS_PERTE,
  CP_SAT, CP_STOCK, CP_LARGEUR, RE_COLONIE, RE_LARGEUR, JOUEUR, SH_SEL, SH_HAB, PH_ECHELLE, SG_LIGNES, ETATS_SITE, SO_VIVANT, SO_NUMERO, SO_SOUCHE, SO_HUMEUR, SO_LARGEUR, SO_LIGNES,
} from './lecteur-trame.js';
import { ETIQUETTES, etiquetteDebit, etiquetteReste, etiquetteColonie, etiquetteRevenu, etiquetteFaim, etiquetteOrdre, ordreCourt, COEUR_ATTEND, COEUR_ATTEND_COURT, COEUR_COUPE, COEUR_COUPE_COURT, aFaim, COEUR_SANS_SUCRE, COEUR_PEU, COEUR_FAIM_COURT, COEUR_PART_COURT, rnd, nomStructure } from './textes/eveil.js';
import { tombeDans, fragiliteDe, FLOCON_VIDE, decompteMenace, ETIQUETTE_OBJECTIF, etiquetteRivale, coeurDe, plaqueScalpel, plaqueLampe } from './textes/acte1.js';
import { memoire, tableEntiers, tronquer } from './garde.js';
import { placerRessenti, tracerRessenti } from './ressenti.js';
import { ordresDans, cederBulle, cederMenaces, tracerOrdres, tracerJalons, tracerVisee, poserRuban, poserMotTrait, sousPanneau } from './trace-ordres.js';
import { NUMEROS, CHIFFRES, numerosDe } from './numeros.js';
import { LENTILLE_BESOINS, LENTILLE_TRACES } from './controle.js';
import { demiPastille } from './dessins-signes.js';
import { placerGoutte } from './ecarts.js';

/** La taille du texte des étiquettes (px) et la hauteur de leur cadre. */
export const TAILLE_TEXTE = 14, HAUTEUR_ETIQUETTE = 18;
/** La largeur estimée d'une étiquette sans toile pour la mesurer : 8 px par signe et 4 px de chaque côté. */
export const largeurTexte = texte => 8 * [...String(texte)].length + 8;

const POLICE = `600 ${TAILLE_TEXTE}px system-ui, -apple-system, "Segoe UI", sans-serif`;
const POLICE_NUMERO = POLICE.replace(/^600 /, '700 ');   // (199 d) le numéro d'une épingle, dans sa tête, qui ne grandit pas avec l'écran
// (lot U1a, U1-3 ; audit § 3.4) l'or de l'objectif : l'anneau et la plaque de son étiquette sur la toile
const COULEUR_OBJECTIF = '#ffd27a';
// (lot U1c, U1-10 ; audit § 3.4) le bleu d'Azur : son anneau et la plaque de son étiquette ; le texte sombre dessus
export const COULEUR_AZUR = '#6cb2ff';
const TEXTE_AZUR = '#04121f';
/** (Lot U1a, U1-1) La police des étiquettes de la toile à l'échelle e de l'écran (echelle.js) : 14 px à 1, 19 px à 1,35. */
export const policeToile = e => (e === 1 ? POLICE : `600 ${Math.round(TAILLE_TEXTE * e)}px system-ui, -apple-system, "Segoe UI", sans-serif`);
const AUCUNE_PLACE = Object.freeze([]);   // (décision 91 a) aucune place du bandeau à éviter
const DECALAGE_FLECHE = 12;   // px : l'étiquette de la flèche, au-dessus ou au-dessous de son trait
const PAS_FLECHE = TJ_CHEMIN;   // les pas d'un chemin, au plus : ceux d'un ordre (champ 60, décision 230 a) ; le champ 52 en porte moins
const PRES_FLECHE = 30, TIRETS_LOIN = [7, 6];   // l'étiquette d'un long trajet se pose près de son cœur : elle ne compte que ses premiers pas ; le trait, là où le corps n'est pas encore

const dedans = (vue, x, y) => Number.isInteger(x) && Number.isInteger(y) && x >= 0 && y >= 0 && x < vue.W && y < vue.H;
const chevauche = (p, q) => Math.abs(p.x - q.x) < (p.l + q.l) / 2 && Math.abs(p.y - q.y) < (p.h + q.h) / 2;

// ---------------------------------------------------------------- les réserves (un redessin n'alloue rien)

// Second contrôle du lot C, arbitrage 1 (08/12) : un redessin n'alloue rien. Les listes que rend la scène se remplissent
// par le rang et se raccourcissent par pop (qui garde leur place ; `length = 0` la rend, et chaque image la redemandait) ;
// leurs objets, les côtés des contours, la flèche, le ruban et les étiquettes viennent de réserves gardées pour chaque
// sortie (TRAVAUX), hors de ce que la scène rend ; les textes qui changent sont gardés par leur valeur affichée (garde.js).
const TRAVAUX = new WeakMap(), TETES = tetesNeuves();
const RANGS = Array.from({ length: EP_LIGNES + 1 }, (_, k) => String(k + 1));
// (décision 186 b) les mots d'un déplacement ordonné, un par nombre de pas, gardés : la flèche se refait à chaque image
const MOTS_ORDRE = [], MOTS_ORDRE_COURTS = [];
const motOrdre = pas => (MOTS_ORDRE[pas] ??= etiquetteOrdre(pas)), motOrdreCourt = pas => (MOTS_ORDRE_COURTS[pas] ??= ordreCourt(pas));
const TEXTE_FAIM = etiquetteFaim(''), TEXTE_CHERCHE = etiquetteFaim('', false), TEXTE_FAIM_VERS = etiquetteFaim('corps'), TEXTE_PART_VERS = etiquetteFaim('corps', false);
// les restes et les débits de la lentille Flux, écrits d'avance jusqu'à 4 095 S
const RESTES = tableEntiers(etiquetteReste, 4095, GI_LIGNES), COLONIES = tableEntiers(etiquetteColonie, 511, GI_LIGNES), DEBITS = tableEntiers(etiquetteDebit, 4095, TR_LIGNES);

function travail(sortie) {
  let t = TRAVAUX.get(sortie);
  if (t === undefined) {
    t = {
      reserve: { taches: [], flocons: [], vides: [], epingles: [], zones: [], marques: [], coeurs: [], cotes: [], contours: [], etiquettes: [] },
      nCotes: 0, nEtiquettes: 0, nFaits: 0, nContours: 0,
      // la flèche : son trait brisé, `pas` segments par les points (px, py), de (x0, y0) à (x1, y1), et la place de son étiquette (x, y : le centre ; l × h)
      fleche: { x0: 0, y0: 0, x1: 0, y1: 0, texte: '', court: '', trait: false, repu: false, x: 0.5, y: 0.5, l: 0.5, h: HAUTEUR_ETIQUETTE, autre: 0.5, lCourt: 0.5, pas: 0, plein: 0, px: new Int32Array(PAS_FLECHE + 1), py: new Int32Array(PAS_FLECHE + 1),
        boites: Array.from({ length: PAS_FLECHE }, () => ({ l: 0.5, h: 0.5, x: 0.5, y: 0.5 })) },   // celles de ses segments (boitesDuTrajet)
      ruban: { x0: 0, y0: 0, x1: 0, y1: 0, valide: false, de: 0.5, a: 0.5, texte: ETIQUETTES.appel, n: 0, xs: [], ys: [] },
      etiquettes: { posees: [], cachees: [] },
      p: { x: 0, y: 0 }, q: { x: 0, y: 0 },
      faits: new Int32Array(ST_LIGNES), ordre: new Int32Array(TR_LIGNES), choix: new Int32Array(EP_LIGNES),
      revenu: memoire((r, repu) => etiquetteRevenu(r, repu)),
      // (lot U1d, U1-12) les menaces que la scène lit sous u1, et les étiquettes fortes de l'ordre de priorité
      menaces: { menaces: [], cellules: [] }, observateur: {}, fortes: [], detachees: null,
    };
    TRAVAUX.set(sortie, t);
  }
  return t;
}
// Un objet que la scène réutilise naît avec sa forme à lui, ses coordonnées en nombres à virgule. Né de `{}`, son champ `x` aurait celle de tous les objets vides du programme : un seul qui y range autre chose
// qu'un nombre, et chaque `o.x = p.x` alloue 16 octets (244 : 155 octets de plus par redessin, pour un module de plus ailleurs). Leur prototype reste celui d'un objet simple.
function Disque() { this.x = 0.5; this.y = 0.5; this.r = 0.5; }
function Fil() { this.x0 = 0.5; this.y0 = 0.5; this.x1 = 0.5; this.y1 = 0.5; this.trace = false; }
function Boite() { this.x = 0.5; this.y = 0.5; this.l = 0.5; this.h = 0.5; }
Disque.prototype = Boite.prototype = Fil.prototype = Object.prototype;
// l'objet de rang n de la liste l, pris dans sa réserve
function objet(reserve, l, n, Forme = Object) {
  let o = reserve[n];
  if (o === undefined) { o = new Forme(); reserve[n] = o; }
  l[n] = o;
  return o;
}

// ---------------------------------------------------------------- la lentille Flux

// Une étiquette de la réserve, posée au point (x2 / 2, y2 / 2) du monde. Les coordonnées passent doublées, en entiers :
// un nombre à virgule passé à une fonction que le compilateur n'insère pas est mis en boîte, à chaque appel (de même, le
// débit d'un tronçon est écrit par l'appelant). Ses champs naissent nombres à virgule.
function etiquetteDans(t, camera, mesurer, genre, texte, x2, y2) {
  const r = t.reserve.etiquettes;
  let o = r[t.nEtiquettes];
  if (o === undefined) { o = { genre: '', texte: '', x: 0.5, y: 0.5, l: 0.5, h: 0.5, debit: 0.5 }; r[t.nEtiquettes] = o; }
  t.nEtiquettes++;
  versEcranDans(camera, x2, y2, t.p, 0.5);
  o.genre = genre; o.texte = texte; o.x = t.p.x; o.y = t.p.y; o.l = mesurer(texte); o.h = HAUTEUR_ETIQUETTE; o.debit = 0;
  return o;
}
const visibleDans = (e, L, H) => e.x >= 0 && e.y >= 0 && e.x <= L && e.y <= H;

// Les étiquettes de la lentille Flux dans les listes de t.etiquettes (voir etiquettesFlux).
function etiquettesDans(vue, camera, mesurer, t) {
  const posees = t.etiquettes.posees, cachees = t.etiquettes.cachees, L = camera.largeurEcran, H = camera.hauteurEcran;
  let np = 0, nc = 0;
  t.nEtiquettes = 0;
  const G = vue.gisements, R = vue.retenue;   // (lot T3-6) une colonie se compte en P
  for (let r = 0; r < GI_LIGNES; r++) {
    const b = r * GI_LARGEUR;
    if (G[b + GI_NUMERO] < 0) continue;
    const e = etiquetteDans(t, camera, mesurer, 'gisement', (R !== undefined && R[r * RE_LARGEUR + RE_COLONIE] >= 0 ? COLONIES : RESTES)(Math.round(G[b + GI_RESTE]) | 0, r), 2 * G[b + GI_X] + 1, 2 * G[b + GI_Y] + 1);
    if (visibleDans(e, L, H)) posees[np++] = e; else t.nEtiquettes--;
  }
  const C = vue.coeurs;
  for (let r = 0; r < CO_LIGNES; r++) {
    if (C[r * CO_LARGEUR + CO_X] < 0) continue;
    const texte = t.revenu(rnd(vue.bilan[BI_REVENU]) | 0, (C[r * CO_LARGEUR + CO_REPU] & 1) === 1);
    const e = etiquetteDans(t, camera, mesurer, 'revenu', texte, 2 * C[r * CO_LARGEUR + CO_X] + 1, 2 * C[r * CO_LARGEUR + CO_Y] + 1);
    e.y += rayonCoeur(vue, r) * camera.echelle + HAUTEUR_ETIQUETTE;
    if (visibleDans(e, L, H)) posees[np++] = e; else t.nEtiquettes--;
    break;
  }
  // les tronçons par débit décroissant (à débit égal, par rang) : un tri par insertion des rangs, sans tableau neuf
  const T = vue.troncons, ordre = t.ordre;
  let n = 0;
  for (let r = 0; r < TR_LIGNES; r++) {
    if (T[r * TR_LARGEUR + TR_X0] < 0) continue;
    const d = T[r * TR_LARGEUR + TR_DEBIT];
    let k = n++;
    while (k > 0 && T[ordre[k - 1] * TR_LARGEUR + TR_DEBIT] < d) { ordre[k] = ordre[k - 1]; k--; }
    ordre[k] = r;
  }
  for (let a = 0; a < n; a++) {
    const r = ordre[a], b = r * TR_LARGEUR, debit = T[b + TR_DEBIT];
    const e = etiquetteDans(t, camera, mesurer, 'troncon', DEBITS(Math.round(debit) | 0, r), T[b + TR_X0] + T[b + TR_X1] + 1, T[b + TR_Y0] + T[b + TR_Y1] + 1);
    e.debit = debit;
    if (!visibleDans(e, L, H)) { t.nEtiquettes--; continue; }
    let cache = false;
    for (let q = 0; q < np && !cache; q++) cache = chevauche(e, posees[q]);
    if (cache) cachees[nc++] = e; else posees[np++] = e;
  }
  tronquer(posees, np); tronquer(cachees, nc);
  return t.etiquettes;
}

/**
 * Les étiquettes de la lentille Flux, posées dans l'ordre du § 5.4 : `{ posees, cachees }`, chacune
 * `{ genre: 'gisement' | 'revenu' | 'troncon', texte, x, y, l, h, debit }` (x, y : le centre, en px ; l, h : le cadre ;
 * debit : celui d'un tronçon, 0 sinon). Les restes des gisements révélés (champ 7) et le Revenu (sous le disque du premier cœur) se
 * posent d'abord, sans se cacher ; puis les tronçons épais (champ 16) par débit décroissant, chacun caché s'il chevauche
 * une étiquette posée. Une étiquette dont le centre sort de l'écran n'est pas posée. `mesurer(texte)` : la largeur d'une
 * étiquette (la toile mesure ; largeurTexte par défaut). Des listes neuves à chaque appel (la scène, elle, reprend les
 * siennes).
 */
export function etiquettesFlux(vue, camera, { mesurer = largeurTexte } = {}) {
  const e = etiquettesDans(vue, camera, mesurer, travail({}));
  return { posees: [...e.posees], cachees: [...e.cachees] };
}

// ---------------------------------------------------------------- les contours

/**
 * Le contour d'un ensemble de cellules (des indices de la maille de la vue) : les côtés de ses cellules qui touchent une
 * cellule hors de l'ensemble ou le bord de la maille, chacun `[x0, y0, x1, y1]` en coordonnées du monde (coins des
 * cellules ; un côté horizontal va vers la droite, un vertical vers le bas).
 */
export function contour(vue, cellules) {
  const W = vue.W, H = vue.H, dans = new Set(), cotes = [];
  for (const i of cellules) dans.add(i);
  for (const i of dans) {
    const x = i % W, y = (i - x) / W;
    if (y === 0 || !dans.has(i - W)) cotes.push([x, y, x + 1, y]);
    if (y === H - 1 || !dans.has(i + W)) cotes.push([x, y + 1, x + 1, y + 1]);
    if (x === 0 || !dans.has(i - 1)) cotes.push([x, y, x, y + 1]);
    if (x === W - 1 || !dans.has(i + 1)) cotes.push([x + 1, y, x + 1, y + 1]);
  }
  return cotes;
}

// Le contour en px de l'écran, sans allouer : les cellules sont marquées d'une génération (marques), les côtés pris dans
// la réserve de t. Mêmes côtés, dans le même ordre, que versPx(contour(...)) pour des cellules distinctes.
let marques = new Int32Array(0), generation = 0, cellulesRang = new Int32Array(0);
function coteDans(t, camera, segments, n, x0, y0, x1, y1) {
  const r = t.reserve.cotes;
  let s = r[t.nCotes];
  if (s === undefined) { s = [0, 0, 0, 0]; r[t.nCotes] = s; }
  t.nCotes++;
  versEcranDans(camera, x0, y0, t.p); s[0] = t.p.x; s[1] = t.p.y;
  versEcranDans(camera, x1, y1, t.p); s[2] = t.p.x; s[3] = t.p.y;
  segments[n] = s;
  return n + 1;
}
function contourDans(t, vue, camera, cellules, nCellules, segments, n) {
  const W = vue.W, H = vue.H;
  if (marques.length < vue.N) { marques = new Int32Array(vue.N); generation = 0; }
  const g = ++generation;
  for (let a = 0; a < nCellules; a++) marques[cellules[a]] = g;
  for (let a = 0; a < nCellules; a++) {
    const i = cellules[a], x = i % W, y = (i - x) / W;
    if (y === 0 || marques[i - W] !== g) n = coteDans(t, camera, segments, n, x, y, x + 1, y);
    if (y === H - 1 || marques[i + W] !== g) n = coteDans(t, camera, segments, n, x, y + 1, x + 1, y + 1);
    if (x === 0 || marques[i - 1] !== g) n = coteDans(t, camera, segments, n, x, y, x, y + 1);
    if (x === W - 1 || marques[i + 1] !== g) n = coteDans(t, camera, segments, n, x + 1, y, x + 1, y + 1);
  }
  return n;
}
// les cellules que le champ 4 donne au rang r + 1, dans cellulesRang ; rend leur nombre
function cellulesDuRang(vue, r) {
  if (cellulesRang.length < vue.N) cellulesRang = new Int32Array(vue.N);
  let n = 0;
  for (let i = 0; i < vue.N; i++) if (vue.structure[i] === r + 1) cellulesRang[n++] = i;
  return n;
}

// ---------------------------------------------------------------- la flèche du cœur affamé

/** La longueur minimale de la flèche du cœur affamé, en cellules : elle ne se cache jamais sous le disque du cœur. */
export const FLECHE_MIN = 3;

/**
 * La flèche du cœur affamé (§ 1.4, § 1.6, § 5.4 : « le cœur affamé part vers ce qui nourrit le corps : une flèche le
 * montre » ; toujours visible). (Décision 172 c, point 6) Elle suit le chemin que le cœur va prendre dans ton corps (champ 52, écrit par la règle de sa
 * marche : coeur.js, cheminDuCoeur), cellule par cellule, du cœur (rang r du champ 11) à sa cible. Forme d'avant : un trait droit vers la cible (champ 11),
 * ou le centre de son flocon ; le cœur du cinquième joueur neuf a reculé de quatre cellules pendant qu'elle pointait devant lui.
 * Sans chemin, l'étiquette seule au-dessus du cœur (`trait` faux) : « Cœur affamé » s'il a faim (`affame`, décision
 * 163 k), sinon « Ton cœur cherche à manger » ; jamais un trait vers un endroit où il ne va pas (décision 157 e, défaut N4 du second joueur neuf).
 * Un cœur qui reste en place dans un corps qui perd (`enPlace`) n'a pas de flèche : la cause seule, « Ton cœur ne reçoit rien » d'un Trésor vide, sinon « Peu de sucre arrive ici » (199 a, 3).
 * Un cœur `repu` ne porte que le mot court, « Ton cœur part manger » (décision 184 h ; avant, sa flèche sans un mot).
 * (Décision 186 b) Un cœur que le joueur envoie quelque part (`ordre`, ses pas au champ 52) a la même flèche, le long du chemin de son ordre, et dit
 * « Ton cœur va où tu l'envoies : 12 pas » ; à l'étroit, « Ton cœur y va : 12 pas ».
 * (Décision 230 a, lot T3-1) Le trajet d'un ordre se lit entier au champ 60 : `plein`, ses pas dans ton corps, en trait plein ; les autres en tirets, là où il n'est pas encore. Au bout
 * (`attend`), « Ton cœur attend que ton corps avance » ; coupé de ce corps, « Ton cœur est coupé de ton corps » (vue-ecran.js, coeurCoupe).
 * Un trait de moins de FLECHE_MIN pas est allongé dans la direction de son dernier pas. Écrit la flèche de t (p : le centre du cœur à
 * l'écran), la rend.
 */
// une largeur paire : la moitié d'une largeur impaire est un nombre à virgule, que la toile met en boîte
const pair = l => (Math.ceil(l) + 1) & -2;
function flecheFaim(vue, camera, r, hx, hy, p, t, mesurer, eviter, enPlace, affame, repu, ordre) {
  const f = t.fleche, tete = t.q, X = f.px, Y = f.py, T = vue.trajets, c = r * TJ_LARGEUR, entier = ordre > 0 && T !== undefined && T[c + TJ_ETAT] !== 0, attend = entier && coeurAttendCorps(vue, r), coupe = attend && coeurCoupe(vue, r) > 0;
  const C = entier ? T : vue.chemins, premier = entier ? c + TJ_PREMIER : r * CM_LARGEUR + CM_PREMIER, n = enPlace || C === undefined ? 0 : entier ? Math.min(PAS_FLECHE, T[c + TJ_PAS] + T[c + TJ_AU_DELA]) : C[r * CM_LARGEUR + CM_PAS];
  const px = Math.round(p.x) | 0, py = Math.round(p.y) | 0;   // aux pixels entiers : un nombre à virgule passé à la toile alloue (ecran-allocations)
  f.x0 = px; f.y0 = py; f.x1 = px; f.y1 = py; f.trait = n > 0; f.pas = n; f.plein = entier ? Math.min(n, T[c + TJ_PAS]) : n; X[0] = px; Y[0] = py;
  f.texte = coupe ? COEUR_COUPE : attend ? COEUR_ATTEND : ordre > 0 ? motOrdre(ordre) : enPlace ? (affame ? COEUR_SANS_SUCRE : COEUR_PEU) : n > 0 ? (affame ? TEXTE_FAIM_VERS : TEXTE_PART_VERS) : affame ? TEXTE_FAIM : TEXTE_CHERCHE;   // (décision 181 a)
  f.court = coupe ? COEUR_COUPE_COURT : attend ? COEUR_ATTEND_COURT : ordre > 0 ? motOrdreCourt(ordre) : affame ? COEUR_FAIM_COURT : COEUR_PART_COURT;
  f.l = pair(mesurer(f.texte)); f.h = HAUTEUR_ETIQUETTE;
  // plus court au portrait d'un téléphone, et là où le long ne trouve pas de place (poserFleche)
  f.lCourt = n > 0 ? pair(mesurer(f.court)) : 0;
  // (décision 184 h) un cœur repu, dont le panneau Économie dit déjà « Cœur repu », ne porte que le court, « Ton cœur part manger »
  if (n > 0 && (repu || 3 * f.l > 2 * camera.largeurEcran)) { f.texte = f.court; f.l = f.lCourt; }
  // la boîte du trait : l'étiquette se pose au-dessus ou au-dessous d'elle, jamais sur lui, du côté où est le cœur
  let gauche = px, droite = px, haut = py, bas = py, cx = hx, cy = hy;
  for (let k = 0; k < n; k++) {
    const d = (C[premier + ((k / PAS_PAR_ENTIER) | 0)] >> (3 * (k % PAS_PAR_ENTIER))) & 7;
    cx += PAS_X[d]; cy += PAS_Y[d]; centreDans(camera, cx, cy, tete); X[k + 1] = Math.round(tete.x); Y[k + 1] = Math.round(tete.y);
  }
  if (n > 0) {
    if (n < FLECHE_MIN) {   // un pixel de plus que le compte, qu'aucun arrondi ne la fasse plus courte
      const d = (C[premier + (((n - 1) / PAS_PAR_ENTIER) | 0)] >> (3 * ((n - 1) % PAS_PAR_ENTIER))) & 7, m = FLECHE_MIN - n;
      centreDans(camera, cx + m * PAS_X[d], cy + m * PAS_Y[d], tete); X[n] = Math.round(tete.x) + PAS_X[d]; Y[n] = Math.round(tete.y) + PAS_Y[d];
    }
    f.x1 = X[n]; f.y1 = Y[n];
    for (let k = 1; k <= n && k <= PRES_FLECHE; k++) { gauche = Math.min(gauche, X[k]); droite = Math.max(droite, X[k]); haut = Math.min(haut, Y[k]); bas = Math.max(bas, Y[k]); }
  }
  const dessus = haut - DECALAGE_FLECHE - (n > 0 ? HAUTEUR_ETIQUETTE / 2 : HAUTEUR_ETIQUETTE), dessous = bas + DECALAGE_FLECHE + (n > 0 ? HAUTEUR_ETIQUETTE / 2 : HAUTEUR_ETIQUETTE);
  const sousLui = bas - py < py - haut;   // le chemin monte : l'étiquette passe sous le cœur ; il descend, ou va droit : au-dessus
  f.y = sousLui ? dessous : dessus; f.autre = sousLui ? dessus : dessous;   // l'autre côté : poserFleche
  const x = Math.round((gauche + droite) / 2) | 0;
  // (décision 163 k) près d'un bord, elle rentre toute à l'écran ; hors de la vue, elle reste avec son cœur
  const L = camera.largeurEcran, demi = (f.l >> 1) + 1;
  f.x = x >= 0 && x < demi ? demi : x <= L && x > L - demi ? L - demi : x;
  // (décision 91 a, c2-8) l'étiquette évite les places du bandeau (`eviter`) : elle passe de l'autre côté si elle y couvre moins ; au
  // portrait, « Cœur affamé » s'écrivait sur le temps de l'objectif
  if (eviter.length > 0) {
    const autre = sousLui ? dessus : dessous, a = couvert(f.x, f.y, f.l, f.h, eviter);
    if (a > 0 && couvert(f.x, autre, f.l, f.h, eviter) < a) { f.autre = f.y; f.y = autre; }
    if (a > 0 && n === 0) glisser(f, eviter, camera.largeurEcran);
  }
  return f;
}
// (décision 163 k) « Ton cœur cherche à manger », deux fois plus longue que « Cœur affamé » : l'étiquette seule qui couvre encore une place
// glisse le long d'elle, du moins possible, sans sortir de l'écran ; sans bord libre, elle reste sur son cœur
function glisser(f, places, largeur) {
  const x0 = f.x;
  if (couvert(x0, f.y, f.l, f.h, places) === 0) return;
  let ecart = largeur;
  for (let k = 0; k < 2 * places.length; k++) {
    const q = places[k >> 1], x = (k & 1) === 0 ? Math.floor(q.x - f.l / 2) : Math.ceil(q.x + q.l + f.l / 2), e = Math.abs(x - x0);
    if (e < ecart && x - f.l / 2 >= 0 && x + f.l / 2 <= largeur && couvert(x, f.y, f.l, f.h, places) === 0) { ecart = e; f.x = x; }
  }
}
// l'aire (px) de l'étiquette centrée en (x, y), l × h, couverte par les places (coin haut gauche) de `places`
function couvert(x, y, l, h, places) {
  let aire = 0;
  for (let k = 0; k < places.length; k++) {
    const q = places[k];
    const lx = Math.min(x + l / 2, q.x + q.l) - Math.max(x - l / 2, q.x), ly = Math.min(y + h / 2, q.y + q.h) - Math.max(y - h / 2, q.y);
    if (lx > 0 && ly > 0) aire += lx * ly;
  }
  return Math.ceil(aire) | 0;   // en px entiers (un entier rendu n'est pas mis en boîte)
}
const centreDans = (camera, x, y, p) => versEcranDans(camera, 2 * x + 1, 2 * y + 1, p, 0.5);

// ---------------------------------------------------------------- la scène

// le contour de la structure (numero, type st), ajouté aux contours s'il n'y est pas déjà
function ajouterContour(t, vue, camera, contours, numero, st, choisi, emergence) {
  const r = ligneStructure(vue, numero, st);
  if (r < 0) return;
  for (let k = 0; k < t.nFaits; k++) if (t.faits[k] === r) return;
  t.faits[t.nFaits++] = r;
  const c = objet(t.reserve.contours, contours, t.nContours++);
  c.numero = numero; c.choisi = choisi; c.emergence = emergence;
  const segments = (c.segments ??= []), k = cellulesDuRang(vue, r);
  tronquer(segments, contourDans(t, vue, camera, cellulesRang, k, segments, 0));
}

const lobe = new Int32Array(LOBE_MAX);

/** (Lot U1a, U1-3 ; audit D1) Le rayon de l'anneau de l'objectif à l'écran : 34 px à e = 1, 40 px à e = 1,35. */
/** (Lot U1a du J3, U1-4 ; audit § 3.4) Le rayon minimal du cercle d'une menace, en px : 30 à l'échelle 1, 46 à 1,35. */
export const rayonMenace = e => Math.round(30 + ((Number.isFinite(e) && e > 1 ? e : 1) - 1) * 320 / 7);
const TIRETS_MENACE = [10, 6], COULEUR_MENACE = '#ff6a4d';
/**
 * (Lot U1a du J3, U1-4 ; audit D3, § 3.4) Trace une menace de couchesJ2 sur `ctx` : un halo rouge de 18 px, un liseré noir
 * de 2 px de chaque côté, des tirets #ff6a4d de 4 px, un cercle sur la cible (`m.x`, `m.y`, `m.r`) ; au-dessus, la plaque
 * rouge pleine (« ✂ Scalpel 2:59 »), texte #1b0703 en gras, à l'échelle `e`. `mesurer` : la largeur
 * d'un texte à 14 px.
 */
export function tracerMenace(ctx, m, e = 1, mesurer = largeurTexte) {
  const C = m.cellules;
  if (C.length === 0) return;
  {
    const o = m;
    ctx.setLineDash(PLEIN_MENACE);
    ctx.strokeStyle = 'rgba(255, 106, 77, 0.22)'; ctx.lineWidth = 18;
    ctx.beginPath(); ctx.arc(o.x, o.y, o.r, 0, 2 * Math.PI); ctx.stroke();
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.8)'; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.arc(o.x, o.y, o.r, 0, 2 * Math.PI); ctx.stroke();
    ctx.strokeStyle = COULEUR_MENACE; ctx.lineWidth = 4; ctx.setLineDash(TIRETS_MENACE);
    ctx.beginPath(); ctx.arc(o.x, o.y, o.r, 0, 2 * Math.PI); ctx.stroke();
  }
  ctx.setLineDash(PLEIN_MENACE);
  if (!m.etiquette || C.length === 0) return;
  // (sa place écrite sur la menace même, comme menacesDans : un objet { x, y, l, h } du module faisait allouer chaque
  // redessin de la toile, vu à tests/ecran-allocations.test.mjs)
  const P = placePlaque(m, e, mesurer, (m.plaque ??= { x: 0.5, y: 0.5, l: 0.5, h: 0.5 }));
  ctx.fillStyle = COULEUR_MENACE; ctx.fillRect(P.x - P.l / 2, P.y - P.h / 2, P.l, P.h);
  ctx.fillStyle = '#1b0703'; ctx.font = `700 ${Math.round(14 * e)}px system-ui, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(insecable(m.etiquette), P.x, P.y);
}
/**
 * (Lot U1d, U1-12) La plaque d'une menace `m` (son cercle m.x, m.y, m.r et son texte m.etiquette) à l'échelle `e`, écrite
 * dans `o` : `{ x, y, l, h }`, centrée au-dessus du cercle (texte en 14 px × e gras, 8 px × e de marge de chaque côté,
 * 2 px au-dessus et au-dessous du texte) ; la place que tracerMenace remplit.
 */
export function placePlaque(m, e, mesurer, o) {
  const h = Math.round(18 * e), l = Math.round(mesurer(m.etiquette) * e * 1.08 + 16 * e);
  o.x = m.x; o.y = m.y - m.r - 8 - h / 2; o.l = l; o.h = h + 4;
  return o;
}
const PLEIN_MENACE = [];
export const rayonAnneauObjectif = e => Math.round(34 + ((Number.isFinite(e) && e > 1 ? e : 1) - 1) * 120 / 7);
// L'anneau de l'objectif : `{ x, y, r, texte }` sur le centre du gisement visé (OB_GISEMENT du champ 14), son flocon
// révélé (champ 7) ou, avant, sa tache floue (champ 8) ; null sans gisement visé ou s'il n'est ni l'un ni l'autre
function anneauObjectifDans(vue, camera, echelle, t, mesurer) {
  const g = vue.objectif[OB_GISEMENT] | 0;
  if (g < 0) return null;
  const a = t.anneau ?? (t.anneau = { x: 0, y: 0, r: 34, texte: ETIQUETTE_OBJECTIF, etiquette: { texte: ETIQUETTE_OBJECTIF, x: 0.5, y: 0.5, l: 0.5, h: 0.5, cachee: false } }), p = t.p, G = vue.gisements, T = vue.taches;
  let vu = false;
  for (let r = 0; r < GI_LIGNES && !vu; r++) { const b = r * GI_LARGEUR; if (G[b + GI_NUMERO] === g) { centreDans(camera, G[b + GI_X], G[b + GI_Y], p); vu = true; } }
  for (let r = 0; r < TA_LIGNES && !vu; r++) { const b = r * TA_LARGEUR; if (T[b + TA_NUMERO] === g) { centreDans(camera, T[b + TA_CX], T[b + TA_CY], p); vu = true; } }
  if (!vu) return null;
  a.x = p.x; a.y = p.y; a.r = rayonAnneauObjectif(echelle);
  // (lot U1d, U1-12) son étiquette sous l'anneau, centrée : la place que anneauObjectif remplit (fond or, 2 px au-dessus
  // et au-dessous du texte), que l'ordre de priorité peut déplacer ou cacher
  const E = a.etiquette, e = echelle > 1 ? echelle : 1, he = Math.round(HAUTEUR_ETIQUETTE * e);
  E.l = Math.round(mesurer(a.texte) * 1.08 + 16 * e); E.h = he + 4; E.x = a.x; E.y = a.y + a.r + 6 + he / 2; E.cachee = false;
  return a;
}

/** (Lot U1c, U1-10 ; audit C1, maquette contact-1-azur-823) Le rayon de l'anneau d'Azur à l'écran : 15 px à e = 1, 20 à 1,35. */
export const rayonAnneauAzur = e => Math.round(15 * (Number.isFinite(e) && e > 1 ? e : 1));
// L'anneau d'Azur : `{ x, y, r, texte, etiquette: { texte, x, y, l, h } }` sur la cellule que désigne celluleAzur (la
// révélée la plus proche du centre de ses cellules révélées) ; son étiquette « Azur » à droite de l'anneau, centrée sur sa
// hauteur ; null sans cellule d'Azur révélée
// (Lot U1e du J3, décision 138 b) Tant qu'aucune cellule d'Azur n'est révélée, et qu'elle n'est ni dévorée ni morte au
// champ 23 (sa ligne vide : jamais vue), un repère : le même anneau en pointillé (`repere: true`), plus large, sur son
// départ (`depart`, une donnée du lieu que la page passe : ecranDuLieu) ; hors de l'écran, au bord (à MARGE_REPERE px × e),
// sur la droite qui va du centre de l'écran à son départ (`bord: true`, `angle` : sa direction, en radians), l'étiquette
// du côté du centre. La direction suffit (décision 138 b).
// (T2b-4, décision 216 b ; décision 232 d) L'anneau est sur un cœur que tu vois, ou c'est le repère. `perdu` : tu l'as vu, il est sorti de ta vue ; son losange au cœur, évidé, est à la dernière
// cellule où tu l'as vu (`dernier`, coeur-perdu.js). `corps` : tu ne l'as jamais vu ; aucun anneau, son nom seul, près de son corps, quand une lentille est ouverte. Formes d'avant : un cercle
// en tirets, là où tu l'as vu, ou au milieu de ce qu'on voit d'elle, où son cœur n'est pas.
const MARGE_REPERE = 34;
/** (232 d) Le demi-dessin du losange d'un cœur vu plus tôt, en px à l'échelle 1 : celui d'un cœur que tu vois (signes.js, marquer). */
const RAYON_COEUR_VU = 8.5;
/** (Décision 230 g) L'Humeur d'une rivale envers le joueur (champ 23), par sa souche. 0 si l'écran ne la connaît pas. (Décision 244) Celle d'Azur ne s'écrit plus sur son nom : ce qu'elle change se dit dans sa feuille. */
export function humeurSouche(vue, souche) {
  const S = vue.souches;
  for (let r = 0; r < SO_LIGNES; r++) if (S[r * SO_LARGEUR + SO_SOUCHE] === souche) return S[r * SO_LARGEUR + SO_HUMEUR] | 0;
  return 0;
}
// (décision 203 d) `pression` : l'état de pression.js ; son texte prend la place du nom ; son compte se dessine autour de l'anneau (ressenti.js, tracerRessenti)
// (décision 241 c) `signes` : ils dessinent son cœur, vu ou vu plus tôt (signes.js) ; ici, sa place et son nom, à une lentille. Forme d'avant : un grand anneau bleu en plus
function anneauAzurDans(vue, camera, echelle, mesurer, t, depart = null, dernier = -1, pression = null, signes = false) {
  const i = dernier >= 0 ? dernier : celluleAzur(vue);
  let repere = false;
  if (i < 0) {
    if (depart === null) return null;
    const etat = etatAzur(vue);
    if (etat >= 0 && (etat & SO_VIVANT) === 0) return null;
    repere = true;
  }
  const a = t.azur ?? (t.azur = { x: 0, y: 0, r: 15, texte: '', repere: false, corps: false, perdu: false, muette: false, signe: false, wx: 0, wy: 0, bord: false, angle: 0, place: 0, vue: [NaN, 0, 0, 0, 0], etiquette: { texte: '', x: 0, y: 0, l: 0, h: HAUTEUR_ETIQUETTE, cachee: false } }), p = t.p;
  if (repere) centreDans(camera, depart.x, depart.y, p);
  else { const x = i % vue.W; a.wx = x; a.wy = (i - x) / vue.W; centreDans(camera, x, a.wy, p); }
  const e = echelle > 1 ? echelle : 1;
  a.repere = repere; a.perdu = dernier >= 0; a.corps = !repere && !a.perdu && coeurAzur(vue) < 0; a.signe = signes && !repere; a.bord = false; a.angle = 0;
  a.x = p.x; a.y = p.y; a.r = repere ? Math.round(rayonAnneauAzur(echelle) * 1.6) : a.corps ? 0 : a.perdu || a.signe ? demiPastille(RAYON_COEUR_VU * e, true, -1, e) : rayonAnneauAzur(echelle);
  const E = a.etiquette;
  // (décision 162 e) l'anneau est sur son cœur dès qu'il est vu, et le dit
  const montre = !repere && pression !== null && pression.texte !== '' && coeurAzur(vue) >= 0;
  const s = soucheMontree(vue); a.texte = repere ? etiquetteRivale(s) : montre ? pression.texte : coeurAzur(vue) >= 0 ? coeurDe(s) : etiquetteRivale(s); E.texte = a.texte;
  // (`mesurer` rend déjà la largeur à la police de l'écran, comme pour l'objectif ; 1,08 : le gras)
  E.l = Math.round(mesurer(a.texte) * 1.08 + 12 * e); E.h = Math.round(HAUTEUR_ETIQUETTE * e);
  const L = camera.largeurEcran, H = camera.hauteurEcran, m = MARGE_REPERE * e;
  if (repere && L > 0 && H > 0 && (a.x < m || a.x > L - m || a.y < m || a.y > H - m)) {
    // au bord : la droite du centre de l'écran vers le départ, coupée au rectangle de l'écran moins la marge
    const cx = L / 2, cy = H / 2, dx = a.x - cx, dy = a.y - cy;
    const k = Math.min(dx !== 0 ? (L / 2 - m) / Math.abs(dx) : Infinity, dy !== 0 ? (H / 2 - m) / Math.abs(dy) : Infinity);
    a.x = cx + dx * k; a.y = cy + dy * k; a.bord = true; a.angle = Math.atan2(dy, dx); a.r = rayonAnneauAzur(echelle);
  }
  // l'étiquette à droite de l'anneau ; à gauche quand elle sortirait de l'écran
  E.x = Math.round(a.x + a.r + 8 * e + E.l / 2);
  if (L > 0 && E.x + E.l / 2 > L) E.x = Math.round(a.x - a.r - 8 * e - E.l / 2);
  E.y = Math.round(a.y); E.cachee = false;
  return a;
}

/** (T2b-4, 219 d) Une tache, pour la page des gestes : le même disque fondu que sur la carte. */
export function tracerTache(ctx, x, y, r, classe) {
  const g = typeof ctx.createRadialGradient === 'function' ? ctx.createRadialGradient(x, y, 0, x, y, r) : null;
  if (g && typeof g.addColorStop === 'function') { g.addColorStop(0, COULEURS.tache[classe]); g.addColorStop(1, 'rgba(214, 196, 120, 0)'); }
  ctx.fillStyle = g ?? COULEURS.tache[classe]; ctx.beginPath(); ctx.arc(x, y, r, 0, 2 * Math.PI); ctx.fill();
}

/**
 * Ce que la toile dessine, en px de l'écran. `etat` : controle.etat() (feuille, lentille, ruban) ; `options.emergences` :
 * les puces des premières apparitions (actives() du suivi de hud.js), dont la structure reçoit son contour. Rend
 * `{ taches: [{ x, y, r, classe }], epingles: [{ x, y, r, type, attente }], coeurs: [{ x, y, r, gonfle }], lobes:
 * [côtés], zones: [{ x, y, r }] (le disque de Z des épingles Tenir du corps, S1-1b), contours: [{ numero, segments, choisi, emergence }], fleche: { x0, y0, x1, y1, pas, px, py, texte, trait, x, y, l, h } | null (x, y, l, h : son étiquette), ruban:
 * { x0, y0, x1, y1, valide, texte } | null, etiquettes: { posees, cachees } | null }`. Les épingles ont le glyphe de 8 px
 * de la sélection ; les cibles en attente des jetons verrouillés (champ 10) suivent, en attente. La flèche part du cœur
 * affamé (faim ≥ 3) vers la cible de sa migration. `options.sortie` : l'objet rendu, repris d'un appel à l'autre (ses
 * listes et leurs objets aussi : la toile garde le sien, et un redessin n'alloue rien). `options.eviter` : les places
 * du bandeau (`{ x, y, l, h }`, coin haut gauche) que l'étiquette de la flèche évite (décision 91 a, c2-8).
 */
export function scene(vue, etat = {}, camera, { emergences = [], mesurer = largeurTexte, sortie = {}, eviter = AUCUNE_PLACE, eviterBulle = eviter, echelle = 1, u1 = false, azur = null, coeurPerdu = -1, carnet = null, combats = AUCUNE_PLACE, annonces = AUCUNE_PLACE, muets = null, pression = null, detachees = null } = {}) {
  const e = etat ?? {}, ech = camera.echelle, t = travail(sortie), R = t.reserve, p = t.p;
  t.nCotes = 0; t.detachees = detachees;
  const taches = (sortie.taches ??= []), T = vue.taches;
  let n = 0;
  for (let r = 0; r < TA_LIGNES; r++) {
    const b = r * TA_LARGEUR;
    if (T[b + TA_NUMERO] < 0) continue;
    centreDans(camera, T[b + TA_CX], T[b + TA_CY], p);
    const o = objet(R.taches, taches, n++, Disque);
    o.x = p.x; o.y = p.y; o.r = T[b + TA_RAYON] * ech; o.classe = T[b + TA_CLASSE];   // (251 b) d'où mange le cœur d'une rivale : le cercle et son mot sont à signes.js
  }
  tronquer(taches, n);
  // les flocons révélés (champ 7) : nets, comme les cibles de la v1 (§ 1.2) ; un cercle au bord du disque (rayon + ½)
  const flocons = (sortie.flocons ??= []), vides = (sortie.vides ??= []), G = vue.gisements;
  n = 0; let nVides = 0;
  for (let r = 0; r < GI_LIGNES; r++) {
    const b = r * GI_LARGEUR;
    if (G[b + GI_NUMERO] < 0) continue;
    centreDans(camera, G[b + GI_X] | 0, G[b + GI_Y] | 0, p);   // (`| 0` : des entiers lus d'un tableau à virgule ; un appel non déplié les mettrait en boîte)
    const reste = G[b + GI_RESTE], initial = G[b + GI_RESTE_INITIAL], o = objet(R.flocons, flocons, n++, Disque);
    o.numero = G[b + GI_NUMERO]; o.x = p.x; o.y = p.y; o.r = (rayonDe(G[b + GI_TENU_RAYON]) + 0.5) * ech; o.vide = !(reste > 0);
    o.mot = o.vide && !(muets !== null && muets.has('vide')) && !sousEpingle(vue, G[b + GI_X], G[b + GI_Y]) ? FLOCON_VIDE : null;   // (décision 157 k ; T2b-4, 206 : son cercle en tirets le dit)
    if (o.mot !== null) { o.motL = Math.round(mesurer(o.mot)) | 0; o.motH = (echelle > 1 ? Math.round(HAUTEUR_ETIQUETTE * echelle) : HAUTEUR_ETIQUETTE) | 0; }   // (163 c) sa place : un toucher y lit le flocon
    o.part = initial > 0 ? Math.max(0, Math.min(1, reste / initial)) : 0;
    // (décision 172 c, vu aux captures) la boîte de son mot « vide » : aucun autre mot ne s'y pose (« Ton cœur a faim » l'avait couvert)
    if (o.mot !== null) { const w = objet(R.vides, vides, nVides++, Boite); w.texte = o.mot; w.x = o.x; w.y = o.y; w.l = o.motL; w.h = o.motH; }
  }
  tronquer(flocons, n); tronquer(vides, nVides);
  sortie.objectif = anneauObjectifDans(vue, camera, echelle, t, mesurer);
  // (lot U1c, U1-10) Azur nommée, sous la grammaire u1 (l'acte I) seulement
  // (lot U1e, 138 b) `azur` : son départ (ecranDuLieu), pour le repère tant qu'elle n'est pas révélée
  // (216 b) `coeurPerdu` : la cellule où tu as vu son cœur en dernier. Au portrait, un cœur que tu vois n'a que son signe (signes.js) ; sorti de ta vue, il a son losange évidé, sans nom (232 d)
  sortie.azur = u1 === true || (muets !== null && coeurPerdu >= 0) ? anneauAzurDans(vue, camera, echelle, mesurer, t, azur, coeurPerdu, pression, muets !== null) : null;
  if (u1 !== true && sortie.azur !== null) sortie.azur.etiquette.cachee = true;
  // (T2b-4, 206 c) son nom et son Humeur sont à la souris, dans sa feuille, et ici quand une lentille est ouverte ; son repère, tant qu'on ne l'a pas vue, garde son nom
  if (sortie.azur !== null) sortie.azur.muette = muets !== null && muets.has('azur') && !(e.lentille > 0) && !sortie.azur.repere;
  if (sortie.azur !== null && sortie.azur.corps && (sortie.azur.muette || u1 !== true)) sortie.azur = null;   // (232 d) son cœur jamais vu : rien d'elle à montrer que son corps
  const epingles = (sortie.epingles ??= []), P = vue.epingles;
  // (sprint S1, lot S1-1b, § 3.3 point 1) le disque de Z d'une épingle Tenir du corps : le rayon 6 et une demi-cellule
  const zones = (sortie.zones ??= []), numerotees = (sortie.numeros = numerosDe(vue, e)) === NUMEROS.epingles;   // (199 d) la tête de chacune porte le numéro des feuilles (numeros.js)
  let nz = 0;
  n = 0;
  for (let r = 0; r < EP_LIGNES; r++) {
    const b = r * EP_LARGEUR;
    if (P[b + EP_NUMERO] === VIDE || tetesDe(vue, r, TETES).route) continue;   // (S1-2c1) une Route a ses jalons (trace-ordres.js)
    centreDans(camera, P[b + EP_X], P[b + EP_Y], p);
    if (P[b + EP_TYPE] === TYPES_EPINGLE.tenir && !tenirAttire(vue, P[b + EP_X], P[b + EP_Y])) {
      const z = objet(R.zones, zones, nz++, Disque); z.x = p.x; z.y = p.y; z.r = (RAYON_Z + 0.5) * ech;
    }
    if (camera.ecarts) placerGoutte(camera, P[b + EP_X], P[b + EP_Y], p);   // (260 a, 4) après sa zone, qui reste autour de sa cellule ; sans écart, pas d'appel : il coûterait 32 octets par image (essai des allocations)
    const o = objet(R.epingles, epingles, n++, Disque);
    o.x = p.x; o.y = p.y; o.r = RAYON_EPINGLE; o.type = NOMS_TYPES_EPINGLE[P[b + EP_TYPE]] ?? 'etendue'; o.attente = false; o.chiffre = numerotees ? CHIFFRES[r + 1] : ''; o.suit = suitCoeur(vue, r) === 1;
  }
  tronquer(zones, nz);
  // (S1-1b) pendant un glisser qui porte Tenir, le disque de la cellule du corps visée
  if (e.ruban && e.ruban.genre === 'tenir' && e.ruban.valide && !tenirAttire(vue, e.ruban.cx, e.ruban.cy)) {
    centreDans(camera, e.ruban.cx, e.ruban.cy, p);
    const z = objet(R.zones, zones, nz++, Disque); z.x = p.x; z.y = p.y; z.r = (RAYON_Z + 0.5) * ech;
    tronquer(zones, nz);
  }
  const j = jetonsVus(vue, sortie.jetons ??= { libres: 0, pris: 0, verrouilles: 0, prochainLibre: -1, attentes: [] });
  for (let a = 0; a < j.attentes.length; a++) {
    const w = j.attentes[a];
    placerGoutte(camera, w.x, w.y, centreDans(camera, w.x, w.y, p));
    const o = objet(R.epingles, epingles, n++, Disque);
    o.x = p.x; o.y = p.y; o.r = RAYON_EPINGLE; o.type = NOMS_TYPES_EPINGLE[w.type] ?? 'etendue'; o.attente = true; o.chiffre = ''; o.suit = false;
  }
  tronquer(epingles, n);
  // (S1-1d, S1-01) les ordres soumis que la trame ne montre pas encore (etat().attendus de controle.js)
  const attendus = (sortie.attendus ??= []), A = e.attendus ?? AUCUNE_PLACE;
  n = 0;
  // (S1-2c1) une Route partie a son chemin et ses jalons (trace-ordres.js)
  for (let a = 0; a < A.length; a++) if (A[a].jalons === undefined) { const o = objet(R.attendus ??= [], attendus, n++); placerGoutte(camera, A[a].x, A[a].y, centreDans(camera, A[a].x, A[a].y, p)); o.x = p.x; o.y = p.y; o.genre = A[a].genre; }
  tronquer(attendus, n);
  // (260 a, 4) de la cellule d'une goutte que le cœur d'Azur a écartée à sa pointe : un fil, sauf sur ce cœur même, où elle se tient debout
  const fils = (sortie.fils ??= []), K = camera.ecarts ?? null; n = 0;
  for (let k = 0; K !== null && k < K.n; k++) { const o = objet(R.fils ??= [], fils, n++, Fil); centreDans(camera, K.x[k], K.y[k], p); o.x0 = p.x; o.y0 = p.y; o.x1 = p.x + K.dx[k]; o.y1 = p.y + K.dy[k]; o.trace = K.x[k] !== K.cx || K.y[k] !== K.cy; }
  tronquer(fils, n);
  // la question ouverte : le rang de chaque épingle dans ses choix (la plus ancienne d'abord, comme questionDe de hud.js)
  const marques = (sortie.marques ??= []);
  n = 0;
  if (e.question) {
    const choix = t.choix;
    let m = 0;
    for (let r = 0; r < EP_LIGNES; r++) {
      const b = r * EP_LARGEUR;
      if (P[b + EP_NUMERO] === VIDE) continue;
      let k = m++;
      while (k > 0) {
        const c = choix[k - 1] * EP_LARGEUR;
        if (P[c + EP_T0] < P[b + EP_T0] || (P[c + EP_T0] === P[b + EP_T0] && P[c + EP_NUMERO] < P[b + EP_NUMERO])) break;
        choix[k] = choix[k - 1]; k--;
      }
      choix[k] = r;
    }
    for (let k = 0; k < m; k++) {
      // (S1-2c2, 164 h) une Poussée en cours écrit son reste sur la tête : le numéro monte d'une étiquette
      const b = choix[k] * EP_LARGEUR, sommet = (tetesDe(vue, choix[k], TETES).route ? SOMMET_JALON * echelle : SOMMET_EPINGLE) + (aPoussee(vue, P[b + EP_NUMERO]) ? HAUTEUR_ETIQUETTE * echelle + 2 : 0);
      placerGoutte(camera, P[b + EP_X], P[b + EP_Y], centreDans(camera, P[b + EP_X], P[b + EP_Y], p));
      const o = objet(R.marques, marques, n++, Boite);
      // (le rang posé au pixel entier : des nombres à virgule passés à la toile y seraient mis en boîte à chaque image ;
      // troisième contrôle du lot C, arbitrage 2, la question ouverte)
      o.texte = RANGS[k]; o.ax = p.x; o.ay = p.y; o.x = Math.round(p.x) | 0; o.y = Math.round(p.y - sommet - HAUTEUR_ETIQUETTE / 2 - 2) | 0;
      o.l = mesurer(o.texte) + 6; o.h = HAUTEUR_ETIQUETTE;
    }
  }
  tronquer(marques, n);
  const coeurs = (sortie.coeurs ??= []), lobes = (sortie.lobes ??= []), C = vue.coeurs;
  let fleche = null, nl = 0;
  n = 0;
  let mene = -1;   // (décision 186 b) le premier cœur que le joueur envoie quelque part : la flèche est à lui avant un cœur qui a faim
  for (let r = CO_LIGNES - 1; r >= 0; r--) if (C[r * CO_LARGEUR + CO_X] >= 0 && ordreDuCoeur(vue, r) > 0) mene = r;
  for (let r = 0; r < CO_LIGNES; r++) {
    const b = r * CO_LARGEUR;
    if (C[b + CO_X] < 0) continue;
    const rayon = rayonCoeur(vue, r), o = objet(R.coeurs, coeurs, n++, Disque);
    centreDans(camera, C[b + CO_X] | 0, C[b + CO_Y] | 0, p);
    o.x = p.x; o.y = p.y; o.r = rayon * ech; o.gonfle = rayon > 0.6; o.second = (C[b + CO_REPU] & REPU_PROVISOIRE) !== 0;
    const k = lobeDe(vue, r, lobe);
    if (k > 0) nl = contourDans(t, vue, camera, lobe, k, lobes, nl);
    if (r === mene) { fleche = flecheFaim(vue, camera, r, C[b + CO_X] | 0, C[b + CO_Y] | 0, o, t, mesurer, eviterBulle, false, false, false, ordreDuCoeur(vue, r)); fleche.repu = false; }
    const marche = mene < 0 && fleche === null && C[b + CO_FAIM] >= FAIM_AFFAME ? marcheDuCoeur(vue, r) : FAIM_MUETTE;
    if (marche === null || marche === 0 || marche === -1) {   // (décision 157 e) avant son premier pas, l'étiquette datée de ressenti.js suffit
      const repu = (C[b + CO_REPU] & 1) === 1;
      fleche = flecheFaim(vue, camera, r, C[b + CO_X] | 0, C[b + CO_Y] | 0, o, t, mesurer, eviterBulle, marche === -1, aFaim(C[b + CO_TRESOR], vue.bilan[BI_SURPLUS]), repu, 0);
      // (lot U1b, U1-7 ; audit D7) un cœur repu (bit du nutriment S) et affamé à la fois : « Cœur repu » le dit au panneau
      // Économie ; « Cœur affamé » se tait, la flèche reste, à 50 % au dessin (repu) ; sans trait, rien
      fleche.repu = repu; if (repu && !fleche.trait) fleche = null;
    }
  }
  tronquer(coeurs, n); tronquer(lobes, nl);
  // (T2b-4, 206 b) sa flèche reste, ses mots sont à la souris ; sans trait, sa goutte le dit (signes.js)
  if (fleche !== null && muets !== null && muets.has('fleche')) { fleche.texte = ''; fleche.l = 0; if (!fleche.trait) fleche = null; }
  // les contours : la structure de la feuille ouverte, et celles des premières apparitions
  const contours = (sortie.contours ??= []);
  t.nFaits = 0; t.nContours = 0;
  if (e.feuille && e.feuille.genre === 'structure') ajouterContour(t, vue, camera, contours, e.feuille.numero, e.feuille.t, true, false);
  for (let a = 0; a < emergences.length; a++) ajouterContour(t, vue, camera, contours, emergences[a].numero, emergences[a].t, false, true);
  tronquer(contours, t.nContours);
  let ruban = null;
  if (e.ruban) { ruban = t.ruban; ruban.x0 = e.ruban.x0; ruban.y0 = e.ruban.y0; ruban.x1 = e.ruban.x; ruban.y1 = e.ruban.y; const doute = e.visee?.limite === true; ruban.valide = !!e.ruban.valide && !(e.visee && e.visee.refus) && !doute; ruban.texte = MOTS_RUBAN[e.ruban.genre] ?? ETIQUETTES.appel;
    ruban.de = e.ruban.de ?? 0; ruban.a = e.ruban.a ?? 1;   // (224 a) où la Lame s'arrête (trace-lame.js)
    // (205 c) un Appel qui irait droit : le ruban suit son passage, du bras qui servira à la cible ; `n` points, 0 : de la cellule attrapée au doigt. À la limite de la portée aussi, mais gris et en tirets
    const l = (ruban.valide || doute) && e.visee ? e.visee.trait ?? null : null;
    ruban.n = l === null ? 0 : l.length / 2;
    for (let k = 0; k < ruban.n; k++) { centreDans(camera, l[2 * k], l[2 * k + 1], p); ruban.xs[k] = p.x; ruban.ys[k] = p.y; }
  }
  sortie.fleche = fleche; sortie.ruban = ruban;
  // (S1-2c1, décision 161) les ordres qu'on vise, qui attendent ou qui sont posés ; au glisser, la bulle est l'étiquette du ruban (161 j)
  sortie.ordres = ordresDans(sortie, vue, e, camera, mesurer, echelle, eviterBulle);
  if (ruban !== null && e.visee && (e.ruban.genre === 'appel' || e.ruban.genre === 'tenir' || e.ruban.genre === 'relier')) ruban.texte = e.visee.mot;
  // (J2, § 5.7) en portrait, les étiquettes ne s'écrivent qu'à partir du palier × 3
  sortie.etiquettes = e.lentille === 1 && !etroit(camera) ? etiquettesDans(vue, camera, mesurer, t) : null;
  // (lot U1d, U1-12 ; audit § 3.6, M1) sous la grammaire u1 : les menaces (comme couchesJ2), puis l'ordre de priorité
  sortie.u1 = u1 === true;
  if (u1 === true) {
    const M = (sortie.menaces ??= []);
    tronquer(M, menacesDans(vue, camera, echelle, t.menaces, M, observateurDe(vue, t.observateur), p));
    prioritesDans(sortie, t, echelle, carnet, camera, eviterBulle, combats, annonces);
  } else {
    // (S1-1d) le portrait de l'acte I aussi ; (S1-2c2) ni sous la feuille ouverte
    if (sortie.objectif) { const E = sortie.objectif.etiquette; cederAuCarnet(sortie.objectif, carnet); if (sousPlace(E, eviterBulle)) E.cachee = true; }
    if (annonces.length + vides.length > 0) cederAuxAnnonces(sortie, t, annonces, echelle, eviterBulle);
    if (sortie.menaces !== undefined) { tronquer(sortie.menaces, 0); sortie.nFortes = 0; }
  }
  if (sortie.objectif) cederBulle(sortie.ordres, sortie.objectif.etiquette, camera, eviterBulle);   // (161 i)
  if (sortie.menaces !== undefined) cederMenaces(sortie.ordres, sortie.menaces, sortie.objectif ? sortie.objectif.etiquette : null, camera, eviterBulle);
  return sortie;
}

// ---------------------------------------------------------------- (lot U1d, U1-12) l'ordre de priorité de la toile

/** (Lot U1d, U1-12 ; audit § 3.6, M1) L'ordre de priorité des étiquettes de la toile, de la plus forte à la plus faible. */
// (S1-1d) 'ressenti' après 'azur' : les ruptures, la faim, le combat, les sites et le trait de service (ressenti.js).
// Forme d'avant : ['menace', 'objectif', 'coeur', 'azur', 'puce', 'lentille']
export const PRIORITES_TOILE = Object.freeze(['menace', 'objectif', 'coeur', 'azur', 'ressenti', 'puce', 'lentille']);
/** (Lot U1d, U1-12) Le pas (px, à l'échelle 1) dont une étiquette qui en coupe une plus forte s'écarte avant de se cacher. */
export const PAS_EVITER = 18;
const AUCUNE_BOITE = Object.freeze([]);
// deux rectangles qui se coupent de plus de 1 px dans chaque sens (la règle du relevé du banc) ; `o` et `q` centrés
const coupeCentres = (o, q) => Math.min(o.x + o.l / 2, q.x + q.l / 2) - Math.max(o.x - o.l / 2, q.x - q.l / 2) > 1
  && Math.min(o.y + o.h / 2, q.y + q.h / 2) - Math.max(o.y - o.h / 2, q.y - q.h / 2) > 1;
// `o` centré, `b` en coin haut gauche (la boîte d'une puce)
const coupeBoite = (o, b) => Math.min(o.x + o.l / 2, b.x + b.l) - Math.max(o.x - o.l / 2, b.x) > 1
  && Math.min(o.y + o.h / 2, b.y + b.h) - Math.max(o.y - o.h / 2, b.y) > 1;
// le rang de la première étiquette forte (F, n premières, centrées) ou de la première puce (B, leurs boîtes) que `o`
// coupe : k < n pour F, n + j pour la puce j ; −1 si aucune
function premiereCoupee(o, F, n, B) {
  for (let k = 0; k < n; k++) if (coupeCentres(o, F[k])) return k;
  for (let j = 0; j < B.length; j++) if (coupeBoite(o, B[j].boite)) return n + j;
  return -1;
}
// L'étiquette `o` (centrée) devant les plus fortes : si elle en coupe une, elle s'en écarte de `pas` px sur l'axe où leurs
// centres s'éloignent le plus (vers l'extérieur de la plus forte) ; vrai si elle ne coupe plus rien (elle reste montrée),
// faux sinon (elle se cache)
function ecarter(o, F, n, B, pas) {
  const k = premiereCoupee(o, F, n, B);
  if (k < 0) return true;
  let cx, cy;
  if (k < n) { cx = F[k].x; cy = F[k].y; } else { const b = B[k - n].boite; cx = b.x + b.l / 2; cy = b.y + b.h / 2; }
  const dx = o.x - cx, dy = o.y - cy;
  if (Math.abs(dy) >= Math.abs(dx)) o.y += dy >= 0 ? pas : -pas; else o.x += dx >= 0 ? pas : -pas;
  return premiereCoupee(o, F, n, B) < 0;
}
// (décision 172 c, point 6) l'étiquette du cœur en marche devant les plus fortes et le bandeau : sans place là où elle est, elle essaie l'autre côté de son
// trait, puis une ligne plus loin de part et d'autre ; puis tout cela en plus court
function placerFleche(f, F, n, eviter, pas, x, y) {
  f.x = x; f.y = y;
  if (ecarter(f, F, n, AUCUNE_BOITE, pas) && !sousPlace(f, eviter)) return true;
  const vers = y < f.autre ? -1 : 1, h = (f.h | 0) + 2;
  for (let k = 0; k < 5; k++) {
    f.x = x; f.y = (k & 1) === 0 ? f.autre - vers * h * (k >> 1) : y + vers * h * ((k + 1) >> 1);
    if (premiereCoupee(f, F, n, AUCUNE_BOITE) < 0 && !sousPlace(f, eviter)) return true;
  }
  return false;
}
function poserFleche(f, F, n, eviter, pas) {
  const x = Math.round(f.x) | 0, y = Math.round(f.y) | 0;
  if (placerFleche(f, F, n, eviter, pas, x, y)) return true;
  if (f.lCourt === 0 || f.texte === f.court) return false;
  f.texte = f.court; f.l = f.lCourt;
  return placerFleche(f, F, n, eviter, pas, x, y);
}
// les chiffres de la lentille (E : { posees, cachees }) devant les fortes et les puces : chacun s'écarte ou se cache
function cederChiffres(E, F, n, B, pas) {
  const P = E.posees, C = E.cachees;
  let np = 0, nc = C.length;
  for (let k = 0; k < P.length; k++) {
    const e = P[k];
    if (ecarter(e, F, n, B, pas)) P[np++] = e; else C[nc++] = e;
  }
  tronquer(P, np);
  return E;
}
// (S1-2c2, vu aux captures) l'étiquette `o` (centrée) coupe-t-elle une place (coin haut gauche) du bandeau, des coins ou de ce qui est ouvert ? Un mot
// à demi caché sous la feuille ne se lit pas : il se pose ailleurs ou se cache
function sousPlace(o, places) {
  for (let k = 0; k < places.length; k++) if (coupeBoite(o, places[k])) return true;
  return false;
}
// (S1-1d, § 3.5) l'étiquette de l'objectif sous la ligne du carnet montrée : montée d'autant si MONTEE px suffisent, sinon
// au-dessus de son anneau
const MONTEE = 8;
function cederAuCarnet(o, carnet) {
  const E = o.etiquette;
  if (carnet === null || !coupeBoite(E, carnet)) return;
  const sous = E.y + E.h / 2 - carnet.y;
  E.y = sous <= MONTEE ? E.y - sous : o.y - (E.y - o.y);
}
// (décision 155 e, défaut D4) Le bandeau d'Azur (« Azur · Humeur − 10 ») couvrait les épingles, un flocon et le combat dans l'anneau de
// mur de Premier contact. Sa place 0 est celle d'avant, à droite de son anneau ; couverte, il en prend une autre, à droite, à gauche,
// au-dessus, au-dessous, puis en biais, de plus en plus loin (PLACES_AZUR), et la garde tant qu'elle est libre ; sans place il se
// cache, son anneau reste. Plus loin que la première couronne, un trait le relie à son anneau (anneauAzur).
const COTES_AZUR = 8, PLACES_AZUR = 1 + COTES_AZUR * 6, DX_AZUR = [1, -1, 0, 0, 1, -1, 1, -1], DY_AZUR = [0, 0, -1, 1, -1, -1, 1, 1];
function poserAzur(a, k, X, Y, e) {
  const E = a.etiquette, q = (k - 1) % COTES_AZUR, loin = Math.round(((k - 1 - q) / COTES_AZUR) * 1.5 * E.h) | 0, ecart = Math.round(a.r + 8 * e) + loin | 0;
  E.x = Math.round(X + DX_AZUR[q] * (ecart + E.l / 2)) | 0; E.y = Math.round(Y + DY_AZUR[q] * (ecart + E.h / 2)) | 0;
}
// le bandeau centré E coupe la boîte x0..x1, y0..y1
const azurCoupe = (E, x0, y0, x1, y1) => E.x - E.l / 2 < x1 && E.x + E.l / 2 > x0 && E.y - E.h / 2 - 2 < y1 && E.y + E.h / 2 + 2 > y0;
function azurCouvre(E, s, t, camera, combats) {
  const M = RAYON_TETE + 2;
  for (let k = 0; k < s.epingles.length; k++) { const o = s.epingles[k]; if (azurCoupe(E, o.x - M, o.y - SOMMET_EPINGLE - 2, o.x + M, o.y + 3)) return true; }
  for (let k = 0; k < s.attendus.length; k++) { const o = s.attendus[k]; if (azurCoupe(E, o.x - M, o.y - SOMMET_EPINGLE - 2, o.x + M, o.y + 3)) return true; }
  for (let k = 0; k < s.flocons.length; k++) { const o = s.flocons[k], r = o.r + 2; if (azurCoupe(E, o.x - r, o.y - r, o.x + r, o.y + r)) return true; }
  const J = s.ordres.jalons, e = s.ordres.echelle, r = RAYON_JALON * e + 2;   // (S1-2c1) les jalons d'une Route, à l'échelle de l'écran
  for (let k = 0; k < J.length; k++) if (J[k].genre !== 'passe' && azurCoupe(E, J[k].x - r, J[k].y - SOMMET_JALON * e - 2, J[k].x + r, J[k].y + 3)) return true;
  const p = t.p, d = camera.echelle / 2 + 2;
  for (let k = 0; k < combats.length; k++) {
    const o = combats[k]; centreDans(camera, o.x0, o.y0, p); const x0 = p.x - d, y0 = p.y - d;
    centreDans(camera, o.x1, o.y1, p); if (azurCoupe(E, x0, y0, p.x + d, p.y + d)) return true;
  }
  // (décision 203 d) la marque d'une part détachée et un second cœur (ressenti.js, rayonMarque) : ils se lisent quand Azur parle
  return t.detachees !== null && (couvreMarques(E, t.detachees.parts, camera, p, e) || couvreMarques(E, t.detachees.nes, camera, p, e));
}
function couvreMarques(E, M, camera, p, e) {
  const r = Math.max(Math.round(13 * e), 1.6 * camera.echelle);
  for (let k = 0; k < M.length; k++) { centreDans(camera, M[k].x, M[k].y, p); if (azurCoupe(E, p.x - r, p.y - r, p.x + r, p.y + r)) return true; }
  return false;
}
function azurLibre(E, s, t, n, camera, eviter, carnet, combats) {
  const x = E.x - E.l / 2, y = E.y - E.h / 2 - 2;
  if (x < 0 || x + E.l > camera.largeurEcran || y < 0 || y + E.h + 4 > camera.hauteurEcran || premiereCoupee(E, t.fortes, n, AUCUNE_BOITE) >= 0) return false;
  return !sousPlace(E, eviter) && !(carnet !== null && coupeBoite(E, carnet)) && !azurCouvre(E, s, t, camera, combats);
}
// (S1-2c3, décision 173 a, 1) `a.place`, la place gardée tant qu'elle est libre, ne vaut que pour la vue où elle a été prise : la vue bougée, elle se
// cherche de nouveau au plus près de l'anneau. Forme d'avant : elle suivait l'anneau à toutes les vues, écartée d'une épingle levée depuis longtemps
function placerAzur(a, s, t, n, pas, camera, eviter, carnet, combats, e) {
  const E = a.etiquette, X = Math.round(a.x) | 0, Y = Math.round(a.y) | 0, x = E.x, y = E.y, v = a.vue;
  if (v[0] !== camera.cx || v[1] !== camera.cy || v[2] !== camera.echelle || v[3] !== camera.largeurEcran || v[4] !== camera.hauteurEcran) {
    a.place = 0; v[0] = camera.cx; v[1] = camera.cy; v[2] = camera.echelle; v[3] = camera.largeurEcran; v[4] = camera.hauteurEcran;
  }
  if (a.place > 0) { poserAzur(a, a.place, X, Y, e); if (azurLibre(E, s, t, n, camera, eviter, carnet, combats)) return true; E.x = x; E.y = y; }
  a.place = 0;
  const posee = ecarter(E, t.fortes, n, AUCUNE_BOITE, pas);
  if (posee && !sousPlace(E, eviter) && !azurCouvre(E, s, t, camera, combats)) return true;
  for (let k = 1; k < PLACES_AZUR; k++) { poserAzur(a, k, X, Y, e); if (azurLibre(E, s, t, n, camera, eviter, carnet, combats)) { a.place = k; return true; } }
  return false;
}
// L'ordre de priorité sur la scène `s` (sous u1) : les menaces (plaque et cercle) d'abord ; puis l'étiquette de l'objectif,
// celle du cœur (la flèche de faim), celle d'Azur, chacune devant les plus fortes déjà posées ; puis les chiffres de la
// lentille. Les puces (DOM) viennent après la scène : cederAuxPuces.
// (S1-2c2, vu aux captures) `annonces` : les mots que l'écran du J2 écrit sur l'autre toile (boitesAnnonces), « Sort d'Azur dans 5 s » : après les
// menaces, tous leur cèdent ; « Ton cœur ne reçoit rien » s'écrivait dessus. `eviter` : le bandeau, les coins, et ce qui est ouvert.
// (S1-2c2) hors de u1, au portrait de l'acte I, le même ordre : l'objectif et la faim du cœur cèdent aux annonces
function cederAuxAnnonces(s, t, annonces, echelle, eviter) {
  const pas = Math.round(PAS_EVITER * (echelle > 1 ? echelle : 1)) | 0, f = s.fleche;
  if (s.objectif && !s.objectif.etiquette.cachee && !ecarter(s.objectif.etiquette, annonces, annonces.length, AUCUNE_BOITE, pas)) s.objectif.etiquette.cachee = true;
  // (décision 172 c) la faim du cœur cède aussi au mot « vide » d'un flocon et à ce qui est ouvert, et cherche sa place comme sous u1
  const F = t.fortes; let n = 0;
  for (let k = 0; k < annonces.length; k++) F[n++] = annonces[k];
  for (let k = 0; k < s.vides.length; k++) F[n++] = s.vides[k];
  tronquer(F, n);
  if (f !== null && f.texte !== '' && !poserFleche(f, F, n, eviter, pas)) { f.texte = ''; f.l = 0; if (!f.trait) s.fleche = null; }
}
function prioritesDans(s, t, echelle, carnet, camera, eviter, combats, annonces) {
  const F = t.fortes, pas = Math.round(PAS_EVITER * (echelle > 1 ? echelle : 1)) | 0, M = s.menaces;
  let n = 0;
  for (let k = 0; k < M.length; k++) F[n++] = M[k].zone;
  for (let k = 0; k < annonces.length; k++) F[n++] = annonces[k];
  for (let k = 0; k < s.vides.length; k++) F[n++] = s.vides[k];
  const o = s.objectif;
  if (o !== null) {
    // (S1-1d, § 3.5) son étiquette ne se pose pas sous la ligne du carnet montrée : elle passe au-dessus de son anneau
    const E = o.etiquette; cederAuCarnet(o, carnet);
    if (ecarter(E, F, n, AUCUNE_BOITE, pas) && !sousPlace(E, eviter)) F[n++] = E; else E.cachee = true;
  }
  const f = s.fleche;
  if (f !== null && f.texte !== '') {
    if (poserFleche(f, F, n, eviter, pas)) F[n++] = f;
    else { f.texte = ''; f.l = 0; if (!f.trait) s.fleche = null; }
  }
  const a = s.azur;
  if (a !== null) {
    const E = a.etiquette;
    if (!a.muette && placerAzur(a, s, t, n, pas, camera, eviter, carnet, combats, echelle > 1 ? echelle : 1)) F[n++] = E; else E.cachee = true;
  }
  tronquer(F, n);
  s.fortes = F; s.nFortes = n; s.pas = pas;
  if (s.etiquettes) cederChiffres(s.etiquettes, F, n, AUCUNE_BOITE, pas);
}

/**
 * (Lot U1d, U1-12) Les chiffres de la lentille de la scène `s` (sous u1) cèdent aux puces des premières apparitions
 * (`puces` : la liste de modeleHud, m.emergences, chacune avec sa `boite` en coin haut gauche) : chacun qui en coupe une
 * s'écarte de 18 px × e, puis se cache. À appeler avant de tracer la scène (creerLentilles().dessiner, option `avantTrace`).
 */
export function cederAuxPuces(s, puces) {
  if (!s || s.u1 !== true || !s.etiquettes || !puces || puces.length === 0) return s;
  cederChiffres(s.etiquettes, s.fortes, s.nFortes, puces, s.pas);
  return s;
}

/**
 * (Lot U1d, U1-12) Les zones des menaces de la scène `s` (sous u1), écrites dans `liste` (ses objets repris) : une par
 * menace, `{ x, y, l, h }` centrée, qui couvre son cercle et sa plaque. La carte de lecture et le panneau Pouls les évitent
 * (hud.js). Vide hors de u1.
 */
export function zonesMenace(s, liste) {
  const M = s && s.u1 === true && Array.isArray(s.menaces) ? s.menaces : AUCUNE_BOITE;
  for (let k = 0; k < M.length; k++) {
    const Z = M[k].zone;
    let z = liste[k];
    if (z === undefined) { z = { x: 0.5, y: 0.5, l: 0.5, h: 0.5 }; liste[k] = z; }
    z.x = Z.x; z.y = Z.y; z.l = Z.l; z.h = Z.h;
  }
  return tronquer(liste, M.length);
}

const datees = { mots: [], menaces: [], cellules: [], sortie: [], observateur: {}, p: { x: 0.5, y: 0.5 } };
/**
 * (Décision 190 c) Les comptes à rebours de l'adversaire à l'écran, qu'aucune bulle ne couvre : les mots datés des rivales (« Coupe d'Azur dans 6 s », boitesAnnonces)
 * et la plaque de chaque scalpel ou lampe (« Scalpel 2:59 »), là où l'écran du J2 les trace, à toute taille ; des places `{ x, y, l, h }` (coin haut gauche), écrites
 * dans `liste` (ses objets repris), que modeleHud reçoit. Un temps caché se lit trop tard ; une bulle, elle, a d'autres places.
 */
export function placesDatees(vue, camera, echelle, liste) {
  let n = 0;
  const poser = q => { const o = liste[n] ?? (liste[n] = { x: 0.5, y: 0.5, l: 0.5, h: 0.5 }); o.x = q.x - q.l / 2; o.y = q.y - q.h / 2; o.l = q.l; o.h = q.h; n++; };
  const B = boitesAnnonces(vue, camera, echelle, largeurTexte, soucheDe, datees.mots); for (let k = 0; k < B.length; k++) if (B[k].datee) poser(B[k]);
  const m = menacesDans(vue, camera, echelle, datees, datees.sortie, observateurDe(vue, datees.observateur), datees.p); for (let k = 0; k < m; k++) poser(datees.sortie[k].plaque);
  return tronquer(liste, n);
}

/**
 * (Lot U1d, U1-12) Les rectangles d'étiquette de la toile et des puces, avec leur rang dans PRIORITES_TOILE : `[{ priorite,
 * texte, x, y, l, h }]` (coin haut gauche), écrits dans `liste` (des objets neufs : pour les essais et le banc). Menace :
 * sa zone (plaque et cercle) ; objectif, cœur (la flèche de faim) et Azur : leur étiquette montrée ; puce : la boîte de chaque
 * puce (`puces`, m.emergences) ; lentille : chaque chiffre posé.
 */
export function rectanglesToile(s, puces = AUCUNE_BOITE, liste = []) {
  liste.length = 0;
  const c = (priorite, texte, o) => liste.push({ priorite, texte, x: o.x - o.l / 2, y: o.y - o.h / 2, l: o.l, h: o.h });
  for (const m of s.menaces ?? AUCUNE_BOITE) c('menace', m.etiquette, m.zone);
  if (s.objectif && s.objectif.etiquette && !s.objectif.etiquette.cachee) c('objectif', s.objectif.texte, s.objectif.etiquette);
  if (s.fleche && s.fleche.texte !== '') c('coeur', s.fleche.texte, s.fleche);
  if (s.azur && !s.azur.etiquette.cachee) c('azur', s.azur.texte, s.azur.etiquette);
  if (s.ressenti) for (const e of s.ressenti.etiquettes) c('ressenti', e.texte, e);
  for (const p of puces) liste.push({ priorite: 'puce', texte: p.nom, x: p.boite.x, y: p.boite.y, l: p.boite.l, h: p.boite.h });
  if (s.etiquettes) for (const e of s.etiquettes.posees) c('lentille', e.texte, e);
  return liste;
}

// ---------------------------------------------------------------- le J2 : Solidité, épingles des rivales, Poussées

/** (J2, § 5.2) Le trait des contours de territoire, en px, de la couleur de chaque souche. */
export const TRAIT_TERRITOIRE = 2;

// (J2, § 5.7) un écran en portrait sous le palier × 3 : les cellules y font moins de 8 px, rien ne s'y écrit
const etroit = camera => camera.j2 === true && estPortrait(camera) && !(camera.palier >= 1);

// les types de la Solidité : réduite (Le détour) puis complète (Premier contact) ; la Boucle et l'Anneau montrent le
// contour de leur face, les autres un contour plein
const SOLIDITE_REDUITE = [TYPES_STRUCTURE.pont, TYPES_STRUCTURE.boucle];
const SOLIDITE_COMPLETE = [TYPES_STRUCTURE.pont, TYPES_STRUCTURE.boucle, TYPES_STRUCTURE.charniere, TYPES_STRUCTURE.isthme];
export { soucheDe };
// une épingle du joueur est-elle sur la cellule (x, y) ?
function sousEpingle(vue, x, y) {
  const P = vue.epingles;
  for (let r = 0; r < EP_LIGNES; r++) { const b = r * EP_LARGEUR; if (P[b + EP_NUMERO] !== VIDE && P[b + EP_X] === x && P[b + EP_Y] === y) return true; }
  return false;
}
const NOMS_INTENTION = (() => {
  const n = [];
  for (const [nom, code] of Object.entries(GENRES_INTENTION)) n[code] = nom.startsWith('appel') ? 'appel' : nom;
  return n;
})();
const ORGS = 4;

const TRAVAUX_J2 = new WeakMap();
function travailJ2(sortie) {
  let t = TRAVAUX_J2.get(sortie);
  if (t === undefined) {
    t = {
      reserve: { cotes: [], contours: [], territoires: [], tombe: [], autres: [], menaces: [], cellules: [], rivales: [], poussees: [] },
      nCotes: 0, p: { x: 0, y: 0 }, solidite: { niveau: 'reduite', contours: [], territoires: [], tombe: [], fragilite: null, autres: [] },
      cellules: new Int32Array(0), file: new Int32Array(0), vus: new Int32Array(0), generation: 0,
      candidats: new Int32Array(0), nombres: new Int32Array(0),
      rivales: { n: 0, lignes: [] }, observateur: {}, poussees: { n: 0, lignes: [] }, mot: { x: 0.5, y: 0.5, texte: '' }, autres: { n: 0, lignes: [] },
      fragilite: { valeur: NaN, texte: '' },
    };
    TRAVAUX_J2.set(sortie, t);
  }
  return t;
}
function tailles(t, N) {
  if (t.cellules.length < N) { t.cellules = new Int32Array(N); t.file = new Int32Array(N); t.vus = new Int32Array(N); t.generation = 0; t.candidats = new Int32Array(N); t.nombres = new Int32Array(N); }
}

// le contour de la structure de rang r (champ 15) dans c.segments
function contourStructure(t, vue, camera, c, r) {
  const k = cellulesDuRang(vue, r), segments = (c.segments ??= []);
  tronquer(segments, contourDans(t, vue, camera, cellulesRang, k, segments, 0));
}

// Les fronts du contact (champ 21) : chaque composante (8-voisins) des cellules au contact qui perd ou sans perte ; son
// étiquette se pose sur sa cellule de plus petit N (de 1 à 254 ; 255 n'écrit rien), la plus petite N d'abord, et une
// étiquette qui en chevauche une déjà posée se cache ; (lot V1, joueur neuf, m3) de même, une qui chevauche une étiquette
// de la scène (`eviter`, centrées : etiquettesScene — Azur, la flèche, les rangs, les nombres de Flux) ; chacune essaie
// d'abord sa cellule, puis une ligne d'étiquette au-dessus, au-dessous, deux au-dessus, deux au-dessous, et ne se cache
// que si les cinq places sont prises.
function fronts(t, vue, camera, mesurer, liste, eviter = AUCUNE_PLACE) {
  const W = vue.W, H = vue.H, N = vue.N, C = vue.contact, vus = t.vus, file = t.file, cand = t.candidats, nb = t.nombres;
  const g = ++t.generation, L = camera.largeurEcran, Hh = camera.hauteurEcran;
  let nCand = 0;
  for (let i0 = 0; i0 < N; i0++) {
    if (C[i0] === 0 || vus[i0] === g) continue;
    let a = 0, b = 0, meilleur = -1;
    file[b++] = i0; vus[i0] = g;
    while (a < b) {
      const i = file[a++], x = i % W, y = (i - x) / W, c = C[i];
      if (c !== CONTACT_SANS_PERTE && (meilleur < 0 || c < C[meilleur] || (c === C[meilleur] && i < meilleur))) meilleur = i;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const u = x + dx, v = y + dy;
        if ((dx === 0 && dy === 0) || u < 0 || v < 0 || u >= W || v >= H) continue;
        const j = v * W + u;
        if (C[j] !== 0 && vus[j] !== g) { vus[j] = g; file[b++] = j; }
      }
    }
    if (meilleur < 0) continue;
    // par N croissant (à N égal, par indice) : un tri par insertion
    let k = nCand++;
    while (k > 0 && (nb[k - 1] > C[meilleur] || (nb[k - 1] === C[meilleur] && cand[k - 1] > meilleur))) { cand[k] = cand[k - 1]; nb[k] = nb[k - 1]; k--; }
    cand[k] = meilleur; nb[k] = C[meilleur];
  }
  let n = 0;
  for (let k = 0; k < nCand; k++) {
    const i = cand[k], x = i % W, y = (i - x) / W, o = objet(t.reserve.tombe, liste, n);
    centreDans(camera, x, y, t.p);
    o.cx = x; o.cy = y; o.n = nb[k]; o.texte = tombeDans(nb[k], vue.proprio[i] === JOUEUR); o.x = t.p.x; o.y = t.p.y; o.l = mesurer(o.texte); o.h = HAUTEUR_ETIQUETTE;
    if (!visibleDans(o, L, Hh)) continue;
    // sur sa cellule ; sinon (lot V1, joueur neuf, m3) une ligne au-dessus, une au-dessous, puis deux, avant de se cacher
    let cache = true;
    for (let essai = 0; essai < 5 && cache; essai++) {
      o.y = t.p.y + ((essai + 1) >> 1) * (essai % 2 === 1 ? -1 : 1) * (HAUTEUR_ETIQUETTE + 2);
      cache = !visibleDans(o, L, Hh);
      for (let q = 0; q < n && !cache; q++) cache = chevauche(o, liste[q]);
      for (let q = 0; q < eviter.length && !cache; q++) cache = chevauche(o, eviter[q]);
    }
    if (!cache) n++;
  }
  return tronquer(liste, n);
}

/**
 * (J2, lot I, § 5.2 et § 5.7) Les couches du jalon 2, en px de l'écran. `etat` : controle.etat() ; `solidite` : 0 fermée,
 * 1 réduite (Le détour), 2 complète (Premier contact) — la notion ouverte. Rend `{ solidite, menaces, epinglesRivales,
 * poussees }` :
 * - solidite (lentille 2 et notion ouverte, null sinon) : `{ niveau: 'reduite' | 'complete', contours: [{ numero, t, plein,
 *   segments }], territoires: [{ org, trait, segments }], tombe: [{ cx, cy, n, texte, x, y, l, h }], fragilite: texte | null,
 *   autres: [{ org, numero, nom, x, y }] }`. Réduite : les Ponts (contour plein), les Boucles et Anneaux (le contour de
 *   leur face, plein faux). Complète : en plus les Charnières et Isthmes, la Fragilité (tableau de bord), « tombe dans N
 *   pouls » par front (champ 21), les contours de territoire par souche (champ 20) et les structures des autres souches
 *   (champ 32). Les structures se lisent au champ 15 par type (STRUCTURES_EN_SCENE n'a ni Pont, ni Boucle, ni Charnière).
 *   En portrait sous le palier × 3, aucune étiquette « tombe ».
 * - menaces (toujours) : la cible de chaque annonce de l'observateur (champ 26) non finie, `{ genre, cellules: [{ x, y, l, r }],
 *   tirets: true, texte, etiquette, x, y, r }` (lot U1a, U1-4 : texte, le temps qui reste lu par resteMenace, jusqu'à la
 *   fin pour une annonce en cours ; etiquette, la plaque « ✂ Scalpel 2:59 » ; x, y, r, le cercle de la cible ; une cible
 *   visée par deux annonces n'a que la marque de la première. Avant : texte, le décompte avant l'effet, null en cours).
 * - epinglesRivales (toujours, champ 24) : `{ org, genre: 'appel' | 'morsure' | …, x, y, texte }` (« dans 10 s » quand elle
 *   est télégraphiée, null sinon).
 * - poussees (champs 27 et 54) : `{ org, x, y, texte }` sur leur épingle (« 3 cellules sur 8 » : ce qui est né de leur chemin).
 * `options.sortie` : l'objet rendu, repris d'un appel à l'autre avec ses listes.
 */
// (lot I4c, 141 c) la place d'une épingle de rivale (placeEpingleRivale), et celle de chaque ligne du champ 24 gardée
// tant que la trame (vue, tic), la ligne (x, y, org, genre) et l'échelle restent : un redessin sur la même trame ne la
// refait pas (placeEpingleRivale, appelée une fois par redessin, n'était pas encore compilée après la chauffe de la
// mesure des allocations, et ses nombres en boîte y comptaient pour 96 octets par redessin)
const PLACE_RIVALE = new Float64Array(2), PLACES_RIVALES = new Float64Array(24 * 8), VUES_RIVALES = new Array(24).fill(null);
export function couchesJ2(vue, etat = {}, camera, { solidite = 0, mesurer = largeurTexte, sortie = {}, echelle = 1, eviter = AUCUNE_PLACE } = {}) {
  const e = etat ?? {}, t = travailJ2(sortie), R = t.reserve, p = t.p, ech = camera.echelle, W = vue.W;
  t.nCotes = 0;
  tailles(t, vue.N);
  // la Solidité
  if (e.lentille === 2 && solidite >= 1) {
    const s = t.solidite, complete = solidite >= 2, types = complete ? SOLIDITE_COMPLETE : SOLIDITE_REDUITE;
    s.niveau = complete ? 'complete' : 'reduite';
    const S = vue.structures;
    let n = 0;
    for (let r = 0; r < ST_LIGNES; r++) {
      const b = r * ST_LARGEUR;
      if (S[b + ST_NUMERO] === VIDE) continue;
      const ty = S[b + ST_TYPE] & 15;
      if (!types.includes(ty)) continue;
      const c = objet(R.contours, s.contours, n++);
      c.numero = S[b + ST_NUMERO]; c.t = ty; c.plein = ty !== TYPES_STRUCTURE.boucle;
      contourStructure(t, vue, camera, c, r);
    }
    tronquer(s.contours, n);
    n = 0;
    if (complete) {
      const Tt = vue.territoire;
      for (let org = 1; org <= ORGS; org++) {
        let k = 0;
        for (let i = 0; i < vue.N; i++) if (Tt[i] === org) t.cellules[k++] = i;
        if (k === 0) continue;
        const o = objet(R.territoires, s.territoires, n++), segments = (o.segments ??= []);
        o.org = org; o.trait = TRAIT_TERRITOIRE;
        tronquer(segments, contourDans(t, vue, camera, t.cellules, k, segments, 0));
      }
    }
    tronquer(s.territoires, n);
    if (complete && !etroit(camera)) fronts(t, vue, camera, mesurer, s.tombe, eviter); else tronquer(s.tombe, 0);
    if (complete) {
      const f = vue.tableauBord[TB_FRAGILITE];
      if (!(f === t.fragilite.valeur)) { t.fragilite.valeur = f; t.fragilite.texte = fragiliteDe(f); }
      // −1 au champ 29 : mesure indéfinie, rien d'écrit, comme NaN (décision 77 h ; la Fragilité est dans [0, 1])
      s.fragilite = Number.isFinite(f) && f >= 0 ? t.fragilite.texte : null;
    } else s.fragilite = null;
    n = 0;
    if (complete) {
      const A = structuresAutres(vue, t.autres);
      for (let k = 0; k < A.n; k++) {
        const l = A.lignes[k], o = objet(R.autres, s.autres, n++);
        centreDans(camera, l.x, l.y, p);
        o.org = l.org; o.numero = l.numero; o.nom = nomStructure(l.t, l.c); o.x = p.x; o.y = p.y;
      }
    }
    tronquer(s.autres, n);
    sortie.solidite = s;
  } else sortie.solidite = null;
  // les menaces : la cible de chaque annonce non finie, en tirets (menacesDans, que la scène lit aussi sous u1)
  const menaces = (sortie.menaces ??= []);
  tronquer(menaces, menacesDans(vue, camera, echelle, R, menaces, observateurDe(vue, t.observateur), p));
  // les épingles des rivales et leur décompte
  const rivales = (sortie.epinglesRivales ??= []), I = epinglesRivales(vue, t.rivales);
  let n = 0;
  for (let k = 0; k < I.n; k++) {
    const l = I.lignes[k], o = objet(R.rivales, rivales, n++);
    // (lot I4c, 141 c) l'épingle avec proposition, hors de la case de contact (placeEpingleRivale)
    const M = PLACES_RIVALES, b = 8 * k;
    if (!(VUES_RIVALES[k] === vue && M[b] === vue.tic && M[b + 1] === l.x && M[b + 2] === l.y && M[b + 3] === l.org && M[b + 4] === l.genre && M[b + 5] === ech)) {
      placeEpingleRivale(vue, l, ech, PLACE_RIVALE);
      VUES_RIVALES[k] = vue; M[b] = vue.tic; M[b + 1] = l.x; M[b + 2] = l.y; M[b + 3] = l.org; M[b + 4] = l.genre; M[b + 5] = ech;
      M[b + 6] = PLACE_RIVALE[0]; M[b + 7] = PLACE_RIVALE[1];
    }
    // en 1/4096 de cellule, entiers, qu'un appel ne met pas en boîte (versEcranDans) : un redessin n'alloue rien
    versEcranDans(camera, (M[b + 6] * 4096) | 0, (M[b + 7] * 4096) | 0, p, 1 / 4096);
    o.org = l.org; o.genre = NOMS_INTENTION[l.genre] ?? 'appel'; o.cible = l.cible; o.x = p.x; o.y = p.y;
    o.pastille = o.genre === 'trocPropose';
    o.texte = motEpingleRivale(vue, l, soucheDe(vue, l.org));   // (annonces.js, 164 d : le même mot pour les deux toiles)
  }
  tronquer(rivales, n);
  // les Poussées, sur leur épingle (motPoussee, annonces.js : la surcouche lit la même place, 164 h ; sur une Route, au-dessus du rang de
  // son jalon, à l'échelle de l'écran — avant S1-2c2, à la hauteur d'une épingle d'Appel, sur ce rang)
  const pous = (sortie.poussees ??= []), Po = poussees(vue, t.poussees);
  n = 0;
  for (let k = 0; k < Po.n; k++) {
    const l = Po.lignes[k];
    if (!motPoussee(vue, camera, echelle, l, t.mot)) continue;
    const o = objet(R.poussees, pous, n++);
    o.org = l.org; o.x = t.mot.x; o.y = t.mot.y; o.texte = t.mot.texte;
  }
  tronquer(pous, n);
  return sortie;
}

// (lot U1d, U1-12) Les menaces de couchesJ2 (une par cible d'annonce non finie), écrites dans `menaces` (réserve R : menaces
// et cellules) ; rend leur nombre. Chacune porte, en plus de son cercle (x, y, r) et de sa plaque (etiquette), les
// rectangles centrés de sa plaque (`plaque`, la place que tracerMenace lui donne), de son cercle (`boite`) et de leur
// ensemble (`zone`), que l'ordre de priorité de la toile lit (scene, sous u1) et que la carte de lecture et le panneau Pouls
// évitent (zonesMenace).
function menacesDans(vue, camera, echelle, R, menaces, O, p) {
  const W = vue.W, ech = camera.echelle;
  let n = 0, nc = 0;
  const rMin = rayonMenace(echelle);
  for (let k = 0; k < O.n; k++) {
    const a = O.annonces[k];
    if (a.etat === 2) continue;
    // (lot U1a, U1-4 ; audit M6) une cible ne porte qu'une marque : celle de la première annonce non finie, que le panneau
    // Menace montre aussi (La lampe : la lampe allumée et la suivante, annoncée, visent la même cellule)
    let deja = false;
    for (let j = 0; j < k && !deja; j++) { const b = O.annonces[j]; if (b.etat !== 2 && b.cellules[0] === a.cellules[0]) deja = true; }
    if (deja) continue;
    // (décision 230 g) la lampe à deux octants ne vise aucune cellule : pas de cercle ; avant, le sien et sa plaque se traçaient au coin de l'écran
    if (!(a.cellules[0] >= 0) && !(a.cellules[1] >= 0) && !(a.cellules[2] >= 0)) continue;
    const m = objet(R.menaces, menaces, n++), cellules = (m.cellules ??= []);
    let q = 0;
    for (let j = 0; j < 3; j++) {
      const i = a.cellules[j];
      if (!(i >= 0 && i < vue.N)) continue;
      // (les cellules de toutes les menaces partagent une réserve, prise par le rang nc)
      let o = R.cellules[nc];
      if (o === undefined) { o = {}; R.cellules[nc] = o; }
      nc++; cellules[q++] = o;
      const x = i % W, y = (i - x) / W;
      centreDans(camera, x, y, p);
      o.x = p.x; o.y = p.y; o.l = ech; o.r = Math.max(rMin, 3 * ech);
    }
    tronquer(cellules, q);
    m.genre = a.genre === GENRES_ANNONCE.lampe ? 'lampe' : 'scalpel'; m.tirets = true;
    // (lot U1a, U1-4) le temps qui reste, lu par resteMenace comme le panneau (la lampe allumée : jusqu'à sa fin ; avant :
    // « a.etat === 0 ? decompteMenace(a.decompte) : null ») ; la plaque de la toile, « ✂ Scalpel 2:59 » ou « Lampe 1:11 »
    // un seul cercle pour la cible (vu au banc, detour-14 : trois cercles d'une cellule se chevauchaient ; la maquette
    // detour-2-scalpel en trace un) : au centre de ses cellules, assez grand pour les couvrir, 30 px × e au moins
    let sx = 0, sy = 0;
    for (let j = 0; j < q; j++) { sx += cellules[j].x; sy += cellules[j].y; }
    m.x = q > 0 ? sx / q : 0; m.y = q > 0 ? sy / q : 0; m.r = rMin;
    for (let j = 0; j < q; j++) { const o = cellules[j], dd = Math.hypot(o.x - m.x, o.y - m.y) + 2 * ech; if (dd > m.r) m.r = dd; }
    const reste = resteMenace(a, vue.tic);
    m.texte = decompteMenace(reste);
    m.etiquette = m.genre === 'lampe' ? plaqueLampe(reste) : plaqueScalpel(reste);
    placePlaque(m, echelle > 1 ? echelle : 1, largeurTexte, (m.plaque ??= { x: 0.5, y: 0.5, l: 0.5, h: 0.5 }));
    const B = (m.boite ??= { x: 0.5, y: 0.5, l: 0.5, h: 0.5 });
    B.x = m.x; B.y = m.y; B.l = 2 * m.r; B.h = 2 * m.r;
    // la zone de la menace : le rectangle qui couvre sa plaque et son cercle (l'écart entre eux compris), seul rectangle
    // de la menace dans l'ordre de priorité
    const P = m.plaque, Z = (m.zone ??= { x: 0.5, y: 0.5, l: 0.5, h: 0.5 });
    const x0 = Math.min(P.x - P.l / 2, B.x - B.l / 2), x1 = Math.max(P.x + P.l / 2, B.x + B.l / 2);
    const y0 = Math.min(P.y - P.h / 2, B.y - B.h / 2), y1 = Math.max(P.y + P.h / 2, B.y + B.h / 2);
    Z.x = (x0 + x1) / 2; Z.y = (y0 + y1) / 2; Z.l = x1 - x0; Z.h = y1 - y0;
  }
  return n;
}

// ---------------------------------------------------------------- l'acte II : la lentille Besoins (J3, § 2.2)

// (J3, § 2.2) L'index de la lentille Besoins dans la rotation du bouton Lentille (controle.js) : aucune 0, Flux 1,
// Solidité 2, Besoins 3.
export { LENTILLE_BESOINS, LENTILLE_TRACES };
/** (J3, § 2.2) Les crans de la teinte de Besoins : la satisfaction en P, bornée à [0, 1], arrondie au dixième. */
export const CRANS_BESOINS = 10;
/** Le cran de la teinte d'une satisfaction en P (CP_SAT, champ 36) : 0 à CRANS_BESOINS ; 0 pour une valeur non finie. */
export const cranBesoins = sat => Math.round((sat > 0 ? (sat < 1 ? sat : 1) : 0) * CRANS_BESOINS);
/** Les teintes de Besoins, une par cran, faites une fois : du rouge (cellule à jeun de P, cran 0) au vert (satisfaite). */
export const TEINTES_BESOINS = Object.freeze(Array.from({ length: CRANS_BESOINS + 1 }, (_, k) => {
  const u = k / CRANS_BESOINS, m = (a, b) => Math.round(a + (b - a) * u);
  return `rgba(${m(214, 96)}, ${m(72, 206)}, ${m(64, 120)}, 0.55)`;
}));

/**
 * (J3, lot I1, § 2.2) Les couches de l'acte II, en px de l'écran. `etat` : controle.etat() ; `besoins` : le lieu ouvre la
 * lentille Besoins. Rend `{ besoins }` :
 * - besoins (lentille LENTILLE_BESOINS et lentille ouverte, null sinon) : `{ cellules: [{ i, x, y, l, sat, cran, teinte,
 *   stock }], stockMax }` : une entrée par cellule du joueur dont la case touche l'écran, dans l'ordre des cellules, centrée
 *   en (x, y), de côté l (une cellule) ; sat : CP_SAT (champ 36), cran : cranBesoins(sat), teinte : TEINTES_BESOINS[cran] ;
 *   stock : CP_STOCK, le stock de P de la cellule ; stockMax : le plus grand des stocks listés (0 sans cellule).
 * - frontCommun (lot I4, J3-87 ; Besoins ouverte, null sinon) : `{ org, x, y, part, seuil, alerte, texte }` pour la
 *   première rivale (2 à 5) à Front commun actif (champ 39) en contact avec le joueur (contactAvec) : texte « ta part
 *   0,42 / seuil 0,50 », écrit en 14 px (× l'échelle d'écran, lot I4c) au-dessus de la cellule de contact, centré en
 *   (x, y) ; alerte : part > seuil − 0,05 (en millièmes, comme le champ les porte) ; null sans telle rivale.
 * `options.sortie` : l'objet rendu, repris d'un appel à l'autre avec ses listes et ses objets. `options.echelle` (lot I4c,
 *   décision 141 d) : l'échelle d'écran (echelle.js), qui écarte l'étiquette du contact d'une hauteur d'étiquette à l'échelle.
 */
export function couchesActe2(vue, etat = {}, camera, { besoins = false, traces = false, sortie = {}, echelle = 1 } = {}) {
  const e = etat ?? {};
  // (lot I3b) l'annonce du Phage et les glyphes des sites, sous toute lentille
  sortie.phage = vue.phage ? couchesPhage(vue, camera, sortie) : null;
  sortie.sites = vue.sitesOrgane ? glyphesSites(vue, camera, sortie) : AUCUN_SITE;
  // (lot I2) la lentille Traces, à part de Besoins (une seule lentille à la fois)
  sortie.traces = traces && e.lentille === LENTILLE_TRACES && vue.selHab ? couchesTraces(vue, camera, sortie) : null;
  if (!(besoins && e.lentille === LENTILLE_BESOINS && vue.cellulesP)) { sortie.besoins = null; sortie.frontCommun = null; return sortie; }
  sortie.frontCommun = frontCommunBesoins(vue, camera, sortie, echelle);
  const B = (sortie.besoinsGardes ??= { cellules: [], reserve: [], stockMax: 0, p: { x: 0, y: 0 } });
  const W = vue.W, P = vue.proprio, CP = vue.cellulesP, ech = camera.echelle, L = camera.largeurEcran, H = camera.hauteurEcran, p = B.p;
  let n = 0, max = 0;
  for (let i = 0; i < vue.N; i++) {
    if (P[i] !== JOUEUR) continue;
    const x = i % W, y = (i - x) / W;
    centreDans(camera, x, y, p);
    if (!(p.x + ech / 2 > 0 && p.x - ech / 2 < L && p.y + ech / 2 > 0 && p.y - ech / 2 < H)) continue;
    const o = objet(B.reserve, B.cellules, n++), sat = CP[CP_LARGEUR * i + CP_SAT], stock = CP[CP_LARGEUR * i + CP_STOCK];
    o.i = i; o.x = p.x; o.y = p.y; o.l = ech; o.sat = sat; o.cran = cranBesoins(sat); o.teinte = TEINTES_BESOINS[o.cran]; o.stock = stock;
    if (stock > max) max = stock;
  }
  tronquer(B.cellules, n);
  B.stockMax = max;
  sortie.besoins = B;
  return sortie;
}

// (lot I4, J3-87) le Front commun sous Besoins : la première rivale à Front commun actif en contact (objets repris)
const ALERTE_FRONT_COMMUN = 50;   // millièmes : l'alerte vient quand la part dépasse seuil − 0,05
// (lot I4c, décision 141 d) posée au-dessus du contact d'une hauteur d'étiquette à l'échelle d'écran (19 px au PC)
function frontCommunBesoins(vue, camera, sortie, echelle = 1) {
  const g = (sortie.frontCommunGarde ??= { rel: {}, f: { org: 0, x: 0, y: 0, part: 0, seuil: 0, alerte: false, texte: '' }, p: { x: 0, y: 0 } });
  for (let org = 2; org < 6; org++) {
    const r = relationsDe(vue, org, g.rel);
    if (r === null || !r.frontCommun.actif) continue;
    const i = contactAvec(vue, org);
    if (i < 0) continue;
    const f = g.f, x = i % vue.W, y = (i - x) / vue.W;
    centreDans(camera, x, y, g.p);
    f.org = org; f.part = r.frontCommun.part; f.seuil = r.frontCommun.seuil;
    f.alerte = Math.round(f.part * 1000) > Math.round(f.seuil * 1000) - ALERTE_FRONT_COMMUN;
    f.texte = partFrontCommun(f.part, f.seuil);
    f.x = g.p.x; f.y = g.p.y - camera.echelle / 2 - Math.round(HAUTEUR_ETIQUETTE * (echelle > 1 ? echelle : 1));
    return f;
  }
  return null;
}

/**
 * (J3, § 2.2 ; lot I2) La lentille Traces : `{ cellules: [{ i, x, y, l, sel, hab, opacite }] }`, une entrée par case dont
 * le champ 43 (selHab) n'est pas nul et qui touche l'écran, dans l'ordre des cellules, centrée en (x, y), de côté l ;
 * sel : la case porte du sel (bit 7 ; un point blanc au dessin) ; hab : bits 0 à 6 / 100 ; opacite : hab, l'opacité du
 * voile (« voile dont l'opacité vaut hab », § 2.2 ; contre-i2.md, D1 : le facteur 0,6 d'I2 est ôté). Le mucus du Dédale (tracesComplete) n'est pas fait (lot-i2.md). Objets repris d'un appel à l'autre.
 */
function couchesTraces(vue, camera, sortie) {
  const T = (sortie.tracesGardes ??= { cellules: [], reserve: [], p: { x: 0, y: 0 } });
  const W = vue.W, SH = vue.selHab, ech = camera.echelle, L = camera.largeurEcran, H = camera.hauteurEcran, p = T.p;
  let n = 0;
  for (let i = 0; i < vue.N; i++) {
    const v = SH[i];
    if (v === 0) continue;
    const x = i % W, y = (i - x) / W;
    centreDans(camera, x, y, p);
    if (!(p.x + ech / 2 > 0 && p.x - ech / 2 < L && p.y + ech / 2 > 0 && p.y - ech / 2 < H)) continue;
    const o = objet(T.reserve, T.cellules, n++), hab = (v & SH_HAB) / 100;
    o.i = i; o.x = p.x; o.y = p.y; o.l = ech; o.sel = (v & SH_SEL) !== 0; o.hab = hab; o.opacite = hab;
  }
  tronquer(T.cellules, n);
  return T;
}

/**
 * (Lot I3b, Choix) Combien de tics, au début de chaque pouls (tic mod 60), une cellule à ι > SEUIL_CLIGNOTEMENT_PHAGE est
 * posée à l'opacité 1 : « une cellule à ι > 0,5 clignote une fois par pouls » (partie 5 § 2.4). 6 tics : 0,6 s à × 1.
 */
export const CLIGNOTEMENT_PHAGE = 6, SEUIL_CLIGNOTEMENT_PHAGE = 0.5;
const POULS_TICS = 60, AUCUN_SITE = Object.freeze([]);

/**
 * (Lot I3b, partie 5 § 2.4) L'annonce du Phage : `{ cellules: [{ i, x, y, l, iota, opacite }] }`, une entrée par case dont
 * l'octet du champ 40 n'est pas nul (la logique ne l'écrit que sur les cellules révélées) et qui touche l'écran, dans
 * l'ordre des cellules, centrée en (x, y), de côté l ; iota : octet / PH_ECHELLE ; opacite : iota, ou 1 pendant les
 * CLIGNOTEMENT_PHAGE premiers tics du pouls si iota > SEUIL_CLIGNOTEMENT_PHAGE. Objets repris d'un appel à l'autre.
 */
function couchesPhage(vue, camera, sortie) {
  const T = (sortie.phageGardes ??= { cellules: [], reserve: [], p: { x: 0, y: 0 } });
  const W = vue.W, Ph = vue.phage, ech = camera.echelle, L = camera.largeurEcran, H = camera.hauteurEcran, p = T.p;
  const clignote = vue.tic % POULS_TICS < CLIGNOTEMENT_PHAGE;
  let n = 0;
  for (let i = 0; i < vue.N; i++) {
    const v = Ph[i];
    if (v === 0) continue;
    const x = i % W, y = (i - x) / W;
    centreDans(camera, x, y, p);
    if (!(p.x + ech / 2 > 0 && p.x - ech / 2 < L && p.y + ech / 2 > 0 && p.y - ech / 2 < H)) continue;
    const o = objet(T.reserve, T.cellules, n++), iota = v / PH_ECHELLE;
    o.i = i; o.x = p.x; o.y = p.y; o.l = ech; o.iota = iota; o.opacite = clignote && iota > SEUIL_CLIGNOTEMENT_PHAGE ? 1 : iota;
  }
  tronquer(T.cellules, n);
  return T;
}

/**
 * (Lot I3b, § 5.2 : « puce du site toujours ») Les glyphes des sites du champ 41 : `[{ rang, x, y, r, genre, vocation }]`,
 * un par ligne lue (siteDe), dans l'ordre des lignes, centré sur la place du site, de rayon RAYON_SITE cellule (le disque
 * de sélection ; 4 px au moins) ; genre 'germe', 'mur' ou 'organe' (voué : construction, actif, étiolé). Objets repris.
 */
function glyphesSites(vue, camera, sortie) {
  const T = (sortie.sitesGardes ??= { liste: [], reserve: [], p: { x: 0, y: 0 }, ligne: {} });
  const p = T.p, r = Math.max(4, RAYON_SITE * camera.echelle);
  let n = 0;
  for (let k = 0; k < SG_LIGNES; k++) {
    const l = siteDe(vue, k, T.ligne);
    if (l === null) continue;
    centreDans(camera, l.x, l.y, p);
    const o = objet(T.reserve, T.liste, n++);
    o.rang = k; o.x = p.x; o.y = p.y; o.r = r; o.vocation = l.vocation;
    o.genre = l.etat === ETATS_SITE.germe ? 'germe' : l.etat === ETATS_SITE.mur ? 'mur' : 'organe';
  }
  tronquer(T.liste, n);
  return T.liste;
}

// ---------------------------------------------------------------- le dessin

// (sprint S1, lot S1-1b) le mot du ruban d'un glisser qui porte l'ordre Tenir
/** (S1-1d) Le mot du trait de coupe. */
const TEXTE_COUPE = 'Coupe';
/** (Décision 236 c) Le mot du trait que l'écran propose, contre lui ; le même que celui de sa bulle. */
const TEXTE_ICI = 'Coupe ici';
/** (235) La Lame armée, sa bulle s'est fermée : le mot du trait dit aussi ce qui s'ensuit pour Azur, s'il y a la place. */
const TEXTE_ICI_SUITE = `${TEXTE_ICI}\u00a0: son cœur ne mangera plus`;
const TEXTE_TENIR = 'Tenir';
/** (décision 163 a) Le mot écrit au bout du ruban, par le genre de l'ordre ; tout autre : « Appel ». Avant, une Morsure s'y lisait « Appel ». */
const MOTS_RUBAN = Object.freeze({ tenir: TEXTE_TENIR, lame: TEXTE_COUPE, morsure: 'Morsure', relier: 'Relier' });
// (décision 154 d) les deux angles où les flancs de la goutte touchent sa tête
const GOUTTE_DEMI = Math.acos(RAYON_TETE / TETE_EPINGLE), GOUTTE_DEBUT = Math.PI / 2 + GOUTTE_DEMI, GOUTTE_FIN = 2.5 * Math.PI - GOUTTE_DEMI;
const COULEURS = {
  zone: 'rgba(244, 234, 208, 0.08)', zoneBord: 'rgba(244, 234, 208, 0.85)',
  flocon: 'rgba(205, 255, 220, 0.8)', floconVide: 'rgba(205, 255, 220, 0.35)',
  tache: ['rgba(214, 196, 120, 0.22)', 'rgba(214, 196, 120, 0.3)', 'rgba(214, 196, 120, 0.38)'],
  epingle: '#f4ead0', epingleBord: 'rgba(20, 16, 10, 0.85)', coeur: 'rgba(255, 214, 92, 0.92)', coeurBord: 'rgba(80, 50, 10, 0.9)',
  lobe: 'rgba(255, 214, 92, 0.75)', contour: 'rgba(240, 232, 205, 0.85)', choisi: '#ffffff', fleche: '#ffcf5a', flecheLisere: 'rgba(16, 13, 9, 0.75)',
  solidite: 'rgba(255, 244, 214, 0.9)', menace: 'rgba(255, 120, 90, 0.95)',
  // les couleurs des souches, par organisme (1 : toi ; 2 à 4 : les rivales)
  souches: [null, 'rgba(214, 72, 64, 0.9)', 'rgba(70, 140, 230, 0.9)', 'rgba(150, 200, 90, 0.9)', 'rgba(200, 150, 230, 0.9)'],
  ruban: 'rgba(240, 232, 205, 0.9)', rubanNon: 'rgba(240, 232, 205, 0.4)', fond: 'rgba(16, 13, 9, 0.78)', texte: '#f4ead0',
};
// les pointillés, faits une fois (setLineDash recopie sa liste)
const PLEIN = [], TIRETS_FACE = [5, 4], TIRETS_LOBE = [4, 3], TIRETS_VIDE = [3, 4], TIRETS_ATTENTE = [3, 3], TIRETS_RUBAN = [8, 6];
/** Les tirets du cercle d'Azur, tant que tu n'as pas vu une part d'elle. */
const POINTILLE_REPERE = [6, 5];
// L'éclat d'un flocon (0,35 à 0,8 selon ce qu'il lui reste) par seizièmes : ses dégradés et ses couleurs sont faits une
// fois par cran, plus jamais à chaque image.
const CRANS_ECLAT = 16;
const eclatDe = part => 0.35 + 0.45 * Math.round(Math.max(0, Math.min(1, part)) * CRANS_ECLAT) / CRANS_ECLAT;
const HALO_SEUL = Array.from({ length: CRANS_ECLAT + 1 }, (_, k) => `rgba(120, 235, 160, ${0.4 * (0.35 + 0.45 * k / CRANS_ECLAT)})`);

// les boîtes (centrées) des segments de la flèche, larges de son trait
const LARGEUR_TRAJET = 8;
function boitesDuTrajet(f) {
  const X = f.px, Y = f.py;
  for (let k = 0; k < f.pas; k++) {
    const b = f.boites[k];
    b.x = (X[k] + X[k + 1]) / 2; b.y = (Y[k] + Y[k + 1]) / 2; b.l = Math.abs(X[k + 1] - X[k]) + LARGEUR_TRAJET; b.h = Math.abs(Y[k + 1] - Y[k]) + LARGEUR_TRAJET;
  }
  return f.boites;
}

/**
 * Les étiquettes que la toile écrit pour une scène, dans `liste` (reprise ; ses éléments sont les objets de la scène,
 * rien n'est alloué) : chacune `{ texte, x, y, l, h }`, centrée en (x, y), de l × h px — l'étiquette de la flèche de faim,
 * les rangs de la question, les nombres posés de la lentille Flux. Le HUD s'en sert pour poser les puces des premières
 * apparitions à côté (hud.js, pucesEcran ; arbitrages du directeur sur le second contrôle du lot C, point 4).
 * `trajet` : avec les segments de la flèche du cœur en marche, parmi les fortes (décision 172 c, vu aux captures : à 2:00, « Tronc » en couvrait la
 * pointe) ; la page le demande pour ses puces, non pour les étiquettes de la toile, posées au bord du trait.
 */
export function etiquettesScene(s, liste, trajet = false) {
  let n = 0;
  // (lot U1d, U1-12 ; m4 de contre-u1c.md) sous u1, les étiquettes fortes d'abord : la plaque et le cercle de chaque
  // menace, l'étiquette de l'objectif (la bulle passait sur sa plaque) ; une puce ne se pose jamais sur elles, ni sur
  // celles du cœur et d'Azur (liste.fortes : leur nombre en tête de liste ; 0 hors de u1, la règle d'avant)
  const u1 = s.u1 === true;
  if (u1) {
    for (let k = 0; k < s.menaces.length; k++) liste[n++] = s.menaces[k].zone;
    if (s.objectif && !s.objectif.etiquette.cachee) liste[n++] = s.objectif.etiquette;
  }
  // (lot U1b, U1-7) la flèche sans texte d'un cœur repu n'a pas d'étiquette à éviter
  if (s.fleche && s.fleche.texte !== '') liste[n++] = s.fleche;
  // (lot U1c, U1-10) l'étiquette d'Azur (audit § 3.6 : Azur avant les puces)
  if (s.azur && !s.azur.etiquette.cachee) liste[n++] = s.azur.etiquette;
  // (S1-2c1) la bulle de visée et la cause d'un jalon refusé
  // (décision 211 a) au survol, elle ne pousse aucun mot : un mot poussé sous la souris changerait ce que fait le clic, donc la bulle, donc le mot, à chaque image
  if (s.ordres && !s.ordres.survol) { if (s.ordres.bulle !== null) liste[n++] = s.ordres.bulle; for (const j of s.ordres.jalons) if (j.texte !== null) liste[n++] = j.bulle; }
  // (S1-1d) les étiquettes du ressenti posées pour cette scène (dessiner) : la croix et sa cause, la faim, le combat
  if (s.ressenti) for (let k = 0; k < s.ressenti.etiquettes.length; k++) liste[n++] = s.ressenti.etiquettes[k];
  // (décision 172 c, vu aux captures) le mot « vide » des flocons ; et hors de u1, là où la page écrit le ressenti (le portrait de l'acte I), ses mots comptent
  // parmi les fortes : une puce de première apparition couvrait « Ton cœur a faim » au téléphone. Forme d'avant : 0 hors de u1
  if (Array.isArray(s.vides)) for (let k = 0; k < s.vides.length; k++) liste[n++] = s.vides[k];
  if (trajet && s.fleche && s.fleche.trait) { const B = boitesDuTrajet(s.fleche); for (let k = 0; k < s.fleche.pas; k++) liste[n++] = B[k]; }
  liste.fortes = u1 || s.ressenti ? n : 0;
  for (let k = 0; k < s.marques.length; k++) liste[n++] = s.marques[k];
  if (s.etiquettes) for (let k = 0; k < s.etiquettes.posees.length; k++) liste[n++] = s.etiquettes.posees[k];
  // (lot V1, joueur neuf, m3) les étiquettes « tombe dans N pouls » de la Solidité posées pour cette scène (dessiner)
  if (Array.isArray(s.tombe)) for (let k = 0; k < s.tombe.length; k++) liste[n++] = s.tombe[k];
  return tronquer(liste, n);
}

/**
 * La toile des lentilles, posée sur la toile WebGL, de même taille. `densite()` : les pixels physiques par pixel CSS.
 * `dessiner(vue, etat, camera, { largeur, hauteur, emergences })` redimensionne la toile à l'écran, efface et dessine la
 * scène ; rend la scène. Un redessin n'alloue rien : la scène est reprise, les largeurs des textes gardées, et les
 * dégradés (taches, halos des flocons) faits une fois dans un repère unité, que la transformation du remplissage pose sur
 * chaque disque (le chemin, lui, est tracé dans le repère de l'écran).
 */
export function creerLentilles({ toile, densite = () => globalThis.devicePixelRatio || 1 } = {}) {
  const ctx = toile.getContext('2d'), sortie = {};   // la scène, reprise d'une image à l'autre
  // La largeur d'un texte : la somme des avances de ses signes, chaque signe mesuré une fois (measureText rend un objet
  // neuf ; un reste qui baisse fait un texte neuf à chaque cellule de sucre), plus 4 px de chaque côté ; 8 px par signe
  // sans toile pour mesurer (largeurTexte).
  const avances = new Map();
  // (lot U1a, U1-1) la police et la hauteur des étiquettes suivent l'échelle de l'écran ; les avances mesurées sont
  // oubliées quand elle change (seulement alors : un redessin à la même échelle n'alloue rien)
  let echelleToile = 1, police = POLICE, policeGrasse = POLICE.replace(/^600 /, '700 '), hauteurEtiquette = HAUTEUR_ETIQUETTE;
  const echelleA = e => {
    const v = Number.isFinite(e) && e > 0 ? e : 1;
    if (v === echelleToile) return;
    echelleToile = v; police = policeToile(v); policeGrasse = police.replace(/^600 /, '700 '); hauteurEtiquette = Math.round(HAUTEUR_ETIQUETTE * v); avances.clear();
  };
  const avance = code => {
    let a = avances.get(code);
    if (a === undefined) {
      a = 8;
      if (ctx && typeof ctx.measureText === 'function') {
        ctx.font = police;
        const m = ctx.measureText(String.fromCharCode(code));
        if (m && Number.isFinite(m.width)) a = m.width;
      }
      avances.set(code, a);
    }
    return a;
  };
  const mesurer = texte => {
    let l = 0;
    for (let k = 0; k < texte.length; k++) l += avance(texte.charCodeAt(k));
    return (Math.ceil(l) + 8) | 0;   // un entier : un nombre à virgule rendu serait mis en boîte
  };
  const degrades = typeof ctx?.createRadialGradient === 'function';
  const unite = arrets => {
    if (!degrades) return null;
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    if (!g || typeof g.addColorStop !== 'function') return null;
    for (const [k, c] of arrets) g.addColorStop(k, c);
    return g;
  };
  const tachesUnite = [], halosUnite = [];
  const degradeTache = classe => {
    if (tachesUnite[classe] === undefined) tachesUnite[classe] = unite([[0, COULEURS.tache[classe] ?? COULEURS.tache[0]], [1, 'rgba(214, 196, 120, 0)']]);
    return tachesUnite[classe];
  };
  const degradeHalo = cran => {
    if (halosUnite[cran] === undefined) {
      const a = 0.35 + 0.45 * cran / CRANS_ECLAT;
      halosUnite[cran] = unite([[0, `rgba(215, 255, 225, ${a})`], [0.35, `rgba(120, 235, 160, ${0.6 * a})`], [1, 'rgba(120, 235, 160, 0)']]);
    }
    return halosUnite[cran];
  };
  let largeurStyle = -1, hauteurStyle = -1, d = 1;
  const optionsScene = { emergences: null, mesurer, sortie, eviter: AUCUNE_PLACE, eviterBulle: AUCUNE_PLACE, echelle: 1, u1: false, azur: null, coeurPerdu: -1, carnet: null, combats: AUCUNE_PLACE, annonces: [], pression: null, detachees: null };
  // Le disque (o.x, o.y, k·o.r) rempli d'un dégradé unité : le chemin dans le repère de l'écran, le remplissage dans
  // celui du disque. (Les nombres à virgule passent dans des objets : passés seuls à une fonction que le compilateur
  // n'insère pas, ils seraient mis en boîte à chaque appel.)
  function disqueDegrade(o, k, g, couleur) {
    const r = k * o.r;
    ctx.beginPath(); ctx.arc(o.x, o.y, r, 0, 2 * Math.PI);
    if (g && r > 0) { ctx.fillStyle = g; ctx.setTransform(d * r, 0, 0, d * r, d * o.x, d * o.y); ctx.fill(); ctx.setTransform(d, 0, 0, d, 0, 0); }
    else { ctx.fillStyle = couleur; ctx.fill(); }
  }
  function segments(liste, couleur, epaisseur, tirets) {
    if (liste.length === 0) return;
    ctx.strokeStyle = couleur; ctx.lineWidth = epaisseur; ctx.setLineDash(tirets);
    ctx.beginPath();
    for (let k = 0; k < liste.length; k++) { const s = liste[k]; ctx.moveTo(s[0], s[1]); ctx.lineTo(s[2], s[3]); }
    ctx.stroke();
  }
  // une étiquette : le texte t centré en (e.x, e.y), sur un fond de e.l × 18 px
  function texte(t, e) {
    ctx.fillStyle = COULEURS.fond;
    ctx.fillRect(e.x - e.l / 2, e.y - hauteurEtiquette / 2, e.l, hauteurEtiquette);
    ctx.fillStyle = COULEURS.texte;
    ctx.fillText(insecable(t), e.x, e.y);
  }
  const place = { x: 0.5, y: 0.5, l: 0.5 };   // la place d'une étiquette calculée ici
  const placer = (x, y, l) => { place.x = x; place.y = y; place.l = l; return place; };

  // (J2) les couches de couchesJ2, reprises d'une image à l'autre
  const sortieJ2 = {}, optionsJ2 = { solidite: 0, mesurer, sortie: sortieJ2, echelle: 1, eviter: AUCUNE_PLACE }, eviterJ2 = [];
  function dessinerJ2(c) {
    const s = c.solidite;
    if (s) {
      for (let k = 0; k < s.territoires.length; k++) { const o = s.territoires[k]; segments(o.segments, COULEURS.souches[o.org] ?? COULEURS.contour, TRAIT_TERRITOIRE, PLEIN); }
      for (let k = 0; k < s.contours.length; k++) { const o = s.contours[k]; segments(o.segments, COULEURS.solidite, o.plein ? 2.5 : 1.5, o.plein ? PLEIN : TIRETS_FACE); }
      ctx.setLineDash(PLEIN);
      for (let k = 0; k < s.autres.length; k++) {
        const o = s.autres[k];
        ctx.fillStyle = COULEURS.souches[o.org] ?? COULEURS.contour; ctx.beginPath(); ctx.arc(o.x, o.y, 4, 0, 2 * Math.PI); ctx.fill();
      }
      for (let k = 0; k < s.tombe.length; k++) { const o = s.tombe[k]; texte(o.texte, o); }
      if (s.fragilite) texte(s.fragilite, placer(camera0.largeurEcran / 2, HAUTEUR_ETIQUETTE, mesurer(s.fragilite)));
    }
    // (lot U1a, U1-4) les menaces : le même tracé que l'écran du J2 (tracerMenace) ; avant, un carré de tirets de 2 px par
    // cellule et le décompte seul au-dessus
    for (let k = 0; k < c.menaces.length; k++) { tracerMenace(ctx, c.menaces[k], echelleToile); ctx.font = police; }
    for (let k = 0; k < c.epinglesRivales.length; k++) {
      const o = c.epinglesRivales[k];
      ctx.lineWidth = 2; ctx.strokeStyle = COULEURS.souches[o.org] ?? COULEURS.epingle;
      ctx.beginPath(); ctx.arc(o.x, o.y, RAYON_EPINGLE, 0, 2 * Math.PI); ctx.stroke();
      if (o.texte) texte(o.texte, placer(o.x, o.y - RAYON_EPINGLE - HAUTEUR_ETIQUETTE / 2 - 2, mesurer(o.texte)));
    }
    for (let k = 0; k < c.poussees.length; k++) { const o = c.poussees[k]; texte(o.texte, placer(o.x, o.y, mesurer(o.texte))); }
  }
  let camera0 = null, cameraRess = null;
  const eviterRess = [], optionsRess = { mesurer, echelle: 1, fortes: eviterRess, nFortes: 0, bandeau: AUCUNE_PLACE, sansTombe: false, anneau: null, azur: null, evites: [], nTrajet: 0, annonces: [], muets: null, site: -1, organe: false };
  const versEcranRess = (x, y, q) => centreDans(cameraRess, x, y, q);   // (184 g) écrit dans le point que placerRessenti donne

  // (S1-1d) ces trois-là hors de dessiner : V8 a un budget d'intégration par fonction, et dessiner, plus longue d'eux, le dépassait
  // (108 octets par redessin sans rien de neuf à l'écran, contre 44 ; J1-21, tests/ecran-allocations.test.mjs)
  // (décision 155 e) ce que les mots du ressenti ne couvrent pas s'ils ont une autre place : la tête des épingles, posées ou qui partent,
  // et les flocons ; les boîtes centrées de `liste` sont reprises
  function evitesDuRessenti(s, liste) {
    let n = 0;
    const boite = (x, y, l, h) => { const o = liste[n] ?? (liste[n] = { x: 0.5, y: 0.5, l: 0.5, h: 0.5 }); o.x = x; o.y = y; o.l = l; o.h = h; n++; };
    // (décision 172 c, vu aux captures) la flèche du cœur en marche, les premières (nTrajet) : au téléphone, sa pointe couvrait le nombre d'un combat
    if (s.fleche && s.fleche.trait) { const B = boitesDuTrajet(s.fleche); for (let k = 0; k < s.fleche.pas; k++) boite(B[k].x, B[k].y, B[k].l, B[k].h); }
    optionsRess.nTrajet = n;
    for (const p of s.epingles) boite(p.x, p.y - SOMMET_EPINGLE / 2, 2 * RAYON_TETE + 4, SOMMET_EPINGLE + 4);
    for (const p of s.attendus) boite(p.x, p.y - SOMMET_EPINGLE / 2, 2 * RAYON_TETE + 4, SOMMET_EPINGLE + 4);
    for (const j of s.ordres.jalons) if (j.genre !== 'passe' && !(s.ordres.survol && (j.genre === 'pose' || j.genre === 'vise'))) boite(j.x, j.y - SOMMET_JALON * s.ordres.echelle / 2, 2 * RAYON_JALON * s.ordres.echelle + 4, SOMMET_JALON * s.ordres.echelle + 4);
    for (const f of s.flocons) boite(f.x, f.y, 2 * f.r, 2 * f.r);
    tronquer(liste, n);
  }
  // (164 d ; S1-2c2) les mots de l'autre toile, que la page n'écrit qu'avec le ressenti : avant la scène, dont les étiquettes leur cèdent
  function annoncerAvant(vue, camera, montrees) {
    if (montrees) boitesAnnonces(vue, camera, echelleToile, largeurTexte, soucheDe, optionsScene.annonces); else tronquer(optionsScene.annonces, 0);
  }
  function poserLeRessenti(s, vue, ressenti, sansTombe, camera, bandeau) {
    const F = etiquettesScene(s, eviterRess), pas = Math.round(PAS_EVITER * echelleToile);
    optionsRess.echelle = echelleToile; optionsRess.fortes = F; optionsRess.nFortes = F.length - (s.etiquettes ? s.etiquettes.posees.length : 0) - s.tombe.length;
    optionsRess.bandeau = bandeau; optionsRess.sansTombe = sansTombe; optionsRess.anneau = s.objectif; optionsRess.azur = s.azur; optionsRess.question = s.marques.length > 0;
    evitesDuRessenti(s, optionsRess.evites);
    optionsRess.annonces = optionsScene.annonces;   // (164 d) les mots de l'autre toile, calculés avant la scène (dessiner)
    cameraRess = camera;
    s.ressenti = placerRessenti(ressenti, camera, versEcranRess, optionsRess);
    // sous u1, elles rejoignent les fortes de la scène : un chiffre qui s'écarte ensuite d'une puce ne se pose pas dessus
    const R = s.ressenti.etiquettes;
    if (s.u1 === true) { for (let k = 0; k < R.length; k++) s.fortes[s.nFortes++] = R[k]; tronquer(s.fortes, s.nFortes); }
    if (s.etiquettes) cederChiffres(s.etiquettes, R, R.length, AUCUNE_BOITE, pas);
  }
  // (décision 154 d) le contour d'une épingle d'Appel : une goutte, la pointe sur la cible (x, y), la tête au-dessus ; un flocon est
  // un disque posé sur sa cellule, un Appel ne l'est jamais
  // (posée au pixel entier, comme les étiquettes : des nombres à virgule calculés ici seraient mis en boîte à chaque image)
  function goutteEpingle(x, y) {
    ctx.moveTo(x, y); ctx.arc(x, y - TETE_EPINGLE, RAYON_TETE, GOUTTE_DEBUT, GOUTTE_FIN); ctx.closePath();   // closePath trace le second flanc
  }
  // (199 d) la même à tête carrée : Tenir, dont le numéro prend la place du carré
  function carreEpingle(x, y) {
    const g = x - RAYON_TETE, d = x + RAYON_TETE, h = y - SOMMET_EPINGLE, b = y - TETE_EPINGLE;
    ctx.moveTo(x, y); ctx.lineTo(g, b); ctx.lineTo(g, h); ctx.lineTo(d, h); ctx.lineTo(d, b); ctx.closePath();
  }
  // (décision 212 a) elle suit le cœur d'une rivale : un petit cœur dans sa tête, à la place du point d'un ordre qui reste à sa case
  function petitCoeur(x, y) {
    ctx.fillStyle = COULEURS.epingleBord; ctx.beginPath();
    ctx.moveTo(x - 4, y - 1); ctx.arc(x - 2, y - 1, 2, Math.PI, 2 * Math.PI); ctx.arc(x + 2, y - 1, 2, Math.PI, 2 * Math.PI); ctx.lineTo(x, y + 4); ctx.closePath(); ctx.fill();
  }
  function tracerAttendus(attendus) {
    for (let k = 0; k < attendus.length; k++) {
      // (décision 154 d) l'Appel qui part a déjà la forme de son épingle ; « d'abord » entoure la tête, lever la barre
      const a = attendus[k], leve = a.genre === 'lever', r = leve ? RAYON_TETE + 2 : RAYON_TETE + 5, x = Math.round(a.x) | 0, bas = Math.round(a.y) | 0, y = bas - TETE_EPINGLE;
      for (let q = 0; q < 2; q++) {
        ctx.strokeStyle = q === 0 ? COULEURS.fond : a.genre === 'dabord' ? COULEUR_OBJECTIF : COULEURS.epingle; ctx.lineWidth = q === 0 ? 5 : 2.5;
        ctx.setLineDash(q === 1 && a.genre === 'appel' ? TIRETS_ATTENTE : PLEIN);
        ctx.beginPath();
        if (leve) { ctx.moveTo(x - r, y - r); ctx.lineTo(x + r, y + r); } else if (a.genre === 'appel') goutteEpingle(x, bas); else ctx.arc(x, y, r, 0, 2 * Math.PI);
        ctx.stroke();
      }
    }
    ctx.setLineDash(PLEIN);
  }
  // `haut` : de combien l'étiquette se tient au-dessus du doigt ; plus haut quand un jalon s'y trace (161 d : la goutte « 2 » du second bras)
  const MOT_RUBAN = { x: 0.5, y: 0.5, l: 0.5, h: 0.5 };
  function tracerRuban(r, largeur, hauteur, haut, eviter, filet) {
    // (S1-1d, § 3.3 point 5) un trait de coupe : fin, sur un liseré noir, de la couleur des ruptures ; avant, le ruban « Appel » ; (224 a) il s'arrête où la Lame s'arrête
    if (r.texte === TEXTE_COUPE) tracerTraitLame(ctx, r);
    else {
      ctx.strokeStyle = r.valide ? COULEURS.ruban : COULEURS.rubanNon; ctx.lineWidth = 6; ctx.setLineDash(r.valide ? PLEIN : TIRETS_RUBAN);
      ctx.beginPath();
      if (r.n > 0) { ctx.moveTo(r.xs[0], r.ys[0]); for (let k = 1; k < r.n; k++) ctx.lineTo(r.xs[k], r.ys[k]); } else { ctx.moveTo(r.x0, r.y0); ctx.lineTo(r.x1, r.y1); }
      ctx.stroke();
      ctx.setLineDash(PLEIN);
    }
    // l'étiquette reste dans l'écran, même quand le doigt va au bord (banc : « Appel » coupé à gauche)
    MOT_RUBAN.l = mesurer(r.texte); MOT_RUBAN.h = hauteurEtiquette;
    // (227) hors du filet de son repas aussi, s'il reste une place
    if (filet.length > 0) { poserRuban(MOT_RUBAN, r, haut, largeur, hauteur, filet); if (!sousPanneau(MOT_RUBAN, filet)) eviter = filet; }
    texte(r.texte, poserRuban(MOT_RUBAN, r, haut, largeur, hauteur, eviter));   // (décision 211) hors des panneaux et de la ligne écrite sur la carte
  }

  // (décision 236 c) « Coupe ici », contre le trait que l'écran propose (propositions.js, trait ; ecran-j2.js le dessine) ; hors du filet s'il reste une place ; faux, sans place
  const TRAIT_PX = { x0: 0.5, y0: 0.5, x1: 0.5, y1: 0.5 }, coin = { x: 0.5, y: 0.5 }; let rangMot = -1, rangLoin = -1;
  const vers = (v, c, l) => Math.min(Math.max(v, c - l / 2), c + l / 2);
  // du bout du trait le plus proche au bord du mot
  function filDuMot() {
    const B = MOT_RUBAN, T = TRAIT_PX;
    const ax = vers(T.x0, B.x, B.l), ay = vers(T.y0, B.y, B.h), bx = vers(T.x1, B.x, B.l), by = vers(T.y1, B.y, B.h), un = Math.hypot(ax - T.x0, ay - T.y0) <= Math.hypot(bx - T.x1, by - T.y1);
    ctx.setLineDash(PLEIN);
    for (let k = 0; k < 2; k++) { ctx.strokeStyle = k === 0 ? COULEURS_LAME.noir : COULEURS_LAME.trait; ctx.lineWidth = k === 0 ? 4 : 1.5; ctx.beginPath(); ctx.moveTo(un ? ax : bx, un ? ay : by); ctx.lineTo(un ? T.x0 : T.x1, un ? T.y0 : T.y1); ctx.stroke(); }
  }
  function motDuTrait(c, camera, largeur, hauteur, eviter, filet, suite) {
    versEcranDans(camera, c.x0 + 0.5, c.y0 + 0.5, coin); TRAIT_PX.x0 = coin.x; TRAIT_PX.y0 = coin.y; versEcranDans(camera, c.x1 + 0.5, c.y1 + 0.5, coin); TRAIT_PX.x1 = coin.x; TRAIT_PX.y1 = coin.y;
    MOT_RUBAN.h = hauteurEtiquette; const garde = rangMot, gardeLoin = rangLoin; rangMot = rangLoin = -1;
    // contre lui d'abord ; au milieu d'un combat, plus une place : plus loin, un fil l'y tient
    for (let k = 0; k < 4; k++) {
      if (k % 2 === 0 && !suite) continue;
      const mot = k % 2 === 0 ? TEXTE_ICI_SUITE : TEXTE_ICI, avant = k < 2 ? garde : gardeLoin; MOT_RUBAN.l = mesurer(mot);
      let rang = filet.length > 0 ? poserMotTrait(MOT_RUBAN, TRAIT_PX, largeur, hauteur, filet, avant, k > 1) : -1; if (rang < 0) rang = poserMotTrait(MOT_RUBAN, TRAIT_PX, largeur, hauteur, eviter, avant, k > 1);
      if (rang < 0) continue;
      if (k > 1) { rangLoin = rang; filDuMot(); } else rangMot = rang;
      texte(mot, MOT_RUBAN); return true;
    }
    return false;
  }

  // (lot U1d, U1-12) `avantTrace(s)` : appelée entre la scène et son tracé ; elle rend les puces des premières apparitions
  // (modeleHud, m.emergences), auxquelles les chiffres de la lentille cèdent (cederAuxPuces)
  function dessiner(vue, etat, camera, { largeur = camera.largeurEcran, hauteur = camera.hauteurEcran, emergences = [], j2 = null, eviter = AUCUNE_PLACE, echelle = 1, u1 = false, azur = null, coeurPerdu = -1, avantTrace = null, ressenti = null, eviterRessenti = eviter, eviterRuban = eviterRessenti, eviterFilet = AUCUNE_PLACE, trait = null, carnet = null, sansTombe = false, muets = null, organe = false } = {}) {
    d = densite() || 1;
    echelleA(echelle);
    const l = Math.max(1, Math.round(largeur * d)), h = Math.max(1, Math.round(hauteur * d));
    if (toile.width !== l) toile.width = l;
    if (toile.height !== h) toile.height = h;
    if (toile.style && largeurStyle !== largeur) { toile.style.width = `${largeur}px`; largeurStyle = largeur; }
    if (toile.style && hauteurStyle !== hauteur) { toile.style.height = `${hauteur}px`; hauteurStyle = hauteur; }
    optionsScene.emergences = emergences; optionsScene.eviter = eviter; optionsScene.eviterBulle = eviterRessenti; optionsScene.echelle = echelleToile; optionsScene.u1 = u1 === true; optionsScene.azur = azur; optionsScene.coeurPerdu = coeurPerdu; optionsScene.carnet = carnet; optionsScene.muets = muets; optionsScene.combats = ressenti !== null ? ressenti.tombes : AUCUNE_PLACE; optionsScene.pression = ressenti !== null && ressenti.pression !== undefined ? ressenti.pression : null; optionsScene.detachees = ressenti !== null && ressenti.parts !== undefined ? ressenti : null;
    annoncerAvant(vue, camera, ressenti !== null);
    const s = scene(vue, etat, camera, optionsScene);
    // (J2) la Solidité, les menaces, les épingles des rivales, les Poussées : calculées avant les puces ;
    // (lot V1, joueur neuf, m3) les étiquettes « tombe » se cachent sous les étiquettes de la scène, et la scène les porte
    // (s.tombe) pour que les puces des premières apparitions les évitent (etiquettesScene)
    s.tombe = AUCUNE_PLACE; s.ressenti = null; s.motRuban = null;
    let couches = null;
    if (j2) {
      optionsJ2.solidite = j2.solidite | 0; optionsJ2.echelle = echelleToile; optionsJ2.eviter = etiquettesScene(s, eviterJ2); camera0 = camera;
      couches = couchesJ2(vue, etat, camera, optionsJ2);
      if (couches.solidite) s.tombe = couches.solidite.tombe;
    }
    // (S1-1d, § 3.3) le ressenti (ressenti.js) : posé après la scène, devant ses étiquettes fortes, celles de la Solidité et
    // le bandeau ; les chiffres de la lentille lui cèdent, et les puces l'évitent (etiquettesScene)
    optionsRess.muets = muets;   // (T2b-4, 206) ce que les signes disent, la toile ne l'écrit plus
    const ouverte = etat ? etat.feuille : null; optionsRess.site = ouverte && ouverte.genre === 'site' ? ouverte.numero | 0 : -1; optionsRess.organe = organe === true;   // (230 e) la maturité, sur le site touché, ou sous un conseil
    if (ressenti !== null) poserLeRessenti(s, vue, ressenti, sansTombe, camera, eviterRessenti);
    const noms = typeof avantTrace === 'function' ? avantTrace(s) : null; if (noms !== null) cederAuxPuces(s, noms);
    if (!ctx) return s;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, l, h);
    ctx.setTransform(d, 0, 0, d, 0, 0);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.font = police; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    // les taches floues : un disque fondu, plus dense pour une classe plus riche
    for (let k = 0; k < s.taches.length; k++) {
      const t = s.taches[k];
      disqueDegrade(t, 1, degradeTache(t.classe), COULEURS.tache[t.classe] ?? COULEURS.tache[0]);
    }
    // les flocons révélés : un halo vert et un cœur lumineux (plus vif quand il reste plus), puis un cercle net ; un
    // flocon vide n'a que son cercle, en pointillé
    for (let k = 0; k < s.flocons.length; k++) {
      const f = s.flocons[k];
      if (!f.vide) {
        const cran = Math.round((eclatDe(f.part) - 0.35) / 0.45 * CRANS_ECLAT);
        disqueDegrade(f, 1.8, degradeHalo(cran), HALO_SEUL[cran]);
        ctx.fillStyle = 'rgba(235, 255, 240, 0.95)';
        ctx.beginPath(); ctx.arc(f.x, f.y, Math.max(2.5, 0.18 * f.r), 0, 2 * Math.PI); ctx.fill();
      }
      ctx.setLineDash(f.vide ? TIRETS_VIDE : PLEIN);
      ctx.strokeStyle = f.vide ? COULEURS.floconVide : COULEURS.flocon; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 2 * Math.PI); ctx.stroke();
      if (f.mot !== null) {
        const x = Math.round(f.x) | 0, y = Math.round(f.y) | 0;
        ctx.setLineDash(PLEIN); ctx.strokeStyle = COULEURS.fond; ctx.lineWidth = 4; ctx.strokeText(f.mot, x, y);
        ctx.fillStyle = COULEURS.flocon; ctx.fillText(insecable(f.mot), x, y);
      }
    }
    ctx.setLineDash(PLEIN);
    // le Lobe gras, les contours des structures
    segments(s.lobes, COULEURS.lobe, 1.5, TIRETS_LOBE);
    for (let k = 0; k < s.contours.length; k++) { const c = s.contours[k]; segments(c.segments, c.choisi ? COULEURS.choisi : COULEURS.contour, c.choisi ? 2.5 : 2, PLEIN); }
    if (noms) tracerFils(ctx, noms);   // (T2b-29, 274 d)
    // (sprint S1, lot S1-1b) le disque de Z d'une épingle Tenir du corps : un voile et un trait plein
    for (let k = 0; k < s.zones.length; k++) {
      const z = s.zones[k];
      ctx.setLineDash(PLEIN); ctx.lineWidth = 2; ctx.strokeStyle = COULEURS.zoneBord; ctx.fillStyle = COULEURS.zone;
      ctx.beginPath(); ctx.arc(z.x, z.y, z.r, 0, 2 * Math.PI); ctx.fill(); ctx.stroke();
    }
    // (S1-1d) le trait de service, l'onde, la croix d'une rupture, les glyphes des sites, et leurs étiquettes, sous les épingles
    tracerOrdres(ctx, s.ordres, echelleToile);   // (161 i) sous les étiquettes
    // le cœur : un disque centré sur sa cellule ; (S1-2c3) après les tracés d'un ordre, qui le cachaient (avant : sous eux et sous le disque de Z)
    for (let k = 0; k < s.coeurs.length; k++) {
      const c = s.coeurs[k];
      ctx.setLineDash(PLEIN);
      ctx.fillStyle = COULEURS.coeur; ctx.strokeStyle = COULEURS.coeurBord; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(c.x, c.y, c.r, 0, 2 * Math.PI); ctx.fill(); ctx.stroke();
      if (c.second) { ctx.fillStyle = COULEURS.coeurBord; ctx.beginPath(); ctx.arc(c.x, c.y, 0.55 * c.r, 0, 2 * Math.PI); ctx.fill(); }   // (T2b-4, 206 b) un second cœur est creux
    }
    for (let q = 0; q < 2; q++) for (let k = 0; k < s.fils.length; k++) { const f = s.fils[k]; if (!f.trace) continue; ctx.setLineDash(PLEIN); ctx.strokeStyle = q === 0 ? COULEURS.fond : COULEURS.epingle; ctx.lineWidth = q === 0 ? 4 : 1.5; ctx.beginPath(); ctx.moveTo(f.x0, f.y0); ctx.lineTo(f.x1, f.y1); ctx.stroke(); }   // (260 a, 4)
    tracerJalons(ctx, s.ordres, echelleToile, police, policeGrasse);
    if (s.azur) anneauAzur(s.azur);
    if (s.ressenti) { tracerRessenti(ctx, s.ressenti, echelleToile); ctx.setLineDash(PLEIN); }
    // les épingles, en goutte (décision 154 d ; avant, un cercle sur la cible, comme un flocon) : la tête pleine (Appel sur un
    // gisement), trouée (étendue), à carré (Tenir) ; en tirets et vide, la cible en attente d'un jeton
    for (let k = 0; k < s.epingles.length; k++) {
      const p = s.epingles[k], x = Math.round(p.x) | 0, y = Math.round(p.y) | 0;
      ctx.setLineDash(p.attente ? TIRETS_ATTENTE : PLEIN);
      ctx.lineWidth = p.attente ? 2 : 2.5; ctx.strokeStyle = p.attente ? COULEURS.epingle : COULEURS.epingleBord;
      ctx.beginPath(); if (p.chiffre !== '' && p.type === 'tenir') carreEpingle(x, y); else goutteEpingle(x, y); ctx.stroke();   // (199 d) numérotée, Tenir garde sa forme : la tête est carrée
      if (!p.attente) { ctx.fillStyle = COULEURS.epingle; ctx.fill(); }
      if (p.chiffre !== '') { ctx.fillStyle = COULEURS.epingleBord; ctx.font = POLICE_NUMERO; ctx.fillText(insecable(p.chiffre), x, y - TETE_EPINGLE); ctx.font = police; continue; }
      // (S1-1b) Tenir : un carré plein au centre, une forme de plus que la couleur (§ 3.5)
      if (!p.attente && p.type === 'tenir') { ctx.fillStyle = COULEURS.epingleBord; ctx.fillRect(x - 3, y - TETE_EPINGLE - 3, 6, 6); }
      else if (p.suit) petitCoeur(x, y - TETE_EPINGLE);
      else if (!p.attente && p.type !== 'gisement') { ctx.fillStyle = COULEURS.epingleBord; ctx.beginPath(); ctx.arc(x, y - TETE_EPINGLE, 3, 0, 2 * Math.PI); ctx.fill(); }
    }
    ctx.setLineDash(PLEIN);
    // (S1-1d, S1-01) l'ordre qui attend le tic : l'Appel, un anneau en tirets à sa cible ; « d'abord », un anneau doré autour de
    // l'épingle ; lever, l'épingle barrée ; chacun sur un liseré noir
    if (s.attendus.length > 0) tracerAttendus(s.attendus);
    // la flèche du cœur affamé, toujours
    if (s.fleche && !s.fleche.trait) { if (s.fleche.texte !== '') texte(s.fleche.texte, placer(s.fleche.x, s.fleche.y, s.fleche.l)); }
    else if (s.fleche) {
      // (décision 172 c) le long du chemin, sur un liseré sombre qui le détache de ton corps ; la pointe suit les deux derniers pas
      const f = s.fleche, X = f.px, Y = f.py, n = f.pas, m = f.plein, o = n > 1 ? n - 2 : 0, a = Math.atan2(f.y1 - Y[o], f.x1 - X[o]), pointe = 11;
      if (f.repu) ctx.globalAlpha = 0.5;   // (lot U1b, U1-7) le cœur repu : la flèche à 50 % ; son mot en plein (décision 184 h)
      ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      for (let c = 0; c < 2; c++) {
        ctx.strokeStyle = c === 0 ? COULEURS.flecheLisere : COULEURS.fleche; ctx.lineWidth = c === 0 ? 6 : 3;
        if (m > 0) { ctx.beginPath(); ctx.moveTo(f.x0, f.y0); for (let k = 1; k <= m; k++) ctx.lineTo(X[k], Y[k]); ctx.stroke(); }
        if (n > m) { ctx.setLineDash(TIRETS_LOIN); ctx.beginPath(); ctx.moveTo(X[m], Y[m]); for (let k = m + 1; k <= n; k++) ctx.lineTo(X[k], Y[k]); ctx.stroke(); ctx.setLineDash(PLEIN); }   // (230 a)
        ctx.beginPath(); ctx.moveTo(f.x1, f.y1);
        ctx.lineTo(Math.round(f.x1 - pointe * Math.cos(a - 0.45)) | 0, Math.round(f.y1 - pointe * Math.sin(a - 0.45)) | 0);
        ctx.lineTo(Math.round(f.x1 - pointe * Math.cos(a + 0.45)) | 0, Math.round(f.y1 - pointe * Math.sin(a + 0.45)) | 0);
        ctx.closePath();
        if (c === 0) ctx.stroke(); else { ctx.fillStyle = COULEURS.fleche; ctx.fill(); }
      }
      ctx.lineJoin = 'miter'; ctx.lineCap = 'butt';
      if (f.repu) ctx.globalAlpha = 1;
      if (f.texte !== '') texte(f.texte, placer(f.x, f.y, f.l));   // (lot U1d, U1-12) cachée par une plus forte
    }
    // le ruban « Appel »
    if (s.ruban) { tracerRuban(s.ruban, largeur, hauteur, s.ordres !== null && s.ordres.jalons.length > 1 ? SOMMET_JALON * s.ordres.echelle + HAUTEUR_ETIQUETTE / 2 + 5 : 28, eviterRuban, eviterFilet); s.motRuban = MOT_RUBAN; }   // (227) sa place : la toile de l'écran, au-dessus, la lui laisse
    else if (trait === null) rangMot = rangLoin = -1; else if (motDuTrait(trait, camera, largeur, hauteur, eviterRuban, eviterFilet, etat.lame === true)) s.motRuban = MOT_RUBAN;
    // le rang de chaque épingle dans « Remplacer quelle épingle ? »
    // (posé par sa marque, aux pixels entiers, comme les nombres de Flux : la place de travail, faite de nombres à virgule,
    // mettrait chacun en boîte à l'appel de la toile)
    for (let k = 0; k < s.marques.length; k++) { const m = s.marques[k]; texte(m.texte, m); }
    // la lentille Flux
    if (s.etiquettes) for (let k = 0; k < s.etiquettes.posees.length; k++) { const e = s.etiquettes.posees[k]; texte(e.texte, e); }
    // (J2) la Solidité, les menaces, les épingles des rivales, les Poussées
    if (couches !== null) dessinerJ2(couches);
    if (s.objectif) anneauObjectif(s.objectif);
    if (s.azur) etiquetteAzur(s.azur);
    tracerVisee(ctx, s.ordres, echelleToile);
    return s;
  }
  // (lot U1a, U1-3 ; audit D1) l'anneau or de 3 px de l'objectif, cerné d'un liseré noir de 2 px dedans et dehors, et son
  // étiquette sous lui (fond or, texte sombre, gras)
  function anneauObjectif(a) {
    ctx.setLineDash(PLEIN);
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.7)'; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.arc(a.x, a.y, a.r, 0, 2 * Math.PI); ctx.stroke();
    ctx.strokeStyle = COULEUR_OBJECTIF; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(a.x, a.y, a.r, 0, 2 * Math.PI); ctx.stroke();
    // (lot U1d, U1-12) l'étiquette à la place que la scène lui donne (déplacée ou cachée par une plus forte)
    const E = a.etiquette;
    if (E.cachee) return;
    ctx.fillStyle = COULEUR_OBJECTIF; ctx.fillRect(E.x - E.l / 2, E.y - E.h / 2, E.l, E.h);
    ctx.fillStyle = '#1b1203'; ctx.font = policeGrasse; ctx.fillText(insecable(a.texte), E.x, E.y); ctx.font = police;
  }

  // (lot U1c, U1-10 ; audit C1, § 3.4) l'anneau bleu de 3 px d'Azur sur un liseré noir ; (S1-2c2, vu aux captures) tracé sous les mots de la carte,
  // avec le trait qui le relie à son étiquette quand elle est loin (décision 155 e) : ils barraient « la première tombe »
  function anneauAzur(a) {
    if (a.repere) cercleAzur(a);   // (238 a, 241 c) son losange, en vue ou vu plus tôt, est un signe, au-dessus de la carte ; sur son corps, rien
    const E = a.etiquette;
    if (E.cachee || !(a.place > COTES_AZUR)) return;
    const c = Math.atan2(E.y - a.y, E.x - a.x), x = a.x + (a.r + 3) * Math.cos(c), y = a.y + (a.r + 3) * Math.sin(c);
    for (let q = 0; q < 2; q++) { ctx.strokeStyle = q === 0 ? 'rgba(0, 0, 0, 0.7)' : COULEUR_AZUR; ctx.lineWidth = q === 0 ? 4 : 1.5; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(E.x, E.y); ctx.stroke(); }
  }
  function cercleAzur(a) {
    // (lot U1e, 138 b) le repère d'Azur non révélée, et lui seul (232 d) : l'anneau en pointillé ; au bord de l'écran, une pointe vers elle
    ctx.setLineDash(POINTILLE_REPERE);
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.7)'; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.arc(a.x, a.y, a.r, 0, 2 * Math.PI); ctx.stroke();
    ctx.strokeStyle = COULEUR_AZUR; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(a.x, a.y, a.r, 0, 2 * Math.PI); ctx.stroke();
    ctx.setLineDash(PLEIN);
    if (a.bord) {
      const c = Math.cos(a.angle), s = Math.sin(a.angle), r = a.r, x0 = a.x + c * (r + 3), y0 = a.y + s * (r + 3);
      ctx.fillStyle = COULEUR_AZUR; ctx.beginPath();
      ctx.moveTo(x0 + c * 12, y0 + s * 12); ctx.lineTo(x0 - s * 7, y0 + c * 7); ctx.lineTo(x0 + s * 7, y0 - c * 7); ctx.closePath(); ctx.fill();
    }
  }
  // son étiquette (plaque bleue, texte sombre, gras), après les autres mots
  function etiquetteAzur(a) {
    const E = a.etiquette;
    if (E.cachee) return;   // (lot U1d, U1-12) cachée par une plus forte
    ctx.fillStyle = COULEUR_AZUR; ctx.fillRect(E.x - E.l / 2, E.y - E.h / 2 - 2, E.l, E.h + 4);
    ctx.fillStyle = TEXTE_AZUR; ctx.font = policeGrasse; ctx.fillText(insecable(a.texte), E.x, E.y); ctx.font = police;
  }

  return { dessiner };
}
