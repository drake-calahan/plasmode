// PLASMODE v2 — sonde du grenier (décision 73 e du cahier du J3 ; lot-c1.md § 12.6). Versée au dépôt par la décision
// 78 (f) : toute sonde dont un rapport cite les chiffres est au dépôt, avec un essai de fumée
// (tests/outils-diagnostic.test.mjs). Réécrite d'après les sondes d'origine de la tâche C1c (c1c/sonde-e.mjs,
// sonde-e2.mjs et sonde-e3.mjs, hors dépôt) : mêmes scènes, mêmes échantillons, mêmes mesures.
//
// Usage : node tools/sondes/grenier.mjs [<dépôt>] [scenes|eveil|veines|disque|tout] [--court] [--json]
//   <dépôt> : la racine du dépôt dont on lit src/ (par défaut, celui de la sonde). --court : 300 tics par scène, 600
//   tics d'Éveil (essai de fumée). --json : une ligne JSON par scène.
//   scenes (sonde-e) : trois scènes dessinées, 3 000 tics chacune — la bande nourrie de J3-04 sans montage, sur gisements
//     de rayon 0 sous chaque cellule (bande-sur-gisements) ; la même bande sur un seul gisement de S et de P de rayon 4
//     (bande-gisement-r4) ; un disque de rayon 5 sur un gisement de S et de P de rayon 2 (disque-r5). Lecture seule : à
//     chaque passage 1/s (tics ≡ 9), deux compteurs simulés par cellule du corps, comme grenierT (+10 sous use0, sinon
//     0), l'un sur l'usage lu (lu), l'autre sur l'usage hors absorption (hors : usage − Σk poidsFlux[k]·absorbé[k]/dt,
//     l'absorbé lu sur la baisse du sol pendant le tic). Rend, pour chacun, le plus grand compteur (max), le nombre de
//     cellules qui atteignent 600 à 6 cellules au plus d'un gisement (n600) et le premier tic où cela arrive (t600) ; et
//     les greniers réels sous la règle du dépôt lu (greniersMax, premierGrenier) et les types par échantillon (types :
//     tic, n vivantes, greniers, gaines, cuirasses).
//   eveil : la même mesure sur Éveil (4 000 tics, quatre commandes du joueur).
//   veines (sonde-e2) : la bande sur gisements, closes de murs, veines tenues (D = 1, Qm = 0 après l'étape des veines),
//     1 500 tics : le premier grenier, les types des 8 cellules à la fin, l'usage lu (min, max) et hors absorption (min),
//     les vivantes.
//   disque (sonde-e3) : le disque de rayon 5, 3 000 tics, sous la règle du dépôt lu : le premier grenier, le plus de
//     greniers, n final.
//   tout : scenes, eveil, veines, disque.
import { readFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { sansS1 } from '../moteurs/lieux-s1.js';

const args = process.argv.slice(2);
const options = new Set(args.filter(a => a.startsWith('--')));
const pos = args.filter(a => !a.startsWith('--'));
const R = pos[0] ?? fileURLToPath(new URL('../..', import.meta.url));
const quoi = pos[1] ?? 'tout';
if (!['scenes', 'eveil', 'veines', 'disque', 'tout'].includes(quoi) || ![...options].every(o => ['--court', '--json'].includes(o))) {
  console.error('usage : node tools/sondes/grenier.mjs [<dépôt>] [scenes|eveil|veines|disque|tout] [--court] [--json]');
  process.exit(2);
}
const court = options.has('--court'), json = options.has('--json');
const src = f => pathToFileURL(`${R}/src/${f}`).href;

const { creerMonde, avancer, arete } = await import(src('logique/monde.js'));
const { installerRegles } = await import(src('logique/regles.js'));
const { creerCorps, naitre } = await import(src('logique/corps.js'));
const { poserGisement } = await import(src('logique/sol.js'));
const { placerCoeur } = await import(src('logique/coeur.js'));
const { TISSUS_PASSIFS } = await import(src('logique/parametres.js'));

const GRENIER = 5, GAINE = 6, CUIRASSE = 2, u0 = TISSUS_PASSIFS.use0;
const sorties = [];
const dire = s => { sorties.push(s); };

function proche(monde, i, r) {
  const L = monde.L, H = monde.H, x = i % L, y = (i / L) | 0;
  for (let v = Math.max(0, y - r); v <= Math.min(H - 1, y + r); v++) for (let u = Math.max(0, x - r); u <= Math.min(L - 1, x + r); u++) if (monde.gisement[v * L + u] !== 0) return true;
  return false;
}

function suivre(nom, monde, org, tics, pas, avancerUn) {
  const N = monde.N, gL = new Uint16Array(N), gH = new Uint16Array(N);
  const r = { lu: { max: 0, n600: new Set(), t600: -1 }, hors: { max: 0, n600: new Set(), t600: -1 }, gMax: 0, gT: -1 };
  const types = [];
  for (let t = 0; t < tics; t++) {
    const passe = (monde.tic % 10) === 9, avant = passe ? monde.reserve.map(x => Float64Array.from(x)) : null;
    avancerUn();
    if (passe) {
      const o = org();
      if (!o) break;
      let g = 0;
      for (let a = 0; a < o.n; a++) g += monde.typeTissu[o.liste[a]] === GRENIER ? 1 : 0;
      if (g > r.gMax) r.gMax = g;
      if (g > 0 && r.gT < 0) r.gT = monde.tic - 1;
      for (let a = 0; a < o.n; a++) {
        const i = o.liste[a], u = monde.usage[i];
        let ab = 0;
        for (let k = 0; k < monde.K; k++) { const x = avant[k][i] - monde.reserve[k][i]; if (x > 0) ab += o.P.poidsFlux[k] * x / monde.dt; }
        const h = u - ab;
        gL[i] = u < u0 ? Math.min(65535, gL[i] + 10) : 0;
        gH[i] = h < u0 ? Math.min(65535, gH[i] + 10) : 0;
        for (const [gg, s] of [[gL, r.lu], [gH, r.hors]]) {
          if (gg[i] > s.max) s.max = gg[i];
          if (gg[i] >= 600 && proche(monde, i, 6)) { s.n600.add(i); if (s.t600 < 0) s.t600 = monde.tic - 1; }
        }
      }
    }
    if ((monde.tic % pas) === 0) {
      const o = org();
      if (o) {
        const c = [0, 0, 0, 0, 0, 0, 0];
        for (let a = 0; a < o.n; a++) c[monde.typeTissu[o.liste[a]]]++;
        types.push({ tic: monde.tic - 1, n: o.n, greniers: c[GRENIER], gaines: c[GAINE], cuirasses: c[CUIRASSE] });
      }
    }
  }
  const compte = s => ({ max: s.max, n600: s.n600.size, t600: s.t600 });
  dire({ scene: nom, tics, lu: compte(r.lu), hors: compte(r.hors), greniersMax: r.gMax, premierGrenier: r.gT, types });
}

function mondeClos(W, H, ouvertes) {
  const monde = creerMonde({ largeur: W, hauteur: H, graine: 1, nutriments: 2 });
  for (let i = 0; i < W * H; i++) monde.mur[i] = 1;
  for (const [x, y] of ouvertes) monde.mur[y * W + x] = 0;
  installerRegles(monde, { structures: false });
  monde.etat.acte = 2;
  return monde;
}
function mondeOuvert(W, H) {
  const monde = creerMonde({ largeur: W, hauteur: H, graine: 1, nutriments: 2 });
  installerRegles(monde, { structures: false });
  monde.etat.acte = 2;
  return monde;
}
function corps(monde, nom, cel) {
  const org = creerCorps(monde, { nom, joueur: true, surcharges: { gExploratrice: 0, perte: [0, 0] } });
  const cs = cel.map(([x, y]) => y * monde.L + x);
  for (const i of cs) { naitre(monde, org, i, 1); monde.phi[0][i] = 1; monde.phi[1][i] = 1; }
  placerCoeur(monde, org, cs[0]);
  return { org, cs };
}
const bandeA = () => { const A = []; for (let x = 2; x <= 9; x++) A.push([x, 2]); return A; };
const disqueA = () => {
  const A = [[15, 15]];
  for (let y = 0; y < 30; y++) for (let x = 0; x < 30; x++) if ((x - 15) ** 2 + (y - 15) ** 2 <= 25 && !(x === 15 && y === 15)) A.push([x, y]);
  return A;
};
const unTic = monde => () => { avancer(monde); monde.evenements.length = 0; };

if (quoi === 'scenes' || quoi === 'tout') {
  const tics = court ? 300 : 3000, pas = court ? 100 : 500;
  {
    const A = bandeA(), monde = mondeClos(12, 5, A);
    for (const [x, y] of A) for (const k of [0, 1]) poserGisement(monde, { k, x, y, rayon: 0, quantite: 50, richesse: 1.5, odorat: 0 });
    const { org } = corps(monde, 'bande', A);
    suivre('bande-sur-gisements', monde, () => org, tics, pas, unTic(monde));
  }
  {
    const monde = mondeOuvert(12, 5), { org } = corps(monde, 'bande', bandeA());
    for (const k of [0, 1]) poserGisement(monde, { k, x: 5, y: 2, rayon: 4, quantite: 50, richesse: 1.5, odorat: 0 });
    suivre('bande-gisement-r4', monde, () => org, tics, pas, unTic(monde));
  }
  {
    const monde = mondeOuvert(30, 30), { org } = corps(monde, 'disque', disqueA());
    for (const k of [0, 1]) poserGisement(monde, { k, x: 15, y: 15, rayon: 2, quantite: 200, richesse: 1.5, odorat: 0 });
    suivre('disque-r5', monde, () => org, tics, pas, unTic(monde));
  }
}

if (quoi === 'eveil' || quoi === 'tout') {
  const { creerPartie, soumettreJoueur, avancerPartie, mondeDe } = await import(src('jeu/partie.js'));
  // (S1 : la partie publiée se rejoue sur Éveil d'avant S1)
  const eveil = sansS1(JSON.parse(readFileSync(new URL(src('logique/lieux/eveil.json')), 'utf8')));
  const P = creerPartie(eveil), monde = mondeDe(P);
  const C = [[0, { type: 'appeler', x: 68, y: 52, typeAppel: 'gisement' }], [150, { type: 'appeler', x: 40, y: 60, typeAppel: 'etendue' }], [420, { type: 'rappeler', tout: true }], [480, { type: 'appeler', x: 30, y: 40, typeAppel: 'etendue' }]];
  suivre('eveil', monde, () => monde.organismes.find(o => o && o.joueur), court ? 600 : 4000, court ? 200 : 1000, () => {
    for (const [t, c] of C) if (t === monde.tic) soumettreJoueur(P, c);
    avancerPartie(P, 1);
  });
}

if (quoi === 'veines' || quoi === 'tout') {
  const tics = court ? 300 : 1500, A = bandeA(), monde = mondeClos(12, 5, A);
  for (const [x, y] of A) for (const k of [0, 1]) poserGisement(monde, { k, x, y, rayon: 0, quantite: 50, richesse: 1.5, odorat: 0 });
  const { org, cs } = corps(monde, 'b', A);
  const r = monde.etapes.findIndex(e => e.nom === 'veines');
  monde.etapes.splice(r + 1, 0, { nom: 'veineTenue', periode: 1, phase: 0, fonction: m => {
    for (const i of cs) for (let d = 0; d < 8; d++) if (m.proprio[i + m.voisin[d]] === org.id) { const e = arete(m, i, d); m.D[e] = 1; m.Qm[0][e] = 0; m.Qm[1][e] = 0; }
  } });
  let premier = -1, umin = Infinity, umax = 0, amin = Infinity;
  for (let t = 0; t < tics; t++) {
    avancer(monde);
    monde.evenements.length = 0;
    if (monde.tic > 100) for (const i of cs) {
      const u = monde.usage[i], ab = monde.travail.absorbe ? monde.travail.absorbe[i] : 0;
      if (u < umin) umin = u;
      if (u > umax) umax = u;
      if (u - ab < amin) amin = u - ab;
    }
    if (premier < 0 && cs.some(i => monde.typeTissu[i] === GRENIER)) premier = monde.tic - 1;
  }
  const fini = x => (Number.isFinite(x) ? x : null);
  dire({ scene: 'bande-veines-tenues', tics, premierGrenier: premier, types: cs.map(i => monde.typeTissu[i]), usageMin: fini(umin), usageMax: fini(umax), horsAbsorptionMin: fini(amin), vivantes: cs.filter(i => monde.proprio[i] === org.id).length });
}

if (quoi === 'disque' || quoi === 'tout') {
  const tics = court ? 300 : 3000, monde = mondeOuvert(30, 30), { org } = corps(monde, 'd', disqueA());
  for (const k of [0, 1]) poserGisement(monde, { k, x: 15, y: 15, rayon: 2, quantite: 200, richesse: 1.5, odorat: 0 });
  let premier = -1, gmax = 0;
  for (let t = 0; t < tics; t++) {
    avancer(monde);
    monde.evenements.length = 0;
    let g = 0;
    for (let a = 0; a < org.n; a++) g += monde.typeTissu[org.liste[a]] === GRENIER ? 1 : 0;
    if (g > gmax) gmax = g;
    if (g && premier < 0) premier = monde.tic - 1;
  }
  dire({ scene: 'disque-r5-regle', tics, premierGrenier: premier, greniersMax: gmax, n: org.n });
}

for (const s of sorties) {
  if (json) { console.log(JSON.stringify(s)); continue; }
  if (s.lu) {
    const c = x => `max ${x.max}, ${x.n600} cellules à 600 près d'un gisement (premier tic ${x.t600})`;
    console.log(`${s.scene}\tlu : ${c(s.lu)}\thors absorption : ${c(s.hors)}\tgreniers réels : au plus ${s.greniersMax} (premier tic ${s.premierGrenier})\ttypes (n/grenier/gaine/cuirasse) :${s.types.map(x => ` ${x.tic}:n${x.n}/g${x.greniers}/v${x.gaines}/c${x.cuirasses}`).join('')}`);
  } else if (s.scene === 'bande-veines-tenues') {
    const f = x => (x === null ? '-' : x.toFixed(4));
    console.log(`${s.scene} : premier grenier au tic ${s.premierGrenier} ; types à ${s.tics} : ${s.types} ; usage lu de ${f(s.usageMin)} à ${f(s.usageMax)} ; hors absorption min ${f(s.horsAbsorptionMin)} ; vivantes ${s.vivantes}`);
  } else {
    console.log(`${s.scene} : premier grenier au tic ${s.premierGrenier}, au plus ${s.greniersMax} ; n final ${s.n}`);
  }
}
