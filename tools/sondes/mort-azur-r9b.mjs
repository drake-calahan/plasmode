// PLASMODE v2 — la sonde de la mort d'Azur en colonie pauvre (décision 135 c du cahier du J3 ; lot R9b ; lot-r9b.md cite
// ses chiffres), versée au dépôt par les décisions 78 (f) et 86 (j). Le lieu de tools/sondes/retenue-azur-r6.mjs (celui
// de tests/retenue-azur.test.mjs), la colonie 6 sous Azur de capacité c et de taux t ‰ (défaut 2,5 : la colonie pauvre
// où Azur meurt aux graines 2 et 6, lot-r9.md § 5.5), T tics, tic par tic. Par graine : le tic où Azur n'a plus de
// cellule (−1 si elle vit), un relevé tous les `pas` tics (cellules, cœurs, trésor S et P de chacun, satisfaction S et P
// d'Azur, le cran de Retenue de sa colonie, le reste de la colonie, la matière S et P d'Azur, ses cellules au contact
// du joueur), et les événements qui la touchent, comptés par type et par fenêtre de `pas` tics, avec les derniers avant
// sa mort.
//
// Usage : node tools/sondes/mort-azur-r9b.mjs [--graines 2,6] [--tics T] [--pas p] [--colonie c,t] [--json]
//   → une ligne par graine, puis une ligne de bilan. Code 2 sur un usage faux.
import { readFileSync } from 'node:fs';
import { avancer } from '../../src/logique/monde.js';
import { chargerLieu } from '../../src/logique/lieux/charger.js';
import { satisfactionOrganisme } from '../../src/logique/troc.js';
import { estColonie } from '../../src/logique/retenue.js';
import { sansS1 } from '../moteurs/lieux-s1.js';

const args = process.argv.slice(2);
const opts = { graines: [2, 6], tics: 3000, pas: 100, json: false, colonie: { capacite: 2, taux1000: 5 } };
let ok = true;
for (let k = 0; k < args.length; k++) {
  const a = args[k];
  if (a === '--json') opts.json = true;
  else if (a === '--graines' && /^\d+(,\d+)*$/.test(args[k + 1] ?? '')) opts.graines = args[++k].split(',').map(Number);
  else if (a === '--tics' && /^\d+$/.test(args[k + 1] ?? '')) opts.tics = Number(args[++k]);
  else if (a === '--pas' && /^\d+$/.test(args[k + 1] ?? '')) opts.pas = Number(args[++k]);
  else if (a === '--colonie' && /^\d+(\.\d+)?,\d+$/.test(args[k + 1] ?? '')) { const [c, t] = args[++k].split(',').map(Number); opts.colonie = { capacite: c, taux1000: t }; }
  else ok = false;
}
if (!ok || opts.tics < 1 || opts.pas < 1 || opts.graines.some(g => g < 1)) {
  console.error('usage : node tools/sondes/mort-azur-r9b.mjs [--graines 2,6] [--tics T] [--pas p] [--colonie c,t] [--json]');
  process.exit(2);
}

// le lieu de tests/retenue-azur.test.mjs
function lieu(graine) {
  // (S1 : un lieu de l'acte II fabriqué, sans les données S1 d'Éveil)
  const d = sansS1(JSON.parse(readFileSync(new URL('../../src/logique/lieux/eveil.json', import.meta.url), 'utf8')));
  d.nom = 'essaiRetenue'; d.rang = 4; d.acte = 2; d.nutriments = 2; d.refLieu = 300; d.succession = false;
  d.gisements.push({ numero: 5, x: 30, y: 52, rayon: 2, richesse10: 15, odorat: 6, colonie: { capacite: 120, taux1000: 150 } });
  d.gisements.push({ numero: 6, x: 86, y: 52, rayon: 2, richesse10: 15, odorat: 6, colonie: { ...opts.colonie } });
  d.notions = ['appel', 'cran', 'poussee', 'coupe', 'morsure', 'traiter', 'curiosite', 'retenue'];
  d.aides = ['rendre', 'garde', 'exprimer'];
  d.lentilles = ['flux', 'solidite', 'besoins'];
  d.rivales = [{ souche: 2, numero: 2, depart: { x: 86, y: 52 }, goutte: 40, gisementSous: 6, jetons: 3, humeur: 0, genome: 'sauvage',
    notions: ['appel', 'cran', 'poussee', 'coupe', 'morsure', 'rendre', 'traiter', 'retenue'] }];
  d.fin = 7210;
  d.objectif = { type: 'stock', k: 1, quantite: 100, colonies: 60, a: 7200 };
  d.objectifVariante = { type: 'stock', k: 1, quantite: 90, colonies: 60, a: 5400 };
  d.observateur = { type: 'laborantin', plafond: 3, seuilNiveau: 6, lampe: { fu10: 40, duree: 720, octants: 2, absorption10: 0 }, sel: { rayon: 12, duree: 1800 }, antibiotique: { rayon: 20, duree: 1800, perte10: 30 } };
  d.vigilanceDepart = 0;
  d.ambitions = [1, 3, 4, 5, 6, 7];
  d.marquesOffertes = [1, 2, 3, 4, 5, 6, 8, 9, 10, 11, 12, 13, 17, 18, 21]; d.pioche = true;
  return chargerLieu(d, { graine });
}

const arrondi = x => Math.round(1000 * x) / 1000;
// un événement touche-t-il Azur (organisme 2) ?
const touche = e => e.org === 2 || e.cible === 2 || e.rivale === 2 || e.attaquant === 2 || e.victime === 2;
function matiereOrg(m, o, k) {
  const P = o.P; let s = 0;
  for (let a = 0; a < o.n; a++) { const i = o.liste[a]; s += P.composition[k] * m.m[i] + m.mtEcart[k][i] + (P.capacite[k] * m.m[i] + P.capaciteVeine[k] * m.vol[i]) * m.phi[k][i] + m.provision[k][i] + m.chantier[k][i]; }
  for (const H of o.etat.coeurs) s += H.tresor[k];
  return s;
}
function jouer(graine) {
  const t0 = performance.now(), m = lieu(graine), r = m.organismes[2], L = m.L;
  const lignes = [];
  for (let g = 1; g < m.etat.gisements.length; g++) if (estColonie(m, g)) lignes.push(g);
  const gSous = lignes[lignes.length - 1];
  const l = { graine, tics: opts.tics, colonie: { ...opts.colonie }, mort: -1, releves: [], evenements: {}, fenetres: [], derniers: [], ms: 0 };
  const recents = [];
  let fen = {};
  const relever = () => {
    let contact = 0;
    for (let a = 0; a < r.n; a++) { const i = r.liste[a]; if (m.proprio[i - 1] === 1 || m.proprio[i + 1] === 1 || m.proprio[i - L] === 1 || m.proprio[i + L] === 1) contact++; }
    l.releves.push({ tic: m.tic, n: r.n, coeurs: r.etat.coeurs.map(H => [H.cellule, arrondi(H.tresor[0]), arrondi(H.tresor[1]), H.provisoire | 0]),
      satS: r.n > 0 ? arrondi(satisfactionOrganisme(m, r, 0)) : null, satP: r.n > 0 ? arrondi(satisfactionOrganisme(m, r, 1)) : null,
      cran: r.retenue[gSous - 1], resteColonie: arrondi(m.etat.gisements[gSous].reste), matS: arrondi(matiereOrg(m, r, 0)), matP: arrondi(matiereOrg(m, r, 1)), contact });
  };
  relever();
  for (let t = 0; t < opts.tics; t++) {
    const tic = m.tic, n0 = m.evenements.length;
    avancer(m);
    for (let a = n0; a < m.evenements.length; a++) {
      const e = m.evenements[a];
      if (!touche(e)) continue;
      const nom = e.type + (e.type === 'refus' ? ':' + e.commande + ':' + e.raison : '');
      l.evenements[nom] = (l.evenements[nom] ?? 0) + 1; fen[nom] = (fen[nom] ?? 0) + 1;
      recents.push({ tic, ...e }); if (recents.length > 15) recents.shift();
    }
    m.evenements.length = 0;
    if (m.tic % opts.pas === 0) { relever(); l.fenetres.push({ jusqua: m.tic, ...fen }); fen = {}; }
    if (r.n === 0 && l.mort < 0) { l.mort = tic; relever(); l.derniers = recents.map(e => JSON.stringify(e).slice(0, 200)); break; }
  }
  l.ms = Math.round(performance.now() - t0);
  return l;
}

const sortie = [];
for (const g of opts.graines) {
  const l = jouer(g);
  sortie.push(l);
  if (opts.json) console.log(JSON.stringify(l));
  else {
    console.log(`graine ${g} : ${l.mort >= 0 ? `Azur sans cellule au tic ${l.mort}` : 'Azur vit'} ; colonie ${l.colonie.capacite},${l.colonie.taux1000} ; ${l.ms} ms (sous charge)`);
    for (const x of l.releves) console.log(`  tic ${x.tic} : ${x.n} cellules, cœurs ${JSON.stringify(x.coeurs)}, satisfaction S ${x.satS} P ${x.satP}, cran ${x.cran}, colonie ${x.resteColonie}, matière S ${x.matS} P ${x.matP}, contact ${x.contact}`);
    console.log(`  événements : ${JSON.stringify(l.evenements)}`);
    for (const d of l.derniers) console.log(`  dernier : ${d}`);
  }
}
const b = { bilan: true, graines: sortie.length, morts: sortie.filter(l => l.mort >= 0).map(l => [l.graine, l.mort]), ms: sortie.reduce((s, l) => s + l.ms, 0) };
console.log(opts.json ? JSON.stringify(b) : `bilan : ${b.graines} graines, morts ${JSON.stringify(b.morts)} ; ${b.ms} ms (sous charge)`);
