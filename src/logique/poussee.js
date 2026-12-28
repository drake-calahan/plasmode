// PLASMODE v2 — la Poussée (cahier du jalon 2, § 3.10.4 ; refaite par les décisions 182 et 191 b du cahier du J3, lot T2b-1a).
// `pousser { org, epingle }` : l'épingle doit être de org (refus 7), un jeton libre est immobilisé 60 tics, cause Poussée
// (refus 2), une seule Poussée par organisme à la fois (refus 6, verrou), et le trésor S du cœur doit valoir au moins 1 S
// (refus 17, « trésor vide », Choix du cahier) ; pour le joueur, au moins `tresorMinJoueur`, la donnée du lieu, s'il la donne
// (5 S à l'acte I ; sprint S1, docs/v2/s1/SPEC.md § 2.15, décision 151 i) : tresorMinPoussee ci-dessous ; et de quoi faire trois cellules. Le cœur est le
// cœur non provisoire de org dont le corps est le plus proche de l'épingle (distance du § 0 à vol d'oiseau, 5·max + 2·min ; départage par rang).
//
// Elle fait son chemin (182 a ; chemin-poussee.js le cherche) : une cellule tous les `cadence` tics jusqu'à `fin`, `cellules` au plus, au prix d'une cellule neuve
// (composition × mNeuve, 0,75 S). Avant : min(40 ; trésor S) versé à la cellule du cœur en 60 tics ; ces S nourrissaient tout le corps et se perdaient avant le
// bout du bras. Le refus, avant de payer, quand le bout du chemin ne serait pas plus près de l'épingle d'au moins `gain` : jugerChemin en dit la cause (36 à 41).
// La ligne etatJ2.poussees de l'organisme (corps.js) porte le chemin. Juste avant les naissances du tic, avancerPoussees paie la cellule suivante : le prix passe
// du trésor au chantier de la cellule d'avant, qui la fait naître aussitôt ; rien n'est pris d'avance, rien n'est à rendre. Un chemin coupé (une rivale, une plaie,
// une cellule morte), un bras qui se rétracte, une épingle qui a bougé, ou un bout atteint avant la fin : il se refait du corps d'à présent, avec les cellules qui restent. L'épingle partie,
// il s'arrête. Le Trésor gonflé (place `poussee`, 60 au lieu de 40) donne 22 cellules et 88 tics.
//
// Le raid de Carmin (rivales/carmin.js, `quantiteRaid`) garde la règle d'avant : q0 passe du trésor à `reste`, et à chaque tic jusqu'à fin,
// q = reste/(fin − tic) quitte reste et va au stock de la cellule du cœur (point d'appel versementPoussee : rhs += q/dt).
// reste compte dans les trésors de l'invariant (corps.js, bilan.js).
// Pour les deux, jusqu'à fin, hK = 0 pour ce cœur (transport.js, coeurPousse) et gd × 3 pour les pointes dont la cible la plus proche est
// l'épingle (point d'appel pointsPointe, cible −1 ; **Choix** de ce lot, au directeur : gd est le terme d'attrait des
// intentions dans la note d'une voisine, pointes.js).

import { publier } from './monde.js';
import { jetonDans, rangEpingle, LIBRE, IMMOBILISE, CAUSE_POUSSEE, TYPE_MORSURE, TYPE_TENIR, TYPE_RELIER, attireTenir } from './intention.js';
import { PAS } from './distances.js';
import { refuser, RAISONS } from './commandes.js';
import { fluxOuvert } from './coeur.js';
import { placeJeu } from './evolution/regles-propres.js';
import { PC } from './evolution/alleles.js';
import { retracerPoussee, jugerChemin, directionLibre, CHEMIN_MAX } from './chemin-poussee.js';
import { POUSSEE_CADENCE, POUSSEE_CELLULES, POUSSEE_CELLULES_MIN, PP_EPINGLE, PP_N, PP_FAITES, PP_PRIX, PP_PAYE, PP_FIN, PP_PREMIER, PP_LARGEUR } from './trame-format.js';

/**
 * Les nombres de la règle : `quantite`, la place `poussee` d'un jeu sauvage (alleles.js), à laquelle répondent `cellules` ; durée (tics), facteur de gd, trésor
 * au moins ; (décision 182 a et b) `cadence`, les tics d'une cellule à la suivante, `cellules` au plus, `gain` en unités de chanfrein (trois cellules droites) et
 * `cellulesMin`, ce qu'il faut pouvoir payer.
 */
export const POUSSEE = Object.freeze({ quantite: 40, duree: 60, facteur: 3, tresorMin: 1, cadence: POUSSEE_CADENCE, cellules: POUSSEE_CELLULES, gain: PAS * POUSSEE_CELLULES_MIN, cellulesMin: POUSSEE_CELLULES_MIN });
/** Les raisons du refus (commandes.js, RAISONS), à l'indice de la cause (CAUSES_POUSSEE). */
const RAISONS_CHEMIN = ['', 'bras déjà là', 'bras coupé', 'plaie fraîche', 'rivale devant', 'mur devant', 'bras qui se rétracte'];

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

/** Le prix d'une cellule poussée, en S : celui d'une cellule neuve (croissance.js). Les autres nutriments n'entrent pas dans le tissu ordinaire (parametres.js, composition). */
export function prixCellule(org) { return org.P.composition[0] * org.P.mNeuve; }

/** Les cellules d'une Poussée du cœur H de `org` au plus : `cellules`, à proportion de la place `poussee` de son jeu (Trésor gonflé, lot E1b du J3 : 60 pour 40). */
function cellulesAuPlus(monde, org, H) {
  const n = Math.floor(POUSSEE.cellules * placeJeu(monde, org, H.cellule, PC.poussee) / POUSSEE.quantite);
  return n < CHEMIN_MAX ? n : CHEMIN_MAX;
}

/**
 * Juge une Poussée de `org` sur son épingle `e`, par le cœur de rang `h`, sans rien changer à l'état : son nombre de cellules, 0 si elle se refuse ; la cause est alors
 * dans monde.travail.cheminPoussee (`cause` ; 0 : le trésor ne paie pas `cellulesMin` cellules). C'est le calcul de la commande, de l'aperçu et d'une rivale.
 */
export function jugerPoussee(monde, org, e, h) {
  const H = org.etat.coeurs[h], paie = Math.floor(H.tresor[0] / prixCellule(org) + 1e-9), au = cellulesAuPlus(monde, org, H), max = paie < au ? paie : au;
  monde.travail.cheminPoussee.cause = 0;
  return max < POUSSEE.cellulesMin ? 0 : jugerChemin(monde, org, e, monde.corps[H.cellule], max, POUSSEE.gain, e.type === TYPE_RELIER);
}

/** L'épingle `e` de l'organisme se pousse-t-elle à cet instant (un cœur, un trésor, un chemin) ? Ce que demande une rivale avant de l'annoncer (182 d). */
export function pousseeUtile(monde, org, e) {
  if (e.type === TYPE_MORSURE || tientCorps(monde, e)) return false;
  const h = coeurPlusProche(monde, org, e.x, e.y);
  return h >= 0 && org.etat.coeurs[h].tresor[0] >= tresorMinPoussee(monde, org.id) && jugerPoussee(monde, org, e, h) > 0;
}

/**
 * (Décision 266 c, lot T2b-22) Ce que la règle répond à une Poussée de `org` vers son épingle `e` avant d'en chercher le chemin, dans son ordre et sans rien changer à l'état ; null : rien ne la refuse
 * encore. Le rang du cœur qui paierait est alors dans monde.travail.cheminPoussee.coeur.
 */
export function refusAvantChemin(monde, org, e) {
  if (e.type === TYPE_MORSURE || tientCorps(monde, e)) return 'intention inconnue';
  if (jetonDans(org, LIBRE) < 0) return 'aucun jeton';
  if (poussee(monde, org.id) !== null) return 'verrou';
  const h = coeurPlusProche(monde, org, e.x, e.y); monde.travail.cheminPoussee.coeur = h;
  if (h < 0) return 'invalide';
  return org.etat.coeurs[h].tresor[0] >= tresorMinPoussee(monde, org.id) ? null : 'trésor vide';
}
/** La raison d'une Poussée que jugerPoussee refuse : ce qui bouche son chemin, ou un trésor qui ne paie pas `cellulesMin` cellules. */
const raisonDuChemin = W => (W.cause === 0 ? 'trésor vide' : RAISONS_CHEMIN[W.cause]);
/** (266 c) Après refusAvantChemin, la fin de la même réponse, écrite dans `sortie` : `code` 0 et `detail` le nombre de ses cellules, ou le code du refus et son détail. Ce que la trame dit (champ 63). */
export function repondreChemin(monde, org, e, sortie) {
  const W = monde.travail.cheminPoussee, n = jugerPoussee(monde, org, e, W.coeur);
  sortie.code = n > 0 ? 0 : RAISONS[raisonDuChemin(W)]; sortie.detail = n > 0 ? n : W.cause === 0 ? 0 : W.detail;
}

/**
 * Étape 2 : `{ type : 'pousser', org, epingle }`, notion poussee ouverte et organisme valide (commandes.js).
 * (lot R9 du J3, partie 2 § 2.8) `quantiteRaid` > 0 : la Poussée d'un raid de Carmin (rivales/carmin.js, avancerRaid), de
 * min(quantiteRaid ; trésor S), versée au cœur ; la durée et le facteur sont gardés. 0 (défaut, la commande) : elle fait son chemin.
 */
export function pousser(monde, c, quantiteRaid = 0) {
  const org = monde.organismes[c.org], o = org.id;
  const r = Number.isInteger(c.epingle) ? rangEpingle(org, c.epingle) : -1;
  const e = r < 0 ? null : org.etat.intentions[r], avant = e === null ? 'intention inconnue' : refusAvantChemin(monde, org, e);
  if (avant !== null) { refuser(monde, c, o, avant); return; }
  const W = monde.travail.cheminPoussee, h = W.coeur, j = jetonDans(org, LIBRE), H = org.etat.coeurs[h];
  const raid = quantiteRaid > 0, n = raid ? 0 : jugerPoussee(monde, org, e, h);
  if (!raid && n === 0) { refuser(monde, c, o, raisonDuChemin(W), W.cause === 0 ? 0 : W.detail); return; }
  // la ligne de l'organisme : la sienne, ou la première libre (une seule Poussée par organisme)
  const L = monde.etatJ2.poussees;
  let p = null;
  for (let a = 0; a < L.length && p === null; a++) if (L[a].org === o) p = L[a];
  for (let a = 0; a < L.length && p === null; a++) if (L[a].org === 0 || L[a].fin <= monde.tic) p = L[a];
  if (p === null) { refuser(monde, c, o, 'verrou'); return; }
  viderPoussee(p);
  // (lot R9 : la Poussée d'un raid prend min(quantiteRaid ; trésor S), d'avance ; celle qui fait son chemin ne prend rien ici)
  const q0 = raid ? (H.tresor[0] < quantiteRaid ? H.tresor[0] : quantiteRaid) : 0, au = cellulesAuPlus(monde, org, H);
  const fin = monde.tic + (raid || au === POUSSEE.cellules ? POUSSEE.duree : au * POUSSEE.cadence);
  H.tresor[0] -= q0;
  org.etatJ2.accusFlux.depense += q0 * fluxOuvert(monde);   // J2-23 : la dépense, jusqu'à l'issue du lieu
  p.org = o; p.coeur = h; p.epingle = e.n; p.reste = q0; p.fin = fin;
  if (!raid) { p.but = e.y * monde.L + e.x; suivre(p, W); }
  const jeton = org.etat.jetons[j]; jeton.etat = IMMOBILISE; jeton.fin = fin;
  org.etatJ2.jetons[j].cause = CAUSE_POUSSEE; org.etatJ2.jetons[j].fin = fin;
  publier(monde, 'poussee', { org: o, coeur: h, epingle: e.n, quantite: raid ? q0 : n * prixCellule(org), cellules: n, fin });
}

/** Remet la ligne p à sa valeur de chargement (corps.js, etatMondeJ2). */
export function viderPoussee(p) {
  p.org = 0; p.coeur = -1; p.epingle = -1; p.reste = 0; p.fin = -1;
  p.but = -1; p.n = 0; p.faites = 0; p.debut = 0; p.depart = -1; p.paye = 0;
  for (let k = 0; k < p.chemin.length; k++) p.chemin[k] = -1;
}
// la suite du chemin de la ligne p, après ses cellules faites : celui du travail W
function suivre(p, W) {
  p.debut = p.faites; p.depart = W.depart; p.n = p.faites + W.n;
  for (let k = p.faites; k < p.chemin.length; k++) p.chemin[k] = k < p.n ? W.cellules[k - p.faites] : -1;
}

/**
 * Étape de la croissance, juste avant les naissances du tic (regles.js, croitre) : chaque Poussée qui fait son chemin paie sa cellule suivante, tous les `cadence`
 * tics jusqu'à sa fin. Sans allocation.
 */
export function avancerPoussees(monde) {
  const L = monde.etatJ2.poussees, tic = monde.tic;
  for (let a = 0; a < L.length; a++) {
    const p = L[a];
    if (p.but < 0 || p.coeur < 0 || tic >= p.fin || (p.fin - tic) % POUSSEE.cadence !== 0) continue;
    faireCellule(monde, monde.organismes[p.org], p);
  }
}
function faireCellule(monde, org, p) {
  const { proprio, tDelie, rendue } = monde, id = org.id, H = org.etat.coeurs[p.coeur], r = rangEpingle(org, p.epingle);
  if (H === undefined || H.cellule < 0 || r < 0) return;
  while (p.faites < p.n && proprio[p.chemin[p.faites]] === id && tDelie[p.chemin[p.faites]] < 0) p.faites++;
  const e = org.etat.intentions[r], but = e.y * monde.L + e.x;
  let i = p.faites > p.debut ? p.chemin[p.faites - 1] : p.depart;
  let d = p.faites < p.n && p.but === but && e.type !== TYPE_RELIER && proprio[i] === id && tDelie[i] < 0 && rendue[i] === 0 ? directionLibre(monde, org, i, p.chemin[p.faites]) : -1;
  if (d < 0) {
    // le chemin se refait, du corps d'à présent : une cellule plus près suffit (l'ordre est donné)
    const reste = (p.fin - monde.tic) / POUSSEE.cadence, place = cellulesAuPlus(monde, org, H) - p.faites, n = retracerPoussee(monde, org, e, monde.corps[H.cellule], reste < place ? reste : place, PAS, e.type === TYPE_RELIER);
    p.but = but;
    suivre(p, monde.travail.cheminPoussee);
    if (n === 0) return;
    i = p.depart; d = directionLibre(monde, org, i, p.chemin[p.faites]);
    if (d < 0) return;
  }
  const chantier = monde.chantier[0], prix = prixCellule(org), manque = prix - chantier[i], m = manque > 0 ? manque : 0;
  if (H.tresor[0] < m) return;
  H.tresor[0] -= m; p.paye += m;
  if (m > 0) chantier[i] = prix;
  org.etatJ2.accusFlux.depense += m * fluxOuvert(monde);
  monde.front[i] = 1; monde.bdir[i] = d; monde.dirige[i] = 1;
}

/**
 * Écrit dans `t`, à partir de `b`, le chemin de la Poussée en cours de l'organisme o (champ 56, PP_* de trame-format.js) ; des 0 sans elle. La trame l'écrit pour le
 * joueur, l'aperçu pour la jumelle où sa commande vient de jouer : le même calcul que la règle, puisque c'est sa ligne.
 */
export function ecrireChemin(monde, o, t, b) {
  for (let c = 0; c < PP_LARGEUR; c++) t[b + c] = 0;
  const p = poussee(monde, o);
  if (p === null || p.but < 0 || p.n === 0) return;
  let f = p.faites;
  while (f < p.n && monde.proprio[p.chemin[f]] === o) f++;   // (la ligne ne compte la cellule d'un pas qu'au pas suivant)
  t[b + PP_EPINGLE] = p.epingle; t[b + PP_N] = p.n; t[b + PP_FAITES] = f; t[b + PP_FIN] = p.fin;
  t[b + PP_PRIX] = Math.round(1000 * prixCellule(monde.organismes[o])); t[b + PP_PAYE] = Math.round(1000 * p.paye);
  for (let k = 0; k < p.n; k++) t[b + PP_PREMIER + k] = p.chemin[k];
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
    if (tic >= p.fin) { viderPoussee(p); continue; }
    const org = monde.organismes[o], H = org.etat.coeurs[p.coeur], c = H === undefined ? -1 : H.cellule;
    if (c < 0 || monde.proprio[c] !== o) continue;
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
