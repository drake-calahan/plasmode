// PLASMODE v2 — Fusionner (cahier du jalon 3, partie 2 § 3.6 ; J3-30, lot R8).
//
// Conditions, toutes au tic de la commande (conditionsFusion) :
//   1. Humeur de la rivale ≥ +5 ;
//   2. au moins glyphesFusion glyphes communs entre le joueur et la rivale (glyphesCommuns, evolution/glyphes.js : locus
//      Paroi, Rythme, Métabolisme, Reproduction) ; glyphesFusion est lu dans le jeu du génome du joueur (3, l'Anastomose 2) ;
//   3. contact sans Morsure sur ≥ 3 cellules pendant 5 pouls : etatJ2.contactAmi de la rivale ≥ 5 (avancerContactAmi),
//      et aucune Morsure entre eux depuis moins de 300 tics (etatJ2.derniereMorsure de la rivale, noterMorsure) ni
//      d'épingle de Morsure tenue entre eux ;
//   4. biomasse vivante du joueur (Σ m de ses cellules) ≥ celle de la rivale ;
//   5. aucune fusion faite dans l'acte (monde.etatJ2.fusionFaite ; refus « fusion déjà faite »).
// contactAmi (avancerContactAmi, étape 19, fin de chaque pouls du jeu, à l'acte II) : + 1 (borné à 255) si au moins 3
// cellules du joueur touchent la rivale (4 voisines) et qu'aucune Morsure n'a eu lieu entre eux dans le pouls (posée dans
// le pouls, ou tenue à sa fin) ; 0 sinon.
// Effets (fusionner), au tic de la commande :
//   - les cellules de la rivale passent au joueur (proprio, liste), sans changer de matière : leurs champs restent ; la
//     part de leur matière que lisent les paramètres de l'organisme (composition, capacités) passe à l'écart du tissu
//     (mtEcart), nulle quand les paramètres des deux sont égaux ; elles sont révélées au joueur ;
//   - tout son trésor (ses cœurs, et le reste d'une Poussée en cours) s'ajoute au cœur du joueur qui traite (le plus
//     proche de la cellule de contact, comme au Troc), au-delà du plafond s'il le faut (décision 17 : le surplus pourrit
//     selon les règles du trésor de la partie 1) ;
//   - son cœur devient un cœur du joueur s'il a moins de 4 cœurs (provisoire 0 : il ne fond pas dans un cœur du même
//     corps ; la phase et le prochain battement de coeurs[0]), sinon du tissu ;
//   - son allèle de greffe (la greffe de sa souche, evolution/greffes.js) est offert sans prix (offrirGreffe) ;
//   - la rivale sort du lieu (n = 0, etatJ2.fusionnee), sans organismeMort ; ses épingles, télégraphes, Troc proposé,
//     Pacte et lignes de merci sont levés ; fusion { org: 1, rivale, cellules, tresor } est publié ;
//   - la ligne Échanges des deux bilans porte la matière passée (etatJ2.echange : + au joueur, − à la rivale).
// Choix du lot R8 (au directeur, docs/v2/j3/lot-r8.md) : la lecture de « toucher », de « Morsure dans le pouls », le garde
// de 300 tics, la biomasse en Σ m, le cœur reçu non provisoire, l'ordre des refus (commandes.js), l'événement.

import { publier } from './monde.js';
import { noterFusion } from './evolution/marques.js';
import { nouveauCoeur } from './corps.js';
import { TYPE_MORSURE, leverTout } from './intention.js';
import { celluleContact, coeurJoueur, estRivaleTroc } from './troc.js';
import { glyphesCommuns } from './evolution/glyphes.js';
import { jeuGenome, PC, PC_TAILLE } from './evolution/alleles.js';
import { GREFFES } from './evolution/greffes.js';
import { offrirGreffe } from './evolution/expression.js';
import { DONNEES_RIVALES } from './rivales/donnees.js';
import { viderPoussee } from './poussee.js';
import { coeurParti } from './viser-coeur.js';

const FU = DONNEES_RIVALES.fusion, POULS = 60;
/** La Fusion (§ 3.6) : Humeur minimale, pouls de contact ami, cellules de contact, tics sans Morsure, cœurs au plus. */
export const FUSION = Object.freeze({ humeur: 5, contactAmi: FU.contactAmi, cellules: FU.cellules, sansMorsure: FU.contactAmi * POULS, coeurs: 4 });
const CONTACT_MAX = 255;

/** La rivale r note une Morsure entre elle et le joueur (o mord q ; commandes.js, mordre), à l'acte II : son tic. */
export function noterMorsure(monde, o, q) {
  if ((monde.etat.acte | 0) < 2) return;
  const r = o === 1 ? q : q === 1 ? o : 0;
  if (!(r >= 2 && r < monde.organismes.length)) return;
  const E = monde.organismes[r].etatJ2;
  if (E !== undefined) E.derniereMorsure = monde.tic;
}

// une épingle de Morsure est-elle tenue entre le joueur et r (de l'un sur l'autre) ?
function morsureTenue(monde, r) {
  const J = monde.organismes[1].etat.intentions, R = monde.organismes[r].etat.intentions;
  for (let a = 0; a < J.length; a++) if (J[a].type === TYPE_MORSURE && J[a].cible === r) return true;
  for (let a = 0; a < R.length; a++) if (R[a].type === TYPE_MORSURE && R[a].cible === 1) return true;
  return false;
}

// les cellules du joueur qui touchent chaque organisme (4 voisines), dans T.contactAmiN[o]
function compterContacts(monde, T) {
  const n = T.contactAmiN, L = monde.L, H = monde.H, proprio = monde.proprio, J = monde.organismes[1], liste = J.liste;
  n.fill(0);
  for (let a = 0; a < J.n; a++) {
    const i = liste[a], x = i % L, y = (i - x) / L;
    const o = x > 0 ? proprio[i - 1] : 0, e = x < L - 1 ? proprio[i + 1] : 0, s = y > 0 ? proprio[i - L] : 0, b = y < H - 1 ? proprio[i + L] : 0;
    // (chaque organisme voisin compte la cellule une fois)
    if (o > 1) n[o]++;
    if (e > 1 && e !== o) n[e]++;
    if (s > 1 && s !== o && s !== e) n[s]++;
    if (b > 1 && b !== o && b !== e && b !== s) n[b]++;
  }
}

/** Fin de pouls (étape 19, acte II) : contactAmi de chaque rivale vivante avance ou retombe à 0 (voir l'en-tête). */
export function avancerContactAmi(monde) {
  const O = monde.organismes, nO = O.length;
  if (nO < 3 || O[1].n === 0) { for (let r = 2; r < nO; r++) if (O[r].etatJ2 !== undefined) O[r].etatJ2.contactAmi = 0; return; }
  const T = monde.travail;
  if (T.contactAmiN === undefined || T.contactAmiN.length < nO) T.contactAmiN = new Int32Array(Math.max(nO, 8));
  compterContacts(monde, T);
  const debut = monde.tic - (POULS - 1);
  for (let r = 2; r < nO; r++) {
    const E = O[r].etatJ2;
    if (E === undefined) continue;
    if (!estRivaleTroc(monde, r)) { E.contactAmi = 0; continue; }
    const morsure = E.derniereMorsure >= debut || morsureTenue(monde, r);
    E.contactAmi = !morsure && T.contactAmiN[r] >= FUSION.cellules ? Math.min(CONTACT_MAX, E.contactAmi + 1) : 0;
  }
}

// la biomasse vivante de org : Σ m de ses cellules
function biomasse(monde, org) {
  const m = monde.m, liste = org.liste;
  let s = 0;
  for (let a = 0; a < org.n; a++) s += m[liste[a]];
  return s;
}

/** glyphesFusion du joueur : la place du jeu de son génome et de ses greffes (3 ; l'Anastomose 2). */
export function glyphesFusion(monde) {
  const T = monde.travail, J = monde.organismes[1];
  if (T.jeuFusion === undefined) T.jeuFusion = new Float64Array(PC_TAILLE);
  return jeuGenome(J.genome, T.jeuFusion, J.greffes)[PC.glyphesFusion];
}

/**
 * Les conditions de la Fusion du joueur avec la rivale r, au tic présent (voir l'en-tête) : `sortie` (5 entiers, ou null)
 * reçoit 1 ou 0 pour chacune, dans l'ordre du cahier ; rend vrai si toutes sont réunies.
 */
export function conditionsFusion(monde, r, sortie) {
  const J = monde.organismes[1], R = monde.organismes[r], E = R.etatJ2, tic = monde.tic;
  const c1 = R.humeur[0] >= FUSION.humeur;
  const c2 = glyphesCommuns(J, R) >= glyphesFusion(monde);
  const recente = E.derniereMorsure >= 0 && tic - E.derniereMorsure < FUSION.sansMorsure;
  const c3 = E.contactAmi >= FUSION.contactAmi && !recente && !morsureTenue(monde, r);
  const c4 = biomasse(monde, J) >= biomasse(monde, R);
  const c5 = (monde.etatJ2.fusionFaite | 0) === 0;
  if (sortie !== null && sortie !== undefined) { sortie[0] = c1 ? 1 : 0; sortie[1] = c2 ? 1 : 0; sortie[2] = c3 ? 1 : 0; sortie[3] = c4 ? 1 : 0; sortie[4] = c5 ? 1 : 0; }
  return c1 && c2 && c3 && c4 && c5;
}

/**
 * La Fusion du joueur avec la rivale `c.cible` (`traiter { acte: 'fusionner', cible }`), notion, organisme et cible déjà
 * vérifiés (commandes.js). Rend la raison du refus : 'fusion déjà faite', 'pas de contact' (aucune cellule du joueur ne
 * touche la rivale), 'fusion impossible' (une condition manque) ; ou null, la fusion faite.
 */
export function fusionner(monde, c) {
  const r = c.cible;
  if ((monde.etatJ2.fusionFaite | 0) !== 0) return 'fusion déjà faite';
  const contact = celluleContact(monde, r);
  if (contact < 0) return 'pas de contact';
  if (!conditionsFusion(monde, r, null)) return 'fusion impossible';
  effectuer(monde, r, contact);
  return null;
}

// la matière de org en k (comme bilan.js, matiereOrganisme), sur ses paramètres
function matiereDe(monde, org, k) {
  const P = org.P, liste = org.liste, m = monde.m, vol = monde.vol, phi = monde.phi[k], cap = P.capacite[k], capV = P.capaciteVeine[k];
  let s = 0;
  for (let a = 0; a < org.n; a++) {
    const i = liste[a];
    s += P.composition[k] * m[i] + monde.mtEcart[k][i] + (cap * m[i] + capV * vol[i]) * monde.facteurC[i] * phi[i] + monde.provision[k][i] + monde.chantier[k][i];
  }
  const cs = org.etat.coeurs;
  for (let h = 0; h < cs.length; h++) s += cs[h].tresor[k];
  if (k === 0) { const PZ = monde.etatJ2.poussees; for (let a = 0; a < PZ.length; a++) if (PZ[a].org === org.id) s += PZ[a].reste; }
  return s;
}

function effectuer(monde, r, contact) {
  const O = monde.organismes, J = O[1], R = O[r], K = monde.K, tic = monde.tic;
  const hj = coeurJoueur(monde, contact), Tj = J.etat.coeurs[hj].tresor;
  // la matière passée, par nutriment (avant tout transfert) : la ligne Échanges des deux bilans
  const passe = [];
  for (let k = 0; k < K; k++) passe.push(matiereDe(monde, R, k));
  // le trésor : ses cœurs, puis le reste d'une Poussée en cours (nutriment 0), au cœur du joueur qui traite
  const tresor = [];
  for (let k = 0; k < K; k++) tresor.push(0);
  const PZ = monde.etatJ2.poussees;
  for (let a = 0; a < PZ.length; a++) {
    const p = PZ[a];
    if (p.org !== r) continue;
    tresor[0] += p.reste; Tj[0] += p.reste;
    viderPoussee(p);
  }
  const coeurs = R.etat.coeurs, Jc = J.etat.coeurs, c0 = Jc.length > 0 ? Jc[0] : null, per = J.P.periodePouls | 0;
  for (let h = 0; h < coeurs.length; h++) {
    const H = coeurs[h];
    for (let k = 0; k < K; k++) { tresor[k] += H.tresor[k]; Tj[k] += H.tresor[k]; H.tresor[k] = 0; }
    if (H.cellule < 0) continue;
    if (Jc.length < FUSION.coeurs) Jc.push(nouveauCoeur(K, H.cellule, c0 !== null ? c0.prochain : tic - tic % per + per, 0, c0 !== null ? c0.phase : 0));
    else monde.tissu[H.cellule] = 0;
  }
  // les cellules : au joueur, sans changer de matière (l'écart des paramètres à mtEcart, nul s'ils sont égaux)
  const proprio = monde.proprio, pos = monde.pos, liste = R.liste, PJ = J.P, PR = R.P, n = R.n;
  for (let a = 0; a < n; a++) {
    const i = liste[a];
    for (let k = 0; k < K; k++) {
      const dc = PR.composition[k] - PJ.composition[k], dm = ((PR.capacite[k] - PJ.capacite[k]) * monde.m[i] + (PR.capaciteVeine[k] - PJ.capaciteVeine[k]) * monde.vol[i]) * monde.facteurC[i];
      if (dc !== 0 || dm !== 0) monde.mtEcart[k][i] += dc * monde.m[i] + dm * monde.phi[k][i];
    }
    proprio[i] = 1; pos[i] = J.n; J.liste[J.n++] = i; J.revele[i] = 1;
  }
  R.n = 0;
  // ses cœurs quittent la rivale, leur case vue du joueur : l'Appel qui les visait (décision 212 a) redevient ordinaire (275 g : il cherchait au tic suivant un cœur absent)
  for (let h = coeurs.length - 1; h >= 0; h--) coeurParti(monde, r, h, coeurs[h].cellule >= 0 ? coeurs[h].cellule : contact);
  coeurs.length = 0;
  // la ligne Échanges
  for (let k = 0; k < K; k++) { J.etatJ2.echange[k] += passe[k]; R.etatJ2.echange[k] -= passe[k]; }
  // la rivale sort : ni organismeMort (bilan.js lit etat.mort), ni épingle, ni télégraphe, ni Troc proposé, ni Pacte, ni merci
  const E = R.etatJ2;
  R.etat.mort = true;
  E.fusionnee = true; E.contactAmi = 0;
  leverTout(monde, R);
  const tg = E.telegraphes;
  if (tg !== undefined) for (let a = 0; a < tg.length; a++) { const l = tg[a]; l.genre = 0; l.x = -1; l.y = -1; l.cible = -1; l.tEffet = -1; l.x1 = -1; l.y1 = -1; l.acte = 0; }
  if (E.trocPropose !== undefined) E.trocPropose.fin = -1;
  if (E.pacte !== undefined) E.pacte.fin = -1;
  const M = monde.etatJ2.mercis;
  for (let a = 0; a < M.length; a++) { const l = M[a]; if (l.org === r || l.attaquant === r) { l.org = 0; l.coeur = -1; l.fin = -1; l.attaquant = 0; l.compte = 0; l.siege = 0; l.redescend = 0; } }
  monde.etatJ2.fusionFaite = 1;
  publier(monde, 'fusion', { org: 1, rivale: r, cellules: n, tresor });
  noterFusion(monde);   // (fait 23, lot E3b)
  // son allèle de greffe, offert sans prix (après l'événement : un refus « greffe exclue » le suit)
  const souche = E.souche | 0;
  for (let g = 0; g < GREFFES.length; g++) if (GREFFES[g].souche === souche) { offrirGreffe(monde, 1, GREFFES[g].numero); break; }
}
