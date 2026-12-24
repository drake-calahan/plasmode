// PLASMODE v2 — la sonde de la Retenue dynamique d'Azur (décision 116 b du cahier du J3 ; lot R6 ; lot-r6.md cite ses
// chiffres), versée au dépôt par les décisions 78 (f) et 86 (j). Pour chaque graine, le lieu de tests/retenue-azur.test.mjs
// (maille d'Éveil, acte II, K = 2, colonies 5 en (30, 52) et 6 en (86, 52), Azur posée sur la colonie 6, notion retenue),
// T tics. Par partie : la satisfaction en P d'Azur (moyenne sur ses cellules, troc.js) à ses premières décisions du pouls
// (minimum, moyenne, maximum, part des pouls sous 0,5), les commandes retenue d'Azur (événements retenue refusés compris),
// les bascules du cran voulu, la part des tics où la colonie sous Azur (la colonie 6 du lieu, le gisement 7 du monde) est
// en Piller, les cellules d'Azur à la fin, le temps (ms,
// sous charge).
//
// Usage : node tools/sondes/retenue-azur-r6.mjs [--graines a-b] [--tics T] [--colonie c,t] [--json]
//   --colonie c,t : la colonie 6 (sous Azur) de capacité c et de taux t ‰ (défaut 120,150, celle de l'essai ; 2,5 : la
//   colonie pauvre de l'essai 21d426d, où la satisfaction en P d'Azur passe sous 0,5).
//   → une ligne par graine, puis une ligne de bilan. Code 2 sur un usage faux.
import { readFileSync } from 'node:fs';
import { avancer } from '../../src/logique/monde.js';
import { chargerLieu } from '../../src/logique/lieux/charger.js';
import { PHASE_RIVALES } from '../../src/logique/rivales/rivale.js';
import { satisfactionOrganisme } from '../../src/logique/troc.js';
import { estColonie } from '../../src/logique/retenue.js';
import { sansS1 } from '../moteurs/lieux-s1.js';

const args = process.argv.slice(2);
const opts = { a: 1, b: 10, tics: 3000, json: false, colonie: { capacite: 120, taux1000: 150 } };
let ok = true;
for (let k = 0; k < args.length; k++) {
  const a = args[k];
  if (a === '--json') opts.json = true;
  else if (a === '--graines' && /^\d+-\d+$/.test(args[k + 1] ?? '')) { [opts.a, opts.b] = args[++k].split('-').map(Number); }
  else if (a === '--tics' && /^\d+$/.test(args[k + 1] ?? '')) opts.tics = Number(args[++k]);
  else if (a === '--colonie' && /^\d+(\.\d+)?,\d+$/.test(args[k + 1] ?? '')) { const [c, t] = args[++k].split(',').map(Number); opts.colonie = { capacite: c, taux1000: t }; }
  else ok = false;
}
if (!ok || opts.a < 1 || opts.b < opts.a || opts.tics < 1) {
  console.error('usage : node tools/sondes/retenue-azur-r6.mjs [--graines a-b] [--tics T] [--colonie c,t] [--json]');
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
function jouer(graine) {
  const t0 = performance.now(), m = lieu(graine), r = m.organismes[2], per = r.P.periodePouls;
  const l = { graine, tics: opts.tics, colonie: { ...opts.colonie }, pouls: 0, sMin: Infinity, sMoy: 0, sMax: -Infinity, sousSeuil: 0, commandes: 0, refus: 0, bascules: 0, pillerSous: 0, cellules: 0, ms: 0 };
  // les lignes de Retenue des colonies (numéro du monde − 1) ; la dernière, la colonie 6 du lieu, est sous Azur
  const lignes = [];
  for (let g = 1; g < m.etat.gisements.length; g++) if (estColonie(m, g)) lignes.push(g - 1);
  const sous = lignes[lignes.length - 1];
  let voulu = -1, somme = 0;
  for (let t = 0; t < opts.tics; t++) {
    const tic = m.tic, avant = lignes.map(n => r.retenue[n]), n0 = m.evenements.length;
    avancer(m);
    for (let a = n0; a < m.evenements.length; a++) { const e = m.evenements[a]; if (e.type === 'refus' && e.commande === 'retenue' && e.org === 2) l.refus++; }
    for (let a = 0; a < lignes.length; a++) if (r.retenue[lignes[a]] !== avant[a]) l.commandes++;
    if (r.retenue[sous] === 2) l.pillerSous++;
    if (tic % per === PHASE_RIVALES && r.n > 0) {
      const s = satisfactionOrganisme(m, r, 1), v = s < 0.5 ? 2 : 1;
      l.pouls++; somme += s; if (s < l.sMin) l.sMin = s; if (s > l.sMax) l.sMax = s; if (v === 2) l.sousSeuil++;
      if (voulu >= 0 && v !== voulu) l.bascules++;
      voulu = v;
    }
  }
  l.sMoy = l.pouls > 0 ? arrondi(somme / l.pouls) : 0; l.sMin = arrondi(l.sMin); l.sMax = arrondi(l.sMax);
  l.pillerSous = arrondi(l.pillerSous / opts.tics); l.cellules = r.n;
  l.ms = Math.round(performance.now() - t0);
  return l;
}

const lignes = [];
for (let g = opts.a; g <= opts.b; g++) {
  const l = jouer(g);
  lignes.push(l);
  console.log(opts.json ? JSON.stringify(l) : `graine ${g} : satisfaction P ${l.sMin} / ${l.sMoy} / ${l.sMax} (min / moy / max sur ${l.pouls} pouls, ${l.sousSeuil} sous 0,5) ; ${l.commandes} réglages, ${l.refus} refus, ${l.bascules} bascules du cran voulu ; colonie sous Azur en Piller ${l.pillerSous} des tics ; ${l.cellules} cellules ; colonie ${l.colonie.capacite},${l.colonie.taux1000} ; ${l.ms} ms (sous charge)`);
}
const b = { bilan: true, graines: lignes.length, commandes: lignes.reduce((s, l) => s + l.commandes, 0), refus: lignes.reduce((s, l) => s + l.refus, 0),
  grainesAvecReglage: lignes.filter(l => l.commandes > 0).length, grainesDeuxCrans: lignes.filter(l => l.sousSeuil > 0 && l.sousSeuil < l.pouls).length,
  sMoy: arrondi(lignes.reduce((s, l) => s + l.sMoy, 0) / lignes.length), ms: lignes.reduce((s, l) => s + l.ms, 0) };
console.log(opts.json ? JSON.stringify(b) : `bilan : ${b.graines} graines, ${b.commandes} réglages (${b.grainesAvecReglage} graines en ont), ${b.refus} refus, ${b.grainesDeuxCrans} graines où les deux crans sont voulus, satisfaction P moyenne ${b.sMoy} ; ${b.ms} ms (sous charge)`);
