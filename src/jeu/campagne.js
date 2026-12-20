// PLASMODE v2 — la campagne de l'acte I (cahier du jalon 2, § 3.3, § 4.6 et § 3.8 ; lot L, tâche 3 ; J2-37, J2-14 f,
// J2-46 pour l'état de campagne).
//
// Une campagne est `{ rang, graine, porte, essais }` : le rang du lieu à jouer dans LIEUX_ACTE_I (4 quand l'acte est fini),
// la graine de campagne, l'état porté (null à Éveil ; sinon ce que porteePartie rend du lieu gagné, gelé) et le nombre de
// défaites. Les données des lieux (les JSON du § 4, par nom) sont passées à creerCampagne et gardées hors de l'état, dans
// une propriété non énumérable `lieux` : elles ne se sauvent pas.
//
// Chaque lieu part de son état d'entrée (goutte, trésor 0, 2 jetons, réglages du lieu) ; seul l'état porté passe (génome,
// expressionEnAttente, marques, profil, sort et Humeur d'Azur, devoresAPorter), appliqué par creerPartie avant le tic 0.
// Deux règles de l'état porté sont tenues ici, à la fin d'un lieu gagné :
// - les marques du lieu (les 7 premières de org.marques, plafonnées à 3 par catégorie et par lieu, § 3.10.15) repartent de
//   0 au lieu suivant ; les 7 de la campagne passent (**Choix**, au directeur) ;
// - un lieu sans Azur (aucun organisme de la souche 2) ne change ni son sort ni son Humeur : ceux du lieu d'avant passent.
//
// Le bloc de campagne de la sauvegarde (§ 3.8, disposition du cahier, petit-boutiste, 58 octets) : rang Uint8, graine
// Uint32, essais Uint16, génome Uint8 × 8, expressionEnAttente Int8 × 2 (−1 sans), marques Uint8 × 7 × 2, profil
// Uint16 × 6 × 2 (offertes, obtenues), sort Uint8 (0 aucun, 1 dévorée, 2 épargnée, 3 éteinte : décision 91 a), humeur Int8, devoresAPorter Uint8.
// Le conteneur PLSM 2 qui le porte est celui du lot C2 (sauvegarde.js, enregistrement.js).

import { creerPartie, etatPartie, porteePartie, mondeDe } from './partie.js';
import { hache } from '../logique/alea.js';
import { habMoyenne } from '../logique/sel.js';
import { acquisDuPorte } from '../logique/evolution/acquis.js';

/** Les lieux de l'acte I, dans l'ordre de textes/campagne.js. */
export const LIEUX_ACTE_I = Object.freeze(['eveil', 'detour', 'contact', 'lampe']);
/** Les lieux de l'acte II, rangs 4 à 9 (cahier du J3, partie 4 § 4 ; lot L1 : la liste ; les lieux viennent avec L2 à L7). */
export const LIEUX_ACTE_II = Object.freeze(['carmin', 'merdesel', 'fievre', 'troiscoeurs', 'dedale', 'etau']);
/** Les 10 lieux de la campagne, rangs 0 à 9 (acte I puis acte II). */
export const LIEUX_CAMPAGNE = Object.freeze([...LIEUX_ACTE_I, ...LIEUX_ACTE_II]);

const GENOME = 8, MARQUES = 14, MARQUES_LIEU = 7, PROFIL = 12, ESSAIS_MAX = 0xffff;
const SORTS = [null, 'devoree', 'epargnee', 'eteinte'];

/** La taille du bloc de campagne (§ 3.8), en octets. */
export const TAILLE_BLOC_CAMPAGNE = 1 + 4 + 2 + GENOME + 2 + MARQUES + 2 * PROFIL + 1 + 1 + 1;

const verifierGraine = g => {
  if (!(Number.isInteger(g) && g >= 1 && g <= 0xffffffff)) throw new RangeError(`campagne : graine ${g} (un entier de 1 à 2^32 − 1)`);
};

/** Le sel de la graine d'un lieu (« LIEU » en ASCII). */
const SEL_LIEU = 0x4C494555;
/**
 * La graine du lieu de rang `rang` (§ 3.3) : hache(rang, hache(graine, SEL_LIEU)), la graine mélangée d'abord, puis le rang ;
 * 1 si le hachage rend 0 (une graine vaut au moins 1). Décision 77 (b) : l'ancienne forme hash32(graine, rang) ne dépendait
 * que de graine XOR rang ((1, 2), (2, 1) et (3, 0) rendaient la même graine).
 */
export function graineDuLieu(graine, rang) { return hache(rang, hache(graine, SEL_LIEU)) || 1; }

function avecLieux(c, lieux, contres = null) {
  Object.defineProperty(c, 'lieux', { value: lieux, enumerable: false, writable: true, configurable: true });
  // la table des contre-allèles (partie 3, assets/arene/contres.json au lot E7 ; J3-26, lot R5) : une donnée comme les
  // lieux, hors de l'état sauvé ; null sans table
  Object.defineProperty(c, 'contres', { value: contres, enumerable: false, writable: true, configurable: true });
  return c;
}

/**
 * Une campagne neuve, au rang 0 (Éveil), rien de porté. `lieux` : les données des lieux par nom ({ eveil, detour, contact,
 * lampe }, les JSON du § 4), lues par partieDuLieu.
 */
export function creerCampagne({ graine = 1, lieux = null, contres = null } = {}) {
  verifierGraine(graine);
  return avecLieux({ rang: 0, graine, porte: null, essais: 0 }, lieux, contres);
}

/**
 * La partie du lieu de rang : creerPartie(le lieu, { graine : graineDuLieu(graine, rang), porte }) ; null quand l'acte est fini
 * (rang 4).
 */
export function partieDuLieu(campagne) {
  const { rang } = campagne, lieux = campagne.lieux;
  // (acte II, lot L1 du J3 : sans les données de Carmin, la campagne du J2 finit à La lampe ; après L'étau, fin de l'acte II)
  if (rang >= LIEUX_CAMPAGNE.length) return null;
  if (rang >= LIEUX_ACTE_I.length && !(lieux && lieux[LIEUX_ACTE_II[0]])) return null;
  const nom = LIEUX_CAMPAGNE[rang], d = lieux ? lieux[nom] : undefined;
  if (d === undefined || d === null) throw new TypeError(`campagne : les données du lieu « ${nom} » manquent (creerCampagne({ lieux }))`);
  if (d.nom !== nom) throw new TypeError(`campagne : les données du rang ${rang} sont celles de « ${d.nom} », non de « ${nom} »`);
  return creerPartie(d, { graine: graineDuLieu(campagne.graine, rang), porte: campagne.porte, contres: campagne.contres ?? null });
}

const geler = p => {
  Object.freeze(p.genome); Object.freeze(p.marques); Object.freeze(p.profil); Object.freeze(p.azur);
  if (p.expressionEnAttente !== null) Object.freeze(p.expressionEnAttente);
  if (p.rivales) { for (const s of SOUCHES_RIVALES) if (p.rivales[s]) Object.freeze(p.rivales[s]); Object.freeze(p.rivales); }
  return Object.freeze(p);
};

// ---------------------------------------------------------------- l'état porté de l'acte II (cahier du J3, partie 4 § 4)
//
// À la fin d'un lieu de l'acte II, l'état porté du J2 gagne (lot L1, squelette) :
// - rivales { 2 Azur, 3 Carmin, 4 Lichen } : null tant que la rivale n'a pas été rencontrée (Choix du lot L1 : le cahier
//   n'écrit que « sort (épargnée, dévorée, fusionnée, aucun) » ; sans cette marque, la rivale d'un lieu où elle entre pour la
//   première fois recevrait une Humeur 0 au lieu de celle de ses données) ; sinon { sort, humeur }, l'Humeur bornée à
//   [−5 ; +5], 0 pour une rivale dévorée ou fusionnée (§ 19). Une rivale absente du lieu garde ce que le lieu d'avant
//   portait ; Azur, portée par le J2 dans `azur`, est rencontrée dès le rang 3 (après Premier contact) ; `azur` suit
//   rivales[2] (forme du J2, que le bloc du J2 garde) ;
// - lampeEvitee, fievre, marquesDepuisPioche : la valeur du lieu quand le monde l'écrit (portes de La lampe et de La fièvre,
//   lots I5 et L4 ; marquesDepuisPioche : monde.etatJ2.pioches à l'acte II, lot E3b), sinon celle du lieu d'avant, 0 sans ;
// - habSel : habMoyenne du joueur à la fin du lieu (Float32, la précision du bloc).
const SOUCHES_RIVALES = [2, 3, 4], HUMEUR_BORNE = 5;
const borner = h => (h > HUMEUR_BORNE ? HUMEUR_BORNE : h < -HUMEUR_BORNE ? -HUMEUR_BORNE : h);
/** Le sort d'une rivale à la fin d'un lieu (la règle du J2 pour Azur, porteePartie, étendue à la fusion). */
function sortDe(m, o) {
  if (o.etatJ2.epargnee) return 'epargnee';
  if (o.etatJ2.fusionnee === true) return 'fusionnee';
  if (o.n === 0) return o.etatJ2.touchees > 0 && m.etatJ2.observateur.devoresAPorter > 0 ? 'devoree' : 'eteinte';
  return null;
}
const rivaleNeutre = r => (r ? { sort: r.sort, humeur: r.sort === 'devoree' || r.sort === 'fusionnee' ? 0 : borner(r.humeur) } : null);
/** Les rivales portées avant ce lieu : celles de l'acte II, ou Azur du J2 (rencontrée dès le rang 3). */
function rivalesAvant(avant, rang) {
  if (avant && avant.rivales) return avant.rivales;
  return { 2: avant && rang >= 3 ? { sort: avant.azur.sort, humeur: avant.azur.humeur } : null, 3: null, 4: null };
}
function porterActeII(p, m, avant, rang) {
  const anciennes = rivalesAvant(avant, rang), rivales = {};
  for (const s of SOUCHES_RIVALES) {
    let o = null;
    for (let a = 2; a < m.organismes.length; a++) { const g = m.organismes[a]; if (g && g.etatJ2 && g.etatJ2.rivale && g.etatJ2.souche === s) { o = g; break; } }
    rivales[s] = rivaleNeutre(o ? { sort: sortDe(m, o), humeur: o.humeur[0] } : anciennes[s]);
  }
  p.rivales = rivales;
  p.azur = rivales[2] ? { ...rivales[2] } : { sort: null, humeur: 0 };
  const l = m.etat.lieu || {};
  for (const c of ['lampeEvitee', 'fievre', 'marquesDepuisPioche']) {
    p[c] = Number.isInteger(l[c]) ? l[c] : avant && Number.isInteger(avant[c]) ? avant[c] : 0;
  }
  // (J3-43, lot E3b, décision 140 c : le compte des marques depuis la dernière pioche vit dans monde.etatJ2.pioches ; à
  // l'acte II, il passe tel quel au lieu suivant, une pioche due et gardée comprise)
  if ((m.etat.acte | 0) >= 2 && m.etatJ2 && m.etatJ2.pioches) p.marquesDepuisPioche = m.etatJ2.pioches.marquesDepuisPioche;
  p.habSel = Math.fround(habMoyenne(m, m.organismes[1]));
}

// l'état à porter au lieu suivant, depuis la partie gagnée (porteePartie) et l'état porté du lieu (voir l'en-tête) ;
// exportée pour tests/carmin-i5b.test.mjs (10 b)
export function porterDe(campagne, partie) {
  const p = porteePartie(partie), m = mondeDe(partie), avant = campagne.porte;
  for (let c = 0; c < MARQUES_LIEU; c++) p.marques[c] = 0;
  let azur = false;
  for (let o = 1; o < m.organismes.length; o++) { const g = m.organismes[o]; if (g && g.etatJ2 && g.etatJ2.souche === 2) azur = true; }
  if (!azur) p.azur = avant ? { sort: avant.azur.sort, humeur: avant.azur.humeur } : { sort: null, humeur: 0 };
  if (m.etat.acte >= 2) porterActeII(p, m, avant, campagne.rang);
  // (lot I5-carmin-b, décision 145 h, D3 d'I5-carmin) La lampe est de l'acte I : etat.lieu.lampeEvitee, quand la logique
  // l'a écrite (observateur.js, à la chute de la lampe qui brûle), passe à l'état porté ; le bloc de l'acte II l'écrit
  // (octet 65) et porterActeII la garde d'un lieu à l'autre jusqu'au jour 7 de Carmin. Sans clé écrite, rien ne change
  else if (Number.isInteger(m.etat.lieu?.lampeEvitee)) p.lampeEvitee = m.etat.lieu.lampeEvitee;
  return geler(p);
}

/**
 * La fin du lieu joué par `partie` (§ 3.3) : victoire, rang + 1 et porte = l'état porté de la partie ; défaite, rang
 * inchangé et essais + 1, l'état porté inchangé. Une partie en cours est refusée (RangeError). Rend la campagne.
 */
export function finirLieu(campagne, partie) {
  const e = etatPartie(partie).etat;
  if (e === 'gagne') { campagne.porte = porterDe(campagne, partie); campagne.rang++; }
  else if (e === 'perdu') campagne.essais++;
  else throw new RangeError(`campagne : le lieu n'est pas fini (issue « ${e} »)`);
  return campagne;
}

/** [Rejouer] : la même partie d'entrée du lieu de rang (même graine, même état porté : même empreinte au tic 0). */
export function rejouer(campagne) { return partieDuLieu(campagne); }

const verifierVue = (vue, decalage) => {
  if (!(vue instanceof DataView)) throw new TypeError('campagne : le bloc s\'écrit dans une DataView');
  if (!(Number.isInteger(decalage) && decalage >= 0 && decalage + TAILLE_BLOC_CAMPAGNE <= vue.byteLength)) {
    throw new RangeError(`campagne : bloc de ${TAILLE_BLOC_CAMPAGNE} octets au décalage ${decalage}, la vue en a ${vue.byteLength}`);
  }
};

/**
 * Écrit le bloc de campagne (§ 3.8) dans `vue` (DataView) à partir de `decalage`, sans allocation ; rend le décalage de
 * la fin du bloc. Les essais au-delà de 65 535 sont écrits 65 535.
 */
export function ecrireBlocCampagne(campagne, vue, decalage = 0) {
  verifierVue(vue, decalage);
  const p = campagne.porte, b = decalage;
  vue.setUint8(b, campagne.rang);
  vue.setUint32(b + 1, campagne.graine, true);
  vue.setUint16(b + 5, campagne.essais < ESSAIS_MAX ? campagne.essais : ESSAIS_MAX, true);
  for (let k = 0; k < GENOME; k++) vue.setUint8(b + 7 + k, p ? p.genome[k] : 0);
  const x = p ? p.expressionEnAttente : null;
  vue.setInt8(b + 15, x ? x.locus : -1); vue.setInt8(b + 16, x ? x.allele : -1);
  for (let k = 0; k < MARQUES; k++) vue.setUint8(b + 17 + k, p ? p.marques[k] : 0);
  for (let k = 0; k < PROFIL; k++) vue.setUint16(b + 31 + 2 * k, p ? p.profil[k] : 0, true);
  const s = p ? p.azur.sort : null;
  vue.setUint8(b + 55, s === 'devoree' ? 1 : s === 'epargnee' ? 2 : s === 'eteinte' ? 3 : 0);
  vue.setInt8(b + 56, p ? p.azur.humeur : 0);
  vue.setUint8(b + 57, p ? p.devoresAPorter : 0);
  return b + TAILLE_BLOC_CAMPAGNE;
}

/**
 * Relit un bloc de campagne écrit par ecrireBlocCampagne : la campagne `{ rang, graine, porte, essais }` (porte null au
 * rang 0, gelé sinon), avec ses `lieux`. Un bloc faux (rang au-delà de 4, sort au-delà de 3, graine 0) est refusé
 * (RangeError).
 */
export function lireBlocCampagne(vue, decalage = 0, { lieux = null } = {}) {
  verifierVue(vue, decalage);
  return lireBlocJ2(vue, decalage, lieux, LIEUX_ACTE_I.length);
}
function lireBlocJ2(vue, decalage, lieux, rangMax) {
  const b = decalage, rang = vue.getUint8(b), graine = vue.getUint32(b + 1, true), essais = vue.getUint16(b + 5, true);
  if (rang > rangMax) throw new RangeError(`campagne : rang ${rang} dans le bloc (0 à ${rangMax})`);
  verifierGraine(graine);
  const sort = vue.getUint8(b + 55);
  if (sort >= SORTS.length) throw new RangeError(`campagne : sort ${sort} dans le bloc (0 à ${SORTS.length - 1})`);
  let porte = null;
  if (rang > 0) {
    const genome = [], marques = [], profil = [];
    for (let k = 0; k < GENOME; k++) genome.push(vue.getUint8(b + 7 + k));
    for (let k = 0; k < MARQUES; k++) marques.push(vue.getUint8(b + 17 + k));
    for (let k = 0; k < PROFIL; k++) profil.push(vue.getUint16(b + 31 + 2 * k, true));
    const locus = vue.getInt8(b + 15), allele = vue.getInt8(b + 16);
    porte = geler({
      genome, expressionEnAttente: locus < 0 ? null : { locus, allele }, marques, profil,
      azur: { sort: SORTS[sort], humeur: vue.getInt8(b + 56) }, devoresAPorter: vue.getUint8(b + 57),
    });
  }
  return avecLieux({ rang, graine, porte, essais }, lieux);
}

// ---------------------------------------------------------------- le bloc de campagne de l'acte II (partie 4 § 4)
//
// Proposition du lot L1 (contrat avec la partie 5, qui l'inscrit dans le conteneur de sauvegarde) : le bloc du J2 (58
// octets, ci-dessus ; son octet de sort d'Azur écrit 0 pour une Azur fusionnée, que le J2 ne connaît pas), puis 14 octets :
//   58 version Uint8 (1) ; 59–64 rivales 2, 3, 4 : sort Uint8 (0 aucun, 1 dévorée, 2 épargnée, 3 éteinte, 4 fusionnée, 255
//   jamais rencontrée), humeur Int8 ; 65 lampeEvitee Uint8 ; 66 fievre Uint8 ; 67 marquesDepuisPioche Uint8 ; 68–71 habSel
//   Float32. Le rang va de 0 à 10 (10 : l'acte II fini). Un bloc du J2 (une vue de 58 octets exactement) se relit : Azur
//   depuis son sort et son Humeur (rencontrée dès le rang 3), Carmin et le Lichen jamais rencontrés, les champs neufs à 0.
// Version 2 (lot E3, décision 97 d : + 7 octets ; décision 136 : fusionFaite dans le bloc), écrite depuis E3 :
//   72–75 acquis Uint32 ; 76 cases de greffe, 2 × 4 bits (case 0 bits 0–3, case 1 bits 4–7 ; 0 vide, 1 à 7) ;
//   77 greffeOfferte (bits 0–6 : greffes 1 à 7 ; bit 7 à 0) ; 78 attente de greffe, bits 0–3 son numéro (0 : aucune,
//   la carte en attente est alors celle des octets 15–16 du J2, ou aucune), bit 4 sa case, et fusionFaite, bit 7
//   (bits 5–6 à 0). **Choix** du lot E3 : fusionFaite prend le bit 7 de l'octet d'attente, pour tenir dans les 7 octets
//   de la décision 97 d. Une greffe en attente écrit −1, −1 aux octets 15–16 (forme du J2).
//   Un bloc de version 1 (72 octets ; avant E3) se relit : l'acquis se dérive du génome et de la carte en attente
//   (acquisDuPorte), les cases de greffe à 0, aucune greffe offerte, aucune fusion faite.
const VERSION_BLOC_II = 2, JAMAIS = 255, SORTS_II = [null, 'devoree', 'epargnee', 'eteinte', 'fusionnee'];
/** La taille du bloc de campagne de l'acte II en version 1 (avant le lot E3), en octets. */
export const TAILLE_BLOC_CAMPAGNE_II_V1 = TAILLE_BLOC_CAMPAGNE + 14;
/** La taille du bloc de campagne de l'acte II (version 2, lot E3), en octets. */
export const TAILLE_BLOC_CAMPAGNE_II = TAILLE_BLOC_CAMPAGNE_II_V1 + 7;
const GREFFE_BLOC_MAX = 7, FUSION_BIT = 0x80, CASE_BIT = 0x10;

/** Écrit le bloc de campagne de l'acte II dans `vue` à partir de `decalage` ; rend le décalage de la fin du bloc. */
export function ecrireBlocCampagneII(campagne, vue, decalage = 0) {
  if (!(vue instanceof DataView)) throw new TypeError('campagne : le bloc s\'écrit dans une DataView');
  if (!(Number.isInteger(decalage) && decalage >= 0 && decalage + TAILLE_BLOC_CAMPAGNE_II <= vue.byteLength)) {
    throw new RangeError(`campagne : bloc de ${TAILLE_BLOC_CAMPAGNE_II} octets au décalage ${decalage}, la vue en a ${vue.byteLength}`);
  }
  const p = campagne.porte;
  ecrireBlocCampagne(campagne, vue, decalage);
  if (p && p.azur.sort === 'fusionnee') vue.setUint8(decalage + 55, 0);
  const b = decalage + TAILLE_BLOC_CAMPAGNE, rivales = p ? rivalesAvant(p, campagne.rang) : { 2: null, 3: null, 4: null };
  vue.setUint8(b, VERSION_BLOC_II);
  SOUCHES_RIVALES.forEach((s, a) => {
    const r = rivales[s];
    vue.setUint8(b + 1 + 2 * a, r ? SORTS_II.indexOf(r.sort) : JAMAIS);
    vue.setInt8(b + 2 + 2 * a, r ? r.humeur : 0);
  });
  vue.setUint8(b + 7, p && p.lampeEvitee ? p.lampeEvitee : 0);
  vue.setUint8(b + 8, p && p.fievre ? p.fievre : 0);
  vue.setUint8(b + 9, p && p.marquesDepuisPioche ? p.marquesDepuisPioche : 0);
  vue.setFloat32(b + 10, p && p.habSel ? p.habSel : 0, true);
  // (version 2, lot E3) l'acquis, les cases de greffe, greffeOfferte, l'attente d'une greffe et fusionFaite
  const v2 = decalage + TAILLE_BLOC_CAMPAGNE_II_V1, x = p ? p.expressionEnAttente : null;
  const g = p && Array.isArray(p.greffes) ? p.greffes : [0, 0], xg = x && x.greffe > 0 ? x.greffe : 0;
  vue.setUint32(v2, p && Number.isInteger(p.acquis) ? p.acquis >>> 0 : 0, true);
  vue.setUint8(v2 + 4, (g[0] & 15) | (g[1] & 15) << 4);
  vue.setUint8(v2 + 5, p && Number.isInteger(p.greffeOfferte) ? p.greffeOfferte & 0x7f : 0);
  vue.setUint8(v2 + 6, (xg & 15) | (xg > 0 && x.case === 1 ? CASE_BIT : 0) | (p && p.fusionFaite ? FUSION_BIT : 0));
  return decalage + TAILLE_BLOC_CAMPAGNE_II;
}

/**
 * Relit un bloc de campagne de l'acte II (ou un bloc du J2 : une vue de 58 octets exactement après `decalage`) : la campagne
 * `{ rang, graine, porte, essais }`, l'état porté avec rivales, lampeEvitee, fievre, habSel et marquesDepuisPioche. Un bloc
 * faux (rang au-delà de 10, version inconnue, sort de 5 à 254) est refusé (RangeError).
 */
export function lireBlocCampagneII(vue, decalage = 0, { lieux = null } = {}) {
  if (!(vue instanceof DataView)) throw new TypeError('campagne : le bloc se lit dans une DataView');
  const reste = vue.byteLength - decalage;
  if (Number.isInteger(decalage) && decalage >= 0 && reste === TAILLE_BLOC_CAMPAGNE) {
    const c = lireBlocJ2(vue, decalage, lieux, LIEUX_ACTE_I.length);
    if (c.porte) c.porte = geler(etendreDuJ2(c.porte, c.rang));
    return c;
  }
  if (!(Number.isInteger(decalage) && decalage >= 0 && reste >= TAILLE_BLOC_CAMPAGNE_II_V1)) {
    throw new RangeError(`campagne : bloc de ${TAILLE_BLOC_CAMPAGNE_II_V1} octets au moins au décalage ${decalage}, la vue en a ${vue.byteLength}`);
  }
  const b = decalage + TAILLE_BLOC_CAMPAGNE, version = vue.getUint8(b);
  if (version !== 1 && version !== VERSION_BLOC_II) throw new RangeError(`campagne : version ${version} du bloc de l'acte II (1 ou ${VERSION_BLOC_II})`);
  if (version === VERSION_BLOC_II && reste < TAILLE_BLOC_CAMPAGNE_II) {
    throw new RangeError(`campagne : bloc de version 2 de ${TAILLE_BLOC_CAMPAGNE_II} octets au décalage ${decalage}, la vue en a ${vue.byteLength}`);
  }
  const v2 = version === VERSION_BLOC_II ? lireV2(vue, decalage + TAILLE_BLOC_CAMPAGNE_II_V1) : null;
  const rivales = {};
  SOUCHES_RIVALES.forEach((s, a) => {
    const code = vue.getUint8(b + 1 + 2 * a);
    if (code !== JAMAIS && code >= SORTS_II.length) throw new RangeError(`campagne : sort ${code} de la souche ${s} dans le bloc`);
    rivales[s] = code === JAMAIS ? null : { sort: SORTS_II[code], humeur: vue.getInt8(b + 2 + 2 * a) };
  });
  const c = lireBlocJ2(vue, decalage, lieux, LIEUX_CAMPAGNE.length);
  if (c.porte) {
    const p = { ...c.porte };
    p.rivales = rivales;
    p.azur = rivales[2] ? { ...rivales[2] } : { sort: null, humeur: 0 };
    p.lampeEvitee = vue.getUint8(b + 7); p.fievre = vue.getUint8(b + 8); p.marquesDepuisPioche = vue.getUint8(b + 9);
    p.habSel = vue.getFloat32(b + 10, true);
    // l'acquis, les cases de greffe et les greffes offertes, que porteePartie donne après un lieu de l'acte II (lot E2 du
    // J3), n'ont pas d'octet dans ce bloc (au directeur, lot-e2.md) : l'acquis se relit d'après le génome et la carte en
    // attente (acquisDuPorte), les cases et les bits gratuits à 0
    if (v2 !== null) {
      // (version 2, lot E3) une greffe en attente : les octets 15–16 du J2 l'ont lue « aucune » (−1)
      if (v2.attente !== null) {
        if (p.expressionEnAttente !== null) throw new RangeError('campagne : une greffe et une carte d\'allèle en attente dans le bloc');
        p.expressionEnAttente = Object.freeze(v2.attente);
      }
      p.acquis = v2.acquis; p.greffes = v2.greffes; p.greffeOfferte = v2.greffeOfferte; p.fusionFaite = v2.fusionFaite;
    } else {
      if (c.rang > LIEUX_ACTE_I.length) { p.acquis = acquisDuPorte(0, p.genome, null, p.expressionEnAttente); p.greffes = [0, 0]; p.greffeOfferte = 0; }
      p.fusionFaite = 0;
    }
    c.porte = geler(p);
  }
  return c;
}
// les 7 octets de la version 2 (voir l'en-tête du bloc), vérifiés : une greffe au-delà de 7, un bit réservé, refusés
function lireV2(vue, d) {
  const acquis = vue.getUint32(d, true), cases = vue.getUint8(d + 4), offerte = vue.getUint8(d + 5), at = vue.getUint8(d + 6);
  const g0 = cases & 15, g1 = cases >> 4, ga = at & 15;
  if (g0 > GREFFE_BLOC_MAX || g1 > GREFFE_BLOC_MAX) throw new RangeError(`campagne : cases de greffe ${g0}, ${g1} dans le bloc (0 à ${GREFFE_BLOC_MAX})`);
  if ((offerte & 0x80) !== 0) throw new RangeError('campagne : bit 7 de greffeOfferte dans le bloc');
  if (ga > GREFFE_BLOC_MAX || (at & 0x60) !== 0) throw new RangeError(`campagne : octet d'attente ${at} dans le bloc`);
  return {
    acquis, greffes: [g0, g1], greffeOfferte: offerte, fusionFaite: (at & FUSION_BIT) !== 0 ? 1 : 0,
    attente: ga > 0 ? { locus: -1, allele: -1, greffe: ga, case: (at & CASE_BIT) !== 0 ? 1 : 0 } : null,
  };
}
function etendreDuJ2(porte, rang) {
  const p = { ...porte };
  p.rivales = rivalesAvant(porte, rang);
  p.lampeEvitee = 0; p.fievre = 0; p.habSel = 0; p.marquesDepuisPioche = 0;
  return p;
}
