// Essais de l'observateur (cahier du jalon 2, § 3.10.10 ; J2-14 ; lot 0b, tâche 4) : accumulateurs, scalpel sur une scène
// fabriquée (cible, zone, cellule de cœur sautée, ordre du tic 3 599, prélèvement, cicatrice, matière), laborantin pas à
// pas (octants, Vigilance, gains, plafond 1, lampe sur 600 tics, annonce de la ronde r appliquée en r + 1), Poussée dans
// les 60 derniers tics d'une ronde (couloir figé), partie jouée (matière à 1e-12, journal rejoué, même empreinte), état
// déclaré (reprise d'un instantané et copie au milieu d'une ronde) et zéro allocation des étapes de l'observateur.
// J2-14 (f), la campagne où Azur est dévorée, est au lot L ; ici, seul le compte devoresAPorter est éprouvé.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { mondeDessin, veine, grain, coeur, passer, vivant } from './aides-structures.mjs';
import { harnaisPrises } from './aides.mjs';
import {
  configurerObservateur, effetsDates, accumuler, finDeRonde, octant, facteurLampe, facteurAbsorption, lireAccumulateurs, OBSERVATEUR,
} from '../src/logique/observateur.js';
import { sceneReference, creerJoueurIntentions } from '../src/logique/scenes.js';
import { avancer, soumettre, matiere, empreinteMonde, instantane, restaurer, copierMondeDans, arete, VX, VY } from '../src/logique/monde.js';
import { lireStructures } from '../src/logique/structures/index.js';
import { naissanceCicatrice } from '../src/logique/coupe.js';
import { creerCorps, naitre } from '../src/logique/corps.js';

const ALLOC = fileURLToPath(new URL('./aides/allocations-observateur.mjs', import.meta.url));

/** Les données du Détour (§ 4.3) et de La lampe (§ 4.5). */
const SCALPEL = Object.freeze({ type: 'scalpel', annonces: [1799, 3599], prelevements: [3599, 5399], cellules: 3, cicatrice: { rayon: 3, duree: 360 } });
const LAMPE = Object.freeze({ type: 'laborantin', plafond: 1, seuilNiveau: 6, lampe: { fu10: 40, duree: 600, octants: 2 } });

const ob = monde => monde.etatJ2.observateur;
const annoncesPleines = monde => ob(monde).annonces.filter(a => a.genre !== 0);
const evts = (monde, type) => monde.evenements.filter(e => e.type === type);
const xy = (monde, i) => [i % monde.L, (i / monde.L) | 0];
const indice = (monde, x, y) => y * monde.L + x;

/** Σ_k |Qm_k| de l'arête entre deux cellules voisines a et b (rend −1 si elles ne sont pas voisines). */
function qmEntre(monde, a, b) {
  const L = monde.L, dx = b % L - a % L, dy = ((b / L) | 0) - ((a / L) | 0);
  for (let d = 0; d < 8; d++) if (VX[d] === dx && VY[d] === dy) { const e = arete(monde, a, d); let q = 0; for (let k = 0; k < monde.K; k++) q += Math.abs(monde.Qm[k][e]); return q; }
  return -1;
}
/** Σ|Qm| attendu d'une structure, compté à la main : chaque paire de cellules voisines de son empreinte, une fois. */
function sommeAttendue(monde, s) {
  const c = Array.from(s.cellules); let q = 0;
  for (let a = 0; a < c.length; a++) for (let b = a + 1; b < c.length; b++) { const v = qmEntre(monde, c[a], c[b]); if (v > 0) q += v; }
  return q;
}

/**
 * Le monde dessiné du scalpel : une veine de (10, 20) à (80, 20) qui passe par le cœur (45, 20), forte à l'ouest (Q 3),
 * faible à l'est (Q 1) ; une seconde veine, à part, de (20, 35) à (70, 35) (Q 0,5) ; quatre gisements aux bouts. Le tronc
 * T1 va de bout en bout de la première ; son empreinte saute la cellule du cœur.
 */
function dessinScalpel() {
  const d = mondeDessin({ L: 90, H: 44 });
  grain(d, 10, 20); grain(d, 80, 20); grain(d, 20, 35); grain(d, 70, 35);
  coeur(d, 45, 20);
  veine(d, [[10, 20], [45, 20]], 40, 3); veine(d, [[45, 20], [80, 20]], 40, 1); veine(d, [[20, 35], [70, 35]], 40, 0.5);
  passer(d);
  return d;
}

/** Un bloc de n cellules vivantes du joueur (lignes de 20 à partir de (x0, y0)), cœur au centre du bloc. */
function dessinBloc(n, { L = 80, H = 60, x0 = 20, y0 = 10 } = {}) {
  const d = mondeDessin({ L, H });
  for (let a = 0; a < n; a++) vivant(d, x0 + (a % 20), y0 + ((a / 20) | 0));
  coeur(d, x0 + 10, y0 + ((n / 40) | 0));
  return d;
}

// ---------------------------------------------------------------------------------------------- données et octants

test('observateur : configuration (Vigilance de départ, plafond, fin de ronde) et données refusées', () => {
  const d = mondeDessin();
  configurerObservateur(d.monde, LAMPE, { vigilanceDepart: 8, refLieu: 2000 });
  const O = ob(d.monde);
  assert.equal(O.points, 8, 'les points valent vigilanceDepart jusqu\'à la première fin de ronde');
  assert.equal(O.vigilanceDepart, 8); assert.equal(O.plafond, 1); assert.equal(O.niveau, 0); assert.equal(O.finRonde, 1799);
  assert.equal(OBSERVATEUR.ronde, 1800);
  const e = mondeDessin(); configurerObservateur(e.monde, SCALPEL, {});
  assert.equal(ob(e.monde).points, 0, 'vigilanceDepart 0 ailleurs');
  for (const faux of [
    { ...SCALPEL, type: 'phage' },
    { ...SCALPEL, annonces: [1800, 3599] },
    { ...SCALPEL, prelevements: [3599] },
    { ...SCALPEL, cellules: 0 },
    { ...SCALPEL, cicatrice: { rayon: 4, duree: 360 } },
    { ...LAMPE, plafond: -1 },
    { ...LAMPE, lampe: { fu10: 0, duree: 600, octants: 2 } },
    { ...LAMPE, lampe: { fu10: 40, duree: 600, octants: 3 } },
    // décision 88 : absorption10 entier de 0 à 10 ; abri { x, y, rayon } entiers, rayon ≥ 1
    { ...LAMPE, lampe: { fu10: 40, duree: 600, octants: 2, absorption10: 11 } },
    { ...LAMPE, lampe: { fu10: 40, duree: 600, octants: 2, absorption10: 0.5 } },
    { ...LAMPE, lampe: { fu10: 40, duree: 600, octants: 2, abri: { x: 3, y: 4, rayon: 0 } } },
    { ...LAMPE, lampe: { fu10: 40, duree: 600, octants: 2, abri: { x: 3, y: 4 } } },
  ]) assert.throws(() => configurerObservateur(mondeDessin().monde, faux, {}), RangeError, JSON.stringify(faux));
  // un lieu sans observateur : rien n'est configuré, l'état reste à sa valeur de chargement
  const f = mondeDessin(), avant = empreinteMonde(f.monde);
  configurerObservateur(f.monde, null, { vigilanceDepart: 0 });
  assert.equal(empreinteMonde(f.monde), avant, 'observateur null : même empreinte');
});

test('observateur : octants autour du cœur, sans angle (signes de dx, dy et comparaison de |dx| et |dy|) ; (0, 0) dans l\'octant 0', () => {
  const cas = [[1, 0, 0], [2, 1, 0], [1, 1, 1], [1, 2, 1], [0, 1, 2], [-1, 2, 2], [-1, 1, 3], [-2, 1, 3], [-1, 0, 4], [-2, -1, 4],
    [-1, -1, 5], [-1, -2, 5], [0, -1, 6], [1, -2, 6], [1, -1, 7], [2, -1, 7], [0, 0, 0], [5, 0, 0], [0, 5, 2], [-5, 0, 4], [0, -5, 6]];
  for (const [dx, dy, o] of cas) assert.equal(octant(dx, dy), o, `octant(${dx}, ${dy})`);
  // les octants voisins se suivent : en tournant d'un pas sur un cercle de rayon 50, l'octant ne saute jamais
  let prec = octant(50, 0), vus = new Set([prec]);
  for (let a = 1; a <= 400; a++) {
    const t = 2 * Math.PI * a / 400, o = octant(Math.round(50 * Math.cos(t)), Math.round(50 * Math.sin(t)));
    assert.ok(o === prec || o === (prec + 1) % 8, `pas ${a} : de ${prec} à ${o}`); prec = o; vus.add(o);
  }
  assert.equal(vus.size, 8);
});

// ---------------------------------------------------------------------------------------------- accumulateurs

test('J2-14 : accumulateurs — Σ|Qm| de chaque Pont et Tronc suivi du joueur sur les arêtes de son empreinte, à chaque tic', () => {
  const d = dessinScalpel(), monde = d.monde;
  configurerObservateur(monde, SCALPEL, {});
  const s = []; lireStructures(monde, d.org, s);
  const suivis = s.filter(x => x.type === 'pont' || x.type === 'tronc');
  assert.ok(suivis.length >= 3, `des ponts et des troncs (${s.map(x => x.id)})`);
  monde.tic = 200;
  for (let t = 0; t < 7; t++) { effetsDates(monde); accumuler(monde); monde.tic++; }
  const A = lireAccumulateurs(monde);
  for (const x of suivis) {
    const l = A.structures.find(l => l.type === x.type && l.numero === x.numero);
    assert.ok(l, `${x.id} a son accumulateur`);
    const attendu = 7 * sommeAttendue(monde, x);
    assert.ok(attendu > 0 && Math.abs(l.somme - attendu) <= 1e-9 * attendu, `${x.id} : ${l.somme} contre ${attendu}`);
  }
  assert.ok(A.structures.every(l => l.type === 'pont' || l.type === 'tronc'), 'ni charnière ni autre type');
  // la veine forte compte trois fois la faible : le tronc qui passe par le cœur l'emporte
  const T = suivis.find(x => x.type === 'tronc' && x.cellules.length > 50);
  assert.ok(T, 'le tronc de bout en bout');
});

// (contre-épreuve du lot 0b du jalon 2, défaut 4 : la mutation « l'accumulateur ignore le |Qm| figé » survivait)
test('J2-14 (b) : accumulateurs — sur le couloir d\'une Poussée, chaque arête compte son |Qm| figé au départ, non le |Qm| du tic', () => {
  const d = dessinScalpel(), monde = d.monde;
  configurerObservateur(monde, SCALPEL, {});
  const s = []; lireStructures(monde, d.org, s);
  const suivis = s.filter(x => x.type === 'pont' || x.type === 'tronc');
  assert.ok(suivis.length >= 3, `des ponts et des troncs (${s.map(x => x.id)})`);
  // paires de cellules voisines de l'empreinte (chaque arête une fois), avec et sans flux
  const paires = x => { const c = Array.from(x.cellules); let n = 0; for (let a = 0; a < c.length; a++) for (let b = a + 1; b < c.length; b++) if (qmEntre(monde, c[a], c[b]) >= 0) n++; return n; };
  const somme = x => lireAccumulateurs(monde).structures.find(l => l.type === x.type && l.numero === x.numero).somme;
  // tout le monde est un couloir figé à 0,5 par arête : 3 tics comptent 3 × 0,5 par arête, quel que soit le |Qm| du tic
  monde.qmFige.fill(0.5); monde.tic = 200;
  for (let t = 0; t < 3; t++) { accumuler(monde); monde.tic++; }
  for (const x of suivis) {
    const attendu = 3 * 0.5 * paires(x), qm = 3 * sommeAttendue(monde, x);
    assert.ok(attendu > 0 && Math.abs(somme(x) - attendu) <= 1e-9 * attendu, `${x.id} : ${somme(x)} contre ${attendu} (|Qm| du tic : ${qm})`);
  }
  // figé à 0 : le couloir ne compte plus rien, même sous une veine forte
  const avant = suivis.map(somme);
  monde.qmFige.fill(0);
  for (let t = 0; t < 3; t++) { accumuler(monde); monde.tic++; }
  suivis.forEach((x, k) => assert.equal(somme(x), avant[k], `${x.id} : rien de plus sur un couloir figé à 0`));
  // hors du couloir (−1) : de nouveau le |Qm| du tic
  monde.qmFige.fill(-1);
  accumuler(monde);
  suivis.forEach((x, k) => { const attendu = avant[k] + sommeAttendue(monde, x); assert.ok(Math.abs(somme(x) - attendu) <= 1e-9 * attendu, `${x.id} : |Qm| du tic hors du couloir`); });
});

test('J2-14 : accumulateurs — extraction par gisement et par octant autour de coeurs[0], dans l\'octant de la cellule qui extrait', () => {
  const d = dessinScalpel(), monde = d.monde, R = monde.reserve[0];
  configurerObservateur(monde, LAMPE, { vigilanceDepart: 8 });
  const ouest = indice(monde, 10, 20), est = indice(monde, 80, 20), sud = indice(monde, 20, 35), veineO = indice(monde, 30, 20);
  R[veineO] = 5;   // des détritus repris sur une cellule de veine (hors gisement)
  monde.tic = 300;
  effetsDates(monde);
  R[est] -= 2; R[ouest] -= 1; R[sud] -= 0.25; R[veineO] -= 0.5;
  R[indice(monde, 12, 20)] += 3;   // une case qui reçoit (détritus) n'extrait pas : rien de négatif
  accumuler(monde);
  const A = lireAccumulateurs(monde), gE = monde.gisement[est], gO = monde.gisement[ouest], gS = monde.gisement[sud];
  assert.ok(gE > 0 && gO > 0 && gS > 0 && new Set([gE, gO, gS]).size === 3);
  assert.equal(A.gisements[gE], 2); assert.equal(A.gisements[gO], 1); assert.equal(A.gisements[gS], 0.25);
  assert.equal(A.octants[0], 2, 'est : octant 0'); assert.equal(A.octants[4], 1.5, 'ouest (gisement et veine) : octant 4');
  assert.equal(A.octants[3], 0.25, 'sud-ouest (dx −25, dy 25 : y croît vers le bas) : octant 3');
  assert.equal(A.extraction, 3.75, 'extraction de la ronde');
  // sans le relevé du début du même tic (étape 3), rien n'est compté : le relevé ne passe pas d'un tic à l'autre
  monde.tic++; R[est] -= 1; accumuler(monde);
  assert.equal(lireAccumulateurs(monde).extraction, 3.75);
});

// ---------------------------------------------------------------------------------------------- scalpel

test('J2-14 (d) : scalpel — cible argmax de Σ|Qm| sur la ronde, zone de 3 cellules (cellule de cœur sautée), annonce à la fin de la ronde', () => {
  const d = dessinScalpel(), monde = d.monde, org = d.org;
  configurerObservateur(monde, SCALPEL, {});
  for (monde.tic = 1700; monde.tic < 1799; monde.tic++) { effetsDates(monde); accumuler(monde); }
  effetsDates(monde); accumuler(monde); finDeRonde(monde);
  const A = annoncesPleines(monde);
  assert.equal(A.length, 1, 'une annonce');
  const a = A[0], s = []; lireStructures(monde, org, s);
  const T = s.find(x => x.type === 'tronc' && x.cellules.length > 50);
  assert.equal(a.genre, 1); assert.equal(a.tAnnonce, 1799); assert.equal(a.tEffet, 3599); assert.equal(a.etat, 0);
  assert.equal(a.cible, T.numero, 'la cible : le tronc de plus fort Σ|Qm|');
  const zone = [a.c0, a.c1, a.c2].slice(0, a.n);
  assert.equal(a.n, 3);
  const coeurI = indice(monde, 45, 20);
  assert.ok(!zone.includes(coeurI), 'la cellule du cœur n\'est pas dans la zone');
  // puce : la cellule de l'empreinte la plus proche du barycentre (44 et 46 à égalité : le plus petit indice) ; ses deux
  // voisines le long de la chaîne : (43, 20) et, le cœur sauté, (46, 20)
  assert.deepEqual(xy(monde, a.c0), [44, 20], 'puce');
  assert.deepEqual(zone.slice(1).map(i => xy(monde, i)).sort((p, q) => p[0] - q[0]), [[43, 20], [46, 20]], 'voisines, cœur sauté');
  assert.deepEqual([a.cx, a.cy], [44, 20]);
  const e = evts(monde, 'annonce');
  assert.equal(e.length, 1); assert.equal(e[0].genre, 1); assert.equal(e[0].tEffet, 3599); assert.equal(e[0].cible, T.numero);
  // remis à 0 à chaque fin de ronde ; prochaine fin de ronde
  const Ac = lireAccumulateurs(monde);
  assert.ok(Ac.structures.every(l => l.somme === 0), 'accumulateurs remis à 0');
  assert.equal(ob(monde).finRonde, 3599);
  // rien n'est prélevé à l'annonce
  for (const i of zone) assert.equal(monde.proprio[i], 1);
});

test('J2-14 (c, d) : scalpel — prélèvement à la fin de la ronde suivante, matière vers sorti[k] à 1e-12, cicatrice de rayon 3 pendant 360 tics ; au tic 3 599 le prélèvement passe avant l\'annonce suivante', () => {
  const d = dessinScalpel(), monde = d.monde, org = d.org;
  configurerObservateur(monde, SCALPEL, {});
  for (monde.tic = 1790; monde.tic < 1799; monde.tic++) { effetsDates(monde); accumuler(monde); }
  effetsDates(monde); accumuler(monde); finDeRonde(monde);
  const [a1] = annoncesPleines(monde), zone = [a1.c0, a1.c1, a1.c2];
  monde.evenements.length = 0;
  // la ronde 2 : le tronc reste le plus fort, mais il perd trois cellules au prélèvement de 3 599
  for (monde.tic = 3500; monde.tic < 3599; monde.tic++) { effetsDates(monde); accumuler(monde); }
  const P = org.P;
  const contenu = zone.reduce((s, i) => s + P.composition[0] * monde.m[i] + (P.capacite[0] * monde.m[i] + P.capaciteVeine[0] * monde.vol[i]) * monde.phi[0][i]
    + monde.provision[0][i] + monde.chantier[0][i], 0);
  const M0 = matiere(monde, 0), pertes0 = org.etat.cumul.pertes[0], n0 = org.n;
  effetsDates(monde); accumuler(monde); finDeRonde(monde);
  for (const i of zone) assert.equal(monde.proprio[i], 0, `cellule ${xy(monde, i)} sortie du monde`);
  assert.equal(org.n, n0 - 3);
  assert.ok(Math.abs(monde.etatJ2.sorti[0] - contenu) <= 1e-12 * Math.max(1, contenu), `sorti ${monde.etatJ2.sorti[0]} contre ${contenu}`);
  assert.ok(Math.abs(matiere(monde, 0) - M0) <= 1e-12 * Math.max(1, M0), 'matière totale, sorti compris');
  assert.ok(Math.abs(org.etat.cumul.pertes[0] - pertes0 - contenu) <= 1e-12 * Math.max(1, contenu), 'le bilan la range en Pertes');
  for (const i of zone) assert.equal(monde.reserve[0][i] >= 0 && monde.mucus[i], 1, 'mucus, sans recyclage ni sol');
  const iv = evts(monde, 'intervention');
  assert.equal(iv.length, 1); assert.equal(iv[0].genre, 1); assert.equal(iv[0].cellules, 3);
  assert.ok(Math.abs(iv[0].matiere - contenu) <= 1e-12 * contenu);
  // cicatrice sur la cellule du milieu (la puce), 360 tics
  const milieu = a1.c0;
  assert.equal(monde.cicatrice[milieu], (3599 + 360) & 0xffff);
  assert.equal(naissanceCicatrice(monde, 1, milieu), false, 'aucune naissance sur la plaie');
  const lignesC = monde.etatJ2.cicatrices.filter(c => c.rayon > 0);
  assert.equal(lignesC.length, 1); assert.equal(lignesC[0].fin, 3599 + 360);
  // l'annonce de 1 799 est finie ; la suivante (tEffet 5 399) vise une structure encore vivante : pas le tronc coupé
  const A = annoncesPleines(monde);
  assert.equal(A.length, 2);
  const fini = A.find(a => a.tAnnonce === 1799), neuve = A.find(a => a.tAnnonce === 3599);
  assert.equal(fini.etat, 2);
  assert.ok(neuve && neuve.tEffet === 5399 && neuve.etat === 0);
  assert.notEqual(neuve.cible, a1.cible, 'la cible suivante n\'est pas le tronc coupé');
  const zone2 = [neuve.c0, neuve.c1, neuve.c2];
  for (const i of zone2) { assert.equal(monde.proprio[i], 1); assert.equal((i / monde.L) | 0, 35, 'la seconde veine'); }
  assert.deepEqual(xy(monde, neuve.c0), [45, 35], 'sa puce');
  const ordre = monde.evenements.filter(e => e.type === 'intervention' || e.type === 'annonce').map(e => e.type);
  assert.deepEqual(ordre, ['intervention', 'annonce'], 'le prélèvement d\'abord, puis l\'annonce');
  // second prélèvement, sur la zone fixée en indices à l'annonce de 3 599
  monde.evenements.length = 0;
  for (monde.tic = 5300; monde.tic < 5399; monde.tic++) { effetsDates(monde); accumuler(monde); }
  const M1 = matiere(monde, 0);
  effetsDates(monde); accumuler(monde); finDeRonde(monde);
  for (const i of zone2) assert.equal(monde.proprio[i], 0);
  assert.ok(Math.abs(matiere(monde, 0) - M1) <= 1e-12 * Math.max(1, M1));
  assert.equal(evts(monde, 'intervention').length, 1);
  assert.equal(evts(monde, 'annonce').length, 0, 'plus d\'annonce après 3 599');
});

test('J2-14 (c), décision 87 (a) : scalpel — un cœur entré dans la zone après l\'annonce n\'est pas prélevé ; les autres cellules sortent, la cicatrice reste sur la puce', () => {
  const d = dessinScalpel(), monde = d.monde, org = d.org;
  configurerObservateur(monde, SCALPEL, {});
  for (monde.tic = 1790; monde.tic < 1799; monde.tic++) { effetsDates(monde); accumuler(monde); }
  effetsDates(monde); accumuler(monde); finDeRonde(monde);
  const [a1] = annoncesPleines(monde), zone = [a1.c0, a1.c1, a1.c2];
  assert.ok(!zone.includes(org.etat.coeurs[0].cellule), 'pas de cœur dans la zone à l\'annonce');
  // le cœur migre (faim) sur une cellule de la zone avant le prélèvement
  org.etat.coeurs[0].cellule = zone[1];
  monde.evenements.length = 0;
  for (monde.tic = 3500; monde.tic < 3599; monde.tic++) { effetsDates(monde); accumuler(monde); }
  const n0 = org.n;
  effetsDates(monde); accumuler(monde); finDeRonde(monde);
  assert.equal(monde.proprio[zone[1]], 1, 'la cellule du cœur reste');
  assert.equal(org.etat.coeurs.length, 1); assert.equal(org.etat.coeurs[0].cellule, zone[1], 'le cœur vit');
  assert.equal(evts(monde, 'coeurPerdu').length, 0);
  for (const i of [zone[0], zone[2]]) assert.equal(monde.proprio[i], 0, `cellule ${xy(monde, i)} sortie du monde`);
  assert.equal(org.n, n0 - 2);
  const iv = evts(monde, 'intervention');
  assert.equal(iv.length, 1); assert.equal(iv[0].cellules, 2);
  assert.equal(monde.cicatrice[a1.c0], (3599 + 360) & 0xffff, 'cicatrice sur la puce');
});

test('observateur : sansIntervention (option d\'essai de J2-15) — l\'annonce est faite, mais rien n\'est prélevé ni éclairé', () => {
  const d = dessinScalpel(), monde = d.monde;
  configurerObservateur(monde, SCALPEL, { sansIntervention: true });
  for (monde.tic = 1790; monde.tic < 1799; monde.tic++) { effetsDates(monde); accumuler(monde); }
  effetsDates(monde); accumuler(monde); finDeRonde(monde);
  const [a] = annoncesPleines(monde), n0 = d.org.n;
  monde.tic = 3599; effetsDates(monde); accumuler(monde); finDeRonde(monde);
  assert.equal(d.org.n, n0); assert.equal(monde.etatJ2.sorti[0], 0);
  assert.equal(evts(monde, 'intervention').length, 0);
  for (const i of [a.c0, a.c1, a.c2]) assert.equal(monde.proprio[i], 1);
});

// ---------------------------------------------------------------------------------------------- laborantin

test('J2-14 (e) : Vigilance de La lampe — départ 8 ; part visible 24 % : 2 points, 6 en tout, niveau 1, lampe annoncée ; 20 % : 5 points, niveau 0, rien', () => {
  const a = dessinBloc(480), m = a.monde;
  configurerObservateur(m, LAMPE, { vigilanceDepart: 8, refLieu: 2000 });
  m.tic = 1799; effetsDates(m); accumuler(m); finDeRonde(m);
  assert.equal(ob(m).points, 6); assert.equal(ob(m).niveau, 1);
  const A = annoncesPleines(m);
  assert.equal(A.length, 1); assert.equal(A[0].genre, 2); assert.equal(A[0].tAnnonce, 1799); assert.equal(A[0].tEffet, 3599);
  assert.equal(A[0].fin, 3599 + 600); assert.equal(A[0].etat, 0);
  const e = evts(m, 'annonce'); assert.equal(e.length, 1); assert.equal(e[0].genre, 2); assert.equal(e[0].tEffet, 3599);
  const b = dessinBloc(400), n = b.monde;
  configurerObservateur(n, LAMPE, { vigilanceDepart: 8, refLieu: 2000 });
  n.tic = 1799; effetsDates(n); accumuler(n); finDeRonde(n);
  assert.equal(ob(n).points, 5); assert.equal(ob(n).niveau, 0);
  assert.equal(annoncesPleines(n).length, 0); assert.equal(evts(n, 'annonce').length, 0);
});

test('J2-14 : gains — floor(part/12) + floor(extraction par pouls/25) + 4 par cœur dévoré (devoresAPorter, puis 0) ; plafond 1', () => {
  // 20 % (1 point) + extraction 760 S sur la ronde (25,3 S par pouls : 1 point) + 1 dévoré (4) : 4 + 1 + 1 + 4 = 10
  const a = dessinBloc(400), m = a.monde;
  configurerObservateur(m, LAMPE, { vigilanceDepart: 8, refLieu: 2000 });
  m.etatJ2.observateur.devoresAPorter = 1;
  const i = m.organismes[1].liste[5]; m.reserve[0][i] = 800;
  m.tic = 1000; effetsDates(m); m.reserve[0][i] -= 760; accumuler(m);
  m.tic = 1799; effetsDates(m); accumuler(m); finDeRonde(m);
  assert.equal(ob(m).points, 10); assert.equal(ob(m).niveau, 1, 'plafond 1 à l\'acte I (10 points : floor(10/6) = 1)');
  assert.equal(ob(m).devoresAPorter, 0, 'le compte porté revient à 0');
  // ronde suivante : la moitié reste, 1 point de part ; 30 points ne passent jamais le plafond
  m.etatJ2.observateur.points = 60;
  m.tic = 3599; effetsDates(m); accumuler(m); finDeRonde(m);
  assert.equal(ob(m).points, 31); assert.equal(ob(m).niveau, 1, 'niveau = min(plafond ; floor(points/6))');
  // une lampe au plus par ronde
  assert.equal(evts(m, 'annonce').length, 2);
  // la part visible se rapporte à max(cellules vivantes de toutes les souches ; refLieu) : 600 cellules du joueur, 2 000
  // d'une autre souche : 600/2 600 = 23 %, 1 point (600/2 000 = 30 % en aurait donné 2)
  const c = dessinBloc(600, { L: 160, H: 100 }), n = c.monde, autre = creerCorps(n, { nom: 'autre' });
  for (let k = 0; k < 2000; k++) naitre(n, autre, (50 + ((k / 100) | 0)) * n.L + 10 + (k % 100), 1);
  configurerObservateur(n, LAMPE, { vigilanceDepart: 0, refLieu: 2000 });
  n.tic = 1799; effetsDates(n); accumuler(n); finDeRonde(n);
  assert.equal(ob(n).points, 1, '23 % : 1 point');
  const e = dessinBloc(600), q = e.monde;
  configurerObservateur(q, LAMPE, { vigilanceDepart: 0, refLieu: 2000 });
  q.tic = 1799; effetsDates(q); accumuler(q); finDeRonde(q);
  assert.equal(ob(q).points, 2, 'seul : 600/2 000 = 30 %, 2 points');
});

test('J2-14 (a) : laborantin pas à pas — octants de plus grande extraction ; annonce à la fin de r, lampe à la fin de r + 1 (fu 4, 600 tics, sur les cellules du joueur des deux octants)', () => {
  const d = dessinBloc(480), m = d.monde, org = d.org, H = org.etat.coeurs[0].cellule, [hx, hy] = xy(m, H);
  configurerObservateur(m, LAMPE, { vigilanceDepart: 8, refLieu: 2000 });
  // extraction fabriquée : octant 1 (dx 2, dy 3) 5 S, octant 2 (dx −1, dy 4) 4 S, octant 7 (dx 3, dy −1) 8 S : la paire
  // (1, 2) fait 9, la paire (7, 0) 8, la paire (0, 1) 5, la paire (6, 7) 8 : (1, 2)
  const cases = [[2, 3, 5], [-1, 4, 4], [3, -1, 8]].map(([dx, dy, q]) => [indice(m, hx + dx, hy + dy), q]);
  for (const [i, q] of cases) { assert.equal(m.proprio[i], 1); m.reserve[0][i] = q; }
  m.tic = 1500; effetsDates(m); for (const [i, q] of cases) m.reserve[0][i] -= q; accumuler(m);
  assert.deepEqual(lireAccumulateurs(m).octants, [0, 5, 4, 0, 0, 0, 0, 8]);
  m.tic = 1799; effetsDates(m); accumuler(m); finDeRonde(m);
  const [a] = annoncesPleines(m);
  assert.equal(a.cible, (1 << 1) | (1 << 2), 'bits des octants 1 et 2');
  assert.deepEqual([a.cx, a.cy], [hx, hy], 'autour du cœur au moment de l\'annonce');
  assert.ok(Array.from(m.lampe).every(v => v === 0), 'rien ne s\'applique à la fin de la ronde de l\'annonce');
  // la ronde 2
  for (m.tic = 1800; m.tic < 3599; m.tic++) { effetsDates(m); accumuler(m); assert.equal(facteurLampe(m, H), 1); }
  m.evenements.length = 0;
  effetsDates(m); accumuler(m); finDeRonde(m);
  const sous = [], hors = [];
  for (let k = 0; k < org.n; k++) { const i = org.liste[k], [x, y] = xy(m, i), o = octant(x - hx, y - hy); (o === 1 || o === 2 ? sous : hors).push(i); }
  assert.ok(sous.length > 20 && hors.length > 20);
  for (const i of sous) assert.equal(facteurLampe(m, i), 4, 'fu 4 sous la lampe');
  for (const i of hors) assert.equal(facteurLampe(m, i), 1);
  const iv = evts(m, 'intervention');
  assert.equal(iv.length, 1); assert.equal(iv[0].genre, 2); assert.equal(iv[0].cellules, sous.length);
  const l = annoncesPleines(m).find(x => x.tAnnonce === 1799);
  assert.equal(l.etat, 1, 'en cours'); assert.equal(l.fin, 3599 + 600);
  // 600 tics de lampe (étape du tissu des tics 3 600 à 4 199), puis plus rien ; une cellule née sous la lampe n'y est pas
  const nee = indice(m, hx + 3, hy + 15); assert.equal(m.proprio[nee], 0);
  let allumes = 0;
  for (m.tic = 3600; m.tic < 4400; m.tic++) {
    effetsDates(m);
    if (m.tic === 3700) { vivant(d, hx + 3, hy + 15); assert.equal(octant(3, 15), 1); }
    if (facteurLampe(m, sous[0]) === 4) allumes++;
    if (m.tic >= 3700 && m.tic < 4200) assert.equal(facteurLampe(m, nee), 1, 'la lampe se pose au moment où elle tombe');
    accumuler(m);
  }
  assert.equal(allumes, 600);
  assert.ok(Array.from(m.lampe).every(v => v === 0), 'éteinte');
  assert.equal(annoncesPleines(m).find(x => x.tAnnonce === 1799).etat, 2, 'finie');
  // l'option sansIntervention : mêmes points, aucune cellule éclairée, aucun événement d'intervention
  const e = dessinBloc(480), n = e.monde;
  configurerObservateur(n, LAMPE, { vigilanceDepart: 8, refLieu: 2000, sansIntervention: true });
  n.tic = 1799; effetsDates(n); accumuler(n); finDeRonde(n);
  n.tic = 3599; effetsDates(n); accumuler(n); finDeRonde(n);
  assert.equal(ob(n).points, 5); assert.equal(ob(m).points, 5, 'mêmes points avec et sans l\'intervention');
  assert.ok(Array.from(n.lampe).every(v => v === 0)); assert.equal(evts(n, 'intervention').length, 0);
});

// Décision 88 (a) : la paire d'octants annoncée suit l'extraction de la ronde en cours jusqu'à la chute (centre : le cœur
// de l'annonce) ; sous la lampe, la cellule n'absorbe plus (absorption10/10, 0 à La lampe) ; la lampe ne tombe pas sur les
// cellules de la paillasse (abri, disque de rayon donné). Sans extraction dans la ronde, la paire de l'annonce reste.
test('décision 88 (a) : la lampe vivante — la paire annoncée suit l\'extraction de la ronde en cours, l\'absorption coupée dessous, la paillasse épargnée', () => {
  const d = dessinBloc(480), m = d.monde, org = d.org, H = org.etat.coeurs[0].cellule, [hx, hy] = xy(m, H);
  const L88 = { ...LAMPE, lampe: { fu10: 40, duree: 600, octants: 2, absorption10: 0, abri: { x: hx, y: hy - 7, rayon: 2 } } };
  configurerObservateur(m, L88, { vigilanceDepart: 8, refLieu: 2000 });
  // ronde 1 : extraction aux octants 1 et 2, comme au pas à pas : la paire (1, 2) est annoncée
  const ronde1 = [[2, 3, 5], [-1, 4, 4], [3, -1, 8]].map(([dx, dy, q]) => [indice(m, hx + dx, hy + dy), q]);
  for (const [i, q] of ronde1) m.reserve[0][i] = q;
  m.tic = 1500; effetsDates(m); for (const [i, q] of ronde1) m.reserve[0][i] -= q; accumuler(m);
  m.tic = 1799; effetsDates(m); accumuler(m); finDeRonde(m);
  const a = annoncesPleines(m).find(x => x.tAnnonce === 1799);
  assert.equal(a.cible, (1 << 1) | (1 << 2));
  // ronde 2 sans extraction jusqu'au tic 2 500 : la paire reste
  for (m.tic = 1800; m.tic < 2500; m.tic++) { effetsDates(m); accumuler(m); }
  assert.equal(a.cible, (1 << 1) | (1 << 2), 'sans extraction dans la ronde, la paire de l\'annonce reste');
  // au tic 2 500, l'extraction de la ronde passe aux octants 5 (dx −1, dy −4) et 6 (dx 1, dy −4) : la paire la suit
  const ronde2 = [[-1, -4, 6], [1, -4, 5]].map(([dx, dy, q]) => [indice(m, hx + dx, hy + dy), q]);
  assert.deepEqual(ronde2.map(([i]) => octant(i % m.L - hx, ((i / m.L) | 0) - hy)), [5, 6]);
  for (const [i, q] of ronde2) m.reserve[0][i] = q;
  effetsDates(m); for (const [i, q] of ronde2) m.reserve[0][i] -= q; accumuler(m);
  assert.equal(a.cible, (1 << 5) | (1 << 6), 'la paire suit l\'extraction de la ronde en cours');
  assert.deepEqual([a.cx, a.cy], [hx, hy], 'centre : le cœur de l\'annonce');
  for (m.tic = 2501; m.tic < 3599; m.tic++) { effetsDates(m); accumuler(m); }
  effetsDates(m); accumuler(m); finDeRonde(m);
  // la chute : les cellules du joueur des octants 5 et 6, hors de la paillasse
  const sous = [], abri = [], hors = [];
  for (let k = 0; k < org.n; k++) {
    const i = org.liste[k], [x, y] = xy(m, i), o = octant(x - hx, y - hy), dA = (x - hx) ** 2 + (y - (hy - 7)) ** 2;
    if (o !== 5 && o !== 6) hors.push(i); else if (dA <= 4) abri.push(i); else sous.push(i);
  }
  assert.ok(sous.length > 20 && abri.length >= 9 && hors.length > 20, `${sous.length} ${abri.length} ${hors.length}`);
  for (const i of sous) { assert.equal(facteurLampe(m, i), 4); assert.equal(facteurAbsorption(m, i), 0, 'pas d\'absorption sous la lampe'); }
  for (const i of abri) { assert.equal(facteurLampe(m, i), 1, 'la paillasse est à l\'abri'); assert.equal(facteurAbsorption(m, i), 1); }
  for (const i of hors) { assert.equal(facteurLampe(m, i), 1); assert.equal(facteurAbsorption(m, i), 1); }
  assert.equal(evts(m, 'intervention').at(-1).cellules, sous.length);
  // absorption10 absent : 10 (la lampe d'avant la décision 88 n'ôtait rien à l'absorption)
  const e = dessinBloc(480), n = e.monde;
  configurerObservateur(n, LAMPE, { vigilanceDepart: 8, refLieu: 2000 });
  n.lampe[e.org.liste[0]] = 40;
  assert.equal(facteurAbsorption(n, e.org.liste[0]), 1);
});

test('décision 89 (a) : la lampe qui brûle — disque du gisement visé, cellules brûlées chaque tic (cœurs exceptés), matière sortie, cicatrice jusqu\'à extinction + cicatrice', () => {
  const d = dessinBloc(480), m = d.monde, org = d.org, H = org.etat.coeurs[0].cellule, [hx, hy] = xy(m, H);
  // le gisement visé (numéro 1 du monde, 0 du lieu) : le disque de rayon 2 autour de (hx − 2, hy − 2) ; le cœur est à 2,8
  const gx = hx - 2, gy = hy - 2;
  for (let y = gy - 2; y <= gy + 2; y++) for (let x = gx - 2; x <= gx + 2; x++) if ((x - gx) ** 2 + (y - gy) ** 2 <= 4) m.gisement[indice(m, x, y)] = 1;
  const L89 = { ...LAMPE, lampe: { forme: 'gisement', gisement: 0, rayon: 4, duree: 600, cicatrice: 600 } };
  configurerObservateur(m, L89, { vigilanceDepart: 8, refLieu: 2000 });
  const M0 = matiere(m, 0);
  m.tic = 1799; effetsDates(m); accumuler(m); finDeRonde(m);
  const a = annoncesPleines(m).find(x => x.tAnnonce === 1799);
  assert.ok(a && a.genre === 2, 'lampe annoncée');
  assert.deepEqual([a.cx, a.cy, a.c0], [gx, gy, indice(m, gx, gy)], 'l\'annonce porte le centre du gisement (barycentre), la cellule visée pour l\'écran');
  const disque = [], hors = [];
  for (let k = 0; k < org.n; k++) { const i = org.liste[k], [x, y] = xy(m, i); ((x - gx) ** 2 + (y - gy) ** 2 <= 16 ? disque : hors).push(i); }
  assert.ok(disque.includes(H) && disque.length > 30, `${disque.length} cellules dans le disque, le cœur compris`);
  for (m.tic = 1800; m.tic < 3599; m.tic++) { effetsDates(m); accumuler(m); }
  effetsDates(m); accumuler(m); finDeRonde(m);
  assert.equal(a.etat, 1, 'la lampe tombe à la fin de la ronde suivante');
  for (const i of disque) assert.equal(m.proprio[i], org.id, 'rien ne brûle avant le premier tic de la lampe');
  m.tic = 3600; effetsDates(m);
  for (const i of disque) assert.equal(m.proprio[i], i === H ? org.id : 0, `cellule ${xy(m, i)} : brûlée, sauf le cœur`);
  for (const i of hors) assert.equal(m.proprio[i], org.id, 'hors du disque, rien ne brûle');
  assert.equal(evts(m, 'intervention').at(-1).genre, 2);
  assert.ok(m.etatJ2.sorti[0] > 0 && Math.abs(matiere(m, 0) - M0) <= 1e-12 * Math.max(1, M0), 'matière sortie, invariant tenu');
  // cicatrice : fin = extinction (3 599 + 600 + 1) + 600 = 4 800, lue dès la chute (plus de 360 tics avant la fin)
  const b = disque.find(i => i !== H);
  assert.equal(naissanceCicatrice(m, 0, b), false, 'rien ne naît sur une case brûlée pendant la lampe');
  const l = m.etatJ2.cicatrices.find(c => c.fin === 4800);
  assert.ok(l && l.x === gx && l.y === gy && l.rayon === 4, `ligne de cicatrice du disque : ${JSON.stringify(m.etatJ2.cicatrices.filter(c => c.fin > 0))}`);
  // une cellule entrée dans le disque pendant la lampe (case jamais brûlée) brûle au tic suivant, et cicatrise
  const neuve = indice(m, gx + 3, gy + 2);
  assert.equal(m.proprio[neuve], 0); assert.ok(naitre(m, org, neuve, 1));
  m.tic = 3700; effetsDates(m);
  assert.equal(m.proprio[neuve], 0, 'brûlée'); assert.equal(naissanceCicatrice(m, 0, neuve), false);
  // extinction : à 4 200, plus rien ne brûle ; la cicatrice tient jusqu'à 4 799 et s'efface à 4 800
  m.tic = 4200; effetsDates(m); assert.ok(naitre(m, org, indice(m, gx + 3, gy - 2), 1));
  m.tic = 4201; effetsDates(m); assert.equal(m.proprio[indice(m, gx + 3, gy - 2)], org.id, 'lampe éteinte : la cellule reste');
  m.tic = 4799; assert.equal(naissanceCicatrice(m, 0, b), false);
  m.tic = 4800; assert.equal(naissanceCicatrice(m, 0, b), true, 'cicatrice échue');
  // sansIntervention : annonce faite, rien ne brûle
  const e = dessinBloc(480), n = e.monde;
  for (let y = gy - 2; y <= gy + 2; y++) for (let x = gx - 2; x <= gx + 2; x++) if ((x - gx) ** 2 + (y - gy) ** 2 <= 4) n.gisement[indice(n, x, y)] = 1;
  configurerObservateur(n, L89, { vigilanceDepart: 8, refLieu: 2000, sansIntervention: true });
  for (n.tic = 1799; n.tic <= 3600; n.tic++) { effetsDates(n); accumuler(n); if (n.tic % 1800 === 1799) finDeRonde(n); }
  assert.equal(e.org.n, 480, 'sans intervention, rien ne brûle');
});

test('décision 89 (a) : données de la lampe qui brûle — forme, gisement, rayon, cicatrice (au plus une ronde) ; refusées', () => {
  const ok = lampe => { const d = dessinBloc(40); configurerObservateur(d.monde, { ...LAMPE, lampe }, { vigilanceDepart: 8 }); return d.monde.etatJ2.observateur; };
  const O = ok({ forme: 'gisement', gisement: 3, rayon: 4, duree: 720, cicatrice: 600 });
  assert.deepEqual([O.forme, O.lampeGisement, O.lampeRayon, O.lampeCicatrice, O.duree], [1, 4, 4, 600, 720], 'gisement du lieu 3 : numéro 4 du monde');
  assert.equal(ok({ fu10: 40, duree: 600, octants: 2 }).forme, 0, 'sans forme : les octants de la décision 88');
  for (const lampe of [
    { forme: 'carre', gisement: 3, rayon: 4, duree: 720, cicatrice: 600 },
    { forme: 'gisement', gisement: -1, rayon: 4, duree: 720, cicatrice: 600 },
    { forme: 'gisement', gisement: 3, rayon: 0, duree: 720, cicatrice: 600 },
    { forme: 'gisement', gisement: 3, rayon: 4, duree: 720, cicatrice: 0 },
    { forme: 'gisement', gisement: 3, rayon: 4, duree: 720, cicatrice: 1801 },
    { forme: 'gisement', gisement: 3, rayon: 4, duree: 720, cicatrice: 600, abri: { x: 1, y: 1, rayon: 2 } },
  ]) assert.throws(() => ok(lampe), RangeError, JSON.stringify(lampe));
});

// ---------------------------------------------------------------------------------------------- parties jouées

/** La partie de référence (graine 7, joueur à intentions), l'observateur configuré ; `avant(monde)` avant chaque tic. */
function partie(donnees, { vigilanceDepart = 0, graine = 7, journal = null, options = {} } = {}) {
  const { monde, org } = sceneReference({ graine });
  configurerObservateur(monde, donnees, { vigilanceDepart, refLieu: 2000, ...options });
  const joueur = journal ? null : creerJoueurIntentions(monde, org);
  const parTic = new Map(); if (journal) for (const c of journal) { const { tic, ...rest } = c; if (!parTic.has(tic)) parTic.set(tic, []); parTic.get(tic).push(rest); }
  return {
    monde, org, avantTic: m => { if (joueur) joueur.tic(); else for (const c of parTic.get(m.tic) ?? []) soumettre(m, c); },
  };
}
function jouer(p, jusque, chaqueTic = null) {
  const ev = [];
  while (p.monde.tic < jusque) { p.avantTic(p.monde); avancer(p.monde); for (const e of p.monde.evenements) if (e.type === 'annonce' || e.type === 'intervention') ev.push({ ...e }); if (chaqueTic) chaqueTic(p.monde); p.monde.evenements.length = 0; }
  return ev;
}

test('J2-14 (a, c) : partie jouée, laborantin — annonce à 1 799, lampe à 3 599 ; matière à 1e-12 à chaque tic ; journal rejoué, même empreinte', () => {
  const p = partie(LAMPE, { vigilanceDepart: 12 }), M0 = matiere(p.monde, 0);
  let pire = 0;
  const ev = jouer(p, 3700, m => { const e = Math.abs(matiere(m, 0) - M0); if (e > pire) pire = e; });
  assert.ok(pire <= 1e-12 * Math.max(1, M0), `matière : écart ${pire}`);
  const an = ev.filter(e => e.type === 'annonce'), iv = ev.filter(e => e.type === 'intervention');
  assert.ok(an.length >= 1 && an[0].tic === 1799 && an[0].genre === 2 && an[0].tEffet === 3599, JSON.stringify(an));
  assert.ok(iv.length === 1 && iv[0].tic === 3599 && iv[0].genre === 2 && iv[0].cellules > 0, JSON.stringify(iv));
  const q = partie(LAMPE, { vigilanceDepart: 12, journal: p.monde.journal });
  const ev2 = jouer(q, 3700);
  assert.equal(empreinteMonde(q.monde), empreinteMonde(p.monde), 'journal rejoué : même empreinte');
  assert.deepEqual(ev2, ev);
  // la lampe passe par le point d'appel facteurEntretien de tissu.js : la branche sansIntervention, même journal, perd
  // moins de tissu sur les 100 tics éclairés (même partie jusqu'au tic 3 599)
  const r = partie(LAMPE, { vigilanceDepart: 12, journal: p.monde.journal, options: { sansIntervention: true } });
  jouer(r, 3599);
  const pertes = w => w.organismes[1].etat.cumul.pertes[0];
  const avant = partie(LAMPE, { vigilanceDepart: 12, journal: p.monde.journal }); jouer(avant, 3599);
  assert.equal(pertes(r.monde), pertes(avant.monde), 'mêmes pertes avant la lampe');
  jouer(r, 3700);
  assert.ok(pertes(p.monde) > pertes(r.monde), `la lampe coûte du tissu : ${pertes(p.monde)} contre ${pertes(r.monde)} sans elle`);
});

test('J2-14 (c) : partie jouée, scalpel — prélèvement à 3 599, sorti[k] dans l\'invariant à 1e-12 à chaque tic ; journal rejoué, même empreinte', () => {
  const p = partie(SCALPEL), M0 = matiere(p.monde, 0);
  let pire = 0;
  const ev = jouer(p, 3700, m => { const e = Math.abs(matiere(m, 0) - M0); if (e > pire) pire = e; });
  assert.ok(pire <= 1e-12 * Math.max(1, M0), `matière : écart ${pire}`);
  const an = ev.filter(e => e.type === 'annonce'), iv = ev.filter(e => e.type === 'intervention');
  assert.ok(an.length === 2 && an[0].tic === 1799 && an[1].tic === 3599 && an.every(e => e.genre === 1), JSON.stringify(an));
  assert.ok(iv.length === 1 && iv[0].tic === 3599 && iv[0].genre === 1 && iv[0].cellules >= 1, JSON.stringify(iv));
  assert.ok(p.monde.etatJ2.sorti[0] > 0 && Math.abs(iv[0].matiere - p.monde.etatJ2.sorti[0]) <= 1e-9);
  const q = partie(SCALPEL, { journal: p.monde.journal });
  const ev2 = jouer(q, 3700);
  assert.equal(empreinteMonde(q.monde), empreinteMonde(p.monde), 'journal rejoué : même empreinte');
  assert.deepEqual(ev2, ev);
});

test('J2-14 (b) : une Poussée lancée dans les 60 derniers tics d\'une ronde ne change pas la cible ; son couloir compte le |Qm| figé au départ', () => {
  const sans = partie(SCALPEL), avec = partie(SCALPEL);
  jouer(sans, 1745); jouer(avec, 1745);
  assert.equal(empreinteMonde(avec.monde), empreinteMonde(sans.monde));
  const m = avec.monde, org = avec.org, e = org.etat.intentions[0];
  assert.ok(e, 'une épingle'); assert.ok(org.etat.coeurs[0].tresor[0] >= 1, 'un trésor');
  const qAvant = Float64Array.from({ length: 4 * m.N }, (_, a) => { let q = 0; for (let k = 0; k < m.K; k++) q += Math.abs(m.Qm[k][a]); return q; });
  soumettre(m, { type: 'pousser', org: 1, epingle: e.n });
  let lancees = 0;
  jouer(avec, 1746, w => { lancees += w.evenements.filter(x => x.type === 'poussee').length; });
  assert.equal(lancees, 1, 'la Poussée est lancée au tic 1 745');
  const fige = m.qmFige; let n = 0;
  for (let a = 0; a < fige.length; a++) if (fige[a] >= 0) { n++; assert.equal(fige[a], qAvant[a], `arête ${a} : |Qm| figé au départ`); }
  assert.ok(n > 20, `un couloir (${n} arêtes)`);
  // le couloir va du cœur à l'épingle : une arête figée touche la cellule du cœur, une autre l'épingle
  const touche = i => [0, 1, 2, 3].some(c => fige[4 * i + c] >= 0) || [0, 2, 4, 6].some(d => fige[arete(m, i, d ^ 1)] >= 0);
  assert.ok(touche(org.etat.coeurs[0].cellule), 'au cœur'); assert.ok(touche(e.y * m.L + e.x), 'à l\'épingle');
  // largeur 6 : aucune cellule du couloir à plus de 3 cellules (pas nominaux 5 et 7 : 15) d'une autre du couloir qui
  // soit sur le chemin… on vérifie la borne simple : le couloir ne dépasse pas la boîte englobante élargie de 3 cellules
  const [cx, cy] = xy(m, org.etat.coeurs[0].cellule), x0 = Math.min(cx, e.x) - 3, x1 = Math.max(cx, e.x) + 3, y0 = Math.min(cy, e.y) - 3, y1 = Math.max(cy, e.y) + 3;
  for (let a = 0; a < fige.length; a++) if (fige[a] >= 0) { const [x, y] = xy(m, a >> 2); assert.ok(x >= x0 && x <= x1 && y >= y0 && y <= y1, `arête ${a} hors du couloir`); }
  const evS = jouer(sans, 1830), evA = jouer(avec, 1830);
  const cS = evS.find(x => x.type === 'annonce'), cA = evA.find(x => x.type === 'annonce');
  assert.ok(cS && cA); assert.equal(cA.cible, cS.cible, 'même cible avec et sans la Poussée');
  assert.ok(Array.from(m.qmFige).every(v => v === -1), 'le couloir est rendu à la fin de la Poussée');
});

// ---------------------------------------------------------------------------------------------- état déclaré

test('observateur : état déclaré — reprise d\'un instantané et copie au milieu d\'une ronde : mêmes accumulateurs, même annonce, même empreinte', () => {
  for (const [donnees, vig] of [[LAMPE, 12], [SCALPEL, 0]]) {
    const creer = () => { const p = partie(donnees, { vigilanceDepart: vig }); return { monde: p.monde, avantTic: p.avantTic }; };
    const r = harnaisPrises(creer, { prises: [1790, 3590], duree: 30, pas: 10 });
    assert.deepEqual(r.ecarts, [], `${donnees.type} : ${r.ecarts}`);
    assert.ok(r.comparaisons >= 6);
    // les accumulateurs repris égalent ceux de la partie continue (où qu'ils soient gardés)
    const p = creer(); jouer({ monde: p.monde, avantTic: p.avantTic }, 1700);
    const s = JSON.parse(JSON.stringify(instantane(p.monde))), A = lireAccumulateurs(p.monde);
    assert.ok(A.extraction > 0 || A.structures.some(l => l.somme > 0), 'des accumulateurs non nuls');
    const q = creer(); restaurer(q.monde, s);
    assert.deepEqual(lireAccumulateurs(q.monde), A, `${donnees.type} : instantané`);
    const c = creer(); copierMondeDans(c.monde, p.monde);
    assert.deepEqual(lireAccumulateurs(c.monde), A, `${donnees.type} : copie`);
    jouer({ monde: p.monde, avantTic: p.avantTic }, 1810); jouer({ monde: q.monde, avantTic: q.avantTic }, 1810); jouer({ monde: c.monde, avantTic: c.avantTic }, 1810);
    assert.deepEqual(ob(q.monde).annonces, ob(p.monde).annonces); assert.deepEqual(ob(c.monde).annonces, ob(p.monde).annonces);
    assert.equal(empreinteMonde(q.monde), empreinteMonde(p.monde)); assert.equal(empreinteMonde(c.monde), empreinteMonde(p.monde));
  }
});

test('observateur : un monde sans observateur configuré garde l\'empreinte du J1 (champs neufs neutres)', () => {
  const { monde, org } = sceneReference({ graine: 7 }), j = creerJoueurIntentions(monde, org);
  for (let t = 0; t < 400; t++) { j.tic(); avancer(monde); }
  assert.ok(Array.from(monde.lampe).every(v => v === 0)); assert.ok(Array.from(monde.qmFige).every(v => v === -1));
  assert.ok(!('genre' in monde.etatJ2.observateur), 'rien de configuré');
});

test('observateur : zéro allocation des étapes de l\'observateur (relevé, accumulateurs) après la chauffe', () => {
  const r = spawnSync(process.execPath, ['--expose-gc', '--no-concurrent-recompilation', ALLOC], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  for (const ligne of r.stdout.trim().split('\n')) {
    const m = JSON.parse(ligne);
    assert.ok(m.nouveaux <= 1024, `${m.groupe} : ${m.nouveaux} octets sur ${m.appels} appels`);
  }
});

// Correction après la contre-épreuve du lot corps (défaut 6) : J2-15 (règle) relu selon la décision 58 (§ 0.10 : « J2-15
// se lit sur la différence Pertes + Recyclé avec et sans lampe (§ 3.11 l'emporte) »). La lampe passe par le point d'appel
// facteurEntretien de tissu.js (§ 3.11) : son surcoût est la résorption du tissu éclairé, rangée en Pertes (la part brûlée)
// et en Recyclé (la part rendue à la réserve). Branche avec la lampe, et branche sansIntervention (option d'essai de J2-15)
// au même journal : identiques jusqu'à l'application (tic 3 599) ; sur les 1 800 tics qui suivent, Pertes et Recyclé sont
// chacun plus hauts avec la lampe (les deux termes se publient à part), et leur somme est le surcoût que J2-15 lit.
test('J2-15 (règle, décision 58) : le surcoût de la lampe se lit sur la différence Pertes + Recyclé avec et sans lampe — mêmes jusqu\'à l\'application, puis chacun plus haut sous la lampe sur 1 800 tics', () => {
  const p = partie(LAMPE, { vigilanceDepart: 12 });
  const ev = jouer(p, 3599);
  const r = partie(LAMPE, { vigilanceDepart: 12, journal: p.monde.journal, options: { sansIntervention: true } });
  jouer(r, 3599);
  const lignes = w => { const c = w.organismes[1].etat.cumul; return { pertes: c.pertes[0], recycle: c.recycle[0] }; };
  assert.deepEqual(lignes(r.monde), lignes(p.monde), 'mêmes Pertes et même Recyclé avant la lampe');
  // (l'empreinte, elle, diffère : l'option sansIntervention est dans l'état déclaré de l'observateur)
  assert.deepEqual([r.monde.organismes[1].n, r.monde.etatJ2.observateur.points], [p.monde.organismes[1].n, p.monde.etatJ2.observateur.points], 'même corps et mêmes points jusqu\'au tic 3 599');
  const a0 = lignes(p.monde);
  const iv = jouer(p, 3599 + 1800).filter(e => e.type === 'intervention');
  jouer(r, 3599 + 1800);
  assert.ok(iv.length >= 1 && iv[0].tic === 3599 && iv[0].genre === 2 && iv[0].cellules > 0, `la lampe tombe au tic 3 599 : ${JSON.stringify(iv)}`);
  const avec = lignes(p.monde), sans = lignes(r.monde);
  const dPertes = avec.pertes - sans.pertes, dRecycle = avec.recycle - sans.recycle;
  assert.ok(dPertes > 0, `Pertes : ${avec.pertes - a0.pertes} avec la lampe, ${sans.pertes - a0.pertes} sans`);
  assert.ok(dRecycle > 0, `Recyclé : ${avec.recycle - a0.recycle} avec la lampe, ${sans.recycle - a0.recycle} sans`);
  console.log(`J2-15 (règle) : surcoût de la lampe sur 1 800 tics, Pertes ${dPertes.toFixed(3)} S + Recyclé ${dRecycle.toFixed(3)} S = ${(dPertes + dRecycle).toFixed(3)} S (graine 7)`);
  void ev;
});
