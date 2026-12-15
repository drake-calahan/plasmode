// Cahier du jalon 2, § 5.8 et § 7.7, tâche 6 (lot L) : les grandeurs des chroniques, définies une fois sur le monde dans
// tools/grandeurs.mjs (J2-51, part de L). Chaque définition de la table du § 5.8 est jugée ici sur un monde fabriqué dont
// la valeur est connue à la main (valeur exacte) ; puis grandeursDe(partie) lit le monde par mondeDe, ne change rien à la
// partie (aucun état neuf, empreinte et suite de la partie identiques) et rend deux fois la même chose.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { creerMonde, empreinteMonde } from '../src/logique/monde.js';
import { installerRegles } from '../src/logique/regles.js';
import { creerCorps, naitre } from '../src/logique/corps.js';
import { placerCoeur } from '../src/logique/coeur.js';
import { poserGisement } from '../src/logique/sol.js';
import { installerLieu } from '../src/logique/lieux/regle.js';
import { goal } from '../src/logique/lieux/objectifs.js';
import { configurerObservateur } from '../src/logique/observateur.js';
import { typeDe, TYPES } from '../src/logique/structures/types.js';
import { E_INIT, E_NPISTES, E_TB, M, NF, P_TYPE, P_NUM, P_CONFIRME, P_LATENT, P_ETEINTE, P_CLASSE, P_DEB, P_N, P_MANQUES, P_A } from '../src/logique/structures/etat.js';
import { TB_APERCU_CRAN, TB_APERCU_CURIOSITE, TB_APERCU_EXPLORATRICES, TB_APERCU_GARDE } from '../src/logique/trame-format.js';
import { LIBRE, PRIS, IMMOBILISE, VERROUILLE } from '../src/logique/intention.js';
import { creerPartie, avancerPartie, mondeDe, empreintePartie } from '../src/jeu/partie.js';
import { lancerFantome, avancerFantome, resultatFantome } from '../src/jeu/fantome.js';
import * as G from '../tools/grandeurs.mjs';

const W = 40, H = 20;
const UN_MOINS_E_M3 = 0.950212931632136;   // 1 − e^−3 (rendre.js)
const lieuJSON = nom => JSON.parse(readFileSync(new URL(`../src/logique/lieux/${nom}.json`, import.meta.url), 'utf8'));

/**
 * Le monde fabriqué : 40 × 20, règles du J2 (structures comprises), acte I ; trois gisements (numéros du monde 1 à 3,
 * du lieu 0 à 2) : F0 en (20, 7), rayon 2, 500 S par cellule (13 cellules, 6 500 S, riche) ; F1 en (3, 3), rayon 1,
 * 30 S par cellule (5 cellules, 150 S, petite) ; F2 en (35, 16), rayon 1, sansTache ; le joueur (organisme 1) et Azur
 * (organisme 2, souche 2), sans cellule ; la règle du lieu (fin 7 200, un flocon). Rien n'est révélé.
 */
function monde0() {
  const monde = creerMonde({ largeur: W, hauteur: H, graine: 3 });
  installerRegles(monde);
  monde.etat.acte = 1;
  poserGisement(monde, { x: 20, y: 7, rayon: 2, quantite: 500 });
  poserGisement(monde, { x: 3, y: 3, rayon: 1, quantite: 30 });
  poserGisement(monde, { x: 35, y: 16, rayon: 1, quantite: 30 });
  const a = creerCorps(monde, { nom: 'joueur', joueur: true, surcharges: { gExploratrice: 0 } });
  const b = creerCorps(monde, { nom: 'azur', surcharges: { gExploratrice: 0 } });
  b.etatJ2.souche = 2;
  installerLieu(monde, { nom: 'essai', fin: 7200, objectif: { type: 'flocons', n: 1, exclus: [] } });
  monde.etatJ2.sansTache[3] = 1;
  const R = monde.etat.gisementsReveles;
  for (let g = 0; g < R.length; g++) R[g] = 0;
  return { monde, a, b, ix: (x, y) => y * W + x };
}
// naît chaque cellule de `cellules` ([x, y]) à l'organisme, masse 1
function semer(monde, org, cellules, ix) { for (const [x, y] of cellules) assert.ok(naitre(monde, org, ix(x, y), 1), `naissance (${x}, ${y})`); }
const ligne = (x0, x1, y) => Array.from({ length: x1 - x0 + 1 }, (_, k) => [x0 + k, y]);
const toutReveler = org => org.revele.fill(1);
// aucun gisement révélé (les naissances en révèlent : sol.js, revelerAutour)
const cacher = monde => { const R = monde.etat.gisementsReveles; for (let g = 0; g < R.length; g++) R[g] = 0; };

// ---------------------------------------------------------------- taches et flocons

test('§ 5.8, taches : les gisements non révélés, sauf sansTache ; centre, rayon r + 6 et classe de la tache du J1 (sol.js)', () => {
  const { monde } = monde0();
  monde.etat.gisementsReveles[1] = 1;   // F0 révélé au joueur : un flocon, plus une tache
  const t = G.taches(monde);
  assert.equal(t.length, 1, 'F1 seul : F0 est révélé, F2 est sansTache');
  assert.deepEqual([t[0].numero, t[0].rayon, t[0].classe], [1, 7, 'petite']);
  // le centre est celui de la tache floue (décalé du centre du gisement, sol.js, tache) : à au plus 6 cellules
  assert.ok(Math.abs(t[0].cx - 3) <= 6 && Math.abs(t[0].cy - 3) <= 6);
  monde.etatJ2.sansTache[3] = 0;
  assert.deepEqual(G.taches(monde).map(x => [x.numero, x.rayon, x.classe]), [[1, 7, 'petite'], [2, 7, 'petite']]);
  monde.etat.gisementsReveles[1] = 0;
  assert.deepEqual(G.taches(monde).map(x => [x.numero, x.classe]), [[0, 'riche'], [1, 'petite'], [2, 'petite']]);
});

test('§ 5.8, flocons : reste, reste initial, débit, rayon ; tenu = au moins 8 cellules reliées à un cœur non provisoire, gisement non vide', () => {
  const { monde, a, ix } = monde0();
  // cœur en (14, 7), ligne jusqu'à (22, 7), plus (19..21, 6) : 8 cellules dans le disque de F0
  semer(monde, a, [...ligne(14, 22, 7), ...ligne(19, 21, 6)], ix);
  placerCoeur(monde, a, ix(14, 7));
  cacher(monde);   // (les naissances ont révélé F0 et F1 au joueur : seule la révélation de F0 est posée ici)
  let dans = 0; for (let i = 0; i < monde.N; i++) if (monde.gisement[i] === 1 && monde.proprio[i] === 1) dans++;
  assert.equal(dans, 8, 'montage : 8 cellules du joueur sur F0');
  monde.etat.gisementsReveles[1] = 1;
  monde.etat.gisements[1].reste = 6400.5; monde.etat.lieu.gisements.debit[1] = 12.25;
  let f = G.flocons(monde, 1);
  assert.equal(f.length, 1);
  assert.deepEqual(f[0], { numero: 0, x: 20, y: 7, reste: 6400.5, resteInitial: 6500, debit: 12.25, rayon: 2, tenu: true });
  // 7 cellules : non tenu
  // (une cellule ôtée du propriétaire seulement : la définition ne lit que le propriétaire et les pas ouverts)
  monde.proprio[ix(21, 6)] = 0;
  f = G.flocons(monde, 1);
  assert.equal(f[0].tenu, false, '7 cellules');
  monde.proprio[ix(21, 6)] = 1;
  assert.equal(G.flocons(monde, 1)[0].tenu, true, 'de nouveau 8');
  // une brèche entre le cœur et le gisement (16, 7) : plus reliées
  monde.proprio[ix(16, 7)] = 0;
  assert.equal(G.flocons(monde, 1)[0].tenu, false, 'non reliées au cœur');
  monde.proprio[ix(16, 7)] = 1;
  // un cœur provisoire ne tient rien
  a.etat.coeurs[0].provisoire = 1;
  assert.equal(G.flocons(monde, 1)[0].tenu, false, 'cœur provisoire');
  a.etat.coeurs[0].provisoire = 0;
  // un gisement vide n'est pas tenu
  monde.etat.gisements[1].reste = 0;
  assert.equal(G.flocons(monde, 1)[0].tenu, false, 'gisement vide');
  // un gisement non révélé à l'organisme n'est pas un flocon
  monde.etat.gisementsReveles[1] = 2;
  assert.deepEqual(G.flocons(monde, 1), []);
  assert.equal(G.flocons(monde, 2).length, 1, 'révélé à l\'organisme 2');
});

// ---------------------------------------------------------------- distances

test('§ 5.8, distance d\'écran du § 2.2 : chanfrein 5-7 sur les pas nominaux, depuis les cellules vivantes, jusqu\'à la cellule la plus proche', () => {
  const { monde, a, ix } = monde0();
  semer(monde, a, [[3, 7]], ix);
  cacher(monde);   // (la naissance a révélé F1 : sa tache n'existerait plus)
  assert.equal(G.distanceA(monde, 1, [ix(7, 7)]), 4, 'quatre pas droits');
  assert.equal(G.distanceA(monde, 1, [ix(6, 10)]), 4.2, 'trois diagonales : 21/5');
  assert.equal(G.distanceA(monde, 1, [ix(9, 7), ix(6, 10), ix(3, 12)]), 4.2, 'la cible la plus proche d\'un ensemble');
  assert.equal(G.distanceA(monde, 1, [ix(3, 7)]), 0, 'sur le corps');
  assert.equal(G.distanceA(monde, 1, []), Infinity, 'sans cible');
  // le centre d'un gisement et celui d'une tache (numéros du lieu)
  assert.equal(G.distanceGisement(monde, 1, 0), G.distanceA(monde, 1, [ix(20, 7)]));
  const t = G.taches(monde).find(x => x.numero === 1);
  assert.equal(G.distanceTache(monde, 1, 1), G.distanceA(monde, 1, [ix(t.cx, t.cy)]));
});

test('§ 5.8, distance d\'écran : les murs bloquent, une diagonale est fermée par un coin bloquant', () => {
  const { monde, a, ix } = monde0();
  semer(monde, a, [[3, 7]], ix);
  for (let y = 6; y <= 8; y++) monde.mur[ix(5, y)] = 1;
  // (3,7) → (4,6) 7 → (4,5) 12 → (5,5) 17 → (6,5) 22 → (7,6) 29 → (7,7) 34
  assert.equal(G.distanceA(monde, 1, [ix(7, 7)]), 6.8);
  assert.equal(G.distanceA(monde, 1, [ix(5, 7)]), Infinity, 'un mur n\'est jamais atteint');
});

test('§ 5.8, distance d\'écran : une cellule étrangère révélée à l\'organisme bloque, cachée elle ne bloque pas ; une cible étrangère prend sa voisine plus un pas', () => {
  const { monde, a, b, ix } = monde0();
  semer(monde, a, [[3, 7]], ix);
  semer(monde, b, [[5, 7]], ix);
  a.revele.fill(0);
  assert.equal(G.distanceA(monde, 1, [ix(7, 7)]), 4, 'Azur cachée au joueur : elle ne bloque pas');
  toutReveler(a);
  // (3,7) → (4,6) 7 → (5,6) 12 → (6,6) 17 → (7,7) 24 ; (5,6) → (6,7) est fermée par le coin (5,7)
  assert.equal(G.distanceA(monde, 1, [ix(7, 7)]), 4.8, 'Azur révélée : elle bloque');
  assert.equal(G.distanceA(monde, 1, [ix(5, 7)]), 2, 'la cellule d\'Azur : sa voisine (4,7) à 5, plus un pas droit');
  // depuis Azur (organisme 2), vers le centre de F0, ses propres cellules sources
  toutReveler(b);
  assert.equal(G.distanceGisement(monde, 2, 0), 15, '(5,7) → (20,7) : 15 pas droits');
});

// ---------------------------------------------------------------- jetons et épingles

test('§ 5.8, jetons (champs 9 et 10, immobilisation et sa fin) et épingles', () => {
  const { monde, a } = monde0();
  monde.tic = 601;   // la trame de ce monde est celle du tic 600
  const J = a.etat.jetons;
  Object.assign(J[0], { etat: PRIS, fin: -1, x: -1, y: -1, type: 0 });
  Object.assign(J[1], { etat: IMMOBILISE, fin: 700, x: -1, y: -1, type: 0 }); a.etatJ2.jetons[1].cause = 1; a.etatJ2.jetons[1].fin = 700;
  a.etat.intentions.push({ n: 3, x: 20, y: 7, type: 1, t0: 100 });
  assert.deepEqual(G.jetons(monde, 1), { libres: 0, pris: 1, verrouilles: 0, immobilises: 1, prochainLibre: -1, finImmobilisation: 700, attentes: [], causes: [0, 1] });
  assert.deepEqual(G.epingles(monde, 1), [{ numero: 3, x: 20, y: 7, type: 'gisement', age: 500 }]);
  Object.assign(J[0], { etat: VERROUILLE, fin: 650, x: 10, y: 4, type: 2 });
  Object.assign(J[1], { etat: LIBRE, fin: -1 }); a.etatJ2.jetons[1].cause = 0;
  a.etat.intentions.length = 0;
  assert.deepEqual(G.jetons(monde, 1), { libres: 1, pris: 0, verrouilles: 1, immobilises: 0, prochainLibre: 650, finImmobilisation: -1, attentes: [{ x: 10, y: 4, type: 2 }], causes: [0, 0] });
  assert.deepEqual(G.epingles(monde, 1), []);
});

// ---------------------------------------------------------------- structures

// une piste visible de type t (classe 0), numéro `numero`, sur les cellules `cel`, de longueur `longueur`
function piste(org, t, numero, cel, { longueur = null, manques = 0, rang = 0, deb = 0 } = {}) {
  const S = org.structEtat, Pi = org.structPistes, Ce = org.structCellules, b = rang * NF;
  S[E_NPISTES] = Math.max(S[E_NPISTES], rang + 1);
  Pi[b + P_TYPE] = t; Pi[b + P_NUM] = numero; Pi[b + P_CONFIRME] = 1; Pi[b + P_LATENT] = 0; Pi[b + P_ETEINTE] = 0;
  Pi[b + P_CLASSE] = 0; Pi[b + P_DEB] = deb; Pi[b + P_N] = cel.length; Pi[b + P_MANQUES] = manques;
  const rl = TYPES[t].attributs.indexOf('longueur');
  if (rl >= 0 && longueur !== null) Pi[b + P_A + rl] = longueur;
  for (let k = 0; k < cel.length; k++) Ce[deb + k] = cel[k];
}

test('§ 5.8, structures : visibles, puce, longueur, sursis ; débit Σ|Qm| sur les arêtes entre cellules de l\'empreinte ; Fragilité et cran', () => {
  const { monde, a, ix } = monde0();
  semer(monde, a, ligne(14, 20, 7), ix);
  placerCoeur(monde, a, ix(14, 7));
  const tPont = typeDe('pont'), tDeclin = typeDe('declin');
  piste(a, tPont, 4, [ix(16, 7), ix(17, 7), ix(18, 7)], { longueur: 3.4 });
  piste(a, tDeclin, 2, [ix(19, 7), ix(20, 7)], { longueur: 9.6, manques: 2, rang: 1, deb: 3 });
  const Qm = monde.Qm[0];
  Qm[4 * ix(16, 7)] = -2.5; Qm[4 * ix(17, 7)] = 1.5;   // arêtes E de (16,7) et (17,7), dans l'empreinte du pont
  Qm[4 * ix(18, 7)] = 7;                               // arête E de (18,7) vers (19,7) : hors de l'empreinte du pont
  Qm[4 * ix(17, 7) + 1] = 9;                           // arête S de (17,7) : hors de l'empreinte
  Qm[4 * ix(19, 7)] = 0.75;                            // arête E de (19,7), dans le déclin
  const s = G.structures(monde, 1);
  assert.deepEqual(s, [
    { numero: 4, type: 'pont', classe: 'pont', x: 17, y: 7, longueur: 3, sursis: false, cellules: 3, debit: 4 },
    { numero: 2, type: 'declin', classe: 'declin', x: 19, y: 7, longueur: 10, sursis: true, cellules: 2, debit: 0.75 },
  ]);
  // une piste latente ou éteinte n'est pas visible
  a.structPistes[NF + P_LATENT] = 1;
  assert.deepEqual(G.structures(monde, 1).map(x => x.numero), [4]);
  a.structEtat[E_INIT] = 1; a.structEtat[E_TB + M.fragilite] = 0.42; a.etat.cran = 2;
  assert.deepEqual(G.tableau(monde, 1), { fragilite: 0.42, cran: 2 });
  a.structEtat[E_INIT] = 0;
  assert.deepEqual(G.tableau(monde, 1), { fragilite: null, cran: 2 }, 'avant la première passe');
});

test('§ 5.8, aperçu de Rétracter : 0,8 × (1 − e^−3) de la matière de la branche aval (empreinte et ce qu\'elle seule relie au cœur)', () => {
  const { monde, a, ix } = monde0();
  semer(monde, a, [...ligne(14, 20, 7), [15, 8]], ix);
  placerCoeur(monde, a, ix(14, 7));
  piste(a, typeDe('pont'), 4, [ix(16, 7), ix(17, 7), ix(18, 7)], { longueur: 3 });
  const masses = { 16: 1, 17: 2, 18: 0.5, 19: 1.5, 20: 0.25 };
  for (const [x, m] of Object.entries(masses)) monde.m[ix(+x, 7)] = m;
  const c0 = a.P.composition[0], M0 = c0 * (1 + 2 + 0.5 + 1.5 + 0.25);
  const r = G.retracter(monde, 1, 4);
  assert.equal(r.cellules, 5, 'empreinte (3) et (19,7), (20,7)');
  assert.equal(r.matiere, M0);
  assert.equal(r.rendu, 0.8 * UN_MOINS_E_M3 * M0);
  // une structure qui porte le cœur : refusée
  piste(a, typeDe('pont'), 5, [ix(14, 7), ix(15, 7)], { longueur: 2, rang: 1, deb: 3 });
  assert.equal(G.retracter(monde, 1, 5), null);
  assert.equal(G.retracter(monde, 1, 99), null, 'structure inconnue');
});

// ---------------------------------------------------------------- bilan, cœur, aperçus

test('§ 5.8, bilan (L0 à L7, quatre termes, surplus, arrondi, écart) et cœur (trésor sur son plafond, repu au sens du J1)', () => {
  const { monde, a, ix } = monde0();
  semer(monde, a, ligne(14, 16, 7), ix);
  placerCoeur(monde, a, ix(14, 7));
  const B = a.etat.bilan;
  [B.termes[0], B.termes[1], B.termes[2], B.termes[3]] = [15, 2, 0.5, -1];
  B.surplus[0] = 11.5; B.arrondi[0] = 0.125; B.ecart[0] = -0.25;
  for (let l = 0; l < 8; l++) B.lignes[l] = l + 0.5;
  assert.deepEqual(G.bilan(monde, 1), { revenu: 15, entretien: 2, pertes: 0.5, echanges: -1, surplus: 11.5, arrondi: 0.125, ecart: -0.25, lignes: [0.5, 1.5, 2.5, 3.5, 4.5, 5.5, 6.5, 7.5] });
  const C = a.etat.coeurs[0];
  C.tresor[0] = 7.25; C.repu[0] = true; C.faim = 3;
  assert.deepEqual(G.coeur(monde, 1), { x: 14, y: 7, tresor: 7.25, plafond: 15, repu: true, faim: 3, provisoire: false });
  C.repu[0] = false;
  a.etatJ2.expressionEnAttente = { locus: 0, allele: 1 };
  assert.equal(G.coeur(monde, 1).plafond, 40, 'une carte attend son expression : le plafond monte à son prix (décision 46)');
  assert.equal(G.coeur(monde, 1).repu, false);
  a.etat.coeurs.length = 0;
  assert.equal(G.coeur(monde, 1), null, 'sans cœur');
});

test('§ 5.8, aperçus des crans, de la Curiosité, de la Garde (champ 29) et réglages', () => {
  const { monde, a } = monde0();
  const T = monde.travail.apercus;
  [T[TB_APERCU_CRAN], T[TB_APERCU_CRAN + 1], T[TB_APERCU_CRAN + 2]] = [2, 3.5, 4.25];
  [T[TB_APERCU_CURIOSITE], T[TB_APERCU_CURIOSITE + 1], T[TB_APERCU_CURIOSITE + 2]] = [0, 1.5, 2.5];
  [T[TB_APERCU_EXPLORATRICES], T[TB_APERCU_EXPLORATRICES + 1], T[TB_APERCU_EXPLORATRICES + 2]] = [0, 2, 4];
  [T[TB_APERCU_GARDE], T[TB_APERCU_GARDE + 1], T[TB_APERCU_GARDE + 2]] = [1.25, 1, 0.75];
  a.etat.cran = 1; a.etat.curiosite = 0; a.etat.garde = 0.8;
  assert.deepEqual(G.apercus(monde, 1), {
    cran: [2, 3.5, 4.25], curiosite: [0, 1.5, 2.5], exploratrices: [0, 2, 4], garde: [1.25, 1, 0.75],
    reglages: { cran: 1, curiosite: 0, garde: 0.8 },
  });
});

// ---------------------------------------------------------------- délié

test('§ 5.8, délié (n, x) : corps déliés d\'au moins 3 cellules de l\'organisme 1 (nombre et cellules), matière perdue du bilan', () => {
  const { monde, a, ix } = monde0();
  semer(monde, a, ligne(10, 20, 7), ix);
  for (let x = 10; x <= 20; x++) { monde.corps[ix(x, 7)] = 1; monde.tDelie[ix(x, 7)] = -1; }
  for (let x = 15; x <= 17; x++) { monde.corps[ix(x, 7)] = 5; monde.tDelie[ix(x, 7)] = 100; }   // un corps délié de 3 cellules
  for (let x = 19; x <= 20; x++) { monde.corps[ix(x, 7)] = 6; monde.tDelie[ix(x, 7)] = 100; }   // un de 2 : ne compte pas
  a.etat.bilan.delie[0] = 11;
  assert.deepEqual(G.delie(monde, 1), { n: 1, cellules: 3, x: 11 });
  monde.tDelie[ix(18, 7)] = 100; monde.corps[ix(18, 7)] = 6;
  assert.deepEqual(G.delie(monde, 1), { n: 2, cellules: 6, x: 11 });
});

// ---------------------------------------------------------------- observateur

test('§ 5.8, observateur (champ 26) : points, niveau, annonces (cible, zone, secteurs, tEffet) ; extraction des gisements tenus ; lampe', () => {
  const { monde, a, ix } = monde0();
  monde.tic = 3601;
  configurerObservateur(monde, { type: 'laborantin', plafond: 12, seuilNiveau: 6, lampe: { fu10: 40, duree: 600, octants: 2 } }, { vigilanceDepart: 8 });
  const O = monde.etatJ2.observateur;
  O.points = 7; O.niveau = 1;
  Object.assign(O.annonces[0], { genre: 2, tAnnonce: 1799, tEffet: 3599, fin: 4199, cible: (1 << 2) | (1 << 3), cx: 14, cy: 7, n: 0, c0: -1, c1: -1, c2: -1, etat: 1 });
  Object.assign(O.annonces[1], { genre: 1, tAnnonce: 1799, tEffet: 3599, fin: 3599, cible: 4, cx: 17, cy: 7, n: 3, c0: ix(16, 7), c1: ix(17, 7), c2: ix(18, 7), etat: 2 });
  // la lampe : trois cellules du joueur éclairées (fu10 40), une cellule éclairée sans cellule
  semer(monde, a, [...ligne(14, 22, 7), ...ligne(19, 21, 6)], ix);
  placerCoeur(monde, a, ix(14, 7));
  for (const x of [15, 16, 17]) monde.lampe[ix(x, 7)] = 40;
  monde.lampe[ix(30, 2)] = 40;
  monde.etat.gisementsReveles[1] = 1;   // F0 tenu (8 cellules reliées au cœur)
  O.accumulateurs.gisements[1] = 33.5; O.accumulateurs.gisements[2] = 4;   // F1 n'est pas tenu
  const o = G.observateur(monde);
  assert.deepEqual([o.points, o.niveau, o.plafond, o.finRonde, o.vigilance], [7, 1, 12, 1799, 8]);
  assert.deepEqual(o.annonces, [
    { genre: 'lampe', tAnnonce: 1799, tEffet: 3599, fin: 4199, cible: 12, secteurs: [2, 3], cx: 14, cy: 7, zone: [], etat: 1, decompte: 0 },
    { genre: 'prelevement', tAnnonce: 1799, tEffet: 3599, fin: 3599, cible: 4, secteurs: [], cx: 17, cy: 7, zone: [[16, 7], [17, 7], [18, 7]], etat: 2, decompte: 0 },
  ]);
  assert.deepEqual(o.extraction, [{ numero: 0, extraction: 33.5 }]);
  assert.deepEqual(o.lampe, { cellules: 3, fin: 4199 });
  O.annonces[0].etat = 2;
  assert.deepEqual(G.observateur(monde).lampe, { cellules: 3, fin: -1 }, 'lampe éteinte : plus de fin (les cellules sont celles du champ lampe)');
});

// ---------------------------------------------------------------- rivales, contact, territoires

test('§ 5.8, rivales (champs 23 à 25) : Humeur, cellules et trésor ; épingles, cible et tEffet ; g_p, action préparée, U et prix', () => {
  const { monde, a, b, ix } = monde0();
  monde.tic = 601;
  semer(monde, a, [[3, 7]], ix);
  semer(monde, b, ligne(30, 32, 10), ix);
  placerCoeur(monde, b, ix(31, 10));
  b.humeur[0] = -3; b.etat.coeurs[0].tresor[0] = 2.5; b.etatJ2.epargnee = true;
  const F = b.etatJ2.feuille;
  F.g.splice(0, 5, 1.5, 2.25, -0.5, 4, 0.75); F.genre = 4; F.x = 3; F.y = 7; F.U = 12.5; F.prix = 3;
  b.etat.intentions.push({ n: 1, x: 20, y: 7, type: 2, t0: 500 });
  Object.assign(b.etatJ2.telegraphes[0], { genre: 4, x: 3, y: 7, cible: 1, tEffet: 700 });
  const L = monde.etatJ2.mercis[0]; Object.assign(L, { org: 2, coeur: 0, fin: 900, attaquant: 1, compte: 6 });
  const r = G.rivales(monde);
  assert.equal(r.length, 1);
  assert.deepEqual(r[0], {
    org: 2, souche: 2, humeur: -3, cellules: 3, vues: 0, tresor: 2.5, vivant: true, epargnee: true, aMerci: true,
    pulsions: [1.5, 2.25, -0.5, 4, 0.75], action: { genre: 'morsure', x: 3, y: 7 }, U: 12.5, prix: 3,
    epingles: [{ genre: 'appel', x: 20, y: 7, cible: 0, tEffet: -1, decompte: -1 }, { genre: 'morsure', x: 3, y: 7, cible: 1, tEffet: 700, decompte: 100 }],
  });
  L.fin = 600;
  assert.equal(G.rivales(monde)[0].aMerci, false, 'merci finie');
});

test('§ 5.8, décision 77 (f) : rivales, « vues » compte les cellules de la rivale révélées au joueur, comme l\'écran (champ 23, SO_CELLULES) ; cellules reste le compte entier', () => {
  const { monde, a, b, ix } = monde0();
  monde.tic = 601;
  semer(monde, a, [[3, 7]], ix);
  semer(monde, b, ligne(30, 32, 10), ix);
  placerCoeur(monde, b, ix(31, 10));
  a.revele.fill(0); a.revele[ix(30, 10)] = 1; a.revele[ix(31, 10)] = 1;
  const r = G.rivales(monde)[0];
  assert.equal(r.cellules, 3);
  assert.equal(r.vues, 2);
});

test('§ 5.8, contact (champs 21, 28, 34) : N des cellules, « tombe dans N pouls », tenue et pression, voisines du cœur ; fins de la cicatrice et de la merci', () => {
  const { monde, a, b, ix } = monde0();
  monde.tic = 601;
  semer(monde, a, ligne(10, 12, 7), ix);
  semer(monde, b, ligne(13, 15, 7), ix);
  placerCoeur(monde, b, ix(14, 7));
  toutReveler(a);
  monde.contactN[ix(12, 7)] = 3; monde.contactN[ix(13, 7)] = 255;
  monde.contactTenue[ix(12, 7)] = 1.25; monde.contactPression[ix(12, 7)] = 2.5;
  monde.contactTenue[ix(13, 7)] = 1.33; monde.contactPression[ix(13, 7)] = 0.5;
  Object.assign(monde.etatJ2.mercis[0], { org: 2, coeur: 0, fin: 900, attaquant: 1, compte: 6 });
  Object.assign(monde.etatJ2.cicatrices[0], { fin: 1500, x: 30, y: 5, rayon: 3 });
  Object.assign(monde.etatJ2.cicatrices[1], { fin: 500, x: 2, y: 2, rayon: 3 });   // finie
  const c = G.contact(monde);
  assert.deepEqual(c.cellules, [
    { x: 12, y: 7, org: 1, etat: 1, tombe: 3, tenue: 1.25, pression: 2.5 },
    { x: 13, y: 7, org: 2, etat: 2, tombe: 0, tenue: 1.33, pression: 0.5 },
  ]);
  assert.deepEqual(c.voisinesCoeur, [{ org: 2, x: 13, y: 7, tenue: 1.33, pression: 0.5 }], 'les cellules au contact voisines du cœur d\'Azur');
  assert.deepEqual(c.mercis, [{ org: 2, coeur: 0, fin: 900, attaquant: 1, decompte: 300 }]);
  assert.deepEqual(c.cicatrices, [{ x: 30, y: 5, rayon: 3, fin: 1500 }]);
  // une cellule au contact cachée au joueur n'est pas à l'écran
  a.revele[ix(13, 7)] = 0;
  assert.deepEqual(G.contact(monde).cellules.map(x => [x.x, x.y]), [[12, 7]]);
});

test('§ 5.8, territoires (champ 20) : cellules de territoire de chaque organisme 1 à 4', () => {
  const { monde } = monde0();
  for (let i = 0; i < 30; i++) monde.territoire[i] = 1;
  for (let i = 30; i < 42; i++) monde.territoire[i] = 2;
  monde.territoire[100] = 4;
  assert.deepEqual(G.territoires(monde), { comptes: [30, 12, 0, 1] });
});

// ---------------------------------------------------------------- pioche, objectif, fantôme

test('§ 5.8, pioche (champ 30) et objectif (goal(), champ 14)', () => {
  const { monde, a } = monde0();
  const Pi = monde.etatJ2.pioche;
  Pi.etat = 1; Pi.focus = 1; Pi.perte = 0.42;
  Object.assign(Pi.cartes[0], { locus: 0, allele: 1, greffe: 0 }); Object.assign(Pi.cartes[1], { locus: 2, allele: 0, greffe: 1 });
  assert.deepEqual(G.pioche(monde), { etat: 1, nombre: 2, cartes: [{ locus: 0, allele: 1, greffe: 0 }, { locus: 2, allele: 0, greffe: 1 }], focus: 1, attente: null, perte: 0.42 });
  a.etatJ2.expressionEnAttente = { locus: 2, allele: 0 };
  assert.deepEqual(G.pioche(monde).attente, { locus: 2, allele: 0 });
  assert.deepEqual(G.objectif(monde, 1), { ...goal(monde, 1) });
});

test('§ 5.8, fantôme : l\'addition de resultatFantome de F (morts et chutes comptées), null avant la fin', () => {
  const P = creerPartie(lieuJSON('eveil'), { graine: 1 });
  avancerPartie(P, 120);
  const F = lancerFantome(P, null, { mode: 'complet' });
  assert.equal(G.fantome(F), null, 'en calcul');
  for (let k = 0; k < 2000 && resultatFantome(F) === null; k++) avancerFantome(F, 1000);
  const R = resultatFantome(F);
  assert.notEqual(R, null);
  assert.deepEqual(G.fantome(F), { ...R.addition, meurent: R.morts.length, tombent: R.chutes.length, humeur: R.humeur });
});

// ---------------------------------------------------------------- grandeursDe(partie)

test('grandeursDe(partie) : toutes les grandeurs, lues par mondeDe ; rien ne change dans la partie (aucun état neuf) ; déterministe', () => {
  const P = creerPartie(lieuJSON('contact'), { graine: 1 }), T = creerPartie(lieuJSON('contact'), { graine: 1 });
  avancerPartie(P, 600); avancerPartie(T, 600);
  const avant = empreintePartie(P), etat = JSON.stringify(mondeDe(P).etat), etatJ2 = JSON.stringify(mondeDe(P).etatJ2);
  const g1 = G.grandeursDe(P), g2 = G.grandeursDe(P);
  assert.deepEqual(Object.keys(g1).sort(), ['apercus', 'bilan', 'coeur', 'contact', 'delie', 'epingles', 'flocons', 'jetons', 'objectif', 'observateur', 'pioche', 'rivales', 'structures', 'tableau', 'taches', 'territoires', 'tic'].sort());
  assert.deepEqual(g1, g2, 'deux lectures, mêmes valeurs');
  assert.deepEqual(G.grandeurs(mondeDe(P)), g1);
  assert.equal(g1.tic, 599);
  assert.equal(empreintePartie(P), avant, 'empreinte inchangée');
  assert.equal(JSON.stringify(mondeDe(P).etat), etat); assert.equal(JSON.stringify(mondeDe(P).etatJ2), etatJ2);
  // la suite de la partie lue est celle de sa jumelle non lue
  avancerPartie(P, 300); avancerPartie(T, 300);
  assert.equal(empreintePartie(P), empreintePartie(T));
  assert.equal(empreinteMonde(mondeDe(P)), empreinteMonde(mondeDe(T)));
  // Azur est une rivale de Premier contact : ses grandeurs sont là quand elle est révélée au joueur
  assert.ok(Array.isArray(g1.rivales));
});

// I8 (passage d'arène de J2-51, nuit 1 des batteries, run 48616325745 : 10 écarts « contact.cicatrices » à Premier
// contact) : la définition du § 5.8 de « Fin de la cicatrice » est « Champ 28 », qui range centre et rayon en Int32 ;
// l'outil rend la cicatrice comme ce champ l'écrit (centre et rayon tronqués), non les réels de l'état.
test('§ 5.8, contact : une cicatrice au centre et au rayon réels est rendue comme le champ 28 l\'écrit (Int32, tronqués)', () => {
  const { monde } = monde0();
  monde.tic = 2701;
  Object.assign(monde.etatJ2.cicatrices[0], { fin: 3060, x: 80.5, y: 56.5, rayon: 3.7071067811865475 });
  assert.deepEqual(G.contact(monde).cicatrices, [{ x: 80, y: 56, rayon: 3, fin: 3060 }]);
});
