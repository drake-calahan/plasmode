// PLASMODE v2 — la sonde de Carmin du lot L3, tâche 2 du J3 (lot-l3-2.md § 5 et § 6), versée au dépôt par les décisions 78
// (f) et 86 (j) du cahier du J3 : une partie de Carmin jouée par le Scripté (src/interface/automates/politique-carmin.js,
// par tools/automates/scriptes.mjs, comme tools/verif-carmin.mjs), relevée toutes les `pas` tics (600 par défaut) :
// cellules du joueur et de Carmin, stock de P compté (stockCompte) et sa part en Citerne, cellules de Citerne (facteurC 4),
// N de C1 et de C2 (populationColonie), et, pour chaque organisme (1 le joueur, 2 Carmin) et chaque colonie, le cran de
// Retenue, la demande et la part permise du dernier pouls (org.retenueSuivi, SU_DEMANDE_DER et SU_PERMISE_DER) ; puis
// les événements siteMur (offre de la Citerne), organeActif, organeEtiole, raidAnnonce et intervention ; du joueur aussi,
// coeurAffame (la faim du cœur : coeur.js), delie (un corps délié du cœur, 10 cellules ou plus) et retracte (Rendre).
// Elle lit la logique (sonde, hors de la frontière des Scriptés) et ne change rien.
//
// Usage : node tools/sondes/carmin-l32.mjs [--graine=1] [--duree=7210] [--pas=600] [--options='{"cran":0}'] [--json]
import { creerPartie, avancerPartie, etatPartie, mondeDe, evenements } from '../../src/jeu/partie.js';
import { prendrePiochePassable } from '../automates/pioche-passable.mjs';
import { populationColonie, SU_DEMANDE_DER, SU_PERMISE_DER, SUIVI_LARGEUR } from '../../src/logique/retenue.js';
import { stockCompte } from '../../src/logique/lieux/objectifs-acte2.js';
import { lieuCarmin, scripteCarmin } from '../verif-carmin.mjs';

// les colonies (numéros du lieu ; le monde les numérote + 1)
const C1 = 7, C2 = 8;

const opts = { graine: 1, duree: 7210, pas: 600, options: {}, json: false };
for (const a of process.argv.slice(2)) {
  const m = /^--(graine|duree|pas)=(\d+)$/.exec(a);
  if (m) opts[m[1]] = Number(m[2]);
  else if (a.startsWith('--options=')) { try { opts.options = JSON.parse(a.slice(10)); } catch { opts.options = null; } }
  else if (a === '--json') opts.json = true;
  else opts.options = null;
}
if (opts.options === null || opts.graine < 1 || opts.duree < 1 || opts.pas < 1) {
  console.error('usage : node tools/sondes/carmin-l32.mjs [--graine=1] [--duree=7210] [--pas=600] [--options=\'{...}\'] [--json]');
  process.exit(2);
}
let A;
try { A = scripteCarmin(opts.options); } catch (e) { console.error(e.message); process.exit(2); }
const P = creerPartie(lieuCarmin(), { graine: opts.graine }), monde = mondeDe(P), joueur = monde.organismes[1], carmin = monde.organismes[2];
const OFFRE = c => [c & 7, (c >> 3) & 7, (c >> 6) & 7].includes(1);
const releves = [], evs = [];
const colonie = (org, n) => { const b = n * SUIVI_LARGEUR; return { cran: org.retenue[n], demande: +org.retenueSuivi[b + SU_DEMANDE_DER].toFixed(2), permise: +org.retenueSuivi[b + SU_PERMISE_DER].toFixed(2) }; };
evenements(P);
for (let t = 0; t < opts.duree; t++) {
  if (avancerPartie(P, 1) === 0) break;
  const ev = evenements(P);
  for (const e of ev) {
    if (e.type === 'siteMur' && e.org === 1) evs.push({ tic: e.tic, type: e.type, site: e.site, citerne: OFFRE(e.cartes) });
    else if ((e.type === 'organeActif' || e.type === 'organeEtiole') && e.org === 1) evs.push({ tic: e.tic, type: e.type, site: e.site, vocation: e.vocation });
    else if (e.type === 'raidAnnonce' || e.type === 'intervention') evs.push({ tic: e.tic, type: e.type, genre: e.genre ?? null, gisement: e.gisement ?? null });
    else if (e.type === 'coeurAffame' && e.org === 1) evs.push({ tic: e.tic, type: e.type, coeur: e.coeur, cible: e.cible });
    else if (e.type === 'delie' && e.org === 1 && e.cellules >= 10) evs.push({ tic: e.tic, type: e.type, corps: e.corps, cellules: e.cellules });
    else if (e.type === 'retracte' && e.org === 1) evs.push({ tic: e.tic, type: e.type, identite: e.identite ?? null });
  }
  A.apres(P, ev);
  prendrePiochePassable(P);
  if (monde.tic % opts.pas === 0) {
    const s = stockCompte(monde, joueur, 1), enC = stockCompte(monde, joueur, 1, true);
    let nC = 0; for (let a = 0; a < joueur.n; a++) if (monde.facteurC[joueur.liste[a]] === 4) nC++;
    releves.push({
      tic: monde.tic, cellules: joueur.n, cellulesCarmin: carmin ? carmin.n : null, stockP: +s.toFixed(2), partCiterne: s > 0 ? +(enC / s).toFixed(3) : 0, cellulesCiterne: nC,
      c1: +populationColonie(monde, C1 + 1).toFixed(1), c2: +populationColonie(monde, C2 + 1).toFixed(1),
      joueurC1: colonie(joueur, C1), joueurC2: colonie(joueur, C2), carminC1: carmin ? colonie(carmin, C1) : null, carminC2: carmin ? colonie(carmin, C2) : null,
    });
  }
  if (etatPartie(P).etat !== 'enCours') break;
}
const e = etatPartie(P), fin = { graine: opts.graine, options: opts.options, issue: e.etat, cause: e.cause ?? null, tic: monde.tic };
if (opts.json) { for (const r of releves) console.log(JSON.stringify(r)); for (const x of evs) console.log(JSON.stringify(x)); console.log(JSON.stringify({ fin })); }
else {
  for (const r of releves) console.log(`t${r.tic} n ${r.cellules} carmin ${r.cellulesCarmin} P ${r.stockP} (Citerne ${(100 * r.partCiterne).toFixed(0)} %, ${r.cellulesCiterne} cellules) C1 ${r.c1} C2 ${r.c2} | joueur C1 ${JSON.stringify(r.joueurC1)} C2 ${JSON.stringify(r.joueurC2)} | Carmin C1 ${JSON.stringify(r.carminC1)} C2 ${JSON.stringify(r.carminC2)}`);
  for (const x of evs) console.log(JSON.stringify(x));
  console.log(JSON.stringify({ fin }));
}
