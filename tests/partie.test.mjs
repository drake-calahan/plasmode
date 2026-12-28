// PLASMODE v2 — le contrat de src/jeu/partie.js (cahier du jalon 1, § 3.1, § 3.3 et § 7.5, tâche 4) : création sur un
// lieu ou une scène, commandes du joueur et journal, protocole des 3 tampons avec un lecteur lent (trames sautées comptées,
// aucun événement perdu ni dupliqué), arrêt à l'issue, tableau tiré de la trame, événements aux numéros du lieu,
// sauvegarde creuse (copierEtat sans allocation, restaurerPartie avec sa queue, lieu étranger refusé).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import {
  creerPartie, soumettreJoueur, avancerPartie, prendreTrame, rendreTrame, etatPartie, tableau, evenements, journal,
  instantanePartie, tailleEtat, copierEtat, restaurerPartie, empreintePartie, mesuresPartie, mondeDe, evenementsOublies,
} from '../src/jeu/partie.js';
import { creerLecteur } from '../src/interface/lecteur-trame.js';
import { creerEcrivainCreux, lireCreux, tailleCreux } from '../src/jeu/creux.js';
import { tailleTrame, EVENEMENTS } from '../src/logique/trame-format.js';

const eveil = () => JSON.parse(readFileSync(new URL('../src/logique/lieux/eveil.json', import.meta.url), 'utf8'));
const ALLOC = fileURLToPath(new URL('./aides/allocations-partie.mjs', import.meta.url));

// Les commandes d'essai, par tic : un Appel vers F1, une étendue, un refus (mur), un rappel de tout.
const COMMANDES = [
  [0, { type: 'appeler', x: 68, y: 52, typeAppel: 'gisement' }],
  [150, { type: 'appeler', x: 40, y: 60, typeAppel: 'etendue' }],
  [151, { type: 'appeler', x: 1, y: 1, typeAppel: 'etendue' }],
  [420, { type: 'rappeler', tout: true }],
  [480, { type: 'appeler', x: 30, y: 40, typeAppel: 'etendue' }],
];
function jouer(P, jusque, avant = () => {}) {
  const monde = mondeDe(P);
  while (monde.tic < jusque) {
    for (const [t, c] of COMMANDES) if (t === monde.tic) soumettreJoueur(P, c);
    avant(monde.tic);
    avancerPartie(P, 1);
  }
}
const lireEvenements = (v, n = 32) => { const l = []; for (let a = 0; a < n && v.evenements[4 * a] !== 0; a++) l.push(Array.from(v.evenements.subarray(4 * a, 4 * a + 4))); return l; };

// Refondu au J2 (cahier du jalon 2, § 3.5) : au J1, 59·N + 9 788 octets, 647 932 à Éveil.
test('partie : création sur Éveil, rien de publié avant le premier tic, 3 tampons de 63·N + 13 812 octets (J1 : 59·N + 9 788), contrat de base', () => {
  const P = creerPartie(eveil());
  assert.deepEqual(etatPartie(P), { etat: 'enCours', tic: -1, cause: null, pic: 40, pioche: false });   // pioche : cahier du jalon 2, § 3.3
  assert.equal(prendreTrame(P), null);
  assert.equal(tableau(P), null);
  assert.equal(mondeDe(P).bruitLongueur, 0.15); assert.equal(mondeDe(P).graine, 1);
  assert.deepEqual(soumettreJoueur(P, { type: 'appeler', x: 68, y: 52, typeAppel: 'gisement' }), { tic: 0 });
  assert.equal(avancerPartie(P, 1), 1);
  const t = prendreTrame(P);
  // refondu au lot C2 du J3 (J3-19, décision 70 c : les six essais de taille refondus une fois) : 76·N + 14 580 octets
  // avec les champs 36 à 38 de l'acte II ; forme d'avant : « assert.equal(t.buffer.byteLength, 695220) » (63·N + 13 812)
  // refondu à la tâche I1b du J3 (décision 82 d : le champ 38 gagne les colonnes RE_EQ_0 à RE_EQ_2, 32 × 9 Float32, 1 152 octets ; les essais de taille refondus une fois) ; forme d'avant : « assert.equal(t.buffer.byteLength, 836596) ; assert.equal(t.buffer.byteLength - (13 * 104 * 104
  // + 768), 695220, …) »
  // refondu à la tâche I2 du J3 (décisions 85 d et 89 b : les champs 39 à 45 suivent le champ 38, la trame fait 78·N + 17 412 octets ; les essais de taille refondus une fois) ; forme d'avant : « assert.equal(t.buffer.byteLength, 836980) ; assert.equal(t.buffer.byteLength - (13 * 104 * 104
  // + 1152), 695220, …) »
  // refondu à la tâche I2b du J3 (décision 92 e : le champ 46, autodigestion, suit le champ 45 ; la trame fait 78·N + 17 424 octets ; les essais de taille refondus une fois) ; forme d'avant : « assert.equal(t.buffer.byteLength, 861060) ; assert.equal(t.buffer.byteLength - (15 * 104 * 104 + 3600), 695220, …) »
  // refondu au lot U1a du J3 (U1-3, décision 125 b : OB_GISEMENT et OB_ETAPE au champ 14, deux Int32 de plus, les champs 15 à 46 décalés de 8 octets ; la trame fait 78·N + 17 432 octets) ; forme d'avant : « assert.equal(t.tic, 0); assert.equal(t.buffer.byteLength, tailleTrame(104, 104)); assert.equal(t.buffer.byteLength, 861072); »
  // refondu au lot V1 du J3 (décision 148 b : le champ 47, « Voies de la rivale », Int32 × 4, suit le champ 46 ; la trame fait 78·N + 17 448 octets) ; forme d'avant : « assert.equal(t.tic, 0); assert.equal(t.buffer.byteLength, tailleTrame(104, 104)); assert.equal(t.buffer.byteLength, 861080); »
  // refondu au lot S1-1a (docs/v2/s1/SPEC.md § 3.1 : le champ 50, « Ordres et routes », Int32 × 6 × 17, suit le champ 47, 48 et 49 réservés ; la trame fait 78·N + 17 856 octets) ; forme d'avant : « assert.equal(t.tic, 0); assert.equal(t.buffer.byteLength, tailleTrame(104, 104)); assert.equal(t.buffer.byteLength, 861096); »
  // refondu au lot S1-1c (docs/v2/s1/SPEC.md § 2.11, § 2.17 et § 3.1 : les champs 48, « Échéances », Int32 × 6 × 8, et 49, « Budget du pouls », Float32 × 8, suivent le champ 50 ; la trame fait 78·N + 18 080 octets) ; forme d'avant : « assert.equal(t.tic, 0); assert.equal(t.buffer.byteLength, tailleTrame(104, 104)); assert.equal(t.buffer.byteLength, 861504); »
  // refondu à la décision 162 (e) (cahier du J3, § 0.44 : le champ 51, « Vivres de la rivale », Int32 × 6, suit le champ 49 ; la trame fait 78·N + 18 104 octets) ; forme d'avant : « assert.equal(t.tic, 0); assert.equal(t.buffer.byteLength, tailleTrame(104, 104)); assert.equal(t.buffer.byteLength, 861728); »
  // refondu à la décision 172 (c) (cahier du J3, § 0.54 : les champs 52, « Chemins des cœurs », Int32 × 9 × 4, et 53, « Portée de la Lame », Uint8 × N, suivent le champ 51 ; la trame fait 79·N + 18 248 octets) ; forme d'avant : « assert.equal(t.tic, 0); assert.equal(t.buffer.byteLength, tailleTrame(104, 104)); assert.equal(t.buffer.byteLength, 861752); »
  // refondu à la décision 194 (b et d) (cahier du J3, § 0.76 : le champ 54, « Coups du joueur sur la rivale », Int32 × 9, suit le champ 53 ; le champ 55, « Comptes du gain », Float32 × 44, le suit ; puis à la décision 182 (c), § 0.64 : le champ 56, « Chemins de la Poussée », Int32 × 30 × 2, suit le champ 55 ; la trame fait 79·N + 18 700 octets) ; forme d'avant : « assert.equal(t.tic, 0); assert.equal(t.buffer.byteLength, tailleTrame(104, 104)); assert.equal(t.buffer.byteLength, 872712); »
  // refondu à la décision 203 (d) (cahier du J3, § 0.85 : le champ 58, « Seconds cœurs et cœur pressé », Int32 8 × 8 puis × 6, suit le champ 56 ; la trame fait 79·N + 18 980 octets) ; forme d'avant : « assert.equal(t.buffer.byteLength, 873164) »
  // refondu à la décision 199 (b) (cahier du J3, § 0.81 : le champ 59, « Passages des Appels », Int32 × 18 × 6, suit le champ 56 ; la trame fait 79·N + 19 132 octets) ; forme d'avant : « assert.equal(t.tic, 0); assert.equal(t.buffer.byteLength, tailleTrame(104, 104)); assert.equal(t.buffer.byteLength, 873164); »
  // à la quatrième réunion (T2b-5 et T2b-1c), les deux ensemble : 58, puis 59, 79·N + 19 412 octets
  // à la réunion de T3-1 (décision 230 a : le champ 60, trajets) et de T2b-10 (décisions 218 et 224 d), les champs 57 et 61 suivent le champ 60 : 61 champs, 80·N + 20 208 octets
  // à la décision 266 (c) (lot T2b-22), le champ 63 suit le champ 61 : 62 champs, 80·N + 20 328 octets
  assert.equal(t.tic, 0); assert.equal(t.buffer.byteLength, tailleTrame(104, 104)); assert.equal(t.buffer.byteLength, 885608);
  // refondu au lot U1a du J3 (U1-3, décision 125 b : OB_GISEMENT et OB_ETAPE au champ 14, deux Int32 de plus, les champs 15 à 46 décalés de 8 octets ; la trame fait 78·N + 17 432 octets) ; forme d'avant : « assert.equal(t.buffer.byteLength - (15 * 104 * 104 + 3612), 695220, 'les champs du J2 : 63·N + 13 812 octets'); »
  // refondu au lot V1 du J3 (décision 148 b : le champ 47, « Voies de la rivale », Int32 × 4, suit le champ 46 ; la trame fait 78·N + 17 448 octets) ; forme d'avant : « assert.equal(t.buffer.byteLength - (15 * 104 * 104 + 3612), 695228, 'les champs du J2 : 63·N + 13 820 octets'); »
  // refondu au lot S1-1a (docs/v2/s1/SPEC.md § 3.1 : le champ 50, « Ordres et routes », Int32 × 6 × 17, suit le champ 47, 48 et 49 réservés ; la trame fait 78·N + 17 856 octets) ; forme d'avant : « assert.equal(t.buffer.byteLength - (15 * 104 * 104 + 3628), 695228, 'les champs du J2 : 63·N + 13 820 octets'); »
  // refondu au lot S1-1c (docs/v2/s1/SPEC.md § 3.1 : les champs 48 et 49 suivent le champ 50, 224 octets de plus) ; forme d'avant : « assert.equal(t.buffer.byteLength - (15 * 104 * 104 + 4036), 695228, 'les champs du J2 : 63·N + 13 820 octets'); »
  // refondu à la décision 162 (e) (cahier du J3, § 0.44 : le champ 51, « Vivres de la rivale », Int32 × 6, suit le champ 49 ; la trame fait 78·N + 18 104 octets) ; forme d'avant : « assert.equal(t.buffer.byteLength - (15 * 104 * 104 + 4260), 695228, 'les champs du J2 : 63·N + 13 820 octets'); »
  // refondu à la décision 172 (c) (cahier du J3, § 0.54 : les champs 52, « Chemins des cœurs », Int32 × 9 × 4, et 53, « Portée de la Lame », Uint8 × N, suivent le champ 51 ; la trame fait 79·N + 18 248 octets) ; forme d'avant : « assert.equal(t.buffer.byteLength - (15 * 104 * 104 + 4284), 695228, 'les champs du J2 : 63·N + 13 820 octets'); »
  // refondu à la décision 194 (b et d) (cahier du J3, § 0.76 : le champ 54, « Coups du joueur sur la rivale », Int32 × 9, suit le champ 53 ; le champ 55, « Comptes du gain », Float32 × 44, le suit ; puis à la décision 182 (c), § 0.64 : le champ 56, « Chemins de la Poussée », Int32 × 30 × 2, suit le champ 55 ; la trame fait 79·N + 18 700 octets) ; forme d'avant : « assert.equal(t.buffer.byteLength - (16 * 104 * 104 + 4428), 695228, 'les champs du J2 : 63·N + 13 820 octets'); »
  // refondu à la décision 203 (d) (cahier du J3, § 0.85 : le champ 58, « Seconds cœurs et cœur pressé », Int32 8 × 8 puis × 6, suit le champ 56 ; la trame fait 79·N + 18 980 octets) ; forme d'avant : « assert.equal(t.buffer.byteLength - (16 * 104 * 104 + 4880), 695228, »
  // refondu à la décision 199 (b) (cahier du J3, § 0.81 : le champ 59, « Passages des Appels », Int32 × 18 × 6, suit le champ 56 ; la trame fait 79·N + 19 132 octets) ; forme d'avant : « assert.equal(t.buffer.byteLength - (16 * 104 * 104 + 4880), 695228, 'les champs du J2 : 63·N + 13 820 octets'); »
  // à la quatrième réunion (T2b-5 et T2b-1c), les deux ensemble : 58, puis 59, 79·N + 19 412 octets
  // à la décision 218 (lot T2b-10), le champ 57 suit le champ 59, N + 100 octets de plus ; forme d'avant : « 16 * 104 * 104 + 5592 »
  // refondu à la décision 266 (c) (lot T2b-22 : le champ 63, « [Hâter] et [Poussée] », 116 octets de plus) ; forme d'avant : « assert.equal(t.buffer.byteLength - (17 * 104 * 104 + 6388), 695228, 'les champs du J2 : 63·N + 13 820 octets'); »
  // refondu à la décision 270 (a) (le prix d'une plaie, 4 octets de plus au champ 63) ; forme d'avant : « assert.equal(t.buffer.byteLength - (17 * 104 * 104 + 6504), 695228, 'les champs du J2 : 63·N + 13 820 octets'); »
  assert.equal(t.buffer.byteLength - (17 * 104 * 104 + 6508), 695228, 'les champs du J2 : 63·N + 13 820 octets');
  assert.equal(prendreTrame(P), null, 'la même trame ne se prend pas deux fois');
  rendreTrame(P, t.buffer);
  assert.throws(() => rendreTrame(P, t.buffer), RangeError);
  assert.equal(etatPartie(P).tic, 0);
  assert.equal(typeof empreintePartie(P), 'number');
  assert.deepEqual(Object.keys(mesuresPartie(P)), ['tramesSautees', 'evenementsReportes', 'structuresTronquees']);
  assert.throws(() => creerPartie(eveil(), { graine: 0 }), RangeError);
  assert.throws(() => creerPartie({ scene: 'inconnue' }), RangeError);
});

test('partie : soumettreJoueur ajoute org 1 à une copie, ne lève jamais ; le journal rejoué donne la même partie, seconde par seconde', () => {
  const P = creerPartie(eveil()), c = { type: 'appeler', x: 68, y: 52, typeAppel: 'gisement' };
  soumettreJoueur(P, c);
  assert.equal(c.org, undefined, 'la commande de l\'appelant n\'est pas touchée');
  assert.doesNotThrow(() => soumettreJoueur(P, 'nimporte'));
  assert.doesNotThrow(() => soumettreJoueur(P, { type: 'appeler', x: 'a' }));
  assert.doesNotThrow(() => soumettreJoueur(P, () => 1));
  avancerPartie(P, 1);
  const refus = evenements(P).filter(e => e.type === 'refus');
  assert.equal(refus.length, 3, JSON.stringify(refus));
  assert.deepEqual(journal(P)[0], { tic: 0, commande: { ...c, org: 1 } });
  // rejeu
  const A = creerPartie(eveil()), empreintes = [];
  jouer(A, 600, t => { if (t % 10 === 9) empreintes.push(empreintePartie(A)); });
  const B = creerPartie(eveil(), { journal: journal(A) }), rejouees = [];
  for (let t = 0; t < 600; t++) { if (t % 10 === 9) rejouees.push(empreintePartie(B)); avancerPartie(B, 1); }
  assert.deepEqual(rejouees, empreintes);
  assert.deepEqual(journal(B), journal(A));
});

test('partie : lecteur lent — prendreTrame rend toujours la trame du dernier tic joué ; trames sautées comptées ; aucun événement perdu ni dupliqué', () => {
  // référence : un lecteur qui prend chaque trame
  const lecteurR = creerLecteur(), tous = [];
  const R2 = creerPartie(eveil());
  for (let t = 0; t < 900; t++) {
    for (const [tc, c] of COMMANDES) if (tc === t) soumettreJoueur(R2, c);
    avancerPartie(R2, 1);
    const f = prendreTrame(R2); tous.push(...lireEvenements(lecteurR.lire(f.buffer))); rendreTrame(R2, f.buffer);
  }
  assert.equal(mesuresPartie(R2).tramesSautees, 0);
  // lecteur lent : prend une trame tous les 7 tics, garde les 2 dernières, rend la plus ancienne avant d'en prendre une
  const P = creerPartie(eveil()), lecteur = creerLecteur(), recus = [], tenus = [];
  let prises = 0;
  for (let t = 0; t < 900; t++) {
    for (const [tc, c] of COMMANDES) if (tc === t) soumettreJoueur(P, c);
    avancerPartie(P, 1);
    if (t % 7 !== 6 && t !== 899) continue;
    if (tenus.length === 2) rendreTrame(P, tenus.shift());
    const f = prendreTrame(P);
    assert.equal(f.tic, t, 'la trame du dernier tic joué');
    assert.equal(lecteur.lire(f.buffer).tic, t);
    recus.push(...lireEvenements(lecteur.lire(f.buffer)));
    tenus.push(f.buffer); prises++;
  }
  const m = mesuresPartie(P);
  assert.equal(m.tramesSautees, 900 - prises);
  assert.ok(m.evenementsReportes > 0, 'des événements ont été reportés');
  assert.deepEqual(recus, tous, 'mêmes événements, dans le même ordre');
  assert.ok(tous.some(e => e[0] === EVENEMENTS.gisementRevele) && tous.some(e => e[0] === EVENEMENTS.refus));
  // le lecteur tient 2 trames : une troisième est refusée tant qu'il n'en rend pas une
  assert.equal(tenus.length, 2);
  avancerPartie(P, 1);
  assert.throws(() => prendreTrame(P), RangeError);
  rendreTrame(P, tenus.shift());
  assert.equal(prendreTrame(P).tic, 900);
});

test('partie : l\'issue arrête la partie (fin datée à 30 tics), sauf auDela ; les événements de la fin partent dans des trames du même état', () => {
  const lieu = { ...eveil(), fin: 30 };
  const P = creerPartie(lieu);
  assert.equal(avancerPartie(P, 100), 30);
  assert.deepEqual(etatPartie(P), { etat: 'perdu', tic: 29, cause: 'finDatee', pic: etatPartie(P).pic, pioche: false });
  assert.equal(avancerPartie(P, 10), 0);
  const lecteur = creerLecteur(), f = prendreTrame(P), evs = lireEvenements(lecteur.lire(f.buffer));
  assert.equal(f.tic, 29);
  assert.ok(evs.some(e => e[0] === EVENEMENTS.lieuPerdu && e[1] === 1), JSON.stringify(evs));
  assert.equal(avancerPartie(P, 10, { auDela: true }), 10);
  assert.equal(etatPartie(P).tic, 39);
  // plus de 32 événements au dernier tic : publiés dans des trames du même état, à chaque prise
  const Q = creerPartie(lieu);
  avancerPartie(Q, 29);
  for (let a = 0; a < 40; a++) soumettreJoueur(Q, { type: 'inconnue' + a });
  assert.equal(avancerPartie(Q, 5), 1);
  const lq = creerLecteur(), vus = [];
  for (let f2 = prendreTrame(Q); f2 !== null; f2 = prendreTrame(Q)) { assert.equal(f2.tic, 29); vus.push(...lireEvenements(lq.lire(f2.buffer))); rendreTrame(Q, f2.buffer); }
  assert.equal(vus.filter(e => e[0] === EVENEMENTS.refus).length, 40);
  assert.equal(vus.filter(e => e[0] === EVENEMENTS.lieuPerdu).length, 1);
  assert.equal(vus[vus.length - 1][0], EVENEMENTS.lieuPerdu, 'lieuPerdu vient après les refus du même tic');
});

test('partie : tableau tiré de la trame, événements aux numéros du lieu, jamais rendus deux fois', () => {
  const P = creerPartie(eveil());
  jouer(P, 300);
  const T = tableau(P);
  assert.equal(T.tic, 299); assert.equal(T.pouls, 4);
  assert.equal(T.cellules, mondeDe(P).organismes[1].n);
  assert.equal(T.pic, etatPartie(P).pic);
  assert.deepEqual(T.objectif, { id: 1, progres: mondeDe(P).etat.lieu.etatObjectif.progres, cible: 3, finTics: 4800 });
  assert.deepEqual(T.flocons.map(f => f.numero).slice(0, 2), [0, 1]);
  assert.equal(T.flocons[0].x, 52); assert.equal(T.flocons[1].x, 68); assert.equal(T.flocons[0].rayon, 2);
  assert.deepEqual(T.taches.map(t => t.numero), [2, 3, 4].filter(g => !T.flocons.some(f => f.numero === g)));
  assert.ok(T.coeur && T.coeur.plafond[0] === 15);   // PLAFONDS[1] (décision 6 du J3 ; avant, plafondActeI), 15 S au jeu (chronique recalée)
  assert.deepEqual(Object.keys(T.bilan), ['S', 'P', 'M']); assert.equal(T.bilan.S.lignes.length, 8);
  assert.ok('libres' in T.jetons && 'attentes' in T.jetons);
  const e1 = evenements(P), e2 = evenements(P);
  assert.equal(e2.length, 0);
  const rev = e1.filter(e => e.type === 'gisementRevele').map(e => e.gisement);
  assert.ok(rev.includes(0) && rev.includes(1), `gisementRevele aux numéros du lieu : ${rev}`);
  jouer(P, 310);
  assert.ok(evenements(P).every(e => e.tic >= 300));
});

test('partie : copierEtat puis restaurerPartie avec une queue reprend la même partie, seconde par seconde ; un autre lieu est refusé', () => {
  const A = creerPartie(eveil()), empA = new Map();
  let sauvegarde = null, taille = 0;
  const tampon = new ArrayBuffer(tailleEtat(A));
  jouer(A, 900, t => {
    // des copies plus tôt compilent les écrivains de l'état simple (creux.js) sur un état d'une autre forme : celle du
    // tic 300 passe par leurs replis (clés ajoutées, listes d'une autre longueur) et doit se relire à l'identique
    if (t === 5 || t === 120) copierEtat(A, tampon);
    if (t === 300) { taille = copierEtat(A, tampon); sauvegarde = tampon.slice(0); }
    if (t % 10 === 9) empA.set(t, empreintePartie(A));
  });
  assert.ok(taille > 0 && taille <= tailleEtat(A), `${taille} octets sur ${tailleEtat(A)}`);
  const queue = journal(A).filter(e => e.tic >= 300);
  const B = restaurerPartie(eveil(), sauvegarde, { queue });
  assert.equal(mondeDe(B).tic, 300); assert.equal(etatPartie(B).tic, 299);
  for (let t = 300; t < 900; t++) { if (t % 10 === 9) assert.equal(empreintePartie(B), empA.get(t), `seconde du tic ${t}`); avancerPartie(B, 1); }
  assert.deepEqual(journal(B), journal(A));
  // depuis un instantané
  const C0 = creerPartie(eveil()); jouer(C0, 300);
  const C = restaurerPartie(eveil(), JSON.parse(JSON.stringify(instantanePartie(C0))), { queue });
  for (let t = 300; t < 600; t++) { if (t % 10 === 9) assert.equal(empreintePartie(C), empA.get(t), `instantané, seconde du tic ${t}`); avancerPartie(C, 1); }
  // un autre lieu
  assert.throws(() => restaurerPartie({ ...eveil(), nom: 'autre' }, sauvegarde), e => e.name === 'ErreurSauvegarde');
  assert.throws(() => restaurerPartie({ scene: 'barre' }, sauvegarde), e => e.name === 'ErreurSauvegarde');
});

test('partie : l\'état simple se relit à l\'identique quand sa forme change après la compilation de ses écrivains (creux.js)', () => {
  const P = creerPartie(eveil()), monde = mondeDe(P), E = creerEcrivainCreux(monde), t = new ArrayBuffer(tailleCreux(monde));
  const entete = { nom: 'Éveil', graine: 1, tic: 0, pic: 0 }, jp = [];
  const relu = () => { E.ecrire(entete, jp, t); return lireCreux(monde, t); };
  monde.etat.essai = { a: 0.5, l: [1.25, 2], o: [{ x: 0.1 }, null] };
  relu();                                          // compile sur cette forme
  const formes = [
    () => { monde.etat.essai.a = 'texte'; },                       // un nombre devient un texte
    () => { monde.etat.essai.b = -0; },                            // une clé ajoutée, un zéro négatif
    () => { delete monde.etat.essai.a; },                          // une clé retirée
    () => { monde.etat.essai.l.push(3.5, null); },                 // une liste plus longue, d'un autre type
    () => { monde.etat.essai.o = [{ x: 0.2, y: [0.3] }, { z: 1 }, 7.5]; },
    () => { jp.push({ tic: 3, commande: { type: 'appeler', x: 1.5, y: 2 } }); },
  ];
  for (const f of formes) {
    f();
    const r = relu(), r2 = relu();                 // une fois sur le repli, une fois recompilé
    assert.deepEqual(r.instantane.etat, monde.etat); assert.deepEqual(r2.instantane.etat, monde.etat);
    assert.ok(Object.is(r2.instantane.etat.essai.b, monde.etat.essai.b));
    assert.deepEqual(r.journal, jp); assert.deepEqual(r2.journal, jp);
    assert.deepEqual(r2.instantane.organismes[0].P, monde.organismes[1].P);
  }
});

test('partie : copierEtat n\'alloue rien (processus à part, 200 copies en alternance dans deux tampons)', () => {
  const r = spawnSync(process.execPath, ['--expose-gc', '--no-concurrent-recompilation', ALLOC, 'copier', '200'], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  const m = JSON.parse(r.stdout.trim().split('\n').pop());
  assert.ok(m.nouveaux <= 1024, `copierEtat alloue ${m.nouveaux} octets sur 200 copies`);
  assert.equal(m.ramassages, 0);
});

test('partie : Éveil (journal j1-01-g1) joué du tic 1 000 au tic 2 200 sans tic qui alloue plus de 64 Kio (aucune désoptimisation au trésor plein ni au premier flocon tenu)', () => {
  const r = spawnSync(process.execPath, ['--expose-gc', '--no-concurrent-recompilation', ALLOC, 'partie'], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  const m = JSON.parse(r.stdout.trim().split('\n').pop());
  assert.equal(m.issue.etat, 'gagne');
  assert.deepEqual(m.gros, [], `tics à plus de 64 Kio : ${JSON.stringify(m.gros.slice(0, 5))}`);
});

test('partie : les scènes reference (graine 7, bruit 0,15, notions appel et visee), barre et disqueNourri (bruit 0) ; acte I, sans fin ni objectif', () => {
  const R = creerPartie({ scene: 'reference', joueur: true });
  assert.equal(mondeDe(R).graine, 7); assert.equal(mondeDe(R).bruitLongueur, 0.15);
  assert.deepEqual([...mondeDe(R).notions], ['appel', 'visee']);
  assert.equal(mondeDe(R).etat.acte, 1); assert.equal(mondeDe(R).etat.lieu.fin, -1); assert.equal(mondeDe(R).etat.lieu.objectif, null);
  avancerPartie(R, 50);
  assert.ok(mondeDe(R).journal.some(c => c.type === 'viser'), 'le joueur du prototype joue');
  const B = creerPartie({ scene: 'barre' });
  assert.equal(mondeDe(B).bruitLongueur, 0); assert.deepEqual([...mondeDe(B).notions], ['coupe']);
  const D = creerPartie({ scene: 'disqueNourri' });
  assert.equal(mondeDe(D).bruitLongueur, 0); assert.deepEqual([...mondeDe(D).notions], []);
  assert.equal(avancerPartie(D, 20), 20);
});

test('partie : evenements() d\'un premier appel tardif — les événements oubliés par le raccourci de la file sont comptés (evenementsOublies)', () => {
  // contradicteur : sans outil, la file du monde est vidée dès qu'elle dépasse 256 événements déjà codés dans les trames ;
  // un premier appel tardif ne rendait que la fin, sans le dire. Le contrat (doc de evenements) le dit, et le compte part
  // dans evenementsOublies(P) : rendus + oubliés = tout ce qui a été publié.
  const P = creerPartie(eveil(), { graine: 1 }), lecteur = creerLecteur();
  let publies = 0;
  for (let t = 0; t < 600; t++) {
    soumettreJoueur(P, { type: 'appeler', x: 0, y: 0, typeAppel: 'etendue' });   // un refus par tic (mur)
    avancerPartie(P, 1, { auDela: true });
    const tr = prendreTrame(P); publies += lecteur.lire(tr.buffer).evenements.reduce((n, v, k) => n + (k % 4 === 0 && v !== 0 ? 1 : 0), 0); rendreTrame(P, tr.buffer);
  }
  const rendus = evenements(P), oublies = evenementsOublies(P);
  assert.ok(oublies > 0, 'la file a été raccourcie avant le premier appel');
  assert.equal(rendus.length + oublies, publies, `rendus ${rendus.length} + oubliés ${oublies} = publiés ${publies}`);
  // un outil qui appelle dès le premier tic ne perd rien
  const Q = creerPartie(eveil(), { graine: 1 });
  let n = evenements(Q).length;
  for (let t = 0; t < 600; t++) { soumettreJoueur(Q, { type: 'appeler', x: 0, y: 0, typeAppel: 'etendue' }); avancerPartie(Q, 1, { auDela: true }); const tr = prendreTrame(Q); if (tr) rendreTrame(Q, tr.buffer); n += evenements(Q).length; }
  assert.equal(evenementsOublies(Q), 0);
  assert.equal(n, publies, 'tout rendu, une fois');
});

// Contrôle final du lot C, arbitrage 6 : la limite d'un premier appel tardif de evenements() est écrite (doc de
// evenements, table du § 3.3) et essayée ici. Sans outil, la file du monde est vidée dès qu'elle dépasse
// EVENEMENTS_GARDES (256) événements déjà codés dans les trames ; un premier appel tardif rend exactement la fin de ce
// qu'un outil branché dès le tic 0 aurait reçu : les événements publiés depuis le dernier vidage, 256 plus ceux d'un tic au
// plus, dans le même ordre et complets.
test('partie : evenements() d\'un premier appel tardif rend exactement la fin de la file (au plus 256 + un tic), le reste est compté', () => {
  const jouer = (P, outil) => {
    const tous = [];
    if (outil) tous.push(...evenements(P));
    for (let t = 0; t < 600; t++) {
      soumettreJoueur(P, { type: 'appeler', x: 0, y: 0, typeAppel: 'etendue' });
      avancerPartie(P, 1, { auDela: true });
      const tr = prendreTrame(P); if (tr) rendreTrame(P, tr.buffer);
      if (outil) tous.push(...evenements(P));
    }
    return tous;
  };
  const tous = jouer(creerPartie(eveil(), { graine: 1 }), true);
  const P = creerPartie(eveil(), { graine: 1 });
  jouer(P, false);
  const tard = evenements(P), oublies = evenementsOublies(P);
  assert.ok(oublies > 0 && tard.length > 0);
  assert.equal(oublies + tard.length, tous.length);
  assert.deepEqual(tard, tous.slice(oublies), 'la fin exacte, complète et dans l\'ordre');
  const parTic = Math.max(...Object.values(tous.reduce((m, e) => { m[e.tic] = (m[e.tic] || 0) + 1; return m; }, {})));
  assert.ok(tard.length <= 256 + parTic, `${tard.length} rendus, au plus 256 + ${parTic}`);
  // après le premier appel, plus rien n'est oublié
  jouer(P, true);
  assert.equal(evenementsOublies(P), oublies);
});

test('partie : décision 77 (e), l\'Ouvrage de la place de référence a sa fin datée à 6 000 tics (§ 3.10.9, § 4.8) ; sans objectif, aucune fin', () => {
  const P = creerPartie({ scene: 'reference', objectif: 'ouvrage' }, { graine: 7 });
  assert.equal(mondeDe(P).etat.lieu.fin, 6000);
  assert.equal(mondeDe(P).etat.lieu.objectif.type, 'ouvrage');
  assert.equal(mondeDe(creerPartie({ scene: 'reference' }, { graine: 7 })).etat.lieu.fin, -1);
});
