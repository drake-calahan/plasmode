// PLASMODE v2 — le coût du tic d'un arbre donné (cahier du J3, partie 1, J3-15 a ; lot C4).
//
//   node tools/cout-tic.mjs --racine <arbre> --scene grandCorps|reference [--K 2] [--cellules 5000] [--graine 1]
//                           [--chauffe 100] [--tics 300]   (référence : 3 000 et 1 000 par défaut)
//
// La scène est bâtie avec les primitives de l'arbre `racine` (src/logique de cet arbre : creerMonde, installerRegles,
// creerCorps, naitre, poserGisement, placerCoeur ; sceneReference pour la scène de référence) : un arbre qui n'a pas
// sceneGrandCorps (la tête du J2) joue la même scène, construite ici comme sceneGrandCorps la construit (scenes.js :
// 100 × 100, les `cellules` cases les plus proches du centre, le reste en murs, un gisement inépuisable par nutriment,
// cellules nourries en S et en P, cœur au centre ; acte 2 à K ≥ 2). On joue `chauffe` tics, puis l'on mesure `tics`
// tics, chacun un avancer(monde) de l'arbre. Sortie : une ligne JSON { scene, K, racine, cellules, tics, moy, p99, pire,
// gc } (ms ; gc : ramassages pendant la mesure, si --expose-gc n'est pas requis : compte par PerformanceObserver).
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { PerformanceObserver } from 'node:perf_hooks';

const args = process.argv.slice(2), o = { racine: null, scene: 'grandCorps', K: 2, cellules: 5000, graine: 1, chauffe: null, tics: null };
for (let a = 0; a < args.length; a++) {
  const v = args[a], suite = () => args[++a];
  if (v === '--racine') o.racine = resolve(suite());
  else if (v === '--scene') o.scene = suite();
  else if (v === '--K') o.K = Number(suite());
  else if (v === '--cellules') o.cellules = Number(suite());
  else if (v === '--graine') o.graine = Number(suite());
  else if (v === '--chauffe') o.chauffe = Number(suite());
  else if (v === '--tics') o.tics = Number(suite());
  else { console.error(`cout-tic : option inconnue ${v}`); process.exit(2); }
}
// la référence part d'une goutte de 13 cellules : 3 000 tics de chauffe la mènent à un corps qui compte
o.chauffe ??= o.scene === 'reference' ? 3000 : 100;
o.tics ??= o.scene === 'reference' ? 1000 : 300;
if (!o.racine) { console.error('cout-tic : --racine <arbre> manque'); process.exit(2); }
if (!['grandCorps', 'reference'].includes(o.scene)) { console.error(`cout-tic : scène « ${o.scene} » inconnue (grandCorps, reference)`); process.exit(2); }

const module = async nom => import(pathToFileURL(`${o.racine}/src/logique/${nom}.js`).href);
const [M, R, C, S, Co, Sc] = await Promise.all(['monde', 'regles', 'corps', 'sol', 'coeur', 'scenes'].map(module));

/** sceneGrandCorps (scenes.js du J3), bâtie avec les primitives de l'arbre. */
function grandCorps({ graine, cellules, K, phi = 0.8, bruitLongueur = 0.15 }) {
  const cote = 100, c = cote >> 1;
  const monde = M.creerMonde({ largeur: cote, hauteur: cote, graine, nutriments: K, bruitLongueur });
  R.installerRegles(monde, {});
  monde.etat.acte = K === 1 ? 1 : 2;
  const d2 = i => { const x = i % cote - c, y = ((i / cote) | 0) - c; return x * x + y * y; }, dedans = i => i % cote > 0 && i % cote < cote - 1 && i >= cote && i < monde.N - cote;
  const parCarre = new Int32Array(2 * cote * cote);
  for (let i = 0; i < monde.N; i++) if (dedans(i)) parCarre[d2(i)]++;
  let seuil = 0, avant = 0;
  while (avant + parCarre[seuil] < cellules) avant += parCarre[seuil++];
  const pris = new Uint8Array(monde.N);
  for (let i = 0, auSeuil = 0; i < monde.N; i++) {
    if (!dedans(i)) continue;
    const d = d2(i);
    if (d < seuil || (d === seuil && auSeuil++ < cellules - avant)) pris[i] = 1;
  }
  for (let i = 0; i < monde.N; i++) if (!pris[i]) monde.mur[i] = 1;
  for (let k = 0; k < K; k++) S.poserGisement(monde, { k, x: c, y: c, rayon: cote, quantite: 1e4, richesse: phi, odorat: 0 });
  const org = C.creerCorps(monde, { nom: 'grandCorps', joueur: true });
  for (let i = 0; i < monde.N; i++) {
    if (!pris[i] || !C.naitre(monde, org, i, 1)) continue;
    for (let k = 0; k < K; k++) { monde.phi[k][i] = phi; monde.provision[k][i] = org.P.capaciteReserve[k] * phi; }
  }
  Co.placerCoeur(monde, org, c * cote + c);
  monde.etat.cadre = [0, 0, cote, cote];
  return { monde, org };
}

const { monde, org } = o.scene === 'grandCorps' ? grandCorps(o) : Sc.sceneReference({ graine: 7 });
const K = o.scene === 'grandCorps' ? o.K : monde.K ?? 1;
for (let t = 0; t < o.chauffe; t++) M.avancer(monde);
let gc = 0;
const obs = new PerformanceObserver(l => { gc += l.getEntries().length; });
obs.observe({ entryTypes: ['gc'] });
const d = new Float64Array(o.tics);
for (let t = 0; t < o.tics; t++) { const t0 = performance.now(); M.avancer(monde); d[t] = performance.now() - t0; }
await new Promise(r => setImmediate(r));
obs.disconnect();
const tri = Array.from(d).sort((a, b) => a - b);
let cellules = 0;
for (let i = 0; i < monde.N; i++) if (monde.proprio[i] === org.id) cellules++;
console.log(JSON.stringify({
  scene: o.scene, K, racine: o.racine, cellules, tics: o.tics,
  moy: d.reduce((a, b) => a + b, 0) / o.tics, p99: tri[Math.min(o.tics - 1, Math.floor(0.99 * o.tics))], pire: tri[o.tics - 1], gc,
}));
