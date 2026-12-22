// PLASMODE v2 — pourquoi le gisement atteint ne crédite pas le trésor d'Azur en colonie pauvre (décision 139 (e) du cahier
// du J3, suite de 135 (c) ; lot R9c ; lot-r9c.md cite ses chiffres), versée au dépôt par les décisions 78 (f) et 86 (j).
// Le lieu de tools/sondes/mort-azur-r9b.mjs (celui de tests/retenue-azur.test.mjs : la colonie 6 sous Azur, de capacité c
// et de taux t ‰ ; défaut 2,5, la colonie pauvre où Azur meurt aux graines 2 et 6), T tics, tic par tic. Rien n'est
// changé : la sonde lit.
//
// Le trésor d'un cœur n'est crédité que par son puits (transport.js ; coeur.js, crediterTresor) : prelevement × (1 +
// modulation × onde) × (φ − phiCoeur) par seconde, chaque nutriment pour lui-même, seulement quand φ de sa cellule
// dépasse phiCoeur (0,6) et que le cœur n'est pas repu. La sonde relève donc, par fenêtre de `pas` tics et par nutriment
// (S = 0, P = 1) : φ de la cellule du cœur d'Azur (moyenne et plus haut), phiCoeur, le nombre de tics où le puits est
// ouvert (φ > phiCoeur, pas repu), le crédit du puits (cumul.coeur), le trésor ; la colonie (reste N, sa repousse
// logistique r/60·N·(1 − N/K) sommée sur la fenêtre, le tic du lysat) ; la Retenue d'Azur sur la colonie (cran, demande et
// absorption permise du dernier pouls, retenueSuivi) ; les cellules d'Azur sur un gisement non vide, par nutriment ; et
// chaque gisementAtteint d'Azur, avec le numéro et le nutriment du gisement.
//
// Usage : node tools/sondes/tresor-azur-r9c.mjs [--graines 2,6] [--tics T] [--pas p] [--colonie c,t] [--json]
//   → une ligne par graine, puis une ligne de bilan. Code 2 sur un usage faux.
import { readFileSync } from 'node:fs';
import { avancer } from '../../src/logique/monde.js';
import { chargerLieu } from '../../src/logique/lieux/charger.js';
import { estColonie, SU_DEMANDE_DER, SU_PERMISE_DER, SUIVI_LARGEUR } from '../../src/logique/retenue.js';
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
  console.error('usage : node tools/sondes/tresor-azur-r9c.mjs [--graines 2,6] [--tics T] [--pas p] [--colonie c,t] [--json]');
  process.exit(2);
}

// le lieu de tests/retenue-azur.test.mjs (recopié de tools/sondes/mort-azur-r9b.mjs, à l'identique)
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

const arrondi = (x, n = 4) => x === null ? null : Math.round(10 ** n * x) / 10 ** n;
function jouer(graine) {
  const t0 = performance.now(), m = lieu(graine), r = m.organismes[2], G = m.etat.gisements, K = m.K;
  const colonies = []; for (let g = 1; g < G.length; g++) if (estColonie(m, g)) colonies.push(g);
  const gSous = colonies[colonies.length - 1], Kc = m.etatJ2.colonieK[gSous], rc = m.etatJ2.colonieTaux[gSous];
  const phiC = [r.P.phiCoeur[0], r.P.phiCoeur[1]];
  const l = { graine, tics: opts.tics, colonie: { ...opts.colonie, gisement: gSous, nutriment: G[gSous].k, initial: arrondi(G[gSous].initial) }, phiCoeur: phiC,
    mort: -1, lysat: -1, atteints: [], fenetres: [], creditTotal: [0, 0], puitsTotal: [0, 0], repousseTotale: 0, ms: 0 };
  const neuve = () => ({ n: 0, phi: [0, 0], phiMax: [-Infinity, -Infinity], puits: [0, 0], credit: [0, 0], repousse: 0 });
  let f = neuve();
  const cumul0 = [r.etat.cumul.coeur[0], r.etat.cumul.coeur[1]];
  let cumulAvant = cumul0.slice();
  for (let t = 0; t < opts.tics; t++) {
    const tic = m.tic, n0 = m.evenements.length;
    // la repousse de la colonie à ce tic (retenue.js : (r/60)·N·(1 − N/K), sur le N d'avant le tic ; 0 une fois stérile)
    const N = G[gSous].reste; if (!m.etatJ2.sterile[gSous]) f.repousse += (rc / 60) * N * (1 - N / Kc);
    // le puits, ouvert selon la concentration du début du tic (transport.js)
    const H = r.etat.coeurs[0];
    if (H !== undefined && H.cellule >= 0 && m.proprio[H.cellule] === r.id) {
      for (let k = 0; k < K; k++) { const p = m.phi[k][H.cellule]; f.phi[k] += p; if (p > f.phiMax[k]) f.phiMax[k] = p; if (p > phiC[k] && H.repu[k] === 0) f.puits[k]++; }
      f.n++;
    }
    avancer(m);
    for (let a = n0; a < m.evenements.length; a++) {
      const e = m.evenements[a];
      if (e.type === 'gisementAtteint' && e.org === r.id) l.atteints.push({ tic, gisement: e.numero, nutriment: e.k, colonie: estColonie(m, e.numero) });
      if (e.type === 'lysat' && l.lysat < 0 && (e.gisement === gSous || e.gisement === undefined)) l.lysat = tic;
    }
    m.evenements.length = 0;
    const fin = r.n === 0;
    if (m.tic % opts.pas === 0 || fin) {
      for (let k = 0; k < K; k++) { f.credit[k] = r.etat.cumul.coeur[k] - cumulAvant[k]; cumulAvant[k] = r.etat.cumul.coeur[k]; }
      let surS = 0, surP = 0;
      for (let a = 0; a < r.n; a++) { const g = m.gisement[r.liste[a]]; if (g > 0 && G[g].reste > 0) { if (G[g].k === 0) surS++; else surP++; } }
      const s = r.retenueSuivi, b = (gSous - 1) * SUIVI_LARGEUR, H2 = r.etat.coeurs[0];
      l.fenetres.push({ jusqua: m.tic, cellules: r.n, coeur: H2 ? H2.cellule : -1, gisementSousCoeur: H2 && H2.cellule >= 0 ? m.gisement[H2.cellule] : 0,
        phiMoy: f.phi.map(x => f.n ? arrondi(x / f.n) : null), phiMax: f.phiMax.map(x => Number.isFinite(x) ? arrondi(x) : null), puits: f.puits, credit: f.credit.map(x => arrondi(x, 6)),
        tresor: H2 ? [arrondi(H2.tresor[0]), arrondi(H2.tresor[1])] : null, colonie: arrondi(G[gSous].reste, 6), repousse: arrondi(f.repousse, 8),
        cran: r.retenue[gSous - 1], demandeDer: arrondi(s[b + SU_DEMANDE_DER], 6), permiseDer: arrondi(s[b + SU_PERMISE_DER], 6), surS, surP });
      for (let k = 0; k < K; k++) { l.creditTotal[k] += f.credit[k]; l.puitsTotal[k] += f.puits[k]; }
      l.repousseTotale += f.repousse;
      f = neuve();
    }
    if (fin) { l.mort = tic; break; }
  }
  l.creditTotal = l.creditTotal.map(x => arrondi(x, 6)); l.repousseTotale = arrondi(l.repousseTotale, 8);
  l.ms = Math.round(performance.now() - t0);
  return l;
}

const sortie = [];
for (const g of opts.graines) {
  const l = jouer(g);
  sortie.push(l);
  if (opts.json) console.log(JSON.stringify(l));
  else {
    console.log(`graine ${g} : ${l.mort >= 0 ? `Azur sans cellule au tic ${l.mort}` : 'Azur vit'} ; colonie ${l.colonie.capacite},${l.colonie.taux1000} (gisement ${l.colonie.gisement}, nutriment ${l.colonie.nutriment}, ${l.colonie.initial} au départ), lysat ${l.lysat < 0 ? '—' : `au tic ${l.lysat}`} ; phiCoeur ${l.phiCoeur.join(' / ')} ; puits ouvert ${l.puitsTotal.join(' / ')} tics (S / P), crédit ${l.creditTotal.join(' / ')}, repousse ${l.repousseTotale} ; ${l.ms} ms (sous charge)`);
    for (const a of l.atteints) console.log(`  gisementAtteint au tic ${a.tic} : gisement ${a.gisement} (nutriment ${a.nutriment}${a.colonie ? ', colonie' : ''})`);
    for (const x of l.fenetres) console.log(`  jusqu'au tic ${x.jusqua} : ${x.cellules} cellules, cœur ${x.coeur} (gisement ${x.gisementSousCoeur}), φ moy S ${x.phiMoy[0]} P ${x.phiMoy[1]}, max S ${x.phiMax[0]} P ${x.phiMax[1]}, puits ${x.puits.join('/')}, crédit ${x.credit.join(' / ')}, trésor ${JSON.stringify(x.tresor)}, colonie ${x.colonie} (+${x.repousse}), cran ${x.cran}, demande ${x.demandeDer} permise ${x.permiseDer}, sur S ${x.surS} sur P ${x.surP}`);
  }
}
const b = { bilan: true, graines: sortie.length, morts: sortie.filter(l => l.mort >= 0).map(l => [l.graine, l.mort]), credit: sortie.map(l => [l.graine, ...l.creditTotal]), ms: sortie.reduce((s, l) => s + l.ms, 0) };
console.log(opts.json ? JSON.stringify(b) : `bilan : ${b.graines} graines, morts ${JSON.stringify(b.morts)}, crédit du puits (graine, S, P) ${JSON.stringify(b.credit)} ; ${b.ms} ms (sous charge)`);
