// PLASMODE v2 — le tissu suit l'usage. Biomasse visée t = s / (usageDemi + s), s = usage − usage0, où l'usage est le
// flux net qui traverse la cellule (plus ses appétits et son absorption) ; une voisine de tronc est entretenue comme
// sa gaine ; une grosse veine protège sa cellule ; le tissu posé sur un gisement est entretenu au moins à mNourrie.
// Au-dessus de sa cible, le tissu se résorbe en tauTissu : une part `recyclage` de sa matière va à la réserve de la
// cellule, le reste brûle. Une cellule mal entretenue (satisfaction sous sFaim) se digère : la part de son tissu faite
// du nutriment qui manque à l'entretien brûle, les autres composants retournent à sa réserve.
// Un cœur repu n'affame jamais sa propre cellule (arbitrage 2 du directeur sur la correction 2 du lot A) : son puits éteint
// (hK = 0, transport.js) ne coupe que le prélèvement vers le trésor ; la cellule d'un cœur repu d'au moins un nutriment
// garde au moins sa cible d'empreinte, la biomasse visée d'une empreinte pleine (pEmpreinte), même quand le flux qui
// l'entretenait (le prélèvement, puis ses veines et leur empreinte) s'est éteint.
// L'épaississement (vers la cible) se fait dans transport.js, avec la matière des chantiers.
// La matière de tissu par cellule (J3-02, cahier du jalon 3, partie 1 § 2.2) : mt[k][i] = composition[k]·m[i] +
// mtEcart[k][i], où composition est celle de l'ordinaire de l'organisme (org.P.composition) et mtEcart l'écart du tissu de
// la cellule à un tissu ordinaire de même biomasse (0 pour une cellule ordinaire : un organe de m = 1 a mtEcart = 0,5 en P).
// Toute perte de biomasse Δm (résorption, autodigestion, fonte de Rendre, morsure) rend composition·Δm plus la part Δm/m
// de l'écart, et l'écart garde la part (m − Δm)/m : chaque mt[k] perd exactement Δm/m. Choix (lot C1) : l'écart est
// stocké, et non mt lui-même, pour qu'une cellule ordinaire calcule bit pour bit ce qu'elle calculait au J2 (à K = 1, et
// dans les journaux enregistrés, aucun mtEcart n'est jamais écrit : le champ, déclaré j2, reste neutre).

import { ordre } from './monde.js';
import { estNeutre, modeJeu } from './appels.js';
import { verserBrule } from './corps.js';
import { PC, PC_TAILLE } from './evolution/alleles.js';
import { COMPOSITIONS, entretienType } from './parametres.js';

// le jeu de paramètres d'une cellule pendant une onde d'expression (décision 45 ; appels.js, modeJeu), rempli puis lu
// dans le même tic
const JEU = new Float64Array(PC_TAILLE);

/**
 * La perte par seconde du nutriment k dans la cellule vivante i (le périssable hors tissu, J3-01 ; cahier du jalon 3,
 * partie 1 § 2.1, Choix : un facteur par cellule) : celle de son organisme (org.P.perte[k], 0,0174 pour P), changée par
 * le point d'appel tauxPerte (la Citerne, l'antibiotique) s'il n'est pas neutre. Lue par le transport (stock mobile et
 * réserve) et par perirHorsTissu (chantier et trésor, perir.js).
 */
export function perteCellule(monde, k, i) {
  const taux = monde.organismes[monde.proprio[i]].P.perte[k];
  return monde.appels === null || estNeutre(monde, 'tauxPerte') ? taux : monde.appels.tauxPerte(monde, k, i, taux);
}

/**
 * comp_k(type) de l'organisme de paramètres P : P.composition[k] (l'ordinaire de l'organisme) plus le surcoût du type sur
 * l'ordinaire dans la table COMPOSITIONS (parametres.js ; J3-02). Un type inconnu, ou k au-delà de M, n'a pas de surcoût.
 */
export function compType(P, type, k) {
  const c = COMPOSITIONS[type];
  return c !== undefined && k < c.length ? P.composition[k] + (c[k] - COMPOSITIONS[0][k]) : P.composition[k];
}

/** mt[k][i], la matière du nutriment k dans le tissu de la cellule vivante i (J3-02) : composition·m + mtEcart. */
export function matiereTissu(monde, k, i) {
  return monde.organismes[monde.proprio[i]].P.composition[k] * monde.m[i] + monde.mtEcart[k][i];
}

/**
 * Pose le type `type` à la cellule vivante i sans paiement : son mt devient comp(type)·m (un kyste garde son mt). Pour
 * les essais, les scènes et les chargements ; le changement de type du jeu est payé au chantier (J3-03). Rend false, sans
 * rien changer, pour une cellule morte ou un type inconnu.
 */
export function poserTypeTissu(monde, i, type) {
  const id = monde.proprio[i];
  if (id === 0 || !(Number.isInteger(type) && type >= 0 && type < COMPOSITIONS.length)) return false;
  const P = monde.organismes[id].P, mi = monde.m[i];
  if (type !== 4) for (let k = 0; k < monde.K; k++) monde.mtEcart[k][i] = (compType(P, type, k) - P.composition[k]) * mi;
  monde.typeTissu[i] = type;
  return true;
}

/**
 * Étape du tic : biomasse visée, résorption, autodigestion ; la concentration suit la capacité. Ce que chaque organisme a
 * brûlé est versé au compte du monde par numéro croissant (l'ordre de service ne change rien : corps.js, verserBrule).
 */
export function ajusterTissu(monde) {
  const orgs = ordre(monde);
  for (let o = 0; o < orgs.length; o++) tissuOrganisme(monde, orgs[o]);
  // (point d'appel fonteRendre du J2 : la fonte des branches rendues, rendre.js ; neutre, rien)
  if (monde.appels !== null) monde.appels.fonteRendre(monde);
  verserBrule(monde);
}

function tissuOrganisme(monde, org) {
  const n = org.n; if (n === 0) return;
  const P = org.P, dt = monde.dt, K = monde.K, liste = org.liste, cu = org.etat.cumul;
  const { m, cible, usage, sat, vol, gisement, tDelie, rendue, typeTissu } = monde, ecart = monde.mtEcart, T = monde.travail, sup = T.sup, dmx = T.dmx, imx = T.imx;
  const bo = T.bruleOrg, base = org.id * K;   // le brûlé de l'organisme (versé à monde.brule par ajusterTissu)
  const kM = dt / P.tauTissu, use0 = P.usage0, useH = P.usageDemi, kGa = P.kGaine, qGa = P.qGaine;
  const pV = P.pVeine, Dprot = P.Dprotege, DprotH = P.DprotegeDemi, pI = P.pEmpreinte, mAlim = P.mNourrie;
  const recy = P.recyclage, sLow = P.sFaim, kFaim = P.kFaim * dt;
  // les cellules des cœurs repus de l'organisme (vivants, sur une cellule de l'organisme), marquées pour ce tic
  const repuIci = T.coeurRepuIci, coeurs = org.etat.coeurs, proprio = monde.proprio;
  const facteur = monde.appels === null || estNeutre(monde, 'facteurEntretien') ? null : monde.appels.facteurEntretien;
  for (let h = 0; h < coeurs.length; h++) {
    const H = coeurs[h], c = H.cellule, cv = c >= 0 ? c : 0;
    let repu = 0; for (let k = 0; k < K; k++) repu |= H.repu[k] === 1 ? 1 : 0;
    repuIci[cv] = (repu & (proprio[cv] === org.id ? 1 : 0) & (c >= 0 ? 1 : 0)) | repuIci[cv];
  }
  // (décision 45 : pendant une onde d'expression, l'entretien du sucre, de son tissu et de ses veines, suit le jeu de
  // chaque cellule ; hors onde, org.P porte le jeu du corps)
  const parCellule = modeJeu(monde, org, JEU) === 2;
  const e0 = (P.entretien[0] > 0) | (P.entretienVeine[0] > 0);
  for (let a = 0; a < n; a++) {
    const i = liste[a], mAvant = m[i], delie = tDelie[i] >= 0;
    let entretient0 = e0;
    if (parCellule) { monde.appels.parametresCellule(monde, org.id, i, JEU); entretient0 = (JEU[PC.entretien] > 0) | (JEU[PC.entretienVeine] > 0); }   // (cellule d'un corps délié : ses pertes comptent aussi à part)
    let mi = mAvant;
    let s = usage[i]; const g = kGa * (sup[i] - qGa); if (g > s) s = g; s -= use0;
    let t = s > 0 ? s / (useH + s) : 0;
    const v = dmx[i] - Dprot; if (v > 0) { const pv = pV * v / (DprotH + v); if (pv > t) t = pv; }
    if (pI > 0) { const pim = pI * imx[i]; if (pim > t) t = pim; }
    // la cellule d'un cœur repu : au moins la cible d'une empreinte pleine
    const pc = repuIci[i] === 1 ? pI : 0; if (pc > t) t = pc;
    if (t < mAlim) {   // sans court-circuit (un gisement épuisé ne désoptimise pas la fonction au bout de quelques minutes)
      let nourrie = false;
      for (let k = 0; k < K; k++) if ((gisement[i] !== 0) & (monde.reserve[k][i] > 0)) nourrie = true;
      if (nourrie) t = mAlim;
    }
    // une cellule d'une branche rendue (rendre.js) : mC = 0, et sa fonte (fonteRendre, appelée par ajusterTissu
    // après cette boucle) remplace la résorption
    const ri = rendue[i];
    cible[i] = ri === 0 ? t : 0;
    if ((t < mi) & (ri === 0)) {
      // (point d'appel facteurEntretien du J2 : attrition du territoire, lampe ; appelé seulement s'il n'est pas neutre)
      const dm = facteur !== null ? (mi - t) * kM * facteur(monde, i) : (mi - t) * kM, f = dm / mi; mi -= dm;
      for (let k = 0; k < K; k++) {
        // (mt perd la part Δm/m : composition·Δm, plus la même part de l'écart, J3-02 ; écart nul : composition·Δm + 0)
        const ek = ecart[k], e = ek[i], qe = e * f; ek[i] = e - qe;
        const q = P.composition[k] * dm + qe, r = recy * q, br = q - r;
        monde.provision[k][i] += r; bo[base + k] += br; cu.recycle[k] += r; cu.pertes[k] += br; cu.pertesDelie[k] += delie ? br : 0;
      }
    }
    // autodigestion, calculée pour toutes les cellules (dm = 0 si la cellule est bien entretenue) : une branche que rien
    // n'a encore parcourue quand la fonction est optimisée la désoptimise à la première famine (consigne 10 c)
    const f = 1 - sat[i] / sLow, dm = kFaim * (f > 0 ? f : 0) * mi, fd = mi > 0 ? dm / mi : 0, ty = typeTissu[i]; mi -= dm;
    for (let k = 0; k < K; k++) {
      const ek = ecart[k], e = ek[i], qe = e * fd; ek[i] = e - qe;
      const q = P.composition[k] * dm + qe;
      // (le nutriment manque s'il entretient le tissu de l'organisme, ou celui du type de la cellule : le P d'un organe)
      const manque = (k === 0 ? entretient0 : (P.entretien[k] > 0) | (P.entretienVeine[k] > 0) | (entretienType(ty, k) > 0)) & (T.sK[k][i] < sLow);
      const qb = manque ? q : 0;
      bo[base + k] += qb; cu.faim[k] += qb; monde.provision[k][i] += q - qb; cu.pertesDelie[k] += delie ? qb : 0;
    }
    if (mi === mAvant) continue;
    m[i] = mi;
    // la capacité a changé : la concentration suit, pour que le stock mobile reste le même
    const vi = vol[i];
    for (let k = 0; k < K; k++) {
      const cap = P.capacite[k], capV = P.capaciteVeine[k];
      monde.phi[k][i] *= (cap * mAvant + capV * vi) / (cap * mi + capV * vi);
    }
  }
  for (let h = 0; h < coeurs.length; h++) { const c = coeurs[h].cellule; repuIci[c >= 0 ? c : 0] = 0; }
}
