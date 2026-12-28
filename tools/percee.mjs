// PLASMODE v2 — mesure de J2-02 a, la percée (cahier du jalon 2, § 2.3, J2-02 a ; repli « Contact » du § 2.4 : r0 puis kC
// par pas de 10 %), et grille de la décision 55 (échelle de la perte du contact). Scène contact, Morsure du corps 1 dès le
// tic 0 (morsure [1, morsure2]), b = 0,15, 1 200 tics par graine. **Choix** de définition du cahier : x0 est le plus petit x
// du corps 2 au tic du premier contact (une cellule du corps 1 voisine d'une cellule du corps 2) ; la percée est le premier
// tic où une cellule du corps 1 a x ≥ x0 + 5. La durée se compte en pouls (60 tics) du premier contact à la percée ; une
// graine sans percée en 1 200 tics est comptée à part. Décision 63 (§ 0.11) : chaque mesure joue la scène avec l'Appel de
// l'attaquante au-delà du front (option attaque de sceneContact, OPTIONS_MESURE ci-dessous) : (45, 10) pour le corps 1
// (percée, J2-01 d), (14, 10) pour le corps 2 (J2-01 c) ; J2-01 d tient sa veine à 400 (tenirVeine), comme son essai. Seuil du cahier : moyenne dans [5 ; 15] pouls à parois égales ; avec
// --paroi2 1.5, au moins 1,5 fois celle des parois égales. Mesure sans temps (aucun verdict de temps).
//
//   node tools/percee.mjs [--paroi2 1] [--morsure2 0] [--r0 1] [--kC 0.1] [--force 0] [--graines 1-20] [--tics 1200] [--json]
//   node tools/percee.mjs --grille --points "r0,kC[,force];…" [--graines 1-20] [--essais]
//
// Décision 68 (§ 0.12) : chaque mesure se joue dans le couloir de murs (option couloir de sceneContact : murs aux lignes
// y ≤ 7 et y ≥ 13, la défenseuse tient un Appel renouvelé au-delà de son front) ; J2-01 c et d tiennent leur veine jusqu'au
// front (option veineFront), et J2-01 d compte la veine de la colonne du premier contact (front du corps 2 sur y = 10) à
// x = 54. La grille de la décision 55 (GRILLE_D55, --grille-d55) se rejoue, puis son extension dans la même forme
// (GRILLE_D68, --grille-d68 : r0 de 1 à 0,1, kC de 0,1 à 3, mordant 2, 5 et 10).
//
//   node tools/percee.mjs --grille --grille-d55 | --grille-d68 [--de N] [--a N] [--essais]
//
// Décision 71 (§ 0.13) : la perte se divise par la paroi (REGLAGE_CONTACT.paroiPerte, l'exposant : 1, puis 2 si rien ne
// tient le rapport 1,5) ; grilles GRILLE_D71 et GRILLE_D71_PAROI2 (r0 ∈ {0,1 ; 0,2 ; 0,5}, kC ∈ {0,5 ; 0,667 ; 1},
// mordant ∈ {1 ; 2 ; 4}) ; départage choisirPoint : parmi les points qui tiennent, le plus proche du point 24 de la
// décision 68. Les points des grilles d55 et d68 se rejouent sous la forme d'avant (paroiPerte 0). Les essais J2-01 a à f
// rejoués à un point comparent désormais le champ 21 au kC et à l'exposant en jeu (J2-01 f refondu) : plus d'échec par
// construction. Hors grille, les valeurs par défaut sont celles du jeu (REGLAGE_CONTACT).
//
//   node tools/percee.mjs --grille --grille-d71 | --grille-d71-paroi2 [--de N] [--a N] [--essais]
//   node tools/percee.mjs [--paroiPerte e] …
//
// --r0, --kC, --force, --mordant, --paroiPerte : les valeurs du repli et des grilles (REGLAGE_CONTACT de contact.js),
// celles du jeu par défaut.
// --appel1 X : diagnostic hors cahier (décision 55, rapport du lot 0a) : l'Appel du tic 0 du corps 1 vise (X, 10) au lieu
// de (29, 10) ; jamais pour juger J2-02 a.
// --grille : pour chaque point de --points, une ligne JSON : J2-02 a à parois égales et à paroi 2 = 1,5 (percées, moyenne,
// graines sans percée) ; J2-01 c mesuré comme son essai (graine 1, veine de 900 tenue, Morsure du corps 2 : cellules du
// bord perdues en 10 pouls après le premier contact, seuil ≥ 10) ; J2-01 d mesuré comme son essai refondu par la décision
// 55 (graine 1, veine de 400 posée au tic 0, Morsure du corps 1 : cellules de la veine imposée, y = 10, x de 35 à 54,
// perdues en 20 pouls, seuil 0, et au moins un tic où une cellule de cette veine est au contact), avec le nombre de tics où une cellule de cette veine est au contact et son calibre au
// premier contact ; avec --essais, l'issue des essais J2-01 a à f de tests/contact.test.mjs rejoués à ce point
// (tools/reglage-contact.mjs ; jusqu'à la décision 71, J2-01 f comparait à CONTACT.kC, la constante du cahier, et tombait
// par construction à un autre kC ; il compare désormais au kC et à l'exposant en jeu). « tient » : J2-01 c et d à leur seuil, toutes les graines percent dans les deux batteries, moyenne à parois égales
// dans [5 ; 15] et rapport ≥ 1,5 (**Choix** de ce relevé : une graine sans percée en 1 200 tics fait manquer J2-02 a).

import { avancer } from '../src/logique/monde.js';
import { sceneContact } from '../src/logique/scenes.js';
import { REGLAGE_CONTACT } from '../src/logique/contact.js';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

function lireArgs(argv) {
  const a = { paroi2: 1, morsure2: 0, r0: REGLAGE_CONTACT.r0, kC: REGLAGE_CONTACT.kC, force: REGLAGE_CONTACT.force, mordant: REGLAGE_CONTACT.mordant, paroiPerte: REGLAGE_CONTACT.paroiPerte, souche2: 2, graines: '1-20', tics: 1200, json: false,
    appel1: null, grille: false, points: null, essais: false, de: 0, a: Infinity };
  for (let k = 0; k < argv.length; k++) {
    const n = argv[k];
    if (n === '--json') { a.json = true; continue; }
    if (n === '--grille') { a.grille = true; continue; }
    if (n === '--essais') { a.essais = true; continue; }
    if (n === '--appel1') { a.appel1 = +argv[++k]; continue; }
    if (n === '--points') { a.points = argv[++k]; continue; }
    if (n === '--grille-d55') { a.points = GRILLE_D55; continue; }
    if (n === '--grille-d68') { a.points = GRILLE_D68; continue; }
    if (n === '--grille-d71') { a.points = GRILLE_D71; continue; }
    if (n === '--grille-d71-paroi2') { a.points = GRILLE_D71_PAROI2; continue; }
    if (n === '--paroiPerte') { a.paroiPerte = +argv[++k]; continue; }
    if (n === '--de') { a.de = +argv[++k]; continue; }
    if (n === '--a') { a.a = +argv[++k]; continue; }
    if (n === '--mordant') { a.mordant = +argv[++k]; continue; }
    const v = argv[++k];
    if (n === '--paroi2') a.paroi2 = +v; else if (n === '--morsure2') a.morsure2 = +v; else if (n === '--r0') a.r0 = +v;
    else if (n === '--kC') a.kC = +v; else if (n === '--force') a.force = +v; else if (n === '--souche2') a.souche2 = +v; else if (n === '--graines') a.graines = v; else if (n === '--tics') a.tics = +v;
    else throw new RangeError(`percee.mjs : option inconnue ${n}`);
  }
  return a;
}

function graines(texte) {
  if (texte.includes('-')) { const [g0, g1] = texte.split('-').map(Number); const r = []; for (let g = g0; g <= g1; g++) r.push(g); return r; }
  return texte.split(',').map(Number);
}

/**
 * Le montage de chaque mesure (décisions 63 et 68 du cahier du jalon 2) : l'attaquante appelle au-delà du front (option
 * attaque de sceneContact), dans le couloir de murs où la défenseuse tient son Appel (option couloir) ; J2-01 c et d
 * tiennent leur veine jusqu'au front (veineFront) ; comme les essais J2-01 c et J2-01 d de tests/contact.test.mjs.
 */
export const OPTIONS_MESURE = Object.freeze({
  percee: Object.freeze({ attaque: 1, morsure: Object.freeze([1, 0]), couloir: true }),
  frontVeine: Object.freeze({ graine: 1, veine: 900, tenirVeine: true, veineFront: true, morsure: Object.freeze([0, 1]), attaque: 2, couloir: true }),
  tronc: Object.freeze({ graine: 1, veine: 400, tenirVeine: true, veineFront: true, morsure: Object.freeze([1, 0]), attaque: 1, couloir: true }),
});

/**
 * Un point de grille « r0,kC[,force[,mordant[,paroiPerte]]] » → { r0, kC, force, mordant[, paroiPerte] } (force 0 et
 * mordant 1 par défaut ; paroiPerte, l'exposant de la paroi qui divise la perte, décision 71, seulement s'il est donné).
 */
export function lirePoint(texte) {
  const [r0, kC, force = 0, mordant = 1, paroiPerte] = texte.split(',').map(Number);
  return paroiPerte === undefined ? { r0, kC, force, mordant } : { r0, kC, force, mordant, paroiPerte };
}

/** L'exposant de la paroi qui divise la perte à ce point : le sien, sinon 0 (la forme d'avant, des grilles d55 et d68). */
export function exposantParoi(point) { return point.paroiPerte === undefined ? 0 : point.paroiPerte; }

/** La grille de la décision 55 (49 points, rapport du lot 0a du 08/12), mordant 1. */
export const GRILLE_D55 = Object.freeze([
  ...[1, 0.5, 0.2, 0.1, 0].flatMap(r0 => [0.1, 0.2, 0.5, 0.667, 1, 2, 5, 1e9].map(kC => ({ r0, kC, force: 0, mordant: 1 }))),
  ...[1, 0.2, 0].flatMap(r0 => [0.667, 5, 1e9].map(kC => ({ r0, kC, force: 2, mordant: 1 }))),
].map(Object.freeze));

/** Son extension par la décision 68, dans la même forme : r0 de 1 à 0,1, kC de 0,1 à 3, mordant 2, 5 et 10, force 0. */
export const GRILLE_D68 = Object.freeze([2, 5, 10].flatMap(mordant => [1, 0.5, 0.2, 0.1].flatMap(r0 =>
  [0.1, 0.2, 0.5, 0.667, 1, 2, 3].map(kC => Object.freeze({ r0, kC, force: 0, mordant })))));

/**
 * La grille de la décision 71 (§ 0.13), sur la forme divisée par la paroi (paroiPerte 1) : r0 ∈ {0,1 ; 0,2 ; 0,5},
 * kC ∈ {0,5 ; 0,667 ; 1}, mordant ∈ {1 ; 2 ; 4}, force 0 ; puis la même sur la forme divisée par paroi² (paroiPerte 2).
 */
const pointsD71 = e => Object.freeze([0.1, 0.2, 0.5].flatMap(r0 => [0.5, 0.667, 1].flatMap(kC =>
  [1, 2, 4].map(mordant => Object.freeze({ r0, kC, force: 0, mordant, paroiPerte: e })))));
export const GRILLE_D71 = pointsD71(1);
export const GRILLE_D71_PAROI2 = pointsD71(2);

/** Le point 24 de la décision 68, celui du départage de la décision 71. */
export const POINT_D68_24 = Object.freeze({ r0: 0.1, kC: 0.667, mordant: 2 });
/**
 * La distance d'un point au point 24 de la décision 68 : **Choix** (au directeur ; la décision dit « la plus proche » sans
 * mesure) la somme des |ln| des rapports de r0, kC et mordant (les grilles sont géométriques).
 */
export function distanceD68(p) {
  const q = POINT_D68_24;
  return Math.abs(Math.log(p.r0 / q.r0)) + Math.abs(Math.log(p.kC / q.kC)) + Math.abs(Math.log(p.mordant / q.mordant));
}
/**
 * Le point adopté parmi des lignes de grille (décision 71) : ceux qui tiennent J2-02 a, J2-01 c et d (verdict) et dont
 * les essais J2-01 a à f passent ; le plus proche du point 24 de la décision 68 (le premier, à distance égale) ; null si
 * aucun ne tient.
 */
export function choisirPoint(lignes) {
  let meilleur = null, dm = Infinity;
  for (const l of lignes) {
    const t = l.tient, e = l.essais || {};
    if (!(t && t.J2_02a && t.c && t.d)) continue;
    if (!['a', 'b', 'c', 'd', 'e', 'f'].every(k => e[k] === true)) continue;
    const d = distanceD68(l);
    if (d < dm) { dm = d; meilleur = l; }
  }
  return meilleur;
}

/** Une partie : { graine, t0, x0, tp, pouls (ou null), mortes1, mortes2, appel1 (la cible de l'épingle du corps 1 au tic 1) }. */
export function mesurerPercee(graine, { paroi2 = 1, morsure2 = 0, souche2 = 2, tics = 1200, appel1 = null } = {}) {
  const P = OPTIONS_MESURE.percee;
  const { monde, orgs } = sceneContact({ graine, paroi: [1, paroi2], morsure: [P.morsure[0], morsure2], souche2, attaque: P.attaque, couloir: P.couloir, bruitLongueur: 0.15 });
  // (diagnostic hors cahier : l'Appel du corps 1, la première commande en attente, vise (appel1, 10))
  if (appel1 !== null) monde.attente[0].x = appel1;
  const L = monde.L, [a, b] = orgs;
  const xMin = org => { let v = Infinity; for (let s = 0; s < org.n; s++) v = Math.min(v, org.liste[s] % L); return v; };
  const xMax = org => { let v = -1; for (let s = 0; s < org.n; s++) v = Math.max(v, org.liste[s] % L); return v; };
  const touche = () => {
    for (let s = 0; s < a.n; s++) { const i = a.liste[s]; for (let d = 0; d < 8; d++) if (monde.proprio[i + monde.voisin[d]] === b.id) return true; }
    return false;
  };
  let t0 = -1, x0 = 0, tp = -1, cible1 = null;
  while (monde.tic < tics) {
    avancer(monde); monde.evenements.length = 0;
    if (cible1 === null) { const e = a.etat.intentions[0]; cible1 = e ? [e.x, e.y] : []; }
    if (t0 < 0 && touche()) { t0 = monde.tic; x0 = xMin(b); }
    if (t0 >= 0 && xMax(a) >= x0 + 5) { tp = monde.tic; break; }
  }
  return { graine, t0, x0, tp, pouls: tp >= 0 ? (tp - t0) / 60 : null, mortes1: a.etatJ2.contact.mortes, mortes2: b.etatJ2.contact.mortes, appel1: cible1 };
}

/** Les deux corps se touchent-ils (une cellule du corps 1 voisine d'une cellule du corps 2) ? */
function touchent(monde, a) {
  for (let s = 0; s < a.n; s++) { const i = a.liste[s]; for (let d = 0; d < 8; d++) if (monde.proprio[i + monde.voisin[d]] === 2) return true; }
  return false;
}

/** Cellules de `org` mortes aux pas de contact (étape contacts) depuis le tic t0, parmi celles que `filtre` retient. */
function suivrePertes(monde, org, filtre) {
  const x = monde.etapes.find(e => e.nom === 'contacts'), f = x.fonction, pertes = [];
  x.fonction = m => {
    const avant = []; for (let a = 0; a < org.n; a++) if (filtre(org.liste[a])) avant.push(org.liste[a]);
    f(m);
    pertes.push({ tic: m.tic, n: avant.filter(i => m.proprio[i] !== org.id).length });
  };
  return pertes;
}

/** J2-01 c, comme son essai : cellules du bord capillaire (corps 1) perdues en 10 pouls après le premier contact. */
export function mesurerFrontVeine(graine = 1, options = OPTIONS_MESURE.frontVeine) {
  const { monde, orgs } = sceneContact({ ...options, graine });
  const pertes = suivrePertes(monde, orgs[0], () => true);
  while (!touchent(monde, orgs[0])) { avancer(monde); monde.evenements.length = 0; if (monde.tic >= 1200) return { t0: -1, perdues: 0 }; }
  const t0 = monde.tic;
  while (monde.tic < t0 + 600) { avancer(monde); monde.evenements.length = 0; }
  return { t0, perdues: pertes.filter(p => p.tic >= t0).reduce((s, p) => s + p.n, 0) };
}

/**
 * J2-01 d, comme son essai refondu (décisions 55 et 68) : cellules de la veine imposée (y = 10, de xV à 54 ; xV : avec
 * veineFront, le front du corps 2 sur y = 10 au premier contact, la colonne du premier contact ; sinon 35) du corps 2
 * perdues en 20 pouls après le premier contact ; et les pas où l'une d'elles est au contact (champ 21), le calibre de la
 * veine au premier contact (min et max des arêtes vers l'est tenues par le corps 2), le plus grand x du corps 1.
 */
export function mesurerTronc(graine = 1, options = OPTIONS_MESURE.tronc) {
  const { monde, orgs } = sceneContact({ ...options, graine });
  const L = monde.L; let xV = 35;
  const veine = i => ((i / L) | 0) === 10 && i % L >= xV && i % L <= 54;
  const pertes = suivrePertes(monde, orgs[1], veine);
  while (!touchent(monde, orgs[0])) { avancer(monde); monde.evenements.length = 0; if (monde.tic >= 1200) return { t0: -1, perdues: 0 }; }
  const t0 = monde.tic;
  if (options.veineFront) for (let x = 1; x < L - 1; x++) if (monde.proprio[10 * L + x] === 2) { xV = x; break; }
  let Dmin = Infinity, Dmax = 0, pasVeine = 0, xMax1 = 0;
  for (let x = xV; x < 54; x++) { const i = 10 * L + x; if (monde.proprio[i] === 2 && monde.proprio[i + 1] === 2) { Dmin = Math.min(Dmin, monde.D[4 * i]); Dmax = Math.max(Dmax, monde.D[4 * i]); } }
  while (monde.tic < t0 + 1200) {
    avancer(monde); monde.evenements.length = 0;
    for (let s = 0; s < orgs[0].n; s++) xMax1 = Math.max(xMax1, orgs[0].liste[s] % L);
    // (les tics où une cellule de la veine est au contact, comptés comme l'essai J2-01 d : à chaque tic, champ 21 non nul)
    { let v = 0; for (let x = xV; x <= 54; x++) if (monde.contactN[10 * L + x] !== 0 && monde.proprio[10 * L + x] === 2) v = 1; pasVeine += v; }
  }
  return { t0, xV, perdues: pertes.filter(p => p.tic >= t0).reduce((s, p) => s + p.n, 0), pasVeine, Dcontact: [Math.round(Dmin), Math.round(Dmax)], xMax1 };
}

/** Une batterie de percée : { percees, moyenne, sans }. */
function batterie(gs, options) {
  const res = gs.map(g => mesurerPercee(g, options));
  const p = res.filter(r => r.pouls !== null), moy = p.length ? p.reduce((s, r) => s + r.pouls, 0) / p.length : null;
  return { percees: p.length, moyenne: moy === null ? null : Math.round(moy * 100) / 100, sansPercee: res.length - p.length, sansContact: res.filter(r => r.t0 < 0).length };
}

/**
 * Le verdict « tient » d'un point de la grille : J2-02 a (toutes les graines percent dans les deux batteries, moyenne à
 * parois égales de 5 à 15 pouls, chitine au moins 1,5 fois plus longue), J2-01 c (au moins 10 cellules du bord perdues) et
 * J2-01 d comme son essai (contact établi, aucune cellule de la veine imposée perdue, au moins un tic au contact).
 */
export function verdict(egales, chitine, c, d) {
  const J2_02a = egales.sansPercee === 0 && chitine.sansPercee === 0 && egales.moyenne >= 5 && egales.moyenne <= 15 && chitine.moyenne >= 1.5 * egales.moyenne;
  return { J2_02a, c: c.perdues >= 10, d: d.t0 >= 0 && d.perdues === 0 && d.pasVeine >= 1 };
}

/** Les essais J2-01 a à f rejoués au point (r0, kC, force, mordant, paroiPerte), par le préchargement tools/reglage-contact.mjs. */
function essais(r0, kC, force, mordant, paroiPerte) {
  const racine = fileURLToPath(new URL('..', import.meta.url));
  let sortie;
  try {
    sortie = execFileSync(process.execPath, ['--import', './tools/reglage-contact.mjs', '--test', '--test-reporter=tap', '--test-name-pattern=^J2-01 [a-f] :', 'tests/contact.test.mjs'],
      { cwd: racine, env: { ...process.env, PLASMODE_CONTACT: `${r0},${kC},${force},${mordant},${paroiPerte}` }, encoding: 'utf8' });
  } catch (e) { sortie = e.stdout || ''; }
  const issue = {};
  for (const l of sortie.split('\n')) { const m = /^(not ok|ok) \d+ - J2-01 ([a-f]) :/.exec(l); if (m) issue[m[2]] = m[1] === 'ok'; }
  return issue;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const args = lireArgs(process.argv.slice(2));
  if (args.grille) {
    if (!args.points) throw new RangeError('percee.mjs : --grille sans --points');
    const gs = graines(args.graines);
    const points = typeof args.points === 'string' ? args.points.split(';').map(lirePoint) : args.points;
    for (let p = 0; p < points.length; p++) {
      if (p < args.de || p >= args.a) continue;
      const { r0, kC, force, mordant } = points[p], paroiPerte = exposantParoi(points[p]);
      REGLAGE_CONTACT.r0 = r0; REGLAGE_CONTACT.kC = kC; REGLAGE_CONTACT.force = force; REGLAGE_CONTACT.mordant = mordant; REGLAGE_CONTACT.paroiPerte = paroiPerte;
      const egales = batterie(gs, { ...args, paroi2: 1 }), chitine = batterie(gs, { ...args, paroi2: 1.5 });
      const c = mesurerFrontVeine(1), d = mesurerTronc(1);
      const ligne = { point: p, r0, kC, force, mordant, paroiPerte, egales, chitine, c, d, tient: verdict(egales, chitine, c, d) };
      if (args.essais) ligne.essais = essais(r0, kC, force, mordant, paroiPerte);
      console.log(JSON.stringify(ligne));
    }
  } else {
    REGLAGE_CONTACT.r0 = args.r0; REGLAGE_CONTACT.kC = args.kC; REGLAGE_CONTACT.force = args.force; REGLAGE_CONTACT.mordant = args.mordant; REGLAGE_CONTACT.paroiPerte = args.paroiPerte;
    const res = graines(args.graines).map(g => mesurerPercee(g, args));
    if (args.json) for (const r of res) console.log(JSON.stringify(r));
    const p = res.filter(r => r.pouls !== null), moy = p.length ? p.reduce((s, r) => s + r.pouls, 0) / p.length : null;
    console.log(JSON.stringify({ paroi2: args.paroi2, morsure2: args.morsure2, souche2: args.souche2, force: args.force, mordant: args.mordant, paroiPerte: args.paroiPerte, r0: args.r0, kC: args.kC, appel1: args.appel1, parties: res.length, percees: p.length,
      moyennePouls: moy === null ? null : Math.round(moy * 100) / 100, sansContact: res.filter(r => r.t0 < 0).length }));
  }
}
