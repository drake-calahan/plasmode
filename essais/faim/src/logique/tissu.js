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

import { ordre, arete, publier } from './monde.js';
import { estNeutre, modeJeu } from './appels.js';
import { verserBrule } from './corps.js';
import { PC, PC_TAILLE } from './evolution/alleles.js';
import { zoneGel } from './evolution/regles-propres.js';
import { MC_ORGANE, tauxPerteCiterne } from './organes/organes.js';
import { CG_DELIE } from './trame-format.js';
import { COMPOSITIONS, entretienType, TISSUS_PASSIFS } from './parametres.js';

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
  return perteComposee(monde, k, i, monde.organismes[monde.proprio[i]].P.perte[k]);
}

/**
 * La perte par seconde du nutriment k dans la cellule i, `taux` étant celle de son organisme : la Citerne active d'abord
 * (organes/organes.js, tauxPerteCiterne : la règle suit la notion ouverte, décision 98 j du J3, et non plus un point
 * d'appel posé par le seul chargeur de lieu), puis le point d'appel tauxPerte s'il n'est pas neutre (l'antibiotique).
 */
export function perteComposee(monde, k, i, taux) {
  const O = monde.travail.organes, t = O !== undefined && O.nCiterne > 0 ? tauxPerteCiterne(monde, k, i, taux) : taux;
  return monde.appels === null || estNeutre(monde, 'tauxPerte') ? t : monde.appels.tauxPerte(monde, k, i, t);
}

/** La perte de chaque cellule est-elle celle de son organisme (point d'appel neutre, aucune cellule de Citerne active) ? */
export function perteNeutre(monde) {
  const O = monde.travail.organes;
  return (monde.appels === null || estNeutre(monde, 'tauxPerte')) && (O === undefined || O.nCiterne === 0);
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
  for (let o = 0; o < orgs.length; o++) {
    // (décision 194 b, le champ 55 : ce que le tissu coupé de tout cœur brûle)
    const org = orgs[o], perdu = org.etat.cumul.pertesDelie, avant = perdu[0];
    tissuOrganisme(monde, org); org.etatJ2.comptes[CG_DELIE] += perdu[0] - avant;
  }
  // (point d'appel fonteRendre du J2 : la fonte des branches rendues, rendre.js ; neutre, rien)
  if (monde.appels !== null) monde.appels.fonteRendre(monde);
  verserBrule(monde);
  // J3-03 (partie 1 § 5.3, étape 8 : « retrait de mt dans ajusterTissu, puis changerTypes ») : sans demande, rien ;
  // l'attente des demandes non servies avance ici, une fois par tic (décision 73 f)
  changerTypes(monde, 1);
}

/** Aucune demande de changement de type (typeCible). */
export const SANS_DEMANDE = 255;
const KYSTE = 4;
/** L'attente (attenteType, en tics) à laquelle l'événement typeEnAttente est publié : le premier tic du 21e pouls
 * d'attente, une attente de plus de 20 pouls de 60 tics (partie 1 § 2.3 ; décision 73 f). */
export const ATTENTE_PUBLIEE = 20 * 60 + 1;
const ATTENTE_MAX = 65535;

/**
 * La cellule vivante i attend-elle un changement de type ? (une demande, typeCible ≠ 255, d'un autre type que le sien ;
 * J3-03, point 4 : l'attente est visible ; le bit 7 du champ 37 de la trame la lit, J3-19 au lot C2, décision 70 c.)
 */
export function typeEnAttente(monde, i) {
  const c = monde.typeCible[i];
  return monde.proprio[i] !== 0 && c !== SANS_DEMANDE && c !== monde.typeTissu[i];
}

/**
 * Étape du tic (J3-03 ; cahier du jalon 3, partie 1 § 2.3 ; modèle formel § 10) : le changement de type payé au chantier.
 * Pour chaque cellule vivante qui demande un type c (typeCible) autre que le sien, la cible vaut mt'[k] = comp_k(c)·m,
 * relue à chaque tic (m bouge). Le manque max(0 ; mt'[k] − mt[k]) est payé par chantier[k] de la cellule, d'un bloc (loi
 * du minimum) : si chaque chantier couvre son manque, tous les manques sont pris au même tic (compte construit) et
 * l'excédent max(0 ; mt[k] − mt'[k]) va à la réserve (compte recycle) ; sinon rien n'est pris, la cellule garde son type
 * et son entretien, et attend (typeEnAttente). Un kyste ne paie ni ne rend : il garde son mt (vers lui, le type change
 * sans rien prendre). Une demande servie, ou déjà satisfaite, ou d'un type inconnu, est effacée (255). Ici
 * mt = composition·m + mtEcart et mt' = (composition + SC[c])·m : le manque vaut SC[c][k]·m − mtEcart[k] et l'écart servi
 * devient SC[c][k]·m (SC : le surcoût du type sur l'ordinaire de l'organisme, compType ; décision 70 b). Aucune
 * allocation ; rien ne brûle (la matière passe du chantier au tissu, du tissu à la réserve).
 * L'attente (décision 73 f) : `compter` vaut 1 au passage de l'étape du tissu (une fois par tic), 0 à celui des tissus
 * passifs. Une cellule qui attend voit attenteType avancer de 1 (au passage qui compte), saturé à 65 535 ; il atteint
 * ATTENTE_PUBLIEE au premier tic de son 21e pouls d'attente, et l'événement typeEnAttente { org, cellule, vise } (le type
 * visé) est publié, une fois. Une cellule qui n'attend pas (sans demande, servie, demande effacée) a attenteType à 0.
 */
export function changerTypes(monde, compter = 0) {
  const K = monde.K, typeCible = monde.typeCible, typeTissu = monde.typeTissu, m = monde.m, ecart = monde.mtEcart, attente = monde.attenteType;
  const chantier = monde.chantier, provision = monde.provision, NT = COMPOSITIONS.length, pas = compter === 1 ? 1 : 0;
  for (let id = 1; id < monde.organismes.length; id++) {
    const org = monde.organismes[id], n = org.n, liste = org.liste, P = org.P, cu = org.etat.cumul;
    for (let a = 0; a < n; a++) {
      const i = liste[a], c = typeCible[i];
      if (c === SANS_DEMANDE) { attente[i] = 0; continue; }
      const t = typeTissu[i];
      if (c === t || c >= NT) { typeCible[i] = SANS_DEMANDE; attente[i] = 0; continue; }
      if (c === KYSTE) { typeTissu[i] = c; typeCible[i] = SANS_DEMANDE; attente[i] = 0; continue; }
      const mi = m[i];
      let paye = 1;
      for (let k = 0; k < K; k++) {
        const d = surcout(P, c, k) * mi - ecart[k][i];
        if (d > 0 && !(chantier[k][i] >= d)) paye = 0;
      }
      if (paye === 0) {
        const w = attente[i] + pas;
        attente[i] = w < ATTENTE_MAX ? w : ATTENTE_MAX;
        if (pas === 1 && w === ATTENTE_PUBLIEE) publier(monde, 'typeEnAttente', { org: id, cellule: i, vise: c });
        continue;
      }
      attente[i] = 0;
      for (let k = 0; k < K; k++) {
        const vise = surcout(P, c, k) * mi, d = vise - ecart[k][i];
        if (d > 0) { chantier[k][i] -= d; cu.construit[k] += d; } else if (d < 0) { provision[k][i] -= d; cu.recycle[k] -= d; }
        ecart[k][i] = vise;
      }
      typeTissu[i] = c; typeCible[i] = SANS_DEMANDE;
    }
  }
}

const CUIRASSE = 2, GRENIER = 5, GAINE = 6, ORDINAIRE = 0;

/** Les tableaux de travail des tissus passifs (appelée par installerRegles) : les indicateurs q de chaque règle. */
export function installerTissusPassifs(monde) {
  const T = monde.travail, N = monde.N;
  T.qCuirasse = new Float64Array(N); T.qGaine = new Float64Array(N); T.qGrenier = new Float64Array(N);
}

/**
 * Étape du bloc 1/s (tics ≡ 9 mod 10, après les intentions ; J3-04, cahier du jalon 3, partie 1 § 2.4 ; modèle formel
 * § 10) : les tissus passifs, sans décision du joueur. Rien avant l'acte II ni à K = 1. Trois temps, sur l'état figé :
 * (1) grenierT avance de 10 si l'usage de la cellule hors absorption (usage − travail.absorbe, la part que son absorption
 * du tic y a mise : décision 73 e du J3) est sous use0, sinon revient à 0 ; chaque cellule vivante reçoit ses
 * indicateurs q : stress/180 (cuirasse), grenierT/600 (grenier), D/max(25 ; Dmax/4) au plus fort de ses arêtes vers ses
 * voisines de l'organisme (gaine, non borné ici, borné à 1 dans la qualité ; décision 80 du J3 : Dmax est la plus grande
 * conductance des arêtes internes de l'organisme à ce passage, lue par organisme ; la condition |Qm[S]| > 0,1 de C1b est
 * ôtée) ; (2) une cellule sans demande en cours, ordinaire
 * ou d'un tissu passif de rang moindre (priorité cuirasse, puis gaine, puis grenier), entre dans un tissu passif si sa
 * condition est remplie (q ≥ 1 ; pour la gaine, une arête passe le seuil, q > 1 ; pour
 * le grenier, un gisement à 6 cellules au plus, Chebyshev) et si la qualité de ses voisines, Q = 0,65·moyenne + 0,35·min
 * des q bornés à 1 des voisines vivantes de son organisme, vaut au moins 0,2 (décision 11, seuil de la décision 73 b ;
 * une cellule sans voisine ne bascule pas) ; une cellule passive revient à l'ordinaire par sa propre
 * condition (cuirasse : sansContact ≥ 300 ; gaine : plus aucune arête au seuil ; grenier : usage hors absorption > useH), sans
 * inhibition ; (3) les demandes sont servies au passage même quand elles peuvent l'être (changerTypes : le grenier, la
 * gaine et le retour sont gratuits ; la cuirasse attend son P au chantier, J3-03). Choix (au directeur) : la vocation
 * l'emporte, car une cellule organe (ou blindée, ou kyste) n'entre jamais, et une demande déjà posée n'est jamais
 * remplacée ; une gaine ou un grenier au contact devient cuirasse, un grenier traversé devient gaine. Décision 73 (c) :
 * en (2), une demande de cuirasse, de gaine ou de grenier dont l'indicateur q est passé sous 1 est retirée (le P versé
 * reste au chantier), et la cellule, désormais sans demande, est évaluée au même passage ; une demande d'un autre type
 * (une vocation) n'est jamais retirée.
 */
export function tissusPassifs(monde) {
  if ((monde.etat.acte | 0) < 2 || monde.K < 2) return;
  const T = monde.travail, qC = T.qCuirasse, qG = T.qGaine, qR = T.qGrenier, R = TISSUS_PASSIFS, absorbe = T.absorbe;
  const { proprio, voisin, typeTissu, typeCible, stress, sansContact, grenierT, usage, D } = monde, O = monde.organismes;
  const iS = 1 / R.stressCuirasse, iG = 1 / R.grenierT, pas = R.pasCompteur, use0 = R.use0;
  for (let id = 1; id < O.length; id++) {
    const org = O[id], liste = org.liste;
    // la gaine (décision 80 du J3) : qG reçoit d'abord le plus fort D des arêtes de la cellule vers ses voisines de
    // l'organisme, et dmax le plus fort de l'organisme ; puis q = D/max(dGaine ; dmax/diviseurGaine), sur la même liste
    let dmax = 0;
    for (let a = 0; a < org.n; a++) {
      const i = liste[a], g = usage[i] - absorbe[i] < use0 ? grenierT[i] + pas : 0;
      grenierT[i] = g < 65535 ? g : 65535;
      qC[i] = stress[i] * iS; qR[i] = grenierT[i] * iG;
      let dc = 0;
      for (let d = 0; d < 8; d++) {
        if (proprio[i + voisin[d]] !== id) continue;
        const v = D[arete(monde, i, d)];
        if (v > dc) dc = v;
      }
      qG[i] = dc;
      if (dc > dmax) dmax = dc;
    }
    const rel = dmax / R.diviseurGaine, iD = 1 / (rel > R.dGaine ? rel : R.dGaine);
    for (let a = 0; a < org.n; a++) qG[liste[a]] *= iD;
  }
  for (let id = 1; id < O.length; id++) {
    const org = O[id], liste = org.liste;
    for (let a = 0; a < org.n; a++) {
      const i = liste[a], c = typeCible[i];
      if (c !== SANS_DEMANDE) {
        // (décision 73 c du J3) une demande de tissu passif est retirée quand son indicateur passe sous 1 (contact perdu,
        // usage repassé) ; le P déjà versé reste au chantier ; une autre demande (une vocation : un organe) ne l'est jamais
        const q = c === CUIRASSE ? qC[i] : c === GAINE ? qG[i] : c === GRENIER ? qR[i] : 1;
        if (!(q < 1)) continue;
        typeCible[i] = SANS_DEMANDE;
      }
      // entrée (priorité cuirasse, gaine, grenier ; depuis l'ordinaire ou un tissu passif de rang moindre), sinon retour
      const t = typeTissu[i], versC = t === ORDINAIRE || t === GAINE || t === GRENIER, versG = t === ORDINAIRE || t === GRENIER;
      if (versC && qC[i] >= 1 && qualite(monde, i, id, qC) >= R.seuilQ) typeCible[i] = CUIRASSE;
      else if (versG && qG[i] > 1 && qualite(monde, i, id, qG) >= R.seuilQ) typeCible[i] = GAINE;
      else if (t === ORDINAIRE && qR[i] >= 1 && procheGisement(monde, i, R.distanceGrenier) && qualite(monde, i, id, qR) >= R.seuilQ) typeCible[i] = GRENIER;
      else if ((t === CUIRASSE && sansContact[i] >= R.retourCuirasse) || (t === GAINE && !(qG[i] > 1)) || (t === GRENIER && usage[i] - absorbe[i] > R.useH)) typeCible[i] = ORDINAIRE;
    }
  }
  changerTypes(monde, 0);
}

// la qualité des voisines de la cellule i (inhibition latérale) : 0,65·moyenne + 0,35·minimum des q bornés à 1 de ses
// voisines vivantes de l'organisme id ; 0 sans voisine
function qualite(monde, i, id, q) {
  const proprio = monde.proprio, voisin = monde.voisin;
  let s = 0, mn = 1, n = 0;
  for (let d = 0; d < 8; d++) {
    const j = i + voisin[d]; if (proprio[j] !== id) continue;
    const v = q[j] < 1 ? q[j] : 1; s += v; if (v < mn) mn = v; n++;
  }
  return n === 0 ? 0 : TISSUS_PASSIFS.poidsMoyenne * (s / n) + TISSUS_PASSIFS.poidsMinimum * mn;
}

// un gisement (gisement ≠ 0) à r cellules au plus de i (distance de Chebyshev, murs compris)
function procheGisement(monde, i, r) {
  const L = monde.L, H = monde.H, x = i % L, y = (i / L) | 0, gis = monde.gisement;
  const x0 = x - r > 0 ? x - r : 0, x1 = x + r < L - 1 ? x + r : L - 1, y0 = y - r > 0 ? y - r : 0, y1 = y + r < H - 1 ? y + r : H - 1;
  for (let v = y0; v <= y1; v++) for (let u = x0; u <= x1; u++) if (gis[v * L + u] !== 0) return true;
  return false;
}

// le surcoût du type t sur l'ordinaire de l'organisme en nutriment k : compType(P, t, k) − P.composition[k]
function surcout(P, t, k) { const c = COMPOSITIONS[t]; return k < c.length ? c[k] - COMPOSITIONS[0][k] : 0; }

/**
 * L'expression d'un allèle de composition (décision 70 b du J3 ; partie 3, Chitineuse : S 1,8) : l'ordinaire de
 * l'organisme devient `composition` (une valeur par nutriment), ce qui se construit ensuite se construit à comp_k(type)
 * = composition[k] + surcoût du type, et mt reste inchangé dans chaque cellule : mtEcart[k] absorbe −Δcomposition[k]·m.
 * La matière ne change pas. Rend false, sans rien changer, pour une composition qui n'a pas K valeurs finies positives.
 */
export function changerComposition(monde, org, composition) {
  const K = monde.K;
  if (!(composition && composition.length === K)) return false;
  for (let k = 0; k < K; k++) { const v = composition[k]; if (!(typeof v === 'number' && Number.isFinite(v) && v >= 0)) return false; }
  const P = org.P, liste = org.liste, n = org.n, m = monde.m;
  for (let k = 0; k < K; k++) {
    const delta = composition[k] - P.composition[k], e = monde.mtEcart[k];
    if (delta === 0) continue;
    for (let a = 0; a < n; a++) { const i = liste[a]; e[i] -= delta * m[i]; }
    P.composition[k] = composition[k];
  }
  return true;
}

function tissuOrganisme(monde, org) {
  const n = org.n; if (n === 0) return;
  const P = org.P, dt = monde.dt, K = monde.K, liste = org.liste, cu = org.etat.cumul;
  const { m, cible, usage, sat, vol, gisement, tDelie, rendue, typeTissu } = monde, ecart = monde.mtEcart, T = monde.travail, sup = T.sup, dmx = T.dmx, imx = T.imx;
  const bo = T.bruleOrg, base = org.id * K;   // le brûlé de l'organisme (versé à monde.brule par ajusterTissu)
  const kM = dt / P.tauTissu, use0 = P.usage0, useH = P.usageDemi, kGa = P.kGaine, qGa = P.qGaine;
  const pV = P.pVeine, Dprot = P.Dprotege, DprotH = P.DprotegeDemi, pI = P.pEmpreinte, mAlim = P.mNourrie;
  // (essai « la même faim », B et C) la fonte du corps du joueur dont le cœur ne mange pas ; son cœur ne fond pas
  const FJ = T.fontes !== undefined ? T.fontes[org.id] : undefined, fj = FJ !== undefined ? FJ[2] * dt : 0, cj = FJ !== undefined ? FJ[1] : -1, corpsJ = monde.corps, labJ = cj >= 0 ? corpsJ[cj] : -1;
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
  const mode = modeJeu(monde, org, JEU), parCellule = mode === 2;
  const e0 = (P.entretien[0] > 0) | (P.entretienVeine[0] > 0);
  // la faim d'une cellule déliée (place `faimDelie` du jeu : × 1 sauvage, × 2 avec l'Autotomie, lot E1b du J3)
  const fD0 = mode === 0 ? 1 : JEU[PC.faimDelie];
  // la zone gelée de l'Horloge interne (lot E1 du J3, partie 3 § 2.2 ; regles-propres.js) : mC y est divisée par 2 ; sans
  // gel, un rectangle vide (calculé pour toute cellule, sans branche)
  const ZG = zoneGel(monde, org), gx0 = ZG[0], gy0 = ZG[1], gx1 = ZG[2], gy1 = ZG[3], LG = monde.L;
  // le plancher des sites sous Nourrir d'abord (lots E4 et E4b du J3, organes/organes.js ; décision 98 g) : mC ≥ 0,8
  // (plancher vaut 0 ou 1 : un produit, sans branche, qu'une partie sans organe ne parcourrait jamais)
  const plO = T.organes.plancher, mcO = MC_ORGANE;
  for (let a = 0; a < n; a++) {
    const i = liste[a], mAvant = m[i], delie = tDelie[i] >= 0;
    let entretient0 = e0, fD = fD0;
    if (parCellule) { monde.appels.parametresCellule(monde, org.id, i, JEU); entretient0 = (JEU[PC.entretien] > 0) | (JEU[PC.entretienVeine] > 0); fD = JEU[PC.faimDelie]; }   // (cellule d'un corps délié : ses pertes comptent aussi à part)
    let mi = mAvant;
    let s = usage[i]; const g = kGa * (sup[i] - qGa); if (g > s) s = g; s -= use0;
    let t = s > 0 ? s / (useH + s) : 0;
    const v = dmx[i] - Dprot; if (v > 0) { const pv = pV * v / (DprotH + v); if (pv > t) t = pv; }
    if (pI > 0) { const pim = pI * imx[i]; if (pim > t) t = pim; }
    // la cellule d'un cœur repu : au moins la cible d'une empreinte pleine
    const pc = repuIci[i] === 1 ? pI : 0; if (pc > t) t = pc;
    const po = mcO * plO[i]; if (po > t) t = po;
    if (t < mAlim) {   // sans court-circuit (un gisement épuisé ne désoptimise pas la fonction au bout de quelques minutes)
      let nourrie = false;
      for (let k = 0; k < K; k++) if ((gisement[i] !== 0) & (monde.reserve[k][i] > 0)) nourrie = true;
      if (nourrie) t = mAlim;
    }
    // une cellule d'une branche rendue (rendre.js) : mC = 0, et sa fonte (fonteRendre, appelée par ajusterTissu
    // après cette boucle) remplace la résorption
    const ri = rendue[i], xg = i % LG, yg = (i / LG) | 0;
    t *= 1 - 0.5 * ((xg >= gx0) & (xg <= gx1) & (yg >= gy0) & (yg <= gy1));
    if (fj > 0 && i === cj && t < mi) t = mi;   // (essai) B et C : le cœur ne fond pas, ni par la faim ni par la résorption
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
    // (une cellule déliée : kFaim × faimDelie ; × 1, sans branche, sinon)
    const f = 1 - sat[i] / sLow, dm0 = kFaim * (delie ? fD : 1) * (f > 0 ? f : 0) * mi, dm = fj > 0 ? (i === cj ? 0 : corpsJ[i] === labJ ? dm0 + fj * mi : dm0) : dm0, fd = mi > 0 ? dm / mi : 0, ty = typeTissu[i]; mi -= dm;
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
