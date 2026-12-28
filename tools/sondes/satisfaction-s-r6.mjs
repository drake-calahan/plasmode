// PLASMODE v2 — la sonde de la satisfaction en S d'un organisme (lot R6 du J3, corrections après contre-épreuve,
// contre-r6.md m1 ; décision 102 d : la satisfaction_k d'un organisme, proposée au directeur avec mesures ; lot-r6.md § 8
// cite ses chiffres), versée au dépôt par les décisions 78 (f) et 86 (j). Le lieu de tests/retenue-azur.test.mjs (celui de
// tools/sondes/retenue-azur-r6.mjs : maille d'Éveil, acte II, K = 2, colonies 5 en (30, 52) et 6 en (86, 52), Azur posée
// sur la colonie 6), T tics. Aux premières décisions du pouls d'Azur (lues après le tic, comme retenue-azur-r6), pour le
// joueur (1) et Azur (2), deux lectures de la satisfaction en S (k = 0) :
//   (a) le Choix du lot R6 (troc.js, satisfactionOrganisme) : la moyenne de sK[0] sur les cellules de l'organisme ;
//   (b) l'autre lecture de lot-r6.md § 6.1 : la moyenne sur ses cellules de min(sK[0], sK[1]), la satisfaction
//       d'entretien (révision 3, l. 1573) ;
// et v_S de chacune (0 si le trésor de S du cœur principal ≥ 0,8 × plafond ; 2 si la lecture < 0,5 ; 1 sinon).
//
// Usage : node tools/sondes/satisfaction-s-r6.mjs [--graines a-b] [--tics T] [--colonie c,t] [--json]
//   → une ligne par graine et par organisme (moyennes (a) et (b), part des pouls sous 0,5, comptes de v_S = 0, 1, 2
//   sous (a) et (b), pouls où ils diffèrent), puis un bilan par organisme. Code 2 sur un usage faux.
import { readFileSync } from 'node:fs';
import { avancer } from '../../src/logique/monde.js';
import { chargerLieu } from '../../src/logique/lieux/charger.js';
import { plafondCoeur } from '../../src/logique/coeur.js';
import { PHASE_RIVALES } from '../../src/logique/rivales/rivale.js';
import { valeurNutriment, coeurPrincipal, satisfactionOrganisme } from '../../src/logique/troc.js';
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
  console.error('usage : node tools/sondes/satisfaction-s-r6.mjs [--graines a-b] [--tics T] [--colonie c,t] [--json]');
  process.exit(2);
}

// le lieu de tests/retenue-azur.test.mjs (le même que tools/sondes/retenue-azur-r6.mjs)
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
const vide = () => ({ pouls: 0, a: 0, b: 0, aSous: 0, bSous: 0, vA: [0, 0, 0], vB: [0, 0, 0], differents: 0 });
// une lecture des deux satisfactions en S de org et de v_S sous chacune, ajoutée à l'accumulateur c
function lire(m, org, c) {
  const h = coeurPrincipal(org);
  if (org.n === 0 || h < 0) return;
  const s0 = m.travail.sK[0], s1 = m.travail.sK[1];
  let b = 0;
  for (let i = 0; i < org.n; i++) { const x = org.liste[i]; b += Math.min(s0[x], s1[x]); }
  b /= org.n;
  const a = satisfactionOrganisme(m, org, 0);
  const exces = org.etat.coeurs[h].tresor[0] >= 0.8 * plafondCoeur(m, org, 0, h);
  const vA = valeurNutriment(m, org, 0, h), vB = exces ? 0 : (b < 0.5 ? 2 : 1);
  c.pouls++; c.a += a; c.b += b; if (a < 0.5) c.aSous++; if (b < 0.5) c.bSous++;
  c.vA[vA]++; c.vB[vB]++; if (vA !== vB) c.differents++;
}
const ligne = (c, base) => ({ ...base, pouls: c.pouls, aMoy: c.pouls ? arrondi(c.a / c.pouls) : 0, aSous: c.pouls ? arrondi(c.aSous / c.pouls) : 0,
  bMoy: c.pouls ? arrondi(c.b / c.pouls) : 0, bSous: c.pouls ? arrondi(c.bSous / c.pouls) : 0, vA: c.vA, vB: c.vB, differents: c.differents });
const texte = l => `${l.bilan ? `bilan, ${l.graines} graines` : `graine ${l.graine}`}, organisme ${l.org} : ${l.pouls} pouls ; (a) moyenne ${l.aMoy}, sous 0,5 ${l.aSous} des pouls ; (b) moyenne ${l.bMoy}, sous 0,5 ${l.bSous} ; v_S = 0/1/2 (a) ${l.vA.join('/')}, (b) ${l.vB.join('/')} ; v_S différents ${l.differents}`;

const totaux = { 1: vide(), 2: vide() };
const t0 = performance.now();
for (let g = opts.a; g <= opts.b; g++) {
  const m = lieu(g), per = m.organismes[2].P.periodePouls, acc = { 1: vide(), 2: vide() };
  for (let t = 0; t < opts.tics; t++) {
    const tic = m.tic;
    avancer(m);
    if (tic % per === PHASE_RIVALES) for (const o of [1, 2]) { const org = m.organismes[o]; if (org) { lire(m, org, acc[o]); lire(m, org, totaux[o]); } }
  }
  for (const o of [1, 2]) { const l = ligne(acc[o], { graine: g, org: o, tics: opts.tics, colonie: { ...opts.colonie } }); console.log(opts.json ? JSON.stringify(l) : texte(l)); }
}
for (const o of [1, 2]) {
  const l = ligne(totaux[o], { bilan: true, org: o, graines: opts.b - opts.a + 1, tics: opts.tics, colonie: { ...opts.colonie }, ms: Math.round(performance.now() - t0) });
  console.log(opts.json ? JSON.stringify(l) : `${texte(l)} ; ${l.ms} ms (sous charge)`);
}
