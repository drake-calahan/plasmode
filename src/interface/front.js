// PLASMODE v2 — le front (lot T2b-4, décisions 204, 206, 208, 216, 219 et 225 du cahier du J3, § 0.86, 0.88, 0.90, 0.98, 0.101 et 0.107) : où deux corps se touchent, une flèche par combat, et
// un mot pour le plus pressé. La flèche a la couleur de celui qui avance, et va vers celui qui perd sa première cellule le premier ; le mot dit la même chose, et dans combien de
// secondes : « Tu perds ici : 5 s ». Lu dans la seule trame : à qui est chaque cellule (champ 20), ce que l'écran voit, dans combien de pouls au plus chacune tombe (champ 21), sa masse
// (champ 2) et ce qui la presse (champ 34).
//   (225) Les deux naissent avec l'annonce d'un combat, trois pouls avant, et meurent avec elle. Avant : une seconde de cause, deux pouls, trois secondes de vie au moins ; la flèche
//   seule disait qui avance, et non que c'est urgent ni quand, et trois tests de lecture l'ont perdue contre la phrase qu'elle remplaçait. Le compte vient des forces, parce que six
//   secondes par pouls se trompaient de cinq secondes, huit dixièmes avec elles (docs/v2/s1/lot-t2b-4.md, § 4 : tools/sondes/mot-225.mjs).
// Un modèle par trame, dans des tableaux gardés ; un redessin n'alloue rien.
import { contactDe } from './vue-ecran.js';
import { JOUEUR, SO_LIGNES, CONTACT_SANS_PERTE, CE_M, CE_LARGEUR } from './lecteur-trame.js';

/** (225 b) (Pouls) L'annonce d'un combat : une cellule y tombe aussi tôt, comme la phrase d'avant (ressenti.js, TOMBE_MAX) ; (cases) les cellules d'un même combat, de proche en proche (DISTANCE_COMBAT). */
export const BIENTOT = 3, PRES_COMBAT = 8;
/** (Tics) Une seconde : l'avance qu'il faut à un autre combat pour prendre le mot (225 c), ce dont un compte peut se tromper sans reculer, et ce que dure une taille avant de se montrer. */
export const AVANCE = 10;
/** Le contact se refait au tic 1 de chaque seconde (contact.js) ; une cellule y perd PERTE × (pression − tenue) (kC, la règle), et tombe quand elle n'a plus de masse. Une paroi épaisse la garde plus longtemps : la trame ne la dit pas, et le champ 21 borne alors le compte. */
export const PERTE = 0.667;
const SECONDE = 10, PAR_POULS = 6;
/** La force d'un combat : ce que le perdant perd autour de sa première cellule (à PRES_FRONT cases), en cellules par pouls ; à partir de FORCE_DURE, la grande flèche. */
export const PRES_FRONT = 4, FORCE_DURE = 2;
/** Une flèche a seize sens : elle ne tremble pas avec le contact. */
const SENS = 16;
/** Les huit voisines. */
const DX = Int8Array.of(1, -1, 0, 0, 1, -1, 1, -1), DY = Int8Array.of(0, 0, 1, -1, 1, -1, -1, 1);

/** Une cellule meurt à cette masse, et non à zéro (parametres.js, mMort : un essai compare). */
export const MASSE_MORTE = 0.08;
/** (Décision 260 d) Dans combien de pas de contact la cellule i tombe, si rien ne change ; Infinity : elle ne perd rien. La règle même (contact.js), sur sa masse et ce qui la presse (champs 2 et 34) ; jamais avant le pouls que
 * dit le champ 21, qui sait l'épaisseur de sa paroi, et à la fin de ce pouls sans ces forces. `ici` : un contact gardé (contactDe), récrit. */
export function pasAvantMort(vue, i, ici) {
  if (!perd(vue, i)) return Infinity;
  contactDe(vue, i, ici); const n = PAR_POULS * ici.tombe, exces = ici.pression - ici.tenue, m = vue.cellules[CE_LARGEUR * i + CE_M] - MASSE_MORTE;
  return ici.ligne < 0 || !(exces > 0) ? n : Math.max(n - PAR_POULS + 1, Math.ceil(m / (PERTE * exces)), 1);
}

const rivale = o => o > JOUEUR && o <= SO_LIGNES;
export const perd = (vue, i) => vue.contact[i] > 0 && vue.contact[i] !== CONTACT_SANS_PERTE;

/** Un tableau d'entiers qui grandit, gardé d'une trame à l'autre. */
class Liste {
  constructor(n) { this.t = new Int32Array(n); this.n = 0; }
  poser(v) { if (this.n >= this.t.length) { const t = new Int32Array(2 * this.t.length); t.set(this.t); this.t = t; } this.t[this.n++] = v; }
}
/**
 * La flèche d'un combat, gardée d'une trame à l'autre tant qu'il est annoncé : `x`, `y`, la première cellule à tomber ; `toi`, tu avances (sinon, c'est elle) ; `fin`, le tic où elle tombe,
 * et `secondes`, ce que le mot en écrit ; `mot`, c'est ce combat qui a le mot (225 c) ; `forte`, la grande. `cle` change quand elle paraît, et non quand elle se retourne : c'est la même (216 a),
 * qui tourne autour du contact (219 b). `suivi` : la dernière lecture où son combat était annoncé ; `grandit` : depuis quand elle devrait changer de taille.
 */
class Fleche {
  constructor() { this.vive = false; this.cle = 0; this.x = 0; this.y = 0; this.toi = false; this.forte = false; this.fin = 0.5; this.secondes = 0; this.mot = false; this.suivi = -1; this.grandit = -1; }
}

/**
 * Le front d'une partie. `lire(vue)` à chaque image (une trame déjà lue n'est pas relue) ; `modele` : `contacts`, les cellules des deux corps qui se touchent ; `fleches`, celles
 * des combats, dont les `vive` se dessinent.
 */
export function creerFront() {
  const contacts = new Liste(128), perdues = new Liste(64), fleches = Array.from({ length: 12 }, () => new Fleche()), modele = { contacts, fleches };
  const ici = { etat: 0, tombe: 0, tenue: 0.5, pression: 0.5, ligne: -1 }; let vueLue = null, tic = -1, lecture = 0, naissances = 0, parle = -1;     // lecture : son numéro, deux trames ont le même tic en pause ; parle : la clé de celle qui a le mot

  // la voisine v de la cellule i est-elle à l'autre camp, et vue ? (`moi` : i est au joueur)
  function adverse(vue, i, v, moi) {
    const x = i % vue.W + DX[v], j = i + DY[v] * vue.W + DX[v];
    return x >= 0 && x < vue.W && j >= 0 && j < vue.N && vue.revele[j] === 1 && (moi ? rivale(vue.proprio[j]) : vue.proprio[j] === JOUEUR);
  }
  // dans combien de secondes la cellule i tombe, si rien ne change : sa masse, et ce qui la presse (champs 2 et 34) ; dans le pouls que dit le champ 21, et six secondes par pouls sans ces forces
  function dans(vue, i) {
    contactDe(vue, i, ici); const n = PAR_POULS * ici.tombe, exces = ici.pression - ici.tenue, m = vue.cellules[CE_LARGEUR * i + CE_M];
    return ici.ligne < 0 || !(exces > 0) || !(m > 0) ? n : Math.min(n, Math.max(n - PAR_POULS + 0.1, m / (PERTE * exces)));
  }
  const pasDe = (vue, i, j) => { const u = i % vue.W, x = j % vue.W; return Math.max(Math.abs(u - x), Math.abs((i - u) - (j - x)) / vue.W); };

  // la flèche du combat perdues[a, b[ : la plus proche de ses cellules ; une autre, prise au même combat, s'en va (deux combats n'en font plus qu'un)
  function delle(vue, a, b) {
    let f = null, loin = PRES_COMBAT + 1;
    for (let k = 0; k < fleches.length; k++) {
      const q = fleches[k]; if (!q.vive || q.suivi === lecture || q.x >= vue.W || q.y >= vue.H) continue;
      let d = Infinity; for (let c = a; c < b; c++) d = Math.min(d, pasDe(vue, perdues.t[c], q.y * vue.W + q.x));
      if (d < loin) { if (f !== null) f.vive = false; f = q; loin = d; } else if (d <= PRES_COMBAT) q.vive = false;
    }
    return f;
  }
  // ce que le camp de la cellule i perd autour d'elle
  function effort(vue, i, a, b) { let n = 0; const moi = vue.proprio[i] === JOUEUR; for (let c = a; c < b; c++) { const j = perdues.t[c]; if ((vue.proprio[j] === JOUEUR) === moi && pasDe(vue, i, j) <= PRES_FRONT) n += 1 / vue.contact[j]; } return n >= FORCE_DURE; }
  function combat(vue, a, b) {
    let soi = -1, elle = -1, moi = Infinity, sien = Infinity;
    for (let c = a; c < b; c++) { const i = perdues.t[c], s = dans(vue, i); if (vue.proprio[i] === JOUEUR) { if (s < moi) { moi = s; soi = i; } } else if (s < sien) { sien = s; elle = i; } }
    // celui qui perd sa première cellule le premier, et si c'est annoncé ; l'autre avance. (225 b) L'annonce finie, la flèche et son mot s'en vont avec elle : rien ne les suit plus
    const toi = sien < moi, i = toi ? elle : soi; if (vue.contact[i] > BIENTOT) return;
    let f = delle(vue, a, b); const forte = effort(vue, i, a, b), fin = tic - (tic + SECONDE - 1) % SECONDE + SECONDE * Math.min(moi, sien);
    if (f === null) { for (let k = 0; k < fleches.length && f === null; k++) if (!fleches[k].vive) f = fleches[k]; if (f === null) return; f.vive = true; f.cle = naissances++; f.toi = toi; f.forte = forte; f.fin = fin; f.grandit = -1; }
    // (216 a) l'autre camp perd le premier : elle se retourne aussitôt ; sinon son compte descend, sauf si la cellule tombe plus tôt, ou bien plus tard
    if (f.toi !== toi) { f.toi = toi; f.fin = fin; f.grandit = -1; } else if (fin < f.fin || fin > f.fin + AVANCE) f.fin = fin;
    f.suivi = lecture; f.x = i % vue.W; f.y = (i - f.x) / vue.W; f.secondes = Math.max(1, Math.floor((f.fin - tic) / SECONDE));
    if (f.forte === forte) f.grandit = -1; else if (f.grandit < 0) f.grandit = tic; else if (tic - f.grandit >= AVANCE) { f.forte = forte; f.grandit = -1; }
  }
  // (225 c) un seul combat a son mot : celui dont la cellule tombe le plus tôt ; celui qui l'a le garde, sauf une seconde d'avance
  function donnerLeMot() {
    let m = null, tient = null;
    for (let k = 0; k < fleches.length; k++) { const f = fleches[k]; f.mot = false; if (!f.vive) continue; if (f.cle === parle) tient = f; if (m === null || f.fin < m.fin) m = f; }
    if (tient !== null && m.fin > tient.fin - AVANCE) m = tient; parle = m === null ? -1 : m.cle; if (m !== null) m.mot = true;
  }
  function lire(vue) {
    if (vue === vueLue && vue.tic === tic) return modele;
    if (vue.tic < tic) for (let k = 0; k < fleches.length; k++) fleches[k].vive = false;   // une autre partie
    vueLue = vue; tic = vue.tic; lecture++; contacts.n = perdues.n = 0; const { proprio: P, revele: R, N } = vue;
    for (let i = 0; i < N; i++) {
      const o = P[i], moi = o === JOUEUR; if ((!moi && !rivale(o)) || R[i] !== 1) continue;
      let touche = false; for (let v = 0; v < 8 && !touche; v++) touche = adverse(vue, i, v, moi);
      if (touche) { contacts.poser(i); if (perd(vue, i)) perdues.poser(i); }
    }
    // combat par combat, de proche en proche : [0, fait[ est lu, [fait, haut[ est le combat en cours
    const T = perdues.t;
    for (let fait = 0, haut = 0; fait < perdues.n; fait = haut) {
      haut = fait + 1; for (let k = fait; k < haut; k++) for (let q = haut; q < perdues.n; q++) if (pasDe(vue, T[k], T[q]) <= PRES_COMBAT) { const j = T[q]; T[q] = T[haut]; T[haut++] = j; }
      combat(vue, fait, haut);
    }
    for (let k = 0; k < fleches.length; k++) if (fleches[k].suivi !== lecture) fleches[k].vive = false;
    donnerLeMot(); return modele;
  }
  return { lire, modele };
}
/** Le sens `s` d'une flèche, en largeur et en hauteur (unités de l'écran : vers le bas, positif). */
export const SENS_X = Float64Array.from({ length: SENS }, (_, s) => Math.cos(2 * Math.PI * s / SENS)), SENS_Y = Float64Array.from({ length: SENS }, (_, s) => Math.sin(2 * Math.PI * s / SENS));
