// PLASMODE v2 — la coupe : détruit les cellules d'un organisme à moins de `rayon` du segment (x0, y0)–(x1, y1).
// Une cellule coupée met tout au sol, comme détritus (corps.js : mourirAuSol ; richesse au moins richesseDetritus), et
// laisse du mucus 1, comme toute cellule morte (cahier du jalon 1, § 7.4, tâche 6 : une pointe n'y repousse que si
// quelque chose l'y attire). Jamais un cœur (cahier du jalon 1, § 7.3, tâche 2) : t*, la plus petite projection sur
// le segment d'une cellule de cœur à portée (projectionCoeur), arrête la coupe en deçà. La commande `couper` (validation,
// événement, refus partiel) se construit par-dessus.

import { mourirAuSol } from './corps.js';
import { auDeces, publier } from './monde.js';
import { jetonDans, LIBRE, IMMOBILISE } from './intention.js';
import { changerHumeur, HUMEUR } from './humeur.js';
import { refuser } from './commandes.js';
import { chocSubi, CHOCS } from './evolution/regles-propres.js';
import { rompreSiPacte } from './troc.js';
import { causeMort } from './rupture.js';
import { CAUSES_RUPTURE, PL_TRAIT, PL_BOUT, PL_BRAS, PL_PLAIE, PL_SOL_EN_PLAIE, morceauAPortee } from './trame-format.js';
import { installerCoups, avantCoupe, apresCoupe } from './coups.js';

/**
 * Projection sur le segment (x0, y0)–(x1, y1) de la cellule i (L : largeur de la maille), bornée à [0, 1], et carré de sa
 * distance au segment : écrits dans `sortie` [t, d²].
 */
function projeter(i, L, x0, y0, dx, dy, L2, sortie) {
  const x = i % L, y = (i / L) | 0;
  let t = L2 > 0 ? ((x - x0) * dx + (y - y0) * dy) / L2 : 0; t = t < 0 ? 0 : t > 1 ? 1 : t;
  const ex = x - x0 - t * dx, ey = y - y0 - t * dy;
  sortie[0] = t; sortie[1] = ex * ex + ey * ey;
}
const PROJECTION = new Float64Array(2);

/** (Décision 203 d du J3) Le cœur dont la projection est t*, au dernier appel de projectionCoeur (−1 : aucun) : l'événement du refus « cœur » le porte, et l'écran le montre. */
export const COEUR_ARRETANT = new Int32Array(1);
/**
 * t* de la coupe de `org` le long du segment : la plus petite projection sur le segment (bornée à [0, 1]) d'une cellule de
 * cœur (org.etat.coeurs) à portée de la coupe (à `rayon` au plus du segment) ; Infinity s'il n'y en a pas (la règle dit
 * « t* = 1 » : rien n'arrête la coupe).
 */
export function projectionCoeur(monde, org, x0, y0, x1, y1, rayon = org.P.rayonCoupe) {
  const L = monde.L, coeurs = org.etat.coeurs, dx = x1 - x0, dy = y1 - y0, L2 = dx * dx + dy * dy, r2 = rayon * rayon;
  let tStar = Infinity; COEUR_ARRETANT[0] = -1;
  for (let h = 0; h < coeurs.length; h++) {
    const i = coeurs[h].cellule;
    if (i < 0 || monde.proprio[i] !== org.id) continue;
    projeter(i, L, x0, y0, dx, dy, L2, PROJECTION);
    if (PROJECTION[1] <= r2 && PROJECTION[0] < tStar) { tStar = PROJECTION[0]; COEUR_ARRETANT[0] = i; }
  }
  return tStar;
}

/**
 * Coupe le corps de `org` le long du segment. `mucus` : le mucus laissé par la plaie (1 par défaut). `tMax` : seules
 * les cellules dont la projection sur le segment est avant tMax sont coupées (t*, projectionCoeur : la coupe s'arrête en
 * deçà d'un cœur, qu'elle ne coupe jamais ; Infinity par défaut : tout le segment).
 * @returns le nombre de cellules détruites.
 */
export function couperSegment(monde, org, x0, y0, x1, y1, rayon = org.P.rayonCoupe, mucus = 1, tMax = Infinity) {
  const L = monde.L, liste = org.liste, dx = x1 - x0, dy = y1 - y0, L2 = dx * dx + dy * dy, r2 = rayon * rayon;
  // (les cellules coupées sont rangées dans monde.travail.coupees, pour la cicatrice, quand les coupes sont installées)
  const coupees = monde.travail && monde.travail.coupees ? monde.travail.coupees : null;
  let tues = 0;
  // à rebours : une cellule retirée est remplacée à sa place par la dernière de la liste, déjà vue
  for (let a = org.n - 1; a >= 0; a--) {
    const i = liste[a];
    projeter(i, L, x0, y0, dx, dy, L2, PROJECTION);
    if (PROJECTION[1] > r2 || !(PROJECTION[0] < tMax)) continue;
    if (coupees !== null) coupees[tues] = i;
    mourirAuSol(monde, org, i, mucus); tues++;
  }
  // le tic de la dernière coupe qui a ôté des cellules : une séparation qu'elle cause garde la règle écrite (coeur.js,
  // composerCorps : le cœur reste dans son morceau, même petit)
  if (tues > 0) org.etat.ticCoupe = monde.tic;
  return tues;
}


// ---------------------------------------------------------------- les coupes du J2 (cahier du jalon 2, § 3.10.3)

/** Bornes de la règle : en unités du chanfrein 5-7 (une cellule : 5), et en tics. */
export const COUPE = Object.freeze({ acceptation: 10, cicatrice: 15, dureeCicatrice: 360, lectureCicatrice: 1800, immobilisation: 180, pouls: 60, entaille: 0.5 });
const LOIN = 0x3fffffff;

/**
 * Tableaux de travail des coupes (appelée par installerRegles, avant la chauffe) et crochet de décès : le drapeau entaillee
 * d'une arête tombe avec elle (le champ n'est pas « vivant » : retirer() ne le remet pas à 0).
 */
export function installerCoupes(monde) {
  const N = monde.N, T = monde.travail;
  T.coupees = new Int32Array(N);
  T.bDist = new Int32Array(N).fill(LOIN); T.bTouchees = new Int32Array(N); T.bCompte = new Int32Array(1);
  installerCoups(monde);   // (décision 194 d)
  auDeces(monde, tomberEntailles);
}

function tomberEntailles(monde, org, i) {
  const t = monde.entaillee; if (t === undefined) return;
  const voisin = monde.voisin;
  for (let d = 0; d < 8; d++) t[(d & 1 ? 4 * (i + voisin[d]) : 4 * i) + (d >> 1)] = 0;
}

/**
 * Recherche bornée du § 0 (chanfrein 5-7, pas nominaux) depuis les sources T.bTouchees[0..nS − 1] (distance 0), jusqu'à
 * `limite` : les murs et les cellules vivantes bloquent, sauf celles de l'organisme `cible` (> 0), qui reçoivent leur
 * distance sans la transmettre ; une diagonale dont une cellule de coin bloque est fermée. Remplit T.bDist sur les
 * cellules touchées (T.bTouchees, leur nombre dans T.bCompte[0]) ; relâchements répétés jusqu'au point fixe (la zone est
 * petite : 3 cellules au plus). effacerBorne remet T.bDist à LOIN.
 */
function chercherBorne(monde, T, nS, limite, cible) {
  const { voisin, pasX, pasY, mur, proprio } = monde, dist = T.bDist, tou = T.bTouchees, N = proprio.length;
  let n = 0;
  for (let s = 0; s < nS; s++) { const i = tou[s]; if (dist[i] === LOIN) tou[n++] = i; dist[i] = 0; }
  for (let change = true; change;) {
    change = false;
    for (let a = 0; a < n; a++) {
      const i = tou[a], di = dist[i];
      if (di !== 0 && proprio[i] !== 0) continue;   // une cellule de la cible reçoit sans transmettre
      for (let d = 0; d < 8; d++) {
        const nd = di + (d < 4 ? 5 : 7); if (nd > limite) continue;
        // (J2-43 b, décision 172 c) hors de la maille, rien : la portée de la Lame part de murs du bord, et une lecture hors d'un tableau désoptimise
        const j = i + voisin[d]; if (j < 0 || j >= N) continue;
        const pj = proprio[j];
        if (mur[j] || (pj !== 0 && pj !== cible)) continue;
        if (d >= 4) {
          const ca = i + pasX[d], cb = i + pasY[d]; if (ca < 0 || cb < 0 || ca >= N || cb >= N) continue;
          const pa = proprio[ca], pb = proprio[cb]; if (mur[ca] || mur[cb] || (pa !== 0 && pa !== cible) || (pb !== 0 && pb !== cible)) continue;
        }
        if (nd < dist[j]) { if (dist[j] === LOIN) tou[n++] = j; dist[j] = nd; change = true; }
      }
    }
  }
  T.bCompte[0] = n;
  return n;
}
function effacerBorne(T) { const n = T.bCompte[0], tou = T.bTouchees, dist = T.bDist; for (let a = 0; a < n; a++) dist[tou[a]] = LOIN; T.bCompte[0] = 0; }

/** (x, y) est-il un point de la maille ? (comme pour ta coupe : commandes.js) */
function pointDe(monde, x, y) { return typeof x === 'number' && typeof y === 'number' && x >= 0 && y >= 0 && x <= monde.L - 1 && y <= monde.H - 1; }

/**
 * La case i est-elle à ≤ 2 cellules (distance du § 0, COUPE.acceptation = 10) d'une cellule vivante de o ? À cette portée, la recherche bornée du § 0 ne trouve que
 * ce que trouvent deux pas droits, le second depuis une case libre : un pas en diagonale (7) veut ses deux coins ouverts, et passe donc aussi par l'un d'eux (10).
 * (Décision 189 e : la réponse se lit ici sur les voisines, la même case par case ; forme d'avant : chercherBorne depuis i, et la trame, qui juge à chaque tic
 * toutes les cases autour du corps du joueur, champ 53, y passait un quart de milliseconde en mêlée.)
 */
function boutPres(monde, o, i) {
  const { voisin, mur, proprio } = monde, N = proprio.length;
  if (proprio[i] === o) return true;
  for (let d = 0; d < 4; d++) {
    const j = i + voisin[d]; if (j < 0 || j >= N || mur[j]) continue;
    if (proprio[j] === o) return true;
    if (proprio[j] !== 0) continue;
    for (let e = 0; e < 4; e++) { const k = j + voisin[e]; if (k >= 0 && k < N && !mur[k] && proprio[k] === o) return true; }
  }
  return false;
}

/** (Décision 172 c) La case i d'un trait de `org` suffit-elle à le faire accepter ? `bout` : l'une de ses deux extrémités. La règle (acceptee) et la
 * zone que l'écran éclaire (porteeLame) n'ont que ce juge. */
function caseAcceptee(monde, org, i, bout) {
  return monde.territoire[i] === org.id || org.couloir[i] !== 0 || ((bout || !monde.mur[i]) && boutPres(monde, org.id, i));
}
/** Le trait de `o` est-il lu d'un bout à l'autre (décision 157 g) ? Sinon ses deux bouts seulement. */
const toutLeTrait = (monde, o) => o === 1 && monde.etatJ2.lieu.pousseChoisie === 1;

/**
 * Acceptation (point 1) : le segment passe à ≤ 2 cellules de o, ou dans son territoire, ou dans un couloir de Morsure de o ; ses
 * cases sont lues d'un bout à l'autre, par demi-pas. (Décision 157 g du J3, pour le joueur d'un lieu qui donne `pousseChoisie` ;
 * absente, et pour les rivales, la règle d'avant : ses deux bouts seulement, et les journaux gelés se rejouent au bit près. Un
 * segment parti de o coupait déjà n'importe où : la portée ne grandit pas. Elle ne rétrécit pas non plus : un mur entre les deux
 * bouts n'est pas lu, un bout sur un mur l'est comme avant, sinon le trait posé d'un mur à l'autre d'une brèche se perd.)
 * (Décision 224 a du J3) Accepté, le trait de ce joueur-là ne coupe que là où il porte : coupeEtrangere le raccourcit (MORCEAU).
 */
function acceptee(monde, org, c) {
  const L = monde.L, o = org.id, n = Math.max(1, Math.ceil(2 * Math.max(Math.abs(c.x1 - c.x0), Math.abs(c.y1 - c.y0))));
  const pas = toutLeTrait(monde, o) ? 1 : n;
  let avant = -1;
  for (let s = 0; s <= n; s += pas) {
    const x = c.x0 + (c.x1 - c.x0) * s / n, y = c.y0 + (c.y1 - c.y0) * s / n, i = Math.round(y) * L + Math.round(x);
    const bout = s === 0 || s === n;
    if (i === avant && !bout) continue;
    avant = i;
    if (caseAcceptee(monde, org, i, bout)) return true;
  }
  return false;
}

/**
 * (Décision 172 c, point 2) Où un trait de `org` chez une rivale est accepté à cet instant : dans `sortie` (N octets), pour chaque case, PL_TRAIT si
 * un trait qui y passe suffit, PL_BOUT si un trait qui y commence ou y finit suffit, PL_BRAS dans un couloir de Morsure de `org`. Écrite dans la
 * trame du joueur (champ 53) par le juge même de l'acceptation (caseAcceptee) ; rien n'y change de l'état. Une case hors du territoire et des couloirs
 * n'est acceptée qu'à deux pas droits d'une cellule de `org` : seules celles-là se jugent, une fois chacune (ECARTEE tant que dure le calcul).
 */
const ECARTEE = 128, AUTOUR = (COUPE.acceptation / 5) | 0;
export function porteeLame(monde, org, sortie) {
  const { L, H, mur, territoire } = monde, o = org.id, couloir = org.couloir, liste = org.liste, nb = org.n, N = L * H;
  const chez = PL_BOUT | (toutLeTrait(monde, o) ? PL_TRAIT : 0), ecartees = monde.travail.bTouchees;
  sortie.fill(0);
  for (let i = 0; i < N; i++) if (territoire[i] === o || couloir[i] !== 0) sortie[i] = couloir[i] !== 0 ? chez | PL_BRAS : chez;
  // (chaque écriture qui suit se fait à chaque tic, qu'elle change la case ou non : une écriture qui n'arrive qu'au bout de mille tics désoptimise la
  // fonction, J2-43 b ; la dernière boucle passe donc une fois au moins, sur une case déjà jugée, dont elle ne change rien)
  for (let a = 0; a < nb; a++) { const i = liste[a], v = sortie[i]; sortie[i] = v !== 0 ? v : chez; }
  let n = 0;
  for (let a = 0; a < nb; a++) {
    const c = liste[a], x = c % L, y = (c / L) | 0;
    for (let j = y > AUTOUR ? y - AUTOUR : 0; j <= y + AUTOUR && j < H; j++) {
      const w = AUTOUR - (j < y ? y - j : j - y), fin = j * L + (x + w < L ? x + w : L - 1);
      for (let i = j * L + (x > w ? x - w : 0); i <= fin; i++) {
        if (sortie[i] !== 0) continue;
        const v = caseAcceptee(monde, org, i, true) ? (mur[i] ? PL_BOUT : chez) : ECARTEE;
        sortie[i] = v; ecartees[n] = i; n += v === ECARTEE ? 1 : 0;
      }
    }
  }
  for (let a = 0; a === 0 || a < n; a++) { const i = ecartees[a]; sortie[i] = sortie[i] & ~ECARTEE; }
}

/** Le segment (ax, ay)–(bx, by) croise-t-il le segment (cx, cy)–(dx, dy) ? Rend le paramètre t sur le premier, ou -1. */
function croisement(ax, ay, bx, by, cx, cy, dx, dy) {
  const rx = bx - ax, ry = by - ay, sx = dx - cx, sy = dy - cy, den = rx * sy - ry * sx;
  if (den === 0) return -1;
  const t = ((cx - ax) * sy - (cy - ay) * sx) / den, u = ((cx - ax) * ry - (cy - ay) * rx) / den;
  return t >= 0 && t <= 1 && u >= 0 && u <= 1 ? t : -1;
}

/** La cellule i est-elle dans le rectangle de la brèche r (bornes comprises) ? */
function dansBreche(monde, r, i) { const x = i % monde.L, y = (i / monde.L) | 0; return x >= r.x0 && x <= r.x1 && y >= r.y0 && y <= r.y1; }

/**
 * Cicatrice (toute coupe) : aucune naissance à ≤ 3 cellules (distance du § 0 ; murs et cellules vivantes bloquants) des
 * cellules coupées T.coupees[0..n − 1] pendant 360 tics. Champ cicatrice : la fin, modulo 65 536 (0 : aucune ; une fin
 * de 0 s'écrit 1). Une ligne de etatJ2.cicatrices (16, pour la trame) remplace la plus ancienne : centre et rayon du
 * cercle qui couvre la zone.
 */
export function cicatriser(monde, n) {
  const T = monde.travail; if (n <= 0 || !T.coupees || !monde.cicatrice) return;
  const fin = monde.tic + COUPE.dureeCicatrice, fin16 = (fin & 0xffff) || 1, L = monde.L;
  let xmin = Infinity, xmax = -Infinity, ymin = Infinity, ymax = -Infinity;
  for (let a = 0; a < n; a++) {
    const i = T.coupees[a]; T.bTouchees[a] = i;
    const x = i % L, y = (i / L) | 0;
    if (x < xmin) xmin = x; if (x > xmax) xmax = x; if (y < ymin) ymin = y; if (y > ymax) ymax = y;
  }
  const m = chercherBorne(monde, T, n, COUPE.cicatrice, 0), cic = monde.cicatrice;
  for (let a = 0; a < m; a++) cic[T.bTouchees[a]] = fin16;
  effacerBorne(T);
  const lignes = monde.etatJ2 ? monde.etatJ2.cicatrices : null; if (!lignes) return;
  let k = 0;
  for (let a = 1; a < lignes.length; a++) if (lignes[a].fin < lignes[k].fin) k = a;
  const l = lignes[k], hx = (xmax - xmin) / 2, hy = (ymax - ymin) / 2;
  l.fin = fin; l.x = (xmin + xmax) / 2; l.y = (ymin + ymax) / 2; l.rayon = Math.sqrt(hx * hx + hy * hy) + COUPE.cicatrice / 5;
}

/** La fin `c` lue au champ cicatrice ferme-t-elle encore la cellule au tic `tic` ? 1 ou 0, sans branche ; ce que la règle et la trame demandent toutes deux. */
export function enPlaie(c, tic) { const reste = (c - tic) & 0xffff; return (c !== 0 ? 1 : 0) & (reste > 0 ? 1 : 0) & (reste <= COUPE.lectureCicatrice ? 1 : 0); }

/**
 * (Décision 185) Ajoute PL_PLAIE dans `sortie` (champ 53) à chaque pointe de `org` qui vise une cellule où sa plaie refuse une naissance : la pointe et sa visée sont
 * celles que lit la croissance (croissance.js, demander), la plaie celle de naissanceCicatrice. Lit l'état sans y écrire : une plaie finie n'est pas effacée ici.
 */
export function plaiesVisees(monde, org, sortie) {
  const { front, bdir, voisin, cicatrice, tic } = monde, liste = org.liste, n = org.n;
  for (let a = 0; a < n; a++) {
    const i = liste[a], d = bdir[i], vise = (front[i] === 1 ? 1 : 0) & (d < 8 ? 1 : 0);
    sortie[i] |= PL_PLAIE * (vise & enPlaie(cicatrice[i + voisin[d & 7]], tic));
  }
}

/**
 * (Décision 211-5) Ajoute PL_SOL_EN_PLAIE dans `sortie` (champ 53) à chaque cellule où une plaie refuse une naissance, qu'une pointe la vise ou non : un bras qui ne pousse plus n'a pas de
 * pointe. Rien à lire tant qu'aucune plaie n'est ouverte (etatJ2.cicatrices garde les seize dernières). N'écrit pas l'état.
 */
export function solEnPlaie(monde, sortie) {
  const lignes = monde.etatJ2 ? monde.etatJ2.cicatrices : null, { cicatrice, tic, N } = monde; if (!lignes) return;
  let vive = false; for (let a = 0; a < lignes.length; a++) vive = vive || lignes[a].fin > tic;
  if (vive) for (let i = 0; i < N; i++) sortie[i] |= PL_SOL_EN_PLAIE * enPlaie(cicatrice[i], tic);
}

/**
 * Point d'appel naissancePermise (appels.js) : la cellule i peut-elle naître, pour tout organisme ? Non pendant sa
 * cicatrice : 0 < (fin − tic) mod 65 536 ≤ 1 800 (lectureCicatrice : une ronde ; avant la décision 89 a, ≤ 360, la durée
 * des coupes, qui ne lisait pas la cicatrice de 600 tics de la lampe qui brûle). Une fin passée est effacée à la lecture
 * (le champ revient à 0).
 */
export function naissanceCicatrice(monde, o, i) {
  void o;
  const c = monde.cicatrice[i]; if (c === 0) return true;
  if (enPlaie(c, monde.tic) === 1) return false;
  monde.cicatrice[i] = 0;
  return true;
}

/**
 * `{ type : 'couper', org, x0, y0, x1, y1, cible }`, cible ≠ org : la coupe étrangère sur l'organisme cible (§ 3.10.3),
 * appelée par commandes.js, notion coupe ouverte et organisme valide. Dans l'ordre : cible (refus 18), coordonnées (5),
 * acceptation (11), jeton libre (2), verrou d'une rivale (6, une coupe étrangère par pouls : etatJ2.derniereCoupe garde le
 * pouls, ⌊tic/60⌋) ; puis l'entaille ou la coupe, la matière au sol, les drapeaux de la brèche, l'Humeur, la cicatrice et
 * le jeton immobilisé 180 tics (cause 2).
 */
export function couperEtranger(monde, c) { coupeEtrangere(monde, c, false); }
/** (Décision 224 a) La même sans que la portée arrête le trait du joueur : la règle d'avant, pour rejouer une partie jouée sous elle (tests/aides/rejeu-neuf.mjs). Aucune commande n'y mène. */
export function couperSansPortee(monde, c) { coupeEtrangere(monde, c, false, -1, false); }

/**
 * La coupe du gué du Lichen (partie 2 § 2.3, lot R3) : « une règle du lieu, pas une commande ». La coupe étrangère de
 * couperEtranger, sans l'acceptation (décision 104 d) ; appelée par la seule échéance de la garde du gué
 * (rivales/rivale.js), jamais par la file des commandes : aucun champ de l'objet `c` ne l'ouvre (contre-r3.md, M1 ;
 * avant, un champ `gue` de la commande sautait l'acceptation, et toute commande couper pouvait le porter).
 * Décision 104 (a), lot R34b : `e` = −1, la coupe du segment, sans l'entaille du J2 (point 5 de couperEtranger) ; `e` ≥ 0,
 * l'entaille de la seule arête e (D/2), si elle est encore au joueur visé, non entaillée et en deçà de t* (le milieu du
 * segment, t = 0,5) ; sinon, la coupe. (Forme d'avant, lot R3 : la coupe étrangère entière, l'entaille du J2 comprise.)
 */
export function couperDuGue(monde, c, e = -1) { coupeEtrangere(monde, c, true, e); }

const MORCEAU = new Float64Array(6);
// la coupe étrangère ; `regleDuLieu` (vrai pour la seule coupe du gué) la dispense de l'acceptation et de l'entaille du
// J2 ; `eGue` : l'arête qu'entaille la coupe du gué (−1 : aucune, la coupe) ; `bornee` : le trait du joueur s'arrête à sa portée (224 a)
function coupeEtrangere(monde, c, regleDuLieu, eGue = -1, bornee = !regleDuLieu) {
  const O = monde.organismes, org = O[c.org], o = org.id, q = c.cible, T = monde.travail;
  if (!(Number.isInteger(q) && q >= 1 && q < O.length && q !== o && O[q].n > 0)) { refuser(monde, c, o, 'cible invalide'); return; }
  const L = monde.L; let { x0, y0, x1, y1 } = c;
  if (!(pointDe(monde, x0, y0) && pointDe(monde, x1, y1))) { refuser(monde, c, o, 'coordonnées invalides'); return; }
  if (!regleDuLieu && !acceptee(monde, org, c)) { refuser(monde, c, o, 'hors territoire'); return; }
  const j = jetonDans(org, LIBRE);
  if (j < 0) { refuser(monde, c, o, 'aucun jeton'); return; }
  const pouls = Math.floor(monde.tic / COUPE.pouls), E2 = org.etatJ2;
  if (!org.joueur && E2.derniereCoupe === pouls) { refuser(monde, c, o, 'verrou'); return; }
  // (décision 224 a) la Lame du joueur s'arrête où s'arrête sa portée : la part du trait qui suit ne coupe pas, et le trait n'est pas refusé pour autant ; entier, il garde ses points
  if (bornee && toutLeTrait(monde, o) && morceauAPortee(x0, y0, x1, y1, L, i => caseAcceptee(monde, org, i, true), MORCEAU) && (MORCEAU[4] > 0 || MORCEAU[5] < 1)) {
    x0 = MORCEAU[0]; y0 = MORCEAU[1]; x1 = MORCEAU[2]; y1 = MORCEAU[3];
  }
  const cib = O[q], tStar = projectionCoeur(monde, cib, x0, y0, x1, y1), partiel = tStar <= 1 ? 1 : 0, arretant = COEUR_ARRETANT[0];
  const breche = org.joueur && cib.etatJ2.souche === 2 && monde.etatJ2.lieu.breche ? monde.etatJ2.lieu.breche : null;
  // point 5 : les arêtes de q de D ≥ 0,5·Dmax que le segment croise avant t*
  const D = monde.D, ent = monde.entaillee, liste = cib.liste, proprio = monde.proprio, voisin = monde.voisin;
  const seuil = COUPE.entaille * cib.P.Dmax;
  let aEntailler = 0;
  if (regleDuLieu) {
    // la coupe du gué (décision 104 a) : l'entaille de la seule arête visée, ou la coupe
    if (eGue >= 0) {
      const i = eGue >> 2, nb = i + voisin[2 * (eGue & 3)];
      if (proprio[i] === q && proprio[nb] === q && ent[eGue] === 0 && 0.5 < tStar) {
        D[eGue] /= 2; ent[eGue] = 1; aEntailler = 1;
        publier(monde, 'entaille', { org: q, cellule: i, attaquant: o });
      }
    }
  } else for (let pass = 0; pass < 2; pass++) {
    for (let a = 0; a < cib.n; a++) {
      const i = liste[a], xi = i % L, yi = (i / L) | 0;
      for (let k = 0; k < 4; k++) {
        const e = 4 * i + k, nb = i + voisin[2 * k];
        if (proprio[nb] !== q || D[e] < seuil || ent[e] !== 0) continue;
        const t = croisement(x0, y0, x1, y1, xi, yi, nb % L, (nb / L) | 0);
        if (t < 0 || !(t < tStar)) continue;
        if (pass === 0) { aEntailler++; continue; }
        D[e] /= 2; ent[e] = 1;
        publier(monde, 'entaille', { org: q, cellule: i, attaquant: o });
        if (breche !== null && (dansBreche(monde, breche, i) || dansBreche(monde, breche, nb))) monde.etatJ2.brecheE = 1;
      }
    }
    if (aEntailler === 0) break;
  }
  // (décision 194 d : ce que cette coupe du joueur prend aux cœurs de la rivale visée, lu juste avant et juste après ; coups.js)
  const releve = org.joueur && avantCoupe(monde, cib);
  let cellules = 0;
  if (aEntailler === 0) {
    // drapeau C : une cellule ôtée par ce coup porte une arête de q dont une cellule est dans le rectangle
    if (breche !== null) {
      const dx = x1 - x0, dy = y1 - y0, L2 = dx * dx + dy * dy, r2 = cib.P.rayonCoupe * cib.P.rayonCoupe;
      for (let a = 0; a < cib.n && monde.etatJ2.brecheC === 0; a++) {
        const i = liste[a];
        projeter(i, L, x0, y0, dx, dy, L2, PROJECTION);
        if (PROJECTION[1] > r2 || !(PROJECTION[0] < tStar)) continue;
        for (let d = 0; d < 8; d++) {
          const nb = i + voisin[d];
          if (proprio[nb] === q && (dansBreche(monde, breche, i) || dansBreche(monde, breche, nb))) { monde.etatJ2.brecheC = 1; break; }
        }
      }
    }
    // (décision 45 : le S des cellules qu'une coupe du joueur ôte à une rivale, ses détritus, compte à la prise de la
    // rivale, § 3.10.6)
    const d0 = cib.etat.cumul.detritus[0];
    causeMort(monde, CAUSES_RUPTURE.coupeEtrangere);   // (sprint S1, § 2.16 : la cause d'une rupture du joueur)
    cellules = couperSegment(monde, cib, x0, y0, x1, y1, cib.P.rayonCoupe, 1, tStar);
    causeMort(monde, 0);
    // (décision 101 e du J3, lot R5 : à l'indice de qui coupe, joueur ou rivale ; forme d'avant : « if (org.joueur &&
    // !cib.joueur) cib.etatJ2.prise += … », le joueur seul)
    if (!cib.joueur) cib.etatJ2.prise[o] += cib.etat.cumul.detritus[0] - d0;
    publier(monde, 'coupe', { org: q, cellules, x0, y0, x1, y1, partiel, attaquant: o });
    cicatriser(monde, cellules);
  }
  if (releve) apresCoupe(monde, cib, cellules);
  if (org.joueur && !cib.joueur) changerHumeur(monde, q, HUMEUR.coupe, 'coupe');
  // (lot R7, partie 2 § 3.5 : une coupe du joueur sur une rivale sous Pacte n'est pas refusée ; elle rompt le Pacte,
  // après l'Humeur de la coupe)
  if (org.joueur) rompreSiPacte(monde, o, q);
  // un choc de coupe étrangère pour l'Horloge interne de la cible (lot E1 du J3, partie 3 § 2.2 ; entaille ou coupe) : la
  // zone, le rectangle du segment élargi du rayon de coupe
  const rc = Math.ceil(cib.P.rayonCoupe);
  chocSubi(monde, q, CHOCS.coupe, Math.floor(x0 < x1 ? x0 : x1) - rc, Math.floor(y0 < y1 ? y0 : y1) - rc, Math.ceil(x0 > x1 ? x0 : x1) + rc, Math.ceil(y0 > y1 ? y0 : y1) + rc);
  payerCoupe(monde, org);
  if (aEntailler === 0 && partiel === 1 && cellules === 0) refuser(monde, c, o, 'cœur', arretant);   // (décision 260 a, 5) arrêtée au bord du cœur après avoir tranché, elle a réussi
}

/**
 * Point 2 de couperEtranger : ce que coûte une coupe étrangère à `org`, un jeton libre immobilisé 180 tics (cause 2), et, pour une rivale, la coupe de son pouls. Rend le tic où ce délai finit.
 * (Décision 215 d) Une coupe annoncée puis parée coûte la même chose (rivales/rivale.js, suivreAnnonces).
 */
export function payerCoupe(monde, org) {
  const E2 = org.etatJ2, j = jetonDans(org, LIBRE), fin = monde.tic + COUPE.immobilisation;
  if (j >= 0) { const jeton = org.etat.jetons[j]; jeton.etat = IMMOBILISE; jeton.fin = fin; E2.jetons[j].cause = 2; E2.jetons[j].fin = fin; }
  if (!org.joueur) E2.derniereCoupe = Math.floor(monde.tic / COUPE.pouls);
  return fin;
}
