// PLASMODE v2 — chargement d'un lieu (cahier du jalon 1, § 4 et § 7.5, tâche 1). Un lieu est une donnée entière en JSON
// (src/logique/lieux/eveil.json) : la maille, les murs, le départ et la goutte, les gisements, les notions, l'acte, la fin
// datée et l'objectif. Aucun module de src/logique/ ne lit de fichier : la page le lit par fetch, les outils par lecture de
// fichier, le harnais des moteurs le reçoit en objet ; chargerLieu reçoit l'objet et rend le monde, rastérisé par un code
// entier.
//
// Jalon 2 (cahier du jalon 2, § 4 ; § 7.7, tâche 1 du lot L) : les champs neufs des lieux de l'acte I — la roche
// (murs.rectangles), les anneaux et leurs brèches (murs.anneaux), les aides (des commandes ouvertes hors du plafond des
// notions : monde.notions = notions ∪ aides), les rivales (organismes 2 et suivants, posés comme le joueur), l'observateur
// (configurerObservateur), gisements[].sansTache (copié dans monde.etatJ2.sansTache, décision 26 b), et monde.etatJ2.lieu : rang, actes
// (['devorer', 'epargner'] par défaut, décision 61), brèche de l'objectif rivale (null ailleurs), pioche, marquesOffertes et
// longueurCible10 (décision 47). Un lieu sans ces champs (Éveil du J1) se charge comme au J1 : l'état du J2 reste à sa
// valeur de chargement, et l'empreinte celle du J1.
//
// Numéros des gisements (§ 4.2) : le numéro dans le lieu (F0 = 0) est celui du JSON, de la trame et des événements ;
// poserGisement numérote à partir de 1 dans l'ordre de pose, et les gisements sont posés dans l'ordre de `numero` (0, 1,
// 2…, sinon le lieu est refusé) : numéro du monde = numéro du lieu + 1.

import { creerMonde } from '../monde.js';
import { marquerRivale } from '../rivales/carmin.js';
import { DONNEES_RIVALES } from '../rivales/donnees.js';
import { installerPhage } from '../rivales/phage.js';
import { installerRegles } from '../regles.js';
import { creerCorps, naitre, JETONS_MAX } from '../corps.js';
import { poserGisement, poserLumiereLieu } from '../sol.js';
import { poserColonie } from '../retenue.js';
import { masquerTenir } from '../tenir.js';
import { POUSSEE } from '../poussee.js';
import { placerCoeur } from '../coeur.js';
import { trier } from '../alea.js';
import { appliquerReglage, REGLAGES } from '../parametres.js';
import { configurerObservateur, verifierInterventions, tauxPerteAntibiotique } from '../observateur.js';
import { poserSelLieu } from '../sel.js';
import { JETONS_ACTE_I, JETONS_ACTE_II, nouveauJeton, installerService } from '../intention.js';
import { NOTIONS_J1, NOTIONS_J2, NOTIONS_J3, ORDRES } from '../commandes.js';
import { ORGANISMES_MAX } from '../monde.js';
import { installerLieu } from './regle.js';
import { chaufferObjectifs } from './chauffe-objectifs.js';
import { verifierDepartSimule, jouerDepartSimule } from '../depart.js';
import { exprimerGenome } from '../evolution/alleles.js';

/** La plus grande boîte d'un lieu, en cellules (§ 4.1 : au palier × 1, la boîte remplit le disque de l'écran). */
export const BOITE_MAX = 132;

/**
 * Stabilité du pas explicite (révision 3, contrôlée au chargement) : dt·(1/tauRestitution + aspiration) ≤ 1 et
 * pompe·dt ≤ 1, |w| et fm pris à 1. Rend les deux valeurs [a, b] ; lève une erreur nommée (« stabilité ») si l'une dépasse 1.
 * @param {object} P paramètres d'un organisme (parametres.js)
 * @param {number} dt pas de temps (s)
 */
export function controlerStabilite(P, dt) {
  const a = dt * (1 / P.tauRestitution + P.aspiration), b = P.pompe * dt;
  if (!(a <= 1) || !(b <= 1)) {
    const e = new RangeError(`lieu : stabilité refusée, dt·(1/tauRestitution + aspiration) = ${a}, pompe·dt = ${b} (au plus 1 chacun)`);
    e.name = 'ErreurStabilite';
    throw e;
  }
  return [a, b];
}

const entier = v => typeof v === 'number' && Number.isInteger(v);

/** La réserve des ambitions (cahier du J3, partie 3 § 2.7 : ids 1 à 8) ; Affamer (3) et Bon voisin (4) demandent une rivale. */
export const AMBITIONS_RESERVE = Object.freeze([1, 2, 3, 4, 5, 6, 7, 8]);
const AMBITIONS_RIVALE = Object.freeze({ 3: 'Affamer', 4: 'Bon voisin' });
/** Les lentilles qu'un lieu peut ouvrir (`lentilles`, lues par l'écran ; acte I : flux, solidite, soliditeReduite ; acte II, § 2.5 : besoins, traces, tracesComplete). */
export const LENTILLES = Object.freeze(['flux', 'solidite', 'soliditeReduite', 'besoins', 'traces', 'tracesComplete']);
/** Le plus grand numéro de fait d'une marque offerte (cahier du J3, § 3.2 : faits 18 à 23, FAITS = 24 à la partie 3). */
export const FAIT_MAX = 23;
/**
 * Les types d'objectif (trame-format.js, OBJECTIFS ; 6, le duel, n'a pas de lieu) et leurs champs entiers requis ; les
 * types 7 à 12 (cahier du J3, partie 4 § 2.4) ne sont permis qu'à l'acte II.
 */
const TYPES_ACTE_I = Object.freeze(['flocons', 'relie', 'rivale', 'tenir', 'ouvrage']);
const CHAMPS_OBJECTIF = Object.freeze({
  stock: ['k', 'quantite', 'colonies', 'a'], rive: ['cellules', 'duree'], sain: ['iota1000', 'k', 'quantite', 'a'],
  poles: ['n', 'rayon', 'dCalibre', 'duree'], sortie: [], revenu: ['rondeRef', 'ronde', 'part1000', 'plancher10'],
});
/**
 * Les identifiants de notions et d'aides que le jeu connaît ou que le cahier du J3 ouvre à l'acte II (§ 2.5) : une
 * métrique (objectif, objectifVariante) ne nomme aucun d'eux (J3-60, point 4 ; J2-50).
 */
export const NOMS_NOTIONS = Object.freeze([...new Set([...NOTIONS_J1, ...NOTIONS_J2, ...NOTIONS_J3, 'deplacerCoeur', 'phaseRelais',
  'retenue', 'citerne', 'troc', 'pacte', 'tribut', 'sphincter', 'relais', 'soin', 'fusionner', 'bouche', 'jardin', 'enclos', 'exprimer', 'ambition', 'vouer'])]);

// un rectangle { x0, y0, x1, y1 } dans la maille W × H, bornes comprises
const dansMaille = (r, W, H) => r && entier(r.x0) && entier(r.y0) && entier(r.x1) && entier(r.y1) && r.x0 <= r.x1 && r.y0 <= r.y1 && r.x0 >= 0 && r.y0 >= 0 && r.x1 < W && r.y1 < H;
const pointMaille = (p, W, H) => p && entier(p.x) && entier(p.y) && p.x >= 0 && p.y >= 0 && p.x < W && p.y < H;

// les noms (clés et valeurs textuelles) d'une métrique, récursivement
function nomsDe(v, sortie) {
  if (typeof v === 'string') sortie.push(v);
  else if (Array.isArray(v)) for (const e of v) nomsDe(e, sortie);
  else if (v && typeof v === 'object') for (const [c, e] of Object.entries(v)) { sortie.push(c); nomsDe(e, sortie); }
  return sortie;
}

// vérifie un objectif (`nom` : 'objectif' ou 'objectifVariante') du lieu d
function verifierObjectif(o, nom, d) {
  const pre = nom === 'objectif' ? 'lieu : ' : `lieu : ${nom} : `;
  if (!o || typeof o !== 'object') throw new TypeError(`${pre}un objet attendu`);
  const t = o.type;
  if (!TYPES_ACTE_I.includes(t) && !Object.hasOwn(CHAMPS_OBJECTIF, t)) throw new RangeError(`${pre}type d'objectif « ${t} » inconnu`);
  // aucune métrique ne nomme une notion ni une aide (J3-60, point 4)
  const interdits = new Set([...NOMS_NOTIONS, ...(d.notions ?? []), ...(d.aides ?? [])]);
  // (sprint S1, lot S1-1b : le nom du type, vérifié juste au-dessus, n'est pas une métrique ; La lampe a le type « tenir », le
  // nom d'une notion depuis la décision 151 a ; forme d'avant : nomsDe(o, []))
  for (const n of nomsDe({ ...o, type: '' }, [])) if (interdits.has(n)) throw new RangeError(`lieu : ${nom} nomme « ${n} », une notion ou une aide (une métrique ne nomme aucune notion, J3-60)`);
  if (TYPES_ACTE_I.includes(t)) return;
  const p = `lieu : ${nom} ${t} : `, W = d.largeur, H = d.hauteur;
  if (d.acte !== 2) throw new RangeError(`lieu : ${nom} ${t} à l'acte ${d.acte} (types 7 à 12 : acte II)`);
  for (const c of CHAMPS_OBJECTIF[t]) {
    if (o[c] === undefined) throw new RangeError(`${p}${c} manquant`);
    if (!(entier(o[c]) && o[c] >= 0)) throw new RangeError(`${p}${c} ${JSON.stringify(o[c])} (un entier positif ou nul)`);
  }
  const K = d.nutriments ?? 1;
  if (o.k !== undefined && !(o.k < K)) throw new RangeError(`${p}k ${o.k} (un nutriment du lieu, 0 à ${K - 1})`);
  for (const c of ['a', 'duree', 'cellules', 'n', 'rayon', 'rondeRef']) if (o[c] !== undefined && o[c] < 1) throw new RangeError(`${p}${c} ${o[c]} (au moins 1)`);
  // (décision 267 b, lot T3-6) `ouvre` : la dernière part du lieu, où le stock et les colonies se jugent ensemble à chaque évaluation (une par seconde) ; absent, à `a` seulement
  if (t === 'stock' && o.ouvre !== undefined && !(entier(o.ouvre) && o.ouvre >= 1 && o.ouvre < o.a && o.ouvre % 10 === 0)) throw new RangeError(`${p}ouvre ${JSON.stringify(o.ouvre)} (un tic multiple de 10, avant a)`);
  if (t === 'sain' && o.iota1000 > 1000) throw new RangeError(`${p}iota1000 ${o.iota1000} (1 à 1 000)`);
  if (t === 'rive' && !dansMaille(o.zone, W, H)) throw new RangeError(`${p}zone ${JSON.stringify(o.zone)} hors de la maille ({ x0, y0, x1, y1 }, bornes comprises)`);
  if (t === 'poles' && o.exclus !== undefined && !(Array.isArray(o.exclus) && o.exclus.every(g => entier(g) && g >= 0 && g < d.gisements.length)))
    throw new RangeError(`${p}exclus ${JSON.stringify(o.exclus)} (des numéros de gisement du lieu)`);
  if (t === 'sortie') {
    const z = o.zone;
    if (!(z && entier(z.cx) && entier(z.cy) && entier(z.rayon) && z.rayon >= 1 && pointMaille({ x: z.cx, y: z.cy }, W, H))) throw new RangeError(`${p}zone ${JSON.stringify(z)} ({ cx, cy, rayon ≥ 1 }, centre dans la maille)`);
    if (o.avant !== undefined && !(entier(o.avant) && o.avant >= 1)) throw new RangeError(`${p}avant ${o.avant}`);
  }
  if (t === 'revenu' && !(o.ronde > o.rondeRef)) throw new RangeError(`${p}ronde ${o.ronde} (après rondeRef ${o.rondeRef})`);
}

/** Les jetons d'une rivale à l'acte `acte` (cahier du J3, § 2.1 : ceux du joueur, 2 à l'acte I, 3 dès l'acte II). */
const jetonsActe = acte => (acte >= 2 ? JETONS_ACTE_II : JETONS_ACTE_I);
/**
 * Les jetons d'une rivale sont-ils admis à l'acte `acte` ? Aux actes 0 et I, ceux de l'acte ; à l'acte II, au moins ceux
 * de l'acte et au plus JETONS_MAX (décision 145 b du J3 : Carmin en a 4 ; avant, exactement ceux de l'acte).
 */
const jetonsRivaleAdmis = (n, acte) => Number.isInteger(n) && (acte >= 2 ? n >= JETONS_ACTE_II && n <= JETONS_MAX : n === jetonsActe(acte));
const bornesJetons = acte => (acte >= 2 ? `${JETONS_ACTE_II} à ${JETONS_MAX} à l'acte ${acte}` : `${jetonsActe(acte)} à l'acte ${acte}`);

/**
 * Vérifie la forme du lieu (entiers, maille paire, boîte, numéros ; à l'acte II, les champs du § 2.1 de la partie 4 du
 * cahier du J3) ; lève une erreur claire, en français, sinon ; rend true.
 */
export function verifierLieu(d) {
  if (!d || typeof d !== 'object') throw new TypeError('lieu : pas un objet');
  const tousEntiers = v => typeof v === 'number' ? Number.isInteger(v) : Array.isArray(v) ? v.every(tousEntiers) : v && typeof v === 'object' ? Object.values(v).every(tousEntiers) : true;
  // décision 63 (c) du cahier du J3 : toucher, le numéro d'un autre gisement du lieu (vu avant le contrôle des entiers, pour
  // que l'erreur le nomme)
  const o = d.objectif;
  if (o && typeof o === 'object' && o.toucher !== undefined
    && !(entier(o.toucher) && o.toucher !== o.gisement && Array.isArray(d.gisements) && d.gisements.some(g => g && g.numero === o.toucher)))
    throw new RangeError(`lieu : toucher ${JSON.stringify(o.toucher)} (le numéro d'un gisement du lieu, autre que celui de l'objectif)`);
  verifierService(d);
  if (!tousEntiers(d)) throw new RangeError('lieu : un nombre du lieu n\'est pas entier (les lieux sont des données entières)');
  if (typeof d.nom !== 'string' || d.nom === '') throw new TypeError('lieu : nom manquant');
  if (!(entier(d.largeur) && entier(d.hauteur) && d.largeur >= 4 && d.hauteur >= 4 && d.largeur % 2 === 0 && d.hauteur % 2 === 0))
    throw new RangeError(`lieu : la maille ${d.largeur} × ${d.hauteur} doit avoir une largeur et une hauteur paires`);
  const b = d.murs && d.murs.boiteRonde;
  if (!b || !entier(b.cx) || !entier(b.cy) || !entier(b.rayon) || b.rayon < 1) throw new RangeError('lieu : murs.boiteRonde { cx, cy, rayon } attendu');
  if (2 * b.rayon > BOITE_MAX) throw new RangeError(`lieu : boîte de ${2 * b.rayon} cellules, plus de ${BOITE_MAX}`);
  if (!Array.isArray(d.gisements)) throw new TypeError('lieu : gisements attendus');
  d.gisements.forEach((g, a) => { if (!g || g.numero !== a) throw new RangeError(`lieu : le gisement de rang ${a} porte le numéro ${g && g.numero} (les numéros suivent 0, 1, 2…)`); });
  if (!(entier(d.acte) && d.acte >= 1)) throw new RangeError(`lieu : acte ${d.acte}`);
  if (!(entier(d.goutte) && d.goutte >= 1)) throw new RangeError(`lieu : goutte ${d.goutte}`);
  if (!Array.isArray(d.notions) || !d.notions.every(n => typeof n === 'string')) throw new TypeError('lieu : notions, une liste de noms');
  for (const champ of ['aides', 'actes']) if (d[champ] !== undefined && !(Array.isArray(d[champ]) && d[champ].every(n => typeof n === 'string'))) throw new TypeError(`lieu : ${champ}, une liste de noms`);
  const rect = r => r && entier(r.x0) && entier(r.y0) && entier(r.x1) && entier(r.y1) && r.x0 <= r.x1 && r.y0 <= r.y1;
  for (const r of d.murs.rectangles ?? []) if (!rect(r)) throw new RangeError(`lieu : rectangle de murs ${JSON.stringify(r)} ({ x0, y0, x1, y1 }, bornes comprises)`);
  for (const a of d.murs.anneaux ?? []) {
    if (!a || !entier(a.cx) || !entier(a.cy) || !entier(a.rayonInterieur) || !entier(a.rayonExterieur) || a.rayonInterieur < 0 || a.rayonExterieur <= a.rayonInterieur)
      throw new RangeError(`lieu : anneau ${JSON.stringify(a)} ({ cx, cy, rayonInterieur, rayonExterieur > rayonInterieur, breches })`);
    for (const r of a.breches ?? []) if (!rect(r)) throw new RangeError(`lieu : brèche ${JSON.stringify(r)}`);
  }
  if (d.objectif && d.objectif.breche !== undefined && d.objectif.breche !== null && !rect(d.objectif.breche)) throw new RangeError(`lieu : brèche de l'objectif ${JSON.stringify(d.objectif.breche)}`);
  if (d.rang !== undefined && !(entier(d.rang) && d.rang >= 0)) throw new RangeError(`lieu : rang ${d.rang}`);
  if (d.marquesOffertes !== undefined && !(Array.isArray(d.marquesOffertes) && d.marquesOffertes.every(f => entier(f) && f >= 1 && f <= FAIT_MAX))) throw new RangeError(`lieu : marquesOffertes, des numéros de faits (1 à ${FAIT_MAX})`);
  if (d.longueurCible10 !== undefined && !(entier(d.longueurCible10) && d.longueurCible10 > 0)) throw new RangeError(`lieu : longueurCible10 ${d.longueurCible10}`);
  if (d.pioche !== undefined && typeof d.pioche !== 'boolean') throw new TypeError('lieu : pioche, un booléen');
  if (d.rivales !== undefined && !Array.isArray(d.rivales)) throw new TypeError('lieu : rivales, une liste');
  for (const g of d.gisements) if (g.sansTache !== undefined && typeof g.sansTache !== 'boolean') throw new TypeError(`lieu : sansTache du gisement ${g.numero}, un booléen`);
  // décision 63 du cahier du J3 : succession (e), un booléen
  if (d.succession !== undefined && typeof d.succession !== 'boolean') throw new TypeError('lieu : succession, un booléen');
  // lot C2 du J3 (partie 1 § 5.1) : nutriments (1 ou 2 ; 1 par défaut) ; colonie { capacite, taux1000 } d'un gisement, des
  // entiers positifs, à deux nutriments seulement (la colonie est un gisement de P) ; plafond [s, p] du trésor, des entiers
  // positifs ou nuls, à l'acte II seulement (§ 2.6)
  if (d.nutriments !== undefined && !(d.nutriments === 1 || d.nutriments === 2)) throw new RangeError(`lieu : nutriments ${d.nutriments} (1 ou 2)`);
  for (const g of d.gisements) {
    if (g.colonie === undefined) continue;
    const c = g.colonie;
    if (!c || typeof c !== 'object' || !(entier(c.capacite) && c.capacite >= 1) || !(entier(c.taux1000) && c.taux1000 >= 1))
      throw new RangeError(`lieu : colonie du gisement ${g.numero} ${JSON.stringify(c)} ({ capacite, taux1000 }, des entiers positifs)`);
    if (d.nutriments !== 2) throw new RangeError(`lieu : la colonie du gisement ${g.numero} est un gisement de P (nutriments: 2 attendu)`);
  }
  if (d.plafond !== undefined) {
    if (!(Array.isArray(d.plafond) && d.plafond.length === 2 && d.plafond.every(v => entier(v) && v >= 0)))
      throw new RangeError(`lieu : plafond ${JSON.stringify(d.plafond)} ([s, p], deux entiers positifs ou nuls)`);
    if (d.acte !== 2) throw new RangeError(`lieu : plafond du trésor donné à l'acte ${d.acte} (à l'acte II seulement)`);
  }
  if (d.retenueDepart !== undefined && !([0, 1, 2].includes(d.retenueDepart) && d.gisements.some(g => g.colonie !== undefined))) throw new RangeError(`lieu : retenueDepart ${JSON.stringify(d.retenueDepart)} (0, 1 ou 2, dans un lieu à colonies)`);
  // les objectifs (types connus ; types 7 à 12 à l'acte II, avec leurs champs ; aucune notion nommée)
  if (d.objectif !== undefined && d.objectif !== null) verifierObjectif(d.objectif, 'objectif', d);
  if (d.objectifVariante !== undefined) verifierObjectif(d.objectifVariante, 'objectifVariante', d);
  verifierActeII(d);
  verifierOrdres(d);
  return true;
}

// (sprint S1, § 2.6 ; tâche S1-2a1) `ordres`, facultative : les ordres d'un Appel que le lieu ouvre (commandes.js, ORDRES), une fois
// chacun, d'accord avec ses notions et ses aides pour « tenir », « route » et « relier », qui en sont aussi (l'écran, l'arène et la table des notions
// les lisent là) ; absente, les notions disent seules quels ordres sont ouverts
function verifierOrdres(d) {
  const o = d.ordres;
  if (o === undefined) return;
  if (!(Array.isArray(o) && o.length > 0 && o.every((n, a) => ORDRES.includes(n) && o.indexOf(n) === a))) throw new RangeError(`lieu : ordres ${JSON.stringify(o)} (une liste, sans doublon, de ${ORDRES.join(', ')})`);
  const ouvertes = [...d.notions, ...(d.aides ?? [])];
  for (const n of ['tenir', 'route', 'relier']) if (o.includes(n) !== ouvertes.includes(n)) throw new RangeError(`lieu : ordres et notions ne disent pas la même chose de « ${n} » (${o.includes(n) ? 'un ordre sans sa notion' : 'une notion sans son ordre'})`);
}

// Les données du sprint S1 (docs/v2/s1/SPEC.md § 0.4, § 2.1, § 2.4 et § 2.5 ; lot S1-1a) : `service`, « max » (la règle du
// J1, comme sans donnée) ou « relatif » ; `usure`, des tics (un multiple de 10 : le progrès se compte une fois par
// seconde), sous « relatif » seulement ; `jetonsJoueur`, 2 à 6 (JETONS_MAX), les jetons de départ du joueur au lieu de ceux
// de l'acte. Chacune est facultative ; vues avant le contrôle des entiers, pour que l'erreur les nomme.
const SERVICES = Object.freeze(['max', 'relatif']);
// (lot S1-1b, § 2.9 et § 2.10) `siege`, à l'objectif rivale : « breche » (la décision 86 a, comme sans donnée) ou
// « sansBreche » ; `riposte10`, dans un lieu à objectif rivale : le facteur de la riposte, en dixièmes (10 : × 1, 20 : × 2),
// car les nombres d'un lieu sont entiers et le Choix A5 prévoit × 1,5.
const SIEGES = Object.freeze(['breche', 'sansBreche']), RIPOSTE_MIN = 10, RIPOSTE_MAX = 100;
// (décision 162) `conduite`, 0 ou 1, dans un lieu qui a une rivale : à 1, elle réserve l'Appel de ce qu'elle a annoncé, ne se
// répète pas, compte ses vivres et va au flocon suivant avant d'être vide (rivales/rivale.js, CONDUITE), son siège se compte à
// son cœur (traiter.js, assiegee) et l'écran dit ce qu'il mange (champ 51) ; absente : 0, les règles et l'écran d'avant.
// (lot S1-1c, § 2.15) `tresorMinJoueur`, 1 à 40 S (POUSSEE.quantite) : le trésor S qu'il faut au joueur pour pousser (poussee.js,
// tresorMinPoussee ; absente : 1, la règle d'avant) ; les rivales gardent 1 S.
// (décision 154 a, lot S1-1f) `pousseChoisie`, 0 ou 1 : à 1, le corps du joueur ne pousse seul que là où sa Curiosité le
// laisse aller (pointes.js, porteeSeule ; absente : 0, l'exploration libre d'avant) ; les rivales gardent la leur.
// (décision 154 e, lot S1-1f) `usureMorsure`, des tics, un multiple de 60 (elle se lit à la fin d'un pouls), sous « relatif »
// seulement : la Morsure du joueur sans effet depuis ce temps tombe (intention.js, entretenirMorsures) ; absente : jamais.
// (décision 155 c, lot S1-1) `coeurFixe`, 0 ou 1 : à 1, le cœur affamé du joueur ne marche plus seul (coeur.js, migrerCoeurs) ;
// absente : 0, la marche d'avant ; les rivales gardent la leur.
// (décision 230 c, lot T3-1) `coeurCourt`, 0 ou 1 : à 1, le cœur ordonné du joueur court et paie tant que son Trésor a de quoi payer un pas, et va gratuit et lent en dessous (coeur.js, coeurCourt) ;
// absente : 0, l'affamé va gratuit et lent même Trésor plein.
function verifierService(d) {
  if (d.service !== undefined && !SERVICES.includes(d.service)) throw new RangeError(`lieu : service ${JSON.stringify(d.service)} (« max » ou « relatif »)`);
  if (d.usure !== undefined) {
    if (d.service !== 'relatif') throw new RangeError('lieu : usure sans service « relatif » (les épingles ne s\'usent que sous lui)');
    if (!(entier(d.usure) && d.usure > 0 && d.usure % 10 === 0)) throw new RangeError(`lieu : usure ${JSON.stringify(d.usure)} (des tics, un multiple de 10 positif)`);
  }
  if (d.usureMorsure !== undefined) {
    if (d.service !== 'relatif') throw new RangeError('lieu : usureMorsure sans service « relatif »');
    if (!(entier(d.usureMorsure) && d.usureMorsure > 0 && d.usureMorsure % 60 === 0)) throw new RangeError(`lieu : usureMorsure ${JSON.stringify(d.usureMorsure)} (des tics, un multiple de 60 positif)`);
  }
  const ob = d.objectif ?? null, rivale = ob !== null && ob.type === 'rivale';
  if (ob !== null && ob.siege !== undefined && !(rivale && SIEGES.includes(ob.siege))) throw new RangeError(`lieu : siege ${JSON.stringify(ob.siege)} (« breche » ou « sansBreche », à un objectif rivale)`);
  if (d.riposte10 !== undefined && !(rivale && entier(d.riposte10) && d.riposte10 >= RIPOSTE_MIN && d.riposte10 <= RIPOSTE_MAX)) throw new RangeError(`lieu : riposte10 ${JSON.stringify(d.riposte10)} (des dixièmes, ${RIPOSTE_MIN} à ${RIPOSTE_MAX}, dans un lieu à objectif rivale)`);
  if (d.conduite !== undefined && !((d.conduite === 0 || d.conduite === 1) && Array.isArray(d.rivales) && d.rivales.length > 0)) throw new RangeError(`lieu : conduite ${JSON.stringify(d.conduite)} (0 ou 1, dans un lieu qui a une rivale)`);
  for (const c of ['coupeAnnoncee', 'appelDeCoupe']) if (d[c] !== undefined && !((d[c] === 0 || d[c] === 1) && Array.isArray(d.rivales) && d.rivales.length > 0)) throw new RangeError(`lieu : ${c} ${JSON.stringify(d[c])} (0 ou 1, dans un lieu qui a une rivale)`);
  if (d.prixCoupe !== undefined && !(entier(d.prixCoupe) && d.prixCoupe >= 0 && Array.isArray(d.rivales) && d.rivales.length > 0)) throw new RangeError(`lieu : prixCoupe ${JSON.stringify(d.prixCoupe)} (un entier positif ou nul, dans un lieu qui a une rivale)`);
  if (d.tresorMinJoueur !== undefined && !(entier(d.tresorMinJoueur) && d.tresorMinJoueur >= POUSSEE.tresorMin && d.tresorMinJoueur <= POUSSEE.quantite)) throw new RangeError(`lieu : tresorMinJoueur ${JSON.stringify(d.tresorMinJoueur)} (des S, un entier de ${POUSSEE.tresorMin} à ${POUSSEE.quantite})`);
  if (d.pousseChoisie !== undefined && d.pousseChoisie !== 0 && d.pousseChoisie !== 1) throw new RangeError(`lieu : pousseChoisie ${JSON.stringify(d.pousseChoisie)} (0 ou 1)`);
  if (d.coeurFixe !== undefined && d.coeurFixe !== 0 && d.coeurFixe !== 1) throw new RangeError(`lieu : coeurFixe ${JSON.stringify(d.coeurFixe)} (0 ou 1)`);
  if (d.coeurCourt !== undefined && d.coeurCourt !== 0 && d.coeurCourt !== 1) throw new RangeError(`lieu : coeurCourt ${JSON.stringify(d.coeurCourt)} (0 ou 1)`);
  if (d.appelDroit !== undefined) {
    if (d.appelDroit !== 0 && d.appelDroit !== 1) throw new RangeError(`lieu : appelDroit ${JSON.stringify(d.appelDroit)} (0 ou 1)`);
    if (d.service !== 'relatif') throw new RangeError('lieu : appelDroit sans service « relatif »');
  }
  if (d.jetonsJoueur !== undefined && !(entier(d.jetonsJoueur) && d.jetonsJoueur >= JETONS_ACTE_I && d.jetonsJoueur <= JETONS_MAX)) throw new RangeError(`lieu : jetonsJoueur ${JSON.stringify(d.jetonsJoueur)} (${JETONS_ACTE_I} à ${JETONS_MAX})`);
}

// Les champs neufs de l'acte II (cahier du J3, partie 4 § 2.1 et § 2.5 ; J3-60) : lentilles, ambitions, rivales (jetons
// de l'acte, cran de Retenue de départ), sel, lumière, gué, Phage, étendue, raids, départ pré-simulé.
function verifierActeII(d) {
  const W = d.largeur, H = d.hauteur;
  if (d.observateur && typeof d.observateur === 'object') verifierInterventions(d.observateur);
  if (d.lentilles !== undefined) {
    if (!(Array.isArray(d.lentilles) && d.lentilles.every(n => typeof n === 'string'))) throw new TypeError('lieu : lentilles, une liste de noms');
    for (const n of d.lentilles) if (!LENTILLES.includes(n)) throw new RangeError(`lieu : lentille « ${n} » inconnue (${LENTILLES.join(', ')})`);
  }
  const rivales = Array.isArray(d.rivales) ? d.rivales : [];
  if (d.ambitions !== undefined) {
    if (!Array.isArray(d.ambitions)) throw new TypeError('lieu : ambitions, une liste d\'ids');
    for (const a of d.ambitions) if (!AMBITIONS_RESERVE.includes(a)) throw new RangeError(`lieu : ambition ${a} hors de la réserve (1 à ${AMBITIONS_RESERVE.length})`);
    if (d.ambitions.length < 3) throw new RangeError(`lieu : ${d.ambitions.length} ambitions (au moins 3)`);
    if (rivales.length === 0) for (const a of d.ambitions) if (Object.hasOwn(AMBITIONS_RIVALE, a)) throw new RangeError(`lieu : ambition ${a} (${AMBITIONS_RIVALE[a]}) sans rivale`);
  }
  for (const r of rivales) {
    if (!r || typeof r !== 'object') continue;   // (poserRivale le refuse)
    const voulus = jetonsActe(d.acte);
    if (r.jetons === undefined) throw new RangeError(`lieu : jetons de rivale absents (${voulus} à l'acte ${d.acte})`);
    if (!jetonsRivaleAdmis(r.jetons, d.acte)) throw new RangeError(`lieu : ${r.jetons} jetons de rivale (${bornesJetons(d.acte)})`);
    if (r.retenue !== undefined) {
      if (!(r.retenue === 0 || r.retenue === 1 || r.retenue === 2)) throw new RangeError(`lieu : retenue de rivale ${r.retenue} (0, 1 ou 2)`);
      if (d.acte !== 2) throw new RangeError(`lieu : retenue de rivale à l'acte ${d.acte} (à l'acte II seulement)`);
    }
  }
  if (d.sel !== undefined) {
    const s = d.sel;
    if (!s || !Array.isArray(s.zones)) throw new TypeError('lieu : sel { zones: [{ x0, y0, x1, y1 }], valeur10 } attendu');
    for (const z of s.zones) if (!dansMaille(z, W, H)) throw new RangeError(`lieu : zone de sel ${JSON.stringify(z)} hors de la maille ({ x0, y0, x1, y1 }, bornes comprises)`);
    if (!(entier(s.valeur10) && s.valeur10 >= 1)) throw new RangeError(`lieu : sel.valeur10 ${s.valeur10} (un entier ≥ 1)`);
  }
  if (d.lumiere !== undefined) {
    if (!Array.isArray(d.lumiere)) throw new TypeError('lieu : lumiere, une liste de zones { x0, y0, x1, y1, valeur10 }');
    for (const z of d.lumiere) {
      if (!dansMaille(z, W, H)) throw new RangeError(`lieu : zone de lumière ${JSON.stringify(z)} hors de la maille ({ x0, y0, x1, y1 }, bornes comprises)`);
      if (!(entier(z.valeur10) && z.valeur10 >= 0)) throw new RangeError(`lieu : lumière valeur10 ${z.valeur10}`);
      // (décision 104 g, lot R34b : lum = valeur10/10 dans [0 ; 1], partie 2 § 2.3 ; avant, seul chargerLieu le refusait,
      // par poserLumiereLieu)
      if (z.valeur10 > 10) throw new RangeError(`lieu : lumière : valeur10 ${z.valeur10} (un entier de 0 à 10)`);
    }
  }
  if (d.gue !== undefined && !pointMaille(d.gue, W, H)) throw new RangeError(`lieu : gue ${JSON.stringify(d.gue)} hors de la maille`);
  if (d.phage !== undefined) {
    const s = d.phage && d.phage.source;
    if (!(Array.isArray(s) && s.length === 3 && s.every(p => pointMaille(p, W, H)))) throw new RangeError(`lieu : phage.source ${JSON.stringify(s)} (trois points de la maille)`);
  }
  if (d.etendue !== undefined) {
    const e = d.etendue;
    if (!(e && Array.isArray(e.souches) && e.souches.length > 0 && e.souches.every(x => x === 2 || x === 3 || x === 4))) throw new RangeError(`lieu : etendue.souches ${JSON.stringify(e && e.souches)} (2, 3 ou 4)`);
    if (!(entier(e.facteur10) && e.facteur10 >= 10)) throw new RangeError(`lieu : etendue.facteur10 ${e.facteur10} (au moins 10)`);
  }
  if (d.raids !== undefined && !(d.raids && entier(d.raids.desRonde) && d.raids.desRonde >= 1)) throw new RangeError(`lieu : raids.desRonde ${d.raids && d.raids.desRonde} (au moins 1)`);
  // le départ pré-simulé (J3-11, lot C3 ; depart.js) : tics ≤ 1 200, journal au format de journal(partie), aucune
  // commande au-delà du départ
  if (d.departSimule !== undefined) verifierDepartSimule(d.departSimule);
}

/**
 * Les champs du § 2.1 dont la règle n'est pas encore jouée : leurs lots les liront. Un lieu qui les porte est refusé au
 * chargement plutôt que joué sans eux (lot L1 du J3 ; aucun lieu livré ne les porte avant son lot).
 */
const CHAMPS_EN_ATTENTE = Object.freeze({
  // (departSimule en est sorti au lot C3, J3-11 : chargerLieu le joue, depart.js ; lumiere et gue au lot R3, J3-21 :
  // chargerLieu pose la lumière du sol et le gué que garde le Lichen ; forme d'avant : « lumiere: 'la partie 2 (Lichen,
  // rang 13)', gue: 'la partie 2 (Lichen, rang 13)', » ; phage au lot R4, J3-22 : chargerLieu installe le Phage ; forme
  // d'avant : « phage: 'la partie 2 (Phage, rang 13)', »)
  // (raids en est sorti au lot R9, J3-34 : chargerLieu pose lieu.raids, que lit le raid de Carmin, rivales/carmin.js ; forme
  // d'avant : « etendue: 'la partie 2 (étendue, rang 18)', raids: 'la partie 2 (raid, rang 18)', »)
  etendue: 'la partie 2 (étendue, rang 18)',
});

/** Les souches des rivales et leur nom d'organisme (décision 49 : 2 Azur, 3 Carmin, 4 Lichen). */
const NOMS_SOUCHES = Object.freeze({ 2: 'azur', 3: 'carmin', 4: 'lichen' });

/**
 * Les notions neuves de l'acte I dont la nécessité est reportée à l'acte II (décision 66 du cahier du J3) : elles restent
 * jouables neuves dans leur lieu, avec leur règle, mais sans phrase de nécessité ni critère de l'acte I ; J3-71 les mesure
 * dans le lieu nommé ici. Avant la décision 66, la Poussée et le cran du Détour avaient leur phrase et les critères J2-33 et
 * J2-41.
 */
export const NECESSITES_REPORTEES = Object.freeze({
  detour: Object.freeze({
    cran: Object.freeze({ decision: '66 du J3', lieu: 'troiscoeurs', lot: 'L6', critere: 'J3-71' }),
    poussee: Object.freeze({ decision: '66 du J3', lieu: 'carmin', lot: 'L3', critere: 'J3-71' }),
  }),
});

/**
 * Vérifie la table des notions de l'acte I (src/logique/lieux/notions.json, § 4.1 ; J2-50) : `{ lieux: [{ nom, neuves,
 * aides, necessite: { notion: phrase }, criteres: { notion: [critères] }, regles: { notion: chemin dans le JSON du lieu, ou nom d'une règle du code (décision 68 b du J3 : revelerParExploratrices) } }] }`.
 * Au plus 3 notions jouables neuves par lieu ; chacune a sa phrase de nécessité, au moins un critère qui la mesure et une
 * règle du lieu ; une notion n'est neuve qu'une fois (ouverte, elle le reste) ; une aide n'est pas une notion neuve.
 * Décision 66 du J3 : une notion de NECESSITES_REPORTEES est neuve dans son lieu, garde sa règle, et n'a ni phrase ni
 * critère dans la table. Lève une RangeError nommée sinon.
 */
export function verifierNotions(table) {
  if (!table || !Array.isArray(table.lieux)) throw new TypeError('notions : { lieux: [...] } attendu');
  const ouvertes = new Set();
  for (const l of table.lieux) {
    const nom = l && l.nom;
    if (!Array.isArray(l.neuves) || !Array.isArray(l.aides)) throw new TypeError(`notions, ${nom} : neuves et aides, deux listes`);
    if (l.neuves.length > 3) throw new RangeError(`notions, ${nom} : ${l.neuves.length} notions jouables neuves (au plus 3)`);
    const reportees = Object.hasOwn(NECESSITES_REPORTEES, nom) ? NECESSITES_REPORTEES[nom] : {};
    for (const n of Object.keys(reportees)) if (!l.neuves.includes(n)) throw new RangeError(`notions, ${nom} : « ${n} », à nécessité reportée (décision ${reportees[n].decision}), n'est pas neuve ici`);
    for (const n of l.neuves) {
      if (ouvertes.has(n)) throw new RangeError(`notions, ${nom} : « ${n} » déjà ouverte dans un lieu précédent`);
      if (Object.hasOwn(reportees, n)) {
        const R = reportees[n];
        if (l.necessite && l.necessite[n] !== undefined) throw new RangeError(`notions, ${nom} : « ${n} » a une phrase de nécessité, or sa nécessité est reportée à ${R.lieu} (${R.lot}, ${R.critere}, décision ${R.decision})`);
        if (l.criteres && l.criteres[n] !== undefined) throw new RangeError(`notions, ${nom} : « ${n} » a un critère de l'acte I, or sa nécessité est reportée à ${R.lieu} (${R.lot}, ${R.critere}, décision ${R.decision})`);
        if (typeof (l.regles && l.regles[n]) !== 'string') throw new RangeError(`notions, ${nom} : « ${n} » sans règle du lieu`);
        ouvertes.add(n);
        continue;
      }
      const p = l.necessite && l.necessite[n];
      if (typeof p !== 'string' || p.length === 0) throw new RangeError(`notions, ${nom} : « ${n} » sans phrase de nécessité`);
      const c = l.criteres && l.criteres[n];
      if (!Array.isArray(c) || c.length === 0) throw new RangeError(`notions, ${nom} : « ${n} » sans critère qui mesure sa nécessité`);
      if (typeof (l.regles && l.regles[n]) !== 'string') throw new RangeError(`notions, ${nom} : « ${n} » sans règle du lieu`);
      ouvertes.add(n);
    }
    for (const a of l.aides) if (l.neuves.includes(a)) throw new RangeError(`notions, ${nom} : l'aide « ${a} » est hors du plafond des notions`);
    for (const n of Object.keys(l.necessite ?? {})) if (!l.neuves.includes(n)) throw new RangeError(`notions, ${nom} : phrase de nécessité pour « ${n} », qui n'est pas neuve ici`);
  }
  return true;
}

// la goutte de `n` cellules de `org` sur le départ (x0, y0) : les cellules libres (ni mur, ni organisme) les plus proches,
// rangées par (dx² + dy², indice) : m 0,6 ; φ 0,5 ; réserve 0,5·capR·m ; ne0 = −(i mod 4) ; puis son cœur sur le départ
function poserGoutte(monde, org, x0, y0, n) {
  const W = monde.L, mur = monde.mur, proprio = monde.proprio, depart = y0 * W + x0;
  const libres = [];
  for (let i = 0; i < monde.N; i++) if (!mur[i] && proprio[i] === 0) libres.push(i);
  if (libres.length < n) throw new RangeError('lieu : la boîte est plus petite que la goutte');
  const goutte = trier(libres, i => { const dx = i % W - x0, dy = ((i / W) | 0) - y0; return dx * dx + dy * dy; }).slice(0, n);
  const P = org.P;
  for (const i of goutte) {
    naitre(monde, org, i, 0.6);
    monde.ne[i] = 0 - (i % 4);
    for (let k = 0; k < monde.K; k++) { monde.phi[k][i] = 0.5; monde.provision[k][i] = 0.5 * P.capaciteReserve[k] * 0.6; }
  }
  placerCoeur(monde, org, depart);
}

// les cellules libres (ni mur ni bordure) du disque de rayon r autour de (x, y) : celles que poserGisement remplit
function cellulesDuDisque(monde, x, y, r) {
  let n = 0;
  for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
    const X = x + dx, Y = y + dy;
    if (X < 1 || Y < 1 || X >= monde.L - 1 || Y >= monde.H - 1 || dx * dx + dy * dy > r * r) continue;
    if (!monde.mur[Y * monde.L + X]) n++;
  }
  if (n === 0) throw new RangeError(`lieu : la colonie en (${x}, ${y}) n'a aucune cellule libre`);
  return n;
}

// pose la curiosité de départ sur un organisme
function poserCuriosite(org, curiosite) { appliquerReglage(org.P, 'curiosite', curiosite, org.etat.entretien1); org.etat.curiosite = curiosite; }

// vérifie et pose la rivale `r` du lieu `d` (organisme r.numero)
function poserRivale(monde, d, r, curiosite, ouvertes) {
  const W = monde.L, H = monde.H;
  if (!r || typeof r !== 'object') throw new TypeError('lieu : une rivale est un objet');
  if (!NOMS_SOUCHES[r.souche]) throw new RangeError(`lieu : souche de rivale ${r.souche} (2, 3 ou 4)`);
  if (r.numero !== monde.organismes.length || r.numero >= ORGANISMES_MAX + 1) throw new RangeError(`lieu : rivale de numéro ${r.numero} (les rivales suivent le joueur : ${monde.organismes.length})`);
  if (r.genome !== 'sauvage') throw new RangeError(`lieu : génome de rivale « ${r.genome} » (« sauvage » seul aux actes I et II tant que la partie 3 ne donne pas le génome des rivales, O-9)`);
  if (!jetonsRivaleAdmis(r.jetons, d.acte)) throw new RangeError(`lieu : ${r.jetons} jetons de rivale (${bornesJetons(d.acte)})`);
  if (!(entier(r.goutte) && r.goutte >= 1)) throw new RangeError(`lieu : goutte de rivale ${r.goutte}`);
  if (!(entier(r.humeur) && r.humeur >= -127 && r.humeur <= 127)) throw new RangeError(`lieu : Humeur de rivale ${r.humeur}`);
  if (!Array.isArray(r.notions)) throw new TypeError('lieu : notions de rivale, une liste');
  for (const n of r.notions) if (!ouvertes.includes(n)) throw new RangeError(`lieu : notion de rivale « ${n} » fermée dans le lieu`);
  const x0 = r.depart && r.depart.x, y0 = r.depart && r.depart.y;
  if (!(entier(x0) && entier(y0) && x0 > 0 && y0 > 0 && x0 < W - 1 && y0 < H - 1) || monde.mur[y0 * W + x0] || monde.proprio[y0 * W + x0] !== 0) throw new RangeError(`lieu : départ de rivale (${x0}, ${y0}) hors de la boîte ou pris`);
  const g = d.gisements[r.gisementSous];
  if (!g || g.x !== x0 || g.y !== y0) throw new RangeError(`lieu : gisement ${r.gisementSous} sous la goutte de la rivale : son centre n'est pas son départ`);
  const org = creerCorps(monde, { nom: NOMS_SOUCHES[r.souche] });
  // (marquerRivale : souche, drapeau de rivale et ce que la souche règle dans ses paramètres, le pouls de Carmin ; J3-20)
  marquerRivale(org, r.souche);
  // (décision 256 a) sa Curiosité de départ, si elle n'est pas celle du joueur
  if (r.curiositeDepart !== undefined && !REGLAGES.curiosite.includes(r.curiositeDepart)) throw new RangeError(`lieu : curiositeDepart de rivale ${r.curiositeDepart}`);
  poserCuriosite(org, r.curiositeDepart ?? curiosite);
  org.humeur[0] = r.humeur;
  poserGoutte(monde, org, x0, y0, r.goutte);
  poserJetons(org, r.jetons);
  // le cran de Retenue de départ de la rivale sur toute colonie (cahier du J3, § 2.1 : rivales[].retenue ; Piller sinon)
  // (lot R6, décision 116 b : ce cran vaut pour toute la partie, la Retenue dynamique d'Azur ne joue pas)
  if (r.retenue !== undefined) { org.retenue.fill(r.retenue); org.etatJ2.retenueLieu = true; }
  // (décision 130 d du J3, lot R9 ; décision 16 : sans cran du lieu, la règle de la partie 2 § 2.5 s'applique, et le Lichen
  // récolte : cran 1, Récolter, sur toute colonie, pour toute la partie ; avant, il partait en Piller comme toute rivale)
  else if (r.souche === DONNEES_RIVALES.lichen.souche) org.retenue.fill(1);
  return org;
}

// porte les jetons de `org` à n (les jetons de départ sont ceux de l'acte I ; § 2.1 : 3 dès l'acte II)
function poserJetons(org, n) { const J = org.etat.jetons; while (J.length < n) J.push(nouveauJeton()); }

/**
 * Charge le lieu `donnees` (l'objet JSON du § 4.2) et rend le monde, prêt pour son premier tic : murs rastérisés, gisements
 * posés dans l'ordre de leur numéro, goutte de `donnees.goutte` cellules sur le départ (les cellules libres les plus proches
 * du départ, rangées par (dx² + dy², indice) : m 0,6 ; φ 0,5 ; réserve 0,5·capR·m ; ne0 = −(i mod 4)), cœur sur le départ,
 * trésor 0 ; notions, acte (plafonds du trésor, jetons), curiosité de départ ; la règle du lieu (regle.js). La révélation
 * part des cellules de départ (gisementRevele au tic 0). La stabilité est contrôlée au cran le plus fort que le lieu
 * permet (Fort si la notion cran est ouverte, Calme sinon) : un lieu qui échoue est refusé.
 * Le départ pré-simulé (J3-11, lot C3) : un lieu qui donne `departSimule` se charge en le jouant (depart.js), après le
 * génome (`genome`, posé sur le joueur et exprimé) et les héritages de la partie (`heritages`, une fonction (monde) qui
 * pose l'état porté) ; le monde rendu est au tic departSimule.tics. Sans départ, le génome et les héritages sont posés de
 * même, au tic 0. `jouerDepart: false` ne joue pas le départ (restauration d'une sauvegarde : l'instantané le porte déjà).
 * @param {object} donnees le lieu
 * @param {{ graine?: number, bruitLongueur?: number, genome?: ArrayLike<number> | null, heritages?: ((monde: object) => void) | null, jouerDepart?: boolean }} [options]
 */
export function chargerLieu(donnees, { graine = 1, bruitLongueur = 0.15, genome = null, heritages = null, jouerDepart = true } = {}) {
  verifierLieu(donnees);
  for (const [c, lot] of Object.entries(CHAMPS_EN_ATTENTE)) if (donnees[c] !== undefined) throw new RangeError(`lieu : ${c} n'est pas joué avant ${lot} : le lieu ne se charge pas sans sa règle`);
  // (la chauffe de l'étape des objectifs, une fois par processus, avant le premier lieu chargé : chauffe-objectifs.js ;
  // elle charge ses propres petits lieux par cette fonction, sur ses mondes, sans rien toucher ici)
  chaufferObjectifs();
  const d = donnees, W = d.largeur, H = d.hauteur;
  // les aides sont des commandes ouvertes hors du plafond des notions (§ 4.1) : le monde les ouvre avec les notions
  const ouvertes = [...d.notions];
  for (const a of d.aides ?? []) if (!ouvertes.includes(a)) ouvertes.push(a);
  const monde = creerMonde({ largeur: W, hauteur: H, graine, nutriments: d.nutriments ?? 1, bruitLongueur, notions: ouvertes, ordres: d.ordres ?? null, succession: d.succession === true });
  // (l'antibiotique du laborantin de l'acte II, J3-61 : le point d'appel tauxPerte, posé seulement dans un lieu qui l'a)
  const abLieu = d.observateur && d.observateur.type === 'laborantin' && d.observateur.antibiotique !== undefined;
  // (la Citerne n'y passe plus : sa perte suit la notion ouverte, tissu.js, perteComposee ; décision 98 j du J3)
  const tp = abLieu ? tauxPerteAntibiotique : null;
  // (sprint S1, § 2.7, et décision 164 f du J3 : le masque de descente de Tenir et d'un Relier tenu, posé seulement dans un lieu qui ouvre l'un ou
  // l'autre ; ailleurs, rien n'est préparé)
  const appels = {};
  if (tp !== null) appels.tauxPerte = tp;
  if (ouvertes.includes('tenir') || ouvertes.includes('relier')) appels.masqueDescente = masquerTenir;
  installerRegles(monde, tp !== null || appels.masqueDescente !== undefined ? { appels } : {});
  monde.etat.acte = d.acte;
  // les zones de sel du lieu (J3-61 ; partie 4 § 2.3 : bit 0 du champ sel, sel.js)
  if (d.sel !== undefined) poserSelLieu(monde, d.sel.zones);
  // la lumière du sol (J3-21, lot R3 ; partie 4 § 2.1 : lum = valeur10/10, dans [0 ; 1] par la partie 2 § 2.3 ; sol.js)
  if (d.lumiere !== undefined) poserLumiereLieu(monde, d.lumiere);
  // murs : hors du disque de la boîte (le bord de la maille est déjà en murs), la roche (rectangles, bornes comprises), les
  // anneaux (rayonInterieur² < d² ≤ rayonExterieur²) hors de leurs brèches ; avant les gisements (leur odeur suit les murs)
  const { cx, cy, rayon } = d.murs.boiteRonde, R2 = rayon * rayon, mur = monde.mur;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if ((x - cx) * (x - cx) + (y - cy) * (y - cy) > R2) mur[y * W + x] = 1;
  const dans = (r, x, y) => x >= r.x0 && x <= r.x1 && y >= r.y0 && y <= r.y1;
  for (const r of d.murs.rectangles ?? []) for (let y = Math.max(0, r.y0); y <= Math.min(H - 1, r.y1); y++) for (let x = Math.max(0, r.x0); x <= Math.min(W - 1, r.x1); x++) mur[y * W + x] = 1;
  for (const a of d.murs.anneaux ?? []) {
    const ri2 = a.rayonInterieur * a.rayonInterieur, re2 = a.rayonExterieur * a.rayonExterieur, B = a.breches ?? [];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const d2 = (x - a.cx) * (x - a.cx) + (y - a.cy) * (y - a.cy);
      if (d2 > ri2 && d2 <= re2 && !B.some(r => dans(r, x, y))) mur[y * W + x] = 1;
    }
  }
  // (une colonie, lot C2 : un gisement de P qui repousse ; sans parCellule, N0 = capacite à parts égales sur ses cellules
  // libres, Choix du lot C2 ; retenue.js, poserColonie)
  for (const g of d.gisements) {
    if (g.colonie === undefined) { poserGisement(monde, { k: 0, x: g.x, y: g.y, rayon: g.rayon, quantite: g.parCellule, richesse: g.richesse10 / 10, odorat: g.odorat }); continue; }
    const quantite = g.parCellule ?? g.colonie.capacite / cellulesDuDisque(monde, g.x, g.y, g.rayon);
    const numero = poserGisement(monde, { k: 1, x: g.x, y: g.y, rayon: g.rayon, quantite, richesse: g.richesse10 / 10, odorat: g.odorat });
    poserColonie(monde, numero, { capacite: g.colonie.capacite, taux: g.colonie.taux1000 / 1000 });
  }
  // le Phage (J3-22, lot R4 ; partie 2 § 2.4, rivales/phage.js) : ses trois sources, après les gisements (la colonie
  // infectée est celui de la première source)
  if (d.phage !== undefined) installerPhage(monde, d.phage);
  // sansTache (§ 3.7 ; décision 26 b) : indexé par le numéro du monde (numéro du lieu + 1)
  for (const g of d.gisements) if (g.sansTache === true) monde.etatJ2.sansTache[g.numero + 1] = 1;
  // le plafond du trésor est une règle d'acte (coeur.js, PLAFONDS) : le champ plafondActeI des lieux de l'acte I est retiré
  // (décision 6 du jalon 3, voie a de la décision 58) ; un lieu qui le porte encore est refusé, pour qu'il ne se joue pas en silence à un autre plafond
  if (d.plafondActeI !== undefined) throw new RangeError('lieu : plafondActeI est retiré (décisions 6 et 58 du jalon 3 : le plafond de l\'acte I est PLAFONDS[1])');
  const org = creerCorps(monde, { nom: 'joueur', joueur: true });
  // la curiosité de départ, et le contrôle de stabilité au cran le plus fort que le lieu permet
  const curiosite = d.curiositeDepart ?? 1;
  if (!REGLAGES.curiosite.includes(curiosite)) throw new RangeError(`lieu : curiositeDepart ${curiosite}`);
  poserCuriosite(org, curiosite);
  const essai = { ...org.P };
  if (d.notions.includes('cran')) appliquerReglage(essai, 'cran', REGLAGES.cran[REGLAGES.cran.length - 1], org.etat.entretien1);
  controlerStabilite(essai, monde.dt);
  // la goutte du joueur
  const { x: x0, y: y0 } = d.depart, depart = y0 * W + x0;
  if (!(entier(x0) && entier(y0) && x0 > 0 && y0 > 0 && x0 < W - 1 && y0 < H - 1) || mur[depart]) throw new RangeError(`lieu : départ (${x0}, ${y0}) hors de la boîte`);
  poserGoutte(monde, org, x0, y0, d.goutte);
  // les jetons du joueur : 2 à l'acte I, 3 dès que acte ≥ 2 (cahier du J3, partie 4 § 2.1, Choix : une règle d'acte)
  // (sprint S1, § 2.5 : jetonsJoueur, la donnée du lieu, les remplace)
  poserJetons(org, d.jetonsJoueur ?? jetonsActe(d.acte));
  // (décision 267 c, lot T3-6) `retenueDepart` : son cran de départ sur toute colonie ; absente, celui du champ, [Piller]
  if (d.retenueDepart !== undefined) org.retenue.fill(d.retenueDepart);
  // les rivales (organismes 2 et suivants), dans l'ordre du lieu, chacune révélée depuis sa goutte comme le joueur
  for (const r of d.rivales ?? []) poserRivale(monde, d, r, curiosite, ouvertes);
  monde.etat.cadre = [cx - rayon - 1, cy - rayon - 1, cx + rayon + 2, cy + rayon + 2];
  // l'état déclaré du lieu (§ 3.7 ; décisions 47 et 61)
  const L = monde.etatJ2.lieu, b = d.objectif && d.objectif.breche;
  if (d.rang !== undefined) L.rang = d.rang;
  if (Array.isArray(d.actes)) { L.actes.length = 0; for (const a of d.actes) L.actes.push(a); }
  L.breche = b ? { x0: b.x0, y0: b.y0, x1: b.x1, y1: b.y1 } : null;
  if (d.pioche !== undefined) L.pioche = d.pioche;
  // (lot R9, partie 2 § 2.8 : la cadence du raid de Carmin, { desRonde } ; rivales/carmin.js, candidatRaid)
  if (d.raids !== undefined) L.raids = { desRonde: d.raids.desRonde };
  if (Array.isArray(d.marquesOffertes)) { L.marquesOffertes.length = 0; for (const f of d.marquesOffertes) L.marquesOffertes.push(f); }
  if (d.longueurCible10 !== undefined) L.longueurCible10 = d.longueurCible10;
  // le plafond du trésor du lieu à l'acte II (J3-09 ; coeur.js, plafondCoeur)
  if (d.plafond !== undefined) L.plafond = [d.plafond[0], d.plafond[1]];
  // le gué que garde le Lichen (J3-21, lot R3 ; partie 2 § 2.3 : rivales/rivale.js, gardeDuGue)
  if (d.gue !== undefined) L.gue = { x: d.gue.x, y: d.gue.y };
  // le service des épingles (sprint S1, § 2.1 et § 2.4 ; intention.js) : posé seulement si le lieu le donne
  if (d.service !== undefined) installerService(monde, { service: d.service, usure: d.usure });
  // l'usure d'une Morsure (décision 154 e ; intention.js) : posée seulement si le lieu la donne
  if (d.usureMorsure !== undefined) L.usureMorsure = d.usureMorsure;
  // la riposte de la souche visée (sprint S1, § 2.10 ; rivales/rivale.js, riposter) : posée seulement si le lieu la donne
  if (d.riposte10 !== undefined) L.riposte10 = d.riposte10;
  // la conduite des rivales (décision 162 ; rivales/rivale.js) : posée seulement si le lieu la donne
  if (d.conduite !== undefined) L.conduite = d.conduite;
  // ses coupes annoncées se parent (décisions 215 d et 256 a ; rivales/rivale.js, parable) ; elle garde toujours un Appel libre pour elles (263 a et 264 d ; à 0, sa conduite d'avant, comme sans la donnée) ;
  // ce qu'une coupe lui coûte dans son calcul (263 ; estimateurs.js) : posés seulement si le lieu les donne
  if (d.coupeAnnoncee !== undefined) L.coupeAnnoncee = d.coupeAnnoncee;
  if (d.appelDeCoupe === 1) L.appelDeCoupe = 1;
  if (d.prixCoupe !== undefined) L.prixCoupe = d.prixCoupe;
  // et d'où part le joueur, connu de toutes : sa rivale ne lit pas où est son cœur tant qu'elle ne le voit pas (décision 171 a)
  if (d.conduite === 1) L.departJoueur = { x: d.depart.x, y: d.depart.y };
  // le trésor S qu'il faut au joueur pour pousser (sprint S1, § 2.15 ; poussee.js) : posé seulement si le lieu le donne
  if (d.tresorMinJoueur !== undefined) L.tresorMinJoueur = d.tresorMinJoueur;
  // pousser seul (décision 154 a ; pointes.js, porteeSeule) : posé seulement si le lieu le donne
  if (d.pousseChoisie !== undefined) L.pousseChoisie = d.pousseChoisie;
  // le cœur du joueur en place (décision 155 c ; coeur.js, coeurFixe) : posé seulement si le lieu le donne
  if (d.coeurFixe !== undefined) L.coeurFixe = d.coeurFixe;
  // et sa course (décision 230 c ; coeur.js, coeurCourt) : de même
  if (d.coeurCourt !== undefined) L.coeurCourt = d.coeurCourt;
  // l'Appel du joueur va droit (décision 199 b ; passage.js) : de même
  if (d.appelDroit !== undefined) L.appelDroit = d.appelDroit;
  // l'observateur du lieu (§ 3.10.10 ; décision 61) : null, aucun
  configurerObservateur(monde, d.observateur ?? null, { vigilanceDepart: d.vigilanceDepart ?? 0, refLieu: d.refLieu ?? 2000 });
  installerLieu(monde, d);
  if (d.departSimule !== undefined && jouerDepart) jouerDepartSimule(monde, d.departSimule, { graine, genome, heritages });
  else {
    const joueur = monde.organismes[1];
    if (genome !== null && joueur) { joueur.genome.set(genome); exprimerGenome(joueur); }
    if (heritages !== null) heritages(monde);
  }
  return monde;
}
