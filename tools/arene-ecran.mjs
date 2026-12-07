// Les passages finaux du lot C sur les parties réelles d'Éveil (cahier du J1, § 7.7), sous Node :
//   - J1-11 : l'automate à l'écran (observer + gestes bruités au contrôle) joue Éveil ; part de victoires jugée par D13
//     (graines 1 à 100, puis 101 à 240 si l'intervalle de Wilson contient 0,5). Bruit de ± 12 px lu par axe (« carre »,
//     arbitrage du directeur), et la lecture en disque publiée à côté ;
//   - J1-14, J1-15, J1-16 et J1-18 : les essais « graine 1 de J1-01 » des tests rejoués sur les parties de J1-01 des
//     graines demandées (journal écrit par l'arène, critère 1 ; J1_GRAINE et J1_JOURNAL) ;
//   - la borne de la distance d'écran (§ 2.2) sur les trames de J1-01 : la distance du § 0 (creerDistances avec le
//     facteurLongueur du monde, mêmes blocages, mêmes sources) entre 0,85 et 1,15 fois la distance d'écran (vue-ecran.js).
// Usage (chaque appel tient sous 2 minutes : des tranches de graines) :
//   node tools/arene-ecran.mjs --critere 11 --graines 1-8 [--forme carre|disque] [--sortie f.jsonl]
//   node tools/arene-ecran.mjs --agreger f1.jsonl f2.jsonl …
//   node tools/arene-ecran.mjs --passes 1-3          (J1-14, J1-15, J1-16, J1-18 sur les graines 1 à 3)
//   node tools/arene-ecran.mjs --distance [--graines 1-1] [--instants 10] [--tirages 1000]
import { readFileSync, appendFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { performance } from 'node:perf_hooks';
import { creerPartie, avancerPartie, prendreTrame, rendreTrame, soumettreJoueur, etatPartie, empreintePartie, mondeDe } from '../src/jeu/partie.js';
import { creerLecteur } from '../src/interface/lecteur-trame.js';
import { creerControle } from '../src/interface/controle.js';
import { creerCamera, redimensionner, poserBoite } from '../src/interface/camera.js';
import { creerAutomateEcran } from '../src/interface/automates/ecran.js';
import { distancesCorps, LOIN } from '../src/interface/vue-ecran.js';
import { creerDistances, LOIN as LOIN_LOGIQUE } from '../src/logique/distances.js';
import { creerAlea } from '../src/logique/alea.js';
import { lireLieu, regleD13 } from './arene.mjs';
import { toucherGraine } from '../tests/aides/touchers.mjs';
import { ticInstant } from '../tests/aides/eveil-trame.mjs';

const RACINE = fileURLToPath(new URL('..', import.meta.url));
const DUREE = 4800;

/** J1-11 : une partie d'Éveil jouée par l'automate à l'écran, au téléphone cible (823 × 707), à graine. */
export function partieEcran(graine, { forme = 'carre', duree = DUREE } = {}) {
  const t0 = performance.now();
  const lieu = lireLieu('eveil'), P = creerPartie(lieu, { graine }), lecteur = creerLecteur();
  // la caméra de la page au téléphone cible : maille du lieu, 823 × 707, boîte ronde du lieu (principal.js la tire de la vue)
  const camera = creerCamera({ largeur: lieu.largeur, hauteur: lieu.hauteur }), boite = lieu.murs.boiteRonde;
  redimensionner(camera, 823, 707); poserBoite(camera, { cx: boite.cx, cy: boite.cy, rayon: boite.rayon });
  let ticGagne = null, commandes = 0;
  const controle = creerControle({ camera, soumettre: c => { commandes++; soumettreJoueur(P, c); } });
  const automate = creerAutomateEcran({ controle, camera, graine, forme });
  for (let tic = 0; tic < duree && etatPartie(P).etat === 'enCours'; tic++) {
    avancerPartie(P, 1);
    for (let pris = prendreTrame(P); pris; pris = prendreTrame(P)) {
      const vue = lecteur.lire(pris.buffer);
      controle.trame(vue); automate.trame(vue);
      const E = vue.evenements;
      for (let r = 0; r < 32; r++) if (E[4 * r] === 20 && ticGagne === null) ticGagne = vue.tic;
      rendreTrame(P, pris.buffer);
    }
  }
  const issue = etatPartie(P);
  return { critere: 11, lieu: 'eveil', automate: 'ecran', forme, graine, duree, issue, gagne: issue.etat === 'gagne', ticGagne, commandes, gestes: automate.gestes().length,
    cellules: mondeDe(P).organismes[1].n, empreinte: empreintePartie(P), temps: Math.round(performance.now() - t0) };
}

/** Réunit des lignes .jsonl de J1-11 : par forme, part de victoires et règle D13 (max 240). */
export function agreger(fichiers) {
  const lignes = fichiers.flatMap(f => readFileSync(f, 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l)));
  const formes = {};
  for (const l of lignes) (formes[l.forme] ??= new Map()).set(l.graine, l);
  return Object.entries(formes).map(([forme, m]) => {
    const v = [...m.values()].sort((a, b) => a.graine - b.graine), k = v.filter(l => l.gagne).length;
    const ticsG = v.filter(l => l.gagne).map(l => l.ticGagne).sort((a, b) => a - b);
    return { forme, parties: v.length, graines: [v[0]?.graine, v.at(-1)?.graine], victoires: k, d13: regleD13(k, v.length, 0.5),
      ticGagneMedian: ticsG.length ? ticsG[ticsG.length >> 1] : null, causes: v.filter(l => !l.gagne).reduce((a, l) => { const c = l.issue.cause ?? l.issue.etat; a[c] = (a[c] || 0) + 1; return a; }, {}),
      temps: v.reduce((a, l) => a + l.temps, 0) };
  });
}

/** J1-14/15/16/18 : les essais « graine 1 de J1-01 » des quatre fichiers de tests, rejoués sur la partie de J1-01 d'une graine. */
export function passes(graine) {
  const dossier = mkdtempSync(join(tmpdir(), 'arene-ecran-')), journal = join(dossier, `j1-01-g${graine}.json`);
  const a = spawnSync(process.execPath, ['tools/arene.mjs', '--critere', '1', '--graines', `${graine}-${graine}`, '--enregistrer', journal, '--sortie', join(dossier, 'c1.jsonl')], { cwd: RACINE, encoding: 'utf8' });
  if (a.status !== 0) throw new Error(`arène, critère 1, graine ${graine} : ${a.stderr}`);
  const ligne = JSON.parse(readFileSync(join(dossier, 'c1.jsonl'), 'utf8').trim().split('\n')[0]);
  const t = spawnSync(process.execPath, ['--test', '--test-name-pattern', 'graine 1 de J1-01',
    'tests/observer.test.mjs', 'tests/puce.test.mjs', 'tests/selection.test.mjs', 'tests/textes-eveil.test.mjs'],
  { cwd: RACINE, encoding: 'utf8', env: { ...process.env, J1_GRAINE: String(graine), J1_JOURNAL: journal } });
  const sortie = t.stdout, essais = [];
  for (const m of sortie.matchAll(/^(not ok|ok) \d+ - (.*?)(?: # SKIP.*)?$/gm)) essais.push({ passe: m[1] === 'ok', nom: m[2] });
  const compte = k => Number((sortie.match(new RegExp(`^# ${k} (\\d+)`, 'm')) || [])[1] || 0);
  return { graine, ticGagne: ligne.ticGagne, j101: ligne.passe, essais, touchers: touchers(graine, journal), pass: compte('pass'), fail: compte('fail'), skipped: compte('skipped'),
    echecs: t.status === 0 ? [] : sortie.split('\n').filter(l => /^\s+(error|expected|actual):/.test(l)).slice(0, 12) };
}

/**
 * J1-18 en chiffres sur la partie de J1-01 d'une graine : les 100 touchers de l'essai (10 instants, ticInstant), dans les
 * deux lectures du bruit, et les touchers qui n'atteignent pas leur cible (ni ouverte, ni puce, ni loupe).
 */
export function touchers(graine, fichier) {
  const donnees = JSON.parse(readFileSync(fichier, 'utf8')), journal = Array.isArray(donnees) ? donnees : donnees.journal;
  const P = creerPartie(lireLieu('eveil'), { graine, journal }), vues = [];
  let joue = -1;
  for (let k = 0; k < 10; k++) {
    avancerPartie(P, ticInstant(k) - joue, { auDela: true }); joue = ticInstant(k);
    const pris = prendreTrame(P);
    vues.push(creerLecteur().lire(pris.buffer.slice(0)));
    rendreTrame(P, pris.buffer);
  }
  const r = {};
  for (const bruit of ['carre', 'disque']) {
    const b = toucherGraine(vues, creerAlea(1), { bruit });
    r[bruit] = { n: b.n, ouvre: b.ouvre, atteint: b.atteint, loupes: b.loupes,
      manques: b.echecs.filter(e => !e.atteint).map(e => ({ tic: vues[e.instant].tic, cible: e.cible, bx: +e.bx.toFixed(2), by: +e.by.toFixed(2) })) };
  }
  return r;
}

/** § 2.2 sur les trames de J1-01 : rapports distance du § 0 / distance d'écran, sur `tirages` cellules à chaque instant. */
export function distance(graine, { instants = 10, tirages = 1000 } = {}) {
  const donnees = JSON.parse(readFileSync(new URL(`./banc/journaux/eveil-g${graine}.json`, import.meta.url), 'utf8'));
  const journal = Array.isArray(donnees) ? donnees : donnees.journal;
  const P = creerPartie(lireLieu('eveil'), { graine, journal }), lecteur = creerLecteur(), monde = mondeDe(P);
  const f = monde.facteurLongueur;
  let fmin = Infinity, fmax = -Infinity;
  for (let e = 0; e < f.length; e++) { fmin = Math.min(fmin, f[e]); fmax = Math.max(fmax, f[e]); }
  const fin = donnees.issue?.tic ?? 2400, pas = Math.max(1, Math.floor(fin / instants)), alea = creerAlea(2026 + graine);
  const resultats = [];
  let ecran = null, calcul = null, bloque = null, sources = null, rmin = Infinity, rmax = -Infinity, hors = 0, total = 0;
  // la partie entière de J1-01 (au-delà de la victoire, comme l'arène l'enregistre), un instant tous les fin / instants tics
  for (let tic = 0; tic <= fin; tic++) {
    avancerPartie(P, 1, { auDela: true });
    for (let pris = prendreTrame(P); pris; pris = prendreTrame(P)) {
      const vue = lecteur.lire(pris.buffer);
      if (vue.tic > 0 && vue.tic % pas === 0) {
        const N = vue.N;
        ecran ??= new Int32Array(N); calcul ??= creerDistances(vue.W, vue.H); bloque ??= new Uint8Array(N); sources ??= new Int32Array(N);
        distancesCorps(vue, ecran);
        let ns = 0;
        for (let i = 0; i < N; i++) {
          bloque[i] = monde.mur[i] || (monde.proprio[i] !== 0 && monde.proprio[i] !== 1) ? 1 : 0;
          if (monde.proprio[i] === 1) sources[ns++] = i;
        }
        calcul.calculer(bloque, sources, ns, LOIN_LOGIQUE, f);
        const atteintes = [];
        for (let i = 0; i < N; i++) if (ecran[i] > 0 && ecran[i] < LOIN) atteintes.push(i);
        let a = Infinity, b = -Infinity, h = 0;
        for (let t = 0; t < tirages; t++) {
          const i = atteintes[alea.entier(atteintes.length)], d0 = calcul.dist[i], e = ecran[i], r = d0 / e;
          a = Math.min(a, r); b = Math.max(b, r);
          if (!(d0 >= 0.85 * e && d0 <= 1.15 * e)) h++;
        }
        rmin = Math.min(rmin, a); rmax = Math.max(rmax, b); hors += h; total += tirages;
        resultats.push({ tic: vue.tic, cellules: ns, atteintes: atteintes.length, rapportMin: +a.toFixed(4), rapportMax: +b.toFixed(4), hors: h });
      }
      rendreTrame(P, pris.buffer);
    }
  }
  return { graine, facteur: [+fmin.toFixed(4), +fmax.toFixed(4)], instants: resultats, rapportMin: +rmin.toFixed(4), rapportMax: +rmax.toFixed(4), hors, total, passe: hors === 0 };
}

function options(argv) {
  const o = {};
  for (let a = 0; a < argv.length; a++) {
    const v = argv[a];
    if (v === '--critere') o.critere = Number(argv[++a]);
    else if (v === '--graines') { const [g0, g1] = argv[++a].split('-').map(Number); o.graines = [g0, g1 ?? g0]; }
    else if (v === '--forme') o.forme = argv[++a];
    else if (v === '--sortie') o.sortie = argv[++a];
    else if (v === '--duree') o.duree = Number(argv[++a]);
    else if (v === '--passes') { const [g0, g1] = argv[++a].split('-').map(Number); o.passes = [g0, g1 ?? g0]; }
    else if (v === '--distance') o.distance = true;
    else if (v === '--instants') o.instants = Number(argv[++a]);
    else if (v === '--tirages') o.tirages = Number(argv[++a]);
    else if (v === '--agreger') { o.agreger = argv.slice(a + 1); break; }
    else throw new Error(`arene-ecran : option inconnue ${v}`);
  }
  return o;
}

function principal() {
  const o = options(process.argv.slice(2));
  if (o.agreger) { console.log(JSON.stringify(agreger(o.agreger), null, 1)); return; }
  if (o.passes) {
    for (let g = o.passes[0]; g <= o.passes[1]; g++) console.log(JSON.stringify(passes(g)));
    return;
  }
  if (o.distance) {
    const [g0, g1] = o.graines ?? [1, 1];
    for (let g = g0; g <= g1; g++) console.log(JSON.stringify(distance(g, { instants: o.instants ?? 10, tirages: o.tirages ?? 1000 })));
    return;
  }
  if (o.critere !== 11) throw new Error('arene-ecran : --critere 11, --passes, --distance ou --agreger');
  const [g0, g1] = o.graines ?? [1, 1];
  for (let g = g0; g <= g1; g++) {
    const l = partieEcran(g, { forme: o.forme ?? 'carre', duree: o.duree ?? DUREE });
    if (o.sortie) appendFileSync(o.sortie, JSON.stringify(l) + '\n');
    console.log(JSON.stringify({ graine: g, forme: l.forme, gagne: l.gagne, ticGagne: l.ticGagne, issue: l.issue, commandes: l.commandes, temps: l.temps }));
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) principal();
