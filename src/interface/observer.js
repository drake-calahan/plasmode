// PLASMODE v2 — l'observateur (cahier du J1, § 3.7) : observer(vue, ecran) rend ce que l'écran montre, tiré de la trame
// seule (la vue du lecteur) et de l'état de l'écran. C'est la seule entrée de l'automate à l'écran, et la mesure de J1-14 :
// aux ancrages, chaque grandeur de la décision ouverte (§ 4.7) y est présente.
//
// Les distances sont la distance d'écran du § 2.2 (vue-ecran.js, distancesCorps), en cellules, de la cellule vivante la
// plus proche au centre du gisement ou de la tache (à la cellule d'une épingle posée sur le sol). À Éveil, au palier × 1,
// toute la boîte est à l'écran : l'observateur rend donc tout ce que la trame porte.
import {
  JOUEUR, VIDE, NOMS_TYPES_EPINGLE, TYPE_MORSURE, GI_NUMERO, GI_X, GI_Y, GI_RESTE, GI_RESTE_INITIAL, GI_DEBIT, GI_TENU_RAYON, GI_LARGEUR,
  GI_LIGNES, TA_NUMERO, TA_CX, TA_CY, TA_RAYON, TA_CLASSE, TA_LARGEUR, TA_LIGNES, EP_NUMERO, EP_X, EP_Y, EP_TYPE, EP_T0,
  EP_LARGEUR, EP_LIGNES, CO_X, CO_Y, CO_LARGEUR, CO_LIGNES, CO_TRESOR, CO_PLAFOND, CO_REPU, CO_FAIM, CO_CIBLE_X, CO_CIBLE_Y, BI_REVENU, BI_ENTRETIEN,
  BI_PERTES, BI_ECHANGES, BI_SURPLUS, BI_ARRONDI, BI_ECART, OB_PROGRES, OB_CIBLE, OB_FIN, ST_NUMERO, ST_TYPE, ST_X, ST_Y,
  ST_ETAT, ST_LARGEUR, ST_LIGNES, CLASSES_STRUCTURE, NOMS_TYPES_STRUCTURE, tenuDe, rayonDe, typeDeCode, classeDeCode,
  longueurDe, sursisDe, GENRES_ANNONCE, NOMS_COMMANDES, TB_FRAGILITE, TB_APERCU_CRAN, TB_APERCU_CURIOSITE, TB_APERCU_EXPLORATRICES,
  TB_APERCU_GARDE, TB_CRAN, TB_CURIOSITE, TB_PHI_COEUR, TB_VERROU, PA_STATUT, PA_PROGRESSION, PA_COMMANDE, AF_REVENU, AF_ENTRETIEN,
  AF_PERTES, AF_ECHANGES, AF_SURPLUS, AF_MEURENT, AF_TOMBENT, AF_HUMEUR, SO_LIGNES, GENRES_INTENTION,
} from './lecteur-trame.js';
import {
  distancesCorps, gisementDe, tacheDe, jetonsVus, LOIN, feuilleRivale, epinglesRivales, structuresAutres, contactDe, mercis, cicatrices,
  observateurDe, piocheDe,
} from './vue-ecran.js';
import { nomSouche } from './textes/acte1.js';
import { CLASSES, nomStructure } from './textes/eveil.js';
import { enScene, STRUCTURES_PUCE_J2 } from './selection.js';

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
    // (J2 : une épingle de Morsure porte le type 5 au champ 9, comme au champ 35, TYPE_MORSURE)
    const ty = E[b + EP_TYPE];
    epingles.push({ numero, x, y, type: ty === TYPE_MORSURE ? 'morsure' : NOMS_TYPES_EPINGLE[ty] ?? null, age: vue.tic - E[b + EP_T0], cible });
  }
  // le cœur du joueur : la première ligne du champ 11
  let coeur = null;
  if (C[CO_X] >= 0) {
    const cx = C[CO_CIBLE_X], cy = C[CO_CIBLE_Y];
    coeur = { x: C[CO_X], y: C[CO_Y], tresor: C[CO_TRESOR], plafond: C[CO_PLAFOND], repu: (C[CO_REPU] & 1) === 1, affame: C[CO_FAIM] >= FAIM_AFFAME,
      cible: cx >= 0 && cy >= 0 ? { x: cx, y: cy } : null };
  }
  const structures = [];
  // ce que l'écran montre (§ 1.5) ; au J2, les types qu'une puce nomme (J2-58)
  const montree = ecran.j2 === true ? (code => STRUCTURES_PUCE_J2.includes(code & 15)) : enScene;
  for (let r = 0; r < ST_LIGNES; r++) {
    const b = r * ST_LARGEUR;
    if (S[b + ST_NUMERO] === VIDE || !montree(S[b + ST_TYPE])) continue;
    const t = typeDeCode(S[b + ST_TYPE]), c = classeDeCode(S[b + ST_TYPE]);
    structures.push({ numero: S[b + ST_NUMERO], type: NOMS_TYPES_STRUCTURE[t] ?? null, classe: CLASSES_STRUCTURE[t]?.[c] ?? null, nom: nomStructure(t, c),
      x: S[b + ST_X], y: S[b + ST_Y], longueur: longueurDe(S[b + ST_ETAT]), sursis: sursisDe(S[b + ST_ETAT]) === 1 });
  }
  const sortie = {
    tic: vue.tic,
    jetons: jetonsVus(vue),
    epingles, flocons, taches, coeur,
    bilan: { revenu: B[BI_REVENU], entretien: B[BI_ENTRETIEN], pertes: B[BI_PERTES], echanges: B[BI_ECHANGES], surplus: B[BI_SURPLUS], arrondi: B[BI_ARRONDI], ecart: B[BI_ECART] },
    delie: { n: vue.delieN, x: vue.delieX },
    objectif: { progres: O[OB_PROGRES], cible: O[OB_CIBLE], resteTics: O[OB_FIN] >= 0 ? O[OB_FIN] - vue.tic : null },
    structures,
    ligne: ecran.ligne ?? null,
  };
  if (ecran.j2 === true) champsJ2(vue, sortie);
  return sortie;
}

// ---------------------------------------------------------------- le J2 (cahier du jalon 2, § 5.8)

const NOMS_INTENTION = [], NOMS_GENRES_ANNONCE = [];
for (const [nom, code] of Object.entries(GENRES_ANNONCE)) NOMS_GENRES_ANNONCE[code] = nom;
for (const [nom, code] of Object.entries(GENRES_INTENTION)) NOMS_INTENTION[code] = nom.startsWith('appel') ? 'appel' : nom;
const tb = (T, k, n) => Array.from({ length: n }, (_, j) => T[k + j]);

/**
 * Les champs du J2 (§ 5.8), ajoutés à la sortie d'observer quand `ecran.j2` :
 * - rivales : `[{ org, souche, nom, humeur, vivant, epargnee, devoree, aMerci, cellules, matiere, tresor, pulsions,
 *   action: { genre, x, y }, U, prix, epingles: [{ genre, x, y, cible, tEffet, decompte }], structures: [{ numero, nom, t, c,
 *   x, y, nx, ny, longueur, cellules }], distance }]` (champs 23, 24, 25, 32 ; distance : celle du § 2.2, de ton corps à sa cellule la plus
 *   proche) ;
 * - contact : `{ cellules: [{ x, y, etat, tombe, tenue, pression }], tombeMin, mercis, cicatrices }` (champs 21, 34, 28) ;
 * - territoires : `{ comptes }`, les cellules des organismes 1 à 4 (champ 20) ;
 * - carte (I7, décision 90 d) : `{ W, H, proprio, territoire, coeurs }`, la carte que l'écran dessine, copiée : le
 *   propriétaire de chaque cellule (champ 3, masqué par la pénombre), son territoire (champ 20), les cœurs du joueur
 *   `[{ x, y }]` (champ 11) ;
 * - observateur : `{ points, niveau, plafond, finRonde, part, extraction, gains, vigilance, annonces: [{ genre, tEffet, fin,
 *   cible, cx, cy, cellules: [[x, y]], etat, decompte }] }` (champ 26) ;
 * - apercus : `{ cran, curiosite, exploratrices, garde, reglages: { cran, curiosite, phiCoeur }, verrou, fragilite,
 *   retracter }` (champ 29 ; l'aperçu de Rétracter n'est pas dans la trame : null) ;
 * - fantome : `{ statut, progression, commande, revenu, entretien, pertes, echanges, surplus, meurent, tombent, humeur }`
 *   (champ 31) ;
 * - pioche : `{ etat, nombre, cartes: [{ locus, allele }], focus, attente, progression, perte }` (champ 30).
 */
function champsJ2(vue, sortie) {
  const W = vue.W, N = vue.N, P = vue.proprio;
  const intentions = epinglesRivales(vue), autres = structuresAutres(vue), rivales = [];
  for (let org = 2; org <= SO_LIGNES; org++) {
    const f = feuilleRivale(vue, org);
    if (f === null) continue;
    let distance = Infinity;
    // (une cellule étrangère n'est pas traversée par distancesCorps : sa distance est celle de sa voisine la plus proche,
    // plus un pas, droit ou en diagonale)
    for (let i = 0; i < N; i++) {
      if (P[i] !== org) continue;
      const x = i % W, y = (i - x) / W;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const u = x + dx, v = y + dy;
        if ((dx === 0 && dy === 0) || u < 0 || v < 0 || u >= W || v >= vue.H) continue;
        const d = distances[v * W + u];
        if (d < LOIN) distance = Math.min(distance, (d + (dx !== 0 && dy !== 0 ? 7 : 5)) / 5);
      }
    }
    const epingles = [];
    for (let k = 0; k < intentions.n; k++) {
      const l = intentions.lignes[k];
      if (l.org === org) epingles.push({ genre: NOMS_INTENTION[l.genre] ?? null, x: l.x, y: l.y, cible: l.cible, tEffet: l.tEffet, decompte: l.decompte });
    }
    const structures = [];
    for (let k = 0; k < autres.n; k++) {
      const l = autres.lignes[k];
      if (l.org === org) structures.push({ numero: l.numero, nom: nomStructure(l.t, l.c), t: l.t, c: l.c, x: l.x, y: l.y, nx: l.nx, ny: l.ny, longueur: l.longueur, cellules: l.cellules });
    }
    rivales.push({ org, souche: f.souche, nom: nomSouche(f.souche), humeur: f.humeur, vivant: f.vivant, epargnee: f.epargnee, devoree: f.devoree,
      aMerci: f.aMerci, cellules: f.cellules, matiere: f.matiere, tresor: f.tresor, pulsions: [...f.pulsions],
      action: { genre: NOMS_INTENTION[f.genre] ?? null, x: f.x, y: f.y }, U: f.U, prix: f.prix, epingles, structures, distance });
  }
  const cellules = [], c = { etat: 0, tombe: 0, tenue: 0, pression: 0, ligne: -1 };
  let tombeMin = null;
  for (let i = 0; i < N; i++) {
    if (vue.contact[i] === 0) continue;
    contactDe(vue, i, c);
    const x = i % W;
    cellules.push({ x, y: (i - x) / W, etat: c.etat, tombe: c.tombe, tenue: c.tenue, pression: c.pression });
    if (c.etat === 1 && (tombeMin === null || c.tombe < tombeMin)) tombeMin = c.tombe;
  }
  const M = mercis(vue), C = cicatrices(vue);
  const comptes = [0, 0, 0, 0];
  for (let i = 0; i < N; i++) { const t = vue.territoire[i]; if (t >= 1 && t <= 4) comptes[t - 1]++; }
  const O = observateurDe(vue), annonces = [];
  for (let k = 0; k < O.n; k++) {
    const a = O.annonces[k], cases = [];
    for (const i of a.cellules) if (i >= 0 && i < N) cases.push([i % W, (i - (i % W)) / W]);
    annonces.push({ genre: NOMS_GENRES_ANNONCE[a.genre] ?? null, tEffet: a.tEffet, fin: a.fin, cible: a.cible, cx: a.cx, cy: a.cy, cellules: cases, etat: a.etat, decompte: a.decompte });
  }
  const T = vue.tableauBord, A = vue.pause, F = vue.additionFantome, Pi = piocheDe(vue);
  sortie.rivales = rivales;
  sortie.contact = { cellules, tombeMin, mercis: M.lignes.slice(0, M.n).map(l => ({ ...l })), cicatrices: C.lignes.slice(0, C.n).map(l => ({ ...l })) };
  // la carte que l'écran dessine (I7, décision 90 d) : le propriétaire de chaque cellule (champ 3, masqué par la pénombre),
  // le territoire (champ 20) et les disques des cœurs (champ 11), copiés : l'automate à l'écran les lit
  const coeurs = [];
  for (let r = 0; r < CO_LIGNES; r++) if (vue.coeurs[r * CO_LARGEUR + CO_X] >= 0) coeurs.push({ x: vue.coeurs[r * CO_LARGEUR + CO_X], y: vue.coeurs[r * CO_LARGEUR + CO_Y] });
  sortie.territoires = { comptes };
  sortie.carte = { W, H: vue.H, proprio: Uint8Array.from(P), territoire: Uint8Array.from(vue.territoire), coeurs };
  sortie.observateur = { points: O.points, niveau: O.niveau, plafond: O.plafond, finRonde: O.finRonde, part: O.part, extraction: O.extraction, gains: O.gains, vigilance: O.vigilance, annonces };
  sortie.apercus = {
    cran: tb(T, TB_APERCU_CRAN, 3), curiosite: tb(T, TB_APERCU_CURIOSITE, 3), exploratrices: tb(T, TB_APERCU_EXPLORATRICES, 3), garde: tb(T, TB_APERCU_GARDE, 3),
    reglages: { cran: T[TB_CRAN], curiosite: T[TB_CURIOSITE], phiCoeur: T[TB_PHI_COEUR] }, verrou: T[TB_VERROU], fragilite: T[TB_FRAGILITE], retracter: null,
  };
  sortie.fantome = { statut: A[PA_STATUT], progression: A[PA_PROGRESSION], commande: NOMS_COMMANDES[A[PA_COMMANDE]] ?? null, revenu: F[AF_REVENU], entretien: F[AF_ENTRETIEN],
    pertes: F[AF_PERTES], echanges: F[AF_ECHANGES], surplus: F[AF_SURPLUS], meurent: F[AF_MEURENT], tombent: F[AF_TOMBENT], humeur: F[AF_HUMEUR] };
  sortie.pioche = { etat: Pi.etat, nombre: Pi.nombre, cartes: Pi.cartes.slice(0, Math.max(0, Math.min(5, Pi.nombre))).map(k => ({ locus: k.locus, allele: k.allele })),
    focus: Pi.focus, attente: Pi.attente ? { locus: Pi.attente.locus, allele: Pi.attente.allele } : null, progression: Pi.progression, perte: Pi.perte };
}
