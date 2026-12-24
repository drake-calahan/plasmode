// PLASMODE v2 — les mots écrits à côté des épingles d'une rivale (« Coupe d'Azur dans 6 s »), et leur place à l'écran (décision 164 d du
// cahier du J3, § 0.46). L'écran du J2 (ecran-j2.js) les trace sur sa toile ; la surcouche (lentilles.js), sur la sienne, écrit les mots du
// ressenti (« 4 cellules usées au contact… »), qui se posaient dessus : elle lit ici où ils sont. La menace passe, l'autre attend.
// Fonctions pures, sans navigateur ; un redessin n'alloue rien sans mot de rivale.
import { versEcranDans } from './camera.js';
import { epinglesRivales, placeEpingleRivale } from './vue-ecran.js';
import { GENRES_INTENTION, VI_FAIM } from './lecteur-trame.js';
import { epingleDans, vientManger } from './textes/acte1.js';
import { pastilleTroc, epingleRaid } from './textes/acte2.js';
import { tronquer } from './garde.js';

/** Un mot de rivale s'écrit à HAUT_ANNONCE px au-dessus de son épingle, dans un cadre de HAUTEUR_MOT px × l'échelle de l'écran. */
export const HAUT_ANNONCE = 18, HAUTEUR_MOT = 18;
const SOUCHE_AZUR = 2, VIENT_MANGER = vientManger(SOUCHE_AZUR), G = GENRES_INTENTION;

/** (décision 162 e) L'Appel d'Azur affamée sur un flocon est un rendez-vous : elle y vient manger. */
export const vientMangerLa = (vue, l, souche) => l.decompte < 0 && l.genre === G.appelGisement && vue.vivres !== undefined && vue.vivres[VI_FAIM] === 1 && souche === SOUCHE_AZUR;
/** Le mot de l'épingle `l` (une ligne d'epinglesRivales) d'une rivale de souche `souche` : son geste et dans combien ; null, rien à dire. */
export function motEpingleRivale(vue, l, souche) {
  if (l.decompte < 0) return vientMangerLa(vue, l, souche) ? VIENT_MANGER : null;
  // (lot I4, § 2.3) le Troc proposé porte la pastille « Troc » et le décompte de sa fenêtre ; le raid son décompte
  return l.genre === G.trocPropose ? pastilleTroc(l.decompte) : l.genre === G.raid ? epingleRaid(l.decompte) : epingleDans(l.genre, souche, l.decompte);
}

const rivales = { n: 0, lignes: [] }, place = new Float64Array(2), p = { x: 0.5, y: 0.5 }, reserve = [];
/**
 * Où l'écran du J2 écrit ces mots : des boîtes `{ x, y, l, h }` centrées, en px de l'écran, dans `sortie` (reprise). `echelle` : celle de
 * l'écran ; `largeur(mot)` : la largeur du mot à l'échelle 1 ; `soucheDe(vue, org)`.
 */
export function boitesAnnonces(vue, camera, echelle, largeur, soucheDe, sortie = []) {
  epinglesRivales(vue, rivales);
  let n = 0;
  for (let k = 0; k < rivales.n; k++) {
    const l = rivales.lignes[k], mot = motEpingleRivale(vue, l, soucheDe(vue, l.org));
    if (mot === null) continue;
    placeEpingleRivale(vue, l, camera.echelle, place);
    versEcranDans(camera, (place[0] * 4096) | 0, (place[1] * 4096) | 0, p, 1 / 4096);
    const o = reserve[n] ?? (reserve[n] = { x: 0.5, y: 0.5, l: 0, h: 0 });
    o.x = p.x; o.y = p.y - HAUT_ANNONCE; o.l = Math.round(largeur(mot) * echelle); o.h = Math.round(HAUTEUR_MOT * echelle);
    sortie[n++] = o;
  }
  return tronquer(sortie, n);
}
