// PLASMODE v2 — la table des ordres de la barre (tâche S1-2c1 ; décision 161 a du cahier du J3) : une case, une ligne de données. Le contrôle
// (controle.js), la barre (barre.js), la disposition (hud.js) et la toile (trace-ordres.js) la lisent ; aucun n'a de cas pour une case.
//
// Une ligne porte : `nom` et `mot` (la case), `signe` (son dessin, tracés SVG dans 24 × 24), `code` et `lettre` (sa touche ; null : aucune),
// `notion` (celle du lieu qui l'ouvre), `reserve` (celles qui lui gardent sa place, vide, dès le chargement du lieu), `ecrite` (faux : la
// place seule, sa règle d'écran vient avec une autre tâche), `prix` (en jetons), `aide` (la ligne au-dessus de la barre, textes/ordres.js)
// et `viser`. Ouvrir [Relier] ou [Cœur] : passer `ecrite` à vrai et écrire leur `aide` et leur `viser`.
//
// `viser(c)` dit ce que l'ordre ferait au point visé, d'après la trame seule ; le toucher, le glisser, la croix du clavier et l'aperçu du
// survol lisent la même réponse : l'écran montre avant ce qu'il fera après. c : `{ vue, w (pointVise de camera.js), echelle, aimant (px),
// jeu (px, autour du dernier jalon), candidats (selection.js), jalons, apercu (apercuRoute, ou sa mémoire), et ce que la trame ne montre pas
// encore : premiere (le numéro de l'épingle qui passe « d'abord », 0 : aucune), autres (le nombre d'Appels en route), enRoute(x, y) (l'Appel
// parti vers cette cellule, controle.js, appelEnRoute, ou null) ; rivale : celle que vise ce point, ou null, la même pour le toucher, le
// glisser et la barre (163 a ; visee.js, rivaleVisee), `souche` : la sienne ; doute : ce point est à la fois sur sa peau et sur un
// flocon libre (164 a), la cellule de ce flocon, sinon null : au repos un toucher ouvre sa feuille, un ordre armé prend le flocon (166 a) }`. Réponse :
//   { commande   la commande à soumettre, ou null
//     enRoute    { x, y, typeAppel, ordre } ou { x, y, dabord } : l'Appel déjà parti reçoit l'ordre, sans commande ni jeton ; ou null
//     dabord     vrai : l'Appel de `commande` passe d'abord dès que son épingle est posée
//     jalon      [x, y] à ajouter à l'esquisse, ou null ;  envoi   vrai : la Route part
//     refus      null, { cle, … } (textes/ressenti.js) ou { commande, raison } (codes de la trame) : l'ordre reste armé
//     dite       vrai : la bulle dit déjà la cause de ce refus, la ligne du haut ne la redit pas à l'œil (164 h)
//     mot        la bulle ;  x, y   la cellule visée ;  disque   le rayon à dessiner, en cellules (0 : aucun)
//     chemin     les cellules du tracé, ou null }
import {
  JOUEUR, PROPRIO_MUR, COMMANDES, RAISONS, VIDE, EP_NUMERO, EP_X, EP_Y, EP_TYPE, EP_LARGEUR, EP_LIGNES, TYPES_EPINGLE,
} from './lecteur-trame.js';
import { cibleAppel, celluleCorpsAimantee, floconDessine } from './selection.js';
import { gisementDe, tenirConvient, tenirAttire, RAYON_Z } from './vue-ecran.js';
import { JAMAIS, epinglePremiere, refusDabord, refusTenir } from './offre.js';
import { apercuRoute, JALONS_MIN, JALONS_MAX } from './route.js';
import { AIDES, BULLES, bulleJalon, bulleJalonRefuse, bulleRivale } from './textes/ordres.js';

const reponse = (x, y, mot, o = null) => ({ commande: null, enRoute: null, dabord: false, jalon: null, envoi: false, refus: null, dite: false, mot, x, y, disque: 0, chemin: null, ...o });
const refuse = (x, y, mot, refus, o = null) => reponse(x, y, mot, { refus, ...o });
const proprioA = (vue, x, y) => (x >= 0 && y >= 0 && x < vue.W && y < vue.H ? vue.proprio[y * vue.W + x] : -1);
// (166 b) ni [D'abord] ni [Tenir] ne servent une rivale : la bulle dit qui elle est et quoi toucher
const surRivale = (ordre, x, y, souche) => refuse(x, y, bulleRivale(ordre, souche), { cle: 'rivale', ordre, souche }, { dite: true });
const appeler = c => ({ type: 'appeler', x: c.x, y: c.y, typeAppel: c.typeAppel });
const personne = () => null;
const epingleSous = candidats => { for (const c of candidats) if (c.genre === 'epingle') return c; return null; };
// (157 b) les épingles d'Appel qui servent un flocon : Prendre, le sol et Tenir (ni la Morsure, ni le soin, ni la Route)
/** Les types d'épingle d'un Appel qui sert un flocon. */
export const APPELS_FLOCON = Object.freeze([TYPES_EPINGLE.gisement, TYPES_EPINGLE.etendue, TYPES_EPINGLE.tenir]);
/** La ligne du champ 9 de l'épingle d'Appel déjà posée sur le flocon de la cellule (x, y), ou −1. */
export function epingleDuFlocon(vue, x, y) {
  const g = gisementDe(vue, y * vue.W + x), E = vue.epingles;
  if (g >= 0) for (let r = 0; r < EP_LIGNES; r++) {
    const b = r * EP_LARGEUR;
    if (E[b + EP_NUMERO] !== VIDE && APPELS_FLOCON.includes(E[b + EP_TYPE]) && gisementDe(vue, E[b + EP_Y] * vue.W + E[b + EP_X]) === g) return r;
  }
  return -1;
}

/** (S1-1b, § 3.2) La cible de Tenir au point visé : un flocon tenu à l'aimant près, sinon la cellule de son corps, sinon celle d'un Appel. */
export function cibleTenir(vue, w, echelle, aimant) {
  const a = cibleAppel(vue, w.x, w.y, echelle, aimant, w);
  if (a !== null && a.typeAppel === 'gisement' && tenirConvient(vue, a.x, a.y)) return a;
  const i = celluleCorpsAimantee(vue, w.x, w.y, echelle, aimant);
  return i >= 0 ? { x: i % vue.W, y: (i - (i % vue.W)) / vue.W, typeAppel: 'etendue' } : a;
}

// [Appel], l'ordre au repos : la cible choisit, Prendre ou Explorer. Sa commande est celle du toucher et du glisser (controle.js) ; ici, le mot.
function viserAppel({ vue, w, echelle, aimant, candidats, rivale = null, doute = null }) {
  const x = Math.floor(w.x), y = Math.floor(w.y), p = proprioA(vue, x, y);
  if (rivale !== null || doute !== null || (candidats.length > 0 && candidats[0].genre !== 'structure')) return reponse(x, y, BULLES.feuille);
  if (p === JOUEUR && gisementDe(vue, y * vue.W + x) < 0) return reponse(x, y, candidats.length > 0 ? BULLES.feuille : null);
  const c = p < 0 ? null : cibleAppel(vue, w.x, w.y, echelle, aimant, w);
  return c === null ? refuse(x, y, null, { cle: p === PROPRIO_MUR ? 'mur' : 'dehors' }) : reponse(c.x, c.y, c.typeAppel === 'gisement' ? BULLES.prendre : BULLES.explorer);
}

function viserTenir({ vue, w, echelle, aimant, candidats, rivale = null, souche = 2, enRoute = personne }) {
  const x = Math.floor(w.x), y = Math.floor(w.y), sous = epingleSous(candidats), raison = sous === null ? JAMAIS : refusTenir(vue, sous.numero);
  // (166 a) sur un point douteux, cibleTenir prend le flocon s'il est tenu, sinon ton corps : jamais la rivale
  const c = rivale !== null ? null : cibleTenir(vue, w, echelle, aimant), convient = c !== null && tenirConvient(vue, c.x, c.y);
  // la même épingle devient Tenir (sans jeton de plus) : celle du doigt, ou celle de l'Appel déjà posé sur ce flocon
  let r = raison === 0 ? sous.rang : -1;
  if (r < 0 && convient && c.typeAppel === 'gisement') r = epingleDuFlocon(vue, c.x, c.y);
  if (r >= 0) {
    const b = r * EP_LARGEUR, E = vue.epingles, ex = E[b + EP_X], ey = E[b + EP_Y];
    if (E[b + EP_TYPE] === TYPES_EPINGLE.tenir || enRoute(ex, ey)?.tenir === true) return refuse(ex, ey, BULLES.tenirRien, { cle: 'dejaTenu' });
    return reponse(ex, ey, tenirAttire(vue, ex, ey) ? BULLES.tenirFlocon : BULLES.tenirBras, { commande: { type: 'remplacer', epingle: E[b + EP_NUMERO], x: ex, y: ey, ordre: 'tenir' }, disque: tenirAttire(vue, ex, ey) ? 0 : RAYON_Z });
  }
  if (convient) {
    const flocon = tenirAttire(vue, c.x, c.y), mot = flocon ? BULLES.tenirFlocon : BULLES.tenirBras, disque = flocon ? 0 : RAYON_Z, a = enRoute(c.x, c.y);
    // (contre-s1-2c1-b.md, n1) celui qui va vers une cellule libre au bord du corps n'est pas ce que vise [Tenir] : le bras visé l'est
    if (a === null || a.route || !tenirConvient(vue, a.x, a.y)) return reponse(c.x, c.y, mot, { commande: { ...appeler(c), ordre: 'tenir' }, disque });
    // (contre-s1-2c1.md, m1) l'Appel déjà parti vers ce flocon devient Tenir : un second prendrait un jeton pour rien
    return a.tenir ? refuse(a.x, a.y, BULLES.tenirRien, { cle: 'dejaTenu' }) : reponse(a.x, a.y, mot, { enRoute: { x: a.x, y: a.y, typeAppel: c.typeAppel, ordre: 'tenir' }, disque });
  }
  if (rivale !== null && raison <= 0) return surRivale('tenir', x, y, souche);
  return refuse(x, y, BULLES.tenirRien, raison > 0 ? { commande: COMMANDES.remplacer, raison } : { cle: 'tenirCible' });
}

function viserDabord({ vue, w, echelle, aimant, candidats, rivale = null, souche = 2, doute = null, premiere = epinglePremiere(vue), autres = 0, enRoute = personne }) {
  const x = Math.floor(w.x), y = Math.floor(w.y), sous = epingleSous(candidats), p = proprioA(vue, x, y);
  // (contre-s1-2c1.md, D1) l'épingle, ou l'Appel parti, qui passe déjà d'abord ne le fera plus (docs/v2/s1/SPEC.md § 2.2) : la bulle le dit
  const mot = deja => (deja ? BULLES.plusServir : BULLES.servir), parti = a => reponse(a.x, a.y, mot(a.dabord), { enRoute: { x: a.x, y: a.y, dabord: !a.dabord } });
  const prioriser = (numero, ex, ey) => {
    const a = enRoute(ex, ey);
    if (a !== null && a.remplace === numero) return parti(a);   // elle devient Tenir : celle qui vient à sa place passera d'abord
    const non = refusDabord(vue, numero, autres);   // (163 e, 164 h) la case dit ce que dit le bouton gris de la feuille : un seul Appel, rien à départager
    return non === 0 ? reponse(ex, ey, mot(numero === premiere), { commande: { type: 'prioriser', epingle: numero } })
      : refuse(ex, ey, non === JAMAIS ? BULLES.dabordRien : BULLES.dabordSeul, { commande: COMMANDES.prioriser, raison: non === JAMAIS ? RAISONS.epingleInconnue : non }, { dite: non !== JAMAIS });
  };
  if (sous !== null) return prioriser(sous.numero, sous.x, sous.y);
  if (rivale !== null) return surRivale('dabord', x, y, souche);
  if (p < 0 || p === PROPRIO_MUR) return refuse(x, y, BULLES.dabordRien, { cle: p < 0 ? 'dehors' : 'mur' });
  // sur son corps, seul un flocon révélé est une cible, comme au repos (toucherSol de controle.js)
  const c = doute !== null ? doute : p !== JOUEUR ? cibleAppel(vue, w.x, w.y, echelle, aimant, w) : gisementDe(vue, y * vue.W + x) >= 0 ? { x, y, typeAppel: 'gisement' } : floconDessine(vue, w.x, w.y, w);
  if (c === null || (p > JOUEUR && c.typeAppel !== 'gisement')) return refuse(x, y, BULLES.dabordRien, { cle: 'dabordCible' });
  const r = c.typeAppel === 'gisement' ? epingleDuFlocon(vue, c.x, c.y) : -1, b = r * EP_LARGEUR;
  if (r >= 0) return prioriser(vue.epingles[b + EP_NUMERO], vue.epingles[b + EP_X], vue.epingles[b + EP_Y]);
  const a = enRoute(c.x, c.y);
  if (a !== null) return parti(a);
  return reponse(c.x, c.y, c.typeAppel === 'gisement' ? BULLES.prendreDabord : BULLES.explorerDabord, { commande: appeler(c), dabord: true });
}

function viserRoute({ vue, w, echelle, aimant, jeu, jalons, apercu = apercuRoute }) {
  const n = jalons.length, x0 = Math.floor(w.x), y0 = Math.floor(w.y), dernier = n > 0 ? jalons[n - 1] : null;
  if (dernier !== null && ((x0 === dernier[0] && y0 === dernier[1]) || Math.hypot(w.x - dernier[0] - 0.5, w.y - dernier[1] - 0.5) * echelle <= jeu)) {
    const a = { chemin: apercu(vue, jalons).chemin };
    return n < JALONS_MIN ? refuse(dernier[0], dernier[1], BULLES.courte, { cle: 'routeCourte' }, { dite: true, ...a }) : reponse(dernier[0], dernier[1], BULLES.envoyer, { envoi: true, ...a });
  }
  if (n >= JALONS_MAX) return refuse(x0, y0, BULLES.complete, { cle: 'routeComplete' }, { dite: true, chemin: apercu(vue, jalons).chemin });
  // le flocon sous le doigt attire le jalon, comme un Appel : le dernier jalon sur un flocon finit en Prendre (§ 2.8)
  const c = cibleAppel(vue, w.x, w.y, echelle, aimant, w), x = c !== null ? c.x : x0, y = c !== null ? c.y : y0;
  const a = apercu(vue, [...jalons, [x, y]]), j = a.jalons[n], e = a.etapes.length > 0 ? a.etapes[a.etapes.length - 1] : null;
  if (j.cause !== null) return refuse(x, y, bulleJalonRefuse(j.rang, j.cause), { cle: 'jalon', rang: j.rang, cause: j.cause }, { dite: true, chemin: a.chemin });
  return reponse(x, y, bulleJalon(j.rang, e !== null && e.rang === j.rang ? e.longueur : 1), { jalon: [x, y], chemin: a.chemin });
}

const GOUTTE = 'M12 22.5 L6.6 13.6 A6.6 6.6 0 1 1 17.4 13.6 Z';
const ligne = o => Object.freeze({ code: null, lettre: null, ecrite: true, prix: 1, aide: AIDES[o.nom] ?? null, viser: null, ...o, reserve: Object.freeze(o.reserve ?? [o.notion]), signe: Object.freeze(o.signe.map(Object.freeze)) });
/** (161 a) Les cases de la barre, dans leur ordre fixe. Un tracé de `signe` : { d, trait (épaisseur ; absent : plein), tirets, creux (à la couleur du fond), t }. */
export const CASES = Object.freeze([
  ligne({ nom: 'appel', mot: 'Appel', notion: 'appel', signe: [{ d: GOUTTE }], viser: viserAppel }),
  ligne({ nom: 'dabord', mot: 'D\'abord', notion: 'priorite', code: 'KeyF', lettre: 'F', prix: 0, viser: viserDabord,
    signe: [{ d: GOUTTE, t: 'translate(3.4 3.4) scale(.72)' }, { d: 'M2.8 12 A9.2 9.2 0 1 1 21.2 12 A9.2 9.2 0 1 1 2.8 12', trait: 2.2 }] }),
  ligne({ nom: 'tenir', mot: 'Tenir', notion: 'tenir', code: 'KeyT', lettre: 'T', viser: viserTenir, signe: [{ d: GOUTTE }, { d: 'M9 7 H15 V13 H9 Z', creux: true }] }),
  // (au directeur) la décision 161 ne donne pas de touche à la Route ; R est à Relier, G à « Échéance suivante » (docs/v2/s1/SPEC.md § 3.2) : J, pour jalons, libre dans la table du J2
  ligne({ nom: 'route', mot: 'Route', notion: 'route', code: 'KeyJ', lettre: 'J', viser: viserRoute,
    signe: [{ d: 'M4 19 L10 11 L15 14 L20 5', trait: 2, tirets: '3 2.2' }, { d: 'M1.2 19 a2.8 2.8 0 1 0 5.6 0 a2.8 2.8 0 1 0 -5.6 0 M7.2 11 a2.8 2.8 0 1 0 5.6 0 a2.8 2.8 0 1 0 -5.6 0 M17.2 5 a2.8 2.8 0 1 0 5.6 0 a2.8 2.8 0 1 0 -5.6 0' }] }),
  ligne({ nom: 'relier', mot: 'Relier', notion: 'relier', code: 'KeyR', lettre: 'R', reserve: ['relier', 'route'], ecrite: false,
    signe: [{ d: 'M5 3 V21 M19 3 V21', trait: 3 }, { d: 'M5 9 H19 M5 15 H19', trait: 2 }] }),
  ligne({ nom: 'coeur', mot: 'Cœur', notion: 'deplacerCoeur', reserve: ['deplacerCoeur', 'tenir'], ecrite: false,
    signe: [{ d: 'M12 21 C4 14.5 2.5 10.5 4 7.4 C5.6 4 10 4 12 7.8 C14 4 18.4 4 20 7.4 C21.5 10.5 20 14.5 12 21 Z' }] }),
  ligne({ nom: 'lame', mot: 'Lame', notion: 'coupe', code: 'KeyL', lettre: 'L', signe: [{ d: 'M5 20 L19 4', trait: 3 }] }),
]);
/** Le dessin de [Envoyer], la case de la Route dès son premier jalon. */
export const SIGNE_ENVOYER = Object.freeze([Object.freeze({ d: 'M4 12.5 L10 18.5 L20.5 6', trait: 3 })]);
const PAR_NOM = new Map(CASES.map(c => [c.nom, c]));
/** La case de ce nom, ou undefined. */
export const caseDe = nom => PAR_NOM.get(nom);

const SANS_BARRE = Object.freeze([]);
/**
 * (161 a) Les places de la barre d'un lieu, dans l'ordre, d'après ses notions (aides comprises) : `[{ nom, ouverte }]`. Une place réservée
 * dont la notion n'est pas ouverte, ou dont la règle d'écran n'est pas écrite, reste vide ; elle ne se rend pas aux autres. La barre naît
 * avec le premier ordre qui n'est ni l'Appel ni « d'abord » : à l'Éveil, qui n'a qu'eux, elle n'existe pas ([]).
 */
export function casesBarre(notions) {
  if (!Array.isArray(notions)) return SANS_BARRE;
  const places = [];
  let utile = false;
  for (const c of CASES) {
    if (!c.reserve.some(n => notions.includes(n))) continue;
    const ouverte = c.ecrite && notions.includes(c.notion);
    if (ouverte && c.nom !== 'appel' && c.nom !== 'dabord') utile = true;
    places.push({ nom: c.nom, ouverte });
  }
  return utile ? places : SANS_BARRE;
}

/** (160 a, 161) Un ordre prend-il un jeton libre ? (commandes.js : un Appel, avec son ordre Tenir ou Route, un Soin, une Morsure, une Poussée,
 * une coupe chez une rivale ; ni une coupe de son corps, ni un remplacement, ni « d'abord », ni Lever.) */
export const prendJeton = c => c.type === 'appeler' || c.type === 'mordre' || c.type === 'pousser' || (c.type === 'couper' && c.cible > 0 && c.cible !== JOUEUR);

/** (161 i) Un ordre est-il en cours de visée (une case armée, la Lame comprise) ? La ligne du carnet et les bulles se taisent alors. */
export const ordreEnCours = etat => etat.lame === true || (etat.arme ?? null) !== null;
