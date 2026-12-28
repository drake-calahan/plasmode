// Les branchements que le lot 0a doit aux lots E, R et I (cahier du jalon 2, § 0.9, décision 45) et la règle du trésor
// qui paie l'évolution (décision 46). Chaque essai mord : sans le branchement, l'allèle ou le fait ne change rien et
// l'essai échoue.
//   - parametresCellule (point d'appel, § 3.11) installé par installerRegles et lu par les règles : pendant une onde
//     d'expression (deux jeux), chaque cellule suit le jeu de son côté de l'onde ; une onde qui couvre tout le corps donne
//     le même tic que le jeu neuf écrit dans org.P (onde finie) ;
//   - la période de l'Arythmie lue par le battement de chaque cœur ;
//   - le coût d'exploration de l'Éclaireuse (croissance et transport), les détritus et les flocons du Charognard ;
//   - les sources des faits 6 (S pris par Morsure, contact.js) et 9 (cellules nées d'une exploratrice) ; la prise ;
//   - les télégraphes des rivales au champ 24, et le genre du cran (9) dans les codes de la feuille ;
//   - le plafond du trésor au prix de la carte qui attend son expression (décision 46).
import test from 'node:test';
import assert from 'node:assert/strict';
import { matiere, creerMonde, avancer } from '../src/logique/monde.js';
import { sceneReference } from '../src/logique/scenes.js';
import { installerRegles } from '../src/logique/regles.js';
import { creerCorps, naitre } from '../src/logique/corps.js';
import { placerCoeur, plafondCoeur } from '../src/logique/coeur.js';
import { estNeutre } from '../src/logique/appels.js';
import { ajusterTissu } from '../src/logique/tissu.js';
import { bourgeonner } from '../src/logique/croissance.js';
import { evaluerMarques } from '../src/logique/evolution/marques.js';
import { PC, PC_TAILLE, SAUVAGE, jeuGenome, appliquerJeu, periodeArythmie, exprimerGenome } from '../src/logique/evolution/alleles.js';
import { creerPartie, avancerPartie, mondeDe, evenements, prendreTrame, rendreTrame, republierTrame } from '../src/jeu/partie.js';
import * as F from '../src/logique/trame-format.js';
import { GENRE_CRAN } from '../src/logique/rivales/estimateurs.js';

// ---- fabrique ----

// la partie de la place de référence (graine 7, b = 0,15, joueur scripté : ses Appels font des pointes dirigées) après
// `tics` tics ; pas(X, n) la fait avancer de n tics
function place(tics = 600, graine = 7) {
  const P = creerPartie({ scene: 'reference', joueur: true }, { graine });
  avancerPartie(P, tics, { auDela: true });
  const monde = mondeDe(P);
  return { P, monde, org: monde.organismes[1] };
}
const pas = (X, n = 1) => avancerPartie(X.P, n, { auDela: true });
// le jeu d'un génome où le locus `locus` porte l'allèle `allele` (liste de PC_TAILLE nombres, comme l'état déclaré)
function jeu(locus, allele) {
  const g = new Uint8Array(8); g[locus] = allele;
  return Array.from(jeuGenome(g, new Float64Array(PC_TAILLE)));
}
// un jeu sauvage dont les places `valeurs` sont changées (jeu fabriqué)
function jeuFabrique(valeurs) {
  const j = Array.from(SAUVAGE);
  for (const nom of Object.keys(valeurs)) j[PC[nom]] = valeurs[nom];
  return j;
}
// une onde en cours (deux jeux : le sauvage, puis `neuf`) partie du cœur, de rayon `rayon` cellules
function onde(org, neuf, rayon) {
  org.etatJ2.parametresExprimes = [Array.from(SAUVAGE), neuf];
  org.etatJ2.onde = { depart: org.etat.coeurs[0].cellule, rayon };
}
// l'onde finie : un seul jeu, `neuf`, écrit dans org.P (comme etapeExpression le fait quand l'onde a couvert le corps)
function ondeFinie(org, neuf) {
  org.etatJ2.parametresExprimes = [neuf];
  org.etatJ2.onde = { depart: -1, rayon: 0 };
  appliquerJeu(org.P, neuf, org.etat.entretien1, org.etat.curiosite);
}
const pareil = (a, b) => { if (a.length !== b.length) return false; for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false; return true; };
const egauxPhi = (A, B) => { for (let k = 0; k < A.monde.K; k++) if (!pareil(A.monde.phi[k], B.monde.phi[k])) return false; return true; };

// ---- parametresCellule : installé, puis lu par les règles ----

test('décision 45 : parametresCellule est installé par installerRegles (point d\'appel non neutre)', () => {
  const { monde } = place(0);
  assert.equal(estNeutre(monde, 'parametresCellule'), false, 'le point d\'appel porte la règle de l\'expression');
});

test('décision 45 : état neuf déclaré à sa valeur de chargement (source du fait 9, prise)', () => {
  const { monde, org } = place(0);
  assert.equal(org.etatJ2.evolution.exploration, 0, 'evolution.exploration : 0 à la création');
  // (décision 101 e, lot R5 : prise par paire, indice = l'organisme qui a pris ; forme d'avant : « assert.equal(org.etatJ2.prise, 0) »)
  assert.deepEqual([...org.etatJ2.prise], [0, 0, 0, 0, 0]);
  assert.equal(monde.travail.exploration, undefined, 'rien dans monde.travail');
});

// une onde qui couvre tout le corps (deux jeux) fait le même tic que le jeu neuf écrit dans org.P (onde finie), et pas le
// même que le sauvage, pour un allèle dont les paramètres sont tous lus par les règles qui lisent le jeu de la cellule
function equivalence(nom, j, tics = 10) {
  const A = place(), B = place(), C = place();
  onde(A.org, j, 100000); ondeFinie(B.org, j);
  for (let t = 0; t < tics; t++) { pas(A); pas(B); pas(C); }
  assert.equal(A.monde.tic % 60 !== 59 || tics < 60, true);
  assert.ok(pareil(A.monde.D, B.monde.D), `${nom} : veines de l'onde couvrante = veines du jeu neuf`);
  assert.ok(pareil(A.monde.m, B.monde.m) && pareil(A.monde.proprio, B.monde.proprio) && egauxPhi(A, B), `${nom} : corps de l'onde couvrante = corps du jeu neuf`);
  assert.ok(!(pareil(C.monde.D, B.monde.D) && pareil(C.monde.m, B.monde.m) && pareil(C.monde.proprio, B.monde.proprio)), `${nom} : l'allèle change le tic`);
}

test('décision 45 : veines.js lit μ et Qh de la cellule — une onde couvrante de Tranchante égale la Tranchante exprimée', () => {
  equivalence('Tranchante', jeu(0, 3));
});

test('décision 45 : veines.js, Maillée et Fidèle de même', () => {
  equivalence('Maillée', jeu(0, 1));
  equivalence('Fidèle', jeu(0, 2));
});

// Décision 65 (cahier du jalon 2, § 0.11) : la ligne de l'Éclaireuse se joue dans la place sans joueur, où des
// exploratrices existent (la prémisse de la place du joueur scripté était fausse : 0 exploratrice en 40 tics comme en
// 400 à partir du tic 600, graine 7). Nom de l'essai et ligne gardés, seuil gardé (40 tics, mêmes trois assertions) ;
// seule la scène de la ligne change : l'ancienne « equivalence('Éclaireuse', jeu(2, 3), 40) » (place du joueur scripté,
// tic 600) devient « equivalenceSeule('Éclaireuse', jeu(2, 3), 40) » (place de référence sans joueur, graine 7, 300 tics
// de chauffe). Preuve par mutation au rapport du lot corps (docs/v2/j2/lot-corps.md, section du 09/12).
test('décision 45 : largeur du front, bloc et inertie de la cellule (pointes, transport) — Nappe, Filamenteuse, Éclaireuse', () => {
  equivalence('Nappe', jeu(2, 2), 40);
  equivalence('Filamenteuse', jeu(2, 1), 40);
  equivalenceSeule('Éclaireuse', jeu(2, 3), 40);
});

// le même essai dans la place de référence sans joueur (graine 7, 300 tics) : sans Appel, aucune pointe n'est dirigée, et
// le bloc et le coût d'exploration de l'Éclaireuse, qui ne touchent que les exploratrices, changent le tic (dans la partie
// du joueur scripté, presque toutes les pointes sont dirigées : mesuré, 0 à 2 exploratrices sur 63 à 87 pointes en 200 tics)
function equivalenceSeule(nom, j, tics) {
  const seule = () => { const { monde, org } = sceneReference({ graine: 7, bruitLongueur: 0.15 }); for (let t = 0; t < 300; t++) avancer(monde); return { monde, org }; };
  const A = seule(), B = seule(), C = seule();
  onde(A.org, j, 100000); ondeFinie(B.org, j);
  for (let t = 0; t < tics; t++) { avancer(A.monde); avancer(B.monde); avancer(C.monde); }
  assert.ok(pareil(A.monde.D, B.monde.D), `${nom} : veines de l'onde couvrante = veines du jeu neuf`);
  assert.ok(pareil(A.monde.m, B.monde.m) && pareil(A.monde.proprio, B.monde.proprio) && egauxPhi(A, B), `${nom} : corps de l'onde couvrante = corps du jeu neuf`);
  assert.ok(!(pareil(C.monde.D, B.monde.D) && pareil(C.monde.m, B.monde.m) && pareil(C.monde.proprio, B.monde.proprio)), `${nom} : l'allèle change le tic`);
}

test('décision 45 : bloc et coût d\'exploration de la cellule (pointes, transport, croissance) — Éclaireuse, place sans joueur', () => {
  equivalenceSeule('Éclaireuse', jeu(2, 3), 200);
});

test('décision 45 : pendant l\'onde, seules les cellules atteintes changent de jeu (onde de rayon 0 : la cellule du cœur seule)', () => {
  // Tranchante sur la seule cellule du cœur : les arêtes qui ne touchent pas le cœur suivent le sauvage
  const A = place(), C = place(), j = jeu(0, 3);
  onde(A.org, j, 0);
  pas(A); pas(C);
  const c = A.org.etat.coeurs[0].cellule, D = A.monde.D, Dc = C.monde.D;
  let pareilles = 0, autres = 0;
  for (let e = 0; e < D.length; e++) {
    const i = e >> 2, j2 = i + A.monde.voisin[2 * (e & 3)];
    if (A.monde.proprio[i] !== 1 || A.monde.proprio[j2] !== 1) continue;
    if (i === c) { if (D[e] !== Dc[e]) autres++; continue; }
    if (D[e] === Dc[e]) pareilles++; else autres += 1000;
  }
  assert.ok(pareilles > 20, `arêtes hors du cœur au jeu sauvage (${pareilles})`);
  assert.ok(autres >= 1 && autres < 1000, `les arêtes de la cellule du cœur au jeu neuf, et elles seules (${autres})`);
});

test('décision 45 : pouls.js lit la période à la cellule du cœur — Tachycarde au cœur pendant l\'onde : battement de 30 tics', () => {
  const A = place(), H = A.org.etat.coeurs[0];
  onde(A.org, jeu(1, 1), 0);
  const rang = H.rang;
  let t = 0;
  while (H.rang === rang && t++ < 200) pas(A);
  assert.equal(H.rang, rang + 1, 'le cœur a battu');
  assert.equal(H.prochain - (A.monde.tic - 1), 30, 'prochain battement dans 30 tics (jeu neuf au cœur)');
  // le suivant suit encore 30 tics
  const r2 = H.rang, t2 = A.monde.tic;
  while (H.rang === r2 && A.monde.tic < t2 + 100) pas(A);
  assert.equal(A.monde.tic - t2, 30, 'battement suivant 30 tics après');
});

test('décision 45 : le battement lit periodeArythmie (Arythmie exprimée, onde finie, puis génome porté)', () => {
  for (const cas of ['onde finie', 'génome porté']) {
    const A = place(), H = A.org.etat.coeurs[0], graine = A.monde.graine;
    if (cas === 'onde finie') ondeFinie(A.org, jeu(1, 3));
    else { A.org.genome[1] = 3; exprimerGenome(A.org); }
    // le premier battement après l'expression, puis cinq intervalles
    const rang0 = H.rang;
    while (H.rang === rang0) pas(A);
    let tBat = A.monde.tic - 1, vus = 0, differents = 0;
    while (vus < 5) {
      const r = H.rang, attendu = periodeArythmie(1, 0, r, graine);
      while (H.rang === r && A.monde.tic < tBat + 200) pas(A);
      const t = A.monde.tic - 1;
      assert.equal(t - tBat, attendu, `${cas} : battement ${r + 1} à ${attendu} tics du précédent`);
      differents += attendu !== 60 ? 1 : 0;
      tBat = t; vus++;
    }
    assert.ok(differents >= 1, `${cas} : les périodes tirées ne sont pas toutes de 60 tics`);
  }
});

test('décision 45 : tissu.js lit l\'entretien de la cellule (jeu neuf sans entretien : la faim ne brûle rien)', () => {
  const A = place(), C = place(), j = jeuFabrique({ entretien: 0, entretienVeine: 0 });
  onde(A.org, j, 100000);
  const c = A.org.liste[5];
  for (const X of [A, C]) { X.monde.sat[c] = 0; X.monde.travail.sK[0][c] = 0; }
  const fA = A.org.etat.cumul.faim[0], fC = C.org.etat.cumul.faim[0];
  ajusterTissu(A.monde); ajusterTissu(C.monde);
  assert.ok(C.org.etat.cumul.faim[0] - fC > 0, 'sauvage : la faim brûle');
  assert.equal(A.org.etat.cumul.faim[0] - fA, 0, 'jeu neuf sans entretien : rien ne manque, rien ne brûle');
});

// ---- Éclaireuse : le coût d'exploration ----

// un monde de 20 × 9 : une cellule mère (5, 4), pointe non dirigée vers l'est, chantier rempli de `part` fois le prix
function mondeBourgeon(part, j = null, dirige = 0) {
  const monde = creerMonde({ largeur: 20, hauteur: 9, graine: 1 });
  installerRegles(monde, { structures: false });
  const org = creerCorps(monde, { nom: 'joueur', joueur: true });
  const L = monde.L, i = 4 * L + 5;
  naitre(monde, org, 4 * L + 4, 1); naitre(monde, org, i, 1);
  placerCoeur(monde, org, 4 * L + 4);
  if (j !== null) ondeFinie(org, j);
  const prix = org.P.composition[0] * org.P.mNeuve;
  monde.front[i] = 1; monde.bdir[i] = 0; monde.dirige[i] = dirige; monde.chantier[0][i] = part * prix;
  return { monde, org, i, j: i + 1, prix };
}

test('décision 45 : croissance.js — l\'Éclaireuse paie la cellule née d\'une exploratrice 2 fois (le surplus brûle), pas une pointe dirigée', () => {
  const eclaireuse = jeuFabrique({ coutExploration: 2 });
  // 1,5 fois le prix : le sauvage bourgeonne, l'Éclaireuse non
  const s = mondeBourgeon(1.5); bourgeonner(s.monde);
  assert.equal(s.monde.proprio[s.j], 1, 'sauvage : la cellule naît');
  const e = mondeBourgeon(1.5, eclaireuse); bourgeonner(e.monde);
  assert.equal(e.monde.proprio[e.j], 0, 'Éclaireuse : pas assez pour l\'exploration');
  // dirigée : prix simple
  const d = mondeBourgeon(1.5, eclaireuse, 1); bourgeonner(d.monde);
  assert.equal(d.monde.proprio[d.j], 1, 'Éclaireuse, pointe dirigée : la cellule naît au prix simple');
  // 2,5 fois le prix : elle naît, le second prix brûle (Pertes), la matière se compte
  const f = mondeBourgeon(2.5, eclaireuse), M0 = matiere(f.monde, 0), p0 = f.org.etat.cumul.pertes[0], b0 = f.monde.brule[0];
  bourgeonner(f.monde);
  assert.equal(f.monde.proprio[f.j], 1, 'Éclaireuse, 2 prix : la cellule naît');
  assert.ok(Math.abs(f.org.etat.cumul.pertes[0] - p0 - f.prix) <= 1e-12, 'le surplus du prix brûle (Pertes)');
  assert.ok(Math.abs(f.monde.brule[0] - b0 - f.prix) <= 1e-12, 'brûlé au compte du monde');
  assert.ok(Math.abs(f.monde.chantier[0][f.j] - 0.5 * f.prix) <= 1e-12, 'le reste du chantier va à la neuve');
  assert.ok(Math.abs(matiere(f.monde, 0) - M0) <= 1e-12 * M0, 'matière exacte');
});

test('décision 45 : transport.js — le chantier d\'une exploratrice de l\'Éclaireuse se remplit jusqu\'au double prix (elle bourgeonne encore)', () => {
  // la place de référence sans joueur : aucune pointe n'est dirigée, toute naissance est celle d'une exploratrice
  const seule = () => { const { monde, org } = sceneReference({ graine: 7, bruitLongueur: 0.15 }); for (let t = 0; t < 300; t++) avancer(monde); return { monde, org }; };
  const C = seule(), B = seule();
  ondeFinie(B.org, jeuFabrique({ coutExploration: 2 }));
  const n0 = C.org.n;
  assert.equal(B.org.n, n0);
  for (let t = 0; t < 900; t++) { avancer(B.monde); avancer(C.monde); }
  assert.ok(C.org.n > n0, `sauvage : le corps pousse (${n0} → ${C.org.n})`);
  assert.ok(B.org.n > n0, `Éclaireuse : les exploratrices bourgeonnent encore, au double prix (${n0} → ${B.org.n})`);
  assert.ok(B.org.n < C.org.n, 'moins qu\'au prix simple');
});

// ---- Charognard : détritus et flocons frais ----

test('décision 45 : Charognard — le détritus lui rend 1,5 fois sa richesse, un flocon frais 0,7 fois l\'absorption', () => {
  const C = place(), B = place();
  ondeFinie(B.org, jeu(4, 2));
  // une cellule du corps hors gisement, sur un détritus (richesse 1, 5 S au sol), réserve vide
  const { gisement } = C.monde;
  let i = -1, g = -1;
  for (let a = 0; a < C.org.n; a++) {
    const c = C.org.liste[a];
    if (i < 0 && gisement[c] === 0 && C.org.etat.coeurs[0].cellule !== c) i = c;
    if (g < 0 && gisement[c] !== 0 && C.monde.reserve[0][c] > 1) g = c;
  }
  assert.ok(i >= 0 && g >= 0, 'une cellule sur détritus et une sur un flocon');
  for (const X of [C, B]) { X.monde.richesse[0][i] = 1; X.monde.reserve[0][i] = 5; X.monde.provision[0][i] = 0.05; }
  const sol = X => [X.monde.reserve[0][i], X.monde.reserve[0][g]];
  const [ci0, cg0] = sol(C), [bi0, bg0] = sol(B);
  pas(C); pas(B);
  const [ci1, cg1] = sol(C), [bi1, bg1] = sol(B);
  assert.ok(ci0 - ci1 > 0, 'sauvage : la cellule puise au détritus');
  assert.ok(bi0 - bi1 > ci0 - ci1, `Charognard : il y puise plus (${bi0 - bi1} contre ${ci0 - ci1})`);
  assert.ok(cg0 - cg1 > 0, 'sauvage : la cellule puise au flocon');
  assert.ok(Math.abs((bg0 - bg1) - 0.7 * (cg0 - cg1)) <= 1e-9 * (cg0 - cg1), `Charognard : 0,7 fois au flocon frais (${(bg0 - bg1) / (cg0 - cg1)})`);
});

// ---- faits 6 et 9, prise ----

test('décision 45 : contact — la prise de la rivale et le compte de Morsure du joueur (fait 6) suivent le S reçu', () => {
  const P = creerPartie({ scene: 'contact' }, { graine: 1 }), m = mondeDe(P), j = m.organismes[1], az = m.organismes[2];
  avancerPartie(P, 600, { auDela: true });
  const recu = j.etatJ2.contact.recu[0];
  assert.ok(recu > 0, 'le joueur a reçu du S d\'Azur');
  // (décision 101 e, lot R5 : prise par paire, indice = l'organisme qui a pris ; forme d'avant : « az.etatJ2.prise - recu », un seul cumul)
  assert.ok(Math.abs(az.etatJ2.prise[1] - recu) <= 1e-9 * recu, `prise d'Azur à l'indice du joueur ${az.etatJ2.prise[1]} = S reçu par le joueur ${recu}`);
  assert.ok(Math.abs(j.etatJ2.evolution.morsure - recu) <= 1e-9 * recu, 'tout le contact mord (option morsure) : compté au fait 6');
  // (décision 101 e, lot R5 : prise par paire, indice = l'organisme qui a pris ; forme d'avant : « assert.equal(j.etatJ2.prise, 0, … ») »)
  assert.deepEqual([...j.etatJ2.prise], [0, 0, 0, 0, 0], 'une rivale ne compte pas de prise sur le joueur');
});

test('décision 45 : coupe étrangère du joueur — la prise de la rivale compte le S des cellules coupées', () => {
  const W = 40, monde = creerMonde({ largeur: W, hauteur: 30, graine: 1 });
  installerRegles(monde, { structures: false });
  monde.etat.acte = 1;
  const a = creerCorps(monde, { nom: 'joueur', joueur: true }), b = creerCorps(monde, { nom: 'azur' });
  const ix = (x, y) => y * W + x;
  for (const [x, y] of [[5, 15], [19, 10]]) naitre(monde, a, ix(x, y), 1);
  placerCoeur(monde, a, ix(5, 15));
  for (let x = 15; x <= 25; x++) naitre(monde, b, ix(x, 15), 1);
  placerCoeur(monde, b, ix(25, 15));
  b.etatJ2.souche = 2;
  const d0 = b.etat.cumul.detritus[0];
  monde.executeurs.couper(monde, { type: 'couper', org: 1, x0: 18.5, y0: 12, x1: 18.5, y1: 17, cible: 2 });
  const coupe = b.etat.cumul.detritus[0] - d0;
  assert.ok(coupe > 0, 'des cellules d\'Azur coupées');
  // (décision 101 e, lot R5 : prise par paire, indice = l'organisme qui a pris ; forme d'avant : « b.etatJ2.prise - coupe »)
  assert.ok(Math.abs(b.etatJ2.prise[1] - coupe) <= 1e-12, `prise à l'indice du joueur ${b.etatJ2.prise[1]} = S coupé ${coupe}`);
  // une coupe d'une rivale sur le joueur ne compte pas
  // (décision 101 e, lot R5 : prise par paire, indice = l'organisme qui a pris ; forme d'avant : « const p1 = a.etatJ2.prise; assert.equal(p1, 0) »)
  assert.deepEqual([...a.etatJ2.prise], [0, 0, 0, 0, 0]);
});

test('décision 45 : fait 9 — une cellule née d\'une exploratrice sur un gisement en est la source ; la marque suit', () => {
  // la mère (5, 4) bourgeonne vers l'est, sur un gisement
  const s = mondeBourgeon(1.5);
  s.monde.gisement[s.j] = 1; s.monde.reserve[0][s.j] = 3; s.monde.etatJ2.lieu.marquesOffertes = [9];
  bourgeonner(s.monde);
  assert.equal(s.monde.proprio[s.j], 1);
  assert.equal(s.org.etatJ2.evolution.exploration, 1, 'une exploratrice seule a atteint un gisement');
  // dirigée : ce n'est pas une exploratrice
  const d = mondeBourgeon(1.5, null, 1);
  d.monde.gisement[d.j] = 1; d.monde.reserve[0][d.j] = 3; d.monde.etatJ2.lieu.marquesOffertes = [9];
  bourgeonner(d.monde);
  assert.equal(d.monde.proprio[d.j], 1);
  assert.equal(d.org.etatJ2.evolution.exploration, 0, 'pointe dirigée : pas le fait 9');
  // un lieu qui n'offre pas le fait 9 (Éveil, les scènes du J1) : rien n'est compté (l'état du J1 reste celui du J1)
  const n = mondeBourgeon(1.5);
  n.monde.gisement[n.j] = 1; n.monde.reserve[0][n.j] = 3;
  bourgeonner(n.monde);
  assert.equal(n.monde.proprio[n.j], 1);
  assert.equal(n.org.etatJ2.evolution.exploration, 0, 'fait 9 non offert : pas de compte');
  // la marque, en fin de pouls, dans un lieu qui offre le fait 9, après la ronde 1 (place de référence, structures
  // installées) : la source seule la donne
  const { monde: m, org } = place(60);
  m.etatJ2.lieu.marquesOffertes = [9];
  m.tic = 1859; m.evenements.length = 0;
  evaluerMarques(m);
  assert.equal(m.evenements.filter(x => x.type === 'marque').length, 0, 'sans source, pas de marque');
  org.etatJ2.evolution.exploration = 1; m.tic = 1919;
  evaluerMarques(m);
  const e = m.evenements.find(x => x.type === 'marque');
  assert.ok(e && e.fait === 9, 'marque du fait 9');
});

// ---- trame : télégraphes et cran ----

test('décision 45 : le genre du cran (9) est dans les codes de la feuille', () => {
  assert.equal(F.GENRES_INTENTION.cran, 9);
  assert.equal(GENRE_CRAN, F.GENRES_INTENTION.cran, 'la décision des rivales emploie le code de la feuille');
});

test('décision 45 : les télégraphes des rivales s\'écrivent au champ 24 (genre, x, y, cible, tEffet)', () => {
  const P = creerPartie({ scene: 'contact' }, { graine: 1 }), m = mondeDe(P), az = m.organismes[2];
  avancerPartie(P, 30);
  const t0 = prendreTrame(P); if (t0) rendreTrame(P, t0.buffer);
  // une Morsure d'Azur télégraphiée sur une cellule révélée au joueur (une cellule du joueur)
  const cible = m.organismes[1].liste[0], x = cible % m.L, y = (cible / m.L) | 0;
  az.etatJ2.telegraphes[0].genre = F.GENRES_INTENTION.morsure;
  az.etatJ2.telegraphes[0].x = x; az.etatJ2.telegraphes[0].y = y; az.etatJ2.telegraphes[0].cible = 1; az.etatJ2.telegraphes[0].tEffet = m.tic + 40;
  republierTrame(P);
  const t = prendreTrame(P), d = F.disposition(m.L, m.H), p = d.parties.intentionsAutres;
  const ia = new Int32Array(t.buffer.slice(0), p.decalage, p.nombre);
  rendreTrame(P, t.buffer);
  let ligne = -1;
  for (let r = 0; r < F.IA_LIGNES; r++) if (ia[F.IA_LARGEUR * r + F.IA_ORG] === 2 && ia[F.IA_LARGEUR * r + F.IA_GENRE] === F.GENRES_INTENTION.morsure) ligne = r;
  assert.ok(ligne >= 0, 'une ligne du télégraphe au champ 24');
  const b = F.IA_LARGEUR * ligne;
  assert.deepEqual([ia[b + F.IA_X], ia[b + F.IA_Y], ia[b + F.IA_CIBLE], ia[b + F.IA_T_EFFET]], [x, y, 1, m.tic + 40]);
});

// ---- décision 46 : le plafond du trésor au prix de la carte ----

test('décision 46 : une carte attend son expression — le plafond du cœur de départ monte au prix (40 S), puis revient à 15 S', () => {
  const P = creerPartie({ scene: 'reference', joueur: true }, { graine: 7 }), m = mondeDe(P), o = m.organismes[1];
  assert.equal(m.etat.acte, 1);
  assert.equal(plafondCoeur(m, o, 0, 0), 15, 'sans carte : 15 S');
  o.etatJ2.expressionEnAttente = { locus: 0, allele: 3 };
  assert.equal(plafondCoeur(m, o, 0, 0), 40, 'carte en attente : le prix de l\'acte I');
  assert.equal(plafondCoeur(m, o, 1, 0), 0, 'les autres nutriments gardent le leur');
  evenements(P);
  let e = null, max = 0;
  for (let t = 0; t < 6000 && e === null; t++) {
    avancerPartie(P, 1, { auDela: true });
    max = Math.max(max, o.etat.coeurs[0].tresor[0]);
    e = evenements(P).find(x => x.type === 'expression') ?? null;
  }
  assert.ok(max > 15, `le trésor passe 15 S pendant l'attente (${max})`);
  assert.ok(e !== null, 'l\'expression se paie à l\'acte I');
  assert.equal(o.etatJ2.expressionEnAttente, null);
  assert.equal(plafondCoeur(m, o, 0, 0), 15, 'le prix brûlé : 15 S');
});
