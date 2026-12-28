// PLASMODE v2 — les mots écrits à côté des épingles d'une rivale (« Azur te coupe dans 6 s »), et leur place à l'écran (décision 164 d du
// cahier du J3, § 0.46). L'écran du J2 (ecran-j2.js) les trace sur sa toile ; la surcouche (lentilles.js), sur la sienne, écrit les mots du
// ressenti (« 4 cellules usées au contact… »), qui se posaient dessus : elle lit ici où ils sont. La menace passe, l'autre attend.
// (S1-2c2, décision 164 h) Ce qu'une Poussée a fait de son chemin (« 3 cellules sur 8 » ; avant T2b-1a, son reste, « 30 S »), sur son épingle, est de ces mots : « d'abord » s'écrivait dessous.
// Fonctions pures, sans navigateur ; un redessin n'alloue rien sans mot de rivale.
import { versEcranDans } from './camera.js';
import { epinglesRivales, placeEpingleRivale, poussees, soucheMontree } from './vue-ecran.js';
import { GENRES_INTENTION, VI_FAIM, EP_LIGNES, EP_LARGEUR, EP_NUMERO, EP_X, EP_Y, PO_LIGNES, PO_LARGEUR, PO_ORG, PO_EPINGLE, PP_N, PP_FAITES } from './lecteur-trame.js';
import { SOMMET_EPINGLE, SOMMET_JALON, tetesDe, tetesNeuves } from './selection.js';
import { epingleDans, vientManger, avancePoussee } from './textes/acte1.js';
import { pastilleTroc, epingleRaid } from './textes/acte2.js';
import { tronquer } from './garde.js';
import { placerGoutte } from './ecarts.js';

/** Un mot de rivale s'écrit à HAUT_ANNONCE px au-dessus de son épingle, dans un cadre de HAUTEUR_MOT px × l'échelle de l'écran. */
export const HAUT_ANNONCE = 18, HAUTEUR_MOT = 18;
const G = GENRES_INTENTION;

/** (décision 162 e) L'Appel d'Azur affamée sur un flocon est un rendez-vous : elle y vient manger ; (décision 258 a) de toute rivale montrée, dont le champ 51 dit la faim. */
export const vientMangerLa = (vue, l, souche) => l.decompte < 0 && l.genre === G.appelGisement && vue.vivres !== undefined && vue.vivres[VI_FAIM] === 1 && souche === soucheMontree(vue);
/** Le mot de l'épingle `l` (une ligne d'epinglesRivales) d'une rivale de souche `souche` : son geste et dans combien ; null, rien à dire. */
export function motEpingleRivale(vue, l, souche) {
  if (l.decompte < 0) return vientMangerLa(vue, l, souche) ? vientManger(souche) : null;
  // (lot I4, § 2.3) le Troc proposé porte la pastille « Troc » et le décompte de sa fenêtre ; le raid son décompte
  return l.genre === G.trocPropose ? pastilleTroc(l.decompte) : l.genre === G.raid ? epingleRaid(l.decompte) : epingleDans(l.genre, souche, l.decompte, l.cible);
}

/** Une Poussée court sur l'épingle `numero` du joueur. */
export function aPoussee(vue, numero) {
  const T = vue.poussees;
  for (let r = 0; T !== undefined && r < PO_LIGNES; r++) if (T[r * PO_LARGEUR + PO_ORG] > 0 && T[r * PO_LARGEUR + PO_EPINGLE] === numero) return true;
  return false;
}
const TETES = tetesNeuves(), enCours = { n: 0, lignes: [] };
/**
 * Ce qu'une Poussée (une ligne `l` de poussees) a fait de son chemin (champ 56), à l'écran : `{ texte, x, y }` dans `sortie`, centré au-dessus de la tête de son épingle,
 * ou du rang du jalon courant d'une Route ; faux si l'épingle n'est plus là, ou sans une cellule de chemin. `echelle` : celle de l'écran.
 */
export function motPoussee(vue, camera, echelle, l, sortie) {
  if (vue.cheminsPoussee[PP_N] === 0) return false;
  for (let r = 0; r < EP_LIGNES; r++) {
    const b = r * EP_LARGEUR;
    if (vue.epingles[b + EP_NUMERO] !== l.epingle) continue;
    const route = tetesDe(vue, r, TETES).route;
    versEcranDans(camera, (route ? 2 * TETES.xy[0] : 2 * vue.epingles[b + EP_X]) + 1, (route ? 2 * TETES.xy[1] : 2 * vue.epingles[b + EP_Y]) + 1, sortie, 0.5); placerGoutte(camera, route ? TETES.xy[0] : vue.epingles[b + EP_X], route ? TETES.xy[1] : vue.epingles[b + EP_Y], sortie);
    sortie.y -= (route ? SOMMET_JALON * echelle : SOMMET_EPINGLE) + HAUTEUR_MOT * echelle / 2 + 2; sortie.texte = avancePoussee(vue.cheminsPoussee[PP_FAITES], vue.cheminsPoussee[PP_N]);
    return true;
  }
  return false;
}
/**
 * (Décision 186, réunion de T2a) Deux annonces au même endroit (« Azur te coupe dans 3 s » et « Azur dévore ton cœur dans 5 s », vues l'une sur l'autre) : le mot
 * de rang `n` monte juste au-dessus de ceux qu'il couvrirait, qui gardent leur place.
 */
function monter(o, poses, n) {
  for (let k = 0; k < n; k++) {
    const q = poses[k];
    if (Math.abs(o.x - q.x) * 2 >= o.l + q.l || Math.abs(o.y - q.y) * 2 >= o.h + q.h) continue;
    o.y = q.y - (o.h + q.h) / 2 - 2; k = -1;
  }
}
const rivales = { n: 0, lignes: [] }, place = new Float64Array(2), p = { x: 0.5, y: 0.5, texte: '' }, reserve = [];
/**
 * Où l'écran du J2 écrit ces mots : des boîtes `{ x, y, l, h }` centrées, en px de l'écran, dans `sortie` (reprise). `echelle` : celle de
 * l'écran ; `largeur(mot)` : la largeur du mot à l'échelle 1 ; `soucheDe(vue, org)`. L'écran du J2 les trace dans cet ordre, à ces places.
 * (Décision 190 c) `datee` : ce mot dit dans combien de temps une rivale agit (placesDatees de lentilles.js).
 */
export function boitesAnnonces(vue, camera, echelle, largeur, soucheDe, sortie = []) {
  epinglesRivales(vue, rivales);
  let n = 0;
  for (let k = 0; k < rivales.n; k++) {
    const l = rivales.lignes[k], mot = motEpingleRivale(vue, l, soucheDe(vue, l.org));
    if (mot === null) continue;
    placeEpingleRivale(vue, l, camera.echelle, place);
    versEcranDans(camera, (place[0] * 4096) | 0, (place[1] * 4096) | 0, p, 1 / 4096);
    const o = reserve[n] ?? (reserve[n] = { x: 0.5, y: 0.5, l: 0, h: 0, datee: false });
    o.datee = l.decompte >= 0; o.x = p.x; o.y = p.y - HAUT_ANNONCE; o.l = Math.round(largeur(mot) * echelle); o.h = Math.round(HAUTEUR_MOT * echelle);
    monter(o, sortie, n); sortie[n++] = o;
  }
  poussees(vue, enCours);
  for (let k = 0; k < enCours.n; k++) {
    if (!motPoussee(vue, camera, echelle, enCours.lignes[k], p)) continue;
    const o = reserve[n] ?? (reserve[n] = { x: 0.5, y: 0.5, l: 0, h: 0, datee: false });
    o.datee = false; o.x = p.x; o.y = p.y; o.l = Math.round(largeur(p.texte) * echelle); o.h = Math.round(HAUTEUR_MOT * echelle);
    monter(o, sortie, n); sortie[n++] = o;
  }
  return tronquer(sortie, n);
}
