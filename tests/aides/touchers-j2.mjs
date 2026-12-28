// J2-55 Touchers et J2-57 Corpus des gestes (cahier du jalon 2, § 2 G, § 5.7 et § 6 ; lot I, tâche I2) : des touchers
// bruités de ± 12 px sur les cibles des lieux 2 à 4 (cellules d'Azur, épingles, épingles de Poussée, épingle d'une rivale,
// structures, la tienne et celle d'Azur, Lame en travers d'une veine, cartes de la pioche, crans du panneau Pouls), au
// palier × 1, loupe comprise, en paysage (823 × 707) et en portrait (369 × 905), joués par le contrôle du J2 (gestes
// compris). Tant que les trames des parties du Scripté (lot L) n'existent pas, les états sont fabriqués : les dix instants
// d'Éveil d'une graine (eveil-trame.mjs, etatsEveil), plus Azur (organisme 2), une bande de 17 × 6 cellules à l'est-sud,
// son Pont, une épingle d'Azur, et une Poussée sur ta première épingle.
import { creerControle } from '../../src/interface/controle.js';
import { creerCamera, redimensionner, poserBoite, versEcran, versMonde } from '../../src/interface/camera.js';
import { couchesJ2 } from '../../src/interface/lentilles.js';
import { memeCible } from '../../src/interface/selection.js';
import { disposition, cartesPioche, cransPouls, placeSous, feuilleDe } from '../../src/interface/hud.js';
import { creerLecteur, coderStructure, coderEtat, TYPES_STRUCTURE, GENRES_INTENTION, VIDE } from '../../src/interface/lecteur-trame.js';
import { trameEveil, etatsEveil, segment, CX, CY, RAYON } from './eveil-trame.mjs';
import { BRUITS, BOITE_EVEIL } from './touchers.mjs';
// (lot I4b, J3-93 première passe)
import { rectsDecisions, rectConfirmer } from './rivale-acte2.mjs';
import { bouton as texteBouton } from '../../src/interface/textes/acte1.js';
import { COMMANDES, RAISONS } from '../../src/logique/trame-format.js';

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
// (lot I4b : `notions` en option, NOTIONS_LAMPE par défaut ; forme d'avant : banc(camera, vue, d, boite = BOITE_EVEIL),
// notions: NOTIONS_LAMPE)
export function banc(camera, vue, d, boite = BOITE_EVEIL, notions = NOTIONS_LAMPE) {
  poserBoite(camera, boite);
  const soumis = [], lances = [], ctl = creerControle({
    camera, notions, solidite: 2, soumettre: c => soumis.push(c), lancerFantome: c => lances.push(c),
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
// (lot I4b : l'option `notions`, passée au banc ; forme d'avant : { boite = BOITE_EVEIL } et banc(camera, vue, d, boite))
export function toucherCibleJ2(camera, d, entree, cible, bx, by, lx, ly, { boite = BOITE_EVEIL, notions = NOTIONS_LAMPE } = {}) {
  const vue = cible.genre === 'carte' ? entree.pioche : entree.vue, b = banc(camera, vue, d, boite, notions);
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
    const f = b.lances[0] ?? b.soumis[0], refus = b.ctl.etat().refus;
    // refondu (décision 155 g, D6 : la Lame lit le refus de la commande au tracé et ne lance pas l'aperçu d'une coupe qui serait
    // refusée) : loin du corps du joueur, le geste juste sur le pont d'une rivale est cette coupe-là refusée, « Trop loin pour
    // couper » ; un tracé dans le vide (raison « invalide ») reste un échec. Ancienne forme :
    //   ouvre = atteint = !!f && f.type === 'couper' && (f.cible ?? 1) === cible.cible;
    const loin = !f && cible.sur === 'pont' && !!refus && refus.commande === COMMANDES.couper && refus.raison === RAISONS.horsTerritoire;
    ouvre = atteint = loin || (!!f && f.type === 'couper' && (f.cible ?? 1) === cible.cible);
    return { ouvre, atteint, loupe, type: f || loin ? 'couper' : 'rien' };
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
  const nommee = !!e.feuille && (e.feuille.puces ?? []).some(q => memeCible(q, voulue)), commande = b.lances[0] ?? b.soumis[0];
  // refondu (décision 163 a : une rivale se vise là où on la voit, et ne cède qu'à une épingle, un cœur, un flocon libre ou une cellule à
  // toi plus proche du doigt). Sa peau passe donc devant ses structures : le toucher juste sur l'une d'elles ouvre la feuille de la
  // rivale, où elle a sa puce. Et le bruit qui met le doigt plus près de ton corps que d'elle vise ton corps : la feuille d'une de tes
  // structures garde la puce de la rivale (atteint, comme avant) ; sans structure là, ton corps répond (l'Appel au sol, ou son mot).
  // Ancienne forme : ouvre = !!e.feuille && memeCible(e.feuille, voulue);
  //   atteint = ouvre || nommee || (!!candidats && candidats.some(q => memeCible(q, voulue)));
  ouvre = !!e.feuille && (memeCible(e.feuille, voulue) || (cible.genre === 'structureAutre' && e.feuille.genre === 'rivale' && e.feuille.org === cible.org && nommee));
  // refondu (tâche T2b-20, décisions 254 b 3 et 257 : un bras à toi s'ouvre du premier toucher) : là, ton corps répond aussi par la feuille de ton bras. Ancienne forme : seulement !e.feuille
  const toi = cible.genre === 'rivale' && !candidats && plusPresDeToi(vue, camera, p.x + bx, p.y + by, cible.org) && (e.feuille ? e.feuille.genre === 'branche' : commande?.type === 'appeler' || e.message?.cle === 'corps');
  // refondu (T2b-1b, décision 192 : sur un flocon, une odeur ou une tache, le toucher pose un Appel, l'épingle d'un Appel d'une rivale dessous ou non) : cette
  // épingle s'atteint alors par l'appui long, comme une de tes structures. Ancienne forme : sans ce dernier cas, un toucher pour toute épingle.
  const longue = () => { const q = banc(camera, vue, d, boite, notions); q.appuiLong(p.x + bx, p.y + by); const { feuille: f, loupe: l } = q.ctl.etat(); return [...(f ? [f, ...(f.puces ?? [])] : []), ...(l ? l.candidats : [])].some(z => memeCible(z, voulue)); };
  atteint = ouvre || nommee || toi || (!!candidats && candidats.some(q => memeCible(q, voulue))) || (cible.genre === 'epingleRivale' && commande?.type === 'appeler' && longue());
  return { ouvre, atteint, loupe, type: commande ? commande.type : e.feuille ? 'feuille' : 'rien' };
}

// (décision 163 a) le point (sx, sy) de l'écran est-il plus près d'une de tes cellules que de toutes celles de la rivale `org` ?
function plusPresDeToi(vue, camera, sx, sy, org) {
  const w = versMonde(camera, sx, sy), d = [Infinity, Infinity];
  for (let i = 0; i < vue.N; i++) { const k = vue.proprio[i] === 1 ? 0 : vue.proprio[i] === org ? 1 : -1; if (k >= 0) d[k] = Math.min(d[k], Math.hypot(i % vue.W + 0.5 - w.x, Math.floor(i / vue.W) + 0.5 - w.y)); }
  return d[0] < d[1];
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


// ---------------------------------------------------------------- J3-93, première passe (lot I4b, trames fabriquées)
//
// J3-93 (cahier du jalon 3, § 10.B) : 1 000 touchers bruités de ± 12 px par orientation sur les cibles de l'acte II,
// palier × 1 et loupe, règle D13. Première passe en I4, sur trames fabriquées : les dix instants d'Éveil d'une graine
// (etatsEveil), où la bande de l'organisme 2 devient le Lichen (souche 4, ligne du champ 39 avec une proposition ouverte)
// relié au corps par un pont d'une cellule de large de (52, 52) à la case de contact (69, 72) ; Carmin (organisme 3,
// souche 3) en bande au nord, son raid en cours (champ 39) ; l'épingle avec proposition (genre 11) sur la case de contact
// du joueur, comme l'écrit trame.js ; l'épingle du raid (genre 10) au milieu du pont. Le cœur porte S et P (K = 2).
// Cibles : cellules du Lichen et de Carmin (à 6 cellules au moins de toute épingle), l'épingle avec proposition, l'épingle
// du raid ; et les boutons de la feuille de la rivale ([Troc]), de chaque étape de la feuille de Troc (T1 à T5) et de
// l'épingle avec proposition ([Accepter]), placés par le modèle de rectsDecisions et rectConfirmer (rivale-acte2.mjs).
// La seconde passe (I6) rejoue J3-93 sur les états des parties du Scripté et au banc par le robot.

/** Les notions de J3-93 : celles de La lampe et les actes d'échange de l'acte II. */
export const NOTIONS_ACTE2 = Object.freeze([...NOTIONS_LAMPE, 'troc', 'tribut', 'pacte', 'fusionner']);
/** Le Lichen (organisme 2) et Carmin (organisme 3) des trames fabriquées. */
export const LICHEN = 2, CARMIN = 3;
/** La case de contact du joueur (bout du pont) et l'épingle du raid (milieu du pont). */
export const CONTACT_LICHEN = Object.freeze({ x: 69, y: 72 }), EPINGLE_RAID = Object.freeze({ x: 60, y: 61 });
/** Le Troc des boutons : 20 S contre P ; son aperçu au champ 45 (y = 7). */
export const TROC_ACTE2 = Object.freeze({ k1: 0, montant: 0, x: 20, k2: 1, y: 7 });
const PONT = segment(52, 52, CONTACT_LICHEN.x, CONTACT_LICHEN.y);

/** L'état de l'acte II fabriqué de l'instant : celui du J2 (etatJ2), le Lichen, Carmin, le pont, les deux épingles, le champ 39. */
export function etatActe2(etat, { apercu = false, refus = false } = {}) {
  const base = etatJ2(etat), corps = [...base.corps];
  const dans = new Set(corps.map(([x, y]) => y * 104 + x));
  for (const [x, y] of PONT) if (!dans.has(y * 104 + x)) { dans.add(y * 104 + x); corps.push([x, y]); }
  const lichen = base.etrangers.filter(([x, y]) => !dans.has(y * 104 + x)), carmin = [];
  for (let y = 12; y <= 16; y++) for (let x = 60; x <= 76; x++) if (libre(x, y) && !dans.has(y * 104 + x)) carmin.push([x, y, CARMIN]);
  const tic = base.tic + (refus ? 1 : 0), c0 = base.coeurs[0];
  // le champ 39 (colonnes RL_* : Humeur, Pacte, Pacte rompu, Front commun, seuil, part, k1, x, k2, y, fin, dons, phase
  // du raid, pont, t_A, contact ami, besoins) : le Lichen propose 40 P contre 12 S jusqu'à tic + 180 ; Carmin raide
  const relations = [
    [3, -1, -1, 0, 0, 0, 1, 40, 0, 12, base.tic + 180, 0, 0, 0, 0, 0, 2, 1, -1],
    [-2, -1, -1, 0, 0, 0, 0, 0, 0, 0, -1, 0, 1, 7, base.tic + 120, 0, 1, 0, -1],
  ];
  return {
    ...base, tic, corps, etrangers: [...lichen, ...carmin],
    coeurs: [{ ...c0, tresor: [60, 40, 0], plafond: [120, 60, 0] }],
    j2: {
      ...base.j2,
      souches: [[1, 1, 60, 0, 0, 0, 1, corps.length, 0, 0], [LICHEN, 4, 120, 0, 0, 3, 1, lichen.length, 5000, 50000], [CARMIN, 3, 60, 0, 0, -2, 1, carmin.length, 5000, 20000]],
      intentionsAutres: [
        [LICHEN, GENRES_INTENTION.trocPropose, CONTACT_LICHEN.x, CONTACT_LICHEN.y, 1, base.tic + 180],
        [CARMIN, GENRES_INTENTION.raid, EPINGLE_RAID.x, EPINGLE_RAID.y, 1, base.tic + 300],
      ],
    },
    j3: {
      relations,
      ...(apercu ? { apercuActe: [COMMANDES.traiter, LICHEN, TROC_ACTE2.k1, TROC_ACTE2.x, TROC_ACTE2.k2, TROC_ACTE2.y, 0, 0] } : {}),
    },
    ...(refus ? { evenements: [{ type: 'refus', a1: COMMANDES.traiter, a2: 21, a3: 0 }] } : {}),
  };
}

/** Les vues de l'acte II d'une graine : dix instants ; chacun avec la vue, celle qui porte l'aperçu du Troc (T4) et celle du tic suivant avec le refus 21 (T5). */
export function vuesActe2(graine) {
  return etatsEveil(graine).map(e => ({
    etat: etatActe2(e),
    vue: creerLecteur().lire(trameEveil(etatActe2(e))),
    apercu: creerLecteur().lire(trameEveil(etatActe2(e, { apercu: true }))),
    refus: creerLecteur().lire(trameEveil(etatActe2(e, { refus: true }))),
  }));
}

/** Les cellules visées du Lichen et de Carmin : à 6 cellules au moins de chaque épingle et de la puce du Pont d'Azur gardé. */
export const CELLULES_ACTE2 = Object.freeze([[LICHEN, 80, 72], [LICHEN, 83, 73], [LICHEN, 81, 74], [CARMIN, 64, 14], [CARMIN, 68, 13], [CARMIN, 72, 15]]);
/**
 * Les cibles de J3-93 : `{ genre, ..., voulu }`. Sur la carte (palier × 1, loupe comprise) : 'rivale' (cellule), 
 * 'epingleRivale' (rang 0 : la proposition ; rang 1 : le raid), voulu 'feuille'. Boutons : `{ genre: 'bouton', etape,
 * nom, k, voulu: 'bouton' }`, etape : 'rivale' ([Troc]), 1 à 5 (la feuille de Troc ; 4 compte [‹] et [Confirmer]),
 * 'proposition' ([Accepter]).
 */
export function ciblesActe2() {
  const cibles = [];
  for (const [org, x, y] of CELLULES_ACTE2) cibles.push({ genre: 'rivale', org, x: x + 0.5, y: y + 0.5, voulu: 'feuille' });
  // (lot I4c, décision 141 c) l'épingle avec proposition est visée là où l'écran la dessine (dessinee : epingleDessinee) ;
  // forme d'avant : { genre: 'epingleRivale', org: LICHEN, rang: 0, x: CONTACT_LICHEN.x + 0.5, y: CONTACT_LICHEN.y + 0.5, voulu: 'feuille' }
  cibles.push({ genre: 'epingleRivale', org: LICHEN, rang: 0, x: CONTACT_LICHEN.x + 0.5, y: CONTACT_LICHEN.y + 0.5, voulu: 'feuille', dessinee: true });
  cibles.push({ genre: 'epingleRivale', org: CARMIN, rang: 1, x: EPINGLE_RAID.x + 0.5, y: EPINGLE_RAID.y + 0.5, voulu: 'feuille' });
  const b = (etape, nom, k) => cibles.push({ genre: 'bouton', etape, nom, k, voulu: 'bouton' });
  b('rivale', 'troc');
  b(1, 'donne', 0); b(1, 'donne', 1);
  b(2, 'montant', 0); b(2, 'montant', 1); b(2, 'retour');
  b(3, 'demande', 1); b(3, 'retour');
  b(4, 'confirmer'); b(4, 'retour');
  b(5, 'refaire');
  b('proposition', 'accepter');
  return cibles;
}

/**
 * (lot I4c, décision 141 c) Le centre de l'épingle avec proposition de la rivale org tel que l'écran le dessine
 * (couchesJ2, epinglesRivales, genre trocPropose), en cellules du monde (le centre d'une case x est x + 0,5) ; null
 * sans telle épingle. La caméra est posée sur la boîte du banc.
 */
export function epingleDessinee(camera, vue, org = LICHEN) {
  poserBoite(camera, BOITE_EVEIL);
  const o = couchesJ2(vue, {}, camera).epinglesRivales.find(e => e.org === org && e.genre === 'trocPropose');
  return o ? versMonde(camera, o.x, o.y) : null;
}

// le chemin jusqu'à l'étape d'un bouton, sans bruit (un toucher au centre de la cellule, et dans la loupe au centre)
function toucherCentre(b, camera, x, y) {
  const p = versEcran(camera, x, y);
  b.toucher(p.x, p.y);
  const l = b.ctl.etat().loupe;
  if (l) b.toucher(l.cx + (p.x - l.x) * l.facteur, l.cy + (p.y - l.y) * l.facteur);
}
function cheminBouton(b, camera, entree, etape) {
  // (lot I4c, 141 c) au centre de l'épingle dessinée ; forme d'avant : toucherCentre(b, camera, CONTACT_LICHEN.x + 0.5, CONTACT_LICHEN.y + 0.5)
  if (etape === 'proposition') { const w = epingleDessinee(camera, entree.vue); toucherCentre(b, camera, w.x, w.y); return b.ctl.etat().feuille?.genre === 'epingleRivale'; }
  const [, x, y] = CELLULES_ACTE2[0];
  toucherCentre(b, camera, x + 0.5, y + 0.5);
  if (b.ctl.etat().feuille?.genre !== 'rivale') return false;
  if (etape === 'rivale') return true;
  let ok = b.ctl.bouton('troc');
  if (etape >= 2) ok = ok && b.ctl.bouton('donne', TROC_ACTE2.k1);
  if (etape >= 3) ok = ok && b.ctl.bouton('montant', TROC_ACTE2.montant);
  if (etape >= 4) { ok = ok && b.ctl.bouton('demande', TROC_ACTE2.k2); b.ctl.trame(entree.apercu); }
  if (etape >= 5) { ok = ok && b.ctl.bouton('confirmer'); b.ctl.trame(entree.refus); ok = ok && b.ctl.etat().feuille?.issue?.genre === 'refus'; }
  return ok && b.ctl.etat().feuille?.genre === 'troc' && b.ctl.etat().feuille.etape === etape;
}

/**
 * Un toucher bruité de J3-93 sur une cible (bx, by : le bruit du premier contact ; lx, ly : celui du second, dans la loupe).
 * Rend `{ ouvre, atteint, loupe, type, chemin }` : pour la carte, comme toucherCibleJ2 (notions de l'acte II) ; pour un
 * bouton, ouvre si le doigt tombe dans le rectangle du bouton voulu et que le contrôle le prend ; chemin : faux si l'étape
 * du bouton n'a pas été atteinte sans bruit (compté comme un échec).
 */
export function toucherCibleActe2(camera, d, ecran, entree, cible, bx, by, lx, ly) {
  // (lot I4c, 141 c) l'épingle avec proposition visée où elle est dessinée (forme d'avant : la cible telle quelle, au centre
  // de la case de contact)
  if (cible.dessinee) { const w = epingleDessinee(camera, entree.vue, cible.org); cible = { ...cible, x: w.x, y: w.y }; }
  if (cible.genre !== 'bouton') return { ...toucherCibleJ2(camera, d, entree, cible, bx, by, lx, ly, { notions: NOTIONS_ACTE2 }), chemin: true };
  const b = banc(camera, entree.vue, d, BOITE_EVEIL, NOTIONS_ACTE2);
  if (!cheminBouton(b, camera, entree, cible.etape)) return { ouvre: false, atteint: false, loupe: false, type: 'rien', chemin: false };
  const vue = cible.etape === 4 ? entree.apercu : cible.etape === 5 ? entree.refus : entree.vue;
  const e = b.ctl.etat(), f = feuilleDe(vue, e.feuille, { notions: NOTIONS_ACTE2, actes: [] });
  const decisions = f ? f.decisions : [], rects = rectsDecisions({ ...f, decisions }, ecran, { sousFantome: !!e.fantome });
  const boutons = rects.map(r => ({ ...decisions[r.k], rect: r }));
  if (cible.nom === 'confirmer') boutons.push({ nom: 'confirmer', rect: rectConfirmer(ecran, 'Fantôme 0 %', texteBouton('confirmer')) });
  const voulu = boutons.findIndex(q => q.nom === cible.nom && (cible.k === undefined || q.k === cible.k));
  if (voulu < 0) return { ouvre: false, atteint: false, loupe: false, type: 'rien', chemin: false };
  const r = boutons[voulu].rect, k = placeSous(boutons.map(q => q.rect), r.x + r.l / 2 + bx, r.y + r.h / 2 + by);
  const pris = k >= 0 && (boutons[k].k === undefined ? b.ctl.bouton(boutons[k].nom) : b.ctl.bouton(boutons[k].nom, boutons[k].k));
  const ouvre = k === voulu && pris;
  return { ouvre, atteint: ouvre, loupe: false, type: k >= 0 ? 'bouton' : 'rien', chemin: true };
}

/** Les touchers de J3-93 d'une graine sur un écran (comme toucherGraineJ2) : `{ n, ouvre, atteint, loupes, chemins, parGenre, echecs }`. */
export function toucherGraineActe2(graine, alea, ecran, { parVue = 10, bruit = 'carre' } = {}) {
  const { camera, d } = cameraJ2(ecran), modele = BRUITS[bruit], cibles = ciblesActe2();
  const bilan = { n: 0, ouvre: 0, atteint: 0, loupes: 0, chemins: 0, parGenre: {}, echecs: [] };
  vuesActe2(graine).forEach((entree, instant) => {
    for (let k = 0; k < parVue; k++) {
      const cible = cibles[alea.entier(cibles.length)], [bx, by] = modele.tirer(alea), [lx, ly] = modele.tirer(alea);
      const r = toucherCibleActe2(camera, d, ecran, entree, cible, bx, by, lx, ly);
      const nom = cible.genre === 'bouton' ? `bouton ${cible.etape} ${cible.nom}` : cible.genre === 'rivale' ? `rivale ${cible.org}` : `epingleRivale ${cible.rang}`;
      const g = bilan.parGenre[nom] ??= { n: 0, ouvre: 0, atteint: 0, loupes: 0 };
      bilan.n++; g.n++;
      if (r.ouvre) { bilan.ouvre++; g.ouvre++; } else bilan.echecs.push({ instant, cible: nom, bx, by, atteint: r.atteint, type: r.type, chemin: r.chemin });
      if (r.atteint) { bilan.atteint++; g.atteint++; }
      if (r.loupe) { bilan.loupes++; g.loupes++; }
      if (!r.chemin) bilan.chemins++;
    }
  });
  return bilan;
}
