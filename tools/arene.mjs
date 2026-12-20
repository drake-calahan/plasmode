// PLASMODE v2 — l'arène (cahier du jalon 1, § 2.1, § 2.3 et § 7.5, tâche 6) : elle joue des parties sous Node, par
// partie.js et les automates de tools/automates/, écrit une ligne JSON par partie et un résumé, et réunit des tranches de
// graines en appliquant la règle D13.
//
//   nice -n 19 node tools/arene.mjs --critere n [--graines a-b] [--duree t] [--sortie f.jsonl] [--enregistrer f.json]
//   nice -n 19 node tools/arene.mjs --scene eveil|appel|reference|barre|disque --automate inerte|eveil|minimal|chronique
//                                   [--graines a-b] [--duree t] [--sortie f.jsonl]
//   node tools/arene.mjs --agreger f1.jsonl f2.jsonl ...
//   nice -n 19 node tools/arene.mjs --critere J2-nn --lieu <lieu> --variante <variante> [--graines a-b] [--duree t]
//                                   [--sortie f.jsonl]          (les critères du jalon 2 : tools/arene-j2.mjs et, pour
//                                   les nuits 2 et 3, tools/arene-j2-suite.mjs)
//   nice -n 19 node tools/arene.mjs --lieu <lieu de l'acte II> [--automate expert|novice|inerte]
//                                   [--fermer <notion> | --ablation <notion>] [--critere <chaîne>] [--graines a-b]
//                                   [--duree t] [--sortie f.jsonl]
//                                   (lot A1 du J3, rang 7 bis : tools/arene-acte2.mjs ; en-tête JSONL, bras privé et
//                                   bras muni appariés sous --fermer ; un lieu pas encore livré est refusé, code 2)
//   nice -n 19 node tools/arene.mjs --lieu noir [--automate inerte|minimal] [--graines a-b] [--duree t] [--sortie f.jsonl]
//                                   (lot L11 du J4 : tools/arene-actes34.mjs, le lieu lancé seul depuis l'état porté
//                                   type, J4-17)
//
// --critere se lit en chaîne (lot A1 ; à e28af5e il se lisait par Number, et « 73c » devenait NaN) : « J2-nn » nomme un
// critère du jalon 2 ; une chaîne de chiffres seuls, un critère du jalon 1 (lu en nombre dans les lignes, comme avant) ;
// toute autre chaîne de la forme « 73c », « 36c » (numéro et bras) étiquette les parties d'un lieu de l'acte II et se
// rend telle quelle dans l'en-tête et les lignes. Une option inconnue, un lieu inconnu, une notion inconnue sont refusés
// (code 2, sans pile).
//
// Critères joués ici : 1 (scripté), 2 (inerte), 3 (Appel), 4 (matière des parties), 9 (Fragment, rejoué), 10 (premier
// Tronc), 25 (chronique), 28 (cadran). J1-07 et J1-08 passent par tools/morceaux.mjs ; J1-11, 14, 15, 16 et 18 sont des
// lots B et C. Chaque partie va jusqu'à sa durée, victoire ou non (auDela). La ligne d'une partie porte `passe` (le
// seuil du critère, tenu ou non pour cette graine), ses mesures, son empreinte finale et son temps de calcul (s).
// --enregistrer écrit le journal de la première partie, ses empreintes de chaque minute et son issue (le fichier
// tests/donnees/j1-01-g1.json vient de `--critere 1 --graines 1-1 --enregistrer tests/donnees/j1-01-g1.json`).
import { readFileSync, writeFileSync, appendFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { performance } from 'node:perf_hooks';
import {
  creerPartie, avancerPartie, evenements, etatPartie, journal, empreintePartie, mondeDe,
} from '../src/jeu/partie.js';
import { creerAutomate } from './automates/automates.mjs';
import { prendrePiochePassable } from './automates/pioche-passable.mjs';
import { matiere } from '../src/logique/monde.js';
import { cibleAppel } from '../src/logique/scenes.js';
import { lireStructures, tableauDeBord } from '../src/logique/structures/index.js';
import { E_NPISTES, NF, P_TYPE, P_NUM, P_TVU } from '../src/logique/structures/etat.js';
import { T_TRONC } from '../src/logique/structures/types.js';
import { LIEUX_CAMPAGNE, LIEUX_ACTE_II } from '../src/jeu/campagne.js';
import { LIEUX_SEULS_ACTES_34 } from '../src/jeu/campagne-actes34.js';
import { NOMS_NOTIONS } from '../src/logique/lieux/charger.js';
import { RefusArene, enteteActe2, jouerTrancheActe2, resumeActe2 } from './arene-acte2.mjs';
import { CRITERES_J2 } from './arene-j2.mjs';
import { CRITERES_SUITE } from './arene-j2-suite.mjs';

const LIEUX = { eveil: new URL('../src/logique/lieux/eveil.json', import.meta.url) };
export const lireLieu = nom => JSON.parse(readFileSync(LIEUX[nom], 'utf8'));

// ---------------------------------------------------------------- règle statistique (D13)

const Z = 1.959963984540054;
/** L'intervalle de Wilson à 95 % d'une part k/n : [bas, haut]. */
export function wilson(k, n) {
  if (n === 0) return [0, 1];
  const p = k / n, z2 = Z * Z, d = 1 + z2 / n, c = (p + z2 / (2 * n)) / d, h = (Z / d) * Math.sqrt(p * (1 - p) / n + z2 / (4 * n * n));
  return [Math.max(0, c - h), Math.min(1, c + h)];
}
/**
 * La règle D13 pour une part k/n contre un seuil (au moins `seuil`) : 'passe' si l'intervalle de Wilson est entièrement
 * au-dessus, 'echoue' s'il est entièrement au-dessous ; sinon 'porter a <max>' tant que n < max, et à max tirages (ou
 * plus) la décision se prend sur l'estimation. Le plan des parties va de 100 à 240 graines (max 240, par défaut) ; celui
 * des touchers de J1-18, de 1 000 à 2 400 (max 2 400).
 */
export function regleD13(k, n, seuil, { max = 240 } = {}) {
  const intervalle = wilson(k, n), estimation = n ? k / n : 0;
  let decision;
  if (intervalle[0] >= seuil) decision = 'passe';
  else if (intervalle[1] < seuil) decision = 'echoue';
  else if (n < max) decision = `porter a ${max}`;
  else decision = estimation >= seuil ? 'passe' : 'echoue';
  return { k, n, seuil, estimation, intervalle, decision };
}

// ---------------------------------------------------------------- une partie

/**
 * Joue une partie : source (lieu ou scène), graine, automate, durée (tics), journal à rejouer ; suivre(P, ev, tic) après
 * chaque tic (ev : les événements du tic, numéros du lieu). La partie s'arrête à la durée, à `arret`, ou à l'issue
 * « perdu » (toute mesure de l'arène, J1-07 et J1-08 compris : arbitrage 1 du directeur sur la correction 2 du lot A ;
 * une victoire n'arrête pas : auDela). Rend { P, temps (s) }.
 */
export function jouer({ source, graine, automate = 'inerte', duree, journal: j = [], suivre = null, arret = null, parametres = null }) {
  const t0 = performance.now();
  const P = creerPartie(source, { graine, journal: j }), A = creerAutomate(automate);
  // parametres : { nom: valeur } posés sur les paramètres de chaque organisme avant le premier tic (mesures hors jeu,
  // par exemple J1-08 avec coeurMorceau = 0, publié pour information)
  if (parametres !== null) { const m = mondeDe(P); for (let id = 1; id < m.organismes.length; id++) Object.assign(m.organismes[id].P, parametres); }
  A.avant(P);
  for (let t = 0; t < duree; t++) {
    avancerPartie(P, 1, { auDela: true });
    const ev = evenements(P);
    if (suivre !== null) suivre(P, ev, t);
    A.apres(P, ev);
    // (J3-43, lot E3b : une pioche passable de l'acte II, la carte 0 ; automates/pioche-passable.mjs)
    prendrePiochePassable(P);
    if (arret !== null && arret(P, ev, t)) break;
    // toute mesure s'arrête à l'issue « perdu » (arbitrage 1 du directeur sur la correction 2 du lot A)
    if (etatPartie(P).etat === 'perdu') break;
  }
  return { P, temps: (performance.now() - t0) / 1000 };
}

const premier = (ev, type, f = () => true) => { for (const e of ev) if (e.type === type && f(e)) return e; return null; };

// Contrôle de la matière (J1-04b) : à chaque tic l'invariant par nutriment à 1e-12 en relatif et l'identité du transport
// (E = dt·Σr + R = Ma − Σσ, |dt·Σr| ≤ borne), à chaque pouls le surplus affiché égal à la somme des termes affichés et
// |arrondi| ≤ 2 S. Rend { suivre(P), resultat() }.
function controleMatiere() {
  const TOL = 1e-12, TERMES = 4;
  const proche = (a, b, e) => Math.abs(a - b) <= TOL * Math.max(Math.abs(b), e);
  let depart = null, pireInvariant = 0, pireIdentite = 0, pireArrondi = 0, pouls = 0, tics = 0;
  const fautes = [];
  const faute = m => { if (fautes.length < 5) fautes.push(m); };
  return {
    suivre(P) {
      const m = mondeDe(P), K = m.K;
      if (depart === null) { depart = []; for (let k = 0; k < K; k++) depart.push(matiere(m, k)); }
      tics++;
      for (let k = 0; k < K; k++) {
        const e = Math.abs(matiere(m, k) - depart[k]) / Math.max(1, Math.abs(depart[k]));
        if (e > pireInvariant) pireInvariant = e;
        if (e > TOL) faute(`tic ${m.tic - 1}, k ${k} : invariant ${e}`);
      }
      const I = m.travail.identite;
      for (let id = 1; id < m.organismes.length; id++) {
        const org = m.organismes[id];
        if (!org || org.n === 0) continue;
        for (let k = 0; k < K; k++) {
          const o = (id * K + k) * 8, E = I[o], dtSr = I[o + 1], R = I[o + 2], borne = I[o + 3], Ma = I[o + 4], sigma = I[o + 5], echelle = Math.max(1, I[o + 6]);
          if (!Number.isFinite(E)) continue;
          const d = Math.max(Math.abs(E - dtSr - R), Math.abs(E - Ma + sigma)) / echelle;
          if (d > pireIdentite) pireIdentite = d;
          if (!proche(E, dtSr + R, echelle) || !proche(E, Ma - sigma, echelle)) faute(`tic ${m.tic - 1}, org ${id}, k ${k} : identité E ${E}, dt·Σr + R ${dtSr + R}, Ma − Σσ ${Ma - sigma}`);
          if (!(Math.abs(dtSr) <= borne * (1 + 1e-9) + 1e-300)) faute(`tic ${m.tic - 1}, org ${id}, k ${k} : |dt·Σr| ${Math.abs(dtSr)} > borne ${borne}`);
        }
        if (m.tic % 60 === 0) {
          const B = org.etat.bilan;
          if (B.ticPouls !== m.tic - 1) continue;
          if (id === 1) pouls++;
          for (let k = 0; k < K; k++) {
            const t = B.termes, s = t[k * TERMES] + t[k * TERMES + 1] + t[k * TERMES + 2] + t[k * TERMES + 3];
            if (B.surplus[k] !== s) faute(`tic ${m.tic - 1}, org ${id}, k ${k} : surplus ${B.surplus[k]}, somme des termes ${s}`);
            const a = Math.abs(B.arrondi[k]); if (a > pireArrondi) pireArrondi = a;
            if (a > 2) faute(`tic ${m.tic - 1}, org ${id}, k ${k} : arrondi ${B.arrondi[k]}`);
          }
        }
      }
    },
    resultat() { return { tics, pouls, pireInvariant, pireIdentite, pireArrondi, fautes, passe: fautes.length === 0 }; },
  };
}

// Le premier Tronc (J1-10) : le tic de premierTronc et le dernier tic où sa piste a été observée par une passe (P_TVU).
function suiviPremierTronc() {
  let annonce = null, identite = -1, dernierVu = -1;
  return {
    suivre(P, ev) {
      if (annonce === null) { const e = premier(ev, 'premierTronc'); if (e) { annonce = e.tic; identite = e.identite; } }
      if (annonce === null) return;
      const org = mondeDe(P).organismes[1], S = org.structEtat, Pi = org.structPistes, np = S[E_NPISTES];
      for (let k = 0; k < np; k++) {
        const b = k * NF;
        if (Pi[b + P_TYPE] === T_TRONC && Pi[b + P_NUM] === identite && Pi[b + P_TVU] > dernierVu) dernierVu = Pi[b + P_TVU];
      }
    },
    resultat() { return { premierTronc: annonce, identite, dernierVu, tenu: annonce === null ? null : dernierVu - annonce, passe: annonce !== null && dernierVu >= annonce + 300 }; },
  };
}

// ---------------------------------------------------------------- critères

const COUPE_A = { type: 'couper', x0: 44, y0: 8, x1: 44, y1: 12 }, COUPE_B = { type: 'couper', x0: 22, y0: 8, x1: 22, y1: 12 };
// La chronique recalée (arbitrage 2 du directeur sur la correction du lot A, 07/12, 14 h 30) : F1 300, F2 700, lieuGagne
// 1 750, chacun à 30 % près sur chaque graine ; coeurRepu et coeurAffame sont publiés sans seuil d'instant, mais coeurRepu
// doit tomber avant lieuGagne sur au moins 4 graines sur 5 (REPU_AVANT : la part des graines).
export const CHRONIQUE = { intentionF1: 300, revelationF2: 700, lieuGagne: 1750 };
export const PUBLIES = ['coeurRepu', 'coeurAffame'];
export const REPU_AVANT = 4 / 5;
/**
 * L'ordre des événements de la chronique (J1-25, exigé par l'arbitrage 3 du directeur sur le rapport du lot A) : les
 * instants `tics` se suivent dans l'ordre de CHRONIQUE (F1, F2, victoire), strictement ; un instant manquant rompt
 * l'ordre. Le repu et l'affamé, sans instant dans la chronique recalée, n'y entrent pas.
 */
export function ordreChronique(tics) {
  let avant = -Infinity;
  for (const k of Object.keys(CHRONIQUE)) { const t = tics[k]; if (t === null || t === undefined || !(t > avant)) return false; avant = t; }
  return true;
}
/** La victoire de J1-25 : lieuGagne présent avant la fin de l'acte I (tic 2 400). */
export const victoireChronique = tics => tics.lieuGagne !== null && tics.lieuGagne !== undefined && tics.lieuGagne < 2400;
/**
 * Le jugement d'une graine de J1-25 (arbitrage 5 du 07/12, 14 h 30 : la passe exige la victoire) : chaque instant de
 * CHRONIQUE à 30 % près, l'ordre strict, et la victoire. Avec les seuils actuels (1 750 × 1,3 = 2 275 < 2 400), la
 * tolérance sur lieuGagne l'implique déjà ; la condition est écrite pour qu'un recalage futur ne la perde pas.
 */
export function jugerChronique(tics) {
  const ecarts = {};
  let dansLaTolerance = true;
  for (const k of Object.keys(CHRONIQUE)) {
    const t = tics[k];
    ecarts[k] = t === null || t === undefined ? null : (t - CHRONIQUE[k]) / CHRONIQUE[k];
    if (ecarts[k] === null || Math.abs(ecarts[k]) > 0.3) dansLaTolerance = false;
  }
  const ordre = ordreChronique(tics), victoire = victoireChronique(tics);
  return { ecarts, ordre, victoire, passe: dansLaTolerance && ordre && victoire };
}
/** Le cœur est-il repu avant la victoire ? (les deux instants présents, repu strictement avant lieuGagne) */
export const repuAvantVictoire = tics => tics.coeurRepu !== null && tics.coeurRepu !== undefined && tics.lieuGagne !== null && tics.lieuGagne !== undefined && tics.coeurRepu < tics.lieuGagne;
/** Le nombre de graines où le repu doit précéder la victoire, pour n graines (4 sur 5). */
export const repuRequis = n => Math.ceil(REPU_AVANT * n - 1e-9);

// Chaque critère : graines et durée par défaut, et parties(graine, duree) qui rend la liste de ses lignes pour une graine.
export const CRITERES = {
  1: {
    nom: 'Scripté', graines: [1, 10], duree: 4800, chaqueGraine: true,
    parties(graine, duree, o) {
      let ticGagne = null;
      const empreintes = [];
      const { P, temps } = jouer({
        source: lireLieu('eveil'), graine, automate: 'eveil', duree,
        suivre: (P, ev, t) => { const e = premier(ev, 'lieuGagne'); if (e && ticGagne === null) ticGagne = e.tic; if (t % 600 === 599) empreintes.push(empreintePartie(P)); },
      });
      if (o.enregistrer) writeFileSync(o.enregistrer, JSON.stringify({ critere: 1, lieu: 'eveil', automate: 'eveil', graine, duree, journal: journal(P), empreintes, issue: etatPartie(P) }, null, 1) + '\n');
      return [{ lieu: 'eveil', automate: 'eveil', ticGagne, cellules: mondeDe(P).organismes[1].n, issue: etatPartie(P), passe: ticGagne !== null && ticGagne < 2400, empreinte: empreintePartie(P), temps }];
    },
  },
  2: {
    nom: 'Inerte', graines: [1, 10], duree: 4800, chaqueGraine: true,
    parties(graine, duree) {
      const a = jouer({ source: lireLieu('eveil'), graine, automate: 'inerte', duree, arret: P => etatPartie(P).etat !== 'enCours' });
      const issueA = etatPartie(a.P);
      // sans fin datée, 6 000 tics : le premier tic où 3 flocons hors F0 sont tenus (objectifAtteint)
      let trois = null;
      const sansFin = { ...lireLieu('eveil'), fin: null };
      const b = jouer({ source: sansFin, graine, automate: 'inerte', duree: 6000, suivre: (P, ev) => { const e = premier(ev, 'objectifAtteint'); if (e && trois === null) trois = e.tic; } });
      return [{ lieu: 'eveil', automate: 'inerte', issue: issueA, troisFlocons: trois, cellulesFin: mondeDe(b.P).organismes[1].n, passe: issueA.etat === 'perdu' && issueA.cause === 'finDatee' && trois === null, empreinte: empreintePartie(a.P), temps: a.temps + b.temps }];
    },
  },
  3: {
    nom: 'Appel', graines: [1, 10], duree: 6000, chaqueGraine: true,
    parties(graine, duree) {
      // contact : une cellule du joueur sur une cellule du flocon cible (F0, sous la goutte, ne compte pas)
      const contact = P => { const m = mondeDe(P), c = cibleAppel(m); for (let i = 0; i < m.N; i++) if (m.gisement[i] === c && m.proprio[i] === 1) return true; return false; };
      let tA = null, tE = null;
      const a = jouer({ source: { scene: 'appel' }, graine, duree, journal: [{ tic: 0, commande: { type: 'appeler', x: 92, y: 52, typeAppel: 'etendue' } }], arret: (P, ev, t) => (contact(P) ? (tA = t, true) : false) });
      const limite = tA === null ? duree : 4 * tA;
      const e = jouer({ source: { scene: 'appel' }, graine, duree: limite, arret: (P, ev, t) => (contact(P) ? (tE = t, true) : false) });
      const rapport = tA === null ? null : Math.min(4, (tE ?? limite) / tA);
      return [{ scene: 'appel', tA, tE, rapport, passe: tA !== null && (tE === null || tE >= 2 * tA), empreinte: empreintePartie(a.P), temps: a.temps + e.temps }];
    },
  },
  4: {
    nom: 'Matière, parties', graines: [1, 10], duree: 4800, chaqueGraine: true,
    parties(graine, duree) {
      const lignes = [];
      const essai = (nom, spec) => { const c = controleMatiere(); const { P, temps } = jouer({ ...spec, suivre: P => c.suivre(P) }); lignes.push({ partie: nom, ...c.resultat(), empreinte: empreintePartie(P), temps }); };
      essai('J1-01', { source: lireLieu('eveil'), graine, automate: 'eveil', duree });
      essai('J1-03', { source: { scene: 'appel' }, graine, duree: Math.min(duree, 3000), journal: [{ tic: 0, commande: { type: 'appeler', x: 92, y: 52, typeAppel: 'etendue' } }] });
      if (graine <= 5) for (const [n, c] of [['J1-09 A', COUPE_A], ['J1-09 B', COUPE_B]]) essai(n, { source: { scene: 'barre' }, graine, duree: 600, journal: [{ tic: 100, commande: c }] });
      return lignes;
    },
  },
  9: {
    nom: 'Fragment', graines: [1, 5], duree: 600, chaqueGraine: true,
    parties(graine, duree) {
      const lignes = [];
      for (const [nom, c, xCoupe] of [['A', COUPE_A, 44], ['B', COUPE_B, 22]]) {
        let annonce = null, cellules = null, morceau = null;
        const sortie = [];
        const { P, temps } = jouer({
          source: { scene: 'barre' }, graine, duree, journal: [{ tic: 100, commande: c }],
          suivre: (P, ev) => {
            if (annonce !== null) return;
            const e = premier(ev, 'structure', x => x.structure === 'fragment' && (x.genre === 'premier' || x.genre === 'naissance'));
            if (!e) return;
            const m = mondeDe(P), org = m.organismes[1], n = lireStructures(m, org, sortie), f = sortie.slice(0, n).find(s => s.id === e.id);
            annonce = e.tic; cellules = f ? Array.from(f.cellules).sort((a, b) => a - b) : [];
            morceau = []; for (let a = 0; a < org.n; a++) { const i = org.liste[a]; if (i % m.L > xCoupe + 1) morceau.push(i); }
            morceau.sort((a, b) => a - b);
          },
        });
        const egal = cellules !== null && cellules.length === morceau.length && cellules.every((v, a) => v === morceau[a]);
        lignes.push({ scene: 'barre', coupe: nom, annonce, delai: annonce === null ? null : annonce - 100, cellulesFragment: cellules ? cellules.length : 0, morceau: morceau ? morceau.length : 0, passe: annonce !== null && annonce - 100 < 300 && egal && (nom === 'A' || morceau.length === 130), empreinte: empreintePartie(P), temps });
      }
      return lignes;
    },
  },
  10: {
    nom: 'Premier Tronc', graines: [1, 10], duree: 4800, chaqueGraine: true,
    parties(graine, duree) {
      const s = suiviPremierTronc();
      const { P, temps } = jouer({ source: lireLieu('eveil'), graine, automate: 'eveil', duree, suivre: (P, ev) => s.suivre(P, ev) });
      return [{ lieu: 'eveil', automate: 'eveil', ...s.resultat(), empreinte: empreintePartie(P), temps }];
    },
  },
  25: {
    nom: 'Chronique d\'Éveil', graines: [1, 5], duree: 4800, chaqueGraine: true,
    parties(graine, duree) {
      const t = { intentionF1: null, revelationF2: null, coeurRepu: null, coeurAffame: null, lieuGagne: null };
      const { P, temps } = jouer({
        source: lireLieu('eveil'), graine, automate: 'chronique', duree,
        suivre: (P, ev) => {
          for (const e of ev) {
            if (e.type === 'intentionAtteinte' && t.intentionF1 === null) t.intentionF1 = e.tic;
            if (e.type === 'gisementRevele' && e.gisement === 2 && t.revelationF2 === null) t.revelationF2 = e.tic;
            if (e.type === 'coeurRepu' && t.coeurRepu === null) t.coeurRepu = e.tic;
            if (e.type === 'coeurAffame' && t.coeurAffame === null) t.coeurAffame = e.tic;
            if (e.type === 'lieuGagne' && t.lieuGagne === null) t.lieuGagne = e.tic;
          }
        },
      });
      const { ecarts, ordre, victoire, passe } = jugerChronique(t);
      return [{ lieu: 'eveil', automate: 'chronique', tics: t, ecarts, ordre, repuAvant: repuAvantVictoire(t), victoire, passe, empreinte: empreintePartie(P), temps }];
    },
  },
  28: {
    nom: 'Cadran', graines: [1, 100], duree: 3000, chaqueGraine: false,
    parties(graine, duree, o) {
      const lignes = [];
      for (const kc of o.crans ?? [1, 2, 4]) {
        const { P, temps } = jouer({ source: { scene: 'reference', joueur: true, cran: kc }, graine, duree });
        const m = mondeDe(P), tb = tableauDeBord(m, m.organismes[1], {});
        lignes.push({ scene: 'reference', cran: kc, ponts: tb.fragilite, boucles: tb.cycles, cellules: m.organismes[1].n, empreinte: empreintePartie(P), temps });
      }
      return lignes;
    },
    // le seuil porte sur la moyenne par cran : Calme ponts ≥ 0,95 ; Franc au moins 1 boucle ; Fort au moins 3 boucles et
    // ponts ≤ 0,85
    resumer(lignes) {
      const par = {};
      for (const l of lignes) (par[l.cran] ??= []).push(l);
      const moy = (l, c) => { const v = l.map(x => x[c]).filter(x => x !== null && x !== undefined); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; };
      const ext = (l, c, f) => { const v = l.map(x => x[c]).filter(x => x !== null && x !== undefined); return v.length ? f(...v) : null; };
      const r = {};
      for (const kc of Object.keys(par)) {
        const l = par[kc];
        r[kc] = { parties: l.length, ponts: { moyenne: moy(l, 'ponts'), min: ext(l, 'ponts', Math.min), max: ext(l, 'ponts', Math.max) }, boucles: { moyenne: moy(l, 'boucles'), min: ext(l, 'boucles', Math.min), max: ext(l, 'boucles', Math.max) } };
      }
      const ok = (kc, f) => r[kc] ? f(r[kc]) : null;
      return {
        crans: r,
        calme: ok(1, x => x.ponts.moyenne !== null && x.ponts.moyenne >= 0.95),
        franc: ok(2, x => x.boucles.moyenne !== null && x.boucles.moyenne >= 1),
        fort: ok(4, x => x.boucles.moyenne !== null && x.boucles.moyenne >= 3 && x.ponts.moyenne !== null && x.ponts.moyenne <= 0.85),
      };
    },
  },
};

// ---------------------------------------------------------------- résumé et agrégation

function resumer(critere, lignes) {
  const C = CRITERES[critere], temps = lignes.reduce((a, l) => a + (l.temps || 0), 0);
  const graines = [...new Set(lignes.map(l => l.graine))].sort((a, b) => a - b);
  const base = { critere, nom: C ? C.nom : null, parties: lignes.length, graines, temps };
  if (C && C.resumer) return { ...base, ...C.resumer(lignes) };
  const echecs = lignes.filter(l => l.passe === false).map(l => l.graine);
  const r = { ...base, passe: echecs.length === 0, echecs: [...new Set(echecs)] };
  // grandeurs publiées : moyenne, minimum et maximum des mesures numériques communes
  for (const champ of ['ticGagne', 'tA', 'tE', 'rapport', 'troisFlocons', 'tenu', 'delai', 'pireInvariant', 'pireIdentite', 'pireArrondi']) {
    const v = lignes.map(l => l[champ]).filter(x => typeof x === 'number');
    if (v.length) r[champ] = { moyenne: v.reduce((a, b) => a + b, 0) / v.length, min: Math.min(...v), max: Math.max(...v), n: v.length, manquants: lignes.length - v.length };
  }
  if (critere === 25) {
    r.victoires = lignes.filter(l => l.victoire).length; r.ordre = lignes.filter(l => l.ordre).length;
    // le repu avant la victoire sur au moins 4 graines sur 5 (seuil sur l'ensemble des graines jouées)
    r.repuAvant = lignes.filter(l => l.repuAvant).length; r.repuRequis = repuRequis(lignes.length);
    r.passe = r.passe && r.repuAvant >= r.repuRequis;
    for (const k of [...Object.keys(CHRONIQUE), ...PUBLIES]) {
      const v = lignes.map(l => l.tics[k]).filter(x => x !== null);
      r[k] = { chronique: CHRONIQUE[k] ?? null, moyenne: v.length ? v.reduce((a, b) => a + b, 0) / v.length : null, min: v.length ? Math.min(...v) : null, max: v.length ? Math.max(...v) : null, manquants: lignes.length - v.length };
    }
  }
  return r;
}

// les lignes de l'automate à l'écran (tools/arene-ecran.mjs : J1-11 à Éveil, J2-36 aux lieux du J2) gardent leur propre
// agrégation (part de victoires et règle D13), appelée par --agreger (batteries du J3, lot K1)
const deLEcran = l => l.automate === 'ecran' && (l.critere === 11 || l.critere === 36);

/** Réunit les lignes de fichiers .jsonl (tranches de graines) et rend un résumé par critère (ou par scène et automate). */
export function agreger(fichiers) {
  const par = new Map();
  for (const f of fichiers) for (const t of readFileSync(f, 'utf8').split('\n')) {
    if (!t.trim()) continue;
    const l = JSON.parse(t);
    if (l.resume || l.entete || (typeof l.critere === 'string' && l.critere.startsWith('J2-')) || deLEcran(l)) continue;
    // (lot A1 : les parties d'un lieu de l'acte II, une clé par critère, lieu, automate et bras)
    const cle = l.bras !== undefined ? `${l.critere ?? '-'}/${l.lieu}/${l.automate}/${l.bras}` : l.critere ?? `${l.scene ?? l.lieu}/${l.automate}`;
    if (!par.has(cle)) par.set(cle, []);
    par.get(cle).push(l);
  }
  const sortie = [];
  for (const [cle, lignes] of par) {
    if (typeof cle === 'number') { sortie.push(resumer(cle, lignes)); continue; }
    const v = lignes.filter(l => typeof l.gagne === 'boolean'), k = v.filter(l => l.gagne).length;
    sortie.push({ partie: cle, parties: lignes.length, victoires: k, d13: v.length ? regleD13(k, v.length, 0.5) : null, temps: lignes.reduce((a, l) => a + (l.temps || 0), 0) });
  }
  return sortie;
}

// ---------------------------------------------------------------- ligne de commande

// Les places des critères du jalon 2 (contre-épreuve du lot A1, D1) : lues des tables CRITERES_J2 (tools/arene-j2.mjs) et
// CRITERES_SUITE (tools/arene-j2-suite.mjs), et non recopiées : à 7ebdc92, la liste recopiée (« reference » seule) oubliait
// « duel » (J2-03) et « campagne » (J2-53), qui ne se rejouaient plus. Lue à l'appel et non au chargement du module : ces
// deux modules importent tools/arene.mjs (wilson, regleD13), et leurs tables ne sont pas encore évaluées quand ce module
// l'est par eux.
export function placesJ2() {
  const p = new Set();
  for (const T of [CRITERES_J2, CRITERES_SUITE]) for (const C of Object.values(T)) for (const l of C.lieux) p.add(l);
  return [...p];
}

// la valeur de l'option `nom` (refus si elle manque)
function valeur(argv, a, nom) {
  const v = argv[a];
  if (v === undefined || v.startsWith('--')) throw new RefusArene(`arène : ${nom} attend une valeur`);
  return v;
}

/**
 * Lit les options de la ligne de commande (lot A1 du J3 : --lieu, --fermer et son alias --ablation, --critere en
 * chaîne) ; RefusArene pour une option, un lieu, une notion ou un critère inconnus. `critereTexte` garde la chaîne telle
 * qu'écrite ; `critere` la lit en nombre pour une chaîne de chiffres seuls (le jalon 1).
 */
export function lireOptions(argv) {
  const o = { agreger: null };
  for (let a = 0; a < argv.length; a++) {
    const v = argv[a];
    if (v === '--critere') {
      const c = valeur(argv, ++a, v);
      if (!/^(J2-\d+|\d+[a-z]*)$/.test(c)) throw new RefusArene(`arène : critère « ${c} » illisible (J2-nn, un numéro du jalon 1, ou un critère du J3 avec son bras : 73c, 36c)`);
      o.critereTexte = c; o.critere = /^\d+$/.test(c) ? Number(c) : c;
    }
    else if (v === '--lieu') {
      // (les dix lieux de la campagne, plus les places des critères du jalon 2 : « reference », « duel », « campagne »…)
      o.lieu = valeur(argv, ++a, v);
      const admis = [...new Set([...LIEUX_CAMPAGNE, ...placesJ2()])];
      // (lot L11 du J4 : plus les lieux des actes III et IV lancés seuls, LIEUX_SEULS_ACTES_34 ; tools/arene-actes34.mjs.
      // Ligne à part : la ligne d'au-dessus est le motif de la mutation A1j, tools/sondes/mutations-a1.mjs)
      for (const n of LIEUX_SEULS_ACTES_34) if (!admis.includes(n)) admis.push(n);
      if (!admis.includes(o.lieu)) throw new RefusArene(`arène : lieu « ${o.lieu} » inconnu (${admis.join(', ')})`);
    }
    else if (v === '--fermer' || v === '--ablation') {
      const n = valeur(argv, ++a, v);
      if (!NOMS_NOTIONS.includes(n)) throw new RefusArene(`arène : ${v} ${n} : notion inconnue`);
      if (o.fermer !== undefined && o.fermer !== n) throw new RefusArene('arène : une seule notion fermée à la fois');
      o.fermer = n;
    }
    else if (v === '--variante') o.variante = argv[++a];
    else if (v === '--scene') o.scene = argv[++a];
    else if (v === '--automate') o.automate = argv[++a];
    else if (v === '--graines') { const [g0, g1] = argv[++a].split('-').map(Number); o.graines = [g0, g1 ?? g0]; }
    else if (v === '--duree') o.duree = Number(argv[++a]);
    else if (v === '--sortie') o.sortie = argv[++a];
    else if (v === '--enregistrer') o.enregistrer = argv[++a];
    else if (v === '--crans') o.crans = argv[++a].split(',').map(Number);
    else if (v === '--agreger') { o.agreger = argv.slice(a + 1); break; }
    else throw new RefusArene(`arène : option inconnue ${v}`);
  }
  if (o.fermer !== undefined && !LIEUX_ACTE_II.includes(o.lieu)) throw new RefusArene(`arène : --fermer ${o.fermer} se joue sur un lieu de l'acte II (--lieu ${LIEUX_ACTE_II.join('|')}) ; à l'acte I, les variantes des critères du J2`);
  return o;
}

/** La ligne d'en-tête JSONL des parties d'un lieu de l'acte II (lot A1) pour les options lues `o`. */
export const entete = o => enteteActe2(o, 'arene');

function sourceDe(scene, o) {
  if (scene === 'eveil') return lireLieu('eveil');
  if (scene === 'reference') return { scene, joueur: o.automate === 'prototype' };
  if (scene === 'disque') return { scene, cellules: 2000, K: 1 };
  return { scene };
}

async function principal() {
  const o = lireOptions(process.argv.slice(2));
  if (o.agreger) {
    // aucune durée dans les verdicts (décision 62 e du J3, J3-108 voie b) : ni « temps » ni « heures », à aucune profondeur,
    // même si les lignes lues en portent encore
    const { sansDurees } = await import('./tranche-ci.mjs'), ecrire = v => console.log(JSON.stringify(sansDurees(v)));
    // les lignes du jalon 2 (critère « J2-nn ») vont à agregerJ2 ; les autres, au résumé du jalon 1
    const lues = o.agreger.flatMap(f => readFileSync(f, 'utf8').split('\n').filter(t => t.trim()).map(t => JSON.parse(t)));
    const j2 = lues.filter(l => typeof l.critere === 'string' && l.critere.startsWith('J2-'));
    if (j2.length) {
      const { agregerJ2 } = await import('./arene-j2.mjs'), { agregerSuite, CRITERES_SUITE } = await import('./arene-j2-suite.mjs');
      ecrire(agregerJ2(j2));
      // les critères des nuits 2 et 3 (tools/arene-j2-suite.mjs), sur une seconde ligne
      if (j2.some(l => CRITERES_SUITE[l.critere])) ecrire(agregerSuite(j2));
    }
    const ecran = lues.filter(deLEcran);
    if (ecran.length) {
      const E = await import('./arene-ecran.mjs');
      if (ecran.some(l => l.critere === 11)) for (const r of E.agregerLignes(ecran.filter(l => l.critere === 11))) ecrire({ critere: 'J1-11', ...r });
      if (ecran.some(l => l.critere === 36)) for (const r of E.agreger36Lignes(ecran)) ecrire({ critere: 'J2-36', ...r });
    }
    if (j2.length + ecran.length < lues.length) for (const r of agreger(o.agreger)) ecrire(r);
    return;
  }
  const ecrire = l => { const t = JSON.stringify(l); if (o.sortie) appendFileSync(o.sortie, t + '\n'); else console.log(t); };
  // (lot A1 du J3) un lieu de l'acte II : tools/arene-acte2.mjs (le refus d'un lieu pas encore livré vient avant toute
  // écriture, même du fichier de sortie)
  // (lot L11 du J4) un lieu des actes III et IV, lancé seul depuis l'état porté type : tools/arene-actes34.mjs
  if (LIEUX_SEULS_ACTES_34.includes(o.lieu)) {
    const A = await import('./arene-actes34.mjs'), source = A.lireLieuActes34(o.lieu);
    if (o.sortie) writeFileSync(o.sortie, '');
    const l = A.jouerTrancheActes34(o, ecrire, { source });
    console.log(JSON.stringify({ resume: A.resumeActes34(o, l) }));
    return;
  }
  if (LIEUX_ACTE_II.includes(o.lieu)) {
    const { lireLieuActe2 } = await import('./arene-acte2.mjs');
    const source = lireLieuActe2(o.lieu);
    if (o.sortie) writeFileSync(o.sortie, '');
    const l = jouerTrancheActe2(o, ecrire, { source });
    console.log(JSON.stringify({ resume: resumeActe2(o, l) }));
    return;
  }
  if (typeof o.critere === 'string' && !o.critere.startsWith('J2-')) throw new RefusArene(`arène : critère ${o.critere} : il se joue sur un lieu de l'acte II (--lieu ${LIEUX_ACTE_II.join('|')})`);
  if (o.sortie) writeFileSync(o.sortie, '');
  const lignes = [];
  if (typeof o.critere === 'string') {
    const S = await import('./arene-j2-suite.mjs');
    if (S.CRITERES_SUITE[o.critere]) {
      const l = await S.jouerTrancheSuite({ critere: o.critere, lieu: o.lieu, variante: o.variante, graines: o.graines, duree: o.duree ?? null }, ecrire);
      console.log(JSON.stringify({ resume: { critere: o.critere, lieu: o.lieu, variante: o.variante, parties: l.length, victoires: l.filter(x => x.gagne).length, temps: l.reduce((a, x) => a + x.temps, 0) } }));
      return;
    }
    const { jouerTranche, agregerJ2 } = await import('./arene-j2.mjs');
    const l = await jouerTranche({ critere: o.critere, lieu: o.lieu, variante: o.variante, graines: o.graines, duree: o.duree ?? null }, ecrire);
    console.log(JSON.stringify({ resume: { critere: o.critere, lieu: o.lieu, variante: o.variante, parties: l.length, victoires: l.filter(x => x.gagne).length, temps: l.reduce((a, x) => a + x.temps, 0), verdicts: agregerJ2(l)[o.critere] ?? null } }));
    return;
  }
  if (o.critere !== undefined) {
    const C = CRITERES[o.critere];
    if (!C) throw new Error(`arène : critère ${o.critere} non joué ici (${Object.keys(CRITERES).join(', ')} ; 7 et 8 : tools/morceaux.mjs)`);
    const [g0, g1] = o.graines ?? C.graines, duree = o.duree ?? C.duree;
    for (let g = g0; g <= g1; g++) {
      for (const l of C.parties(g, duree, { ...o, enregistrer: g === g0 ? o.enregistrer : undefined })) {
        const ligne = { critere: o.critere, graine: g, duree, ...l };
        lignes.push(ligne); ecrire(ligne);
      }
    }
    console.log(JSON.stringify({ resume: resumer(o.critere, lignes) }));
    return;
  }
  if (!o.scene) throw new Error('arène : --critere n, ou --scene et --automate, ou --agreger');
  const [g0, g1] = o.graines ?? [1, 1], duree = o.duree ?? 4800, automate = o.automate ?? 'inerte';
  for (let g = g0; g <= g1; g++) {
    let ticGagne = null;
    const { P, temps } = jouer({ source: sourceDe(o.scene, o), graine: g, automate: automate === 'prototype' ? 'inerte' : automate, duree, suivre: (P, ev) => { const e = premier(ev, 'lieuGagne'); if (e && ticGagne === null) ticGagne = e.tic; } });
    const ligne = { scene: o.scene, automate, graine: g, duree, issue: etatPartie(P), gagne: ticGagne !== null, ticGagne, cellules: mondeDe(P).organismes[1].n, empreinte: empreintePartie(P), temps };
    lignes.push(ligne); ecrire(ligne);
  }
  console.log(JSON.stringify({ resume: agregerLignes(lignes) }));
}
const agregerLignes = lignes => { const k = lignes.filter(l => l.gagne).length; return { parties: lignes.length, victoires: k, d13: regleD13(k, lignes.length, 0.5), temps: lignes.reduce((a, l) => a + l.temps, 0) }; };

// (lot A1) un refus d'usage s'écrit sans pile, code 2 ; toute autre erreur garde sa pile, code 1
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) principal().catch(e => { if (e instanceof RefusArene) { console.error(e.message); process.exit(2); } console.error(e); process.exit(1); });
