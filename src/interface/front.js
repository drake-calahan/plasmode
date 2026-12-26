// PLASMODE v2 — le front (lot T2b-4, décisions 204, 206 et 208 du cahier du J3, § 0.86, 0.88 et 0.90) : où deux corps se touchent, et une flèche par combat. Elle dit sans un
// mot qui gagne ici : elle a la couleur de celui qui avance, et va vers celui qui perd sa première cellule le premier. Avant elle, jusqu'à quatre phrases posées sur le contact,
// puis des dents, qui se mêlaient. Lu dans la seule trame : à qui est chaque cellule (champ 20), ce que l'écran voit, et dans combien de pouls au plus chacune tombe (champ 21).
//   Mesuré (docs/v2/s1/lot-t2b-4.md : tools/sondes/fleche-208.mjs ; quatre façons de jouer, vingt parties chacune, 18 852 lectures d'un combat) : la flèche montre celui qui y perd
//   une cellule le premier, dans les dix secondes, 86 fois sur 100, l'autre 9 fois, et 5 fois personne n'en perd ; 16 combats sur 100 n'en ont pas. Elle vit 5 secondes (médiane).
//   Une flèche qui naît d'un pouls et s'en va aussitôt se trompait 5 fois, mais manquait 23 combats et vivait 2 secondes : elle clignotait (retouche du 26/12).
// Un modèle par trame, dans des tableaux gardés ; un redessin n'alloue rien.
import { JOUEUR, SO_LIGNES, CONTACT_SANS_PERTE, CE_M, CE_LARGEUR } from './lecteur-trame.js';

/** (Pouls) La cause d'une flèche : une cellule tombe aussi tôt ; (cases) les cellules d'un même combat, de proche en proche, comme sa phrase (ressenti.js, DISTANCE_COMBAT). */
export const BIENTOT = 2, PRES_COMBAT = 8;
/**
 * (208 b, 2, retouche du 26/12) Une flèche ne clignote pas. (Tics) Elle paraît, et se retourne, après une CAUSE d'une seconde, ce qui lui a manqué en moins ; elle vit VIE au
 * moins, trois secondes ; elle s'en va SURSIS après sa dernière cause, deux secondes. Entre deux images, PAS_IMAGE tics comptent au plus.
 */
export const CAUSE = 10, VIE = 30, SURSIS = 20;
const PAS_IMAGE = 5;
/** La force d'un combat : ce que le perdant perd autour de sa première cellule (à PRES_FRONT cases), en cellules par pouls ; à partir de FORCE_DURE, la grande flèche. */
export const PRES_FRONT = 4, FORCE_DURE = 2;
/** Une flèche a seize sens : elle ne tremble pas avec le contact. */
const SENS = 16;
/** Les huit voisines. */
const DX = Int8Array.of(1, -1, 0, 0, 1, -1, 1, -1), DY = Int8Array.of(0, 0, 1, -1, 1, -1, -1, 1);

const rivale = o => o > JOUEUR && o <= SO_LIGNES;
export const perd = (vue, i) => vue.contact[i] > 0 && vue.contact[i] !== CONTACT_SANS_PERTE;

/** Un tableau d'entiers qui grandit, gardé d'une trame à l'autre. */
class Liste {
  constructor(n) { this.t = new Int32Array(n); this.n = 0; }
  poser(v) { if (this.n >= this.t.length) { const t = new Int32Array(2 * this.t.length); t.set(this.t); this.t = t; } this.t[this.n++] = v; }
}
/**
 * La flèche d'un combat, gardée d'une trame à l'autre : `x`, `y`, la première cellule à tomber ; `toi`, tu avances (sinon, c'est elle) ; `forte`, la grande. Elle est d'abord
 * guettée (`guet`), puis `vive`, depuis `nee`. `cle` change quand elle paraît et quand elle se retourne : c'en est une autre, à une autre place. `compte` : tant de tics de cause,
 * pour paraître, puis pour se retourner ; `lue` : le dernier tic de la sienne, et `suivi`, celui où son combat a été lu ; `grandit` : depuis quand elle devrait changer de taille.
 */
class Fleche {
  constructor() { this.guet = false; this.vive = false; this.cle = 0; this.x = 0; this.y = 0; this.toi = false; this.forte = false; this.compte = 0; this.nee = 0; this.lue = -1; this.suivi = -1; this.grandit = -1; }
}

/**
 * Le front d'une partie. `lire(vue)` à chaque image (une trame déjà lue n'est pas relue) ; `modele` : `contacts`, les cellules des deux corps qui se touchent ; `fleches`, celles
 * des combats, dont les `vive` se dessinent.
 */
export function creerFront() {
  const contacts = new Liste(128), perdues = new Liste(64), fleches = Array.from({ length: 12 }, () => new Fleche()), modele = { contacts, fleches };
  let vueLue = null, tic = -1, naissances = 0, pas = 0;     // pas : tant de tics depuis l'image d'avant

  // la voisine v de la cellule i est-elle à l'autre camp, et vue ? (`moi` : i est au joueur)
  function adverse(vue, i, v, moi) {
    const x = i % vue.W + DX[v], j = i + DY[v] * vue.W + DX[v];
    return x >= 0 && x < vue.W && j >= 0 && j < vue.N && vue.revele[j] === 1 && (moi ? rivale(vue.proprio[j]) : vue.proprio[j] === JOUEUR);
  }
  // des deux cellules, celle qui tombe la première : le champ 21, puis la masse qui lui reste
  const plusTot = (vue, i, j) => (j < 0 || vue.contact[i] < vue.contact[j] || (vue.contact[i] === vue.contact[j] && vue.cellules[CE_LARGEUR * i + CE_M] < vue.cellules[CE_LARGEUR * j + CE_M]) ? i : j);
  const pasDe = (vue, i, j) => { const u = i % vue.W, x = j % vue.W; return Math.max(Math.abs(u - x), Math.abs((i - u) - (j - x)) / vue.W); };

  // la flèche du combat perdues[a, b[ : une vive d'abord, puis la plus proche de ses cellules ; une autre, prise au même combat, s'en va (deux combats n'en font plus qu'un)
  function delle(vue, a, b) {
    let f = null, loin = PRES_COMBAT + 1;
    for (let k = 0; k < fleches.length; k++) {
      const q = fleches[k]; if (!(q.vive || q.guet) || q.x >= vue.W || q.y >= vue.H) continue;
      let d = Infinity; for (let c = a; c < b; c++) d = Math.min(d, pasDe(vue, perdues.t[c], q.y * vue.W + q.x));
      if (d > PRES_COMBAT) continue;
      if (f === null || (q.vive && !f.vive) || (q.vive === f.vive && d < loin)) { if (f !== null) partir(f); f = q; loin = d; } else partir(q);
    }
    return f;
  }
  function partir(f) { f.vive = f.guet = false; }
  function paraitre(f, toi, forte) { f.guet = false; f.vive = true; f.cle = naissances++; f.toi = toi; f.forte = forte; f.nee = tic; f.compte = 0; f.grandit = -1; }
  const viser = (vue, f, i) => { f.lue = tic; f.x = i % vue.W; f.y = (i - f.x) / vue.W; };
  // ce que le camp de la cellule i perd autour d'elle
  function effort(vue, i, a, b) { let n = 0; const moi = vue.proprio[i] === JOUEUR; for (let c = a; c < b; c++) { const j = perdues.t[c]; if ((vue.proprio[j] === JOUEUR) === moi && pasDe(vue, i, j) <= PRES_FRONT) n += 1 / vue.contact[j]; } return n >= FORCE_DURE; }
  function combat(vue, a, b) {
    const P = vue.proprio; let soi = -1, elle = -1;
    for (let c = a; c < b; c++) { const i = perdues.t[c]; if (P[i] === JOUEUR) soi = plusTot(vue, i, soi); else elle = plusTot(vue, i, elle); }
    // celui qui perd sa première cellule le premier, et si c'est bientôt ; l'autre avance
    const i = soi < 0 ? elle : elle < 0 ? soi : plusTot(vue, soi, elle), toi = P[i] !== JOUEUR, cause = vue.contact[i] <= BIENTOT; let f = delle(vue, a, b);
    if (f === null) { if (!cause) return; for (let k = 0; k < fleches.length && f === null; k++) if (!fleches[k].vive && !fleches[k].guet) f = fleches[k]; if (f === null) return; f.guet = true; f.toi = toi; f.compte = 0; }
    f.suivi = tic;
    if (!f.vive) {
      f.compte += cause && f.toi === toi ? pas : -pas; if (cause) viser(vue, f, i); if (f.compte <= 0) { f.toi = toi; f.compte = cause ? pas : 0; }
      if (f.compte >= CAUSE) paraitre(f, toi, effort(vue, i, a, b));
      return;
    }
    // l'autre camp perd le premier depuis plus d'une seconde, et le contact a été refait depuis (une fois par seconde) : elle se retourne, si elle a vécu
    f.compte = Math.min(CAUSE + 1, Math.max(0, f.compte + (cause && f.toi !== toi ? pas : -pas))); if (f.compte > CAUSE && f.toi !== toi && tic - f.nee >= VIE) { paraitre(f, toi, effort(vue, i, a, b)); viser(vue, f, i); return; }
    const q = f.toi ? elle : soi; if (q < 0 || vue.contact[q] > BIENTOT) return;
    viser(vue, f, q); const forte = effort(vue, q, a, b);
    if (f.forte === forte) f.grandit = -1; else if (f.grandit < 0) f.grandit = tic; else if (tic - f.grandit >= CAUSE) { f.forte = forte; f.grandit = -1; }
  }
  function lire(vue) {
    if (vue === vueLue && vue.tic === tic) return modele;
    vueLue = vue; pas = tic < 0 ? 1 : Math.min(PAS_IMAGE, Math.max(0, vue.tic - tic)); tic = vue.tic; contacts.n = perdues.n = 0;
    const { proprio: P, revele: R, W, N } = vue;
    for (let i = 0; i < N; i++) {
      const o = P[i], moi = o === JOUEUR; if ((!moi && !rivale(o)) || R[i] !== 1) continue;
      let touche = false; for (let v = 0; v < 8 && !touche; v++) touche = adverse(vue, i, v, moi);
      if (touche) { contacts.poser(i); if (perd(vue, i)) perdues.poser(i); }
    }
    for (let k = 0; k < fleches.length; k++) if (tic < fleches[k].lue) partir(fleches[k]);   // une autre partie
    // combat par combat, de proche en proche : [0, fait[ est lu, [fait, haut[ est le combat en cours
    const T = perdues.t;
    for (let fait = 0, haut = 0; fait < perdues.n; fait = haut) {
      haut = fait + 1; for (let k = fait; k < haut; k++) for (let q = haut; q < perdues.n; q++) if (pasDe(vue, T[k], T[q]) <= PRES_COMBAT) { const j = T[q]; T[q] = T[haut]; T[haut++] = j; }
      combat(vue, fait, haut);
    }
    for (let k = 0; k < fleches.length; k++) { const f = fleches[k]; if (f.suivi !== tic) { f.compte = Math.max(0, f.compte - pas); f.grandit = -1; } if (f.vive ? tic - f.lue > SURSIS && tic - f.nee >= VIE : f.compte === 0 && f.lue !== tic) partir(f); }
    return modele;
  }
  return { lire, modele };
}
/** Le sens `s` d'une flèche, en largeur et en hauteur (unités de l'écran : vers le bas, positif). */
export const SENS_X = Float64Array.from({ length: SENS }, (_, s) => Math.cos(2 * Math.PI * s / SENS)), SENS_Y = Float64Array.from({ length: SENS }, (_, s) => Math.sin(2 * Math.PI * s / SENS));
