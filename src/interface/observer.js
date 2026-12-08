// PLASMODE v2 — l'observateur (cahier du J1, § 3.7) : observer(vue, ecran) rend ce que l'écran montre, tiré de la trame
// seule (la vue du lecteur) et de l'état de l'écran. C'est la seule entrée de l'automate à l'écran, et la mesure de J1-14 :
// aux ancrages, chaque grandeur de la décision ouverte (§ 4.7) y est présente.
//
// Les distances sont la distance d'écran du § 2.2 (vue-ecran.js, distancesCorps), en cellules, de la cellule vivante la
// plus proche au centre du gisement ou de la tache (à la cellule d'une épingle posée sur le sol). À Éveil, au palier × 1,
// toute la boîte est à l'écran : l'observateur rend donc tout ce que la trame porte.
import {
  JOUEUR, VIDE, NOMS_TYPES_EPINGLE, GI_NUMERO, GI_X, GI_Y, GI_RESTE, GI_RESTE_INITIAL, GI_DEBIT, GI_TENU_RAYON, GI_LARGEUR,
  GI_LIGNES, TA_NUMERO, TA_CX, TA_CY, TA_RAYON, TA_CLASSE, TA_LARGEUR, TA_LIGNES, EP_NUMERO, EP_X, EP_Y, EP_TYPE, EP_T0,
  EP_LARGEUR, EP_LIGNES, CO_X, CO_Y, CO_TRESOR, CO_PLAFOND, CO_REPU, CO_FAIM, CO_CIBLE_X, CO_CIBLE_Y, BI_REVENU, BI_ENTRETIEN,
  BI_PERTES, BI_ECHANGES, BI_SURPLUS, BI_ARRONDI, BI_ECART, OB_PROGRES, OB_CIBLE, OB_FIN, ST_NUMERO, ST_TYPE, ST_X, ST_Y,
  ST_ETAT, ST_LARGEUR, ST_LIGNES, CLASSES_STRUCTURE, NOMS_TYPES_STRUCTURE, tenuDe, rayonDe, typeDeCode, classeDeCode,
  longueurDe, sursisDe,
} from './lecteur-trame.js';
import { distancesCorps, gisementDe, tacheDe, jetonsVus, LOIN } from './vue-ecran.js';
import { CLASSES, nomStructure } from './textes/eveil.js';
import { enScene } from './selection.js';

/** Un cœur est affamé quand sa faim atteint 3 (pouls de suite sous le seuil, § 4.7). */
export const FAIM_AFFAME = 3;

let distances = new Int32Array(0);
const dedans = (vue, x, y) => Number.isInteger(x) && Number.isInteger(y) && x >= 0 && y >= 0 && x < vue.W && y < vue.H;
// la distance d'écran, en cellules, de la cellule (x, y) ; Infinity hors de la maille ou hors d'atteinte
const distanceA = (vue, x, y) => { if (!dedans(vue, x, y)) return Infinity; const d = distances[y * vue.W + x]; return d >= LOIN ? Infinity : d / 5; };

// Une cellule du joueur dans le disque du gisement de la ligne b ?
function touche(vue, b) {
  const g = vue.gisements, gx = g[b + GI_X], gy = g[b + GI_Y], r = rayonDe(g[b + GI_TENU_RAYON]);
  for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++)
    if (dx * dx + dy * dy <= r * r && dedans(vue, gx + dx, gy + dy) && vue.proprio[(gy + dy) * vue.W + gx + dx] === JOUEUR) return true;
  return false;
}

/**
 * Ce que l'écran montre. `ecran` : `{ camera, feuille, question, loupe, pause, lentille, vitesse, vitesseEffective, ligne }`
 * (l'état du contrôle et la ligne du carnet). Rend :
 * `{ tic, jetons: { libres, pris, verrouilles, prochainLibre, attentes }, epingles: [{ numero, x, y, type, age, cible }],
 *   flocons: [{ numero, x, y, reste, resteInitial, debit, tenu, rayon, touche, distance }],
 *   taches: [{ numero, cx, cy, rayon, classe, distance }], coeur: { x, y, tresor, plafond, repu, affame, cible } | null,
 *   bilan: { revenu, entretien, pertes, echanges, surplus, arrondi, ecart }, delie: { n, x },
 *   objectif: { progres, cible, resteTics }, structures: [{ numero, type, classe, nom, x, y, longueur, sursis }], ligne }`.
 * La cible d'une épingle : `{ genre: 'flocon', numero, reste, distance }`, `{ genre: 'tache', numero, classe, distance }`
 * ou `{ genre: 'sol', distance }`. type d'une épingle : 'gisement' ou 'etendue' ; classe d'une tache : son nom.
 */
export function observer(vue, ecran = {}) {
  if (distances.length < vue.N) distances = new Int32Array(vue.N);
  distancesCorps(vue, distances);
  const G = vue.gisements, T = vue.taches, E = vue.epingles, C = vue.coeurs, B = vue.bilan, O = vue.objectif, S = vue.structures;

  const flocons = [];
  for (let r = 0; r < GI_LIGNES; r++) {
    const b = r * GI_LARGEUR;
    if (G[b + GI_NUMERO] < 0) continue;
    const x = G[b + GI_X], y = G[b + GI_Y];
    flocons.push({ numero: G[b + GI_NUMERO], x, y, reste: G[b + GI_RESTE], resteInitial: G[b + GI_RESTE_INITIAL], debit: G[b + GI_DEBIT],
      tenu: tenuDe(G[b + GI_TENU_RAYON]) === 1, rayon: rayonDe(G[b + GI_TENU_RAYON]), touche: touche(vue, b), distance: distanceA(vue, x, y) });
  }
  const taches = [];
  for (let r = 0; r < TA_LIGNES; r++) {
    const b = r * TA_LARGEUR;
    if (T[b + TA_NUMERO] < 0) continue;
    taches.push({ numero: T[b + TA_NUMERO], cx: T[b + TA_CX], cy: T[b + TA_CY], rayon: T[b + TA_RAYON], classe: CLASSES[T[b + TA_CLASSE]] ?? CLASSES[0],
      distance: distanceA(vue, T[b + TA_CX], T[b + TA_CY]) });
  }
  const epingles = [];
  for (let r = 0; r < EP_LIGNES; r++) {
    const b = r * EP_LARGEUR, numero = E[b + EP_NUMERO];
    if (numero === VIDE) continue;
    const x = E[b + EP_X], y = E[b + EP_Y], i = dedans(vue, x, y) ? y * vue.W + x : -1, g = gisementDe(vue, i);
    let cible;
    if (g >= 0) cible = { genre: 'flocon', numero: G[g * GI_LARGEUR + GI_NUMERO], reste: G[g * GI_LARGEUR + GI_RESTE], distance: distanceA(vue, G[g * GI_LARGEUR + GI_X], G[g * GI_LARGEUR + GI_Y]) };
    else {
      const t = tacheDe(vue, i);
      cible = t >= 0 ? { genre: 'tache', numero: T[t * TA_LARGEUR + TA_NUMERO], classe: CLASSES[T[t * TA_LARGEUR + TA_CLASSE]] ?? CLASSES[0], distance: distanceA(vue, T[t * TA_LARGEUR + TA_CX], T[t * TA_LARGEUR + TA_CY]) }
        : { genre: 'sol', distance: distanceA(vue, x, y) };
    }
    epingles.push({ numero, x, y, type: NOMS_TYPES_EPINGLE[E[b + EP_TYPE]] ?? null, age: vue.tic - E[b + EP_T0], cible });
  }
  // le cœur du joueur : la première ligne du champ 11
  let coeur = null;
  if (C[CO_X] >= 0) {
    const cx = C[CO_CIBLE_X], cy = C[CO_CIBLE_Y];
    coeur = { x: C[CO_X], y: C[CO_Y], tresor: C[CO_TRESOR], plafond: C[CO_PLAFOND], repu: (C[CO_REPU] & 1) === 1, affame: C[CO_FAIM] >= FAIM_AFFAME,
      cible: cx >= 0 && cy >= 0 ? { x: cx, y: cy } : null };
  }
  const structures = [];
  for (let r = 0; r < ST_LIGNES; r++) {
    const b = r * ST_LARGEUR;
    if (S[b + ST_NUMERO] === VIDE || !enScene(S[b + ST_TYPE])) continue;   // ce que l'écran montre (§ 1.5)
    const t = typeDeCode(S[b + ST_TYPE]), c = classeDeCode(S[b + ST_TYPE]);
    structures.push({ numero: S[b + ST_NUMERO], type: NOMS_TYPES_STRUCTURE[t] ?? null, classe: CLASSES_STRUCTURE[t]?.[c] ?? null, nom: nomStructure(t, c),
      x: S[b + ST_X], y: S[b + ST_Y], longueur: longueurDe(S[b + ST_ETAT]), sursis: sursisDe(S[b + ST_ETAT]) === 1 });
  }
  return {
    tic: vue.tic,
    jetons: jetonsVus(vue),
    epingles, flocons, taches, coeur,
    bilan: { revenu: B[BI_REVENU], entretien: B[BI_ENTRETIEN], pertes: B[BI_PERTES], echanges: B[BI_ECHANGES], surplus: B[BI_SURPLUS], arrondi: B[BI_ARRONDI], ecart: B[BI_ECART] },
    delie: { n: vue.delieN, x: vue.delieX },
    objectif: { progres: O[OB_PROGRES], cible: O[OB_CIBLE], resteTics: O[OB_FIN] >= 0 ? O[OB_FIN] - vue.tic : null },
    structures,
    ligne: ecran.ligne ?? null,
  };
}
