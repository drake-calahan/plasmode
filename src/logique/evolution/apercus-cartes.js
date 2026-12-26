// PLASMODE v2 — les aperçus de carte et le fantôme de carte (cahier du jalon 2, § 3.10.14 ; champs 22 et 30 ; J2-28 (f),
// J2-62b ; lot E, tâche 4). Les aperçus se calculent à l'ouverture de la pioche et à chaque changement de focus ou choix
// (calculerApercusCartes, dans pioche.apercus, deux nombres par carte) ; ils comparent le jeu du génome porté à celui du
// génome où la carte remplace l'allèle de son locus, appliqués aux paramètres courants de l'organisme 1 :
// - Plasticité : par arête de l'organisme, ΔD = D*(Q ; μ', Qh') − D, où D* = Dmin + Dmax·u^μ'/(1 + u^μ'), u = Q/Qh', est
//   l'équilibre de la loi des veines (veines.js) au débit courant Q ; code 1 hausse, 2 baisse, 3 stable (|ΔD| < 1), aux
//   bits 3-4, 5-6, 7-8, 9-10 de la cellule (arêtes E, S, SE, SO ; apercuCarte, champ 22) ; aperçus : parts des arêtes en
//   hausse et en baisse.
// - Rythme : l'addition du pouls suivant recalculée sur les lignes du dernier pouls (sucre) : les lignes au taux (revenu,
//   entretien, pertes, échanges) × T'/T, la pompe × (coût de pompe'/coût de pompe), l'entretien des veines (entretienVeine
//   × Σ volume × durée du pouls) × (entretienVeine'/entretienVeine) ; sous l'Arythmie, T' est la période du prochain
//   battement du premier cœur. Aperçus : le Surplus prévu, l'Entretien prévu (S).
// - Largeur : les cellules de bord changées : pointes dirigées servies au seuil du front smax − (largeur0' + largeur1'·φ),
//   φ la concentration moyenne que lit le transport (E.phiMoy : **Choix** de lecture de « au φ courant de chaque pointe »,
//   la formule que le jeu applique), et exploratrices (une par bloc de candidates) au bloc de la carte. Aperçus : cellules
//   gagnées, cellules perdues.
// - Métabolisme : l'écart d'entretien du tissu par pouls (entretien × Σ biomasse × durée du pouls), l'écart d'extraction
//   (ligne des gisements × (extraction'/extraction − 1) + ligne des détritus × (richesse'/richesse − 1)). Aperçus : ces
//   deux écarts (S par pouls).
// Le fantôme de carte (Plasticité, Rythme, Largeur) joue 10 pouls de 60 tics dans la jumelle de la partie (un monde de la
// même source, copié par copierMondeDans, comme copierDans de partie.js), où tout le corps exprime l'allèle dès le départ,
// sans onde ni prix. Il avance par appels qui prennent un budget en millisecondes et une horloge (la page passe les deux ;
// la logique ne lit aucune horloge) : un appel joue au moins un tic, puis un autre tant que le temps écoulé plus le pire
// tic vu reste dans le budget. Sa progression est publiée hors de l'état de la partie (monde.travail.progressionCarte,
// lue par progressionCarte et montrée au champ 30 ; décision 47 : état de l'aperçu, non de la partie, hors de
// l'empreinte) ; un toucher l'annule (annulerFantomeCarte) : la progression revient à 0, rien d'autre de la partie n'a
// changé. Repli (§ 2.4) : { pouls : 5 }.

import { puissance } from '../alea.js';
import { avancer, copierMondeDans } from '../monde.js';
import { PC, PC_TAILLE, SAUVAGE, jeuGenome, periodeArythmie, appliquerJeu } from './alleles.js';
import { LOCUS, L_PLASTICITE, L_RYTHME, L_LARGEUR, L_METABOLISME } from './genome.js';
import { blocDe } from '../pointes.js';

/** Pouls du fantôme de carte (§ 3.10.14), et ceux du repli du fantôme lent (§ 2.4). */
export const POULS_FANTOME = 10, POULS_REPLI = 5;
const TICS_POULS = 60, STABLE = 1;

// tampons de travail (alloués au premier aperçu : un événement, jamais un tic)
function travail(monde) {
  const T = monde.travail;
  if (T.evoJeuA === undefined) {
    T.evoJeuA = new Float64Array(PC_TAILLE); T.evoJeuB = new Float64Array(PC_TAILLE); T.evoGenome = new Uint8Array(LOCUS);
    T.evoBlocs = new Int32Array(monde.N); T.evoTampon = new Float64Array(2); T.evoMarque = 0;
  }
  return T;
}

// la carte c de la pioche, ou null
function carteDe(monde, c) {
  const J = monde.etatJ2; if (J === undefined || J.pioche === undefined) return null;
  const C = J.pioche.cartes; if (!Number.isInteger(c) || c < 0 || c >= C.length || C[c].locus < 0) return null;
  return monde.organismes[1] === undefined ? null : C[c];
}

// jeu du génome porté (evoJeuA) et du génome où la carte remplace l'allèle de son locus (evoJeuB)
function jeux(monde, org, C) {
  const T = travail(monde), G = T.evoGenome;
  for (let l = 0; l < LOCUS; l++) G[l] = org.genome[l];
  jeuGenome(G, T.evoJeuA, org.greffes); G[C.locus] = C.allele; jeuGenome(G, T.evoJeuB, org.greffes);
  return T;
}

// Plasticité : codes de chaque arête dans `sortie` (ou rien si null) ; rend [hausse, baisse, arêtes] dans T.evoCompte
function plasticite(monde, org, mu, Qh, sortie) {
  const P = org.P, id = org.id, { proprio, voisin, mur, pasX, pasY, D, Q } = monde, liste = org.liste;
  const pw = puissance(mu), iQh = 1 / Qh, Dmin = P.Dmin, Dmax = P.Dmax;
  let h = 0, b = 0, n = 0;
  for (let a = 0; a < org.n; a++) {
    const i = liste[a];
    let bits = 0;
    for (let k = 0; k < 4; k++) {
      const j = i + voisin[2 * k], ca = i + pasX[2 * k], cb = i + pasY[2 * k], pa = proprio[ca], pb = proprio[cb];
      if ((proprio[j] !== id) | ((mur[ca] | mur[cb]) !== 0) | ((pa !== 0) & (pa !== id)) | ((pb !== 0) & (pb !== id))) continue;
      const e = 4 * i + k, p = pw(Q[e] * iQh), d = Dmin + Dmax * p / (1 + p) - D[e];
      const code = d < STABLE && d > -STABLE ? 3 : d > 0 ? 1 : 2;
      h += code === 1 ? 1 : 0; b += code === 2 ? 1 : 0; n++;
      bits |= code << (3 + 2 * k);
    }
    if (sortie !== null) sortie[i] = bits;
  }
  const t = monde.travail.evoCompte ??= new Float64Array(3);
  t[0] = h; t[1] = b; t[2] = n;
  return t;
}

/**
 * L'aperçu de Plasticité de la carte `carte` de la pioche dans `sortie` (Uint16Array(N)) : les bits 3 à 10 de chaque
 * cellule de l'organisme 1 (champ 22), 0 ailleurs ; une carte d'un autre locus, ou absente : tout à 0.
 */
export function apercuCarte(monde, carte, sortie) {
  sortie.fill(0);
  const C = carteDe(monde, carte); if (C === null || C.locus !== L_PLASTICITE) return;
  const org = monde.organismes[1], T = jeux(monde, org, C);
  plasticite(monde, org, T.evoJeuB[PC.mu], T.evoJeuB[PC.Qh], sortie);
}

// période du prochain battement du premier cœur sous le jeu `jeu`
function periodeDe(monde, org, jeu) {
  if (jeu[PC.arythmie] === 1) { const H = org.etat.coeurs[0]; return periodeArythmie(org.id, 0, H !== undefined ? H.rang : 0, monde.graine); }
  return jeu[PC.periode];
}

const rapport = (a, b) => (b !== 0 ? a / b : 1);

/** Les aperçus de toutes les cartes tirées (pioche.apercus, 2 par carte : voir l'en-tête) ; la progression du fantôme
 * de carte revient à 0. Rien sans organisme 1. */
export function calculerApercusCartes(monde) {
  const J = monde.etatJ2; if (J === undefined || J.pioche === undefined) return;
  const Pi = J.pioche, ap = Pi.apercus, org = monde.organismes[1];
  for (let c = 0; c < ap.length; c++) ap[c] = 0;
  monde.travail.progressionCarte = 0;
  if (org === undefined) return;
  for (let c = 0; c < Pi.cartes.length; c++) {
    const C = carteDe(monde, c); if (C === null) continue;
    const T = jeux(monde, org, C), A = T.evoJeuA, B = T.evoJeuB, P = org.P, Bi = org.etat.bilan, L = Bi.lignes;
    let a0 = 0, a1 = 0;
    if (C.locus === L_PLASTICITE) {
      const t = plasticite(monde, org, B[PC.mu], B[PC.Qh], null);
      if (t[2] > 0) { a0 = t[0] / t[2]; a1 = t[1] / t[2]; }
    } else if (C.locus === L_RYTHME) {
      const Tc = P.periodePouls, r = periodeDe(monde, org, B) / Tc, cp = rapport(B[PC.coutPompe], A[PC.coutPompe]);
      let vol = 0; for (let a = 0; a < org.n; a++) vol += monde.vol[org.liste[a]];
      const veines = P.entretienVeine[0] * vol * Tc * monde.dt, rv = rapport(B[PC.entretienVeine], A[PC.entretienVeine]);
      const ent = (L[2] + (rv - 1) * veines) * r + L[3] * cp;
      a0 = (L[0] + L[1]) * r - ent - (L[4] + L[5] + L[6] + L[7]) * r + Bi.echanges[0] * r;
      a1 = 0 - ent;
    } else if (C.locus === L_LARGEUR) {
      largeur(monde, org, B, T.evoTampon); a0 = T.evoTampon[0]; a1 = T.evoTampon[1];
    } else if (C.locus === L_METABOLISME) {
      let bio = 0; for (let a = 0; a < org.n; a++) bio += monde.m[org.liste[a]];
      a0 = P.entretien[0] * (rapport(B[PC.entretien], A[PC.entretien]) - 1) * bio * P.periodePouls * monde.dt;
      a1 = L[0] * (rapport(B[PC.extraction], A[PC.extraction]) - 1) + L[1] * (rapport(B[PC.richesseDetritus], A[PC.richesseDetritus]) - 1);
    }
    ap[2 * c] = a0; ap[2 * c + 1] = a1;
  }
}

// Largeur : cellules gagnées et perdues (pointes servies au nouveau seuil, exploratrices au nouveau bloc) dans `sortie`
function largeur(monde, org, B, sortie) {
  const P = org.P, E = org.etat, liste = org.liste, front = monde.front, dirige = monde.dirige, score = monde.score, phi = monde.phi[0];
  const seuil = E.smax - (P.largeur0 + P.largeur1 * E.phiMoy), seuil2 = E.smax - (B[PC.largeur0] + B[PC.largeur1] * E.phiMoy);
  const bloc = P.bloc | 0, bloc2 = (B[PC.bloc] !== SAUVAGE[PC.bloc] ? B[PC.bloc] : org.etat.curiosite === 2 ? 12 : 16) | 0;
  let g = 0, p = 0;
  for (let a = 0; a < org.n; a++) {
    const i = liste[a]; if ((front[i] !== 1) | (dirige[i] === 0) | !(phi[i] > P.phiPointe)) continue;
    const s1 = score[i] >= seuil, s2 = score[i] >= seuil2;
    g += !s1 && s2 ? 1 : 0; p += s1 && !s2 ? 1 : 0;
  }
  const n1 = blocsCandidats(monde, org, bloc), n2 = blocsCandidats(monde, org, bloc2);
  sortie[0] = g + (n2 > n1 ? n2 - n1 : 0); sortie[1] = p + (n1 > n2 ? n1 - n2 : 0);
}

// nombre de blocs de `taille` qui ont une exploratrice candidate (pointe non dirigée au-dessus de phiExploratrice) : une
// exploratrice au plus par bloc (transport.js)
function blocsCandidats(monde, org, taille) {
  const T = monde.travail, vu = T.evoBlocs, marque = ++T.evoMarque, P = org.P, front = monde.front, dirige = monde.dirige, phi = monde.phi[0];
  let n = 0;
  for (let a = 0; a < org.n; a++) {
    const i = org.liste[a]; if ((front[i] !== 1) | (dirige[i] !== 0) | !(phi[i] > P.phiExploratrice)) continue;
    const b = blocDe(monde, i, taille); if (vu[b] !== marque) { vu[b] = marque; n++; }
  }
  return n;
}

// ---------------------------------------------------------------- fantôme de carte

const ANNULE = 0, EN_COURS = 1, FINI = 2;

/**
 * Lance le fantôme de la carte `carte` (Plasticité, Rythme, Largeur ; sinon null) : copie l'état de `monde` dans la
 * jumelle `jumelle` (un monde de la même source : partie.js, creerJumelle(P).monde), où l'organisme 1 exprime l'allèle
 * dans tout le corps (sans onde, sans prix, sans expression en attente). `pouls` : 10, ou 5 au repli. Rend la poignée.
 */
export function lancerFantomeCarte(jumelle, monde, carte, { pouls = POULS_FANTOME } = {}) {
  const C = carteDe(monde, carte);
  if (C === null || (C.locus !== L_PLASTICITE && C.locus !== L_RYTHME && C.locus !== L_LARGEUR)) return null;
  copierMondeDans(jumelle, monde);
  jumelle.travail.bordFige = jumelle.appels !== null ? jumelle.appels.bordFige : null;
  const o = jumelle.organismes[1], X = o.etatJ2;
  o.genome[C.locus] = C.allele;
  appliquerJeu(o.P, jeuGenome(o.genome, new Float64Array(PC_TAILLE), o.greffes), o.etat.entretien1, o.etat.curiosite);
  X.parametresExprimes.length = 0; X.onde.depart = -1; X.onde.rayon = 0; X.expressionEnAttente = null;
  const org = monde.organismes[1];
  monde.travail.progressionCarte = 0;
  return {
    jumelle, monde, carte, locus: C.locus, pouls, total: TICS_POULS * pouls, fait: 0, pire: 0, etat: EN_COURS,
    D0: Float64Array.from(monde.D), matiere0: org.etat.bilan.matiere[0], n0: org.n,
    bits: new Uint16Array(monde.N), surplus: 0, cellules: 0, retour: { fini: false, progression: 0 },
  };
}

/**
 * Avance le fantôme de carte dans un budget de `budgetMs` millisecondes lues sur `horloge()` (la page passe l'une et
 * l'autre) : au moins un tic, puis un autre tant que le temps écoulé plus le pire tic vu tient dans le budget. Publie la
 * progression (progressionCarte, hors de l'état de la partie). Rend `{ fini, progression }` (le même objet à chaque appel).
 */
export function avancerFantomeCarte(h, budgetMs, horloge) {
  const R = h.retour;
  if (h.etat !== EN_COURS) { R.fini = h.etat === FINI; R.progression = h.etat === FINI ? 1 : 0; return R; }
  const w = h.jumelle, t0 = horloge();
  let t = t0;
  do {
    avancer(w); w.evenements.length = 0; h.fait++;
    const t1 = horloge(), d = t1 - t; if (d > h.pire) h.pire = d; t = t1;
  } while (h.fait < h.total && (t - t0) + h.pire <= budgetMs);
  if (h.fait >= h.total) finir(h);
  R.fini = h.etat === FINI; R.progression = h.etat === FINI ? 1 : h.fait / h.total;
  h.monde.travail.progressionCarte = R.progression;
  return R;
}

// fin du fantôme : codes des arêtes du corps de départ (D au bout moins D au départ), surplus moyen, cellules gagnées
function finir(h) {
  const m = h.monde, w = h.jumelle, org = m.organismes[1], id = org.id, { proprio, voisin, mur, pasX, pasY } = m, D = w.D, D0 = h.D0;
  for (let a = 0; a < org.n; a++) {
    const i = org.liste[a];
    let bits = 0;
    for (let k = 0; k < 4; k++) {
      const j = i + voisin[2 * k], ca = i + pasX[2 * k], cb = i + pasY[2 * k], pa = proprio[ca], pb = proprio[cb];
      if ((proprio[j] !== id) | ((mur[ca] | mur[cb]) !== 0) | ((pa !== 0) & (pa !== id)) | ((pb !== 0) & (pb !== id))) continue;
      const e = 4 * i + k, d = D[e] - D0[e];
      bits |= (d < STABLE && d > -STABLE ? 3 : d > 0 ? 1 : 2) << (3 + 2 * k);
    }
    h.bits[i] = bits;
  }
  const o = w.organismes[1];
  h.surplus = (o.etat.bilan.matiere[0] - h.matiere0) / h.pouls;
  h.cellules = o.n - h.n0;
  h.etat = FINI;
}

/**
 * La progression du fantôme de carte (0 à 1 ; 0 sans fantôme), montrée au champ 30 de la trame : un nombre de
 * monde.travail, hors de l'état déclaré et de l'empreinte (décision 47).
 */
export function progressionCarte(monde) {
  const p = monde.travail.progressionCarte;
  return p === undefined ? 0 : p;
}

/** Un toucher : le fantôme s'arrête, la progression revient à 0 ; la partie n'en garde aucune trace. */
export function annulerFantomeCarte(h) {
  if (h === null) return;
  if (h.etat !== ANNULE) { h.etat = ANNULE; h.monde.travail.progressionCarte = 0; }
}

/**
 * Le résultat d'un fantôme fini, sinon null : `{ pouls, bits (Uint16Array(N), codes de ΔD au champ 22), surplus (S par
 * pouls, matière de sucre), cellules (gagnées), D0 (conductances au départ), D (au bout, dans la jumelle) }`.
 */
export function resultatFantomeCarte(h) {
  if (h === null || h.etat !== FINI) return null;
  return { pouls: h.pouls, bits: h.bits, surplus: h.surplus, cellules: h.cellules, D0: h.D0, D: h.jumelle.D };
}
