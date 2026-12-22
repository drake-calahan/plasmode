// PLASMODE v2 — la référence de coût à K = 3 (cahier du J4, lot C0 : § 7.3 rang 3, § 3.19 point 2, J4-14 point de
// départ, base du lot O4 ; décisions 7 et 8 du § 0.5). Outil de mesure : jamais dans `npm test` (§ 8, règle 6) ; au
// conteneur, sous tools/verrou-mesure.mjs (règle 16) et sous nice -n 19.
//
//   node tools/cout-c0.mjs --sonder <arbre>
//       pose la sonde dans <arbre>/src/logique/transport.js : une copie jetable (git archive 61ab479 | tar -x -C <arbre>),
//       jamais ce dépôt (refus) ; trois points de mesure dans transporterOrganisme (début et fin du corps de la boucle des
//       nutriments, chaque résolution du DIC), qui n'écrivent que dans globalThis.__c0 quand il existe.
//   node tools/cout-c0.mjs --une --racine <arbre sondé> [--K 3] [--cellules 7000] [--graine 1] [--chauffe 600] [--tics 600]
//       sceneGrandCorps de l'arbre, `chauffe` tics, puis la part q du réseau D ≥ 100 (V_M, § 3.8.1) au tic `chauffe`, puis
//       `tics` tics mesurés : la durée de chaque tic, et pour chaque nutriment k le temps du corps de sa boucle (assemblage,
//       résolutions, transferts), le temps de ses résolutions, leurs itérations et leur nombre ; à côté de q, la part
//       qAretes des arêtes de D ≥ 100 parmi celles du graphe de transport. Une ligne JSON.
//   node tools/cout-c0.mjs --serie --base <arbre> --sonde <arbre sondé> [--essais 5] [--releve <f.jsonl>]
//       [--reglages 5000:2,5000:3,7000:2,7000:3,3000:3,4000:3] [--sondes 5000:3,7000:3] [--chauffe 600] [--tics 600]
//       la série entrelacée : à chaque essai, chaque réglage une fois (ordreEntrelace : l'ordre tourne d'un cran et
//       s'inverse d'un essai à l'autre), chacun dans un processus neuf sous nice -n 19 : un réglage « n:K » est le tic de
//       tools/cout-tic.mjs (cet outil, existant) sur l'arbre de base, une sonde « n:K » est --une sur l'arbre sondé. La
//       charge (moyenne d'une minute, processus à plus de 20 % d'un cœur) est relevée avant chaque essai ; chaque résultat
//       est ajouté au relevé dès qu'il tombe, puis le résumé (dernière ligne).
//   node tools/cout-c0.mjs --resumer <f.jsonl>
//       le résumé, refait depuis un relevé : par réglage, médiane, plus petit, plus grand et écart du tic moyen et du p99 ;
//       les rapports par essai (K = 3 / K = 2 à 5 000 et 7 000 cellules, voie 3 ; 5 000 / 7 000 cellules à K = 3, point de
//       départ de J4-14 d) ; p3, q et les gains chiffrés du lot O4 (§ 7.3 rang 14 bis : p3·(1 − q) et p3·q/2).
// Les temps du conteneur sont « sous charge » ; seuls les rapports entrelacés valent (voie 3 du § 2.1).
import { readFileSync, writeFileSync, appendFileSync, realpathSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { loadavg } from 'node:os';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, resolve, sep } from 'node:path';

const ICI = resolve(dirname(fileURLToPath(import.meta.url)), '..');

/** Le seuil du réseau de M (cahier du J4, § 3.8.1 ; revision3 § 9 : « M : g = 0 si D < 100 »). */
export const SEUIL_RESEAU_M = 100;

/**
 * La part q des cellules de l'organisme qui sont sommets d'une arête de D ≥ seuil de son graphe de transport (V_M du
 * § 3.8.1). Une arête est celle de transporterOrganisme : de la cellule i vers sa voisine j = i + voisin[2k] (k de 0 à
 * 3, arête 4i + k), j à l'organisme, aucun mur aux coins, aucun coin d'une autre souche.
 * Rend { cellules, sommets, aretes, q }.
 */
export function partReseauM(monde, org, seuil = SEUIL_RESEAU_M) {
  const { D, voisin, pasX, pasY, proprio, mur } = monde, id = org.id;
  const vu = new Uint8Array(monde.N);
  let cellules = 0, sommets = 0, aretes = 0;
  for (let i = 0; i < monde.N; i++) {
    if (proprio[i] !== id) continue;
    cellules++;
    for (let k = 0; k < 4; k++) {
      const j = i + voisin[2 * k], ca = i + pasX[2 * k], cb = i + pasY[2 * k], pa = proprio[ca], pb = proprio[cb];
      if (proprio[j] !== id || (mur[ca] | mur[cb]) !== 0 || (pa !== 0 && pa !== id) || (pb !== 0 && pb !== id)) continue;
      if (!(D[4 * i + k] >= seuil)) continue;
      aretes++;
      if (!vu[i]) { vu[i] = 1; sommets++; }
      if (!vu[j]) { vu[j] = 1; sommets++; }
    }
  }
  return { cellules, sommets, aretes, q: cellules > 0 ? sommets / cellules : 0 };
}

const ANCRES = [
  { nom: 'début de la boucle des nutriments',
    avant: '  for (let k = 0; k < K; k++) {\n    const phi = monde.phi[k], prov = monde.provision[k], chan = monde.chantier[k]',
    apres: '  for (let k = 0; k < K; k++) {\n    const __c0a = performance.now();\n    const phi = monde.phi[k], prov = monde.provision[k], chan = monde.chantier[k]' },
  { nom: 'fin de la boucle des nutriments',
    avant: '\n  }\n  E.iterations = iterations; E.reduction = reduction;',
    apres: '\n    globalThis.__c0 && globalThis.__c0.boucle(k, performance.now() - __c0a);\n  }\n  E.iterations = iterations; E.reduction = reduction;' },
  { nom: 'résolution',
    avant: 'iterations += gradientConjugue(T, n, nE, P, extrap ? x0 : x);',
    apres: '{ const __c0s = performance.now(), __c0i = gradientConjugue(T, n, nE, P, extrap ? x0 : x); iterations += __c0i; globalThis.__c0 && globalThis.__c0.resolution(k, performance.now() - __c0s, __c0i); }' },
];

/**
 * Le source de transport.js avec la sonde : chaque ancre doit s'y trouver exactement une fois (sinon refus : le source a
 * changé depuis 61ab479, la sonde serait fausse) ; une sonde déjà posée est refusée.
 */
export function instrumenterTransport(source) {
  if (source.includes('__c0')) throw new Error('sonde déjà posée dans ce source');
  let s = source;
  for (const a of ANCRES) {
    const n = s.split(a.avant).length - 1;
    if (n !== 1) throw new Error(`ancrage « ${a.nom} » trouvé ${n} fois (1 attendu) : le source de transport.js a changé`);
    s = s.replace(a.avant, () => a.apres);
  }
  return s;
}

/** L'ordre des réglages à l'essai r : tourné de r crans, inversé aux essais impairs. */
export function ordreEntrelace(reglages, r) {
  const n = reglages.length, o = reglages.map((_, i) => reglages[(i + r) % n]);
  return r % 2 ? o.reverse() : o;
}

/** Médiane, plus petit, plus grand et écart (plus grand − plus petit, rapporté à la médiane) d'une série. */
export function resumer(v) {
  if (!v.length) throw new Error('série vide');
  const t = [...v].sort((a, b) => a - b), m = t.length >> 1, mediane = t.length % 2 ? t[m] : (t[m - 1] + t[m]) / 2;
  return { n: t.length, mediane, min: t[0], max: t[t.length - 1], ecart: (t[t.length - 1] - t[0]) / mediane };
}

// ------------------------------------------------------------------------------------------------- modes

function lireOptions(argv) {
  const o = { mode: null, arbre: null, racine: null, base: null, sonde: null, K: 3, cellules: 7000, graine: 1, chauffe: 600, tics: 600,
    essais: 5, releve: null, reglages: '5000:2,5000:3,7000:2,7000:3,3000:3,4000:3', sondes: '5000:3,7000:3', fichier: null };
  for (let a = 0; a < argv.length; a++) {
    const v = argv[a], suite = () => { const x = argv[++a]; if (x === undefined) throw new Error(`${v} : valeur manquante`); return x; };
    if (v === '--sonder') { o.mode = 'sonder'; o.arbre = resolve(suite()); }
    else if (v === '--une') o.mode = 'une';
    else if (v === '--serie') o.mode = 'serie';
    else if (v === '--resumer') { o.mode = 'resumer'; o.fichier = suite(); }
    else if (v === '--racine') o.racine = resolve(suite());
    else if (v === '--base') o.base = resolve(suite());
    else if (v === '--sonde') o.sonde = resolve(suite());
    else if (v === '--K') o.K = Number(suite());
    else if (v === '--cellules') o.cellules = Number(suite());
    else if (v === '--graine') o.graine = Number(suite());
    else if (v === '--chauffe') o.chauffe = Number(suite());
    else if (v === '--tics') o.tics = Number(suite());
    else if (v === '--essais') o.essais = Number(suite());
    else if (v === '--releve') o.releve = suite();
    else if (v === '--reglages') o.reglages = suite();
    else if (v === '--sondes') o.sondes = suite();
    else throw new Error(`option inconnue ${v}`);
  }
  if (!o.mode) throw new Error('un mode : --sonder <arbre>, --une, --serie ou --resumer <f.jsonl>');
  return o;
}

function sonder(arbre) {
  const ici = realpathSync(ICI), la = realpathSync(arbre);
  if (la === ici || la.startsWith(ici + sep)) throw new Error(`refus : ${arbre} est dans ce dépôt ; la sonde ne se pose que dans une copie jetable`);
  const f = `${la}/src/logique/transport.js`;
  writeFileSync(f, instrumenterTransport(readFileSync(f, 'utf8')));
  console.log(JSON.stringify({ sonde: f }));
}

async function une(o) {
  if (!o.racine) throw new Error('--une : --racine <arbre sondé> manque');
  const imp = nom => import(pathToFileURL(`${o.racine}/src/logique/${nom}.js`).href);
  const [M, Sc] = await Promise.all([imp('monde'), imp('scenes')]);
  const { monde, org } = Sc.sceneGrandCorps({ graine: o.graine, cellules: o.cellules, K: o.K });
  for (let t = 0; t < o.chauffe; t++) { M.avancer(monde); monde.evenements.length = 0; }
  const reseau = partReseauM(monde, org), aretesTransport = partReseauM(monde, org, -Infinity).aretes;
  const K = o.K, boucle = new Float64Array(K), resolution = new Float64Array(K), iterations = new Float64Array(K), resolutions = new Float64Array(K);
  let sondes = 0;
  globalThis.__c0 = {
    boucle(k, ms) { boucle[k] += ms; sondes++; },
    resolution(k, ms, it) { resolution[k] += ms; iterations[k] += it; resolutions[k]++; },
  };
  const d = new Float64Array(o.tics);
  let total = 0;
  for (let t = 0; t < o.tics; t++) {
    const t0 = performance.now();
    M.avancer(monde);
    const dt = performance.now() - t0;
    d[t] = dt; total += dt; monde.evenements.length = 0;
  }
  delete globalThis.__c0;
  if (sondes === 0) throw new Error(`la sonde n'a rien relevé : ${o.racine} n'est pas un arbre sondé (--sonder)`);
  const tri = [...d].sort((a, b) => a - b);
  const fin = partReseauM(monde, org);
  const r3 = x => +x.toFixed(4);
  console.log(JSON.stringify({
    une: true, racine: o.racine, K, cellules: o.cellules, graine: o.graine, chauffe: o.chauffe, tics: o.tics, cellulesFin: fin.cellules,
    moy: total / o.tics, p99: tri[Math.min(tri.length - 1, Math.floor(0.99 * tri.length))], pire: tri[tri.length - 1],
    reseau: { q: reseau.q, sommets: reseau.sommets, aretes: reseau.aretes, cellules: reseau.cellules, qFin: fin.q, aretesTransport, qAretes: reseau.aretes / aretesTransport },
    boucle: [...boucle].map(r3), resolution: [...resolution].map(r3), iterations: [...iterations], resolutions: [...resolutions],
    parts: { boucle: [...boucle].map(x => x / total), resolution: [...resolution].map(x => x / total) },
    iterationsParResolution: [...iterations].map((x, k) => resolutions[k] ? x / resolutions[k] : null),
  }));
}

function chargeMachine() {
  let ps = '';
  try {
    ps = execFileSync('ps', ['-eo', 'ni,pcpu,comm', '--sort=-pcpu'], { encoding: 'utf8' }).split('\n').slice(1, 8)
      .map(l => l.trim().split(/\s+/)).filter(l => +l[1] > 20).map(l => `${l[2]} ${l[1]} % (ni ${l[0]})`).join(', ');
  } catch { ps = 'ps indisponible'; }
  return { charge: +loadavg()[0].toFixed(2), processus: ps };
}

const lireReglages = s => s.split(',').filter(Boolean).map(x => { const [n, K] = x.split(':').map(Number); if (!(n > 0 && K >= 1 && K <= 3)) throw new Error(`réglage « ${x} » (n:K)`); return { n, K }; });

function serie(o) {
  if (!o.base || !o.sonde) throw new Error('--serie : --base <arbre> et --sonde <arbre sondé>');
  const items = [
    ...lireReglages(o.reglages).map(r => ({ genre: 'tic', ...r })),
    ...lireReglages(o.sondes).map(r => ({ genre: 'sonde', ...r })),
  ];
  const releve = o.releve ? resolve(o.releve) : null;
  const ecrire = x => { const l = JSON.stringify(x); if (releve) appendFileSync(releve, l + '\n'); console.log(l); };
  ecrire({ entete: 'C0 : série entrelacée', base: o.base, sonde: o.sonde, essais: o.essais, chauffe: o.chauffe, tics: o.tics, items, debut: new Date().toISOString() });
  for (let r = 0; r < o.essais; r++) {
    for (const it of ordreEntrelace(items, r)) {
      const avant = chargeMachine(), t0 = Date.now();
      const args = it.genre === 'tic'
        ? [ICI + '/tools/cout-tic.mjs', '--racine', o.base, '--scene', 'grandCorps', '--K', String(it.K), '--cellules', String(it.n), '--chauffe', String(o.chauffe), '--tics', String(o.tics)]
        : [ICI + '/tools/cout-c0.mjs', '--une', '--racine', o.sonde, '--K', String(it.K), '--cellules', String(it.n), '--chauffe', String(o.chauffe), '--tics', String(o.tics)];
      const s = execFileSync('nice', ['-n', '19', process.execPath, ...args], { encoding: 'utf8', maxBuffer: 1 << 24, cwd: ICI });
      const m = JSON.parse(s.trim().split('\n').pop());
      ecrire({ essai: r, genre: it.genre, n: it.n, K: it.K, charge: avant, chargeApres: chargeMachine().charge, mur: (Date.now() - t0) / 1000, mesure: m });
    }
  }
  const lignes = releve ? readFileSync(releve, 'utf8') : null;
  const res = resume(lignes ? lignes.trim().split('\n').map(l => JSON.parse(l)) : []);
  ecrire({ resume: res, fin: new Date().toISOString() });
}

/** Le résumé d'un relevé (les lignes de la dernière série : celles qui suivent la dernière en-tête). */
export function resume(lignes) {
  let debut = 0;
  lignes.forEach((l, i) => { if (l.entete) debut = i; });
  const ls = lignes.slice(debut).filter(l => l.genre);
  const cle = (n, K) => `${n}:${K}`;
  const tic = {}, sonde = {}, parEssai = {};
  for (const l of ls) {
    const t = l.genre === 'tic' ? tic : sonde;
    (t[cle(l.n, l.K)] ??= []).push(l);
    if (l.genre === 'tic') (parEssai[l.essai] ??= {})[cle(l.n, l.K)] = l.mesure.moy;
  }
  const charges = ls.map(l => l.charge.charge);
  const sortie = { tic: {}, rapports: {}, sondes: {}, charge: resumer(charges) };
  for (const [c, v] of Object.entries(tic)) {
    sortie.tic[c] = { moy: resumer(v.map(l => l.mesure.moy)), p99: resumer(v.map(l => l.mesure.p99)), cellulesMin: Math.min(...v.map(l => l.mesure.cellules)) };
  }
  const rapport = (a, b) => {
    const v = Object.values(parEssai).filter(e => e[a] !== undefined && e[b] !== undefined).map(e => e[a] / e[b]);
    return v.length ? resumer(v) : null;
  };
  sortie.rapports = {
    'K3/K2 à 5 000': rapport('5000:3', '5000:2'),
    'K3/K2 à 7 000': rapport('7000:3', '7000:2'),
    '5 000/7 000 à K = 3 (J4-14 d, départ)': rapport('5000:3', '7000:3'),
    '5 000/7 000 à K = 2': rapport('5000:2', '7000:2'),
  };
  for (const [c, v] of Object.entries(sonde)) {
    const K = v[0].mesure.K, d = v[0].mesure;
    const p = k => resumer(v.map(l => l.mesure.parts.boucle[k])), pr = k => resumer(v.map(l => l.mesure.parts.resolution[k]));
    const ipr = k => resumer(v.map(l => l.mesure.iterationsParResolution[k]));
    const q = resumer(v.map(l => l.mesure.reseau.q));
    const s = {
      tic: resumer(v.map(l => l.mesure.moy)), q, qFin: resumer(v.map(l => l.mesure.reseau.qFin)), aretesM: d.reseau.aretes, aretesTransport: d.reseau.aretesTransport,
      qAretes: d.reseau.qAretes, cellules: d.reseau.cellules,
      partBoucle: Array.from({ length: K }, (_, k) => p(k)), partResolution: Array.from({ length: K }, (_, k) => pr(k)),
      iterationsParResolution: Array.from({ length: K }, (_, k) => ipr(k)),
      resolutionsParTic: Array.from({ length: K }, (_, k) => d.resolutions[k] / d.tics),
    };
    if (K === 3) {
      const p3 = s.partBoucle[2].mediane, qq = q.mediane;
      s.o4 = { p3, q: qq, gain1: p3 * (1 - qq), gain2: p3 * qq / 2, p3Resolution: s.partResolution[2].mediane };
    }
    sortie.sondes[c] = s;
  }
  return sortie;
}

async function principal() {
  let o;
  try { o = lireOptions(process.argv.slice(2)); } catch (e) { console.error(`cout-c0 : ${e.message}`); process.exitCode = 2; return; }
  try {
    if (o.mode === 'sonder') sonder(o.arbre);
    else if (o.mode === 'une') await une(o);
    else if (o.mode === 'serie') serie(o);
    else console.log(JSON.stringify(resume(readFileSync(o.fichier, 'utf8').trim().split('\n').map(l => JSON.parse(l))), null, 1));
  } catch (e) { console.error(`cout-c0 : ${e.message}`); process.exitCode = 1; }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) await principal();
