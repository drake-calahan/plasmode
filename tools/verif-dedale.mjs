// PLASMODE v2 — le relevé et le verdict du Dédale (cahier du jalon 3, partie 4 § 3.5 « Lieu 9, Le dédale », § 5 « Lieu
// livré », § 8.1 ; critères J3-68, J3-70, J3-73, J3-74 ; lot L2, tâche 1 « relevé et données »). Sur le modèle de
// tools/verif-lampe.mjs (--variante, --essai, --verdict, --prochain).
//
//   nice -n 19 node tools/verif-dedale.mjs --variante complet[,naif,…] [--graines 1-10] [--essai nom] [--breche-c 70]
//        [--richesse-g3 20] [--relais 299|598|897] [--duree t] [--sortie f.jsonl]
//   node tools/verif-dedale.mjs --verdict f.jsonl [g.jsonl …]   (les critères dont les lignes sont là ; code 1 si l'un manque)
//   node tools/verif-dedale.mjs --prochain f1.jsonl f2.jsonl …   (les essais joués, dans l'ordre : le levier suivant)
//                                    (« f.jsonl+arene.jsonl » : un essai fait de deux relevés ; décision 115 e : aucun levier
//                                    quand le seuil 112 (e) tient)
//   node tools/verif-dedale.mjs --route f.jsonl [g.jsonl …]      (S1-17, graines 1 à 10 de complet et de route ; code 1 s'il manque)
//   node tools/verif-dedale.mjs --longueurs                       (L0 du départ pour chaque pas du levier 1, J3-60 (5))
//
// Le Dédale se joue seul, hors campagne, au porté neutre, sur les données de src/logique/lieux/dedale.json et les données
// de l'essai (DONNEES_BASE, puis les leviers 1 et 2 du § 3.5). Variantes :
//   complet       le Scripté et sa parade (politique-dedale.js), ses options par défaut, dont garde et dehors (décision
//                 115 a ; au lot L2D, l'outil les portait, décision 112 d) : J3-68 (graines 1 à 10), J3-70 (11 à 30),
//                 J3-74 (1 à 20) ;
//   sansDeplacer  le même Scripté, option sansDeplacer en plus (jamais de deplacerCoeur) : J3-73 (a), graines 1 à 20 ;
//   autoCoupe     le même Scripté, option autoCoupe en plus (à 3:00, couper à 40 cellules du front, cœur jamais déplacé) :
//                 J3-73 (b) ;
//   route         (sprint S1, tâche S1-2a1) le même Scripté, option route : une Route de 4 jalons posée au tic 0 à la place des
//                 Appels de chemin (politique-dedale.js) : S1-17, graines 1 à 10, contre `complet` (--route) ;
//   naif, aleatoire, inerte   les automates du J2 (src/jeu/automates/), sans changement : J3-70 ;
//   expert, novice            l'expert à l'horizon 10 et 1 (publiés, sans verdict ici : J3-76 et J3-77 sont des batteries).
// Le Scripté vient de la tâche 2 du lot L2 (src/interface/automates/politique-dedale.js, connu de
// tools/automates/scriptes.mjs sous « dedale ») ; si scriptes.mjs ne le connaissait pas, les trois variantes du Scripté
// seraient refusées (RefusVerif, code 2) en nommant la tâche ; un essai peut lui passer une fabrique `politique(options)`
// (un automate { avant(P), apres(P, evenements) }).
//
// Une ligne par partie : variante, graine, données de l'essai, l0 (plus court chemin à pied du cœur de départ au premier pas
// hors du disque de rayon 42, au tic 0), issue, tic de victoire (lieuGagne), tic de sortie (première évaluation, tic ≡ 0
// mod 10, où la cellule du cœur de départ est hors du disque), avancement final, score de lieu (§ 2.1, la fin lue dans
// les données du lieu, décision 76 b) ; le relevé du § 3.5 et de J3-68 :
//   avance       la plus grande avance du corps sur le chemin (l0 − L de la cellule du joueur la plus avancée, L du § 2.4,
//                longueursSortie), et le premier tic où elle atteint 100 pas (« le corps passe 100 pas sur le chemin ») ;
//   deplacer     tic de la première commande deplacerCoeur soumise (journal de la partie pour le Scripté ; dernière
//                décision, derniereDecision, pour les automates, qui soumettent hors du journal), tic du premier pas commandé
//                (coeurDeplace { cause: commande }), pas faits, commandes deplacerCoeur ;
//   tresor       le trésor S du cœur de départ à chaque fin de pouls (tic ≡ 0 mod 60, après le tic ≡ 59 ; null s'il est mort) ;
//   prelevement  le S prélevé par les cœurs du joueur pendant chaque pouls (cumul.coeur[0], trésor et Lobe compris, § 4 du
//                modèle ; crediterTresor) ;
//   traversee    J3-74 : du premier pas commandé à la sortie (ou au dernier tic joué), le S prélevé, la durée en secondes,
//                r = S/s, et le nombre de cœurs le plus haut pendant la fenêtre (coeursMax ; à 1, r est celui du seul cœur
//                de départ ; au-delà, cumul.coeur somme tous les cœurs du joueur : r est alors un majorant, `exact` faux) ;
//   coeurDepart  le plus grand dx² + dy² de sa cellule aux évaluations, le tic de sortie du disque (null s'il y est resté
//                à chaque évaluation, J3-73), le tic de sa mort ;
//   g3           le premier tic où G3 (gisement 3) est tenu (gisementTenu) : le levier 2 se lit « si r < 0,4 alors que le
//                corps tient G3 » ;
//   culsDeSac    (lot L2D, décision 112 e) b1 et b2 (gisements 1 et 2) : le premier tic d'une fin de pouls (tic ≡ 0 mod 60)
//                où le corps les tient, et s'il les tient à la dernière (b1Fin, b2Fin) ; plus `fin`, la fin du lieu ;
//   suiviCulsDeSac (lot L2, tâche 3) b1 et b2 : le tic où le joueur les atteint (gisementAtteint ; b1Atteint, b2Atteint)
//                et la première fin de pouls, après l'atteinte, où aucune de ses cellules n'est plus dessus (b1Rendu,
//                b2Rendu : le corps l'a quitté, par rendre, coupe ou mort).
//   anneau       (S1-17) sortie : le premier tic ≡ 0 mod 10 où une cellule du corps est à plus de RAYON_ANNEAU (43) cellules du centre
//                (hors de l'anneau extérieur ; mesure E6 du sprint S1), ou null ; appels : les commandes appeler et remplacer
//                soumises jusque-là (jusqu'à la fin sans sortie) ; refus : les refus du joueur jusque-là.
// Plus les commandes soumises par type (journal et décisions des automates), l'empreinte finale, la matière (écart relatif le plus grand, toutes les
// 10 tics) et la durée du calcul. Aucun état neuf : l'outil lit le monde après chaque tic.
//
// Verdict (verdictDedale) : il juge chaque critère dont toutes les lignes sont là, et exige celles de J3-68 :
//   J3-68  complet, graines 1 à 10 : victoire avant le tic 7 200 sur chacune ;
//   J3-74  complet, graines 1 à 20 : la moyenne de traversee.r ≥ 0,4 S/s (une partie sans pas commandé compte r = 0) ;
//   J3-73  (a) sansDeplacer et (b) autoCoupe, graines 1 à 20 : le cœur de départ reste dans le disque à chaque évaluation
//          (coeurDepart.sortie null) ; (c) les lignes de l'arène (tools/arene.mjs --lieu dedale --automate novice --fermer
//          deplacerCoeur), bras « prive », graines 1 à 20 : aucune victoire (la victoire est la première évaluation hors
//          du disque) ;
//   J3-70  complet, naif, aleatoire, inerte, graines 11 à 30 : le Scripté gagne ≥ 18 ; inerte ≤ aléatoire ≤ naïf ≤ Scripté
//          à une graine près ; l'inerte ne gagne aucune graine ; l'aléatoire perd ≥ 14 (la ligne de l'acte, « le naïf perd
//          ≥ 6 dans 4 lieux sur 6 », est publiée : detail.j370.naifPerd).
// Seuil d'adoption (seuilL2d, lot L2D, décision 112 e ; publié par --verdict sous `seuil112`), graines 1 à 10 : le Scripté
// complet gagne les 10 ; son tic de victoire médian est de 0,75 à 0,96 de la fin ; r moyen ≥ 0,4 S/s ; aucune sortie du cœur
// de départ sous sansDeplacer ni sous autoCoupe, aucune victoire du novice privé de deplacerCoeur (arène, bras privé) ; un
// cul-de-sac (b1 ou b2) tenu dans 5 parties au moins du Scripté complet.
// Publication (publicationDedale, lot L2, tâche 3 ; publiée par --verdict sous `publication`, sans verdict) : par plage de
// graines du Scripté complet, les culs-de-sac atteints, tenus, rendus et tenus à la fin, les tics de sortie, les rendre.
// Leviers (prochainEssai ; § 3.5, J3-68, J3-74 ; registre des recalages, tableau « Leviers ») : J3-68 ou J3-74 qui manque,
// ou le Scripté qui sort après 11:00 (tic 6 600), appelle le levier 1 (la brèche de l'anneau C glisse vers l'est de 2
// rangées, tant que L0 reste dans la borne de J3-60 (5), L0 adopté ± 3 depuis la décision 112 a, 148 à 154 pas : y 68 à
// 72, L0 150, puis y 66 à 70, L0 148), puis le levier 2 (G3 en richesse 2,5) si r < 0,4 alors que le corps tient G3, puis
// le levier 5 (décisions 108 b et 109 D1 : trois gisements relais sur le chemin ; au lieu depuis la décision 112 b, aux pas
// 41, 76 et 109, 598 S chacun ; le levier passe à 897 S), puis le levier 3 (prix du pas, règle : directeur ; décision
// 108 h : l'ordre 1, 2, 5, 3). J3-73 qui
// manque va au levier 4 (règle : directeur ; décision 38 du § 0.8, migrationBornee, adoptée sous la condition « si J3-73
// (c) manque »). Au plus 8 essais (J3-64 : « au plus 8 essais »).
import { readFileSync, appendFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { performance } from 'node:perf_hooks';
import { creerPartie, avancerPartie, evenements, etatPartie, empreintePartie, mondeDe, journal } from '../src/jeu/partie.js';
import { prendrePiochePassable } from './automates/pioche-passable.mjs';
import { creerExpert } from '../src/jeu/automates/expert.js';
import { creerNaif } from '../src/jeu/automates/naif.js';
import { creerAleatoire } from '../src/jeu/automates/aleatoire.js';
import { creerInerte } from '../src/jeu/automates/inerte.js';
import { chargerLieu } from '../src/logique/lieux/charger.js';
import { longueursSortie } from '../src/logique/lieux/objectifs-acte2.js';
import { goal } from '../src/logique/lieux/objectifs.js';
import { coeurDeDepart, gisementTenu } from '../src/logique/coeur.js';
import { matiere } from '../src/logique/monde.js';
import { SCRIPTES, creerScripteLieu } from './automates/scriptes.mjs';

/** Un refus de l'outil (variante dont l'automate n'existe pas encore, option inconnue) : code 2, sans pile. */
export class RefusVerif extends Error {}

/** Les graines de la livraison (J3-68), de la vérification (J3-70) et de la nécessité (J3-73, J3-74). */
export const GRAINES_LIVRAISON = Object.freeze([1, 10]);
export const GRAINES_VERIFICATION = Object.freeze([11, 30]);
export const GRAINES_NECESSITE = Object.freeze([1, 20]);
/** Le tic après lequel la sortie du Scripté appelle le levier 1 (§ 3.5 : « si le Scripté sort après 11:00 ») ; lu sur la
 * médiane des tics de sortie (décision 115 e ; forme d'avant : une seule sortie après ce tic suffisait). */
export const TIC_SORTIE_TARDIVE = 6600;
/** La borne de J3-60 (5) : L0 adopté ± 3 (décision 112 a ; L0 151), 148 à 154 pas. Forme d'avant : 150 à 158. */
export const L0_MIN = 148, L0_MAX = 154;
/** Les données de l'essai de base (dedale.json) : rangée haute de la brèche de l'anneau C (y0), richesse10 de G3, S par
 * relais du levier 5 (598 : les relais du lieu, décision 112 b ; forme d'avant : 0, aucun relais). */
export const DONNEES_BASE = Object.freeze({ brecheC: 70, richesseG3: 20, relais: 598 });
/** Les pas du levier 1 dans la borne de J3-60 (5) (y0 de la brèche C ; 70 est la base ; 66 depuis la décision 112 a). */
export const BRECHES_LEVIER_1 = Object.freeze([68, 66]);
/** Le levier 2 : G3 en richesse 2,5. */
export const RICHESSE_LEVIER_2 = 25;
/** Le levier 5 (décision 108 b) : S par relais, dans l'ordre essayé (comme b1 : rayon 2, parCellule 23, 46, 69 sur 13
 * cellules). */
export const RELAIS_LEVIER_5 = Object.freeze([299, 598, 897]);
/** Les relais du lieu (gisements 7 à 9 de dedale.json, décision 112 b) : [numéro, x, y], aux pas 41, 76 et 109 du plus
 * court chemin (couloirs B, A et l'arc de l'anneau C ; jamais dans un cul-de-sac ; disques libres de mur ; le chemin reste
 * de 151 pas). Forme d'avant (lot L2R, hors du lieu) : (55, 77), (37, 46), (92, 61), aux pas 40, 75 et 140. */
export const PLACES_RELAIS = Object.freeze([Object.freeze([7, 54, 77]), Object.freeze([8, 36, 45]), Object.freeze([9, 71, 32])]);
/** Au plus 8 essais (J3-64, « au plus 8 essais », repris par J3-68). */
export const ESSAIS_MAX = 8;
/** (S1-17) Le corps est sorti de l'anneau extérieur quand une de ses cellules est à plus de 43 cellules du centre (mesure E6) ; le
 * retard permis à la Route contre le Scripté (médianes) et ses Appels au plus. */
export const RAYON_ANNEAU = 43, RETARD_ROUTE = 0.05, APPELS_ROUTE = 4;
const G3 = 3, ANNEAU_C = 2, ZONE = Object.freeze({ cx: 62, cy: 62, rayon: 42 }), CULS_DE_SAC = Object.freeze([['b1', 1], ['b2', 2]]);
/** Le seuil d'adoption de la décision 112 (e) : la fenêtre du tic de victoire médian (fractions de la fin), r moyen, parties
 * du Scripté complet où un cul-de-sac est tenu, graines 1 à 10. */
export const FENETRE_L2D = Object.freeze([0.75, 0.96]), R_L2D = 0.4, CULS_DE_SAC_L2D = 5;

export const lieuDedale = () => JSON.parse(readFileSync(new URL('../src/logique/lieux/dedale.json', import.meta.url), 'utf8'));

// --------------------------------------------------------------------------------------------- données d'un essai

/**
 * Les données du Dédale pour un essai (copie de `lieu`) : la brèche de l'anneau C sur les rangées y0 à y0 + 4 (la base, 70,
 * ou un pas du levier 1), la richesse10 de G3 (20, ou 25 au levier 2), les S de chaque relais du levier 5 (une quantité de
 * RELAIS_LEVIER_5 : les gisements 7, 8 et 9 de PLACES_RELAIS, rayon 2, richesse 1,5, odorat 6, comme b1 ; leur parCellule
 * s'ils sont au lieu, sinon ajoutés). RangeError hors de ces valeurs.
 */
export function donneesEssai(lieu, donnees = DONNEES_BASE) {
  const { brecheC, richesseG3, relais } = { ...DONNEES_BASE, ...donnees };
  if (!(brecheC === DONNEES_BASE.brecheC || BRECHES_LEVIER_1.includes(brecheC))) {
    throw new RangeError(`Le dédale : brèche de l'anneau C à y ${brecheC} (la base ${DONNEES_BASE.brecheC}, ou un pas du levier 1 : ${BRECHES_LEVIER_1.join(', ')} ; plus à l'est, L0 sort de la borne de J3-60 (5), ${L0_MIN} à ${L0_MAX} pas)`);
  }
  if (!(richesseG3 === DONNEES_BASE.richesseG3 || richesseG3 === RICHESSE_LEVIER_2)) {
    throw new RangeError(`Le dédale : richesse10 de G3 ${richesseG3} (${DONNEES_BASE.richesseG3}, ou ${RICHESSE_LEVIER_2} au levier 2)`);
  }
  if (!(relais === DONNEES_BASE.relais || RELAIS_LEVIER_5.includes(relais))) {
    throw new RangeError(`Le dédale : relais de ${relais} S (${DONNEES_BASE.relais}, ou au levier 5 : ${RELAIS_LEVIER_5.join(', ')})`);
  }
  const d = structuredClone(lieu), b = d.murs.anneaux[ANNEAU_C].breches[0], g = d.gisements.find(x => x.numero === G3);
  b.y0 = brecheC; b.y1 = brecheC + 4; g.richesse10 = richesseG3;
  for (const [numero, x, y] of PLACES_RELAIS) {
    const r = d.gisements.find(x => x.numero === numero);
    if (r) r.parCellule = relais / 13; else d.gisements.push({ numero, x, y, rayon: 2, parCellule: relais / 13, richesse10: 15, odorat: 6 });
  }
  return d;
}

/** Les données d'un essai lues dans le lieu (la brèche C, la richesse de G3, les S d'un relais du levier 5). */
export function donneesDuLieu(lieu) {
  const r = lieu.gisements.find(x => x.numero === PLACES_RELAIS[0][0]);
  return { brecheC: lieu.murs.anneaux[ANNEAU_C].breches[0].y0, richesseG3: lieu.gisements.find(x => x.numero === G3).richesse10, relais: r ? Math.round(r.parCellule * 13) : 0 };
}

/** L0 : le plus court chemin à pied du départ au premier pas hors du disque (longueursSortie, sur la grille chargée). */
export function longueurDepart(lieu) {
  const m = chargerLieu(structuredClone(lieu), { graine: 1 });
  return longueursSortie(m, lieu.objectif.zone)[lieu.depart.y * m.L + lieu.depart.x];
}

// --------------------------------------------------------------------------------------------- une partie

/** Les variantes (voir l'en-tête). */
export const VARIANTES = Object.freeze({
  // (décision 115 a, lot L2, tâche 4 : garde et dehors sont les défauts de la politique, politique-dedale.js ; l'outil ne
  // les porte plus. Forme d'avant, lot L2D, décision 112 d : options { garde: true, dehors: true },
  // { sansDeplacer: true, garde: true, dehors: true }, { autoCoupe: true, garde: true, dehors: true } ; et avant L2D : {},
  // { sansDeplacer: true }, { autoCoupe: true })
  complet: { automate: 'scripte', options: {} },
  sansDeplacer: { automate: 'scripte', options: { sansDeplacer: true } },
  autoCoupe: { automate: 'scripte', options: { autoCoupe: true } },
  // (sprint S1, S1-17 ; tâche S1-2a1) le même Scripté, une Route de 4 jalons à la place des Appels de chemin
  route: { automate: 'scripte', options: { route: true } },
  naif: { automate: 'naif' }, aleatoire: { automate: 'aleatoire' }, inerte: { automate: 'inerte' },
  expert: { automate: 'expert', horizon: 10 }, novice: { automate: 'expert', horizon: 1 },
});

/** Le Scripté du Dédale (tâche 2 du lot L2) par tools/automates/scriptes.mjs ; RefusVerif tant qu'il n'y est pas. */
export function scripteDedale(options) {
  if (!SCRIPTES.includes('dedale')) throw new RefusVerif('Le dédale : le Scripté (src/interface/automates/politique-dedale.js, connu de tools/automates/scriptes.mjs) vient de la tâche 2 du lot L2 ; les variantes complet, sansDeplacer et autoCoupe attendent');
  return creerScripteLieu('dedale', options);
}

function automateDe(V, graine, politique) {
  switch (V.automate) {
    case 'scripte': return (politique ?? scripteDedale)(V.options);
    case 'expert': return creerExpert(1, { horizon: V.horizon });
    case 'naif': return creerNaif(1);
    case 'aleatoire': return creerAleatoire(1, { graine });
    default: return creerInerte();
  }
}

// (lot L2, tâche 3) une cellule de l'organisme `org` est-elle sur le gisement `numero` (numéro du monde) ?
function surGisement(monde, org, numero) {
  const f = monde.etat.gisements[numero], { L, H, gisement, proprio } = monde;
  for (let y = Math.max(1, f.y - f.rayon); y <= Math.min(H - 2, f.y + f.rayon); y++) for (let x = Math.max(1, f.x - f.rayon); x <= Math.min(L - 2, f.x + f.rayon); x++) {
    const i = y * L + x;
    if (gisement[i] === numero && proprio[i] === org.id) return true;
  }
  return false;
}

// une commande du joueur qui pose ou déplace un Appel (S1-17)
const estAppel = c => c !== null && typeof c === 'object' && (c.org === undefined || c.org === 1) && (c.type === 'appeler' || c.type === 'remplacer');
const hors = (i, L) => { const dx = i % L - ZONE.cx, dy = ((i / L) | 0) - ZONE.cy; return dx * dx + dy * dy; };

/**
 * Joue une partie du Dédale (le lieu seul, graine `graine`) par la variante `variante`, sur les données `donnees` de
 * l'essai (DONNEES_BASE par défaut ; `lieu` : d'autres données de départ, pour les essais), jusqu'à l'issue ou à la fin
 * du lieu + 10 tics (`duree` pour l'abréger) ; `politique` : la fabrique du Scripté (scripteDedale par défaut) ; `brut`
 * (lot L2D) : `lieu` est joué tel quel, sans les données d'essai (les variantes de la sonde, tools/sondes/dedale-l2.mjs).
 * Rend sa ligne (voir l'en-tête).
 */
export function jouerDedale({ graine, variante, donnees = DONNEES_BASE, lieu = null, duree = null, politique = null, brut = false }) {
  if (!(Number.isInteger(graine) && graine >= 1)) throw new RangeError(`Le dédale : graine ${graine} (un entier ≥ 1)`);
  if (!Object.hasOwn(VARIANTES, variante)) throw new RangeError(`Le dédale : variante ${variante} (${Object.keys(VARIANTES).join(', ')})`);
  const t0 = performance.now(), V = VARIANTES[variante];
  if (brut && lieu === null) throw new RangeError('Le dédale : brut sans lieu');
  const dn = { ...DONNEES_BASE, ...donnees }, source = brut ? structuredClone(lieu) : donneesEssai(lieu ?? lieuDedale(), dn);
  const fin = source.fin, tics = duree ?? fin + 10;
  if (!(Number.isInteger(tics) && tics >= 1)) throw new RangeError(`Le dédale : durée ${duree}`);
  const A = automateDe(V, graine, politique);
  const P = creerPartie(source, { graine }), monde = mondeDe(P), org = monde.organismes[1], L = monde.L;
  const ls = longueursSortie(monde, source.objectif.zone), H0 = coeurDeDepart(org), l0 = ls[H0.cellule];
  const m0 = Array.from(monde.brule, (_, k) => matiere(monde, k));
  let ecartMax = 0;
  const releverMatiere = () => { for (let k = 0; k < m0.length; k++) ecartMax = Math.max(ecartMax, Math.abs(matiere(monde, k) - m0[k]) / Math.max(1, Math.abs(m0[k]))); };
  const cumulCoeur = () => org.etat.cumul.coeur[0];
  let ticGagne = null, ticSortie = null, avanceMax = 0, tic100 = null, premierPas = null, pas = 0, ticTenuG3 = null;
  const culsDeSac = { b1: null, b2: null, b1Fin: false, b2Fin: false };
  // (lot L2, tâche 3) atteint : l'événement gisementAtteint du joueur (numéros du lieu) ; rendu : la première fin de pouls,
  // après l'atteinte, où aucune cellule du joueur n'est plus sur le gisement
  const suiviCulsDeSac = { b1Atteint: null, b2Atteint: null, b1Rendu: null, b2Rendu: null };
  let rayon2Max = hors(H0.cellule, L), mort = null, coeursMax = 0, prelevePas = null, coeursFenetre = 0, cumulSortie = null;
  const tresor = [], prelevement = [], commandes = {};
  const anneau = { sortie: null, appels: 0, refus: 0 }; let journalVu = 0;
  let premiereCommande = null, derniere = null;
  let cumulPouls = cumulCoeur();
  evenements(P);
  if (A.avant) A.avant(P);
  for (let t = 0; t < tics; t++) {
    if (avancerPartie(P, 1) === 0) break;
    const ev = evenements(P), tic = monde.tic;
    for (const e of ev) {
      if (e.type === 'lieuGagne' && ticGagne === null) ticGagne = e.tic;
      else if (e.type === 'gisementAtteint' && e.org === 1) {
        for (const [k, g] of CULS_DE_SAC) if (e.numero === g && suiviCulsDeSac[`${k}Atteint`] === null) suiviCulsDeSac[`${k}Atteint`] = e.tic;
      }
      else if (e.type === 'coeurDeplace' && e.org === 1 && e.cause === 'commande') {
        pas++;
        if (premierPas === null) { premierPas = e.tic; prelevePas = cumulCoeur(); }
      }
    }
    if (anneau.sortie === null) {
      for (const e of ev) if (e.type === 'refus' && e.org === 1) anneau.refus++;
      if (tic % 10 === 0) for (let a = 0; a < org.n; a++) if (hors(org.liste[a], L) > RAYON_ANNEAU * RAYON_ANNEAU) { anneau.sortie = tic; break; }
    }
    const H = coeurDeDepart(org), nc = org.etat.coeurs.length;
    if (nc > coeursMax) coeursMax = nc;
    if (premierPas !== null && ticSortie === null && nc > coeursFenetre) coeursFenetre = nc;
    if (H === null && mort === null) mort = tic - 1;
    if (tic % 10 === 0) {
      releverMatiere();
      if (H !== null) {
        const r2 = hors(H.cellule, L);
        if (r2 > rayon2Max) rayon2Max = r2;
        if (r2 > ZONE.rayon * ZONE.rayon && ticSortie === null) { ticSortie = tic; cumulSortie = cumulCoeur(); }
      }
      let meilleur = 0;
      for (let a = 0; a < org.n; a++) { const l = ls[org.liste[a]]; if (l >= 0 && l0 - l > meilleur) meilleur = l0 - l; }
      if (meilleur > avanceMax) avanceMax = meilleur;
      if (tic100 === null && meilleur >= 100) tic100 = tic;
      if (ticTenuG3 === null && org.n > 0 && gisementTenu(monde, org, G3 + 1)) ticTenuG3 = tic;
    }
    if (tic % 60 === 0) {
      // (lot L2D) b1 et b2, gisements 1 et 2 : gisementTenu lit le numéro de ligne + 1
      for (const [k, g] of CULS_DE_SAC) { const t = org.n > 0 && gisementTenu(monde, org, g + 1); if (t && culsDeSac[k] === null) culsDeSac[k] = tic; culsDeSac[`${k}Fin`] = t; }
      for (const [k, g] of CULS_DE_SAC) if (suiviCulsDeSac[`${k}Atteint`] !== null && suiviCulsDeSac[`${k}Rendu`] === null && !surGisement(monde, org, g + 1)) suiviCulsDeSac[`${k}Rendu`] = tic;
      const c = cumulCoeur();
      tresor.push(H === null ? null : H.tresor[0]); prelevement.push(c - cumulPouls); cumulPouls = c;
    }
    if (A.apres) A.apres(P, ev);
    if (anneau.sortie === null) { const J = journal(P); for (; journalVu < J.length; journalVu++) if (estAppel(J[journalVu].commande)) anneau.appels++; }
    // les automates (expert, naïf, aléatoire) soumettent par soumettreAutomate, hors du journal de la partie : leur
    // dernière décision est comptée ici, comme l'arène (tools/arene-acte2.mjs) ; le Scripté soumet au journal (plus bas)
    const dd = A.derniereDecision ?? null;
    if (dd !== null && dd !== derniere) {
      derniere = dd;
      const c = dd.commande;
      if (c !== null && typeof c === 'object') {
        commandes[c.type] = (commandes[c.type] ?? 0) + 1;
        if (c.type === 'deplacerCoeur' && premiereCommande === null) premiereCommande = dd.tic;
      }
    }
    // (J3-43, lot E3b : une pioche passable de l'acte II que l'automate n'a pas prise, la carte 0, inscrite au journal et
    // comptée plus bas ; automates/pioche-passable.mjs)
    prendrePiochePassable(P);
    const e = etatPartie(P);
    if (e.etat !== 'enCours') break;
  }
  releverMatiere();
  const e = etatPartie(P), dernier = monde.tic - 1;
  for (const j of journal(P)) {
    const c = j.commande;
    if (c === null || typeof c !== 'object' || (c.org !== undefined && c.org !== 1)) continue;
    commandes[c.type] = (commandes[c.type] ?? 0) + 1;
    if (c.type === 'deplacerCoeur' && (premiereCommande === null || j.tic < premiereCommande)) premiereCommande = j.tic;
  }
  let traversee = null;
  if (premierPas !== null) {
    // (lot L2R, D5 de lot-l2-2.md) la durée compte les tics du cumul : de premierPas + 1 (le tic où l'outil voit le pas et
    // lit prelevePas) au tic de la lecture finale (ticSortie, où cumulSortie est lu ; sans sortie, monde.tic = dernier + 1).
    // Forme d'avant : (finT − premierPas) / 10, un tic de trop à la sortie.
    const finT = ticSortie ?? dernier, finLecture = ticSortie ?? monde.tic, secondes = (finLecture - premierPas - 1) / 10, preleve = (cumulSortie ?? cumulCoeur()) - prelevePas;
    traversee = { debut: premierPas, fin: finT, preleve, secondes, r: secondes > 0 ? preleve / secondes : 0, coeursMax: coeursFenetre, exact: coeursFenetre <= 1 };
  }
  const avancement = goal(monde, 1).avancement;
  const ligne = {
    lieu: 'dedale', variante, graine, donnees: dn, tics: monde.tic, l0,
    issue: { etat: e.etat, cause: e.cause ?? null, tic: monde.etat.lieu.issue.tic ?? null }, ticGagne, ticSortie, avancement,
    score: scoreLieu({ ticGagne, avancement }, fin),
    avance: { max: avanceMax, tic100 }, anneau,
    deplacer: { premiereCommande, premierPas, pas, commandes: commandes.deplacerCoeur ?? 0 },
    tresor, prelevement, traversee,
    coeurDepart: { rayon2Max, sortie: ticSortie, mort }, coeursMax, g3: { ticTenu: ticTenuG3 }, culsDeSac, suiviCulsDeSac, fin,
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
  const L = lignes.filter(filtre), parGraine = new Map();
  for (const l of L) {
    if (l.graine < a || l.graine > b) continue;
    if (parGraine.has(l.graine)) throw new RangeError(`Le dédale : ${nom}, la graine ${l.graine} deux fois`);
    parGraine.set(l.graine, l);
  }
  const r = [];
  for (let g = a; g <= b; g++) { if (!parGraine.has(g)) return null; r.push(parGraine.get(g)); }
  return r;
}
const deVariante = v => l => l.lieu === 'dedale' && l.variante === v && l.bras === undefined;
const deArene = l => l.bras === 'prive' && l.lieu === 'dedale' && l.automate === 'novice' && l.fermer === 'deplacerCoeur';
const rDe = l => (l.traversee ? l.traversee.r : 0);

/**
 * Le verdict d'un ensemble de lignes (voir l'en-tête) : { passe, tient, juges, absents, manques, detail }. RangeError sans
 * les graines 1 à 10 du Scripté complet (J3-68), ou si une graine paraît deux fois dans une variante.
 */
export function verdictDedale(lignes) {
  const C10 = graines(lignes, deVariante('complet'), GRAINES_LIVRAISON, 'complet');
  if (C10 === null) throw new RangeError('Le dédale : il faut les graines 1 à 10 du Scripté complet (J3-68), une fois chacune');
  const tient = {}, detail = {}, absents = [];
  // J3-68
  const tv = C10.filter(gagne).map(l => l.ticGagne);
  tient.j368 = C10.every(l => gagne(l) && l.ticGagne < 7200);
  detail.j368 = {
    victoires: tv.length, n: C10.length, medianeTv: mediane(tv), maxTv: tv.length ? Math.max(...tv) : null,
    apres1100: C10.filter(l => gagne(l) && l.ticGagne > TIC_SORTIE_TARDIVE).length,
    rMoyen: somme(C10.map(rDe)) / C10.length, g3Tenu: C10.filter(l => l.g3 && l.g3.ticTenu !== null).length,
    tic100: mediane(C10.map(l => l.avance?.tic100).filter(x => x !== null && x !== undefined)),
    premierDeplacer: mediane(C10.map(l => l.deplacer?.premiereCommande).filter(x => x !== null && x !== undefined)),
  };
  // J3-74
  const C20 = graines(lignes, deVariante('complet'), GRAINES_NECESSITE, 'complet');
  if (C20 === null) absents.push('J3-74');
  else {
    const r = C20.map(rDe), moyenne = somme(r) / r.length;
    tient.j374 = moyenne >= 0.4 - 1e-12;
    detail.j374 = { moyenne, min: Math.min(...r), max: Math.max(...r), sansPas: C20.filter(l => !l.traversee).length, inexactes: C20.filter(l => l.traversee && !l.traversee.exact).length, n: r.length, seuil: 0.4 };
  }
  // J3-73 (a), (b), (c)
  for (const [cle, v] of [['j373a', 'sansDeplacer'], ['j373b', 'autoCoupe']]) {
    const L = graines(lignes, deVariante(v), GRAINES_NECESSITE, v);
    if (L === null) { absents.push(`J3-73 ${cle.slice(-1)}`); continue; }
    const sorties = L.filter(l => l.coeurDepart.sortie !== null || gagne(l));
    tient[cle] = sorties.length === 0;
    detail[cle] = { sorties: sorties.map(l => l.graine), n: L.length };
  }
  const A = graines(lignes, deArene, GRAINES_NECESSITE, 'arène, novice privé');
  if (A === null) absents.push('J3-73 c');
  else { const s = A.filter(l => l.gagne); tient.j373c = s.length === 0; detail.j373c = { sorties: s.map(l => l.graine), n: A.length }; }
  // J3-70
  const V = Object.fromEntries(['complet', 'naif', 'aleatoire', 'inerte'].map(v => [v, graines(lignes, deVariante(v), GRAINES_VERIFICATION, v)]));
  if (Object.values(V).some(x => x === null)) absents.push('J3-70');
  else {
    const v = Object.fromEntries(Object.entries(V).map(([k, L]) => [k, L.filter(gagne).length])), n = V.complet.length;
    const ordre = v.inerte <= v.aleatoire + 1 && v.aleatoire <= v.naif + 1 && v.naif <= v.complet + 1;
    tient.j370 = v.complet >= 18 && ordre && v.inerte === 0 && n - v.aleatoire >= 14;
    detail.j370 = { victoires: v, n, ordre, naifPerd: n - v.naif };
  }
  const NOMS = { j368: 'J3-68', j374: 'J3-74', j373a: 'J3-73 a', j373b: 'J3-73 b', j373c: 'J3-73 c', j370: 'J3-70' };
  const juges = Object.keys(tient).map(k => NOMS[k]), manques = Object.keys(tient).filter(k => !tient[k]).map(k => NOMS[k]);
  return { passe: manques.length === 0, tient, juges, absents, manques, detail };
}

/**
 * (Sprint S1, S1-17) La Route contre les Appels du Scripté, graines 1 à 10 des variantes `complet` et `route` : { tient, medianes (tic de
 * sortie de l'anneau extérieur ; une graine sans sortie compte pour Infinity), retard (part), appelsMax (de `route`), sorties, refus }.
 * Tient : retard ≤ RETARD_ROUTE et 4 Appels au plus sur chacune. RangeError sans ces lignes.
 */
export function verdictRoute(lignes) {
  const C = graines(lignes, deVariante('complet'), GRAINES_LIVRAISON, 'complet'), R = graines(lignes, deVariante('route'), GRAINES_LIVRAISON, 'route');
  if (C === null || R === null) throw new RangeError('Le dédale : il faut les graines 1 à 10 des variantes complet et route (S1-17), une fois chacune');
  const sortie = l => l.anneau.sortie ?? Infinity, medianes = { complet: mediane(C.map(sortie)), route: mediane(R.map(sortie)) };
  const retard = medianes.route / medianes.complet - 1, appelsMax = Math.max(...R.map(l => l.anneau.appels));
  const sorties = { complet: C.map(l => l.anneau.sortie), route: R.map(l => l.anneau.sortie) }, victoires = { complet: C.filter(gagne).length, route: R.filter(gagne).length };
  return { tient: medianes.route <= medianes.complet * (1 + RETARD_ROUTE) && appelsMax <= APPELS_ROUTE, medianes, retard, appelsMax, sorties, appels: { complet: C.map(l => l.anneau.appels), route: R.map(l => l.anneau.appels) }, refus: R.map(l => l.anneau.refus), victoires };
}

/**
 * Le seuil d'adoption d'une variante du Dédale (décision 112 e ; voir l'en-tête), sur les graines 1 à 10 : { tient (null si
 * une variante manque), conditions : { victoires, fenetre, r, sansDeplacer, autoCoupe, novice, culsDeSac } (chacune
 * { valeur, tient }), absents }. RangeError sans les graines 1 à 10 du Scripté complet.
 */
export function seuilL2d(lignes) {
  const C = graines(lignes, deVariante('complet'), GRAINES_LIVRAISON, 'complet');
  if (C === null) throw new RangeError('Le dédale : il faut les graines 1 à 10 du Scripté complet (décision 112 e)');
  const fin = C[0].fin ?? 7200, tv = C.filter(l => gagne(l) && l.ticGagne < fin).map(l => l.ticGagne), conditions = {}, absents = [];
  conditions.victoires = { valeur: tv.length, tient: tv.length === C.length };
  const fm = tv.length ? mediane(tv) / fin : null;
  conditions.fenetre = { valeur: fm, tient: fm !== null && fm >= FENETRE_L2D[0] - 1e-12 && fm <= FENETRE_L2D[1] + 1e-12 };
  const r = somme(C.map(rDe)) / C.length;
  conditions.r = { valeur: r, tient: r >= R_L2D - 1e-12 };
  for (const v of ['sansDeplacer', 'autoCoupe']) {
    const L = graines(lignes, deVariante(v), GRAINES_LIVRAISON, v);
    if (L === null) { absents.push(v); conditions[v] = { valeur: null, tient: null }; continue; }
    const s = L.filter(l => l.coeurDepart.sortie !== null || gagne(l)).map(l => l.graine);
    conditions[v] = { valeur: s, tient: s.length === 0 };
  }
  const A = graines(lignes, deArene, GRAINES_LIVRAISON, 'arène, novice privé');
  if (A === null) { absents.push('novice'); conditions.novice = { valeur: null, tient: null }; } else { const s = A.filter(l => l.gagne).map(l => l.graine); conditions.novice = { valeur: s, tient: s.length === 0 }; }
  const cds = C.filter(l => l.culsDeSac && (l.culsDeSac.b1 !== null || l.culsDeSac.b2 !== null)).length;
  conditions.culsDeSac = { valeur: cds, tient: cds >= CULS_DE_SAC_L2D };
  const t = Object.values(conditions).map(c => c.tient);
  return { tient: t.includes(false) ? false : t.includes(null) ? null : true, conditions, absents };
}

/**
 * (Lot L2, tâche 3) La publication de la vérification, sans verdict : sur les parties du Scripté complet, pour chaque plage
 * de graines entière (livraison 1 à 10, nécessité 1 à 20, vérification 11 à 30 ; une plage dont une graine manque n'est
 * pas publiée) : { n, culsDeSac : { b1, b2 : { atteints, tenus, rendus, tenusFin }, parties (un cul-de-sac atteint, puis
 * rendu ou tenu), suivies (les lignes qui portent suiviCulsDeSac) }, sorties : { tics ([graine, tic de victoire ou null]),
 * victoires, mediane, min, max }, rendre (la somme des commandes rendre) }.
 */
export function publicationDedale(lignes) {
  const plages = { livraison: GRAINES_LIVRAISON, necessite: GRAINES_NECESSITE, verification: GRAINES_VERIFICATION }, p = {};
  for (const [nom, plage] of Object.entries(plages)) {
    const C = graines(lignes, deVariante('complet'), plage, 'complet');
    if (C === null) continue;
    const cds = {}, suivi = l => l.suiviCulsDeSac ?? null;
    for (const k of ['b1', 'b2']) {
      cds[k] = {
        atteints: C.filter(l => suivi(l)?.[`${k}Atteint`] != null).length,
        tenus: C.filter(l => l.culsDeSac?.[k] != null).length,
        rendus: C.filter(l => suivi(l)?.[`${k}Rendu`] != null).length,
        tenusFin: C.filter(l => l.culsDeSac?.[`${k}Fin`] === true).length,
      };
    }
    cds.parties = C.filter(l => ['b1', 'b2'].some(k => suivi(l)?.[`${k}Atteint`] != null && (suivi(l)[`${k}Rendu`] != null || l.culsDeSac?.[k] != null))).length;
    cds.suivies = C.filter(l => suivi(l) !== null).length;
    const tv = C.filter(gagne).map(l => l.ticGagne);
    p[nom] = {
      n: C.length, culsDeSac: cds,
      sorties: { tics: C.map(l => [l.graine, gagne(l) ? l.ticGagne : null]), victoires: tv.length, mediane: mediane(tv), min: tv.length ? Math.min(...tv) : null, max: tv.length ? Math.max(...tv) : null },
      rendre: C.reduce((s, l) => s + (l.commandes?.rendre ?? 0), 0),
    };
  }
  return p;
}

// --------------------------------------------------------------------------------------------- leviers

const memesDonnees = (a, b) => a.brecheC === b.brecheC && a.richesseG3 === b.richesseG3 && a.relais === b.relais;

/**
 * Le levier suivant (voir l'en-tête), d'après les essais joués dans l'ordre ([{ donnees, verdict, seuil }] ; `seuil` :
 * seuilL2d des mêmes lignes, ou absent). Rend { action : 'tenu' | 'essai' | 'echec' | 'directeur', levier, donnees,
 * raison }. Décision 115 (e) : « sort après 11:00 » se lit sur le tic de sortie médian des graines 1 à 10 (forme d'avant :
 * une sortie après 11:00 suffisait) ; quand le seuil 112 (e) tient, aucun levier n'est proposé — tenu si aucun critère jugé
 * ne manque, au directeur sinon (Choix de L2-4 : la décision ne dit pas l'issue d'un critère qui manque sous le seuil tenu).
 */
export function prochainEssai(essais) {
  const dernier = essais[essais.length - 1], v = dernier.verdict, t = v.tient, d = { ...DONNEES_BASE, ...dernier.donnees };
  const manque = Object.keys(t).filter(k => t[k] === false);
  const med = v.detail?.j368?.medianeTv ?? null, tard = med !== null && med > TIC_SORTIE_TARDIVE;
  if (dernier.seuil?.tient === true) {
    if (manque.length === 0) return { action: 'tenu', raison: `seuil 112 (e) tenu, aucun levier (décision 115 e) ; tiennent : ${v.juges.join(', ')}` };
    return { action: 'directeur', raison: `seuil 112 (e) tenu, aucun levier (décision 115 e) ; manque : ${manque.map(k => ({ j368: 'J3-68', j374: 'J3-74', j370: 'J3-70' }[k] ?? `J3-73 ${k.slice(-1)}`)).join(', ')}` };
  }
  if (manque.length === 0 && !tard) return { action: 'tenu', raison: `tiennent : ${v.juges.join(', ')}` };
  const n373 = manque.filter(k => k.startsWith('j373'));
  if (n373.length > 0) {
    return { action: 'directeur', levier: '4 (directeur)', raison: `${n373.map(k => `J3-73 ${k.slice(-1)}`).join(', ')} manque : le défi se contourne ; levier 4, règle du lieu (la migration de faim du cœur de départ bornée au disque, migrationBornee, décision 38 du § 0.8, adoptée « seulement si J3-73 (c) manque »), à coder par décision, sans donnée à changer` };
  }
  if (essais.length >= ESSAIS_MAX) return { action: 'directeur', raison: `borne de ${ESSAIS_MAX} essais atteinte` };
  const joue = c => essais.some(e => memesDonnees({ ...DONNEES_BASE, ...e.donnees }, c));
  const pourquoi = [...manque.map(k => ({ j368: 'J3-68', j374: 'J3-74', j370: 'J3-70' }[k] ?? k)), ...(tard ? ['sortie médiane après 11:00'] : [])].join(', ');
  const suivante = BRECHES_LEVIER_1.find(y => y < d.brecheC);
  if (suivante !== undefined) {
    const c = { ...d, brecheC: suivante };
    if (joue(c)) return { action: 'echec', raison: `${pourquoi} : levier 1, valeur déjà jouée` };
    return { action: 'essai', levier: '1', donnees: c, raison: `${pourquoi} : la brèche de l'anneau C glisse vers l'est, y ${suivante} à ${suivante + 4}` };
  }
  const r = v.detail?.j374?.moyenne ?? v.detail?.j368?.rMoyen ?? 0, g3 = (v.detail?.j368?.g3Tenu ?? 0) >= Math.ceil((v.detail?.j368?.n ?? 10) / 2);
  if (d.richesseG3 < RICHESSE_LEVIER_2 && r < 0.4 && g3) {
    const c = { ...d, richesseG3: RICHESSE_LEVIER_2 };
    if (joue(c)) return { action: 'echec', raison: `${pourquoi} : levier 2, valeur déjà jouée` };
    return { action: 'essai', levier: '2', donnees: c, raison: `${pourquoi} (r ${r.toFixed(3)} < 0,4, G3 tenu) : G3 en richesse 2,5` };
  }
  const q = RELAIS_LEVIER_5.find(x => x > d.relais);
  if (q !== undefined) {
    const c = { ...d, relais: q };
    if (joue(c)) return { action: 'echec', raison: `${pourquoi} : levier 5, valeur déjà jouée` };
    return { action: 'essai', levier: '5', donnees: c, raison: `${pourquoi} : les trois relais du chemin (pas 41, 76, 109), ${q} S chacun` };
  }
  return { action: 'directeur', levier: '3 (directeur)', raison: `${pourquoi} après les leviers de données : levier 3, le prix d'un pas du cœur de 2 S à 1,5 S (règle, PRIX_PAS_COEUR de coeur.js)` };
}

// --------------------------------------------------------------------------------------------- ligne de commande

/** Lit les lignes d'un relevé JSONL (l'en-tête et le résumé de l'arène sont sautés). */
export const lireReleve = f => readFileSync(f, 'utf8').split('\n').filter(x => x.trim()).map(x => JSON.parse(x)).filter(l => !l.entete && !l.resume);

function principal(args) {
  const val = (n, d) => { const k = args.indexOf(n); return k >= 0 ? args[k + 1] : d; };
  const connues = ['--variante', '--graines', '--essai', '--breche-c', '--richesse-g3', '--relais', '--duree', '--sortie', '--verdict', '--prochain', '--longueurs', '--route'];
  for (const a of args) if (a.startsWith('--') && !connues.includes(a)) throw new RefusVerif(`Le dédale : option inconnue ${a} (${connues.join(', ')})`);
  if (args.includes('--longueurs')) {
    for (const y of [DONNEES_BASE.brecheC, ...BRECHES_LEVIER_1]) console.log(JSON.stringify({ brecheC: y, l0: longueurDepart(donneesEssai(lieuDedale(), { brecheC: y })) }));
    return 0;
  }
  if (args.includes('--verdict')) {
    const fichiers = args.slice(args.indexOf('--verdict') + 1).filter(a => !a.startsWith('--'));
    if (!fichiers.length) throw new RefusVerif('Le dédale : --verdict attend au moins un relevé');
    const lignes = fichiers.flatMap(lireReleve), v = verdictDedale(lignes);
    console.log(JSON.stringify({ donnees: lignes.find(l => l.donnees)?.donnees ?? null, parties: lignes.length, ...v, seuil112: seuilL2d(lignes), publication: publicationDedale(lignes) }));
    return v.passe ? 0 : 1;
  }
  if (args.includes('--route')) {
    const v = verdictRoute(args.slice(args.indexOf('--route') + 1).filter(a => !a.startsWith('--')).flatMap(lireReleve));
    console.log(JSON.stringify(v));
    return v.tient ? 0 : 1;
  }
  if (args.includes('--prochain')) {
    const fichiers = args.slice(args.indexOf('--prochain') + 1).filter(a => !a.startsWith('--'));
    // (décision 115 e) le seuil 112 (e) de chaque essai, lu sur ses lignes ; « a.jsonl+b.jsonl » est un seul essai fait des
    // deux relevés (les parties du Scripté et les lignes de l'arène du novice privé, J3-73 c, que le seuil lit aussi)
    const essais = fichiers.map(f => { const L = f.split('+').flatMap(lireReleve); return { donnees: L.find(l => l.donnees)?.donnees ?? DONNEES_BASE, verdict: verdictDedale(L), seuil: seuilL2d(L) }; });
    console.log(JSON.stringify(prochainEssai(essais)));
    return 0;
  }
  const variantes = val('--variante', 'complet').split(','), [a, b] = val('--graines', '1-10').split('-').map(Number);
  for (const v of variantes) if (!Object.hasOwn(VARIANTES, v)) throw new RefusVerif(`Le dédale : variante ${v} (${Object.keys(VARIANTES).join(', ')})`);
  if (variantes.some(v => VARIANTES[v].automate === 'scripte')) scripteDedale({});   // (refus avant toute partie)
  const donnees = { brecheC: Number(val('--breche-c', DONNEES_BASE.brecheC)), richesseG3: Number(val('--richesse-g3', DONNEES_BASE.richesseG3)), relais: Number(val('--relais', DONNEES_BASE.relais)) };
  const sortie = val('--sortie', null), essai = val('--essai', null), duree = val('--duree', null);
  for (const variante of variantes) for (let g = a; g <= (b ?? a); g++) {
    const l = jouerDedale({ graine: g, variante, donnees, duree: duree === null ? null : Number(duree) });
    if (essai !== null) l.essai = essai;
    if (sortie) appendFileSync(sortie, JSON.stringify(l) + '\n'); else console.log(JSON.stringify(l));
    console.error(`${variante} graine ${g} : ${l.issue.etat} (${l.issue.cause ?? '-'}) tic ${l.ticGagne ?? l.issue.tic} ; avance ${l.avance.max}/${l.l0} ; pas ${l.deplacer.pas} ; r ${l.traversee ? l.traversee.r.toFixed(3) : '-'} ; ${l.secondes} s`);
  }
  return 0;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  try { process.exitCode = principal(process.argv.slice(2)); } catch (e) {
    if (e instanceof RefusVerif || e instanceof RangeError) { console.error(e.message); process.exitCode = 2; } else throw e;
  }
}
