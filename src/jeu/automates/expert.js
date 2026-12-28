// PLASMODE v2 — l'expert (cahier du jalon 2, § 2.2 ; lot L, tâche 4 du § 7.7) : il joue l'organisme o. À chaque fin de
// pouls (après le tic ≡ 59 mod 60 : monde.tic ≡ 0), il lit l'état et soumet, par soumettreAutomate pour le tic suivant, la
// commande ouverte de plus grande valeur V sur l'horizon H (10 pouls ; 1 pour le novice). Il ne joue aucun fantôme, ne
// lit aucun état futur, et ne lit une cellule que si elle est révélée à o (ses propres cellules le sont ; les murs sont la
// carte ; le sol d'un gisement révélé est connu) : tests/expert.test.mjs l'éprouve sur un monde enveloppé d'un relevé.
//
// Candidats (§ 2.2), pour les seules notions ouvertes, rangés par code de commande (§ 3.4) puis par indice de cible, au
// plus 64, la liste tronquée au-delà ; « ne rien faire » (code 0, valeur 0) en tête :
//   1 appeler — chaque gisement révélé non vide, ni tenu (une cellule de o dessus, Choix) ni déjà épinglé, en son centre
//     (typeAppel « gisement ») ; le centre de chaque tache visible (gisement non révélé, non épuisé, avec tache ;
//     « etendue ») ; indice de cible : la cellule ;
//   2 remplacer — sans jeton libre, les mêmes cibles, en remplacement de l'épingle d'Appel la plus ancienne (plus petit
//     numéro) ;
//   3 rappeler — chaque épingle (Appel ou Morsure) ; indice : son numéro ;
//   4 couper (étranger) — un segment à travers chaque Pont visible d'une autre souche (sa puce révélée à o), de puce − 2·n à
//     puce + 2·n arrondi aux cellules, n la normale unitaire au squelette à la puce (calculée comme structures/autres.js),
//     si un bout est acceptable (§ 3.10.3 : à ≤ 2 cellules d'une cellule de o, ou dans son territoire) ; indice : la puce ;
//   5 regler — chaque autre valeur des réglages ouverts hors verrou (cran, curiosite, garde) ; indice : 100 × rang du
//     réglage + rang de la valeur ; option cranBloque : aucun réglage du cran, sauf le retour à sa valeur ; option
//     gardeImposee (lot A1 du J3, pour J3-17) : de même pour la Garde (les trois crans 0,45, 0,6, 0,8) ;
//   6 deplacerCoeur (lot A1 du J3 ; cahier du J3, partie 4 § 2.6) — le cœur de départ, s'il n'a aucun déplacement en
//     cours, vers deux cibles de son corps (celles que distanceDansCorps atteint) : la cellule la plus proche du
//     barycentre de l'absorption (le barycentre lissé du corps, baryX/baryPoids, celui de la migration de faim ; Choix,
//     au directeur : le cahier dit « de l'extraction du dernier pouls », que l'état ne garde pas), et, sous l'objectif
//     sortie, la cellule de plus petit L (longueursSortie ; départage par indice) si L y est plus petit qu'au cœur ;
//     indice : la cellule ;
//   8 rendre — chaque structure visible de o dont l'empreinte ne porte aucune cellule de cœur, les 8 de plus petit revenu
//     estimé (Σ q_ref·richesse des gisements non vides que touche sa branche aval, celle que rendre marquerait : décision
//     91 b ; avant, l'empreinte seule ; départage par numéro) ; indice : numéro ;
//   9 pousser — chaque épingle de gisement, s'il a un jeton libre, un trésor S ≥ 1 (le seuil de la
//     règle : tresorMinJoueur du lieu pour le joueur, S1 § 2.15) et aucune Poussée en cours ;
//   10 mordre — s'il a un jeton libre, les cellules révélées d'une autre souche au contact (pas ouvert) d'une des siennes,
//     les 8 plus proches (euclidiennes) de la cellule de cœur révélée de leur souche (sans cœur révélé : par indice) ;
//   11 traiter — Dévorer et Épargner (actes ouverts du lieu ; option sort : un seul) quand un cœur est à merci de o ;
//     Épargner ne l'est plus pour une souche déjà épargnée ; indice : la souche ; acte : Dévorer (0) avant Épargner (1) ;
//     lot A2 du J3 (à l'acte II, pour le joueur seul, chaque rivale vivante au contact, chacun seulement si la règle
//     l'accepterait sur l'état présent) : Troc (notion troc, Humeur ≥ 0 ; un par (k1, k2), le x de plus grand ΔR, le plus
//     petit à égalité ; acte 2 + 3·k1 + k2), Tribut (notion tribut ; un par k1, de même ; acte 11 + k1), Pacte (notion
//     pacte, Humeur ≥ 5, pas déjà sous Pacte ; acte 14), Fusionner (notion fusionner, conditionsFusion ; acte 15) ; la
//     tranche du code 11 rangée par (souche ou rivale, acte) ;
//   14 retenue (lot A1 du J3) — pour chaque colonie révélée à o (numéro du lieu < 32), chaque autre cran (0 Cueillir, 1
//     Récolter, 2 Piller) ; indice : 3 × numéro + cran ; option retenueImposee (pour J3-07) : seulement le retour de
//     chaque colonie au cran imposé, forcé ;
//   15 accepter (lot A2 du J3) — la proposition ouverte de chaque rivale (notion troc, joueur seul, acte II), si la règle
//     l'accepterait (y recalculé sur le joueur) ; indice : la rivale.
//
// Valeur (§ 2.2) : V(c) = 1 000 × ΔA + ΔR − ΔE − prix, en S, sur l'horizon H.
//   ΔA = estimerAvancement(lieu, monde, c, H) − estimerAvancement(lieu, monde, rien, H) (lieux/objectifs.js ; option
//   objectif : l'objectif à la place de celui du lieu, { type : 'duel' } pour duelMiroir) ;
//   ΔR, ΔE et prix viennent des estimateurs du § 3.10.8 (rivales/estimateurs.js, sur 10 pouls), lus pour o ; à l'horizon
//   H, ils sont pris à H/10 de leur valeur (Choix). Lecture des estimateurs (Choix, au directeur) :
//   - Appel de gisement : ΔR = g_V ; Appel d'une tache : ΔR = g_F (Appel de flair) ; ΔE = 3·e·d_o (le couloir) ;
//     prix = 5·min(10 ; t) (le jeton) ; d_o infinie : la commande n'est pas jouable (V = −∞) ;
//   - remplacer : l'Appel, plus 5 S (le jeton verrouillé un pouls) ;
//   - rappeler : l'opposé de la valeur sur 10 pouls de l'épingle à sa cible (un Appel, ou une Morsure), moins 5 S (le
//     verrou d'un pouls) ; une cible hors d'atteinte vaut 0 de gain et 50 S de prix (le jeton immobilisé 10 pouls) ;
//   - couper : ΔR = g_R + g_E (les cellules de l'autre déliées), prix = 15 + 3 × 3 (3 points d'Humeur, comme
//     estimerAvancement) ;
//   - mordre : ΔR = g_V + g_R, prix = 50 + 3 × 2 × 10 (2 points d'Humeur par pouls) ;
//   - pousser : ΔR = g_V + g_E, prix = 5 ;
//   - rendre (décision 91 b) : sur la branche aval, ΔR = g_P (l'économie : e × ses cellules moins 10 × son revenu, au moins
//     0), moins le gain sur 10 pouls des Appels dont le front (la cellule de o la plus proche de l'épingle) est dans la
//     branche ; ΔE = moins l'entretien de ces Appels ; prix = la matière brûlée, 0,2 × matière de la branche (avant : la
//     branche était l'empreinte, et le prix ajoutait e × ses cellules, que g_P compte déjà : V était toujours négative) ;
//   - regler cran : ΔR = g_P, ΔE = le prix de l'estimateur (veines plus longues) ; curiosite et garde : 0 ;
//   - traiter : 0 (sa valeur est dans ΔA) ;
//   - deplacerCoeur (lot A1) : ΔR = ΔE = 0 ; prix = PRIX_PAS_COEUR × les pas faits sur l'horizon (pasDeplacement : au plus
//     6 par pouls et ⌊trésor/2⌋), un prix d'une fois ; ΔA : objectifs-acte2.js, estimerActeII (sortie) ;
//   - retenue (lot A1) : ΔR = ΔE = prix = 0 ; ΔA : estimerActeII (stock et sain) ;
//   - lot A2 (Choix, docs/v2/j3/lot-a2.md § 4) : une unité de k vaut v_J(k) S (la valeur du joueur, troc.js, lue sur le
//     cœur qui traite), un point d'Humeur gagné chez la rivale C.prixHumeur S ; Troc : ΔR = v_J(k2)·y − v_J(k1)·x + 3·h ;
//     accepter : v_J(k1)·x − v_J(k2)·y + 3·h ; Tribut : 3·h − v_J(k1)·x ; Fusionner : Σ v_J(k) × trésors de la rivale,
//     plus la matière de ses cellules révélées au joueur ; ces quatre d'un coup (pas pris à H/10) ; Pacte : l'attrition
//     évitée sur 10 pouls, prise à H/10 ; prix = ΔE = 0 ; ΔA : estimerActeII (stock et sain : le stock change de δ).
// Départage : (V décroissant, code croissant, indice de cible croissant, acte : Dévorer avant Épargner ; § 0.6, décision
// 24 b). Rien (V = 0, code 0) l'emporte sur toute commande de valeur nulle.
//
// Options : horizon (10 ; 1 : le novice), cranBloque (1 : le joueur à charges fixes, cadran bloqué sur Calme), objectif
// (objet d'objectif, § 3.10.9), sort ('epargner' : le Symbiote ; 'devorer' : le Prédateur) ; lot A1 du J3 : gardeImposee
// (0,45, 0,6 ou 0,8 : la Garde imposée, J3-17) et retenueImposee (0, 1 ou 2 : le cran de la Retenue imposé à toutes les
// colonies, J3-07).
// Pioche : hors de ce module (la pioche ouverte suspend les décisions : etatPartie(partie).pioche).
//
// État : aucun dans le monde (la décision ne change ni l'empreinte ni l'instantané) ; l'automate garde sa dernière
// décision ({ tic, commande }) pour l'arène et les essais. L'expert joue hors du tic : ses listes sont des objets neufs à
// chaque décision (une par pouls).

import { soumettreAutomate, etatPartie } from '../partie.js';
import { estimerAvancement } from '../../logique/lieux/objectifs.js';
import { estimerCandidat, preparerEstimateurs, invaliderEstimateurs, nouveauCandidat, distanceRivale, G_V, G_E, G_P, G_R, G_F, GENRE_CRAN } from '../../logique/rivales/estimateurs.js';
import { DONNEES_RIVALES } from '../../logique/rivales/donnees.js';
import { GENRES_INTENTION } from '../../logique/trame-format.js';
import { notionOuverte, COMMANDES } from '../../logique/commandes.js';
import { REGLAGES } from '../../logique/parametres.js';
import { jetonDans, LIBRE, TYPE_GISEMENT, TYPE_ETENDUE, TYPE_MORSURE } from '../../logique/intention.js';
import { gisementRevele, tache } from '../../logique/sol.js';
import { aMerci, acteOuvert } from '../../logique/traiter.js';
import { lireStructures } from '../../logique/structures/index.js';
import { poussee, tresorMinPoussee } from '../../logique/poussee.js';
import { brancheRendre } from '../../logique/rendre.js';
import { coeurAttend, coeurDeDepart, PRIX_PAS_COEUR, plafondCoeur } from '../../logique/coeur.js';
import { ouverte } from '../../logique/monde.js';
import { estColonie, RETENUE_LIGNES } from '../../logique/retenue.js';
import { longueursSortie, pasDeplacement } from '../../logique/lieux/objectifs-acte2.js';
import { TAILLES_TROC, valeurNutriment, trocRendu, celluleContact, coeurJoueur, coeurPrincipal, estRivaleTroc, propositionOuverte, PACTE } from '../../logique/troc.js';
import { sousPacte } from '../../logique/rivales/lichen.js';
import { conditionsFusion } from '../../logique/fusion.js';

const D = DONNEES_RIVALES.estimateurs, GI = GENRES_INTENTION;
// (lot A2 du J3) les données du Troc : 20 S de valeur nette par point d'Humeur, au plus plafondHumeur points par ronde
const PAR_HUMEUR = 20, PLAFOND_RONDE = DONNEES_RIVALES.troc.plafondHumeur, PART_LIBRE = DONNEES_RIVALES.troc.partLibre;

/** Les constantes de l'expert (données ; § 2.2 : le lot L les règle avant les batteries, chaque changement publié). */
export const CONSTANTES_EXPERT = Object.freeze({
  horizon: 10,            // pouls (le novice : 1)
  candidatsMax: 64,
  rendreMax: 8, mordreMax: 8,
  poidsAvancement: 1000,  // S par unité d'avancement
  prixJeton: D.prixJeton, // S par jeton et par pouls d'immobilisation
  prixHumeur: D.prixHumeur, humeurCoupe: 3, humeurMorsure: 2,   // S par point d'Humeur perdu ; points par coupe, par pouls de Morsure
  verrouPouls: 1,         // pouls de verrou d'un jeton rappelé ou remplacé
  periode: 60,            // tics d'un pouls : une décision par fin de pouls
});
const C = CONSTANTES_EXPERT;
const CODE = Object.freeze({ rien: 0, ...COMMANDES });
const PARAMETRES = ['cran', 'curiosite', 'garde'];
const SORTS = ['devorer', 'epargner'];
// « ne rien faire » pour l'organisme o (la base de ΔA), une forme par organisme (au plus 4 au J2)
const BASE = Object.freeze([null, 1, 2, 3, 4].map(o => (o === null ? null : Object.freeze({ type: 'rien', org: o }))));

// ------------------------------------------------------------------------------------------------- lectures permises

// le gisement que o voit en la cellule i : celui de la cellule si elle lui est révélée ; sinon celui dont i est le
// centre, s'il est révélé à o ; 0 sinon
function gisementVu(monde, org, i) {
  if (org.revele[i] === 1) return monde.gisement[i];
  const Gs = monde.etat.gisements, L = monde.L;
  for (let g = 1; g < Gs.length; g++) if (Gs[g].y * L + Gs[g].x === i && gisementRevele(monde, g, org)) return g;
  return 0;
}
const ouvert = (monde, i, d) => (monde.mur[i + monde.pasX[d]] | monde.mur[i + monde.pasY[d]]) === 0;
const souche = org => (org.etatJ2 ? org.etatJ2.souche | 0 : 0);
// les autres organismes vivants, d'une autre souche que o
function autres(monde, o) {
  const O = monde.organismes, s = souche(O[o]), r = [];
  for (let q = 1; q < O.length; q++) if (q !== o && O[q] && O[q].n > 0 && souche(O[q]) !== s) r.push(q);
  return r;
}
function verifierOptions(options) {
  const { horizon = C.horizon, cranBloque = null, sort = null, gardeImposee = null, retenueImposee = null } = options;
  if (!(Number.isInteger(horizon) && horizon >= 1)) throw new RangeError(`expert : horizon ${horizon} (un entier ≥ 1)`);
  if (cranBloque !== null && !REGLAGES.cran.includes(cranBloque)) throw new RangeError(`expert : cranBloque ${cranBloque} (${REGLAGES.cran.join(', ')})`);
  if (sort !== null && !SORTS.includes(sort)) throw new RangeError(`expert : sort ${sort} (${SORTS.join(', ')})`);
  if (gardeImposee !== null && !REGLAGES.garde.includes(gardeImposee)) throw new RangeError(`expert : gardeImposee ${gardeImposee} (${REGLAGES.garde.join(', ')})`);
  if (retenueImposee !== null && !(retenueImposee === 0 || retenueImposee === 1 || retenueImposee === 2)) throw new RangeError(`expert : retenueImposee ${retenueImposee} (0, 1, 2)`);
  return { horizon, cranBloque, sort, gardeImposee, retenueImposee, objectif: options.objectif ?? null };
}

// ----------------------------------------------------------------------------------------------------- candidats

function candidat(code, cible, commande, est = null, acte = 0) {
  return { code, cible, acte, commande, est, force: false, V: 0, dA: 0, dR: 0, dE: 0, prix: 0 };
}
function estimation(genre, cible, x, y) {
  const e = nouveauCandidat(); e.genre = genre; e.cible = cible; e.x = x; e.y = y; return e;
}

// les cibles d'Appel : gisements révélés non vides, ni tenus ni épinglés ; centres des taches visibles
function ciblesAppel(monde, org) {
  const Gs = monde.etat.gisements, L = monde.L, mur = monde.mur, st = monde.etatJ2 ? monde.etatJ2.sansTache : null;
  const tenu = new Uint8Array(Gs.length), epingle = new Uint8Array(Gs.length), liste = org.liste, I = org.etat.intentions;
  for (let a = 0; a < org.n; a++) { const g = monde.gisement[liste[a]]; if (g > 0) tenu[g] = 1; }
  const cellulesEpinglees = new Set();
  for (let a = 0; a < I.length; a++) {
    if (I[a].type === TYPE_MORSURE) continue;
    const i = I[a].y * L + I[a].x; cellulesEpinglees.add(i);
    const g = gisementVu(monde, org, i); if (g > 0) epingle[g] = 1;
  }
  const r = [];
  for (let g = 1; g < Gs.length; g++) {
    const f = Gs[g];
    if (gisementRevele(monde, g, org)) {
      if (f.epuise || !(f.reste > 0) || tenu[g] === 1 || epingle[g] === 1) continue;
      const i = f.y * L + f.x; if (mur[i] !== 0) continue;
      r.push({ i, x: f.x, y: f.y, typeAppel: 'gisement', genre: GI.appelGisement, g });
    } else {
      if (f.epuise || (st !== null && st[g] === 1)) continue;
      const t = tache(monde, g, {});
      if (t.cx < 1 || t.cy < 1 || t.cx >= L - 1 || t.cy >= monde.H - 1) continue;
      const i = t.cy * L + t.cx; if (mur[i] !== 0 || cellulesEpinglees.has(i)) continue;
      r.push({ i, x: t.cx, y: t.cy, typeAppel: 'etendue', genre: GI.appelFlair, g });
    }
  }
  r.sort((p, q) => p.i - q.i);
  return r;
}

// les Ponts visibles de l'organisme q pour o : { puce, nx, ny } (normale unitaire au squelette à la puce)
function pontsVisibles(monde, org, Q) {
  if (!Q.structEtat) return [];
  const S = [], n = lireStructures(monde, Q, S), L = monde.L, r = [];
  for (let s = 0; s < n; s++) {
    const P = S[s]; if (P.type !== 'pont' || P.nCellules === 0) continue;
    const Ce = P.cellules, nc = P.nCellules;
    let sx = 0, sy = 0;
    for (let c = 0; c < nc; c++) { sx += Ce[c] % L; sy += (Ce[c] / L) | 0; }
    let puce = -1, bd = Infinity;
    for (let c = 0; c < nc; c++) {
      const i = Ce[c], ex = nc * (i % L) - sx, ey = nc * ((i / L) | 0) - sy, dd = ex * ex + ey * ey;
      if (dd < bd || (dd === bd && i < puce)) { bd = dd; puce = i; }
    }
    if (puce < 0 || org.revele[puce] !== 1) continue;
    // normale : axe principal des cellules de l'empreinte à ≤ 3 de la puce, tourné d'un quart de tour (structures/autres.js)
    const px = puce % L, py = (puce / L) | 0;
    let m = 0, mx = 0, my = 0;
    for (let c = 0; c < nc; c++) { const dx = Ce[c] % L - px, dy = ((Ce[c] / L) | 0) - py; if (dx * dx + dy * dy <= 9) { m++; mx += dx; my += dy; } }
    let sxx = 0, syy = 0, sxy = 0;
    if (m > 1) {
      const cx = mx / m, cy = my / m;
      for (let c = 0; c < nc; c++) {
        const dx = Ce[c] % L - px, dy = ((Ce[c] / L) | 0) - py;
        if (dx * dx + dy * dy <= 9) { const u = dx - cx, v = dy - cy; sxx += u * u; syy += v * v; sxy += u * v; }
      }
    }
    if (!(sxx + syy > 0)) continue;
    const d = sxx - syy, rr = Math.sqrt(d * d + 4 * sxy * sxy), c2 = rr > 0 ? d / rr : 1;
    const cth = Math.sqrt(Math.max(0, (1 + c2) / 2)), sth = (sxy < 0 ? -1 : 1) * Math.sqrt(Math.max(0, (1 - c2) / 2));
    let nx = -sth, ny = cth;
    if (ny < 0 || (ny === 0 && nx < 0)) { nx = -nx; ny = -ny; }
    r.push({ puce, px, py, nx, ny });
  }
  return r;
}

/**
 * Décision 75 (a) : le segment qui coupe la brèche `r` (rectangle x0..x1, y0..y1) en travers : le long de son côté court,
 * par son centre (arrondi vers le bas), prolongé d'une cellule de chaque côté ; à côtés égaux, vertical. Rend aussi le
 * centre (cx, cy).
 */
export function segmentBreche(r) {
  const cx = (r.x0 + r.x1) >> 1, cy = (r.y0 + r.y1) >> 1;
  if (r.x1 - r.x0 >= r.y1 - r.y0) return { x0: cx, y0: r.y0 - 1, x1: cx, y1: r.y1 + 1, cx, cy };
  return { x0: r.x0 - 1, y0: cy, x1: r.x1 + 1, y1: cy, cx, cy };
}
// une cellule de q révélée à o est-elle dans le rectangle r ?
function celluleVueDans(monde, org, q, r) {
  const L = monde.L, P = monde.proprio, rev = org.revele;
  for (let y = r.y0; y <= r.y1; y++) for (let x = r.x0; x <= r.x1; x++) { const i = y * L + x; if (rev[i] === 1 && P[i] === q) return true; }
  return false;
}

// un bout de coupe (x, y) est-il acceptable pour o : à ≤ 2 cellules d'une de ses cellules, ou dans son territoire ?
function bout(monde, org, x, y) {
  const L = monde.L, o = org.id, rev = org.revele;
  if (x < 1 || y < 1 || x >= L - 1 || y >= monde.H - 1) return false;
  const i = y * L + x;
  if (rev[i] === 1 && monde.territoire && monde.territoire[i] === o) return true;
  for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
    if (dx * dx + dy * dy > 4) continue;
    const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= L || Y >= monde.H) continue;
    const j = Y * L + X; if (rev[j] === 1 && monde.proprio[j] === o) return true;
  }
  return false;
}

/**
 * Décision 79 (c) : les deux bouches de la brèche r, hors du rectangle, sur sa rangée (ou sa colonne) du milieu, aux deux
 * bouts du passage (le long de son côté long ; à côtés égaux, de part et d'autre en x).
 */
export function bouchesBreche(r) {
  const cx = (r.x0 + r.x1) >> 1, cy = (r.y0 + r.y1) >> 1;
  if (r.x1 - r.x0 >= r.y1 - r.y0) return [{ x: r.x0 - 1, y: cy }, { x: r.x1 + 1, y: cy }];
  return [{ x: cx, y: r.y0 - 1 }, { x: cx, y: r.y1 + 1 }];
}
// Décision 79 (c) : « appeler la brèche » — pour l'objectif rivale qui porte une brèche, C à 0, une souche visée vivante et
// aucun bout du segment de la coupe à portée : un Appel d'étendue sur chaque bouche libre (ni mur, ni cellule d'un autre
// organisme qui soit révélée à o, ni cellule de o, ni épingle) ; la bouche du côté du cœur de la souche n'est pas lisible
// par l'expert (Choix) : les deux sont candidates, celle que o n'atteint pas (d_o infinie) n'est pas jouable. Le candidat
// porte `breche`, le numéro de la souche visée, pour sa valeur. Décision 86 (d) : les cellules à 2 au plus d'un bout du
// segment de la coupe, hors du rectangle, sont aussi des points d'approche, aux mêmes conditions (la bouche peut être
// tenue par la souche).
function approchesBreche(monde, org, opt) {
  const ob = opt.objectif ?? (monde.etat.lieu ? monde.etat.lieu.objectif : null), r = [];
  if (!ob || ob.type !== 'rivale' || !ob.breche || !monde.etatJ2 || monde.etatJ2.brecheC !== 0) return r;
  let q = -1;
  for (const k of autres(monde, org.id)) if (souche(monde.organismes[k]) === (ob.souche ?? 2)) { q = k; break; }
  if (q < 0) return r;
  const s = segmentBreche(ob.breche);
  if (bout(monde, org, s.x0, s.y0) || bout(monde, org, s.x1, s.y1)) return r;
  const L = monde.L, I = org.etat.intentions, rev = org.revele;
  // décision 86 (d) : outre les bouches, les cellules à 2 au plus d'un bout du segment de la coupe, hors du rectangle
  const pts = bouchesBreche(ob.breche), R = ob.breche;
  for (const e of [{ x: s.x0, y: s.y0 }, { x: s.x1, y: s.y1 }]) for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
    if (dx * dx + dy * dy > 4) continue;
    const X = e.x + dx, Y = e.y + dy;
    if (X >= R.x0 && X <= R.x1 && Y >= R.y0 && Y <= R.y1) continue;
    if (!pts.some(p => p.x === X && p.y === Y)) pts.push({ x: X, y: Y });
  }
  for (const b of pts) {
    if (b.x < 1 || b.y < 1 || b.x >= L - 1 || b.y >= monde.H - 1) continue;
    const i = b.y * L + b.x;
    if (monde.mur[i] !== 0 || (rev[i] === 1 && monde.proprio[i] !== 0)) continue;   // (le propriétaire lu seulement révélé)
    let pris = false;
    for (let a = 0; a < I.length; a++) if (I[a].type !== TYPE_MORSURE && I[a].x === b.x && I[a].y === b.y) pris = true;
    if (pris) continue;
    const c = candidat(CODE.appeler, i, { type: 'appeler', org: org.id, x: b.x, y: b.y, typeAppel: 'etendue' }, null);
    c.breche = q; r.push(c);
  }
  return r;
}

/**
 * Les candidats de l'expert pour l'organisme o (voir l'en-tête) : une liste neuve de { code, cible, acte, commande }
 * (commande null pour rien), rangée par (code, indice de cible, acte), au plus CONSTANTES_EXPERT.candidatsMax.
 */
export function candidatsExpert(monde, o, options = {}) {
  const opt = verifierOptions(options);
  const org = monde.organismes[o], liste = [candidat(CODE.rien, -1, null)];
  if (!org || org.n === 0) return liste;
  const L = monde.L, E = org.etat, I = E.intentions, rev = org.revele;
  const libre = jetonDans(org, LIBRE) >= 0;
  // 1, 2 : appeler, remplacer
  if (notionOuverte(monde, 'appel')) {
    const cibles = ciblesAppel(monde, org);
    if (libre) {
      const ap = [];
      for (const c of cibles) ap.push(candidat(CODE.appeler, c.i, { type: 'appeler', org: o, x: c.x, y: c.y, typeAppel: c.typeAppel }, estimation(c.genre, c.g, c.x, c.y)));
      ap.push(...approchesBreche(monde, org, opt));
      ap.sort((p, q) => p.cible - q.cible);
      liste.push(...ap);
    } else {
      let ancienne = null;
      for (let a = 0; a < I.length; a++) if (I[a].type !== TYPE_MORSURE && (ancienne === null || I[a].n < ancienne.n)) ancienne = I[a];
      if (ancienne !== null) for (const c of cibles) {
        const k = candidat(CODE.remplacer, c.i, { type: 'remplacer', org: o, epingle: ancienne.n, x: c.x, y: c.y }, estimation(c.genre, c.g, c.x, c.y));
        k.remplace = ancienne.n; liste.push(k);
      }
    }
    // 3 : rappeler
    const rp = [];
    for (let a = 0; a < I.length; a++) rp.push(candidat(CODE.rappeler, I[a].n, { type: 'rappeler', org: o, epingle: I[a].n }));
    rp.sort((p, q) => p.cible - q.cible);
    liste.push(...rp);
  }
  // 4 : couper (étranger)
  if (notionOuverte(monde, 'coupe')) {
    const cp = [];
    for (const q of autres(monde, o)) for (const p of pontsVisibles(monde, org, monde.organismes[q])) {
      const x0 = Math.round(p.px - 2 * p.nx), y0 = Math.round(p.py - 2 * p.ny), x1 = Math.round(p.px + 2 * p.nx), y1 = Math.round(p.py + 2 * p.ny);
      if (!bout(monde, org, x0, y0) && !bout(monde, org, x1, y1)) continue;
      const e = estimation(GI.coupeEtrangere, q, x0 + 0, y0 + 0); e.x1 = x1 + 0; e.y1 = y1 + 0;
      cp.push(candidat(CODE.couper, p.puce, { type: 'couper', org: o, x0: x0 + 0, y0: y0 + 0, x1: x1 + 0, y1: y1 + 0, cible: q }, e));
    }
    // décision 75 (a) : la brèche de l'objectif rivale, coupée en travers quelle que soit la classe du lien
    const ob = opt.objectif ?? (monde.etat.lieu ? monde.etat.lieu.objectif : null);
    if (ob && ob.type === 'rivale' && ob.breche) {
      const s = segmentBreche(ob.breche);
      for (const q of autres(monde, o)) {
        if (souche(monde.organismes[q]) !== (ob.souche ?? 2) || !celluleVueDans(monde, org, q, ob.breche)) continue;
        if (!bout(monde, org, s.x0, s.y0) && !bout(monde, org, s.x1, s.y1)) continue;
        const e = estimation(GI.coupeEtrangere, q, s.x0, s.y0); e.x1 = s.x1; e.y1 = s.y1;
        cp.push(candidat(CODE.couper, s.cy * L + s.cx, { type: 'couper', org: o, x0: s.x0, y0: s.y0, x1: s.x1, y1: s.y1, cible: q }, e));
      }
    }
    cp.sort((p, q) => p.cible - q.cible || p.commande.cible - q.commande.cible);
    // décision 86 (d) : sans jeton libre, la coupe se joue en deux temps (rappeler l'épingle la plus ancienne, hors
    // Morsure, puis couper au pouls suivant) ; sans épingle à rappeler, elle n'est pas candidate
    if (!libre) {
      let anc = null;
      for (let a = 0; a < I.length; a++) if (I[a].type !== TYPE_MORSURE && (anc === null || I[a].n < anc.n)) anc = I[a];
      if (anc === null) cp.length = 0; else for (const k of cp) k.sansJeton = anc.n;
    }
    liste.push(...cp);
  }
  // 5 : regler
  for (let r = 0; r < PARAMETRES.length; r++) {
    const p = PARAMETRES[r];
    if (!notionOuverte(monde, p) || monde.tic < (E.verrous[p] ?? 0)) continue;
    const V = REGLAGES[p];
    // (cranBloque, gardeImposee : le réglage bloqué n'a que le retour à sa valeur pour candidat, forcé)
    const bloque = p === 'cran' ? opt.cranBloque : p === 'garde' ? opt.gardeImposee : null;
    for (let k = 0; k < V.length; k++) {
      if (V[k] === E[p]) continue;
      if (bloque !== null && V[k] !== bloque) continue;
      const c = candidat(CODE.regler, 100 * r + k, { type: 'regler', org: o, parametre: p, valeur: V[k] }, p === 'cran' ? estimation(GENRE_CRAN, V[k], -1, -1) : null);
      if (bloque !== null) c.force = true;
      liste.push(c);
    }
  }
  // 6 : deplacerCoeur (lot A1 du J3)
  if (notionOuverte(monde, 'deplacerCoeur')) liste.push(...candidatsDeplacer(monde, org, opt));
  // 8 : rendre
  if (notionOuverte(monde, 'rendre') && org.structEtat) {
    const S = [], n = lireStructures(monde, org, S), coeurs = new Set(), Gs = monde.etat.gisements, rd = [], br = new Int32Array(org.n);
    for (const h of E.coeurs) if (h.cellule >= 0) coeurs.add(h.cellule);
    for (let s = 0; s < n; s++) {
      const P = S[s]; if (P.nCellules === 0) continue;
      let coeur = false;
      for (let a = 0; a < P.nCellules; a++) if (coeurs.has(P.cellules[a])) { coeur = true; break; }
      if (coeur) continue;
      // décision 91 (b) : la branche aval (§ 3.10.8 : revenu et entretien de la branche), celle que rendre marquerait
      const nb = brancheRendre(monde, o, P.id, br); if (nb <= 0) continue;
      const vus = new Set(); let revenu = 0;
      for (let a = 0; a < nb; a++) {
        const g = monde.gisement[br[a]]; if (g === 0 || vus.has(g)) continue;
        vus.add(g); if (Gs[g].reste > 0) revenu += D.qRef * Gs[g].richesse;
      }
      const e = estimation(GI.retracter, P.numero, -1, -1); e.cellules = br.slice(0, nb); e.n = nb; e.id = P.id;
      rd.push({ revenu, c: candidat(CODE.rendre, P.numero, { type: 'rendre', org: o, structure: P.id }, e) });
    }
    rd.sort((p, q) => p.revenu - q.revenu || p.c.cible - q.c.cible);
    const garde = rd.slice(0, C.rendreMax).map(x => x.c).sort((p, q) => p.cible - q.cible);
    liste.push(...garde);
  }
  // 9 : pousser
  if (notionOuverte(monde, 'poussee') && libre && poussee(monde, o) === null) {
    let s = 0; for (const h of E.coeurs) if (h.tresor[0] > s) s = h.tresor[0];
    if (s >= tresorMinPoussee(monde, o)) {
      const ps = [];
      for (let a = 0; a < I.length; a++) if (I[a].type === TYPE_GISEMENT) ps.push(candidat(CODE.pousser, I[a].n, { type: 'pousser', org: o, epingle: I[a].n }, estimation(GI.poussee, I[a].n, I[a].x, I[a].y)));
      ps.sort((p, q) => p.cible - q.cible);
      liste.push(...ps);
    }
  }
  // 10 : mordre
  if (notionOuverte(monde, 'morsure') && libre) {
    const vues = [], deja = new Set(), ol = org.liste, voisin = monde.voisin, proprio = monde.proprio;
    const qs = autres(monde, o);
    for (let a = 0; a < org.n; a++) {
      const i = ol[a];
      for (let d = 0; d < 8; d++) {
        const j = i + voisin[d];
        if (!ouvert(monde, i, d) || rev[j] !== 1 || deja.has(j)) continue;
        const q = proprio[j]; if (q === 0 || q === o || !qs.includes(q)) continue;
        deja.add(j);
        const Q = monde.organismes[q];
        let k = 0, h = -1;
        for (const H of Q.etat.coeurs) { const c = H.cellule; if (c >= 0 && rev[c] === 1 && proprio[c] === q) { h = c; break; } }
        if (h >= 0) { const dx = j % L - h % L, dy = ((j / L) | 0) - ((h / L) | 0); k = dx * dx + dy * dy; }
        vues.push({ j, q, k });
      }
    }
    vues.sort((p, q) => p.k - q.k || p.j - q.j);
    const mo = vues.slice(0, C.mordreMax).sort((p, q) => p.j - q.j);
    for (const v of mo) { const x = v.j % L, y = (v.j - x) / L; liste.push(candidat(CODE.mordre, v.j, { type: 'mordre', org: o, cible: v.q, x, y }, estimation(GI.morsure, v.q, x, y))); }
  }
  const debut11 = liste.length;
  // 11 : traiter
  if (notionOuverte(monde, 'traiter')) {
    for (let q = 1; q < monde.organismes.length; q++) {
      if (q === o || !monde.organismes[q] || !aMerci(monde, q, o)) continue;
      for (let a = 0; a < SORTS.length; a++) {
        const acte = SORTS[a];
        if (!acteOuvert(monde, acte) || (opt.sort !== null && opt.sort !== acte)) continue;
        if (acte === 'epargner' && monde.organismes[q].etatJ2 && monde.organismes[q].etatJ2.epargnee === true) continue;
        liste.push(candidat(CODE.traiter, q, { type: 'traiter', org: o, cible: q, acte }, null, a));
      }
    }
  }
  // 11 : les actes de l'acte II (lot A2 du J3), gestes du joueur ; la tranche du code 11 rangée par (rivale, acte)
  if (o === 1 && org.joueur && monde.etat.acte >= 2) {
    candidatsActesII(monde, o, liste);
    const t = liste.splice(debut11).sort((p, q) => p.cible - q.cible || p.acte - q.acte);
    for (const c of t) liste.push(c);
  }
  // 14 : retenue (lot A1 du J3)
  if (notionOuverte(monde, 'retenue') && org.retenue !== undefined) {
    const Gs = monde.etat.gisements;
    for (let g = 1; g < Gs.length && g <= RETENUE_LIGNES; g++) {
      if (!estColonie(monde, g) || !gisementRevele(monde, g, org)) continue;
      const n = g - 1, tenu = org.retenue[n];
      for (let cran = 0; cran < 3; cran++) {
        if (cran === tenu || (opt.retenueImposee !== null && cran !== opt.retenueImposee)) continue;
        const c = candidat(CODE.retenue, 3 * n + cran, { type: 'retenue', org: o, gisement: n, cran });
        if (opt.retenueImposee !== null) c.force = true;
        liste.push(c);
      }
    }
  }
  // 15 : accepter (lot A2 du J3) — la proposition ouverte de chaque rivale, geste du joueur, notion troc
  if (o === 1 && org.joueur && monde.etat.acte >= 2 && notionOuverte(monde, 'troc')) candidatsAccepter(monde, o, liste);
  return liste.length > C.candidatsMax ? liste.slice(0, C.candidatsMax) : liste;
}

// ------------------------------------------------------------------- lot A2 du J3 : les actes de l'acte II (code 11)

// Le gain d'Humeur de la rivale R pour un échange qui lui vaut `net` (ses valeurs) : ⌊net/20⌋, négatif s'il lui coûte,
// borné par ce qui reste du plafond de sa ronde (0 au moins quand il est atteint ; troc.js, echanger)
function humeurEchange(R, net) {
  const d = Math.floor(net / PAR_HUMEUR), libre = PLAFOND_RONDE - R.etatJ2.donsRonde;
  return d <= libre ? d : Math.max(libre, 0);
}

// Les valeurs v (0, 1, 2 : troc.js, valeurNutriment) des K nutriments de org lues sur son cœur h
function valeursDe(monde, org, h) {
  const v = [];
  for (let k = 0; k < monde.K; k++) v.push(valeurNutriment(monde, org, k, h));
  return v;
}

// Les candidats des actes de l'acte II pour le joueur o, rivale par rivale (indice : la rivale ; acte : Troc 2 + 3·k1 +
// k2), chacun seulement si la règle l'accepterait sur l'état présent ; `unCoup` : son ΔR, en S, d'un coup (Choix du lot,
// docs/v2/j3/lot-a2.md : une unité de k vaut v_J(k) S, un point d'Humeur gagné chez la rivale C.prixHumeur S)
function candidatsActesII(monde, o, liste) {
  const J = monde.organismes[o];
  for (let r = 2; r < monde.organismes.length; r++) {
    if (!estRivaleTroc(monde, r)) continue;
    const contact = celluleContact(monde, r);
    if (contact < 0) continue;
    const R = monde.organismes[r], hj = coeurJoueur(monde, contact), hr = coeurPrincipal(R);
    // (lot R9b, m1 de contre-a2.md : le Pacte, qui ne lit aucun cœur, et Fusionner, qui lit les valeurs v_J sur le cœur du
    // joueur seul, viennent avant la garde des deux cœurs, qui ne vaut plus que pour le Troc et le Tribut ; la tranche du
    // code 11 est rangée par (rivale, acte) ensuite. Forme d'avant : la garde avant les quatre actes.)
    // Pacte : Humeur ≥ PACTE.seuil, pas déjà sous Pacte ; ΔR sur 10 pouls (pris à H/10) : l'attrition évitée ; acte 14
    if (notionOuverte(monde, 'pacte') && R.humeur[0] >= PACTE.seuil && !sousPacte(monde, r)) {
      const c = candidat(CODE.traiter, r, { type: 'traiter', org: o, cible: r, acte: 'pacte' }, null, 14);
      c.attrition = attritionEvitee(monde, J, r); liste.push(c);
    }
    // Fusionner : une fois par acte, les conditions de fusion.js réunies ; ΔR d'un coup : les trésors de la rivale à
    // v_J, et la matière de ses cellules révélées au joueur ; acte 15
    if (hj >= 0 && notionOuverte(monde, 'fusionner') && (monde.etatJ2.fusionFaite | 0) === 0 && conditionsFusion(monde, r, null)) {
      const c = candidat(CODE.traiter, r, { type: 'traiter', org: o, cible: r, acte: 'fusionner' }, null, 15);
      c.unCoup = valeurFusion(monde, J, R, valeursDe(monde, J, hj)); liste.push(c);
    }
    if (hj < 0 || hr < 0) continue;
    const Tj = J.etat.coeurs[hj].tresor, Tr = R.etat.coeurs[hr].tresor, vJ = valeursDe(monde, J, hj), vR = valeursDe(monde, R, hr);
    // Troc : un par (k1, k2), le x de plus grand ΔR (le plus petit à égalité)
    if (notionOuverte(monde, 'troc') && R.humeur[0] >= 0) {
      for (let k1 = 0; k1 < monde.K; k1++) for (let k2 = 0; k2 < monde.K; k2++) {
        if (k2 === k1) continue;
        let b = null;
        for (const x of TAILLES_TROC) {
          if (x > Tj[k1]) continue;
          const y = trocRendu(monde, r, k1, x, k2);
          if (y < 1 || Tr[k1] + x > plafondCoeur(monde, R, k1, hr) || Tj[k2] + y > plafondCoeur(monde, J, k2, hj)) continue;
          const g = vJ[k2] * y - vJ[k1] * x + C.prixHumeur * humeurEchange(R, vR[k1] * x - vR[k2] * y);
          if (b === null || g > b.g) b = { x, y, g };
        }
        if (b === null) continue;
        const c = candidat(CODE.traiter, r, { type: 'traiter', org: o, cible: r, acte: 'troc', k1, x: b.x, k2, y: b.y }, null, 2 + 3 * k1 + k2);
        c.unCoup = b.g; liste.push(c);
      }
    }
    // Tribut : un par k1, sans condition d'Humeur ; ΔR = 3·h − v_J(k1)·x, h = min(⌊v_R(k1)·x/20⌋ ; ce qui reste de la
    // ronde), 0 au moins ; le x de plus grand ΔR (le plus petit à égalité) ; acte 11 + k1
    if (notionOuverte(monde, 'tribut')) {
      const libre = PLAFOND_RONDE - R.etatJ2.donsRonde;
      for (let k1 = 0; k1 < monde.K; k1++) {
        let b = null;
        for (const x of TAILLES_TROC) {
          if (Tj[k1] < x || Tr[k1] + x > plafondCoeur(monde, R, k1, hr)) continue;
          const h = Math.max(0, Math.min(Math.floor(vR[k1] * x / PAR_HUMEUR), libre));
          const g = C.prixHumeur * h - vJ[k1] * x;
          if (b === null || g > b.g) b = { x, g };
        }
        if (b === null) continue;
        const c = candidat(CODE.traiter, r, { type: 'traiter', org: o, cible: r, acte: 'tribut', k1, x: b.x }, null, 11 + k1);
        c.unCoup = b.g; liste.push(c);
      }
    }
  }
}

// L'attrition que le Pacte avec r éviterait sur 10 pouls : pour chaque cellule j du joueur qui touche r (8 voisines, pas
// ouvert) et perd (contactN entre 1 et 254 : les pouls avant d'y perdre toute sa matière, contact.js), min(m_j ;
// 10·m_j/contactN_j)
function attritionEvitee(monde, J, r) {
  const voisin = monde.voisin, proprio = monde.proprio, cN = monde.contactN, m = monde.m, ol = J.liste;
  let s = 0;
  for (let a = 0; a < J.n; a++) {
    const i = ol[a], t = cN[i];
    if (t === 0 || t === 255) continue;
    let d = 0;
    while (d < 8 && !(ouvert(monde, i, d) && proprio[i + voisin[d]] === r)) d++;
    if (d < 8) s += Math.min(m[i], D.horizon * m[i] / t);
  }
  return s;
}

// Ce que la Fusion avec R donnerait au joueur, en S : Σ_k v_J(k) × les trésors de tous les cœurs de R en k, plus la
// matière des cellules de R révélées au joueur (fusion.js les lui donne toutes ; il ne lit que celles qu'il voit)
function valeurFusion(monde, J, R, vJ) {
  let s = 0;
  for (const H of R.etat.coeurs) for (let k = 0; k < monde.K; k++) s += vJ[k] * H.tresor[k];
  const m = monde.m, rl = R.liste, rev = J.revele;
  for (let a = 0; a < R.n; a++) if (rev[rl[a]] === 1) s += m[rl[a]];
  return s;
}

// accepter : la proposition ouverte de la rivale r, si la règle l'accepterait (troc.js, accepterTroc) : le y recalculé sur
// les valeurs et le trésor du cœur du joueur le plus proche de la cellule de la proposition (§ 3.2) égal au sien et ≥ 1,
// x de k1 chez la rivale, aucun trésor qui déborde ; indice : la rivale. ΔR d'un coup : le joueur reçoit x de k1 et
// donne y de k2 ; la rivale y gagne v_R(k2)·y − v_R(k1)·x
function candidatsAccepter(monde, o, liste) {
  const J = monde.organismes[o];
  for (let r = 2; r < monde.organismes.length; r++) {
    if (!estRivaleTroc(monde, r) || !propositionOuverte(monde, r)) continue;
    const R = monde.organismes[r], P = R.etatJ2.trocPropose;
    if (!(P.cellule >= 0)) continue;
    const hr = coeurPrincipal(R), hj = coeurJoueur(monde, P.cellule);
    if (hr < 0 || hj < 0) continue;
    const k1 = P.k1, x = P.x, k2 = P.k2, Tj = J.etat.coeurs[hj].tresor, Tr = R.etat.coeurs[hr].tresor, vJ = valeursDe(monde, J, hj);
    const part = Math.floor(Tj[k2] - PART_LIBRE * plafondCoeur(monde, J, k2, hj));
    const y = Math.max(0, Math.min(Math.floor(vJ[k1] * x / Math.max(1, vJ[k2])), part));
    if (y !== P.y || y < 1 || Tr[k1] < x) continue;
    if (Tr[k2] + y > plafondCoeur(monde, R, k2, hr) || Tj[k1] + x > plafondCoeur(monde, J, k1, hj)) continue;
    const vR = valeursDe(monde, R, hr), c = candidat(CODE.accepter, r, { type: 'accepter', org: o, rivale: r });
    c.unCoup = vJ[k1] * x - vJ[k2] * y + C.prixHumeur * humeurEchange(R, vR[k2] * y - vR[k1] * x);
    liste.push(c);
  }
}

// Lot A1 du J3 : les pas dans le corps de org depuis la cellule c0 (8 voisines, pas ouverts, comme distanceDansCorps de
// coeur.js), d'un seul parcours ; −1 hors de ce corps
function pasDansCorps(monde, org, c0) {
  const N = monde.N, dist = new Int32Array(N).fill(-1), file = new Int32Array(org.n + 1), { proprio, voisin } = monde, id = org.id;
  let debut = 0, fin = 0;
  dist[c0] = 0; file[fin++] = c0;
  while (debut < fin) {
    const i = file[debut++];
    for (let d = 0; d < 8; d++) {
      const j = i + voisin[d];
      if (dist[j] >= 0 || proprio[j] !== id || !ouverte(monde, i, d)) continue;
      dist[j] = dist[i] + 1; file[fin++] = j;
    }
  }
  return dist;
}

// Lot A1 du J3 : les cibles de deplacerCoeur du cœur de départ (voir l'en-tête) ; aucune si un déplacement est en cours, sauf s'il attend son corps (230 b : avant, un ordre coupé tombait, et l'Expert
// en donnait un autre)
function candidatsDeplacer(monde, org, opt) {
  const H = coeurDeDepart(org), r = [];
  if (H === null || H.cellule < 0 || H.deplacement === undefined || (H.deplacement.actif !== 0 && !coeurAttend(monde, org, H))) return r;
  if (monde.proprio[H.cellule] !== org.id) return r;
  const rang = org.etat.coeurs.indexOf(H), L = monde.L, liste = org.liste, c0 = H.cellule, cibles = [];
  const pas = pasDansCorps(monde, org, c0);
  // (a) la cellule du corps du cœur la plus proche du barycentre de l'absorption (dx² + dy², départage par indice)
  const E = org.etat;
  if (E.baryPoids > 0) {
    const tx = E.baryX / E.baryPoids, ty = E.baryY / E.baryPoids;
    let b = -1, bd = Infinity;
    for (let a = 0; a < org.n; a++) {
      const i = liste[a]; if (pas[i] < 0) continue;
      const dx = i % L - tx, dy = ((i / L) | 0) - ty, d = dx * dx + dy * dy;
      if (d < bd || (d === bd && i < b)) { bd = d; b = i; }
    }
    if (b >= 0 && b !== c0) cibles.push(b);
  }
  // (b) sous l'objectif sortie, la cellule du corps du cœur de plus petit L, s'il est plus petit qu'au cœur (départage par
  // indice)
  const ob = opt.objectif ?? (monde.etat.lieu ? monde.etat.lieu.objectif : null);
  if (ob && ob.type === 'sortie' && ob.zone) {
    const Ls = longueursSortie(monde, ob.zone);
    let b = -1, bl = Ls[c0] >= 0 ? Ls[c0] : Infinity;
    for (let a = 0; a < org.n; a++) {
      const i = liste[a], l = Ls[i];
      if (l < 0 || pas[i] < 0) continue;
      if (l < bl || (l === bl && b >= 0 && i < b)) { bl = l; b = i; }
    }
    if (b >= 0 && !cibles.includes(b)) cibles.push(b);
  }
  cibles.sort((p, q) => p - q);
  for (const i of cibles) {
    const x = i % L, y = (i - x) / L, c = candidat(CODE.deplacerCoeur, i, { type: 'deplacerCoeur', org: org.id, coeur: rang, x, y });
    c.pasD = pas[i];
    r.push(c);
  }
  return r;
}

// ------------------------------------------------------------------------------------------------------- valeur

const g5 = new Float64Array(5);
// la valeur sur 10 pouls (gain, entretien, prix) d'un Appel (gisement ou tache) ; d infinie : null
function valeurAppel(monde, o, e) {
  estimerCandidat(monde, o, e, g5);
  if (!(e.prix < Infinity)) return null;
  const d = distanceRivale(monde, e.y * monde.L + e.x);
  if (!(d < Infinity)) return null;
  const gain = e.genre === GI.appelGisement ? g5[G_V] : g5[G_F];
  return { gain, entretien: 3 * D.e * d, prix: C.prixJeton * Math.min(D.horizon, d / D.v) };
}
// la masse moyenne des cellules de q révélées à o (décision 75 b : les cellules qu'une Morsure prend = 2·g_V / cette masse,
// Choix : la part mise en réserve et celle laissée au sol sont égales) ; 1 sans cellule vue
function masseVue(monde, org, q) {
  const P = monde.proprio, m = monde.m, rev = org.revele, N = P.length;
  let s = 0, n = 0;
  for (let i = 0; i < N; i++) if (rev[i] === 1 && P[i] === q) { s += m[i]; n++; }
  return n > 0 && s > 0 ? s / n : 1;
}
const prixMorsure = () => D.prixMorsure + C.prixHumeur * C.humeurMorsure * D.horizon;

// la valeur sur 10 pouls de l'épingle a de o (rappeler la retire)
function valeurEpingle(monde, org, e) {
  const L = monde.L, o = org.id;
  if (e.type === TYPE_MORSURE) {
    const k = estimation(GI.morsure, e.cible, e.x, e.y);
    estimerCandidat(monde, o, k, g5);
    return { gain: g5[G_V] + g5[G_R], entretien: 0, prix: prixMorsure() };
  }
  const i = e.y * L + e.x;
  let k = null;
  if (e.type === TYPE_GISEMENT) { const g = gisementVu(monde, org, i); if (g > 0) k = estimation(GI.appelGisement, g, e.x, e.y); }
  else if (e.type === TYPE_ETENDUE) {
    const Gs = monde.etat.gisements;
    for (let g = 1; g < Gs.length && k === null; g++) {
      if (gisementRevele(monde, g, org) || Gs[g].epuise) continue;
      const t = tache(monde, g, {}); if (t.cy * L + t.cx === i) k = estimation(GI.appelFlair, g, e.x, e.y);
    }
  }
  const v = k === null ? null : valeurAppel(monde, o, k);
  return v === null ? { gain: 0, entretien: 0, prix: C.prixJeton * D.horizon } : v;
}

/**
 * Les candidats de l'expert (candidatsExpert) avec leur valeur : chacun reçoit dA, dR, dE, prix (en S, à l'horizon H)
 * et V = 1 000 × dA + dR − dE − prix (−Infinity : pas jouable ; +Infinity : le retour du cran bloqué). Même ordre.
 */
export function evaluerExpert(monde, o, options = {}) {
  const opt = verifierOptions(options), H = opt.horizon, s = H / D.horizon;
  const liste = candidatsExpert(monde, o, options), org = monde.organismes[o];
  if (!org || org.n === 0) return liste;
  const lieu = opt.objectif !== null ? { objectif: opt.objectif } : null;
  // décision 91 (b), J2-03 : la base est celle de l'organisme joué (une commande nulle se lirait pour l'organisme 1, et
  // l'organisme 2 de duelMiroir voyait chaque candidat décalé de son retard ou de son avance sur l'organisme 1)
  const base = estimerAvancement(lieu, monde, BASE[o] ?? { type: 'rien', org: o }, H);
  // d_r calculée une fois pour la décision (session des estimateurs : le monde ne change pas pendant elle), fermée à la fin
  preparerEstimateurs(monde, o);
  try { evaluerListe(monde, o, org, liste, lieu, base, H, s); } finally { invaliderEstimateurs(monde); }
  return liste;
}

function evaluerListe(monde, o, org, liste, lieu, base, H, s) {
  for (const c of liste) {
    if (c.commande === null) continue;
    let dR = 0, dE = 0, prix = 0, fixe = 0, prises = 0, jouable = true;
    const e = c.est;
    switch (c.code) {
      case CODE.appeler: case CODE.remplacer: {
        if (c.breche !== undefined) {
          // décision 79 (c) : l'Appel de la bouche, sans gain ; son couloir et son jeton comme un Appel
          const d = distanceRivale(monde, c.cible);
          if (!(d < Infinity)) { jouable = false; break; }
          dE = 3 * D.e * d; prix = C.prixJeton * Math.min(D.horizon, d / D.v);
          break;
        }
        const v = valeurAppel(monde, o, e);
        if (v === null) { jouable = false; break; }
        dR = v.gain; dE = v.entretien; prix = v.prix; fixe = c.code === CODE.remplacer ? C.prixJeton * C.verrouPouls : 0;
        break;
      }
      case CODE.rappeler: {
        const I = org.etat.intentions; let p = null;
        for (let a = 0; a < I.length; a++) if (I[a].n === c.cible) p = I[a];
        const v = valeurEpingle(monde, org, p);
        dR = -v.gain; dE = -v.entretien; prix = -v.prix; fixe = C.prixJeton * C.verrouPouls;
        break;
      }
      case CODE.couper: estimerCandidat(monde, o, e, g5); dR = g5[G_R] + g5[G_E]; fixe = D.prixCoupe + C.prixHumeur * C.humeurCoupe; break;
      case CODE.mordre:
        estimerCandidat(monde, o, e, g5); dR = g5[G_V] + g5[G_R]; fixe = D.prixMorsure; prix = C.prixHumeur * C.humeurMorsure * D.horizon;
        prises = Math.floor(2 * s * g5[G_V] / masseVue(monde, org, c.commande.cible));
        break;
      case CODE.pousser: estimerCandidat(monde, o, e, g5); dR = g5[G_V] + g5[G_E]; fixe = D.prixPoussee; break;
      case CODE.rendre: {
        // décision 91 (b) : ΔR = g_P (l'économie de la branche) ; prix = la matière brûlée, 0,2 × celle de la branche (le
        // prix de l'estimateur, 0,2·mat + e·n, moins e·n : l'entretien économisé est déjà dans g_P) ; le front d'un Appel
        // dans la branche est perdu avec elle (son gain et son entretien retirés)
        estimerCandidat(monde, o, e, g5); dR = g5[G_P]; fixe = e.prix - D.e * e.n;
        const perte = frontsRendus(monde, org, e.cellules, e.n); dR -= perte.gain; dE -= perte.entretien;
        break;
      }
      case CODE.regler: if (e !== null) { e.valeur = rIso(monde, org); estimerCandidat(monde, o, e, g5); dR = g5[G_P]; dE = e.prix; } break;
      // (lot A1 du J3) les pas faits sur l'horizon, payés une fois
      case CODE.deplacerCoeur: { const Hc = org.etat.coeurs[c.commande.coeur]; fixe = PRIX_PAS_COEUR * pasDeplacement(c.pasD, H, Hc.tresor[0]); break; }
      // (lot A2 du J3) le Pacte : l'attrition évitée sur 10 pouls ; les échanges et la Fusion valent `unCoup`, plus bas
      case CODE.traiter: if (c.attrition !== undefined) dR = c.attrition; break;
      default: break;
    }
    if (!jouable) { c.V = -Infinity; continue; }
    // (décision 79 c : l'Appel de la bouche vaut l'avancement de la coupe de la brèche qu'il prépare)
    c.dA = estimerAvancement(lieu, monde, c.breche !== undefined ? { type: 'approcheBreche', cible: c.breche } : c.commande, H, prises) - base;
    // décision 75 (c) : les gains, l'entretien et les prix par pouls à H/10 ; les prix d'une fois entiers
    c.dR = s * dR; c.dE = s * dE; c.prix = fixe + s * prix;
    // (lot A2 du J3) un échange se fait d'un coup : son ΔR n'est pas pris à H/10
    if (c.unCoup !== undefined) c.dR += c.unCoup;
    c.V = c.force ? Infinity : C.poidsAvancement * c.dA + c.dR - c.dE - c.prix;
  }
}

// décision 91 (b) : les Appels (épingles de gisement ou d'étendue) dont le front est dans la branche : le front d'une
// épingle est la cellule de o la plus proche de sa cible (euclidienne ; départage par indice) ; leur gain et leur entretien
// sur 10 pouls (valeurEpingle), perdus si la branche est rendue (Choix)
function frontsRendus(monde, org, cellules, n) {
  const I = org.etat.intentions, L = monde.L, liste = org.liste, dans = new Set();
  for (let a = 0; a < n; a++) dans.add(cellules[a]);
  let gain = 0, entretien = 0;
  for (let k = 0; k < I.length; k++) {
    const p = I[k]; if (p.type === TYPE_MORSURE) continue;
    let f = -1, bd = Infinity;
    for (let a = 0; a < org.n; a++) {
      const i = liste[a], dx = i % L - p.x, dy = ((i / L) | 0) - p.y, dd = dx * dx + dy * dy;
      if (dd < bd || (dd === bd && i < f)) { bd = dd; f = i; }
    }
    if (f < 0 || !dans.has(f)) continue;
    const v = valeurEpingle(monde, org, p); gain += v.gain; entretien += v.entretien;
  }
  return { gain, entretien };
}

// R_iso = 10 × le débit des Ponts de o qui isolent un gisement (comme les rivales, rivale.js)
function rIso(monde, org) {
  if (!org.structEtat) return 0;
  const S = [], n = lireStructures(monde, org, S);
  let s = 0;
  for (let a = 0; a < n; a++) { const P = S[a]; if (P.type === 'pont' && P.a.isole && P.a.flux > 0) s += P.a.flux; }
  return 10 * s;
}

/** Le meilleur candidat d'une liste évaluée : par (V décroissant, code, indice de cible, acte) ; son rang. */
export function choisirExpert(liste) {
  let b = 0;
  for (let a = 1; a < liste.length; a++) {
    const c = liste[a], d = liste[b];
    if (!(c.V > -Infinity)) continue;
    if (c.V > d.V || (c.V === d.V && (c.code < d.code || (c.code === d.code && (c.cible < d.cible || (c.cible === d.cible && c.acte < d.acte)))))) b = a;
  }
  return b;
}

/** La commande que l'expert joue pour o sur l'état présent (null : ne rien faire). Ne change rien au monde. */
export function deciderExpert(monde, o, options = {}) {
  const liste = evaluerExpert(monde, o, options);
  const c = liste[choisirExpert(liste)];
  // décision 86 (d) : la coupe choisie sans jeton libre rappelle d'abord l'épingle la plus ancienne
  return c.sansJeton !== undefined ? { type: 'rappeler', org: o, epingle: c.sansJeton } : c.commande;
}

/**
 * Un expert qui joue l'organisme o : `jouer(partie)`, appelé après chaque tic, décide à chaque fin de pouls (monde.tic ≡ 0
 * mod 60, après le tic ≡ 59), soumet sa commande par soumettreAutomate (effet au tic suivant) et la rend ; null sinon.
 * `derniereDecision` : { tic, commande } de la dernière décision (null avant la première). avant(P) et apres(P) : la forme
 * des automates de l'arène (tools/automates/automates.mjs).
 */
export function creerExpert(o, options = {}) {
  verifierOptions(options);
  const ex = {
    nom: 'expert', o, options, derniereDecision: null,
    jouer(partie) {
      const monde = partie.monde, tic = monde.tic;
      if (tic === 0 || tic % C.periode !== 0) return null;
      if (ex.derniereDecision !== null && ex.derniereDecision.tic === tic) return null;
      const e = etatPartie(partie);
      if (e.etat !== 'enCours' || e.pioche) return null;
      const commande = deciderExpert(monde, o, options);
      ex.derniereDecision = { tic, commande };
      if (commande !== null) soumettreAutomate(partie, o, commande);
      return commande;
    },
    avant() {},
    apres(partie) { ex.jouer(partie); },
  };
  return ex;
}
