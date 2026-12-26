// PLASMODE v2 — le front dessiné (lot T2b-4, décisions 204 et 206 du cahier du J3, § 0.86 et 0.88) : où deux corps se touchent, une ligne claire ; du côté de qui perd, des
// dents. Elles disent sans un mot qui gagne (elles entrent dans le corps qui perd), et si le combat est dur (leur taille et leur nombre). Avant, jusqu'à quatre
// phrases posées dessus (« 3 à toi et 2 d'Azur s'usent, une à toi tombe dans 1 pouls ») : la mesure (docs/v2/s1/lot-t2b-4.md) leur donne 42 % de ce qui cachait le contact.
// Lu dans la seule trame : à qui est chaque cellule (champ 20), ce que l'écran voit, et dans combien de pouls au plus chaque cellule tombe (champ 21). Un modèle par
// trame, dans des tableaux gardés ; un redessin n'alloue rien.
import { versEcranDans } from './camera.js';
import { JOUEUR, SO_LIGNES, CONTACT_SANS_PERTE } from './lecteur-trame.js';

/**
 * La force du combat, à l'endroit d'une cellule qui perd : ce que son camp perd autour d'elle (à PRES_FRONT cases), en cellules par pouls, au rythme du champ 21 (une cellule
 * qui tombe en N pouls compte pour 1/N). Trois rangs : sous une cellule par pouls, sous deux, au-delà. Mesuré (cinq parties de Premier contact) : 34 %, 39 % et 27 % des cellules qui perdent.
 */
export const PRES_FRONT = 4, FORCE_VIVE = 1, FORCE_DURE = 2;
/** Jusqu'où, en cases, les dents d'un même camp s'accordent sur leur sens. */
export const PRES_SENS = 2;
/** Les huit voisines, les quatre côtés d'abord. */
const DX = Int8Array.of(1, -1, 0, 0, 1, -1, 1, -1), DY = Int8Array.of(0, 0, 1, -1, 1, -1, -1, 1);
/** Les dents de chaque rang : hauteur et demi-largeur (en cellules, et en px au moins), et combien l'une derrière l'autre. */
export const DENTS = Object.freeze([
  Object.freeze({ haut: 0.8, large: 0.42, hautMin: 6, largeMin: 3.5, rangs: 1 }),
  Object.freeze({ haut: 1.25, large: 0.55, hautMin: 9, largeMin: 4.5, rangs: 1 }),
  Object.freeze({ haut: 1.45, large: 0.66, hautMin: 11, largeMin: 5.5, rangs: 2 }),
]);
export const COULEURS_FRONT = Object.freeze({ toi: '#ffd84a', elle: '#5fc8ff', ligne: '#fdfaf0', fond: 'rgba(6, 8, 4, 0.92)' });
const PLEIN = [], RAC2 = Math.SQRT1_2;
/** (px × e) Le trait clair du contact et son liseré. */
const TRAIT = 2.2, LISERE = 6;

const rivale = o => o > JOUEUR && o <= SO_LIGNES;
export const perd = (vue, i) => vue.contact[i] > 0 && vue.contact[i] !== CONTACT_SANS_PERTE;

/** Un tableau d'entiers qui grandit, gardé d'une trame à l'autre. */
class Liste {
  constructor(n) { this.t = new Int32Array(n); this.n = 0; }
  poser(v) { if (this.n >= this.t.length) { const t = new Int32Array(2 * this.t.length); t.set(this.t); this.t = t; } this.t[this.n++] = v; }
}

/**
 * Le front d'une partie. `lire(vue)` à chaque image (une trame déjà lue n'est pas relue) ; `modele` : `contacts`, les cellules des deux corps qui se touchent ; `bords`, les côtés
 * du contact (8·i + v : la cellule i du joueur, sa voisine v) ; `dents`, celles à tracer (32·i + 4·v + rang : la cellule i qui perd, la voisine v qui la presse, le rang de 0 à 2) ;
 * `soi`, `elle` : la première à tomber de chaque côté (− 1 : aucune) ; `nSoi`, `nElle` : combien y perdent.
 */
export function creerFront() {
  const contacts = new Liste(128), bords = new Liste(256), perdues = new Liste(64), dents = { n: 0, t: new Int32Array(0), nx: null, ny: null, ux: null, uy: null, rang: null };
  const modele = { contacts, bords, dents, soi: -1, elle: -1, nSoi: 0, nElle: 0 }, p = { x: 0.5, y: 0.5 }, q = { x: 0.5, y: 0.5 };
  let vueLue = null, tic = -1;

  function grandir() { const n = perdues.t.length; dents.t = new Int32Array(n); dents.nx = new Int8Array(n); dents.ny = new Int8Array(n); dents.ux = new Float32Array(n); dents.uy = new Float32Array(n); dents.rang = new Uint8Array(n); }
  // la voisine v de la cellule i est-elle à l'autre camp, et vue ? (`moi` : i est au joueur)
  function adverse(vue, i, v, moi) {
    const x = i % vue.W + DX[v], j = i + DY[v] * vue.W + DX[v];
    return x >= 0 && x < vue.W && j >= 0 && j < vue.N && vue.revele[j] === 1 && (moi ? rivale(vue.proprio[j]) : vue.proprio[j] === JOUEUR);
  }
  function lire(vue) {
    if (vue === vueLue && vue.tic === tic) return modele;
    vueLue = vue; tic = vue.tic;
    const { proprio: P, revele: R, contact: K, W, N } = vue;
    contacts.n = bords.n = dents.n = perdues.n = 0; modele.soi = modele.elle = -1; modele.nSoi = modele.nElle = 0;
    for (let i = 0; i < N; i++) {
      const o = P[i], moi = o === JOUEUR;
      if ((!moi && !rivale(o)) || R[i] !== 1) continue;
      let touche = false;
      for (let v = 0; v < 8; v++) {
        if (!adverse(vue, i, v, moi)) continue;
        touche = true;
        // la ligne ne se trace que d'un côté ; un coin, seulement quand aucun côté ne dit déjà ce contact
        if (moi && (v < 4 || (P[i + DX[v]] !== JOUEUR && P[i + DY[v] * W] !== JOUEUR && !adverse(vue, i, DX[v] > 0 ? 0 : 1, true) && !adverse(vue, i, DY[v] > 0 ? 2 : 3, true)))) bords.poser(8 * i + v);
      }
      if (!touche) continue;
      contacts.poser(i);
      if (!perd(vue, i)) continue;
      perdues.poser(i);
      if (moi) { modele.nSoi++; if (modele.soi < 0 || K[i] < K[modele.soi]) modele.soi = i; } else { modele.nElle++; if (modele.elle < 0 || K[i] < K[modele.elle]) modele.elle = i; }
    }
    if (dents.t.length < perdues.t.length) grandir();
    dents.n = perdues.n;
    for (let a = 0; a < perdues.n; a++) {
      // d'où elle est pressée : la somme de ses côtés pressés, un coin ne comptant que seul
      const i = perdues.t[a], moi = P[i] === JOUEUR; let nx = 0, ny = 0;
      for (let v = 0; v < 8 && !(v === 4 && (nx !== 0 || ny !== 0)); v++) if (adverse(vue, i, v, moi)) { nx += DX[v]; ny += DY[v]; }
      dents.t[a] = i; dents.nx[a] = nx; dents.ny[a] = ny;
    }
    for (let a = 0; a < perdues.n; a++) {
      const i = perdues.t[a], x = i % W, y = (i - x) / W, moi = P[i] === JOUEUR; let force = 0, sx = dents.nx[a], sy = dents.ny[a];
      for (let b = 0; b < perdues.n; b++) {
        const j = perdues.t[b], u = j % W, loin = Math.max(Math.abs(u - x), Math.abs((j - u) / W - y));
        if ((P[j] === JOUEUR) !== moi || loin > PRES_FRONT) continue;
        force += 1 / K[j]; if (loin <= PRES_SENS) { sx += dents.nx[b]; sy += dents.ny[b]; }
      }
      // les dents voisines regardent du même côté : une scie, et non un buisson ; pressée de deux côtés opposés, elle garde le sien, ou le haut
      const n = Math.hypot(sx, sy); dents.ux[a] = n > 0.5 ? -sx / n : 0; dents.uy[a] = n > 0.5 ? -sy / n : -1;
      dents.rang[a] = force < FORCE_VIVE ? 0 : force < FORCE_DURE ? 1 : 2;
    }
    return modele;
  }

  // le milieu du côté v de la cellule i, à l'écran, dans p
  function milieu(vue, camera, i, v) { const x = i % vue.W; versEcranDans(camera, 2 * x + 1 + DX[v], 2 * ((i - x) / vue.W) + 1 + DY[v], p, 0.5); }
  // la dent `a`, sa k-ième rangée : la base sur le contact, la pointe dans le corps qui perd
  function chemin(ctx, vue, camera, a, k, e) {
    const D = DENTS[dents.rang[a]], i = dents.t[a], x0 = i % vue.W, ux = dents.ux[a], uy = dents.uy[a], c = camera.echelle, h = Math.max(D.hautMin * e, D.haut * c), l = Math.max(D.largeMin * e, D.large * c), recul = 0.62 * k * h - 0.5 * c;
    versEcranDans(camera, 2 * x0 + 1, 2 * ((i - x0) / vue.W) + 1, p, 0.5);
    const x = p.x + ux * recul, y = p.y + uy * recul;
    ctx.moveTo(x - uy * l, y + ux * l); ctx.lineTo(x + uy * l, y - ux * l); ctx.lineTo(x + ux * h, y + uy * h); ctx.closePath();
  }
  // les dents d'Azur portent une fente, les tiennes sont pleines : la couleur n'est pas seule à dire qui gagne (204-4)
  function fente(ctx, vue, camera, a, e) {
    const D = DENTS[dents.rang[a]], i = dents.t[a], x0 = i % vue.W, c = camera.echelle, h = Math.max(D.hautMin * e, D.haut * c), ux = dents.ux[a], uy = dents.uy[a];
    versEcranDans(camera, 2 * x0 + 1, 2 * ((i - x0) / vue.W) + 1, p, 0.5); const x = p.x - 0.5 * c * ux, y = p.y - 0.5 * c * uy;
    ctx.moveTo(x, y); ctx.lineTo(x + 0.55 * h * ux, y + 0.55 * h * uy);
  }
  function rangee(ctx, vue, camera, e, k, camp) {
    ctx.beginPath();
    for (let a = 0; a < dents.n; a++) if (k < DENTS[dents.rang[a]].rangs && (camp === 0 || (vue.proprio[dents.t[a]] === JOUEUR) === (camp === 1))) chemin(ctx, vue, camera, a, k, e);
  }
  function ligne(ctx, vue, camera, couleur, epaisseur) {
    ctx.strokeStyle = couleur; ctx.lineWidth = epaisseur; ctx.beginPath();
    for (let a = 0; a < bords.n; a++) {
      const v = bords.t[a] & 7, i = bords.t[a] >> 3, n = v < 4 ? 0.5 : 0.36 * RAC2, l = n * camera.echelle;
      milieu(vue, camera, i, v); ctx.moveTo(p.x - DY[v] * l, p.y + DX[v] * l); ctx.lineTo(p.x + DY[v] * l, p.y - DX[v] * l);
    }
    ctx.stroke();
  }
  /** Trace le front lu : le liseré, les dents (la rangée du fond d'abord), puis la ligne claire. Les tiennes sont pleines, celles d'Azur évidées : la couleur n'est pas seule à le dire. */
  function tracer(ctx, vue, camera, e) {
    if (bords.n === 0) return;
    ctx.setLineDash(PLEIN); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ligne(ctx, vue, camera, COULEURS_FRONT.fond, LISERE * e); ligne(ctx, vue, camera, COULEURS_FRONT.ligne, TRAIT * e);
    for (let k = 1; k >= 0; k--) {
      rangee(ctx, vue, camera, e, k, 0); ctx.strokeStyle = COULEURS_FRONT.fond; ctx.lineWidth = 3.5 * e; ctx.stroke();
      rangee(ctx, vue, camera, e, k, 2); ctx.fillStyle = COULEURS_FRONT.toi; ctx.fill();
      rangee(ctx, vue, camera, e, k, 1); ctx.fillStyle = COULEURS_FRONT.elle; ctx.fill();
    }
    ctx.beginPath(); for (let a = 0; a < dents.n; a++) if (vue.proprio[dents.t[a]] === JOUEUR) fente(ctx, vue, camera, a, e);
    ctx.strokeStyle = COULEURS_FRONT.fond; ctx.lineWidth = 1.8 * e; ctx.stroke();
  }
  return { lire, tracer, modele, p: q };
}
