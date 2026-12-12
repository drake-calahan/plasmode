// PLASMODE v2 — la vérification de La lampe avant toute batterie (cahier du jalon 2, § 7.7, tâche 7, seconde partie ;
// § 4.5 ; § 0.6, décisions 17 et 18 ; § 0.7, décisions 25, 26, 28 et 29).
//
//   nice -n 19 node tools/verif-lampe.mjs --variante complet|sansParade|ruee|force0|avance0|avance5400|prive|niche0|niche1|niche2
//        [--graines 1-20] [--essai nom] [--richesse10 15] [--quantite 0] [--richesseF6 20] [--place 46,64]
//        [--duree-lampe 720] [--sortie f.jsonl]
//   node tools/verif-lampe.mjs --verdict f.jsonl          (les cinq lignes d'un essai ; code de sortie 1 si manqué)
//   node tools/verif-lampe.mjs --prochain f1.jsonl f2.jsonl ...   (les essais joués, dans l'ordre : le levier suivant)
//   node tools/verif-lampe.mjs --niches f.jsonl           (J2-26, ligne Curiosité)
//
// La lampe se joue seule, hors campagne (aucun état porté : devoresAPorter reste à 0), sur les graines 1 à 20, F6 dans
// les données de base. Chaque essai joue, sur chaque graine :
//   complet     le Scripté complet (politique-lampe.js, Curiosité 1, étape 4 à la première annonce de lampe, décision 88 b) :
//               J2-38, condition (b) (F6 tenu pendant la première lampe depuis la décision 63 du J3 ; avant, F6 tenu
//               avant l'étape 4, publié sans seuil), coût de la lampe avec la parade (publié), référence de « Quand avancer » ;
//   sansParade  le Scripté sans parade (option parade : false ; décision 88 b) : J2-15 (branche restaurée au tic
//               d'application) ;
//   force0      le Scripté forcé à la Curiosité 0 (option curiosite : 0, autres étapes inchangées) : condition (a) ;
//   ruee        le Scripté qui fonce droit à F3 dès le départ, sans parade (options avance : 0, parade : false ;
//               décision 89 b) : « Quand avancer » (J2-41), lu sur la ruée depuis la décision 89 (c) ;
//   avance0     le Scripté, option avance : 0, avec sa parade (jouée, publiée, plus lue par le verdict depuis la décision
//               89 c) ; avance5400 : option avance : 5 400 (« Quand avancer », J2-41) ;
//   prive       le novice (l'expert à l'horizon 1), Curiosité forcée et verrouillée à 0 (reglagesForces) : J2-33 privé et
//               condition (c) (publiée sans seuil depuis la décision 63 du J3) ;
// et, sur l'essai retenu seulement, niche0, niche1, niche2 : l'expert (horizon 10), Curiosité forcée à 0, 1 ou 2 (J2-26).
//
// Une ligne par partie : variante, graine, données de l'essai, issue, tic de victoire (lieuGagne), avancement final
// (goal), score de lieu (§ 2.1), biomasse vivante finale, Curiosité finale ; F6 : tic de sa révélation au joueur, premier
// tic où il est tenu (gisementTenu : une cellule d'un corps à cœur sur F6), distance la plus courte d'une cellule vivante
// du joueur à une cellule de F6 (chanfrein du § 0, en cellules, à chaque tic) ; tic de l'étape 4 (Scripté) ; annonces et
// interventions de la lampe ; pour le Scripté complet, la distance la plus courte d'une exploratrice (cellule élue de son
// bloc) à F6, et l'exploratrice la plus proche de F6 au tic de sa révélation (cellule, bloc) ; J2-15 ; l'empreinte finale,
// la matière (écart relatif le plus grand, toutes les 10 tics et à la fin) et la durée du calcul.
//
// J2-15 (Choix de formalisation du cahier, lu selon la décision 58) : au tic d'application tEffet de la première lampe
// annoncée, la partie est copiée (instantanePartie) ; la branche « sans » est restaurée de cette copie, intervention
// supprimée (sansIntervention de l'observateur), et rejoue le même journal de commandes ; sur les `fenetre` tics qui
// suivent (1 800), surcoût = Δ(Pertes + Recyclé) avec − sans, revenu perdu = Δextrait sans − avec, coût = (surcoût +
// revenu perdu) / Δextrait sans. La partie du Scripté complet continue au-delà de sa victoire jusqu'au bout de la fenêtre.
// Le verdict (refondé à la décision 89 c ; avant, moyenne sans parade dans [8 %, 12 %], décision 88 b) : le coût moyen sans
// parade au moins le double du coût moyen avec la parade, celui-ci au plus 20 %.
//
// Aucun état neuf : l'outil lit le monde après chaque tic et joue les automates hors du tic (essais : même empreinte que
// l'automate joué seul) ; rien n'est ajouté au tic du monde.
import { readFileSync, appendFileSync } from 'node:fs';
import { performance } from 'node:perf_hooks';
import {
  creerPartie, avancerPartie, evenements, etatPartie, empreintePartie, mondeDe, instantanePartie, restaurerPartie, journal,
  choisirCarte,
} from '../src/jeu/partie.js';
import { creerExpert } from '../src/jeu/automates/expert.js';
import { creerScripteLieu } from './automates/scriptes.mjs';
import { matiere } from '../src/logique/monde.js';
import { gisementTenu } from '../src/logique/coeur.js';
import { blocDe } from '../src/logique/pointes.js';
import { goal } from '../src/logique/lieux/objectifs.js';
import { wilson } from './arene.mjs';

const FIN = 7200, FENETRE = 1800, SEUIL_J238 = 6000, F6 = 6;
/** Les graines de vérification (§ 4.5). */
export const GRAINES_LAMPE = Object.freeze(Array.from({ length: 20 }, (_, k) => k + 1));
/** Les données de La lampe au premier essai (lampe.json ; décisions 25, 28 a et 29 a ; durée de la lampe 720, décision 88 a). */
export const DONNEES_BASE = Object.freeze({ richesse10: 15, pasQuantite: 0, richesseF6: 20, place: Object.freeze([46, 64]), dureeLampe: 720 });
const MAIGRES = [1, 2, 4, 5], FACTEURS = [1, 0.9, 0.8, 0.7, 0.6], DEPART = [57, 14];
// les centres F1 à F5 sont lus dans lampe.json (F3 en (57, 80) depuis la décision 84 a ; avant, (57, 100))
const G0 = JSON.parse(readFileSync(new URL('../src/logique/lieux/lampe.json', import.meta.url), 'utf8')).gisements;
const F3 = [G0[3].x, G0[3].y];
const CENTRES = Object.fromEntries([1, 2, 3, 4, 5].map(n => [`F${n}`, [G0[n].x, G0[n].y]]));

export const lieuLampe = () => JSON.parse(readFileSync(new URL('../src/logique/lieux/lampe.json', import.meta.url), 'utf8'));

// --------------------------------------------------------------------------------------------- places de F6

/** La distance du § 0 (chanfrein 5-7) pour un écart (dx, dy), en cellules : (5·max + 2·min)/5. */
export function distanceChanfrein(dx, dy) {
  const a = Math.abs(dx), b = Math.abs(dy), M = Math.max(a, b), m = Math.min(a, b);
  return (5 * M + 2 * m) / 5;
}

/**
 * Les distances de la décision 25 pour une place (x, y) de F6 : au segment départ–F3 (≥ 20), au centre de F1 à F5
 * (≥ 30), au centre de la boîte (distance euclidienne ≤ 53) ; et au départ. Rend { tient, manques, segment, F1…F5,
 * centre, depart }.
 */
export function placeValide([x, y]) {
  const segment = y >= DEPART[1] && y <= F3[1] ? Math.abs(x - DEPART[0])
    : Math.min(distanceChanfrein(x - DEPART[0], y - DEPART[1]), distanceChanfrein(x - F3[0], y - F3[1]));
  const r = { segment };
  for (const [n, [cx, cy]] of Object.entries(CENTRES)) r[n] = distanceChanfrein(x - cx, y - cy);
  r.centre = Math.hypot(x - 57, y - 57); r.depart = distanceChanfrein(x - DEPART[0], y - DEPART[1]);
  const manques = [];
  if (segment < 20) manques.push('segment');
  for (const n of Object.keys(CENTRES)) if (r[n] < 30) manques.push(n);
  if (r.centre > 53) manques.push('centre');
  return { tient: manques.length === 0, manques, ...r };
}

/**
 * Les dérogations à placeValide (décision 68 g du J3) : (lieu, gisement, décision). Seule F6 de La lampe y est, à la place
 * que lui donne lampe.json, (46, 64), adoptée par la décision 63 (a) sans tenir les distances de la décision 25. Une place
 * ne déroge que si elle est celle du gisement dans les données du lieu ; toute autre place invalide reste refusée.
 */
export const DEROGATIONS_PLACE = Object.freeze([Object.freeze({ lieu: 'lampe', gisement: F6, decision: '63 (a)' })]);

const gisementsDu = lieu => lieu === 'lampe' ? G0
  : JSON.parse(readFileSync(new URL(`../src/logique/lieux/${lieu}.json`, import.meta.url), 'utf8')).gisements;

/** Une place du gisement `gisement` de `lieu` est admise si elle tient les distances (placeValide) ou si une dérogation de
 * la table (DEROGATIONS_PLACE par défaut) nomme ce lieu et ce gisement, et que la place est la sienne dans les données
 * du lieu. */
export function placeAdmise(place, { lieu = 'lampe', gisement = F6, derogations = DEROGATIONS_PLACE } = {}) {
  if (placeValide(place).tient) return true;
  return derogations.some(d => {
    if (d.lieu !== lieu || d.gisement !== gisement) return false;
    const g = gisementsDu(lieu).find(gi => gi.numero === gisement);
    return !!g && place[0] === g.x && place[1] === g.y;
  });
}

/** Les places entières de la région ouest (x 6 à 16, y 24 à 45) qui tiennent les distances, par distance au départ
 * décroissante (à égalité : x puis y croissants). */
export function regionOuest() {
  const r = [];
  for (let x = 6; x <= 16; x++) for (let y = 24; y <= 45; y++) if (placeValide([x, y]).tient) r.push([x, y]);
  const d = ([x, y]) => placeValide([x, y]).depart;
  return r.sort((a, b) => d(b) - d(a) || a[0] - b[0] || a[1] - b[1]);
}

/** Les 16 places du levier 3 (décision 29 b), dans l'ordre. */
/** La place de F6 au J2 (décision 25 du J2, (10, 43)), base des essais d'avant la décision 63 du J3. */
export const PLACE_J2 = Object.freeze([10, 43]);
export const PLACES_OUEST = Object.freeze(regionOuest().slice(0, 16).map(p => Object.freeze(p)));

// --------------------------------------------------------------------------------------------- données d'un essai

const memePlace = (a, b) => a[0] === b[0] && a[1] === b[1];

/**
 * Les données de La lampe pour un essai (copie de `lieu`) : richesse10 de F1, F2, F4 et F5 (15 à 8), leur quantité au
 * pas `pasQuantite` (0 à 4 : 100 % à 60 % de la table), richesse10 de F6 (20 à 25), place de F6 (la place de départ ou
 * l'une des 16 places du levier 3), durée de la lampe (Vigilance : la base ± 60 par pas, au plus 4 pas ; l'objectif
 * « apres » la suit, décision 88 c). RangeError hors de ces bornes.
 */
export function donneesEssai(lieu, donnees = DONNEES_BASE) {
  const { richesse10, pasQuantite, richesseF6, place, dureeLampe } = { ...DONNEES_BASE, ...donnees };
  const entre = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;
  if (!entre(richesse10, 8, 15)) throw new RangeError(`La lampe : richesse10 ${richesse10} (un entier de 8 à 15)`);
  if (!entre(pasQuantite, 0, 4)) throw new RangeError(`La lampe : pas de quantité ${pasQuantite} (0 à 4)`);
  if (!entre(richesseF6, 20, 25)) throw new RangeError(`La lampe : richesse10 de F6 ${richesseF6} (20 à 25)`);
  // (décision 63 a du J3 : la place de départ, (46, 64), est celle de lampe.json, adoptée sans placeValide ; depuis la
  // décision 68 g, cette exception s'écrit dans la table DEROGATIONS_PLACE, que placeAdmise lit ; avant, la place de
  // départ passait ici sans contrôle ; les places du levier 3 et la place du J2, PLACE_J2, restent contrôlées)
  const connue = memePlace(place ?? [], DONNEES_BASE.place) || memePlace(place ?? [], PLACE_J2) || PLACES_OUEST.some(p => memePlace(p, place ?? []));
  if (!Array.isArray(place) || !(connue && placeAdmise(place))) {
    throw new RangeError(`La lampe : place de F6 ${JSON.stringify(place)} (la place de départ, celle du J2 ou l'une des 16 places du levier 3)`);
  }
  const d0 = DONNEES_BASE.dureeLampe;
  if (!(Number.isInteger(dureeLampe) && (dureeLampe - d0) % 60 === 0 && Math.abs(dureeLampe - d0) <= 240)) {
    throw new RangeError(`La lampe : durée de la lampe ${dureeLampe} (${d0} ± 60 par pas, au plus 4 pas)`);
  }
  const d = structuredClone(lieu);
  for (const g of d.gisements) {
    if (MAIGRES.includes(g.numero)) { g.richesse10 = richesse10; g.parCellule = g.parCellule * FACTEURS[pasQuantite]; }
    if (g.numero === F6) { g.x = place[0]; g.y = place[1]; g.richesse10 = richesseF6; }
  }
  // (décision 88 c : l'objectif se gagne après la fin de la première lampe ; « apres » suit la durée essayée)
  if (d.objectif.apres !== undefined) d.objectif.apres += dureeLampe - d.observateur.lampe.duree;
  d.observateur.lampe.duree = dureeLampe;
  return d;
}

// --------------------------------------------------------------------------------------------- une partie

/** Les variantes jouées (voir l'en-tête). */
export const VARIANTES = Object.freeze({
  complet: { automate: 'scripte', options: {} },
  sansParade: { automate: 'scripte', options: { parade: false } },
  ruee: { automate: 'scripte', options: { avance: 0, parade: false } },
  force0: { automate: 'scripte', options: { curiosite: 0 } },
  avance0: { automate: 'scripte', options: { avance: 0 } },
  avance5400: { automate: 'scripte', options: { avance: 5400 } },
  prive: { automate: 'expert', horizon: 1, curiosite: 0 },
  niche0: { automate: 'expert', horizon: 10, curiosite: 0 },
  niche1: { automate: 'expert', horizon: 10, curiosite: 1 },
  niche2: { automate: 'expert', horizon: 10, curiosite: 2 },
});

// les cumuls du joueur que lit J2-15 (somme des nutriments)
function cumuls(monde) {
  const c = monde.organismes[1].etat.cumul, s = { pertes: 0, recycle: 0, extrait: 0 };
  for (let k = 0; k < monde.K; k++) { s.pertes += c.pertes[k]; s.recycle += c.recycle[k]; s.extrait += c.extrait[k]; }
  return s;
}
function suiviMatiere(monde) {
  const m0 = Array.from(monde.brule, (_, k) => matiere(monde, k));
  const r = { ecartMax: 0 };
  r.relever = () => { for (let k = 0; k < m0.length; k++) r.ecartMax = Math.max(r.ecartMax, Math.abs(matiere(monde, k) - m0[k]) / Math.max(1, Math.abs(m0[k]))); };
  return r;
}
// la distance (chanfrein, en cellules) la plus courte d'une cellule de la liste aux cellules de F6
function distanceF6(monde, cellules, n, f6, filtre) {
  let best = Infinity, cellule = -1;
  const L = monde.L;
  for (let a = 0; a < n; a++) {
    const i = cellules[a];
    if (filtre !== null && !filtre(i)) continue;
    const x = i % L, y = (i / L) | 0;
    for (let b = 0; b < f6.length; b += 2) {
      const d = distanceChanfrein(x - f6[b], y - f6[b + 1]);
      if (d < best) { best = d; cellule = i; }
    }
  }
  return { d: best, cellule };
}

/**
 * Joue une partie de La lampe (le lieu seul, graine `graine`) par la variante `variante`, sur les données `donnees` de
 * l'essai (DONNEES_BASE par défaut ; `lieu` : d'autres données de départ, pour les essais), jusqu'à l'issue ou à `duree`
 * tics ; la partie du Scripté complet continue jusqu'au bout de la fenêtre de J2-15 (`fenetre` tics après la première
 * lampe). Rend sa ligne (voir l'en-tête).
 */
export function jouerLampe({ graine, variante, donnees = DONNEES_BASE, lieu = null, duree = FIN, fenetre = FENETRE }) {
  if (!(Number.isInteger(graine) && graine >= 1)) throw new RangeError(`La lampe : graine ${graine} (un entier ≥ 1)`);
  if (!Object.hasOwn(VARIANTES, variante)) throw new RangeError(`La lampe : variante ${variante} (${Object.keys(VARIANTES).join(', ')})`);
  if (!(Number.isInteger(duree) && duree >= 1) || !(Number.isInteger(fenetre) && fenetre >= 1)) throw new RangeError(`La lampe : durée ${duree}, fenêtre ${fenetre}`);
  const t0 = performance.now(), Vr = VARIANTES[variante], complet = variante === 'complet';
  // la branche de J2-15 : le Scripté complet et le Scripté sans parade (décision 88 b)
  const branche = complet || variante === 'sansParade' || variante === 'ruee';
  const dn = { ...DONNEES_BASE, ...donnees, place: [...(donnees.place ?? DONNEES_BASE.place)] };
  const source = donneesEssai(lieu ?? lieuLampe(), dn);
  const reglagesForces = Vr.automate === 'expert' ? { curiosite: Vr.curiosite } : undefined;
  const P = creerPartie(source, { graine, reglagesForces }), monde = mondeDe(P), org = monde.organismes[1];
  const A = Vr.automate === 'scripte' ? creerScripteLieu('lampe', Vr.options) : null;
  const X = Vr.automate === 'expert' ? creerExpert(1, { horizon: Vr.horizon }) : null;
  const gF6 = F6 + 1, f6 = [];
  for (let i = 0; i < monde.N; i++) if (monde.gisement[i] === gF6) f6.push(i % monde.L, (i / monde.L) | 0);
  const mat = suiviMatiere(monde), mesurerDistance = complet || variante === 'prive';
  let ticGagne = null, ticRevele = -1, ticTenu = -1, distMin = mesurerDistance ? Infinity : null;
  // décision 63 du J3 (S8S) : F6 tenu pendant la première lampe (tics tEffet + 1 à tEffet + durée), son nombre de tics et le premier
  let f6Lampe = 0, f6Lampe1 = -1;
  const lampe = { annonces: [], interventions: [] };
  const explo = complet ? { distMin: Infinity, auReveil: null } : null;
  let tEffet = -1, copie = null, departAvec = null, finAvec = null;
  evenements(P);   // (avant le premier tic : l'outil reçoit tous les événements de la partie)
  if (A !== null) A.avant(P);
  for (let t = 0; t < duree; t++) {
    if (branche && tEffet >= 0 && copie === null && monde.tic === tEffet) { copie = instantanePartie(P); departAvec = cumuls(monde); }
    if (avancerPartie(P, 1, { auDela: branche }) === 0) {
      // la pioche ouverte attend un choix : le Scripté le fait (après le tic qui l'ouvre) ; l'expert n'en fait aucun
      if (A === null) break;
      A.apres(P, []);
      if (avancerPartie(P, 1, { auDela: branche }) === 0) break;
    }
    const ev = evenements(P), tic = monde.tic - 1;
    for (const e of ev) {
      if (e.type === 'lieuGagne' && ticGagne === null) ticGagne = e.tic;
      // (evenements() rend les gisements à leur numéro dans le lieu : F6 est 6)
      else if (e.type === 'gisementRevele' && e.gisement === F6 && e.org === 1 && ticRevele < 0) {
        ticRevele = e.tic;
        if (explo !== null) {
          const r = distanceF6(monde, org.liste, org.n, f6, i => monde.elu[i] !== 0);
          explo.auReveil = r.cellule < 0 ? null : { tic: e.tic, distance: r.d, cellule: [r.cellule % monde.L, (r.cellule / monde.L) | 0], bloc: blocDe(monde, r.cellule, org.P.bloc) };
        }
      } else if (e.type === 'annonce' && e.genre === 2) {
        lampe.annonces.push(e.tic);
        if (tEffet < 0) tEffet = e.tEffet;
      } else if (e.type === 'intervention' && e.genre === 2) lampe.interventions.push({ tic: e.tic, cellules: e.cellules });
    }
    if (ticTenu < 0 && org.n > 0 && gisementTenu(monde, org, gF6)) ticTenu = tic;
    if (tEffet >= 0 && tic > tEffet && tic <= tEffet + dn.dureeLampe && org.n > 0 && gisementTenu(monde, org, gF6)) { f6Lampe++; if (f6Lampe1 < 0) f6Lampe1 = tic; }
    if (mesurerDistance) { const r = distanceF6(monde, org.liste, org.n, f6, null); if (r.d < distMin) distMin = r.d; }
    if (explo !== null) { const r = distanceF6(monde, org.liste, org.n, f6, i => monde.elu[i] !== 0); if (r.d < explo.distMin) explo.distMin = r.d; }
    if (monde.tic % 10 === 0) mat.relever();
    if (A !== null) A.apres(P, ev);
    if (X !== null) X.jouer(P);
    if (copie !== null && finAvec === null && monde.tic === tEffet + fenetre) finAvec = cumuls(monde);
    const e = etatPartie(P);
    if (e.etat === 'perdu') break;
    if (e.etat === 'gagne' && !e.pioche && !(branche && tEffet >= 0 && finAvec === null && monde.tic < tEffet + fenetre)) break;
  }
  mat.relever();
  // J2-15 : la branche sans intervention, restaurée au tic d'application, même journal
  let j215 = null;
  if (copie !== null && finAvec !== null) {
    const queue = journal(P).filter(e => e.tic >= tEffet && e.commande && e.commande.type !== 'pioche');
    const Q = restaurerPartie(source, copie, { queue }), mq = mondeDe(Q);
    mq.etatJ2.observateur.sansIntervention = 1;
    const matQ = suiviMatiere(mq), departSans = cumuls(mq);
    while (mq.tic < tEffet + fenetre) {
      if (avancerPartie(Q, 1, { auDela: true }) === 0) { choisirCarte(Q, { carte: 0 }); if (avancerPartie(Q, 1, { auDela: true }) === 0) break; }
      if (mq.tic % 10 === 0) matQ.relever();
      if (etatPartie(Q).etat === 'perdu') break;
    }
    matQ.relever();
    if (mq.tic === tEffet + fenetre) {
      const finSans = cumuls(mq);
      const pr = (f, d) => f.pertes + f.recycle - d.pertes - d.recycle;
      const surcout = pr(finAvec, departAvec) - pr(finSans, departSans);
      const Rs = finSans.extrait - departSans.extrait, Ra = finAvec.extrait - departAvec.extrait;
      j215 = {
        tEffet, fenetre, depart: { avec: departAvec, sans: departSans }, fin: { avec: finAvec, sans: finSans },
        surcout, revenuPerdu: Rs - Ra, revenuSans: Rs, cout: (surcout + Rs - Ra) / Rs, sans: { matiere: { ecartMax: matQ.ecartMax } },
      };
    }
  }
  const e = etatPartie(P);
  let biomasse = 0; for (let a = 0; a < org.n; a++) biomasse += monde.m[org.liste[a]];
  let ticEtape4 = null;
  if (A !== null) for (const d of A.decisions) if (d.commandes.some(c => c.type === 'regler' && c.parametre === 'garde')) { ticEtape4 = d.tic; break; }
  const avancement = goal(monde, 1).avancement;
  const ligne = {
    lieu: 'lampe', variante, graine, donnees: dn, tics: monde.tic,
    issue: { etat: e.etat, tic: monde.etat.lieu.issue.tic, cause: e.cause }, ticGagne, avancement,
    score: scoreLieu({ ticGagne, avancement }), biomasse, cellulesFin: org.n, curiositeFin: org.etat.curiosite,
    f6: { ticRevele, ticTenu, distMin, lampe: f6Lampe, lampe1: f6Lampe1 }, ticEtape4, lampe, j215,
    empreinteFin: empreintePartie(P), matiere: { ecartMax: mat.ecartMax },
  };
  if (explo !== null) ligne.exploratrices = explo;
  ligne.secondes = +((performance.now() - t0) / 1000).toFixed(2);
  return ligne;
}

// --------------------------------------------------------------------------------------------- verdict d'un essai

/** Le score de lieu du § 2.1 : 1 + (fin − t_v)/fin pour une victoire au tic t_v, sinon l'avancement final. */
// décision 77 (c) : un lieu non gagné est borné à 0,999 (goal() peut rendre l'avancement 1 sans victoire)
export function scoreLieu(l, fin = FIN) { return l.ticGagne !== null && l.ticGagne !== undefined ? 1 + (fin - l.ticGagne) / fin : Math.min(l.avancement, 0.999); }

// somme compensée (Neumaier) : la moyenne de valeurs égales leur est égale
function somme(v) {
  let s = 0, c = 0;
  for (const x of v) { const t = s + x; c += Math.abs(s) >= Math.abs(x) ? (s - t) + x : (x - t) + s; s = t; }
  return s + c;
}
const gagne = l => l.ticGagne !== null && l.ticGagne !== undefined;
const mediane = v => { if (v.length === 0) return null; const s = [...v].sort((a, b) => a - b), k = s.length >> 1; return s.length % 2 ? s[k] : (s[k - 1] + s[k]) / 2; };

function parGraine(lignes, variante) {
  const L = lignes.filter(l => l.variante === variante).sort((a, b) => a.graine - b.graine);
  if (L.length !== GRAINES_LAMPE.length || L.some((l, k) => l.graine !== GRAINES_LAMPE[k])) {
    throw new RangeError(`La lampe : les graines 1 à 20 de ${variante}, une fois chacune (reçu : ${L.map(l => l.graine).join(', ') || 'aucune'})`);
  }
  return L;
}

/**
 * Le verdict d'un essai sur les lignes du § 4.5 (les graines 1 à 20 des variantes complet, sansParade, force0,
 * ruee, avance5400 et prive ; RangeError sinon). « Quand avancer » se lit sur la ruée (décision 89 c ; avant, sur avance0).
 * J2-15 (refondé à la décision 89 c) : au plus 2 graines sans lampe sur sansParade ; le coût moyen sans parade (sansParade)
 * au moins le double du coût moyen avec la parade (complet), celui-ci au plus 20 % ; avant (décision 88 b), « moyenne
 * sansParade dans [8 %, 12 %] ».
 * (b), refondue par la décision 2 du § 0.8 du J3 (seuils de la passe de conception) et la décision 63 (S8S, critères de
 * la tâche : « (b) F6 tenu pendant la première lampe ≥ 50 % ») : le Scripté complet tient F6 au moins un tic pendant la
 * première lampe (f6.lampe > 0) dans au moins la moitié des graines (10 sur 20). Forme ancienne (décision 28 a du J2) :
 * « F6 tenu avant l'étape 4, 16 sur 20 » ; elle est publiée sans seuil (detail.b.avantEtape4) : sous S8S l'étape 4 se
 * joue à la première annonce et F6 n'est révélé qu'après (contre-t2.md, D1).
 * (c) publiée sans seuil (même décisions : seuils (a) et (b) seuls ; « le novice privé de Curiosité ne gagne plus La
 * lampe : c'est voulu ») : detail.c compte les graines où aucune cellule du novice privé ne vient à 12 cellules ou moins
 * de F6. Forme ancienne (décision 28 a du J2) : « (c) au moins 18 sur 20 », une ligne de `tient`.
 * Rend { passe, tient : { j233, j215, j238, ruee, avance5400, a, b }, manques (noms des lignes qui manquent), detail
 * (comptes, médianes, Wilson), j215 : { moyenne (sans parade), parade (avec), min, max, sansLampe, cause : 'sansLampe' |
 * 'bas' (sans < 2 × avec) | 'haut' (avec > 20 %) } }.
 */
export function verdictLampe(lignes) {
  const C = parGraine(lignes, 'complet'), F0 = parGraine(lignes, 'force0'), A0 = parGraine(lignes, 'ruee');
  const A54 = parGraine(lignes, 'avance5400'), PR = parGraine(lignes, 'prive'), SP = parGraine(lignes, 'sansParade'), n = GRAINES_LAMPE.length;
  const compte = (L, f) => L.reduce((s, l, k) => s + (f(l, k) ? 1 : 0), 0);
  const priveePerd = compte(PR, l => !gagne(l));
  const victoiresAvant = compte(C, l => gagne(l) && l.ticGagne < SEUIL_J238);
  const plusTard = V => compte(V, (l, k) => !gagne(l) || (gagne(C[k]) && 10 * l.ticGagne >= 11 * C[k].ticGagne));
  const ruee = plusTard(A0), avance5400 = plusTard(A54);
  const forcePerd = compte(F0, l => !gagne(l));
  const f6Avant = compte(C, l => l.f6.ticTenu >= 0 && (l.ticEtape4 === null || l.ticEtape4 === undefined || l.f6.ticTenu < l.ticEtape4));
  const f6Lampe = compte(C, l => (l.f6.lampe ?? 0) > 0), SEUIL_B = Math.ceil(n / 2);
  const loin = compte(PR, l => l.f6.distMin > 12);
  const coutsDe = L => L.filter(l => l.j215 !== null && l.j215 !== undefined).map(l => l.j215.cout);
  const couts = coutsDe(SP), sansLampe = n - couts.length, avecParade = coutsDe(C);
  const moyenne = couts.length ? somme(couts) / couts.length : null;
  const moyenneParade = avecParade.length ? somme(avecParade) / avecParade.length : null;
  const EPS = 1e-12;
  let cause = null;
  if (sansLampe > 2 || moyenne === null || moyenneParade === null) cause = 'sansLampe';
  else if (moyenneParade > 0.20 + EPS) cause = 'haut';
  else if (moyenne < 2 * moyenneParade - EPS) cause = 'bas';
  const tient = {
    j233: priveePerd >= 16, j215: cause === null, j238: victoiresAvant === n, ruee: ruee >= 16, avance5400: avance5400 >= 16,
    a: forcePerd >= 18, b: f6Lampe >= SEUIL_B,
  };
  const NOMS = { j233: 'J2-33', j215: 'J2-15', j238: 'J2-38', ruee: 'ruee', avance5400: 'avance5400', a: 'a', b: 'b' };
  const manques = Object.keys(tient).filter(k => !tient[k]).map(k => NOMS[k]);
  const tv = L => L.filter(gagne).map(l => l.ticGagne);
  const detail = {
    j233: { perdues: priveePerd, n, seuil: 16, wilson: wilson(priveePerd, n) },
    j238: { avant6000: victoiresAvant, victoires: tv(C).length, n, medianeTv: mediane(tv(C)), maxTv: tv(C).length ? Math.max(...tv(C)) : null },
    ruee: { tenues: ruee, n, seuil: 16, victoires: tv(A0).length, medianeTv: mediane(tv(A0)) },
    avance5400: { tenues: avance5400, n, seuil: 16, victoires: tv(A54).length, medianeTv: mediane(tv(A54)) },
    a: { perdues: forcePerd, n, seuil: 18, victoires: tv(F0).length, medianeTv: mediane(tv(F0)) },
    b: { tenues: f6Lampe, n, seuil: SEUIL_B, avantEtape4: f6Avant, revele: compte(C, l => l.f6.ticRevele >= 0), medianeRevele: mediane(C.filter(l => l.f6.ticRevele >= 0).map(l => l.f6.ticRevele)) },
    c: { tenues: loin, n, distMin: Math.min(...PR.map(l => l.f6.distMin)) },
    // décision 63 du J3 (S8S) : parties du Scripté complet où F6 est tenu au moins un tic pendant la première lampe
    f6Lampe: { parties: C.length, tenues: f6Lampe },
    parade: { avec: moyenneParade, sans: moyenne, rapport: moyenneParade !== null && moyenne ? moyenneParade / moyenne : null },
  };
  return {
    passe: manques.length === 0, tient, manques, detail,
    j215: { moyenne, parade: moyenneParade, min: couts.length ? Math.min(...couts) : null, max: couts.length ? Math.max(...couts) : null, sansLampe, avecLampe: couts.length, cause },
  };
}

// --------------------------------------------------------------------------------------------- leviers

// (décision 68 d du J3 : le levier (c) est retiré, (c) n'a plus de levier ; avant, SANS_LEVIER = ['avance5400'])
const BAISSE = ['a', 'j233', 'ruee'], HAUSSE = ['j238', 'b'], SANS_LEVIER = ['avance5400', 'c'], ESSAIS_MAX = 37, PLAFOND = 40;
const memesDonnees = (a, b) => a.richesse10 === b.richesse10 && a.pasQuantite === b.pasQuantite && a.richesseF6 === b.richesseF6
  && memePlace(a.place, b.place) && a.dureeLampe === b.dureeLampe;

/**
 * Le levier suivant de la vérification (§ 4.5 ; décisions 28 a et 29), d'après les essais joués dans l'ordre
 * ([{ donnees, verdict : { tient, j215 } }]) et la projection du Choix 59 pour l'essai suivant (heures-cœur). Rend
 * { action : 'tenu' | 'essai' | 'echec' | 'directeur', levier, donnees, raison }. Lectures (rapport du lot L) : une ligne
 * qu'aucun levier ne corrige (variante du tic 5 400, trop de graines sans lampe), une ligne neuve qui manque pendant le
 * levier 3 ou la Vigilance, et la borne de 37 essais reviennent au directeur ; un levier épuisé, ou dont la valeur
 * suivante a déjà été jouée, mène à l'échec publié.
 * Depuis la décision 63 du J3 (contre-t2.md, D1), verdictLampe ne met plus (c) dans `tient` et (b) y est « F6 tenu pendant
 * la première lampe » : les leviers de (b) (décisions 28 a, 29 et 76) jouent pour la ligne refondue. Décision 68 (d) du
 * J3 : le levier (c) (levier 3 pour la ligne (c), décision 28 a) est retiré ; une ligne (c) qui manque, dans un verdict de
 * la forme du J2, n'a plus de levier et va au directeur.
 */
export function prochainEssai(essais, { projection = 0 } = {}) {
  const dernier = essais[essais.length - 1], t = dernier.verdict.tient, d = dernier.donnees;
  const manque = Object.keys(t).filter(k => t[k] === false);
  if (manque.length === 0) return { action: 'tenu', raison: 'les cinq lignes tiennent' };
  if (essais.length >= ESSAIS_MAX) return { action: 'directeur', raison: `borne de ${ESSAIS_MAX} essais atteinte` };
  if (projection > PLAFOND) return { action: 'directeur', raison: `projection ${projection} heures-cœur, au-delà de ${PLAFOND} (Choix 59)` };
  const joue = c => essais.some(e => memesDonnees(e.donnees, c));
  const essai = (levier, donnees, raison) => (joue(donnees) ? { action: 'echec', raison: `${raison} : valeur déjà jouée` } : { action: 'essai', levier, donnees, raison });
  const autres = manque.filter(k => k !== 'j215');
  const sansLevier = autres.filter(k => SANS_LEVIER.includes(k));
  if (sansLevier.length > 0) return { action: 'directeur', raison: `aucun levier ne couvre ${sansLevier.join(', ')}` };
  const enPlace = !memePlace(d.place, DONNEES_BASE.place), enVigilance = d.dureeLampe !== DONNEES_BASE.dureeLampe;
  // J2-15 seule : la Vigilance (durée de la lampe par pas de 60 tics, au plus 4 pas)
  if (autres.length === 0) {
    const j = dernier.verdict.j215 ?? {};
    if (j.cause !== 'bas' && j.cause !== 'haut') return { action: 'directeur', raison: 'J2-15 manque par les graines sans lampe : la Vigilance n\'y peut rien' };
    const pas = essais.filter(e => e.donnees.dureeLampe !== DONNEES_BASE.dureeLampe).length;
    if (pas >= 4) return { action: 'echec', raison: 'J2-15 : les 4 pas de Vigilance sont joués' };
    const duree = d.dureeLampe + (j.cause === 'bas' ? 60 : -60);
    return essai('vigilance', { ...d, dureeLampe: duree }, `J2-15 seule manque (${j.cause}) : durée de la lampe ${duree}`);
  }
  if (enVigilance) return { action: 'directeur', raison: `${autres.join(', ')} manque pendant la Vigilance` };
  if (enPlace) {
    // décision 76 : à une place neuve, (b) encore (avec J2-38) → la place suivante
    if (autres.includes('b') && autres.every(k => k === 'b' || k === 'j238')) return placeSuivante(essais);
    return { action: 'directeur', raison: `${autres.join(', ')} manque à une place neuve de F6` };
  }
  const baisse = autres.filter(k => BAISSE.includes(k)), hausse = autres.filter(k => HAUSSE.includes(k));
  // fin du levier 1 : (a) a manqué en même temps que J2-38 ou (b)
  const fin1 = essais.some(e => e.verdict.tient.a === false && (e.verdict.tient.j238 === false || e.verdict.tient.b === false));
  if (baisse.length > 0 && hausse.length > 0) {
    if (baisse.length === 1 && baisse[0] === 'a') {
      if (d.richesseF6 >= 25) return { action: 'echec', raison: 'levier 2 bis épuisé (richesse10 de F6 à 25)' };
      return essai('2 bis', { ...d, richesseF6: d.richesseF6 + 1 }, `(a) et ${hausse.join(', ')} manquent ensemble : richesse10 de F6 ${d.richesseF6 + 1}`);
    }
    return { action: 'directeur', raison: `les leviers se contredisent : ${baisse.join(', ')} à la baisse, ${hausse.join(', ')} à la hausse` };
  }
  if (hausse.length > 0) {
    const r = hausseSuivante(essais, d, hausse, fin1, essai);
    // décision 76 : le levier 3 (place de F6) s'ouvre aussi pour (b), avant l'échec publié
    return r.action === 'echec' && hausse.includes('b') ? placeSuivante(essais) : r;
  }
  // baisse seule
  if (!fin1 && d.pasQuantite === 0 && d.richesseF6 === DONNEES_BASE.richesseF6 && d.richesse10 > 8) {
    return essai('1', { ...d, richesse10: d.richesse10 - 1 }, `${baisse.join(', ')} manque : richesse10 ${d.richesse10 - 1}`);
  }
  if (baisse.includes('a') && d.richesse10 === 8 && d.richesseF6 === DONNEES_BASE.richesseF6) {
    if (d.pasQuantite >= 4) return { action: 'echec', raison: 'levier 2 épuisé (quantités à 60 %)' };
    return essai('2', { ...d, pasQuantite: d.pasQuantite + 1 }, `(a) manque à la richesse 8 : quantités à ${100 - 10 * (d.pasQuantite + 1)} %`);
  }
  return { action: 'echec', raison: `${baisse.join(', ')} manque et aucun levier ne reste` };
}

// levier 1 à la hausse (J2-38, (b)) ; un échec y ouvre le levier 3 quand (b) manque (décision 76)
function hausseSuivante(essais, d, hausse, fin1, essai) {
  if (essais.length === 1) return { action: 'echec', raison: `${hausse.join(', ')} manque au premier essai : la hausse est impossible` };
  if (fin1) return { action: 'echec', raison: 'le levier 1 a pris fin' };
  if (d.richesseF6 !== DONNEES_BASE.richesseF6 || d.pasQuantite !== 0) return { action: 'echec', raison: `${hausse.join(', ')} manque après les leviers 2 ou 2 bis` };
  if (d.richesse10 >= 15) return { action: 'echec', raison: 'richesse10 déjà à 15' };
  return essai('1', { ...d, richesse10: d.richesse10 + 1 }, `${hausse.join(', ')} manque : richesse10 ${d.richesse10 + 1}`);
}

const manquesDe = e => Object.keys(e.verdict.tient).filter(k => e.verdict.tient[k] === false);

// levier 3 : la place suivante de la liste, avec les données du pas où le plus de lignes tenaient (à égalité, la plus haute)
function placeSuivante(essais) {
  const base = essais.filter(e => memePlace(e.donnees.place, DONNEES_BASE.place));
  const tenues = e => Object.values(e.verdict.tient).filter(Boolean).length;
  let meilleur = base[0];
  for (const e of base) {
    const a = e.donnees, b = meilleur.donnees;
    const plusHaute = a.richesse10 > b.richesse10 || (a.richesse10 === b.richesse10 && (a.pasQuantite < b.pasQuantite || (a.pasQuantite === b.pasQuantite && a.richesseF6 > b.richesseF6)));
    if (tenues(e) > tenues(meilleur) || (tenues(e) === tenues(meilleur) && plusHaute)) meilleur = e;
  }
  const joues = essais.map(e => e.donnees.place);
  const p = PLACES_OUEST.find(pl => !joues.some(j => memePlace(j, pl)));
  if (p === undefined) return { action: 'echec', raison: 'levier 3 épuisé (16 places)' };
  return { action: 'essai', levier: '3', donnees: { ...meilleur.donnees, place: [...p] }, raison: `${manquesDe(essais[essais.length - 1]).join(', ')} manque : F6 en (${p[0]}, ${p[1]})` };
}

// --------------------------------------------------------------------------------------------- coût

/** Le haut de la table du § 2.1 sans la vérification de La lampe ni les pas de Vigilance (heures-cœur). */
export const TABLE_SANS_VERIFICATION = 31.82;
const SECONDES_HAUT = 10.8;
/** Les heures-cœur d'un essai : la somme des durées de calcul de ses parties. */
export function heuresEssai(lignes) { return lignes.reduce((s, l) => s + l.secondes, 0) / 3600; }
/**
 * La projection du Choix 59 avant un essai (décision 29 e) : la table du § 2.1 sans la vérification, mise à l'échelle
 * du coût mesuré d'une partie de La lampe quand il dépasse le haut du cahier (10,8 s ; jamais en dessous de la table
 * écrite), plus les essais joués et l'essai suivant (heures-cœur).
 */
export function projeter({ joues = [], prochain, secondesPartie = null, secondesAvant = [], table = TABLE_SANS_VERIFICATION }) {
  // décision 82 (c) : un coût par partie au-delà du double de la médiane des essais d'avant est une mesure faussée (une
  // autre charge sur la machine) ; l'outil refuse d'en projeter
  if (secondesPartie !== null && secondesAvant.length > 0) {
    const t = [...secondesAvant].sort((x, y) => x - y), k = t.length >> 1, med = t.length % 2 ? t[k] : (t[k - 1] + t[k]) / 2;
    if (secondesPartie > 2 * med) throw new RangeError(`coût faussé : ${secondesPartie} s par partie, plus du double de la médiane d'avant (${med} s) ; rejouer l'essai seul sur la machine (décision 82 c)`);
  }
  const facteur = secondesPartie === null ? 1 : Math.max(1, secondesPartie / SECONDES_HAUT);
  return Math.round((table * facteur + joues.reduce((a, b) => a + b, 0) + prochain) * 1e9) / 1e9;
}

// --------------------------------------------------------------------------------------------- J2-26, Curiosité

/**
 * J2-26, ligne Curiosité à La lampe (décision 28 b) : l'expert, Curiosité forcée à 0, 1 et 2 sur les graines 1 à 20
 * (variantes niche0, niche1, niche2 ; RangeError sinon). La valeur 0 est publiée (moyenne) hors du seuil ; entre 1 et
 * 2, la meilleure de chaque graine au score de lieu, puis à la biomasse vivante finale ; une égalité qui persiste ne
 * compte pour aucune. Seuil : aucune n'a le meilleur score dans plus de 70 % des graines (14), chacune l'a dans au moins
 * 2. Rend { passe, meilleur : { 1, 2 }, egalites, moyennes : { 0, 1, 2 } }.
 */
export function nicheCuriosite(lignes) {
  const N = [0, 1, 2].map(c => parGraine(lignes, `niche${c}`));
  const meilleur = { 1: 0, 2: 0 };
  let egalites = 0;
  for (let k = 0; k < GRAINES_LAMPE.length; k++) {
    const a = N[1][k], b = N[2][k], sa = scoreLieu(a), sb = scoreLieu(b);
    if (sa > sb) meilleur[1]++; else if (sb > sa) meilleur[2]++;
    else if (a.biomasse > b.biomasse) meilleur[1]++; else if (b.biomasse > a.biomasse) meilleur[2]++; else egalites++;
  }
  const moy = L => L.reduce((s, l) => s + scoreLieu(l), 0) / L.length;
  const max = Math.floor(0.7 * GRAINES_LAMPE.length);
  return { passe: meilleur[1] <= max && meilleur[2] <= max && meilleur[1] >= 2 && meilleur[2] >= 2, meilleur, egalites, moyennes: { 0: moy(N[0]), 1: moy(N[1]), 2: moy(N[2]) } };
}

// --------------------------------------------------------------------------------------------- ligne de commande

const lire = f => readFileSync(f, 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l));

if (import.meta.url === `file://${process.argv[1]}`) {
  const args = process.argv.slice(2), val = (n, d) => { const k = args.indexOf(n); return k >= 0 ? args[k + 1] : d; };
  if (args.includes('--verdict')) {
    const lignes = lire(args[args.indexOf('--verdict') + 1]), v = verdictLampe(lignes);
    console.log(JSON.stringify({ donnees: lignes[0].donnees, heures: heuresEssai(lignes), parties: lignes.length, ...v }));
    process.exitCode = v.passe ? 0 : 1;
  } else if (args.includes('--prochain')) {
    const fichiers = args.slice(args.indexOf('--prochain') + 1), essais = [], heures = [];
    for (const f of fichiers) { const L = lire(f); essais.push({ donnees: L[0].donnees, verdict: verdictLampe(L) }); heures.push(heuresEssai(L)); }
    const parPartie = f => { const C = lire(f).filter(l => l.variante === 'complet'); return C.reduce((s, l) => s + l.secondes, 0) / C.length; };
    const sp = parPartie(fichiers[fichiers.length - 1]), avant = fichiers.slice(0, -1).map(parPartie);
    const projection = projeter({ joues: heures, prochain: heures[heures.length - 1], secondesPartie: sp, secondesAvant: avant });
    console.log(JSON.stringify({ projection, secondesPartieComplet: sp, heuresJouees: heures, ...prochainEssai(essais, { projection }) }));
  } else if (args.includes('--niches')) {
    console.log(JSON.stringify(nicheCuriosite(lire(args[args.indexOf('--niches') + 1]))));
  } else {
    const variantes = val('--variante', 'complet').split(','), [a, b] = val('--graines', '1-20').split('-').map(Number);
    const donnees = {
      richesse10: Number(val('--richesse10', 15)), pasQuantite: Number(val('--quantite', 0)), richesseF6: Number(val('--richesseF6', 20)),
      place: val('--place', DONNEES_BASE.place.join(',')).split(',').map(Number), dureeLampe: Number(val('--duree-lampe', DONNEES_BASE.dureeLampe)), // (la base, 720 depuis la décision 88 a ; avant, 600 écrit ici)
    };
    const sortie = val('--sortie', null), essai = val('--essai', null);
    for (const variante of variantes) for (let g = a; g <= (b ?? a); g++) {
      const l = jouerLampe({ graine: g, variante, donnees });
      if (essai !== null) l.essai = essai;
      const s = JSON.stringify(l);
      if (sortie) appendFileSync(sortie, s + '\n');
      console.log(`${variante} graine ${g} : ${l.issue.etat} (${l.issue.cause ?? '-'}) tic ${l.ticGagne ?? l.issue.tic} ; F6 révélé ${l.f6.ticRevele}, tenu ${l.f6.ticTenu} ; lampe ${l.lampe.interventions.length} ; ${l.secondes} s`);
    }
  }
}
