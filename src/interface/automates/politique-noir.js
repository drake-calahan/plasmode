// PLASMODE v2 — le Scripté du Noir (cahier du J4, § 4.9.1 « Scripté pas à pas » et « Parade », § 4.7 ; lot L11, tâche 3),
// options `parade` (vraie par défaut), `sansOeil` (contournement de J4-54 : l'Œil jamais voué) et `sansCalibre`
// (contournement de J4-54 : les calcites touchées sans forcer le flux sur leur chemin). Il lit la trame du tic 0 et celle
// de chaque fin de pouls (scripte.js, decide), et répond, dans cet ordre :
// 0. pioche ouverte ou passable (champ 30) : la carte 0, à chaque ouverture vue, comme le Scripté du Dédale ;
// 1. (fiche, étape 2) un site mûr (champ 41) dont une carte est l'Œil (code VOCATION_OEIL, § 3.12.1) : vouer { site,
//    carte: 'oeil' }, une fois par site ; jamais sous sansOeil ;
// 2. (fiche, étape 1) un site sur un Éventail (type 1, delta, du champ 41, dont la structure, la ligne du champ 15 de même
//    numéro que la piste du site, a le code delta de classe Éventail ; corrigé après la contre-épreuve, m3 : la forme
//    d'avant, « un site sur un delta », nourrissait tout delta, et le champ 15 déclaré dans LU n'était pas lu) qui n'est
//    pas mûr, sans soin ni vocation : l'Appel de soin (Nourrir d'abord) sur sa cellule, une fois par site ; un site dont la
//    structure n'est pas au champ 15 (64 lignes au plus) n'est pas nourri ;
// 3. les gisements vus : les lignes du champ 7, leur nature au champ 64 (1 : calcite). « Vus » (pour les étapes 4 et 6) :
//    les gisements vus qui ne sont pas des calcites, ni vus dès la première décision (le départ), ni sous une cellule
//    étrangère (le gisement d'Azur) — Choix de ce lot : le Scripté ne lit pas la liste de l'objectif, la ligne de goal()
//    le dit au joueur ;
// 4. (fiche, étape 6) à VUS_CALCITE gisements vus ou plus, et une calcite vue : tous les jetons libres en Appels de
//    gisement sur la calcite non tenue (la première vue si toutes le sont), rien d'autre ;
// 5. (parade) une intention d'une autre souche (champ 24) à RAYON_PARADE cellules au plus du segment du cœur 0 (champ 11)
//    au centre d'une calcite tenue ou épinglée : un Appel d'étendue au milieu du segment, déporté de ECART_PARADE cellules
//    sur la normale, du côté opposé à l'intention (un second chemin : l'Anneau) ; au plus une fois par DELAI_PARADE tics et
//    par calcite ; jamais sous parade false ;
// 6. (fiche, étape 4) chaque calcite vue, non tenue et non épinglée : un Appel de gisement ; puis, sauf sous sansCalibre,
//    le gisement vu le plus proche d'elle (pas une calcite, non vide, non épinglé) : un Appel de gisement, pour forcer le
//    flux sur le chemin de la calcite ;
// 7. (fiche, étape 3) tant que moins de VUS_CALCITE gisements sont vus : des Appels d'étendue sur les pics d'odeur des
//    gisements non vus (amas de cellules à ODEUR_PIC au champ 61, par la cellule la plus proche de leur barycentre), les plus
//    proches d'abord (distance d'écran ; Choix de ce lot : « les odeurs les plus fortes » se lit au plus près, chaque pic
//    valant 15) ; aucune cible à moins de ETRANGER_MIN cellules d'une cellule étrangère (Azur) ;
// Chaque Appel est à DISTANCE_MIN_APPEL au moins du corps et à PORTEE_APPEL au plus (distance d'écran), sur une cellule
// libre de mur, comme au Dédale ; un disque déjà épinglé (épingle, cible en attente, Appel de cette décision, à
// RAYON_EPINGLE près) n'est pas rappelé, sauf à l'étape 4.
// Écarts à la fiche (dits au rapport et au directeur après la contre-épreuve, m5 ; docs/v2/j4/lot-l11-3.md § 11) : l'étape
// 3 de la fiche (« jusqu'à 4 gisements vus ») est tenue jusqu'à VUS_CALCITE = 6, la fiche ne disant pas ce qui fait voir
// les 5e et 6e ; l'étape 6 (« la calcite la plus maigre ») vise la première calcite non tenue, la maigreur (le D du chemin,
// champ 5) n'étant pas lue ; « les odeurs les plus fortes » se lisent au plus près (ci-dessus, étape 7).
// Non écrit (au directeur, docs/v2/j4/lot-l11-3.md) : l'étape 5 de la fiche (« Épargner Azur et troquer si le contact dure
// 3 pouls ») se réduit à épargner : le Scripté ne mord ni ne coupe jamais Azur ; le Troc demande le y du fantôme
// (trocRendu), qu'il ne lit pas. Les étapes 1 et 2 de la fiche supposent l'Œil (vocation 7, cône, ρ_ev), que la logique
// n'a pas encore (point 4 de L11-1b, ouvert) : à ce lot, aucune carte Œil n'est jamais offerte.
import {
  PROPRIO_MUR, PROPRIO_LIBRE, JOUEUR, VIDE, CO_X, CO_Y, GI_NUMERO, GI_X, GI_Y, GI_RESTE, GI_TENU_RAYON, GI_LARGEUR, GI_LIGNES,
  GJ_NATURE, GJ_LARGEUR, GJ_LIGNES, MJ_ODEUR, SG_PISTE, SG_TYPE, SG_X, SG_Y, SG_MATURITE, SG_VOCATION, SG_CARTES, SG_VERROU,
  SG_DRAPEAUX, SG_SOIN, SG_LARGEUR, SG_LIGNES, SG_MATURITE_MUR, IA_ORG, IA_X, IA_Y, IA_LARGEUR, IA_LIGNES, PI_ETAT,
  PI_OUVERTE, PI_PASSABLE, TYPES_STRUCTURE, ST_NUMERO, ST_TYPE, ST_LARGEUR, ST_LIGNES, coderStructure, tenuDe, rayonDe,
} from '../lecteur-trame.js';
import { LOIN } from '../vue-ecran.js';
import { decide, jetonsLibres, epingle } from './scripte.js';

/** Les champs de la trame que le Scripté du Noir lit (numéro, partie, colonnes ; comme LU du Dédale). */
export const LU = Object.freeze([
  Object.freeze({ champ: 1, nom: 'entete', colonnes: Object.freeze(['EN_TIC', 'EN_W', 'EN_H']) }),
  Object.freeze({ champ: 3, nom: 'proprio', colonnes: Object.freeze([]) }),
  Object.freeze({ champ: 7, nom: 'gisements', colonnes: Object.freeze(['GI_NUMERO', 'GI_X', 'GI_Y', 'GI_RESTE', 'GI_TENU_RAYON']) }),
  Object.freeze({ champ: 9, nom: 'epingles', colonnes: Object.freeze(['EP_X', 'EP_Y']) }),
  Object.freeze({ champ: 10, nom: 'jetons', colonnes: Object.freeze(['JE_LIBRES', 'JE_X', 'JE_Y']) }),
  Object.freeze({ champ: 11, nom: 'coeurs', colonnes: Object.freeze(['CO_X', 'CO_Y']) }),
  Object.freeze({ champ: 15, nom: 'structures', colonnes: Object.freeze(['ST_NUMERO', 'ST_TYPE']) }),
  Object.freeze({ champ: 24, nom: 'intentionsAutres', colonnes: Object.freeze(['IA_ORG', 'IA_X', 'IA_Y']) }),
  Object.freeze({ champ: 30, nom: 'pioche', colonnes: Object.freeze(['PI_ETAT']) }),
  Object.freeze({ champ: 41, nom: 'sitesOrgane', colonnes: Object.freeze(['SG_PISTE', 'SG_TYPE', 'SG_X', 'SG_Y', 'SG_MATURITE', 'SG_VOCATION', 'SG_CARTES', 'SG_VERROU', 'SG_DRAPEAUX']) }),
  Object.freeze({ champ: 61, nom: 'marquesJ4', colonnes: Object.freeze(['MJ_ODEUR']) }),
  Object.freeze({ champ: 64, nom: 'gisementsJ4', colonnes: Object.freeze(['GJ_NATURE']) }),
]);
/** Les types des commandes que ce Scripté émet, sous toutes ses options. */
export const COMMANDES_NOIR = Object.freeze(['appeler', 'vouer', 'pioche']);
/** Le code de la vocation Œil (cahier du J4, § 3.12.1 : « codes de vocation Œil 7 ») ; la trame le portera avec l'Œil. */
export const VOCATION_OEIL = 7;
/** Appels : 4 cellules au moins du corps et 55 au plus (cinquièmes), un disque épinglé à 2 cellules près (comme au Dédale). */
export const DISTANCE_MIN_APPEL = 20, PORTEE_APPEL = 275, RAYON_EPINGLE = 2;
/** Étape 6 de la fiche : à 6 gisements vus, tous les jetons vers la calcite (l'objectif en demande n = 6). */
export const VUS_CALCITE = 6;
/** La valeur d'odeur d'un pic (champ 61 : min(15, round(15·odeur)), 15 sur le gisement) ; la distance (cellules) en deçà de
 * laquelle une cellule étrangère écarte une cible. */
export const ODEUR_PIC = 15, ETRANGER_MIN = 6;
/** Parade : l'intention étrangère à RAYON_PARADE cellules au plus du chemin ; l'Appel déporté de ECART_PARADE cellules ;
 * au plus une parade par calcite tous les DELAI_PARADE tics (10 pouls). */
export const RAYON_PARADE = 3, ECART_PARADE = 8, DELAI_PARADE = 600;

const CALCITE = 1, DELTA = TYPES_STRUCTURE.delta, EVENTAIL = coderStructure(DELTA, 1);
const OPTIONS = Object.freeze(['parade', 'sansOeil', 'sansCalibre']);

/** La mémoire du Scripté (options : parade vraie, sansOeil et sansCalibre fausses ; booléens). */
export function creerMemoireNoir(options = {}) {
  for (const cle of Object.keys(options)) if (!OPTIONS.includes(cle)) throw new RangeError(`politiqueNoir : option inconnue « ${cle} » (${OPTIONS.join(', ')})`);
  const o = { parade: true, sansOeil: false, sansCalibre: false, ...options };
  for (const cle of OPTIONS) if (typeof o[cle] !== 'boolean') throw new RangeError(`politiqueNoir : ${cle} doit être un booléen`);
  return { ...o, initiaux: null, voues: new Set(), soins: new Set(), parades: new Map() };
}

const dedans = (vue, x, y) => x >= 0 && y >= 0 && x < vue.W && y < vue.H;
const etranger = p => p !== PROPRIO_LIBRE && p !== PROPRIO_MUR && p !== JOUEUR;
// la structure de la piste `piste` (champ 15) est-elle un Éventail (delta de classe 1) ?
function eventail(vue, piste) {
  const T = vue.structures;
  for (let r = 0; r < ST_LIGNES; r++) { const b = r * ST_LARGEUR; if (T[b + ST_NUMERO] !== VIDE && T[b + ST_NUMERO] === piste && T[b + ST_TYPE] === EVENTAIL) return true; }
  return false;
}

/** Les gisements vus (champ 7), avec leur nature (champ 64 ; 0 sans ligne) : [{ numero, x, y, reste, tenu, rayon, nature }]. */
export function gisementsVus(vue) {
  const G = vue.gisements, out = [];
  for (let r = 0; r < GI_LIGNES; r++) {
    const b = r * GI_LARGEUR, numero = G[b + GI_NUMERO];
    if (numero === VIDE) continue;
    const nature = numero >= 0 && numero < GJ_LIGNES ? vue.gisementsJ4[numero * GJ_LARGEUR + GJ_NATURE] : 0;
    out.push({ numero, x: G[b + GI_X], y: G[b + GI_Y], reste: G[b + GI_RESTE], tenu: tenuDe(G[b + GI_TENU_RAYON]) === 1, rayon: rayonDe(G[b + GI_TENU_RAYON]), nature });
  }
  return out;
}

/** Les pics d'odeur (champ 61) : les amas 8-connexes de cellules à ODEUR_PIC, chacun par la cellule de l'amas la plus proche
 * de son barycentre (à égalité, le plus petit indice) : [{ x, y, n }]. */
export function picsOdeur(vue) {
  const N = vue.N, W = vue.W, mj = vue.marquesJ4, vu = new Uint8Array(N), pile = [], pics = [];
  for (let i0 = 0; i0 < N; i0++) {
    if (vu[i0] || (mj[i0] >> MJ_ODEUR) !== ODEUR_PIC) continue;
    const amas = []; vu[i0] = 1; pile.push(i0);
    while (pile.length) {
      const i = pile.pop(), x = i % W, y = (i - x) / W; amas.push(i);
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const u = x + dx, v = y + dy; if (!dedans(vue, u, v)) continue;
        const j = v * W + u; if (!vu[j] && (mj[j] >> MJ_ODEUR) === ODEUR_PIC) { vu[j] = 1; pile.push(j); }
      }
    }
    let sx = 0, sy = 0; for (const i of amas) { sx += i % W; sy += (i - (i % W)) / W; }
    const cx = sx / amas.length, cy = sy / amas.length;
    let best = -1, bd = Infinity;
    for (const i of amas) { const x = i % W, y = (i - x) / W, d = (x - cx) ** 2 + (y - cy) ** 2; if (d < bd || (d === bd && i < best)) { bd = d; best = i; } }
    pics.push({ x: best % W, y: (best - (best % W)) / W, n: amas.length });
  }
  return pics;
}

// une cellule étrangère à `r` cellules au plus de (x, y) ?
function presEtranger(vue, x, y, r) {
  for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
    const u = x + dx, v = y + dy;
    if (dx * dx + dy * dy <= r * r && dedans(vue, u, v) && etranger(vue.proprio[v * vue.W + u])) return true;
  }
  return false;
}
// une cible d'Appel valable : dans la maille, pas un mur, à DISTANCE_MIN_APPEL au moins du corps et à portée
function cibleValable(vue, distances, x, y) {
  if (!dedans(vue, x, y)) return false;
  const i = y * vue.W + x, d = distances[i];
  return vue.proprio[i] !== PROPRIO_MUR && d < LOIN && d >= DISTANCE_MIN_APPEL && d <= PORTEE_APPEL;
}
const distanceSegment = (px, py, ax, ay, bx, by) => {
  const vx = bx - ax, vy = by - ay, l2 = vx * vx + vy * vy, t = l2 > 0 ? Math.max(0, Math.min(1, ((px - ax) * vx + (py - ay) * vy) / l2)) : 0;
  return Math.hypot(px - ax - t * vx, py - ay - t * vy);
};

/**
 * Décide sur la vue `vue` (lecteur-trame.js) et ses distances d'écran ; écrit les commandes dans `sortie` (vidée) et rend leur
 * nombre. `memoire` : creerMemoireNoir(options).
 */
export function politiqueNoir(vue, distances, sortie, memoire) {
  sortie.length = 0;
  const etatPioche = vue.pioche[PI_ETAT];
  if (etatPioche === PI_OUVERTE || etatPioche === PI_PASSABLE) { sortie.push({ type: 'pioche', carte: 0 }); return sortie.length; }
  // (la première trame vue est celle du tic 0 du lieu, que le départ pré-simulé du Noir date 1 200 : elle décide aussi)
  if (!decide(vue.tic) && memoire.initiaux !== null) return 0;
  let libres = jetonsLibres(vue);
  const appeler = (x, y, typeAppel) => { sortie.push({ type: 'appeler', typeAppel, x, y }); libres--; };
  const vus = gisementsVus(vue);
  if (memoire.initiaux === null) memoire.initiaux = new Set(vus.map(g => g.numero));
  // 1. vouer l'Œil
  const S = vue.sitesOrgane;
  for (let r = 0; r < SG_LIGNES; r++) {
    const b = r * SG_LARGEUR;
    if (S[b + SG_PISTE] === VIDE && S[b + SG_MATURITE] === 0 && S[b + SG_VOCATION] === 0 && S[b + SG_CARTES] === 0) continue;
    const mur = S[b + SG_MATURITE] >= SG_MATURITE_MUR, sansVoc = S[b + SG_VOCATION] === 0;
    if (!memoire.sansOeil && mur && sansVoc && !memoire.voues.has(r) && S[b + SG_VERROU] < vue.tic
      && (S[b + SG_CARTES] === VOCATION_OEIL || S[b + SG_CARTES + 1] === VOCATION_OEIL || S[b + SG_CARTES + 2] === VOCATION_OEIL)) {
      sortie.push({ type: 'vouer', site: r, carte: 'oeil' }); memoire.voues.add(r);
    }
    // 2. Nourrir d'abord l'Éventail pas mûr
    const x = S[b + SG_X], y = S[b + SG_Y];
    if (S[b + SG_TYPE] === DELTA && !mur && sansVoc && (S[b + SG_DRAPEAUX] & SG_SOIN) === 0 && !memoire.soins.has(r) && libres > 0
      && dedans(vue, x, y) && vue.proprio[y * vue.W + x] === JOUEUR && eventail(vue, S[b + SG_PISTE])) {
      appeler(x, y, 'soin'); memoire.soins.add(r);
    }
  }
  // 3. les gisements vus
  const sousEtranger = g => dedans(vue, g.x, g.y) && etranger(vue.proprio[g.y * vue.W + g.x]);
  const calcites = vus.filter(g => g.nature === CALCITE);
  const nVus = vus.filter(g => g.nature !== CALCITE && !memoire.initiaux.has(g.numero) && !sousEtranger(g)).length;
  const epinglee = g => epingle(vue, g.x, g.y, RAYON_EPINGLE, sortie);
  // 4. à 6 vus, tous les jetons vers la calcite
  if (nVus >= VUS_CALCITE && calcites.length > 0) {
    const c = calcites.find(g => !g.tenu) ?? calcites[0];
    while (libres > 0) appeler(c.x, c.y, 'gisement');
    return sortie.length;
  }
  // 5. la parade
  const coeur = { x: vue.coeurs[CO_X], y: vue.coeurs[CO_Y] };
  if (memoire.parade) {
    for (const c of calcites) {
      if (libres <= 0) break;
      if (!(c.tenu || epinglee(c))) continue;
      const derniere = memoire.parades.get(c.numero);
      if (derniere !== undefined && vue.tic - derniere < DELAI_PARADE) continue;
      const I = vue.intentionsAutres;
      for (let r = 0; r < IA_LIGNES; r++) {
        const b = r * IA_LARGEUR, org = I[b + IA_ORG];
        if (org === VIDE || org === JOUEUR || org <= 0) continue;
        const ix = I[b + IA_X], iy = I[b + IA_Y];
        if (distanceSegment(ix, iy, coeur.x, coeur.y, c.x, c.y) > RAYON_PARADE) continue;
        const mx = (coeur.x + c.x) / 2, my = (coeur.y + c.y) / 2, vx = c.x - coeur.x, vy = c.y - coeur.y, l = Math.hypot(vx, vy) || 1;
        let nx = -vy / l, ny = vx / l;
        if ((ix - mx) * nx + (iy - my) * ny > 0) { nx = -nx; ny = -ny; }
        const px = Math.round(mx + ECART_PARADE * nx), py = Math.round(my + ECART_PARADE * ny);
        if (cibleValable(vue, distances, px, py)) { appeler(px, py, 'etendue'); memoire.parades.set(c.numero, vue.tic); }
        break;
      }
    }
  }
  // 6. les calcites, puis le flocon voisin
  for (const c of calcites) {
    if (libres <= 0) break;
    if (!c.tenu && !epinglee(c) && cibleValable(vue, distances, c.x, c.y)) appeler(c.x, c.y, 'gisement');
    if (memoire.sansCalibre || libres <= 0) continue;
    let f = null, fd = Infinity;
    for (const g of vus) {
      if (g.nature === CALCITE || g.reste <= 0 || sousEtranger(g)) continue;
      const d = (g.x - c.x) ** 2 + (g.y - c.y) ** 2; if (d < fd) { fd = d; f = g; }
    }
    if (f !== null && !epinglee(f) && cibleValable(vue, distances, f.x, f.y)) appeler(f.x, f.y, 'gisement');
  }
  // 7. les odeurs, tant que moins de 6 gisements sont vus
  if (nVus < VUS_CALCITE && libres > 0) {
    const cibles = [];
    const vuEn = (x, y) => vus.find(g => (g.x - x) ** 2 + (g.y - y) ** 2 <= (g.rayon + 1) ** 2);
    for (const p of picsOdeur(vue)) {
      if (vuEn(p.x, p.y)) continue;
      cibles.push({ x: p.x, y: p.y, typeAppel: 'etendue' });
    }
    const valables = cibles.filter(c => cibleValable(vue, distances, c.x, c.y) && !presEtranger(vue, c.x, c.y, ETRANGER_MIN))
      .map(c => ({ ...c, d: distances[c.y * vue.W + c.x] }))
      .sort((a, b) => a.d - b.d || a.y * vue.W + a.x - (b.y * vue.W + b.x));
    for (const c of valables) {
      if (libres <= 0) break;
      if (epingle(vue, c.x, c.y, RAYON_EPINGLE, sortie)) continue;
      appeler(c.x, c.y, c.typeAppel);
    }
  }
  return sortie.length;
}

/** La parade seule n'est pas un module à part : c'est l'étape 5 de politiqueNoir, que l'option parade porte (§ 4.7). */
export const paradeNoir = Object.freeze({ etape: 5, option: 'parade' });
