// PLASMODE v2 — le contact entre organismes (cahier du jalon 2, § 3.10.1 ; la merci, § 3.10.6, est évaluée ici, sur l'état
// figé de la phase 1 : traiter.js, evaluerMercis).
//
// Demande (chaque tic, transport.js, point d'appel demandeContact) : une cellule vivante i de o reçoit γ = 0,25 /s si elle a
// une voisine d'une autre souche (8 voisines, pas ouvert : une diagonale dont une cellule de coin est un mur est fermée) et
// si φ_S,i > φM = 0,3 au tic précédent (la concentration du début du tic) ; γM = 2 /s si de plus o mord cette souche (option
// morsure de la scène contact ; les couloirs de Morsure des épingles, § 3.10.3, à la tâche 4). Dans le seul système de S
// (nutriment 0) : diag += γ, rhs += γ·φM. La consommation κ = γ·max(0 ; φ* − φM), lue sur la solution, est brûlée (ligne
// Entretien de o) et mise au livre (org.livre, par cellule) : transport.js, avec les autres transferts.
// Forces, au tic ≡ 1 (étape 11, etapeContacts), phase 1 sur l'état figé : F_i = livre_i/(10·dt) ; k_i, le nombre de voisines
// d'une autre souche ; f_ij = F_i/k_i ; N_j = Σ_i f_ij − F_j ; tenue R_j = r0·m_j·paroi·(0,5 + s_j), divisée par 2 si
// l'organisme de j est en diastole (seconde moitié du battement de son cœur de départ, coeurs[0] ; un organisme sans cœur :
// pas de diastole, Choix) ; Δm_j = min(m_j ; kC·max(0 ; N_j − R_j)). Phase 2 : pour chaque nutriment, la part Δm_j/m_j du
// tissu, du stock mobile et de la réserve de j (le chantier reste : Choix) quitte j ; toutes les parts sont calculées sur
// l'état figé avant d'être appliquées ; chacune se partage entre les attaquantes au prorata de f_ij, moitié à leur réserve,
// moitié au sol de la case j (sol « combat » : le point d'appel solDe, nature 2 ; neutre, des détritus ordinaires). Puis
// m_j −= Δm_j, puis les morts (cellules à mMort ou dessous, en deux phases, sans refuge : un cœur sur une cellule tuée
// meurt avec elle), puis livre ← 0 partout.
// Au bilan : la part reçue en réserve est un Échange positif de l'attaquante (etatJ2.contact.recu) et négatif de la mordue
// (etatJ2.contact.cede, qui compte aussi la moitié au sol) ; la moitié au sol (etatJ2.contact.sol) est une Perte de la
// mordue, ajoutée à la ligne L7 par le bilan du pouls (bilan.js) ;
// le brûlé de la demande est l'Entretien de l'attaquante (ligne L2 ; etatJ2.contact.brule à part).
// Affichage : champ 21 (contactN) = min(254 ; ceil(m_j/(6·kC·(N_j − R_j)))) quand N_j > R_j, 255 pour une cellule au
// contact qui ne perd pas, 0 ailleurs ; tenue et pression du dernier pas dans monde.travail (champ 34).
// Naissance disputée (croissance.js, point d'appel arbitrageNaissance) : la cellule va au plus grand min_k chantier/comp ;
// si la meilleure demande d'un autre organisme en est à 1e-12 ou moins, à personne (les chantiers restent).
// Souche touchée : deux organismes au contact à 6 pas de suite (un pouls) ont touché la souche l'un de l'autre
// (etatJ2.touchees, bit de la souche) ; contactNoue { org, autre } est publié au premier contact de la paire.
// Les règles du contact jouent dans un lieu ou une scène du J2 (monde.etat.acte ≥ 1, comme le Lobe gras) : à l'acte 0, les
// mondes du J1 à deux organismes gardent leur tic au bit près (Choix, signalé au directeur).

import { ORGANISMES_MAX, publier } from './monde.js';
import { mourir } from './corps.js';
import { evaluerMercis } from './traiter.js';

/** Les constantes du cahier (§ 3.10.1). */
export const CONTACT = Object.freeze({ gamma: 0.25, gammaM: 2, phiM: 0.3, r0: 1, kC: 0.1 });
/** Écart sous lequel deux demandes d'une naissance disputée sont égales (§ 3.10.1, Choix contre l'ordre des sommes). */
export const EGALITE_NAISSANCE = 1e-12;
/**
 * Réglage du contact (repli du § 6 du cahier sur J2-02 : r0 puis kC dans les données, par pas de 10 %) : les valeurs en jeu,
 * celles du cahier tant que le repli n'est pas pris. Les outils de mesure le changent avant de créer leurs parties.
 */
export const REGLAGE_CONTACT = { r0: CONTACT.r0, kC: CONTACT.kC, force: 0 };
const PAS_TOUCHEE = 6;

/** Les règles du contact jouent-elles dans ce monde ? (un lieu ou une scène du J2, deux organismes au moins) */
function actif(monde) { return (monde.etat.acte | 0) >= 1 && monde.organismes.length > 2; }

/** Installe les tableaux de travail du contact (appelée par installerRegles, avant la chauffe). */
export function installerContacts(monde) {
  const N = monde.N, T = monde.travail;
  // demande du système en cours, par indice local (transport.js la lit pour la consommation) ; φM pour transport.js
  T.gC = new Float64Array(N); T.phiM = CONTACT.phiM;
  // souche de chaque numéro d'organisme
  T.soucheDe = new Int32Array(ORGANISMES_MAX + 1);
  // phase 1 : force propre, nombre de voisines étrangères, force reçue, perte ; phase 2 : part du tissu à retirer et parts
  // de chaque nutriment
  T.cF = new Float64Array(N); T.cK = new Uint8Array(N); T.cA = new Float64Array(N); T.cDm = new Float64Array(N);
  T.cQ = Array.from({ length: monde.K }, () => new Float64Array(N));
  T.cListe = new Int32Array(N);
  // contact des paires ce pas (o * (ORGANISMES_MAX + 1) + o2)
  T.paires = new Uint8Array((ORGANISMES_MAX + 1) * (ORGANISMES_MAX + 1));
  // tenue R et pression N du dernier pas de contact (champ 34 de la trame) : tirées de l'état à chaque pas, pas déclarées
  // (une partie reprise d'un instantané les retrouve au pas suivant) ; lisibles par monde.contactTenue et
  // monde.contactPression (propriétés non énumérables : l'instantané ne les voit pas)
  T.contactTenue = new Float64Array(N); T.contactPression = new Float64Array(N);
  Object.defineProperty(monde, 'contactTenue', { value: T.contactTenue, writable: true, enumerable: false, configurable: true });
  Object.defineProperty(monde, 'contactPression', { value: T.contactPression, writable: true, enumerable: false, configurable: true });
}

function remplirSouches(monde) {
  const s = monde.travail.soucheDe, O = monde.organismes;
  s[0] = 0;
  for (let id = 1; id < O.length; id++) s[id] = O[id].etatJ2.souche | 0;
}

/** La cellule j est-elle une voisine d'une autre souche de i (souche si), par le pas d ? (j vivante, pas ouvert) */
function etrangere(monde, i, d, si, soucheDe) {
  const j = i + monde.voisin[d], p = monde.proprio[j], mur = monde.mur;
  return p !== 0 && soucheDe[p] !== si && (mur[i + monde.pasX[d]] | mur[i + monde.pasY[d]]) === 0;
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
    // γM si la cellule est dans un couloir de Morsure de o vers la souche d'une voisine étrangère (§ 3.10.1, § 3.10.3),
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
  if (!actif(monde)) return;
  remplirSouches(monde);
  const T = monde.travail, O = monde.organismes, nO = O.length, N = monde.N, K = monde.K, dt = monde.dt;
  const { proprio, voisin, m, vol } = monde, soucheDe = T.soucheDe, cF = T.cF, cK = T.cK, cA = T.cA, cDm = T.cDm, cQ = T.cQ;
  const contactN = monde.contactN, tenue = T.contactTenue, pression = T.contactPression, liste = T.cListe;
  const kC = REGLAGE_CONTACT.kC, r0 = REGLAGE_CONTACT.r0, paires = T.paires, LO = ORGANISMES_MAX + 1, sansK = (REGLAGE_CONTACT.force & 2) === 2 ? 1 : 0;
  contactN.fill(0); tenue.fill(0); pression.fill(0); paires.fill(0);
  // ---- phase 1 : forces propres, voisines étrangères, cellules au contact (par organisme croissant, liste dans l'ordre) ----
  let nL = 0;
  for (let id = 1; id < nO; id++) {
    const org = O[id], si = soucheDe[id], livre = org.livre, iF = 1 / (10 * dt);
    for (let a = 0; a < org.n; a++) {
      const i = org.liste[a];
      let k = 0;
      for (let d = 0; d < 8; d++) if (etrangere(monde, i, d, si, soucheDe)) { k++; paires[id * LO + proprio[i + voisin[d]]] = 1; }
      cK[i] = k; cF[i] = livre[i] * iF; cA[i] = 0; cDm[i] = 0;
      if (k > 0) liste[nL++] = i;
    }
  }
  // forces reçues : f_ij = F_i/k_i vers chaque voisine étrangère
  for (let c = 0; c < nL; c++) {
    const i = liste[c], F = cF[i]; if (!(F > 0)) continue;
    const f = sansK === 1 ? F : F / cK[i], si = soucheDe[proprio[i]];
    for (let d = 0; d < 8; d++) if (etrangere(monde, i, d, si, soucheDe)) cA[i + voisin[d]] += f;
  }
  // tenue, pression, perte, champ 21
  for (let c = 0; c < nL; c++) {
    const j = liste[c], org = O[proprio[j]], Nj = cA[j] - cF[j], sj = T.sK[0][j];
    let R = r0 * m[j] * org.etatJ2.paroi * (0.5 + sj);
    if (diastole(monde, org)) R *= 0.5;
    tenue[j] = R; pression[j] = Nj;
    const exces = Nj - R;
    if (exces > 0) {
      const dm = kC * exces;
      cDm[j] = dm < m[j] ? dm : m[j];
      const t = Math.ceil(m[j] / (6 * kC * exces));
      contactN[j] = t < 254 ? t : 254;
    } else contactN[j] = 255;
  }
  // la merci (traiter.js), sur l'état figé de la phase 1 : forces F, voisines k et tenue R de ce pas
  evaluerMercis(monde, sansK);
  // ---- phase 2 : parts de chaque nutriment, toutes calculées sur l'état figé ----
  for (let c = 0; c < nL; c++) {
    const j = liste[c], dm = cDm[j]; if (!(dm > 0)) continue;
    const P = O[proprio[j]].P, r = dm / m[j];
    for (let k = 0; k < K; k++) cQ[k][j] = r * (P.composition[k] * m[j] + (P.capacite[k] * m[j] + P.capaciteVeine[k] * vol[j]) * monde.phi[k][j] + monde.provision[k][j]);
  }
  // retraits : le tissu, le stock mobile (la concentration suit la capacité), la réserve ; la moitié au sol
  for (let c = 0; c < nL; c++) {
    const j = liste[c], dm = cDm[j]; if (!(dm > 0)) continue;
    const org = O[proprio[j]], P = org.P, r = dm / m[j], mAvant = m[j], mApres = mAvant - dm, cx = org.etatJ2.contact;
    for (let k = 0; k < K; k++) {
      const Cav = P.capacite[k] * mAvant + P.capaciteVeine[k] * vol[j], Cap = P.capacite[k] * mApres + P.capaciteVeine[k] * vol[j];
      const stock = Cav * monde.phi[k][j] * (1 - r);
      monde.phi[k][j] = Cap > 0 ? stock / Cap : 0;
      monde.provision[k][j] *= 1 - r;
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
        // prend en mordant, option morsure ou couloir de Morsure vers la mordue, est la source du fait 6, marques.js)
        if (k === 0 && att.joueur) {
          const vict = O[proprio[j]];
          if (!vict.joueur) vict.etatJ2.prise += q;
          if (att.etatJ2.morsure === 1 || ((att.couloir[i] >> proprio[j]) & 1) === 1) att.etatJ2.evolution.morsure += q;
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
  for (let a = 0; a < nM; a++) { const j = morts[a], org = O[proprio[j]]; org.etatJ2.contact.mortes++; mourir(monde, org, j); }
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

/**
 * Relevé des épisodes de contact (J2-02 b, tâche 10) : `evenements`, une suite d'événements du monde ; rend
 * `{ episodes, figes }`. Neutre : deux listes vides.
 */
export function releverEpisodes(evenements) { void evenements; return { episodes: [], figes: [] }; }
