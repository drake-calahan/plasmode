// Sprint S1, lot S1-1a (docs/v2/s1/SPEC.md § 3.1 ; décisions 148 b et 151) : le champ 50 de la trame, « Ordres et routes »,
// une ligne par épingle du joueur dans l'ordre du champ 9 : ordre, dabord, servie, tenues, sansProgres, jalonCourant,
// nbJalons, x1, y1 … x4, y4, puis (écart du lot : le cahier annonce 14 colonnes et en liste 15 ; 148 b) seuil, la tenue qui
// libère l'épingle, et reste, les tics avant l'usure. Le champ 50 suit le champ 47 ; les champs 48 et 49 (lot S1-1c,
// tests/pouls-s1.test.mjs) le suivent. Événement epingleUsee (60), commande prioriser (19).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as F from '../src/logique/trame-format.js';
import { COMMANDES } from '../src/logique/commandes.js';
import { creerLecteur } from '../src/interface/lecteur-trame.js';
import { creerPartie, avancerPartie, soumettreJoueur, prendreTrame, rendreTrame, mondeDe } from '../src/jeu/partie.js';
import { appelerEpingle } from '../src/logique/intention.js';
import { sansS1 } from '../tools/moteurs/lieux-s1.js';
import { fabriquerTrame } from './aides/fabrique-trame.mjs';
import { lireLieu, avecS1, champDistance } from './aides/s1.mjs';

const CLES = ['OR_ORDRE', 'OR_DABORD', 'OR_SERVIE', 'OR_TENUES', 'OR_SANS_PROGRES', 'OR_JALON', 'OR_NB_JALONS', 'OR_X1'];
/** Avance la partie d'un tic et rend la vue de sa trame (copiée). */
function trameDe(P, lecteur) {
  const t = prendreTrame(P); if (t === null) return null;
  const v = lecteur.lire(t.buffer), r = { ordres: Array.from(v.ordres), epingles: Array.from(v.epingles), evenements: Array.from(v.evenements) };
  rendreTrame(P, t.buffer); return r;
}
const ligne = (v, r) => v.ordres.slice(F.OR_LARGEUR * r, F.OR_LARGEUR * (r + 1));

test('S1 § 3.1 : le champ 50 suit le champ 47 ; la trame fait 78·N + 17 856 octets ; colonnes nommées ; commande 19, événement 60', () => {
  for (const [W, H] of [[2, 2], [104, 104], [120, 90]]) {
    // refondu au lot S1-1c (docs/v2/s1/SPEC.md § 2.11, § 2.17 et § 3.1 : les champs 48, « Échéances », Int32 × 6 × 8, et 49, « Budget du pouls », Float32 × 8, suivent le champ 50 ; la trame fait 78·N + 18 080 octets) ; forme d'avant : « const d = F.disposition(W, H), N = W * H, c = d.champs.at(-1); »
    const d = F.disposition(W, H), N = W * H, c = d.champs[47];
    assert.deepEqual([c.numero, c.nom, c.titre, c.decalage, c.longueur], [50, 'ordres', 'Ordres et routes', 78 * N + 17448, 408]);
    assert.deepEqual(c.parties.map(p => [p.nom, p.type, p.lignes, p.largeur]), [['ordres', 'Int32', 6, 17]]);
    // refondu au lot S1-1c (docs/v2/s1/SPEC.md § 2.11, § 2.17 et § 3.1 : les champs 48, « Échéances », Int32 × 6 × 8, et 49, « Budget du pouls », Float32 × 8, suivent le champ 50 ; la trame fait 78·N + 18 080 octets) ; forme d'avant : « assert.equal(d.taille, 78 * N + 17856); assert.equal(F.tailleTrame(W, H), d.taille); »
    // refondu à la décision 162 (e) (cahier du J3, § 0.44 : le champ 51, « Vivres de la rivale », Int32 × 6, suit le champ 49 ; la trame fait 78·N + 18 104 octets) ; forme d'avant : « assert.equal(d.taille, 78 * N + 18080); assert.equal(F.tailleTrame(W, H), d.taille); »
    // refondu à la décision 172 (c) (cahier du J3, § 0.54 : les champs 52, « Chemins des cœurs », Int32 × 9 × 4, et 53, « Portée de la Lame », Uint8 × N, suivent le champ 51 ; la trame fait 79·N + 18 248 octets) ; forme d'avant : « assert.equal(d.taille, 78 * N + 18104); assert.equal(F.tailleTrame(W, H), d.taille); »
    // refondu à la décision 194 (b et d) (cahier du J3, § 0.76 : le champ 54, « Coups du joueur sur la rivale », Int32 × 9, suit le champ 53 ; le champ 55, « Comptes du gain », Float32 × 44, le suit ; puis à la décision 182 (c), § 0.64 : le champ 56, « Chemins de la Poussée », Int32 × 30 × 2, suit le champ 55 ; la trame fait 79·N + 18 700 octets) ; forme d'avant : « assert.equal(d.taille, 79 * N + 18248); assert.equal(F.tailleTrame(W, H), d.taille); »
    // refondu à la décision 203 (d) (cahier du J3, § 0.85 : le champ 58, « Seconds cœurs et cœur pressé », Int32 8 × 8 puis × 6, suit le champ 56 ; la trame fait 79·N + 18 980 octets) ; forme d'avant : « 79 * N + 18700 »
    // refondu à la décision 199 (b) (cahier du J3, § 0.81 : le champ 59, « Passages des Appels », Int32 × 18 × 6, suit le champ 56 ; la trame fait 79·N + 19 132 octets) ; forme d'avant : « assert.equal(d.taille, 79 * N + 18700); assert.equal(F.tailleTrame(W, H), d.taille); »
    // à la quatrième réunion (T2b-5 et T2b-1c), les deux ensemble : 58, puis 59, 79·N + 19 412 octets
    // à la réunion de T3-1 (décision 230 a : le champ 60, trajets) et de T2b-10 (décisions 218 et 224 d), les champs 57 et 61 suivent le champ 60 : 61 champs, 80·N + 20 208 octets
    // à la décision 266 (c) (lot T2b-22), le champ 63 suit le champ 61 : 62 champs, 80·N + 20 324 octets
    assert.equal(d.taille, 80 * N + 20324); assert.equal(F.tailleTrame(W, H), d.taille);
    // refondu au lot S1-1c (docs/v2/s1/SPEC.md § 2.11, § 2.17 et § 3.1 : les champs 48, « Échéances », Int32 × 6 × 8, et 49, « Budget du pouls », Float32 × 8, suivent le champ 50 ; la trame fait 78·N + 18 080 octets) ; forme d'avant : « assert.equal(d.champs.some(x => x.numero === 48 || x.numero === 49), false, '48 et 49 réservés'); »
    // refondu à la décision 162 (e) (cahier du J3, § 0.44 : le champ 51, « Vivres de la rivale », Int32 × 6, suit le champ 49 ; la trame fait 78·N + 18 104 octets) ; forme d'avant : « assert.deepEqual(d.champs.slice(48).map(x => x.numero), [48, 49], '48 et 49, d\'abord réservés, suivent le champ 50'); »
    // refondu à la décision 172 (c) (cahier du J3, § 0.54 : les champs 52, « Chemins des cœurs », Int32 × 9 × 4, et 53, « Portée de la Lame », Uint8 × N, suivent le champ 51 ; la trame fait 79·N + 18 248 octets) ; forme d'avant : « assert.deepEqual(d.champs.slice(48).map(x => x.numero), [48, 49, 51], '48 et 49, d\'abord réservés, suivent le champ 50, puis 51'); »
    // refondu à la décision 194 (b et d) (cahier du J3, § 0.76 : le champ 54, « Coups du joueur sur la rivale », Int32 × 9, suit le champ 53 ; le champ 55, « Comptes du gain », Float32 × 44, le suit ; puis à la décision 182 (c), § 0.64 : le champ 56, « Chemins de la Poussée », Int32 × 30 × 2, suit le champ 55 ; la trame fait 79·N + 18 700 octets) ; forme d'avant : « assert.deepEqual(d.champs.slice(48).map(x => x.numero), [48, 49, 51, 52, 53], '48 et 49, d\'abord réservés, suivent le champ 50, puis 51 à 53'); »
    // refondu à la décision 203 (d) (cahier du J3, § 0.85 : le champ 58, « Seconds cœurs et cœur pressé », Int32 8 × 8 puis × 6, suit le champ 56 ; la trame fait 79·N + 18 980 octets) ; forme d'avant : « 54, 55, 56] », « puis 51 à 56' »
    // refondu à la décision 199 (b) (cahier du J3, § 0.81 : le champ 59, « Passages des Appels », Int32 × 18 × 6, suit le champ 56 ; la trame fait 79·N + 19 132 octets) ; forme d'avant : « assert.deepEqual(d.champs.slice(48).map(x => x.numero), [48, 49, 51, 52, 53, 54, 55, 56], '48 et 49, d\'abord réservés, suivent le champ 50, puis 51 à 56'); »
    // à la quatrième réunion (T2b-5 et T2b-1c), les deux ensemble : 58, puis 59, 79·N + 19 412 octets
    // à la réunion de T3-1 (décision 230 a : le champ 60, trajets) et de T2b-10 (décisions 218 et 224 d), les champs 57 et 61 suivent le champ 60 : 61 champs, 80·N + 20 208 octets
    // à la décision 266 (c) (lot T2b-22), le champ 63 suit le champ 61 : 62 champs, 80·N + 20 324 octets
    assert.deepEqual(d.champs.slice(48).map(x => x.numero), [48, 49, 51, 52, 53, 54, 55, 56, 58, 59, 60, 57, 61, 63], '48 et 49, d\'abord réservés, suivent le champ 50, puis 51 à 56, 58 à 60, 57 et 61');
  }
  assert.deepEqual(CLES.map(k => F[k]), [0, 1, 2, 3, 4, 5, 6, 7]);
  assert.deepEqual([F.OR_SEUIL, F.OR_RESTE, F.OR_LARGEUR, F.OR_LIGNES], [15, 16, 17, 6]);
  assert.deepEqual([F.COMMANDES.prioriser, COMMANDES.prioriser, F.EVENEMENTS.epingleUsee], [19, 19, 60]);
  const ordres = Array.from({ length: 6 }, (_, r) => Array.from({ length: 17 }, (_, c) => 100 * r + c));
  const v = creerLecteur().lire(fabriquerTrame({ W: 10, H: 6, tic: 5, s1: { ordres } }));
  assert.ok(v.ordres instanceof Int32Array); assert.deepEqual(Array.from(v.ordres), ordres.flat());
});

test('S1 § 3.1 : Éveil sous S1, graine 1 — ordre, dabord, tenues, sansProgres, seuil et reste disent l\'état ; servie compte les pointes servies des 60 derniers tics, par épingle ; écrit dès la commande', () => {
  const P = creerPartie(avecS1(lireLieu('eveil')), { graine: 1 }), M = mondeDe(P), org = M.organismes[1], lecteur = creerLecteur();
  const VIDES = [0, 0, 0, 0, 0, 0, 0, -1, -1, -1, -1, -1, -1, -1, -1, 0, -1];
  let v = null; for (let t = 0; t < 300; t++) { avancerPartie(P, 1); v = trameDe(P, lecteur) ?? v; }
  for (let r = 0; r < 6; r++) assert.deepEqual(ligne(v, r), VIDES, `ligne ${r} sans épingle`);
  // le compte des pointes servies, refait ici : à chaque tic, les pointes de la fenêtre (le transport), par épingle la plus
  // proche au sens du service relatif
  soumettreJoueur(P, { type: 'appeler', x: 68, y: 52 }); soumettreJoueur(P, { type: 'appeler', x: 72, y: 30 }); soumettreJoueur(P, { type: 'prioriser', epingle: 2 });
  avancerPartie(P, 1); v = trameDe(P, lecteur);
  // (corrigé avec le code : (72, 30) n'est pas encore révélé au tic 300, l'Appel y est une Exploration, ordre 2 ; forme
  // d'avant, fausse dès l'écriture : « ligne(v, 1).slice(0, 2), [1, 1] »)
  assert.deepEqual(ligne(v, 0).slice(0, 2), [1, 0]); assert.deepEqual(ligne(v, 1).slice(0, 2), [2, 1], 'd\'abord, à la trame de la commande');
  assert.deepEqual([ligne(v, 0)[F.OR_SEUIL], ligne(v, 0)[F.OR_RESTE]], [8, 300]);
  let vuTenues = 0, vuProgres = 0; const servies = [0, 0], total = [];
  // (corrigé avec le code : « d'abord » est ôté au tic 330 ; gardé, l'épingle 1 n'est plus servie et s'use au tic 739, sans une
  // cellule tenue : lot-s1-1a.md, au directeur. Forme d'avant : « d'abord » gardé jusqu'au tic 900)
  // refondu au lot S1-1f (décision 154 a : le corps ne pousse plus seul, le premier bras touche le flocon au tic 1 000 et non
  // plus au tic 900) ; forme d'avant : « for (let t = 301; t < 900; t++) { »
  for (let t = 301; t < 1100; t++) {
    if (t === 330) soumettreJoueur(P, { type: 'prioriser', epingle: 2 });
    avancerPartie(P, 1); v = trameDe(P, lecteur);
    total.push(org.etat.pointes);
    for (let r = 0; r < org.etat.intentions.length; r++) {
      const l = ligne(v, r), p = org.etat.intentions[r];
      assert.deepEqual([l[0], l[1], l[3], l[4], l[16]], [p.type, org.epingleDabord[0] === p.n ? 1 : 0, org.tenuesEpingles[r], org.sansProgres[r], 300 - org.sansProgres[r]], `tic ${t}, ligne ${r}`);
      vuTenues = Math.max(vuTenues, l[3]); vuProgres = Math.max(vuProgres, l[4]); servies[p.n - 1] = Math.max(servies[p.n - 1], l[2]);
    }
    // la somme des lignes est celle des pointes servies par le transport sur les derniers tics (50 à 60), une épingle partie en moins
    if (org.etat.intentions.length === 2 && t > 400) {
      const s = ligne(v, 0)[2] + ligne(v, 1)[2], n = 51 + (t % 10), bas = total.slice(-n).reduce((a, b) => a + b, 0);
      assert.equal(s, bas, `tic ${t} : servies ${s}, transport ${bas} sur ${n} tics`);
    }
  }
  assert.ok(vuTenues > 0 && vuProgres > 0 && servies[0] > 0 && servies[1] > 0, JSON.stringify({ vuTenues, vuProgres, servies }));
});

test('S1 § 3.1 : un lieu sans donnée S1 — l\'ordre de chaque épingle, servie et reste à −1 (la règle « max » ne les compte pas), rien de neuf dans l\'état', () => {
  const P = creerPartie(sansS1(lireLieu('eveil')), { graine: 1 }), lecteur = creerLecteur();
  soumettreJoueur(P, { type: 'appeler', x: 68, y: 52 }); let v = null; for (let t = 0; t < 120; t++) { avancerPartie(P, 1); v = trameDe(P, lecteur); }
  assert.deepEqual(ligne(v, 0), [1, 0, -1, 0, 0, 0, 0, -1, -1, -1, -1, -1, -1, -1, -1, 1, -1], 'seuil 1 : la première cellule');
});

test('S1 § 2.4 : epingleUsee à la trame — a1 l\'épingle, a2 le joueur, a3 la cellule visée ; celles d\'une rivale ne passent pas', () => {
  const l = avecS1(lireLieu('contact')); l.murs.anneaux.push({ cx: 40, cy: 90, rayonInterieur: 2, rayonExterieur: 4, breches: [] });
  const P = creerPartie(l, { graine: 1 }), M = mondeDe(P), lecteur = creerLecteur(), vus = [];
  avancerPartie(P, 1);
  assert.ok(champDistance(M, 40, 90)[M.organismes[1].liste[0]] >= 0x3fffffff, 'l\'enclos est fermé');
  appelerEpingle(M, M.organismes[1], 40, 90, 2); const n = M.organismes[1].etat.numeroIntention;
  appelerEpingle(M, M.organismes[2], 40, 90, 2);
  for (let t = 0; t < 400; t++) { avancerPartie(P, 1); const v = trameDe(P, lecteur); for (let r = 0; r < F.EV_LIGNES; r++) if (v.evenements[4 * r] === F.EVENEMENTS.epingleUsee) vus.push(v.evenements.slice(4 * r + 1, 4 * r + 4)); }
  assert.deepEqual(vus, [[n, 1, 90 * M.L + 40]]);
});

// Sprint S1, lot S1-1f (décision 154 e du J3). Mutation qui survivait sans cet essai : E7 de tools/sondes/mutations-s1f.mjs.
test('154 e : au champ 50, une Morsure dit ses tics sans effet et ceux qui lui restent avant de s\'user (300 en tout) ; sans la donnée, −1 comme avant', () => {
  const avec = lireLieu('contact'), { usureMorsure, ...sans } = avec;
  assert.equal(usureMorsure, 300);
  for (const [lieu, use] of [[avec, true], [sans, false]]) {
    const P = creerPartie(lieu, { graine: 1 }), M = mondeDe(P), lecteur = creerLecteur(M.L, M.H);
    avancerPartie(P, 200);
    const c = M.organismes[2].etat.coeurs[0].cellule + 1; M.organismes[1].revele[c] = 1;   // hors d'atteinte : aucun bras n'y mène
    soumettreJoueur(P, { type: 'mordre', cible: 2, x: c % M.L, y: c / M.L | 0 });
    avancerPartie(P, 1); trameDe(P, lecteur);
    const relever = () => { avancerPartie(P, 1); const v = trameDe(P, lecteur), l = ligne(v, 0); return [l[F.OR_ORDRE], l[F.OR_SANS_PROGRES], l[F.OR_RESTE]]; };
    const a = relever();
    avancerPartie(P, 99);
    const b = relever();
    assert.equal(a[0], 5); assert.equal(b[0], 5, 'la Morsure tient encore');
    if (!use) { assert.deepEqual([a[2], b[2]], [-1, -1]); continue; }
    assert.deepEqual([a[1] + a[2], b[1] + b[2], b[1] - a[1]], [300, 300, 100], JSON.stringify([a, b]));
  }
});

// (corrections après la contre-épreuve de S1-1f, D1)
test('154 g : au champ 50, tant qu\'une autre épingle porte « d\'abord », les tics sans effet d\'une Morsure et ceux qui lui restent ne bougent pas, tic par tic ; « d\'abord » ôté, ils repartent', () => {
  const P = creerPartie(lireLieu('contact'), { graine: 1 }), M = mondeDe(P), lecteur = creerLecteur(M.L, M.H);
  avancerPartie(P, 300);
  const c = M.organismes[2].etat.coeurs[0].cellule + 1; M.organismes[1].revele[c] = 1;
  soumettreJoueur(P, { type: 'mordre', cible: 2, x: c % M.L, y: c / M.L | 0 }); soumettreJoueur(P, { type: 'appeler', x: 30, y: 90 });
  avancerPartie(P, 100);
  const b = M.organismes[1].etat.intentions.find(e => e.type !== 5).n;
  M.organismes[1].etat.intentions[0].proche = 0; M.organismes[1].etat.intentions[0].vu = M.tic - 100;   // (le bras ne battra plus cette distance)
  const relever = () => { avancerPartie(P, 1); const v = trameDe(P, lecteur), l = ligne(v, 0); assert.equal(l[F.OR_ORDRE], 5); return [l[F.OR_SANS_PROGRES], l[F.OR_RESTE]]; };
  soumettreJoueur(P, { type: 'prioriser', epingle: b }); avancerPartie(P, 1);
  const a = relever(), vus = new Set();
  assert.equal(a[0] + a[1], 300); assert.ok(a[0] >= 100, JSON.stringify(a));
  for (let t = 0; t < 130; t++) vus.add(JSON.stringify(relever()));
  assert.deepEqual([...vus], [JSON.stringify(a)]);
  soumettreJoueur(P, { type: 'prioriser', epingle: b }); avancerPartie(P, 1);
  const d = relever(); avancerPartie(P, 19); const e = relever();
  assert.deepEqual([e[0] - d[0], d[1] - e[1]], [20, 20]);
});
