// PLASMODE v2 — l'arène du jalon 2 (cahier du jalon 2, § 2.1, § 2.2, § 2.3 E ; § 7.7, tâches 8 et 9 du lot L ; § 0.25,
// décision 90 g). Elle joue les parties des critères d'arène des lieux de l'acte I sous Node, par partie.js et les
// automates du § 2.2 (inerte, Scripté de chaque lieu, expert, novice, automate à l'écran), écrit une ligne JSON par partie
// et réunit des tranches de graines en appliquant la règle D13 (tools/arene.mjs : wilson, regleD13).
//
//   nice -n 19 node tools/arene.mjs --critere J2-nn --lieu <lieu> --variante <variante> [--graines a-b] [--duree t]
//        [--sortie f.jsonl]
//   node tools/arene.mjs --agreger f1.jsonl f2.jsonl ...    (les lignes du J2 vont à agregerJ2)
//
// Critères (variantes par lieu : CRITERES_J2[c].variantes(lieu)) :
//   J2-39  inerte, lieux 2 à 4, graines 1 à 10 : défaite sur chaque graine ;
//   J2-38  Scripté, lieux 2 à 4 (graines 1 à 10 pour le seuil, 1 à 100 publiées) ; ses parties portent aussi J2-40 (les
//          instants de la chronique de chaque lieu, première occurrence) et les lignes de J2-41 qui se lisent sur le
//          Scripté complet (Le détour : repu, F3 tenu ; Premier contact : Traiter ; le pont d'Azur dans la brèche à 4:00
//          reste relevé, sa ligne est retirée par la décision 64 e du J3) ;
//   J2-40  lu sur les parties de J2-38 (joueAvec ; méthode de J3-80 depuis la décision 64 d du J3) ;
//   J2-41  les variantes de la table de nécessité : Premier contact, l'expert sans Trancher (Le détour sans Poussée et au
//          cran bloqué sur Calme sont retirés par la décision 66 du J3) ; La lampe, Curiosité forcée à 1 et à 0, la ruée, avance au tic 5 400 et le Scripté
//          complet (par tools/verif-lampe.mjs, jouerLampe, l'outil de la décision 89) ;
//   J2-32  novice et expert, les 4 lieux ;
//   J2-33  le novice privé de la notion, sur le lieu qui l'introduit (ABLATIONS) ;
//   J2-36  l'automate à l'écran (tools/arene-ecran.mjs, partieEcranJ2, profil paysage), les 4 lieux.
//
// La ligne d'une partie (§ 2.1) : { critere, lieu, automate, variante, graine, duree, issue { etat, cause, tic }, gagne,
// ticGagne, avancement, score (score de lieu, § 2.1 ; 0,999 au plus sans victoire, décision 77 c), cellules, empreinte,
// temps (s), ... mesures du critère }. Une partie s'arrête à son issue (gagné ou perdu) ou à `duree` (la fin datée du lieu
// + 10 par défaut) : aucune mesure des critères joués ici ne lit l'état après l'issue (voir docs/v2/j2/batteries.md,
// écarts). Aucun état neuf : l'arène lit le monde après chaque tic et joue les automates hors du tic.
import { readFileSync } from 'node:fs';
import { performance } from 'node:perf_hooks';
import {
  creerPartie, avancerPartie, evenements, etatPartie, empreintePartie, mondeDe, instantanePartie, restaurerPartie,
  soumettreJoueur, soumettreAutomate,
} from '../src/jeu/partie.js';
import { creerExpert, evaluerExpert, choisirExpert } from '../src/jeu/automates/expert.js';
import { goal } from '../src/logique/lieux/objectifs.js';
import { MERCI } from '../src/logique/traiter.js';
import { creerScripteLieu } from './automates/scriptes.mjs';
import { sansS1 } from './moteurs/lieux-s1.js';
import { wilson, regleD13 } from './arene.mjs';

/** Les données d'un lieu de l'acte I (src/logique/lieux/<nom>.json), copie neuve. */
export const lireLieu = nom => JSON.parse(readFileSync(new URL(`../src/logique/lieux/${nom}.json`, import.meta.url), 'utf8'));
const FINS = Object.fromEntries(['eveil', 'detour', 'contact', 'lampe'].map(n => [n, lireLieu(n).fin]));

// ------------------------------------------------------------------------------------------------ score et règle D13

/** Le score de lieu (§ 2.1) : 1 + (fin − t_v)/fin pour une victoire, sinon l'avancement borné à 0,999 (décision 77 c). */
export function scoreLieu({ gagne, ticGagne, fin, avancement }) {
  if (gagne && ticGagne !== null && ticGagne !== undefined) return 1 + Math.max(0, fin - ticGagne) / fin;   // (décision 262 : gagné après 0:00, par une merci qui retenait la fin)
  return Math.min(avancement ?? 0, 0.999);
}

/**
 * La règle D13 sur une bande [bas, haut] (J2-32 : novice entre 50 % et 80 %) : passe si l'intervalle de Wilson est
 * entièrement dans la bande, échoue s'il est entièrement au-dessous de bas ou au-dessus de haut ; sinon porter à max, et à
 * max tirages la décision se prend sur l'estimation.
 */
export function regleBande(k, n, bas, haut, { max = 240 } = {}) {
  const intervalle = wilson(k, n), estimation = n ? k / n : 0;
  let decision;
  if (intervalle[0] >= bas && intervalle[1] <= haut) decision = 'passe';
  else if (intervalle[1] < bas || intervalle[0] > haut) decision = 'echoue';
  else if (n < max) decision = `porter a ${max}`;
  else decision = estimation >= bas && estimation <= haut ? 'passe' : 'echoue';
  return { k, n, bande: [bas, haut], estimation, intervalle, decision };
}

// ------------------------------------------------------------------------------------------------ une partie

/** Les commandes de chaque notion dont un automate peut être privé (§ 3.4). */
export const COMMANDES_NOTION = Object.freeze({ appel: ['appeler', 'remplacer'], poussee: ['pousser'], coupe: ['couper'], morsure: ['mordre'], traiter: ['traiter'] });

/**
 * L'expert privé de notions (J2-33, J2-41) : la décision de creerExpert (expert.js) à l'identique, sur la liste évaluée
 * dont on retire les candidats des commandes de ces notions. La notion n'est pas fermée dans le lieu : le chargeur refuse
 * une notion de rivale fermée (Azur coupe et mord à Premier contact), et la fermer pour tous changerait la rivale ; elle
 * est fermée pour le joueur seul, par son automate.
 */
export function creerExpertPrive(horizon, fermees) {
  const interdits = fermees.flatMap(n => COMMANDES_NOTION[n] ?? []), ex = { nom: 'expert', derniereDecision: null, avant() {} };
  ex.apres = P => {
    const monde = mondeDe(P), tic = monde.tic;
    if (tic === 0 || tic % 60 !== 0) return;
    if (ex.derniereDecision !== null && ex.derniereDecision.tic === tic) return;
    const e = etatPartie(P);
    if (e.etat !== 'enCours' || e.pioche) return;
    const liste = evaluerExpert(monde, 1, { horizon }).filter(c => c.commande === null || !interdits.includes(c.commande.type));
    const c = liste[choisirExpert(liste)];
    const commande = c.sansJeton !== undefined ? { type: 'rappeler', org: 1, epingle: c.sansJeton } : c.commande;
    ex.derniereDecision = { tic, commande };
    if (commande !== null) soumettreAutomate(P, 1, commande);
  };
  return ex;
}

/**
 * Joue le lieu `lieu` à la graine `graine` : automate 'inerte' | 'scripte' (options de la politique) | 'expert' (horizon
 * 10) | 'novice' (horizon 1) ; `fermees` : notions dont le joueur est privé (le Scripté : retirées du lieu, qui n'a pas de
 * rivale là où il en est privé ; l'expert et le novice : creerExpertPrive) ; `reglagesForces` (partie.js) ;
 * `suivre(P, ev, t)` après chaque tic. S'arrête à l'issue ou à `duree` tics. Rend { P, ticGagne, temps }. `avantS1` (sprint S1,
 * lot S1-1a) : les données du lieu sans celles du sprint S1 (sansS1), celles des relevés du J2 et du J3.
 */
export function jouerLieu({ lieu, graine, automate, options = {}, fermees = [], reglagesForces, duree = null, suivre = null, avantS1 = false }) {
  const t0 = performance.now(), source = avantS1 ? sansS1(lireLieu(lieu)) : lireLieu(lieu), expert = automate === 'expert' || automate === 'novice';
  if (fermees.length && !expert) {
    if ((source.rivales ?? []).some(r => r.notions.some(n => fermees.includes(n)))) throw new RangeError(`arène J2 : ${fermees.join(', ')} fermée à ${lieu}, où une rivale s'en sert`);
    source.notions = source.notions.filter(n => !fermees.includes(n));
    if (Array.isArray(source.ordres)) source.ordres = source.ordres.filter(n => !fermees.includes(n));   // (S1, § 2.6)
  }
  const P = creerPartie(source, { graine, reglagesForces }), H = automate === 'novice' ? 1 : 10;
  const A = automate === 'scripte' ? creerScripteLieu(lieu, options)
    : expert ? (fermees.length ? creerExpertPrive(H, fermees) : creerExpert(1, { horizon: H, ...options }))
      : automate === 'inerte' ? null : (() => { throw new RangeError(`arène J2 : automate « ${automate} »`); })();
  const fin = duree ?? source.fin + MERCI.duree + 10;   // (décision 262 : une merci ouverte à 0:00 retient la fin, jusqu'à sa propre fin)
  let ticGagne = null;
  evenements(P);
  if (A !== null) A.avant(P);
  for (let t = 0; t < fin; t++) {
    if (avancerPartie(P, 1) === 0) break;   // (pioche ouverte : elle s'ouvre avec la victoire, l'issue est déjà là)
    const ev = evenements(P);
    for (const e of ev) if (e.type === 'lieuGagne' && ticGagne === null) ticGagne = e.tic;
    if (suivre !== null) suivre(P, ev, t);
    if (A !== null) A.apres(P, ev);
    if (etatPartie(P).etat !== 'enCours') break;
  }
  return { P, source, ticGagne, temps: (performance.now() - t0) / 1000 };
}

// la ligne commune d'une partie (§ 2.1)
function ligneDe({ critere, lieu, automate, variante, graine, duree }, { P, ticGagne, temps }) {
  const e = etatPartie(P), monde = mondeDe(P), avancement = goal(monde, 1).avancement, gagne = e.etat === 'gagne';
  return {
    critere, lieu, automate, variante, graine, duree, issue: { etat: e.etat, cause: e.cause ?? null, tic: e.tic }, gagne, ticGagne,
    avancement: +avancement.toFixed(4), score: +scoreLieu({ gagne, ticGagne, fin: FINS[lieu], avancement }).toFixed(4),
    cellules: monde.organismes[1].n, empreinte: empreintePartie(P), temps: +temps.toFixed(2),
  };
}

// ------------------------------------------------------------------------------------------------ chroniques (J2-40)

const struct = (type, classe = null) => e => e.type === 'structure' && e.org === 1 && e.structure === type
  && (e.genre === 'premier' || e.genre === 'naissance') && (classe === null || e.classe === classe);
/**
 * (J2-38, J2-41) Une victoire du Détour aux tics que la règle permet : de 5 600, vingt secondes tenues après la dernière coupe (décision 226 a), à 6 290, la fin de la dernière fenêtre (décision 87 c ;
 * avant 226 a, seul instant possible).
 */
export const gagneDetour = l => l.ticGagne >= 5600 && l.ticGagne <= 6290;
/**
 * Les « Événements mesurés » de chaque chronique (§ 4.3, § 4.4, § 4.5) : instant de la chronique (tics), filtre, rang
 * d'occurrence (la 2e annonce du prélèvement à 6:00, la 2e intervention à 9:00). Une structure « genre 2, type X » est lue
 * comme l'apparition d'une structure de ce type (genre premier ou naissance : la première d'un type est publiée « premier »).
 * La victoire du Détour est datée au tic 5 600, le plus tôt possible depuis la décision 226 a (6 290, seul instant possible, à la décision 87 c ; la chronique écrit 5 510).
 */
export const CHRONIQUES = Object.freeze({
  detour: [
    { nom: 'gisementRevele F1', t: 240, f: e => e.type === 'gisementRevele' && e.gisement === 1 && e.org === 1 },
    { nom: 'structure Delta', t: 240, f: struct('delta') },
    { nom: 'premierTronc', t: 660, f: e => e.type === 'premierTronc' && e.org === 1 },
    { nom: 'annonce prelevement', t: 1800, f: e => e.type === 'annonce' && e.genre === 1 },
    { nom: 'gisementEpuise F0', t: 2100, f: e => e.type === 'gisementEpuise' && e.gisement === 0 },
    { nom: 'coeurAffame', t: 2100, f: e => e.type === 'coeurAffame' && e.org === 1 },
    { nom: 'coeurRepu', t: 2800, f: e => e.type === 'coeurRepu' && e.org === 1 },
    { nom: 'structure boucle anneau', t: 3200, f: struct('boucle', 'anneau') },
    { nom: 'intervention prelevement', t: 3600, f: e => e.type === 'intervention' && e.genre === 1 },
    { nom: 'annonce prelevement 2', t: 3600, f: e => e.type === 'annonce' && e.genre === 1, rang: 2 },
    { nom: 'structure Fourche', t: 4200, f: struct('fourche') },
    { nom: 'gisementEpuise F1', t: 4800, f: e => e.type === 'gisementEpuise' && e.gisement === 1 },
    { nom: 'structure Veine en declin', t: 4800, f: struct('declin') },
    { nom: 'intervention prelevement 2', t: 5400, f: e => e.type === 'intervention' && e.genre === 1, rang: 2 },
    { nom: 'lieuGagne', t: 5600, f: e => e.type === 'lieuGagne' },
  ],
  contact: [
    { nom: 'gisementAtteint F1', t: 300, f: e => e.type === 'gisementAtteint' && e.gisement === 1 && e.org === 1 },
    { nom: 'contactNoue', t: 1200, f: e => e.type === 'contactNoue' && ((e.org === 1 && e.autre === 2) || (e.org === 2 && e.autre === 1)) },
    { nom: 'telegraphe morsure Azur', t: 1800, f: e => e.type === 'telegraphe' && e.org === 2 && e.genre === 4 },
    { nom: 'entaille Azur', t: 2400, f: e => e.type === 'entaille' && e.org === 2 },
    { nom: 'coupe Azur', t: 2700, f: e => e.type === 'coupe' && e.org === 2 && e.attaquant === 1 },
    { nom: 'delie Azur', t: 2700, f: e => e.type === 'delie' && e.org === 2 },
    { nom: 'coeurAMerci', t: 4800, f: e => e.type === 'coeurAMerci' && e.coeur === 0 && e.org === 2 && e.attaquant === 1 },
    { nom: 'devore ou epargne', t: 4800, f: e => (e.type === 'devore' || e.type === 'epargne') && e.org === 2 },
    { nom: 'marque 5 ou 17', t: 4800, f: e => e.type === 'marque' && (e.fait === 5 || e.fait === 17) },
    { nom: 'lieuGagne', t: 4800, f: e => e.type === 'lieuGagne' },
  ],
  lampe: [
    { nom: 'gisementRevele F1', t: 600, f: e => e.type === 'gisementRevele' && e.gisement === 1 && e.org === 1 },
    { nom: 'annonce lampe', t: 1800, f: e => e.type === 'annonce' && e.genre === 2 },
    { nom: 'intervention lampe', t: 3600, f: e => e.type === 'intervention' && e.genre === 2 },
    { nom: 'lieuGagne', t: 5100, f: e => e.type === 'lieuGagne' },
    { nom: 'piocheOuverte', t: 5100, f: e => e.type === 'piocheOuverte' },
  ],
});

/**
 * Le suivi de la chronique d'un lieu (J2-40) : `suivre(evenements)` après chaque tic ; `tics[nom]` garde le tic de la
 * première occurrence de chaque événement mesuré (de la rang-ième pour un événement répété), null tant qu'il manque.
 */
export function suiviChronique(lieu) {
  const L = CHRONIQUES[lieu] ?? [], vus = L.map(() => 0), tics = Object.fromEntries(L.map(c => [c.nom, null]));
  return {
    suivre(ev) { for (const e of ev) for (let a = 0; a < L.length; a++) { const c = L[a]; if (tics[c.nom] === null && c.f(e) && ++vus[a] === (c.rang ?? 1)) tics[c.nom] = e.tic; } },
    tics,
  };
}

// ------------------------------------------------------------------------------------------------ mesures de J2-41

// Le détour : F3 (numéro 3 du lieu) tenu au sens de l'objectif relie, lu sur goal() aux évaluations (tics ≡ 0 mod 10) :
// progrès 250·[tenu] avant la première fenêtre passée, 500 + 250·[tenu] ensuite, 1 000 à la victoire.
function suiviF3() {
  const evals = new Map();
  return {
    suivre(P, t) { if (t % 10 === 0) { const p = goal(mondeDe(P), 1).progres; evals.set(t, p === 1000 || p % 500 === 250); } },
    resultat() {
      const tous = (a, b) => { let n = 0; for (let t = a; t <= b; t += 10) { if (!evals.has(t)) return null; if (!evals.get(t)) return false; n++; } return n > 0; };
      const un = (a, b) => { let vu = false; for (let t = a; t <= b; t += 10) { if (!evals.has(t)) return vu ? true : null; if (evals.get(t)) return true; vu = true; } return false; };
      return {
        t3600: evals.has(3600) ? evals.get(3600) : null, tous3600_3719: tous(3600, 3710), un3600_4499: un(3600, 4490),
        tous5400_5519: tous(5400, 5510), un5400_6299: un(5400, 6290),
      };
    },
  };
}

// Premier contact, brèche de l'objectif : le plus grand D d'une arête d'Azur (organisme 2) dont un bout est dans le
// rectangle de la brèche (bornes comprises), rapporté à Dmax d'Azur.
function pontBreche(monde) {
  const B = monde.etatJ2.lieu.breche, az = monde.organismes[2];
  if (!B || !az || az.n === 0) return null;
  const { L, D, proprio, voisin } = monde;
  let best = 0;
  for (let y = B.y0; y <= B.y1; y++) for (let x = B.x0; x <= B.x1; x++) {
    const i = y * L + x;
    if (proprio[i] !== 2) continue;
    for (let k = 0; k < 4; k++) { const nb = i + voisin[2 * k]; if (proprio[nb] === 2 && D[4 * i + k] > best) best = D[4 * i + k]; }
    for (let k = 0; k < 4; k++) { const j = i - voisin[2 * k]; if (j >= 0 && proprio[j] === 2 && D[4 * j + k] > best) best = D[4 * j + k]; }
  }
  return +(best / az.P.Dmax).toFixed(4);
}

// Premier contact, Traiter (cas fixes sur l'état de merci du Scripté) : depuis l'instantané pris au tic du premier
// coeurAMerci (Azur, attaquant 1), chaque acte est joué seul (traiter { cible : 2, acte }), 30 tics.
function casTraiter(source, sauvegarde) {
  const r = {};
  for (const acte of ['devorer', 'epargner', 'troc', 'tribut']) {
    const Q = restaurerPartie(source, sauvegarde), m = mondeDe(Q), t0 = m.tic;
    evenements(Q);
    soumettreJoueur(Q, { type: 'traiter', cible: 2, acte });
    const c = { acte, refus: null, ticEffet: null, azurApres: null, humeur: null, epargnee: null, ticGagne: null };
    for (let t = 0; t < 30 && etatPartie(Q).etat === 'enCours'; t++) {
      if (avancerPartie(Q, 1) === 0) break;
      for (const e of evenements(Q)) {
        if (e.type === 'refus' && e.commande === 'traiter' && c.refus === null) c.refus = e.code;
        if ((e.type === 'devore' || e.type === 'epargne') && e.org === 2 && c.ticEffet === null) {
          c.ticEffet = e.tic; const az = m.organismes[2];
          c.azurApres = az ? az.n : 0; c.humeur = az && az.humeur ? az.humeur[0] : null; c.epargnee = az ? az.etatJ2.epargnee === true : null;
        }
        if (e.type === 'lieuGagne' && c.ticGagne === null) c.ticGagne = e.tic;
      }
    }
    c.depuis = t0;
    r[acte] = c;
  }
  return r;
}

// ------------------------------------------------------------------------------------------------ les critères

/**
 * Les 4 ablations de J2-33 (§ 2.3, J2-33 ; Choix 68) : la notion, son lieu, et comment le novice en est privé. Décision 64
 * (f) du J3 : la Morsure sort des ablations de l'acte I (96 parties sur 100 identiques sans elle ; elle se mesure avec
 * Carmin à L3) ; avant, 7 ablations, « morsure: { lieu: 'contact', fermees: ['morsure'] } » entre coupe et traiter.
 * Décision 66 du J3 : la Poussée et le cran sortent aussi (la Poussée se mesure à Carmin, L3, le cran à Trois cœurs, L6,
 * sous J3-71 ; l'ablation du cran au Détour est retirée sans remplaçant) ; avant, 6 ablations, avec « cran: { lieu:
 * 'detour', reglagesForces: { cran: 1 } } » et « poussee: { lieu: 'detour', fermees: ['poussee'] } » après appel.
 */
export const ABLATIONS = Object.freeze({
  appel: { lieu: 'eveil', fermees: ['appel'] },
  coupe: { lieu: 'contact', fermees: ['coupe'] },
  traiter: { lieu: 'contact', fermees: ['traiter'] },
  curiosite: { lieu: 'lampe', reglagesForces: { curiosite: 0 } },
});

/**
 * Les variantes de J2-41 jouées ici (le Scripté complet du Détour et de Premier contact se lit sur J2-38). Décision 66 du
 * J3 : Le détour n'en a plus ; avant, « detour: { sansPoussee: { automate: 'scripte', fermees: ['poussee'] }, cranCalme: {
 * automate: 'scripte', reglagesForces: { cran: 1 } } } ».
 */
export const VARIANTES_41 = Object.freeze({
  detour: {},
  // (sprint S1, décision 151 e) scripteSansCoupe : la nécessité de la coupe sous le siège sans brèche, « le siège vient plus
  // tôt brèche coupée », jugée contre le Scripté complet de J2-38, graine à graine
  contact: { sansCoupe: { automate: 'expert', fermees: ['coupe'] }, scripteSansCoupe: { automate: 'scripte', options: { sansCoupe: true } } },
  lampe: {
    curiosite1: { automate: 'scripte', reglagesForces: { curiosite: 1 } }, curiosite0: { automate: 'scripte', reglagesForces: { curiosite: 0 } },
    complet: { lampe: 'complet' }, ruee: { lampe: 'ruee' }, avance5400: { lampe: 'avance5400' },
  },
});

// le cœur d'Azur à la merci du joueur (J2-41, S1-1b)
const estMerciAzur = e => e.type === 'coeurAMerci' && e.org === 2 && e.attaquant === 1;

// une partie du Scripté (J2-38) : ses mesures pour J2-40 et J2-41
function partieScripte(base, duree, avantS1 = false) {
  const { lieu, graine } = base, chron = suiviChronique(lieu), f3 = lieu === 'detour' ? suiviF3() : null;
  let pont = null, sauvegarde = null, revelationF6 = null, premierRepu = null, annonceLampe = null, ticMerci = null;
  const r = jouerLieu({
    lieu, graine, automate: 'scripte', duree, avantS1,
    suivre(P, ev, t) {
      chron.suivre(ev);
      for (const e of ev) {
        if (e.type === 'coeurRepu' && e.org === 1 && premierRepu === null) premierRepu = e.tic;
        if (e.type === 'gisementRevele' && e.gisement === 6 && e.org === 1 && revelationF6 === null) revelationF6 = e.tic;
        if (e.type === 'annonce' && e.genre === 2 && annonceLampe === null) annonceLampe = e.tic;
        if (ticMerci === null && estMerciAzur(e)) ticMerci = e.tic;
        if (lieu === 'contact' && graine <= 20 && sauvegarde === null && e.type === 'coeurAMerci' && e.org === 2 && e.attaquant === 1) sauvegarde = instantanePartie(P);
      }
      if (f3 !== null) f3.suivre(P, t);
      if (lieu === 'contact' && t === 2400) pont = pontBreche(mondeDe(P));
    },
  });
  const l = ligneDe(base, r);
  l.chronique = chron.tics; l.premierRepu = premierRepu;
  if (f3 !== null) l.f3 = f3.resultat();
  if (lieu === 'contact') { l.pontBreche2400 = pont; l.ticMerci = ticMerci; if (sauvegarde !== null) l.traiter = casTraiter(r.source, sauvegarde); }
  if (lieu === 'lampe') { l.revelationF6 = revelationF6; l.annonceLampe = annonceLampe; }
  return l;
}

// une variante de J2-41
async function partie41(base, duree) {
  const { lieu, graine, variante } = base, V = VARIANTES_41[lieu]?.[variante];
  if (!V) throw new RangeError(`J2-41 : variante « ${variante} » inconnue à ${lieu} (${Object.keys(VARIANTES_41[lieu] ?? {}).join(', ')})`);
  if (V.lampe) {
    const { jouerLampe } = await import('./verif-lampe.mjs');
    const t0 = performance.now(), j = jouerLampe({ graine, variante: V.lampe, duree: duree ?? 7200 });
    const gagne = j.issue.etat === 'gagne';
    return {
      ...base, automate: 'scripte', issue: j.issue, gagne, ticGagne: j.ticGagne, avancement: +j.avancement.toFixed(4),
      score: +scoreLieu({ gagne, ticGagne: j.ticGagne, fin: FINS.lampe, avancement: j.avancement }).toFixed(4), cellules: j.cellulesFin,
      empreinte: j.empreinteFin, temps: +((performance.now() - t0) / 1000).toFixed(2), annonces: j.lampe.annonces, j215: j.j215 ? +j.j215.cout.toFixed(4) : null,
    };
  }
  const f3 = lieu === 'detour' ? suiviF3() : null, annonces = [];
  // (décision 64 e du J3 : la ligne Curiosité 0 se lit sur la première révélation de F6 au joueur, numéro 6 du lieu)
  let dansAnneau = null, revelationF6 = null, ticMerci = null;
  const anneau = lieu === 'contact' ? lireLieu('contact').murs.anneaux[0] : null;
  const r = jouerLieu({
    lieu, graine, automate: V.automate, fermees: V.fermees ?? [], options: V.options ?? {}, reglagesForces: V.reglagesForces, duree,
    suivre(P, ev, t) {
      for (const e of ev) {
        if (e.type === 'annonce' && e.genre === 2) annonces.push(e.tic);
        if (ticMerci === null && estMerciAzur(e)) ticMerci = e.tic;
        if (e.type === 'gisementRevele' && e.gisement === 6 && e.org === 1 && revelationF6 === null) revelationF6 = e.tic;
      }
      if (f3 !== null) f3.suivre(P, t);
      if (anneau !== null && dansAnneau === null && t < 5400) {
        const m = mondeDe(P), o = m.organismes[1], r2 = anneau.rayonInterieur * anneau.rayonInterieur;
        for (let a = 0; a < o.n; a++) { const i = o.liste[a], dx = (i % m.L) - anneau.cx, dy = ((i / m.L) | 0) - anneau.cy; if (dx * dx + dy * dy < r2) { dansAnneau = t; break; } }
      }
    },
  });
  const l = ligneDe({ ...base, automate: V.automate }, r);
  if (f3 !== null) l.f3 = f3.resultat();
  if (lieu === 'contact') { l.dansAnneauAvant5400 = dansAnneau; l.ticMerci = ticMerci; }
  if (lieu === 'lampe') { l.annonces = annonces; l.revelationF6 = revelationF6; }
  return l;
}

/**
 * Les critères : lieux, variantes(lieu), graines par défaut, et partie(base, duree) qui rend la ligne d'une partie
 * (base : { critere, lieu, automate, variante, graine, duree }).
 */
export const CRITERES_J2 = Object.freeze({
  'J2-39': { lieux: ['detour', 'contact', 'lampe'], variantes: () => ['inerte'], graines: [1, 10],
    partie: (b, d, avantS1) => ligneDe(b, jouerLieu({ lieu: b.lieu, graine: b.graine, automate: 'inerte', duree: d, avantS1 })) },
  'J2-38': { lieux: ['detour', 'contact', 'lampe'], variantes: () => ['scripte'], graines: [1, 100], partie: partieScripte },
  'J2-40': { lieux: ['detour', 'contact', 'lampe'], variantes: () => ['scripte'], graines: [1, 100], joueAvec: 'J2-38' },
  'J2-41': { lieux: ['detour', 'contact', 'lampe'], variantes: l => Object.keys(VARIANTES_41[l]), graines: [1, 20], partie: partie41 },
  'J2-32': { lieux: ['eveil', 'detour', 'contact', 'lampe'], variantes: () => ['novice', 'expert'], graines: [1, 100],
    partie: (b, d, avantS1) => ligneDe(b, jouerLieu({ lieu: b.lieu, graine: b.graine, automate: b.variante, duree: d, avantS1 })) },
  'J2-33': { lieux: ['eveil', 'detour', 'contact', 'lampe'], variantes: l => Object.keys(ABLATIONS).filter(n => ABLATIONS[n].lieu === l), graines: [1, 100],
    partie: (b, d) => { const A = ABLATIONS[b.variante]; return ligneDe(b, jouerLieu({ lieu: b.lieu, graine: b.graine, automate: 'novice', fermees: A.fermees ?? [], reglagesForces: A.reglagesForces, duree: d })); } },
  'J2-36': { lieux: ['eveil', 'detour', 'contact', 'lampe'], variantes: () => ['paysage'], graines: [1, 100],
    async partie(b, d) {
      const { partieEcranJ2 } = await import('./arene-ecran.mjs');
      const r = partieEcranJ2(b.lieu, b.graine, { profil: b.variante, duree: d ?? undefined });
      return {
        ...b, automate: 'ecran', issue: r.issue, gagne: r.gagne, ticGagne: r.ticGagne, avancement: +r.avancement.toFixed(4),
        score: +scoreLieu({ gagne: r.gagne, ticGagne: r.ticGagne, fin: FINS[b.lieu], avancement: r.avancement }).toFixed(4), cellules: r.cellules,
        empreinte: r.empreinte, temps: +(r.temps / 1000).toFixed(2), decidees: r.decidees, jouees: r.jouees, manques: r.manques, refus: r.refus,
      };
    } },
});

const AUTOMATE = { 'J2-39': 'inerte', 'J2-38': 'scripte', 'J2-41': null, 'J2-32': null, 'J2-33': 'novice', 'J2-36': 'ecran' };

/**
 * Joue la tranche de graines [g0, g1] d'un critère, d'un lieu et d'une variante ; `ecrire(ligne)` pour chaque partie.
 * `avantS1` : voir jouerLieu (J2-32, J2-38 et J2-39 seulement).
 */
export async function jouerTranche({ critere, lieu, variante, graines, duree = null, avantS1 = false }, ecrire) {
  const C = CRITERES_J2[critere];
  if (!C || C.joueAvec) throw new RangeError(`arène J2 : critère ${critere} non joué ici (${Object.keys(CRITERES_J2).filter(c => !CRITERES_J2[c].joueAvec).join(', ')} ; J2-40 se lit sur J2-38)`);
  if (!C.lieux.includes(lieu)) throw new RangeError(`arène J2 : ${critere} ne se joue pas à ${lieu} (${C.lieux.join(', ')})`);
  if (avantS1 && !['J2-32', 'J2-38', 'J2-39'].includes(critere)) throw new RangeError(`arène J2 : ${critere} ne se joue pas sans les données S1`);
  const vs = C.variantes(lieu);
  if (!vs.includes(variante)) throw new RangeError(`arène J2 : ${critere} à ${lieu} : variante « ${variante} » (${vs.join(', ')})`);
  const [g0, g1] = graines ?? C.graines, lignes = [];
  for (let g = g0; g <= g1; g++) {
    const automate = AUTOMATE[critere] ?? variante;
    const l = await C.partie({ critere, lieu, automate, variante, graine: g, duree }, duree, avantS1);
    lignes.push(l); ecrire(l);
  }
  return lignes;
}

// ------------------------------------------------------------------------------------------------ agrégation

const mediane = v => { if (!v.length) return null; const s = [...v].sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const resumeNum = v => (v.length ? { moyenne: v.reduce((a, b) => a + b, 0) / v.length, mediane: mediane(v), min: Math.min(...v), max: Math.max(...v), n: v.length } : null);
// une ligne par (critère, lieu, variante, graine) : la dernière lue l'emporte (une tranche rejouée remplace l'ancienne)
function grouper(lignes) {
  const m = new Map();
  for (const l of lignes) m.set(`${l.critere}|${l.lieu}|${l.variante}|${l.graine}`, l);
  return [...m.values()].sort((a, b) => a.graine - b.graine);
}
const de = (L, critere, lieu, variante) => L.filter(l => l.critere === critere && (lieu === undefined || l.lieu === lieu) && (variante === undefined || l.variante === variante));
const heures = L => L.reduce((a, l) => a + (l.temps || 0), 0) / 3600;

/**
 * Les verdicts des critères du J2 sur des lignes (de plusieurs tranches) : { 'J2-32': …, 'J2-33': …, … }. Chaque part
 * suit D13 (regleD13, regleBande) ; les parts de 16/20 et 18/20 de J2-41 se jugent sur le compte (Choix du critère).
 */
export function agregerJ2(toutes) {
  const L = grouper(toutes.filter(l => typeof l.critere === 'string' && l.critere.startsWith('J2-'))), r = {};
  // J2-39 : défaite sur chaque graine, lieux 2 à 4
  {
    const lieux = {};
    for (const lieu of CRITERES_J2['J2-39'].lieux) { const v = de(L, 'J2-39', lieu); lieux[lieu] = { parties: v.length, gagnees: v.filter(l => l.gagne).map(l => l.graine), causes: [...new Set(v.map(l => l.issue.cause))] }; }
    const n = Object.values(lieux).reduce((a, x) => a + x.parties, 0);
    r['J2-39'] = { lieux, passe: n > 0 && Object.values(lieux).every(x => x.parties > 0 && x.gagnees.length === 0), heures: heures(de(L, 'J2-39')) };
  }
  // J2-38 : victoire sur chaque graine de 1 à 10 (Le détour : du tic 5 600 au tic 6 290, gagneDetour ; ailleurs avant 6 000
  // tics) ; publication des 100 graines
  {
    const lieux = {};
    for (const lieu of CRITERES_J2['J2-38'].lieux) {
      const v = de(L, 'J2-38', lieu), ok = l => l.gagne && (lieu === 'detour' ? gagneDetour(l) : l.ticGagne < 6000);
      const dix = v.filter(l => l.graine <= 10);
      lieux[lieu] = { parties: v.length, victoires: v.filter(l => l.gagne).length, dansLeSeuil: v.filter(ok).length, intervalle: v.length ? wilson(v.filter(ok).length, v.length) : null,
        dix: { parties: dix.length, tenues: dix.filter(ok).length, manquees: dix.filter(l => !ok(l)).map(l => [l.graine, l.ticGagne ?? l.issue.cause]) },
        ticGagne: resumeNum(v.filter(l => l.gagne).map(l => l.ticGagne)), perdues: v.filter(l => !l.gagne).map(l => [l.graine, l.issue.cause]) };
    }
    r['J2-38'] = { lieux, passe: Object.values(lieux).every(x => x.dix.parties === 10 && x.dix.tenues === 10), heures: heures(de(L, 'J2-38')) };
  }
  // J2-40, refondu par la décision 64 (d) du J3 sur la méthode de J3-80 : l'instant de chaque événement est recalé sur la
  // médiane du Scripté aux graines 1 à 10, puis jugé à 30 % près de cette médiane sur chaque graine de 11 à 15 (absent :
  // hors du seuil ; il faut les 5 graines) ; présent dans moins de 8 des graines 1 à 10, l'événement est hors mesure (tenu
  // indéfini). Ancienne forme : à 30 % près de l'instant écrit de la chronique, sur chaque graine de 1 à 5. Médianes des
  // 100 graines publiées.
  {
    const lieux = {};
    for (const lieu of CRITERES_J2['J2-40'].lieux) {
      const v = de(L, 'J2-38', lieu), dix = v.filter(l => l.graine <= 10), juges = v.filter(l => l.graine >= 11 && l.graine <= 15), evs = {};
      const t = (l, nom) => { const x = l.chronique?.[nom]; return x === null || x === undefined ? null : x; };
      for (const c of CHRONIQUES[lieu]) {
        const tics = v.map(l => t(l, c.nom)).filter(x => x !== null);
        const p10 = dix.map(l => t(l, c.nom)).filter(x => x !== null), horsMesure = p10.length < 8;
        const recale = horsMesure ? null : mediane(p10);
        const hors = horsMesure ? [] : juges.filter(l => { const x = t(l, c.nom); return x === null || Math.abs(x - recale) > 0.3 * recale; }).map(l => [l.graine, t(l, c.nom)]);
        evs[c.nom] = {
          chronique: c.t, recale, presents10: p10.length, horsMesure, horsSeuil30: hors, tenu: horsMesure ? undefined : juges.length === 5 && hors.length === 0,
          mediane: mediane(tics), min: tics.length ? Math.min(...tics) : null, max: tics.length ? Math.max(...tics) : null, presents: tics.length, parties: v.length,
        };
      }
      if (lieu === 'lampe') { const f6 = v.map(l => l.revelationF6).filter(x => x !== null && x !== undefined); evs['gisementRevele F6 (hors mesure)'] = { mediane: mediane(f6), presents: f6.length, parties: v.length }; }
      lieux[lieu] = { evenements: evs, passe: Object.values(evs).every(e => e.tenu !== false) };
    }
    r['J2-40'] = { lieux, passe: Object.values(lieux).every(x => x.passe) };
  }
  // J2-41 : chaque ligne
  {
    const lignes = {}, part = (v, f) => ({ n: v.length, k: v.filter(f).length });
    const det = de(L, 'J2-38', 'detour').filter(l => l.graine <= 20);
    const repu = det.map(l => l.premierRepu).filter(x => x !== null && x !== undefined), medRepu = mediane(repu);
    lignes['detour Poussee : premier coeurRepu du Scripte a 30 % de 4:40 (mediane)'] = { mediane: medRepu, cible: 2800, presents: repu.length, parties: det.length, passe: medRepu !== null && Math.abs(medRepu - 2800) <= 840 };
    // (décision 66 du J3 : les lignes de nécessité de la Poussée et du cran au Détour sont retirées, comme la Morsure par
    // 64 f ; formes retirées : « detour Poussee : sans Poussee, F3 non tenu a 3 600 (18/20) », « detour Poussee : complet,
    // F3 tenu a chaque evaluation de [3 600, 3 719] (18/20) », les deux lectures publiées de la décision 87 (« complet, F3
    // tenu au moins une fois dans [3 600, 4 499] » et « sans Poussee, F3 jamais tenu dans [3 600, 4 499] »), « detour cran :
    // Calme, F3 non tenu dans [5 400, 5 519] (18/20 ; partie perdue avant comptee non tenue) » et « detour cran, lecture de
    // la decision 87 : Calme, perd (publie) » ; la Poussée se mesure à Carmin, L3, le cran à Trois cœurs, L6, sous J3-71)
    const vic = part(det, gagneDetour);
    lignes['detour cran : complet, victoire du tic 5 600 au tic 6 290 (decision 226 a ; 6 290 avant) (18/20)'] = { ...vic, passe: vic.n === 20 && vic.k >= 18 };
    const con = de(L, 'J2-38', 'contact').filter(l => l.graine <= 20);
    // (décision 64 e du J3 : la ligne « contact Trancher : pont d'Azur dans la brèche, D ≥ 0,5·Dmax à 4:00 (16/20) » est
    // retirée : les données d'Azur n'ont pas de Pont ; la mesure pontBreche2400 reste dans les lignes de J2-38)
    const sc = de(L, 'J2-41', 'contact', 'sansCoupe'), hors = part(sc, l => l.dansAnneauAvant5400 === null);
    lignes['contact Trancher : expert sans Trancher, aucune cellule dans l anneau avant 5 400 (16/20)'] = { ...hors, passe: hors.n === 20 && hors.k >= 16 };
    // (sprint S1, proposition 12, décision 151 e) sans coupe, la merci vient au moins 5 % plus tard que celle du Scripté
    // complet de la même graine, ou ne vient pas ; une ligne sans la mesure ticMerci n'est pas comptée (la chronique ne suffit
    // pas : son coeurAMerci ne lit que le cœur 0 d'Azur, que la merci peut manquer ; graine 3 de Premier contact)
    const tC = new Map(con.filter(l => l.ticMerci !== undefined).map(l => [l.graine, l.ticMerci]));
    const ssc = part(de(L, 'J2-41', 'contact', 'scripteSansCoupe').filter(l => l.ticMerci !== undefined && tC.has(l.graine)),
      l => l.ticMerci === null || (tC.get(l.graine) !== null && l.ticMerci * 100 >= tC.get(l.graine) * 105));
    lignes['contact Trancher : Scripte sans coupe, merci au moins 5 % plus tard que le complet ou defaite (16/20)'] = { ...ssc, passe: ssc.n === 20 && ssc.k >= 16 };
    const cas = con.filter(l => l.traiter);
    const okCas = l => { const T = l.traiter; return T.devorer.ticEffet !== null && T.devorer.azurApres === 0 && T.epargner.ticEffet !== null && T.epargner.humeur >= 3 && T.epargner.epargnee === true
      && T.epargner.ticGagne !== null && T.epargner.ticGagne - T.epargner.ticEffet <= 10 && T.troc.refus !== null && T.tribut.refus !== null; };
    lignes['contact Traiter : cas fixes sur les etats de merci du Scripte (chaque cas)'] = { n: cas.length, k: cas.filter(okCas).length, sansMerci: con.filter(l => !l.traiter).map(l => l.graine), passe: cas.length > 0 && cas.every(okCas) };
    const c1 = de(L, 'J2-41', 'lampe', 'curiosite1'), c0 = de(L, 'J2-41', 'lampe', 'curiosite0'), fin1 = l => l.annonces?.length > 0 && l.annonces[0] <= 1800;
    const p1 = part(c1, fin1), p0 = part(c0, fin1);
    lignes['lampe Curiosite : forcee a 1, lampe annoncee a la fin de la ronde 1 (18/20)'] = { ...p1, passe: p1.n === 20 && p1.k >= 18 };
    // (décision 64 e du J3 : la ligne Curiosité 0 devient « F6 jamais révélé dans au moins 18 graines sur 20 » ; ancienne
    // forme : « forcée à 0, lampe annoncée à la fin de la ronde 1 (au plus 2/20) », que la lampe datée rendait sans objet ;
    // une ligne sans la mesure revelationF6, relevée avant la décision, n'est pas comptée)
    const c0f6 = c0.filter(l => l.revelationF6 !== undefined), jamais = part(c0f6, l => l.revelationF6 === null);
    lignes['lampe Curiosite : forcee a 0, F6 jamais revele (18/20)'] = { ...jamais, lampeFinRonde1: p0, passe: jamais.n === 20 && jamais.k >= 18 };
    const comp = new Map(de(L, 'J2-41', 'lampe', 'complet').map(l => [l.graine, l]));
    for (const va of ['ruee', 'avance5400']) {
      const v = de(L, 'J2-41', 'lampe', va), tard = l => { const c = comp.get(l.graine); if (!c) return false; if (!l.gagne) return true; if (!c.gagne) return false; return l.ticGagne >= 1.1 * c.ticGagne; };
      const p = part(v.filter(l => comp.has(l.graine)), tard);
      lignes[`lampe Quand avancer : ${va} perd ou gagne au moins 10 % plus tard que le Scripte (16/20)`] = { ...p, medianes: { scripte: mediane([...comp.values()].filter(l => l.gagne).map(l => l.ticGagne)), variante: mediane(v.filter(l => l.gagne).map(l => l.ticGagne)) }, passe: p.n === 20 && p.k >= 16 };
    }
    r['J2-41'] = { lignes, passe: Object.values(lignes).every(x => x.passe !== false), heures: heures(de(L, 'J2-41')) };
  }
  // J2-32 : novice entre 50 % et 80 %, expert au moins 90 %, sur chaque lieu (D13)
  {
    const lieux = {};
    for (const lieu of CRITERES_J2['J2-32'].lieux) {
      const n = de(L, 'J2-32', lieu, 'novice'), e = de(L, 'J2-32', lieu, 'expert'), k = v => v.filter(l => l.gagne).length;
      lieux[lieu] = {
        novice: { parties: n.length, victoires: k(n), d13: regleBande(k(n), n.length, 0.5, 0.8), d13_60: regleD13(k(n), n.length, 0.6) },
        expert: { parties: e.length, victoires: k(e), d13: regleD13(k(e), e.length, 0.9) },
      };
    }
    r['J2-32'] = { lieux, passe: Object.values(lieux).every(x => x.novice.d13.decision === 'passe' && x.expert.d13.decision === 'passe'), heures: heures(de(L, 'J2-32')) };
  }
  // J2-33 : privé, il perd au moins 80 % ; avec la notion (les parties du novice de J2-32), il gagne au moins 60 %
  {
    const notions = {};
    for (const [nom, A] of Object.entries(ABLATIONS)) {
      const p = de(L, 'J2-33', A.lieu, nom), avec = de(L, 'J2-32', A.lieu, 'novice'), perdues = p.filter(l => !l.gagne).length, k = avec.filter(l => l.gagne).length;
      notions[nom] = { lieu: A.lieu, prive: { parties: p.length, defaites: perdues, d13: regleD13(perdues, p.length, 0.8) }, avec: { parties: avec.length, victoires: k, d13: regleD13(k, avec.length, 0.6) } };
    }
    r['J2-33'] = { notions, passe: Object.values(notions).every(x => x.prive.d13.decision === 'passe' && x.avec.d13.decision === 'passe'), heures: heures(de(L, 'J2-33')) };
  }
  // J2-36 : au moins 50 % sur chaque lieu (D13) ; garde-fou, graines 1 à 10, au moins 8 sur 10 (décision 90 d)
  {
    const lieux = {};
    for (const lieu of CRITERES_J2['J2-36'].lieux) {
      const v = de(L, 'J2-36', lieu), k = v.filter(l => l.gagne).length, dix = v.filter(l => l.graine <= 10);
      lieux[lieu] = { parties: v.length, victoires: k, d13: regleD13(k, v.length, 0.5), gardeFou: { parties: dix.length, victoires: dix.filter(l => l.gagne).length }, perdues: v.filter(l => !l.gagne).map(l => [l.graine, l.issue.cause]) };
    }
    r['J2-36'] = { lieux, passe: Object.values(lieux).every(x => x.d13.decision === 'passe' && x.gardeFou.parties === 10 && x.gardeFou.victoires >= 8), heures: heures(de(L, 'J2-36')) };
  }
  return r;
}
