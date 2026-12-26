// PLASMODE v2 — coût de chargement d'un départ pré-simulé (cahier du jalon 3, partie 1, J3-11 ; lot C3, lot-c3.md).
// Mesuré dans un Worker (node:worker_threads), comme le jeu le chargera : un lieu de l'acte II (maille d'Éveil, deux
// nutriments, une colonie de P, le laborantin commun) dont `departSimule` joue --tics tics (deux Appels au tic 0), chargé
// par chargerLieu ; contre lui, les mêmes tics joués en direct dans le même Worker (creerPartie du lieu sans départ, même
// journal, avancerPartie), entrelacés : chargement, direct, chargement, direct, … ; médiane de --mesures mesures.
// Le verdict (§ 2.1 du cahier, « Temps ») : voie 2 (conteneur à une charge ≤ 1,5 sur la minute) : médiane du chargement
// ≤ 0,5 s ; sinon voie 4, la valeur publiée sans verdict. Le garde-fou de la voie 3 se juge à toute charge : médiane du
// chargement ≤ 1,1 × médiane du direct. Toute valeur est « sous charge » ; ne pas lancer pendant npm test.
//
// Usage : node tools/cout-depart.mjs [<dépôt>] [--tics=1200] [--mesures=5] [--graine=1] [--json]
//   <dépôt> : la racine du dépôt dont on lit src/ (par défaut, celui de l'outil). --json : une ligne JSON
//   { tics, mesures, graine, worker, chargement[], direct[], medianeChargement, medianeDirect, ratio, charge, voie,
//     verdict, gardeFou, empreintesEgales } (temps en secondes).
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { loadavg } from 'node:os';
import { sansS1 } from './moteurs/lieux-s1.js';

const SEUIL_S = 0.5, GARDE = 1.1, CHARGE_VOIE2 = 1.5;

if (isMainThread) {
  const args = process.argv.slice(2);
  const pos = args.filter(a => !a.startsWith('--'));
  const R = pos[0] ?? fileURLToPath(new URL('..', import.meta.url));
  const opts = { tics: '1200', mesures: '5', graine: '1' };
  let ok = pos.length <= 1;
  for (const a of args.filter(x => x.startsWith('--'))) {
    if (a === '--json') { opts.json = true; continue; }
    const m = /^--(tics|mesures|graine)=(.+)$/.exec(a);
    if (m) opts[m[1]] = m[2]; else ok = false;
  }
  const tics = Number(opts.tics), mesures = Number(opts.mesures), graine = Number(opts.graine);
  if (!ok || !(Number.isInteger(tics) && tics >= 1 && tics <= 1200) || !(Number.isInteger(mesures) && mesures >= 1 && mesures <= 50)
    || !(Number.isInteger(graine) && graine >= 1)) {
    console.error('usage : node tools/cout-depart.mjs [<dépôt>] [--tics=1200 (1 à 1 200)] [--mesures=5] [--graine=1] [--json]');
    process.exit(2);
  }
  const w = new Worker(new URL(import.meta.url), { workerData: { R, tics, mesures, graine } });
  w.on('message', r => {
    const mediane = l => { const s = [...l].sort((a, b) => a - b), n = s.length; return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2; };
    const charge = loadavg()[0];
    const medianeChargement = mediane(r.chargement), medianeDirect = mediane(r.direct), ratio = medianeChargement / medianeDirect;
    const voie = charge <= CHARGE_VOIE2 ? 2 : 4;
    const verdict = voie === 2 ? (medianeChargement <= SEUIL_S ? 'passe' : 'echoue') : 'sans verdict';
    const gardeFou = ratio <= GARDE ? 'passe' : 'echoue';
    const sortie = { tics, mesures, graine, worker: r.worker, chargement: r.chargement, direct: r.direct, medianeChargement, medianeDirect, ratio, charge, voie, verdict, gardeFou, empreintesEgales: r.empreintesEgales };
    if (opts.json) { console.log(JSON.stringify(sortie)); return; }
    const s = v => `${v.toFixed(3)} s`;
    console.log(`départ pré-simulé de ${tics} tics, graine ${graine}, ${mesures} mesures entrelacées, dans un Worker (sous charge, ${charge.toFixed(2)} sur 4 cœurs)`);
    console.log(`  chargement : ${r.chargement.map(s).join(', ')} ; médiane ${s(medianeChargement)}`);
    console.log(`  en direct  : ${r.direct.map(s).join(', ')} ; médiane ${s(medianeDirect)}`);
    console.log(`  voie ${voie} : ${verdict}${voie === 2 ? ` (≤ ${SEUIL_S} s)` : ' (charge > 1,5 : publié sans verdict)'} ; garde-fou (voie 3) : ratio ${ratio.toFixed(3)} ≤ ${GARDE} : ${gardeFou}`);
    console.log(`  même état au tic ${tics} : ${r.empreintesEgales ? 'oui' : 'NON'}`);
  });
  w.on('error', e => { console.error(e); process.exit(1); });
} else {
  const { R, tics, mesures, graine } = workerData;
  const src = p => pathToFileURL(`${R.replace(/\/$/, '')}/src/${p}`).href;
  const { readFileSync } = await import('node:fs');
  const { chargerLieu } = await import(src('logique/lieux/charger.js'));
  const { empreinteMonde } = await import(src('logique/monde.js'));
  const { creerPartie, avancerPartie } = await import(src('jeu/partie.js'));
  const journal = [
    { tic: 0, commande: { type: 'appeler', x: 40, y: 52, typeAppel: 'gisement' } },
    { tic: 0, commande: { type: 'appeler', x: 68, y: 52, typeAppel: 'gisement' } },
  ];
  const lieu = avecDepart => {
    // (S1 : un lieu de l'acte II fabriqué, sans les données S1 d'Éveil)
    const d = sansS1(JSON.parse(readFileSync(new URL(src('logique/lieux/eveil.json')), 'utf8')));
    d.nom = 'coutDepart'; d.rang = 4; d.acte = 2; d.nutriments = 2; d.refLieu = 300; d.succession = false;
    d.gisements.push({ numero: 5, x: 40, y: 52, rayon: 2, richesse10: 15, odorat: 6, colonie: { capacite: 120, taux1000: 150 } });
    d.notions = ['appel', 'cran', 'poussee', 'coupe', 'morsure', 'traiter', 'curiosite', 'retenue'];
    d.aides = ['rendre', 'garde', 'exprimer']; d.lentilles = ['flux', 'solidite', 'besoins'];
    d.rivales = []; d.fin = 7210; d.objectif = { type: 'stock', k: 1, quantite: 100, colonies: 60, a: 7200 };
    d.ambitions = [1, 2, 5, 6, 7];
    d.observateur = { type: 'laborantin', plafond: 3, seuilNiveau: 6, lampe: { fu10: 40, duree: 720, octants: 2, absorption10: 0 }, sel: { rayon: 12, duree: 1800 }, antibiotique: { rayon: 20, duree: 1800, perte10: 30 } };
    d.vigilanceDepart = 0; d.marquesOffertes = [1, 2, 3, 4]; d.pioche = true;
    if (avecDepart) d.departSimule = { tics, journal };
    return d;
  };
  const lD = lieu(true), lS = lieu(false);
  // une chauffe de chaque chemin, hors mesure
  chargerLieu(lD, { graine });
  { const P = creerPartie(lS, { graine, journal }); avancerPartie(P, tics, { auDela: true }); }
  const chargement = [], direct = [];
  let eC = null, eD = null;
  for (let r = 0; r < mesures; r++) {
    let t0 = performance.now();
    const m = chargerLieu(lD, { graine });
    chargement.push((performance.now() - t0) / 1000);
    t0 = performance.now();
    const P = creerPartie(lS, { graine, journal }); avancerPartie(P, tics, { auDela: true });
    direct.push((performance.now() - t0) / 1000);
    eC = empreinteMonde(m); eD = empreinteMonde(P.monde);
  }
  parentPort.postMessage({ worker: true, chargement, direct, empreintesEgales: eC === eD });
}
