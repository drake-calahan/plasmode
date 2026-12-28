// PLASMODE v2 — lot T3-4, décision 248 du J3 (docs/v2/s1/lot-t3-4.md ; sa fumée : tests/sondes-t34.test.mjs) : Carmin, mesuré sans toucher au jeu.
// (c) où va le P du joueur, pouls par pouls ; (a) les règles des autres lieux, une par une, puis toutes. Les données du lieu changent ici, en mémoire.
//
//   nice -n 19 node tools/sondes/carmin-t34.mjs <a-b> [--regles base,…] [--joueurs scripte,expert,ecran,attend] [--jeux complet,…] [--duree n] [--pouls]
// (b) les variantes du joueur (--jeux, JEUX) ; celles qui changent une règle du jeu (scelle, raid) demandent `--import ./tools/sondes/rustines-t34.mjs`.
//
// Une ligne par partie : etat, cause, tic ; stock (le P que l'Objectif compte, au dernier pouls), haut (le plus haut) et hautA (son pouls) ; nees, seules, pas, faim (compter, regles-t30.mjs) ;
//   avant : aux trente derniers pouls, ce que la phrase lit, [pouls avant l'examen, stock, n1, n2, demande1, demande2, cran1, cran2] ;
//   rythme : tous les dix pouls, [pouls, stock, le stock que la phrase donne à l'examen si rien ne change] ;
//   prises : par gisement (0 à 8), le pouls où le joueur y a trois cellules, celui où Carmin les a, celui où il est vide ; 0, jamais ;
//   dit : (`phrase`) quand il a pressé [Piller], en pouls avant l'examen, et le stock que la phrase disait ; paies : (`paie`) [tic, stock, payé] ;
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
import { avancerPartie, choisirCarte, creerPartie, empreintePartie, etatPartie, evenements, mondeDe, prendreTrame, rendreTrame, soumettreJoueur } from '../../src/jeu/partie.js';
import { creerExpert } from '../../src/jeu/automates/expert.js';
import { creerInerte } from '../../src/jeu/automates/inerte.js';
import { stockCompte } from '../../src/logique/lieux/objectifs-acte2.js';
import { CRANS_POULS, populationColonie, SU_DEMANDE_DER, SU_PERMISE_DER, SUIVI_LARGEUR } from '../../src/logique/retenue.js';
import { perteCellule } from '../../src/logique/tissu.js';
import { FACTEUR_C_CITERNE } from '../../src/logique/organes/organes.js';
import { prendrePiochePassable } from '../automates/pioche-passable.mjs';
import { lieuCarmin, lieuCarminLivre } from '../verif-carmin.mjs';
import { avant267 } from '../moteurs/lieux-s1.js';
import { partieEcranActe2 } from '../verifier-ecran.mjs';
import { cibleGisement, creerMemoireCarmin, politiqueCarmin } from '../../src/interface/automates/politique-carmin.js';
import { coupeAnnoncee, parade } from '../../src/interface/parer.js';
import { apercuRelier } from '../../src/interface/relier.js';
import { decide, jetonsLibres, ligneGisement, tenu } from '../../src/interface/automates/scripte.js';
import { creerVueObservee } from '../../src/interface/automates/vue-observee.js';
import { creerLecteur, CO_CIBLE_X, CO_FAIM, CO_TRESOR, CO_X, CO_Y, EP_LARGEUR, EP_LIGNES, EP_NUMERO, EP_TYPE, EP_X, EP_Y, GI_LARGEUR, GI_LIGNES, GI_NUMERO, GI_RESTE, GI_TENU_RAYON, GI_X, GI_Y, RE_CRAN, RE_LARGEUR, TYPES_EPINGLE, VIDE, rayonDe } from '../../src/interface/lecteur-trame.js';
import { distancesCorps } from '../../src/interface/vue-ecran.js';
import { compter } from './regles-t30.mjs';
import { GESTES, creerRegard, regarder, separe } from './joueur-258.mjs';

/** Le nutriment P, les deux colonies (numéros du lieu), et le pouls en tics. */
export const P_ = 1, C1 = 7, C2 = 8, POULS = 60;
/** Les colonnes du livre, dans l'ordre de la ligne d'un pouls. */
export const COLONNES = Object.freeze(['stock', 'tresor', 'citerne', 'c1', 'c2', 'sol', 'pris', 'coeur', 'pourri', 'pTresor', 'pCiterne', 'pAnti', 'chair', 'entretien', 'achats', 'perdu', 'mange', 'coupe', 'ecart', 'n1', 'n2', 'autre1', 'autre2', 'faim', 'cellules', 'carmin', 'flocons']);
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
      faim: org.etat.coeurs[0]?.faim ?? -1, cellules: org.n, carmin: m.organismes[2]?.n ?? 0, flocons: 0 };
    // (flocons : les flocons de sucre qui ne sont pas vides et qu'il couvre, trois cellules au moins)
    const dessus = new Map(); for (let a = 0; a < org.n; a++) { const g = m.gisement[org.liste[a]]; if (g > 0 && m.etat.gisements[g].k === 0 && m.etat.gisements[g].reste > 0) dessus.set(g, (dessus.get(g) ?? 0) + 1); } for (const x of dessus.values()) if (x >= 3) l.flocons++;
    // (les flocons de P du lieu sont les deux colonies : ce qui vient d'un gisement sans venir d'elles, un lysat, compte au sol)
    l.sol = d('extrait') - l.c1 - l.c2;
    l.ecart = (e.stock - avant.stock) - (d('extrait') + l.pris - pourri - l.chair - l.entretien - l.achats - l.perdu - l.mange - l.coupe);
    pouls.push(l); avant = e; part.tresor = part.citerne = part.anti = part.tout = 0;
  }
  return { voir, pouls };
}
const arrondi = x => Math.round(1000 * x) / 1000;
/** Pour chaque gisement du lieu, `[a, b, c]` : le pouls où le joueur y a trois cellules, celui où Carmin les a, celui où il est vide ; 0, jamais. */
function noterPrises(m, prises) {
  if (m.tic % POULS !== 0) return; const G = m.etat.gisements, n = [1, 2].map(o => { const c = new Uint16Array(G.length), org = m.organismes[o]; if (org) for (let a = 0; a < org.n; a++) c[m.gisement[org.liste[a]]]++; return c; });
  for (let g = 1; g < G.length; g++) { const p = prises[g - 1] ??= [0, 0, 0]; for (let o = 0; o < 2; o++) if (p[o] === 0 && n[o][g] >= 3) p[o] = m.tic / POULS; if (p[2] === 0 && !(G[g].reste > 1)) p[2] = m.tic / POULS; }
}
/** Le livre en tout, et sa moyenne sur les dix pouls qui finissent au plus haut. */
export function lireLivre(pouls) {
  const total = l => Object.fromEntries(FLUX.map(c => [c, arrondi(l.reduce((s, q) => s + q[c], 0))])); let a = 0;
  pouls.forEach((q, k) => { if (q.stock > pouls[a].stock) a = k; });
  const l = pouls.slice(Math.max(0, a - 9), a + 1), t = total(l), moyen = Object.fromEntries(FLUX.map(c => [c, arrondi(t[c] / Math.max(1, l.length))]));
  return { stock: arrondi(pouls.at(-1)?.stock ?? 0), haut: arrondi(pouls[a]?.stock ?? 0), hautA: a + 1, livre: total(pouls), plateau: { ...moyen, stock: arrondi(l.reduce((s, q) => s + q.stock, 0) / Math.max(1, l.length)), citerne: arrondi(l.reduce((s, q) => s + q.citerne, 0) / Math.max(1, l.length)) } };
}

/**
 * La phrase « [Piller] maintenant : S P à l'examen, colonie à N » : le stock et les deux colonies dans `pouls` pouls, si les crans ne bougent plus ; avec `garde`, si une colonie pillée repasse à [Cueillir]
 * dès qu'elle descend à ce P. Ce qu'elle lit est à l'écran, ou peut y être :
 * le stock, la population de chaque colonie, ce que le corps y prendrait sans plafond (la demande du dernier pouls, faite sous le cran `tenus`). Le stock perd un dixième par pouls (0,901, la perte du P ; docs/v2/s1/lot-t3-4.md) ;
 * une colonie qui baisse donne moins : 0,45 de sa demande quand elle est vide. Sous un plafond, la demande est plus haute que ce que [Piller] prendra : le corps n'emporte pas tout, 0,65 en moyenne ;
 * une fois [Piller] pressé, la demande est ce qu'il prend, et la phrase se corrige seule au pouls d'après.
 */
export const RESTE_POULS = 0.901, PRISE_VIDE = 0.45, EMPORTE = 0.65, PAS_PHRASE = 6, COLONIE_K = 120, COLONIE_R = 0.15;
export function prevoirExamen({ stock, n, d, crans, pouls, tenus = [1, 1], garde = 0 }) {
  const reste = Math.exp(Math.log(RESTE_POULS) / PAS_PHRASE), N = [...n], C = [...crans]; let s = stock;
  for (let t = 0; t < pouls * PAS_PHRASE; t++) {
    let pris = 0;
    for (let k = 0; k < N.length; k++) { if (C[k] === 2 && N[k] <= garde) C[k] = 0; const veut = d[k] * (tenus[k] === 2 ? 1 : EMPORTE) * (PRISE_VIDE + (1 - PRISE_VIDE) * (n[k] > 0 ? N[k] / n[k] : 0)), q = Math.min(N[k], Math.min(CRANS_POULS[C[k]], veut) / PAS_PHRASE); N[k] += (COLONIE_R / PAS_PHRASE) * N[k] * (1 - N[k] / COLONIE_K) - q; pris += q; }
    s = s * reste + pris;
  }
  return { stock: s, n: N };
}
/** Ce que la phrase lit d'un monde : `[stock, n1, n2, d1, d2, cran1, cran2]`. */
function lirePhrase(m) {
  const o = m.organismes[1]; if (!o) return null; const d = c => o.retenueSuivi[c * SUIVI_LARGEUR + SU_DEMANDE_DER];
  return [stockCompte(m, o, P_), populationColonie(m, C1 + 1), populationColonie(m, C2 + 1), d(C1), d(C2), o.retenue[C1], o.retenue[C2]];
}
/**
 * Le joueur qui la suit la lit à la ronde 4 (les trente derniers pouls) : il presse [Piller] sur ses colonies la première fois qu'elle dit VISE P au moins, ou au DERNIER pouls utile si elle ne le dit
 * jamais ; puis [Cueillir] sur une colonie qui descend à PLANCHER.
 */
export const VISE = 102, DERNIER = 3, PLANCHER = 64;
/**
 * La règle essayée en mémoire par `paie` (proposition B du rapport) : à la fin des rondes 2, 3 et 4, `[tic, P]`, le lieu prend ce P au stock ; s'il n'y est pas, la partie est perdue là. Les colonies ne
 * sont plus jugées. Le joueur qui suit la phrase vise alors le paiement qui vient : il laisse repousser, pille, ne descend pas une colonie sous PLANCHER_PAIE, sauf au dernier.
 */
export const PAIEMENTS = Object.freeze([[3600, 40], [5400, 80], [7200, 120]]), PLANCHER_PAIE = 40, REPOS_PAIE = 24, TARD = 6.1;
/** Les paiements d'un jeu, datés sur l'examen de son lieu : à sa moitié, à ses trois quarts, à sa fin (6:00, 9:00 et 12:00 quand il est à 12:00). */
const paiementsDe = J => (J.paiements ?? PAIEMENTS).map(([t, q]) => [t * FIN / 7200, q]);
/** Ôte `q` P au stock de `org`, à parts égales de tout ce que l'Objectif compte ; au livre, c'est un achat. */
function payer(m, org, q) {
  const f = 1 - q / stockCompte(m, org, P_), cap = org.P.capacite[P_], capV = org.P.capaciteVeine[P_]; let pris = 0;
  for (const H of org.etat.coeurs) { pris += (1 - f) * H.tresor[P_]; H.tresor[P_] *= f; }
  for (let a = 0; a < org.n; a++) { const i = org.liste[a]; pris += (1 - f) * ((cap * m.m[i] + capV * m.vol[i]) * m.facteurC[i] * m.phi[P_][i] + m.provision[P_][i] + m.chantier[P_][i]); m.phi[P_][i] *= f; m.provision[P_][i] *= f; m.chantier[P_][i] *= f; }
  org.etat.cumul.depense[P_] += pris; m.brule[P_] += pris;
}

const notion = (...N) => d => { d.notions.push(...N); }, aide = (...N) => d => { d.aides.push(...N); }, ordre = (...N) => d => { d.ordres = ['prendre', 'explorer', 'tenir', 'route', 'relier'].filter(n => ['prendre', 'explorer', ...(d.ordres ?? []), ...N].includes(n)); };
const service = d => { d.service = 'relatif'; }, usure = d => { service(d); d.usure = 300; }, usureMorsure = d => { service(d); d.usureMorsure = 300; }, appelDroit = d => { service(d); d.appelDroit = 1; };
const priorite = d => { service(d); notion('priorite')(d); }, tenir = d => { aide('tenir')(d); ordre('tenir')(d); }, route = d => { notion('route')(d); ordre('route')(d); }, relier = d => { aide('relier')(d); ordre('relier')(d); };
const coeur = d => { notion('deplacerCoeur')(d); }, coeurFixe = d => { d.coeurFixe = 1; }, coeurCourt = d => { d.coeurCourt = 1; }, curiosite = d => { d.curiositeDepart = 0; }, tresor = d => { d.tresorMinJoueur = 5; };
/**
 * La place de la proposition A, en nombres (la variable PLACES en donne une autre) : un numéro de gisement (de 0 à 8) et ce qui change de lui ; `but`, le P qu'il demande ; `examen`, le tic où il se juge ; `miens` et `jetons`, les Appels
 * du joueur et ceux de Carmin ; `goutte`, ses cellules de départ ; `eveil`, sa Curiosité de départ à elle, quand celle du joueur est à 0 ; `relier` ouvre [Relier]. Trois règles que le jeu lit
 * au lieu depuis la décision 263 : `annonce`, ses coupes annoncées tombent si la Lame tranche les ciseaux (décision 215 d, sans le reste de la conduite d'Azur), celle de son raid aussi ; `garde`, elle garde toujours un Appel libre pour sa coupe ; `prix`, ce qu'une coupe lui coûte. Avec rustines-t34.mjs seulement : `parfaite`, toutes tombent seules ; `ecarts`, une règle d'Azur pour ses Appels (162 b). `conduite` : celle d'Azur en entier. `seul` : le lieu sans Carmin.
 */
export const PLACE = Object.freeze({ 0: { parCellule: 85 }, 1: { parCellule: 85 }, 2: { parCellule: 85 }, but: 90, examen: 5400, miens: 4, jetons: 3, eveil: 1, relier: 1, annonce: 1 });
function placer(d, p) {
  const [r] = d.rivales, faire = { goutte: v => { r.goutte = v; }, avance: v => { r.depart.x -= v; d.gisements[r.gisementSous].x -= v; }, eveil: v => { r.curiositeDepart = v; }, jetons: v => { r.jetons = v; }, miens: v => { d.jetonsJoueur = v; }, but: v => { d.objectif.quantite = v; }, examen: v => { d.objectif.a = v; d.fin = v + 10; },
    relier: () => relier(d), annonce: v => { d.coupeAnnoncee = v; }, parfaite: v => { d.parfaite = v; }, ecarts: v => { d.ecarts = v; }, delai: v => { d.delaiCoupe = v; }, rendue: v => { d.lameRendue = v; }, prix: v => { d.prixCoupe = v; }, garde: v => { d.appelDeCoupe = v; }, approche: v => { d.approche = v; }, conduite: v => { d.conduite = v; }, seul: () => { REGLES.sansCarmin(d); }, livre: v => { REGLES[v === 264 ? 'juge264' : 'livre'](d); } };
  for (const k in p) if (faire[k] !== undefined) faire[k](p[k]); else Object.assign(d.gisements[k], p[k]);
}
/** Les règles de commande que Carmin tient de Premier contact (décision 279 a). */
export const COMMANDE_279 = Object.freeze(['service', 'usure', 'usureMorsure', 'appelDroit', 'tresorMinJoueur']);
/**
 * Les règles : ce qu'elles changent aux données du lieu. `usure`, `usureMorsure`, `appelDroit` et « D'abord » ne valent que sous le service relatif : elles le portent.
 * `coeur` ouvre [Cœur] ; `coeurFixe` et `coeurCourt` le portent, parce que sans lui le cœur qui attend un ordre n'en recevrait jamais.
 */
export const REGLES = Object.freeze({
  base: () => {}, livre: d => { Object.assign(d, lieuCarminLivre()); }, juge264: d => { Object.assign(d, avant267(lieuCarminLivre())); }, service, usure, usureMorsure, appelDroit, priorite, tenir, coeur, coeurFixe: d => { coeur(d); coeurFixe(d); }, coeurCourt: d => { coeur(d); coeurFixe(d); coeurCourt(d); }, route, relier, curiosite, tresor,
  // (décision 279 a, lot T3-6) le lieu livré sous ses règles de commande d'avant, ou privé d'une seule des cinq ; `troisAppels` : avec les trois de l'acte II
  avant279: d => { REGLES.livre(d); for (const c of COMMANDE_279) delete d[c]; }, ...Object.fromEntries(COMMANDE_279.slice(1).map(c => [`sans-${c}`, d => { REGLES.livre(d); delete d[c]; }])), troisAppels: d => { REGLES.livre(d); d.jetonsJoueur = 3; },
  toutes: d => { usure(d); usureMorsure(d); appelDroit(d); priorite(d); tenir(d); coeur(d); coeurFixe(d); coeurCourt(d); route(d); relier(d); curiosite(d); tresor(d); },
  sansDroit: d => { REGLES.toutes(d); delete d.appelDroit; },   // (décision 239 : l'Appel droit fait perdre au dédale)
  calme: d => { REGLES.coeurCourt(d); curiosite(d); },   // rien ne part sans ordre, et le partage du sucre reste celui du lieu
  course: d => { REGLES.calmeTenir(d); placer(d, process.env.PLACES === undefined ? PLACE : JSON.parse(process.env.PLACES)); },   // la place de la proposition A
  calmeTenir: d => { REGLES.calme(d); tenir(d); },   // et [Tenir]
  sansCarmin: d => { d.rivales = []; for (const c of ['coupeAnnoncee', 'appelDeCoupe', 'prixCoupe']) delete d[c]; d.ambitions = d.ambitions.filter(a => ![3, 4].includes(a)); }, riche: d => { for (const g of d.gisements.slice(0, 3)) g.richesse10 = 22; },   // qui prive le joueur de sa seconde colonie : elle, ou le débit de ses trois flocons (15, et 22 ici) ?
  depart: d => { d.gisements[0].parCellule = d.gisements[1].parCellule; }, calmeDepart: d => { REGLES.calme(d); REGLES.depart(d); },   // aucune règle : son flocon de départ, 299 S, en a 715 comme les deux d'à côté
});
/** Les joueurs : le Scripté du lieu, l'Expert, la politique à l'écran, par gestes, et celui qui ne fait rien. */
export const JOUEURS = Object.freeze(['scripte', 'expert', 'ecran', 'attend']);
export function lieuDe(regle) { const d = structuredClone(lieuCarmin()); REGLES[regle](d); return d; }

/**
 * Ce que le Scripté (et la politique à l'écran) fait de plus : `moisson`, [Piller] sur ses deux colonies pendant les k derniers pouls ; `garde`, il revient à [Cueillir] sur une colonie qui n'a plus ce P
 * (`g5` : 68 ; `g5v70` : 70 ; `g5v70u` : une fois revenu, il n'y touche plus, comme le dit la phrase du lieu ; `g5v70uk` : il revient à [Récolter] ; `e8` : [Piller] pendant les 8 dernières secondes ;
 * `f60h75b65k` : pendant les 60 dernières secondes, [Piller] ses deux colonies dès qu'elles ont 75 P toutes les deux, puis [Récolter] celle qui tombe à 65, et ainsi de suite ; `c` : [Cueillir] au lieu de [Récolter]) ;
 * `cran`, son réglage avant ; `sansCiterne` ; `scelle` et `raid`, les deux règles de rustines-t34.mjs.
 */
const M = (moisson, plus = {}) => ({ moisson, ...plus });
export const JEUX = Object.freeze({
  complet: {}, sceller0: { scelle: true }, m7020: M(2), sc0m7020: M(2, { scelle: true }), m7020sc: M(2, { sansCiterne: true }), sansCiterne: { sansCiterne: true },
  piller: { cran: 2 }, cueillir: { cran: 0 }, raid: { raid: true }, raidSc0m7020: M(2, { scelle: true, raid: true }),
  ...Object.fromEntries([1, 3, 4, 5, 6, 8, 10, 15].map(k => [`p${k}`, M(k)])),
  ...Object.fromEntries([2, 3, 4, 5, 6, 8, 10, 15, 20, 30].map(k => [`g${k}`, M(k, { garde: 68 })])),
});
/**
 * Une variante par son nom : celles de JEUX, ou un plan, `x<ordre>b<bras>` et ses suites : `x12783b1-g5-c2-po` prend les gisements 1, 2, 7, 8 puis 3, un Appel à la fois, pille les cinq derniers pouls
 * sans passer sous la garde (`p5` : sans garde), voue une seconde Citerne (`sc` : aucune), et dépense son Trésor en Poussées. `phrase` : il suit la phrase de l'examen (prevoirExamen) ; `r24` : il laisse d'abord repousser
 * ses colonies, à [Cueillir], depuis le 24e pouls avant l'examen ; `paie` : trois paiements au lieu de l'examen ; `t8` : là où le lieu ouvre [Tenir], il le pose sur le gisement 8 dès qu'il le touche, ou seulement
 * depuis le 30e pouls avant l'examen (`d30`) ; `relais` : il garde deux flocons de sucre qui ont encore RELAIS S (relayer) ; `s80` : l'examen demande 80 P, et la phrase avec lui (`etat` compte encore 100 : lire `stock` et `n`) ; `q40.60.80` : les montants des trois paiements ;
 * `sud` : le flocon du sud après C1 et le nord, avant le centre et C2 (allerAuSud) ; `pare` : il garde un Appel libre et touche les ciseaux (parer) ; `coud` : il recoud son corps rompu (recoudre) ; `fuit` : il écarte son cœur
 * de Carmin (fuir) ; `l70` : il revient à [Cueillir] sur une colonie descendue à 70 P ; `juste` : et dès que la phrase dit que c'est assez ;
 * `va`, `tranche`, `relie`, `aveugle` : les gestes du joueur qui regarde l'écran (joueur-258.mjs, décision 258 d) ;
 * `o190pare` : ce geste ôté pendant les 190 dernières secondes (décision 267 f ; `tient` pour [Tenir], que `d30` pose à 180) ; `nul` : il ne touche jamais au cran d'une colonie ;
 * avec les paiements, il reste à [Récolter] tant que ça suffit, et ne pille qu'aux six derniers pouls.
 */
export function jeuDe(nom) {
  if (Object.hasOwn(JEUX, nom)) return JEUX[nom]; const [tete, ...reste] = nom.split('-'), t = /^x([1-8]+)b([1-4])$/.exec(tete), suites = t === null ? [tete, ...reste] : reste;
  const J = t === null ? {} : { plan: { ordre: [...t[1]].map(Number), bras: Number(t[2]) } };
  for (const f of suites) { const q = /^([gp])(\d+)(?:v(\d+))?(u?)(k?)$/.exec(f); if (q !== null) { J.moisson = Number(q[2]); if (q[1] === 'g') J.garde = Number(q[3] ?? 68); if (q[4] === 'u') J.unefois = true; if (q[5] === 'k') J.retour = 1; } else if (/^e\d+$/.test(f)) J.secondes = Number(f.slice(1)); else if (/^f\d+h\d+b\d+[kc]$/.test(f)) { const [, des, haut, bas, cran] = /^f(\d+)h(\d+)b(\d+)([kc])$/.exec(f); J.main = { des: Number(des), haut: Number(haut), bas: Number(bas), cran: cran === 'k' ? 1 : 0 }; } else if (/^o\d+[a-z]+$/.test(f)) { const [, des, quoi] = /^o(\d+)([a-z]+)$/.exec(f); J.ote = { des: Number(des), quoi }; } else if (f === 'nul') J.nul = true; else if (f === 'c2') J.secondeCiterne = true; else if (f === 'sc') J.sansCiterne = true; else if (f === 'po') J.pousse = true; else if (f === 'scelle' || f === 'raid' || f === 'phrase' || f === 'paie' || f === 'relais' || f === 'pare' || f === 'coud' || f === 'sud' || f === 'fuit' || f === 'juste' || f === 'aveugle' || GESTES.includes(f)) J[f] = true; else if (/^s\d+$/.test(f)) J.seuil = Number(f.slice(1)); else if (/^q\d+\.\d+\.\d+$/.test(f)) J.paiements = f.slice(1).split('.').map((x, k) => [PAIEMENTS[k][0], Number(x)]); else if (/^r\d+$/.test(f)) J.repos = Number(f.slice(1)); else if (/^t[1-8]+$/.test(f)) J.tient = [...f.slice(1)].map(Number); else if (/^d\d+$/.test(f)) J.des = Number(f.slice(1)); else if (/^l\d+$/.test(f)) J.plancher = Number(f.slice(1)); else return null; }
  return J;
}
// (la date de l'examen : celle de l'objectif du lieu de la partie, 12:00 dans le jeu)
let FIN = 7200;
const FAIM = 3, AVANT = 30, CARMIN_COLONIES = [C1, C2];
// (`fuit` : une cellule d'elle à PRESSE cases de son cœur ou moins, il l'écarte le long de son corps jusqu'à la première cellule qui en est à ABRI au moins ; un cœur pressé finit à merci, et la partie avec lui)
const PRESSE = 3, ABRI = 7;
function elleA(vue, i, r) { const W = vue.W, x = i % W, y = (i - x) / W; for (let v = Math.max(0, y - r); v <= Math.min(vue.H - 1, y + r); v++) for (let u = Math.max(0, x - r); u <= Math.min(W - 1, x + r); u++) if (vue.proprio[v * W + u] === 2) return true; return false; }
export function fuir(vue, sortie, m, depart) {
  const W = vue.W, P = vue.proprio; if (depart < 0 || P[depart] !== 1 || !elleA(vue, depart, PRESSE)) return false;
  const vu = new Set([depart]), file = [depart]; let mieux = -1;
  for (const i of file) { if (!elleA(vue, i, ABRI)) { mieux = i; break; } for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) { const j = i + v * W + u; if (P[j] === 1 && !vu.has(j)) { vu.add(j); file.push(j); } } }
  if (mieux < 0) return false; if (m.vers !== mieux) sortie.push({ type: 'deplacerCoeur', coeur: 0, x: mieux % W, y: (mieux / W) | 0 }); m.vers = mieux; return true;
}
// (là où le lieu ouvre [Cœur], le joueur s'en sert : affamé, il l'envoie le long de son corps au flocon de sucre tenu le plus proche, comme le Scripté de Premier contact ; politique-contact.js, 0 bis)
function envoyerCoeur(vue, sortie, m) {
  const C = vue.coeurs, W = vue.W, P = vue.proprio, depart = C[CO_Y] * W + C[CO_X], G = vue.gisements, buts = new Set();
  if (m.jeu.fuit === true && fuir(vue, sortie, m, depart)) return;
  if (C[CO_X] < 0 || !(C[CO_FAIM] >= FAIM) || P[depart] !== 1 || (C[CO_CIBLE_X] >= 0 && m.vers >= 0 && P[m.vers] === 1)) return;
  for (let r = 0; r < GI_LIGNES; r++) {
    const b = r * GI_LARGEUR; if (G[b + GI_NUMERO] === VIDE || CARMIN_COLONIES.includes(G[b + GI_NUMERO]) || !(G[b + GI_RESTE] > 0) || !tenu(vue, r)) continue;
    const x0 = G[b + GI_X], y0 = G[b + GI_Y], R = rayonDe(G[b + GI_TENU_RAYON]); let c = -1, dc = Infinity;
    for (let y = y0 - R; y <= y0 + R; y++) for (let x = x0 - R; x <= x0 + R; x++) { const d = (x - x0) ** 2 + (y - y0) ** 2; if (d <= R * R && d < dc && P[y * W + x] === 1) { c = y * W + x; dc = d; } }
    if (c >= 0 && !(m.jeu.fuit === true && elleA(vue, c, PRESSE))) buts.add(c);
  }
  if (buts.size === 0 || buts.has(depart)) return;
  const de = new Map([[depart, 0]]), file = [depart];
  for (let q = 0; q < file.length; q++) {
    const i = file[q]; if (buts.has(i)) { if (de.get(i) <= 2) return; m.vers = i; sortie.push({ type: 'deplacerCoeur', coeur: 0, x: i % W, y: (i - i % W) / W }); return; }
    for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) { const j = i + v * W + u; if (P[j] === 1 && !de.has(j)) { de.set(j, de.get(i) + 1); file.push(j); } }
  }
}
// (une de ses cellules au moins sur ce gisement)
function touche(vue, c) {
  const R = rayonDe(vue.gisements[c.ligne * GI_LARGEUR + GI_TENU_RAYON]);
  for (let y = c.y - R; y <= c.y + R; y++) for (let x = c.x - R; x <= c.x + R; x++) if ((x - c.x) ** 2 + (y - c.y) ** 2 <= R * R && vue.proprio[y * vue.W + x] === 1) return true;
  return false;
}
// (un plan : au plus `bras` gisements à la fois, dans l'ordre ; ce qu'il touche déjà pousse seul et ne compte pas ; une épingle qui ne sert plus se lève)
function suivrePlan(vue, sortie, m) {
  const { ordre, bras } = m.jeu.plan, E = vue.epingles, garde = new Set(), veut = []; let libres = jetonsLibres(vue);
  for (const n of ordre) {
    if (veut.length >= bras) break; const c = cibleGisement(vue, n); if (c === null) continue;
    if (c.ligne >= 0) {
      if (tenu(vue, c.ligne) || !(vue.gisements[c.ligne * GI_LARGEUR + GI_RESTE] > 0) || touche(vue, c)) continue;
    }
    veut.push(c);
  }
  for (const c of veut) {
    let p = -1; for (let q = 0; q < EP_LIGNES && p < 0; q++) { const b = q * EP_LARGEUR; if (E[b + EP_NUMERO] !== VIDE && !garde.has(q) && (E[b + EP_X] - c.x) ** 2 + (E[b + EP_Y] - c.y) ** 2 <= (c.type === 'gisement' ? 64 : 9)) p = q; }
    if (p >= 0) { garde.add(p); const b = p * EP_LARGEUR; if (c.type === 'gisement' && E[b + EP_TYPE] !== TYPES_EPINGLE.gisement) sortie.push({ type: 'remplacer', epingle: E[b + EP_NUMERO], x: c.x, y: c.y }); } else if (libres > 0) { sortie.push({ type: 'appeler', x: c.x, y: c.y, typeAppel: c.type }); libres--; }
  }
  // (une Poussée à la fois, sur sa première épingle, dès que le Trésor a de quoi)
  if (m.jeu.pousse && libres > 0 && garde.size > 0 && vue.coeurs[CO_TRESOR] >= 15) sortie.push({ type: 'pousser', epingle: E[[...garde][0] * EP_LARGEUR + EP_NUMERO] });
  // (avec `relais` ou `coud`, une épingle posée ailleurs qu'à un gisement du plan reste : elle nourrit, ou elle recoud)
  const autre = q => (m.jeu.relais || m.jeu.coud) && (E[q * EP_LARGEUR + EP_TYPE] === TYPES_EPINGLE.relier || !ordre.some(n => { const c = cibleGisement(vue, n); return c !== null && (E[q * EP_LARGEUR + EP_X] - c.x) ** 2 + (E[q * EP_LARGEUR + EP_Y] - c.y) ** 2 <= 64; }));
  for (let q = 0; q < EP_LIGNES; q++) if (E[q * EP_LARGEUR + EP_NUMERO] !== VIDE && !garde.has(q) && !autre(q)) sortie.push({ type: 'rappeler', epingle: E[q * EP_LARGEUR + EP_NUMERO] });
}
// (deux flocons de sucre qui ont encore RELAIS S, tenus ou épinglés ; sinon un Appel au plus proche de son corps, que ni lui ni Carmin n'occupent : son départ est vide à 2:24, celui d'à côté vers 9:00)
const RELAIS = 200, SUCRES = [0, 1, 2, 3];
function relayer(vue, distances, sortie, garde = 0, permis = SUCRES) {
  const G = vue.gisements, E = vue.epingles, W = vue.W; let nourris = 0, choix = null, dc = Infinity;
  // (un Appel sur un gisement que son corps touche est refusé, « déjà là », et ne prend pas de jeton : le Scripté du lieu en envoie un par pouls, défaut D7)
  const la = o => { for (let g = 0; g < GI_LIGNES; g++) { const b = g * GI_LARGEUR; if (G[b + GI_NUMERO] !== VIDE && G[b + GI_X] === o.x && G[b + GI_Y] === o.y) return touche(vue, { x: o.x, y: o.y, ligne: g }); } return false; };
  if (jetonsLibres(vue) - sortie.filter(o => o.type === 'pousser' || (o.type === 'appeler' && !la(o))).length <= garde) return;
  for (const n of permis) {
    const c = cibleGisement(vue, n); if (c === null) continue; const b = c.ligne * GI_LARGEUR, reste = c.ligne < 0 ? Infinity : G[b + GI_RESTE], pres = (x, y) => (x - c.x) ** 2 + (y - c.y) ** 2 <= 64;
    if (!(reste > RELAIS)) continue; let va = c.ligne >= 0 && touche(vue, c); for (let q = 0; q < EP_LIGNES && !va; q++) va = E[q * EP_LARGEUR + EP_NUMERO] !== VIDE && pres(E[q * EP_LARGEUR + EP_X], E[q * EP_LARGEUR + EP_Y]);
    let elle = false; for (let y = c.y - 2; y <= c.y + 2; y++) for (let x = c.x - 2; x <= c.x + 2; x++) if (vue.proprio[y * W + x] === 2) elle = true;
    if (elle && !(c.ligne >= 0 && touche(vue, c))) continue;   // (elle l'a : une épingle là ne le nourrira pas)
    if (va || sortie.some(o => (o.type === 'appeler' || o.type === 'remplacer') && pres(o.x, o.y))) { nourris++; continue; }
    const d = distances[c.y * W + c.x]; if (d < dc) { dc = d; choix = c; }
  }
  if (nourris < 2 && choix !== null) sortie.push({ type: 'appeler', x: choix.x, y: choix.y, typeAppel: choix.type });
}
// (la course au sud court-elle encore ? ni lui ni elle n'y est)
function course(vue) {
  const c = cibleGisement(vue, 2); if (c === null || (c.ligne >= 0 && touche(vue, c))) return false;
  for (let y = c.y - 2; y <= c.y + 2; y++) for (let x = c.x - 2; x <= c.x + 2; x++) if (vue.proprio[y * vue.W + x] === 2) return false;
  return true;
}
// (la course au sud : C1 et le nord d'abord ; le nord touché, un seul Appel, au sud ; ni centre ni C2 avant d'y être, ou qu'elle y soit)
function allerAuSud(vue, sortie) {
  const c = cibleGisement(vue, 2), n = cibleGisement(vue, 1); if (c === null || (c.ligne >= 0 && touche(vue, c))) return;
  for (let y = c.y - 2; y <= c.y + 2; y++) for (let x = c.x - 2; x <= c.x + 2; x++) if (vue.proprio[y * vue.W + x] === 2) return;
  const E = vue.epingles, pres = (x, y, o) => (x - o.x) ** 2 + (y - o.y) ** 2 <= 64, loin = [3, C2].map(k => cibleGisement(vue, k)).filter(o => o !== null), nord = n === null || (n.ligne >= 0 && touche(vue, n));
  for (let k = sortie.length - 1; k >= 0; k--) if ((sortie[k].type === 'appeler' || sortie[k].type === 'remplacer') && (loin.some(o => pres(sortie[k].x, sortie[k].y, o)) || pres(sortie[k].x, sortie[k].y, c))) sortie.splice(k, 1);
  let la = -1; for (let q = 0; q < EP_LIGNES; q++) { const b = q * EP_LARGEUR; if (E[b + EP_NUMERO] === VIDE) continue; if (loin.some(o => pres(E[b + EP_X], E[b + EP_Y], o))) sortie.push({ type: 'rappeler', epingle: E[b + EP_NUMERO] }); else if (pres(E[b + EP_X], E[b + EP_Y], c)) la = b; }
  if (!nord) return; const libres = jetonsLibres(vue) - sortie.filter(o => o.type === 'appeler').length;
  if (la < 0) { if (libres > 0) sortie.push({ type: 'appeler', x: c.x, y: c.y, typeAppel: c.type }); return; }
  if (c.type === 'gisement' && E[la + EP_TYPE] !== TYPES_EPINGLE.gisement) sortie.push({ type: 'remplacer', epingle: E[la + EP_NUMERO], x: c.x, y: c.y });
}
// (une cellule d'elle à CONTACT cases d'une cellule de lui : elle peut couper bientôt)
const CONTACT = 4;
function auContact(vue) { const { proprio, W, H } = vue; for (let i = 0; i < vue.N; i++) { if (proprio[i] !== 2) continue; const x = i % W, y = (i - x) / W; for (let v = Math.max(0, y - CONTACT); v <= Math.min(H - 1, y + CONTACT); v++) for (let u = Math.max(0, x - CONTACT); u <= Math.min(W - 1, x + CONTACT); u++) if (proprio[v * W + u] === 1) return true; } return false; }
// (tout son corps d'un seul morceau, aux miettes près)
function entier(vue) {
  const { proprio, W, N } = vue, vu = new Uint8Array(N), h = vue.coeurs[CO_Y] * W + vue.coeurs[CO_X]; if (!(h >= 0) || proprio[h] !== 1) return false; const f = [h]; vu[h] = 1; let n = 0;
  for (const j of f) for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) { const k = j + v * W + u; if (proprio[k] === 1 && vu[k] === 0) { vu[k] = 1; f.push(k); } }
  for (let i = 0; i < N; i++) if (proprio[i] === 1 && vu[i] === 0) n++; return n < MORCEAU;
}
// (il garde un Appel pour la Lame : sans Appel libre, il lève d'abord un Relier qui a joint, puis une épingle au sol, puis une à un gisement ; jamais [Tenir])
function garderUnAppel(vue, sortie) {
  if (jetonsLibres(vue) - sortie.filter(o => o.type === 'appeler').length > 0) return; for (let k = sortie.length - 1; k >= 0; k--) if (sortie[k].type === 'appeler' && sortie[k].ordre !== 'relier') { sortie.splice(k, 1); if (jetonsLibres(vue) - sortie.filter(o => o.type === 'appeler').length > 0) return; }
  const E = vue.epingles, rang = t => (t === TYPES_EPINGLE.relier ? (entier(vue) ? 0 : 9) : t === TYPES_EPINGLE.etendue ? 1 : t === TYPES_EPINGLE.gisement ? 2 : 9); let p = -1;
  for (let q = 0; q < EP_LIGNES; q++) { const b = q * EP_LARGEUR; if (E[b + EP_NUMERO] !== VIDE && rang(E[b + EP_TYPE]) < 9 && (p < 0 || rang(E[b + EP_TYPE]) < rang(E[p + EP_TYPE]))) p = b; }
  if (p >= 0 && !sortie.some(o => o.type === 'rappeler' && o.epingle === E[p + EP_NUMERO])) sortie.push({ type: 'rappeler', epingle: E[p + EP_NUMERO] });
}
// (la parade de l'écran : le trait que donne un toucher sur les ciseaux, dès la décision qui suit l'annonce ; depuis la première, il garde un Appel libre)
function parer(vue, sortie, m) {
  const c = coupeAnnoncee(vue); if (!m.menace) m.menace = c !== null || auContact(vue); if (m.menace && c === null) garderUnAppel(vue, sortie); if (c === null) return; if (m.jeu.choisit === true) { const s = separe(vue, YEUX.regard.traits); if (s !== null && s.flocons.length === 0) { YEUX.regard.laissees.push([vue.tic, s.cellules]); garderUnAppel(vue, sortie); return; } } const r = parade(vue, c.org, c.x, c.y); YEUX.pares.push([vue.tic, r.commande === null ? -1 : r.raison]);
  if (r.commande !== null && r.raison === 0) YEUX.directs.push(r.commande);   // (toucher les ciseaux fait partir ce trait tel quel ; le banc, lui, passerait par la feuille d'un pont d'elle, ou glisserait à côté)
}
// (son corps est en deux, et seul compte à l'objectif le côté de son cœur : [Relier], de sa cellule la plus proche de l'autre morceau à celle d'en face ; sans Appel libre, il lève une épingle, [Tenir] en dernier)
const MORCEAU = 10;
function recoudre(vue, sortie) {
  const { proprio, W, N } = vue, vu = new Uint8Array(N), E = vue.epingles, P = []; let coeur = -1;
  for (let i = 0; i < N; i++) { if (proprio[i] !== 1 || vu[i] === 1) continue; const f = [i]; vu[i] = 1; for (const j of f) for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) { const k = j + v * W + u; if (proprio[k] === 1 && vu[k] === 0) { vu[k] = 1; f.push(k); } } P.push(f); }
  const h = vue.coeurs[CO_Y] * W + vue.coeurs[CO_X]; P.forEach((f, k) => { if (f.includes(h)) coeur = k; });
  for (let q = 0; q < EP_LIGNES; q++) if (E[q * EP_LARGEUR + EP_NUMERO] !== VIDE && E[q * EP_LARGEUR + EP_TYPE] === TYPES_EPINGLE.relier) return;
  let a = -1, b = -1, d = Infinity;
  P.forEach((f, k) => { if (k === coeur || coeur < 0 || f.length < MORCEAU) return; for (const i of f) for (const j of P[coeur]) { const e = (i % W - j % W) ** 2 + (((i / W) | 0) - ((j / W) | 0)) ** 2; if (e < d) { d = e; a = j; b = i; } } });
  if (a < 0) return;
  const xy = i => [i % W, (i / W) | 0], r = apercuRelier(vue, xy(a), xy(b)); YEUX.couds.push([vue.tic, Math.round(Math.sqrt(d)), r.refus === null ? 0 : r.refus.cause]); if (r.refus !== null) return;
  if (jetonsLibres(vue) <= 0) { let p = -1; for (let q = 0; q < EP_LIGNES; q++) { const c = q * EP_LARGEUR; if (E[c + EP_NUMERO] !== VIDE && (p < 0 || E[c + EP_TYPE] !== TYPES_EPINGLE.tenir)) p = q; } if (p >= 0) sortie.push({ type: 'rappeler', epingle: E[p * EP_LARGEUR + EP_NUMERO] }); return; }
  for (let k = sortie.length - 1; k >= 0; k--) if (sortie[k].type === 'appeler') sortie.splice(k, 1);
  YEUX.directs.push({ type: 'appeler', ordre: 'relier', x: a % W, y: (a / W) | 0, x2: b % W, y2: (b / W) | 0 });
}
// ([Tenir] sur un gisement que son corps touche : une épingle, un jeton, tant qu'elle est là)
function tenirSesColonies(vue, sortie, m) {
  let libres = jetonsLibres(vue) - sortie.filter(c => c.type === 'appeler' || c.type === 'pousser').length;
  for (const n of m.jeu.tient) {
    const c = cibleGisement(vue, n); if (c === null || c.ligne < 0 || !(vue.gisements[c.ligne * GI_LARGEUR + GI_RESTE] > 0) || !touche(vue, c)) continue; let la = -1;
    for (let q = 0; q < EP_LIGNES; q++) { const b = q * EP_LARGEUR; if (vue.epingles[b + EP_NUMERO] !== VIDE && (vue.epingles[b + EP_X] - c.x) ** 2 + (vue.epingles[b + EP_Y] - c.y) ** 2 <= 9) la = q; }
    if (la >= 0) { const e = vue.epingles[la * EP_LARGEUR + EP_NUMERO]; for (let k = sortie.length - 1; k >= 0; k--) if (sortie[k].type === 'rappeler' && sortie[k].epingle === e) sortie.splice(k, 1); if (vue.epingles[la * EP_LARGEUR + EP_TYPE] !== TYPES_EPINGLE.tenir) sortie.push({ type: 'remplacer', epingle: e, x: c.x, y: c.y, ordre: 'tenir' }); }
    else if (libres > 0) { sortie.push({ type: 'appeler', x: c.x, y: c.y, typeAppel: 'gisement', ordre: 'tenir' }); libres--; }
  }
}
/** La politique du Scripté de Carmin, et ce que la variante `jeu` y change. */
function politique(vue, distances, sortie, m) {
  if (m.jeu.ote !== undefined && vue.tic >= FIN - 10 * m.jeu.ote.des) m.jeu = { ...m.jeu, ote: undefined, [m.jeu.ote.quoi]: undefined };   // (décision 267 f)
  const n = politiqueCarmin(vue, distances, sortie, m), J = m.jeu;
  if (!decide(vue.tic) || (n > 0 && sortie[0].type === 'pioche')) return n;
  if (J.plan !== undefined) { for (let k = sortie.length - 1; k >= 0; k--) if (sortie[k].type === 'appeler' || sortie[k].type === 'remplacer') sortie.splice(k, 1); suivrePlan(vue, sortie, m); }
  if (J.sud === true) allerAuSud(vue, sortie);
  if (J.relais === true) relayer(vue, distances, sortie, J.pare === true && m.menace ? 1 : 0, J.sud === true && course(vue) ? [0, 1, 2] : SUCRES);
  if (J.coud === true) recoudre(vue, sortie);
  if (YEUX.regard !== null) regarder(vue, sortie, J, YEUX.regard, YEUX.directs);
  if (J.tient !== undefined && m.tenir && vue.tic >= FIN - 60 * (J.des ?? 120) - 1) tenirSesColonies(vue, sortie, m);
  if (J.pare === true) parer(vue, sortie, m);
  if (J.moisson !== undefined && vue.tic >= FIN - 60 * J.moisson - 1) {
    for (let k = sortie.length - 1; k >= 0; k--) if (sortie[k].type === 'retenue') sortie.splice(k, 1);
    for (const c of CARMIN_COLONIES) {
      const g = ligneGisement(vue, c); if (g < 0 || !tenu(vue, g)) continue;
      const bas = J.garde !== undefined && vue.gisements[g * GI_LARGEUR + GI_RESTE] <= J.garde; if (bas && J.unefois === true) (m.lachees ??= new Set()).add(c);
      const voulu = m.antibiotique.has(c) ? 0 : bas || m.lachees?.has(c) ? J.retour ?? 0 : 2;
      if (vue.retenue[g * RE_LARGEUR + RE_CRAN] !== voulu) sortie.push({ type: 'retenue', gisement: c, cran: voulu });
    }
  }
  if ((J.secondes !== undefined && vue.tic >= FIN - 10 * J.secondes - 1) || YEUX.main.size > 0) for (let k = sortie.length - 1; k >= 0; k--) if (sortie[k].type === 'retenue') sortie.splice(k, 1);
  const but = J.paie !== true ? [FIN, J.seuil ?? VISE - 2] : paiementsDe(J).find(q => q[0] > vue.tic) ?? [0, 0], Y = m.yeux, L = J.phrase === true && Y.monde !== null && vue.tic >= but[0] - 60 * AVANT - 1 && vue.tic < but[0] ? lirePhrase(Y.monde) : null;
  if (L !== null) {
    if (Y.but !== but[0]) { Y.but = but[0]; Y.dit = null; m.pille.clear(); }
    const pouls = (but[0] - vue.tic) / 60, tiens = CARMIN_COLONIES.map(c => { const g = ligneGisement(vue, c); return g >= 0 && tenu(vue, g) && !m.antibiotique.has(c); }), vise = but[1] + 2;
    const plancher = J.paie !== true ? J.plancher ?? PLANCHER : but[0] === FIN ? 0 : PLANCHER_PAIE, repos = J.repos ?? (J.paie === true ? REPOS_PAIE : 0);
    const dire = cran => prevoirExamen({ stock: L[0], n: [L[1], L[2]], d: [L[3], L[4]], tenus: [L[5], L[6]], pouls, crans: [L[5], L[6]].map((x, k) => (tiens[k] ? cran : x)), garde: plancher }).stock, dit = dire(2), tranquille = J.paie === true && J.juste === true && Y.dit === null && (dire(1) >= vise || pouls < 0.5 || pouls > TARD);   // (au tic du paiement, le monde a déjà payé)
    if (Y.dit === null && !tranquille && (dit >= vise || pouls <= DERNIER)) { Y.dit = [arrondi(pouls), arrondi(dit)]; Y.dits.push(Y.dit); }
    const assez = (J.juste === true || (J.paie === true && but[0] !== FIN)) && Y.dit !== null && dire(0) >= vise;
    CARMIN_COLONIES.forEach((c, k) => {
      if (Y.dit !== null && (assez || L[1 + k] <= plancher)) m.pille.add(c);
      const voulu = !tiens[k] ? null : m.pille.has(c) ? 0 : Y.dit !== null ? 2 : J.paie === true && J.juste === true ? 1 : pouls <= repos ? 0 : null; if (voulu === null) return;
      for (let q = sortie.length - 1; q >= 0; q--) if (sortie[q].type === 'retenue' && sortie[q].gisement === c) sortie.splice(q, 1);
      if (vue.retenue[ligneGisement(vue, c) * RE_LARGEUR + RE_CRAN] !== voulu) sortie.push({ type: 'retenue', gisement: c, cran: voulu });
    });
  }
  if (J.nul === true) for (let k = sortie.length - 1; k >= 0; k--) if (sortie[k].type === 'retenue') sortie.splice(k, 1);
  if (m.coeur) envoyerCoeur(vue, sortie, m);
  return sortie.length;
}
// (le monde de la partie en cours, pour ce que la phrase lit et que la trame ne porte pas encore : la demande)
const YEUX = { monde: null, dit: null, dits: [], but: 0, pares: [], couds: [], directs: [], main: new Map(), regard: null };
const memoireDe = (jeu, lieu) => Object.assign(creerMemoireCarmin({ ...(jeu.cran === undefined ? {} : { cran: jeu.cran }), ...(jeu.sansCiterne ? { sansCiterne: true } : {}), ...(jeu.secondeCiterne ? { secondeCiterne: true } : {}) }), { jeu, coeur: lieu.notions.includes('deplacerCoeur') || lieu.aides.includes('deplacerCoeur'), tenir: lieu.aides.includes('tenir'), vers: -1, yeux: YEUX, pille: new Set() });
// (les deux bras de tools/automates/scriptes.mjs et de politiques-ecran.js, pour une politique qui n'est pas la leur)
function scripteDe(jeu, lieu) {
  const lecteur = creerLecteur(), sortie = [], m = memoireDe(jeu, lieu); let distances = new Int32Array(0);
  return { apres(P) {
    const e = etatPartie(P); if (!decide(e.tic) && !e.pioche) return; const t = prendreTrame(P); if (t === null) return;
    const vue = lecteur.lire(t.buffer); if (distances.length < vue.N) distances = new Int32Array(vue.N); distancesCorps(vue, distances);
    const n = politique(vue, distances, sortie, m); rendreTrame(P, t.buffer);
    for (let a = 0; a < n; a++) if (sortie[a].type === 'pioche') choisirCarte(P, { carte: sortie[a].carte }); else soumettreJoueur(P, sortie[a]);
  } };
}
function ecranDe(jeu, lieu) {
  const vo = creerVueObservee(), m = memoireDe(jeu, lieu); let distances = new Int32Array(0);
  return (o, sortie) => {
    sortie.length = 0; if (!decide(o.tic) && !(o.pioche && o.pioche.etat === 1)) return 0;
    const v = vo.lire(o); if (distances.length < v.N) distances = new Int32Array(v.N); distancesCorps(v, distances); const n = politique(v, distances, sortie, m);
    for (let k = 0; k < n; k++) if (sortie[k].type === 'retenue') vo.noterRetenue(sortie[k].gisement, sortie[k].cran);
    return n;
  };
}

// le joueur qui garde la main sur ses deux colonies (`f…`), une fois par seconde ; `R` : ce qu'il a réglé, colonie par colonie (vide tant qu'il n'a rien pressé : la politique garde les siens à [Récolter])
function tenirLaMain(P, { des, haut, bas, cran }, R) {
  const m = mondeDe(P); if (m.tic < FIN - 10 * des || m.tic >= FIN || !m.organismes[1]) return; const n = CARMIN_COLONIES.map(c => populationColonie(m, c + 1)), regler = (c, v) => { R.set(c, v); soumettreJoueur(P, { type: 'retenue', gisement: c, cran: v }); };
  if (CARMIN_COLONIES.every(c => R.get(c) !== 2) && n.every(q => q >= haut)) { for (const c of CARMIN_COLONIES) regler(c, 2); return; }
  CARMIN_COLONIES.forEach((c, k) => { if (R.get(c) === 2 && n[k] <= bas) regler(c, cran); });
}
/** Une partie de Carmin : sa ligne. */
export function jouer(joueur, regle, graine, { duree = null, pouls = false, jeu = 'complet', voirChaque = null } = {}) {
  const lieu = lieuDe(regle), J = jeuDe(jeu), t0 = Date.now(); FIN = lieu.objectif.a; let compte = null, livre = null, etat, cause, tic, partie = null, n = null; const raids = [], lames = { annoncees: 0, tombees: 0, tics: [] }, avant = [], rythme = [], prises = []; const paies = []; Object.assign(YEUX, { monde: null, dit: null, dits: [], but: 0, pares: [], couds: [], directs: [], main: new Map(), regard: GESTES.some(g => J[g] === true) ? creerRegard(J.aveugle === true) : null });
  if ((J.scelle || J.raid) && globalThis.T34 === undefined) throw new Error(`${jeu} : node --import ./tools/sondes/rustines-t34.mjs`);
  if (globalThis.T34 !== undefined) { globalThis.T34.scelle = J.scelle === true; globalThis.T34.raid = J.raid === true; globalThis.T34.parfaite = lieu.parfaite === 1; globalThis.T34.ecarts = lieu.ecarts === 1; globalThis.T34.delai = lieu.delaiCoupe ?? 0; globalThis.T34.rendue = lieu.lameRendue === 1; globalThis.T34.prochaine = 0; globalThis.T34.approche = lieu.approche === 1; globalThis.T34.approches = []; }
  const suivre = (P, ev) => {
    partie = P; compte ??= compter(P); livre ??= tenirLivre(P); compte.voir(ev); if (J.paie) { const M = mondeDe(P), d = paiementsDe(J).find(q => q[0] === M.tic), o = M.organismes[1]; if (d !== undefined) { const s = o ? stockCompte(M, o, P_) : 0; paies.push([d[0], arrondi(s), s >= d[1] ? 1 : 0]); if (s > 0) payer(M, o, Math.min(s, d[1])); } } livre.voir(); if (voirChaque !== null) voirChaque(P, mondeDe(P), ev); for (const e of ev) if (e.type === 'raidFini') raids.push([e.tic, e.sauve ? 1 : 0, e.pertes]); else if (e.type === 'telegraphe' && e.genre === 6 && e.cible === 1) lames.annoncees++; else if (e.type === 'annonceTombee' && e.genre === 6) lames.tombees++; else if (e.type === 'coupe' && e.org === 1 && e.attaquant === 2) lames.tics.push(e.tic);
    for (const c of YEUX.directs.splice(0)) soumettreJoueur(P, c);   // (le banc d'écran n'a pas de geste pour [Relier] : l'ordre part tel quel, au tic d'après)
    if (J.main !== undefined && mondeDe(P).tic % 10 === 0) tenirLaMain(P, J.main, YEUX.main);
    const m = mondeDe(P); if (J.secondes !== undefined && m.tic === FIN - 10 * J.secondes) for (const c of CARMIN_COLONIES) soumettreJoueur(P, { type: 'retenue', gisement: c, cran: 2 });   // (au tic près : le joueur à l'écran, lui, ne décide qu'une fois par pouls)
    YEUX.monde = m; noterPrises(m, prises); if (m.tic >= FIN - 60 * AVANT && m.tic < FIN && m.tic % 60 === 0) avant.push([(FIN - m.tic) / 60, ...(lirePhrase(m) ?? []).map(arrondi)]); if (m.tic % 600 === 0 && m.tic < FIN) { const l = lirePhrase(m); if (l !== null) rythme.push([m.tic / 60, arrondi(l[0]), arrondi(prevoirExamen({ stock: l[0], n: [l[1], l[2]], d: [l[3], l[4]], tenus: [l[5], l[6]], crans: [l[5], l[6]], pouls: (FIN - m.tic) / 60 }).stock)]); } if (m.tic === FIN) n = [populationColonie(m, C1 + 1), populationColonie(m, C2 + 1)].map(arrondi);
  };
  if (joueur === 'ecran') {
    const p = partieEcranActe2({ source: lieu, graine, decider: ecranDe(J, lieu), duree, suivre, suivreTrame: YEUX.regard === null ? null : YEUX.regard.trame });
    etat = p.gagne ? 'gagne' : p.issue.etat; cause = p.issue.cause; tic = p.ticGagne ?? p.issue.tic;
  } else {
    const A = joueur === 'expert' ? creerExpert(1, { horizon: 10 }) : joueur === 'attend' ? creerInerte() : scripteDe(J, lieu), P = creerPartie(lieu, { graine });
    evenements(P); if (A.avant) A.avant(P);
    for (let t = 0; t < (duree ?? lieu.fin + 10); t++) {
      if (avancerPartie(P, 1) === 0) break;
      const ev = evenements(P); suivre(P, ev); if (A.apres) A.apres(P, ev);
      prendrePiochePassable(P); if (etatPartie(P).etat !== 'enCours' || paies.some(q => q[2] === 0)) break;
    }
    etat = etatPartie(P).etat; cause = etatPartie(P).cause ?? null; tic = mondeDe(P).etat.lieu.issue.tic ?? null;
  }
  if (J.paie) { const k = paies.findIndex(q => q[2] === 0); if (k >= 0) { etat = 'perdu'; cause = `paiement ${k + 1}`; tic = paies[k][0]; } else if (paies.length === PAIEMENTS.length) { etat = 'gagne'; cause = 'paiements'; } }
  const r = { joueur, regle, jeu, graine, etat, cause, tic, ...lireLivre(livre.pouls), n, avant, rythme, prises, dit: YEUX.dit, ...(J.paie ? { paies, dits: YEUX.dits } : {}), raids, lames: [lames.annoncees, lames.tombees, lames.tics.length, lames.tics], pares: YEUX.pares, couds: YEUX.couds, ...(YEUX.regard === null ? {} : { regard: { appels: YEUX.regard.appels, lames: YEUX.regard.lames, relies: YEUX.regard.relies, laissees: YEUX.regard.laissees } }), ...compte.rendre(), empreinte: empreintePartie(partie), ms: Date.now() - t0 };
  // (les pouls où deux colonies ont donné ; le premier)
  const deux = livre.pouls.map((q, k) => q.c1 > 0.5 && q.c2 > 0.5 ? k + 1 : 0).filter(k => k > 0); r.deux = [deux.length, deux[0] ?? 0]; r.corps = livre.pouls.filter((q, k) => k % 10 === 9).map(q => [q.cellules, q.flocons]); if (deux.length > 0) { const q = livre.pouls[deux[0] - 1]; r.deux.push(q.cellules, q.flocons); } r.une = livre.pouls.findIndex(q => q.c1 + q.c2 > 0.5) + 1;
  if (pouls) r.pouls = livre.pouls.map(q => COLONNES.map(c => arrondi(q[c])));
  return r;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const A = process.argv.slice(2), opt = n => { const k = A.indexOf(n); return k < 0 ? null : A[k + 1]; }, g = /^(\d+)-(\d+)$/.exec(A[0] ?? ''), duree = opt('--duree');
  const regles = opt('--regles')?.split(',') ?? Object.keys(REGLES), joueurs = opt('--joueurs')?.split(',') ?? JOUEURS, jeux = opt('--jeux')?.split(',') ?? ['complet'];
  if (g === null || regles.some(r => !Object.hasOwn(REGLES, r)) || joueurs.some(j => !JOUEURS.includes(j)) || jeux.some(j => jeuDe(j) === null)) { console.error(`usage : node tools/sondes/carmin-t34.mjs <a-b> [--regles ${Object.keys(REGLES).join(',')}] [--joueurs ${JOUEURS.join(',')}] [--jeux ${Object.keys(JEUX).join(',')}] [--duree n] [--pouls]`); process.exit(2); }
  for (let k = Number(g[1]); k <= Number(g[2]); k++) for (const j of joueurs) for (const r of regles) for (const v of jeux) console.log(JSON.stringify(jouer(j, r, k, { duree: duree === null ? null : Number(duree), pouls: A.includes('--pouls'), jeu: v })));
}
