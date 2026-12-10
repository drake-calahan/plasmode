// J2-55 Touchers et J2-57 Corpus des gestes (cahier du jalon 2, § 2 G, § 5.7 et § 6 ; lot I, tâche I2) : des touchers
// bruités de ± 12 px sur les cibles des lieux 2 à 4 (cellules d'Azur, épingles, épingles de Poussée, épingle d'une rivale,
// structures, la tienne et celle d'Azur, Lame en travers d'une veine, cartes de la pioche, crans du panneau Pouls), au
// palier × 1, loupe comprise, en paysage (823 × 707) et en portrait (369 × 905), joués par le contrôle du J2 (gestes
// compris). Tant que les trames des parties du Scripté (lot L) n'existent pas, les états sont fabriqués : les dix instants
// d'Éveil d'une graine (eveil-trame.mjs, etatsEveil), plus Azur (organisme 2), une bande de 17 × 6 cellules à l'est-sud,
// son Pont, une épingle d'Azur, et une Poussée sur ta première épingle.
import { creerControle } from '../../src/interface/controle.js';
import { creerCamera, redimensionner, poserBoite, versEcran } from '../../src/interface/camera.js';
import { memeCible } from '../../src/interface/selection.js';
import { disposition, cartesPioche, cransPouls, placeSous } from '../../src/interface/hud.js';
import { creerLecteur, coderStructure, coderEtat, TYPES_STRUCTURE, GENRES_INTENTION, VIDE } from '../../src/interface/lecteur-trame.js';
import { trameEveil, etatsEveil, CX, CY, RAYON } from './eveil-trame.mjs';
import { BRUITS, BOITE_EVEIL } from './touchers.mjs';

/** Les notions et aides ouvertes à La lampe (le lieu le plus ouvert de l'acte I). */
export const NOTIONS_LAMPE = Object.freeze(['appel', 'cran', 'poussee', 'rendre', 'coupe', 'morsure', 'traiter', 'curiosite', 'garde']);
/** Les deux écrans de J2-55. */
export const ECRANS = Object.freeze({ paysage: Object.freeze([823, 707]), portrait: Object.freeze([369, 905]) });
/** Le Pont d'Azur : numéro 9, puce (74, 72), à 4 cellules du bord ouest de la bande, normale (0, 1). L'épingle d'Azur : (92, 60). */
export const PONT_AZUR = Object.freeze({ numero: 9, x: 74, y: 72 }), EPINGLE_AZUR = Object.freeze({ x: 92, y: 60 });

const libre = (x, y) => (x - CX) ** 2 + (y - CY) ** 2 <= RAYON * RAYON;

/** L'état J2 fabriqué de l'instant k de la graine : l'état d'Éveil, Azur et les parties du J2 (pioche ouverte si demandé). */
export function etatJ2(etat, { pioche = false } = {}) {
  const corps = new Set(etat.corps.map(([x, y]) => y * 104 + x)), azur = [];
  for (let y = 70; y <= 75; y++) for (let x = 70; x <= 86; x++) if (libre(x, y) && !corps.has(y * 104 + x)) azur.push([x, y, 2]);
  const ep = etat.epingles[0];
  return {
    ...etat, etrangers: azur, jetons: { libres: 2 },
    j2: {
      souches: [[1, 1, 60, 0, 0, 0, 1, etat.corps.length, 0, 0], [2, 2, 54, 0, 0, -1, 1, azur.length, 5000, 2000]],
      structuresAutres: [[2, PONT_AZUR.numero, coderStructure(TYPES_STRUCTURE.pont, 0), PONT_AZUR.x, PONT_AZUR.y, coderEtat(false, 6), 0, 1000, 0, 5]],
      intentionsAutres: [[2, GENRES_INTENTION.appelEtendue, EPINGLE_AZUR.x, EPINGLE_AZUR.y, 0, -1]],
      poussees: ep ? [[1, 0, ep.numero, 30, etat.tic + 600]] : [[0, 0, 0, 0, 0]],
      mercisCicatrices: [[VIDE, 0, 0, 0]],
      pioche: [pioche ? [1, 5, 0, 1, 0, 1, 2, 0, 2, 0, 0, 3, 1, 0, 4, 2, 1, -1, -1, -1] : [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -1, -1, -1]],
    },
  };
}

/** Les vues J2 d'une graine : dix instants, et la même suite pioche ouverte. */
export function vuesJ2(graine) {
  return etatsEveil(graine).map(e => ({
    vue: creerLecteur().lire(trameEveil(etatJ2(e))), pioche: creerLecteur().lire(trameEveil(etatJ2(e, { pioche: true }))), etat: e,
  }));
}

/** Une caméra J2 de l'écran nommé, la disposition du J2 posée (ses marges), au palier × 1 de la boîte d'Éveil. */
export function cameraJ2(ecran) {
  const [L, H] = ECRANS[ecran], d = disposition(L, H, { j2: true }), camera = creerCamera({ largeur: 104, hauteur: 104, j2: true });
  redimensionner(camera, L, H, d.marges);
  poserBoite(camera, BOITE_EVEIL);
  return { camera, d };
}

/**
 * Les cibles d'un instant : `{ genre, ... , x, y, voulu }`, voulu étant le type du résultat attendu (la feuille, la coupe,
 * la carte, le cran). Feuilles : chaque épingle (celle qui porte la Poussée comprise), l'épingle d'Azur, chaque structure
 * mise en scène (par sa puce), le Pont d'Azur, une cellule d'Azur à plus de 6 cellules de sa puce. Lame : en travers de
 * ta première structure et du Pont d'Azur. Cartes et crans : chacun.
 */
export function ciblesJ2(etat, d) {
  const cibles = [];
  for (const e of etat.epingles) cibles.push({ genre: 'epingle', numero: e.numero, x: e.x + 0.5, y: e.y + 0.5, voulu: 'feuille' });
  cibles.push({ genre: 'epingleRivale', org: 2, rang: 0, x: EPINGLE_AZUR.x + 0.5, y: EPINGLE_AZUR.y + 0.5, voulu: 'feuille' });
  for (const s of etat.structures) cibles.push({ genre: 'structure', numero: s.numero, puce: true, voulu: 'feuille' });
  cibles.push({ genre: 'structureAutre', org: 2, numero: PONT_AZUR.numero, x: PONT_AZUR.x + 0.5, y: PONT_AZUR.y + 0.5, voulu: 'feuille' });
  for (const [x, y] of [[80, 72], [83, 73], [81, 74]]) cibles.push({ genre: 'rivale', org: 2, x: x + 0.5, y: y + 0.5, voulu: 'feuille' });
  if (etat.structures.length > 0) cibles.push({ genre: 'lame', sur: 'structure', numero: etat.structures[0].numero, voulu: 'couper', cible: 1 });
  cibles.push({ genre: 'lame', sur: 'pont', x: PONT_AZUR.x + 0.5, y: PONT_AZUR.y + 0.5, nx: 0, ny: 1, voulu: 'couper', cible: 2 });
  cartesPioche(d, 5, 0).forEach(c => cibles.push({ genre: 'carte', k: c.k, rect: c, voulu: 'carte' }));
  cransPouls(d, ['cran', 'curiosite', 'garde']).forEach(c => cibles.push({ genre: 'cran', parametre: c.parametre, valeur: c.valeur, rect: c, voulu: 'regler' }));
  return cibles;
}

/** Le contrôle J2 neuf d'un toucher, avec ses sorties enregistrées et un pointeur à horloge (`boite` : celle du lieu, Éveil par défaut). */
export function banc(camera, vue, d, boite = BOITE_EVEIL) {
  poserBoite(camera, boite);
  const soumis = [], lances = [], ctl = creerControle({
    camera, notions: NOTIONS_LAMPE, solidite: 2, soumettre: c => soumis.push(c), lancerFantome: c => lances.push(c),
    hauteurFeuille: d.places.feuille.h,
  });
  ctl.trame(vue);
  let t = 1000;
  const p = (phase, x, y) => ctl.gestes.pointeur({ phase, id: 1, x, y, t, genre: 'doigt', bouton: 0 });
  return {
    ctl, soumis, lances,
    toucher(x, y) { p('bas', x, y); t += 50; ctl.image(t, 0.05); p('haut', x, y); t += 50; ctl.image(t, 0.05); },
    // (décision 91 a) l'appui long : 550 ms tenus au même point, une image toutes les 50 ms, puis la levée
    appuiLong(x, y) { p('bas', x, y); for (let k = 0; k < 11; k++) { t += 50; ctl.image(t, 0.05); } p('haut', x, y); t += 50; ctl.image(t, 0.05); },
    glisser(a, b) {
      p('bas', a.x, a.y);
      for (let k = 1; k <= 6; k++) { t += 30; ctl.image(t, 0.03); p('bouge', a.x + (b.x - a.x) * k / 6, a.y + (b.y - a.y) * k / 6); }
      p('haut', b.x, b.y); t += 30; ctl.image(t, 0.03);
    },
  };
}

// la puce d'une structure de l'état, lue au champ 15 de la vue
function puceDe(vue, numero) {
  for (let r = 0; r < 64; r++) if (vue.structures[r * 5] === numero) return { x: vue.structures[r * 5 + 2] + 0.5, y: vue.structures[r * 5 + 3] + 0.5 };
  return null;
}

/**
 * Un toucher (ou un glisser de Lame) bruité sur une cible ; (bx, by) le bruit du premier contact, (lx, ly) celui du
 * second (dans la loupe, ou la fin du glisser). Rend `{ ouvre, atteint, loupe, type }` : ouvre, le résultat voulu ; atteint,
 * ouvre ou la cible nommée par une puce ou parmi les candidats de la loupe ; type, le type du résultat obtenu (la feuille,
 * le type de la commande soumise ou lancée en fantôme, 'carte', ou 'rien').
 */
export function toucherCibleJ2(camera, d, entree, cible, bx, by, lx, ly, { boite = BOITE_EVEIL } = {}) {
  const vue = cible.genre === 'carte' ? entree.pioche : entree.vue, b = banc(camera, vue, d, boite);
  let ouvre = false, atteint = false, loupe = false;
  if (cible.genre === 'carte') {
    const k = placeSous(cartesPioche(d, cible.nombre ?? 5, 0), cible.rect.x + cible.rect.l / 2 + bx, cible.rect.y + cible.rect.h / 2 + by);
    if (k >= 0) b.ctl.bouton('carte', cartesPioche(d, cible.nombre ?? 5, 0)[k].k);
    ouvre = atteint = b.ctl.etat().pioche?.focus === cible.k;
    return { ouvre, atteint, loupe, type: k >= 0 ? 'carte' : 'rien' };
  }
  if (cible.genre === 'cran') {
    b.ctl.bouton('pouls');
    const crans = cransPouls(d, ['cran', 'curiosite', 'garde']), k = placeSous(crans, cible.rect.x + cible.rect.l / 2 + bx, cible.rect.y + cible.rect.h / 2 + by);
    if (k >= 0) b.ctl.bouton('cran', crans[k].parametre, crans[k].valeur);
    const s = b.soumis[0];
    ouvre = atteint = !!s && s.type === 'regler' && s.parametre === cible.parametre && s.valeur === cible.valeur;
    return { ouvre, atteint, loupe, type: s ? s.type : 'rien' };
  }
  if (cible.genre === 'lame') {
    const c = cible.sur === 'pont' ? cible : cible.x !== undefined ? cible : { ...puceDe(vue, cible.numero), nx: 0, ny: 1 };
    // la structure : un squelette horizontal ou en pente ; la Lame la traverse de part et d'autre de sa puce, sur 6 cellules
    // (un pont d'une rivale lu dans la trame porte sa normale (nx, ny) au champ 32)
    const n = cible.sur === 'pont' ? (cible.nx !== undefined ? [cible.nx, cible.ny] : [0, 1]) : normaleEcran(vue, c);
    const a = versEcran(camera, c.x - 6 * n[0], c.y - 6 * n[1]), z = versEcran(camera, c.x + 6 * n[0], c.y + 6 * n[1]);
    b.ctl.bouton('lame');
    b.glisser({ x: a.x + bx, y: a.y + by }, { x: z.x + lx, y: z.y + ly });
    const f = b.lances[0] ?? b.soumis[0];
    ouvre = atteint = !!f && f.type === 'couper' && (f.cible ?? 1) === cible.cible;
    return { ouvre, atteint, loupe, type: f ? f.type : 'rien' };
  }
  const point = cible.puce ? puceDe(vue, cible.numero) : cible, p = versEcran(camera, point.x, point.y);
  // refondu (décision 91 a, J2-60 i : sur une cellule du corps qui porte un gisement, le toucher donne l'Appel ; la feuille
  // du corps s'ouvre par un toucher hors gisement ou par l'appui long de 500 ms) : la feuille d'une de tes structures se
  // demande par l'appui long, partout ; ancienne forme, un toucher pour toute cible :
  //   b.toucher(p.x + bx, p.y + by);
  if (cible.genre === 'structure') b.appuiLong(p.x + bx, p.y + by); else b.toucher(p.x + bx, p.y + by);
  let e = b.ctl.etat(), candidats = null;
  if (e.loupe) {
    const l = e.loupe;
    candidats = l.candidats; loupe = true;
    b.toucher(l.cx + (p.x - l.x) * l.facteur + lx, l.cy + (p.y - l.y) * l.facteur + ly);
    e = b.ctl.etat();
  }
  const voulue = { ...cible, t: typeof cible.t === 'number' ? cible.t : undefined };
  ouvre = !!e.feuille && memeCible(e.feuille, voulue);
  atteint = ouvre || (!!e.feuille && (e.feuille.puces ?? []).some(q => memeCible(q, voulue))) || (!!candidats && candidats.some(q => memeCible(q, voulue)));
  const commande = b.lances[0] ?? b.soumis[0];
  return { ouvre, atteint, loupe, type: commande ? commande.type : e.feuille ? 'feuille' : 'rien' };
}

// la normale au squelette d'une structure fabriquée, à sa puce : perpendiculaire au pas vers la cellule voisine de
// l'empreinte (champ 4) la plus éloignée parmi les 8 voisines, ou (0, 1)
function normaleEcran(vue, c) {
  const x = Math.floor(c.x), y = Math.floor(c.y), rang = vue.structure[y * vue.W + x];
  for (const [dx, dy] of [[1, 0], [1, 1], [0, 1], [-1, 1]]) {
    const i = (y + dy) * vue.W + x + dx, j = (y - dy) * vue.W + x - dx;
    if (rang > 0 && (vue.structure[i] === rang || vue.structure[j] === rang)) { const l = Math.hypot(dx, dy); return [-dy / l, dx / l]; }
  }
  return [0, 1];
}

/**
 * Les touchers d'une graine sur un écran : `parVue` par instant, chacun sur une cible tirée uniformément parmi les cibles
 * de l'instant, bruité selon `bruit` (BRUITS de touchers.mjs). Rend `{ n, ouvre, atteint, loupes, mauvaisType, parGenre,
 * echecs }` ; mauvaisType compte les gestes dont le résultat est d'un autre type que le voulu (une commande quand une
 * feuille était voulue, une autre commande que la voulue ; « rien » n'est pas un autre type).
 */
export function toucherGraineJ2(graine, alea, ecran, { parVue = 10, bruit = 'carre' } = {}) {
  const { camera, d } = cameraJ2(ecran), modele = BRUITS[bruit];
  const bilan = { n: 0, ouvre: 0, atteint: 0, loupes: 0, mauvaisType: 0, parGenre: {}, echecs: [] };
  vuesJ2(graine).forEach((entree, instant) => {
    const cibles = ciblesJ2(entree.etat, d);
    for (let k = 0; k < parVue; k++) {
      const cible = cibles[alea.entier(cibles.length)], [bx, by] = modele.tirer(alea), [lx, ly] = modele.tirer(alea);
      const r = toucherCibleJ2(camera, d, entree, cible, bx, by, lx, ly);
      const g = bilan.parGenre[cible.genre] ??= { n: 0, ouvre: 0, atteint: 0, loupes: 0 };
      bilan.n++; g.n++;
      if (r.ouvre) { bilan.ouvre++; g.ouvre++; } else bilan.echecs.push({ instant, cible: { genre: cible.genre, numero: cible.numero, k: cible.k }, bx, by, atteint: r.atteint, type: r.type });
      if (r.atteint) { bilan.atteint++; g.atteint++; }
      if (r.loupe) { bilan.loupes++; g.loupes++; }
      if (r.type !== 'rien' && r.type !== cible.voulu) bilan.mauvaisType++;
    }
  });
  return bilan;
}

