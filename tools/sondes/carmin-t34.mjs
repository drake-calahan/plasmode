// PLASMODE v2 — lot T3-4, décision 248 du J3 (docs/v2/s1/lot-t3-4.md ; sa fumée : tests/sondes-t34.test.mjs) : Carmin, mesuré sans toucher au jeu.
// (c) où va le P du joueur, pouls par pouls ; (a) les règles des autres lieux, une par une, puis toutes. Les données du lieu changent ici, en mémoire.
//
//   nice -n 19 node tools/sondes/carmin-t34.mjs <a-b> [--regles base,…] [--joueurs scripte,expert,ecran,attend] [--duree n] [--pouls]
//
// Une ligne par partie : etat, cause, tic ; stock (le P que l'Objectif compte, au dernier pouls), haut (le plus haut) et hautA (son pouls) ; nees, seules, pas, faim (compter, regles-t30.mjs) ;
//   livre : le livre du P, en tout ; plateau : le livre moyen des dix pouls qui finissent au plus haut ; avec --pouls, `pouls` : le livre de chaque pouls.
//
// Le livre du P (nutriment 1), par pouls. Il ferme : stock(fin) − stock(début) = c1 + c2 + sol + pris − pourri − chair − entretien − achats − perdu − mange − coupe, à `ecart` près.
//   c1, c2     tiré de chaque colonie ;            sol       le P mort repris au sol ;          pris   le P pris à Carmin au contact ;
//   pourri     le P qui périt, dont au Trésor (pTresor), dans une Citerne (pCiterne), et sous l'antibiotique (pAnti) ; le reste est dans le corps ;
//   chair      ce que les organes et la cuirasse prennent ; entretien ; achats : ce que le Trésor paie ;
//   perdu      ce que brûle une chair qui meurt ou fond, ce qui déborde, ce qui tombe au sol avec une cellule morte ;
//   mange      ce que Carmin prend au contact (la moitié tombe au sol) ;   coupe : ce qui sort du compte parce que ton corps est coupé de tout cœur (négatif : il revient) ;
//   coeur      ce qui arrive au Trésor (à l'intérieur du stock : il n'entre ni ne sort) ;       autre1, autre2 : ce que Carmin tire des mêmes colonies.
import { pathToFileURL } from 'node:url';
import { avancerPartie, creerPartie, etatPartie, evenements, mondeDe } from '../../src/jeu/partie.js';
import { creerExpert } from '../../src/jeu/automates/expert.js';
import { creerInerte } from '../../src/jeu/automates/inerte.js';
import { stockCompte } from '../../src/logique/lieux/objectifs-acte2.js';
import { populationColonie, SU_PERMISE_DER, SUIVI_LARGEUR } from '../../src/logique/retenue.js';
import { perteCellule } from '../../src/logique/tissu.js';
import { FACTEUR_C_CITERNE } from '../../src/logique/organes/organes.js';
import { prendrePiochePassable } from '../automates/pioche-passable.mjs';
import { lieuCarmin, scripteCarmin } from '../verif-carmin.mjs';
import { partieEcranActe2, POLITIQUES_ECRAN_ACTE2 } from '../verifier-ecran.mjs';
import { compter } from './regles-t30.mjs';

/** Le nutriment P, les deux colonies (numéros du lieu), et le pouls en tics. */
export const P_ = 1, C1 = 7, C2 = 8, POULS = 60;
/** Les colonnes du livre, dans l'ordre de la ligne d'un pouls. */
export const COLONNES = Object.freeze(['stock', 'tresor', 'citerne', 'c1', 'c2', 'sol', 'pris', 'coeur', 'pourri', 'pTresor', 'pCiterne', 'pAnti', 'chair', 'entretien', 'achats', 'perdu', 'mange', 'coupe', 'ecart', 'n1', 'n2', 'autre1', 'autre2', 'faim', 'cellules', 'carmin']);
const FLUX = ['c1', 'c2', 'sol', 'pris', 'coeur', 'pourri', 'pTresor', 'pCiterne', 'pAnti', 'chair', 'entretien', 'achats', 'perdu', 'mange', 'coupe', 'ecart', 'autre1', 'autre2'];

/** Le livre du P d'une partie : `voir()` après chaque tic ; `pouls`, une ligne par pouls (COLONNES). */
export function tenirLivre(P) {
  const m = mondeDe(P), pouls = [], part = { tresor: 0, citerne: 0, anti: 0, tout: 0 };
  let avant = null;
  // (le stock de toutes ses cellules, coupées ou non, son Trésor, et le P de sa chair)
  function etat(org) {
    const cap = org.P.capacite[P_], capV = org.P.capaciteVeine[P_]; let libre = 0, chair = 0, tresor = 0;
    for (let a = 0; a < org.n; a++) { const i = org.liste[a]; libre += (cap * m.m[i] + capV * m.vol[i]) * m.facteurC[i] * m.phi[P_][i] + m.provision[P_][i] + m.chantier[P_][i]; chair += org.P.composition[P_] * m.m[i] + m.mtEcart[P_][i]; }
    for (const H of org.etat.coeurs) tresor += H.tresor[P_];
    const cu = org.etat.cumul, cx = org.etatJ2.contact, q = n => cu[n][P_];
    return { stock: stockCompte(m, org, P_), libre: libre + tresor, chair, tresor, gis: q('extraitGisement'), extrait: q('extrait'), pris: cx.recu[P_], coeur: q('coeur'), pourri: q('perissable'), entretien: q('entretien') + q('pompe'), achats: q('depense'),
      perdu: q('pertes') + q('faim') + q('tropPlein') + q('gaspille') + q('detritus'), mange: cx.cede[P_] };
  }
  // (qui pourrit, et où : la perte de chaque cellule, relue tous les dix tics, donne les parts du pouls)
  function parts(org) {
    const cap = org.P.capacite[P_], capV = org.P.capaciteVeine[P_], base = org.P.perte[P_];
    for (let a = 0; a < org.n; a++) {
      const i = org.liste[a], t = perteCellule(m, P_, i), q = t * ((cap * m.m[i] + capV * m.vol[i]) * m.facteurC[i] * m.phi[P_][i] + m.provision[P_][i] + m.chantier[P_][i]);
      part.tout += q; if (t > base) part.anti += q; else if (m.facteurC[i] === FACTEUR_C_CITERNE) part.citerne += q;
    }
    for (const H of org.etat.coeurs) { const c = H.cellule, q = (c >= 0 && m.proprio[c] === org.id ? perteCellule(m, P_, c) : base) * H.tresor[P_]; part.tout += q; part.tresor += q; }
  }
  const permise = (o, c) => m.organismes[o] === undefined ? 0 : m.organismes[o].retenueSuivi[c * SUIVI_LARGEUR + SU_PERMISE_DER];
  function voir() {
    const org = m.organismes[1]; if (!org) return;
    if (avant === null) avant = etat(org);
    if (m.tic % 10 === 0) parts(org);
    if (m.tic % POULS !== 0) return;
    const e = etat(org), d = n => e[n] - avant[n], pourri = d('pourri'), k = part.tout > 0 ? pourri / part.tout : 0;
    const l = { stock: e.stock, tresor: e.tresor, citerne: stockCompte(m, org, P_, true), c1: permise(1, C1), c2: permise(1, C2), pris: d('pris'), coeur: d('coeur'), pourri, pTresor: k * part.tresor, pCiterne: k * part.citerne, pAnti: k * part.anti,
      chair: d('chair'), entretien: d('entretien'), achats: d('achats'), perdu: d('perdu'), mange: d('mange'), coupe: (e.libre - e.stock) - (avant.libre - avant.stock), n1: populationColonie(m, C1 + 1), n2: populationColonie(m, C2 + 1), autre1: permise(2, C1), autre2: permise(2, C2),
      faim: org.etat.coeurs[0]?.faim ?? -1, cellules: org.n, carmin: m.organismes[2]?.n ?? 0 };
    // (les flocons de P du lieu sont les deux colonies : ce qui vient d'un gisement sans venir d'elles, un lysat, compte au sol)
    l.sol = d('extrait') - l.c1 - l.c2;
    l.ecart = (e.stock - avant.stock) - (d('extrait') + l.pris - pourri - l.chair - l.entretien - l.achats - l.perdu - l.mange - l.coupe);
    pouls.push(l); avant = e; part.tresor = part.citerne = part.anti = part.tout = 0;
  }
  return { voir, pouls };
}
const arrondi = x => Math.round(1000 * x) / 1000;
/** Le livre en tout, et sa moyenne sur les dix pouls qui finissent au plus haut. */
export function lireLivre(pouls) {
  const total = l => Object.fromEntries(FLUX.map(c => [c, arrondi(l.reduce((s, q) => s + q[c], 0))])); let a = 0;
  pouls.forEach((q, k) => { if (q.stock > pouls[a].stock) a = k; });
  const l = pouls.slice(Math.max(0, a - 9), a + 1), t = total(l), moyen = Object.fromEntries(FLUX.map(c => [c, arrondi(t[c] / Math.max(1, l.length))]));
  return { stock: arrondi(pouls.at(-1)?.stock ?? 0), haut: arrondi(pouls[a]?.stock ?? 0), hautA: a + 1, livre: total(pouls), plateau: { ...moyen, stock: arrondi(l.reduce((s, q) => s + q.stock, 0) / Math.max(1, l.length)), citerne: arrondi(l.reduce((s, q) => s + q.citerne, 0) / Math.max(1, l.length)) } };
}

/** Les règles : ce qu'elles changent aux données du lieu. */
export const REGLES = Object.freeze({ base: () => {} });
/** Les joueurs : le Scripté du lieu, l'Expert, la politique à l'écran, par gestes, et celui qui ne fait rien. */
export const JOUEURS = Object.freeze(['scripte', 'expert', 'ecran', 'attend']);
export function lieuDe(regle) { const d = structuredClone(lieuCarmin()); REGLES[regle](d); return d; }

/** Une partie de Carmin : sa ligne. */
export function jouer(joueur, regle, graine, { duree = null, pouls = false } = {}) {
  const lieu = lieuDe(regle), t0 = Date.now(); let compte = null, livre = null, etat, cause, tic;
  const suivre = (P, ev) => { compte ??= compter(P); livre ??= tenirLivre(P); compte.voir(ev); livre.voir(); };
  if (joueur === 'ecran') {
    const p = partieEcranActe2({ source: lieu, graine, decider: POLITIQUES_ECRAN_ACTE2.carmin({ graine, lieu: 'carmin' }), duree, suivre });
    etat = p.gagne ? 'gagne' : p.issue.etat; cause = p.issue.cause; tic = p.ticGagne ?? p.issue.tic;
  } else {
    const A = joueur === 'expert' ? creerExpert(1, { horizon: 10 }) : joueur === 'attend' ? creerInerte() : scripteCarmin({}), P = creerPartie(lieu, { graine });
    evenements(P); if (A.avant) A.avant(P);
    for (let t = 0; t < (duree ?? lieu.fin + 10); t++) {
      if (avancerPartie(P, 1) === 0) break;
      const ev = evenements(P); suivre(P, ev); if (A.apres) A.apres(P, ev);
      prendrePiochePassable(P); if (etatPartie(P).etat !== 'enCours') break;
    }
    etat = etatPartie(P).etat; cause = etatPartie(P).cause ?? null; tic = mondeDe(P).etat.lieu.issue.tic ?? null;
  }
  const r = { joueur, regle, graine, etat, cause, tic, ...lireLivre(livre.pouls), ...compte.rendre(), ms: Date.now() - t0 };
  if (pouls) r.pouls = livre.pouls.map(q => COLONNES.map(c => arrondi(q[c])));
  return r;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const A = process.argv.slice(2), opt = n => { const k = A.indexOf(n); return k < 0 ? null : A[k + 1]; }, g = /^(\d+)-(\d+)$/.exec(A[0] ?? ''), duree = opt('--duree');
  const regles = opt('--regles')?.split(',') ?? Object.keys(REGLES), joueurs = opt('--joueurs')?.split(',') ?? JOUEURS;
  if (g === null || regles.some(r => !Object.hasOwn(REGLES, r)) || joueurs.some(j => !JOUEURS.includes(j))) { console.error(`usage : node tools/sondes/carmin-t34.mjs <a-b> [--regles ${Object.keys(REGLES).join(',')}] [--joueurs ${JOUEURS.join(',')}] [--duree n] [--pouls]`); process.exit(2); }
  for (let k = Number(g[1]); k <= Number(g[2]); k++) for (const j of joueurs) for (const r of regles) console.log(JSON.stringify(jouer(j, r, k, { duree: duree === null ? null : Number(duree), pouls: A.includes('--pouls') })));
}
