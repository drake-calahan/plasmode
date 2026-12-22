// PLASMODE v2 — l'état porté type des actes III et IV (cahier du J4, § 3.18 ; décision ouverte 21, adoptée au § 0.5 : l'état
// de la partie 3 ; J4-16 (d), J4-17 ; lot K4, « provisoire »).
//
// etatPorteType(acte) rend, gelé, l'état porté avec lequel chaque lieu des actes III et IV se lance seul (`?lieu=<nom>`,
// `tools/arene.mjs --lieu <nom>`, partieDuLieu au rang du lieu) : le tableau du § 3.18, gelé dans
// assets/arene/porte-type.json. Sa forme est celle de `campagne.porte` (src/jeu/campagne.js : porterDe, porterActeII), que
// creerPartie lit (appliquerPorte), plus trois champs des actes III et IV (heritages, tresor, jetons) et le Léviathan
// (rivales[5]) ; ces quatre-là n'ont pas d'octet dans le bloc de campagne de l'acte II (version 2) : le bloc version 3
// (§ 3.13.2) vient au lot H4, d'ici là ils sont nommés dans CHAMPS_SANS_OCTET.
//
// La copie PORTE_TYPE ci-dessous est celle du fichier : la page (src/jeu/page.js) ne lit les données d'assets/ que par une
// requête asynchrone, et etatPorteType doit rendre son état sans attendre ; tests/j4-porte-type.test.mjs tient la copie
// égale au fichier. L'état est « provisoire » : il est réécrit une fois, à la fusion qui livre L7 L'étau sur j3 (§ 3.18).
//
// Lectures du lot K4 (au directeur, lot-k4.md) : « profil uniforme (une marque par catégorie de fin) » se lit une offerte
// et une obtenue pour chacune des 6 catégories de fin (profil), et une marque de campagne pour chacune (marques[7..12]),
// 0 pour Organes, qui n'est pas une catégorie de fin ; les marques du lieu sont à 0 (porterDe) ; « Acquis : toutes les
// notions des actes I et II » se lit des notions, ouvertes par le rang du lieu (charger.js), non de l'acquis des cartes
// (acquis.js), qui se calcule du génome et des greffes portés ; les identifiants des héritages (graineRiche, provision,
// souvenirSel, greffe, jeton) sont ceux de ce lot, que le lot H4 (choisirHeritages) reprend ou corrige.
import { acquisDuPorte } from '../logique/evolution/acquis.js';
import { PLAFONDS } from '../logique/coeur.js';

/** La copie d'assets/arene/porte-type.json (voir l'en-tête). */
export const PORTE_TYPE = gelerProfond({
 "provisoire": true,
 "source": "cahier du J4, § 3.18 (état porté type, décision ouverte 21 adoptée au § 0.5 : celui de la partie 3) ; provisoire jusqu'à la fusion qui livre L7 L'étau sur j3, où il est réécrit une fois",
 "champs": "par acte (3 : lieux 11 à 14 ; 4 : lieux 15 à 17), la forme de campagne.porte (porterDe, porterActeII de src/jeu/campagne.js) : genome (8 locus, sauvage 0), expressionEnAttente, marques (7 du lieu à 0, puis 7 de campagne : une par catégorie de fin, 0 pour Organes), profil (6 offertes, 6 obtenues : 1 partout), devoresAPorter, rivales par souche (2 Azur, 3 Carmin, 4 Lichen, 5 Léviathan ; null : jamais rencontrée), lampeEvitee, fievre, marquesDepuisPioche, habSel, greffes (cases 9 et 10 du génome ; 1 Arborescence), greffeOfferte, fusionFaite ; puis les champs des actes III et IV, sans octet avant le bloc version 3 (lot H4) : heritages, tresor (apporté par Provision, [S, P, M]), jetons. azur suit rivales[2] et l'acquis se calcule (acquisDuPorte) : src/jeu/porte-type.js",
 "actes": {
  "3": {
   "genome": [
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0
   ],
   "expressionEnAttente": null,
   "marques": [
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    1,
    1,
    1,
    1,
    1,
    1,
    0
   ],
   "profil": [
    1,
    1,
    1,
    1,
    1,
    1,
    1,
    1,
    1,
    1,
    1,
    1
   ],
   "devoresAPorter": 0,
   "rivales": {
    "2": {
     "sort": "epargnee",
     "humeur": 0
    },
    "3": {
     "sort": "epargnee",
     "humeur": 0
    },
    "4": {
     "sort": "epargnee",
     "humeur": 0
    },
    "5": null
   },
   "lampeEvitee": 0,
   "fievre": 0,
   "marquesDepuisPioche": 0,
   "habSel": 0.5,
   "greffes": [
    0,
    0
   ],
   "greffeOfferte": 0,
   "fusionFaite": 0,
   "heritages": [
    "provision",
    "souvenirSel",
    "jeton"
   ],
   "tresor": [
    60,
    30,
    0
   ],
   "jetons": 4
  },
  "4": {
   "genome": [
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0
   ],
   "expressionEnAttente": null,
   "marques": [
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    1,
    1,
    1,
    1,
    1,
    1,
    0
   ],
   "profil": [
    1,
    1,
    1,
    1,
    1,
    1,
    1,
    1,
    1,
    1,
    1,
    1
   ],
   "devoresAPorter": 0,
   "rivales": {
    "2": {
     "sort": "epargnee",
     "humeur": 0
    },
    "3": {
     "sort": "epargnee",
     "humeur": 0
    },
    "4": {
     "sort": "epargnee",
     "humeur": 0
    },
    "5": {
     "sort": "epargnee",
     "humeur": 0
    }
   },
   "lampeEvitee": 0,
   "fievre": 0,
   "marquesDepuisPioche": 0,
   "habSel": 0.5,
   "greffes": [
    1,
    0
   ],
   "greffeOfferte": 0,
   "fusionFaite": 0,
   "heritages": [
    "provision",
    "souvenirSel",
    "jeton"
   ],
   "tresor": [
    100,
    40,
    22.5
   ],
   "jetons": 4
  }
 }
});

/** Les champs de l'état type qui n'ont pas d'octet dans le bloc de campagne de l'acte II (version 2) : lot H4. */
export const CHAMPS_SANS_OCTET = Object.freeze(['heritages', 'tresor', 'jetons', 'rivales.5']);
/** Les héritages (§ 3.13.1 ; identifiants du lot K4, que H4 reprend). */
export const HERITAGES = Object.freeze(['graineRiche', 'provision', 'souvenirSel', 'greffe', 'jeton']);
const SORTS = [null, 'devoree', 'epargnee', 'eteinte', 'fusionnee'];
const SOUCHES = ['2', '3', '4', '5'];
const JETONS_ACTE = 3, JETONS_MAX = 6, HUMEUR_BORNE = 5, GREFFE_MAX = 7;

function gelerProfond(o) {
  if (o !== null && typeof o === 'object') { for (const v of Object.values(o)) gelerProfond(v); Object.freeze(o); }
  return o;
}

const ETATS = {};
for (const acte of [3, 4]) {
  const d = PORTE_TYPE.actes[acte];
  const rivales = {};
  for (const s of SOUCHES) rivales[s] = d.rivales[s] === null ? null : { ...d.rivales[s] };
  ETATS[acte] = gelerProfond({
    genome: [...d.genome], expressionEnAttente: d.expressionEnAttente, marques: [...d.marques], profil: [...d.profil],
    azur: rivales[2] ? { ...rivales[2] } : { sort: null, humeur: 0 }, devoresAPorter: d.devoresAPorter, rivales,
    lampeEvitee: d.lampeEvitee, fievre: d.fievre, marquesDepuisPioche: d.marquesDepuisPioche, habSel: d.habSel,
    acquis: acquisDuPorte(0, d.genome, d.greffes, d.expressionEnAttente), greffes: [...d.greffes],
    greffeOfferte: d.greffeOfferte, fusionFaite: d.fusionFaite,
    heritages: [...d.heritages], tresor: [...d.tresor], jetons: d.jetons,
  });
}

/** L'état porté type de l'acte 3 ou 4, gelé (le même objet à chaque appel) ; un autre acte est refusé (RangeError). */
export function etatPorteType(acte) {
  if (acte !== 3 && acte !== 4) throw new RangeError(`porte-type : acte ${acte} (3 ou 4)`);
  return ETATS[acte];
}

const entier = (x, a, b) => Number.isInteger(x) && x >= a && x <= b;
const tableau = (t, n, a, b) => Array.isArray(t) && t.length === n && t.every(x => entier(x, a, b));
const rivaleBornee = r => r === null || (r && typeof r === 'object' && SORTS.includes(r.sort) && entier(r.humeur, -HUMEUR_BORNE, HUMEUR_BORNE));

/**
 * Les champs d'un état porté des actes III et IV hors de leurs bornes (liste vide : dans ses bornes) : génome (8 locus,
 * allèles 0 à 3), carte en attente, marques (14 octets), profil (12 × Uint16), Azur et rivales 2 à 5 (sort connu, Humeur
 * dans [−5 ; +5]), compteurs (octets), habSel dans [0 ; 1], acquis (Uint32), greffes (2 cases, 0 à 7), greffeOfferte (7
 * bits), fusionFaite (0 ou 1), trois héritages distincts parmi les cinq, trésor de 3 nutriments dans [0 ; plafond de
 * l'acte III] (PLAFONDS[3] de src/logique/coeur.js, l'acte IV le garde, décision ouverte 20), jetons de 3 à 6.
 */
export function verifierPorte(p, acte) {
  if (acte !== 3 && acte !== 4) throw new RangeError(`porte-type : acte ${acte} (3 ou 4)`);
  const hors = [];
  const x = p.expressionEnAttente;
  const plafond = PLAFONDS[3];
  const essais = [
    ['genome', tableau(p.genome, 8, 0, 3)],
    ['expressionEnAttente', x === null || (x && typeof x === 'object' && ((entier(x.locus, 0, 7) && entier(x.allele, 0, 3)) || (entier(x.greffe, 1, GREFFE_MAX) && entier(x.case, 0, 1))))],
    ['marques', tableau(p.marques, 14, 0, 255)],
    ['profil', tableau(p.profil, 12, 0, 0xffff)],
    ['azur', rivaleBornee(p.azur) && p.azur !== null],
    ['devoresAPorter', entier(p.devoresAPorter, 0, 255)],
    ['rivales', p.rivales && typeof p.rivales === 'object' && Object.keys(p.rivales).sort().join() === SOUCHES.join() && SOUCHES.every(s => rivaleBornee(p.rivales[s]))],
    ['lampeEvitee', entier(p.lampeEvitee, 0, 255)],
    ['fievre', entier(p.fievre, 0, 255)],
    ['marquesDepuisPioche', entier(p.marquesDepuisPioche, 0, 255)],
    ['habSel', Number.isFinite(p.habSel) && p.habSel >= 0 && p.habSel <= 1],
    ['acquis', entier(p.acquis, 0, 0xffffffff)],
    ['greffes', tableau(p.greffes, 2, 0, GREFFE_MAX)],
    ['greffeOfferte', entier(p.greffeOfferte, 0, 0x7f)],
    ['fusionFaite', p.fusionFaite === 0 || p.fusionFaite === 1],
    ['heritages', Array.isArray(p.heritages) && p.heritages.length === 3 && new Set(p.heritages).size === 3 && p.heritages.every(h => HERITAGES.includes(h))],
    ['tresor', Array.isArray(p.tresor) && p.tresor.length === 3 && p.tresor.every((v, k) => Number.isFinite(v) && v >= 0 && v <= plafond[k])],
    ['jetons', entier(p.jetons, JETONS_ACTE, JETONS_MAX)],
  ];
  for (const [champ, ok] of essais) if (!ok) hors.push(champ);
  return hors;
}
