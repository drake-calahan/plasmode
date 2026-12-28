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
// (J2, décision 90 d et e) L'automate à l'écran du J2 (la politique du Scripté de chaque lieu sur observer(), gestes
// bruités de ± 12 px par axe passés par controle.js, notions et aides du lieu seulement) :
//   node tools/arene-ecran.mjs --critere 36 --lieu detour|contact|lampe --graines 1-10 [--profil paysage|portrait] [--sortie f.jsonl]
//   node tools/arene-ecran.mjs --agreger36 f1.jsonl f2.jsonl …   (J2-36 : part de victoires par lieu, règle D13 au seuil 0,5)
//   node tools/arene-ecran.mjs --critere 60 --campagnes 1-5        (J2-60 : graineDuLieu(g, rang) des lieux 2 à 4, et Éveil)
// (J3, lot A1, rang 7 bis) Les options de l'arène de l'acte II, lues comme tools/arene.mjs : --lieu (les six lieux de
// l'acte II), --fermer <notion> (alias --ablation) avec son bras muni apparié, --critere lu en chaîne (« 36c », « 73c » ;
// une chaîne de chiffres seuls reste un nombre : 11, 36, 60). L'automate à l'écran d'un lieu de l'acte II est la politique
// de son Scripté sur observer() (partie 4 § 2.6), qui vient avec la tâche 4 de son lot : un lieu dont les données
// manquent est refusé « pas encore livré » avec son lot, un lieu chargeable sans politique écran l'est aussi, code 2,
// sans rien écrire. Une option inconnue est refusée (code 2).
//   node tools/arene-ecran.mjs --lieu <lieu de l'acte II> [--fermer <notion>] [--critere <chaîne>] [--graines a-b] …
import { readFileSync, appendFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { performance } from 'node:perf_hooks';
import { creerPartie, avancerPartie, prendreTrame, rendreTrame, soumettreJoueur, etatPartie, empreintePartie, mondeDe, choisirCarte } from '../src/jeu/partie.js';
import { disposition } from '../src/interface/hud.js';
import { goal } from '../src/logique/lieux/objectifs.js';
import { MERCI } from '../src/logique/traiter.js';
import { EVENEMENTS, RAISONS, EV_LARGEUR, EV_LIGNES } from '../src/interface/lecteur-trame.js';
import { lireLieu as lireLieuJ2 } from './automates/scriptes.mjs';
import { LIEUX_ACTE_I, graineDuLieu } from '../src/jeu/campagne.js';
import { creerLecteur } from '../src/interface/lecteur-trame.js';
import { creerControle } from '../src/interface/controle.js';
import { creerCamera, redimensionner, poserBoite } from '../src/interface/camera.js';
import { creerAutomateEcran } from '../src/interface/automates/ecran.js';
import { distancesCorps, LOIN } from '../src/interface/vue-ecran.js';
import { creerDistances, LOIN as LOIN_LOGIQUE } from '../src/logique/distances.js';
import { creerAlea } from '../src/logique/alea.js';
import { lireLieu, regleD13 } from './arene.mjs';
import { RefusArene, enteteActe2, lireLieuActe2, LOT_DU_LIEU } from './arene-acte2.mjs';
import { LIEUX_ACTE_II } from '../src/jeu/campagne.js';
import { NOMS_NOTIONS } from '../src/logique/lieux/charger.js';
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

/** Les profils d'écran du J2 (§ 1 : le téléphone cible au paysage et au portrait). */
export const PROFILS_J2 = Object.freeze({ paysage: [823, 707], portrait: [369, 905], souris: [1280, 720] });

/**
 * (J2, J2-36) Une partie d'un lieu du J2 (ou d'Éveil) jouée par l'automate à l'écran : la caméra de la page au profil
 * donné, le contrôle du J2 avec les notions et les aides du lieu, l'automate sur observer() et ses gestes bruités. La
 * pioche (La lampe) se choisit par la carte et [Prendre]. Rend l'issue, le tic de victoire, les commandes décidées, jouées
 * et soumises par type, les refus « notion fermée », la pioche, le temps de calcul.
 */
export function partieEcranJ2(nom, graine, { profil = 'paysage', forme = 'carre', duree = null, bruit = 12, genre = null, decider = null, suivre = null, voir = null, source = null } = {}) {
  // (sprint S1, lot S1-1a) `source` : les données du lieu à jouer à la place du fichier livré (tools/sondes/usure-s1.mjs)
  const t0 = performance.now();
  const lieu = source ?? lireLieuJ2(nom), P = creerPartie(lieu, { graine }), lecteur = creerLecteur(), [L, Hh] = PROFILS_J2[profil];
  const j2 = nom !== 'eveil', notions = j2 ? [...lieu.notions, ...(lieu.aides || [])] : ['appel'];
  const camera = creerCamera({ largeur: lieu.largeur, hauteur: lieu.hauteur }), boite = lieu.murs.boiteRonde;
  redimensionner(camera, L, Hh, disposition(L, Hh, { j2 }).marges); poserBoite(camera, { cx: boite.cx, cy: boite.cy, rayon: boite.rayon });
  const soumises = {}, refus = { notion: 0, autres: 0 };
  let ticGagne = null, pioche = null;
  const soumettre = c => {
    soumises[c.type] = (soumises[c.type] ?? 0) + 1;
    if (c.type === 'pioche') { pioche = c.carte; choisirCarte(P, { carte: c.carte }); } else soumettreJoueur(P, c);
  };
  const controle = creerControle({ camera, soumettre, notions, actes: lieu.actes ?? [] });
  // (lot V1, décision 148 a) `decider` : une autre politique que celle du lieu, jouée par ses gestes (parGestes) ; `suivre(P)` :
  // appelé après chaque tic, pour une sonde qui relève l'état (tools/sondes/merci-contact-v1.mjs) ; `voir(vue)` : chaque vue
  // lue, avant que le contrôle et l'automate la reçoivent (essais du lot V1, tests/victoires-v1.test.mjs)
  const automate = creerAutomateEcran({ controle, camera, graine, bruit, forme, notions, lieu: nom, genre: genre ?? (profil === 'souris' ? 'souris' : 'doigt'), ...(decider !== null ? { decider, parGestes: true } : {}) });
  const fin = duree ?? lieu.fin + MERCI.duree + 60;   // (décision 262 : une merci ouverte à 0:00 retient la fin, jusqu'à sa propre fin)
  for (let tic = 0; tic < fin; tic++) {
    const e = etatPartie(P);
    if (e.etat !== 'enCours' && !e.pioche) break;
    avancerPartie(P, 1);
    if (suivre !== null) suivre(P);
    for (let pris = prendreTrame(P); pris; pris = prendreTrame(P)) {
      const vue = lecteur.lire(pris.buffer), E = vue.evenements;
      for (let r = 0; r < EV_LIGNES; r++) {
        const b = r * EV_LARGEUR;
        if (E[b] === EVENEMENTS.lieuGagne && ticGagne === null) ticGagne = vue.tic;
        if (E[b] === EVENEMENTS.refus) { if (E[b + 2] === RAISONS.notionFermee) refus.notion++; else refus.autres++; }
      }
      if (voir !== null) voir(vue);
      controle.trame(vue); automate.trame(vue);
      rendreTrame(P, pris.buffer);
    }
    if (etatPartie(P).pioche && pioche !== null) break;
  }
  const issue = etatPartie(P), b = automate.bilan();
  return { critere: 36, lieu: nom, automate: 'ecran', profil, forme, graine, issue: { etat: issue.etat, cause: issue.cause ?? null, tic: issue.tic },
    gagne: issue.etat === 'gagne', ticGagne, decidees: b.decidees, jouees: b.jouees, manques: b.manques.length, manquees: b.manques, coupes: b.coupes, soumises, refus, pioche,
    cellules: mondeDe(P).organismes[1].n, avancement: goal(mondeDe(P), 1).avancement, empreinte: empreintePartie(P), temps: Math.round(performance.now() - t0) };
}

/** (J2-36) Réunit des lignes .jsonl du critère 36 : par lieu (et profil), part de victoires et règle D13 au seuil 0,5. */
export function agreger36(fichiers) {
  return agreger36Lignes(fichiers.flatMap(f => readFileSync(f, 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l))));
}
/** (J2-36) La même agrégation sur des lignes déjà lues (tools/arene.mjs --agreger, batteries du J3). */
export function agreger36Lignes(toutes) {
  const lignes = toutes.filter(l => l.critere === 36);
  const groupes = {};
  for (const l of lignes) (groupes[`${l.lieu} ${l.profil}`] ??= new Map()).set(l.graine, l);
  return Object.entries(groupes).map(([cle, m]) => {
    const v = [...m.values()].sort((a, b) => a.graine - b.graine), k = v.filter(l => l.gagne).length;
    const dix = v.filter(l => l.graine >= 1 && l.graine <= 10);
    return { cle, parties: v.length, graines: [v[0]?.graine, v.at(-1)?.graine], victoires: k, part: +(k / v.length).toFixed(3), d13: regleD13(k, v.length, 0.5),
      gardeFou: { graines: dix.length, victoires: dix.filter(l => l.gagne).length },
      perdues: v.filter(l => !l.gagne).map(l => [l.graine, l.issue.cause ?? l.issue.etat]),
      manques: v.reduce((a, l) => a + l.manques, 0), refusNotion: v.reduce((a, l) => a + l.refus.notion, 0), temps: v.reduce((a, l) => a + l.temps, 0) };
  });
}

/**
 * (J2-60, vérification d'arène) La campagne de graine `g` jouée lieu par lieu par l'automate à l'écran : chaque lieu à sa
 * graine de campagne graineDuLieu(g, rang) (Éveil au rang 0), seul (sans l'état porté). Rend les issues par lieu.
 */
export function campagneEcran(g, options = {}) {
  return LIEUX_ACTE_I.map((nom, rang) => {
    const graine = graineDuLieu(g, rang), r = partieEcranJ2(nom, graine, options);
    return { campagne: g, rang, lieu: nom, graine, gagne: r.gagne, ticGagne: r.ticGagne, issue: r.issue, manques: r.manques, pioche: r.pioche };
  });
}

/** Réunit des lignes .jsonl de J1-11 : par forme, part de victoires et règle D13 (max 240). */
export function agreger(fichiers) {
  return agregerLignes(fichiers.flatMap(f => readFileSync(f, 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l))));
}
/** (J1-11) La même agrégation sur des lignes déjà lues (tools/arene.mjs --agreger, batteries du J3). */
export function agregerLignes(lignes) {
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

// la valeur de l'option `nom` (refus si elle manque)
function valeur(argv, a, nom) {
  const v = argv[a];
  if (v === undefined || v.startsWith('--')) throw new RefusArene(`arene-ecran : ${nom} attend une valeur`);
  return v;
}

/**
 * Lit les options de la ligne de commande ; RefusArene pour une option, un lieu, une notion ou un critère inconnus (lot
 * A1 du J3 : --critere en chaîne, à e28af5e lu par Number ; --lieu des lieux de l'acte I et de l'acte II ; --fermer et
 * son alias --ablation, sur un lieu de l'acte II).
 */
export function lireOptions(argv) {
  const o = {};
  for (let a = 0; a < argv.length; a++) {
    const v = argv[a];
    if (v === '--critere') {
      const c = valeur(argv, ++a, v);
      if (!/^\d+[a-z]*$/.test(c)) throw new RefusArene(`arene-ecran : critère « ${c} » illisible (11, 36, 60, ou un critère du J3 avec son bras : 36c, 73c)`);
      o.critereTexte = c; o.critere = /^\d+$/.test(c) ? Number(c) : c;
    }
    else if (v === '--fermer' || v === '--ablation') {
      const n = valeur(argv, ++a, v);
      if (!NOMS_NOTIONS.includes(n)) throw new RefusArene(`arene-ecran : ${v} ${n} : notion inconnue`);
      if (o.fermer !== undefined && o.fermer !== n) throw new RefusArene('arene-ecran : une seule notion fermée à la fois');
      o.fermer = n;
    }
    else if (v === '--graines') { const [g0, g1] = argv[++a].split('-').map(Number); o.graines = [g0, g1 ?? g0]; }
    else if (v === '--forme') o.forme = argv[++a];
    else if (v === '--sortie') o.sortie = argv[++a];
    else if (v === '--duree') o.duree = Number(argv[++a]);
    else if (v === '--passes') { const [g0, g1] = argv[++a].split('-').map(Number); o.passes = [g0, g1 ?? g0]; }
    else if (v === '--distance') o.distance = true;
    else if (v === '--instants') o.instants = Number(argv[++a]);
    else if (v === '--tirages') o.tirages = Number(argv[++a]);
    else if (v === '--agreger') { o.agreger = argv.slice(a + 1); break; }
    else if (v === '--agreger36') { o.agreger36 = argv.slice(a + 1); break; }
    else if (v === '--lieu') {
      o.lieu = valeur(argv, ++a, v);
      if (!LIEUX_ACTE_I.includes(o.lieu) && !LIEUX_ACTE_II.includes(o.lieu)) throw new RefusArene(`arene-ecran : lieu « ${o.lieu} » inconnu (${[...LIEUX_ACTE_I, ...LIEUX_ACTE_II].join(', ')})`);
    }
    else if (v === '--profil') o.profil = argv[++a];
    else if (v === '--campagnes') { const [g0, g1] = argv[++a].split('-').map(Number); o.campagnes = [g0, g1 ?? g0]; }
    else throw new RefusArene(`arene-ecran : option inconnue ${v}`);
  }
  if (o.fermer !== undefined && !LIEUX_ACTE_II.includes(o.lieu)) throw new RefusArene(`arene-ecran : --fermer ${o.fermer} se joue sur un lieu de l'acte II (--lieu ${LIEUX_ACTE_II.join('|')})`);
  return o;
}

/** La ligne d'en-tête JSONL de l'automate à l'écran sur un lieu de l'acte II (lot A1) pour les options lues `o`. */
export const entete = o => enteteActe2({ ...o, automate: 'ecran' }, 'arene-ecran');

/**
 * Lot A1 : l'automate à l'écran sur un lieu de l'acte II. Refus (RefusArene) tant que le lieu n'a pas ses données, puis
 * tant qu'il n'a pas de politique écran (tâche 4 de son lot) : aucun ne l'a au lot A1.
 */
export function verifierLieuEcran(lieu) {
  lireLieuActe2(lieu);
  throw new RefusArene(`arene-ecran : le lieu « ${lieu} » n'a pas encore d'automate à l'écran : sa politique écran vient de la tâche 4 du lot ${LOT_DU_LIEU[lieu]}`);
}

function principal() {
  const o = lireOptions(process.argv.slice(2));
  if (LIEUX_ACTE_II.includes(o.lieu)) verifierLieuEcran(o.lieu);
  if (o.agreger) { console.log(JSON.stringify(agreger(o.agreger), null, 1)); return; }
  if (o.agreger36) { console.log(JSON.stringify(agreger36(o.agreger36), null, 1)); return; }
  if (o.critere === 36) {
    const [g0, g1] = o.graines ?? [1, 1];
    for (let g = g0; g <= g1; g++) {
      const l = partieEcranJ2(o.lieu ?? 'detour', g, { profil: o.profil ?? 'paysage', forme: o.forme ?? 'carre', duree: o.duree ?? null });
      if (o.sortie) appendFileSync(o.sortie, JSON.stringify(l) + '\n');
      console.log(JSON.stringify({ lieu: l.lieu, graine: g, gagne: l.gagne, ticGagne: l.ticGagne, issue: l.issue, decidees: l.decidees, jouees: l.jouees, manques: l.manques, refus: l.refus, pioche: l.pioche, temps: l.temps }));
    }
    return;
  }
  if (o.critere === 60) {
    const [g0, g1] = o.campagnes ?? [1, 1];
    for (let g = g0; g <= g1; g++) {
      const r = campagneEcran(g, { profil: o.profil ?? 'paysage' });
      if (o.sortie) appendFileSync(o.sortie, JSON.stringify({ critere: 60, campagne: g, lieux: r }) + '\n');
      console.log(JSON.stringify({ campagne: g, gagnee: r.every(l => l.gagne), lieux: r.map(l => [l.lieu, l.graine, l.gagne ? 'gagne' : (l.issue.cause ?? l.issue.etat)]) }));
    }
    return;
  }
  if (o.passes) {
    for (let g = o.passes[0]; g <= o.passes[1]; g++) console.log(JSON.stringify(passes(g)));
    return;
  }
  if (o.distance) {
    const [g0, g1] = o.graines ?? [1, 1];
    for (let g = g0; g <= g1; g++) console.log(JSON.stringify(distance(g, { instants: o.instants ?? 10, tirages: o.tirages ?? 1000 })));
    return;
  }
  if (o.critere !== 11) throw new Error('arene-ecran : --critere 11, 36 ou 60, --passes, --distance, --agreger ou --agreger36');
  const [g0, g1] = o.graines ?? [1, 1];
  for (let g = g0; g <= g1; g++) {
    const l = partieEcran(g, { forme: o.forme ?? 'carre', duree: o.duree ?? DUREE });
    if (o.sortie) appendFileSync(o.sortie, JSON.stringify(l) + '\n');
    console.log(JSON.stringify({ graine: g, forme: l.forme, gagne: l.gagne, ticGagne: l.ticGagne, issue: l.issue, commandes: l.commandes, temps: l.temps }));
  }
}

// (lot A1) un refus d'usage s'écrit sans pile, code 2
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  try { principal(); } catch (e) { if (e instanceof RefusArene) { console.error(e.message); process.exit(2); } throw e; }
}
