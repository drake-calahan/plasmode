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

/** Les lieux de l'acte I, dans l'ordre de textes/campagne.js. */
export const LIEUX_ACTE_I = Object.freeze(['eveil', 'detour', 'contact', 'lampe']);
/** Les lieux de l'acte II, rangs 4 à 9 (cahier du J3, partie 4 § 4 ; lot L1 : la liste ; les lieux viennent avec L2 à L7). */
export const LIEUX_ACTE_II = Object.freeze(['carmin', 'merdesel', 'fievre', 'troiscoeurs', 'dedale', 'etau']);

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

function avecLieux(c, lieux) {
  Object.defineProperty(c, 'lieux', { value: lieux, enumerable: false, writable: true, configurable: true });
  return c;
}

/**
 * Une campagne neuve, au rang 0 (Éveil), rien de porté. `lieux` : les données des lieux par nom ({ eveil, detour, contact,
 * lampe }, les JSON du § 4), lues par partieDuLieu.
 */
export function creerCampagne({ graine = 1, lieux = null } = {}) {
  verifierGraine(graine);
  return avecLieux({ rang: 0, graine, porte: null, essais: 0 }, lieux);
}

/**
 * La partie du lieu de rang : creerPartie(le lieu, { graine : graineDuLieu(graine, rang), porte }) ; null quand l'acte est fini
 * (rang 4).
 */
export function partieDuLieu(campagne) {
  const { rang } = campagne;
  if (rang >= LIEUX_ACTE_I.length) return null;
  const nom = LIEUX_ACTE_I[rang], lieux = campagne.lieux, d = lieux ? lieux[nom] : undefined;
  if (d === undefined || d === null) throw new TypeError(`campagne : les données du lieu « ${nom} » manquent (creerCampagne({ lieux }))`);
  if (d.nom !== nom) throw new TypeError(`campagne : les données du rang ${rang} sont celles de « ${d.nom} », non de « ${nom} »`);
  return creerPartie(d, { graine: graineDuLieu(campagne.graine, rang), porte: campagne.porte });
}

const geler = p => {
  Object.freeze(p.genome); Object.freeze(p.marques); Object.freeze(p.profil); Object.freeze(p.azur);
  if (p.expressionEnAttente !== null) Object.freeze(p.expressionEnAttente);
  return Object.freeze(p);
};

// l'état à porter au lieu suivant, depuis la partie gagnée (porteePartie) et l'état porté du lieu (voir l'en-tête)
function porterDe(campagne, partie) {
  const p = porteePartie(partie), m = mondeDe(partie), avant = campagne.porte;
  for (let c = 0; c < MARQUES_LIEU; c++) p.marques[c] = 0;
  let azur = false;
  for (let o = 1; o < m.organismes.length; o++) { const g = m.organismes[o]; if (g && g.etatJ2 && g.etatJ2.souche === 2) azur = true; }
  if (!azur) p.azur = avant ? { sort: avant.azur.sort, humeur: avant.azur.humeur } : { sort: null, humeur: 0 };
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
  const b = decalage, rang = vue.getUint8(b), graine = vue.getUint32(b + 1, true), essais = vue.getUint16(b + 5, true);
  if (rang > LIEUX_ACTE_I.length) throw new RangeError(`campagne : rang ${rang} dans le bloc (0 à ${LIEUX_ACTE_I.length})`);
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
