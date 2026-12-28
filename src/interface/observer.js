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
  BI_LARGEUR, CP_LARGEUR, CP_SAT, CP_STOCK, SH_SEL, SH_HAB, OA_TYPE, OA_PROGRES, OA_TENUS, OA_SEUIL, OA_R_REF, OA_R_RONDE, OA_IOTA_MAX, OA_FIN,
  AA_CODE, AA_CIBLE, AA_K1, AA_X, AA_COUT, AA_RAISON, PH_ECHELLE, SG_LIGNES, BP_SEUL, VI_X, VI_Y, VI_RESTE, VI_FLOCONS, VI_FAIM, VI_COEUR,
  SC_ORG, SC_ETAT, SC_X, SC_Y, SC_LARGEUR, SC_LIGNES, ETATS_SECOND,
  OR_ORDRE, OR_DABORD, OR_SERVIE, OR_SANS_PROGRES, OR_RESTE, OR_LARGEUR,
} from './lecteur-trame.js';
import { SANS_PROGRES } from './ressenti.js';
import {
  distancesCorps, gisementDe, tacheDe, jetonsVus, LOIN, feuilleRivale, epinglesRivales, structuresAutres, contactDe, mercis, cicatrices,
  observateurDe, piocheDe, nutrimentsEnJeu, siteDe,
  coeurRepu, ordreDuCoeur,
  coeurPourAutomate,
} from './vue-ecran.js';
import { LENTILLE_BESOINS, LENTILLE_TRACES } from './controle.js';
import { feuilleDe } from './hud.js';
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
 * (Sprint S1, lot S1-1e) Le trait de service de l'épingle de la ligne r (champ 50), tel que ressenti.js l'écrit à côté d'elle :
 * `{ etat, dabord, use }`, ou null quand l'écran n'en montre rien. etat : 'plein', 'attente' (« en attente »), ou null pour une
 * Morsure, qui n'a pas de trait, et sous le service « max » ; dabord : « d'abord » ; use : les tics de « s'use dans N », null
 * tant que ces mots ne sont pas écrits (moins de SANS_PROGRES tics sans progrès).
 */
function serviceVu(vue, r) {
  const O = vue.ordres, b = r * OR_LARGEUR;
  if (O === undefined || !(O[b + OR_ORDRE] > 0)) return null;
  const morsure = O[b + OR_ORDRE] === TYPE_MORSURE, use = O[b + OR_SANS_PROGRES] >= SANS_PROGRES && O[b + OR_RESTE] >= 0 ? O[b + OR_RESTE] : null;
  const etat = morsure || O[b + OR_SERVIE] < 0 ? null : O[b + OR_SERVIE] > 0 ? 'plein' : 'attente';
  return etat === null && use === null ? null : { etat, dabord: etat !== null && O[b + OR_DABORD] === 1, use };
}

/**
 * Ce que l'écran montre. `ecran` : `{ camera, feuille, question, loupe, pause, lentille, vitesse, vitesseEffective, ligne }`
 * (l'état du contrôle et la ligne du carnet). Rend :
 * `{ tic, jetons: { libres, pris, verrouilles, prochainLibre, attentes }, epingles: [{ numero, x, y, type, age, cible, service }],
 *   flocons: [{ numero, x, y, reste, resteInitial, debit, tenu, rayon, touche, distance }],
 *   taches: [{ numero, cx, cy, rayon, classe, distance }], coeur: { x, y, tresor, plafond, repu, affame, cible, ordre } | null (T3-1 : `ordre`, les pas qui lui restent, 0 sans ordre),
 *   bilan: { revenu, entretien, pertes, echanges, surplus, arrondi, ecart }, delie: { n, x },
 *   objectif: { progres, cible, resteTics }, structures: [{ numero, type, classe, nom, x, y, longueur, sursis }], ligne }`.
 * La cible d'une épingle : `{ genre: 'flocon', numero, reste, distance }`, `{ genre: 'tache', numero, classe, distance }`
 * ou `{ genre: 'sol', distance }`. (S1-1e) Son `service` : serviceVu. type d'une épingle : 'gisement' ou 'etendue' ; classe d'une tache : son nom.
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
    epingles.push({ numero, x, y, type: ty === TYPE_MORSURE ? 'morsure' : NOMS_TYPES_EPINGLE[ty] ?? null, age: vue.tic - E[b + EP_T0], cible, service: serviceVu(vue, r) });
  }
  // le cœur du joueur : la première ligne du champ 11
  let coeur = null;
  if (C[CO_X] >= 0) {
    const cx = C[CO_CIBLE_X], cy = C[CO_CIBLE_Y];
    coeur = { x: C[CO_X], y: C[CO_Y], tresor: C[CO_TRESOR], plafond: C[CO_PLAFOND], repu: (C[CO_REPU] & 1) === 1, affame: C[CO_FAIM] >= FAIM_AFFAME,
      cible: cx >= 0 && cy >= 0 ? { x: cx, y: cy } : null, ordre: ordreDuCoeur(vue, 0) };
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
  if (ecran.j2 === true) { champsJ2(vue, sortie); sortie.acte2 = champsActe2(vue, ecran); }
  return sortie;
}

// ---------------------------------------------------------------- l'acte II (cahier du jalon 3, partie 5 § 5.1 ; lot I2b)

/**
 * Les sorties de l'acte II d'observer (§ 5.1), chacune lue dans la trame et seulement quand l'écran la montre (null
 * sinon) ; leurs lignes sont celles de GRANDEURS_AFFICHEES (grandeurs-affichees.js) :
 * - `K` : les nutriments en jeu (champ 11) ;
 * - `bandeau` (K ≥ 2) : `{ nutriment, termes: { revenu, entretien, pertes, echanges, surplus }, surplus: [K], tresor: [K],
 *   plafond: [K], repus, delies }` — l'addition du nutriment choisi (`ecran.nutriment`, champ 12), le surplus de chaque
 *   nutriment, trésor et plafond du premier cœur (champ 11), les cœurs repus du nutriment choisi, les déliés (champ 13) ;
 * - `tissus` (K ≥ 2) : le type de tissu de chaque case (champ 37), copié ;
 * - `besoins` (lentille Besoins) : `{ sat, stock }` par case (champ 36) ;
 * - `traces` (lentille Traces) : `{ sel (0 ou 1), hab }` par case (champ 43 ; hab en centièmes relus) ;
 * - `feuille` (feuille ouverte) : `{ genre, gisement | coeur et apercu | objectif | autodigestion }`, les nombres de la
 *   feuille (feuilleDe de hud.js, avec `ecran.notions`) ; null pour une autre feuille ;
 * - `fantome` (fantôme en attente, `ecran.fantome`) : `{ code, cible, pas, restants, cout, raison }` du champ 45, null
 *   sans acte de l'acte II ;
 * - `objectif` (toujours) : le champ 44 des types 7 à 12, null sinon ;
 * - (lot I3b) `phage` (toujours, une annonce) : `{ iota }`, ι par case (champ 40 : octet / PH_ECHELLE ; 0 sur une case
 *   cachée) ; `sites` (toujours : la puce du site) : les lignes lues du champ 41, `[{ rang, piste, type, x, y, maturite,
 *   vocation, etat, construit, cartes, scores, finVerrou, ferme, soin, troisieme }]` (siteDe) ; la feuille d'un site ou
 *   d'un organe ouverte : `{ genre, site }`, les nombres de sa ligne.
 */
function champsActe2(vue, ecran) {
  const K = nutrimentsEnJeu(vue), N = vue.N, lentille = ecran.lentille | 0, B = vue.bilan, C = vue.coeurs;
  let bandeau = null, tissus = null;
  if (K >= 2) {
    const choisi = ecran.nutriment >= 0 && ecran.nutriment < K ? ecran.nutriment | 0 : 0, o = BI_LARGEUR * choisi;
    let premier = -1, repus = 0;
    for (let h = 0; h < CO_LIGNES; h++) {
      if (C[h * CO_LARGEUR + CO_X] < 0) continue;
      if (premier < 0) premier = h;
      repus += coeurRepu(vue, h, choisi) ? 1 : 0;
    }
    const b = premier < 0 ? -1 : premier * CO_LARGEUR, surplus = [], tresor = [], plafond = [];
    for (let k = 0; k < K; k++) {
      surplus.push(B[BI_LARGEUR * k + BI_SURPLUS]);
      tresor.push(b < 0 ? 0 : C[b + CO_TRESOR + k]); plafond.push(b < 0 ? 0 : C[b + CO_PLAFOND + k]);
    }
    bandeau = { nutriment: choisi, termes: { revenu: B[o + BI_REVENU], entretien: B[o + BI_ENTRETIEN], pertes: B[o + BI_PERTES], echanges: B[o + BI_ECHANGES], surplus: B[o + BI_SURPLUS] },
      surplus, tresor, plafond, repus, delies: vue.delieN };
    tissus = Uint8Array.from(vue.tissus);
  }
  let besoins = null, traces = null;
  if (lentille === LENTILLE_BESOINS) {
    const sat = new Float32Array(N), stock = new Float32Array(N), cp = vue.cellulesP;
    for (let i = 0; i < N; i++) { sat[i] = cp[CP_LARGEUR * i + CP_SAT]; stock[i] = cp[CP_LARGEUR * i + CP_STOCK]; }
    besoins = { sat, stock };
  } else if (lentille === LENTILLE_TRACES) {
    const sel = new Uint8Array(N), hab = new Float64Array(N), sh = vue.selHab;
    for (let i = 0; i < N; i++) { sel[i] = (sh[i] & SH_SEL) !== 0 ? 1 : 0; hab[i] = (sh[i] & SH_HAB) / 100; }
    traces = { sel, hab };
  }
  let feuille = null;
  const fe = ecran.feuille ?? null;
  if (fe !== null && fe !== undefined) {
    if (fe.genre === 'bilan') feuille = { genre: 'bilan', autodigestion: Array.from(vue.autodigestion) };
    // (lot I3b) la feuille d'un site ou d'un organe : les nombres de sa ligne du champ 41 (feuilleDe de hud.js)
    else if (fe.genre === 'site' || fe.genre === 'organe') {
      const f = feuilleDe(vue, fe, { notions: Array.isArray(ecran.notions) ? ecran.notions : [] });
      if (f !== null && f.site) feuille = { genre: fe.genre, site: copieSite(f.site) };
    } else if (fe.genre === 'gisement' || fe.genre === 'coeur' || fe.genre === 'objectif') {
      const f = feuilleDe(vue, fe, { notions: Array.isArray(ecran.notions) ? ecran.notions : [] });
      if (f !== null) feuille = fe.genre === 'gisement' ? { genre: 'gisement', gisement: { ...f.gisement } }
        : fe.genre === 'coeur' ? { genre: 'coeur', coeur: { ...f.coeur }, apercu: f.apercu ? { ...f.apercu } : null }
          : { genre: 'objectif', objectif: { ...f.objectif } };
    }
  }
  const A = vue.apercuActe;
  const fantome = ecran.fantome && A[AA_CODE] !== 0
    ? { code: A[AA_CODE], cible: A[AA_CIBLE], pas: A[AA_K1], restants: A[AA_X], cout: A[AA_COUT], raison: A[AA_RAISON] } : null;
  const O = vue.objectifActe;
  const objectif = O[OA_TYPE] >= 7 && O[OA_TYPE] <= 12
    ? { type: O[OA_TYPE], progres: O[OA_PROGRES], tenus: O[OA_TENUS], seuil: O[OA_SEUIL], rRef: O[OA_R_REF], rRonde: O[OA_R_RONDE], iotaMax: O[OA_IOTA_MAX], fin: O[OA_FIN] } : null;
  const iota = new Float64Array(N), Ph = vue.phage;
  for (let i = 0; i < N; i++) iota[i] = Ph[i] / PH_ECHELLE;
  const sites = [];
  for (let r = 0; r < SG_LIGNES; r++) { const s = siteDe(vue, r); if (s !== null) sites.push(copieSite(s)); }
  return { K, bandeau, tissus, besoins, traces, feuille, fantome, objectif, phage: { iota }, sites };
}
// (lot I3b) une ligne du champ 41 en clair, copiée (ses listes aussi)
const copieSite = s => ({ ...s, cartes: s.cartes.slice(), scores: s.scores.slice() });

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
 * - carte (I7, décision 90 d) : `{ W, H, proprio, territoire, coeurs, revele }`, la carte que l'écran dessine, copiée : le
 *   propriétaire de chaque cellule (champ 3, masqué par la pénombre), son territoire (champ 20), les cœurs du joueur
 *   `[{ x, y }]` (champ 11) ;
 *   (décision 162) `revele` : la pénombre (champ 6), une cellule vue ou non ;
 * - coeurAzur (décision 162 e) : `{ x, y, reste, flocons, faim, coeur }`, le cœur d'Azur, −1 tant qu'il est caché, ce qu'il lui reste à
 *   manger et sa faim, que l'anneau et le panneau Objectif disent (champ 51), ou null hors de l'objectif rivale ;
 * - coeursSeconds (T2b-10, I7) : `[{ org, x, y, compte }]`, les cœurs nés des parts des rivales, que la carte dessine là où tu les vois et qui
 *   arrêtent la Lame (champ 58) ; `compte` : son vrai cœur est mort. Une part qui attend le sien n'y est pas ;
 * - observateur : `{ points, niveau, plafond, finRonde, part, extraction, gains, vigilance, annonces: [{ genre, tEffet, fin,
 *   cible, cx, cy, cellules: [[x, y]], etat, decompte }] }` (champ 26) ;
 * - apercus : `{ cran, curiosite, exploratrices, garde, reglages: { cran, curiosite, phiCoeur }, verrou, fragilite,
 *   retracter }` (champ 29 ; l'aperçu de Rétracter n'est pas dans la trame : null) ;
 * - fantome : `{ statut, progression, commande, revenu, entretien, pertes, echanges, surplus, meurent, tombent, humeur }`
 *   (champ 31) ;
 * - pioche : `{ etat, nombre, cartes: [{ locus, allele }], focus, attente, progression, perte }` (champ 30) ;
 * - pousse (décision 154 a et c) : où le corps va sans Appel, 'flocon' (le flocon touché), 'odeur', 'partout', ou null sous la
 *   règle d'avant (champ 49, BP_SEUL ; la ligne d'état et la feuille Pouls le disent).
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
  // le territoire (champ 20) les disques des cœurs (champ 11) et où la Lame porte (champ 53), copiés : l'automate à l'écran les lit
  const coeurs = [];
  for (let r = 0; r < CO_LIGNES; r++) if (vue.coeurs[r * CO_LARGEUR + CO_X] >= 0) coeurs.push({ x: vue.coeurs[r * CO_LARGEUR + CO_X], y: vue.coeurs[r * CO_LARGEUR + CO_Y] });
  sortie.territoires = { comptes };
  sortie.carte = { W, H: vue.H, proprio: Uint8Array.from(P), territoire: Uint8Array.from(vue.territoire), coeurs, revele: Uint8Array.from(vue.revele), porteeLame: Uint8Array.from(vue.porteeLame) };
  const Vi = vue.vivres;
  sortie.coeurAzur = coeurPourAutomate(vue) ? { x: Vi[VI_X], y: Vi[VI_Y], reste: Vi[VI_RESTE], flocons: Vi[VI_FLOCONS], faim: Vi[VI_FAIM] === 1, coeur: Vi[VI_COEUR] } : null;
  const Se = vue.seconds, nes = [];
  if (Se !== undefined) for (let b = 0; b < SC_LIGNES * SC_LARGEUR; b += SC_LARGEUR) if (Se[b + SC_ORG] !== 0 && Se[b + SC_ETAT] >= ETATS_SECOND.ne) nes.push({ org: Se[b + SC_ORG], x: Se[b + SC_X], y: Se[b + SC_Y], compte: Se[b + SC_ETAT] === ETATS_SECOND.compte });
  sortie.coeursSeconds = nes;
  sortie.observateur = { points: O.points, niveau: O.niveau, plafond: O.plafond, finRonde: O.finRonde, part: O.part, extraction: O.extraction, gains: O.gains, vigilance: O.vigilance, annonces };
  sortie.apercus = {
    cran: tb(T, TB_APERCU_CRAN, 3), curiosite: tb(T, TB_APERCU_CURIOSITE, 3), exploratrices: tb(T, TB_APERCU_EXPLORATRICES, 3), garde: tb(T, TB_APERCU_GARDE, 3),
    reglages: { cran: T[TB_CRAN], curiosite: T[TB_CURIOSITE], phiCoeur: T[TB_PHI_COEUR] }, verrou: T[TB_VERROU], fragilite: T[TB_FRAGILITE], retracter: null,
  };
  sortie.fantome = { statut: A[PA_STATUT], progression: A[PA_PROGRESSION], commande: NOMS_COMMANDES[A[PA_COMMANDE]] ?? null, revenu: F[AF_REVENU], entretien: F[AF_ENTRETIEN],
    pertes: F[AF_PERTES], echanges: F[AF_ECHANGES], surplus: F[AF_SURPLUS], meurent: F[AF_MEURENT], tombent: F[AF_TOMBENT], humeur: F[AF_HUMEUR] };
  sortie.pousse = [null, 'partout', 'odeur', 'flocon'][vue.budget[BP_SEUL]] ?? null;
  sortie.pioche = { etat: Pi.etat, nombre: Pi.nombre, cartes: Pi.cartes.slice(0, Math.max(0, Math.min(5, Pi.nombre))).map(k => ({ locus: k.locus, allele: k.allele })),
    focus: Pi.focus, attente: Pi.attente ? { locus: Pi.attente.locus, allele: Pi.attente.allele } : null, progression: Pi.progression, perte: Pi.perte };
}
