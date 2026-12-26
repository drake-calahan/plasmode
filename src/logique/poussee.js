// PLASMODE v2 — la Poussée (cahier du jalon 2, § 3.10.4 ; lot 0a, tâche 5).
// `pousser { org, epingle }` : l'épingle doit être de org (refus 7), un jeton libre est immobilisé 60 tics, cause Poussée
// (refus 2), une seule Poussée par organisme à la fois (refus 6, verrou), et le trésor S du cœur doit valoir au moins 1 S
// (refus 17, « trésor vide », Choix du cahier) ; pour le joueur, au moins `tresorMinJoueur`, la donnée du lieu, s'il la donne
// (5 S à l'acte I ; sprint S1, docs/v2/s1/SPEC.md § 2.15, décision 151 i) : tresorMinPoussee ci-dessous. Le cœur est le cœur non provisoire de org dont le corps est le plus proche
// de l'épingle (distance du § 0 à vol d'oiseau, 5·max + 2·min ; départage par rang). q0 = min(40 ; trésor S) passe du
// trésor à la ligne etatJ2.poussees de l'organisme { org, coeur, epingle, reste, fin : tic + 60 }. À chaque tic jusqu'à fin,
// q = reste/(fin − tic) quitte reste et va au stock de la cellule du cœur (point d'appel versementPoussee : rhs += q/dt).
// Jusqu'à fin, hK = 0 pour ce cœur (transport.js, coeurPousse) et gd × 3 pour les pointes dont la cible la plus proche est
// l'épingle (point d'appel pointsPointe, cible −1 ; **Choix** de ce lot, au directeur : gd est le terme d'attrait des
// intentions dans la note d'une voisine, pointes.js). reste compte dans les trésors de l'invariant (corps.js, bilan.js).

import { publier } from './monde.js';
import { jetonDans, rangEpingle, LIBRE, IMMOBILISE, CAUSE_POUSSEE, TYPE_MORSURE, TYPE_TENIR, TYPE_RELIER, attireTenir } from './intention.js';
import { refuser } from './commandes.js';
import { fluxOuvert } from './coeur.js';
import { placeJeu } from './evolution/regles-propres.js';
import { PC } from './evolution/alleles.js';

/** Bornes de la règle : quantité au plus (S), durée (tics), facteur de gd. */
export const POUSSEE = Object.freeze({ quantite: 40, duree: 60, facteur: 3, tresorMin: 1 });

/**
 * Le trésor S qu'il faut au cœur de l'organisme o pour pousser : `tresorMinJoueur` du lieu pour le joueur (organisme 1),
 * si le lieu la donne ; 1 S sinon, et toujours pour une rivale et pour le raid de Carmin (S1, § 2.15).
 */
export function tresorMinPoussee(monde, o) {
  const v = o === 1 ? monde.etatJ2.lieu.tresorMinJoueur : undefined;
  return v === undefined ? POUSSEE.tresorMin : v;
}

/** La ligne de Poussée active de l'organisme o (tic < fin), ou null. */
export function poussee(monde, o) {
  const L = monde.etatJ2.poussees, tic = monde.tic;
  for (let a = 0; a < L.length; a++) { const p = L[a]; if (p.org === o && tic < p.fin) return p; }
  return null;
}

/** Le rang du cœur de o sous Poussée (hK = 0), -1 sinon (transport.js ; sans allocation). */
export function coeurPousse(monde, o) {
  const J = monde.etatJ2; if (!J) return -1;
  const L = J.poussees, tic = monde.tic;
  for (let a = 0; a < L.length; a++) { const p = L[a]; if (p.org === o && tic < p.fin) return p.coeur; }
  return -1;
}

/** Distance du chanfrein 5-7 en forme close (une cellule droite : 5, une diagonale : 7 ; § 0 du modèle). */
export const chanfrein = (dx, dy) => { dx = dx < 0 ? -dx : dx; dy = dy < 0 ? -dy : dy; return dx > dy ? 5 * dx + 2 * dy : 5 * dy + 2 * dx; };

/** Le cœur non provisoire de org dont le corps est le plus proche de (x, y), -1 si aucun. */
export function coeurPlusProche(monde, org, x, y) {
  const coeurs = org.etat.coeurs, L = monde.L, corps = monde.corps, liste = org.liste;
  let meilleur = -1, dMin = Infinity;
  for (let h = 0; h < coeurs.length; h++) {
    const H = coeurs[h], c = H.cellule;
    if (H.provisoire === 1 || c < 0 || monde.proprio[c] !== org.id) continue;
    const lab = corps[c];
    let d = chanfrein(c % L - x, ((c / L) | 0) - y);
    if (lab !== 0) for (let a = 0; a < org.n; a++) { const i = liste[a]; if (corps[i] === lab) { const e = chanfrein(i % L - x, ((i / L) | 0) - y); if (e < d) d = e; } }
    if (d < dMin) { dMin = d; meilleur = h; }
  }
  return meilleur;
}

/** Étape 2 : `{ type : 'pousser', org, epingle }`, notion poussee ouverte et organisme valide (commandes.js). */
/**
 * (lot R9 du J3, partie 2 § 2.8) `quantiteRaid` > 0 : la Poussée d'un raid de Carmin (rivales/carmin.js, avancerRaid), de
 * min(quantiteRaid ; trésor S) au lieu de la place `poussee` du jeu ; la durée et le facteur sont gardés. 0 (défaut, la
 * commande) : la règle d'avant.
 */
export function pousser(monde, c, quantiteRaid = 0) {
  const org = monde.organismes[c.org], o = org.id;
  const r = Number.isInteger(c.epingle) ? rangEpingle(org, c.epingle) : -1;
  if (r < 0 || org.etat.intentions[r].type === TYPE_MORSURE || tientCorps(monde, org.etat.intentions[r])) { refuser(monde, c, o, 'intention inconnue'); return; }
  const j = jetonDans(org, LIBRE);
  if (j < 0) { refuser(monde, c, o, 'aucun jeton'); return; }
  if (poussee(monde, o) !== null) { refuser(monde, c, o, 'verrou'); return; }
  const e = org.etat.intentions[r], h = coeurPlusProche(monde, org, e.x, e.y);
  if (h < 0) { refuser(monde, c, o, 'invalide'); return; }
  const H = org.etat.coeurs[h];
  if (!(H.tresor[0] >= tresorMinPoussee(monde, o))) { refuser(monde, c, o, 'trésor vide'); return; }
  // la ligne de l'organisme : la sienne, ou la première libre (une seule Poussée par organisme)
  const L = monde.etatJ2.poussees;
  let p = null;
  for (let a = 0; a < L.length && p === null; a++) if (L[a].org === o) p = L[a];
  for (let a = 0; a < L.length && p === null; a++) if (L[a].org === 0 || L[a].fin <= monde.tic) p = L[a];
  if (p === null) { refuser(monde, c, o, 'verrou'); return; }
  // (Trésor gonflé, lot E1b du J3 : au plus la place `poussee` du jeu de la cellule du cœur, 60 S ; 40 S sauvage)
  const qMax = placeJeu(monde, org, H.cellule, PC.poussee);
  // (lot R9 : la Poussée d'un raid prend min(quantiteRaid ; trésor S) ; la ligne d'avant, gardée pour le motif T2 de
  // mutations-e1 : « const q0 = H.tresor[0] < qMax ? H.tresor[0] : qMax, … »)
  const qPoussee = quantiteRaid > 0 ? quantiteRaid : qMax;
  const q0 = H.tresor[0] < qPoussee ? H.tresor[0] : qPoussee, fin = monde.tic + POUSSEE.duree;
  H.tresor[0] -= q0;
  org.etatJ2.accusFlux.depense += q0 * fluxOuvert(monde);   // J2-23 : la dépense, jusqu'à l'issue du lieu
  p.org = o; p.coeur = h; p.epingle = e.n; p.reste = q0; p.fin = fin;
  const jeton = org.etat.jetons[j]; jeton.etat = IMMOBILISE; jeton.fin = fin;
  org.etatJ2.jetons[j].cause = CAUSE_POUSSEE; org.etatJ2.jetons[j].fin = fin;
  publier(monde, 'poussee', { org: o, coeur: h, epingle: e.n, quantite: q0, fin });
}

/**
 * Point d'appel versementPoussee (transport.js, nutriment 0) : q = reste/(fin − tic) de la Poussée active de
 * l'organisme du système va au stock de la cellule de son cœur (rhs += q/dt) ; une ligne finie (tic ≥ fin) est remise à
 * sa valeur de chargement.
 */
export function versementPoussee(monde, rhs) {
  const sys = monde.travail.systeme, o = sys.o, L = monde.etatJ2.poussees, tic = monde.tic;
  for (let a = 0; a < L.length; a++) {
    const p = L[a];
    if (p.org !== o) continue;
    if (tic >= p.fin) { p.org = 0; p.coeur = -1; p.epingle = -1; p.reste = 0; p.fin = -1; continue; }
    const org = monde.organismes[o], H = org.etat.coeurs[p.coeur], c = H === undefined ? -1 : H.cellule;
    if (c < 0 || monde.proprio[c] !== o) continue;
    if (G.AU_BOUT && (o === 1 || G.AU_BOUT === 2)) { auBout(monde, org, p); if (tic === p.fin - 1 && p.reste > 0) { H.tresor[0] += p.reste; p.reste = 0; } continue; }
    const q = p.reste / (p.fin - tic);
    const a2 = monde.pos[c], V = monde.travail.verse;
    rhs[a2] += q / monde.dt; p.reste -= q; V[0] = a2; V[1] = q;
  }
}

// une épingle Tenir posée sur le corps n'attire pas : elle ne se pousse pas (S1, § 2.7)
function tientCorps(monde, e) { return e.type === TYPE_TENIR && !attireTenir(monde, e); }

/**
 * Facteur de gd (pointsPointe, cible −1) pour la pointe i de o : 3 si o a une Poussée active et que la cible la plus
 * proche de i (à vol d'oiseau, distance du § 0 ; départage par rang des épingles) est son épingle, 1 sinon. Un Relier attire par
 * ses deux bouts (158 d du J3) : le plus proche des deux compte.
 */
export function facteurPoussee(monde, o, i) {
  const p = poussee(monde, o); if (p === null) return 1;
  const liste = monde.organismes[o].etat.intentions, L = monde.L, x = i % L, y = (i / L) | 0;
  let best = -1, dMin = Infinity;
  for (let a = 0; a < liste.length; a++) {
    const e = liste[a]; if (e.type === TYPE_MORSURE || tientCorps(monde, e)) continue;
    let d = chanfrein(e.x - x, e.y - y);
    if (e.type === TYPE_RELIER) { const d2 = chanfrein(e.x2 - x, e.y2 - y); if (d2 < d) d = d2; }
    if (d < dMin) { dMin = d; best = e.n; }
  }
  return best === p.epingle ? POUSSEE.facteur : 1;
}

const G = globalThis.PROTO ??= { AU_BOUT: Number(process.env.AU_BOUT ?? 0), TIENT: Number(process.env.TIENT ?? 0), TENU: Number(process.env.TENU ?? 0.5), CADENCE: Number(process.env.CADENCE ?? 4), GAIN: Number(process.env.GAIN ?? 1), EVITE: Number(process.env.EVITE ?? 0) };
// (prototype 5) la Poussée fait son chemin. Son budget : une cellule tous les CADENCE tics jusqu'à sa fin, au plus ce que son reste paie. Depuis toutes les
// cellules du corps qui tiennent à un cœur, par les cellules libres où l'organisme peut naître (ni mur, ni corps, ni cicatrice), on cherche, à ce budget
// au plus, la cellule qui finit le plus près de l'épingle (puis le chemin le plus court) ; la tête du chemin reçoit de quoi faire une cellule et la fait
// dessus. Rien de plus près que le corps d'au moins GAIN cellules : rien n'est payé. Le reste revient au trésor à la fin.
let DIST = null, FILE = null, AVANT = null; 
// (variante) une cellule au contact d'une rivale s'use : le chemin n'y passe pas
function touche(monde, id, j) { const L = monde.L; for (let v = 0; v < 8; v++) { const k = j + monde.voisin[v]; if (k >= 0 && k < monde.N && Math.abs(k % L - j % L) <= 1 && monde.proprio[k] !== 0 && monde.proprio[k] !== id) return true; } return false; }
function auBout(monde, org, p) {
  p.tete = -1; if ((p.fin - monde.tic) % G.CADENCE !== 0) return;
  const N = monde.N, L = monde.L, pin = org.etat.intentions.find(e => e.n === p.epingle); if (pin === undefined) return;
  if (DIST === null || DIST.length !== N) { DIST = new Int32Array(N); FILE = new Int32Array(N); AVANT = new Int32Array(N); } DIST.fill(-1);
  const P = monde.proprio, M = monde.mur, id = org.id, V = monde.voisin, X = monde.pasX, Y = monde.pasY, ok = monde.appels.naissancePermise, prix = org.P.composition[0] * org.P.mNeuve * 1.02;
  const loin = i => { const x = Math.abs(i % L - pin.x), y = Math.abs(((i / L) | 0) - pin.y); return 5 * Math.max(x, y) + 2 * Math.min(x, y); };
  const B = Math.min(Math.floor((p.fin - monde.tic) / G.CADENCE), Math.floor(p.reste / prix + 1e-6)); let t = 0, q = 0, dCorps = 1 << 30, best = -1, dB = 1 << 30; if (B < 1) return;
  for (let a = 0; a < org.n; a++) { const i = org.liste[a]; if (monde.tDelie[i] >= 0) continue; DIST[i] = 0; AVANT[i] = -1; FILE[q++] = i; const d = loin(i); if (d < dCorps) dCorps = d; }
  // (la file part des cellules les plus proches de l'épingle : à longueur égale, le chemin sort du bras qui y va)
  FILE.subarray(0, q).sort((a, b) => loin(a) - loin(b) || a - b);
  while (t < q) {
    const i = FILE[t++], di = DIST[i]; if (di >= B) break;
    for (let v = 0; v < 8; v++) {
      const j = i + V[v]; if (j < 0 || j >= N || M[j] || P[j] !== 0 || DIST[j] >= 0 || Math.abs(j % L - i % L) > 1) continue; const a = i + X[v], b = i + Y[v]; if (M[a] || M[b] || (P[a] !== 0 && P[a] !== id) || (P[b] !== 0 && P[b] !== id) || !ok(monde, id, j) || (G.EVITE && touche(monde, id, j))) continue;
      DIST[j] = di + 1; AVANT[j] = i; FILE[q++] = j; const d = loin(j); if (d < dB) { dB = d; best = j; }
    }
  }
  if (best < 0 || dB > dCorps - 5 * G.GAIN) return;
  let j = best, i = AVANT[j]; while (DIST[i] > 0) { j = i; i = AVANT[j]; }
  let d = -1; for (let v = 0; v < 8; v++) if (i + V[v] === j) d = v;
  const ch = monde.chantier[0], m = Math.max(0, prix - ch[i]); if (m > p.reste) return;
  if (G.TIENT > 0) { const T = monde.travail; (T.tientPoussee ??= new Int32Array(N))[j] = p.fin + G.TIENT; }
  p.tete = i; ch[i] += m; p.reste -= m; monde.front[i] = 1; monde.bdir[i] = d; monde.dirige[i] = 1;
}
