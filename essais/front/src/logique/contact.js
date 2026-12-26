// PLASMODE v2 — le contact entre organismes (cahier du jalon 2, § 3.10.1 ; la merci, § 3.10.6, est évaluée ici, sur l'état
// figé de la phase 1 : traiter.js, evaluerMercis).
//
// Demande (chaque tic, transport.js, point d'appel demandeContact) : une cellule vivante i de o reçoit γ = 0,25 /s si elle a
// une voisine d'une autre souche (8 voisines, pas ouvert : une diagonale dont une cellule de coin est un mur est fermée) et
// si φ_S,i > φM = 0,3 au tic précédent (la concentration du début du tic) ; γM = 2 /s si de plus i est dans un couloir de
// Morsure de o qui vise l'organisme de cette voisine (bit de son numéro dans org.couloir, § 3.10.3 ; décision 56 du cahier :
// « qui vise cette souche » se lit « qui vise cet organisme »), ou si o mord partout (option morsure de la scène contact).
// Dans le seul système de S
// (nutriment 0) : diag += γ, rhs += γ·φM. La consommation κ = γ·max(0 ; φ* − φM), lue sur la solution, est brûlée (ligne
// Entretien de o) et mise au livre (org.livre, par cellule) : transport.js, avec les autres transferts.
// Forces, au tic ≡ 1 (étape 11, etapeContacts), phase 1 sur l'état figé : F_i = livre_i/(10·dt) × mordant (1 au cahier ;
// REGLAGE_CONTACT.mordant) ; k_i, le nombre de voisines
// d'une autre souche ; f_ij = F_i/k_i ; N_j = Σ_i f_ij − F_j ; tenue R_j = r0·m_j·paroi·(0,5 + s_j), divisée par 2 si
// l'organisme de j est en diastole (seconde moitié du battement de son cœur de départ, coeurs[0] ; un organisme sans cœur :
// pas de diastole, Choix) ; Δm_j = min(m_j ; kC·max(0 ; N_j − R_j)/paroi_j) (décision 71 du cahier du jalon 2, § 0.13 :
// la paroi divise aussi la perte, exposant REGLAGE_CONTACT.paroiPerte). Phase 2 : pour chaque nutriment, la part Δm_j/m_j du
// tissu, du stock mobile et de la réserve de j (le chantier reste : Choix) quitte j ; toutes les parts sont calculées sur
// l'état figé avant d'être appliquées ; chacune se partage entre les attaquantes au prorata de f_ij, moitié à leur réserve,
// moitié au sol de la case j (sol « combat » : le point d'appel solDe, nature 2 ; neutre, des détritus ordinaires). Puis
// m_j −= Δm_j, puis les morts (cellules à mMort ou dessous, en deux phases, sans refuge : un cœur sur une cellule tuée
// meurt avec elle), puis livre ← 0 partout.
// Au bilan : la part reçue en réserve est un Échange positif de l'attaquante (etatJ2.contact.recu) et négatif de la mordue
// (etatJ2.contact.cede, qui compte aussi la moitié au sol) ; la moitié au sol (etatJ2.contact.sol) est une Perte de la
// mordue, ajoutée à la ligne L7 par le bilan du pouls (bilan.js) ;
// le brûlé de la demande est l'Entretien de l'attaquante (ligne L2 ; etatJ2.contact.brule à part).
// Affichage : champ 21 (contactN) = min(254 ; ceil(paroi_j·m_j/(6·kC·(N_j − R_j)))) quand N_j > R_j (décision 71), 255 pour une cellule au
// contact qui ne perd pas, 0 ailleurs ; tenue et pression du dernier pas dans monde.travail (champ 34).
// Naissance disputée (croissance.js, point d'appel arbitrageNaissance) : la cellule va au plus grand min_k chantier/comp ;
// si la meilleure demande d'un autre organisme en est à 1e-12 ou moins, à personne (les chantiers restent).
// Souche touchée : deux organismes au contact à 6 pas de suite (un pouls) ont touché la souche l'un de l'autre
// (etatJ2.touchees, bit de la souche) ; contactNoue { org, autre } est publié au premier contact de la paire.
// Paire sautée sous Pacte (lot R7 du J3, partie 2 § 3.5 et § 5.3, étape 13) : une cellule de la rivale sous Pacte avec le
// joueur n'est pas une voisine étrangère d'une cellule du joueur, ni l'inverse (etrangere) ; la paire n'a ni demande γ, ni
// force, ni perte, ni part reçue, ni merci, ni contact compté (touchées, nouées, stress). Les autres paires gardent leur
// contact. Choix du lot R7 (au directeur) : toute la paire est sautée, et pas seulement ses pertes.
// Les règles du contact jouent dans un lieu ou une scène du J2 (monde.etat.acte ≥ 1, comme le Lobe gras) : à l'acte 0, les
// mondes du J1 à deux organismes gardent leur tic au bit près (Choix, signalé au directeur).

import { PART_MORDUE } from './organes/organes.js';
import { ORGANISMES_MAX, publier, travailGarde } from './monde.js';
import { mourir } from './corps.js';
import { causeMort } from './rupture.js';
import { CAUSES_RUPTURE } from './trame-format.js';
import { evaluerMercis, coeurCompte } from './traiter.js';
import { TYPE_MORSURE, noterMorteVisee } from './intention.js';
import { sousPacte } from './rivales/lichen.js';
import { releverMorsures, garderSol, noterFaims } from './coups.js';

/** Les constantes du cahier (§ 3.10.1). */
export const CONTACT = Object.freeze({ gamma: 0.25, gammaM: 2, phiM: 0.3, r0: 1, kC: 0.1 });
/** Écart sous lequel deux demandes d'une naissance disputée sont égales (§ 3.10.1, Choix contre l'ordre des sommes). */
export const EGALITE_NAISSANCE = 1e-12;
/**
 * Réglage du contact (repli du § 6 du cahier sur J2-02 : r0 puis kC dans les données, par pas de 10 %) : les valeurs en jeu,
 * celles du cahier tant que le repli n'est pas pris. Les outils de mesure le changent avant de créer leurs parties.
 */
// (mordant, décision 68 du cahier du jalon 2 : le facteur de F_i = livre_i/(10·dt) × mordant du § 3.10.1, 1 au cahier ;
// la grille l'étend jusqu'à 10)
// (paroiPerte, décision 71 du cahier du jalon 2, § 0.13 : l'exposant de la paroi qui divise la perte, Δm_j = min(m_j ;
// kC·max(0 ; N_j − R_j)/paroi_j^paroiPerte), et l'affichage qui la suit ; 1, la forme de la décision ; 2, son repli
// paroi² ; 0, la forme d'avant, gardée pour rejouer les grilles des décisions 55 et 68.)
// Point adopté (décision 71, docs/v2/j2/grille-d71.jsonl ; raison au § 3.12 de docs/v2/modele.md) : aucun point des deux
// grilles ne tient le rapport 1,5 de J2-02 a ; le meilleur est adopté quand même, la forme divisée par paroi², r0 = 0,1,
// kC = 0,667, mordant 2 (le point 24 de la décision 68), où J2-01 a à f tiennent tous et J2-02 a perce 20 graines sur 20
// à parois égales (7,38 pouls) ; le rapport (1,06 pour 1,5) entre à la dette nommée. CONTACT garde le cahier.
export const REGLAGE_CONTACT = { r0: 0.1, kC: 0.667, force: 0, mordant: 2, paroiPerte: 2 };
const PAS_TOUCHEE = 6;
// essai « ton cœur pousse fort autour de lui » (étude 213 c) : FORCE=0.5 : la force d'une cellule à RAYON pas ou moins d'un cœur de son corps est × 1,5 ; les deux camps. FORCE=0 : le jeu.
export const PRES = { force: +(globalThis.process?.env?.FORCE ?? 0), rayon: +(globalThis.process?.env?.RAYON ?? 8) };
// les cellules à `rayon` pas ou moins (8 voisines, pas ouverts) d'un cœur qui compte de `org`, dans son corps : T.pres[i] = 1
function marquerPres(monde, org) {
  const T = monde.travail; if (!T.pres) { T.pres = new Uint8Array(monde.N); T.presFile = new Int32Array(monde.N); T.presDist = new Int32Array(monde.N); }
  const pres = T.pres, file = T.presFile, dist = T.presDist, voisin = monde.voisin, proprio = monde.proprio, mur = monde.mur, cs = org.etat.coeurs; let a = 0, b = 0;
  for (let h = 0; h < cs.length; h++) { const c = cs[h].cellule; if (coeurCompte(cs, h) && c >= 0 && proprio[c] === org.id && pres[c] === 0) { pres[c] = 1; dist[c] = 0; file[b++] = c; } }
  while (a < b) { const i = file[a++]; if (dist[i] >= PRES.rayon) continue; for (let d = 0; d < 8; d++) { const j = i + voisin[d]; if (proprio[j] !== org.id || pres[j] === 1 || (mur[i + monde.pasX[d]] | mur[i + monde.pasY[d]]) !== 0) continue; pres[j] = 1; dist[j] = dist[i] + 1; file[b++] = j; } }
}

/** Les règles du contact jouent-elles dans ce monde ? (un lieu ou une scène du J2, deux organismes au moins) */
function actif(monde) { return (monde.etat.acte | 0) >= 1 && monde.organismes.length > 2; }

/**
 * Les compteurs des tissus passifs (J3-04, cahier du jalon 3, partie 1 § 2.4 ; acte II, K ≥ 2) : à chaque contact (tics
 * ≡ 1), une cellule vivante au contact (travail cK > 0, phase 1 de etapeContacts ; `lu` = 0 : aucun contact compté,
 * quand le contact n'est pas actif) avance son stress de 10 et remet sansContact à 0 ; une autre fait l'inverse. Saturés
 * à 65 535. Choix (au directeur) : le stress compte un contact continu, et revient à 0 au premier pas sans contact.
 */
function compterContacts(monde, lu) {
  if ((monde.etat.acte | 0) < 2 || monde.K < 2) return;
  const O = monde.organismes, cK = monde.travail.cK, stress = monde.stress, sans = monde.sansContact;
  for (let id = 1; id < O.length; id++) {
    const org = O[id], liste = org.liste;
    for (let a = 0; a < org.n; a++) {
      const i = liste[a];
      if (lu === 1 && cK[i] > 0) { const v = stress[i] + 10; stress[i] = v < 65535 ? v : 65535; sans[i] = 0; }
      else { const v = sans[i] + 10; sans[i] = v < 65535 ? v : 65535; stress[i] = 0; }
    }
  }
}

/** Installe les tableaux de travail du contact (appelée par installerRegles, avant la chauffe). */
export function installerContacts(monde) {
  const N = monde.N, T = monde.travail;
  // demande du système en cours, par indice local (transport.js la lit pour la consommation) ; φM pour transport.js
  T.gC = new Float64Array(N); T.phiM = CONTACT.phiM;
  // souche de chaque numéro d'organisme ; (lot R7) 1 pour une rivale sous Pacte avec le joueur, et T.unPacte, 1 si une au
  // moins l'est
  T.soucheDe = new Int32Array(ORGANISMES_MAX + 1);
  T.pacteDe = new Uint8Array(ORGANISMES_MAX + 1); T.unPacte = 0;
  // phase 1 : force propre, nombre de voisines étrangères, force reçue, perte ; phase 2 : part du tissu à retirer et parts
  // de chaque nutriment
  T.cF = new Float64Array(N); T.cK = new Uint8Array(N); T.cA = new Float64Array(N); T.cDm = new Float64Array(N);
  T.cQ = Array.from({ length: monde.K }, () => new Float64Array(N));
  T.cListe = new Int32Array(N);
  // contact des paires ce pas (o * (ORGANISMES_MAX + 1) + o2)
  T.paires = new Uint8Array((ORGANISMES_MAX + 1) * (ORGANISMES_MAX + 1));
  // tenue R et pression N du dernier pas de contact (champ 34 de la trame), lisibles par monde.contactTenue et
  // monde.contactPression (propriétés non énumérables : l'instantané ne les voit pas par là). Décision 135 (a) du cahier
  // du J3 (lot R9b) : du travail gardé, comme sK (décision 91 a) ; la trame les lit à chaque tic, et un pas de contact
  // n'a lieu qu'aux tics ≡ 1 (mod 10) : un instantané pris à un autre tic les rend tels quels. (Avant : « tirées de l'état
  // à chaque pas, pas déclarées (une partie reprise d'un instantané les retrouve au pas suivant) », et le champ 34
  // différait jusqu'au pas suivant, m6 de contre-r9.md.)
  T.contactTenue = new Float64Array(N); T.contactPression = new Float64Array(N);
  travailGarde(monde, 'contactTenue'); travailGarde(monde, 'contactPression');
  Object.defineProperty(monde, 'contactTenue', { value: T.contactTenue, writable: true, enumerable: false, configurable: true });
  Object.defineProperty(monde, 'contactPression', { value: T.contactPression, writable: true, enumerable: false, configurable: true });
}

function remplirSouches(monde) {
  const T = monde.travail, s = T.soucheDe, pd = T.pacteDe, O = monde.organismes;
  s[0] = 0;
  let un = 0;
  for (let id = 1; id < O.length; id++) {
    s[id] = O[id].etatJ2.souche | 0;
    const p = id >= 2 && sousPacte(monde, id) ? 1 : 0;
    pd[id] = p; un |= p;
  }
  T.unPacte = un;
}

/**
 * La cellule j est-elle une voisine d'une autre souche de i (souche si), par le pas d ? (j vivante, pas ouvert ; lot R7 :
 * pas entre le joueur et une rivale sous Pacte avec lui)
 */
function etrangere(monde, i, d, si, soucheDe) {
  const j = i + monde.voisin[d], p = monde.proprio[j], mur = monde.mur;
  if (!(p !== 0 && soucheDe[p] !== si && (mur[i + monde.pasX[d]] | mur[i + monde.pasY[d]]) === 0)) return false;
  const T = monde.travail;
  if (T.unPacte === 0) return true;
  const a = monde.proprio[i], pd = T.pacteDe;
  return !((a === 1 && pd[p] === 1) || (p === 1 && pd[a] === 1));
}

/**
 * Point d'appel demandeContact (transport.js) : la demande γ du contact, dans le système de S de l'organisme en cours
 * (monde.travail.systeme : o, k, n ; diag et rhs dans l'ordre de org.liste). T.gC, remis à 0 par l'assemblage, reçoit γ.
 */
export function demandeContact(monde, diag, rhs) {
  const T = monde.travail, sys = T.systeme;
  if (sys.k !== 0 || !actif(monde)) return;
  remplirSouches(monde);
  const org = monde.organismes[sys.o], n = sys.n, liste = org.liste, phi = monde.phi[0], soucheDe = T.soucheDe;
  const si = soucheDe[org.id], phiM = CONTACT.phiM, tous = org.etatJ2.morsure === 1, gC = T.gC;
  const couloir = org.couloir, proprio = monde.proprio, voisin = monde.voisin;
  for (let a = 0; a < n; a++) {
    const i = liste[a];
    if (!(phi[i] > phiM)) continue;
    // γM si la cellule est dans un couloir de Morsure de o vers l'organisme d'une voisine étrangère (bit de son numéro ;
    // § 3.10.1, § 3.10.3, décision 56),
    // ou si toutes mordent (option morsure de la scène contact)
    let v = 0, m = tous ? 1 : 0;
    for (let d = 0; d < 8; d++) if (etrangere(monde, i, d, si, soucheDe)) { v = 1; m |= (couloir[i] >> proprio[i + voisin[d]]) & 1; }
    if (v === 0) continue;
    const g = m === 1 ? CONTACT.gammaM : CONTACT.gamma;
    gC[a] = g; diag[a] += g; rhs[a] += g * phiM;
  }
}

/**
 * Point d'appel arbitrageNaissance (croissance.js) : o1, le gagnant de la règle du J1 (la plus forte demande, sans égalité
 * exacte) ; o2, l'organisme de la plus forte demande des autres, ou 0 : cherché ici, dans monde.travail.valeurOrg (la plus
 * forte demande de chaque organisme pour chaque cellule). La cellule va à o1, sauf si la demande d'un autre organisme en
 * est à EGALITE_NAISSANCE ou moins : à personne. (À l'acte 0, o1 tout de suite : aucun nombre à virgule dans une fonction
 * appelée à chaque naissance, que l'interpréteur mettrait en boîte.)
 */
export function arbitrageNaissance(monde, i, o1, o2) {
  if (o1 === 0 || (monde.etat.acte | 0) < 1) return o1;
  // (décision 66 du cahier du jalon 2 : appelée une fois par naissance, sans o2, elle ne lit que le drapeau entier que
  // demander (croissance.js, disputee) a noté pour o1 = le gagnant de la règle du J1, l'organisme de la pointe qui fait
  // la plus forte demande ; même règle, faite à chaque demande par une fonction compilée tôt)
  if (o2 === 0 && o1 === monde.proprio[monde.travail.quiDemande[i]]) return monde.travail.disputeNaissance[i] === 1 ? 0 : o1;
  const v = monde.travail.valeurOrg, N = monde.N, v1 = v[o1 * N + i];
  for (let o = 1; o <= ORGANISMES_MAX; o++) {
    if (o === o1 || (o2 !== 0 && o !== o2)) continue;
    const w = v[o * N + i];
    if (w >= 0 && v1 - w <= EGALITE_NAISSANCE) return 0;
  }
  return o1;
}

/** Diastole de l'organisme : la seconde moitié du battement de son cœur de départ (sans cœur : non). */
function diastole(monde, org) {
  const coeurs = org.etat.coeurs; if (coeurs.length === 0) return false;
  const per = org.P.periodePouls | 0, age = ((monde.tic - coeurs[0].prochain) % per + per) % per;
  return age / per >= 0.5;
}

/** Étape 11 du tic (tic ≡ 1) : forces sur l'état figé, puis transferts et morts. */
export function etapeContacts(monde) {
  if (!actif(monde)) { compterContacts(monde, 0); return; }
  remplirSouches(monde);
  const T = monde.travail, O = monde.organismes, nO = O.length, N = monde.N, K = monde.K, dt = monde.dt;
  const { proprio, voisin, m, vol } = monde, soucheDe = T.soucheDe, cF = T.cF, cK = T.cK, cA = T.cA, cDm = T.cDm, cQ = T.cQ;
  const contactN = monde.contactN, tenue = T.contactTenue, pression = T.contactPression, liste = T.cListe;
  const ciO = T.organes.citerne, fpO = T.organes.paroi;   // (les cellules des Citernes actives : lot E4 du J3, organes/organes.js)
  const kC = REGLAGE_CONTACT.kC, r0 = REGLAGE_CONTACT.r0, ePerte = REGLAGE_CONTACT.paroiPerte, paires = T.paires, LO = ORGANISMES_MAX + 1, sansK = (REGLAGE_CONTACT.force & 2) === 2 ? 1 : 0;
  contactN.fill(0); tenue.fill(0); pression.fill(0); paires.fill(0);
  // ---- phase 1 : forces propres, voisines étrangères, cellules au contact (par organisme croissant, liste dans l'ordre) ----
  if (PRES.force > 0) { T.pres?.fill(0); for (let id = 1; id < nO; id++) marquerPres(monde, O[id]); }
  let nL = 0;
  for (let id = 1; id < nO; id++) {
    const org = O[id], si = soucheDe[id], livre = org.livre, iF = REGLAGE_CONTACT.mordant / (10 * dt);
    for (let a = 0; a < org.n; a++) {
      const i = org.liste[a];
      let k = 0;
      for (let d = 0; d < 8; d++) if (etrangere(monde, i, d, si, soucheDe)) { k++; paires[id * LO + proprio[i + voisin[d]]] = 1; }
      cK[i] = k; cF[i] = livre[i] * iF * (PRES.force > 0 && T.pres[i] === 1 ? 1 + PRES.force : 1); cA[i] = 0; cDm[i] = 0;
      if (k > 0) liste[nL++] = i;
    }
  }
  // les compteurs des tissus passifs (J3-04), sur les cellules au contact de cette phase (cK)
  compterContacts(monde, 1);
  // forces reçues : f_ij = F_i/k_i vers chaque voisine étrangère
  for (let c = 0; c < nL; c++) {
    const i = liste[c], F = cF[i]; if (!(F > 0)) continue;
    const f = sansK === 1 ? F : F / cK[i], si = soucheDe[proprio[i]];
    for (let d = 0; d < 8; d++) if (etrangere(monde, i, d, si, soucheDe)) cA[i + voisin[d]] += f;
  }
  // tenue, pression, perte, champ 21
  for (let c = 0; c < nL; c++) {
    const j = liste[c], org = O[proprio[j]], Nj = cA[j] - cF[j], sj = T.sK[0][j];
    // (la paroi d'une cellule de Bouche active × 0,7, lot E4b : organes/organes.js ; 1 ailleurs, au bit près)
    const paroi = org.etatJ2.paroi * fpO[j];
    let R = r0 * m[j] * paroi * (0.5 + sj);
    if (diastole(monde, org)) R *= 0.5;
    tenue[j] = R; pression[j] = Nj;
    const exces = Nj - R;
    if (exces > 0) {
      // (décision 71 : la perte se divise par paroi^e, e = REGLAGE_CONTACT.paroiPerte ; l'affichage la suit)
      const pe = ePerte === 0 ? 1 : ePerte === 1 ? paroi : paroi * paroi;
      const dm = kC * exces / pe;
      cDm[j] = dm < m[j] ? dm : m[j];
      const t = Math.ceil(pe * m[j] / (6 * kC * exces));
      contactN[j] = t < 254 ? t : 254;
    } else contactN[j] = 255;
  }
  // la merci (traiter.js), sur l'état figé de la phase 1 : forces F, voisines k et tenue R de ce pas
  evaluerMercis(monde, sansK);
  noterFaims(monde);   // (décision 194, point 4 : lesquels de ces pas sont de la faim, pour la carte de fin ; coups.js)
  // ---- phase 2 : parts de chaque nutriment, toutes calculées sur l'état figé ----
  for (let c = 0; c < nL; c++) {
    const j = liste[c], dm = cDm[j]; if (!(dm > 0)) continue;
    const P = O[proprio[j]].P, r = dm / m[j];
    // (Citerne mordue, lot E4 du J3 : la cellule d'une Citerne active cède en plus la moitié de son stock mobile restant,
    // partagée comme le reste ; 0 ailleurs ; un produit sans branche, citerne valant 0 ou 1 : une branche jamais prise
    // désoptimiserait l'étape à la première Citerne mordue)
    const fc = PART_MORDUE * ciO[j];
    for (let k = 0; k < K; k++) {
      const st = (P.capacite[k] * m[j] + P.capaciteVeine[k] * vol[j]) * monde.facteurC[j] * monde.phi[k][j];
      cQ[k][j] = r * (P.composition[k] * m[j] + monde.mtEcart[k][j] + st + monde.provision[k][j]) + fc * (1 - r) * st;
    }
  }
  // retraits : le tissu, le stock mobile (la concentration suit la capacité), la réserve ; la moitié au sol
  for (let c = 0; c < nL; c++) {
    const j = liste[c], dm = cDm[j]; if (!(dm > 0)) continue;
    const org = O[proprio[j]], P = org.P, r = dm / m[j], mAvant = m[j], mApres = mAvant - dm, cx = org.etatJ2.contact;
    if (monde.gisement[j] !== 0) garderSol(monde, j);   // (décision 194 : ce que ta Morsure prend se lit sur le sol d'avant)
    for (let k = 0; k < K; k++) {
      const Cav = P.capacite[k] * mAvant + P.capaciteVeine[k] * vol[j], Cap = P.capacite[k] * mApres + P.capaciteVeine[k] * vol[j];
      const stock = Cav * monde.phi[k][j] * (1 - r) * (1 - PART_MORDUE * ciO[j]);
      monde.phi[k][j] = Cap > 0 ? stock / Cap : 0;
      monde.provision[k][j] *= 1 - r;
      monde.mtEcart[k][j] *= 1 - r;   // (mt perd la part Δm/m, J3-02 : l'écart aussi)
      // (une cellule qui perd tout : r = 1, son stock mobile s'annule avec sa capacité)
      const Q = cQ[k][j], moitie = 0.5 * Q;
      monde.appels.solDe(monde, j, k, moitie, 2);
      cx.cede[k] += Q; cx.sol[k] += moitie;
    }
    m[j] = mApres;
  }
  // parts reçues : l'autre moitié, au prorata de f_ij, à la réserve de chaque attaquante (la dernière prend le reste)
  for (let c = 0; c < nL; c++) {
    const j = liste[c], dm = cDm[j]; if (!(dm > 0)) continue;
    const A = cA[j];
    for (let k = 0; k < K; k++) {
      const moitie = 0.5 * cQ[k][j]; let reste = moitie, vus = 0, nb = 0;
      for (let d = 0; d < 8; d++) { const i = j + voisin[d]; if (proprio[i] !== 0 && cF[i] > 0 && cK[i] > 0 && etrangere(monde, j, d, soucheDe[proprio[j]], soucheDe)) nb++; }
      for (let d = 0; d < 8; d++) {
        const i = j + voisin[d];
        if (!(proprio[i] !== 0 && cF[i] > 0 && cK[i] > 0 && etrangere(monde, j, d, soucheDe[proprio[j]], soucheDe))) continue;
        vus++;
        const q = vus < nb ? moitie * (sansK === 1 ? cF[i] : cF[i] / cK[i]) / A : reste;
        reste -= q;
        const att = O[proprio[i]];
        monde.provision[k][i] += q; att.etatJ2.contact.recu[k] += q;
        // (décision 45 : le S que le joueur prend à une rivale compte à sa prise, § 3.10.6 ; celui qu'une cellule du joueur
        // prend en mordant, option morsure ou couloir de Morsure vers la mordue, est la source du fait 6, marques.js.
        // Décision 101 e du J3, lot R5 : la prise est par paire, à l'indice de l'attaquante, joueur ou rivale ; forme
        // d'avant : « if (k === 0 && att.joueur) { … if (!vict.joueur) vict.etatJ2.prise += q; … } », le joueur seul)
        if (k === 0) {
          const vict = O[proprio[j]];
          if (!vict.joueur) vict.etatJ2.prise[proprio[i]] += q;
          if (att.joueur && (att.etatJ2.morsure === 1 || ((att.couloir[i] >> proprio[j]) & 1) === 1)) att.etatJ2.evolution.morsure += q;
        }
      }
    }
  }
  // ---- morts, en deux phases, sans refuge ----
  const mourante = T.mourante; let nM = 0;
  const morts = T.morts;
  for (let id = 1; id < nO; id++) {
    const mMort = O[id].P.mMort;
    for (let c = 0; c < nL; c++) { const j = liste[c]; if (proprio[j] === id && cDm[j] > 0 && m[j] <= mMort) { morts[nM++] = j; mourante[j] = 1; } }
  }
  releverMorsures(monde, morts, nM);   // (décision 194 d : ce que tes Morsures prennent à la rivale visée, au tic même ; coups.js)
  // (sprint S1, § 2.16 : la cause d'une rupture du joueur ; rupture.js ; décision 163 g : la Morsure, ou l'usure)
  for (let a = 0; a < nM; a++) { const j = morts[a], org = O[proprio[j]]; org.etatJ2.contact.mortes++; noterMorteVisee(monde, j); causeMort(monde, causeAuContact(monde, j)); mourir(monde, org, j); }
  causeMort(monde, 0);
  for (let a = 0; a < nM; a++) mourante[morts[a]] = 0;
  for (let id = 1; id < nO; id++) O[id].livre.fill(0);
  for (let k = 0; k < K; k++) { const q = cQ[k]; for (let c = 0; c < nL; c++) q[liste[c]] = 0; }
  // ---- souche touchée, paires nouées ----
  for (let id = 1; id < nO; id++) {
    const org = O[id], suite = org.pasContactSuite;
    for (let o2 = 1; o2 < nO; o2++) {
      if (o2 === id) continue;
      const touche = paires[id * LO + o2] | paires[o2 * LO + id];
      const s = touche ? Math.min(255, suite[o2 - 1] + 1) : 0; suite[o2 - 1] = s;
      if (s >= PAS_TOUCHEE) org.etatJ2.touchees |= 1 << soucheDe[o2];
      if (touche && o2 > id && (org.etatJ2.noues & (1 << o2)) === 0) {
        org.etatJ2.noues |= 1 << o2; O[o2].etatJ2.noues |= 1 << id;
        publier(monde, 'contactNoue', { org: id, autre: o2 });
      }
    }
  }
}

/** (décision 163 g) Une mort au contact est celle d'une Morsure quand une Morsure posée sur le joueur est à 6 cellules ou moins, de colonne et de
 * ligne (la règle de l'amendement 162, que l'écran applique au combat : interface/ressenti.js, PRES_MORSURE). */
export const MORSURE_PRES = 6;
// la cause de la mort de la cellule j au contact : Morsure d'une rivale sur le joueur tout près, sinon usure
function causeAuContact(monde, j) {
  const O = monde.organismes, L = monde.L, x = j % L, y = (j - x) / L; let morsure = 0;
  for (let o = 2; o < O.length; o++) {
    const I = O[o].etat.intentions;
    for (let a = 0; a < I.length; a++) {
      const dx = I[a].x - x, dy = I[a].y - y;
      if (I[a].type === TYPE_MORSURE && I[a].cible === 1 && dx <= MORSURE_PRES && dx >= -MORSURE_PRES && dy <= MORSURE_PRES && dy >= -MORSURE_PRES) morsure = 1;
    }
  }
  return morsure === 1 ? CAUSES_RUPTURE.morsure : CAUSES_RUPTURE.usure;
}

// ---------------------------------------------------------------- J2-02 b : relevé des épisodes de Morsure (tâche 10)
// Cahier du jalon 2, J2-02 (b) : un épisode de Morsure va de la pose de l'épingle à son retrait ; il est figé si son couloir
// passe plus de 10 pouls de suite sans qu'aucune cellule n'y change de propriétaire. Les événements du monde (§ 3.6) ne
// disent ni la pose ni le retrait d'une épingle, ni les cellules d'un couloir : le suivi ci-dessous (creerSuiviEpisodes,
// suivreEpisodes après chaque tic, cloreSuivi à la fin) les relève HORS du monde, dans sa propre liste d'événements du
// relevé, sans rien écrire dans la partie (ni état, ni monde.travail, ni monde.evenements) ; releverEpisodes les lit.
// **Choix** (au directeur, docs/v2/j2/lot-0a.md) :
// - « plus de 10 pouls de suite » : plus de 600 tics écoulés entre deux tics de changement, ou entre la pose (ou le dernier
//   changement) et le retrait ; exactement 600 ne fige pas ;
// - le couloir est celui de l'organisme vers l'organisme visé (bit `cible`, son numéro, de org.couloir, tel qu'il est après
//   le tic ; décision 56) :
//   deux épingles de même cible le partagent, et un changement y compte pour les deux ;
// - un changement de propriétaire est toute différence de monde.proprio d'un tic au suivant dans le couloir : prise,
//   mort, naissance, de l'attaquante comme de la mordue ;
// - le retrait : l'épingle a quitté org.etat.intentions (rappeler, cible perdue en fin de pouls), ou l'organisme n'a plus de
//   cellule ; un épisode encore ouvert à la fin de la partie se clôt à finReleve (ou, sans elle, au dernier tic lu) et
//   compte, marqué coupe (comme la vie d'une Boucle coupée par la fin de partie, Choix 13).

/** Calme au-delà duquel un épisode est figé : 10 pouls, en tics (plus de 600 tics écoulés sans changement). */
export const CALME_FIGE = 600;

/**
 * Le suivi des épisodes d'une partie : tout est alloué ici, une fois ; suivreEpisodes n'alloue que pour ranger un
 * événement du relevé. Il garde, hors du monde, le propriétaire de chaque cellule au tic précédent et les épingles de
 * Morsure ouvertes. @returns {{ evenements: object[] }} et ses tableaux de travail
 */
export function creerSuiviEpisodes(monde) {
  const LO = ORGANISMES_MAX + 1;
  return {
    evenements: [],
    avant: Uint8Array.from(monde.proprio),
    vu: new Int32Array(LO),                 // par organisme, le plus grand numéro d'épingle déjà vu
    ouvOrg: [], ouvN: [], ouvCible: [],      // les épingles de Morsure ouvertes
    paire: new Uint8Array(LO * LO),          // (org, cible) déjà comptée à ce tic
  };
}

/**
 * Après chaque tic (monde.tic vient d'avancer : le tic joué est monde.tic − 1) : range morsurePosee { org, epingle, cible }
 * (au tic t0 de l'épingle), morsureLevee { org, epingle } et couloirChange { org, cible, cellules } (une fois par couple
 * (org, cible) ouvert dont le couloir a au moins une cellule qui a changé de propriétaire à ce tic).
 */
export function suivreEpisodes(suivi, monde) {
  const tic = monde.tic - 1, O = monde.organismes, ev = suivi.evenements, vu = suivi.vu;
  const ouvOrg = suivi.ouvOrg, ouvN = suivi.ouvN, ouvCible = suivi.ouvCible;
  // les retraits
  for (let a = 0; a < ouvOrg.length;) {
    const org = O[ouvOrg[a]], n = ouvN[a], liste = org.etat.intentions;
    let vit = false;
    if (org.n > 0) for (let b = 0; b < liste.length; b++) if (liste[b].n === n && liste[b].type === TYPE_MORSURE) { vit = true; break; }
    if (vit) { a++; continue; }
    ev.push({ tic, type: 'morsureLevee', org: ouvOrg[a], epingle: n });
    ouvOrg.splice(a, 1); ouvN.splice(a, 1); ouvCible.splice(a, 1);
  }
  // les poses (numéros d'épingle croissants par organisme)
  for (let id = 1; id < O.length; id++) {
    const org = O[id], liste = org.etat.intentions;
    let max = vu[id];
    for (let b = 0; b < liste.length; b++) {
      const t = liste[b];
      if (t.n <= vu[id]) continue;
      if (t.n > max) max = t.n;
      if (t.type !== TYPE_MORSURE || org.n === 0) continue;
      ev.push({ tic: t.t0, type: 'morsurePosee', org: id, epingle: t.n, cible: t.cible });
      ouvOrg.push(id); ouvN.push(t.n); ouvCible.push(t.cible);
    }
    vu[id] = max;
  }
  // les changements de propriétaire dans les couloirs ouverts
  const proprio = monde.proprio, avant = suivi.avant, paire = suivi.paire, N = monde.N, LO = ORGANISMES_MAX + 1;
  for (let a = 0; a < ouvOrg.length; a++) {
    const id = ouvOrg[a], cible = ouvCible[a], p = id * LO + cible;
    if (paire[p] !== 0) continue;
    paire[p] = 1;
    const cou = O[id].couloir, bit = 1 << cible;
    let c = 0;
    for (let i = 0; i < N; i++) if ((cou[i] & bit) !== 0 && proprio[i] !== avant[i]) c++;
    if (c > 0) ev.push({ tic, type: 'couloirChange', org: id, cible, cellules: c });
  }
  for (let a = 0; a < ouvOrg.length; a++) paire[ouvOrg[a] * LO + ouvCible[a]] = 0;
  avant.set(proprio);
}

/** Fin de la partie relevée : range finReleve au dernier tic joué (les épisodes encore ouverts s'y closent, coupés). */
export function cloreSuivi(suivi, monde) { suivi.evenements.push({ tic: monde.tic - 1, type: 'finReleve' }); }

/**
 * Relevé des épisodes de Morsure (J2-02 b) : `evenements`, la suite des événements du relevé dans l'ordre des tics (les
 * autres types, dont ceux du monde, sont ignorés). @returns {{ episodes, figes }} : episodes, dans l'ordre des poses,
 * chacun { org, epingle, cible, debut, fin, changements, calmeMax, fige, coupe } (calmeMax : le plus long calme en tics) ;
 * figes, ceux d'entre eux qui sont figés (calmeMax > CALME_FIGE).
 */
export function releverEpisodes(evenements) {
  const episodes = [], ouverts = [];
  let dernierTic = 0;
  const clore = (e, tic, coupe) => {
    e.fin = tic; e.calmeMax = Math.max(e.calmeMax, tic - e.dernier); e.coupe = coupe; e.fige = e.calmeMax > CALME_FIGE;
  };
  let fin = null;
  for (const x of evenements) {
    if (x.type === 'morsurePosee') {
      if (ouverts.some(e => e.org === x.org && e.epingle === x.epingle)) continue;
      const e = { org: x.org, epingle: x.epingle, cible: x.cible, debut: x.tic, fin: x.tic, changements: 0, calmeMax: 0, fige: false, coupe: false, dernier: x.tic };
      episodes.push(e); ouverts.push(e);
    } else if (x.type === 'morsureLevee') {
      const a = ouverts.findIndex(e => e.org === x.org && e.epingle === x.epingle);
      if (a >= 0) { clore(ouverts[a], x.tic, false); ouverts.splice(a, 1); }
    } else if (x.type === 'couloirChange') {
      for (const e of ouverts) {
        if (e.org !== x.org || e.cible !== x.cible) continue;
        e.calmeMax = Math.max(e.calmeMax, x.tic - e.dernier); e.dernier = x.tic; e.changements++;
      }
    } else if (x.type === 'finReleve') { fin = x.tic; break; }
    else continue;
    dernierTic = x.tic;
  }
  for (const e of ouverts) clore(e, fin !== null ? fin : dernierTic, true);
  for (const e of episodes) delete e.dernier;
  return { episodes, figes: episodes.filter(e => e.fige) };
}
