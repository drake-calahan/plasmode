// PLASMODE v2 — les sites d'organe de l'acte II (cahier du jalon 3, partie 3 § 2.8 ; § 31 du modèle ; lot E4).
// Un site naît, à une fin de pouls, sur une structure suivie (une piste visible de structures/etat.js) depuis AGE_SITE
// tics, d'un type qui a au moins une vocation éligible ouverte (ELIGIBLES, notions du lieu). Ses scores (scores[11], dont
// ρ_src, ρ_pont, ρ_moy, ρ_jar et ρ_enc) sont écrits par la passe des structures (structures/scores.js). À chaque fin de
// pouls (majSitesOrgane) : sa maturité gagne 1 si le meilleur score de ses vocations éligibles ouvertes est ≥ 0,5, perd
// 1 sinon (plancher 0 ; jamais sous Nourrir d'abord), et il est mûr à 10 (siteMur) ; ses cartes sont les 2 meilleures
// vocations éligibles ouvertes (3 si un score dépasse 0,9). vouer (vouer.js) pose une vocation : les cellules de son
// empreinte demandent le tissu organe (typeCible, payé au chantier) ; l'organe est actif à 80 % construit (organeActif)
// et étiolé après 5 pouls de suite sous 0,3 (organeEtiole). Un site non voué meurt avec sa piste ; un site voué garde
// l'empreinte du vœu.
// État déclaré (champs d'organisme du J3, organisme 1 seulement) : sitesOrgane, 32 lignes de SO_LARGEUR nombres
// (colonnes S_*), et sitesOrganeCellules, 32 × 128 indices de cellules (l'empreinte du site s aux places
// [128·s, 128·s + n[ ; au-delà de 128 cellules, l'empreinte est tronquée). Les tableaux des effets (facteurG, citerne,
// plancher : organes.js) se déduisent de cet état et des épingles de soin : refaireOrganes, après chaque changement, une
// restauration ou une copie.

import { champOrganisme, publier, apresRestauration, apresCopie } from '../monde.js';
import { notionOuverte } from '../commandes.js';
import { TYPE_SOIN } from '../intention.js';
import { TYPES } from '../structures/types.js';
import { NF, E_NPISTES, P_TYPE, P_NUM, P_T0, P_CONFIRME, P_LATENT, P_ETEINTE, P_DEB, P_N, P_A } from '../structures/etat.js';
import { FACTEUR_FERME, FACTEUR_OUVERT, FU_CITERNE, FU_BOUCHE, ABSORPTION_BOUCHE, PAROI_BOUCHE, FACTEUR_C_CITERNE } from './organes.js';

/** Sites par organisme, cellules d'empreinte gardées par site. */
export const SITES_MAX = 32, CELLULES_SITE = 128;
// colonnes d'une ligne de sitesOrgane
export const S_OCCUPE = 0, S_TYPE = 1, S_NUM = 2, S_X = 3, S_Y = 4, S_NE = 5, S_MATURITE = 6, S_VOCATION = 7, S_ETAT = 8,
  S_CONSTRUIT = 9, S_CARTE = 10, S_SCORE_CARTE = 13, S_VERROU = 16, S_DRAPEAUX = 17, S_BASCULE = 18, S_SOUS03 = 19, S_N = 20,
  S_SCORES = 21, SO_LARGEUR = 32;
/** Drapeaux (S_DRAPEAUX, comme la colonne du champ 41) : Sphincter fermé, Nourrir d'abord, troisième carte. */
export const DR_FERME = 1, DR_SOIN = 2, DR_TROISIEME = 4;
/** Codes des vocations (colonne vocation du champ 41 ; 0 aucune). */
export const VOCATIONS = Object.freeze({ citerne: 1, sphincter: 2, relais: 3, bouche: 4, jardin: 5, enclos: 6 });
export const NOMS_VOCATIONS = Object.freeze([null, 'citerne', 'sphincter', 'relais', 'bouche', 'jardin', 'enclos']);
/** États d'un site (colonne état du champ 41). */
export const ETATS_SITE = Object.freeze({ germe: 0, mur: 1, construction: 2, actif: 3, etiole: 4 });
/** Les onze scores d'un site (scores[11]) ; la passe écrit src, pont, moy, jar et enc. */
export const SCORES = Object.freeze({ src: 0, pont: 1, flux: 2, moy: 3, enc: 4, con: 5, loin: 6, ev: 7, car: 8, jar: 9, glan: 10 });
/** Le score qui juge chaque vocation (par code) : Citerne ρ_src, Sphincter ρ_pont, relais ρ_moy, Bouche ρ_src, Jardin ρ_jar, Enclos ρ_enc. */
export const SCORE_DE_VOCATION = Object.freeze([-1, SCORES.src, SCORES.pont, SCORES.moy, SCORES.src, SCORES.jar, SCORES.enc]);
const V = VOCATIONS;
/** Vocations éligibles par type de structure (indices de TYPES : tronc 0 … isthme 11 ; § 2.8, table). */
export const ELIGIBLES = Object.freeze([
  [V.citerne], [V.bouche, V.jardin, V.citerne], [V.enclos], [V.sphincter], [V.sphincter], [V.relais, V.citerne], [], [],
  [V.relais, V.citerne], [V.relais], [], [V.sphincter], [],
].map(l => Object.freeze(l)));
/** Âge d'une piste (tics) à la naissance de son site ; maturité d'un site mûr ; seuils de maturité, de la troisième
 * carte et de l'étiolement ; pouls sous le seuil avant l'étiolement ; verrou d'un site après un vœu (5 pouls) ; part
 * construite d'un organe actif ; tics au moins entre deux bascules d'un Sphincter. */
export const AGE_SITE = 300, MATURITE_MUR = 10, SEUIL_MATURITE = 0.5, SEUIL_TROISIEME = 0.9, SEUIL_ETIOLE = 0.3, POULS_ETIOLE = 5,
  VERROU_SITE = 300, PART_ACTIF = 0.8, BASCULE_MIN = 60;
const { germe: GERME, mur: MUR, construction: CONSTRUCTION, actif: ACTIF, etiole: ETIOLE } = ETATS_SITE;
const ORGANE = 1;   // (le type de tissu organe, parametres.js, COMPOSITIONS)

/** Déclare l'état des sites et les tableaux des effets (installerRegles, avant les organismes). */
export function installerSitesOrgane(monde) {
  champOrganisme(monde, 'sitesOrgane', { type: Float64Array, taille: SITES_MAX * SO_LARGEUR, j3: true });
  champOrganisme(monde, 'sitesOrganeCellules', { type: Int32Array, taille: SITES_MAX * CELLULES_SITE, j3: true });
  const N = monde.N;
  monde.travail.organes = {
    facteurG: new Float64Array(N).fill(1), citerne: new Uint8Array(N), plancher: new Uint8Array(N),
    fu: new Float64Array(N).fill(1), absorption: new Float64Array(N).fill(1), paroi: new Float64Array(N).fill(1),
    marquees: new Int32Array(SITES_MAX * CELLULES_SITE), nMarquees: 0, nCiterne: 0, estMarquee: new Uint8Array(N),
    ouvertes: new Uint8Array(NOMS_VOCATIONS.length), vocs: new Int32Array(NOMS_VOCATIONS.length), cartes: new Int32Array(3),
    valeurs: new Float64Array(3),
    // (le marquage des receveuses de ρ_src, structures/scores.js : une cellule est receveuse du site en cours quand sa
    // marque vaut le tampon de l'appel)
    marque: new Int32Array(N), tampon: 0,
    // les cellules à facteurC 4 (Citerne C × 4, décision 100 c), et leur nombre : relues à chaque refaireOrganes pour les
    // passages (φ ← 4·φ quand l'organe cesse) ; refaites depuis monde.facteurC après une restauration ou une copie
    cellulesC: new Int32Array(SITES_MAX * CELLULES_SITE), nC: 0,
  };
  apresRestauration(monde, refaireOrganesRepris);
  apresCopie(monde, refaireOrganesRepris);
  prechaufferSites();
}

// La fin de pouls des sites joue une fois par pouls et reste longtemps interprétée ; l'interpréteur met en boîte chaque
// nombre qu'il lit d'un Float64Array (16 octets) : parcourir les 32 lignes de sitesOrgane à chaque pouls allouait ainsi
// 1,8 Ko par pouls dans une partie sans aucun site (tests/tic.test.mjs, allocations). Le compte des lignes occupées est
// fait par un noyau qui ne lit que le tableau, chauffé une fois par processus (comme les noyaux des aperçus, apercus.js) ;
// sans site, sans vocation ouverte et sans cellule marquée, la fin de pouls s'arrête là.
function lignesOccupees(S) {
  let n = 0;
  for (let s = 0; s < SITES_MAX; s++) if (S[s * SO_LARGEUR + S_OCCUPE] !== 0) n++;
  return n;
}
let chauffee = false;
function prechaufferSites() {
  if (chauffee) return;
  chauffee = true;
  const S = new Float64Array(SITES_MAX * SO_LARGEUR);
  for (let t = 0; t < 5000; t++) { S[(t % SITES_MAX) * SO_LARGEUR + S_OCCUPE] = t & 1; lignesOccupees(S); }
}

/** Les vocations ouvertes dans ce monde (ouvertes[v] = 1) ; rend leur nombre. */
function vocationsOuvertes(monde, ouvertes) {
  let n = 0;
  for (let v = 1; v < NOMS_VOCATIONS.length; v++) { ouvertes[v] = notionOuverte(monde, NOMS_VOCATIONS[v]) ? 1 : 0; n += ouvertes[v]; }
  return n;
}

/**
 * Les cartes d'un site : parmi les vocations `vocations` (codes, éligibles et ouvertes), les 2 meilleurs scores, 3 si l'un
 * dépasse SEUIL_TROISIEME ; à égalité, le plus petit code d'abord. Écrit les codes dans cartes[0..n−1] et les scores dans
 * valeurs[0..n−1] ; rend n.
 */
export function cartesDe(vocations, scores, cartes, valeurs) {
  return cartesLigne(vocations, vocations.length, scores, 0, cartes, valeurs);
}
// cartesDe sur les vocations vocs[0..nV−1] et les scores lus à partir de scores[base] (sans allocation : les vocations
// déjà prises sont des bits de `pris`)
function cartesLigne(vocs, nV, scores, base, cartes, valeurs) {
  let n = 0, troisieme = false, pris = 0;
  for (let k = 0; k < nV; k++) if (scores[base + SCORE_DE_VOCATION[vocs[k]]] > SEUIL_TROISIEME) troisieme = true;
  const max = troisieme ? 3 : 2;
  while (n < max) {
    let best = -1, bs = -Infinity;
    for (let k = 0; k < nV; k++) {
      const v = vocs[k], sv = scores[base + SCORE_DE_VOCATION[v]];
      if ((pris & (1 << v)) !== 0) continue;
      if (sv > bs || (sv === bs && v < best)) { best = v; bs = sv; }
    }
    if (best < 0) break;
    pris |= 1 << best; cartes[n] = best; valeurs[n] = bs; n++;
  }
  return n;
}

// les vocations éligibles et ouvertes du type `type`, écrites dans vocs[0..n−1] ; rend n (sans allocation)
function eligiblesOuvertes(type, ouvertes, vocs) {
  if (!(type >= 0 && type < ELIGIBLES.length)) return 0;
  const l = ELIGIBLES[type];
  let n = 0;
  for (let k = 0; k < l.length; k++) if (ouvertes[l[k]] === 1) vocs[n++] = l[k];
  return n;
}

// le rang de la piste (type, num) visible de `org` dans structPistes (multiple de NF), −1 si aucune
function pisteDe(org, type, num) {
  const Pi = org.structPistes, n = org.structEtat[E_NPISTES];
  for (let p = 0; p < n; p++) {
    const b = p * NF;
    if (Pi[b + P_TYPE] === type && Pi[b + P_NUM] === num && Pi[b + P_CONFIRME] !== 0 && Pi[b + P_LATENT] === 0 && Pi[b + P_ETEINTE] === 0) return b;
  }
  return -1;
}

// recopie l'empreinte de la piste de rang b dans le site s (128 cellules au plus), et son centre
function copierEmpreinte(monde, org, s, b) {
  const Pi = org.structPistes, C = org.structCellules, deb = Pi[b + P_DEB], n = Math.min(Pi[b + P_N], CELLULES_SITE);
  const SC = org.sitesOrganeCellules, o = s * CELLULES_SITE;
  for (let c = 0; c < n; c++) SC[o + c] = C[deb + c];
  poserEmpreinte(monde, org, s, n);
}
function poserEmpreinte(monde, org, s, n) {
  const S = org.sitesOrgane, SC = org.sitesOrganeCellules, b = s * SO_LARGEUR, o = s * CELLULES_SITE, L = monde.L;
  let sx = 0, sy = 0;
  for (let c = 0; c < n; c++) { const i = SC[o + c]; sx += i % L; sy += (i / L) | 0; }
  for (let c = n; c < CELLULES_SITE; c++) SC[o + c] = 0;
  S[b + S_N] = n; S[b + S_X] = n > 0 ? Math.round(sx / n) : 0; S[b + S_Y] = n > 0 ? Math.round(sy / n) : 0;
}

// une ligne vide (état neuf : verrou et bascule à −1)
function ligneNeuve(S, b, type, num, tic) {
  for (let c = 0; c < SO_LARGEUR; c++) S[b + c] = 0;
  S[b + S_OCCUPE] = 1; S[b + S_TYPE] = type; S[b + S_NUM] = num; S[b + S_NE] = tic; S[b + S_VERROU] = -1; S[b + S_BASCULE] = -1;
}
function premiereLibre(S) {
  for (let s = 0; s < SITES_MAX; s++) if (S[s * SO_LARGEUR + S_OCCUPE] === 0) return s;
  return -1;
}

/** Le site s de `org` est-il sous Nourrir d'abord (une épingle de soin de `org` sur une cellule de son empreinte) ? */
function soigne(monde, org, s) {
  const liste = org.etat.intentions, S = org.sitesOrgane, SC = org.sitesOrganeCellules, n = S[s * SO_LARGEUR + S_N], o = s * CELLULES_SITE, L = monde.L;
  for (let a = 0; a < liste.length; a++) {
    const t = liste[a];
    if (t.type !== TYPE_SOIN) continue;
    const i = t.y * L + t.x;
    for (let c = 0; c < n; c++) if (SC[o + c] === i) return true;
  }
  return false;
}

/**
 * Refait les tableaux des effets (organes.js) et le drapeau Nourrir d'abord de chaque site de l'organisme 1, d'après
 * ses sites et ses épingles de soin. Appelée par les commandes qui les changent, à la fin de majSitesOrgane, après une
 * restauration ou une copie. Les cellules marquées la dernière fois reviennent d'abord aux valeurs neutres. Puis la
 * Citerne C × 4 (décision 100 c du cahier du jalon 3, lot E4c) : une cellule qui entre dans une Citerne active (citerne
 * à 1, facteurC à 1) prend facteurC 4 et φ_k ← φ_k/4 pour chaque k ; une cellule à facteurC 4 qui n'y est plus
 * (étiolement, tissu perdu) reprend facteurC 1 et φ_k ← 4·φ_k. Le contenu C·φ reste le même, au bit près (4 est une
 * puissance de 2). Une cellule morte est déjà revenue à 1 (champ vivant) : son contenu est parti avec elle, compté à 4·C.
 */
export function refaireOrganes(monde) {
  refaireEffets(monde);
  passagesCiterne(monde);
}

/**
 * refaireOrganes après une restauration ou une copie : facteurC est de l'état déclaré, restauré avec φ ; la liste des
 * cellules à facteurC 4 est refaite depuis lui, sans passage (aucun φ ne change).
 */
export function refaireOrganesRepris(monde) {
  const T = monde.travail.organes;
  if (T === undefined) return;
  const fC = monde.facteurC, LC = T.cellulesC;
  T.nC = 0;
  for (let i = 0; i < monde.N; i++) if (fC[i] !== 1 && T.nC < LC.length) LC[T.nC++] = i;
  refaireEffets(monde);
}

// les passages de la Citerne C × 4 (voir refaireOrganes), sans allocation
function passagesCiterne(monde) {
  const T = monde.travail.organes;
  if (T === undefined) return;
  const fC = monde.facteurC, ci = T.citerne, LC = T.cellulesC, K = monde.K, phi = monde.phi, proprio = monde.proprio;
  // les cellules à 4 qui ne sont plus dans une Citerne active : φ ← 4·φ
  let n = 0;
  for (let a = 0; a < T.nC; a++) {
    const i = LC[a];
    if (fC[i] !== FACTEUR_C_CITERNE) continue;   // (morte depuis : revenue à 1)
    if (ci[i] === 1 && proprio[i] !== 0) { LC[n++] = i; continue; }
    if (proprio[i] !== 0) for (let k = 0; k < K; k++) phi[k][i] *= FACTEUR_C_CITERNE;
    fC[i] = 1;
  }
  T.nC = n;
  // les cellules de Citerne active encore à 1 : φ ← φ/4
  if (T.nCiterne === 0) return;
  const mq = T.marquees;
  for (let a = 0; a < T.nMarquees; a++) {
    const i = mq[a];
    if (ci[i] !== 1 || fC[i] === FACTEUR_C_CITERNE) continue;
    for (let k = 0; k < K; k++) phi[k][i] /= FACTEUR_C_CITERNE;
    fC[i] = FACTEUR_C_CITERNE;
    if (T.nC < LC.length) LC[T.nC++] = i;
  }
}

// les tableaux des effets et les drapeaux Nourrir d'abord (voir refaireOrganes)
function refaireEffets(monde) {
  const T = monde.travail.organes;
  if (T === undefined) return;
  const fG = T.facteurG, ci = T.citerne, pl = T.plancher, mq = T.marquees, proprio = monde.proprio, typeTissu = monde.typeTissu;
  const fu = T.fu, fa = T.absorption, fp = T.paroi, em = T.estMarquee;
  for (let a = 0; a < T.nMarquees; a++) { const i = mq[a]; fG[i] = 1; ci[i] = 0; pl[i] = 0; fu[i] = 1; fa[i] = 1; fp[i] = 1; em[i] = 0; }
  T.nMarquees = 0; T.nCiterne = 0;
  if (monde.organismes.length < 2) return;
  const org = monde.organismes[1], S = org.sitesOrgane, SC = org.sitesOrganeCellules;
  if (lignesOccupees(S) === 0) return;   // (sans site, rien à lire ligne à ligne : voir lignesOccupees)
  for (let s = 0; s < SITES_MAX; s++) {
    const b = s * SO_LARGEUR;
    if (S[b + S_OCCUPE] === 0) continue;
    const soin = soigne(monde, org, s);
    S[b + S_DRAPEAUX] = soin ? S[b + S_DRAPEAUX] | DR_SOIN : S[b + S_DRAPEAUX] & ~DR_SOIN;
    const v = S[b + S_VOCATION], actif = S[b + S_ETAT] === ACTIF;
    if (!actif && !soin) continue;
    const f = actif && v === V.sphincter ? ((S[b + S_DRAPEAUX] & DR_FERME) !== 0 ? FACTEUR_FERME : FACTEUR_OUVERT) : 1;
    const n = S[b + S_N], o = s * CELLULES_SITE;
    for (let c = 0; c < n; c++) {
      const i = SC[o + c];
      // un organe n'agit que sur les cellules de tissu organe de son site, vivantes dans l'organisme (§ 31 du modèle ;
      // décision 98 h) ; le plancher de Nourrir d'abord vaut pour toute l'empreinte d'un site soigné (décision 98 g : il
      // ne vaut que sous le soin)
      const organe = actif && proprio[i] === org.id && typeTissu[i] === ORGANE;
      if (!organe && !soin) continue;
      if (em[i] === 0) { em[i] = 1; mq[T.nMarquees++] = i; }
      if (organe && f < fG[i]) fG[i] = f;
      if (organe && v === V.citerne && ci[i] === 0) { ci[i] = 1; T.nCiterne++; fu[i] = FU_CITERNE; }
      // la Bouche (§ 31 : absorption × 1,5 ; fu × 1,3 ; paroi × 0,7)
      if (organe && v === V.bouche) { fu[i] = FU_BOUCHE; fa[i] = ABSORPTION_BOUCHE; fp[i] = PAROI_BOUCHE; }
      if (soin) pl[i] = 1;
    }
  }
}

/**
 * Fin de pouls des sites de `org` (l'organisme 1 ; regles.js, après etapeExpression) : sites non voués (suivi de la
 * piste, maturité, cartes, siteMur), sites voués (construit, organeActif, organeEtiole), puis naissances, puis
 * refaireOrganes. Exportée pour les essais (une fin de pouls par appel).
 */
export function majSitesOrgane(monde, org) {
  const T = monde.travail.organes;
  if (T === undefined || org === undefined || org.sitesOrgane === undefined) return;
  const ouvertes = T.ouvertes, nOuvertes = vocationsOuvertes(monde, ouvertes);
  if (nOuvertes === 0 && T.nMarquees === 0 && lignesOccupees(org.sitesOrgane) === 0) return;
  refaireOrganes(monde);
  const S = org.sitesOrgane, tic = monde.tic;
  const aPistes = org.structPistes !== undefined;
  for (let s = 0; s < SITES_MAX; s++) {
    const b = s * SO_LARGEUR;
    if (S[b + S_OCCUPE] === 0) continue;
    if (S[b + S_VOCATION] === 0) majGerme(monde, org, s, ouvertes, aPistes);
    else majVoue(monde, org, s);
  }
  if (nOuvertes > 0 && aPistes) naissances(monde, org, ouvertes, tic);
  refaireOrganes(monde);
}

// un site non voué : sa piste (il meurt avec elle), sa maturité, ses cartes
function majGerme(monde, org, s, ouvertes, aPistes) {
  const S = org.sitesOrgane, b = s * SO_LARGEUR, type = S[b + S_TYPE], num = S[b + S_NUM];
  if (num >= 0 && aPistes) {
    const p = pisteDe(org, type, num);
    if (p < 0) { for (let c = 0; c < SO_LARGEUR; c++) S[b + c] = 0; poserEmpreinte(monde, org, s, 0); return; }
    copierEmpreinte(monde, org, s, p);
  }
  const T = monde.travail.organes, vocs = T.vocs, nV = eligiblesOuvertes(type, ouvertes, vocs), sc = b + S_SCORES;
  let meilleur = -Infinity;
  for (let k = 0; k < nV; k++) if (S[sc + SCORE_DE_VOCATION[vocs[k]]] > meilleur) meilleur = S[sc + SCORE_DE_VOCATION[vocs[k]]];
  let m = S[b + S_MATURITE];
  if (meilleur >= SEUIL_MATURITE) m = m + 1 < MATURITE_MUR ? m + 1 : MATURITE_MUR;
  // Nourrir d'abord : la maturité ne baisse pas
  else if ((S[b + S_DRAPEAUX] & DR_SOIN) === 0) m = m > 0 ? m - 1 : 0;
  const etait = S[b + S_ETAT];
  S[b + S_MATURITE] = m; S[b + S_ETAT] = m >= MATURITE_MUR ? MUR : GERME;
  const n = cartesLigne(vocs, nV, S, sc, T.cartes, T.valeurs);
  for (let k = 0; k < 3; k++) { S[b + S_CARTE + k] = k < n ? T.cartes[k] : 0; S[b + S_SCORE_CARTE + k] = k < n ? T.valeurs[k] : 0; }
  S[b + S_DRAPEAUX] = n === 3 ? S[b + S_DRAPEAUX] | DR_TROISIEME : S[b + S_DRAPEAUX] & ~DR_TROISIEME;
  if (etait !== MUR && m >= MATURITE_MUR) {
    publier(monde, 'siteMur', { org: org.id, site: s, cartes: S[b + S_CARTE] + 8 * S[b + S_CARTE + 1] + 64 * S[b + S_CARTE + 2] });
  }
}

// un site voué : la part construite (cellules vivantes de l'empreinte au tissu organe), l'activation, l'étiolement
function majVoue(monde, org, s) {
  const S = org.sitesOrgane, SC = org.sitesOrganeCellules, b = s * SO_LARGEUR, o = s * CELLULES_SITE, n = S[b + S_N];
  const proprio = monde.proprio, typeTissu = monde.typeTissu;
  let vivantes = 0, organes = 0;
  for (let c = 0; c < n; c++) { const i = SC[o + c]; if (proprio[i] !== org.id) continue; vivantes++; if (typeTissu[i] === 1) organes++; }
  // (en millièmes entiers : 79 cellules sur 100 donnent 790, et le seuil de 80 % se lit sans arrondi)
  const construit = vivantes > 0 ? Math.floor(1000 * organes / vivantes) : 0;
  S[b + S_CONSTRUIT] = construit;
  const v = S[b + S_VOCATION], etat = S[b + S_ETAT];
  if (etat === CONSTRUCTION && construit >= 1000 * PART_ACTIF) {
    S[b + S_ETAT] = ACTIF; S[b + S_SOUS03] = 0;
    publier(monde, 'organeActif', { org: org.id, site: s, vocation: v });
  } else if (etat === ACTIF) {
    const sc = S[b + S_SCORES + SCORE_DE_VOCATION[v]];
    S[b + S_SOUS03] = sc < SEUIL_ETIOLE ? S[b + S_SOUS03] + 1 : 0;
    if (S[b + S_SOUS03] >= POULS_ETIOLE) {
      S[b + S_ETAT] = ETIOLE;
      publier(monde, 'organeEtiole', { org: org.id, site: s, vocation: v });
    }
  }
}

// les pistes visibles suivies depuis AGE_SITE tics, d'un type qui a une vocation ouverte et sans site, en ont un
function naissances(monde, org, ouvertes, tic) {
  const Pi = org.structPistes, n = org.structEtat[E_NPISTES], S = org.sitesOrgane;
  for (let p = 0; p < n; p++) {
    const b = p * NF, type = Pi[b + P_TYPE], num = Pi[b + P_NUM];
    if (!(Pi[b + P_CONFIRME] !== 0 && Pi[b + P_LATENT] === 0 && Pi[b + P_ETEINTE] === 0)) continue;
    if (tic - Pi[b + P_T0] < AGE_SITE || eligiblesOuvertes(type, ouvertes, monde.travail.organes.vocs) === 0) continue;
    let existe = false;
    for (let s = 0; s < SITES_MAX; s++) { const q = s * SO_LARGEUR; if (S[q + S_OCCUPE] !== 0 && S[q + S_TYPE] === type && S[q + S_NUM] === num) existe = true; }
    if (existe) continue;
    const s = premiereLibre(S);
    if (s < 0) return;
    ligneNeuve(S, s * SO_LARGEUR, type, num, tic);
    copierEmpreinte(monde, org, s, b);
    publier(monde, 'siteNe', { org: org.id, site: s, typeStructure: type });
  }
}

/** Le degré d'une jonction pour ρ_moy : 3 pour une Fourche, les branches d'un Plexus ou d'une Étoile, 0 sinon. */
export function degreSite(org, s) {
  const S = org.sitesOrgane, b = s * SO_LARGEUR, type = S[b + S_TYPE], num = S[b + S_NUM];
  if (type === 8) return 3;
  if (type !== 5 && type !== 9) return 0;
  if (num < 0 || org.structPistes === undefined) return 0;
  const p = pisteDe(org, type, num);
  return p < 0 ? 0 : org.structPistes[p + P_A + TYPES[type].attributs.indexOf('branches')];
}

/**
 * Fabrique un site de `org` sans piste (numéro −1), pour les essais et les scènes : type de structure `type` (indice de
 * TYPES), empreinte `cellules` (128 au plus), maturité, vocation (nom ou code) et état donnés. Rend son rang. RangeError
 * si aucune ligne n'est libre ou si une valeur est invalide.
 */
export function fabriquerSite(monde, org, { type, cellules, maturite = 0, vocation = 0, etat = GERME }) {
  const S = org.sitesOrgane, s = premiereLibre(S);
  if (s < 0) throw new RangeError('fabriquerSite : plus de ligne libre');
  if (!(Number.isInteger(type) && type >= 0 && type < ELIGIBLES.length)) throw new RangeError(`fabriquerSite : type ${type}`);
  if (!Array.isArray(cellules) || cellules.length > CELLULES_SITE) throw new RangeError('fabriquerSite : cellules');
  const v = typeof vocation === 'string' ? VOCATIONS[vocation] : vocation;
  if (!(Number.isInteger(v) && v >= 0 && v < NOMS_VOCATIONS.length)) throw new RangeError(`fabriquerSite : vocation ${vocation}`);
  const b = s * SO_LARGEUR;
  ligneNeuve(S, b, type, -1, monde.tic);
  const SC = org.sitesOrganeCellules, o = s * CELLULES_SITE;
  for (let c = 0; c < cellules.length; c++) SC[o + c] = cellules[c];
  poserEmpreinte(monde, org, s, cellules.length);
  S[b + S_MATURITE] = maturite; S[b + S_VOCATION] = v; S[b + S_ETAT] = etat;
  refaireOrganes(monde);
  return s;
}

/** Pose le score `nom` (SCORES) du site s de `org` (essais : la passe des structures l'écrit en jeu). */
export function poserScore(org, s, nom, valeur) { org.sitesOrgane[s * SO_LARGEUR + S_SCORES + SCORES[nom]] = valeur; }

/** Le site s de `org`, en clair (lecture pour les essais, les outils et l'interface). */
export function lireSite(org, s) {
  const S = org.sitesOrgane, b = s * SO_LARGEUR, n = S[b + S_N], o = s * CELLULES_SITE, scores = {};
  for (const nom of Object.keys(SCORES)) scores[nom] = S[b + S_SCORES + SCORES[nom]];
  const cartes = [], valeurs = [];
  for (let k = 0; k < 3; k++) if (S[b + S_CARTE + k] > 0) { cartes.push(NOMS_VOCATIONS[S[b + S_CARTE + k]]); valeurs.push(S[b + S_SCORE_CARTE + k]); }
  return {
    occupe: S[b + S_OCCUPE] !== 0, piste: S[b + S_NUM], type: S[b + S_TYPE], x: S[b + S_X], y: S[b + S_Y], ne: S[b + S_NE],
    maturite: S[b + S_MATURITE], vocation: NOMS_VOCATIONS[S[b + S_VOCATION]], etat: S[b + S_ETAT], construit: S[b + S_CONSTRUIT],
    cartes, valeurs, troisieme: (S[b + S_DRAPEAUX] & DR_TROISIEME) !== 0, finVerrou: S[b + S_VERROU],
    ferme: (S[b + S_DRAPEAUX] & DR_FERME) !== 0, soin: (S[b + S_DRAPEAUX] & DR_SOIN) !== 0, tBascule: S[b + S_BASCULE],
    sous03: S[b + S_SOUS03], scores, cellules: Array.from(org.sitesOrganeCellules.subarray(o, o + n)),
  };
}

/**
 * Le champ 41 de la trame (Int32, 32 × 16) pour `org` (null : aucun organisme) : piste ; type ; x ; y ; maturité ;
 * vocation ; état ; construit en ‰ ; cartes 1 à 3 ; scores des cartes × 1 000 ; fin du verrou (−1 sans verrou en cours) ;
 * drapeaux. Une ligne vide : −1 en colonne piste, 0 ailleurs (partie 3 § 5). Sans allocation.
 */
export function ecrireSitesTrame(monde, org, v) {
  const S = org !== null ? org.sitesOrgane : undefined, tic = monde.tic;
  for (let r = 0; r < SITES_MAX; r++) {
    const o = 16 * r, b = r * SO_LARGEUR;
    if (S === undefined || S[b + S_OCCUPE] === 0) { v[o] = -1; for (let c = 1; c < 16; c++) v[o + c] = 0; continue; }
    v[o] = S[b + S_NUM]; v[o + 1] = S[b + S_TYPE]; v[o + 2] = S[b + S_X]; v[o + 3] = S[b + S_Y]; v[o + 4] = S[b + S_MATURITE];
    v[o + 5] = S[b + S_VOCATION]; v[o + 6] = S[b + S_ETAT]; v[o + 7] = S[b + S_CONSTRUIT];
    for (let k = 0; k < 3; k++) { v[o + 8 + k] = S[b + S_CARTE + k]; v[o + 11 + k] = Math.round(1000 * S[b + S_SCORE_CARTE + k]); }
    v[o + 14] = S[b + S_VERROU] >= tic ? S[b + S_VERROU] : -1;
    v[o + 15] = S[b + S_DRAPEAUX];
  }
}
