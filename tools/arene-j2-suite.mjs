// PLASMODE v2 — l'arène des batteries restantes du jalon 2 (cahier du jalon 2, § 2.1, § 2.3 ; § 7.7, tâche 9 (suite) du
// lot L ; § 0.25, décision 90 g). Elle joue sous Node, par partie.js et les automates du § 2.2, les critères des nuits 2 et
// 3 que tools/arene-j2.mjs ne joue pas, écrit une ligne JSON par partie (format du § 2.1) et en tire les verdicts
// (`agregerSuite`). tools/arene.mjs la sert :
//
//   nice -n 19 node tools/arene.mjs --critere J2-nn --lieu <lieu> --variante <variante> [--graines a-b] [--duree t]
//        [--sortie f.jsonl]
//   node tools/arene.mjs --agreger f1.jsonl ...      (une ligne agregerJ2, puis une ligne agregerSuite)
//
// Critères (lieux et variantes : CRITERES_SUITE[c].lieux, .variantes(lieu)) :
//   J2-34  place de référence, objectif ouvrage, 6 000 tics : l'expert (notions appel, cran, poussee, rendre) ; le joueur à
//          charges fixes (l'expert, cadran bloqué au Calme : option cranBloque 1).
//   J2-26  l'expert, réglage forcé au tic 0 et bloqué (reglagesForces) : cran 1, 2, 4 sur les lieux 2 à 4 ; Curiosité 0, 1,
//          2 sur La lampe (tools/verif-lampe.mjs, variantes niche0 à niche2 : La lampe seule, hors campagne).
//   J2-03  duelMiroir (b = 0,15), expert contre expert (objectif duel), 6 000 tics ; batterie 1 permutée, batterie 2
//          tournée (option disposition de la scène) ; décision 91 (b) : les mêmes avec la même souche aux deux organismes
//          (permuteeMeme, tourneeMeme : option souche2 1 de la scène ; une course, sans contact).
//   J2-07  l'expert avec et sans la notion rendre, lieux 2 à 4, partie prolongée jusqu'à la durée du lieu (§ 2.1) ; la
//          matière de l'organisme 1 au dernier tic.
//   J2-18  les parties de l'expert de J2-32 (horizon 10, les 4 lieux) rejouées avec les relevés : J2-18 (a, c), J2-19 (a),
//          J2-21, J2-23, J2-24 et, à Premier contact, J2-02 (b) (releverEpisodes) ; même partie que J2-32 (empreinte).
//   J2-13  le Scripté des lieux 2 à 4 : matière, bilan, lignes L0 à L7, arrondi et Échanges vérifiés à chaque tic.
//   J2-15  La lampe, Scripté complet et sans parade (tools/verif-lampe.mjs, branche restaurée au tic d'application).
//   J2-16  place de référence, objectif ouvrage, l'expert (notions appel, poussee, rendre), cran forcé et bloqué ; Fragilité
//          et boucles au tic 3 000 ; au Franc, la partie va à 6 000 tics : J2-18 (b) (vies des Boucles) et J2-22 (Murray,
//          au tic 3 000).
//   J2-17  même place, 6 000 tics, Calme et Fort, sans coupe, avec les coupes de l'arène (1 200, 2 400, 3 600, 4 800), et au
//          Calme la seule coupe du tic 3 000 ; revenu par pouls et cumulé ; J2-42 (écart[S] au tic 6 000, Fort).
//   J2-25  l'état de fin du pouls tiré (hash32(graine, 25)) d'une partie de l'expert, lieux 2 à 4 ; une branche par
//          réglage et par valeur, 600 tics sans commande ; aperçu contre mesure.
//   J2-27  (a) l'allèle exprimé dès le tic 0 (génome porté), l'expert, lieux 2 à 4, contre le sauvage ; (b, c) place de
//          référence, objectif ouvrage, l'expert, 9 000 tics : signature à 300 s, chiffres d'arène à 300, 600 et 900 s.
//   J2-53  une campagne d'Éveil à La lampe jouée par les Scriptés, Symbiote (Épargner) ou Prédateur (Dévorer) ; le carnet
//          de chaque lieu (creerCarnetActe1) nourri des trames que lit le Scripté, et la page de chaque jour.
//   J2-04  (b) Premier contact, Azur active, le Scripté, 6 000 tics : rotation inversée puis décalée, empreinte à chaque
//          seconde.
//   J2-12  (a) Premier contact, l'inerte, 6 000 tics (au-delà de l'issue) : Boucles visibles d'Azur à chaque passe,
//          naissances d'Azur à plus d'un arc.
//   J2-28  (f) La lampe, l'état de fin du Scripté : l'aperçu de Plasticité de chaque allèle du locus 0 contre le fantôme
//          de carte de 10 pouls (signe de ΔD par arête).
//   J2-80  (décision 36 ; décision 91 (b)) le gradient de compétence : l'inerte, l'aléatoire (graine de l'aléatoire = graine
//          de la partie), le naïf et le Scripté, lieux 2 à 4, jusqu'à la fin du lieu (+ 10 tics) ; Éveil n'y est pas soumis.
//
// Aucun état neuf : l'arène lit le monde après chaque tic et joue les automates hors du tic. Les durées (temps) sont
// celles de la machine qui joue ; au conteneur, elles sont prises sous charge.
import { readFileSync } from 'node:fs';
import { performance } from 'node:perf_hooks';
import {
  creerPartie, avancerPartie, evenements, etatPartie, empreintePartie, mondeDe, instantanePartie, restaurerPartie,
  soumettreJoueur, soumettreAutomate, choisirCarte, creerJumelle,
} from '../src/jeu/partie.js';
import { creerExpert, evaluerExpert, choisirExpert } from '../src/jeu/automates/expert.js';
import { goal } from '../src/logique/lieux/objectifs.js';
import { matiere } from '../src/logique/monde.js';
import { lireStructures, tableauDeBord } from '../src/logique/structures/index.js';
import { appliquerReglage } from '../src/logique/parametres.js';
import { hash32, LOCUS } from '../src/logique/evolution/genome.js';
import { LOT_PREMIERE_PIOCHE as ALLELES } from '../src/logique/evolution/alleles.js';   // (lot E1 du J3 : le lot de la première pioche, les 11 du J2)
import { puissance } from '../src/logique/alea.js';
import { lancerFantomeCarte, avancerFantomeCarte, resultatFantomeCarte } from '../src/logique/evolution/apercus-cartes.js';
import { TB_APERCU_CRAN, TB_APERCU_CURIOSITE, TB_APERCU_GARDE } from '../src/logique/trame-format.js';
import { creerSuiviEpisodes, suivreEpisodes, cloreSuivi, releverEpisodes } from '../src/logique/contact.js';
import { creerCampagne, finirLieu, graineDuLieu, LIEUX_ACTE_I } from '../src/jeu/campagne.js';
import { creerCarnetActe1, DUREE_LIGNE } from '../src/interface/carnet.js';
import { pageDuLieu } from '../src/interface/textes/campagne.js';
import { creerScripteLieu } from './automates/scriptes.mjs';
import { segmentCoupe } from './premiers-passages.mjs';
import { murrayMonde, mediane } from './murray.mjs';
import { releveRetours } from './stabilite-structures.mjs';
import { regleD13, wilson } from './arene.mjs';
import { creerInerte } from '../src/jeu/automates/inerte.js';
import { creerAleatoire } from '../src/jeu/automates/aleatoire.js';
import { creerNaif } from '../src/jeu/automates/naif.js';
import { regleBande } from './arene-j2.mjs';

/** Les données d'un lieu de l'acte I (src/logique/lieux/<nom>.json), copie neuve. */
const lireLieu = nom => JSON.parse(readFileSync(new URL(`../src/logique/lieux/${nom}.json`, import.meta.url), 'utf8'));
const FINS = Object.fromEntries(['eveil', 'detour', 'contact', 'lampe'].map(n => [n, lireLieu(n).fin]));
const FIN_REFERENCE = 6000, POULS = 60;

// ------------------------------------------------------------------------------------------------ outils communs

/** Le score de lieu (§ 2.1) : 1 + (fin − t_v)/fin pour une victoire, sinon l'avancement borné à 0,999 (décision 77 c). */
const scoreDe = (gagne, ticGagne, fin, avancement) => (gagne && ticGagne !== null ? 1 + (fin - ticGagne) / fin : Math.min(avancement ?? 0, 0.999));
/** Biomasse vivante : Σ m des cellules de l'organisme (comme tools/verif-lampe.mjs). */
const biomasse = (m, o) => { const g = m.organismes[o]; let s = 0; if (!g) return 0; for (let a = 0; a < g.n; a++) s += m.m[g.liste[a]]; return s; };
const extraitTotal = org => { const e = org.etat.cumul.extrait; let s = 0; for (let k = 0; k < e.length; k++) s += e[k]; return s; };

/**
 * La matière de `org` pour le nutriment k, recomptée depuis l'état (stock mobile, réserves, chantiers, tissu, trésors, reste
 * des Poussées) : la définition de tests/matiere-acte1.test.mjs (matiereDe), recopiée ici pour l'arène.
 */
export function matiereOrg(monde, org, k) {
  const P = org.P, liste = org.liste;
  let s = 0;
  for (let a = 0; a < org.n; a++) {
    const i = liste[a], mi = monde.m[i];
    s += (P.capacite[k] * mi + P.capaciteVeine[k] * monde.vol[i]) * monde.facteurC[i] * monde.phi[k][i] + monde.provision[k][i] + monde.chantier[k][i] + P.composition[k] * mi;
  }
  for (const H of org.etat.coeurs) s += H.tresor[k];
  if (k === 0) for (const p of monde.etatJ2.poussees) if (p.org === org.id) s += p.reste;
  return s;
}

/**
 * L'expert de o (decision de creerExpert, expert.js, à l'identique) dont on retire les candidats de certaines commandes
 * (`interdits` : types de commande) ; `options` : celles de evaluerExpert (horizon, cranBloque, objectif, sort).
 */
export function creerExpertFiltre(o, { interdits = [], ...options } = {}) {
  if (!interdits.length) return creerExpert(o, options);
  const ex = { nom: 'expert', derniereDecision: null, avant() {} };
  ex.apres = P => {
    const monde = mondeDe(P), tic = monde.tic;
    if (tic === 0 || tic % POULS !== 0) return;
    if (ex.derniereDecision !== null && ex.derniereDecision.tic === tic) return;
    const e = etatPartie(P);
    if (e.etat !== 'enCours' || e.pioche) return;
    const liste = evaluerExpert(monde, o, options).filter(c => c.commande === null || !interdits.includes(c.commande.type));
    const c = liste[choisirExpert(liste)];
    const commande = c.sansJeton !== undefined ? { type: 'rappeler', org: o, epingle: c.sansJeton } : c.commande;
    ex.derniereDecision = { tic, commande };
    if (commande !== null) soumettreAutomate(P, o, commande);
  };
  return ex;
}

/**
 * Joue une partie : `source` (lieu ou scène), `automates` (contrat avant/apres), `notions` (liste qui remplace celle du
 * monde, place de référence), `auDela` (la partie continue après son issue jusqu'à `duree` ; la pioche de La lampe est
 * fermée par la carte 0), `suivre(P, ev, t)` après chaque tic, `arreter(P)` ; rend { P, ticGagne, temps, joues }.
 */
export function jouer({ source, graine, automates = [], porte, reglagesForces, notions = null, duree, auDela = false, suivre = null, arreter = null, apresCreation = null }) {
  const t0 = performance.now(), P = creerPartie(source, { graine, porte, reglagesForces }), m = mondeDe(P);
  if (notions !== null) m.notions = Object.freeze([...notions]);
  if (apresCreation !== null) apresCreation(P);
  let ticGagne = null, joues = 0;
  evenements(P);
  for (const A of automates) A.avant(P);
  for (let t = 0; t < duree; t++) {
    let n = avancerPartie(P, 1, { auDela });
    if (n === 0 && auDela && etatPartie(P).pioche) { choisirCarte(P, { carte: 0 }); n = avancerPartie(P, 1, { auDela }); }
    if (n === 0) break;
    joues++;
    const ev = evenements(P);
    for (const e of ev) if (e.type === 'lieuGagne' && ticGagne === null) ticGagne = e.tic;
    if (suivre !== null) suivre(P, ev, t);
    for (const A of automates) A.apres(P, ev);
    const e = etatPartie(P);
    if (!auDela && e.etat !== 'enCours') break;
    if (arreter !== null && arreter(P)) break;
  }
  return { P, ticGagne, temps: (performance.now() - t0) / 1000, joues };
}

// la ligne commune d'une partie (§ 2.1)
function ligneDe(b, { P, ticGagne, temps }, fin) {
  const e = etatPartie(P), monde = mondeDe(P), avancement = goal(monde, 1).avancement, gagne = e.etat === 'gagne' || ticGagne !== null;
  return {
    critere: b.critere, lieu: b.lieu, automate: b.automate, variante: b.variante, graine: b.graine, duree: b.duree,
    issue: { etat: e.etat, cause: e.cause ?? null, tic: e.tic }, gagne, ticGagne,
    avancement: +(avancement ?? 0).toFixed(4), score: +scoreDe(gagne, ticGagne, fin, avancement).toFixed(4),
    cellules: monde.organismes[1]?.n ?? 0, biomasse: +biomasse(monde, 1).toFixed(6), empreinte: empreintePartie(P), temps: +Math.max(temps, 1e-3).toFixed(3),
  };
}

export const NOTIONS_OUVRAGE = ['appel', 'visee', 'cran', 'poussee', 'rendre'];        // § 4.8 : appel, cran, poussee, rendre
const NOTIONS_CADRAN = ['appel', 'visee', 'poussee', 'rendre'];                // J2-16 : appel, poussee, rendre (cran forcé)
export const SOURCE_OUVRAGE = { scene: 'reference', objectif: 'ouvrage' };

// ------------------------------------------------------------------------------------------------ J2-34, J2-26, J2-07

function partie34(b, d) {
  const charges = b.variante === 'chargesFixes';
  const A = creerExpert(1, charges ? { cranBloque: 1 } : {});
  const r = jouer({ source: SOURCE_OUVRAGE, graine: b.graine, automates: [A], notions: NOTIONS_OUVRAGE, duree: d ?? FIN_REFERENCE + 10 });
  return ligneDe(b, r, FIN_REFERENCE);
}

async function partie26(b, d) {
  if (b.variante.startsWith('curiosite')) {
    const { jouerLampe } = await import('./verif-lampe.mjs');
    const t0 = performance.now(), j = jouerLampe({ graine: b.graine, variante: `niche${b.variante.slice(-1)}`, duree: d ?? 7200 });
    const gagne = j.issue.etat === 'gagne' || j.ticGagne !== null;
    return {
      critere: b.critere, lieu: b.lieu, automate: 'expert', variante: b.variante, graine: b.graine, duree: b.duree, issue: j.issue, gagne, ticGagne: j.ticGagne,
      avancement: +j.avancement.toFixed(4), score: +scoreDe(gagne, j.ticGagne, FINS.lampe, j.avancement).toFixed(4), cellules: j.cellulesFin,
      biomasse: +j.biomasse.toFixed(6), empreinte: j.empreinteFin, temps: +Math.max((performance.now() - t0) / 1000, 1e-3).toFixed(3),
    };
  }
  const cran = Number(b.variante.slice(4));
  const r = jouer({ source: lireLieu(b.lieu), graine: b.graine, automates: [creerExpert(1)], reglagesForces: { cran }, duree: d ?? FINS[b.lieu] + 10 });
  return ligneDe(b, r, FINS[b.lieu]);
}

function partie07(b, d) {
  const A = creerExpertFiltre(1, { interdits: b.variante === 'sans' ? ['rendre'] : [] });
  const fin = FINS[b.lieu], r = jouer({ source: lireLieu(b.lieu), graine: b.graine, automates: [A], duree: d ?? fin, auDela: true });
  const m = mondeDe(r.P), org = m.organismes[1], l = ligneDe(b, r, fin);
  let M = 0; for (let k = 0; k < m.K; k++) M += matiereOrg(m, org, k);
  l.matiere = +M.toFixed(6); l.dernierTic = m.tic;
  return l;
}

// ------------------------------------------------------------------------------------------------ J2-03 : duel en miroir

/**
 * Le vainqueur d'un duel (**Choix** de l'arène, publié : l'objectif 6 « duel » n'a ni victoire ni défaite, § 3.10.9) : un
 * organisme sans cellule a perdu ; sinon, à la fin, la plus grande biomasse vivante gagne ; égales à 1e-9 près, nul.
 * Rend la part de l'organisme 1 : 1, 0 ou 0,5.
 */
export function vainqueurDuel({ n1, n2, b1, b2 }) {
  if (n1 === 0 && n2 === 0) return 0.5;
  if (n1 === 0) return 0;
  if (n2 === 0) return 1;
  if (Math.abs(b1 - b2) <= 1e-9 * Math.max(1, b1, b2)) return 0.5;
  return b1 > b2 ? 1 : 0;
}

function partie03(b, d) {
  const objectif = { type: 'duel' }, A = [creerExpert(1, { objectif }), creerExpert(2, { objectif })];
  const r = jouer({
    source: { scene: 'duelMiroir', disposition: b.variante.replace(/Meme$/, ''), souche2: b.variante.endsWith('Meme') ? 1 : 3 }, graine: b.graine, automates: A, duree: d ?? 6000, auDela: true,
    arreter: P => { const m = mondeDe(P); return m.organismes[1].n === 0 || m.organismes[2].n === 0; },
  });
  const m = mondeDe(r.P), n1 = m.organismes[1].n, n2 = m.organismes[2].n, b1 = biomasse(m, 1), b2 = biomasse(m, 2), part = vainqueurDuel({ n1, n2, b1, b2 });
  return {
    critere: b.critere, lieu: b.lieu, automate: 'expert', variante: b.variante, graine: b.graine, duree: b.duree,
    issue: { etat: part === 1 ? 'gagne' : part === 0 ? 'perdu' : 'nul', cause: n1 === 0 || n2 === 0 ? 'extinction' : 'biomasse', tic: m.tic },
    gagne: part === 1, ticGagne: null, part, avancement: part, score: part === 1 ? 1 : part === 0.5 ? 0.5 : 0,
    cellules: n1, cellules2: n2, biomasse: +b1.toFixed(6), biomasse2: +b2.toFixed(6), empreinte: empreintePartie(r.P), temps: +r.temps.toFixed(3),
  };
}

/** Une part avec des nuls comptés un demi (J2-03), jugée par D13 sur la bande [bas, haut] : k = Σ parts. */
export function regleBandeDemi(parts, bas, haut) {
  const n = parts.length, k = parts.reduce((a, p) => a + p, 0);
  return { ...regleBande(k, n, bas, haut), k };
}

/** Gain apparié (§ 2.1, D13) : moyenne des différences appariées (avec − témoin) rapportée à la moyenne du témoin. */
export function gainApparie(temoin, avec) {
  const n = Math.min(temoin.length, avec.length), d = [];
  for (let a = 0; a < n; a++) d.push(avec[a] - temoin[a]);
  const mt = temoin.slice(0, n).reduce((x, y) => x + y, 0) / n, md = d.reduce((x, y) => x + y, 0) / n;
  return { n, moyenneTemoin: mt, moyenneDiff: md, gain: md / mt, min: Math.min(...d), max: Math.max(...d) };
}

// ------------------------------------------------------------------------------------------------ J2-18 : l'expert relevé

const INSTANTS_21 = [1200, 3000, 4800];

function partie18(b, d) {
  const contact = b.lieu === 'contact';
  let suivi = null;
  const vies = new Map(), sortie = [], R3 = releveRetours({ dt: 0.1 }), types = {};
  const r = jouer({
    source: lireLieu(b.lieu), graine: b.graine, automates: [creerExpert(1, { horizon: 10 })], duree: d ?? FINS[b.lieu] + 10,
    apresCreation: P => { if (contact) suivi = creerSuiviEpisodes(mondeDe(P)); },
    suivre(P) {
      const m = mondeDe(P);
      if (suivi !== null) suivreEpisodes(suivi, m);
      if (m.tic % 10 !== 0) return;
      const org = m.organismes[1], n = lireStructures(m, org, sortie);
      R3.passe(m.tic, sortie);
      for (let k = 0; k < n; k++) {
        const s = sortie[k], v = vies.get(s.id);
        if (!v) vies.set(s.id, { type: s.type, depuis: s.depuis, vu: s.vu }); else { v.vu = Math.max(v.vu, s.vu); v.depuis = Math.min(v.depuis, s.depuis); }
      }
      if (INSTANTS_21.includes(m.tic) && etatPartie(P).etat === 'enCours') types[m.tic] = [...new Set(sortie.slice(0, n).map(s => s.type))].sort();
    },
  });
  const m = mondeDe(r.P), org = m.organismes[1], l = ligneDe(b, r, FINS[b.lieu]);
  const listes = [...vies.values()].map(v => ({ type: v.type, vie: v.vu - v.depuis, depuis: v.depuis }));
  const longues = listes.filter(v => v.vie >= 300);
  const bilan = R3.bilan(), tr = bilan.tronc || { vies: 0, retours: 0 };
  const F = org.etatJ2.accusFlux, joues = Math.max(1, l.issue.etat === 'enCours' ? m.tic : l.issue.tic);
  l.j18a = { structures: listes.length, au300: longues.length };
  l.j18c = { suivies300: longues.length, instantMedian300: mediane(longues.map(v => v.depuis + 300)) };
  l.j19a = { troncsAnnonces: tr.vies, retours: tr.retours };
  l.j21 = Object.fromEntries(INSTANTS_21.map(i => [i, types[i] ?? null]));
  l.j23 = { depense: +F.depense.toFixed(6), prelevement: +F.prelevement.toFixed(6) };
  l.j24 = { tempsRepu: F.tempsRepu, tics: joues, part: F.tempsRepu / joues };
  if (suivi !== null) {
    cloreSuivi(suivi, m);
    const e = releverEpisodes(suivi.evenements);
    l.j02b = { episodes: e.episodes.length, figes: e.figes.length, parOrg: [1, 2].map(o => ({ org: o, episodes: e.episodes.filter(x => x.org === o).length, figes: e.figes.filter(x => x.org === o).length })) };
  }
  return l;
}

// ------------------------------------------------------------------------------------------------ J2-13 : matière exacte

// les lignes L0 à L7 et les quatre termes de org (tests/matiere-acte1.test.mjs, termes, recopié)
function termes(org, k) {
  const cu = org.etat.cumul, cx = org.etatJ2.contact;
  const l0 = cu.extraitGisement[k], l1 = cu.extrait[k] - l0, l2 = cu.entretien[k], l3 = cu.pompe[k], l4 = cu.pertes[k];
  const l5 = cu.faim[k] + cu.perissable[k], l6 = cu.tropPlein[k] + cu.gaspille[k], l7 = cu.detritus[k] + cx.sol[k];
  const tR = l0 + l1, tE = 0 - (l2 + l3), tP = 0 - (l4 + l5 + l6 + l7), tX = cx.recu[k] - cx.cede[k] - cu.depense[k] + cx.sol[k];
  const echelle = Math.abs(l0) + Math.abs(l1) + l2 + l3 + l4 + l5 + l6 + l7 + cx.recu[k] + cx.cede[k] + cu.depense[k] + cx.sol[k];
  return { lignes: [l0, l1, l2, l3, l4, l5, l6, l7], tX, somme: tR + tE + tP + tX, echelle };
}

/** Le suivi de J2-13 (celui de tests/matiere-acte1.test.mjs, sans assertion) : `verifier()` après chaque tic ; pire et manques. */
export function suiviMatiere(monde) {
  const K = monde.K, M0 = [], pire = { monde: 0, bilan: 0, lignes: 0, arrondi: 0, echanges: 0 }, manques = { monde: 0, bilan: 0, lignes: 0, surplus: 0, arrondi: 0, echanges: 0 }, tX0 = new Map();
  const TOL = 1e-12;
  for (let k = 0; k < K; k++) M0.push(matiere(monde, k));
  let verifications = 0;
  function verifier() {
    verifications++;
    for (let k = 0; k < K; k++) { const e = Math.abs(matiere(monde, k) - M0[k]) / Math.max(1, Math.abs(M0[k])); pire.monde = Math.max(pire.monde, e); if (e > TOL) manques.monde++; }
    const fin = monde.tic > 0 && (monde.tic - 1) % 60 === 59;
    for (const org of monde.organismes.slice(1)) {
      const B = org.etat.bilan;
      if (!B || B.depart < 0) continue;
      for (let k = 0; k < K; k++) {
        const t = termes(org, k), M = matiereOrg(monde, org, k), m0 = B.matiere0[k];
        const r = Math.abs(M - m0 - t.somme) / Math.max(1, Math.abs(M), Math.abs(m0), t.echelle);
        pire.bilan = Math.max(pire.bilan, r); if (r > TOL) manques.bilan++;
        if (!fin) for (let l = 0; l < 8; l++) { const v = B.cumul[k * 8 + l], w = t.lignes[l], dd = Math.abs(v - w) / Math.max(1, Math.abs(w)); pire.lignes = Math.max(pire.lignes, dd); if (dd > TOL) manques.lignes++; }
        if (fin) {
          const c = k * 4, s = B.termes[c] + B.termes[c + 1] + B.termes[c + 2] + B.termes[c + 3];
          if (B.surplus[k] !== s) manques.surplus++;
          pire.arrondi = Math.max(pire.arrondi, Math.abs(B.arrondi[k])); if (!(B.arrondi[k] >= -2 && B.arrondi[k] <= 2)) manques.arrondi++;
          const cle = org.id * 8 + k, avant = tX0.has(cle) ? tX0.get(cle) : 0, dd = Math.abs(B.echanges[k] - (t.tX - avant)) / Math.max(1, Math.abs(t.tX));
          pire.echanges = Math.max(pire.echanges, dd); if (dd > TOL) manques.echanges++;
          tX0.set(cle, t.tX);
        }
      }
    }
  }
  return { verifier, pire, manques, get verifications() { return verifications; } };
}

function partie13(b, d) {
  let S = null;
  const r = jouer({
    source: lireLieu(b.lieu), graine: b.graine, automates: [creerScripteLieu(b.lieu)], duree: d ?? FINS[b.lieu] + 10,
    apresCreation: P => { S = suiviMatiere(mondeDe(P)); }, suivre: () => S.verifier(),
  });
  const l = ligneDe(b, r, FINS[b.lieu]);
  l.j13 = { verifications: S.verifications, pire: S.pire, manques: S.manques, tenu: Object.values(S.manques).every(x => x === 0) };
  return l;
}

// ------------------------------------------------------------------------------------------------ J2-15 (refondu, 89 c)

async function partie15(b, d) {
  const { jouerLampe } = await import('./verif-lampe.mjs');
  const t0 = performance.now(), j = jouerLampe({ graine: b.graine, variante: b.variante, duree: d ?? 7200 });
  const gagne = j.issue.etat === 'gagne' || j.ticGagne !== null;
  return {
    critere: b.critere, lieu: b.lieu, automate: 'scripte', variante: b.variante, graine: b.graine, duree: b.duree, issue: j.issue, gagne, ticGagne: j.ticGagne,
    avancement: +j.avancement.toFixed(4), score: +scoreDe(gagne, j.ticGagne, FINS.lampe, j.avancement).toFixed(4), cellules: j.cellulesFin,
    biomasse: +j.biomasse.toFixed(6), empreinte: j.empreinteFin, temps: +Math.max((performance.now() - t0) / 1000, 1e-3).toFixed(3),
    j215: j.j215 ? { tEffet: j.j215.tEffet, cout: j.j215.cout, surcout: j.j215.surcout, revenuPerdu: j.j215.revenuPerdu, revenuSans: j.j215.revenuSans } : null,
    lampes: j.lampe?.annonces?.length ?? null,
  };
}

// ------------------------------------------------------------------------------------------------ J2-16, J2-17 (place)

const COUPES = [1200, 2400, 3600, 4800];
const CRAN = { calme: 1, franc: 2, fort: 4 };

/**
 * Une partie de la place de référence jouée par l'expert (objectif ouvrage, notions appel, poussee, rendre ; cran forcé et
 * bloqué), prolongée au-delà de l'issue (§ 2.1) ; l'arène coupe aux tics `coupes` le Pont visible de plus grand Σ flux sur
 * les 600 tics d'avant (tools/premiers-passages.mjs, segmentCoupe) ; l'expert ne coupe pas (la notion coupe n'est ouverte
 * que pour l'arène). Relève Fragilité et boucles à 3 000, Murray à 3 000, les vies des Boucles, le revenu par pouls.
 */
function partieCadranExpert(graine, cran, coupes, duree, { murray = false } = {}) {
  const flux = new Map(), boucles = new Map(), revenu = [], coupesFaites = [], sortie = [];
  let prec = 0, j16 = null, j22 = null, ecartS = null;
  const notions = coupes.length ? [...NOTIONS_CADRAN, 'coupe'] : NOTIONS_CADRAN;
  const A = creerExpertFiltre(1, { interdits: ['couper'] });
  const r = jouer({
    source: SOURCE_OUVRAGE, graine, automates: [A], notions, reglagesForces: { cran }, duree, auDela: true,
    suivre(P, ev) {
      const m = mondeDe(P), org = m.organismes[1], tic = m.tic;
      for (const e of ev) if (e.type === 'coupe' && e.org === 1 && coupesFaites.length && coupesFaites.at(-1).cellules === null) coupesFaites.at(-1).cellules = e.cellules;
      if (tic % POULS === 0) { const x = extraitTotal(org); revenu.push(x - prec); prec = x; }
      if (tic % 10 === 0) {
        const n = lireStructures(m, org, sortie);
        for (let k = 0; k < n; k++) {
          const s = sortie[k];
          if (s.type === 'pont') { let l = flux.get(s.id); if (!l) flux.set(s.id, l = []); l.push([tic, s.a.flux]); }
          if (s.type === 'boucle') { const bq = boucles.get(s.id); if (!bq) boucles.set(s.id, { depuis: s.depuis, vu: s.vu }); else { bq.vu = Math.max(bq.vu, s.vu); bq.depuis = Math.min(bq.depuis, s.depuis); } }
        }
      }
      if (tic === 3000) {
        const tb = tableauDeBord(m, org, {});
        j16 = { ponts: tb.fragilite, boucles: tb.cycles, cellules: org.n };
        if (murray) { const mu = murrayMonde(m, org); j22 = { jonctions: mu.jonctions, exclues: mu.exclues, mediane: mu.mediane }; }
      }
      if (tic === 6000) ecartS = org.etat.bilan.ecart[0];
      if (coupes.includes(tic)) {
        const n = lireStructures(m, org, sortie); let cible = null, best = -1;
        for (let k = 0; k < n; k++) {
          const s = sortie[k]; if (s.type !== 'pont') continue;
          let somme = 0; for (const [u, f] of flux.get(s.id) || []) if (u > tic - 600) somme += f;
          if (somme > best || (somme === best && s.numero < cible.numero)) { best = somme; cible = s; }
        }
        if (cible) {
          const seg = segmentCoupe(Array.from(cible.cellules), m.L);
          soumettreJoueur(P, { type: 'couper', x0: seg.x0, y0: seg.y0, x1: seg.x1, y1: seg.y1 });
          coupesFaites.push({ tic, pont: cible.id, sommeFlux: best, cellules: null });
        } else coupesFaites.push({ tic, pont: null });
      }
    },
    arreter: P => mondeDe(P).organismes[1].n === 0,
  });
  const m = mondeDe(r.P);
  return { r, m, revenu, revenuTotal: extraitTotal(m.organismes[1]), j16, j22, ecartS, coupesFaites, boucles: [...boucles.values()].map(bq => bq.vu - bq.depuis) };
}

function partie16(b, d) {
  const franc = b.variante === 'franc', x = partieCadranExpert(b.graine, CRAN[b.variante], [], d ?? (franc ? 6000 : 3000), { murray: franc });
  const l = ligneDe(b, x.r, FIN_REFERENCE);
  l.j16 = x.j16;
  if (franc) { l.j18b = { boucles: x.boucles, mediane: mediane(x.boucles) }; l.j22 = x.j22; }
  return l;
}

function partie17(b, d) {
  const v = b.variante, cran = v.startsWith('fort') ? 4 : 1, coupes = v.endsWith('Coupes') ? COUPES : v === 'calme3000' ? [3000] : [];
  const x = partieCadranExpert(b.graine, cran, coupes, d ?? 6000);
  const l = ligneDe(b, x.r, FIN_REFERENCE);
  l.revenu = x.revenu.map(z => +z.toFixed(6)); l.revenuTotal = +x.revenuTotal.toFixed(6); l.coupesFaites = x.coupesFaites; l.ecartS = x.ecartS;
  return l;
}

// ------------------------------------------------------------------------------------------------ J2-25 : aperçus

const REGLAGES_25 = [
  { reglage: 'cran', valeurs: [1, 2, 4], colonne: TB_APERCU_CRAN, grandeur: 'veines', courant: 1 },
  { reglage: 'curiosite', valeurs: [0, 1, 2], colonne: TB_APERCU_CURIOSITE, grandeur: 'tissu', courant: 1 },
  { reglage: 'garde', valeurs: [0.45, 0.6, 0.8], colonne: TB_APERCU_GARDE, grandeur: 'coeur', courant: 0.6 },
];
/** Le pouls tiré pour la graine (tools/apercus.mjs : 5 à 49). */
export const poulsTire = graine => 5 + (hash32(graine, 25) % 45);

// une branche de J2-25 : la partie restaurée, le réglage appliqué, `n` tics sans commande ; grandeurs par pouls (10 pouls)
function branche25(source, sauvegarde, reglage, valeur, n) {
  const Q = restaurerPartie(source, sauvegarde), m = mondeDe(Q), org = m.organismes[1], P = org.P, E = org.etat;
  if (reglage === 'cran') { appliquerReglage(P, 'cran', valeur, E.entretien1); E.cran = valeur; }
  else if (reglage === 'curiosite') { appliquerReglage(P, 'curiosite', valeur, E.entretien1); E.curiosite = valeur; }
  else appliquerReglage(P, 'garde', valeur, E.entretien1);
  const T = m.travail, dt = m.dt, e = m.etapes.find(x => x.nom === 'veines'), f = e.fonction;
  let veines = 0, tissu = 0, coeur = 0;
  e.fonction = monde => {
    const sK = T.sK[0], volA = T.volA, mm = monde.m, u0 = P.entretien[0], u1 = P.entretienVeine[0], l = org.liste;
    for (let a = 0; a < org.n; a++) { const i = l[a]; veines += u1 * volA[i] * sK[i] * dt; tissu += u0 * mm[i] * sK[i] * dt; }
    f(monde);
  };
  for (let t = 0; t < n; t++) { if (avancerPartie(Q, 1, { auDela: true }) === 0) break; evenements(Q); coeur += E.prelevement[0] * dt; }
  const pouls = n / POULS;
  return { veines: veines / pouls, tissu: tissu / pouls, coeur: coeur / pouls };
}

function partie25(b, d) {
  const t0 = performance.now(), source = lireLieu(b.lieu), p = poulsTire(b.graine);
  const fin = d ? Math.min(60 * p + 60, Math.max(POULS, d - (d % POULS))) : 60 * p + 60, nb = d ? Math.max(POULS, Math.min(600, d)) : 600;
  let sauvegarde = null, apercus = null, ticEtat = null;
  const A = creerExpert(1, { horizon: 10 });
  const r = jouer({
    source, graine: b.graine, automates: [A], duree: fin,
    suivre(P) { const m = mondeDe(P); if (m.tic % POULS === 0 && etatPartie(P).etat === 'enCours') { sauvegarde = instantanePartie(P); apercus = Array.from(m.organismes[1].apercus); ticEtat = m.tic; } },
  });
  const l = ligneDe(b, r, FINS[b.lieu]);
  l.pouls = p; l.ticEtat = ticEtat; l.cas = [];
  if (sauvegarde !== null) {
    for (const R of REGLAGES_25) {
      const base = branche25(source, sauvegarde, R.reglage, R.courant, nb), apBase = apercus[R.colonne + R.valeurs.indexOf(R.courant)];
      for (let k = 0; k < 3; k++) {
        const v = R.valeurs[k], br = v === R.courant ? base : branche25(source, sauvegarde, R.reglage, v, nb);
        const apercu = apercus[R.colonne + k], mesure = br[R.grandeur], tol = Math.max(0.15 * Math.abs(mesure), 0.05);
        l.cas.push({ reglage: R.reglage, valeur: v, apercu: +apercu.toFixed(6), mesure: +mesure.toFixed(6), passe: Math.abs(apercu - mesure) <= tol,
          deltaPasse: Math.abs((apercu - apBase) - (mesure - base[R.grandeur])) <= Math.max(0.15 * Math.abs(mesure - base[R.grandeur]), 0.05) });
      }
    }
  }
  l.temps = +Math.max((performance.now() - t0) / 1000, 1e-3).toFixed(3);
  return l;
}

// ------------------------------------------------------------------------------------------------ J2-27 : allèles

/** Le lot de la première pioche (11 allèles), dans l'ordre de alleles.js ; le sauvage en tête des variantes. */
export const LOT_PIOCHE = Object.freeze(ALLELES.filter(a => a.allele > 0).map(a => Object.freeze({ nom: a.nom, locus: a.locus, allele: a.allele })));
const nomVariante = a => a.nom.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9]/g, '').replace(/^./, c => c.toLowerCase());
export const VARIANTES_27 = Object.freeze(['sauvage', ...LOT_PIOCHE.map(nomVariante)]);
export const porte27 = v => {
  if (v === 'sauvage') return undefined;
  const a = LOT_PIOCHE[VARIANTES_27.indexOf(v) - 1], g = new Array(LOCUS).fill(0); g[a.locus] = a.allele;
  return { genome: g };
};

const avanceesTmp = [];
function largeurFronts(m, org) {
  const n = lireStructures(m, org, avanceesTmp); let s = 0, k = 0;
  for (let a = 0; a < n; a++) {
    const st = avanceesTmp[a]; if (st.type !== 'avancee') continue;
    const dx = st.a.dx, dy = st.a.dy, nn = Math.hypot(dx, dy); if (!(nn > 0)) continue;
    const px = -dy / nn, py = dx / nn; let lo = Infinity, hi = -Infinity;
    for (let c = 0; c < st.nCellules; c++) { const i = st.cellules[c], v = (i % m.L) * px + ((i / m.L) | 0) * py; if (v < lo) lo = v; if (v > hi) hi = v; }
    s += hi - lo + 1; k++;
  }
  return k > 0 ? s / k : null;
}
function releve27(m) {
  const org = m.organismes[1], G = m.etat.gisements;
  let mat = 0; for (let k = 0; k < m.K; k++) mat += matiereOrg(m, org, k);
  let nourriture = 0; for (let g = 1; g < G.length; g++) nourriture += G[g].reste;
  return { cellules: org.n, matiere: +mat.toFixed(6), nourriture: +nourriture.toFixed(6) };
}

function partie27(b, d) {
  const porte = porte27(b.variante);
  if (b.lieu !== 'reference') {
    const r = jouer({ source: lireLieu(b.lieu), graine: b.graine, porte, automates: [creerExpert(1)], duree: d ?? FINS[b.lieu] + 10 });
    return ligneDe(b, r, FINS[b.lieu]);
  }
  const rel = {};
  const r = jouer({
    source: SOURCE_OUVRAGE, graine: b.graine, porte, automates: [creerExpert(1)], notions: NOTIONS_OUVRAGE, duree: d ?? 9000, auDela: true,
    suivre(P) {
      const m = mondeDe(P), t = m.tic;
      if (t === 3000 || t === 6000 || t === 9000) rel[`t${t / 10}`] = releve27(m);
      if (t === 3000) {
        const org = m.organismes[1], tb = tableauDeBord(m, org, {});
        let mucus = 0; for (let i = 0; i < m.N; i++) mucus += m.mucus[i] > 0 ? 1 : 0;
        rel.signature = { longueur: tb.longueur, largeurFronts: largeurFronts(m, org), periode: org.P.periodePouls, mucus: org.n > 0 ? mucus / org.n : null };
      }
    },
  });
  const l = ligneDe(b, r, FIN_REFERENCE);
  Object.assign(l, rel);
  return l;
}

// ------------------------------------------------------------------------------------------------ J2-53 : campagnes

function partie53(b, d) {
  const t0 = performance.now(), sort = b.variante === 'symbiote' ? 'epargner' : 'devorer', lieux = {};
  for (const n of LIEUX_ACTE_I) lieux[n] = lireLieu(n);
  const c = creerCampagne({ graine: b.graine, lieux }), joues = [];
  let derniere = null;
  while (c.rang < LIEUX_ACTE_I.length) {
    const nom = LIEUX_ACTE_I[c.rang], rang = c.rang, s = c.porte && c.porte.azur ? c.porte.azur.sort : null;
    const page = pageDuLieu(rang, { sort: s, azurVivante: s !== 'devoree' && s !== 'eteinte' });
    const carnet = creerCarnetActe1({ lieu: nom });
    let temps = 0, notions = [];
    const A = creerScripteLieu(nom, { sort, envelopper: (vue, tic) => { carnet.trame(vue, (temps = tic / 10), { notions }); return vue; } });
    const r = jouer({
      source: lieux[nom], graine: graineDuLieu(b.graine, rang), porte: c.porte, automates: [A], duree: d ?? 7200,
      apresCreation: P => { notions = [...mondeDe(P).notions]; },
      suivre(P) { const m = mondeDe(P); if (m.tic % 10 === 0) carnet.avancer(m.tic / 10); },
    });
    for (let k = 0; k < 40 * DUREE_LIGNE; k++) carnet.avancer(temps += 1);
    const e = etatPartie(r.P);
    joues.push({ lieu: nom, rang, graine: graineDuLieu(b.graine, rang), issue: { etat: e.etat, cause: e.cause ?? null, tic: e.tic }, ticGagne: r.ticGagne,
      page: page.texte, lignes: carnet.historique.map(h => ({ id: h.id, voix: h.voix, texte: h.texte })) });
    derniere = r;
    if (e.etat !== 'gagne') { if (e.etat === 'perdu') finirLieu(c, r.P); break; }
    finirLieu(c, r.P);
  }
  const textes = joues.flatMap(j => [j.page, ...j.lignes.map(x => x.texte)]).join('\n');
  const fini = c.rang >= LIEUX_ACTE_I.length;
  return {
    critere: b.critere, lieu: b.lieu, automate: 'scripte', variante: b.variante, graine: b.graine, duree: b.duree,
    issue: { etat: fini ? 'gagne' : etatPartie(derniere.P).etat, cause: null, tic: null }, gagne: fini, ticGagne: null, avancement: c.rang / 4, score: fini ? 1 : Math.min(c.rang / 4, 0.999),
    cellules: mondeDe(derniere.P).organismes[1].n, empreinte: empreintePartie(derniere.P), temps: +Math.max((performance.now() - t0) / 1000, 1e-3).toFixed(3),
    rang: c.rang, sortFinal: c.porte && c.porte.azur ? c.porte.azur.sort : null, lieux: joues,
    devor: /dévor/i.test(textes), epargn: /épargn/i.test(textes),
  };
}

// ------------------------------------------------------------------------------------------------ J2-04 b, J2-12 a, J2-28 f

function partie04(b, d) {
  const t0 = performance.now(), duree = d ?? 6000, src = lireLieu('contact');
  const variantes = [[1, 0], [-1, 0], [1, 1]];
  const P = variantes.map(([sens, decalage]) => { const p = creerPartie(src, { graine: b.graine }); const m = mondeDe(p); m.sensRotation = sens; m.decalageRotation = decalage; evenements(p); return p; });
  const A = variantes.map(() => creerScripteLieu('contact'));
  let secondes = 0, ecarts = [], joues = 0;
  for (let t = 0; t < duree; t++) {
    const n = P.map(p => avancerPartie(p, 1, { auDela: true }));
    if (n[0] === 0) break;
    joues++;
    const ev = P.map(p => evenements(p));
    const sev = ev.map(e => JSON.stringify(e));
    if (sev[1] !== sev[0] || sev[2] !== sev[0]) ecarts.push({ tic: mondeDe(P[0]).tic, quoi: 'evenements' });
    P.forEach((p, k) => A[k].apres(p, ev[k]));
    if (mondeDe(P[0]).tic % 10 === 0) {
      secondes++;
      const e = P.map(p => empreintePartie(p));
      if (e[1] !== e[0] || e[2] !== e[0]) ecarts.push({ tic: mondeDe(P[0]).tic, quoi: 'empreinte' });
    }
    if (ecarts.length > 20) break;
  }
  const l = ligneDe(b, { P: P[0], ticGagne: null, temps: (performance.now() - t0) / 1000 }, FINS.contact);
  l.j04b = { tics: joues, secondes, ecarts: ecarts.length, premiers: ecarts.slice(0, 5), azur: mondeDe(P[0]).organismes[2].n };
  return l;
}

function partie12(b, d) {
  let boucles = 0, passesAvecBoucle = 0, deuxArcs = 0, naissances = 0, azurMax = 0;
  const s = [];
  let avant = null;
  const ordre = L => [1, L + 1, L, L - 1, -1, -L - 1, -L, -L + 1];
  const r = jouer({
    source: lireLieu('contact'), graine: b.graine, automates: [], duree: d ?? 6000, auDela: true,
    apresCreation: P => { const m = mondeDe(P); avant = new Uint8Array(m.N); for (let i = 0; i < m.N; i++) avant[i] = m.proprio[i] === 2 ? 1 : 0; },
    suivre(P) {
      const m = mondeDe(P), az = m.organismes[2], L = m.L, o = ordre(L);
      for (let i = 0; i < m.N; i++) {
        if (avant[i] === 1 || m.proprio[i] !== 2) continue;
        naissances++;
        let arcs = 0; for (let k = 0; k < 8; k++) if (avant[i + o[k]] === 1 && avant[i + o[(k + 7) % 8]] === 0) arcs++;
        if (arcs > 1) deuxArcs++;
      }
      for (let i = 0; i < m.N; i++) avant[i] = m.proprio[i] === 2 ? 1 : 0;
      if (az.n > azurMax) azurMax = az.n;
      if (m.tic % 10 === 4) { const n = lireStructures(m, az, s); let bq = 0; for (let k = 0; k < n; k++) if (s[k].type === 'boucle') bq++; boucles += bq; if (bq > 0) passesAvecBoucle++; }
    },
    arreter: P => mondeDe(P).organismes[2].n === 0,
  });
  const l = ligneDe(b, r, FINS.contact);
  l.j12a = { boucles, passesAvecBoucle, naissances, naissancesDeuxArcs: deuxArcs, azurMax, azurFin: mondeDe(r.P).organismes[2].n, tics: mondeDe(r.P).tic };
  return l;
}

// les arêtes admises de l'organisme 1 (tools/alleles.mjs, aretes)
function aretes(m) {
  const org = m.organismes[1], id = org.id, { proprio, voisin, mur, pasX, pasY } = m, r = [];
  for (let a = 0; a < org.n; a++) {
    const i = org.liste[a];
    for (let k = 0; k < 4; k++) {
      const j = i + voisin[2 * k], ca = i + pasX[2 * k], cb = i + pasY[2 * k], pa = proprio[ca], pb = proprio[cb];
      if ((proprio[j] !== id) || ((mur[ca] | mur[cb]) !== 0) || (pa !== 0 && pa !== id) || (pb !== 0 && pb !== id)) continue;
      r.push(4 * i + k);
    }
  }
  return r;
}
const signe = (x, z) => (Math.abs(x) < z ? 0 : x > 0 ? 1 : -1);

function partie28(b, d) {
  const t0 = performance.now(), Z = 1e-9;
  const r = jouer({ source: lireLieu('lampe'), graine: b.graine, automates: [creerScripteLieu('lampe')], duree: d ?? 7210 });
  const l = ligneDe(b, r, FINS.lampe), m = mondeDe(r.P), org = m.organismes[1];
  l.j28f = { cartes: {}, aretes: 0 };
  if (org.n > 0 && m.etatJ2.pioche && m.etatJ2.pioche.cartes) {
    const J = creerJumelle(r.P), A = aretes(m), C = m.etatJ2.pioche.cartes, cartes = ALLELES.filter(a => a.locus === 0);
    l.j28f.aretes = A.length;
    cartes.forEach((c, k) => { C[k].locus = c.locus; C[k].allele = c.allele; C[k].greffe = 0; });
    cartes.forEach((c, k) => {
      const pw = puissance(c.valeurs.mu), Qh = c.valeurs.Qh, h = lancerFantomeCarte(J.monde, m, k);
      while (!avancerFantomeCarte(h, 1e9, () => 0).fini);
      const F = resultatFantomeCarte(h);
      let justes = 0;
      for (const e of A) {
        const p = pw(m.Q[e] / Qh), dEt = org.P.Dmin + org.P.Dmax * p / (1 + p), dA = dEt - m.D[e], dF = F.D[e] - F.D0[e];
        justes += signe(dA, Z) === signe(dF, Z) ? 1 : 0;
      }
      l.j28f.cartes[c.nom] = { justes, part: A.length ? justes / A.length : null };
    });
  }
  l.temps = +Math.max((performance.now() - t0) / 1000, 1e-3).toFixed(3);
  return l;
}

// ------------------------------------------------------------------------------------------------ J2-80 : gradient

const AUTOMATES_80 = Object.freeze(['inerte', 'aleatoire', 'naif', 'scripte']);
function automate80(variante, lieu, graine) {
  switch (variante) {
    case 'inerte': return creerInerte();
    case 'aleatoire': return creerAleatoire(1, { graine });
    case 'naif': return creerNaif(1);
    case 'scripte': return creerScripteLieu(lieu);
    default: throw new RangeError(`J2-80 : automate « ${variante} » (${AUTOMATES_80.join(', ')})`);
  }
}
function partie80(b, d) {
  const r = jouer({ source: lireLieu(b.lieu), graine: b.graine, automates: [automate80(b.variante, b.lieu, b.graine)], duree: d ?? FINS[b.lieu] + 10 });
  return { ...ligneDe(b, r, FINS[b.lieu]), automate: b.variante };
}

// ------------------------------------------------------------------------------------------------ table des critères

const LIEUX_2_4 = ['detour', 'contact', 'lampe'];
export const CRITERES_SUITE = Object.freeze({
  'J2-34': { lieux: ['reference'], variantes: () => ['expert', 'chargesFixes'], graines: [1, 100], automate: 'expert', partie: partie34 },
  'J2-26': { lieux: LIEUX_2_4, variantes: l => (l === 'lampe' ? ['cran1', 'cran2', 'cran4', 'curiosite0', 'curiosite1', 'curiosite2'] : ['cran1', 'cran2', 'cran4']), graines: [1, 20], automate: 'expert', partie: partie26 },
  'J2-03': { lieux: ['duel'], variantes: () => ['permutee', 'tournee', 'permuteeMeme', 'tourneeMeme'], graines: [1, 100], automate: 'expert', partie: partie03 },
  'J2-07': { lieux: LIEUX_2_4, variantes: () => ['avec', 'sans'], graines: [1, 20], automate: 'expert', partie: partie07 },
  'J2-18': { lieux: ['eveil', ...LIEUX_2_4], variantes: () => ['expert'], graines: [1, 100], automate: 'expert', partie: partie18 },
  'J2-13': { lieux: LIEUX_2_4, variantes: () => ['scripte'], graines: [1, 3], automate: 'scripte', partie: partie13 },
  'J2-15': { lieux: ['lampe'], variantes: () => ['complet', 'sansParade'], graines: [1, 100], automate: 'scripte', partie: partie15 },
  'J2-16': { lieux: ['reference'], variantes: () => ['calme', 'franc', 'fort'], graines: [1, 100], automate: 'expert', partie: partie16 },
  'J2-17': { lieux: ['reference'], variantes: () => ['calme', 'calmeCoupes', 'calme3000', 'fort', 'fortCoupes'], graines: [1, 20], automate: 'expert', partie: partie17 },
  'J2-25': { lieux: LIEUX_2_4, variantes: () => ['expert'], graines: [1, 100], automate: 'expert', partie: partie25 },
  'J2-27': { lieux: [...LIEUX_2_4, 'reference'], variantes: () => VARIANTES_27, graines: [1, 20], automate: 'expert', partie: partie27 },
  'J2-53': { lieux: ['campagne'], variantes: () => ['symbiote', 'predateur'], graines: [1, 20], automate: 'scripte', partie: partie53 },
  'J2-04': { lieux: ['contact'], variantes: () => ['rotation'], graines: [1, 3], automate: 'scripte', partie: partie04 },
  'J2-12': { lieux: ['contact'], variantes: () => ['inerte'], graines: [1, 20], automate: 'inerte', partie: partie12 },
  'J2-28': { lieux: ['lampe'], variantes: () => ['scripte'], graines: [1, 20], automate: 'scripte', partie: partie28 },
  'J2-80': { lieux: LIEUX_2_4, variantes: () => [...AUTOMATES_80], graines: [1, 20], automate: 'gradient', partie: partie80 },
});

/** Joue la tranche de graines [g0, g1] d'un critère de la suite, d'un lieu et d'une variante ; `ecrire(ligne)` par partie. */
export async function jouerTrancheSuite({ critere, lieu, variante, graines, duree = null }, ecrire) {
  const C = CRITERES_SUITE[critere];
  if (!C) throw new RangeError(`arène J2, suite : critère ${critere} non joué ici (${Object.keys(CRITERES_SUITE).join(', ')})`);
  if (!C.lieux.includes(lieu)) throw new RangeError(`arène J2, suite : ${critere} ne se joue pas à ${lieu} (${C.lieux.join(', ')})`);
  const vs = C.variantes(lieu);
  if (!vs.includes(variante)) throw new RangeError(`arène J2, suite : ${critere} à ${lieu} : variante « ${variante} » (${vs.join(', ')})`);
  const [g0, g1] = graines ?? C.graines, lignes = [];
  for (let g = g0; g <= g1; g++) {
    const l = await C.partie({ critere, lieu, automate: C.automate, variante, graine: g, duree }, duree);
    lignes.push(l); ecrire(l);
  }
  return lignes;
}

// ------------------------------------------------------------------------------------------------ agrégation

const moyenne = v => { const w = v.filter(x => x !== null && x !== undefined && Number.isFinite(x)); return w.length ? w.reduce((a, b) => a + b, 0) / w.length : null; };
const resumeNum = v => { const w = v.filter(x => x !== null && x !== undefined && Number.isFinite(x)); return w.length ? { moyenne: moyenne(w), mediane: mediane(w), min: Math.min(...w), max: Math.max(...w), n: w.length } : null; };
function grouper(lignes) {
  const m = new Map();
  for (const l of lignes) m.set(`${l.critere}|${l.lieu}|${l.variante}|${l.graine}`, l);
  return [...m.values()].sort((a, b) => a.graine - b.graine);
}
const de = (L, critere, lieu, variante) => L.filter(l => l.critere === critere && (lieu === undefined || l.lieu === lieu) && (variante === undefined || l.variante === variante));
const heures = L => L.reduce((a, l) => a + (l.temps || 0), 0) / 3600;
const parGraine = v => new Map(v.map(l => [l.graine, l]));
// meilleure valeur d'une graine au score, puis à la biomasse (Choix du cahier) ; null si l'égalité persiste
function meilleure(lignesParValeur) {
  let best = null, bs = -Infinity, bb = -Infinity, egal = false;
  for (const [v, l] of lignesParValeur) {
    if (l.score > bs || (l.score === bs && l.biomasse > bb)) { best = v; bs = l.score; bb = l.biomasse; egal = false; }
    else if (l.score === bs && l.biomasse === bb) egal = true;
  }
  return egal ? null : best;
}

/** Les verdicts des critères de la suite sur des lignes (de plusieurs tranches). Seules les clés des critères présents. */
export function agregerSuite(toutes) {
  const L = grouper(toutes.filter(l => typeof l.critere === 'string' && CRITERES_SUITE[l.critere])), r = {}, a = c => de(L, c).length > 0;
  // J2-34 : expert dans [35 %, 65 %], charges fixes au plus 10 % (D13)
  if (a('J2-34')) {
    const e = de(L, 'J2-34', 'reference', 'expert'), c = de(L, 'J2-34', 'reference', 'chargesFixes'), k = v => v.filter(l => l.gagne).length;
    const re = regleBande(k(e), e.length, 0.35, 0.65), rc = regleD13(c.length - k(c), c.length, 0.9);
    r['J2-34'] = { expert: { parties: e.length, victoires: k(e), d13: re }, chargesFixes: { parties: c.length, victoires: k(c), d13: rc, lecture: 'défaites au moins 90 %' },
      ticGagne: resumeNum(e.filter(l => l.gagne).map(l => l.ticGagne)), passe: re.decision === 'passe' && rc.decision === 'passe', heures: heures(de(L, 'J2-34')) };
  }
  // J2-26 : cran, chaque valeur a le meilleur score moyen dans au moins un lieu ; Curiosité 1 et 2 à La lampe, graine par graine
  if (a('J2-26')) {
    const lieux = {}, gagnants = new Set();
    for (const lieu of LIEUX_2_4) {
      const moy = Object.fromEntries([1, 2, 4].map(c => { const v = de(L, 'J2-26', lieu, `cran${c}`); return [c, { parties: v.length, score: moyenne(v.map(l => l.score)), biomasse: moyenne(v.map(l => l.biomasse)), victoires: v.filter(l => l.gagne).length }]; }));
      const ordre = Object.entries(moy).filter(([, x]) => x.parties > 0).sort((x, y) => y[1].score - x[1].score || y[1].biomasse - x[1].biomasse);
      const meilleur = ordre.length ? Number(ordre[0][0]) : null;
      if (meilleur !== null) gagnants.add(meilleur);
      lieux[lieu] = { crans: moy, meilleur };
    }
    const c1 = parGraine(de(L, 'J2-26', 'lampe', 'curiosite1')), c2 = parGraine(de(L, 'J2-26', 'lampe', 'curiosite2')), c0 = de(L, 'J2-26', 'lampe', 'curiosite0');
    const cpt = { 1: 0, 2: 0, egal: 0 }, n = [...c1.keys()].filter(g => c2.has(g)).length;
    for (const [g, l1] of c1) { if (!c2.has(g)) continue; const m = meilleure([[1, l1], [2, c2.get(g)]]); if (m === null) cpt.egal++; else cpt[m]++; }
    const curiosite = { graines: n, meilleure1: cpt[1], meilleure2: cpt[2], egalites: cpt.egal, score0: moyenne(c0.map(l => l.score)), score1: moyenne([...c1.values()].map(l => l.score)), score2: moyenne([...c2.values()].map(l => l.score)),
      passe: n > 0 && cpt[1] <= 0.7 * n && cpt[2] <= 0.7 * n && cpt[1] >= 2 && cpt[2] >= 2 };
    const cranPasse = [1, 2, 4].every(c => gagnants.has(c));
    r['J2-26'] = { lieux, cran: { valeursGagnantes: [...gagnants].sort(), passe: cranPasse }, curiosite, passe: cranPasse && curiosite.passe, heures: heures(de(L, 'J2-26')) };
  }
  // J2-03 : part de l'organisme 1 (nul un demi) dans [40 %, 60 %], chaque batterie (D13)
  if (a('J2-03')) {
    const batteries = {};
    for (const v of ['permutee', 'tournee', 'permuteeMeme', 'tourneeMeme']) { const x = de(L, 'J2-03', 'duel', v); if (!x.length) continue; batteries[v] = { parties: x.length, nuls: x.filter(l => l.part === 0.5).length, extinctions: x.filter(l => l.issue.cause === 'extinction').length, d13: regleBandeDemi(x.map(l => l.part), 0.4, 0.6) }; }
    // décision 91 (b) : le verdict est celui de la même souche quand ses batteries sont jouées ; souches 1 et 3 publiées
    const meme = ['permuteeMeme', 'tourneeMeme'].filter(v => batteries[v]), jugees = meme.length ? meme : ['permutee', 'tournee'].filter(v => batteries[v]);
    r['J2-03'] = { batteries, jugees, passe: jugees.length > 0 && jugees.every(v => batteries[v].d13.decision === 'passe'), heures: heures(de(L, 'J2-03')) };
  }
  // J2-80 (décision 36) : par lieu, victoires inerte ≤ aléatoire ≤ naïf ≤ Scripté à une graine près ; Scripté ≥ 18 sur 20 ;
  // naïf qui perd ≥ 6 sur 20 dans au moins deux lieux ; aléatoire qui perd ≥ 14 sur 20 partout ; Wilson à 95 %. Un lieu
  // dont une variante n'a pas ses 20 graines ne passe pas.
  if (a('J2-80')) {
    const lieux = {};
    for (const lieu of LIEUX_2_4) {
      const x = Object.fromEntries(AUTOMATES_80.map(v => { const w = de(L, 'J2-80', lieu, v), k = w.filter(l => l.gagne).length;
        return [v, { parties: w.length, victoires: k, defaites: w.length - k, wilson: wilson(k, w.length), score: moyenne(w.map(l => l.score)) }]; }));
      const complet = AUTOMATES_80.every(v => x[v].parties === 20), V = AUTOMATES_80.map(v => x[v].victoires);
      lieux[lieu] = { ...x, complet, ordre: complet && V.every((k, q) => q === 0 || V[q - 1] <= k + 1),
        scripte18: complet && x.scripte.victoires >= 18, naifPerd6: complet && x.naif.defaites >= 6, aleatoirePerd14: complet && x.aleatoire.defaites >= 14 };
    }
    const Ls = Object.values(lieux), lieuxNaifPerd6 = Ls.filter(l => l.naifPerd6).length;
    r['J2-80'] = { lieux, lieuxNaifPerd6, passe: Ls.every(l => l.complet && l.ordre && l.scripte18 && l.aleatoirePerd14) && lieuxNaifPerd6 >= 2, heures: heures(de(L, 'J2-80')) };
  }
  // J2-07 : (M_avec − M_sans)/M_avec ≥ 10 % sur chaque lieu (gain apparié)
  if (a('J2-07')) {
    const lieux = {};
    for (const lieu of LIEUX_2_4) {
      const av = parGraine(de(L, 'J2-07', lieu, 'avec')), sa = parGraine(de(L, 'J2-07', lieu, 'sans')), g = [...av.keys()].filter(x => sa.has(x)).sort((x, y) => x - y);
      if (!g.length) { lieux[lieu] = null; continue; }
      const gn = gainApparie(g.map(x => av.get(x).matiere), g.map(x => sa.get(x).matiere));
      lieux[lieu] = { graines: g.length, Mavec: gn.moyenneTemoin, perte: -gn.gain, minDiff: gn.min, maxDiff: gn.max, identiques: g.filter(x => av.get(x).empreinte === sa.get(x).empreinte).length, passe: -gn.gain >= 0.1 };
    }
    r['J2-07'] = { lieux, passe: Object.values(lieux).every(x => x && x.passe), heures: heures(de(L, 'J2-07')) };
  }
  // J2-18 et ses relevés : J2-02 b, J2-18 a et c, J2-19 a, J2-21, J2-23, J2-24
  if (a('J2-18')) {
    const v = de(L, 'J2-18'), lieux = {};
    for (const lieu of ['eveil', ...LIEUX_2_4]) {
      const x = de(L, 'J2-18', lieu), n = x.reduce((s, l) => s + l.j18a.structures, 0), k = x.reduce((s, l) => s + l.j18a.au300, 0);
      lieux[lieu] = { parties: x.length, victoires: x.filter(l => l.gagne).length, structures: n, au300: k, part: n ? k / n : null,
        suivies300: x.reduce((s, l) => s + l.j18c.suivies300, 0), instantMedian300: mediane(x.map(l => l.j18c.instantMedian300).filter(z => z !== null)),
        partParGraine: resumeNum(x.map(l => (l.j18a.structures ? l.j18a.au300 / l.j18a.structures : null))) };
    }
    const n = v.reduce((s, l) => s + l.j18a.structures, 0), k = v.reduce((s, l) => s + l.j18a.au300, 0);
    r['J2-18'] = { a: { structures: n, au300: k, part: n ? k / n : null, seuil: 0.8, passe: n > 0 && k / n >= 0.8 }, lieux, heures: heures(v) };
    const ta = v.reduce((s, l) => s + l.j19a.troncsAnnonces, 0), rt = v.reduce((s, l) => s + l.j19a.retours, 0);
    r['J2-19'] = { a: { troncsAnnonces: ta, retours: rt, parTronc: ta ? rt / ta : null, seuil: 0.2, passe: ta > 0 && rt / ta <= 0.2 } };
    const j21 = {};
    for (const lieu of LIEUX_2_4) {
      const x = de(L, 'J2-18', lieu);
      j21[lieu] = Object.fromEntries(INSTANTS_21.map((i, q) => { const s = [2, 4, 6][q], kk = x.filter(l => l.j21[i] && l.j21[i].length >= s).length; return [i, { seuil: s, graines: x.length, atteintes: kk, d13: regleD13(kk, x.length, 0.8), moyenne: moyenne(x.map(l => (l.j21[i] ? l.j21[i].length : 0))) }]; }));
    }
    r['J2-21'] = { lieux: j21, passe: Object.values(j21).every(x => Object.values(x).every(y => y.d13.decision === 'passe')) };
    // J2-23 : par graine, lieux 2 à 4 réunis : Σ dépense / Σ prélèvement ; moyenne sur les graines
    const graines = [...new Set(v.map(l => l.graine))].sort((x, y) => x - y), ratios = [];
    for (const g of graines) { const x = v.filter(l => l.graine === g && l.lieu !== 'eveil'); const pr = x.reduce((s, l) => s + l.j23.prelevement, 0); if (x.length && pr > 0) ratios.push(x.reduce((s, l) => s + l.j23.depense, 0) / pr); }
    const m23 = moyenne(ratios);
    r['J2-23'] = { graines: ratios.length, rapport: resumeNum(ratios), seuil: 0.5, passe: m23 !== null && m23 >= 0.5 };
    const j24 = Object.fromEntries(LIEUX_2_4.map(lieu => { const x = de(L, 'J2-18', lieu).map(l => l.j24.part); const s = resumeNum(x); return [lieu, { ...s, passe: s !== null && s.moyenne <= 0.3 }]; }));
    r['J2-24'] = { lieux: j24, seuil: 0.3, passe: Object.values(j24).every(x => x.passe) };
    const c = de(L, 'J2-18', 'contact').filter(l => l.j02b), ep = c.reduce((s, l) => s + l.j02b.episodes, 0), fi = c.reduce((s, l) => s + l.j02b.figes, 0);
    const parOrg = [1, 2].map(o => ({ org: o, episodes: c.reduce((s, l) => s + l.j02b.parOrg[o - 1].episodes, 0), figes: c.reduce((s, l) => s + l.j02b.parOrg[o - 1].figes, 0) }));
    r['J2-02b'] = { graines: c.length, episodes: ep, figes: fi, part: ep ? fi / ep : null, parOrg, seuil: 0.2, passe: ep > 0 && fi / ep < 0.2 };
  }
  // J2-13 : chaque assertion, sur chaque partie
  if (a('J2-13')) {
    const v = de(L, 'J2-13');
    r['J2-13'] = { parties: v.map(l => ({ lieu: l.lieu, graine: l.graine, issue: l.issue.etat, tics: l.j13.verifications, pire: l.j13.pire, manques: l.j13.manques })), passe: v.length > 0 && v.every(l => l.j13.tenu), heures: heures(v) };
  }
  // J2-15 (décision 89 c) : coût sans parade au moins le double du coût avec parade, celui-ci au plus 20 % ; graines sans lampe ≤ 10 %
  if (a('J2-15')) {
    const sp = de(L, 'J2-15', 'lampe', 'sansParade'), co = de(L, 'J2-15', 'lampe', 'complet'), c = v => v.filter(l => l.j215).map(l => l.j215.cout);
    const s = resumeNum(c(sp)), w = resumeNum(c(co)), sansLampe = sp.filter(l => !l.j215).length + co.filter(l => !l.j215).length, n = sp.length + co.length;
    r['J2-15'] = { sansParade: s, avecParade: w, surcoutSans: resumeNum(sp.filter(l => l.j215).map(l => l.j215.surcout / l.j215.revenuSans)), revenuPerduSans: resumeNum(sp.filter(l => l.j215).map(l => l.j215.revenuPerdu / l.j215.revenuSans)),
      sansLampe, parties: n, victoiresComplet: co.filter(l => l.gagne).length, passe: s !== null && w !== null && s.moyenne >= 2 * w.moyenne && w.moyenne <= 0.2 && sansLampe <= 0.1 * n, heures: heures(de(L, 'J2-15')) };
  }
  // J2-16, J2-18 b, J2-22 : moyennes sur 100 graines
  if (a('J2-16')) {
    const cr = v => { const x = de(L, 'J2-16', 'reference', v).filter(l => l.j16); return { parties: x.length, ponts: moyenne(x.map(l => l.j16.ponts)), boucles: moyenne(x.map(l => l.j16.boucles)), cellules: moyenne(x.map(l => l.j16.cellules)), victoires: x.filter(l => l.gagne).length }; };
    const ca = cr('calme'), fr = cr('franc'), fo = cr('fort');
    const seuils = { calmePonts095: ca.ponts !== null && ca.ponts >= 0.95, francBoucles1: fr.boucles !== null && fr.boucles >= 1, fortBoucles3Ponts085: fo.boucles !== null && fo.boucles >= 3 && fo.ponts <= 0.85 };
    r['J2-16'] = { calme: ca, franc: fr, fort: fo, seuils, passe: Object.values(seuils).every(Boolean), heures: heures(de(L, 'J2-16')) };
    const fl = de(L, 'J2-16', 'reference', 'franc').filter(l => l.j18b), vies = fl.flatMap(l => l.j18b.boucles);
    r['J2-18b'] = { boucles: vies.length, medianeVie: mediane(vies), grainesSansBoucle: fl.filter(l => !l.j18b.boucles.length).length, seuil: 900, passe: vies.length > 0 && mediane(vies) >= 900 };
    const med22 = fl.map(l => l.j22 && l.j22.mediane).filter(x => x !== null && x !== undefined);
    r['J2-22'] = { grainesAvecAlpha: med22.length, graines: fl.length, jonctions: fl.reduce((s, l) => s + (l.j22 ? l.j22.jonctions : 0), 0), medianeDesGraines: mediane(med22), seuil: [2.5, 3.3], passe: med22.length > 0 && mediane(med22) >= 2.5 && mediane(med22) <= 3.3 };
  }
  // J2-17 : gains appariés ; (b) plus longue suite de pouls à −30 % après la coupe du tic 3 000 ; J2-42 publié
  if (a('J2-17')) {
    const g = v => parGraine(de(L, 'J2-17', 'reference', v)), C = g('calme'), CC = g('calmeCoupes'), C3 = g('calme3000'), F = g('fort'), FC = g('fortCoupes');
    const com = (A, B) => [...A.keys()].filter(x => B.has(x)).sort((x, y) => x - y);
    const gs = com(C, F), gc = com(CC, FC), g3 = com(C, C3);
    const sansCoupe = gs.length ? gainApparie(gs.map(x => F.get(x).revenuTotal), gs.map(x => C.get(x).revenuTotal)) : null;
    const avecCoupes = gc.length ? gainApparie(gc.map(x => CC.get(x).revenuTotal), gc.map(x => FC.get(x).revenuTotal)) : null;
    const suites = g3.map(x => { const r0 = C.get(x).revenu, r1 = C3.get(x).revenu; let s = 0, p = 0; for (let q = 3000 / POULS; q < Math.min(r0.length, r1.length); q++) { if (r0[q] > 0 && r1[q] <= 0.7 * r0[q]) { s++; if (s > p) p = s; } else s = 0; } return p; });
    const b = { graines: g3.length, moyennePlusLongueSuite: moyenne(suites), min: suites.length ? Math.min(...suites) : null, max: suites.length ? Math.max(...suites) : null, coupesFaites: g3.filter(x => C3.get(x).coupesFaites.some(c => c.pont)).length, seuil: 5 };
    const pa = sansCoupe !== null && avecCoupes !== null && avecCoupes.gain >= 0.15 && sansCoupe.gain >= 0.10;
    r['J2-17'] = { a: { sansCoupe: sansCoupe && { ...sansCoupe, lecture: '(R_Calme − R_Fort)/R_Fort', seuil: 0.10 }, avecCoupes: avecCoupes && { ...avecCoupes, lecture: '(R_Fort − R_Calme)/R_Calme', seuil: 0.15 }, passe: pa },
      b: { ...b, passe: b.moyennePlusLongueSuite !== null && b.moyennePlusLongueSuite >= 5 }, coupesAvecPont: [...CC.values(), ...FC.values()].reduce((s, l) => s + l.coupesFaites.filter(c => c.pont).length, 0),
      passe: pa && b.moyennePlusLongueSuite >= 5, heures: heures(de(L, 'J2-17')) };
    const e42 = [...F.values(), ...FC.values()].map(l => l.ecartS).filter(x => x !== null && x !== undefined);
    r['J2-42'] = { fort: resumeNum(e42.map(Math.abs)), seuil: 0.1, publication: true };
  }
  // J2-25 : par réglage et valeur, au moins 95 % des cas (D13)
  if (a('J2-25')) {
    const cas = de(L, 'J2-25').flatMap(l => l.cas.map(c => ({ ...c, lieu: l.lieu, graine: l.graine }))), par = {};
    for (const c of cas) { const k = `${c.reglage} ${c.valeur}`; (par[k] ??= []).push(c); }
    const res = Object.fromEntries(Object.entries(par).map(([k, v]) => { const t = v.filter(c => c.passe).length; return [k, { cas: v.length, tenus: t, part: t / v.length, d13: regleD13(t, v.length, 0.95), deltaTenus: v.filter(c => c.deltaPasse).length,
      parLieu: Object.fromEntries(LIEUX_2_4.map(l => [l, v.filter(c => c.lieu === l && c.passe).length + '/' + v.filter(c => c.lieu === l).length])) }]; }));
    r['J2-25'] = { parReglage: res, passe: Object.keys(res).length > 0 && Object.values(res).every(x => x.d13.decision === 'passe'), heures: heures(de(L, 'J2-25')) };
  }
  // J2-27 : (a) gain de score ≥ 10 % sur au moins un lieu ; (b) une composante de jeu à 15 % ; (c) publiés
  if (a('J2-27')) {
    const alleles = {};
    for (const v of VARIANTES_27.slice(1)) {
      const niche = {};
      for (const lieu of LIEUX_2_4) {
        const s = parGraine(de(L, 'J2-27', lieu, 'sauvage')), x = parGraine(de(L, 'J2-27', lieu, v)), g = [...x.keys()].filter(q => s.has(q)).sort((p, q) => p - q);
        niche[lieu] = g.length ? { graines: g.length, ...gainApparie(g.map(q => s.get(q).score), g.map(q => x.get(q).score)) } : null;
      }
      const sr = parGraine(de(L, 'J2-27', 'reference', 'sauvage')), xr = parGraine(de(L, 'J2-27', 'reference', v)), gr = [...xr.keys()].filter(q => sr.has(q) && sr.get(q).signature && xr.get(q).signature);
      const ec = comp => { const S = moyenne(gr.map(q => sr.get(q).signature[comp])), A = moyenne(gr.map(q => xr.get(q).signature[comp])); return S === null || A === null || S === 0 ? null : Math.abs(A - S) / Math.abs(S); };
      const signature = gr.length ? { graines: gr.length, longueur: ec('longueur'), largeurFronts: ec('largeurFronts'), periode: ec('periode'), mucus: ec('mucus') } : null;
      const chiffres = {};
      for (const t of ['t300', 't600', 't900']) {
        const g = [...xr.keys()].filter(q => sr.has(q) && sr.get(q)[t] && xr.get(q)[t]);
        chiffres[t] = g.length ? Object.fromEntries(['cellules', 'matiere', 'nourriture'].map(f => [f, moyenne(g.map(q => xr.get(q)[t][f] - sr.get(q)[t][f]))])) : null;
      }
      const passeA = Object.values(niche).some(n => n && n.gain >= 0.1);
      const passeB = signature !== null && ['longueur', 'largeurFronts', 'periode', 'mucus'].some(c => signature[c] !== null && signature[c] >= 0.15);
      alleles[v] = { niche, signature, chiffres, a: passeA, b: passeB, plasticiteD: signature ? signature.longueur : null };
    }
    r['J2-27'] = { alleles, passe: Object.values(alleles).every(x => x.a && x.b), heures: heures(de(L, 'J2-27')) };
  }
  // J2-53 : aucune page du Symbiote ne contient « dévor », aucune du Prédateur « épargn »
  if (a('J2-53')) {
    const s = de(L, 'J2-53', 'campagne', 'symbiote'), p = de(L, 'J2-53', 'campagne', 'predateur');
    const res = v => ({ campagnes: v.length, finies: v.filter(l => l.gagne).length, rangs: v.map(l => l.rang), lignes: v.reduce((x, l) => x + l.lieux.reduce((y, j) => y + j.lignes.length, 0), 0) });
    r['J2-53'] = { symbiote: { ...res(s), avecDevor: s.filter(l => l.devor).map(l => l.graine) }, predateur: { ...res(p), avecEpargn: p.filter(l => l.epargn).map(l => l.graine) },
      passe: s.length > 0 && p.length > 0 && s.every(l => !l.devor) && p.every(l => !l.epargn), heures: heures(de(L, 'J2-53')) };
  }
  if (a('J2-04')) { const v = de(L, 'J2-04'); r['J2-04'] = { b: v.map(l => ({ graine: l.graine, ...l.j04b })), passe: v.every(l => l.j04b.ecarts === 0), heures: heures(v) }; }
  if (a('J2-12')) {
    const v = de(L, 'J2-12');
    r['J2-12'] = { a: { graines: v.length, boucles: v.reduce((s, l) => s + l.j12a.boucles, 0), naissancesDeuxArcs: v.reduce((s, l) => s + l.j12a.naissancesDeuxArcs, 0), naissances: v.reduce((s, l) => s + l.j12a.naissances, 0), azurMax: resumeNum(v.map(l => l.j12a.azurMax)) },
      passe: v.every(l => l.j12a.boucles === 0 && l.j12a.naissancesDeuxArcs === 0), heures: heures(v) };
  }
  if (a('J2-28')) {
    const v = de(L, 'J2-28'), tot = {};
    for (const l of v) for (const [c, x] of Object.entries(l.j28f.cartes)) { const t = (tot[c] ??= { justes: 0, aretes: 0, graines: 0 }); t.justes += x.justes; t.aretes += l.j28f.aretes; t.graines++; }
    for (const t of Object.values(tot)) t.part = t.aretes ? t.justes / t.aretes : null;
    r['J2-28'] = { f: tot, grainesSansEtat: v.filter(l => !Object.keys(l.j28f.cartes).length).map(l => l.graine), passe: Object.keys(tot).length > 0 && Object.values(tot).every(t => t.part >= 0.9), heures: heures(v) };
  }
  return r;
}
