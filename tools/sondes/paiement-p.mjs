// PLASMODE v2 — sonde du paiement en P sous le périssable (décision 73 a du cahier du J3 ; lot-c1.md § 12.2). Versée au
// dépôt par la décision 78 (f) : toute sonde dont un rapport cite les chiffres est au dépôt, avec un essai de fumée
// (tests/outils-diagnostic.test.mjs). Réécrite d'après la sonde d'origine de la tâche C1c (c1c/sonde-a.mjs, hors dépôt) :
// mêmes scènes, mêmes tics, mêmes mesures.
//
// Usage : node tools/sondes/paiement-p.mjs [<dépôt>] [bande|front|tout] [--court] [--json]
//   <dépôt> : la racine du dépôt dont on lit src/ (par défaut, celui de la sonde). bande : la bande nourrie (8 cellules,
//   un cœur, sur un gisement de S et un de P de rayon 4) ; une demande d'organe sur chaque cellule au tic 10 ; rend le tic
//   où chacune devient organe (−1 : jamais) et le P périssé (cumul du corps). front : un front de 6 cellules au contact
//   d'une rivale de 8 (Morsure à 0), sur gisements de S et de P ; rend le premier tic d'une demande de cuirasse et le tic où
//   chaque cellule du front devient cuirasse. tout : bande puis front. --court : 400 tics par scène (au lieu de 3 000 et
//   900 ; essai de fumée). --json : une ligne JSON par scène.
//
// Lecture seule de l'état (la sonde ne change aucune règle ; elle met REGLAGE_CONTACT.mordant à 0 pour le front, dans
// son propre processus).
import { fileURLToPath, pathToFileURL } from 'node:url';

const args = process.argv.slice(2);
const options = new Set(args.filter(a => a.startsWith('--')));
const pos = args.filter(a => !a.startsWith('--'));
const R = pos[0] ?? fileURLToPath(new URL('../..', import.meta.url));
const quoi = pos[1] ?? 'tout';
if (!['bande', 'front', 'tout'].includes(quoi) || ![...options].every(o => ['--court', '--json'].includes(o))) {
  console.error('usage : node tools/sondes/paiement-p.mjs [<dépôt>] [bande|front|tout] [--court] [--json]');
  process.exit(2);
}
const court = options.has('--court'), json = options.has('--json');
const src = f => pathToFileURL(`${R}/src/${f}`).href;

const { creerMonde, avancer } = await import(src('logique/monde.js'));
const { installerRegles } = await import(src('logique/regles.js'));
const { creerCorps, naitre } = await import(src('logique/corps.js'));
const { poserGisement } = await import(src('logique/sol.js'));
const { placerCoeur } = await import(src('logique/coeur.js'));
const { REGLAGE_CONTACT } = await import(src('logique/contact.js'));

const ORGANE = 1, CUIRASSE = 2;

function bande() {
  const tics = court ? 400 : 3000;
  const monde = creerMonde({ largeur: 12, hauteur: 5, graine: 1, nutriments: 2 });
  installerRegles(monde, { structures: false });
  monde.etat.acte = 2;
  const org = creerCorps(monde, { nom: 'b', joueur: true, surcharges: { gExploratrice: 0 } });
  const cs = [];
  for (let a = 0; a < 8; a++) { const i = 2 * 12 + 2 + a; naitre(monde, org, i, 1); cs.push(i); }
  poserGisement(monde, { k: 0, x: 5, y: 2, rayon: 4, quantite: 50, richesse: 1.5, odorat: 0 });
  poserGisement(monde, { k: 1, x: 5, y: 2, rayon: 4, quantite: 50, richesse: 1.5, odorat: 0 });
  for (const i of cs) { monde.phi[0][i] = 1; monde.phi[1][i] = 1; }
  placerCoeur(monde, org, cs[0]);
  const organes = cs.map(() => -1);
  for (let t = 0; t < tics; t++) {
    if (t === 10) for (const i of cs) monde.typeCible[i] = ORGANE;
    avancer(monde);
    monde.evenements.length = 0;
    cs.forEach((i, r) => { if (organes[r] < 0 && monde.typeTissu[i] === ORGANE) organes[r] = t + 1; });
  }
  return { scene: 'bande', tics, organes, perissableP: org.etat.cumul.perissable[1] };
}

function front() {
  const tics = court ? 400 : 900;
  REGLAGE_CONTACT.mordant = 0;
  const A = [], B = [];
  for (let y = 2; y <= 7; y++) A.push([2, y]);
  for (let y = 1; y <= 8; y++) B.push([3, y]);
  const W = 6, H = 10, monde = creerMonde({ largeur: W, hauteur: H, graine: 1, nutriments: 2 });
  for (let i = 0; i < W * H; i++) monde.mur[i] = 1;
  for (const [x, y] of [...A, ...B]) monde.mur[y * W + x] = 0;
  installerRegles(monde, { structures: false });
  monde.etat.acte = 2;
  for (const [x, y] of [...A, ...B]) for (let k = 0; k < 2; k++) poserGisement(monde, { k, x, y, rayon: 0, quantite: 50, richesse: 1.5, odorat: 0 });
  const corps = (nom, cel, joueur, souche) => {
    const org = creerCorps(monde, { nom, joueur, surcharges: { gExploratrice: 0 } });
    if (souche) org.etatJ2.souche = souche;
    const cs = [];
    for (const [x, y] of cel) { const i = y * W + x; naitre(monde, org, i, 1); monde.phi[0][i] = 1; monde.phi[1][i] = 1; cs.push(i); }
    placerCoeur(monde, org, cs[0]);
    return cs;
  };
  const a = corps('front', A, true, null);
  corps('rivale', B, false, 3);
  let demande = -1;
  const cuirasses = a.map(() => -1);
  for (let t = 0; t < tics; t++) {
    avancer(monde);
    monde.evenements.length = 0;
    if (demande < 0 && a.some(i => monde.typeCible[i] === CUIRASSE)) demande = monde.tic - 1;
    a.forEach((i, r) => { if (cuirasses[r] < 0 && monde.typeTissu[i] === CUIRASSE) cuirasses[r] = monde.tic - 1; });
  }
  return { scene: 'front', tics, demande, cuirasses };
}

const sorties = [];
if (quoi === 'bande' || quoi === 'tout') sorties.push(bande());
if (quoi === 'front' || quoi === 'tout') sorties.push(front());
for (const s of sorties) {
  if (json) { console.log(JSON.stringify(s)); continue; }
  if (s.scene === 'bande') console.log(`bande, organes aux tics ${s.organes.join(' ')} ; P périssé ${s.perissableP.toFixed(4)} (${s.tics} tics)`);
  else console.log(`front, demande au tic ${s.demande} ; cuirasses aux tics ${s.cuirasses.join(' ')} (${s.tics} tics)`);
}
