// Les clés de lieu des actes III et IV (cahier du J4, § 4.2 ; lot L11, tâche 1a) : nutriments (1, 2 ou 3 ; 3 à partir de
// l'acte III seulement), nature et k d'un gisement (la calcite seule pour l'heure : un gisement de M, k = 2, sans odeur,
// qui n'existe qu'à trois nutriments), colonie { capacite, taux1000 } d'un gisement (lot C2 du J3 : des entiers positifs,
// un gisement de P, donc au moins deux nutriments), plafond du trésor ([s, p] à l'acte II, [s, p, m] aux actes III et IV,
// des entiers positifs ou nuls).
//
// Ce fichier reprend, pour les lieux qui en relèvent (relevesActes34), le bloc du lot C2 du J3 de verifierLieu (charger.js,
// qui le garde tel quel pour les autres) ; forme d'avant de ce bloc :
//   nutriments 1 ou 2 seulement (« lieu : nutriments N (1 ou 2) ») ; colonie à nutriments: 2 exactement ; plafond à deux
//   valeurs, à l'acte II seulement (« lieu : plafond du trésor donné à l'acte N (à l'acte II seulement) »).
// Les messages des cas déjà refusés avant ce lot gardent leur début (« lieu : nutriments », « lieu : colonie du
// gisement », « lieu : la colonie du gisement », « lieu : plafond »).

import { nouveauJeton } from '../intention.js';
import { plafondCoeur } from '../coeur.js';

const entier = v => typeof v === 'number' && Number.isInteger(v);

// les natures qu'un lieu peut donner à un gisement à ce lot (l'ordinaire est l'absence de la clé ; carcasse et glucose
// attendent leurs lots)
const NATURES_LIEU = Object.freeze(['calcite']);

/** La vue la plus large qu'un lieu donne, en cellules : le rayon par défaut (RAYON_REVELATION = 60 = 5 × 12, sol.js). */
export const VUE_MAX = 12;

/**
 * Le lieu relève-t-il de verifierLieuActes34 ? Aux actes III et IV ; avant, seulement s'il donne une clé de gisement de ce
 * lot (`nature`, `k`), pour qu'elle y soit refusée. Sinon verifierLieu (charger.js) garde le bloc du lot C2 du J3 tel quel
 * (règle 8 du § 8 et § 4.2 du cahier du J4 : un appel d'une ligne quand acte ≥ 3 ; correction après contre-épreuve,
 * contre-l11-1a.md, D2).
 */
export function relevesActes34(d) {
  if ((d.acte ?? 0) >= 3) return true;
  // (lot L11, tâche 1b : un lieu qui donne `vue` ou des zones cachées y est vérifié et chargé, à tout acte)
  if (d.vue !== undefined || (Array.isArray(d.zonesCachees) && d.zonesCachees.length > 0)) return true;
  return Array.isArray(d.gisements) && d.gisements.some(g => g !== null && typeof g === 'object' && (g.nature !== undefined || g.k !== undefined));
}

export function verifierLieuActes34(d) {
  const acte = d.acte ?? 0;
  // (lot L11, tâche 2 : les clés d'un lieu des actes III et IV, J4-44 point 1)
  verifierClesActes34(d);
  const nutriments = d.nutriments ?? 1;
  if (d.nutriments !== undefined && !(d.nutriments === 1 || d.nutriments === 2 || d.nutriments === 3))
    throw new RangeError(`lieu : nutriments ${d.nutriments} (1, 2 ou 3)`);
  if (nutriments === 3 && !(acte >= 3)) throw new RangeError(`lieu : nutriments 3 à l'acte ${d.acte} (aux actes III et IV seulement)`);
  for (const g of d.gisements) {
    if (g.nature !== undefined) {
      if (!NATURES_LIEU.includes(g.nature))
        throw new RangeError(`lieu : nature du gisement ${g.numero} ${JSON.stringify(g.nature)} (${NATURES_LIEU.join(', ')} ; l'ordinaire n'a pas de nature)`);
      // la calcite : un gisement de M (k = 2), sans odeur, à trois nutriments, sans colonie
      if (nutriments !== 3 || g.k !== 2 || g.odorat !== 0 || g.colonie !== undefined)
        throw new RangeError(`lieu : la calcite du gisement ${g.numero} (k: 2, odorat: 0, sans colonie, nutriments: 3 attendus)`);
    } else if (g.k !== undefined && g.k !== 0) {
      throw new RangeError(`lieu : k du gisement ${g.numero} ${JSON.stringify(g.k)} sans nature (un gisement ordinaire est de S)`);
    }
    if (g.colonie === undefined) continue;
    const c = g.colonie;
    if (!c || typeof c !== 'object' || !(entier(c.capacite) && c.capacite >= 1) || !(entier(c.taux1000) && c.taux1000 >= 1))
      throw new RangeError(`lieu : colonie du gisement ${g.numero} ${JSON.stringify(c)} ({ capacite, taux1000 }, des entiers positifs)`);
    if (!(nutriments >= 2)) throw new RangeError(`lieu : la colonie du gisement ${g.numero} est un gisement de P (nutriments: 2 ou 3 attendu)`);
  }
  // la vue (§ 3.8.2 et § 4.2 : 6 au Noir, absente ailleurs, 12 par défaut) : un entier de 1 à 12 cellules (12, le rayon
  // par défaut, en est la borne : `vue` ne sert qu'à voir moins loin ; lot L11, tâche 1b, borne portée au directeur)
  if (d.vue !== undefined && !(entier(d.vue) && d.vue >= 1 && d.vue <= VUE_MAX)) throw new RangeError(`lieu : vue ${JSON.stringify(d.vue)} (un entier de 1 à ${VUE_MAX} cellules)`);
  // les zones cachées (§ 3.8.2 : aucune tache dedans) : des rectangles { x0, y0, x1, y1 }, bornes comprises (forme des
  // rectangles de murs ; lecture du lot L11, tâche 1b, portée au directeur : le cahier nomme la clé sans sa forme)
  if (d.zonesCachees !== undefined) {
    if (!Array.isArray(d.zonesCachees)) throw new TypeError('lieu : zonesCachees, une liste de rectangles');
    for (const z of d.zonesCachees) if (!(z && entier(z.x0) && entier(z.y0) && entier(z.x1) && entier(z.y1) && z.x0 <= z.x1 && z.y0 <= z.y1))
      throw new RangeError(`lieu : zone cachée ${JSON.stringify(z)} ({ x0, y0, x1, y1 }, bornes comprises)`);
  }
  if (d.plafond !== undefined) {
    if (!(acte >= 2)) throw new RangeError(`lieu : plafond du trésor donné à l'acte ${d.acte} (aux actes II, III et IV seulement)`);
    const n = acte === 2 ? 2 : 3;
    if (!(Array.isArray(d.plafond) && d.plafond.length === n && d.plafond.every(v => entier(v) && v >= 0)))
      throw new RangeError(`lieu : plafond ${JSON.stringify(d.plafond)} à l'acte ${acte} (${n === 2 ? '[s, p]' : '[s, p, m]'}, des entiers positifs ou nuls)`);
  }
}

/**
 * Ce que le chargeur pose pour un lieu qui relève de ce fichier (lot L11, tâche 1b ; cahier du J4, § 3.8.2), avant les
 * gisements et la goutte : le rayon de la révélation (5 × vue, unité du chanfrein de RAYON_REVELATION ; sans `vue`, le
 * défaut que sol.js a posé reste), l'absence de toute tache quand le lieu donne `vue` (le Noir : « pas de tache » ; seul le
 * Noir donne `vue`, § 4.2 ; une lecture portée au directeur), et les zones cachées (aucune tache d'un gisement dont le
 * centre y est). Appelé par une ligne de chargerLieu (règle 8).
 */
export function chargerLieuActes34(monde, d) {
  if (d.vue !== undefined) { monde.rayonRevelation = 5 * d.vue; monde.sansTaches = 1; }
  if (Array.isArray(d.zonesCachees) && d.zonesCachees.length > 0) monde.zonesCachees = d.zonesCachees.map(z => ({ x0: z.x0, y0: z.y0, x1: z.x1, y1: z.y1 }));
}

/**
 * Le gisement centré en (x, y) est-il sans tache (cahier du J4, § 3.8.2 : « aucune tache au Noir ni dans zonesCachees ») ?
 * Oui au Noir (`monde.sansTaches`, posé par chargerLieuActes34 quand le lieu donne `vue` ; lecture A1) et quand (x, y) est
 * dans une des zones cachées du lieu (`monde.zonesCachees`, rectangles { x0, y0, x1, y1 }, bornes comprises ; lecture A2).
 * Lu par une ligne de tache() (sol.js, règle 8 ; correction D1 de la contre-épreuve de L11-1b : ce jugement était dans
 * sol.js, fonction dansZoneCachee).
 */
export function tacheCachee(monde, x, y) {
  if (monde.sansTaches === 1) return true;
  const Z = monde.zonesCachees;
  if (Z === undefined) return false;
  for (let a = 0; a < Z.length; a++) { const z = Z[a]; if (x >= z.x0 && x <= z.x1 && y >= z.y0 && y <= z.y1) return true; }
  return false;
}

// ------------------------------------------------------------------------------------------------ lot L11, tâche 2
//
// Les notions jouables neuves des actes III et IV (cahier du J4, § 4.5 et § 4.9) : l'Œil, neuve au Noir (§ 4.9.1). Le
// mécanisme de l'Œil (vocation 7, cône, ρ_ev) est la tâche de L11-1b laissée (lot-l11-1b.md, point 4) : la notion est
// connue (NOMS_NOTIONS, charger.js) et ouverte par le lieu ; aucune commande ne la sert encore.
export const NOTIONS_J4 = Object.freeze(['oeil']);

// Les clés d'un lieu des actes III et IV (J4-44, point 1 : un champ inconnu lève une erreur nommée) : celles que
// verifierLieu et chargerLieu (charger.js) lisent, plus `vue`, `zonesCachees` et `plafond` de ce fichier ; et les clés d'un
// gisement. Les clés que le cahier donne aux lieux suivants sont nommées avec le lot qui les joue (CLES_EN_ATTENTE) : un
// lieu qui les porte est refusé, comme CHAMPS_EN_ATTENTE de charger.js.
const CLES_LIEU = Object.freeze(['nom', 'rang', 'refLieu', 'acte', 'nutriments', 'plafond', 'largeur', 'hauteur', 'vue', 'murs',
  'depart', 'goutte', 'departSimule', 'gisements', 'rivales', 'notions', 'aides', 'actes', 'lentilles', 'fin', 'objectif',
  'objectifVariante', 'observateur', 'vigilanceDepart', 'curiositeDepart', 'zonesCachees', 'longueurCible10', 'ambitions',
  'marquesOffertes', 'pioche', 'succession', 'sel', 'lumiere', 'gue', 'phage', 'raids', 'etendue']);
const CLES_GISEMENT = Object.freeze(['numero', 'x', 'y', 'rayon', 'parCellule', 'richesse10', 'odorat', 'nature', 'k', 'colonie', 'sansTache']);
const CLES_EN_ATTENTE = Object.freeze({
  reprise: 'L11 (reprise après défaite, § 4.10.4 ; hors de la tâche 2)', victoires: 'L13 (Le grand bac)', vapeur: 'L14 (Le couvercle)',
  conduits: 'L15 (Le siphon)', chasses: 'L15 (Le siphon)', exutoires: 'L16 (La réserve)', glucose: 'L16 (La réserve)',
  depart2: 'L17 (Les murs)', phaseDepart: 'L17 (Les murs)',
});

/**
 * Les clés d'un lieu des actes III et IV (acte ≥ 3) : une clé inconnue, d'un lieu ou d'un gisement, lève une RangeError
 * qui la nomme ; une clé d'un lot suivant, une RangeError qui nomme son lot. Appelée par verifierLieuActes34.
 */
export function verifierClesActes34(d) {
  if (!((d.acte ?? 0) >= 3)) return;
  for (const c of Object.keys(d)) {
    if (Object.hasOwn(CLES_EN_ATTENTE, c)) throw new RangeError(`lieu : ${c} n'est pas joué avant le lot ${CLES_EN_ATTENTE[c]} : le lieu ne se vérifie pas sans sa règle`);
    if (!CLES_LIEU.includes(c)) throw new RangeError(`lieu : clé inconnue « ${c} » (un lieu des actes III et IV : ${CLES_LIEU.join(', ')})`);
  }
  for (const g of d.gisements) for (const c of Object.keys(g)) if (!CLES_GISEMENT.includes(c)) throw new RangeError(`lieu : clé inconnue « ${c} » du gisement ${g.numero} (${CLES_GISEMENT.join(', ')})`);
}

/**
 * L'objectif 20 `revele` (§ 4.3) d'un lieu, `nom` 'objectif' ou 'objectifVariante' : aux actes III et IV seulement ;
 * gisements, des numéros distincts de gisements du lieu, au moins un ; n, un entier de 1 au nombre de gisements listés ;
 * calcites, des numéros distincts de gisements de nature calcite (liste vide admise) ; dCalibre, un entier ≥ 0. Les
 * autres types neufs viennent avec leurs lots (L12 à L17). Appelée par verifierObjectif (charger.js) par un renvoi.
 */
export function verifierObjectifActes34(o, nom, d) {
  const p = `lieu : ${nom} ${o.type} : `;
  if (!((d.acte ?? 0) >= 3)) throw new RangeError(`lieu : ${nom} ${o.type} à l'acte ${d.acte} (types 20 à 29 : actes III et IV)`);
  const nG = d.gisements.length, numeros = v => Array.isArray(v) && v.every(g => entier(g) && g >= 0 && g < nG) && new Set(v).size === v.length;
  if (o.type !== 'revele') throw new RangeError(`${p}type sans règle avant son lot`);
  if (!(numeros(o.gisements) && o.gisements.length >= 1)) throw new RangeError(`${p}gisements ${JSON.stringify(o.gisements)} (des numéros distincts de gisements du lieu, au moins un)`);
  if (!(entier(o.n) && o.n >= 1 && o.n <= o.gisements.length)) throw new RangeError(`${p}n ${o.n} (1 à ${o.gisements.length}, le nombre de gisements listés)`);
  if (!(numeros(o.calcites) && o.calcites.every(g => d.gisements[g].nature === 'calcite'))) throw new RangeError(`${p}calcites ${JSON.stringify(o.calcites)} (des numéros distincts de gisements de nature calcite)`);
  if (!(entier(o.dCalibre) && o.dCalibre >= 0)) throw new RangeError(`${p}dCalibre ${o.dCalibre} (un entier ≥ 0)`);
  for (const c of Object.keys(o)) if (!['type', 'gisements', 'n', 'calcites', 'dCalibre'].includes(c)) throw new RangeError(`${p}clé inconnue « ${c} »`);
}

// Les rangs du premier lieu de l'acte III (Le noir) et de l'acte IV (Le siphon) : Provision ne vaut qu'au premier lieu de
// l'acte (§ 3.13.1). (La campagne les nomme aussi, src/jeu/campagne-actes34.js ; la logique ne lit pas src/jeu.)
const PREMIERS_RANGS = Object.freeze([10, 14]);
/** Le plus grand nombre de jetons qu'un héritage Jeton peut donner (§ 3.13.1 : « +1 jeton pour l'acte (plafond 6) »). */
export const JETONS_PLAFOND = 6;

/**
 * Les effets de l'état porté des actes III et IV sur le joueur (§ 3.13.1, § 3.18 ; état porté type, J4-17), posés avant
 * le tic 0 (appliquerPorte, src/jeu/partie.js, par un renvoi d'une ligne ; donc avant le départ pré-simulé) :
 *   - Jeton : un jeton de plus (au plus JETONS_PLAFOND), à chaque lieu de l'acte ;
 *   - Provision : `porte.tresor` [S, P, M] versé au trésor du cœur de départ et compté dans « apporté » (monde.apporte et
 *     la ligne du joueur, etatJ2.apporte), au premier lieu de l'acte seulement (rang 10 ou 14) ; un trésor au-delà du
 *     plafond du cœur (plafondCoeur, coeur.js : celui du lieu) lève une RangeError (la voie de l'excédent, Lobe gras puis Pertes, est du lot H4) ;
 *   - Souvenir du sel : habSel posé sur chaque cellule du joueur (monde.hab) ; sans lui, rien (habSel ← 0).
 * Les héritages Graine riche et Greffe sont du lot H4 (choisirHeritages), absents de l'état type : refusés ici.
 */
export function appliquerPorteActes34(monde, porte) {
  const org = monde.organismes[1];
  if (!org || !Array.isArray(porte.heritages)) return;
  const H = porte.heritages;
  for (const h of H) if (!['provision', 'souvenirSel', 'jeton'].includes(h)) throw new RangeError(`porté : héritage « ${h} » sans effet avant le lot H4 (provision, souvenirSel, jeton)`);
  if (H.includes('jeton')) { const J = org.etat.jetons; if (J.length < JETONS_PLAFOND) J.push(nouveauJeton()); }
  const L = monde.etatJ2 ? monde.etatJ2.lieu : null;
  if (H.includes('provision') && Array.isArray(porte.tresor) && L !== null && PREMIERS_RANGS.includes(L.rang)) {
    const c = org.etat.coeurs[0], K = monde.K;
    for (let k = 0; k < K; k++) {
      const q = porte.tresor[k] ?? 0, plafond = plafondCoeur(monde, org, k, 0);
      if (!(Number.isFinite(q) && q >= 0)) throw new RangeError(`porté : trésor ${JSON.stringify(porte.tresor)} (des nombres ≥ 0)`);
      if (c.tresor[k] + q > plafond) throw new RangeError(`porté : trésor apporté ${q} du nutriment ${k} au-delà du plafond ${plafond} du lieu (l'excédent, Lobe gras puis Pertes, attend le lot H4)`);
    }
    for (let k = 0; k < K; k++) { const q = porte.tresor[k] ?? 0; c.tresor[k] += q; monde.apporte[k] += q; org.etatJ2.apporte[k] += q; }
  }
  if (H.includes('souvenirSel') && Number.isFinite(porte.habSel) && porte.habSel > 0) {
    const hab = monde.hab, liste = org.liste, v = Math.min(1, porte.habSel);
    for (let a = 0; a < org.n; a++) hab[liste[a]] = v;
  }
}
