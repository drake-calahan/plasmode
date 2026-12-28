// PLASMODE v2 — le relevé et le verdict de Carmin (cahier du jalon 3, partie 4 § 3.1 « Lieu 5, Carmin », § 5 « Lieu
// livré » ; critères J3-64, J3-70, J3-71, J3-80, J3-84 ; lot L3, tâche 1 « relevé et données »). Sur le modèle de
// tools/verif-dedale.mjs (--variante, --essai, --verdict, --prochain).
//
//   nice -n 19 node tools/verif-carmin.mjs --variante complet[,naif,…] [--graines 1-10] [--essai nom] [--quantite 100]
//        [--plafond 3] [--pas-c2 0] [--duree t] [--sortie f.jsonl]
//   node tools/verif-carmin.mjs --verdict f.jsonl [g.jsonl …]   (les critères dont les lignes sont là ; code 1 si l'un manque)
//   node tools/verif-carmin.mjs --prochain f1.jsonl f2.jsonl …   (les essais joués, dans l'ordre : le levier suivant)
//   node tools/verif-carmin.mjs --places                          (les places de C2 du levier 3, une ligne par pas)
//
// Carmin se joue seul, hors campagne, au porté neutre, sur les données de src/logique/lieux/carmin.json et les données de
// l'essai (DONNEES_BASE, puis les leviers 1 à 3 du § 3.1). Variantes :
//   complet              le Scripté et sa parade (politique-carmin.js, options par défaut : parade vraie) : J3-64 (graines
//                        1 à 10), J3-70 (11 à 30), la ligne appariée de J3-71 (1 à 20) ;
//   sansParade           le Scripté, option parade fausse (J3-35, partie 2 ; publiée ici, sans verdict) ;
//   jardinier            le Scripté, option jardinier (le Jardinier de J3-36 ; publié, sans verdict) ;
//   sansCiterne          le Scripté, option sansCiterne : J3-71, graines 1 à 20 ;
//   cueillirSansCiterne  le Scripté, options cran 0 et sansCiterne (« cran=0 et sansCiterne ») : J3-71 ;
//   pillerPartout        le Scripté, option cran 2 (Piller sur chaque colonie tenue, sauf sous antibiotique : étape 7) ; une
//                        approche du contournement « Piller partout (Glouton) » du § 3.1, qui n'est pas le Glouton (lot R10,
//                        absent) : publiée, sans verdict (lot L3, tâche 3) ;
//   c1, b1, b1SansCiterne, c1b1   (décision 145 e) le Scripté, options secondeCiterne, pillerSeul, pillerSeul et
//                        sansCiterne, secondeCiterne et pillerSeul : publiées, la règle de choix les juge (lot-l3-5.md) ;
//   naif, aleatoire, inerte   les automates du J2 (src/jeu/automates/), sans changement : J3-70 ;
//   expert, novice            l'expert à l'horizon 10 et 1 (publiés, sans verdict ici : J3-76 et J3-77 sont des batteries).
// Le Scripté vient de la tâche 2 du lot L3 (src/interface/automates/politique-carmin.js, connu de
// tools/automates/scriptes.mjs sous « carmin », livré par cette tâche) ; si scriptes.mjs ne le connaissait pas, les
// variantes du Scripté seraient refusées (RefusVerif, code 2) en nommant la tâche ; un essai peut lui passer une fabrique `politique(options)` (un
// automate { avant(P), apres(P, evenements) }). Le Glouton (politique-glouton.js, lot R10, J3-36) n'est pas une variante
// de cet outil.
//
// Une ligne par partie : variante, graine, données de l'essai, issue, tic de victoire (lieuGagne), avancement final, score
// de lieu (§ 2.1, la fin lue dans les données du lieu), et le relevé du corps de J3-64 :
//   pouls        à chaque fin de pouls (tic ≡ 0 mod 60, après le tic ≡ 59) : stockP (le stock de P du corps compté, celui de
//                l'objectif : stockCompte de objectifs-acte2.js), revenuP et revenuS (P et S extraits des gisements pendant
//                le pouls, cumul.extraitGisement), c1 et c2 (N des colonies, populationColonie, numéros du monde 8 et 9) ;
//   rondes       à chaque fin de ronde (tic 1 800·r) : stockP, stockS, partCiterne (la part du stock de P dans les cellules
//                de Citerne, facteurC 4 ; 0 sans stock), c1, c2, portee (la plus grande distance euclidienne d'une cellule
//                du joueur au départ), vitesse (vitesse du front : la portée gagnée pendant la ronde, par minute, depuis
//                portee0 au tic 0 ; Choix), cellules, largeur (largeur moyenne des branches : cellules du corps par unité
//                de longueur de veine, tableauDeBord des structures, `cellules` / `longueurVeines` ; Choix ; null sans
//                veine), revenuP et revenuS (par pouls, moyenne de la ronde), prise (la prise du joueur sur Carmin,
//                etatJ2.prise[1] de Carmin, que la décision 135 d demande au raid), cellulesCarmin ;
//   evenements   (J3-80, § 3.1) premiers tics : c1Atteint et c2Atteint (gisementAtteint du joueur, gisements 7 et 8),
//                retenueAcceptee (le premier tic où le cran du joueur sur C1 ou C2 n'est plus celui du départ),
//                siteMurCiterne (siteMur du joueur dont les cartes offrent la Citerne), citerneActive (organeActif
//                citerne), raidAnnonce (de Carmin), lieuGagne ; c2Revele (gisementRevele de C2 au joueur) ;
//   raids        chaque raid de Carmin : tA (raidAnnonce), pont, tEffet, fin (raidFini), sauve, pertes, c2Tenu (C2 tenue
//                par le joueur au tic de raidFini, gisementTenu) ;
//   interventions  chaque intervention du laborantin (tic, genre : 4 antibiotique, 3 sel ; gisement) ;
//   stockFin, partCiterneFin   au dernier tic joué (après l'évaluation du tic 7 200 pour une partie finie) ;
// plus les commandes soumises par type (journal et décisions des automates), l'empreinte finale, la matière (écart relatif
// le plus grand, toutes les 10 tics) et la durée du calcul. Aucun état neuf : l'outil lit le monde après chaque tic.
//
// Verdict (verdictCarmin) : il juge chaque critère dont toutes les lignes sont là, et exige celles de J3-64 :
//   J3-64  complet, graines 1 à 10 : victoire (au tic 7 200, l'évaluation du type stock) sur chacune ;
//   J3-70  complet, naif, aleatoire, inerte, graines 11 à 30 : le Scripté gagne ≥ 18 ; inerte ≤ aléatoire ≤ naïf ≤ Scripté
//          à une graine près ; l'inerte ne gagne aucune graine ; l'aléatoire perd ≥ 14 ;
//   J3-71  sansCiterne, graines 1 à 20 : perd ≥ 18 et le stock de P moyen à la fin ≤ 85 P (lu comme une condition, et
//          publié : au directeur) ; cueillirSansCiterne : perd ≥ 18.
// Publication (publicationCarmin, sans verdict ; --verdict la publie) : pour chaque plage de graines entière du Scripté
// complet, S* (le stock de P médian à la fin), la part en Citerne moyenne à la fin, la part des parties où l'antibiotique
// tombe, où C2 est prise (un raid au pont non sauvé, C2 non tenue au raidFini), où la Citerne est active après 6:00 (ou
// jamais), le nombre de parties à raid, les tics médians des événements (J3-80, J3-75) ; (lot L3, tâche 6) `j335`, J3-35
// lu sur les graines 1 à 10 (lectureRaids : premier raid, complet contre sansParade), et `j375`, J3-75 lu sur le Scripté
// complet (lectureNotion : premier cran, avant le tic 1 200, quartiles), sans verdict.
// Leviers (prochainEssai ; § 3.1, J3-64 ; registre des recalages, tableau « Leviers ») : dans l'ordre, un à la fois :
//   1  le seuil `objectif.quantite`, si J3-64 manque par stock insuffisant : le plus grand entier sous 0,9 × S* mesuré,
//      au-dessus de 89 P (1,1 × 80,8 : sans Citerne il faut perdre), et sous le seuil en cours (quantiteLevier1 ; Choix :
//      S* est le stock de P médian à la fin du Scripté complet, graines 1 à 10) ;
//   2  `observateur.plafond` à 2, si l'antibiotique tombe dans plus de 30 % des parties du Scripté ;
//   3  C2 (gisement 8) rapprochée du départ par pas de 5 cellules (placeC2 ; au plus 3 pas, Choix : au-delà, au
//      directeur), si le raid la prend dans plus de 50 % des graines malgré la parade ;
//   4  (directeur) `raids.desRonde` à 4 : règle du lieu, aucune décision au cahier ; proposée quand C2 est encore prise au
//      dernier pas du levier 3 ;
//   5  « G3 et G5 en richesse 1,5 », si le S manque pour bâtir la Citerne avant 6:00 (Citerne active après le tic 3 600, ou
//      jamais, dans plus de la moitié des parties) : au directeur, la valeur est ambiguë (G5 est déjà à 1,5 ; G3 passerait
//      de 2 à 1,5, ce qui ôte du S).
// Après trois leviers sans succès, ou 8 essais (J3-64 : « au plus 8 essais »), le directeur tranche.
import { readFileSync, appendFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { performance } from 'node:perf_hooks';
import { creerPartie, avancerPartie, evenements, etatPartie, empreintePartie, mondeDe, journal } from '../src/jeu/partie.js';
import { prendrePiochePassable } from './automates/pioche-passable.mjs';
import { creerExpert } from '../src/jeu/automates/expert.js';
import { creerNaif } from '../src/jeu/automates/naif.js';
import { creerAleatoire } from '../src/jeu/automates/aleatoire.js';
import { creerInerte } from '../src/jeu/automates/inerte.js';
import { stockCompte } from '../src/logique/lieux/objectifs-acte2.js';
import { goal } from '../src/logique/lieux/objectifs.js';
import { gisementTenu } from '../src/logique/coeur.js';
import { populationColonie } from '../src/logique/retenue.js';
import { matiere } from '../src/logique/monde.js';
import { tableauDeBord } from '../src/logique/structures/index.js';
import { VOCATIONS } from '../src/logique/organes/sites-organe.js';
import { SCRIPTES, creerScripteLieu } from './automates/scriptes.mjs';
import { avant263 } from './moteurs/lieux-s1.js';

/** Un refus de l'outil (variante dont l'automate n'existe pas encore, option inconnue) : code 2, sans pile. */
export class RefusVerif extends Error {}

/** Les graines de la livraison (J3-64), de la vérification (J3-70) et de la nécessité (J3-71). */
export const GRAINES_LIVRAISON = Object.freeze([1, 10]);
export const GRAINES_VERIFICATION = Object.freeze([11, 30]);
export const GRAINES_NECESSITE = Object.freeze([1, 20]);
/** Les données de l'essai de base (carmin.json) : le seuil de l'objectif (P), le plafond du laborantin, les pas de C2. */
export const DONNEES_BASE = Object.freeze({ quantite: 100, plafond: 3, pasC2: 0 });
/** Le levier 1 : le seuil au-dessus de 1,1 × 80,8 = 89 P (le plus petit entier admis), sous 0,9 × S* mesuré. */
export const QUANTITE_MIN = 90, FRACTION_S_ETOILE = 0.9;
/** Le levier 2 : le plafond du laborantin à 2 ; sa condition, l'antibiotique dans plus de 30 % des parties. */
export const PLAFOND_LEVIER_2 = 2, SEUIL_ANTIBIOTIQUE = 0.3;
/** Le levier 3 : C2 rapprochée du départ par pas de 5 cellules, au plus 3 pas (Choix) ; sa condition, C2 prise dans plus
 * de 50 % des graines. */
export const PAS_C2 = 5, PAS_C2_MAX = 3, SEUIL_C2_PRISE = 0.5;
/** Le levier 5 : la Citerne active après 6:00 (tic 3 600), ou jamais, dans plus de la moitié des parties. */
export const TIC_CITERNE = 3600, SEUIL_CITERNE_TARDIVE = 0.5;
/** J3-71 : le stock de P moyen à la fin de sansCiterne, au plus 85 P. */
export const STOCK_SANS_CITERNE_MAX = 85;
/** Au plus 8 essais (J3-64) ; après trois leviers sans succès, le directeur (§ 3.1). */
export const ESSAIS_MAX = 8, LEVIERS_MAX = 3;
// C1 et C2 : gisements 7 et 8 du lieu (numéros du monde 8 et 9) ; le départ et C2 de carmin.json
const C1 = 7, C2 = 8, DEPART = Object.freeze([22, 57]), PLACE_C2 = Object.freeze([46, 92]), POULS = 60, RONDE = 1800;

// (décision 263 : le lieu d'avant elle, celui des batteries du J3 et des relevés de T3-4 ; le lieu livré est lieuCarminLivre)
export const lieuCarminLivre = () => JSON.parse(readFileSync(new URL('../src/logique/lieux/carmin.json', import.meta.url), 'utf8'));
export const lieuCarmin = () => avant263(lieuCarminLivre());

// --------------------------------------------------------------------------------------------- données d'un essai

/** La place de C2 au pas `p` du levier 3 : p × 5 cellules du centre de C2 vers le départ, arrondies à la cellule. */
export function placeC2(p) {
  const dx = DEPART[0] - PLACE_C2[0], dy = DEPART[1] - PLACE_C2[1], n = Math.hypot(dx, dy);
  return [Math.round(PLACE_C2[0] + (dx / n) * PAS_C2 * p), Math.round(PLACE_C2[1] + (dy / n) * PAS_C2 * p)];
}

/**
 * Les données de Carmin pour un essai (copie de `lieu`) : le seuil `objectif.quantite` (100, ou une valeur du levier 1,
 * un entier de 90 à 100), le plafond du laborantin (3, ou 2 au levier 2), C2 au pas `pasC2` du levier 3 (0 à 3).
 * RangeError hors de ces valeurs.
 */
export function donneesEssai(lieu, donnees = DONNEES_BASE) {
  const { quantite, plafond, pasC2 } = { ...DONNEES_BASE, ...donnees };
  if (!(Number.isInteger(quantite) && quantite >= QUANTITE_MIN && quantite <= DONNEES_BASE.quantite)) {
    throw new RangeError(`Carmin : seuil de ${quantite} P (un entier de ${QUANTITE_MIN} à ${DONNEES_BASE.quantite} : au-dessus de 1,1 × 80,8 = 89 P, levier 1)`);
  }
  if (!(plafond === DONNEES_BASE.plafond || plafond === PLAFOND_LEVIER_2)) throw new RangeError(`Carmin : plafond du laborantin ${plafond} (${DONNEES_BASE.plafond}, ou ${PLAFOND_LEVIER_2} au levier 2)`);
  if (!(Number.isInteger(pasC2) && pasC2 >= 0 && pasC2 <= PAS_C2_MAX)) throw new RangeError(`Carmin : ${pasC2} pas de C2 (0 à ${PAS_C2_MAX}, levier 3 ; au-delà, au directeur)`);
  const d = structuredClone(lieu), g = d.gisements.find(x => x.numero === C2);
  d.objectif.quantite = quantite; d.observateur.plafond = plafond;
  [g.x, g.y] = placeC2(pasC2);
  return d;
}

/** Les données d'un essai lues dans le lieu (seuil, plafond, pas de C2 ; −1 si C2 n'est à aucune place du levier 3). */
export function donneesDuLieu(lieu) {
  const g = lieu.gisements.find(x => x.numero === C2);
  let pasC2 = -1;
  for (let p = 0; p <= PAS_C2_MAX; p++) { const [x, y] = placeC2(p); if (g.x === x && g.y === y) { pasC2 = p; break; } }
  return { quantite: lieu.objectif.quantite, plafond: lieu.observateur.plafond, pasC2 };
}

/**
 * La valeur du levier 1 : le plus grand entier strictement sous 0,9 × S* (S* le stock de P mesuré du Scripté), s'il est
 * au-dessus de 89 P (QUANTITE_MIN) et sous le seuil en cours `q` ; null sinon (aucune valeur admise).
 */
export function quantiteLevier1(sEtoile, q) {
  if (!Number.isFinite(sEtoile)) return null;
  const v = Math.ceil(FRACTION_S_ETOILE * sEtoile - 1e-9) - 1;
  return v >= QUANTITE_MIN && v < q ? v : null;
}

// --------------------------------------------------------------------------------------------- une partie

/** Les variantes (voir l'en-tête). */
export const VARIANTES = Object.freeze({
  complet: { automate: 'scripte', options: {} },
  sansParade: { automate: 'scripte', options: { parade: false } },
  jardinier: { automate: 'scripte', options: { jardinier: true } },
  sansCiterne: { automate: 'scripte', options: { sansCiterne: true } },
  cueillirSansCiterne: { automate: 'scripte', options: { cran: 0, sansCiterne: true } },
  pillerPartout: { automate: 'scripte', options: { cran: 2 } },
  // (décision 145 e du J3, lot L3, tâche 5) les variantes de la règle de choix : c1 (seconde Citerne), b1 (Piller sur une
  // colonie tenue seul), b1 sans Citerne, et c1 + b1 ; c1 sans Citerne est sansCiterne
  c1: { automate: 'scripte', options: { secondeCiterne: true } },
  b1: { automate: 'scripte', options: { pillerSeul: true } },
  b1SansCiterne: { automate: 'scripte', options: { pillerSeul: true, sansCiterne: true } },
  c1b1: { automate: 'scripte', options: { secondeCiterne: true, pillerSeul: true } },
  naif: { automate: 'naif' }, aleatoire: { automate: 'aleatoire' }, inerte: { automate: 'inerte' },
  expert: { automate: 'expert', horizon: 10 }, novice: { automate: 'expert', horizon: 1 },
});

/** Le Scripté de Carmin (tâche 2 du lot L3) par tools/automates/scriptes.mjs ; RefusVerif tant qu'il n'y est pas. */
export function scripteCarmin(options) {
  if (!SCRIPTES.includes('carmin')) throw new RefusVerif('Carmin : le Scripté (src/interface/automates/politique-carmin.js, connu de tools/automates/scriptes.mjs) vient de la tâche 2 du lot L3 ; les variantes complet, sansParade, jardinier, sansCiterne et cueillirSansCiterne attendent');
  return creerScripteLieu('carmin', options);
}

function automateDe(V, graine, politique) {
  switch (V.automate) {
    case 'scripte': return (politique ?? scripteCarmin)(V.options);
    case 'expert': return creerExpert(1, { horizon: V.horizon });
    case 'naif': return creerNaif(1);
    case 'aleatoire': return creerAleatoire(1, { graine });
    default: return creerInerte();
  }
}

/**
 * La fin d'un raid (événement raidFini `e`) : le dernier raid ouvert de `raids` reçoit fin, sauvé, pertes, et c2Tenu (C2
 * tenue par le joueur à ce tic, gisementTenu sur le numéro du monde C2 + 1). Exportée pour l'essai (5) ter (m2 de
 * contre-l3-1.md, lot L3, tâche 2).
 */
export function finirRaid(raids, e, monde, org) {
  const R = raids.findLast(r => r.fin === null);
  if (R) { R.fin = e.tic; R.sauve = e.sauve; R.pertes = e.pertes; R.c2Tenu = org.n > 0 && gisementTenu(monde, org, C2 + 1); }
}

// les cartes d'un siteMur (c0 + 8·c1 + 64·c2) offrent-elles la Citerne ?
const offreCiterne = c => [c & 7, (c >> 3) & 7, (c >> 6) & 7].includes(VOCATIONS.citerne);

/**
 * Joue une partie de Carmin (le lieu seul, graine `graine`) par la variante `variante`, sur les données `donnees` de
 * l'essai (DONNEES_BASE par défaut ; `lieu` : d'autres données de départ), jusqu'à l'issue ou à la fin du lieu + 10 tics
 * (`duree` pour l'abréger) ; `politique` : la fabrique du Scripté (scripteCarmin par défaut) ; `brut` : `lieu` est joué
 * tel quel, sans les données d'essai. Rend sa ligne (voir l'en-tête).
 */
export function jouerCarmin({ graine, variante, donnees = DONNEES_BASE, lieu = null, duree = null, politique = null, brut = false }) {
  if (!(Number.isInteger(graine) && graine >= 1)) throw new RangeError(`Carmin : graine ${graine} (un entier ≥ 1)`);
  if (!Object.hasOwn(VARIANTES, variante)) throw new RangeError(`Carmin : variante ${variante} (${Object.keys(VARIANTES).join(', ')})`);
  if (brut && lieu === null) throw new RangeError('Carmin : brut sans lieu');
  const t0 = performance.now(), V = VARIANTES[variante];
  const dn = { ...DONNEES_BASE, ...donnees }, source = brut ? structuredClone(lieu) : donneesEssai(lieu ?? lieuCarmin(), dn);
  const fin = source.fin, tics = duree ?? fin + 10;
  if (!(Number.isInteger(tics) && tics >= 1)) throw new RangeError(`Carmin : durée ${duree}`);
  const A = automateDe(V, graine, politique);
  const P = creerPartie(source, { graine }), monde = mondeDe(P), org = monde.organismes[1], carmin = monde.organismes[2] ?? null, L = monde.L;
  const [x0, y0] = [source.depart.x, source.depart.y];
  const portee = () => { let r2 = 0; for (let a = 0; a < org.n; a++) { const i = org.liste[a], dx = i % L - x0, dy = ((i / L) | 0) - y0, d = dx * dx + dy * dy; if (d > r2) r2 = d; } return Math.sqrt(r2); };
  const m0 = Array.from(monde.brule, (_, k) => matiere(monde, k));
  let ecartMax = 0;
  const releverMatiere = () => { for (let k = 0; k < m0.length; k++) ecartMax = Math.max(ecartMax, Math.abs(matiere(monde, k) - m0[k]) / Math.max(1, Math.abs(m0[k]))); };
  const extrait = k => org.etat.cumul.extraitGisement[k];
  const portee0 = portee(), cran0 = [org.retenue[C1], org.retenue[C2]];
  const pouls = { stockP: [], revenuP: [], revenuS: [], c1: [], c2: [] }, rondes = [], raids = [], interventions = [], commandes = {}, tb = {};
  const ev0 = { c1Atteint: null, retenueAcceptee: null, c2Atteint: null, siteMurCiterne: null, citerneActive: null, raidAnnonce: null, lieuGagne: null };
  const evs = { ...ev0 };
  let ticGagne = null, c2Revele = null, derniere = null, porteeAvant = portee0;
  let eP = extrait(1), eS = extrait(0), rP = eP, rS = eS;
  const premier = (cle, tic) => { if (evs[cle] === null) evs[cle] = tic; };
  evenements(P);
  if (A.avant) A.avant(P);
  for (let t = 0; t < tics; t++) {
    if (avancerPartie(P, 1) === 0) break;
    const ev = evenements(P), tic = monde.tic;
    for (const e of ev) {
      if (e.type === 'lieuGagne') { if (ticGagne === null) ticGagne = e.tic; premier('lieuGagne', e.tic); }
      else if (e.type === 'gisementAtteint' && e.org === 1) { if (e.numero === C1) premier('c1Atteint', e.tic); else if (e.numero === C2) premier('c2Atteint', e.tic); }
      // (lot L3, tâche 2 ; m1 de contre-l3-1.md) l'événement porte le numéro du lieu ; forme d'avant : e.gisement === C2 + 1
      else if (e.type === 'gisementRevele' && e.org === 1 && e.gisement === C2 && c2Revele === null) c2Revele = e.tic;
      else if (e.type === 'siteMur' && e.org === 1 && offreCiterne(e.cartes)) premier('siteMurCiterne', e.tic);
      else if (e.type === 'organeActif' && e.org === 1 && e.vocation === VOCATIONS.citerne) premier('citerneActive', e.tic);
      else if (e.type === 'raidAnnonce' && carmin !== null && e.rivale === carmin.id) {
        premier('raidAnnonce', e.tic);
        raids.push({ tA: e.tic, pont: e.pont, tEffet: e.tEffet, fin: null, sauve: null, pertes: null, c2Tenu: null });
      } else if (e.type === 'raidFini' && carmin !== null && e.rivale === carmin.id) {
        finirRaid(raids, e, monde, org);
      } else if (e.type === 'intervention') interventions.push({ tic: e.tic, genre: e.genre, gisement: e.gisement ?? null });
    }
    if (evs.retenueAcceptee === null && (org.retenue[C1] !== cran0[0] || org.retenue[C2] !== cran0[1])) evs.retenueAcceptee = tic - 1;
    if (tic % 10 === 0) releverMatiere();
    if (tic % POULS === 0) {
      const s = stockCompte(monde, org, 1), xP = extrait(1), xS = extrait(0);
      pouls.stockP.push(s); pouls.revenuP.push(xP - eP); pouls.revenuS.push(xS - eS); eP = xP; eS = xS;
      pouls.c1.push(populationColonie(monde, C1 + 1)); pouls.c2.push(populationColonie(monde, C2 + 1));
      if (tic % RONDE === 0) {
        const p = portee(), k = pouls.stockP.length - 1, enC = s > 0 ? stockCompte(monde, org, 1, true) / s : 0;
        tableauDeBord(monde, org, tb);
        rondes.push({
          tic, stockP: s, stockS: stockCompte(monde, org, 0), partCiterne: enC, c1: pouls.c1[k], c2: pouls.c2[k],
          portee: p, vitesse: (p - porteeAvant) / 3, cellules: org.n,
          largeur: tb.longueurVeines > 0 && tb.cellules !== null ? tb.cellules / tb.longueurVeines : null,
          revenuP: (xP - rP) / (RONDE / POULS), revenuS: (xS - rS) / (RONDE / POULS),
          prise: carmin !== null ? carmin.etatJ2.prise[1] : null, cellulesCarmin: carmin !== null ? carmin.n : null,
        });
        porteeAvant = p; rP = xP; rS = xS;
      }
    }
    if (A.apres) A.apres(P, ev);
    // les automates (expert, naïf, aléatoire) soumettent par soumettreAutomate, hors du journal de la partie : leur
    // dernière décision est comptée ici, comme l'arène (tools/arene-acte2.mjs) ; le Scripté soumet au journal (plus bas)
    const dd = A.derniereDecision ?? null;
    if (dd !== null && dd !== derniere) {
      derniere = dd;
      const c = dd.commande;
      if (c !== null && typeof c === 'object') commandes[c.type] = (commandes[c.type] ?? 0) + 1;
    }
    // (J3-43, lot E3b : une pioche passable de l'acte II que l'automate n'a pas prise ; automates/pioche-passable.mjs)
    prendrePiochePassable(P);
    if (etatPartie(P).etat !== 'enCours') break;
  }
  releverMatiere();
  const e = etatPartie(P);
  for (const j of journal(P)) {
    const c = j.commande;
    if (c === null || typeof c !== 'object' || (c.org !== undefined && c.org !== 1)) continue;
    commandes[c.type] = (commandes[c.type] ?? 0) + 1;
  }
  const avancement = goal(monde, 1).avancement, stockFin = stockCompte(monde, org, 1);
  const ligne = {
    lieu: 'carmin', variante, graine, donnees: dn, tics: monde.tic, fin,
    issue: { etat: e.etat, cause: e.cause ?? null, tic: monde.etat.lieu.issue.tic ?? null }, ticGagne, avancement,
    score: scoreLieu({ ticGagne, avancement }, fin),
    portee0, pouls, rondes, evenements: evs, c2Revele, raids, interventions,
    stockFin, partCiterneFin: stockFin > 0 ? stockCompte(monde, org, 1, true) / stockFin : 0,
    commandes, cellulesFin: org.n, empreinteFin: empreintePartie(P), matiere: { ecartMax },
  };
  ligne.secondes = +((performance.now() - t0) / 1000).toFixed(2);
  return ligne;
}

/** Le score de lieu du § 2.1 : 1 + (fin − t_v)/fin pour une victoire au tic t_v, sinon l'avancement final (≤ 0,999). */
export function scoreLieu(l, fin) { return l.ticGagne !== null && l.ticGagne !== undefined ? 1 + (fin - l.ticGagne) / fin : Math.min(l.avancement, 0.999); }

// --------------------------------------------------------------------------------------------- verdict

const gagne = l => l.ticGagne !== null && l.ticGagne !== undefined;
const somme = v => { let s = 0, c = 0; for (const x of v) { const t = s + x; c += Math.abs(s) >= Math.abs(x) ? (s - t) + x : (x - t) + s; s = t; } return s + c; };
const mediane = v => { if (!v.length) return null; const s = [...v].sort((a, b) => a - b), k = s.length >> 1; return s.length % 2 ? s[k] : (s[k - 1] + s[k]) / 2; };

// les lignes de `filtre` sur les graines [a, b], une fois chacune ; null si une graine manque ; RangeError si une graine
// est deux fois
function graines(lignes, filtre, [a, b], nom) {
  const parGraine = new Map();
  for (const l of lignes.filter(filtre)) {
    if (l.graine < a || l.graine > b) continue;
    if (parGraine.has(l.graine)) throw new RangeError(`Carmin : ${nom}, la graine ${l.graine} deux fois`);
    parGraine.set(l.graine, l);
  }
  const r = [];
  for (let g = a; g <= b; g++) { if (!parGraine.has(g)) return null; r.push(parGraine.get(g)); }
  return r;
}
const deVariante = v => l => l.lieu === 'carmin' && l.variante === v;
const part = (L, f) => L.filter(f).length / L.length;
const antibiotique = l => (l.interventions ?? []).some(i => i.genre === 4);
const c2Prise = l => (l.raids ?? []).some(r => r.sauve === false && r.c2Tenu === false);
const citerneTardive = l => { const t = l.evenements?.citerneActive ?? null; return t === null || t > TIC_CITERNE; };

/** Les mesures du Scripté sur des lignes (S*, part en Citerne, antibiotique, C2 prise, Citerne tardive, raids). */
function mesures(L) {
  return {
    sEtoile: mediane(L.map(l => l.stockFin)), partCiterne: somme(L.map(l => l.partCiterneFin ?? 0)) / L.length,
    antibiotique: part(L, antibiotique), c2Prise: part(L, c2Prise), citerneTardive: part(L, citerneTardive),
    raids: L.filter(l => (l.raids ?? []).length > 0).length,
  };
}

/**
 * Le verdict d'un ensemble de lignes (voir l'en-tête) : { passe, tient, juges, absents, manques, detail }. RangeError sans
 * les graines 1 à 10 du Scripté complet (J3-64), ou si une graine paraît deux fois dans une variante.
 */
export function verdictCarmin(lignes) {
  const C10 = graines(lignes, deVariante('complet'), GRAINES_LIVRAISON, 'complet');
  if (C10 === null) throw new RangeError('Carmin : il faut les graines 1 à 10 du Scripté complet (J3-64), une fois chacune');
  const tient = {}, detail = {}, absents = [];
  // J3-64
  const causes = {};
  for (const l of C10) if (!gagne(l)) { const c = l.issue?.cause ?? 'enCours'; causes[c] = (causes[c] ?? 0) + 1; }
  tient.j364 = C10.every(gagne);
  detail.j364 = { victoires: C10.filter(gagne).length, n: C10.length, causes, ...mesures(C10) };
  // J3-70
  const V = Object.fromEntries(['complet', 'naif', 'aleatoire', 'inerte'].map(v => [v, graines(lignes, deVariante(v), GRAINES_VERIFICATION, v)]));
  if (Object.values(V).some(x => x === null)) absents.push('J3-70');
  else {
    const v = Object.fromEntries(Object.entries(V).map(([k, L]) => [k, L.filter(gagne).length])), n = V.complet.length;
    const ordre = v.inerte <= v.aleatoire + 1 && v.aleatoire <= v.naif + 1 && v.naif <= v.complet + 1;
    tient.j370 = v.complet >= 18 && ordre && v.inerte === 0 && n - v.aleatoire >= 14;
    detail.j370 = { victoires: v, n, ordre, naifPerd: n - v.naif };
  }
  // J3-71
  const S = graines(lignes, deVariante('sansCiterne'), GRAINES_NECESSITE, 'sansCiterne');
  if (S === null) absents.push('J3-71 sansCiterne');
  else {
    const perd = S.filter(l => !gagne(l)).length, stockMoyen = somme(S.map(l => l.stockFin)) / S.length;
    tient.j371sansCiterne = perd >= 18 && stockMoyen <= STOCK_SANS_CITERNE_MAX + 1e-12;
    detail.j371sansCiterne = { perd, n: S.length, stockMoyen, seuil: STOCK_SANS_CITERNE_MAX };
  }
  const Q = graines(lignes, deVariante('cueillirSansCiterne'), GRAINES_NECESSITE, 'cueillirSansCiterne');
  if (Q === null) absents.push('J3-71 cueillirSansCiterne');
  else {
    const perd = Q.filter(l => !gagne(l)).length;
    tient.j371cueillirSansCiterne = perd >= 18;
    detail.j371cueillirSansCiterne = { perd, n: Q.length, stockMoyen: somme(Q.map(l => l.stockFin)) / Q.length };
  }
  const NOMS = { j364: 'J3-64', j370: 'J3-70', j371sansCiterne: 'J3-71 sansCiterne', j371cueillirSansCiterne: 'J3-71 cueillirSansCiterne' };
  const juges = Object.keys(tient).map(k => NOMS[k]), manques = Object.keys(tient).filter(k => !tient[k]).map(k => NOMS[k]);
  return { passe: manques.length === 0, tient, juges, absents, manques, detail };
}

/**
 * La publication, sans verdict : pour chaque plage de graines entière du Scripté complet (livraison 1 à 10, nécessité 1
 * à 20, vérification 11 à 30) : { n, victoires, sEtoile, partCiterne, antibiotique, c2Prise, citerneTardive, raids,
 * evenements (tic médian de chaque événement relevé, sur les parties où il vient ; null s'il ne vient jamais), presents
 * (le nombre de parties où il vient) } ; et, pour chaque autre variante présente, ses victoires et son stock moyen à la fin.
 */
export function publicationCarmin(lignes) {
  const plages = { livraison: GRAINES_LIVRAISON, necessite: GRAINES_NECESSITE, verification: GRAINES_VERIFICATION }, p = {};
  for (const [nom, plage] of Object.entries(plages)) {
    const C = graines(lignes, deVariante('complet'), plage, 'complet');
    if (C === null) continue;
    const evenementsMedians = {}, presents = {};
    for (const k of Object.keys(C[0].evenements ?? {})) {
      const v = C.map(l => l.evenements[k]).filter(x => x !== null && x !== undefined);
      evenementsMedians[k] = mediane(v); presents[k] = v.length;
    }
    p[nom] = { n: C.length, victoires: C.filter(gagne).length, ...mesures(C), evenements: evenementsMedians, presents };
  }
  const autres = {};
  for (const v of new Set(lignes.filter(l => l.lieu === 'carmin' && l.variante !== 'complet').map(l => l.variante))) {
    const L = lignes.filter(deVariante(v));
    autres[v] = { n: L.length, victoires: L.filter(gagne).length, stockMoyen: somme(L.map(l => l.stockFin ?? 0)) / L.length };
  }
  p.variantes = autres;
  // (lot L3, tâche 6) J3-35 et J3-75 lus sur le relevé, sans verdict
  p.j335 = lectureRaids(lignes);
  p.j375 = lectureNotion(lignes);
  return p;
}

/** J3-35 : les seuils (partie 2) — pont sauvé dans ≥ 50 % des graines avec la parade, tombé dans ≥ 80 % sans. */
export const SEUILS_J335 = Object.freeze({ parade: 0.5, sansParade: 0.8 });

/**
 * (lot L3, tâche 6 ; décisions 145 g et 146) J3-35 lu sur un relevé, sans verdict (batterie de R10, 100 graines, dont le
 * préalable est J3-64) : le bras parade est le Scripté complet, le bras sans parade la variante sansParade, sur les
 * graines `plage` (1 à 10 par défaut). L'issue est celle du premier raid de chaque partie (partie 2, J3-35) ; une graine
 * sans raid, ou dont le premier raid n'a pas d'issue (la partie finit avant raidFini : sauve null, Choix de la tâche),
 * compte comme échec dans les deux bras. Rend { graines, seuils, parade, sansParade, aLaLettre } (par bras : n, raids,
 * sauves, tombes, sansRaid, sansIssue, part : sauvés au bras parade, tombés au bras sans parade, sur n) ; null si un bras
 * manque une graine de la plage.
 */
export function lectureRaids(lignes, plage = GRAINES_LIVRAISON) {
  const P = graines(lignes, deVariante('complet'), plage, 'complet'), S = graines(lignes, deVariante('sansParade'), plage, 'sansParade');
  if (P === null || S === null) return null;
  const bras = (L, reussite) => {
    const r = { n: L.length, raids: 0, sauves: 0, tombes: 0, sansRaid: 0, sansIssue: 0, part: 0 };
    for (const l of L) {
      const premier = (l.raids ?? [])[0];
      if (premier === undefined) { r.sansRaid++; continue; }
      r.raids++;
      if (premier.sauve === true) r.sauves++; else if (premier.sauve === false) r.tombes++; else r.sansIssue++;
    }
    r.part = r[reussite] / r.n;
    return r;
  };
  const parade = bras(P, 'sauves'), sansParade = bras(S, 'tombes');
  return {
    graines: [...plage], seuils: { ...SEUILS_J335 }, parade, sansParade,
    aLaLettre: parade.part >= SEUILS_J335.parade - 1e-12 && sansParade.part >= SEUILS_J335.sansParade - 1e-12,
  };
}

// le quantile p d'une liste triée, par interpolation linéaire entre rangs : x[(n − 1)·p]
const quantile = (s, p) => { const h = (s.length - 1) * p, k = Math.floor(h); return k + 1 < s.length ? s[k] + (h - k) * (s[k + 1] - s[k]) : s[k]; };

/** J3-75 : « avant 2:00 », strictement avant ce tic. */
export const TIC_NOTION = 1200;

/**
 * (lot L3, tâche 6 ; décision 145 g) J3-75 lu sur un relevé, sans verdict (§ 3.1, « Notion servie avant 2:00 » : publié
 * pour Carmin) : sur les parties du Scripté complet, le premier changement de cran du joueur (evenements.retenueAcceptee,
 * une borne haute du premier aperçu de la Retenue) : n parties, présents, combien avant le tic 1 200, min, quartiles
 * (interpolation linéaire entre rangs), max ; null sans partie du Scripté complet.
 */
export function lectureNotion(lignes) {
  const C = lignes.filter(deVariante('complet'));
  if (!C.length) return null;
  const t = C.map(l => l.evenements?.retenueAcceptee ?? null).filter(x => x !== null).sort((a, b) => a - b);
  const r = { evenement: 'retenueAcceptee', n: C.length, presents: t.length, avant1200: t.filter(x => x < TIC_NOTION).length, q1: null, mediane: null, q3: null, min: null, max: null };
  if (t.length) Object.assign(r, { q1: quantile(t, 0.25), mediane: quantile(t, 0.5), q3: quantile(t, 0.75), min: t[0], max: t[t.length - 1] });
  return r;
}

// --------------------------------------------------------------------------------------------- leviers

const memesDonnees = (a, b) => a.quantite === b.quantite && a.plafond === b.plafond && a.pasC2 === b.pasC2;
// les leviers appliqués dans des données (1 : le seuil ; 2 : le plafond ; 3 : C2 déplacée)
const leviersDe = d => [d.quantite !== DONNEES_BASE.quantite && '1', d.plafond !== DONNEES_BASE.plafond && '2', d.pasC2 !== DONNEES_BASE.pasC2 && '3'].filter(Boolean);

/**
 * Le levier suivant (voir l'en-tête), d'après les essais joués dans l'ordre ([{ donnees, verdict }]). Rend { action :
 * 'tenu' | 'essai' | 'echec' | 'directeur', levier, donnees, raison }.
 */
export function prochainEssai(essais) {
  const dernier = essais[essais.length - 1], v = dernier.verdict, t = v.tient, d = { ...DONNEES_BASE, ...dernier.donnees };
  const manque = Object.keys(t).filter(k => t[k] === false);
  if (manque.length === 0) return { action: 'tenu', raison: `tiennent : ${v.juges.join(', ')}` };
  if (essais.length >= ESSAIS_MAX) return { action: 'directeur', raison: `borne de ${ESSAIS_MAX} essais atteinte` };
  const faits = leviersDe(d);
  if (faits.length >= LEVIERS_MAX) return { action: 'directeur', raison: `trois leviers sans succès (${faits.join(', ')}) : le directeur tranche (§ 3.1)` };
  if (t.j364 !== false) return { action: 'directeur', raison: `J3-64 tient ; manque : ${v.manques.join(', ')} ; les leviers du § 3.1 répondent à J3-64 (au directeur)` };
  const D = v.detail.j364, joue = c => essais.some(e => memesDonnees({ ...DONNEES_BASE, ...e.donnees }, c));
  const essai = (levier, c, raison) => (joue(c) ? { action: 'echec', raison: `levier ${levier}, valeur déjà jouée` } : { action: 'essai', levier, donnees: c, raison });
  const pourquoi = `J3-64 manque (${D.victoires}/${D.n}, ${Object.entries(D.causes).map(([c, n]) => `${c} ${n}`).join(', ')})`;
  // 1 : le seuil, si le stock manque et qu'une valeur est admise
  if ((D.causes.stockInsuffisant ?? 0) > 0) {
    const q = quantiteLevier1(D.sEtoile, d.quantite);
    if (q !== null) return essai('1', { ...d, quantite: q }, `${pourquoi} : le seuil de ${d.quantite} à ${q} P (0,9 × S* = ${(FRACTION_S_ETOILE * D.sEtoile).toFixed(1)}, S* ${D.sEtoile.toFixed(1)} P ; au-dessus de 89 P)`);
  }
  // 2 : le plafond du laborantin
  if (D.antibiotique > SEUIL_ANTIBIOTIQUE + 1e-12 && d.plafond === DONNEES_BASE.plafond) {
    return essai('2', { ...d, plafond: PLAFOND_LEVIER_2 }, `${pourquoi} ; l'antibiotique dans ${Math.round(100 * D.antibiotique)} % des parties (> 30 %) : plafond du laborantin à ${PLAFOND_LEVIER_2}`);
  }
  // 3, puis 4 (directeur) : C2 prise par le raid
  if (D.c2Prise > SEUIL_C2_PRISE + 1e-12) {
    if (d.pasC2 < PAS_C2_MAX) {
      const [x, y] = placeC2(d.pasC2 + 1);
      return essai('3', { ...d, pasC2: d.pasC2 + 1 }, `${pourquoi} ; C2 prise dans ${Math.round(100 * D.c2Prise)} % des graines (> 50 %) : C2 rapprochée du départ de 5 cellules, en (${x}, ${y})`);
    }
    return { action: 'directeur', levier: '4 (directeur)', raison: `${pourquoi} ; C2 encore prise au dernier pas du levier 3 : levier 4, raids.desRonde de 3 à 4 (règle du lieu, aucune décision au cahier : au directeur)` };
  }
  // 5 (directeur) : la Citerne tardive
  if (D.citerneTardive > SEUIL_CITERNE_TARDIVE + 1e-12) {
    return { action: 'directeur', levier: '5', raison: `${pourquoi} ; la Citerne active après 6:00, ou jamais, dans ${Math.round(100 * D.citerneTardive)} % des parties : levier 5, « G3 et G5 en richesse 1,5 », valeur ambiguë (G5 est déjà à 1,5 ; G3 passerait de 2 à 1,5) : au directeur` };
  }
  return { action: 'directeur', raison: `${pourquoi} : aucune condition de levier du § 3.1 ne tient (S* ${D.sEtoile === null ? '—' : D.sEtoile.toFixed(1)} P, antibiotique ${Math.round(100 * D.antibiotique)} %, C2 prise ${Math.round(100 * D.c2Prise)} %, Citerne tardive ${Math.round(100 * D.citerneTardive)} %)` };
}

// --------------------------------------------------------------------------------------------- ligne de commande

/** Lit les lignes d'un relevé JSONL (un en-tête ou un résumé éventuels sont sautés). */
export const lireReleve = f => readFileSync(f, 'utf8').split('\n').filter(x => x.trim()).map(x => JSON.parse(x)).filter(l => !l.entete && !l.resume);

function principal(args) {
  const val = (n, d) => { const k = args.indexOf(n); return k >= 0 ? args[k + 1] : d; };
  const connues = ['--variante', '--graines', '--essai', '--quantite', '--plafond', '--pas-c2', '--duree', '--sortie', '--verdict', '--prochain', '--places'];
  for (const a of args) if (a.startsWith('--') && !connues.includes(a)) throw new RefusVerif(`Carmin : option inconnue ${a} (${connues.join(', ')})`);
  if (args.includes('--places')) {
    for (let p = 0; p <= PAS_C2_MAX; p++) { const c = placeC2(p); console.log(JSON.stringify({ pas: p, c2: c, depart: +Math.hypot(c[0] - DEPART[0], c[1] - DEPART[1]).toFixed(2), carmin: +Math.hypot(c[0] - 92, c[1] - 57).toFixed(2) })); }
    return 0;
  }
  if (args.includes('--verdict')) {
    const fichiers = args.slice(args.indexOf('--verdict') + 1).filter(a => !a.startsWith('--'));
    if (!fichiers.length) throw new RefusVerif('Carmin : --verdict attend au moins un relevé');
    const lignes = fichiers.flatMap(lireReleve), v = verdictCarmin(lignes);
    console.log(JSON.stringify({ donnees: lignes.find(l => l.donnees)?.donnees ?? null, parties: lignes.length, ...v, publication: publicationCarmin(lignes) }));
    return v.passe ? 0 : 1;
  }
  if (args.includes('--prochain')) {
    const fichiers = args.slice(args.indexOf('--prochain') + 1).filter(a => !a.startsWith('--'));
    const essais = fichiers.map(f => { const L = f.split('+').flatMap(lireReleve); return { donnees: L.find(l => l.donnees)?.donnees ?? DONNEES_BASE, verdict: verdictCarmin(L) }; });
    console.log(JSON.stringify(prochainEssai(essais)));
    return 0;
  }
  const variantes = val('--variante', 'complet').split(','), [a, b] = val('--graines', '1-10').split('-').map(Number);
  for (const v of variantes) if (!Object.hasOwn(VARIANTES, v)) throw new RefusVerif(`Carmin : variante ${v} (${Object.keys(VARIANTES).join(', ')})`);
  if (variantes.some(v => VARIANTES[v].automate === 'scripte')) scripteCarmin({});   // (refus avant toute partie)
  const donnees = { quantite: Number(val('--quantite', DONNEES_BASE.quantite)), plafond: Number(val('--plafond', DONNEES_BASE.plafond)), pasC2: Number(val('--pas-c2', DONNEES_BASE.pasC2)) };
  donneesEssai(lieuCarmin(), donnees);   // (refus avant toute partie)
  const sortie = val('--sortie', null), essai = val('--essai', null), duree = val('--duree', null);
  for (const variante of variantes) for (let g = a; g <= (b ?? a); g++) {
    const l = jouerCarmin({ graine: g, variante, donnees, duree: duree === null ? null : Number(duree) });
    if (essai !== null) l.essai = essai;
    if (sortie) appendFileSync(sortie, JSON.stringify(l) + '\n'); else console.log(JSON.stringify(l));
    const r = l.rondes[l.rondes.length - 1];
    console.error(`${variante} graine ${g} : ${l.issue.etat} (${l.issue.cause ?? '-'}) tic ${l.ticGagne ?? l.issue.tic} ; stock P ${l.stockFin.toFixed(1)} ; C1 ${r ? r.c1.toFixed(1) : '-'} C2 ${r ? r.c2.toFixed(1) : '-'} ; Citerne ${l.evenements.citerneActive ?? '-'} ; raids ${l.raids.length} ; ${l.secondes} s`);
  }
  return 0;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  try { process.exitCode = principal(process.argv.slice(2)); } catch (e) {
    if (e instanceof RefusVerif || e instanceof RangeError) { console.error(e.message); process.exitCode = 2; } else throw e;
  }
}
