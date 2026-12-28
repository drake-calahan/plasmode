// PLASMODE v2 — les signes de la carte (lot T2b-4, décisions 204 et 206 du cahier du J3, § 0.86 et 0.88) : « la carte se lit d'un coup d'œil ». Ce que la carte
// écrivait se dessine : un état est une marque, et ses mots viennent là où est le joueur (la souris au repos, le doigt posé, la feuille). Ici, la place des marques et leur
// tracé, sur la toile de l'écran du J2, après tout le reste ; le front et la flèche de chaque combat sont lus dans front.js, les phrases dans textes/signes.js.
//   Un signe tient en place (206 f) : il garde son écart à ce qu'il nomme, et n'en change qu'après une seconde entière de meilleure place.
//   Dans un aperçu, l'étiquette du prix passe devant eux (T2b-14) : ils se posent ailleurs dès la première image, ou se taisent tant qu'il dure.
//   Trois signes au plus à moins de six cases d'un contact (206 b), dans l'ordre de leur force : celui qui n'a pas de place attend, et son mot reste sous la souris.
//   Un nombre porte son mot (208 b, 1), et ne s'écrit que dans les dix dernières secondes : « s'éteint : 8 s » ; celui d'un combat dès son annonce : « Tu perds ici : 5 s » (225). Trois textes au plus, un seul près d'un contact (204-1).
//   Ce qui dure moins d'un pouls ne se dit pas ; au-delà, un mot, jamais une image seule : sans place pour le mot, pas de signe (241). Le cœur d'Azur, lui, se montre toujours : c'est un endroit.
//   Rien ne couvre le contact, ni la tête d'une épingle, ni un flocon, ni un cœur (204 c), ni la croix d'un corps coupé, qui dit « Bras coupé » (228 a, 238 d) et que le joueur touche (237 b). Le nom d'une structure passe après
//   tous (228 c, noms-carte.js) : aucun signe ne bouge pour lui.
//   L'état d'un bras est un mot, à la tête de son épingle, passé un pouls : un seul par épingle, le premier vrai (241 a : etat-bras.js, textes/mots-bras.js) ; sans place pour lui, pas de signe.
// Une marque ronde parle de toi, une marque en losange parle d'Azur, et son ordre est ton épingle, en bleu (232 d). Rien n'est lu que la trame, la scène et le ressenti ; un redessin n'alloue rien.
import { versEcranDans, versMonde } from './camera.js';
import { creerFront, PRES_COMBAT, PRES_FRONT, SENS_X, SENS_Y } from './front.js';
import { duCoteGagnant, couvertes, parOu, ECARTS_X, ECARTS_Y, TOUCHE, TOUCHER, TENIR, PRENDRE, GARDER } from './cote-gagnant.js';
import { COULEURS_SIGNES, tracerPastille, tracerFleche, tracerEpingle, tracerCoins, demiPastille, FLECHES } from './dessins-signes.js';
import { demiCoeur } from './reperes.js';
import { epinglesRivales, jetonsVus, poussees, marcheDuCoeur, departDuCoeur, ordreDuCoeur, coeurAttendCorps, coeurCoupe, coeurAzur, coeurCache, estReste, resteUse, suitCoeur, soucheMontree } from './vue-ecran.js';
import { pourquoiIci } from './feuille-azur.js';
import { largeurTexte, humeurSouche } from './lentilles.js';
import { vientMangerLa } from './annonces.js';
import { parade, seTranche } from './parer.js';
import { TETE_EPINGLE, RAYON_TETE, SOMMET_EPINGLE, TETE_JALON, RAYON_JALON, SOMMET_JALON } from './selection.js';
import { insecable } from './textes/typographie.js';
import { motVenue, phraseVenue } from './textes/venues.js';
import { motPlaie, motPlaieCourt, phrasePlaie, phraseCombat, frontCalme, motCombat, motCombatCourt, motCoupe, motCoupeCourt, motExtinction, motMorsure, motDepart, MOT_BRAS_COUPE, MOT_SUCRE, MOT_SECOND, motMonSecond, motSecond, motSecondCourt, MOT_CONTACT, motMange, phraseMange, motMerci, motAge, phraseEpingle, phraseAzur, phraseBras, phrasePart, phraseOdeur, secondesDe, phraseCoeur, PHRASE_SECOND, BULLE_SECOND, PHRASE_REPAS } from './textes/signes.js';
import { phraseReste, phrasePression, suitSonCoeur, texteRefus, SECOND_FEUILLE, MESSAGES_GESTE } from './textes/ressenti.js';
import { DERNIERES, tracerParts } from './ressenti.js';
import { conseilDe } from './conseil.js';
import { SIGNES_DITS, SIGNE_REPAS } from './premieres.js';
import { masqueMurs, MUR_INTERIEUR } from '../peau/murs.js';
import { filetDit } from './filet-coeur.js';
import { aFaim, rnd } from './textes/eveil.js';
import { soucheDe } from './visee.js';
import { creerNoms, DEMI_CROIX } from './noms-carte.js';
import { creerChair } from './chair-vue.js';
import { creerPlaies, finPlaie } from './plaies.js';
import { placerGoutte } from './ecarts.js';
import { ecarterGouttes } from './ecarter-gouttes.js';
import { ETATS_BRAS, COMBAT_PARLE, MOT_LU, RETOUR } from './etat-bras.js';
import { NUMEROS } from './numeros.js';
import { motDuBras as motEtat, ligneDuBras } from './textes/mots-bras.js';
import { JOUEUR, SOUCHE_AZUR, VIDE, PROPRIO_MUR, COMMANDES, RAISONS, EP_NUMERO, EP_X, EP_Y, EP_LARGEUR, EP_LIGNES, TA_NUMERO, TA_CX, TA_CY, TA_RAYON, TA_CLASSE, TA_LARGEUR, TA_LIGNES, SO_LIGNES, IA_LIGNES, GENRES_INTENTION as G, TYPE_MORSURE, PP_N, PP_FAITES, CO_LIGNES, CO_LARGEUR, CO_X, CO_Y, CO_REPU, CO_TRESOR, REPU_PROVISOIRE, BI_SURPLUS, TC_ORG, TC_X0, TC_Y0, TC_X1, TC_Y1, TC_LARGEUR, TC_LIGNES, GI_LIGNES, GI_LARGEUR, GI_NUMERO, GI_X, GI_Y, RF_LIGNES, RF_LARGEUR, RF_NUMERO } from './lecteur-trame.js';

export { COULEURS_SIGNES };

/** (Décision 206 b, 3) Au plus trois signes à moins de six cases d'un contact, la flèche du combat à part ; (206 f) tics de meilleure place avant qu'un signe bouge. */
export const SIGNES_MAX = 3, PRES_SIGNE = 6, PATIENCE = 10;
/** (204-1) Trois textes au plus sur la carte, ceux de l'écran compris, et un seul près d'un contact ; (208 b, 1) un compte s'écrit dans ses DERNIERES tics (ressenti.js). */
export const TEXTES_MAX = 3, TEXTES_PRES = 1;
/** Un signe se tient à 1,4 case au moins d'une cellule du contact. */
export const ECART_CONTACT = PRENDRE.contact;
const TAU = 2 * Math.PI, PLEIN = [], ARRETEE = texteRefus(COMMANDES.couper, RAISONS.coeur);
/** (216 a) Les secondes que met une flèche à tourner. */
const PIVOT = 0.25;
/** Une coupe et un sort sont annoncés 60 tics d'avance : leur anneau est plein à ce moment-là. */
const ANNONCE = 60;
/** (247) Un état durable se dit une première fois tant de tics ; puis après le compte d'un combat. */
const DURABLE = 100;
/** (241 b) Un manque de sucre se dit au second pouls : la moitié ne dure qu'un pouls, et personne ne les lit. */
const POULS = 60;
/** (241 d) Un mur parle à tant de cases du sol : plus loin, c'est le noir autour du lieu. (238 c) Ses épingles à côté des tiennes : d'une largeur de tête, puis de deux. */
const BORD_DU_MUR = 2, PAS_EPINGLE = 2 * RAYON_TETE + 4;
/** (241 a) Ce que la carte écrit d'un bras à son épingle, du plus fort au plus faible : il s'éteint, puis les états d'etat-bras.js. Coupé de ton cœur, il se lit avant tous à sa croix (228 a) : rien à l'épingle. Forme d'avant : une pastille par cause (206 b, 1). */
const ETATS = Object.freeze(['finit', ...ETATS_BRAS]);
const C = COULEURS_SIGNES;
/** (206 b, 5) Le signe d'une marque, dans l'ordre de SIGNES_DITS : son dessin, sinon à qui est la flèche ou la gueule. */
const rangDe = cle => SIGNES_DITS.indexOf(cle), AVANCE = rangDe('avance'), RECULE = rangDe('recule'), MORD = rangDe('mord'), FINIT = rangDe('finit'), COUPE = rangDe('coupe');
const NAIT = rangDe('nait'), SECOND = rangDe('second'), SECOND_AZUR = rangDe('secondAzur'), PRESSE = rangDe('presse'), ATTEND = rangDe('attend'), ORDRE = rangDe('ordreAzur'), ODEUR = rangDe('odeur'), MUR = rangDe('mur'), GRISE = rangDe('grise'), PLAIE = rangDe('plaie'), PERDU = rangDe('coeurPerdu'), CHAIR_VUE = 6, PAN = 6;
const RANGS = Object.freeze({ ciseaux: rangDe('ciseaux'), coeur: rangDe('coeurAzur') }), RANGS_BRAS = Object.freeze({ finit: -1, usure: rangDe('bloque'), bloque: rangDe('bloque'), dabord: rangDe('passe'), sucre: rangDe('attend') });
/** (219 d, 232 d) L'épingle d'une rivale : sa hauteur, et la largeur de sa tête, en px, celles de la tienne à toute échelle (forme d'avant : 22 et 13, à l'échelle de l'écran). */
const HAUT_ORDRE = SOMMET_EPINGLE, LARGE_ORDRE = 2 * RAYON_TETE;
/** Un second cœur, en clé : une part porte 2000 et son numéro, le tien 2900 et son rang, le sien cette clé et sa cellule ; ses ordres, une autre ; le mot d'un combat, une autre encore ; celui d'un bras coupé, son épingle, ou la cellule de sa croix. */
const CLE_SECOND = 5e7, CLE_ORDRE = 2e7, CLE_MOT = 3e7, CLE_COUPE = 4e7, CLE_CROIX = 4.5e7, CLE_MIEN = 2900, CLE_FAIM = 3000, CLE_PERDU = 4000, CLE_LUI = 4001, CLE_MANGE = 4100, CLE_VENUE = 4200, CLE_PLAIE = 6e7;
const AUCUN_BOUT = Object.freeze([]);
/** (228 a) « Bras coupé » passe à une autre part quand elle est plus grosse d'un dixième. */
const AVANCE_BRAS = 1.1;

/** (260 a, 4) Le signe de son cœur, de son milieu à une de ses pointes, en px : pressé, une part dorée par seconde l'entoure. */
export const demiDuCoeur = (e, presse = false) => demiPastille(8.5 * e, true, -1, e) + (presse ? 7 * e : 0);
const sePresse = (vue, pression) => coeurAzur(vue) >= 0 && pression.compte > 0 && pression.pas > 0;
/** (260 a, 4) Avant de placer quoi que ce soit d'une image : les gouttes que ce signe écarte (`perdu` : la cellule où son cœur a été vu en dernier, − 1), et, dans `boite` (un coin, une taille), la place qu'aucun mot ne prend ; faux, il n'y est pas. */
export function ecarterDuCoeur(camera, vue, etat, modele, perdu, echelle, boite) {
  const i = coeurAzur(vue), la = i >= 0 ? i : perdu, e = echelle > 1 ? echelle : 1, r = demiDuCoeur(e, sePresse(vue, modele.pression)); ecarterGouttes(camera, vue, etat, la, r, e); if (la < 0) return false;
  versEcranDans(camera, 2 * (la % vue.W) + 1, 2 * ((la - la % vue.W) / vue.W) + 1, boite, 0.5); boite.x -= r; boite.y -= r; boite.l = boite.h = 2 * r; return true;
}

// des classes, et non des objets écrits : leurs nombres restent des nombres (ressenti.js, 184 g)
class Rectangles {
  constructor() { this.t = new Float64Array(4 * 128); this.n = 0; }
  ajouter(x, y, l, h) { const b = 4 * this.n++; if (b >= this.t.length) { const t = new Float64Array(2 * this.t.length); t.set(this.t); this.t = t; } this.t[b] = x; this.t[b + 1] = y; this.t[b + 2] = l; this.t[b + 3] = h; }
}
/**
 * Une marque posée : sa clé, ce qu'elle nomme (cellule wx, wy ; à l'écran ax, ay), son écart (dx, dy) et sa boîte (l × h, px) centrée en (x, y). La boîte tient la pastille
 * (`large` de son centre à son bord, `demi` en hauteur) du côté de ce qu'elle nomme, puis son texte. `oy` : ce qu'elle nomme est à tant de px au-dessus de sa cellule (la tête
 * d'une épingle) ; `vide` : le trait qui y mène s'arrête à tant de px ; `pres` : sous cette distance, il n'y en a pas.
 */
class Marque {
  constructor() {
    this.cle = -1; this.genre = ''; this.nom = ''; this.wx = 0.5; this.wy = 0.5; this.ax = 0.5; this.ay = 0.5; this.dx = 0.5; this.dy = 0.5; this.x = 0.5; this.y = 0.5; this.l = 0.5; this.h = 0.5;
    this.r = 0.5; this.couleur = ''; this.azur = false; this.texte = null; this.org = 0; this.rang = 0; this.numero = 0; this.demi = 0.5; this.part = 0.5; this.large = 0.5; this.oy = 0.5; this.vide = 0.5; this.pres = 0.5; this.avant = 0.5;
    this.ecrite = false; this.courte = false; this.fidele = false; this.proche = false;     // proche : à moins de six cases d'un contact, à sa dernière place
    this.ecart = ECART_CONTACT; this.recule = 0;     // cases qu'elle laisse entre elle et un contact ; recule : 1, son texte s'écrit à plus de six cases d'un contact ; − 1, il n'y a pas la place
    this.compte = 0; this.pas = 0; this.chezElle = false;     // (241 c) les parts autour du losange de son cœur ; et ce qui est à sa place sur ce qu'elle nomme : le cœur, et le flocon qui le tient
    this.etat = ''; this.lus = 0; this.dit = false; this.ditAu = 0;     // (241 a) l'état d'un bras que dit son mot (ETATS), combien de tics ce mot a été à l'écran, et s'il a laissé sa place à un bras qui n'avait pas parlé, et quand
    this.cercle = false;     // (251 b) le flocon qu'il nomme n'est que senti : son cercle se trace avec lui
    this.petite = false;     // la flèche d'un combat : la place lui a manqué, elle reste petite
    this.bx = 0.5; this.by = 0.5; this.vise = 0; this.fil = false; this.relie = false;     // (219 b) où est sa pointe, en cases, et où elle va ; sa place est loin du contact ; un trait l'y relie
    this.chez = false; this.angle = 0.5; this.de = 0.5; this.tour = 0.5;     // chez qui elle est posée (toi : vrai) ; où elle est tournée, et en chemin : de tel angle, de tant
    // son demi-tour (216 a) : en route ; autour de cette cellule ; de tel angle, de tant ; de tant de cases, à tant ; depuis tel instant. Et où elle est dessinée : à l'écran, et en cases
    this.va = false; this.cx = 0.5; this.cy = 0.5; this.ou = 0.5; this.arc = 0.5; this.loin = 0.5; this.vers = 0.5; this.parti = 0.5; this.tx = 0.5; this.ty = 0.5; this.vx = 0.5; this.vy = 0.5;
    this.cede = false;      // ce qui n'est qu'à Azur, et un mot, laissent leur place à une flèche, aussitôt
    this.posee = false; this.montree = false; this.souhait = -1; this.depuis = -1; this.demandee = false; this.echelle = 0.5;
  }
}

/**
 * Les signes d'une partie.
 * `poser({ vue, camera, d, m, s, modele, mots, noter, temps })` : la scène `s` (lentilles.js), le modèle du HUD `m`, celui du ressenti, les mots que l'écran du J2 vient d'écrire, et
 * où noter les signes pour le toucher (creerMots, etiquettes.js), et les secondes de l'écran, qui courent aussi en pause ; `tracer(ctx)` ; `phraseSous(x, y)` : le mot de ce qui
 * est sous le point de l'écran, ou null ; `pose` : les marques montrées à la dernière image.
 */
export function creerSignes() {
  const front = creerFront(), marques = Array.from({ length: 40 }, () => new Marque()), ordre = [], pose = [], reserves = new Rectangles(), ecrits = new Rectangles(), p = { x: 0.5, y: 0.5 }, ancre = { x: 0.5, y: 0.5 }, essai = { x: 0.5, y: 0.5 };
  // les places que chaque genre préfère, autour de ce qu'il nomme : des écarts, dans l'ordre
  const SX = new Float64Array(128), SY = new Float64Array(128); let nSouhaits = 0;
  const annonces = { n: 0, lignes: [] }, enCours = { n: 0, lignes: [] }, rangs = new Int32Array(IA_LIGNES), presses = new Int32Array(Math.max(64, EP_LIGNES)), largeurs = new Map(); let toile = null;
  let vue = null, camera = null, e = 1, modele = null, scene = null, tic = -1, vuAu = -1, heure = 0.5, pres = 0, textes = 0, textesPres = 0, panneaux = 0, rond0 = 0, rondC = 0, rond1 = 0, fermes = 0, rangLui = -1;     // fermes : après elles, les croix d'un corps coupé et les points du filet, que tout signe fuit, et aussitôt (237 b, 244) ; panneaux : tant de réserves, les premières, sont à l'écran et non à la carte ; de rond0 à rond1, ce sont des ronds, les flocons, puis les cœurs dès rondC
  const manques = new Float64Array(CO_LIGNES).fill(-1);     // (241 b) depuis quel tic le sucre manque à chacun de tes cœurs ; − 1, il ne manque pas

  const noms = creerNoms(), su = { scene: null, marques, contacts: front.modele.contacts, mots: null, textes: 0, e: 1 }, savoir = mots => { su.scene = scene; su.mots = mots; su.textes = textes; su.e = e; };
  const ecran = (x, y, q) => versEcranDans(camera, 2 * x + 1, 2 * y + 1, q, 0.5);
  const souhaiter = (dx, dy) => { SX[nSouhaits] = dx; SY[nSouhaits] = dy; nSouhaits++; };

  // ---------------------------------------------------------------- ce qu'aucun signe ne couvre
  const coin = b => { if (b !== null && b !== undefined && b.l > 0 && b.h > 0) reserves.ajouter(b.x + b.l / 2, b.y + b.h / 2, b.l, b.h); };
  const centre = b => { if (b !== null && b !== undefined && b.l > 0) reserves.ajouter(b.x, b.y, b.l, b.h); };
  // un mot que la carte écrit encore : il compte parmi les trois (204-1)
  const mot = b => { if (b === null || b === undefined || !(b.l > 0)) return; centre(b); textes++; ecrits.ajouter(b.x, b.y, b.l, b.h); if (proche(b.x, b.y, b.l, b.h)) textesPres++; };
  const PLACES = ['addition', 'alterne', 'tresor', 'objectif', 'menace', 'economie', 'lentille', 'temps', 'plus', 'moins', 'pouls', 'lame', 'barre', 'carnetPage', 'aide'], VRAIES = ['objectif', 'menace', 'economie'];
  function reserver(s, m, d, mots, bouts) {
    reserves.n = ecrits.n = 0;
    for (let k = 0; k < PLACES.length; k++) if (PLACES[k] !== 'aide' || m.aide) coin(d.places[PLACES[k]]);
    if (d.vraies) for (let k = 0; k < VRAIES.length; k++) coin(d.vraies[VRAIES[k]]);
    if (m.carnet) coin(m.carnet.place);
    coin(m.bulle);   // (228 c) forme d'avant : les noms des structures aussi ; ils passent maintenant les derniers
    if (s.ordres && s.ordres.apercu) centre(s.ordres.bulle);   // (T2b-14) l'étiquette d'un aperçu passe d'abord, comme un panneau : la partie est en pause, un signe dessous ne s'en irait jamais
    panneaux = reserves.n;
    for (let k = 0; k < s.epingles.length; k++) { const q = s.epingles[k]; reserves.ajouter(q.x, q.y - TETE_EPINGLE / 2, 2 * RAYON_TETE + 4 * e, SOMMET_EPINGLE + 4 * e); }
    if (s.ordres) for (let k = 0; k < s.ordres.jalons.length; k++) { const q = s.ordres.jalons[k]; reserves.ajouter(q.x, q.y - SOMMET_JALON * e / 2, 40 * e, SOMMET_JALON * e + 16 * e); }
    rond0 = reserves.n; for (let k = 0; k < s.flocons.length; k++) { const f = s.flocons[k]; reserves.ajouter(f.x, f.y, 2 * f.r, 2 * f.r); }
    rondC = reserves.n;
    for (let k = 0; k < s.coeurs.length; k++) { const c = s.coeurs[k], l = Math.max(2 * c.r + 10, 2 * demiCoeur(e) - 4); reserves.ajouter(c.x, c.y, l, l); }   // (230 e) ton cœur porte son signe : sa boîte, sans plus (`touche` ajoute 2 px de chaque côté) ; forme d'avant : 2 e de plus, et les ciseaux d'Azur quittaient leur place (219 d)
    // (241 c) la place de son cœur, à toute taille, gardée pour son losange ; son repère, tant que tu ne l'as pas vue
    const i = coeurAzur(vue), la = 2 * demiDuCoeur(e, pressee()); rangLui = i >= 0 || perdu() ? reserves.n : -1; if (i >= 0) { ecran(i % vue.W, (i - i % vue.W) / vue.W, p); reserves.ajouter(p.x, p.y, la, la); } else if (perdu()) reserves.ajouter(s.azur.x, s.azur.y, la, la); else if (s.azur) reserves.ajouter(s.azur.x, s.azur.y, 1.4 * s.azur.r, 1.4 * s.azur.r);
    rond1 = reserves.n;
    if (s.azur) { if (!s.azur.etiquette.cachee) mot(s.azur.etiquette); }
    // les mots que la carte écrit encore
    if (s.objectif && !s.objectif.etiquette.cachee) mot(s.objectif.etiquette);
    if (s.fleche) { if (s.fleche.texte !== '') mot(s.fleche); if (s.fleche.trait) reserves.ajouter(s.fleche.x1, s.fleche.y1, 24 * e, 24 * e); }
    if (s.ressenti) { for (let k = 0; k < s.ressenti.etiquettes.length; k++) mot(s.ressenti.etiquettes[k]); }
    if (mots) for (let k = 0; k < mots.length; k++) mot(mots[k]);
    // (228 b) « vide », au milieu de son flocon : il en est le dessin, et ne compte pas parmi les trois. (228 a) la croix d'un bras coupé
    if (s.vides) for (let k = 0; k < s.vides.length; k++) centre(s.vides[k]);
    fermes = reserves.n; if (s.ressenti) for (let k = 0; k < s.ressenti.traits.length; k++) { const q = s.ressenti.traits[k]; if (q.coupe) reserves.ajouter(q.xc, q.yc, 2 * DEMI_CROIX * e, 2 * DEMI_CROIX * e); }
    if (s.ressenti) for (let k = 0; k < s.ressenti.croix.length; k++) { const q = s.ressenti.croix[k]; reserves.ajouter(q.x, q.y, 2 * DEMI_CROIX * e, 2 * DEMI_CROIX * e); }   // (237 b) et celle d'une rupture
    // (décision 244) et le point de chaque flocon qui nourrit son cœur, au bout du filet, tant qu'il se montre : aucun signe ne s'y pose, et celui qui y était s'en va aussitôt (surCroix)
    for (let k = 0; k < bouts.length; k++) coin(bouts[k]);
  }

  // ---------------------------------------------------------------- la place d'un signe
  // la distance au carré, en px, de la boîte à la cellule de contact la plus proche ; elle s'arrête sous `assez`
  function auContact(x, y, l, h, assez) {
    const T = front.modele.contacts, W = vue.W; let mieux = Infinity;
    for (let k = 0; k < T.n && mieux >= assez; k++) { const i = T.t[k], u = i % W; ecran(u, (i - u) / W, p); const dx = Math.max(0, Math.abs(p.x - x) - l / 2), dy = Math.max(0, Math.abs(p.y - y) - h / 2); mieux = Math.min(mieux, dx * dx + dy * dy); }
    return mieux;
  }
  const proche = (x, y, l, h) => { const r = (PRES_SIGNE * camera.echelle) ** 2; return auContact(x, y, l, h, r) < r; };
  const dehors = (x, y, l, h) => x < l / 2 + 2 || y < h / 2 + 2 || x > camera.largeurEcran - l / 2 - 2 || y > camera.hauteurEcran - h / 2 - 2;
  // la boîte de la marque, en (x, y), touche-t-elle une des `n` premières réserves ?
  function touche(o, x, y, n) {
    const R = reserves.t; for (let k = 0; k < n; k++) if (!(o.chezElle && k >= rond0 && k < rond1 && nomme(o, k)) && Math.abs(x - R[4 * k]) < (o.l + R[4 * k + 2]) / 2 + 2 && Math.abs(y - R[4 * k + 1]) < (o.h + R[4 * k + 3]) / 2 + 2) return true;
    return false;
  }
  // ce rond est ce que la marque nomme : un cœur, à son endroit, ou un flocon plus grand qu'elle qui le tient, et qui se voit autour
  function nomme(o, k) { const R = reserves.t, d = Math.hypot(R[4 * k] - o.ax, R[4 * k + 1] - o.ay), r = R[4 * k + 2] / 2; return k >= rondC ? d < 1 : r >= o.demi && d <= r; }
  // (237 b) … et une croix ? Le joueur y pose le doigt : la boîte entière lui laisse la place
  function surCroix(x, y, l, h) { const R = reserves.t; for (let k = fermes; k < reserves.n; k++) if (Math.abs(x - R[4 * k]) < (l + R[4 * k + 2]) / 2 && Math.abs(y - R[4 * k + 1]) < (h + R[4 * k + 3]) / 2) return true; return false; }
  // (260 a, 4) … et sur son cœur ? Lui n'en bouge pas : ce qui était là s'en va aussitôt
  function surLui(x, y, l, h) { const R = reserves.t, k = 4 * rangLui; return rangLui >= 0 && Math.abs(x - R[k]) < (l + R[k + 2]) / 2 && Math.abs(y - R[k + 1]) < (h + R[k + 3]) / 2; }
  // (241 a) le mot d'un combat et « Bras coupé » se posent comme si les mots des autres bras n'étaient pas là : ceux-ci leur laissent la place à la même image (ecrireLa)
  // (247) … sauf le compte d'un combat servi après eux : il prend ce qui reste
  let apres = false; const passeDevant = o => (o.genre === 'perte' && !apres) || o.genre === 'brasCoupe';
  // (249 a) … et « Azur mange ici » s'efface devant tout mot d'un bras, à la même image ; (260 d) de même celui d'une plaie
  const efface = (q, o) => (q.genre === 'bras' && passeDevant(o)) || ((q.genre === 'mange' || q.genre === 'plaie') && (o.genre === 'bras' || o.genre === 'brasCoupe'));
  function libre(o, x, y, ecart = o.ecart) {
    if (dehors(x, y, o.l, o.h) || touche(o, x, y, reserves.n)) return false;
    for (let k = 0; k < marques.length; k++) { const q = marques[k]; if (q !== o && q.demandee && q.montree && !efface(q, o) && Math.abs(x - q.x) < (o.l + q.l) / 2 + 2 && Math.abs(y - q.y) < (o.h + q.h) / 2 + 2) return false; }
    const loin = (ecart * camera.echelle) ** 2;
    return auContact(x, y, o.l, o.h, loin) >= loin;
  }
  // rien de ce qu'aucun signe ne couvre n'est entre la place (x, y) et ce que la marque nomme : une flèche ne montre pas ce qui est devant sa cible
  function degagee(o, x, y) {
    const R = reserves.t;
    for (let k = 0; k < fermes; k++) {
      // l'ovale que tient ce rectangle, ramené à un disque de rayon 1
      const l = R[4 * k + 2] / 2, h = R[4 * k + 3] / 2, u = (x - R[4 * k]) / l, w = (y - R[4 * k + 1]) / h, U = (o.ax - R[4 * k]) / l, W = (o.ay - R[4 * k + 1]) / h;
      if (Math.max(Math.abs(U), Math.abs(W)) > 1 && aCote(0, 0, u, w, U, W) < 1) return false;
    }
    return true;
  }
  const vaut = (o, k) => libre(o, o.ax + SX[k], o.ay + SY[k]);
  // (224 d) le trait de la coupe que cette marque annonce (champ 61), à l'écran, dans `barre` : vrai s'il est là. Sa tige passe à côté ; ce qui touche presque la cellule qu'elle nomme ne
  // compte pas
  const barre = { x0: 0.5, y0: 0.5, x1: 0.5, y1: 0.5 }, PRES_TRAIT = 9, PIED_TRAIT = 10;
  function barree(o) {
    const T = vue.traitsAnnonces; if (T === undefined) return false;
    for (let b = 0; b < TC_LIGNES * TC_LARGEUR; b += TC_LARGEUR) if (T[b + TC_ORG] === o.org) { ecran(T[b + TC_X0], T[b + TC_Y0], p); barre.x0 = p.x; barre.y0 = p.y; ecran(T[b + TC_X1], T[b + TC_Y1], p); barre.x1 = p.x; barre.y1 = p.y; return true; }
    return false;
  }
  function franche(o, dx, dy) {
    const u = o.ax + dx + (dx >= 0 ? -1 : 1) * (o.l / 2 - o.large), w = o.ay + dy, R = ecrits.t;
    // (227) un mot ne se fait jamais barrer par un signe
    for (let k = 0; k < ecrits.n; k++) if (barreLe(o.ax, o.ay, u, w, R[4 * k], R[4 * k + 1], R[4 * k + 2] / 2 + 4 * e, R[4 * k + 3] / 2 + 4 * e)) return false;
    if (!barree(o)) return true;
    for (let k = 0; k <= 8; k++) {
      const x = barre.x0 + (barre.x1 - barre.x0) * k / 8, y = barre.y0 + (barre.y1 - barre.y0) * k / 8; if (Math.hypot(x - o.ax, y - o.ay) < PIED_TRAIT * e) continue;
      if (aCote(x, y, o.ax, o.ay, u, w) < PRES_TRAIT * e) return false;
    }
    return true;
  }
  // le segment (x0, y0)-(x1, y1) passe-t-il dans le rectangle de centre (x, y), de demi-côtés l et h ? Sa part dans la bande des x, puis dans celle des y
  function barreLe(x0, y0, x1, y1, x, y, l, h) {
    let de = 0, a = 1;
    for (let k = 0; k < 2; k++) {
      const s = k === 0 ? x0 - x : y0 - y, d = k === 0 ? x1 - x0 : y1 - y0, r = k === 0 ? l : h; if (d === 0) { if (Math.abs(s) >= r) return false; continue; }
      const u = (-r - s) / d, v = (r - s) / d; de = Math.max(de, Math.min(u, v)); a = Math.min(a, Math.max(u, v));
    }
    return de < a;
  }
  // la première place libre, d'abord celles qu'il préfère, puis de plus en plus loin ; dans `essai`, et son rang (− 2 : aucune) ; pour les ciseaux, d'abord celles d'où leur tige ne barre rien
  function chercher(o) { const la = o.genre === 'coupeAzur' ? trouver(o, true) : -2; return la === -2 ? trouver(o, false) : la; }
  function trouver(o, libreDuTrait) {
    for (let k = 0; k < nSouhaits; k++) if (vaut(o, k) && (!libreDuTrait || franche(o, SX[k], SY[k]))) { essai.x = SX[k]; essai.y = SY[k]; return k; }
    for (let d = 5 * e; d < 200 * e; d += 6 * e) for (let k = 0; k < 16; k++) {
      const a = -Math.PI / 4 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * TAU / 16, x = Math.cos(a) * (d + o.l / 2), y = Math.sin(a) * (d + o.h / 2);
      if (libre(o, o.ax + x, o.ay + y) && (!libreDuTrait || franche(o, x, y))) { essai.x = x; essai.y = y; return 90; }
    }
    return -2;
  }
  // où est, à l'écran, ce que nomme une marque, dans `p` : une cellule ; pour un bras, la goutte de son épingle, que son cœur a peut-être écartée (260 a, 4)
  function ancrer(o, wx, wy) { ecran(wx, wy, p); if (o.genre === 'bras') placerGoutte(camera, wx, wy, p); }
  /** Demande une marque : la même, à sa place, si elle était là à l'image d'avant. */
  function demander(genre, cle, nom, wx, wy, oy = 0) {
    let o = null, vide = null;
    for (let k = 0; k < marques.length && o === null; k++) { const q = marques[k]; if (q.cle === cle) o = q; else if (vide === null && q.cle === -1) vide = q; }
    if (o === null) { if (vide === null) return null; o = vide; o.cle = cle; o.posee = false; o.montree = false; o.depuis = -1; o.wx = wx; o.wy = wy; o.fidele = false; o.courte = false; o.proche = false; o.cede = false; o.petite = false; o.recule = 0; o.l = 0; o.etat = ''; o.lus = 0; o.dit = false; o.dx = 0; }
    o.genre = genre; ancrer(o, wx, wy);
    o.nom = nom; o.wx = wx; o.wy = wy; o.oy = oy; o.ax = p.x; o.ay = p.y - oy; o.demandee = true; o.avant = o.l; o.texte = null; o.azur = false; o.org = 0; o.numero = 0; o.demi = 0; o.large = 0; o.vide = 0; o.pres = 0; o.part = -1; o.compte = 0; o.chezElle = false; o.ecrite = false; o.cercle = false; o.ecart = ECART_CONTACT; nSouhaits = 0;
    ordre.push(o); return o;
  }
  // la pose : elle garde sa place tant qu'elle vaut, et attend une seconde avant d'en changer
  function placer(o) {
    if (o.posee && (o.large > 0 || (o.genre === 'bras' && Math.abs(o.dx) > o.avant / 2)) && o.l !== o.avant) o.dx += (o.dx >= 0 ? 1 : -1) * (o.l - o.avant) / 2;   // son texte change : elle grandit de l'autre côté, sans se couvrir
    const neuve = !o.posee || o.echelle !== camera.echelle || dehors(o.ax + o.dx, o.ay + o.dy, o.l, o.h); let ou = -1;
    if (neuve) ou = chercher(o);
    else {
      const tient = libre(o, o.ax + o.dx, o.ay + o.dy); let mieux = !tient;
      for (let k = 0; tient && !mieux && !o.fidele && k < nSouhaits && k < o.souhait; k++) mieux = vaut(o, k);
      if (!mieux) o.depuis = -1; else if (!tient && (o.cede || touche(o, o.ax + o.dx, o.ay + o.dy, panneaux) || surCroix(o.ax + o.dx, o.ay + o.dy, o.l, o.h) || surLui(o.ax + o.dx, o.ay + o.dy, o.l, o.h))) ou = chercher(o);   // un panneau la cache, ou elle couvre une place gardée (croix, bout d'un filet, 244) : elle n'attend pas sa seconde
      else if (o.depuis < 0 || o.depuis > tic) o.depuis = tic; else if (tic - o.depuis >= PATIENCE) ou = chercher(o);
    }
    if (ou >= 0) { o.dx = essai.x; o.dy = essai.y; o.souhait = ou; o.posee = true; o.depuis = -1; o.echelle = camera.echelle; }
    o.x = o.ax + o.dx; o.y = o.ay + o.dy; o.montree = o.posee && ou !== -2;
    if (ou === -2) o.posee = false;
    if (o.montree) o.proche = proche(o.x, o.y, o.l, o.h);
  }
  // elle compte : elle se tait quand trois autres sont déjà près du contact
  function retenir(o) {
    if (o.montree && o.proche) { if (pres >= SIGNES_MAX) o.montree = false; else pres++; }
    if (o.montree && o.texte !== null) { textes++; if (o.proche) textesPres++; }
  }
  const serre = o => o.proche && textesPres >= TEXTES_PRES;     // près d'un contact, un autre texte a pris la place (204-1)
  function poserCompte(o, texte, long, places, ecart) { o.texte = texte; o.l = 2 * o.large + (texte === null ? 0 : long); o.ecart = ecart; nSouhaits = 0; places(o); placer(o); o.avant = o.l; return o.montree && !(texte !== null && serre(o)); }
  // le même, à plus de six cases d'un contact : il y va d'un coup, et son fil le tient à ce qu'il nomme ; sans place là-bas, il ne se dit pas
  function reculer(o, texte, long, places) {
    o.posee = false; o.recule = 1; if (poserCompte(o, texte, long, places, PRES_SIGNE)) return true;
    o.recule = -1; return false;
  }

  // ---------------------------------------------------------------- les combats : une flèche chacun (208 b, 2)
  // le dessin d'une flèche, en dix points de sa pointe à sa queue (tracerFleche), pour un sens et une longueur : en est-il un dans ce rectangle, ou dans ce rond ? Sa boîte, de travers, est
  // bien plus grande qu'elle
  const LE_LONG = [0.5, 0.25, 0.25, 0, 0, 0, -0.25, -0.25, -0.5, -0.5], EN_TRAVERS = [0, 0.19, -0.19, 0.38, 0, -0.38, 0.17, -0.17, 0.17, -0.17];
  function dessus(x, y, s, l, cx, cy, w, h, rond) {
    const a = w / 2 + 2, b = h / 2 + 2; if (Math.abs(x - cx) > a + l / 2 || Math.abs(y - cy) > b + l / 2) return false;
    for (let k = 0; k < LE_LONG.length; k++) { const u = (x + l * (LE_LONG[k] * SENS_X[s] - EN_TRAVERS[k] * SENS_Y[s]) - cx) / a, v = (y + l * (LE_LONG[k] * SENS_Y[s] + EN_TRAVERS[k] * SENS_X[s]) - cy) / b; if (rond ? u * u + v * v < 1 : Math.abs(u) < 1 && Math.abs(v) < 1) return true; }
    return false;
  }
  function seule(o, x, y, s, l) {
    if (dehors(x, y, l, l) || touche(o, x, y, panneaux) || surCroix(x, y, l, l)) return false; const R = reserves.t;
    for (let k = panneaux; k < fermes; k++) if (dessus(x, y, s, l, R[4 * k], R[4 * k + 1], R[4 * k + 2], R[4 * k + 3], k >= rond0 && k < rond1)) return false;
    for (let k = 0; k < marques.length; k++) { const q = marques[k]; if (q !== o && q.demandee && q.montree && !q.cede && dessus(x, y, s, l, q.x, q.y, q.l, q.h, false)) return false; }
    return true;
  }
  const pointe = (o, s, l, cote) => (cote === 0 ? SENS_X[s] : SENS_Y[s]) * l / 2;
  // une flèche de `l` px, sa pointe en (X, Y) à l'écran, dans le sens `s` : y vaut-elle ? Elle vient de chez celui qui avance (cote-gagnant.js), devant la cellule `i`, et n'est sur rien
  function vautLa(o, f, i, X, Y, s, l, jusqu) {
    const c = camera.echelle, a = i % vue.W, b = (i - a) / vue.W, x = X - pointe(o, s, l, 0), y = Y - pointe(o, s, l, 1); ecran(a, b, p); const u = a + 0.5 + (x - p.x) / c, w = b + 0.5 + (y - p.y) / c; o.l = o.h = l;
    return duCoteGagnant(vue, a, b, f.toi, u, w, FLECHES[0] * e / 2 / c, jusqu) && couvertes(vue, f.toi, u, w, SENS_X[s], SENS_Y[s], l / 2 / c) <= jusqu.couvre && seule(o, x, y, s, l) && (jusqu.contact === 0 || auContact(x, y, l, l, (jusqu.contact * c) ** 2) >= (jusqu.contact * c) ** 2);
  }
  // la cellule du perdant, au contact, dans le combat de cette flèche, la plus proche de (X, Y), à TOUCHE px au plus ; − 1, aucune : sa pointe ne touche plus rien
  function touchee(f, X, Y) {
    const L = front.modele.contacts; let mieux = TOUCHE * TOUCHE, i = -1;
    for (let k = 0; k < L.n; k++) { const j = L.t[k], a = j % vue.W, b = (j - a) / vue.W; if (!duCombat(f, j, a, b, PRES_COMBAT)) continue; ecran(a, b, p); const d = (p.x - X) ** 2 + (p.y - Y) ** 2; if (d <= mieux) { mieux = d; i = j; } }
    return i;
  }
  const duCombat = (f, j, a, b, r) => Math.abs(a - f.x) <= r && Math.abs(b - f.y) <= r && (vue.proprio[j] === JOUEUR) !== f.toi;
  const trouvee = { x: 0.5, y: 0.5, sens: 0, petite: false, fil: false }, retenue = (X, Y, sens, petite, fil) => { trouvee.x = X; trouvee.y = Y; trouvee.sens = sens; trouvee.petite = petite; trouvee.fil = fil; return true; };
  const sensDe = a => Math.round(a * SENS_X.length / TAU) & (SENS_X.length - 1);
  // (219 b) sa pointe au bord de la cellule `i` : par où est le corps de celui qui avance, puis de plus en plus de côté
  function toucherLa(o, f, petite, i) {
    const x = i % vue.W, y = (i - x) / vue.W, l = FLECHES[petite ? 0 : 1] * e, s0 = sensDe(parOu(vue, x, y, f.toi)), d = Math.min(TOUCHE - 2, 1.1 * camera.echelle + 2.5 * e); ecran(x, y, p); const px = p.x, py = p.y;
    for (let k = 0; k < 11; k++) { const s = (s0 + (k % 2 ? 1 : -1) * Math.ceil(k / 2)) & (SENS_X.length - 1), X = px - d * SENS_X[s], Y = py - d * SENS_Y[s]; if (vautLa(o, f, i, X, Y, s, l, TOUCHER)) return retenue(X, Y, s, petite, false); }
    return false;
  }
  // la cellule qui tombe, sinon une autre du perdant au contact, à PRES_FRONT cases d'elle au plus : c'est le même combat ; de la plus proche à la plus loin
  function toucher(o, f, petite) {
    const L = front.modele.contacts; let i = f.y * vue.W + f.x, loin = -1;
    while (i >= 0) {
      if (toucherLa(o, f, petite, i)) return true;
      let mieux = Infinity; const avant = loin; i = -1;
      for (let k = 0; k < L.n; k++) { const j = L.t[k], a = j % vue.W, b = (j - a) / vue.W; if (!duCombat(f, j, a, b, PRES_FRONT)) continue; const d = ((a - f.x) ** 2 + (b - f.y) ** 2) * vue.N + j; if (d > avant && d < mieux && (a !== f.x || b !== f.y)) { mieux = d; i = j; } }
      loin = mieux;
    }
    return false;
  }
  // rien n'y tient : la place la plus proche, chez celui qui avance, d'où un trait court y va ; dégagée d'abord : une flèche ne montre pas ce qui est entre elle et sa cible
  function relier(o, f, petite, claire) {
    const i = f.y * vue.W + f.x, l = FLECHES[petite ? 0 : 1] * e;
    for (let k = 0; k < ECARTS_X.length; k++) {
      const dx = ECARTS_X[k] * camera.echelle, dy = ECARTS_Y[k] * camera.echelle, s = sensDe(Math.atan2(-dy, -dx)), X = o.ax + dx + pointe(o, s, l, 0), Y = o.ay + dy + pointe(o, s, l, 1);
      if (Math.hypot(X - o.ax, Y - o.ay) > PRENDRE.trait * e || !vautLa(o, f, i, X, Y, s, l, PRENDRE) || (claire && !degagee(o, o.ax + dx, o.ay + dy))) continue;
      return retenue(X, Y, s, petite, true);
    }
    return false;
  }
  const chercherLa = (o, f) => toucher(o, f, false) || toucher(o, f, true) || relier(o, f, false, true) || relier(o, f, true, true) || relier(o, f, true, false);
  // mal placée, elle attend : une seconde, si aucun panneau ne la couvre, si elle n'est pas sur une croix, et si ce qui tombe n'est pas si loin qu'on ne sache plus ce qu'elle montre
  function patiente(o, X, Y) {
    const x = X - pointe(o, o.vise, o.l, 0), y = Y - pointe(o, o.vise, o.l, 1);
    return (o.depuis < 0 || o.depuis > tic || tic - o.depuis < PATIENCE) && !dehors(x, y, o.l, o.h) && !touche(o, x, y, panneaux) && !surCroix(x, y, o.l, o.h) && !surLui(x, y, o.l, o.h) && Math.hypot(X - o.ax, Y - o.ay) <= GARDER.trait * e;
  }
  // elle garde sa place tant qu'elle y vaut, plus petite s'il le faut ; mal placée, elle attend une seconde, puis en prend une autre ; sans place, elle se tait. `retour` (216 a) : l'autre
  // camp perd le premier : elle en prend une aussitôt, chez celui qui avance maintenant. Rend vrai quand elle en change : elle y va
  function placerFleche(o, f, retour) {
    const place = FLECHES[1] * e, petite = FLECHES[0] * e, grande = f.forte ? place : petite, zoome = o.posee && o.echelle !== camera.echelle, avant = o.avant; let ici = false, bouge = false, X = 0, Y = 0;
    if (o.posee) { ecran(o.bx, o.by, p); X = p.x; Y = p.y; }
    if (o.posee && !retour) {
      const j = touchee(f, X, Y), i = j >= 0 ? j : f.y * vue.W + f.x, tenir = o.fil ? GARDER : TENIR;
      if (j >= 0 || Math.hypot(X - o.ax, Y - o.ay) <= tenir.trait * e) {
        if (vautLa(o, f, i, X, Y, o.vise, grande, o.petite ? (o.fil ? PRENDRE : TOUCHER) : tenir)) { ici = true; o.petite = false; } else if (vautLa(o, f, i, X, Y, o.vise, petite, tenir)) ici = o.petite = true;
      }
    }
    if (!ici) o.l = o.h = avant;
    if (ici) o.depuis = -1;
    else if (o.posee && !retour && !zoome && patiente(o, X, Y)) { if (o.depuis < 0 || o.depuis > tic) o.depuis = tic; }
    else {
      bouge = o.posee && !zoome; o.va = false; o.posee = chercherLa(o, f); o.petite = o.posee && trouvee.petite; o.l = o.h = o.petite ? petite : grande; o.depuis = -1;
      if (o.posee) { X = trouvee.x; Y = trouvee.y; o.vise = trouvee.sens; o.fil = trouvee.fil; o.chez = f.toi; o.bx = o.wx + (X - o.ax) / camera.echelle; o.by = o.wy + (Y - o.ay) / camera.echelle; }
    }
    o.relie = o.posee && touchee(f, X, Y) < 0;     // (219 b) sa pointe ne touche plus ce contact : un trait l'y relie
    o.echelle = camera.echelle; o.x = X - pointe(o, o.vise, o.l, 0); o.y = Y - pointe(o, o.vise, o.l, 1); o.dx = o.x - o.ax; o.dy = o.y - o.ay; o.montree = o.posee; o.r = o.l / 2; if (o.montree) o.proche = proche(o.x, o.y, o.l, o.h);
    return bouge;
  }
  let fleche = null, parlee = null, porteur = -1, porteuse = null;     // celle qui a le mot (225 c), et son combat ; l'épingle du bras qui dit « Bras coupé », ou la rupture
  function combats() {
    const F = front.modele.fleches; fleche = parlee = null;
    for (let k = 0; k < F.length; k++) {
      const q = F[k]; if (!q.vive) continue;
      const o = demander('combat', 5000 + q.cle, 'fleche', q.x, q.y); if (o === null) return;
      o.azur = !q.toi; o.couleur = q.toi ? C.or : C.bleu;
      const bouge = placerFleche(o, q, o.posee && o.chez !== q.toi); if (!o.posee) continue;
      if (bouge) partir(o);
      cheminer(o); if (q.mot) { parlee = q; fleche = o; }
    }
  }
  // après toutes les flèches : les mots leur laissent la place. (228 a) d'abord « Bras coupé ». (247) puis les bras arrêtés, et le compte du combat : tant que tous tiennent, il se pose le
  // premier, là où il est le mieux, et ils s'écartent pour lui ; quand ils prennent toutes les places, il vient après eux
  let leDit = null;     // le mot du combat : celui de l'image d'avant, jusqu'à ce que celui-ci se pose
  function motsCourts() {
    motDuBras(); if (parlee === null || leDit === null || leDit.cle !== CLE_MOT + parlee.cle) leDit = null;
    apres = parlee !== null && textes + attendus() >= TEXTES_MAX; if (parlee !== null && !apres) motDe(parlee, fleche);
    if (apres) for (let k = 0; k < marques.length; k++) if (marques[k].genre === 'perte') marques[k].demandee = false;   // sa place d'avant n'est plus gardée
  }
  // (247) combien de mots passent devant le compte du combat : un par bras arrêté, moins ceux pour qui ce compte parle ; et ce qui se dit pour la première fois
  function attendus() {
    let n = 0; for (let k = 0; k < modele.services.length; k++) { const q = modele.services[k], etat = etatDe(q); if (etat !== null && !(etat === 'usure' && parPlus(q))) n++; }
    for (let r = 0; r < CO_LIGNES; r++) { if (faimDe(r) === 1 && premiere(CLE_FAIM + r)) n++; if (vue.coeurs[r * CO_LARGEUR + CO_X] >= 0 && second(r) && premiere(CLE_MIEN + r)) n++; }
    for (let k = 0; k < modele.parts.length; k++) if (modele.parts[k].fin === '') n++;
    if (nTables > 0 && premiere(CLE_MANGE + tables[0].numero)) n++; return ageDit() ? n + 1 : n;
  }
  // il s'use depuis moins de dix secondes, à côté du combat dont le compte se dit : le compte parle pour lui
  const parPlus = q => vue.tic - causeDe(q).depuis < COMBAT_PARLE && (presDe(q.x1, q.y1, parlee) || presDe(q.x0, q.y0, parlee));
  const presDe = (x, y, f) => Math.hypot(x - f.x, y - f.y) < PRES_SIGNE;
  // (247) les états durables : ton second cœur, le sucre qui manque à un cœur, le cœur d'Azur vu plus tôt, un flocon dont il mange (249 a). Une première fois dix secondes à l'écran, devant le compte d'un combat ; puis après lui.
  // Dix secondes sans lui, et il est neuf. La feuille de ce qu'il nomme ouverte, son mot revient : on a touché son signe
  let ouverte = null; const durables = new Map();     // par marque : combien de tics son mot a été à l'écran, et quand il a été vrai en dernier
  function premiere(cle) {
    let d = durables.get(cle); if (d === undefined || tic < d.au || tic - d.au >= DURABLE) durables.set(cle, d = { lu: 0, au: tic }); d.au = tic; const f = ouverte;
    return d.lu < DURABLE || (f !== null && (cle === CLE_PERDU ? f.genre === 'rivale' : cle > CLE_MANGE - 1 ? f.genre === 'gisement' && f.numero === cle - CLE_MANGE : f.genre === 'coeur' && f.rang === cle % 100));
  }
  // (225 a) le mot du combat : à la queue de sa flèche, du côté où elle vient, puis au-dessus ou au-dessous d'elle, puis de l'autre côté ; pas devant sa pointe
  function auBout(o) {
    const u = -SENS_X[fleche.vise], w = -SENS_Y[fleche.vise], r = fleche.l / 2, g = r + 3 * e, a = o.l / 2, b = o.h / 2, plat = Math.abs(u) >= Math.abs(w), h = u < 0 ? -1 : 1, v = w < 0 ? -1 : 1;
    for (let k = 0; k < 3; k++) if (plat === (k === 0)) souhaiter((k === 2 ? -h : h) * (g + a) - u * r, 0); else for (let c = 0; c < 3; c++) souhaiter((c === 0 ? 0 : c === 1 ? h : -h) * 0.8 * a, (k === 2 ? -v : v) * (g + b) - w * r);
  }
  // il attend sa seconde comme un autre signe, mais laisse aussitôt sa place à une flèche. Un seul texte près d'un contact, trois en tout (204-1) : sinon il va plus loin, et un trait l'y tient ; sans place, la flèche reste seule
  function motDe(f, o) {
    const souche = f.toi ? soucheDe(vue, vue.proprio[f.y * vue.W + f.x]) : 0, m = demander('perte', CLE_MOT + f.cle, 'mot', f.x, f.y); if (m === null) return;
    leDit = m; m.azur = f.toi; m.cede = apres; m.fidele = true; m.couleur = C.orange; m.h = 18 * e; m.ax = o.x - pointe(o, o.vise, o.l, 0); m.ay = o.y - pointe(o, o.vise, o.l, 1);
    // (251 c, 2) « Tu perds ici dans 3 s » ; à l'étroit, la forme courte : quand elle seule tient au bout de sa flèche, ou nulle part ailleurs. Prise, elle reste jusqu'à la fin du combat : le mot ne change pas deux fois sous les yeux du joueur
    const court = largeur(motCombatCourt(!f.toi, souche, 10), 15) + 8 * e;
    if (!m.courte) {
      const recule = m.recule, long = largeur(motCombat(!f.toi, souche, 10), 15) + 8 * e;
      if (tientLa(m, long, auBout) || !tientLa(m, court, auBout)) { ecrireLa(m, motCombat(!f.toi, souche, f.secondes), long, auBout); if (m.montree || textes >= TEXTES_MAX) return; m.recule = recule; }
      m.courte = true; m.posee = false;
    }
    ecrireLa(m, motCombatCourt(!f.toi, souche, f.secondes), court, auBout);
  }
  // un texte de `long` px a-t-il sa place où est ce mot, ou à l'une des siennes, sans la chercher plus loin ?
  function tientLa(m, long, places) {
    m.l = long; m.ecart = ECART_CONTACT; nSouhaits = 0; places(m); let la = m.posee && m.echelle === camera.echelle && libre(m, m.ax + m.dx, m.ay + m.dy);
    for (let k = 0; !la && k < nSouhaits; k++) la = vaut(m, k); m.l = m.avant; return la;
  }
  // un mot court et sa place, d'abord celles de `places` ; il cède aussitôt, sans attendre sa seconde, à une flèche, à la croix d'un bras, et, celui du combat, à « Bras coupé » ; celui d'un autre bras, à tous deux (241 a)
  function ecrireLa(m, texte, long, places) {
    const sous = (x, y, l, h) => Math.abs(x - m.ax - m.dx) < (l + m.avant) / 2 && Math.abs(y - m.ay - m.dy) < (h + m.h) / 2; let la = false;
    for (let k = 0; k < marques.length; k++) { const q = marques[k]; if ((q.genre === 'combat' || (q.genre === 'brasCoupe' && m.genre === 'perte') || efface(m, q)) && q.demandee && q.montree && sous(q.x, q.y, q.l, q.h)) m.posee = false; }
    if (textes < TEXTES_MAX) {
      if (m.recule < 1) la = poserCompte(m, texte, long, places, ECART_CONTACT);
      if (!la) la = m.recule === 1 ? poserCompte(m, texte, long, places, PRES_SIGNE) : m.recule === 0 && reculer(m, texte, long, places);
      if (!la && m.recule === 1 && m.posee) { m.posee = false; la = poserCompte(m, texte, long, places, PRES_SIGNE); }   // déjà loin, et un contact naît là : il en repart à la même image
    }
    m.montree = la; if (la) { textes++; if (m.proche) textesPres++; } else m.posee = false; m.cede = true;
  }
  // (241) un signe et son mot, là où il tient, sinon plus loin d'un contact, et un fil l'y mène ; faux, et rien ne se montre, sans place pour ce mot
  function dire(o, texte, long, places) {
    let la = false;
    if (textes < TEXTES_MAX) {
      if (o.recule < 1 && !serre(o)) la = poserCompte(o, texte, long, places, ECART_CONTACT);
      if (!la) la = (o.recule === 1 && poserCompte(o, texte, long, places, PRES_SIGNE)) || reculer(o, texte, long, places);   // déjà loin, et un contact naît là : il en repart à la même image
    }
    if (!la) { o.recule = 0; o.posee = false; o.montree = false; o.texte = null; } return la;
  }
  const longueur = texte => largeur(texte, 15) + 8 * e;
  // (228 a) « Bras coupé », à la croix d'un bras coupé de ton cœur, tant qu'il l'est (arret.js, rompu) : un seul à la fois, celui de la plus grosse part ; les autres gardent leur croix.
  // (238 d) Aucun Appel coupé à dire : la croix d'une rupture le porte, tant que sa part est détachée (croix-coupe.js) ; d'abord celle que le joueur vient de demander (montrer-part.js). Pour le joueur c'est la même chose et le même geste : relier
  const aLaCroix = o => { const g = (DEMI_CROIX + 3) * e + o.l / 2, h = (DEMI_CROIX + 2) * e + o.h / 2; souhaiter(g, 0); souhaiter(-g, 0); souhaiter(0, -h); souhaiter(0, h); for (let k = 0; k < 4; k++) souhaiter(k % 2 === 0 ? 0.6 * g : -0.6 * g, k < 2 ? -h : h); };
  function sousPanneau(x, y) { const R = reserves.t; for (let k = 0; k < panneaux; k++) if (Math.abs(x - R[4 * k]) < R[4 * k + 2] / 2 && Math.abs(y - R[4 * k + 1]) < R[4 * k + 3] / 2) return true; return false; }
  function motDuBras() {
    // (T2b-18) d'abord la croix que le joueur vient de demander, celle d'un Appel ou d'une rupture ; hors de l'écran, celle qu'il voit
    const L = modele.services, X = modele.ruptures, M = modele.montree ?? null, voulu = M !== null && tic <= M.jusqua ? M.numero : -1; let q = null, c = null, gros = 0;
    for (let k = 0; k < X.length; k++) { const o = X[k]; if (o.coupe !== true || o.montree !== true) continue; ecran(o.x, o.y, p); if (!dehors(p.x, p.y, 0, 0) && !sousPanneau(p.x, p.y)) c = o; }
    for (let k = 0; c === null && k < L.length; k++) { const f = L[k].coupe ?? null; if (f === null || L[k].rompu !== true) continue; ecran(f.x, f.y, p); if (dehors(p.x, p.y, 0, 0) || sousPanneau(p.x, p.y)) continue; const n = L[k].numero === voulu ? Infinity : f.masse * (L[k].numero === porteur ? AVANCE_BRAS : 1); if (q === null || n > gros) { gros = n; q = L[k]; } }
    porteur = q === null ? -1 : q.numero; if (q !== null) { porteuse = null; ecrireCoupe(CLE_COUPE + q.numero, q.numero, q.coupe.x, q.coupe.y); return; }
    if (c === null) for (let k = 0; k < X.length; k++) { const o = X[k]; if (o.coupe !== true) continue; ecran(o.x, o.y, p); if (dehors(p.x, p.y, 0, 0) || sousPanneau(p.x, p.y)) continue; const n = o.masse * (o === porteuse ? AVANCE_BRAS : 1); if (c === null || n > gros) { gros = n; c = o; } }
    porteuse = c; if (c !== null) ecrireCoupe(CLE_CROIX + c.y * vue.W + c.x, -1, c.x, c.y);
  }
  function ecrireCoupe(cle, numero, x, y) {
    const m = demander('brasCoupe', cle, 'mot', x, y); if (m === null) return;
    m.numero = numero; m.fidele = true; m.cede = false; m.couleur = C.orange; m.h = 18 * e; ecrireLa(m, MOT_BRAS_COUPE, largeur(MOT_BRAS_COUPE, 15) + 8 * e, aLaCroix);
  }
  // ce qui est fait, de 0 à 1, d'un tour commencé à l'heure `t` : il dure PIVOT secondes de l'écran
  const fait = t => { const u = (heure - t) / PIVOT; return u >= 0 && u < 1 ? u * u * (3 - 2 * u) : 1; };
  const parLePlusCourt = d => d - TAU * Math.floor(d / TAU + 0.5);
  // (216 a) elle va à sa nouvelle place autour du contact, sa pointe vers lui ; chez l'autre camp, c'est un demi-tour. Partie en chemin, elle repart d'où elle est dessinée
  function partir(o) {
    const x = o.vx - o.wx, y = o.vy - o.wy; o.va = true; o.parti = heure; o.cx = o.wx; o.cy = o.wy; o.ou = Math.atan2(y, x); o.arc = parLePlusCourt(Math.atan2(o.dy, o.dx) - o.ou); o.loin = Math.hypot(x, y); o.vers = Math.hypot(o.dx, o.dy) / camera.echelle;
    o.de = o.angle; o.tour = parLePlusCourt(o.vise * TAU / SENS_X.length - o.angle - o.arc) + o.arc;
  }
  // où elle est dessinée, à cette image
  function cheminer(o) {
    if (o.va) { const u = fait(o.parti), a = o.ou + o.arc * u, d = (o.loin + (o.vers - o.loin) * u) * camera.echelle; ecran(o.cx, o.cy, p); o.tx = p.x + d * Math.cos(a); o.ty = p.y + d * Math.sin(a); o.angle = o.de + o.tour * u; o.va = u < 1; }
    if (!o.va) { o.tx = o.x; o.ty = o.y; o.angle = o.vise * TAU / SENS_X.length; }
    o.vx = o.wx + (o.tx - o.ax) / camera.echelle; o.vy = o.wy + (o.ty - o.ay) / camera.echelle;
  }

  // ---------------------------------------------------------------- Azur : ce qu'elle annonce, là où ça tombera ; sa coupe, sur la cellule d'elle qui la porte (215 d)
  // la largeur d'un texte à `taille` px, mesurée une fois sur la toile (à 15 px) ; sans toile, celle des autres mots de la carte
  function largeur(texte, taille) {
    let l = largeurs.get(texte);
    if (l === undefined) { if (toile !== null) { toile.font = '700 15px system-ui, sans-serif'; police = 0; } l = toile?.measureText?.(insecable(texte))?.width ?? largeurTexte(texte) - 8; largeurs.set(texte, l); }
    return l * taille / 15 * e;
  }
  // le signe à l'aplomb de l'endroit visé, son texte à droite ou à gauche ; de plus en plus loin au-dessus, puis au-dessous
  function aplomb(o) { nSouhaits = 0; const t = o.l / 2 - o.large; for (let k = 1; k < 16; k++) for (let c = 0; c < 4; c++) souhaiter(c % 2 === 0 ? t : -t, (c < 2 ? -1 : 1) * (o.demi + 6 * k * e)); }
  // ce qui t'attend, et dans combien : d'abord sa coupe et le sort de ton cœur, puis sa Morsure, qu'on pare aussi ; − 1, pas de signe
  const force = l => (l.decompte < 0 ? -1 : (l.genre === G.coupeEtrangere && Math.abs(l.cible) <= JOUEUR) || (l.genre === G.sort && l.cible === JOUEUR) ? 0 : l.genre === G.morsure && l.cible === JOUEUR ? 1 : -1);
  const SIGNES_DATES = new Map([[G.coupeEtrangere, 'coupeAzur'], [G.sort, 'sortAzur'], [G.morsure, 'morsureAzur']]);
  // une épingle d'elle se reconnaît à son geste et à sa cellule : son rang au champ 24 change quand une autre s'en va
  const cleDe = l => 100000 * l.genre + l.y * vue.W + l.x;
  function annoncer(l, ecrite) {
    const o = demander(SIGNES_DATES.get(l.genre), cleDe(l), l.genre === G.coupeEtrangere ? 'ciseaux' : 'machoires', l.x, l.y);
    if (o === null) return;
    const s = Math.ceil(l.decompte / 10); o.azur = true; o.fidele = true; o.couleur = C.rouge; o.org = l.org; o.r = 11 * e; o.part = l.decompte / ANNONCE; o.demi = o.large = demiPastille(o.r, true, o.part, e); o.h = 2 * o.demi; o.pres = o.r + 5 * e;
    // la phrase quand elle a une place, sinon « coupe : 3 s », jusqu'à la fin du compte ; les autres n'ont que leur anneau (208 b, 1)
    for (let essais = 0; essais < 2; essais++) {
      o.ecrite = ecrite && !o.courte; o.texte = o.ecrite ? motCoupe(soucheDe(vue, l.org), s) : ecrite ? motCoupeCourt(s) : null;
      if (essais > 0) o.avant = o.l;
      o.l = 2 * o.large + (o.texte === null ? 0 : largeur(o.texte, 15) + 14 * e); aplomb(o); placer(o);
      if (o.montree || !o.ecrite) break;
      o.courte = true;
    }
    retenir(o);
  }
  function azurAnnonce(quoi) {
    epinglesRivales(vue, annonces); let n = 0;
    for (let r = 0; r < annonces.n; r++) { const l = annonces.lignes[r]; if (force(l) !== quoi) continue; let k = n++; while (k > 0 && annonces.lignes[rangs[k - 1]].decompte > l.decompte) { rangs[k] = rangs[k - 1]; k--; } rangs[k] = r; }
    let dite = false;
    for (let k = 0; k < n; k++) { const l = annonces.lignes[rangs[k]], coupe = l.genre === G.coupeEtrangere; annoncer(l, coupe && !dite); dite = dite || coupe; }
    if (quoi === 1) venue();   // (258 b) après ce qu'elle annonce avec un compte
  }
  // ---------------------------------------------------------------- son cœur (241 c) : un losange ; pressé, une part dorée par seconde l'entoure, avec son mot
  // (260 a, 4) Il est toujours sur son cœur même, le premier posé et le dernier tracé, à toute image où ce cœur est à l'écran, hors d'un panneau : ce sont les gouttes (ecarter-gouttes.js), les flèches et
  // les mots, le sien compris, qui s'écartent. Forme d'avant (241 c, 249 a, 4) : une épingle à toi, un petit flocon ou un contact l'envoyait à 60 px de là, au bout d'un fil ; les deux joueurs neufs de
  // T2b-2 l'ont visé, et l'un a coupé neuf fois du mauvais côté. Il est la seule image de son cœur : sa place parmi les trois signes d'un contact lui est gardée (poser)
  let lui = null, motMis = false;     // son losange, à cette image ; son mot est déjà posé, ou n'a pas eu de place
  const ageDit = () => coeurAzur(vue) < 0 && perdu() && premiere(CLE_PERDU);
  const age = () => Math.max(1, Math.floor((vue.tic - vuAu) / 10));
  const pressee = () => sePresse(vue, modele.pression);
  function losange() {
    const i = coeurAzur(vue), W = vue.W; motMis = false; lui = null; if (i < 0 && !perdu()) return;
    lui = i >= 0 ? demander('coeurAzur', CLE_LUI, 'coeur', i % W, (i - i % W) / W) : demander('coeurPerdu', CLE_LUI, 'creux', scene.azur.wx, scene.azur.wy); if (lui === null) return;   // (238 a) sorti de ta vue : le même, évidé, là où tu l'as vu en dernier
    const o = lui; o.azur = true; o.couleur = C.bleu; o.r = 8.5 * e; o.pres = 1; o.demi = o.large = demiDuCoeur(e, pressee()); o.l = o.h = 2 * o.demi; o.dx = o.dy = 0; o.x = o.ax; o.y = o.ay; o.posee = true;
    o.montree = !dehors(o.x, o.y, 0, 0) && !sousPanneau(o.x, o.y); o.proche = o.montree && proche(o.x, o.y, o.l, o.h); if (o.proche && !gardee) pres++;
  }
  // son mot, à côté de lui, puis plus loin, et un fil l'y mène : dans combien de temps il est à ta merci, ou depuis quand tu ne le vois plus. Sans place, il se tait, et les parts avec lui
  function motDeLui() {
    if (motMis || lui === null || !lui.montree) return; motMis = true; const vu = coeurAzur(vue) >= 0, q = modele.pression; if (vu && !pressee()) return;
    const s = age(), texte = vu ? motMerci(q) : motAge(s); if (texte === null) return; const o = demander('motCoeur', CLE_PERDU, 'mot', lui.wx, lui.wy); if (o === null) return;
    o.azur = true; o.couleur = vu ? C.or : C.blanc; o.h = 18 * e; o.vide = lui.demi; bord = lui.demi + 3 * e; ecrireLa(o, texte, longueur(vu ? texte : motAge(s < 10 ? 8 : s < 100 ? 88 : 888)), autour);
    if (vu && o.montree) { lui.compte = q.compte; lui.pas = q.pas; }
  }
  // ---------------------------------------------------------------- d'où il mange (249 a, 3) : « Azur mange ici », au flocon que tu vois ou dans le cercle pâle de celui que tu sens, le plus proche de son cœur d'abord
  const tables = Array.from({ length: RF_LIGNES }, () => ({ numero: 0, x: 0.5, y: 0.5, r: 0.5, d: 0.5, vu: false })); let nTables = 0;
  const soucheMange = () => soucheDe(vue, vue.proprio[coeurAzur(vue)]);
  function lireTables() {
    lireVenue(); nTables = 0; const R = vue.repasFlocons, i = coeurAzur(vue); if (R === undefined || i < 0) return;
    for (let b = 0; b < RF_LIGNES * RF_LARGEUR; b += RF_LARGEUR) {
      const q = tables[nTables]; q.numero = R[b + RF_NUMERO] - 1; if (q.numero < 0 || !placeDe(q)) continue; if (q.numero === lieuVenue.numero) continue; q.d = Math.hypot(q.x - i % vue.W, q.y - (i - i % vue.W) / vue.W);
      let k = nTables++; while (k > 0 && tables[k - 1].d > q.d) { tables[k] = tables[k - 1]; k--; } tables[k] = q;
    }
  }
  // où est ce flocon : celui que tu vois, sinon sa tache ; `r`, son rayon à l'écran ; faux, ni l'un ni l'autre
  function placeDe(q) {
    const V = vue.gisements, T = vue.taches; q.vu = true;
    for (let b = 0; b < GI_LIGNES * GI_LARGEUR; b += GI_LARGEUR) if (V[b + GI_NUMERO] === q.numero) { q.x = V[b + GI_X]; q.y = V[b + GI_Y]; q.r = 0; for (let k = 0; k < scene.flocons.length; k++) if (scene.flocons[k].numero === q.numero) q.r = scene.flocons[k].r; return true; }
    q.vu = false; for (let b = 0; b < TA_LIGNES * TA_LARGEUR; b += TA_LARGEUR) if (T[b + TA_NUMERO] === q.numero) { q.x = T[b + TA_CX]; q.y = T[b + TA_CY]; q.r = T[b + TA_RAYON] * camera.echelle; return true; }
    return false;
  }
  // un flocon senti : au milieu de son cercle, puis plus haut ou plus bas ; un flocon vu, que rien ne couvre : au-dessous de lui, au-dessus, puis à côté
  const aTable = o => { for (let k = 0; k < 5; k++) souhaiter(0, (k % 2 === 0 ? 0.5 : -0.5) * Math.ceil(k / 2) * o.vide / 1.5); const v = o.vide + 3 * e + o.h / 2, g = o.vide + 5 * e + o.l / 2; souhaiter(0, v); souhaiter(0, -v); souhaiter(g, 0); souhaiter(-g, 0); };
  // (206 f) un mot qui dure tient en place : gêné, il se tait et garde la sienne une seconde ; après, il en prend une autre
  function enPlace(o, texte, long, places) {
    const tenait = o.posee && o.echelle === camera.echelle, dx = o.dx, dy = o.dy, recule = o.recule, depuis = o.depuis; ecrireLa(o, texte, long, places); if (!tenait || (o.montree && o.dx === dx && o.dy === dy)) return;
    const des = depuis < 0 || depuis > tic ? tic : depuis; if (tic - des >= PATIENCE) return;
    if (o.montree) { textes--; if (o.proche) textesPres--; } o.montree = false; o.posee = true; o.dx = dx; o.dy = dy; o.recule = recule; o.depuis = des;
  }
  // (247) `neufs` : le plus proche de son cœur, la première fois ; les autres, et lui ensuite, au rang de ce qui dure
  function mange(neufs) {
    for (let k = 0; k < nTables; k++) {
      const q = tables[k]; if ((k === 0 && premiere(CLE_MANGE + q.numero)) !== neufs) continue;
      const o = demander('mange', CLE_MANGE + q.numero, 'mot', q.x, q.y), texte = motMange(soucheMange()); if (o === null) return;
      auFlocon(o, q, texte);
    }
  }
  function auFlocon(o, q, texte) { o.numero = q.numero; o.azur = true; o.fidele = true; o.couleur = C.bleu; o.h = 18 * e; o.vide = q.r; o.cercle = !q.vu; enPlace(o, texte, longueur(texte), aTable); }
  // (décision 258 b) sous un objectif de stock, là où elle vient, ou ce qu'elle mange, tant que la dernière ligne du carnet qui l'a dit est vraie (venues-rivale.js) : un mot, au rang de ce qui coûte ; où il est posé, « Azur mange ici » se tait
  const lieuVenue = { numero: -1, x: 0, y: 0, r: 0.5, vu: false };
  function lireVenue() { const i = modele.venues?.ici, q = lieuVenue; q.numero = i !== undefined ? i.numero : -1; if (q.numero >= 0 && !placeDe(q)) q.numero = -1; }
  function venue() {
    const q = lieuVenue; if (q.numero < 0) return; const i = modele.venues.ici, o = demander('venue', CLE_VENUE + q.numero, 'mot', q.x, q.y); if (o !== null) auFlocon(o, q, motVenue(i.souche, i.mange));
  }
  // (260 d) la plaie d'une coupe : dans combien elle se ferme, au milieu de son sol haché, sinon à côté ; le mot court, et il le reste, là où le long ne tient plus près d'elle, ou prendrait plus d'un quart de l'écran (au téléphone)
  const PART_PLAIE = 4, plaies = creerPlaies(), dansPlaie = fin => Math.max(1, Math.ceil((fin - tic) / 10));
  function motsPlaies() {
    for (let k = 0; k < plaies.n; k++) {
      const q = plaies.lignes[k], o = demander('plaie', CLE_PLAIE + q.fin, 'mot', q.x, q.y), s = dansPlaie(q.fin), court = motPlaieCourt(s), entier = motPlaie(s); if (o === null) return;
      o.fidele = true; o.couleur = C.plaie; o.h = 18 * e; o.vide = 2.5 * camera.echelle; const long = longueur(entier); if (long > camera.largeurEcran / PART_PLAIE || (!o.courte && !tientLa(o, long, aTable))) o.courte = true;
      if (o.courte) enPlace(o, court, longueur(court), aTable); else enPlace(o, entier, long, aTable);
    }
  }
  function plaieSous(x, y) { if (plaies.n === 0) return null; const w = versMonde(camera, x, y), u = Math.floor(w.x), v = Math.floor(w.y); return u >= 0 && u < vue.W && plaies.cases.t.subarray(0, plaies.cases.n).includes(v * vue.W + u) ? phrasePlaie(dansPlaie(finPlaie(vue, u, v))) : null; }
  // (251 b) son cercle, de l'encre de ce mot, et jamais sans lui : seul, même une fois son mot dit, il se lisait « flocon vide » (un lecteur et demi sur quatre le comprenait). Formes d'avant : un vert pâle, dès que son cœur mangeait là (246), puis une fois le mot dit dans la partie (249 a)
  function cercler(ctx, o) { for (let k = 0; k < 2; k++) { ctx.strokeStyle = k === 0 ? C.noir : o.couleur; ctx.lineWidth = (k === 0 ? 4 : 1.8) * e; ctx.beginPath(); ctx.arc(o.ax, o.ay, o.vide, 0, TAU); ctx.stroke(); } }
  // la souris le dit là où il serait, avec ou sans place pour le mot
  function cercleSous(x, y) { for (let k = 0; k < nTables; k++) { const q = tables[k]; ecran(q.x, q.y, p); if (!q.vu && Math.hypot(x - p.x, y - p.y) <= q.r) return phraseMange(soucheMange()); } return null; }
  // une marque sur sa case même : un cœur, une épingle. Elle n'en bouge pas ; un panneau, ou un signe plus fort, la cache
  // (237 b) une épingle d'elle : la croix d'un corps coupé passe avant elle, et son mot reste à la souris
  function planterLa(o, dx) { if (planter(o, -o.demi, dx) && surCroix(o.x, o.y, o.l, o.h)) o.montree = false; return o.montree; }
  function planter(o, dy, dx = 0) {
    o.dx = dx; o.dy = dy; o.x = o.ax + dx; o.y = o.ay + dy; o.posee = true; o.montree = !dehors(o.x, o.y, o.l, o.h) && !touche(o, o.x, o.y, panneaux);
    for (let k = 0; o.montree && k < marques.length; k++) { const q = marques[k]; if (q !== o && q.demandee && q.montree && Math.abs(o.x - q.x) < (o.l + q.l) / 2 && Math.abs(o.y - q.y) < (o.h + q.h) / 2) o.montree = false; }
    if (o.montree) o.proche = proche(o.x, o.y, o.l, o.h); return o.montree;
  }
  // ce qu'elle annonce sans mot sur la carte (ecran-j2.js) : un raid et un Troc gardent le leur, et ce qui n'est pas pour toi
  const muet = l => l.genre <= G.appelFlair || l.genre === G.poussee || l.genre === G.coupeEtrangere || ((l.genre === G.sort || l.genre === G.morsure) && l.cible === JOUEUR);
  // (219 d) un ordre d'elle : ton épingle, en bleu, sa pointe sur la case (232 d), qu'elle ait faim ou non (241 c). (238 c) la tienne est là : la sienne se met à côté, la tête en haut, du
  // côté où est sa case, et un fil l'y mène ; elle garde son côté. Sans place, elle se tait : le toucher la dit encore. Forme d'avant : renversée, sous la case
  function mienne(x, y) { for (let k = 0; k < scene.epingles.length; k++) { const q = scene.epingles[k]; if (Math.abs(q.x - x) < 2 * RAYON_TETE + 2 && Math.abs(q.y - y) < SOMMET_EPINGLE + 2) return q; } return null; }
  function epingler(l) {
    const o = demander('ordreAzur', CLE_ORDRE + cleDe(l), 'epingle', l.x, l.y); if (o === null) return;
    o.azur = o.cede = true; o.couleur = C.bleu; o.r = LARGE_ORDRE / 2; o.demi = HAUT_ORDRE / 2; o.l = LARGE_ORDRE; o.h = HAUT_ORDRE; const la = mienne(o.ax, o.ay), cote = la === null ? 0 : (o.dx !== 0 ? o.dx > 0 : o.ax >= la.x) ? 1 : -1; let mis = false; o.montree = false; if (la === null) mis = planterLa(o, 0);
    for (let k = 1; la !== null && !mis && k <= 4; k++) { const x = la.x + (k % 2 === 1 ? cote : -cote) * Math.ceil(k / 2) * PAS_EPINGLE; mis = mienne(x, o.ay) === null && planterLa(o, x - o.ax); }
    retenir(o);
  }
  // là où elle vient manger d'abord, puis ses autres ordres ; et ses seconds cœurs
  function azur() {
    if (!pressee()) motDeLui(); secondsAzur();
    for (let quoi = 0; quoi < 2; quoi++) {
      epinglesRivales(vue, annonces);
      for (let r = 0; r < annonces.n; r++) { const l = annonces.lignes[r], faim = vientMangerLa(vue, l, soucheDe(vue, l.org)); if (faim === (quoi === 0) && (faim || (force(l) < 0 && muet(l)))) epingler(l); }
    }
  }

  // ---------------------------------------------------------------- une part coupée de son cœur, et le second cœur qui y naît (T2b-5 ; décision 203 d)
  const surPlace = o => { const t = o.l / 2 - o.large, g = 6 * e + o.l / 2, v = 6 * e + 2 * o.demi; souhaiter(t, 0); souhaiter(-t, 0); souhaiter(g + o.large, 0); souhaiter(-g - o.large, 0); souhaiter(t, -v); souhaiter(-t, -v); souhaiter(t, v); souhaiter(-t, v); };
  function pastilleDe(o, azur, couleur, part) { o.azur = o.cede = azur; o.couleur = couleur; o.r = 8.5 * e; o.part = part; o.demi = o.large = demiPastille(o.r, azur, part, e); o.l = o.h = 2 * o.demi; }
  const partDe = o => { const L = modele.parts; for (let k = 0; k < L.length; k++) if (L[k].numero === o.numero) return L[k]; return null; };
  // (238 b, 241) celles qui attendent leur cœur, la plus pressée d'abord, dès le début, avec leur mot : la sienne en bleu, la tienne en jaune. Ce qui a fini se tait. Formes d'avant : grise, muette
  // jusqu'à ses dix dernières secondes, puis trois secondes de son cœur barré
  // (247) `mienne` : celles d'Azur, un compte à rebours, devant les bras arrêtés mais après ton Appel qui s'éteint (il a un temps aussi, et c'est le tien) ; la tienne, après les bras
  function parts(mienne) {
    const L = modele.parts; let n = 0;
    for (let r = 0; r < L.length && n < presses.length; r++) { if (L[r].fin !== '' || L[r].mien !== mienne) continue; let k = n++; while (k > 0 && L[presses[k - 1]].part > L[r].part) { presses[k] = presses[k - 1]; k--; } presses[k] = r; }
    for (let k = 0; k < n; k++) {
      const q = L[presses[k]], o = demander('part', 2000 + q.numero % 900, 'creux', q.x, q.y); if (o === null) return;
      o.numero = q.numero; o.org = q.org; pastilleDe(o, !q.mien, q.mien ? C.or : C.bleu, q.part); o.pres = o.large + 4 * e; o.chezElle = true; const souche = q.mien ? 0 : soucheDe(vue, q.org), s = Math.max(1, q.secondes);
      if (q.mien) { if (!dire(o, motMonSecond(s), longueur(motMonSecond(18)), surPlace)) continue; }
      else {
        if (q.touche) dire(o, MOT_CONTACT, longueur(MOT_CONTACT), surPlace); else if (o.courte || !dire(o, motSecond(souche, s), longueur(motSecond(souche, 18)), surPlace)) o.courte = dire(o, motSecondCourt(s), longueur(motSecondCourt(18)), surPlace);
        if (!o.montree) continue;
      }
      retenir(o);
    }
  }
  function secondIci(cle, x, y, rang, org) { const o = demander('secondAzur', cle, 'coeur', x, y); if (o === null) return; o.rang = rang; o.org = org; pastilleDe(o, true, C.bleu, -1); planter(o, 0); retenir(o); }
  // (232 d) le signe d'un cœur d'elle, plein, sur sa place : au toucher, lequel c'est ; `rang` 1 : son vrai cœur mort, celui-ci compte. Forme d'avant : un cœur creux, que porte maintenant son cœur vu plus tôt
  function secondsAzur() {
    for (let k = 0; k < modele.nes.length; k++) { const q = modele.nes[k]; secondIci(CLE_SECOND + q.y * vue.W + q.x, q.x, q.y, q.compte ? 1 : 0, q.org); }
    for (let k = 0; k < modele.parts.length; k++) { const q = modele.parts[k]; if (q.fin === 'ne') secondIci(CLE_SECOND + q.y * vue.W + q.x, q.x, q.y, 0, q.org); }
  }
  // (241 b) le tien, avec son nom ; forme d'avant : le cœur creux, muet
  // (247) un état durable : sans place pour son mot, son signe reste, là où il est (forme d'avant, 241 : rien). `neufs` : ceux qui se disent pour la première fois, puis les autres
  function secondsCoeurs(neufs) {
    const T = vue.coeurs;
    for (let r = 0; r < CO_LIGNES; r++) {
      const b = r * CO_LARGEUR; if (T[b + CO_X] < 0 || !second(r) || premiere(CLE_MIEN + r) !== neufs) continue; const o = demander('secondCoeur', CLE_MIEN + r, 'creux', T[b + CO_X], T[b + CO_Y]); if (o === null) return;
      pastilleDe(o, false, C.or, -1); o.pres = o.large + 4 * e; o.chezElle = true; const { posee, dx, dy, avant, recule } = o;
      if (!dire(o, MOT_SECOND, longueur(MOT_SECOND), surPlace)) { Object.assign(o, { posee, dx, dy, avant, recule }); poserCompte(o, null, 0, surPlace, ECART_CONTACT); } retenir(o);
    }
  }

  // ---------------------------------------------------------------- tes bras : ce qui les arrête, à côté de la tête de leur épingle
  // (245 d) les têtes de tes épingles montrent leur numéro ; pendant qu'une Route ou un Relier se pose, ses jalons ont les seuls chiffres de la carte (numeros.js)
  const numeros = () => scene.numeros !== NUMEROS.esquisse;
  const causeDe = o => { const A = modele.causes; for (let k = 0; A !== undefined && k < A.length; k++) if (A[k].numero === o.numero) return A[k]; return null; };
  const arretDe = o => { const A = modele.arrets; for (let k = 0; k < A.length; k++) if (A[k].numero === o.numero) return A[k]; return null; };
  // (208 b, 1) il s'éteint dans dix secondes au plus ; une Morsure n'a rien d'autre à montrer
  const finit = o => o.dans !== null && o.dans <= DERNIERES;
  // (241 a) l'état qu'il dit, un seul, le premier vrai : coupé, sa croix le dit, et rien ici ; il s'éteint ; puis ce qu'en sait arret.js, passé un pouls ; null, rien. `tu` : il s'use, et le mot du combat le dit déjà ; dix secondes d'arrêt au plus
  const etatDe = o => (o.type === TYPE_MORSURE ? (finit(o) ? 'finit' : null) : (o.coupe ?? null) !== null && o.rompu === true ? null : finit(o) ? 'finit' : causeDe(o)?.mot ?? null);
  // le mot d'un combat est là, et lui ou ce combat est à moins de six cases de cette cellule
  function presDuCombat(x, y) { if (leDit === null || !leDit.montree) return false; ecran(x, y, p); return Math.hypot(x - leDit.wx, y - leDit.wy) < PRES_SIGNE || Math.hypot(Math.max(0, Math.abs(leDit.x - p.x) - leDit.l / 2), Math.max(0, Math.abs(leDit.y - p.y) - leDit.h / 2)) < PRES_SIGNE * camera.echelle; }
  // (T2b-18) il ne revient qu'un pouls après la fin de ce mot : un combat s'ouvre et se ferme, et le mot du bras paraissait moins de deux secondes une fois sur quatre
  const combatDit = new Map();     // par épingle : quand le mot d'un combat a parlé pour elle en dernier
  function tu(o, etat) {
    if (etat !== 'usure' || tic - causeDe(o).depuis >= COMBAT_PARLE) return false;
    if (presDuCombat(o.x1, o.y1) || presDuCombat(o.x0, o.y0)) { combatDit.set(o.numero, tic); return true; }
    const t = combatDit.get(o.numero) ?? -POULS; return tic >= t && tic - t < POULS;
  }
  let tete = 0;
  // à droite de la tête de son épingle, à gauche, ou au-dessus
  const cotes = o => { const g = tete + 3 + o.l / 2, t = o.large > 0 ? o.l / 2 - o.large : 0, h = tete + 3 + (o.large > 0 ? o.demi : o.h / 2); souhaiter(g, 0); souhaiter(-g, 0); souhaiter(t, -h); if (t > 0) souhaiter(-t, -h); };
  // (241 a) son tour, trois places au plus : 0, son mot n'a pas eu un pouls à l'écran ; 1, il est lu, et il y est ; 2, il est lu, et un texte plus pressé l'a ôté ; 3, il a laissé sa place à un bras qui n'avait pas parlé : pour la même cause, il ne revient qu'après dix secondes, après tous les autres mots, si une place est libre (247) ; plus tôt, la carte clignoterait. Sa marque s'en va avec son état : un bras reparti, puis arrêté, recommence
  function tourDe(q, etat) { for (let k = 0; k < marques.length; k++) { const o = marques[k]; if (o.cle === 1000 + q.numero) return o.etat !== etat || o.lus < MOT_LU ? 0 : o.dit ? 3 : o.montree ? 1 : 2; } return 0; }
  const mis = new Set(); let neuf = false;     // les bras déjà vus à cette image ; un mot neuf vient d'y prendre une place
  // les bras de l'état ETATS[rang] dont c'est le tour ; ceux qui s'éteignent, le plus pressé d'abord
  function bras(rang, tour = -1) {
    const L = modele.services; let n = 0;
    for (let r = 0; r < L.length && n < presses.length; r++) { const etat = etatDe(L[r]); if (etat !== ETATS[rang] || (tour >= 0 && (mis.has(L[r].numero) || tourDe(L[r], etat) !== tour))) continue; let k = n++; while (rang === 0 && k > 0 && L[presses[k - 1]].dans > L[r].dans) { presses[k] = presses[k - 1]; k--; } presses[k] = r; }
    for (let k = 0; k < n; k++) {
      const q = L[presses[k]], mord = q.type === TYPE_MORSURE, o = demander('bras', 1000 + q.numero, mord ? 'machoires' : 'mot', q.x1, q.y1, q.route ? TETE_JALON * e : TETE_EPINGLE); if (o === null) return;
      const la = o.montree; tete = q.route ? 20 * e : RAYON_TETE + 2 * e; o.numero = q.numero; mis.add(q.numero); if (o.etat !== ETATS[rang]) { o.etat = ETATS[rang]; o.lus = 0; o.dit = false; } o.couleur = rang === 0 ? C.orange : C.or; o.vide = q.route ? RAYON_JALON * e + 1 : RAYON_TETE + 1; if (tu(q, o.etat) || (tour === 3 && tic >= o.ditAu && tic - o.ditAu < RETOUR)) { o.montree = false; continue; }
      if (mord) { mordre(o, q); continue; }
      const f = causeDe(q), texte = rang === 0 ? motExtinction(secondesDe(q.dans)) : motEtat(f, soucheDe(vue, f.motif.org), numeros()); o.fidele = true; o.cede = false; o.h = 18 * e;
      ecrireLa(o, texte, largeur(rang === 0 ? motExtinction(10) : texte, 15) + 8 * e, cotes);
      if (tour === 0 && o.montree && !la) neuf = true; else if (tour === 1 && !o.montree && neuf) { o.dit = true; o.ditAu = tic; } else if (tour === 3 && !o.montree && la) o.ditAu = tic;
    }
  }
  // ta Morsure qui s'éteint : sa gueule dans son anneau, et son mot ; sans place pour lui, rien (241 a)
  function mordre(o, q) {
    o.r = 8.5 * e; o.part = q.dans / DERNIERES; o.demi = o.large = demiPastille(o.r, false, o.part, e); o.h = 2 * o.demi; o.pres = tete + 3 + o.large + 5 * e;
    if (dire(o, motMorsure(secondesDe(q.dans)), largeur(motMorsure(10), 15) + 8 * e, cotes)) retenir(o);
  }

  // ---------------------------------------------------------------- ton cœur : le sucre lui manque
  const affame = r => aFaim(vue.coeurs[r * CO_LARGEUR + CO_TRESOR], vue.bilan[BI_SURPLUS]);
  // (241 b) son mot, à côté de lui : « Peu de sucre » au second pouls, car la moitié des manques ne dure qu'un pouls ; et son départ, dans ses dix dernières secondes, aussitôt. Forme d'avant : une goutte
  let bord = 0;
  const autour = o => { const g = bord + o.l / 2, v = bord + o.h / 2; souhaiter(g, 0); souhaiter(-g, 0); souhaiter(0, -v); souhaiter(0, v); for (let k = 0; k < 4; k++) souhaiter(k % 2 === 0 ? 0.6 * g : -0.6 * g, k < 2 ? -v : v); };
  // 0, rien à dire ; 1, le sucre lui manque depuis un pouls ; 2, il part dans dix secondes au plus
  function faimDe(r) {
    const T = vue.coeurs, b = r * CO_LARGEUR, m = T[b + CO_X] < 0 || (T[b + CO_REPU] & 1) === 1 ? null : marcheDuCoeur(vue, r); if (m === null || m === 0 || m < -1) { manques[r] = -1; return 0; }   // en route, sa flèche le dit
    if (manques[r] < 0 || manques[r] > tic) manques[r] = tic; const depart = m > 0 ? departDuCoeur(vue, r) : -1; return depart >= 0 && depart <= DERNIERES ? 2 : tic - manques[r] < POULS ? 0 : 1;
  }
  // (247) `quoi` 2 : ceux qui partent, un compte qui peut coûter ; 1 : « Peu de sucre », un état durable, que le panneau dit aussi ; `neufs` : la première fois, puis les autres
  function coeurs(quoi, neufs = true) {
    const T = vue.coeurs, part = quoi === 2;
    for (let r = 0; r < CO_LIGNES; r++) {
      if (faimDe(r) !== quoi || (!part && premiere(CLE_FAIM + r) !== neufs)) continue; const b = r * CO_LARGEUR, o = demander('coeur', CLE_FAIM + r, 'mot', T[b + CO_X], T[b + CO_Y]); if (o === null) return;
      let c = 6 * e; for (let k = 0; k < scene.coeurs.length; k++) { const q = scene.coeurs[k]; if (Math.hypot(q.x - o.ax, q.y - o.ay) < 1) c = q.r; } c = Math.max(c, demiCoeur(e));
      const texte = part ? motDepart(Math.max(1, Math.ceil(departDuCoeur(vue, r) / 10))) : MOT_SUCRE; o.rang = r; o.couleur = affame(r) ? C.orange : C.or; o.h = 18 * e; o.vide = c + 1; bord = c + 8; ecrireLa(o, texte, longueur(part ? motDepart(10) : texte), autour);
    }
  }
  const second = r => (vue.coeurs[r * CO_LARGEUR + CO_REPU] & REPU_PROVISOIRE) !== 0;
  const coeur = r => (second(r) ? PHRASE_SECOND : phraseCoeur({ ordre: ordreDuCoeur(vue, r), attend: coeurAttendCorps(vue, r), coupe: coeurCoupe(vue, r), marche: (vue.coeurs[r * CO_LARGEUR + CO_REPU] & 1) === 1 ? null : marcheDuCoeur(vue, r), depart: departDuCoeur(vue, r), gain: rnd(vue.bilan[BI_SURPLUS]), affame: affame(r), libres: jetonsVus(vue).libres }));
  // le cœur sous la souris, ou celui dont la flèche passe là ; null, aucun, ou rien à en dire
  function coeurSous(x, y) {
    let mene = -1;
    for (let r = CO_LIGNES - 1; r >= 0; r--) { const b = r * CO_LARGEUR; if (vue.coeurs[b + CO_X] < 0) continue; ecran(vue.coeurs[b + CO_X], vue.coeurs[b + CO_Y], p); if (Math.hypot(x - p.x, y - p.y) <= 10 * e) return coeur(r); if (scene.fleche && Math.abs(scene.fleche.x0 - p.x) <= 1 && Math.abs(scene.fleche.y0 - p.y) <= 1) mene = r; }
    const f = scene.fleche; if (mene < 0 || !f || !f.trait) return null;
    for (let k = 0; k < f.pas; k++) if (aCote(x, y, f.px[k], f.py[k], f.px[k + 1], f.py[k + 1]) <= 8 * e) return coeur(mene);
    return null;
  }

  // (206 b, 5) le signe de chaque sorte que cette image montre, le même tant qu'il est là : premieres.js en dit la phrase, la première fois. Un bras coupé n'a pas de marque, son
  // trait est tracé avec le ressenti : `coupee` en tient lieu, à sa croix. De même une odeur : la tache la plus proche de ton cœur. Le losange de son cœur en a deux : lui, et ses parts.
  // (218 b) Et le filet de ce qui nourrit son cœur : `repasVu`, à son cœur, tant qu'on le voit manger.
  const rangSigne = o => (o.genre === 'coeur' ? ATTEND : o.genre === 'plaie' ? PLAIE : o.genre === 'bras' && o.nom === 'mot' ? RANGS_BRAS[o.etat] : o.nom === 'mot' ? -1 : o.genre === 'combat' ? (o.azur ? RECULE : AVANCE) : o.genre === 'part' ? NAIT : o.genre === 'coeurPerdu' ? PERDU : o.genre === 'secondCoeur' ? SECOND : o.genre === 'ordreAzur' ? ORDRE : o.genre === 'secondAzur' && o.rang === 0 ? SECOND_AZUR : o.nom === 'machoires' ? (o.azur ? MORD : FINIT) : RANGS[o.nom]);
  function laTache() {
    const T = vue.taches, x = vue.coeurs[CO_X], y = vue.coeurs[CO_Y]; let mieux = Infinity, la = -1; odeur.l = odeur.h = 0;
    for (let b = 0; b < TA_LIGNES * TA_LARGEUR; b += TA_LARGEUR) {
      if (T[b + TA_NUMERO] === VIDE) continue; ecran(T[b + TA_CX], T[b + TA_CY], p); if (dehors(p.x, p.y, 0, 0) || touche(odeur, p.x, p.y, panneaux)) continue;
      const d = T[b + TA_NUMERO] === cles[ODEUR] ? -1 : (T[b + TA_CX] - x) ** 2 + (T[b + TA_CY] - y) ** 2; if (d < mieux) { mieux = d; la = b; }
    }
    if (la < 0) return null;
    odeur.cle = T[la + TA_NUMERO]; odeur.wx = T[la + TA_CX]; odeur.wy = T[la + TA_CY]; odeur.classe = T[la + TA_CLASSE]; odeur.l = odeur.h = 2 * T[la + TA_RAYON] * camera.echelle; ecran(odeur.wx, odeur.wy, p); odeur.x = p.x; odeur.y = p.y;
    const E = vue.epingles; odeur.prise = false; for (let b = 0; b < EP_LIGNES * EP_LARGEUR; b += EP_LARGEUR) if (E[b + EP_NUMERO] !== VIDE && (E[b + EP_X] - odeur.wx) ** 2 + (E[b + EP_Y] - odeur.wy) ** 2 <= T[la + TA_RAYON] ** 2) odeur.prise = true;   // (242 c) ton Appel y est déjà
    return odeur;
  }
  // (249 c, 6) à l'écran, hors des panneaux : `o` y est posé, et rendu ; null sinon
  function ici(o, x, y) { o.wx = x; o.wy = y; o.l = o.h = 0; ecran(x, y, p); if (dehors(p.x, p.y, 0, 0) || touche(o, p.x, p.y, panneaux)) return null; o.x = p.x; o.y = p.y; o.l = o.h = 20 * e; o.cle = y * vue.W + x; return o; }
  // l'enceinte : les murs que la peau dessine en rocher (peau/murs.js) ; la cellule la plus proche de ton cœur, la même tant qu'elle est à l'écran. Un lieu n'en change pas en cours de partie
  // Elle est au milieu d'un pan : « aucun bras n'y passe » ne se dit pas au bord d'une brèche. Suivi de proche en proche, le mur s'y continue des deux côtés, à PAN cellules au moins ; sans pan assez long, toutes comptent
  let enceinte = null, depuisTic = -1;
  let passes = new Int32Array(0), passe8 = 0, suite = new Int32Array(0);   // (204 d) sans rien allouer : `passes`, le dernier passage qui a vu la cellule ; `suite`, celles à suivre
  function auMilieu(dedans, i, W) {
    if (passes.length !== dedans.length) { passes = new Int32Array(dedans.length); suite = new Int32Array(dedans.length); passe8 = 0; }
    const x0 = i % W, y0 = (i - x0) / W; let n = 0, bouts = 0; passe8++; passes[i] = passe8; suite[n++] = i;
    for (let k = 0; k < n; k++) {
      const x = suite[k] % W, y = (suite[k] - x) / W, u = x - x0, v = y - y0; if (Math.max(Math.abs(u), Math.abs(v)) === PAN) { bouts |= 1 << ((Math.round(Math.atan2(v, u) / (Math.PI / 4)) + 8) % 8); continue; }
      for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const q = suite[k] + b * W + a; if (x + a >= 0 && x + a < W && dedans[q] === MUR_INTERIEUR && passes[q] !== passe8) { passes[q] = passe8; suite[n++] = q; } }
    }
    for (let k = 0; k < 8; k++) if ((bouts & (1 << k)) !== 0 && (bouts & ((1 << ((k + 3) % 8)) | (1 << ((k + 4) % 8)) | (1 << ((k + 5) % 8)))) !== 0) return true;   // deux bouts à plus de cent degrés l'un de l'autre, au huitième de tour près
    return false;
  }
  function lEnceinte() {
    const W = vue.W, P = vue.proprio;
    if (enceinte === null || vue.tic < depuisTic || (enceinte.length > 0 && P[enceinte[0]] !== PROPRIO_MUR)) {
      const dedans = masqueMurs(vue); enceinte ??= []; enceinte.length = 0; murVu.cle = -1; for (let i = 0; i < dedans.length; i++) if (dedans[i] === MUR_INTERIEUR) enceinte.push(i);
      let m = 0; for (let k = 0; k < enceinte.length; k++) if (auMilieu(dedans, enceinte[k], W)) { const i = enceinte[k]; enceinte[k] = enceinte[m]; enceinte[m++] = i; } if (m > 0) enceinte.length = m;
    }
    depuisTic = vue.tic; if (murVu.cle >= 0 && ici(murVu, murVu.wx, murVu.wy) !== null) return murVu;
    const cx = vue.coeurs[CO_X], cy = vue.coeurs[CO_Y]; let mieux = Infinity, la = -1; murVu.cle = -1;
    for (let k = 0; k < enceinte.length; k++) { const i = enceinte[k], x = i % W, y = (i - x) / W, d = (x - cx) ** 2 + (y - cy) ** 2; if (d < mieux && ici(murVu, x, y) !== null) { mieux = d; la = i; } }
    return la < 0 ? null : ici(murVu, la % W, (la - la % W) / W);
  }
  // la chair sombre d'une rivale, coupée de son cœur : celle que l'écran nomme (ressenti.js, restes), quand elle se voit, six cellules d'un seul tenant : une miette usait la phrase pour rien ; une part à qui un second cœur est promis a son signe et sa phrase. Montrée dans le gros de la part (chair-vue.js)
  const gros = creerChair();
  function laGrise() { const o = modele.restes.length > 0 ? modele.restes[0] : null; if (o === null || o.compte === true || o.taille < CHAIR_VUE) return null; const i = gros(vue, o.x, o.y), x = i % vue.W; return i < 0 ? null : ici(griseVue, x, (i - x) / vue.W); }
  let gardee = false;
  const premiers = new Array(SIGNES_DITS.length).fill(null), cles = new Float64Array(SIGNES_DITS.length).fill(-1), lieu = () => ({ cle: -1, wx: 0.5, wy: 0.5, x: 0.5, y: 0.5, l: 0.5, h: 0.5, classe: 0, prise: false }), coupee = lieu(), odeur = lieu(), repasVu = lieu(), murVu = lieu(), griseVue = lieu();
  function lirePremiers() {
    premiers.fill(null);
    for (let i = 0; i < pose.length; i++) { const o = pose[i], k = rangSigne(o); if (o.compte > 0) premiers[PRESSE] = o; if (k < 0) continue; if (premiers[k] === null || o.cle === cles[k]) premiers[k] = o; }
    for (let i = 0; i < modele.services.length; i++) { const q = modele.services[i], f = q.coupe ?? null; if (f === null || (premiers[COUPE] !== null && q.numero !== cles[COUPE])) continue; coupee.cle = q.numero; coupee.wx = f.x; coupee.wy = f.y; premiers[COUPE] = coupee; }
    premiers[ODEUR] = laTache(); premiers[MUR] = lEnceinte(); premiers[GRISE] = laGrise();
    const c = filetDit(vue) ? coeurAzur(vue) : -1; if (c >= 0) { repasVu.cle = 1; repasVu.wx = c % vue.W; repasVu.wy = (c - c % vue.W) / vue.W; premiers[SIGNE_REPAS] = repasVu; }
    for (let k = 0; k < cles.length; k++) cles[k] = premiers[k] === null ? -1 : premiers[k].cle;
  }
  function poser(entree) {
    vue = entree.vue; camera = entree.camera; e = entree.d.e > 1 ? entree.d.e : 1; modele = entree.modele; scene = entree.s; const passe = Math.max(0, Math.min(10, vue.tic - tic)); tic = vue.tic; for (let k = 0; k < marques.length; k++) { const o = marques[k]; if (!o.montree) continue; o.lus += passe; const d = o.texte === null ? undefined : durables.get(o.cle); if (d !== undefined) d.lu += passe; } ouverte = entree.feuille ?? null; vuAu = entree.vuAu ?? tic; heure = entree.temps ?? tic / 10; pres = textes = textesPres = 0; ordre.length = 0; pose.length = 0;
    for (let k = 0; k < marques.length; k++) marques[k].demandee = false;
    front.lire(vue); plaies.lire(vue); reserver(entree.s, entree.m, entree.d, entree.mots ?? null, entree.bouts ?? AUCUN_BOUT);
    // (241 c) son cœur est près d'un contact : l'une des trois places est à lui, quel que soit son rang
    { const i = coeurAzur(vue), la = 2 * demiDuCoeur(e, pressee()); gardee = false; if (i >= 0) { ecran(i % vue.W, (i - i % vue.W) / vue.W, ancre); gardee = proche(ancre.x, ancre.y, la, la); } if (gardee) pres = 1; }
    // la dernière image a montré celles-ci : une marque qui naît ne prend pas leur place, sauf celle d'une part dont l'attente vient de finir : son second cœur prend la sienne (241 b)
    for (let k = 0; k < marques.length; k++) { const o = marques[k]; if (!o.montree || (o.genre === 'part' && partDe(o)?.fin !== '')) continue; ancrer(o, o.wx, o.wy); o.x = p.x + o.dx; o.y = p.y - o.oy + o.dy; o.demandee = true; }
    demanderTout();
    for (let k = 0; k < marques.length; k++) { const o = marques[k]; if (o.cle >= 0 && !ordre.includes(o)) { o.cle = -1; o.demandee = false; o.montree = false; o.posee = false; } }
    for (let k = 0; k < ordre.length; k++) if (ordre[k].montree) pose.push(ordre[k]);
    lirePremiers();
    // (163 c) ce que le toucher en lit : un signe ouvre la feuille de ce qu'il nomme (etiquettes.js, SUJETS)
    if (entree.noter) for (let k = 0; k < pose.length; k++) { const o = pose[k]; ancre.x = o.ax; ancre.y = o.ay; if (o.genre === 'brasCoupe') aSonEpingle(o.numero); entree.noter(o.genre === 'brasCoupe' && o.numero < 0 ? 'rupture' : o.genre, o.texte ?? o.nom, o.x, o.y, o.l, o.h, ancre); }
    return pose;
  }
  // un mot ouvre la feuille de l'épingle de son bras, non de la plus proche de sa croix
  function aSonEpingle(numero) { for (let k = 0; k < modele.services.length; k++) { const q = modele.services[k]; if (q.numero !== numero) continue; ecran(q.x1, q.y1, p); placerGoutte(camera, q.x1, q.y1, p); ancre.x = p.x; ancre.y = p.y; } }
  // (T2b-18) trois mots sur la carte, noms de structures compris : « vide » cède le premier, et le cercle en tirets de son flocon reste seul (lentilles.js, à l'image suivante). Il revient quand une place a été libre un pouls entier
  const muets = new Set(MUETS); let plein = -POULS;
  function taireVides(n) { if (n >= TEXTES_MAX) { plein = tic; muets.add('vide'); } else if (tic < plein || tic - plein >= POULS) muets.delete('vide'); }
  // (247) trois mots, servis dans cet ordre : 1, ce qui a un compte à rebours et peut coûter (sa coupe, son sort, son cœur que tu presses, 241 c, sa Morsure, ton cœur qui part) ;
  // 2, « Bras coupé » ; 3, ton Appel qui s'éteint, sa part qui attend un second cœur, le mot d'un bras arrêté, ta part qui attend, puis un état durable la première fois ; 4, le compte d'un combat ; 5, les états durables,
  // puis un mot lu, qui a laissé sa place à un autre bras il y a dix secondes ; puis ce qui n'est qu'à elle, son cœur vu plus tôt et les flocons dont il mange (249 a), et le temps d'une plaie, que ses hachures montrent déjà (260 d) ; 6, « vide ». Les flèches des combats n'ont pas de mot : elles se posent avec le rang 1. Forme d'avant (206 b, 3 ; 228 a) : le compte du combat, puis ton cœur, ton second
  // cœur et ta part, devant les bras
  function demanderTout() {
    losange(); lireTables(); azurAnnonce(0); combats(); if (pressee()) motDeLui(); azurAnnonce(1); coeurs(2);
    motsCourts(); bras(0); parts(false); mis.clear(); neuf = false; for (let tour = 0; tour < 3; tour++) for (let rang = 1; rang < ETATS.length; rang++) bras(rang, tour);
    parts(true); coeurs(1, true); secondsCoeurs(true); if (ageDit()) motDeLui(); mange(true);
    if (apres) motDe(parlee, fleche);
    coeurs(1, false); secondsCoeurs(false); for (let rang = 1; rang < ETATS.length; rang++) bras(rang, 3); azur(); mange(false); motsPlaies();
  }

  // ---------------------------------------------------------------- le tracé
  // le milieu de la pastille : du côté de ce qu'elle nomme, son texte de l'autre
  const milieu = o => (o.large === 0 ? o.x : o.x + (o.dx >= 0 ? -1 : 1) * (o.l / 2 - o.large));
  // le fil d'une marque à ce qu'elle nomme, quand elle a dû s'en écarter
  const file = o => Math.hypot(milieu(o) - o.ax, o.y - o.ay) >= (o.pres > 0 ? o.pres : o.r + 5 * e);
  function fil(ctx, o) {
    if (!file(o)) return; const x1 = milieu(o), d = Math.hypot(x1 - o.ax, o.y - o.ay);
    const x0 = o.ax + (x1 - o.ax) * o.vide / d, y0 = o.ay + (o.y - o.ay) * o.vide / d, x = x1 + (x0 - x1) * o.r / d, y = o.y + (y0 - o.y) * o.r / d, epais = o.ecrite ? 2.5 : 1.5;
    relierA(ctx, x0, y0, x, y, epais, o.couleur, o.vide === 0);
  }
  // (décision 227) ce que les signes de la dernière image tiennent, ajouté à `liste` en boîtes { x, y, l, h } (x, y : un coin) : la pastille et son texte, sa tige, et le trait qu'elle annonce.
  // Le mot du ruban s'écrit avant eux, sous eux : il se met ailleurs
  const tenues = Array.from({ length: 200 }, () => ({ x: 0.5, y: 0.5, l: 0.5, h: 0.5 })); let nTenues = 0;
  function tenue(liste, x, y, l, h) { if (nTenues === tenues.length) return; const b = tenues[nTenues++]; b.x = x - l / 2; b.y = y - h / 2; b.l = l; b.h = h; liste.push(b); }
  function long(liste, x0, y0, x1, y1, c) { const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / c)); for (let k = 0; k <= n; k++) tenue(liste, x0 + (x1 - x0) * k / n, y0 + (y1 - y0) * k / n, c, c); }
  function prises(liste) {
    nTenues = 0; if (vue === null) return liste;
    for (let k = 0; k < pose.length; k++) {
      const o = pose[k];
      // (décision 235) la flèche d'un combat, là où elle est tracée, et le fil à sa cellule ; l'épingle d'Azur, de sa pointe à sa tête
      if (o.genre === 'combat') { const c = o.r * Math.cos(o.angle), s = o.r * Math.sin(o.angle); long(liste, o.tx - c, o.ty - s, o.tx + c, o.ty + s, 1.5 * o.r); if (o.relie && !o.va) long(liste, o.ax, o.ay, o.tx + c, o.ty + s, 8 * e); continue; }
      tenue(liste, o.x, o.y, o.l, o.h); if (o.genre === 'ordreAzur') continue;
      if (o.nom === 'mot') { if (attache(o)) long(liste, lien.x0, lien.y0, lien.x1, lien.y1, 8 * e); } else if (file(o)) long(liste, o.ax, o.ay, milieu(o), o.y, 8 * e);
      if (o.genre === 'coupeAzur' && barree(o)) long(liste, barre.x0, barre.y0, barre.x1, barre.y1, 10 * e);
    }
    if (cadre.l > 0) tenue(liste, cadre.x, cadre.y, cadre.l, cadre.h);   // (T2b-17) et les quatre coins de ce que la phrase du bas désigne
    // (228 a) et la croix de chaque bras coupé, que son mot nomme
    if (scene.ressenti) for (let k = 0; k < scene.ressenti.traits.length; k++) { const q = scene.ressenti.traits[k]; if (q.coupe) tenue(liste, q.xc, q.yc, 2 * DEMI_CROIX * e, 2 * DEMI_CROIX * e); }
    if (scene.ressenti) for (let k = 0; k < scene.ressenti.croix.length; k++) { const q = scene.ressenti.croix[k]; tenue(liste, q.x, q.y, 2 * DEMI_CROIX * e, 2 * DEMI_CROIX * e); }   // (237 b) et celle d'une rupture
    return liste;
  }
  // celui d'un mot, dans `lien`, vrai s'il en faut un : de la queue de sa flèche, du bord de sa croix ou de la tête de son épingle, au bord du mot
  const lien = { x0: 0.5, y0: 0.5, x1: 0.5, y1: 0.5 };
  function attache(o) {
    const x = Math.max(o.x - o.l / 2, Math.min(o.x + o.l / 2, o.ax)), y = Math.max(o.y - o.h / 2, Math.min(o.y + o.h / 2, o.ay)), d = Math.hypot(x - o.ax, y - o.ay), part = o.genre === 'brasCoupe' ? DEMI_CROIX * e : o.vide;
    if (d <= part + 14 * e) return false; lien.x0 = o.ax + (x - o.ax) * part / d; lien.y0 = o.ay + (y - o.ay) * part / d; lien.x1 = x; lien.y1 = y; return true;
  }
  function tenir(ctx, o) { if (attache(o)) relierA(ctx, lien.x0, lien.y0, lien.x1, lien.y1, 1.5, o.couleur, false); }
  function relierA(ctx, x0, y0, x, y, epais, couleur, point) {
    for (let k = 0; k < 2; k++) { ctx.strokeStyle = k === 0 ? C.noir : couleur; ctx.lineWidth = (k === 0 ? epais + 2.5 : epais) * e; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x, y); ctx.stroke(); }
    if (point) for (let k = 0; k < 2; k++) { ctx.fillStyle = k === 0 ? C.noir : couleur; ctx.beginPath(); ctx.arc(x0, y0, (k === 0 ? 3.7 : 2.2) * e, 0, TAU); ctx.fill(); }
  }
  // une pastille, et son texte : une phrase sur sa plaque claire, ou un compte et son mot
  function pastille(ctx, o) {
    const x = milieu(o), cote = o.dx >= 0 ? 1 : -1, l = o.l - 2 * o.large, t = x + cote * (o.large + l / 2);
    if (o.ecrite) {
      const h = 22 * e, bord = x + cote * o.large * 0.55, bout = x + cote * (o.large + l), g = Math.min(bord, bout), L = Math.abs(bout - bord);
      ctx.setLineDash(PLEIN); ctx.fillStyle = C.plaque; ctx.fillRect(g, o.y - h / 2, L, h); ctx.strokeStyle = o.couleur; ctx.lineWidth = 2 * e; ctx.strokeRect(g, o.y - h / 2, L, h); ecrire(ctx, o.texte, t, o.y + 0.5 * e, C.encre, 15);
    } else if (o.texte !== null) { ecrire(ctx, o.texte, t, o.y + 0.5 * e, o.compte > 0 ? C.or : o.azur ? C.blanc : o.couleur, 15, true); }
    if (o.compte > 0) tracerParts(ctx, x, o.y, demiPastille(o.r, true, -1, e) + 3.5 * e, o.compte, o.pas, e);
    tracerPastille(ctx, o.nom, x, o.y, o.r, o.couleur, o.azur, o.part, e);
  }
  let police = 0, POLICE = ''; const polices = new Map();
  function ecrire(ctx, texte, x, y, couleur, taille, lisere = false) {
    const n = Math.round(taille * e); if (n !== police) { police = n; if (!polices.has(n)) polices.set(n, `700 ${n}px system-ui, sans-serif`); POLICE = polices.get(n); }
    ctx.font = POLICE; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    if (lisere) { ctx.setLineDash(PLEIN); ctx.strokeStyle = C.noir; ctx.lineWidth = 4.5 * e; ctx.strokeText(insecable(texte), x, y); }
    ctx.fillStyle = couleur; ctx.fillText(insecable(texte), x, y);
  }
  function tracer(ctx, bulle) {
    if (vue === null) return;
    cadre.l = 0; if (bulle && !bulle.partante) { if (bulle.signe >= 0) coinsDuSigne(ctx, premiers[bulle.signe]); else if (bulle.vise !== null) coins(ctx, bulle.vise); }
    plaies.tracer(ctx, camera, e, C.plaie);
    ctx.setLineDash(PLEIN); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (let k = 0; k < pose.length; k++) if (pose[k].cercle) cercler(ctx, pose[k]);
    for (let k = 0; k < pose.length; k++) { const o = pose[k]; if (o.genre === 'ordreAzur') { if (Math.abs(o.dx) > 1) relierA(ctx, o.ax, o.ay, o.x, o.ay, 1.5, o.couleur, false); } else if (o.nom === 'mot') tenir(ctx, o); else if (o.genre !== 'combat') fil(ctx, o); else if (o.relie && !o.va) relierA(ctx, o.ax, o.ay, o.tx + o.r * Math.cos(o.angle), o.ty + o.r * Math.sin(o.angle), 2.5, o.couleur, true); }
    for (let k = 0; k < pose.length; k++) { const o = pose[k]; if (o.genre === 'combat') tracerFleche(ctx, o.tx, o.ty, Math.cos(o.angle), Math.sin(o.angle), 2 * o.r, o.couleur, o.azur, e); else if (o.nom === 'mot') ecrire(ctx, o.texte, o.x, o.y + 0.5 * e, o.couleur, 15, true); else if (o.genre === 'ordreAzur') tracerEpingle(ctx, o.x, o.ay, o.h, o.couleur, e); else if (o !== lui) pastille(ctx, o); }
    if (lui !== null && lui.montree) pastille(ctx, lui);   // (260 a, 4) par-dessus tout
    ctx.lineCap = 'butt'; ctx.lineJoin = 'miter';
  }

  // ---------------------------------------------------------------- ce que dit la ligne du bas (206 b, 5 ; 208 b, 4)
  // les quatre coins de la dernière image, l à 0 sans eux : prises
  const cadre = { x: 0.5, y: 0.5, l: 0.5, h: 0.5 }; cadre.l = 0;
  function encadrer(ctx, x, y, l, h) { cadre.x = x; cadre.y = y; cadre.l = l; cadre.h = h; tracerCoins(ctx, x, y, l, h, e); }
  // la première fois d'un signe : ses coins sont autour de lui, et non de ce qu'il nomme
  function coinsDuSigne(ctx, o) { if (o === null || o === repasVu) return;   // (218 b) le filet se montre lui-même : des coins à son cœur diraient d'y couper
    if (o === coupee) { ecran(o.wx, o.wy, p); encadrer(ctx, p.x, p.y, 30 * e, 30 * e); } else encadrer(ctx, o.x, o.y, o.l + 12 * e, o.h + 12 * e); }
  // ses quatre coins : autour de l'épingle, de sa pointe à sa tête, du cœur, du flocon, de l'anneau d'Azur, sinon de la cellule
  function coins(ctx, v0) {
    let v = v0; for (let k = 0; k < scene.fils.length; k++) { const f = scene.fils[k]; if ((f.x0 - v0.x) ** 2 + (f.y0 - v0.y) ** 2 < 4) v = { x: f.x1, y: f.y1 }; }   // (260 a, 4) la goutte que son cœur a écartée
    const J = scene.ordres ? scene.ordres.jalons : scene.epingles, ici = (q, r) => (q.x - v.x) ** 2 + (q.y - v.y) ** 2 < r * r; let x = v.x, y = v.y, l = 30 * e, h = 30 * e;
    for (let k = 0; k < scene.flocons.length; k++) { const f = scene.flocons[k]; if (ici(f, f.r)) { x = f.x; y = f.y; l = h = 2 * f.r + 12 * e; } }
    for (let k = 0; k < scene.coeurs.length; k++) { const c = scene.coeurs[k]; if (ici(c, c.r)) { x = c.x; y = c.y; l = h = 2 * c.r + 12 * e; } }
    if (scene.azur && ici(scene.azur, scene.azur.r)) { x = scene.azur.x; y = scene.azur.y; l = h = 2 * scene.azur.r + 12 * e; }
    for (let k = 0; k < scene.epingles.length; k++) { const q = scene.epingles[k]; if (ici(q, 2)) { x = q.x; y = q.y - SOMMET_EPINGLE / 2; l = 2 * RAYON_TETE + 14 * e; h = SOMMET_EPINGLE + 14 * e; } }
    for (let k = 0; J !== scene.epingles && k < J.length; k++) { const q = J[k]; if (ici(q, 2)) { x = q.x; y = q.y - SOMMET_JALON * e / 2; l = (2 * RAYON_JALON + 14) * e; h = (SOMMET_JALON + 14) * e; } }
    encadrer(ctx, x, y, l, h);
  }

  // ---------------------------------------------------------------- les mots, là où est le joueur
  const dans = (o, x, y) => (o.genre === 'coeurAzur' || o.genre === 'coeurPerdu' ? Math.abs(x - o.x) + Math.abs(y - o.y) <= o.l / 2 : Math.abs(x - o.x) <= o.l / 2 && Math.abs(y - o.y) <= o.h / 2);
  // le combat à cet endroit : la case lue est au contact, ou touche une case du contact ; `portee` : de la flèche, à tant de cases
  function combatA(x, y, portee = 1.6) {
    const T = front.modele.contacts, c = camera.echelle, r = (portee * c) ** 2; let mieux = r, i = -1;
    for (let k = 0; k < T.n; k++) { const j = T.t[k], u = j % vue.W; ecran(u, (j - u) / vue.W, p); const d = (p.x - x) ** 2 + (p.y - y) ** 2; if (d < mieux) { mieux = d; i = j; } }
    if (i < 0) return null;
    const u = i % vue.W, w = (i - u) / vue.W; let q = null, loin = Infinity;
    for (const o of modele.combats) { const d = Math.max(0, o.x0 - u, u - o.x1, o.y0 - w, w - o.y1); if (d < loin) { loin = d; q = o; } }
    // la flèche départage deux cellules du même pouls (225) : la souris dit le même camp qu'elle
    if (q !== null && loin <= 2) { const f = front.modele.fleches.find(o => o.vive && o.x >= q.x0 && o.x <= q.x1 && o.y >= q.y0 && o.y <= q.y1); return phraseCombat(f === undefined || f.toi !== q.soi ? q : { ...q, soi: !f.toi }); }
    let org = vue.proprio[i];
    for (let v = 0; org === JOUEUR && v < 9; v++) { const j = i + (Math.floor(v / 3) - 1) * vue.W + v % 3 - 1; if (vue.proprio[j] > JOUEUR && vue.proprio[j] <= SO_LIGNES) org = vue.proprio[j]; }
    return frontCalme(soucheDe(vue, org));
  }
  // ce que fait le bras d'une épingle, qu'il ait un signe ou non
  function epingle(q) {
    const a = arretDe(q), f = causeDe(q), dite = ligneDuBras(a, f) ?? f; poussees(vue, enCours); let pousse = false; for (let r = 0; r < enCours.n; r++) pousse = pousse || enCours.lignes[r].epingle === q.numero;
    return suivre(q.numero, { numero: modele.services.length > 1 && numeros() ? q.rang ?? 0 : 0, numeros: numeros(), arret: a, fond: f, dans: q.dans, type: q.type, faites: vue.cheminsPoussee?.[PP_FAITES] ?? 0, n: pousse ? vue.cheminsPoussee?.[PP_N] ?? 0 : 0, garde: q.garde, attente: q.etat === 'attente', tic: vue.tic, souche: dite === null ? 0 : soucheDe(vue, dite.org) });
  }
  // (T2b-7, 212 a) le petit cœur sur la tête d'une épingle : elle suit le cœur d'une rivale, ou l'a perdu de vue ; la phrase de sa feuille
  function suivre(numero, o) {
    const dit = phraseBras(o), P = vue.epingles;
    for (let r = 0; r < EP_LIGNES; r++) {
      if (P[r * EP_LARGEUR + EP_NUMERO] !== numero) continue; const suit = suitCoeur(vue, r); if (suit < 0) return dit;
      const org = suit === 1 ? vue.proprio[P[r * EP_LARGEUR + EP_Y] * vue.W + P[r * EP_LARGEUR + EP_X]] : 0, mot = suitSonCoeur(suit === 1, org > JOUEUR && org <= SO_LIGNES ? soucheDe(vue, org) : 0);
      return dit === null ? (o.numero > 0 ? `Épingle ${o.numero}. ${mot}` : mot) : `${dit} ${mot}`;
    }
    return dit;
  }
  function phraseDe(o) {
    if (o.genre === 'combat' || o.genre === 'perte') { ecran(o.wx, o.wy, p); return combatA(p.x, p.y, PRES_COMBAT); }
    if (o.genre === 'coeur') return coeur(o.rang);
    if (o.genre === 'brasCoupe' && o.numero < 0) { for (let k = 0; k < modele.ruptures.length; k++) { const q = modele.ruptures[k]; if (q.coupe === true && q.x === o.wx && q.y === o.wy) return q.dit; } return null; }   // (238 d)
    if (o.genre === 'bras' || o.genre === 'brasCoupe') { for (let k = 0; k < modele.services.length; k++) if (modele.services[k].numero === o.numero) return epingle(modele.services[k]); return null; }
    if (o.genre === 'coeurAzur' || o.genre === 'coeurPerdu' || o.genre === 'motCoeur') return azurIci();
    if (o.genre === 'part') { const q = partDe(o); return q === null ? null : phrasePart(q.mien ? 0 : soucheDe(vue, q.org), q); }
    if (o.genre === 'secondCoeur') return PHRASE_SECOND;
    if (o.genre === 'mange') return phraseMange(soucheMange());
    if (o.genre === 'venue') { const i = modele.venues.ici; return i.numero === o.numero ? phraseVenue(i.souche, i.mange, i.tienne) : null; }   // (258 b)
    if (o.genre === 'plaie') return phrasePlaie(dansPlaie(o.cle - CLE_PLAIE));
    // (décision 230 g) celui de Carmin porte son nom et son humeur ; avant : « Second cœur d'Azur » dans tous les lieux. (244) Azur, à l'acte I, ne dit plus la sienne
    if (o.genre === 'secondAzur') { const s = soucheDe(vue, o.org) || soucheMontree(vue); return o.rang === 1 ? phraseAzur(s, true, 0, false, s === SOUCHE_AZUR ? 0 : humeurSouche(vue, s)) : SECOND_FEUILLE(s); }
    return epingleLa(o.wx, o.wy);
  }
  // entre l'image et la trame suivante, la cause d'un bras a pu changer : son dessin n'est plus le bon, et son nom non plus
  function change(o) { for (let k = 0; o.genre === 'bras' && k < modele.services.length; k++) { const q = modele.services[k]; if (q.numero === o.numero) return etatDe(q) !== o.etat; } return false; }
  function epingleCoupee() { for (let k = 0; k < modele.services.length; k++) { const q = modele.services[k]; if (q.numero === coupee.cle) return (q.coupe ?? null) === null ? null : epingle(q); } return null; }
  // son épingle à cette cellule, la plus pressée d'abord ; un raid et un Troc ont leur mot sur la carte
  function epingleLa(x, y) {
    epinglesRivales(vue, annonces); let q = null;
    for (let r = 0; r < annonces.n; r++) { const l = annonces.lignes[r]; if (l.x === x && l.y === y && l.genre !== G.raid && l.genre !== G.trocPropose && (q === null || (l.decompte >= 0 && (q.decompte < 0 || l.decompte < q.decompte)))) q = l; }
    if (q === null) return null;
    const souche = soucheDe(vue, q.org); return phraseEpingle({ genre: q.genre, souche, tics: q.decompte, cible: q.cible, libres: jetonsVus(vue).libres, faim: vientMangerLa(vue, q, souche), raison: seTranche(q.genre, q.cible) ? parade(vue, q.org, q.x, q.y).raison : null, trait: barree(q) });
  }
  const perdu = () => scene.azur !== null && scene.azur.perdu;   // son cœur est sorti de ta vue : son losange, évidé, est là où tu l'as vu en dernier (216 b, 232 d)
  const azurIci = () => (modele.pression.texte !== '' && !perdu() ? phrasePression(soucheMontree(vue), modele.pression) : phraseAzur(soucheMontree(vue), coeurAzur(vue) >= 0, perdu() ? age() : 0, coeurCache(vue)));
  // une cellule grise : un reste, et ce que la règle lui promet (feuille-azur.js : ce qu'en dit sa feuille)
  function resteLa(x, y) {
    const i = y * vue.W + x; if (!(x >= 0 && y >= 0 && x < vue.W && i < vue.N && estReste(vue, i))) return null;
    const org = vue.proprio[i], souche = soucheDe(vue, org), promis = modele.parts.length > 0 ? pourquoiIci(vue, org, souche, x, y) : null;
    return `${phraseReste(souche, resteUse(vue, i))}${promis === null ? '' : ` ${promis.lignes[0]}`}`;
  }
  // ce qui est à elle sous la souris : son épingle, son cœur, ou son reste
  function delle(x, y) {
    epinglesRivales(vue, annonces);
    for (let r = 0; r < annonces.n; r++) { const l = annonces.lignes[r]; ecran(l.x, l.y, p); if (Math.hypot(x - p.x, y - p.y) <= 10 * e) { const dit = epingleLa(l.x, l.y); if (dit !== null) return dit; epinglesRivales(vue, annonces); } }
    // (249 c, 9) les deux traits bleus d'une coupe qu'elle annonce : la phrase de ses ciseaux
    for (let r = 0; r < annonces.n; r++) { const l = annonces.lignes[r]; if (l.genre === G.coupeEtrangere && barree(l) && aCote(x, y, barre.x0, barre.y0, barre.x1, barre.y1) <= 8 * e) return epingleLa(l.x, l.y); }
    const i = coeurAzur(vue);   // (232 d) forme d'avant : son cœur ou le milieu de ce qu'on voit d'elle, où était le cercle
    if (perdu()) { if (Math.hypot(x - scene.azur.x, y - scene.azur.y) <= scene.azur.r + 2 * e) return azurIci(); } else if (i >= 0) { ecran(i % vue.W, (i - i % vue.W) / vue.W, p); if (Math.hypot(x - p.x, y - p.y) <= 10 * e) return azurIci(); }
    const w = versMonde(camera, x, y); return resteLa(Math.floor(w.x), Math.floor(w.y));
  }
  // (232 d) son corps, quand son cœur n'est pas en vue : aucun endroit de la carte ne le montre plus. Une part grise a déjà dit ce qu'elle est (resteLa, avant)
  function corpsAzur(x, y) {
    if (!coeurCache(vue)) return null; const w = versMonde(camera, x, y), u = Math.floor(w.x), v = Math.floor(w.y), i = v * vue.W + u;
    return u >= 0 && v >= 0 && u < vue.W && i < vue.N && vue.proprio[i] > JOUEUR && soucheDe(vue, vue.proprio[i]) === soucheMontree(vue) ? phraseAzur(soucheMontree(vue), false, 0, true) : null;
  }
  // ce qui vient d'arriver, sur son dessin (ressenti.js) : la croix d'une rupture, la flèche du cœur qui a sauté, le pointillé d'un trou ; la plus neuve d'abord
  const aCote = (x, y, u, w, X, Y) => { const l = (X - u) ** 2 + (Y - w) ** 2, k = l === 0 ? 0 : Math.min(1, Math.max(0, ((x - u) * (X - u) + (y - w) * (Y - w)) / l)); return Math.hypot(x - u - k * (X - u), y - w - k * (Y - w)); };
  const jusqua = (x, y, x0, y0, x1, y1) => { ecran(x0, y0, p); const u = p.x, w = p.y; ecran(x1, y1, p); return aCote(x, y, u, w, p.x, p.y); };
  function arrive(x, y) {
    for (let k = modele.ruptures.length - 1; k >= 0; k--) { const o = modele.ruptures[k]; if (o.dit && jusqua(x, y, o.x, o.y, o.x, o.y) <= 10 * e) return o.dit; }
    for (let k = modele.butes.length - 1; k >= 0; k--) { const o = modele.butes[k]; if (jusqua(x, y, o.x, o.y, o.x, o.y) <= 16 * e) return ARRETEE; }
    for (let g = 0; g < 2; g++) { const L = g === 0 ? modele.trous : modele.sauts; for (let k = L.length - 1; k >= 0; k--) { const o = L[k]; if (o.dit && jusqua(x, y, o.x0, o.y0, o.x1, o.y1) <= 10 * e) return o.dit; } }
    return null;
  }
  const phraseSous = (x, y) => (vue === null ? null : conseilDe(vue, dite(x, y)));   // (199 d) sans Appel libre, « Pose un Appel » dit d'abord d'où il viendra
  function dite(x, y) {
    for (let k = pose.length - 1; k >= 0; k--) if (dans(pose[k], x, y)) return phraseDe(pose[k]);
    const neuf = arrive(x, y); if (neuf !== null) return neuf;
    // (220 b) la tête d'une épingle parle d'elle, sa pointe serait-elle sur le cœur d'une rivale : celle qui le suit y est toujours
    for (let k = 0; k < modele.services.length; k++) { const q = modele.services[k]; ecran(q.x1, q.y1, p); placerGoutte(camera, q.x1, q.y1, p); if (Math.hypot(x - p.x, y - p.y + (q.route ? TETE_JALON * e : TETE_EPINGLE)) <= (q.route ? RAYON_JALON * e : RAYON_TETE)) { const dit = epingle(q); if (dit !== null) return dit; } }
    // ce qu'un signe nomme dit la même chose, montré ou non ; de même une épingle, de sa pointe à sa tête
    for (let k = 0; k < ordre.length; k++) { const o = ordre[k]; if (o.demi > 0 && Math.hypot(x - o.ax, y - o.ay) <= 10 * e) return phraseDe(o); }
    for (let k = 0; k < modele.services.length; k++) { const q = modele.services[k], f = q.coupe ?? null; if (f !== null && (jusqua(x, y, q.x1, q.y1, f.ax, f.ay) <= 8 * e || jusqua(x, y, f.ax, f.ay, f.x, f.y) <= 8 * e)) return epingle(q); }
    for (let k = 0; k < modele.services.length; k++) { const q = modele.services[k]; const haut = q.route ? TETE_JALON * e : TETE_EPINGLE; ecran(q.x1, q.y1, p); placerGoutte(camera, q.x1, q.y1, p); if (Math.hypot(x - p.x, y - Math.min(p.y, Math.max(p.y - haut, y))) <= 10 * e) return epingle(q) ?? combatA(x, y); }
    return coeurSous(x, y) ?? delle(x, y) ?? combatA(x, y) ?? corpsAzur(x, y) ?? cercleSous(x, y) ?? plaieSous(x, y) ?? mur(x, y);
  }
  // (241 d) l'enceinte : c'est le terrain, elle n'a pas de signe, et répond au toucher
  function mur(x, y) {
    const w = versMonde(camera, x, y), u = Math.floor(w.x), v = Math.floor(w.y), W = vue.W, H = vue.H; if (!(u >= 0 && v >= 0 && u < W && v < H) || vue.proprio[v * W + u] !== PROPRIO_MUR) return null;
    for (let b = Math.max(0, v - BORD_DU_MUR); b <= Math.min(H - 1, v + BORD_DU_MUR); b++) for (let a = Math.max(0, u - BORD_DU_MUR); a <= Math.min(W - 1, u + BORD_DU_MUR); a++) if (vue.proprio[b * W + a] !== PROPRIO_MUR) return MESSAGES_GESTE.mur;
    return null;
  }

  return {
    poser, tracer, phraseSous, prises, pose, front: front.modele, premiers,
    /** (254 b 7) De qui parle un signe de `premiers`, pour le titre de sa bulle (textes/titres.js) : la souche de la rivale, 0 s'il est à toi ; d'un bras coupé, la rivale qui l'a coupé, 0 si ce n'est pas elle ou si l'écran ne le sait plus. */
    soucheDuSigne: o => {
      if (o === coupee) { for (const q of modele.ruptures) if (q.par > 0 && q.x === o.wx && q.y === o.wy) return q.par; return 0; }
      if (o.genre === 'part') { const q = partDe(o); return q === null || q.mien ? 0 : soucheDe(vue, q.org); }
      if (o === griseVue) return soucheDe(vue, vue.proprio[o.wy * vue.W + o.wx]);
      if (o.genre === 'ordreAzur') { epinglesRivales(vue, annonces); for (let r = 0; r < annonces.n; r++) { const l = annonces.lignes[r]; if (l.x === o.wx && l.y === o.wy) return soucheDe(vue, l.org); } }
      return (o.org > 0 ? soucheDe(vue, o.org) : 0) || soucheMontree(vue);   // (lot T3-6 ; forme d'avant : Azur)
    },
    /** Ce que dit un signe de `premiers` : la phrase de la souris ; null s'il ne montre plus ce que le monde dit maintenant. */
    phraseDuSigne: o => conseilDe(vue, o === coupee ? epingleCoupee() : o === odeur ? phraseOdeur(odeur.prise) : o === repasVu ? (filetDit(vue) ? PHRASE_REPAS : null) : o === murVu ? MESSAGES_GESTE.mur : o === griseVue ? resteLa(o.wx, o.wy) : o.genre === 'secondCoeur' && !change(o) ? BULLE_SECOND : change(o) ? null : phraseDe(o)),
    /** Une image : les places, puis le tracé sur `ctx` (null hors d'un navigateur) ; rend combien de noms de structures un signe a ôtés du HUD (228 c) : il est alors à refaire. */
    image(ctx, entree) { toile = ctx ?? null; poser(entree); if (ctx) tracer(ctx, entree.m.bulle); savoir(entree.mots ?? null); const N = entree.m.emergences, otes = noms.oter(N); taireVides(textes + (N ? N.length : 0)); return otes; },
    /** (228 c) Où le nom d'une structure peut se poser, à cette image (hud.js, pucesEcranDans). */
    noms(v, c, etiquettes) { savoir(su.mots); return noms.lire(v, c, su, etiquettes); },
    /** (T2b-18) La croix qui porte « Bras coupé » à cette image, sa cellule ; null, aucune. */
    croixDite() { for (let k = 0; k < pose.length; k++) if (pose[k].genre === 'brasCoupe') return { x: Math.round(pose[k].wx), y: Math.round(pose[k].wy) }; return null; },
    /** (241 a) Le mot de cette épingle a laissé sa place à un bras qui n'avait pas parlé : lu une fois, il ne revient pas pour la même cause (tools/sondes/bras-233.mjs). */
    aCede: numero => marques.some(o => o.cle === 1000 + numero && o.dit),
    /** Les genres de mots que la carte n'écrit plus : ceux du ressenti (placerRessenti) et ceux de l'écran du J2 (une annonce, par son geste). */
    muets,
    /** Les mots de la carte à cette image, ceux de l'écran compris (204-1) : TEXTES_MAX au plus pour un signe de plus. */
    ecrits: () => textes,
  };
}
/** Ce que les signes disent à la place d'un mot de la carte, par genre d'étiquette (etiquettes.js, SUJETS). */
export const MUETS = Object.freeze(new Set(['tombe', 'usure', 'service', 'poussee', 'coupeEtrangere', 'sort', 'rupture', 'saut', 'trou', 'paree', 'faim', 'fleche', 'azur', 'reste', 'appel', 'morsure', 'second', 'parade']));
