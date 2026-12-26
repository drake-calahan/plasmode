// PLASMODE v2 — le front (lot T2b-4, décisions 204, 206 et 208 du cahier du J3, § 0.86, 0.88 et 0.90) : où deux corps se touchent, et une flèche par combat. Elle dit sans un
// mot qui gagne ici : elle a la couleur de celui qui avance, et va vers celui qui perd sa première cellule le premier. Avant elle, jusqu'à quatre phrases posées sur le contact,
// puis des dents, qui se mêlaient. Lu dans la seule trame : à qui est chaque cellule (champ 20), ce que l'écran voit, et dans combien de pouls au plus chacune tombe (champ 21).
//   Mesuré (docs/v2/s1/lot-t2b-4.md : tools/sondes/fleche-208.mjs ; quatre façons de jouer, dix parties chacune, 5 812 lectures d'un combat) : la flèche montre le perdant des dix secondes qui viennent
//   90 fois sur 100, le mauvais camp 3 fois, et 7 fois personne ne perd de cellule. Attendre deux pouls montrait plus de flèches, et plus de flèches pour rien.
// Un modèle par trame, dans des tableaux gardés ; un redessin n'alloue rien.
import { JOUEUR, SO_LIGNES, CONTACT_SANS_PERTE, CE_M, CE_LARGEUR } from './lecteur-trame.js';

/** (Pouls) Un combat se montre quand une cellule tombe aussi tôt, et reste montré tant qu'une autre du même camp tombe à ENCORE ; (cases) les cellules d'un même combat, de proche en proche, comme sa phrase (ressenti.js, DISTANCE_COMBAT). */
export const BIENTOT = 1, ENCORE = 2, PRES_COMBAT = 8;
/** La force d'un combat : ce que le perdant perd autour de sa première cellule (à PRES_FRONT cases), en cellules par pouls ; à partir de FORCE_DURE, la grande flèche. */
export const PRES_FRONT = 4, FORCE_DURE = 2;
/** (206 f) Tics : une flèche née, ou retournée, reste au moins cela ; et elle ne change de taille ou de sens qu'après cela. Ce qui ne dure pas une seconde ne se voit pas. */
export const PATIENCE_FRONT = 10;
/** Les huit voisines, les quatre côtés d'abord. */
const DX = Int8Array.of(1, -1, 0, 0, 1, -1, 1, -1), DY = Int8Array.of(0, 0, 1, -1, 1, -1, -1, 1);
/** Une flèche a seize sens : elle ne tremble pas avec le contact. */
const SENS = 16;

const rivale = o => o > JOUEUR && o <= SO_LIGNES;
export const perd = (vue, i) => vue.contact[i] > 0 && vue.contact[i] !== CONTACT_SANS_PERTE;

/** Un tableau d'entiers qui grandit, gardé d'une trame à l'autre. */
class Liste {
  constructor(n) { this.t = new Int32Array(n); this.n = 0; }
  poser(v) { if (this.n >= this.t.length) { const t = new Int32Array(2 * this.t.length); t.set(this.t); this.t = t; } this.t[this.n++] = v; }
}
/**
 * La flèche d'un combat, gardée d'une trame à l'autre : `x`, `y`, la première cellule à tomber ; `toi`, tu avances (sinon, c'est elle) ; `sens`, de 0 à 15, où va sa pointe ;
 * `forte`, la grande. `cle` change quand elle naît, au tic `nee`, et quand elle se retourne : c'en est une autre, à une autre place. `lue` : le dernier tic où elle disait vrai ; `tourne`, `grandit` : depuis quand elle devrait changer.
 */
class Fleche {
  constructor() { this.vive = false; this.cle = 0; this.x = 0; this.y = 0; this.toi = false; this.sens = 0; this.forte = false; this.nee = 0; this.lue = -1; this.tourne = -1; this.grandit = -1; }
}

/**
 * Le front d'une partie. `lire(vue)` à chaque image (une trame déjà lue n'est pas relue) ; `modele` : `contacts`, les cellules des deux corps qui se touchent ; `fleches`, celles
 * des combats, dont les `vive` se dessinent.
 */
export function creerFront() {
  const contacts = new Liste(128), perdues = new Liste(64), fleches = Array.from({ length: 12 }, () => new Fleche()), modele = { contacts, fleches };
  let vueLue = null, tic = -1, naissances = 0;

  // la voisine v de la cellule i est-elle à l'autre camp, et vue ? (`moi` : i est au joueur)
  function adverse(vue, i, v, moi) {
    const x = i % vue.W + DX[v], j = i + DY[v] * vue.W + DX[v];
    return x >= 0 && x < vue.W && j >= 0 && j < vue.N && vue.revele[j] === 1 && (moi ? rivale(vue.proprio[j]) : vue.proprio[j] === JOUEUR);
  }
  // des deux cellules, celle qui tombe la première : le champ 21, puis la masse qui lui reste
  const plusTot = (vue, i, j) => (j < 0 || vue.contact[i] < vue.contact[j] || (vue.contact[i] === vue.contact[j] && vue.cellules[CE_LARGEUR * i + CE_M] < vue.cellules[CE_LARGEUR * j + CE_M]) ? i : j);
  const pasDe = (vue, i, j) => { const u = i % vue.W, x = j % vue.W; return Math.max(Math.abs(u - x), Math.abs((i - u) - (j - x)) / vue.W); };

  // la flèche du combat perdues[a, b[ : la plus proche de ses cellules parmi celles d'avant ; une autre, prise au même combat, s'en va (deux combats n'en font plus qu'un)
  function delle(vue, a, b) {
    let f = null, loin = PRES_COMBAT + 1;
    for (let k = 0; k < fleches.length; k++) {
      const q = fleches[k]; if (!q.vive || q.x >= vue.W || q.y >= vue.H) continue;
      let d = Infinity; for (let c = a; c < b; c++) d = Math.min(d, pasDe(vue, perdues.t[c], q.y * vue.W + q.x));
      if (d > PRES_COMBAT) continue;
      if (d < loin) { if (f !== null) f.vive = false; f = q; loin = d; } else q.vive = false;
    }
    return f;
  }
  // depuis quand elle devrait changer : `quand`, ou maintenant ; − 1 quand rien ne change
  const depuis = (change, quand) => (!change ? -1 : quand < 0 ? tic : quand);
  function regler(f, moi, sens, forte) { f.cle = naissances++; f.toi = !moi; f.sens = sens; f.forte = forte; f.nee = tic; f.tourne = f.grandit = -1; }
  function combat(vue, a, b) {
    const W = vue.W, P = vue.proprio; let soi = -1, elle = -1;
    for (let c = a; c < b; c++) { const i = perdues.t[c]; if (P[i] === JOUEUR) soi = plusTot(vue, i, soi); else elle = plusTot(vue, i, elle); }
    const i = soi < 0 ? elle : elle < 0 ? soi : plusTot(vue, soi, elle); let f = delle(vue, a, b);
    const moi = P[i] === JOUEUR; if (vue.contact[i] > (f !== null && f.toi !== moi ? ENCORE : BIENTOT)) return;
    let nx = 0, ny = 0, force = 0;
    for (let c = a; c < b; c++) {
      const j = perdues.t[c]; if ((P[j] === JOUEUR) !== moi || pasDe(vue, i, j) > PRES_FRONT) continue;
      // d'où elle est pressée : ses côtés d'abord, un coin ne comptant que seul
      const k = 1 / vue.contact[j]; let u = 0, w = 0; force += k;
      for (let v = 0; v < 8 && !(v === 4 && (u !== 0 || w !== 0)); v++) if (adverse(vue, j, v, moi)) { u += DX[v]; w += DY[v]; }
      nx += k * u; ny += k * w;
    }
    // pressée de deux côtés opposés, elle garde son sens d'avant, ou va vers le haut
    const sens = Math.hypot(nx, ny) < 0.5 ? (f === null ? 3 * SENS / 4 : f.sens) : (Math.round(Math.atan2(-ny, -nx) * SENS / (2 * Math.PI)) + SENS) % SENS, forte = force >= FORCE_DURE;
    if (f === null) {
      for (let k = 0; k < fleches.length && f === null; k++) if (!fleches[k].vive) f = fleches[k];
      if (f === null) return;
      f.vive = true; regler(f, moi, sens, forte);
    }
    if (f.toi === moi) { if (tic - f.nee < PATIENCE_FRONT) return; regler(f, moi, sens, forte); }
    f.lue = tic; f.x = i % W; f.y = (i - f.x) / W;
    f.tourne = depuis(f.sens !== sens, f.tourne); if (f.tourne >= 0 && tic - f.tourne >= PATIENCE_FRONT) { f.sens = sens; f.tourne = -1; }
    f.grandit = depuis(f.forte !== forte, f.grandit); if (f.grandit >= 0 && tic - f.grandit >= PATIENCE_FRONT) { f.forte = forte; f.grandit = -1; }
  }
  function lire(vue) {
    if (vue === vueLue && vue.tic === tic) return modele;
    vueLue = vue; tic = vue.tic; contacts.n = perdues.n = 0;
    const { proprio: P, revele: R, W, N } = vue;
    for (let i = 0; i < N; i++) {
      const o = P[i], moi = o === JOUEUR; if ((!moi && !rivale(o)) || R[i] !== 1) continue;
      let touche = false; for (let v = 0; v < 8 && !touche; v++) touche = adverse(vue, i, v, moi);
      if (touche) { contacts.poser(i); if (perd(vue, i)) perdues.poser(i); }
    }
    for (let k = 0; k < fleches.length; k++) if (tic < fleches[k].nee) fleches[k].vive = false;   // une autre partie
    // combat par combat, de proche en proche : [0, fait[ est lu, [fait, haut[ est le combat en cours
    const T = perdues.t;
    for (let fait = 0, haut = 0; fait < perdues.n; fait = haut) {
      haut = fait + 1; for (let k = fait; k < haut; k++) for (let q = haut; q < perdues.n; q++) if (pasDe(vue, T[k], T[q]) <= PRES_COMBAT) { const j = T[q]; T[q] = T[haut]; T[haut++] = j; }
      combat(vue, fait, haut);
    }
    for (let k = 0; k < fleches.length; k++) { const f = fleches[k]; if (f.lue !== tic && tic - f.nee >= PATIENCE_FRONT) f.vive = false; }
    return modele;
  }
  return { lire, modele };
}
/** Le sens `s` d'une flèche, en largeur et en hauteur (unités de l'écran : vers le bas, positif). */
export const SENS_X = Float64Array.from({ length: SENS }, (_, s) => Math.cos(2 * Math.PI * s / SENS)), SENS_Y = Float64Array.from({ length: SENS }, (_, s) => Math.sin(2 * Math.PI * s / SENS));
