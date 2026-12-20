// PLASMODE v2 — le Scripté de Carmin (cahier du jalon 3, partie 4 § 3.1 « Lieu 5, Carmin », « Scripté » et « Parade
// écrite contre le défi », § 2.6 « Scripté de lieu » ; J3-64 ; lot L3, tâche 2), options `parade` (true par défaut),
// `jardinier` (false ; vrai : les étapes 1 à 4 et 7 à 9 seulement, ni parade ni Morsure), `sansCiterne` (false ; vrai :
// jamais de vœu) et `cran` (le cran de Retenue de l'étape 2 : 1, Récolter, par défaut ; 0 Cueillir ; 2 Piller). Il lit la
// trame au tic 0 et à chaque fin de pouls (scripte.js) et répond, dans cet ordre :
// 1. les Appels : C1 (gisement 7 du lieu), puis G1 (gisement 1) ; dès que C1 est tenue, C2 (gisement 8), puis G3
//    (gisement 3) avec un jeton libre. Un gisement révélé reçoit un Appel de gisement ; un gisement encore caché, un
//    Appel d'étendue au centre de sa tache (champ 8 : TA_NUMERO est le numéro du gisement). **Écart au § 3.1** (au
//    directeur, mesuré : au tic 0 de Carmin, seul G0 est révélé ; l'Appel de gisement sur C1 y est refusé, « invalide ») :
//    l'Appel d'étendue sur la tache, puis, quand le gisement se révèle, le remplacement de cette épingle (à RAYON_TACHE
//    cellules au plus du gisement) par l'Appel de gisement. Un gisement tenu ou vide n'est plus Appelé. Sans jeton libre,
//    C1 et C2 remplacent l'épingle la plus ancienne qui ne sert aucun gisement voulu. **Écart** : le § 3.1 fait choisir
//    une ambition au tic 0 (index 0 si Sobriété ou Réseau, sinon 1) ; aucune commande d'ambition n'existe (le champ 42 est
//    réservé, la logique n'a pas d'ambition) : l'étape est sautée ;
// 2. à chaque fin de pouls où une colonie (C1, C2) est tenue : Retenue au cran `cran` (Récolter par défaut), si le champ
//    38 n'y est pas déjà ;
// 3. (dans l'étape 1 : C2, puis G3, dès que C1 est tenue) ;
// 4. la Citerne (sauf sansCiterne) : tant qu'aucune Citerne n'est vivante (vouée, ni étiolée), vouer (« vouer », carte
//    'citerne') le premier site mûr (champ 41, état mur) qui offre la Citerne et dont le centre est à DIST_COLONIE (12)
//    cellules au plus d'une colonie révélée ; à partir de TIC_CITERNE (3 000 : 5:00), le premier site mûr qui l'offre.
//    **Écarts au § 3.1** (au directeur) : le § 3.1 veut « une empreinte de 8 cellules au plus » ; le champ 41 ne porte
//    pas la taille de l'empreinte d'un site (seulement son centre) : le Scripté lit la distance à une colonie à la place.
//    Mesuré dans le brouillon du lot (graine 1) : la Citerne vouée sur le premier site mûr (près de G0) s'étiole au tic
//    3 599, G0 vidé (la règle d'étiolement lit la part du flux venu d'un gisement, ρ_src < 0,3 pendant 5 pouls) ; d'où la
//    proximité d'une colonie, qui ne se vide pas, et le second écart : une Citerne étiolée en laisse vouer une autre ;
// 5. (parade) avant TIC_PARADE (3 600 : 6:00), si une structure de type Pont (champ 15) est à RAYON_PONT (15) cellules
//    au plus de C2 et que C2 est tenue : un Appel d'étendue à DETOUR_PONT (8) cellules du pont, du côté opposé à Carmin
//    (sur la droite du barycentre des cellules de Carmin vues, champ 3, vers le pont, prolongée au-delà), libre de mur ;
//    une fois par pont (la méthode de paradeDetour : un second chemin qui ne passe pas par le pont) ;
// 6. (parade) au raid (champ 24, une intention de genre raid, t_A = tEffet − 180) : à la première décision qui le voit,
//    un Appel de gisement sur C2 (la colonie servie par le pont), si elle n'est pas épinglée ; à t_A + DELAI_POUSSER (180),
//    pousser l'épingle de C2 ; à t_A + DELAI_MORDRE (240), mordre la cellule de Carmin la plus proche de l'épingle du raid
//    (IA_X, IA_Y) ; une fois chacun par raid. « À t » : à la décision de la trame du tic t − 1 au plus tôt (la dernière
//    fin de pouls avant t, comme TIC_DEPLACER du Dédale), plus tard si le jeton manque ;
// 7. une annonce d'antibiotique (champ 26) sur une colonie (AN_CIBLE : le numéro du monde, celui du lieu + 1) : Retenue
//    au cran 0 sur elle jusqu'à la fin ;
// 8. après TIC_RENDRE (5 400 : 9:00) : rendre une structure (champ 15) dont la puce est à rayon + 2 cellules au plus
//    d'un gisement vide (GI_RESTE ≤ 0) ; une fois par numéro ;
// 9. au tic 0 : regler { garde: GARDE_MOYENNE } (0,6, la Garde Moyenne de REGLAGES.garde) ; la Curiosité reste à 1 (sa
//    valeur de départ) ;
// 10. pioche ouverte ou passable (champ 30) : la carte 0, même hors des fins de pouls.
// Variantes de la décision 145 (e) du J3 (lot L3, tâche 5), options éteintes par défaut :
// - `secondeCiterne` (c1, une étape du § 3.1 adoptée par la décision) : à l'étape 4, une Citerne vivante et la part du
//   stock de P en Citerne sous PART_CITERNE (0,39) — le stock de P (champ 36, CP_STOCK) des cellules du joueur sur tissu
//   organe (champ 37, TI_TYPE = 1 : Carmin ne voue que la Citerne) rapporté à tout leur stock —, vouer le premier site mûr
//   qui offre la Citerne, sans condition de distance ni d'heure ; jamais une troisième. Les champs 36 et 37 ne sont lus
//   que sous l'option (LU_SECONDE_CITERNE ; J3-90 joue la partie sans elle) ;
// - `pillerSeul` (b1) : à l'étape 2, le cran 2 (Piller) sur une colonie tenue qu'aucune cellule de Carmin (champ 3)
//   n'occupe dans son disque (dx² + dy² ≤ rayon², rayon du champ 7) ; sinon le cran `cran`. L'antibiotique garde le cran 0.
// Le Scripté ne lit que la trame (src/interface/automates/ : tests/frontiere.test.mjs).
// (Lot L3, tâche 4 ; J3-81 b) LU : les champs de la trame que ce Scripté lit pour décider, et COMMANDES_CARMIN, les types
// des commandes qu'il émet ; sa politique écran (politiques-ecran.js, creerPolitiqueEcran('carmin')) le nourrit de la vue
// observée, refaite d'observer() seul.
import {
  GI_NUMERO, GI_X, GI_Y, GI_RESTE, GI_TENU_RAYON, GI_LARGEUR, GI_LIGNES, TA_NUMERO, TA_CX, TA_CY, TA_LARGEUR, TA_LIGNES, EP_NUMERO, EP_X, EP_Y,
  EP_TYPE, EP_T0, EP_LARGEUR, EP_LIGNES, RE_CRAN, RE_LARGEUR, PI_ETAT, PI_OUVERTE, PI_PASSABLE, SG_PISTE, SG_X, SG_Y, SG_VOCATION, SG_ETAT,
  SG_CARTES, SG_LARGEUR, SG_LIGNES, ETATS_SITE, VOCATIONS_SITE, AN_GENRE, AN_CIBLE, AN_LARGEUR, AN_LIGNES, GENRES_ANNONCE, IA_ORG, IA_GENRE,
  IA_X, IA_Y, IA_T_EFFET, IA_LARGEUR, IA_LIGNES, GENRES_INTENTION, ST_NUMERO, ST_TYPE, ST_X, ST_Y, ST_LARGEUR, ST_LIGNES, TYPES_STRUCTURE,
  TYPES_EPINGLE, PROPRIO_MUR, VIDE, rayonDe, typeDeCode, CP_STOCK, CP_LARGEUR, TI_TYPE,
} from '../lecteur-trame.js';
import { decide, jetonsLibres, creerSuivi, suivreAtteintes, finDecision, ligneGisement, tenu, epingle, lever } from './scripte.js';

/**
 * (Lot L3, tâche 4 ; J3-81 b) Les champs de la trame que ce Scripté lit pour décider : `{ champ, nom, colonnes }` (le
 * numéro et le nom de trame-format.js, les colonnes de lecteur-trame.js). tests/donnees-lus.test.mjs vérifie chaque entrée,
 * et que le Scripté ne lit rien d'autre (J3-90, graine 1).
 */
export const LU = Object.freeze([
  Object.freeze({ champ: 1, nom: 'entete', colonnes: Object.freeze(['EN_TIC', 'EN_W', 'EN_H']) }),
  Object.freeze({ champ: 3, nom: 'proprio', colonnes: Object.freeze([]) }),
  Object.freeze({ champ: 7, nom: 'gisements', colonnes: Object.freeze(['GI_NUMERO', 'GI_X', 'GI_Y', 'GI_RESTE', 'GI_TENU_RAYON']) }),
  Object.freeze({ champ: 8, nom: 'taches', colonnes: Object.freeze(['TA_NUMERO', 'TA_CX', 'TA_CY']) }),
  Object.freeze({ champ: 9, nom: 'epingles', colonnes: Object.freeze(['EP_NUMERO', 'EP_X', 'EP_Y', 'EP_TYPE', 'EP_T0']) }),
  Object.freeze({ champ: 10, nom: 'jetons', colonnes: Object.freeze(['JE_LIBRES', 'JE_X', 'JE_Y']) }),
  Object.freeze({ champ: 15, nom: 'structures', colonnes: Object.freeze(['ST_NUMERO', 'ST_TYPE', 'ST_X', 'ST_Y']) }),
  Object.freeze({ champ: 24, nom: 'intentionsAutres', colonnes: Object.freeze(['IA_ORG', 'IA_GENRE', 'IA_X', 'IA_Y', 'IA_T_EFFET']) }),
  Object.freeze({ champ: 26, nom: 'observateur', colonnes: Object.freeze(['AN_GENRE', 'AN_CIBLE']) }),
  Object.freeze({ champ: 30, nom: 'pioche', colonnes: Object.freeze(['PI_ETAT']) }),
  Object.freeze({ champ: 38, nom: 'retenue', colonnes: Object.freeze(['RE_CRAN']) }),
  Object.freeze({ champ: 41, nom: 'sitesOrgane', colonnes: Object.freeze(['SG_PISTE', 'SG_X', 'SG_Y', 'SG_VOCATION', 'SG_ETAT', 'SG_CARTES']) }),
]);
/**
 * (Corrections après contre-épreuve de L3-4, M1 de contre-l3-4.md ; J3-90) Les champs de LU que ce Scripté lit hors de
 * l'écran — leur grandeur (GRANDEURS_AFFICHEES) n'est pas au chemin entier de la sortie d'observer() du même tic —, admis
 * seulement nommés, en attente du directeur : `{ champ, nom, raison }`. Le cran de la Retenue (champ 38) n'est montré que
 * la feuille du gisement ouverte ; la politique écran le lit du cran qu'elle a noté elle-même (noterRetenue, Choix D2 de
 * lot-l3-4.md). Partie 5 § 5.2 : l'afficher (lot I) ou l'ôter du Scripté (lot L) ; l'entrée se retire quand le directeur
 * tranche D2. tests/donnees-lus.test.mjs (J3-90) fait échouer un champ lu hors de l'écran qui n'est pas ici, et une entrée
 * qui n'est plus lue hors de l'écran.
 */
export const LU_HORS_ECRAN = Object.freeze([
  Object.freeze({ champ: 38, nom: 'retenue', raison: 'Choix D2 de lot-l3-4.md : le cran sans feuille du gisement ouverte est celui que la politique a noté ; au directeur (partie 5 § 5.2 : lot I ou lot L)' }),
]);
/**
 * (Lot L3, tâche 4) Les types des commandes que ce Scripté émet, sous toutes ses options (chaque `sortie.push` de ce
 * fichier) ; tools/verifier-ecran.mjs en tire les commandes de l'acte II que Carmin porte (décision 118 a).
 */
export const COMMANDES_CARMIN = Object.freeze(['appeler', 'remplacer', 'retenue', 'vouer', 'pousser', 'mordre', 'rendre', 'regler', 'pioche']);

/** Les gisements du lieu (numéros du lieu, champ 7) : les colonies C1 et C2, G1 et G3 la riche ; Carmin est l'organisme 2. */
export const C1 = 7, C2 = 8, G1 = 1, G3 = 3, CARMIN = 2;
/** Les seuils du Scripté (voir l'en-tête). */
export const DIST_COLONIE = 12, TIC_CITERNE = 3000, TIC_PARADE = 3600, RAYON_PONT = 15, DETOUR_PONT = 8, TIC_RENDRE = 5400;
export const DELAI_POUSSER = 180, DELAI_MORDRE = 240, RAYON_EPINGLE = 3, RAYON_TACHE = 8, GARDE_MOYENNE = 0.6, CRANS = Object.freeze([0, 1, 2]);

const OPTIONS = ['parade', 'jardinier', 'sansCiterne', 'cran', 'secondeCiterne', 'pillerSeul'];
/** (Variante c1, décision 145 e) La part du stock de P en Citerne sous laquelle la seconde Citerne est vouée. */
export const PART_CITERNE = 0.39;
/** (Variante c1) Les champs lus sous l'option secondeCiterne seulement, en plus de LU. */
export const LU_SECONDE_CITERNE = Object.freeze([
  Object.freeze({ champ: 36, nom: 'cellulesP', colonnes: Object.freeze(['CP_STOCK']) }),
  Object.freeze({ champ: 37, nom: 'tissus', colonnes: Object.freeze(['TI_TYPE']) }),
]);

/** La mémoire neuve du Scripté de Carmin ; options nommées (voir l'en-tête), RangeError hors de leurs valeurs. */
export function creerMemoireCarmin(options = {}) {
  for (const k of Object.keys(options)) if (!OPTIONS.includes(k)) throw new RangeError(`politiqueCarmin : option inconnue ${k} (${OPTIONS.join(', ')})`);
  const { parade = true, jardinier = false, sansCiterne = false, cran = 1, secondeCiterne = false, pillerSeul = false } = options;
  for (const [k, v] of [['parade', parade], ['jardinier', jardinier], ['sansCiterne', sansCiterne], ['secondeCiterne', secondeCiterne], ['pillerSeul', pillerSeul]]) if (typeof v !== 'boolean') throw new RangeError(`politiqueCarmin : ${k} ${v} (un booléen)`);
  if (!CRANS.includes(cran)) throw new RangeError(`politiqueCarmin : cran ${cran} (0, 1 ou 2)`);
  return {
    parade: parade && !jardinier, jardinier, sansCiterne, cran, secondeCiterne, pillerSeul, suivi: creerSuivi(), debut: false, piocheTic: -1,
    antibiotique: new Set(), ponts: new Set(), rendus: new Set(), raid: null,
  };
}

const d2 = (x, y, a, b) => (x - a) * (x - a) + (y - b) * (y - b);

/** La cible d'un gisement du lieu : { x, y, type, ligne } (ligne du champ 7, −1 caché), ou null (ni révélé ni tache). */
export function cibleGisement(vue, numero) {
  const g = ligneGisement(vue, numero);
  if (g >= 0) { const b = g * GI_LARGEUR; return { x: vue.gisements[b + GI_X], y: vue.gisements[b + GI_Y], type: 'gisement', ligne: g }; }
  for (let r = 0; r < TA_LIGNES; r++) {
    const b = r * TA_LARGEUR;
    if (vue.taches[b + TA_NUMERO] === numero) return { x: vue.taches[b + TA_CX], y: vue.taches[b + TA_CY], type: 'etendue', ligne: -1 };
  }
  return null;
}

const tenuN = (vue, n) => { const g = ligneGisement(vue, n); return g >= 0 && tenu(vue, g); };
const videN = (vue, n) => { const g = ligneGisement(vue, n); return g >= 0 && !(vue.gisements[g * GI_LARGEUR + GI_RESTE] > 0); };

// la ligne (champ 9) de l'épingle qui sert la cible c, ou −1 : une épingle à RAYON_EPINGLE du point ; pour un gisement
// révélé, aussi une épingle d'étendue à RAYON_TACHE (l'Appel d'étendue posé sur sa tache avant qu'il se révèle)
function servante(vue, c) {
  const E = vue.epingles;
  for (let p = 0; p < EP_LIGNES; p++) {
    const b = p * EP_LARGEUR;
    if (E[b + EP_NUMERO] === VIDE) continue;
    const d = d2(E[b + EP_X], E[b + EP_Y], c.x, c.y);
    if (d <= RAYON_EPINGLE * RAYON_EPINGLE) return p;
    if (c.type === 'gisement' && E[b + EP_TYPE] !== TYPES_EPINGLE.gisement && d <= RAYON_TACHE * RAYON_TACHE) return p;
  }
  return -1;
}

// étape 1 (et 3) ; rend les jetons libres
function appels(vue, sortie, m, libres) {
  const voulus = [C1, G1];
  if (tenuN(vue, C1)) voulus.push(C2, G3);
  const gardees = new Set();
  for (const n of voulus) {
    if (tenuN(vue, n) || videN(vue, n)) continue;
    const c = cibleGisement(vue, n);
    if (c === null) continue;
    const p = servante(vue, c);
    if (p >= 0) {
      gardees.add(p);
      const b = p * EP_LARGEUR;
      if (c.type === 'gisement' && vue.epingles[b + EP_TYPE] !== TYPES_EPINGLE.gisement) {
        lever(m.suivi, vue.epingles[b + EP_NUMERO]);
        sortie.push({ type: 'remplacer', epingle: vue.epingles[b + EP_NUMERO], x: c.x, y: c.y });
      }
      continue;
    }
    if (epingle(vue, c.x, c.y, RAYON_EPINGLE, sortie)) continue;
    if (libres > 0) { sortie.push({ type: 'appeler', x: c.x, y: c.y, typeAppel: c.type }); libres--; continue; }
    if (n !== C1 && n !== C2) continue;
    // sans jeton : l'épingle la plus ancienne qui ne sert aucun gisement voulu
    let pm = -1, t0 = 0;
    for (let q = 0; q < EP_LIGNES; q++) {
      const b = q * EP_LARGEUR;
      if (vue.epingles[b + EP_NUMERO] === VIDE || gardees.has(q)) continue;
      if (pm < 0 || vue.epingles[b + EP_T0] < t0) { pm = q; t0 = vue.epingles[b + EP_T0]; }
    }
    if (pm >= 0) {
      const num = vue.epingles[pm * EP_LARGEUR + EP_NUMERO];
      lever(m.suivi, num); gardees.add(pm);
      sortie.push({ type: 'remplacer', epingle: num, x: c.x, y: c.y });
    }
  }
  return libres;
}

// étapes 2 et 7
function retenues(vue, sortie, m) {
  const A = vue.annonces;
  for (let r = 0; r < AN_LIGNES; r++) {
    const b = r * AN_LARGEUR;
    if (A[b + AN_GENRE] !== GENRES_ANNONCE.antibiotique) continue;
    const n = A[b + AN_CIBLE] - 1;   // numéro du monde → numéro du lieu
    if (n === C1 || n === C2) m.antibiotique.add(n);
  }
  for (const n of [C1, C2]) {
    const g = ligneGisement(vue, n);
    if (g < 0 || !tenu(vue, g)) continue;
    const voulu = m.antibiotique.has(n) ? 0 : m.pillerSeul && seulSur(vue, g) ? 2 : m.cran;
    if (vue.retenue[g * RE_LARGEUR + RE_CRAN] !== voulu) sortie.push({ type: 'retenue', gisement: n, cran: voulu });
  }
}

// (variante b1) aucune cellule de Carmin (champ 3) dans le disque du gisement de la ligne g du champ 7
function seulSur(vue, g) {
  const b = g * GI_LARGEUR, x0 = vue.gisements[b + GI_X], y0 = vue.gisements[b + GI_Y], r = rayonDe(vue.gisements[b + GI_TENU_RAYON]), PR = vue.proprio, W = vue.W;
  for (let y = Math.max(0, y0 - r); y <= Math.min(vue.H - 1, y0 + r); y++) for (let x = Math.max(0, x0 - r); x <= Math.min(W - 1, x0 + r); x++) {
    if ((x - x0) * (x - x0) + (y - y0) * (y - y0) <= r * r && PR[y * W + x] === CARMIN) return false;
  }
  return true;
}

/** (Variante c1) La part du stock de P du joueur en Citerne : champ 36 (CP_STOCK) sur tissu organe (champ 37), 0 sans stock. */
export function partCiterne(vue) {
  const cp = vue.cellulesP, ti = vue.tissus;
  let tout = 0, enC = 0;
  for (let i = 0; i < ti.length; i++) {
    const s = cp[CP_LARGEUR * i + CP_STOCK];
    if (!(s > 0)) continue;
    tout += s;
    if ((ti[i] & TI_TYPE) === 1) enC += s;
  }
  return tout > 0 ? enC / tout : 0;
}

// étape 4
function citerne(vue, sortie, m) {
  const S = vue.sitesOrgane;
  let vivantes = 0;
  for (let r = 0; r < SG_LIGNES; r++) {
    const b = r * SG_LARGEUR;
    if (S[b + SG_PISTE] < 0) continue;
    if (S[b + SG_VOCATION] === VOCATIONS_SITE.citerne && S[b + SG_ETAT] !== ETATS_SITE.etiole) vivantes++;
  }
  if (vivantes >= 2 || (vivantes === 1 && !(m.secondeCiterne && partCiterne(vue) < PART_CITERNE))) return;
  const seconde = vivantes === 1;
  const colonies = [C1, C2].map(n => ligneGisement(vue, n)).filter(g => g >= 0).map(g => ({ x: vue.gisements[g * GI_LARGEUR + GI_X], y: vue.gisements[g * GI_LARGEUR + GI_Y] }));
  for (let r = 0; r < SG_LIGNES; r++) {
    const b = r * SG_LARGEUR;
    if (S[b + SG_PISTE] < 0 || S[b + SG_ETAT] !== ETATS_SITE.mur) continue;
    let offre = false;
    for (let k = 0; k < 3; k++) if (S[b + SG_CARTES + k] === VOCATIONS_SITE.citerne) offre = true;
    if (!offre) continue;
    const pres = colonies.some(c => d2(S[b + SG_X], S[b + SG_Y], c.x, c.y) <= DIST_COLONIE * DIST_COLONIE);
    if (!seconde && !pres && vue.tic < TIC_CITERNE) continue;
    sortie.push({ type: 'vouer', site: r, carte: 'citerne' });
    return;
  }
}

// le barycentre des cellules de Carmin vues (champ 3), ou null
function barycentreCarmin(vue) {
  const PR = vue.proprio, W = vue.W;
  let sx = 0, sy = 0, n = 0;
  for (let i = 0; i < PR.length; i++) if (PR[i] === CARMIN) { sx += i % W; sy += (i / W) | 0; n++; }
  return n === 0 ? null : { x: sx / n, y: sy / n };
}

/**
 * La parade écrite contre le défi (étapes 5 et 6, voir l'en-tête) ; rend les jetons libres.
 */
export function paradeCarmin(vue, sortie, m, libres) {
  const W = vue.W, H = vue.H, PR = vue.proprio;
  // 6. le raid
  const I = vue.intentionsAutres;
  let raid = -1;
  for (let r = 0; r < IA_LIGNES; r++) if (I[r * IA_LARGEUR + IA_GENRE] === GENRES_INTENTION.raid && I[r * IA_LARGEUR + IA_ORG] === CARMIN) { raid = r; break; }
  if (raid >= 0) {
    const b = raid * IA_LARGEUR, tA = I[b + IA_T_EFFET] - 180;
    if (m.raid === null || m.raid.tA !== tA) m.raid = { tA, appel: false, pousse: false, mord: false };
    const R = m.raid, c = cibleGisement(vue, C2);
    if (!R.appel && c !== null) {
      R.appel = true;
      if (servante(vue, c) < 0 && !epingle(vue, c.x, c.y, RAYON_EPINGLE, sortie) && libres > 0) { sortie.push({ type: 'appeler', x: c.x, y: c.y, typeAppel: c.type }); libres--; }
    }
    if (!R.pousse && vue.tic + 1 >= tA + DELAI_POUSSER && c !== null && libres > 0) {
      const p = servante(vue, c);
      if (p >= 0) { R.pousse = true; sortie.push({ type: 'pousser', epingle: vue.epingles[p * EP_LARGEUR + EP_NUMERO] }); libres--; }
    }
    if (!R.mord && vue.tic + 1 >= tA + DELAI_MORDRE && libres > 0) {
      const ex = I[b + IA_X], ey = I[b + IA_Y];
      let best = -1, bd = Infinity;
      for (let i = 0; i < PR.length; i++) if (PR[i] === CARMIN) { const d = d2(i % W, (i / W) | 0, ex, ey); if (d < bd) { bd = d; best = i; } }
      if (best >= 0) { R.mord = true; sortie.push({ type: 'mordre', cible: CARMIN, x: best % W, y: (best / W) | 0 }); libres--; }
    }
  }
  // 5. avant le raid : un second chemin qui contourne le pont de C2
  if (vue.tic < TIC_PARADE && tenuN(vue, C2) && libres > 0) {
    const c = cibleGisement(vue, C2), car = barycentreCarmin(vue), T = vue.structures;
    for (let r = 0; r < ST_LIGNES && car !== null; r++) {
      const b = r * ST_LARGEUR, num = T[b + ST_NUMERO];
      if (num === VIDE || typeDeCode(T[b + ST_TYPE]) !== TYPES_STRUCTURE.pont || m.ponts.has(num)) continue;
      const px = T[b + ST_X], py = T[b + ST_Y];
      if (d2(px, py, c.x, c.y) > RAYON_PONT * RAYON_PONT) continue;
      const dx = px - car.x, dy = py - car.y, l = Math.hypot(dx, dy);
      if (!(l > 0)) continue;
      const x = Math.round(px + (DETOUR_PONT * dx) / l), y = Math.round(py + (DETOUR_PONT * dy) / l);
      m.ponts.add(num);
      if (x < 1 || y < 1 || x >= W - 1 || y >= H - 1 || PR[y * W + x] === PROPRIO_MUR) continue;
      sortie.push({ type: 'appeler', x, y, typeAppel: 'etendue' }); libres--;
      break;
    }
  }
  return libres;
}

// étape 8
function rendre(vue, sortie, m) {
  const G = vue.gisements, T = vue.structures;
  for (let r = 0; r < ST_LIGNES; r++) {
    const b = r * ST_LARGEUR, num = T[b + ST_NUMERO];
    if (num === VIDE || m.rendus.has(num)) continue;
    for (let g = 0; g < GI_LIGNES; g++) {
      const a = g * GI_LARGEUR;
      if (G[a + GI_NUMERO] < 0 || G[a + GI_RESTE] > 0) continue;
      const R = rayonDe(G[a + GI_TENU_RAYON]) + 2;
      if (d2(T[b + ST_X], T[b + ST_Y], G[a + GI_X], G[a + GI_Y]) <= R * R) { m.rendus.add(num); sortie.push({ type: 'rendre', structure: num }); break; }
    }
  }
}

/**
 * Le Scripté de Carmin (voir l'en-tête) : écrit ses commandes dans `sortie` (vidée d'abord), rend leur nombre.
 * `distances` (la distance d'écran, distancesCorps) n'est pas lue : le contrat des Scriptés de lieu la passe.
 */
export function politiqueCarmin(vue, distances, sortie, m) {
  sortie.length = 0;
  const pe = vue.pioche[PI_ETAT];
  if (pe === PI_OUVERTE || pe === PI_PASSABLE) {
    if (m.piocheTic !== vue.tic) { m.piocheTic = vue.tic; sortie.push({ type: 'pioche', carte: 0 }); }
    return sortie.length;
  }
  if (!decide(vue.tic)) return 0;
  suivreAtteintes(vue, m.suivi);
  let libres = jetonsLibres(vue);
  if (!m.debut) { m.debut = true; sortie.push({ type: 'regler', parametre: 'garde', valeur: GARDE_MOYENNE }); }
  libres = appels(vue, sortie, m, libres);
  retenues(vue, sortie, m);
  if (!m.sansCiterne) citerne(vue, sortie, m);
  if (m.parade) libres = paradeCarmin(vue, sortie, m, libres);
  if (vue.tic >= TIC_RENDRE) rendre(vue, sortie, m);
  return finDecision(m.suivi, sortie);
}
