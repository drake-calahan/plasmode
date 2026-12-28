// Aide des essais du coût du candidat raid (lot R9b du J3, décision 134 ; J3-23 (b)).
//
// sceneRivalesRaid : la scène dessinée de `tools/perf.mjs --rivales --raid` (lot R9, lot-r9.md § 5.2), refaite ici avec
// une graine (perf.mjs la construit dans sa fonction, sans l'exporter) : un joueur de 5 000 cellules dont 22 Ponts servent
// chacun un gisement à portée de Carmin, Azur et Carmin de 5 000 cellules chacune, acte II, K = 2, 40 passes des
// structures, `raids: { desRonde: 1 }`, 3 jetons pour chacun. La construction est celle de perf.mjs (construire(true) avec
// o.raid), ligne à ligne.
//
// coteIsoleReference : le calcul du côté isolé du lot R9 (carmin.js à 95fb9a6, coteIsole et atteindre), recopié ici tel
// quel (la recherche depuis les cœurs non provisoires à travers les cellules du joueur, pont et 8 voisines ôtés, puis le
// parcours de toute la liste) : la forme d'avant de la réécriture du lot R9b. Complété au lot R9c par la règle de la décision 139 (c) : un
// cœur dans l'anneau reste du côté relié (le seul ajout, marqué). choixReference rejoue avec lui la sélection
// du pont de candidatRaid (même boucle, mêmes départages) et rend ce que candidatRaid range dans monde.travail.raid.choix.
//
// sortiesRaid (ajout du lot R9b, après le code de la décision 134) : ce que rend candidatRaid lui-même (l'épingle, la
// cellule du pont, le prix et les gains par nutriment), sur la scène dessinée (tic 2) et à chaque décision de sceneRaid
// (de base et à deux ponts, les variantes du lot R9) jusqu'au tic 700, graine g ; relevé au code du lot R9 dans
// tests/donnees/sorties-raid-r9b.json.
import { creerMonde, arete, VX, VY, avancer } from '../../src/logique/monde.js';
import { installerRegles } from '../../src/logique/regles.js';
import { creerCorps, naitre, nouveauCoeur } from '../../src/logique/corps.js';
import { poserGisement } from '../../src/logique/sol.js';
import { passeStructures, lireStructures } from '../../src/logique/structures/index.js';
import { nouveauJeton } from '../../src/logique/intention.js';
import { distanceRivale, nouveauCandidat, preparerEstimateurs, invaliderEstimateurs } from '../../src/logique/rivales/estimateurs.js';
import { deciderRivale } from '../../src/logique/rivales/rivale.js';
import { viderRaid, candidatRaid } from '../../src/logique/rivales/carmin.js';
import { sceneRaid } from '../../src/logique/scenes.js';

export function sceneRivalesRaid({ graine = 1 } = {}) {
  const monde = creerMonde({ largeur: 220, hauteur: 160, graine, nutriments: 2 });
  installerRegles(monde, { structures: {} });
  monde.etat.acte = 2;
  const J = creerCorps(monde, { nom: 'joueur', joueur: true, surcharges: { Dmax: 400 } }), A = creerCorps(monde, { nom: 'azur' });
  A.etatJ2.souche = 2; A.etatJ2.rivale = true;
  const C = creerCorps(monde, { nom: 'carmin' });
  C.etatJ2.souche = 3; C.etatJ2.rivale = true;
  const L = monde.L, vivant = (org, x, y) => { const i = y * L + x; if (!monde.proprio[i] && !monde.mur[i]) naitre(monde, org, i, 1); return i; };
  const lier = (a, b, D) => { const dx = b % L - a % L, dy = ((b / L) | 0) - ((a / L) | 0); for (let k = 0; k < 8; k++) if (VX[k] === dx && VY[k] === dy) { const e = arete(monde, a, k); monde.D[e] = D; monde.Qm[0][e] = 1; return; } };
  const veine = (x0, y0, x1, y1, D) => { let p = -1; const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)); for (let t = 0; t <= n; t++) { const i = vivant(J, Math.round(x0 + (x1 - x0) * t / n), Math.round(y0 + (y1 - y0) * t / n)); if (p >= 0 && p !== i) lier(p, i, D); p = i; } };
  const coeur = (org, x, y, tresor) => { const c = nouveauCoeur(monde.K); c.cellule = y * L + x; c.tresor[0] = tresor; org.etat.coeurs.push(c); };
  for (let y = 58; y <= 81; y++) for (let x = 12; x <= 60; x++) vivant(J, x, y);
  coeur(J, 36, 70, 0);
  veine(36, 70, 36, 82, 200); veine(36, 82, 205, 82, 200);
  for (let b = 0; b < 22; b++) {
    const x = 20 + 8 * b; veine(x, 82, x, 95, 60);
    poserGisement(monde, { k: 0, x, y: 96, rayon: 2, quantite: 50, richesse: 1.5, odorat: 0 });
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if (dx * dx + dy * dy <= 4) vivant(J, x + dx, 96 + dy);
  }
  for (let y = 57; y >= 2 && J.n < 5000; y--) for (let x = 12; x <= 209 && J.n < 5000; x++) vivant(J, x, y);
  for (let y = 99; y <= 148; y++) for (let x = 10; x <= 109; x++) vivant(A, x, y);
  coeur(A, 60, 124, 10);
  for (let y = 99; y <= 148; y++) for (let x = 110; x <= 209; x++) vivant(C, x, y); coeur(C, 160, 124, 10);
  for (let y = 93; y <= 98; y++) for (let x = 10; x <= 209; x++) if (monde.proprio[y * L + x] === 0) monde.territoire[y * L + x] = x <= 109 ? A.id : C.id;
  for (let k = 0; k < 40; k++) { monde.tic += 10; passeStructures(monde); monde.evenements.length = 0; }
  if (monde.etatJ2.lieu === undefined || monde.etatJ2.lieu === null) monde.etatJ2.lieu = {};
  monde.etatJ2.lieu.raids = { desRonde: 1 };
  for (const org of [J, A, C]) while (org.etat.jetons.length < 3) org.etat.jetons.push(nouveauJeton());
  return { monde, joueur: J, azur: A, carmin: C };
}

const PORTEE = 60, GISEMENTS_RAID = 8;
const ouvertPas = (monde, i, d) => (monde.mur[i + monde.pasX[d]] | monde.mur[i + monde.pasY[d]]) === 0;

/** Le côté isolé du pont P du joueur q, à la façon du lot R9 : { ng (−1 si aucune cellule isolée), gis, matiere }. */
export function coteIsoleReference(monde, q, P) {
  const { proprio, voisin, gisement } = monde, Q = monde.organismes[q], Gs = monde.etat.gisements;
  const ote = new Uint8Array(monde.N), vu = new Uint8Array(monde.N);
  for (let a = 0; a < P.nCellules; a++) {
    const c = P.cellules[a]; ote[c] = 1;
    for (let d = 0; d < 8; d++) { const j = c + voisin[d]; if (proprio[j] === q) ote[j] = 1; }
  }
  const file = [];
  for (const h of Q.etat.coeurs) { const i = h.cellule; if (h.provisoire === 1 || i < 0 || proprio[i] !== q || ote[i] === 1 || vu[i] === 1) continue; vu[i] = 1; file.push(i); }
  // (décision 139 c du cahier du J3, lot R9c : un cœur dans l'anneau reste du côté relié ; la recherche part, à sa place,
  // des cellules non ôtées du joueur les plus proches de lui, en pas à travers ses cellules ôtées. Ajouté au calcul du
  // lot R9, qui sautait le cœur ôté : forme d'avant, la seule ligne qui précède.)
  for (const h of Q.etat.coeurs) {
    const c0 = h.cellule; if (h.provisoire === 1 || c0 < 0 || proprio[c0] !== q || ote[c0] !== 1) continue;
    let couche = [c0]; const vus = new Set(couche), graines = [];
    while (couche.length && !graines.length) {
      const suite = [];
      for (const i of couche) for (let d = 0; d < 8; d++) {
        const j = i + voisin[d]; if (proprio[j] !== q || vus.has(j) || !ouvertPas(monde, i, d)) continue;
        vus.add(j); if (ote[j] === 1) suite.push(j); else graines.push(j);
      }
      couche = suite;
    }
    for (const j of graines) if (vu[j] === 0) { vu[j] = 1; file.push(j); }
  }
  for (let lu = 0; lu < file.length; lu++) {
    const i = file[lu];
    for (let d = 0; d < 8; d++) { const j = i + voisin[d]; if (proprio[j] !== q || ote[j] === 1 || vu[j] === 1 || !ouvertPas(monde, i, d)) continue; vu[j] = 1; file.push(j); }
  }
  const gis = []; let isolees = 0, matiere = 0;
  for (let a = 0; a < Q.n; a++) {
    const i = Q.liste[a]; if (vu[i] === 1 || ote[i] === 1) continue;
    isolees++;
    const g = gisement[i]; if (g === 0) continue;
    if (gis.includes(g) || gis.length >= GISEMENTS_RAID) continue;
    gis.push(g); matiere += Gs[g].reste;
  }
  return { ng: isolees === 0 ? -1 : gis.length, gis, matiere };
}

/**
 * La sélection du pont de candidatRaid (lot R9) avec coteIsoleReference : { pont, cellulePont, nGis, gis } (pont −1 sans
 * pont retenu). La session de d_r de r doit être ouverte (preparerEstimateurs), comme pour candidatRaid. (Lot R9b, m3 de
 * contre-r9.md : `premier`, s'il est donné, reçoit dans .numero le numéro du premier pont, dans l'ordre de
 * lireStructures, qui passe les mêmes filtres : ce que viserait la mutation D7 ; −1 sans.)
 */
export function choixReference(monde, premier = null) {
  const J = monde.organismes[1], L = monde.L, S = [], ns = lireStructures(monde, J, S);
  let best = -1, bm = -1, ch = { pont: -1, cellulePont: -1, nGis: 0, gis: [] };
  if (premier !== null) premier.numero = -1;
  for (let s = 0; s < ns; s++) {
    const P = S[s];
    if (P.type !== 'pont' || !(P.a.isole >= 1) || P.nCellules === 0) continue;
    let mi = -1, md = Infinity;
    for (let a = 0; a < P.nCellules; a++) {
      const v = P.cellules[a], vx = v % L, vy = (v - vx) / L;
      let dv = Infinity;
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
        if (dx * dx + dy * dy > 4) continue;
        const X = vx + dx, Y = vy + dy; if (X < 1 || Y < 1 || X >= L - 1 || Y >= monde.H - 1) continue;
        const x = distanceRivale(monde, Y * L + X); if (x < dv) dv = x;
      }
      if (dv < md || (dv === md && v < mi)) { mi = v; md = dv; }
    }
    if (!(md <= PORTEE)) continue;
    const c = coteIsoleReference(monde, 1, P);
    if (c.ng <= 0) continue;
    if (premier !== null && !(premier.numero >= 0)) premier.numero = P.numero;
    if (c.matiere > bm || (c.matiere === bm && P.numero < S[best].numero)) { best = s; bm = c.matiere; ch = { pont: P.numero, cellulePont: mi, nGis: c.ng, gis: c.gis.slice() }; }
  }
  return ch;
}

const remettre = R => { R.etat.intentions.length = 0; for (const j of R.etat.jetons) { j.etat = 0; j.fin = -1; j.x = -1; j.y = -1; j.type = 0; } for (const t of R.etatJ2.telegraphes) { t.genre = 0; t.tEffet = -1; } if (R.etatJ2.raid !== undefined) { viderRaid(R.etatJ2.raid); R.etatJ2.dernierRaidRonde = 0; } };

/** Les dix premières décisions de Carmin sur la scène dessinée de la graine g (comme perf.mjs : tic 2 + 10 k, état remis). */
export function decisionsCarmin(g, n = 10) {
  const { monde, azur, carmin } = sceneRivalesRaid({ graine: g }), s = new Int32Array(8), l = [];
  for (let k = 0; k < n; k++) { remettre(azur); remettre(carmin); monde.tic = 2 + 10 * k; deciderRivale(monde, carmin.id, s); monde.evenements.length = 0; l.push(Array.from(s)); }
  return l;
}

// la sortie de candidatRaid sur l'état présent (null s'il rend faux)
function sortieRaid(monde, r) {
  const sortie = nouveauCandidat(), g = new Float64Array(5);
  preparerEstimateurs(monde, r);
  let existe;
  try { existe = candidatRaid(monde, r, sortie, g, 3); } finally { invaliderEstimateurs(monde); }
  return existe ? { tic: monde.tic, genre: sortie.genre, x: sortie.x, y: sortie.y, rang: sortie.rang, prix: sortie.prix, g: Array.from(g) } : null;
}

/** Les sorties de candidatRaid de la graine g : scène dessinée au tic 2, puis sceneRaid de base et à deux ponts. */
export function sortiesRaid(g) {
  const l = [];
  const { monde: m0, carmin: c0 } = sceneRivalesRaid({ graine: g });
  m0.tic = 2; l.push(sortieRaid(m0, c0.id));
  for (const o of [{}, { deuxPonts: true }]) {
    const { monde, carmin } = sceneRaid({ graine: g, ...o });
    while (monde.tic < 700) {
      if (monde.tic % 10 === 2 && carmin.etatJ2.raid.phase === 0) l.push(sortieRaid(monde, carmin.id));
      avancer(monde); monde.evenements.length = 0;
    }
  }
  return l;
}
