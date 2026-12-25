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
import { jetonDans, rangEpingle, LIBRE, IMMOBILISE, CAUSE_POUSSEE, TYPE_MORSURE, TYPE_TENIR, attireTenir } from './intention.js';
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
    if (AU_BOUT && (o === 1 || AU_BOUT === 2)) { auBout(monde, org, p); if (tic === p.fin - 1 && p.reste > 0) { H.tresor[0] += p.reste; p.reste = 0; } continue; }
    const q = p.reste / (p.fin - tic);
    const a2 = monde.pos[c], V = monde.travail.verse;
    rhs[a2] += q / monde.dt; p.reste -= q; V[0] = a2; V[1] = q;
  }
}

// une épingle Tenir posée sur le corps n'attire pas : elle ne se pousse pas (S1, § 2.7)
function tientCorps(monde, e) { return e.type === TYPE_TENIR && !attireTenir(monde, e); }

/**
 * Facteur de gd (pointsPointe, cible −1) pour la pointe i de o : 3 si o a une Poussée active et que la cible la plus
 * proche de i (à vol d'oiseau, distance du § 0 ; départage par rang des épingles) est son épingle, 1 sinon.
 */
export function facteurPoussee(monde, o, i) {
  const p = poussee(monde, o); if (p === null) return 1;
  const liste = monde.organismes[o].etat.intentions, L = monde.L, x = i % L, y = (i / L) | 0;
  let best = -1, dMin = Infinity;
  for (let a = 0; a < liste.length; a++) {
    const e = liste[a]; if (e.type === TYPE_MORSURE || tientCorps(monde, e)) continue;
    const d = chanfrein(e.x - x, e.y - y); if (d < dMin) { dMin = d; best = e.n; }
  }
  return best === p.epingle ? POUSSEE.facteur : 1;
}

const AU_BOUT = Number(process.env.AU_BOUT ?? 0);
// (prototype 3) la Poussée paie la TÊTE du bras : la cellule du corps la plus proche de l'épingle par un chemin libre ; elle attend que cette
// tête soit une pointe (une cellule neuve note au quatrième tic) et lui verse de quoi faire une cellule ; le reste revient au trésor à la fin
let DIST = null, FILE = null;
function auBout(monde, org, p) {
  const N = monde.N, L = monde.L, H0 = org.etat.intentions.find(e => e.n === p.epingle); if (H0 === undefined) return;
  if (DIST === null || DIST.length !== N) { DIST = new Int32Array(N); FILE = new Int32Array(N); } DIST.fill(-1);
  const P = monde.proprio, id = org.id, but = H0.y * L + H0.x; let t = 0, q = 0, tete = -1; DIST[but] = 0; FILE[q++] = but; if (P[but] === id) return;
  while (t < q && tete < 0) { const i = FILE[t++], x = i % L; for (let v = 0; v < 8; v++) { const j = i + monde.voisin[v]; if (j < 0 || j >= N || Math.abs(j % L - x) > 1 || DIST[j] >= 0 || monde.mur[j]) continue; if (P[j] === id) { if (tete < 0 || org.attrait[j] > org.attrait[tete]) tete = j; DIST[j] = DIST[i] + 1; continue; } if (P[j] !== 0) continue; DIST[j] = DIST[i] + 1; FILE[q++] = j; } }
  p.tete = tete; if (tete < 0 || monde.front[tete] !== 1) return;
  const ch = monde.chantier[0], prix = org.P.composition[0] * org.P.mNeuve * 1.02, m = prix - ch[tete]; if (m <= 0) return;
  const r = m < p.reste ? m : p.reste; ch[tete] += r; p.reste -= r;
}
