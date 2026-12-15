// PLASMODE v2 — la vérification de Premier contact (cahier du jalon 2, § 7.7, tâche 7, première partie ; J2-32 préalable ;
// § 0.5, décision 10 ; § 0.6, décision 21 ; § 0.7, décision 26 e ; § 0.14, décision 74 e ; cahier du J3, décision 76 b).
//
//   nice -n 19 node tools/verif-contact.mjs --automate expert|novice [--graines 1-5] [--duree <tics>] [--sortie f.jsonl]
//   node tools/verif-contact.mjs --verdict [--fin <tics>] f1.jsonl f2.jsonl ...
//
// Avant toute batterie, les graines 1 à 5 de Premier contact (le lieu seul, graine n, sans état porté) sont jouées par
// l'expert (horizon 10) puis par le novice (l'expert à l'horizon 1), qui jouent l'organisme 1 (creerExpert, § 2.2).
// L'expert doit, sur chaque graine, couper le pont de la brèche (second coup : drapeau C à 1) et mettre le cœur d'Azur à
// merci avant la fin datée du lieu ; le novice doit couper sur chaque graine et mettre à merci sur au moins 3 des 5. Une graine où
// Azur n'a plus de cellule vivante avant la merci compte comme merci atteinte (décision 26 e). La fin datée est lue dans
// les données du lieu (src/logique/lieux/contact.json, champ fin : 6 000 tics depuis la décision 72 du J3), jamais écrite
// ici (décision 76 b du J3) : une merci ou une extinction au tic de la fin ou après ne compte pas ; --duree vaut cette fin
// par défaut ; --fin, au verdict, lit des relevés d'une autre fin. Les instants publiés, pour
// chaque partie, sont des tics joués (le tic au cours duquel la chose arrive) :
//   ticE         l'entaille de la brèche : le drapeau etatJ2.brecheE passe à 1 (coupe.js) ;
//   ticC         la coupe de la brèche : le drapeau etatJ2.brecheC passe à 1 ;
//   ticMerci     le premier coeurAMerci dont org est Azur et l'attaquant le joueur (1) ;
//   ticExtinction le premier tic après lequel Azur n'a plus de cellule ;
// et, hors verdict : ticEntaille et ticCoupe (première entaille, première coupe du joueur sur Azur, dans la brèche ou non),
// ticContact (premier contactNoue), ticTraite et acte (devore ou epargne), les cellules d'Azur (fin, minimum), l'issue,
// et un diagnostic des décisions (commandes jouées par type ; décisions où une coupe d'un Pont d'Azur ou une Morsure
// était candidate et jouable, la meilleure valeur V de chacune).
//
// Aucun état neuf : le relevé lit le monde après chaque tic (mondeDe), les événements par evenements(partie), et le
// diagnostic évalue les candidats de l'expert (evaluerExpert, sans effet sur le monde) ; la partie est celle de l'expert
// joué seul (tests/verif-contact.test.mjs, même empreinte). Hors du tic : rien n'est ajouté au tic du monde.
import { readFileSync, appendFileSync } from 'node:fs';
import { performance } from 'node:perf_hooks';
import { creerPartie, avancerPartie, evenements, etatPartie, empreintePartie, mondeDe } from '../src/jeu/partie.js';
import { creerExpert, evaluerExpert } from '../src/jeu/automates/expert.js';
import { matiere } from '../src/logique/monde.js';

/** Les horizons des deux automates de la vérification (§ 2.2). */
export const AUTOMATES_CONTACT = Object.freeze({ expert: 10, novice: 1 });
/** Les graines de la vérification (décision 10). */
export const GRAINES_CONTACT = Object.freeze([1, 2, 3, 4, 5]);
const MERCIS_NOVICE = 3;

export const lieuContact = () => JSON.parse(readFileSync(new URL('../src/logique/lieux/contact.json', import.meta.url), 'utf8'));
/** La fin datée de Premier contact, lue dans ses données (décision 76 b du J3). */
export function finContact(lieu = lieuContact()) {
  const fin = lieu.fin;
  if (!(Number.isInteger(fin) && fin >= 1)) throw new RangeError(`vérification de Premier contact : fin ${fin} dans les données du lieu`);
  return fin;
}

/** Un relevé neuf : chaque instant à −1 (pas encore arrivé). */
export function nouveauReleve() {
  return { ticE: -1, ticC: -1, ticMerci: -1, ticExtinction: -1, ticEntaille: -1, ticCoupe: -1, ticContact: -1,
    ticTraite: -1, acte: null, azurMin: Infinity };
}

/**
 * Suit un tic : `monde` vient de jouer le tic monde.tic − 1 ; `evs` sont les événements de ce tic ; `azur` est le numéro
 * d'organisme d'Azur (2 à Premier contact). Le premier instant de chaque chose est gardé.
 */
export function suivreContact(r, monde, evs, azur = 2) {
  const t = monde.tic - 1, J = monde.etatJ2, A = monde.organismes[azur];
  if (r.ticE < 0 && J.brecheE === 1) r.ticE = t;
  if (r.ticC < 0 && J.brecheC === 1) r.ticC = t;
  for (let k = 0; k < evs.length; k++) {
    const e = evs[k];
    switch (e.type) {
      case 'coeurAMerci': if (r.ticMerci < 0 && e.org === azur && e.attaquant === 1) r.ticMerci = e.tic; break;
      case 'entaille': if (r.ticEntaille < 0 && e.org === azur && e.attaquant === 1) r.ticEntaille = e.tic; break;
      case 'coupe': if (r.ticCoupe < 0 && e.org === azur && e.attaquant === 1) r.ticCoupe = e.tic; break;
      case 'contactNoue': if (r.ticContact < 0) r.ticContact = e.tic; break;
      case 'devore': case 'epargne': if (r.ticTraite < 0 && e.org === azur) { r.ticTraite = e.tic; r.acte = e.type; } break;
      default: break;
    }
  }
  const n = A ? A.n : 0;
  if (n < r.azurMin) r.azurMin = n;
  if (r.ticExtinction < 0 && n === 0) r.ticExtinction = t;
}

const avant = (t, fin) => t >= 0 && t < fin;
/** Merci atteinte avant la fin datée `fin` : la merci, ou Azur sans cellule avant elle (décision 26 e). */
export function mercieAtteinte(r, fin = finContact()) { return avant(r.ticMerci, fin) || avant(r.ticExtinction, fin); }
/** Azur s'éteint avant la fin datée `fin`, sans merci avant elle, ou avant la merci. */
export function extinctionAvantMerci(r, fin = finContact()) {
  return avant(r.ticExtinction, fin) && (!avant(r.ticMerci, fin) || r.ticExtinction < r.ticMerci);
}

/**
 * Le verdict de la vérification sur les lignes des deux automates (les graines 1 à 5 de chacun, une fois chacune ;
 * RangeError sinon). Rend { passe, manques : [{ automate, graine, manque }], expert, novice } ; pour chaque automate,
 * { coupes, mercis, extinctions } (graines où C est à 1, où la merci est atteinte, où Azur s'éteint avant la merci).
 * `fin` : la fin datée (celle de contact.json par défaut) ; une merci à la fin ou après est une défaite.
 */
export function verdictContact(lignes, { fin = finContact() } = {}) {
  if (!(Number.isInteger(fin) && fin >= 1)) throw new RangeError(`vérification de Premier contact : fin ${fin} (un entier ≥ 1)`);
  const sortie = { passe: true, manques: [] };
  for (const automate of Object.keys(AUTOMATES_CONTACT)) {
    const L = lignes.filter(l => l.automate === automate).sort((a, b) => a.graine - b.graine);
    if (L.length !== GRAINES_CONTACT.length || L.some((l, k) => l.graine !== GRAINES_CONTACT[k])) {
      throw new RangeError(`vérification de Premier contact : les graines ${GRAINES_CONTACT.join(', ')} de ${automate}, une fois chacune (reçu : ${L.map(l => l.graine).join(', ') || 'aucune'})`);
    }
    let coupes = 0, mercis = 0, extinctions = 0;
    for (const l of L) {
      const c = l.ticC >= 0, m = mercieAtteinte(l, fin);
      coupes += c ? 1 : 0; mercis += m ? 1 : 0; extinctions += extinctionAvantMerci(l, fin) ? 1 : 0;
      if (!c) sortie.manques.push({ automate, graine: l.graine, manque: 'coupe' });
      if (!m && automate === 'expert') sortie.manques.push({ automate, graine: l.graine, manque: 'merci' });
    }
    if (automate === 'novice' && mercis < MERCIS_NOVICE) {
      sortie.manques.push({ automate, graine: null, manque: `merci sur ${mercis} graines sur ${L.length} (au moins ${MERCIS_NOVICE})` });
    }
    sortie[automate] = { coupes, mercis, extinctions };
  }
  sortie.passe = sortie.manques.length === 0;
  return sortie;
}

// les codes de commande du diagnostic (expert.js : 4 couper étranger, 10 mordre)
const CODE_COUPER = 4, CODE_MORDRE = 10;

/**
 * Joue une partie de Premier contact (le lieu seul, graine `graine`) par l'expert ou le novice jusqu'à l'issue ou à
 * `duree` tics (la fin datée du lieu par défaut) ; rend sa ligne (voir l'en-tête).
 */
export function jouerContact({ graine, automate, duree = null, lieu = null }) {
  const source = lieu ?? lieuContact(), fin = finContact(source);
  if (duree === null) duree = fin;
  if (!(Number.isInteger(graine) && graine >= 1)) throw new RangeError(`vérification de Premier contact : graine ${graine} (un entier ≥ 1)`);
  if (!Object.hasOwn(AUTOMATES_CONTACT, automate)) throw new RangeError(`vérification de Premier contact : automate ${automate} (expert ou novice)`);
  if (!(Number.isInteger(duree) && duree >= 1)) throw new RangeError(`vérification de Premier contact : durée ${duree}`);
  const azur = source.rivales[0].numero, horizon = AUTOMATES_CONTACT[automate];
  const t0 = performance.now();
  const P = creerPartie(source, { graine }), monde = mondeDe(P), X = creerExpert(1, { horizon }), r = nouveauReleve();
  const m0 = Array.from(monde.brule, (_, k) => matiere(monde, k));
  let ecartMax = 0;
  const parCode = {}, diag = { total: 0, parCode, coupeCandidate: 0, coupeVMax: null, mordreCandidate: 0, mordreVMax: null };
  for (let t = 0; t < duree; t++) {
    if (avancerPartie(P, 1) === 0) break;
    suivreContact(r, monde, evenements(P), azur);
    if (monde.tic % 10 === 0) for (let k = 0; k < m0.length; k++) ecartMax = Math.max(ecartMax, Math.abs(matiere(monde, k) - m0[k]) / Math.max(1, Math.abs(m0[k])));
    if (etatPartie(P).etat !== 'enCours') break;
    if (monde.tic % 60 === 0) {
      // diagnostic, avant la décision : les coupes d'un Pont d'Azur et les Morsures jouables, et leur meilleure valeur
      const liste = evaluerExpert(monde, 1, { horizon });
      let nc = 0, nm = 0;
      for (const c of liste) {
        if (!(c.V > -Infinity)) continue;
        if (c.code === CODE_COUPER) { nc++; if (diag.coupeVMax === null || c.V > diag.coupeVMax) diag.coupeVMax = c.V; }
        if (c.code === CODE_MORDRE) { nm++; if (diag.mordreVMax === null || c.V > diag.mordreVMax) diag.mordreVMax = c.V; }
      }
      diag.coupeCandidate += nc > 0 ? 1 : 0; diag.mordreCandidate += nm > 0 ? 1 : 0;
    }
    const c = X.jouer(P);
    if (X.derniereDecision !== null && X.derniereDecision.tic === monde.tic && monde.tic % 60 === 0) {
      const nom = c === null ? 'rien' : c.type === 'regler' ? `regler ${c.reglage}` : c.type === 'traiter' ? `traiter ${c.acte}` : c.type;
      parCode[nom] = (parCode[nom] ?? 0) + 1; diag.total++;
    }
  }
  for (let k = 0; k < m0.length; k++) ecartMax = Math.max(ecartMax, Math.abs(matiere(monde, k) - m0[k]) / Math.max(1, Math.abs(m0[k])));
  const e = etatPartie(P), A = monde.organismes[azur];
  return {
    lieu: 'contact', automate, horizon, graine, tics: monde.tic, fin,
    ticE: r.ticE, ticC: r.ticC, ticMerci: r.ticMerci, ticExtinction: r.ticExtinction,
    mercieAtteinte: mercieAtteinte(r, fin), extinctionAvantMerci: extinctionAvantMerci(r, fin),
    ticEntaille: r.ticEntaille, ticCoupe: r.ticCoupe, ticContact: r.ticContact, ticTraite: r.ticTraite, acte: r.acte,
    issue: { etat: e.etat, tic: monde.etat.lieu.issue.tic, cause: e.cause },
    azur: { cellulesFin: A ? A.n : 0, cellulesMin: r.azurMin === Infinity ? 0 : r.azurMin },
    joueur: { cellulesFin: monde.organismes[1].n, pic: e.pic },
    decisions: diag,
    empreinteFin: empreintePartie(P), matiere: { ecartMax },
    secondes: +((performance.now() - t0) / 1000).toFixed(2),
  };
}

// ---------------------------------------------------------------- ligne de commande

if (import.meta.url === `file://${process.argv[1]}`) {
  const args = process.argv.slice(2), val = (n, d) => { const k = args.indexOf(n); return k >= 0 ? args[k + 1] : d; };
  if (args.includes('--verdict')) {
    const reste = args.slice(args.indexOf('--verdict') + 1), kf = reste.indexOf('--fin');
    const fin = kf >= 0 ? Number(reste[kf + 1]) : finContact();
    const fichiers = kf >= 0 ? reste.filter((_, k) => k !== kf && k !== kf + 1) : reste;
    const lignes = fichiers.flatMap(f => readFileSync(f, 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l)));
    const v = verdictContact(lignes, { fin });
    for (const l of lignes.sort((a, b) => a.automate.localeCompare(b.automate) || a.graine - b.graine)) {
      console.log(`${l.automate} graine ${l.graine} : entaille (E) ${l.ticE}, coupe (C) ${l.ticC}, merci ${l.ticMerci}, extinction ${l.ticExtinction} ; issue ${l.issue.etat} (${l.issue.cause ?? '-'}) au tic ${l.issue.tic} ; Azur ${l.azur.cellulesFin} cellules (min ${l.azur.cellulesMin})`);
    }
    console.log(JSON.stringify(v));
    process.exitCode = v.passe ? 0 : 1;
  } else {
    const automate = val('--automate', 'expert'), [a, b] = val('--graines', '1-5').split('-').map(Number);
    const duree = Number(val('--duree', finContact())), sortie = val('--sortie', null);
    for (let g = a; g <= (b ?? a); g++) {
      const l = jouerContact({ graine: g, automate, duree });
      const s = JSON.stringify(l);
      if (sortie) appendFileSync(sortie, s + '\n');
      console.log(s);
    }
  }
}
