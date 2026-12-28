// Les six objectifs de l'acte II (cahier du jalon 3, partie 4 § 2.4 ; lot L1, J3-62) : 7 stock, 8 rive, 9 sain, 10 poles,
// 11 sortie, 12 revenu. Appelés par lieux/objectifs.js (déclaration, préparation, évaluation au tic ≡ 0, avancement).
//
// Corps compté : pour les six types, « le joueur » se lit sur les cellules de l'organisme reliées (8 voisines, pas
// ouverts) à un cœur non provisoire ; un corps délié et un corps à cœur provisoire ne comptent jamais (§ 2.4, Choix).
// Cœur de départ : coeurDeDepart(org) (coeur.js ; org.etatJ2.coeurDepart, son rang dans coeurs[], −1 mort).
//
// L'évaluation rend 0 (en cours), 1 (victoire), ou le code de la cause de perte (CAUSES_PERTE : 4 objectif manqué, 5
// stock insuffisant, 6 colonie sous le seuil, 7 fièvre au cœur, 8 cœur de départ mort, 9 revenu effondré). L'état propre
// de chaque type est dans L.etatObjectif (instantané, empreinte) : tenus et debut (rive, poles), d0 (rive), l0 (sortie),
// iotaMax (sain), revenus[6] et cumul0 (revenu).
import { ouverte, arete } from '../monde.js';
import { estColonie, populationColonie, prevoirColonie } from '../retenue.js';
import { coeurDeDepart, distanceDansCorps, PRIX_PAS_COEUR } from '../coeur.js';
import { CAUSES_PERTE } from '../trame-format.js';
import { FACTEUR_C_CITERNE } from '../organes/organes.js';

/** Les types de l'acte II, et leurs champs copiés du lieu par declarerActeII. */
export const TYPES_ACTE_II = Object.freeze({
  stock: ['k', 'quantite', 'colonies', 'a', 'ouvre'], rive: ['cellules', 'duree'], sain: ['iota1000', 'k', 'quantite', 'a'],
  poles: ['n', 'rayon', 'dCalibre', 'duree'], sortie: ['avant'], revenu: ['rondeRef', 'ronde', 'part1000', 'plancher10'],
});
const RONDE = 1800, POULS_PAR_RONDE = 30, MAX_AV = 0.999;

export const estActeII = type => Object.prototype.hasOwnProperty.call(TYPES_ACTE_II, type);

/** L'objectif déclaré d'un type de l'acte II, copié des données (exclus, champs du type, zone). */
export function declarerActeII(o) {
  const r = { type: o.type, exclus: (o.exclus ?? []).slice() };
  for (const c of TYPES_ACTE_II[o.type]) if (o[c] !== undefined) r[c] = o[c];
  if (o.zone) r.zone = { ...o.zone };
  return r;
}

// le travail : marques du corps compté, file, distances, compte par gisement
function travail(monde) {
  const T = monde.travail;
  if (!T.acte2 || T.acte2.vu.length !== monde.N) T.acte2 = { vu: new Int32Array(monde.N), file: new Int32Array(monde.N), dist: new Int32Array(monde.N), gen: 0, compteG: new Int32Array(64) };
  const X = T.acte2;
  if (X.compteG.length < monde.etat.gisements.length) X.compteG = new Int32Array(monde.etat.gisements.length + 8);
  return X;
}
function generation(X) { X.gen = X.gen >= 0x3fffffff ? 1 : X.gen + 1; if (X.gen === 1) X.vu.fill(0); return X.gen; }

/**
 * Marque le corps compté de org (X.vu === gen) et compte ses cellules par gisement (X.compteG) ; avec `dCalibre` > 0,
 * seules les arêtes à D ≥ dCalibre sont suivies, et X.dist garde le nombre de pas depuis le cœur le plus proche. Rend le
 * nombre de cellules marquées.
 */
function marquerCorps(monde, org, dCalibre = 0) {
  const X = travail(monde), gen = generation(X), vu = X.vu, file = X.file, dist = X.dist, cG = X.compteG;
  const { proprio, voisin, gisement } = monde, id = org.id, D = monde.D;
  cG.fill(0);
  let debut = 0, fin = 0;
  const cs = org.etat.coeurs;
  for (let h = 0; h < cs.length; h++) {
    const c = cs[h].cellule;
    if (cs[h].provisoire !== 0 || c < 0 || proprio[c] !== id || vu[c] === gen) continue;
    vu[c] = gen; dist[c] = 0; file[fin++] = c;
  }
  while (debut < fin) {
    const i = file[debut++];
    cG[gisement[i]]++;
    for (let d = 0; d < 8; d++) {
      const j = i + voisin[d];
      if (vu[j] === gen || proprio[j] !== id || !ouverte(monde, i, d)) continue;
      if (dCalibre > 0 && !(D[arete(monde, i, d)] >= dCalibre)) continue;
      vu[j] = gen; dist[j] = dist[i] + 1; file[fin++] = j;
    }
  }
  X.n = fin;
  return fin;
}

// le stock en k du corps marqué : réserves + stocks mobiles + chantiers de ses cellules, plus les trésors de ses cœurs ;
// rangé dans sortie[o] (un décimal rendu par une fonction est mis en boîte : le champ 49 le lit dans le tic, § 2.17 de S1)
function stockMarqueDans(monde, org, k, sortie, o) {
  const X = travail(monde), vu = X.vu, gen = X.gen, file = X.file, P = org.P, cap = P.capacite[k], capV = P.capaciteVeine[k];
  const pv = monde.provision[k], phi = monde.phi[k], ch = monde.chantier[k], m = monde.m, vol = monde.vol;
  let s = 0;
  for (let a = 0; a < X.n; a++) { const i = file[a]; s += pv[i] + (cap * m[i] + capV * vol[i]) * monde.facteurC[i] * phi[i] + ch[i]; }
  const cs = org.etat.coeurs;
  for (let h = 0; h < cs.length; h++) { const c = cs[h].cellule; if (c >= 0 && vu[c] === gen) s += cs[h].tresor[k]; }
  sortie[o] = s;
}
const STOCK = new Float64Array(1);
function stockMarque(monde, org, k) { stockMarqueDans(monde, org, k, STOCK, 0); return STOCK[0]; }

/**
 * (Lot L3, tâche 1 ; J3-64 : « stock de P, part du P en Citerne ») Le stock en k du corps compté de org, celui que lit
 * l'objectif `stock` (marquerCorps puis stockMarque : réserves, stocks mobiles et chantiers des cellules du corps relié à
 * un cœur non provisoire, plus les trésors de ses cœurs) ; avec `enCiterne`, la part de ce stock dans les cellules de
 * Citerne (facteurC 4, FACTEUR_C_CITERNE ; les trésors n'y sont jamais). Fonction de lecture pour les outils de relevé
 * (tools/verif-carmin.mjs) et pour les essais du champ 49 : aucune règle ne la lit ; elle n'écrit que le travail de l'évaluation (monde.travail.acte2),
 * que chaque évaluation refait.
 */
export function stockCompte(monde, org, k, enCiterne = false) {
  marquerCorps(monde, org);
  if (enCiterne) stockCiterneDans(monde, org, k, STOCK, 0); else stockMarqueDans(monde, org, k, STOCK, 0);
  return STOCK[0];
}

/** (Décision 258 c) Les cases du corps compté de org sur chaque gisement (numéro du monde), pour le champ 62 : ce que le stock de l'objectif voit de chaque colonie. Le tableau est celui du travail, refait à chaque appel. */
export function casesComptees(monde, org) { marquerCorps(monde, org); return monde.travail.acte2.compteG; }

/**
 * (Sprint S1, § 2.17) Les deux stocks de stockCompte d'un seul parcours, dans sortie[0] (tout le corps compté) et sortie[1]
 * (la part en Citerne) : le champ 49 de la trame (budget.js), la même grandeur que l'objectif.
 */
export function stocksComptes(monde, org, k, sortie) {
  marquerCorps(monde, org);
  stockMarqueDans(monde, org, k, sortie, 0); stockCiterneDans(monde, org, k, sortie, 1);
}

function stockCiterneDans(monde, org, k, sortie, o) {
  const X = travail(monde), file = X.file, P = org.P, cap = P.capacite[k], capV = P.capaciteVeine[k];
  const pv = monde.provision[k], phi = monde.phi[k], ch = monde.chantier[k], m = monde.m, vol = monde.vol, fC = monde.facteurC;
  let s = 0;
  for (let a = 0; a < X.n; a++) { const i = file[a]; if (fC[i] === FACTEUR_C_CITERNE) s += pv[i] + (cap * m[i] + capV * vol[i]) * fC[i] * phi[i] + ch[i]; }
  sortie[o] = s;
}

// le plus petit N des colonies du lieu (Infinity sans colonie)
function minColonies(monde) {
  let n = Infinity;
  for (let g = 1; g < monde.etat.gisements.length; g++) if (estColonie(monde, g)) { const N = populationColonie(monde, g); if (N < n) n = N; }
  return n;
}

// cellules du corps marqué dans le rectangle z, et la plus petite distance du chanfrein 5-7 du corps au rectangle
function dansZone(monde, z) {
  const X = travail(monde), file = X.file, L = monde.L;
  let n = 0, d = Infinity;
  for (let a = 0; a < X.n; a++) {
    const i = file[a], x = i % L, y = (i / L) | 0;
    const dx = x < z.x0 ? z.x0 - x : x > z.x1 ? x - z.x1 : 0, dy = y < z.y0 ? z.y0 - y : y > z.y1 ? y - z.y1 : 0;
    if (dx === 0 && dy === 0) n++;
    const c = 7 * Math.min(dx, dy) + 5 * (Math.max(dx, dy) - Math.min(dx, dy));
    if (c < d) d = c;
  }
  X.dZone = d;
  return n;
}

// pôles tenus : gisements hors de exclus, tenus (8 cellules du corps compté, gisement non vide), atteints par un chemin
// d'au plus `rayon` pas dont chaque arête a D ≥ dCalibre (corps marqué avec dCalibre : X.dist)
function polesTenus(monde, org, ob) {
  marquerCorps(monde, org);
  const X = travail(monde), G = monde.etat.gisements, nG = G.length, cG = X.compteG;
  if (!X.okG || X.okG.length < nG) { X.okG = new Uint8Array(nG + 8); X.atteintG = new Uint8Array(nG + 8); }
  const ok = X.okG;
  for (let g = 1; g < nG; g++) ok[g] = cG[g] >= 8 && !G[g].epuise && G[g].reste > 0 && !ob.exclus.includes(g - 1) ? 1 : 0;
  marquerCorps(monde, org, ob.dCalibre);
  const file = X.file, dist = X.dist, gis = monde.gisement, atteint = X.atteintG;
  atteint.fill(0);
  for (let a = 0; a < X.n; a++) { const i = file[a], g = gis[i]; if (g > 0 && ok[g] === 1 && dist[i] <= ob.rayon) atteint[g] = 1; }
  let n = 0;
  for (let g = 1; g < nG; g++) n += atteint[g];
  return n;
}

// la cellule i est-elle hors du disque z (dx² + dy² > rayon², § 2.4) ?
function horsDisque(i, L, z) { const dx = i % L - z.cx, dy = ((i / L) | 0) - z.cy; return dx * dx + dy * dy > z.rayon * z.rayon; }

// la longueur du plus court chemin à pied de la cellule c au premier pas hors du disque, « entre les murs » (§ 2.4) : 8
// voisines, un pas fermé par un mur seulement (une diagonale l'est si l'une de ses deux cellules de coin est un mur, comme
// dans ouverte), aucun organisme ne barre le chemin ; 0 si c est déjà hors du disque, −1 si aucun chemin n'existe
// (contre-épreuve de L1, D1 : le parcours passait par ouverte(), qu'une branche du joueur coupée en travers d'un couloir
// fermait, et « aucun chemin » se lisait comme une victoire)
function longueurSortie(monde, c, z) {
  if (c < 0) return -1;
  const L = monde.L;
  if (horsDisque(c, L, z)) return 0;
  const X = travail(monde), gen = generation(X), vu = X.vu, file = X.file, dist = X.dist;
  const { mur, voisin, pasX, pasY } = monde;
  let debut = 0, fin = 0;
  vu[c] = gen; dist[c] = 0; file[fin++] = c;
  while (debut < fin) {
    const i = file[debut++];
    for (let d = 0; d < 8; d++) {
      const j = i + voisin[d];
      if (vu[j] === gen || (mur[j] | mur[i + pasX[d]] | mur[i + pasY[d]]) !== 0) continue;
      if (horsDisque(j, L, z)) return dist[i] + 1;
      vu[j] = gen; dist[j] = dist[i] + 1; file[fin++] = j;
    }
  }
  return -1;
}

const extraitTotal = org => { const c = org.etat.cumul.extraitGisement; let s = 0; for (let k = 0; k < c.length; k++) s += c[k]; return s; };
const millieme = x => Math.round(1000 * x);

/** À l'entrée du lieu : l'état neuf du type (preparerObjectif). */
export function preparerActeII(monde, L) {
  const o = L.objectif, E = L.etatObjectif, org = monde.organismes[1];
  if (o.type === 'rive' || o.type === 'poles') { E.tenus = 0; E.debut = -1; }
  if (o.type === 'rive') { E.d0 = 0; if (org !== undefined) { marquerCorps(monde, org); dansZone(monde, o.zone); E.d0 = travail(monde).dZone; } }
  if (o.type === 'sain') E.iotaMax = 0;
  if (o.type === 'sortie') { const H = org !== undefined ? coeurDeDepart(org) : null; E.l0 = H === null ? 0 : Math.max(0, longueurSortie(monde, H.cellule, o.zone)); }
  if (o.type === 'revenu') { E.revenus = [0.5, 0, 0, 0, 0, 0]; E.revenus[0] = 0; E.cumul0 = org !== undefined ? extraitTotal(org) : 0; }
}

// le compteur de suite (rive, poles) : tenus = tic − premier tic tenu de la suite ; 0 dès qu'une évaluation manque
function suite(E, tient, tic) {
  if (tient) { if (E.debut < 0) E.debut = tic; E.tenus = tic - E.debut; }
  else { E.debut = -1; E.tenus = 0; }
}

/**
 * L'évaluation (tic ≡ 0) d'un objectif de l'acte II : range le progrès (millièmes, 999 au plus avant l'issue) dans
 * L.etatObjectif.progres et rend 0, 1, ou le code de la cause de perte (voir l'en-tête).
 */
export function evaluerActeII(monde, L, org) {
  const o = L.objectif, E = L.etatObjectif, tic = monde.tic;
  let issue = 0, av = 0;
  switch (o.type) {
    case 'stock': {
      marquerCorps(monde, org);
      const S = stockMarque(monde, org, o.k), N = minColonies(monde);
      av = 0.5 * Math.min(1, S / o.quantite) + 0.5 * (N === Infinity || o.colonies <= 0 ? 1 : Math.min(1, N / o.colonies));
      const cause = S < o.quantite ? CAUSES_PERTE.stockInsuffisant : N !== Infinity && !(N > o.colonies) ? CAUSES_PERTE.colonieSousSeuil : 1;
      // (décision 267 b) `ouvre` : de ce tic à `a`, gagné dès que les deux sont vrais ensemble ; sans lui, jugé à `a` seulement, comme avant
      if (tic >= o.a || (o.ouvre !== undefined && tic >= o.ouvre && cause === 1)) issue = cause;
      break;
    }
    case 'rive': {
      marquerCorps(monde, org);
      const n = dansZone(monde, o.zone);
      suite(E, n >= o.cellules, tic);
      const d = travail(monde).dZone;
      av = n === 0 ? (E.d0 > 0 ? 0.5 * Math.max(0, 1 - d / E.d0) : 0) : 0.5 + 0.5 * Math.min(1, E.tenus / o.duree) * Math.min(1, n / o.cellules);
      if (E.tenus >= o.duree) issue = 1;
      break;
    }
    case 'sain': {
      const H = coeurDeDepart(org);
      if (H === null) { issue = CAUSES_PERTE.coeurDepartMort; break; }
      const iota = monde.iota !== undefined ? monde.iota[H.cellule] : 0;
      if (iota > E.iotaMax) E.iotaMax = iota;
      if (iota >= o.iota1000 / 1000) { issue = CAUSES_PERTE.fievreAuCoeur; break; }
      marquerCorps(monde, org);
      const S = stockMarque(monde, org, o.k);
      av = Math.min(1, tic / o.a) * Math.min(1, S / o.quantite);
      if (tic >= o.a) issue = S >= o.quantite ? 1 : CAUSES_PERTE.stockInsuffisant;
      break;
    }
    case 'poles': {
      const n = polesTenus(monde, org, o);
      suite(E, n >= o.n, tic);
      av = 0.5 * Math.min(1, n / o.n) + 0.5 * Math.min(1, E.tenus / o.duree);
      if (E.tenus >= o.duree) issue = 1;
      break;
    }
    case 'sortie': {
      const H = coeurDeDepart(org);
      if (H === null) { issue = CAUSES_PERTE.coeurDepartMort; break; }
      // la victoire se décide par la position de la cellule du cœur de départ, jamais par la longueur du chemin : un
      // chemin introuvable (l < 0) n'avance rien et ne gagne pas
      if (horsDisque(H.cellule, monde.L, o.zone)) { issue = 1; break; }
      const l = longueurSortie(monde, H.cellule, o.zone);
      av = E.l0 > 0 && l >= 0 ? Math.max(0, 1 - l / E.l0) : 0;
      if (o.avant !== undefined && tic >= o.avant) issue = CAUSES_PERTE.objectifManque;
      break;
    }
    case 'revenu': {
      const tot = extraitTotal(org), r = Math.floor(tic / RONDE), R = (tot - E.cumul0) / POULS_PAR_RONDE;
      if (tic > 0 && tic % RONDE === 0) {
        // la fin de la ronde r : R(r), puis l'issue au premier tic de la ronde `ronde` + 1 (en millièmes entiers)
        if (r >= 1 && r <= 6) E.revenus[r - 1] = R;
        E.cumul0 = tot;
        if (r === o.ronde) {
          const ref = Math.max(millieme(E.revenus[o.rondeRef - 1]), 100 * o.plancher10);
          issue = millieme(R) * 1000 >= o.part1000 * ref ? 1 : CAUSES_PERTE.revenuEffondre;
        }
      }
      av = avancementRevenu(monde, L, org);
      break;
    }
  }
  const progres = issue === 1 ? 1000 : Math.min(999, Math.max(0, Math.floor(1000 * av)));
  if (E.progres !== progres || E.depuis < 0) E.depuis = tic;
  E.progres = progres; E.compte++;
  return issue;
}

function avancementRevenu(monde, L, org) {
  const o = L.objectif, E = L.etatObjectif, ref = Math.max(E.revenus[o.rondeRef - 1], o.plancher10 / 10);
  const enCours = Math.floor(monde.tic / RONDE) + 1, R = (extraitTotal(org) - E.cumul0) / POULS_PAR_RONDE;
  if (!(ref > 0)) return 0;
  if (enCours < o.ronde) return 0.5 * Math.min(1, R / ref);
  return Math.min(1, R / ((o.part1000 / 1000) * ref));
}

/**
 * Les 8 colonnes du champ 44 de la trame (objectifActe ; trame-format.js, OA_*), écrites dans `sortie` à partir de
 * `o` (tableau d'Int32) : type (7 à 12), millièmes, tenus (rive, poles), seuil, R de la ronde de référence et R de la
 * ronde en cours (revenu ; S × 1 000 par pouls), ι max au cœur × 1 000 (sain), tic de fin. Seuil et fin par type : Choix
 * du lot I2 (docs/v2/trame.md, champ 44). Un objectif qui n'est pas de l'acte II (ou aucun) : 0 partout. Sans allocation.
 */
export function colonnesObjectifActe(monde, L, code, sortie, o0) {
  for (let c = 0; c < 8; c++) sortie[o0 + c] = 0;
  if (L === null || L === undefined || L.objectif === null || L.objectif === undefined || !(code >= 7 && code <= 12)) return;
  const o = L.objectif, E = L.etatObjectif, org = monde.organismes[1];
  sortie[o0] = code; sortie[o0 + 1] = E.progres; sortie[o0 + 7] = L.fin;
  switch (o.type) {
    case 'rive': case 'poles': sortie[o0 + 2] = E.tenus; sortie[o0 + 3] = o.duree; break;
    case 'stock': sortie[o0 + 3] = o.quantite; sortie[o0 + 7] = o.a; break;
    case 'sain': sortie[o0 + 3] = o.quantite; sortie[o0 + 6] = millieme(E.iotaMax); sortie[o0 + 7] = o.a; break;
    case 'sortie': sortie[o0 + 3] = E.l0; if (o.avant !== undefined) sortie[o0 + 7] = o.avant; break;
    case 'revenu': {
      const tot = org !== undefined ? extraitTotal(org) : E.cumul0;
      sortie[o0 + 3] = o.part1000; sortie[o0 + 4] = millieme(E.revenus[o.rondeRef - 1]);
      sortie[o0 + 5] = millieme((tot - E.cumul0) / POULS_PAR_RONDE); sortie[o0 + 7] = RONDE * o.ronde;
      break;
    }
  }
}

/** L'avancement de goal() (dans [0 ; 0,999] avant l'issue) : le progrès de la dernière évaluation, en millièmes. */
export function avancementActeII(monde, L, ob) {
  if (L === null || ob !== L.objectif) return 0;
  return Math.min(MAX_AV, L.etatObjectif.progres / 1000);
}

// ------------------------------------------------------------------------------------------------ estimations (lot A1)
//
// L'avancement estimé à H pouls d'une commande de l'acte II, pour l'expert (cahier du J3, partie 4 § 2.6 : V = 1 000·ΔA +
// ΔR − ΔE − prix ; lot A1, rang 7 bis : candidats `deplacerCoeur` et `retenue`). Ce sont des Choix du lot A1, au directeur
// (docs/v2/j3/lot-a1.md) ; aucune règle du jeu ne les lit. L'estimation part de l'avancement présent (le progrès de la
// dernière évaluation) et lui ajoute l'écart que la commande fait, entre l'état prévu avec elle et l'état prévu sans elle,
// mesuré par la formule d'avancement du type : une commande sans estimation (et toute commande d'un type qui n'en a pas)
// rend l'avancement présent, comme au lot L1.
//   - sortie, deplacerCoeur du cœur de départ vers la cellule t de son corps : le cœur fait au plus PAS_PAR_POULS pas par
//     pouls (un par seconde), et au plus ⌊trésor S/2⌋ (PRIX_PAS_COEUR) sur l'horizon, sans compter ce qu'il prélèvera en
//     marchant ; k = min(d, 6·H, ⌊trésor/2⌋), d les pas dans le corps jusqu'à t. L prévu : L(t) si k ≥ d, sinon
//     max(L(t) ; L(cœur) − k) (un pas raccourcit L d'au plus 1). ΔA = av(L prévu) − av(L(cœur)), av(l) = 1 − l/L0, et
//     av(0) = 1 (la sortie). Sans chemin vers le dehors (L = −1), rien ;
//   - stock et sain, retenue d'une colonie du nutriment de l'objectif : sur H pouls, le stock reçoit H × parPouls du cran
//     (la demande du dernier pouls bornée par son plafond ; ce qui périt n'est pas compté), et la colonie vaut la
//     population prévue au cran (prevoirColonie) ; stock : 0,5·min(1 ; S/quantite) + 0,5·min(1 ; Nmin/colonies), Nmin le
//     plus petit N des colonies, la colonie réglée prise à sa population prévue, les autres à leur population présente ;
//     sain : min(1 ; (tic + 60·H)/a)·min(1 ; S/quantite). ΔA = f(cran neuf) − f(cran tenu).

/** Pas d'un cœur par pouls sous deplacerCoeur (un pas par seconde, au tic ≡ 9 mod 10 ; coeur.js, avancerDeplacements). */
export const PAS_PAR_POULS = 6;

/**
 * Les pas que deplacerCoeur fera sur l'horizon de H pouls, vers une cible à `d` pas dans le corps, avec `tresor` S au
 * trésor du cœur : min(d ; PAS_PAR_POULS·H ; ⌊tresor / PRIX_PAS_COEUR⌋) ; 0 si d < 0.
 */
export function pasDeplacement(d, H, tresor) {
  if (!(d > 0)) return 0;
  return Math.max(0, Math.min(d, PAS_PAR_POULS * H, Math.floor(tresor / PRIX_PAS_COEUR)));
}

/**
 * Les longueurs du plus court chemin à pied (8 voisines, diagonale fermée par un mur de coin, aucun organisme ne barre)
 * de chaque cellule au premier pas hors du disque `zone` (celles de longueurSortie, d'un seul parcours depuis le
 * dehors) : rend un Int32Array neuf de monde.N, −1 pour un mur ou une cellule sans chemin, 0 hors du disque.
 */
export function longueursSortie(monde, zone) {
  const N = monde.N, L = monde.L, { mur, voisin, pasX, pasY } = monde, dist = new Int32Array(N).fill(-1), file = new Int32Array(N);
  let debut = 0, fin = 0;
  for (let i = 0; i < N; i++) if (mur[i] === 0 && horsDisque(i, L, zone)) { dist[i] = 0; file[fin++] = i; }
  while (debut < fin) {
    const i = file[debut++];
    for (let d = 0; d < 8; d++) {
      const j = i + voisin[d];
      // (l'ordre des murs diffère de longueurSortie, dont le motif reste unique pour tools/sondes/mutations-l1.mjs)
      if (j < 0 || j >= N || dist[j] >= 0 || (mur[i + pasX[d]] | mur[i + pasY[d]] | mur[j]) !== 0) continue;
      dist[j] = dist[i] + 1; file[fin++] = j;
    }
  }
  return dist;
}

/**
 * L'avancement estimé à H pouls de la commande `commande` de l'organisme o pour un objectif de l'acte II (voir plus
 * haut) ; l'avancement présent pour toute autre commande.
 */
export function estimerActeII(monde, L, ob, o, commande, H) {
  const present = avancementActeII(monde, L, ob);
  if (L === null || ob !== L.objectif || !commande || L.issue.etat !== 'enCours') return present;
  const org = monde.organismes[o];
  if (!org || org.n === 0) return present;
  if (commande.type === 'deplacerCoeur' && ob.type === 'sortie') return present + gainSortie(monde, L, ob, org, commande, H);
  if (commande.type === 'retenue' && (ob.type === 'stock' || ob.type === 'sain')) return present + gainRetenue(monde, ob, org, commande, H);
  // (lot A2 du J3) un échange (Troc, Tribut, accepter) ou la Fusion change le stock du nutriment de l'objectif
  if ((commande.type === 'traiter' || commande.type === 'accepter') && (ob.type === 'sain' || ob.type === 'stock')) return present + gainEchange(monde, ob, org, commande, H);
  return present;
}

// (lot A2 du J3 ; Choix, docs/v2/j3/lot-a2.md) δ, ce que la commande c fait gagner (+) ou perdre (−) au joueur en k, d'un
// coup : le Troc donne x de k1 et rend y de k2 ; le Tribut donne x de k1 ; accepter (la proposition ouverte de la
// rivale) rend x de k1 et donne y de k2 ; la Fusion rend les trésors de tous les cœurs de la rivale ; le reste, 0
function deltaEchange(monde, k, c) {
  if (c.type === 'accepter') {
    const R = Number.isInteger(c.rivale) ? monde.organismes[c.rivale] : undefined, P = R && R.etatJ2 ? R.etatJ2.trocPropose : undefined;
    if (P === undefined || !(P.fin >= 0 && monde.tic < P.fin)) return 0;
    return (P.k1 === k ? P.x : 0) - (P.k2 === k ? P.y : 0);
  }
  if (c.acte === 'troc') return (c.k2 === k ? c.y : 0) - (c.k1 === k ? c.x : 0);
  if (c.acte === 'tribut') return c.k1 === k ? -c.x : 0;
  if (c.acte === 'fusionner') {
    const R = Number.isInteger(c.cible) ? monde.organismes[c.cible] : undefined;
    let t = 0;
    if (R && R.etat) for (const Hc of R.etat.coeurs) t += Hc.tresor[k];
    return t;
  }
  return 0;
}

// ΔA d'un échange : f(S + δ) − f(S) sur le stock S du nutriment de l'objectif (stockMarque) ; f n'en garde que le terme
// du stock : 0,5·min(1 ; S/q) sous stock (les colonies ne changent pas), min(1 ; (tic + 60·H)/a)·min(1 ; S/q) sous sain
function gainEchange(monde, ob, org, c, H) {
  const d = deltaEchange(monde, ob.k, c);
  if (d === 0) return 0;
  marquerCorps(monde, org);
  const S0 = stockMarque(monde, org, ob.k), q = ob.quantite;
  const poids = ob.type === 'sain' ? Math.min(1, (monde.tic + 60 * H) / ob.a) : 0.5;
  return poids * (Math.min(1, (S0 + d) / q) - Math.min(1, S0 / q));
}

function gainSortie(monde, L, ob, org, c, H) {
  const cs = org.etat.coeurs, Hc = coeurDeDepart(org), l0 = L.etatObjectif.l0;
  if (Hc === null || !(Number.isInteger(c.coeur) && cs[c.coeur] === Hc) || !(l0 > 0)) return 0;
  if (!(Number.isInteger(c.x) && Number.isInteger(c.y))) return 0;
  const t = c.y * monde.L + c.x, lc = longueurSortie(monde, Hc.cellule, ob.zone), lt = longueurSortie(monde, t, ob.zone);
  if (lc < 0 || lt < 0) return 0;
  const d = distanceDansCorps(monde, org, Hc.cellule, t), k = pasDeplacement(d, H, Hc.tresor[0]);
  if (k === 0) return 0;
  const lp = k >= d ? lt : Math.max(lt, lc - k);
  const av = l => (l === 0 ? 1 : Math.max(0, 1 - l / l0));
  return av(lp) - av(lc);
}

function gainRetenue(monde, ob, org, c, H) {
  const n = c.gisement, g = n + 1, G = monde.etat.gisements;
  if (!(Number.isInteger(n) && n >= 0 && n < org.retenue.length) || !estColonie(monde, g) || G[g].k !== ob.k) return 0;
  const tenu = org.retenue[n];
  if (c.cran === tenu) return 0;
  const neuf = prevoirColonie(monde, org, n, c.cran, H), avant = prevoirColonie(monde, org, n, tenu, H);
  if (neuf === null || avant === null) return 0;
  marquerCorps(monde, org);
  const S = stockMarque(monde, org, ob.k);
  if (ob.type === 'sain') {
    const f = s => Math.min(1, (monde.tic + 60 * H) / ob.a) * Math.min(1, s / ob.quantite);
    return f(S + H * neuf.parPouls) - f(S + H * avant.parPouls);
  }
  // stock : le plus petit N des autres colonies, à leur population présente
  let autres = Infinity;
  for (let q = 1; q < G.length; q++) if (q !== g && estColonie(monde, q)) { const N = populationColonie(monde, q); if (N < autres) autres = N; }
  const f = (s, Nc) => {
    const Nm = Math.min(autres, Nc);
    return 0.5 * Math.min(1, s / ob.quantite) + 0.5 * (ob.colonies <= 0 ? 1 : Math.min(1, Nm / ob.colonies));
  };
  return f(S + H * neuf.parPouls, neuf.N) - f(S + H * avant.parPouls, avant.N);
}
