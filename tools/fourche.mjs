// PLASMODE v2 — le test de fourche de J2-35 (cahier du jalon 2, § 2.3, J2-35 ; § 0.5, décision 5 ; annexe A, D7 ; § 7.7,
// tâche 8 du lot L).
//
//   nice -n 19 node tools/fourche.mjs --lieu detour|contact|lampe [--graines 1-20] [--duree t] [--branche t] [--sortie f.jsonl]
//   node tools/fourche.mjs --agreger f1.jsonl f2.jsonl ...
//
// L'expert (horizon 10, § 2.2) joue le lieu à la graine g. À chaque fin de pouls, sa liste évaluée (evaluerExpert) dit si
// la décision est ouverte (Choix de formalisation du critère) : au moins deux candidats acceptés par les règles, autres que
// « ne rien faire », ont V > 0 et des valeurs proches (la plus petite des deux meilleures vaut au moins la moitié de la plus
// grande). Le jeu est découpé en fenêtres de 60 s (600 tics). Dans chaque fenêtre, les deux premières décisions ouvertes
// sont sauvées (instantanePartie) ; leurs options sont des rangs : rang 1 et rang 2 (ses deux meilleurs candidats, rangés
// par V puis par le départage de l'expert, acte compris) et « ne rien faire » (rang 0). Depuis l'état sauvé, chaque
// option est jouée (soumettreAutomate), puis l'expert finit le lieu (ou `--branche` tics, pour les essais) ; la branche
// rend le score de lieu (§ 2.1) et la biomasse vivante finale (départage à score égal).
//
// Lignes : { critere: 'J2-35', type: 'base', lieu, graine, duree, issue, ticGagne, score, finTic, decisions, ouvertes
// [tics], plusLongTrou (tics), temps } et, par décision sauvée, { critere: 'J2-35', type: 'decision', lieu, graine,
// fenetre, decision (1 | 2), tic, options [{ rang, commande, V, score, biomasse, ticGagne, issue }], temps }.
//
// Agrégation (--agreger) par lieu : une fenêtre existe tant que la moitié au moins des graines n'ont pas fini le lieu ; une
// décision (1re ou 2e de la fenêtre) compte si l'écart entre le meilleur et le pire score moyen des rangs dépasse 5 % du
// meilleur et si aucun rang n'est le meilleur dans plus de 70 % des graines qui ont cette décision (à score égal, la
// biomasse départage ; une graine où les options restent égales ne compte pour aucune). Seuil : décisions qui comptent /
// fenêtres ≥ 1 ; aucune graine sans décision ouverte pendant plus de 90 s (900 tics).
//
// Aucun état neuf : la partie de base est celle de l'expert joué seul (même décision, même soumission) ; les branches sont
// des parties restaurées de l'instantané.
import { readFileSync, writeFileSync, appendFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { performance } from 'node:perf_hooks';
import {
  creerPartie, avancerPartie, evenements, etatPartie, empreintePartie, mondeDe, instantanePartie, restaurerPartie, soumettreAutomate,
} from '../src/jeu/partie.js';
import { evaluerExpert, choisirExpert, creerExpert } from '../src/jeu/automates/expert.js';
import { goal } from '../src/logique/lieux/objectifs.js';
import { MERCI } from '../src/logique/traiter.js';
import { lireLieu, scoreLieu } from './arene-j2.mjs';

/** Les lieux du test de fourche (lieux 2 à 4). */
export const LIEUX_FOURCHE = Object.freeze(['detour', 'contact', 'lampe']);
/** Une fenêtre : 60 s de jeu. */
export const FENETRE = 600;
/** Le plus long trou permis sans décision ouverte : 90 s. */
export const TROU = 900;
const PERIODE = 60, HORIZON = 10;

// rang d'une liste évaluée : par V décroissant, puis code, indice de cible, acte (le départage de choisirExpert)
function avant(c, d) { return c.V > d.V || (c.V === d.V && (c.code < d.code || (c.code === d.code && (c.cible < d.cible || (c.cible === d.cible && c.acte < d.acte))))); }
/** Les deux meilleurs candidats autres que « ne rien faire », acceptés (V > −∞), dans l'ordre de l'expert. */
export function deuxMeilleurs(liste) {
  const v = liste.filter(c => c.commande !== null && c.V > -Infinity);
  v.sort((a, b) => (avant(a, b) ? -1 : avant(b, a) ? 1 : 0));
  return v.slice(0, 2);
}
/** Une décision ouverte : deux candidats (hors « ne rien faire ») de V > 0, le second au moins la moitié du premier. */
export function ouverte(liste) {
  const [a, b] = deuxMeilleurs(liste);
  return !!(a && b && b.V > 0 && Number.isFinite(a.V) && b.V >= 0.5 * a.V);
}
// la commande que l'expert joue pour un candidat (decision 86 d : la coupe sans jeton rappelle d'abord l'épingle la plus ancienne)
const commandeDe = c => (c === null ? null : c.sansJeton !== undefined ? { type: 'rappeler', org: 1, epingle: c.sansJeton } : c.commande);
const biomasse = monde => { const o = monde.organismes[1]; let s = 0; for (let a = 0; a < o.n; a++) s += monde.m[o.liste[a]]; return s; };
const sansEst = c => (c === null ? null : JSON.parse(JSON.stringify(c)));

// une branche : depuis l'instantané, l'option est soumise, puis l'expert finit le lieu (ou `branche` tics)
function jouerBranche(source, sauvegarde, commande, branche, fin) {
  const Q = restaurerPartie(source, sauvegarde), m = mondeDe(Q), t0 = m.tic;
  if (commande !== null) soumettreAutomate(Q, 1, commande);
  const X = creerExpert(1, { horizon: HORIZON });
  X.derniereDecision = { tic: t0, commande };   // (la décision de ce tic est l'option jouée)
  let ticGagne = null;
  evenements(Q);
  const limite = branche === null ? fin : Math.min(fin, t0 + branche);
  while (m.tic < limite) {
    if (avancerPartie(Q, 1) === 0) break;
    for (const e of evenements(Q)) if (e.type === 'lieuGagne' && ticGagne === null) ticGagne = e.tic;
    X.jouer(Q);
    if (etatPartie(Q).etat !== 'enCours') break;
  }
  const e = etatPartie(Q), gagne = e.etat === 'gagne', avancement = goal(m, 1).avancement;
  return { score: +scoreLieu({ gagne, ticGagne, fin: source.fin, avancement }).toFixed(4), biomasse: +biomasse(m).toFixed(3), ticGagne, issue: e.etat };
}

/** Joue la graine `graine` du lieu `lieu` et ses branches ; `ecrire(ligne)` pour chaque ligne. */
export function jouerFourche({ lieu, graine, duree = null, branche = null }, ecrire) {
  const t0 = performance.now(), source = lireLieu(lieu), P = creerPartie(source, { graine }), monde = mondeDe(P);
  const fin = duree ?? source.fin + MERCI.duree + 10, ouvertes = [], parFenetre = new Map();
  let ticGagne = null, decisions = 0;
  evenements(P);
  for (let t = 0; t < fin; t++) {
    if (avancerPartie(P, 1) === 0) break;
    for (const e of evenements(P)) if (e.type === 'lieuGagne' && ticGagne === null) ticGagne = e.tic;
    const e = etatPartie(P);
    if (e.etat !== 'enCours') break;
    const tic = monde.tic;
    if (tic === 0 || tic % PERIODE !== 0 || e.pioche) continue;
    // la décision de l'expert (creerExpert.jouer, à l'identique), et sa liste évaluée
    const liste = evaluerExpert(monde, 1, { horizon: HORIZON }), choisi = liste[choisirExpert(liste)];
    decisions++;
    if (ouverte(liste)) {
      ouvertes.push(tic);
      const w = Math.floor(tic / FENETRE), k = (parFenetre.get(w) ?? 0) + 1;
      if (k <= 2) {
        parFenetre.set(w, k);
        const td = performance.now(), sauvegarde = instantanePartie(P), [a, b] = deuxMeilleurs(liste);
        const options = [[1, a], [2, b], [0, null]].map(([rang, c]) => ({ rang, commande: sansEst(commandeDe(c)), V: c === null ? 0 : c.V, ...jouerBranche(source, sauvegarde, commandeDe(c), branche, fin) }));
        ecrire({ critere: 'J2-35', type: 'decision', lieu, graine, fenetre: w, decision: k, tic, options, temps: +((performance.now() - td) / 1000).toFixed(2) });
      }
    }
    const c = commandeDe(choisi.commande === null ? null : choisi);
    if (c !== null) soumettreAutomate(P, 1, c);
  }
  const e = etatPartie(P), gagne = e.etat === 'gagne', finTic = monde.tic;
  let trou = 0, prec = 0;
  for (const t of [...ouvertes, finTic]) { if (t - prec > trou) trou = t - prec; prec = t; }
  const ligne = {
    critere: 'J2-35', type: 'base', lieu, graine, duree: fin, issue: { etat: e.etat, cause: e.cause ?? null, tic: e.tic }, ticGagne,
    score: +scoreLieu({ gagne, ticGagne, fin: source.fin, avancement: goal(monde, 1).avancement }).toFixed(4), finTic, decisions, ouvertes,
    plusLongTrou: trou, empreinte: empreintePartie(P), temps: +((performance.now() - t0) / 1000).toFixed(2),
  };
  ecrire(ligne);
  return ligne;
}

/** L'agrégation de J2-35 par lieu (voir l'en-tête). */
export function agregerFourche(lignes) {
  const r = {};
  for (const lieu of LIEUX_FOURCHE) {
    const bases = new Map(), decs = [];
    for (const l of lignes) if (l.critere === 'J2-35' && l.lieu === lieu) { if (l.type === 'base') bases.set(l.graine, l); else if (l.type === 'decision') decs.push(l); }
    if (bases.size === 0) continue;
    const n = bases.size, fins = [...bases.values()].map(b => b.finTic);
    let fenetres = 0;
    for (let w = 0; fins.filter(f => f > w * FENETRE).length * 2 >= n; w++) fenetres++;
    const detail = [];
    let comptent = 0;
    for (let w = 0; w < fenetres; w++) for (const k of [1, 2]) {
      const v = decs.filter(d => d.fenetre === w && d.decision === k && bases.has(d.graine));
      if (!v.length) continue;
      const moy = rang => v.reduce((a, d) => a + d.options.find(o => o.rang === rang).score, 0) / v.length;
      const moyennes = { 1: moy(1), 2: moy(2), 0: moy(0) }, best = Math.max(...Object.values(moyennes)), pire = Math.min(...Object.values(moyennes));
      const meilleurs = { 1: 0, 2: 0, 0: 0 };
      let comptees = 0;
      for (const d of v) {
        const o = [...d.options].sort((x, y) => y.score - x.score || y.biomasse - x.biomasse);
        if (o[0].score === o[1].score && o[0].biomasse === o[1].biomasse) continue;
        meilleurs[o[0].rang]++; comptees++;
      }
      const ecart = best > 0 ? (best - pire) / best : 0, partMax = comptees ? Math.max(...Object.values(meilleurs)) / comptees : 1;
      const compte = ecart > 0.05 && comptees > 0 && partMax <= 0.7;
      if (compte) comptent++;
      detail.push({ fenetre: w, decision: k, graines: v.length, moyennes, ecart: +ecart.toFixed(4), meilleurs, partMax: +partMax.toFixed(3), compte });
    }
    const trous = [...bases.values()].filter(b => b.plusLongTrou > TROU).map(b => [b.graine, b.plusLongTrou]);
    const densite = fenetres ? comptent / fenetres : 0;
    r[lieu] = { graines: n, fenetres, comptent, densite: +densite.toFixed(3), trous, detail, passe: densite >= 1 && trous.length === 0,
      heures: [...bases.values(), ...decs].reduce((a, l) => a + (l.type === 'base' ? l.temps : 0), 0) / 3600 };
  }
  return r;
}

function lireArgs(argv) {
  const o = { lieu: null, graines: [1, 20], duree: null, branche: null, sortie: null, agreger: null };
  for (let a = 0; a < argv.length; a++) {
    const v = argv[a];
    if (v === '--lieu') o.lieu = argv[++a];
    else if (v === '--graines') { const [g0, g1] = argv[++a].split('-').map(Number); o.graines = [g0, g1 ?? g0]; }
    else if (v === '--duree') o.duree = Number(argv[++a]);
    else if (v === '--branche') o.branche = Number(argv[++a]);
    else if (v === '--sortie') o.sortie = argv[++a];
    else if (v === '--agreger') { o.agreger = argv.slice(a + 1); break; }
    else throw new RangeError(`fourche : argument inconnu « ${v} »`);
  }
  if (o.agreger === null && !LIEUX_FOURCHE.includes(o.lieu)) throw new RangeError(`fourche : --lieu ${LIEUX_FOURCHE.join('|')}`);
  return o;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const o = lireArgs(process.argv.slice(2));
  if (o.agreger) {
    const l = o.agreger.flatMap(f => readFileSync(f, 'utf8').split('\n').filter(Boolean).map(t => JSON.parse(t)));
    console.log(JSON.stringify(agregerFourche(l)));
  } else {
    if (o.sortie) writeFileSync(o.sortie, '');
    const ecrire = l => { const t = JSON.stringify(l); if (o.sortie) appendFileSync(o.sortie, t + '\n'); else console.log(t); };
    const bases = [];
    for (let g = o.graines[0]; g <= o.graines[1]; g++) bases.push(jouerFourche({ lieu: o.lieu, graine: g, duree: o.duree, branche: o.branche }, ecrire));
    console.log(JSON.stringify({ resume: { critere: 'J2-35', lieu: o.lieu, graines: o.graines, ouvertes: bases.map(b => b.ouvertes.length), temps: bases.reduce((a, b) => a + b.temps, 0) } }));
  }
}
