// Lot L, tâche 5 (cahier du jalon 2, § 7.7 ; § 4.3, § 4.4, § 4.5 ; § 0.7, décisions 25 et 26 a ; J2-52) : les Scriptés
// du Détour, de Premier contact et de La lampe.
// - Chaque étape de chaque Scripté, sur des trames fabriquées (tests/aides/fabrique-trame.mjs) : la décision attendue à
//   l'événement vu (tic 0, Appel atteint, cœur repu, Boucle, Délié, Veine en déclin, Pont d'Azur, cicatrice, voisine du
//   cœur d'Azur, merci, annonce de lampe, fin de la lampe, pioche), et rien hors du tic 0 et des fins de pouls.
// - La lampe : l'option `avance` (0 : l'étape 4 au tic 0 à la place du second Appel, sans Appel sur F5, Curiosité laissée
//   à 1 ; 5 400 : l'étape 4 sur la trame du tic 5 399, et sans jeton libre son Appel remplace l'épingle la plus ancienne)
//   et l'option `curiosite` ; à l'étape 2, F6 compris s'il est révélé, avec son départage.
// - Aucun état neuf : une politique ne change pas la trame qu'elle lit ; sa mémoire est hors du monde.
// - Sur la graine 1 de chaque lieu (partie réelle) : décisions au tic 0 et aux fins de pouls seulement ; au tic 0, les
//   Appels aux centres des taches que la trame montre ; J2-52 : la vue lue par le Scripté est enveloppée d'un relevé, et
//   chaque champ lu au tic t figure dans observer(vue, écran) de ce tic.
import test from 'node:test';
import assert from 'node:assert/strict';
import { fabriquerTrame } from './aides/fabrique-trame.mjs';
import { creerLecteur, VIDE } from '../src/interface/lecteur-trame.js';
import { distancesCorps } from '../src/interface/vue-ecran.js';
import { observer } from '../src/interface/observer.js';
import { politiqueDetour, creerMemoireDetour } from '../src/interface/automates/politique-detour.js';
import { politiqueContact, creerMemoireContact } from '../src/interface/automates/politique-contact.js';
import { LOIN_DU_FLOCON } from '../src/interface/propositions.js';
import { politiqueLampe, creerMemoireLampe } from '../src/interface/automates/politique-lampe.js';
import { jouerScripte } from '../tools/automates/scriptes.mjs';

const W = 60, H = 60, N = W * H;
// Le propriétaire : bord en murs, `joueur` (liste de [x, y]) à 1, `autres` (liste de [x, y, org]).
function proprio(joueur, autres = [], murs = []) {
  const p = new Uint8Array(N);
  for (let x = 0; x < W; x++) { p[x] = 255; p[(H - 1) * W + x] = 255; }
  for (let y = 0; y < H; y++) { p[y * W] = 255; p[y * W + W - 1] = 255; }
  for (const [x, y] of joueur) p[y * W + x] = 1;
  for (const [x, y, o] of autres) p[y * W + x] = o;
  for (const [x, y] of murs) p[y * W + x] = 255;
  return p;
}
const disque = (cx, cy, r) => { const l = []; for (let y = cy - r; y <= cy + r; y++) for (let x = cx - r; x <= cx + r; x++) if ((x - cx) ** 2 + (y - cy) ** 2 <= r * r) l.push([x, y]); return l; };
const CORPS = disque(30, 30, 2);
const lecteur = creerLecteur();
// La décision d'une politique sur la trame décrite par `d` (le corps CORPS par défaut) : les commandes rendues, copiées.
function decider(politique, memoire, d) {
  const t = fabriquerTrame({ W, H, proprio: proprio(CORPS), ...d });
  const vue = lecteur.lire(t), distances = distancesCorps(vue, new Int32Array(N)), sortie = [];
  const avant = new Uint8Array(t).slice();
  const n = politique(vue, distances, sortie, memoire);
  assert.equal(n, sortie.length);
  assert.ok(new Uint8Array(t).every((v, i) => v === avant[i]), 'la politique ne change pas la trame qu\'elle lit');
  return sortie.map(c => ({ ...c }));
}
const TACHES = [
  { numero: 1, cx: 20, cy: 30, classe: 'moyenne' }, { numero: 2, cx: 50, cy: 30, classe: 'moyenne' },
  { numero: 3, cx: 30, cy: 52, classe: 'riche' }, { numero: 4, cx: 30, cy: 8, classe: 'petite' }, { numero: 5, cx: 44, cy: 18, classe: 'petite' },
];
const appel = (x, y, typeAppel) => ({ type: 'appeler', x, y, typeAppel });

// ---------------------------------------------------------------- Le détour (§ 4.3)

test('Scripté du Détour, étape 1 : au tic 0, Appel d\'étendue à la tache moyenne la plus proche puis à la tache riche ; rien hors du tic 0 et des fins de pouls', () => {
  const m = creerMemoireDetour();
  assert.deepEqual(decider(politiqueDetour, m, { tic: 0, taches: TACHES }), [appel(20, 30, 'etendue'), appel(30, 52, 'etendue')]);
  for (const tic of [1, 30, 58, 60, 118]) assert.deepEqual(decider(politiqueDetour, m, { tic, taches: TACHES, jetons: { libres: 2 } }), [], `tic ${tic}`);
  // fin de pouls sans événement : rien
  assert.deepEqual(decider(politiqueDetour, m, { tic: 59, taches: TACHES, epingles: [{ numero: 1, x: 20, y: 30, type: 2 }, { numero: 2, x: 30, y: 52, type: 2 }], jetons: { libres: 0 } }), []);
});

test('Scripté du Détour, étape 2 : le jeton revenu va au gisement révélé non tenu le plus riche, sinon à la tache la plus riche non atteinte', () => {
  const ep = [{ numero: 1, x: 20, y: 30, type: 2 }, { numero: 2, x: 30, y: 52, type: 2 }];
  const m = creerMemoireDetour();
  decider(politiqueDetour, m, { tic: 0, taches: TACHES });
  decider(politiqueDetour, m, { tic: 59, taches: TACHES, epingles: ep, jetons: { libres: 0 } });
  // l'épingle 1 est atteinte : F1 révélé (moyen, non tenu) et F5 révélé (petit) : F1 ; F0 tenu n'est pas candidat
  const gis = [{ numero: 0, x: 30, y: 30, reste: 299, tenu: 1 }, { numero: 1, x: 20, y: 31, reste: 700, resteInitial: 715 }, { numero: 5, x: 44, y: 18, reste: 91 }];
  assert.deepEqual(decider(politiqueDetour, m, { tic: 119, taches: TACHES.filter(t => t.numero !== 1 && t.numero !== 5), gisements: gis, epingles: [ep[1]], jetons: { libres: 1 } }),
    [appel(20, 31, 'gisement')]);
  // un Appel posé puis atteint entre deux décisions compte aussi (il n'a laissé ni épingle ni cible en attente)
  const gis2 = [{ numero: 0, x: 30, y: 30, reste: 299, tenu: 1 }, { numero: 1, x: 20, y: 31, reste: 700, resteInitial: 715, tenu: 1 }];
  assert.deepEqual(decider(politiqueDetour, m, { tic: 179, taches: TACHES.filter(t => t.numero !== 1), gisements: gis2, epingles: [ep[1]], jetons: { libres: 1 } }),
    [appel(50, 30, 'etendue')], 'sans gisement candidat : la tache la plus riche non épinglée (F3 est épinglée : la moyenne F2)');
  // aucune épingle disparue, un jeton libre : rien (le jeton n'est pas « revenu »)
  assert.deepEqual(decider(politiqueDetour, m, { tic: 239, taches: TACHES.filter(t => t.numero !== 1), gisements: gis2, epingles: [ep[1], { numero: 3, x: 50, y: 30, type: 2 }], jetons: { libres: 1 } }), []);
});

test('Scripté du Détour, étapes 3 et 4 : cœur repu et jeton libre, pousser sur l\'épingle la plus proche de la tache riche ; première Boucle, le Franc, une fois', () => {
  const m = creerMemoireDetour();
  decider(politiqueDetour, m, { tic: 0, taches: TACHES });
  const ep = [{ numero: 4, x: 22, y: 30, type: 1 }, { numero: 5, x: 31, y: 50, type: 1 }];
  const coeur = repu => [{ x: 30, y: 30, repu }];
  assert.deepEqual(decider(politiqueDetour, m, { tic: 59, epingles: ep, jetons: { libres: 0 }, coeurs: coeur(0) }), []);
  // repu sans jeton libre : rien ; puis un jeton se libère, toujours repu : la Poussée
  assert.deepEqual(decider(politiqueDetour, m, { tic: 119, epingles: ep, jetons: { libres: 0 }, coeurs: coeur(1) }), []);
  assert.deepEqual(decider(politiqueDetour, m, { tic: 179, epingles: ep, jetons: { libres: 1, verrous: [{ fin: -1 }] }, coeurs: coeur(1) }), [{ type: 'pousser', epingle: 5 }]);
  assert.deepEqual(decider(politiqueDetour, m, { tic: 239, epingles: ep, jetons: { libres: 1, verrous: [{ fin: -1 }] }, coeurs: coeur(1) }), [], 'une Poussée par passage à repu');
  const boucle = [{ numero: 9, t: 'boucle', c: 'anneau', x: 40, y: 40, longueur: 12 }];
  assert.deepEqual(decider(politiqueDetour, m, { tic: 299, epingles: ep, jetons: { libres: 0 }, structures: boucle }), [{ type: 'regler', parametre: 'cran', valeur: 2 }]);
  assert.deepEqual(decider(politiqueDetour, m, { tic: 359, epingles: ep, jetons: { libres: 0 }, structures: boucle }), []);
});

test('Scripté du Détour, étapes 5 et 6 : intervention avec Délié, F1 rappelé s\'il n\'est plus tenu ; Veine en déclin d\'au moins 8 cellules rendue, une fois', () => {
  const m = creerMemoireDetour();
  decider(politiqueDetour, m, { tic: 0, taches: TACHES });
  const f1 = tenu => [{ numero: 1, x: 20, y: 31, reste: 500, resteInitial: 715, tenu }];
  // les deux épingles du tic 0 restent montrées : aucun Appel atteint, seul le Délié décide
  const ep = [{ numero: 1, x: 20, y: 30, type: 2 }, { numero: 2, x: 30, y: 52, type: 2 }];
  assert.deepEqual(decider(politiqueDetour, m, { tic: 59, gisements: f1(0), epingles: ep, jetons: { libres: 1, verrous: [{ fin: -1 }] } }), []);
  assert.deepEqual(decider(politiqueDetour, m, { tic: 119, gisements: f1(0), epingles: ep, delie: { n: 1, x: 11 }, jetons: { libres: 1, verrous: [{ fin: -1 }] } }), [appel(20, 31, 'gisement')]);
  assert.deepEqual(decider(politiqueDetour, m, { tic: 179, gisements: f1(0), epingles: [...ep, { numero: 3, x: 20, y: 31, type: 1 }], delie: { n: 1, x: 0 }, jetons: { libres: 1, verrous: [{ fin: -1 }] } }), [], 'au passage de n à au moins 1 seulement');
  const m2 = creerMemoireDetour();
  decider(politiqueDetour, m2, { tic: 0, taches: TACHES });
  assert.deepEqual(decider(politiqueDetour, m2, { tic: 59, gisements: f1(1), epingles: ep, delie: { n: 2, x: 5 }, jetons: { libres: 1, verrous: [{ fin: -1 }] } }), [], 'F1 tenu : rien');
  const declin = l => [{ numero: 12, t: 'declin', x: 25, y: 30, longueur: l }];
  assert.deepEqual(decider(politiqueDetour, m2, { tic: 119, epingles: ep, structures: declin(7) }), []);
  assert.deepEqual(decider(politiqueDetour, m2, { tic: 179, epingles: ep, structures: declin(8) }), [{ type: 'rendre', structure: 12 }]);
  assert.deepEqual(decider(politiqueDetour, m2, { tic: 239, epingles: ep, structures: declin(9) }), []);
});

// ---------------------------------------------------------------- Le détour, décision 87 (d) : la parade du second chemin

const ix = (x, y) => y * W + x;
const ligne = (x, y0, y1) => { const l = []; for (let y = y0; y <= y1; y++) l.push([x, y]); return l; };
// le cœur en (30, 15) au centre d'un disque, F3 en (30, 45) sous un disque ; `pont` : les cellules qui les relient
const F3D = { numero: 3, x: 30, y: 45, reste: 1000, resteInitial: 1404 };
const sceneParade = (pont, plus = {}) => ({ proprio: proprio([...disque(30, 15, 2), ...disque(30, 45, 2), ...pont]), coeurs: [{ x: 30, y: 15 }], gisements: [F3D], jetons: { libres: 1 }, ...plus });
const memoireEnCours = () => { const m = creerMemoireDetour(); m.debut = true; return m; };
const zoneScalpel = (tic, z, etat = 0) => [[1, tic - 1800, tic, tic, 1, z[1] % W, (z[1] / W) | 0, 3, z[0], z[1], z[2], etat]];

test('Scripté du Détour, décision 87 (d), étape 2 : pas d\'Appel vers une tache petite ; étape 2 bis : F3 révélé, non tenu, son centre hors du corps et sans épingle à 3 cellules, Appel de gisement', () => {
  const ep = [{ numero: 1, x: 20, y: 30, type: 2 }, { numero: 2, x: 30, y: 52, type: 2 }];
  const m = creerMemoireDetour();
  decider(politiqueDetour, m, { tic: 0, taches: TACHES });
  decider(politiqueDetour, m, { tic: 59, taches: TACHES, epingles: ep, jetons: { libres: 0 } });
  // l'épingle 1 atteinte, plus de gisement candidat, seules les taches petites restent : rien
  assert.deepEqual(decider(politiqueDetour, m, { tic: 119, taches: TACHES.filter(t => t.classe === 'petite'), epingles: [ep[1]], jetons: { libres: 1 } }), []);
  const f3 = (tenu = 0) => [{ numero: 3, x: 30, y: 52, reste: 1000, resteInitial: 1404, tenu }];
  assert.deepEqual(decider(politiqueDetour, memoireEnCours(), { tic: 179, gisements: f3() }), [appel(30, 52, 'gisement')]);
  assert.deepEqual(decider(politiqueDetour, memoireEnCours(), { tic: 179, gisements: f3(), epingles: [{ numero: 7, x: 31, y: 51, type: 1 }] }), [], 'une épingle à 3 cellules');
  assert.deepEqual(decider(politiqueDetour, memoireEnCours(), { tic: 179, gisements: f3(1) }), [], 'F3 tenu');
  assert.deepEqual(decider(politiqueDetour, memoireEnCours(), { tic: 179, gisements: f3(), proprio: proprio([...CORPS, [30, 52]]) }), [], 'son centre dans le corps');
});

test('Scripté du Détour, décision 87 (d), étape 2 ter : doubler une zone annoncée qui délierait F3 (anneau autour de son centre, le moins entouré de murs) ; rien si un second chemin la double ; dans les 300 derniers tics, la zone s\'élargit d\'une cellule, les cœurs gardés', () => {
  const z = [ix(30, 29), ix(30, 30), ix(30, 31)];
  // un seul chemin : le premier point, sur l'anneau d² de 30 à 42 autour de (30, 30), d'indice le plus petit à murs égaux
  assert.deepEqual(decider(politiqueDetour, memoireEnCours(), sceneParade(ligne(30, 18, 42), { tic: 1859, j2: { annonces: zoneScalpel(3599, z) } })), [appel(28, 24, 'etendue')]);
  // un second chemin par x 36 : la zone ne délie rien
  const second = [[33, 15], [34, 15], [35, 15], ...ligne(36, 15, 45), [33, 45], [34, 45], [35, 45]];
  assert.deepEqual(decider(politiqueDetour, memoireEnCours(), sceneParade([...ligne(30, 18, 42), ...second], { tic: 1859, j2: { annonces: zoneScalpel(3599, z) } })), []);
  // un chemin de deux cellules de large : la zone seule ne délie rien ; élargie (240 tics avant l'effet), elle le coupe
  const large = [...ligne(30, 18, 42), ...ligne(31, 18, 42)];
  assert.deepEqual(decider(politiqueDetour, memoireEnCours(), sceneParade(large, { tic: 1859, j2: { annonces: zoneScalpel(3599, z) } })), []);
  assert.deepEqual(decider(politiqueDetour, memoireEnCours(), sceneParade(large, { tic: 3359, j2: { annonces: zoneScalpel(3599, z) } })).map(c => c.type), ['appeler']);
  // la cellule du cœur dans la zone élargie : gardée, ses voisines aussi (rien ne délie F3 par elle)
  const zc = [ix(10, 10), ix(30, 15), ix(11, 10)];
  assert.deepEqual(decider(politiqueDetour, memoireEnCours(), sceneParade(large, { tic: 3359, j2: { annonces: zoneScalpel(3599, zc) } })), []);
});

test('Scripté du Détour, décision 87 (d), étape 2 ter : réparer — F3 couvert mais non relié, premier point sur l\'anneau, puis la cellule libre du segment de la plus courte paire la plus proche de son milieu ; sans jeton libre, l\'épingle la plus ancienne est remplacée', () => {
  const m = memoireEnCours();
  assert.deepEqual(decider(politiqueDetour, m, sceneParade([], { tic: 3659 })), [appel(28, 24, 'etendue')]);
  // le point atteint (la cellule est au joueur) : le milieu du segment (30, 17)–(30, 43)
  assert.deepEqual(decider(politiqueDetour, m, sceneParade([[28, 24]], { tic: 3719 })), [appel(30, 30, 'etendue')]);
  // sans jeton : remplacer l'épingle la plus ancienne (le point (30, 30) non atteint, 300 tics passés)
  const ep = [{ numero: 5, x: 30, y: 30, type: 1, t0: 3720 }, { numero: 4, x: 50, y: 50, type: 1, t0: 100 }];
  assert.deepEqual(decider(politiqueDetour, m, sceneParade([[28, 24]], { tic: 4079, epingles: ep, jetons: { libres: 0 } })), [{ type: 'remplacer', epingle: 4, x: 30, y: 30 }]);
});

test('Scripté du Détour, décision 87 (d) : un jeton gardé pour la parade dans les 900 tics qui suivent une coupe ; pas de Rendre sous la menace du scalpel', () => {
  const ep = [{ numero: 1, x: 20, y: 30, type: 2 }, { numero: 2, x: 30, y: 52, type: 2 }];
  const f1 = [{ numero: 1, x: 20, y: 31, reste: 700, resteInitial: 715 }];
  const coupe = tic => [[1, tic - 1800, tic, tic, 1, 30, 30, 3, -1, -1, -1, 2]];
  const suite = (annonces, tic) => {
    const m = creerMemoireDetour();
    decider(politiqueDetour, m, { tic: 0, taches: TACHES });
    decider(politiqueDetour, m, { tic: 59, taches: TACHES, epingles: ep, jetons: { libres: 0 } });
    return decider(politiqueDetour, m, { tic, gisements: f1, epingles: [ep[1]], jetons: { libres: 1 }, j2: { annonces } });
  };
  assert.deepEqual(suite(coupe(3599), 3659), [], 'le jeton revenu est gardé');
  assert.deepEqual(suite(coupe(3599), 4559), [appel(20, 31, 'gisement')], '960 tics après la coupe : rendu à l\'étape 2');
  const declin = [{ numero: 12, t: 'declin', x: 25, y: 30, longueur: 9 }];
  const m = creerMemoireDetour();
  decider(politiqueDetour, m, { tic: 0, taches: TACHES });
  assert.deepEqual(decider(politiqueDetour, m, { tic: 1859, epingles: ep, structures: declin, j2: { annonces: zoneScalpel(3599, [-1, ix(10, 10), -1]) } }), [], 'annonce en attente');
  assert.deepEqual(decider(politiqueDetour, m, { tic: 4559, epingles: ep, structures: declin, j2: { annonces: zoneScalpel(3599, [-1, ix(10, 10), -1], 2) } }), [{ type: 'rendre', structure: 12 }], 'la menace passée');
});

// ---------------------------------------------------------------- Premier contact (§ 4.4)

const COEUR_A = { x: 45, y: 30 };
const AZUR = disque(45, 30, 2).map(([x, y]) => [x, y, 2]);
test('Scripté de Premier contact, étapes 1 à 3 : au tic 0, F1 puis F2 ; le jeton revenu va à F2 s\'il n\'est pas tenu ; un télégraphe de Morsure ne change rien', () => {
  const m = creerMemoireContact({ coeurAzur: COEUR_A });
  assert.deepEqual(decider(politiqueContact, m, { tic: 0, taches: TACHES }), [appel(20, 30, 'etendue'), appel(30, 52, 'etendue')]);
  const ep = [{ numero: 1, x: 20, y: 30, type: 2 }, { numero: 2, x: 30, y: 52, type: 2 }];
  assert.deepEqual(decider(politiqueContact, m, { tic: 59, epingles: ep, jetons: { libres: 0 } }), []);
  // télégraphe d'une Morsure d'Azur sur le joueur : rien
  assert.deepEqual(decider(politiqueContact, m, { tic: 119, epingles: ep, jetons: { libres: 0 }, j2: { intentionsAutres: [[2, 4, 31, 30, 1, 180]] } }), []);
  // l'épingle 2 atteinte, F2 révélé non tenu : Appel de gisement sur F2
  assert.deepEqual(decider(politiqueContact, m, { tic: 179, epingles: [ep[0]], gisements: [{ numero: 2, x: 30, y: 53, reste: 1404 }], jetons: { libres: 1 } }), [appel(30, 53, 'gisement')]);
  // atteinte, F2 tenu : le jeton reste libre
  assert.deepEqual(decider(politiqueContact, m, { tic: 239, epingles: [], gisements: [{ numero: 2, x: 30, y: 53, reste: 1300, tenu: 1 }], jetons: { libres: 2 } }), []);
});

// Décision 162 (§ 0.44 du J3) : là où l'écran dit ce que mange le cœur d'Azur (champ 51), le Scripté prend ses flocons avant elle et tranche
// le bras qui la nourrit ; attendre à la brèche ne la battait que parce qu'elle mourait de faim toute seule. Mutations qui doivent faire
// échouer l'essai : les flocons pris du plus loin d'elle au plus près ; le flocon où elle est posée appelé ; un flocon tenu, ou vide, ou
// déjà appelé, redemandé ; la coupe jouée sans jeton, ou après les Appels ; l'étape jouée sans le champ 51.
test('décision 162, Scripté de Premier contact, étape 0 : le flocon riche et les deux odeurs les plus proches d\'Azur, puis les siens un à un, et la coupe du bras dès qu\'elle est à portée', () => {
  const VI = (x, y) => ({ vivres: [x, y, 165, 1 << 3, 0, 0] }), odeurs = [...TACHES, { numero: 6, cx: 45, cy: 32, classe: 'petite' }];
  const m = creerMemoireContact({ coeurAzur: COEUR_A });
  // tic 0 : la riche (30, 52), puis (50, 30) est chez elle (5 cellules de son cœur, (45, 32) aussi) : (44, 18), puis (30, 8) ou (20, 30)
  assert.deepEqual(decider(politiqueContact, m, { tic: 0, taches: odeurs, jetons: { libres: 3 }, s1: VI(-1, -1) }), [appel(30, 52, 'etendue'), appel(44, 18, 'etendue'), appel(20, 30, 'etendue')]);
  // (30, 52) tenu, (44, 18) vide, (20, 30) encore appelé : (30, 8), une fois
  const gis = [{ numero: 3, x: 30, y: 52, reste: 1300, tenu: 1 }, { numero: 5, x: 44, y: 18, reste: 0 }], reste = odeurs.filter(t => ![3, 5].includes(t.numero));
  const d = (tic, libres, extra = {}) => ({ tic, taches: reste, gisements: gis, epingles: [{ numero: 3, x: 20, y: 30, type: 2 }], jetons: { libres }, s1: VI(-1, -1), ...extra });
  assert.deepEqual(decider(politiqueContact, m, d(59, 0)), [], 'sans jeton libre : rien');
  assert.deepEqual(decider(politiqueContact, m, d(119, 1)), [appel(30, 8, 'etendue')]);
  assert.deepEqual(decider(politiqueContact, m, d(179, 1)).filter(c => c.y === 8), [], 'pas redemandé aussitôt');
  // son cœur vu en (45, 30), nourri par un bras d'une cellule de large jusqu'au flocon (45, 45), que le corps touche : la coupe d'abord
  const bras = Array.from({ length: 16 }, (_, k) => [45, 31 + k, 2]), corps = [...CORPS, ...Array.from({ length: 11 }, (_, k) => [33 + k, 30]), ...Array.from({ length: 9 }, (_, k) => [43, 31 + k])];
  const n = { gisements: [...gis, { numero: 7, x: 45, y: 45, reste: 300, rayon: 2 }], proprio: proprio(corps, [[45, 30, 2], ...bras]), s1: VI(45, 30) };
  const r = decider(politiqueContact, m, d(239, 1, n));
  assert.equal(r.length, 1); assert.equal(r[0].type, 'couper'); assert.equal(r[0].cible, 2);
  assert.ok(Math.min(r[0].y0, r[0].y1) > 30 && Math.max(r[0].y0, r[0].y1) < 45, `entre son cœur et le flocon : ${JSON.stringify(r[0])}`);
  // Azur posée au milieu d'un flocon : à l'écran, un trait vers une de ses cellules prépare une Morsure. L'Appel va à la cellule la plus
  // proche du milieu qui n'est pas à elle, et pas sur ce flocon si elle le tient en entier. Un flocon vu se demande comme un flocon : là où
  // son corps touche le milieu sans le tenir, un Appel d'étendue serait refusé, « ton corps y est déjà »
  const pris = R => proprio(CORPS, Array.from({ length: 49 }, (_, k) => [k % 7 - 3, Math.floor(k / 7) - 3]).filter(([u, v]) => u * u + v * v <= R * R).map(([u, v]) => [30 + u, 8 + v, 2]));
  const sur = R => { const w = creerMemoireContact({ coeurAzur: COEUR_A }); decider(politiqueContact, w, { tic: 0, taches: odeurs, s1: VI(-1, -1), jetons: { libres: 3 } });
    return decider(politiqueContact, w, { tic: 239, taches: [], gisements: [{ numero: 4, x: 30, y: 8, reste: 200, rayon: 2 }], epingles: [{ numero: 3, x: 20, y: 30, type: 2 }], jetons: { libres: 1 }, s1: VI(-1, -1), proprio: pris(R) }).filter(c => c.type === 'appeler' && c.y < 20); };
  assert.deepEqual(sur(0), [appel(30, 7, 'gisement')], 'à côté de sa cellule'); assert.deepEqual(sur(3), [], 'elle tient tout le flocon');
  // privé de la coupe (décision 151 e) : jamais
  const sans = creerMemoireContact({ coeurAzur: COEUR_A, sansCoupe: true }); decider(politiqueContact, sans, { tic: 0, taches: odeurs, s1: VI(-1, -1) });
  assert.ok(!decider(politiqueContact, sans, d(239, 1, n)).some(c => c.type === 'couper'));
});

// Décision 158 (e) (tâche S1-2a2) : le Scripté de Premier contact sait déplacer son cœur. Affamé depuis 3 pouls (la faim où ses pas sont gratuits,
// décision 164 g), il l'envoie, le long du corps, au milieu du flocon tenu le plus proche par le corps. (Refondu, décision 191 a, lot T2b-1a ; formes
// d'avant : « d'autant de pas que son trésor en paie (2 S le pas) », `PRIX_PAS`, [7, 0, 0] → (33, 30), [1.9, 0, 0] → aucun ordre, [32, 0, 0] → (31, 14). À la
// graine 9 de J2-38, son cœur, que rien ne fait plus marcher seul, restait 72 pouls affamé en place, trésor vide, et mourait sans un ordre.)
// Mutations qui doivent faire échouer l'essai : un cœur qui n'a pas faim déplacé ; un ordre retenu faute de trésor, ou plus court que le chemin ; le flocon le plus proche à vol d'oiseau, un flocon
// vide, ou qui n'est pas tenu ; l'ordre redonné quand le cœur y est ; l'ordre donné à un cœur qui marche déjà seul, ou qui suit cet ordre ; l'ordre donné sans le
// champ 51 ; un jeton demandé pour lui.
test('décision 158 e, Scripté de Premier contact : son cœur affamé va jusqu\'au flocon tenu le plus proche par le corps, trésor vide ou plein', () => {
  const VI = { vivres: [-1, -1, 165, 1 << 3, 0, 0] };
  // le corps : le disque du cœur (30, 30), un bras à l'est jusqu'au flocon (43, 30), et un bras au nord, qui revient à l'est, jusqu'au flocon
  // (36, 24) : à vol d'oiseau le second est plus près du cœur, par le corps il est plus loin (30 pas de huit voisines, contre 13)
  const est = Array.from({ length: 13 }, (_, k) => [31 + k, 30]), nord = [...Array.from({ length: 16 }, (_, k) => [30, 29 - k]), ...Array.from({ length: 6 }, (_, k) => [31 + k, 14]), ...Array.from({ length: 10 }, (_, k) => [36, 15 + k])];
  const corps = proprio([...CORPS, ...est, ...nord]), EST = { numero: 7, x: 43, y: 30, reste: 300, rayon: 1, tenu: 1 }, NORD = { numero: 8, x: 36, y: 24, reste: 300, rayon: 1, tenu: 1 };
  const jouer = (coeur, { gisements = [NORD, EST], s1 = VI, tic = 599 } = {}) => {
    const m = creerMemoireContact({ coeurAzur: { x: 50, y: 50 } }); decider(politiqueContact, m, { tic: 0, proprio: corps, taches: [], jetons: { libres: 0 }, s1 });
    return decider(politiqueContact, m, { tic, proprio: corps, taches: [], gisements, jetons: { libres: 0 }, s1, coeurs: [{ x: 30, y: 30, plafond: [60, 0, 0], ...coeur }] }).filter(c => c.type === 'deplacerCoeur');
  };
  const vers = (x, y) => [{ type: 'deplacerCoeur', coeur: 0, x, y }];
  for (const t of [0, 1.9, 7, 60]) assert.deepEqual(jouer({ faim: 3, tresor: [t, 0, 0] }), vers(43, 30), `${t} S : le milieu du flocon, pas plus loin`);
  assert.deepEqual(jouer({ faim: 2, tresor: [60, 0, 0] }), [], 'pas encore affamé');
  assert.deepEqual(jouer({ faim: 3, tresor: [60, 0, 0], x: 43 }), [], 'il y est déjà');
  // (lot T2b-1a, décision 191 a) à LOIN_DU_FLOCON pas ou moins, il est sur le flocon ou à son bord : l'écran ne propose plus de l'en rapprocher, le Scripté ne l'y envoie plus. À la graine 2, son
  // cœur, arrivé et toujours affamé, était renvoyé d'une cellule à l'autre du même flocon à chaque pouls (14 ordres sur 16)
  assert.deepEqual([jouer({ faim: 9, x: 43 - LOIN_DU_FLOCON }), jouer({ faim: 9, x: 42 - LOIN_DU_FLOCON })], [[], vers(43, 30)]);
  // (la campagne 4 de tests/contact-campagnes-72.test.mjs perdait Premier contact : la marche de faim, gratuite, menait le cœur vers l'absorption,
  // l'ordre l'en ramenait, et chaque pas payé prenait au trésor ce qui l'aurait nourri)
  assert.deepEqual(jouer({ faim: 9, tresor: [60, 0, 0], cible: [30, 20] }), [], 'il marche déjà seul (sa cible au champ des cœurs) : la marche est gratuite, l\'ordre l\'arrêterait');
  // envoyé et parti, l'ordre n'est pas redonné ; un cœur que rien n'a fait avancer depuis le pouls d'avant le reçoit de nouveau
  const m = creerMemoireContact({ coeurAzur: { x: 50, y: 50 } }), a = (tic, x) => decider(politiqueContact, m, { tic, proprio: corps, taches: [], gisements: [EST], jetons: { libres: 0 }, s1: VI, coeurs: [{ x, y: 30, plafond: [60, 0, 0], faim: 9, tresor: [0, 0, 0] }] }).filter(c => c.type === 'deplacerCoeur');
  a(0, 30); assert.deepEqual([a(599, 30), a(659, 31), a(719, 32), a(779, 32)], [vers(43, 30), [], [], vers(43, 30)]);
  assert.deepEqual(jouer({ faim: 3, tresor: [60, 0, 0] }, { gisements: [NORD, { ...EST, reste: 0 }] }), vers(36, 24), 'le flocon de l\'est est vide : celui du nord, le long du corps');
  assert.deepEqual(jouer({ faim: 3, tresor: [32, 0, 0] }, { gisements: [NORD, { ...EST, tenu: 0 }] }), vers(36, 24), 'ou pas tenu');
  assert.deepEqual(jouer({ faim: 3, tresor: [60, 0, 0] }, { gisements: [] }), [], 'aucun flocon');
  assert.deepEqual(jouer({ faim: 3, tresor: [60, 0, 0] }, { s1: {} }), [], 'sans le champ 51 : le Scripté d\'avant');
  assert.deepEqual(jouer({ faim: 3, tresor: [60, 0, 0] }, { tic: 600 }), [], 'à la fin des pouls seulement');
});

// À la graine 5 du critère J2-38, Azur s'était posée sur un flocon qu'elle avait pris : 100 cellules contre 300, et le Scripté coupait la
// brèche par où elle n'arrivait plus, sans jamais aller à son cœur. À la graine 4, il levait l'Appel qui reprenait son propre flocon.
// Mutations qui doivent faire échouer l'essai : presser avant de prendre les flocons ; presser quand un bras la nourrit ; le bord du cœur
// de départ au lieu du dernier endroit où on l'a vu ; aucune Morsure, ou la même redonnée aussitôt ; la brèche encore coupée, l'épingle de
// F2 encore levée ; à merci, ne pas traiter.
test('décision 162, Scripté de Premier contact, étape 0 : son cœur posé sur son flocon, ou perdu de vue, il va au bord et mord ; plus rien des étapes de la brèche', () => {
  const VI = (x, y) => ({ vivres: [x, y, 165, 1 << 3, 0, 0] }), sous = { numero: 8, x: 45, y: 30, reste: 200, rayon: 2 };
  const neuve = (o = {}) => { const m = creerMemoireContact({ coeurAzur: { x: 50, y: 50 }, ...o }); decider(politiqueContact, m, { tic: 0, taches: TACHES, jetons: { libres: 0 }, s1: VI(-1, -1) }); return m; };
  const sur = (tic, libres, extra = {}) => ({ tic, taches: [], gisements: [sous], proprio: proprio(CORPS, AZUR), jetons: { libres }, s1: VI(45, 30), ...extra });
  // posé sur son flocon : aucun trait ne l'en prive ; un Appel au bord, une fois
  const m = neuve();
  assert.deepEqual(decider(politiqueContact, m, sur(59, 1)), [appel(43, 29, 'etendue')]);
  assert.deepEqual(decider(politiqueContact, m, sur(119, 1)), [], 'pas redemandé aussitôt');
  // perdu de vue : au dernier endroit où on l'a vu, pas au cœur de départ (50, 50)
  assert.deepEqual(decider(politiqueContact, m, sur(359, 1, { gisements: [], proprio: proprio(CORPS), s1: VI(-1, -1) })), [appel(44, 30, 'etendue')]);
  // un flocon à prendre passe avant ; un bras qui la nourrit aussi : l'approcher
  assert.deepEqual(decider(politiqueContact, neuve(), sur(59, 1, { taches: [TACHES[3]] })), [appel(30, 8, 'etendue')]);
  const bras = Array.from({ length: 16 }, (_, k) => [45, 31 + k, 2]), l = decider(politiqueContact, neuve(), sur(59, 1, { gisements: [{ ...sous, y: 45 }], proprio: proprio(CORPS, [[45, 30, 2], ...bras]) }));
  // (décision 171 : la forme d'avant, un Appel plus bas que 31, était tenue par l'Appel au flocon (45, 45) et non par l'approche)
  assert.deepEqual(l, [appel(43, 30, 'etendue')], 'vers le bras');
  // au contact de ses voisines : les mordre, chacune une fois par 300 tics
  const contre = { proprio: proprio([...CORPS, ...Array.from({ length: 11 }, (_, k) => [33 + k, 30])], AZUR.filter(([x, y]) => x !== 43 || y !== 30)) }, n = neuve();
  const morsures = [[44, 29], [44, 30], [44, 31]].map(([x, y]) => ({ type: 'mordre', cible: 2, x, y }));
  assert.deepEqual(decider(politiqueContact, n, sur(59, 2, contre)), morsures.slice(0, 2));
  assert.deepEqual(decider(politiqueContact, n, sur(119, 1, contre)), morsures.slice(2));
  assert.deepEqual(decider(politiqueContact, n, sur(179, 3, contre)).filter(c => c.type === 'mordre'), []);
  // la brèche où elle est encore, son flocon riche où elle est posée : ni coupe, ni épingle levée
  const p = neuve({ breche: { x0: 33, y0: 29, x1: 37, y1: 31 } }), f2 = { numero: 2, x: 30, y: 12, reste: 300, rayon: 2 };
  assert.deepEqual(decider(politiqueContact, p, sur(59, 1, { gisements: [sous, f2], epingles: [{ numero: 3, x: 30, y: 12, type: 1 }, { numero: 4, x: 43, y: 29, type: 2 }],
    proprio: proprio([...CORPS, [33, 30], [34, 30], [35, 30]], [...AZUR, [36, 30, 2], [30, 12, 2]]) })), []);
  // à merci : traiter, une fois
  const merci = { j2: { mercisCicatrices: [[2, 0, 400, 1]] } };
  assert.deepEqual(decider(politiqueContact, p, sur(119, 0, merci)), [{ type: 'traiter', cible: 2, acte: 'devorer' }]);
  assert.deepEqual(decider(politiqueContact, p, sur(179, 0, merci)), []);
});

// Décision 171 : Azur garde un jeton et se hâte ; à la graine 3 du critère J2-38, le Scripté laissait quinze pouls de suite un bras tranchable en
// vue parce que chaque jeton rendu repartait vers un flocon qu'elle tenait, puis elle s'est posée à un carrefour et il a perdu. Mutations
// qui doivent faire échouer l'essai : s'approcher du bras après les flocons ; le jeton de l'approche compté pour un flocon aussi.
test('décision 171, Scripté de Premier contact, étape 0 : son bras en vue mais hors de portée, le premier jeton rendu va vers lui, les suivants aux flocons', () => {
  const VI = (x, y) => ({ vivres: [x, y, 165, 1 << 3, 0, 0] }), bras = Array.from({ length: 16 }, (_, k) => [45, 31 + k, 2]);
  const jouer = libres => { const m = creerMemoireContact({ coeurAzur: { x: 50, y: 50 } }); decider(politiqueContact, m, { tic: 0, taches: TACHES, jetons: { libres: 0 }, s1: VI(-1, -1) });
    return decider(politiqueContact, m, { tic: 59, taches: [TACHES[3]], gisements: [{ numero: 8, x: 45, y: 45, reste: 200, rayon: 2 }], proprio: proprio(CORPS, [[45, 30, 2], ...bras]), jetons: { libres }, s1: VI(45, 30) }); };
  const [un, deux] = [jouer(1), jouer(2)];
  assert.equal(un.length, 1); assert.deepEqual(un[0], appel(43, 30, 'etendue'), 'vers le bras');
  assert.equal(deux.length, 2); assert.deepEqual(deux[0], un[0]); assert.equal(deux[1].typeAppel, 'gisement', `puis un flocon : ${JSON.stringify(deux)}`);
});

// Décision 171 : aux graines 2 et 12 de la politique d'écran, Azur se pose à un carrefour de bras qui mènent chacun à un flocon. Aucun trait seul ne
// l'affame, et le Scripté n'en jouait aucun. Il tranche un bras, puis l'autre. Mutations qui doivent faire échouer l'essai : la recherche des deux
// coupes ôtée ; le trait qui n'ôte rien gardé ; l'approche oubliée quand aucun bras n'est à portée ; l'approche d'un bras qui ne mène à rien.
test('décision 171, Scripté de Premier contact, étape 0 : Azur au carrefour de deux bras, il tranche celui qui est à portée, puis le second l\'affame ; hors de portée, il s\'approche', () => {
  const VI = (x, y) => ({ vivres: [x, y, 165, 1 << 3, 0, 0] }), sud = Array.from({ length: 16 }, (_, k) => [45, 31 + k, 2]), nord = Array.from({ length: 16 }, (_, k) => [45, 14 + k, 2]);
  const flocons = [{ numero: 8, x: 45, y: 45, reste: 200, rayon: 2 }, { numero: 9, x: 45, y: 15, reste: 200, rayon: 2 }];
  const contre = [...CORPS, ...Array.from({ length: 11 }, (_, k) => [33 + k, 30]), ...Array.from({ length: 9 }, (_, k) => [43, 31 + k])];   // le long du bras du sud
  const neuve = (o = {}) => { const m = creerMemoireContact({ coeurAzur: { x: 45, y: 30 }, ...o }); decider(politiqueContact, m, { tic: 0, taches: TACHES, jetons: { libres: 0 }, s1: VI(-1, -1) }); return m; };
  const jouer = (corps, elle, m = neuve(), tic = 59) => decider(politiqueContact, m, { tic, taches: [], gisements: flocons, proprio: proprio(corps, [[45, 30, 2], ...elle]), jetons: { libres: 1 }, s1: VI(45, 30) });
  const m = neuve(), un = jouer(contre, [...sud, ...nord], m), auNord = c => Math.max(c.y0, c.y1) < 30, auSud = c => Math.min(c.y0, c.y1) > 30;
  assert.equal(un.length, 1); assert.deepEqual([un[0].type, un[0].cible], ['couper', 2]);
  assert.ok(auNord(un[0]), `le bras du nord, un seul : ${JSON.stringify(un)}`);
  // ce bras tombé, il ne reste que l'autre : il l'affame
  const deux = jouer(contre, sud, m, 119);
  assert.equal(deux.length, 1); assert.equal(deux[0].type, 'couper'); assert.ok(auSud(deux[0]), `puis celui du sud : ${JSON.stringify(deux)}`);
  const loin = jouer(CORPS, [...sud, ...nord]);
  assert.equal(loin.length, 1); assert.deepEqual([loin[0].type, loin[0].typeAppel], ['appeler', 'etendue'], `il s'approche d'un bras : ${JSON.stringify(loin)}`);
  assert.ok(Math.abs(loin[0].x - 45) <= 2 && loin[0].y > 14 && loin[0].y < 46, `à deux cellules du bras au plus : ${JSON.stringify(loin)}`);
  // un troisième bras, plus près de lui, ne mène à rien : il ne s'approche pas de celui-là
  const vain = jouer(CORPS, [...sud, ...nord, ...Array.from({ length: 9 }, (_, k) => [36 + k, 30, 2])]);
  assert.equal(vain.length, 1); assert.ok(vain[0].x >= 43, `pas du bras vain : ${JSON.stringify(vain)}`);
  // deux bras de neuf cellules de large : aucun trait n'ôte rien, il n'a pas de bras à rejoindre et va au bord de son cœur
  const larges = jouer(CORPS, Array.from({ length: 9 * 45 }, (_, k) => [41 + k % 9, 8 + (k - k % 9) / 9, 2]).filter(([x, y]) => x !== 45 || y !== 30));
  assert.deepEqual(larges.map(c => [c.type, c.x, c.y]), [['appeler', 40, 30]], 'la cellule libre la plus proche de son cœur');
  assert.ok(!jouer(contre, [...sud, ...nord], neuve({ sansCoupe: true })).some(c => c.type === 'couper'), 'privé de la coupe : jamais');
  // (seconde relecture, R2) privé de la coupe, il ne s'approche pas d'un bras non plus ; l'approche se redemande au bout de DELAI_BRAS, pas avant,
  // et tant qu'il a un bras à rejoindre il ne va pas au bord de son cœur
  const approches = L => L.filter(c => c.type === 'appeler' && c.typeAppel === 'etendue').length, patient = neuve();
  assert.equal(approches(jouer(CORPS, [...sud, ...nord], neuve({ sansCoupe: true }))), 0, 'privé de la coupe : pas d\'approche');
  assert.deepEqual([59, 119, 239, 299].map(t => approches(jouer(CORPS, [...sud, ...nord], patient, t))), [1, 0, 0, 1], 'une approche toutes les 240 tics');
  // (troisième relecture, Y2) d'où il est ici, le bras à rejoindre est loin du bord de son cœur : l'essai d'avant ne les distinguait pas. Le jeton rendu
  // va aux deux flocons, jamais au bord de son cœur
  const enBas = disque(30, 44, 2), p = neuve(), suite = [59, 119, 179, 239].map(t => jouer(enBas, [...sud, ...nord], p, t));
  assert.deepEqual(suite.map(L => L.map(c => c.typeAppel)), [['etendue'], ['gisement'], ['gisement'], []], `ni au bord de son cœur : ${JSON.stringify(suite)}`);
});

// Décision 253 (a) : le flocon sous le cœur d'Azur porte 65 S par cellule ; coupée de tous les autres, elle y tient jusqu'à 0:00. Le Scripté prenait encore des flocons où elle ne mangeait pas, et
// perdait les graines 4 et 5 de J2-38. L'écran dit « Il ne lui reste qu'un flocon » : il va à son cœur. Et à la graine 9, sans un trait de la partie, il attendait. Mutations qui doivent faire
// échouer l'essai : le flocon du départ pris pour le dernier ; les flocons d'abord ; ni Poussée ni Morsure ; la Poussée redonnée aussitôt ; la Morsure loin de son cœur ; la Morsure à vingt cases au plus ; sans trait, attendre encore.
test('décision 253, Scripté de Premier contact, étape 0 : à son dernier flocon, ou sans un trait depuis deux minutes, la pression d\'abord : la Morsure au plus près de son cœur, une Poussée, et l\'Appel au bord', () => {
  const VI = bits => ({ vivres: [45, 30, 165, bits, 0, 0] }), sous = { numero: 8, x: 45, y: 30, reste: 200, rayon: 2 }, UN = 1 << 3, DEUX = 1 << 3 | 1 << 5;
  const neuve = () => { const m = creerMemoireContact({ coeurAzur: { x: 45, y: 30 } }); decider(politiqueContact, m, { tic: 0, taches: TACHES, jetons: { libres: 0 }, s1: VI(UN) }); return m; };
  // ses cellules barrent la route à dix cases de son cœur ; le corps les touche en (36, 30), et une autre, plus loin de son cœur, en (30, 27)
  const mur = [...AZUR, ...Array.from({ length: 7 }, (_, k) => [36 + k, 30, 2]), [30, 27, 2]], contre = proprio([...CORPS, [33, 30], [34, 30], [35, 30]], mur);
  const scene = (tic, libres, bits, extra = {}) => ({ tic, taches: [TACHES[3]], gisements: [sous], proprio: contre, jetons: { libres }, s1: VI(bits), ...extra });
  const vers = L => L.map(c => c.type === 'appeler' ? `${c.typeAppel} ${c.x},${c.y}` : c.type === 'pousser' ? `pousser ${c.epingle}` : `${c.type} ${c.x},${c.y}`);
  // au départ elle n'a qu'un flocon, le sien : rien ne change, il prend les autres
  const m = neuve(); assert.deepEqual(vers(decider(politiqueContact, m, scene(59, 1, UN))), ['etendue 30,8']);
  // elle en a eu deux, il ne lui en reste qu'un : mordre ce qui barre, puis l'Appel au bord de son cœur ; le flocon attend
  decider(politiqueContact, m, scene(119, 0, DEUX));
  assert.deepEqual(vers(decider(politiqueContact, m, scene(179, 2, UN))), ['mordre 36,30', 'etendue 43,29']);
  // celle-là mordue, l'autre ; son épingle posée au bord : une Poussée dessus, pas deux de suite ; et pas deux Morsures à la même cellule
  const posee = { epingles: [{ numero: 6, x: 43, y: 29, type: 2 }] };
  assert.deepEqual(vers(decider(politiqueContact, m, scene(239, 2, UN, posee))), ['mordre 30,27', 'pousser 6']);
  assert.deepEqual(vers(decider(politiqueContact, m, scene(299, 1, UN, posee))).filter(c => /^(pousser|mordre)/.test(c)), []);
  assert.ok(vers(decider(politiqueContact, m, scene(659, 3, UN, posee))).includes('pousser 6'), 'trente-six secondes plus tard, de nouveau');
  // deux flocons, et aucun trait depuis deux minutes : la pression aussi ; avant, les flocons
  const n = neuve(); assert.ok(!vers(decider(politiqueContact, n, scene(2339, 2, DEUX))).some(c => c.startsWith('mordre')));
  const l = neuve(); assert.deepEqual(vers(decider(politiqueContact, l, scene(2459, 1, DEUX))), ['mordre 36,30']);
  // arrêté à vingt-cinq cases de son cœur, il mord déjà ce qui le touche (à la graine 1 de l'arène à l'écran, il restait devant elle sans mordre, et perdait) ; à trente-quatre, non
  const loin = (x, y) => proprio([[x - 1, y], [x - 2, y], ...CORPS.filter(([a]) => a < 12)], [...AZUR, [x, y, 2]]);
  const k = neuve(); assert.ok(vers(decider(politiqueContact, k, scene(2459, 1, DEUX, { proprio: loin(20, 30) }))).includes('mordre 20,30'));
  const j = neuve(); assert.ok(!vers(decider(politiqueContact, j, scene(2459, 1, DEUX, { proprio: loin(11, 45) }))).some(c => c.startsWith('mordre')));
});

// Une odeur se montre à 6 cellules au plus de son flocon : à la graine 4, celle du flocon d'Azur était à 5,8 cellules de son cœur, le
// Scripté l'appelait dès le tic 0, puis toute la partie, et perdait (J2-38 : 9 sur 10).
test('décision 162, Scripté de Premier contact, étape 0 : au vrai lieu, graines 1 à 20, il n\'envoie jamais son premier Appel au flocon où Azur est posée', () => {
  for (let graine = 1; graine <= 20; graine++) {
    const { scripte } = jouerScripte('contact', { graine, duree: 1 }), l = scripte.decisions.flatMap(q => q.commandes);
    assert.equal(l.length, 3, `graine ${graine} : trois Appels au départ`);
    for (const c of l) assert.ok(Math.hypot(c.x - 92, c.y - 57) > 15, `graine ${graine} : ${c.x}, ${c.y} est chez elle`);
  }
});

test('Scripté de Premier contact, étape 4 : un Pont d\'Azur à 2 cellules du corps ou dans son territoire, coupé en travers à sa puce ; le coup suivant dès qu\'un jeton est libre, tant que le pont tient', () => {
  const m = creerMemoireContact({ coeurAzur: COEUR_A });
  decider(politiqueContact, m, { tic: 0, taches: TACHES });
  const corps = [...CORPS, [33, 30], [34, 30]];
  const pont = (x, y) => [[2, 7, 3, x, y, 2 * 6, 0, 1000, 0, 20]];   // org 2, identité 7, type pont (t 3), puce, normale (0, 1)
  const autres = [...AZUR, [36, 30, 2], [37, 30, 2], [38, 30, 2], [39, 30, 2], [40, 30, 2], [41, 30, 2], [42, 30, 2]];
  const d = (tic, x, y, libres, extra = {}) => ({ tic, proprio: proprio(corps, autres), jetons: { libres }, j2: { structuresAutres: pont(x, y), ...extra } });
  assert.deepEqual(decider(politiqueContact, m, d(59, 36, 30, 1)), [{ type: 'couper', x0: 36, y0: 28, x1: 36, y1: 32, cible: 2 }]);
  assert.deepEqual(decider(politiqueContact, m, d(119, 36, 30, 0)), [], 'sans jeton libre : rien');
  assert.deepEqual(decider(politiqueContact, m, d(179, 36, 30, 1)), [{ type: 'couper', x0: 36, y0: 28, x1: 36, y1: 32, cible: 2 }], 'le coup suivant');
  // un pont loin du corps : rien ; le même dans son territoire : coupé
  const m2 = creerMemoireContact({ coeurAzur: COEUR_A });
  decider(politiqueContact, m2, { tic: 0, taches: TACHES });
  assert.deepEqual(decider(politiqueContact, m2, d(59, 40, 30, 1)), []);
  assert.deepEqual(decider(politiqueContact, m2, d(119, 40, 30, 1, { territoire: (x, y) => (x === 40 && y === 30 ? 1 : 0) })), [{ type: 'couper', x0: 40, y0: 28, x1: 40, y1: 32, cible: 2 }]);
});

test('décision 75 (a), Scripté de Premier contact, étape 4 : une cellule d\'Azur visible dans la brèche (option breche), un bout de la coupe à 2 cellules du corps : couper en travers de la brèche (son côté court, par son centre, prolongé d\'une cellule), quelle que soit la classe du lien ; le coup suivant tant qu\'Azur y a une cellule ; le lien tombé ouvre l\'étape 5', () => {
  const breche = { x0: 33, y0: 29, x1: 37, y1: 31 };
  const m = creerMemoireContact({ coeurAzur: COEUR_A, breche });
  decider(politiqueContact, m, { tic: 0, taches: TACHES });
  const corps = [...CORPS, [33, 30], [34, 30], [35, 30]];
  const lien = [[36, 30, 2], [37, 30, 2], [38, 30, 2], [39, 30, 2], [40, 30, 2], [41, 30, 2], [42, 30, 2]];
  const coupe = { type: 'couper', x0: 35, y0: 28, x1: 35, y1: 32, cible: 2 };
  // aucune structure au champ 32 (le lien est un Tronc ou n'est pas classé) : la brèche est coupée quand même
  assert.deepEqual(decider(politiqueContact, m, { tic: 59, proprio: proprio(corps, [...AZUR, ...lien]), jetons: { libres: 1 } }), [coupe]);
  assert.deepEqual(decider(politiqueContact, m, { tic: 119, proprio: proprio(corps, [...AZUR, ...lien]), jetons: { libres: 0 } }), [], 'sans jeton libre : rien');
  assert.deepEqual(decider(politiqueContact, m, { tic: 179, proprio: proprio(corps, [...AZUR, ...lien]), jetons: { libres: 1 } }), [coupe], 'le coup suivant');
  // Azur n'a plus de cellule dans la brèche : plus de coupe, et l'étape 5 s'ouvre (Appel au bord du cœur d'Azur)
  const r = decider(politiqueContact, m, { tic: 239, proprio: proprio(corps, [...AZUR, [38, 30, 2]]), jetons: { libres: 1 } });
  assert.ok(!r.some(c => c.type === 'couper'), 'plus de coupe');
  assert.ok(r.some(c => c.type === 'appeler'), `l'étape 5 : ${JSON.stringify(r)}`);
  // aucune cellule d'Azur dans la brèche, ou les bouts loin du corps : rien
  const m2 = creerMemoireContact({ coeurAzur: COEUR_A, breche });
  decider(politiqueContact, m2, { tic: 0, taches: TACHES });
  assert.deepEqual(decider(politiqueContact, m2, { tic: 59, proprio: proprio(corps, [...AZUR, [38, 30, 2]]), jetons: { libres: 1 } }), []);
  assert.deepEqual(decider(politiqueContact, m2, { tic: 119, proprio: proprio(CORPS, [...AZUR, ...lien]), jetons: { libres: 1 } }), []);
  // la brèche par défaut est celle de contact.json
  assert.deepEqual(creerMemoireContact().breche, { x0: 78, y0: 56, x1: 82, y1: 57 }); // décision 79 (a)
});

test('décision 79 (b), Scripté de Premier contact, étape 2 bis : F2 tenu, la brèche pas coupée, un jeton libre : un Appel d\'étendue sur la bouche de la brèche (hors du rectangle, côté opposé au cœur d\'Azur, rangée du milieu), une fois', () => {
  const tenuF2 = { gisements: [{ numero: 2, x: 30, y: 53, reste: 1300, tenu: 1 }] };
  // brèche couchée (x 40 à 44), cœur d'Azur à l'est : la bouche est à l'ouest, (39, 30)
  const m = creerMemoireContact({ coeurAzur: { x: 52, y: 30 }, breche: { x0: 40, y0: 29, x1: 44, y1: 31 } });
  decider(politiqueContact, m, { tic: 0, taches: TACHES });
  assert.deepEqual(decider(politiqueContact, m, { tic: 59, ...tenuF2, jetons: { libres: 0 } }), [], 'sans jeton libre : rien');
  assert.deepEqual(decider(politiqueContact, m, { tic: 119, ...tenuF2, jetons: { libres: 1 } }), [appel(39, 30, 'etendue')]);
  assert.deepEqual(decider(politiqueContact, m, { tic: 179, ...tenuF2, jetons: { libres: 1 } }), [], 'une fois');
  // brèche debout (y 40 à 44), cœur au sud : la bouche est au nord, (30, 39)
  const m2 = creerMemoireContact({ coeurAzur: { x: 30, y: 52 }, breche: { x0: 29, y0: 40, x1: 31, y1: 44 } });
  decider(politiqueContact, m2, { tic: 0, taches: TACHES });
  assert.deepEqual(decider(politiqueContact, m2, { tic: 59, ...tenuF2, jetons: { libres: 1 } }), [appel(30, 39, 'etendue')]);
  // F2 pas tenu : pas d'approche
  const m3 = creerMemoireContact({ coeurAzur: { x: 52, y: 30 }, breche: { x0: 40, y0: 29, x1: 44, y1: 31 } });
  decider(politiqueContact, m3, { tic: 0, taches: TACHES });
  assert.ok(!decider(politiqueContact, m3, { tic: 59, gisements: [{ numero: 2, x: 30, y: 53, reste: 1300 }], jetons: { libres: 1 } }).some(c => c.type === 'appeler' && c.x === 39), 'F2 pas tenu');
  // la brèche déjà coupée : pas d'approche
  const m4 = creerMemoireContact({ coeurAzur: { x: 52, y: 30 }, breche: { x0: 40, y0: 29, x1: 44, y1: 31 } });
  decider(politiqueContact, m4, { tic: 0, taches: TACHES }); m4.coupeBreche = true;
  assert.ok(!decider(politiqueContact, m4, { tic: 59, ...tenuF2, jetons: { libres: 1 } }).some(c => c.type === 'appeler' && c.x === 39), 'coupée');
  // la bouche hors de l'écran (la brèche par défaut sur une trame de 60) : rien
  const m5 = creerMemoireContact({ coeurAzur: COEUR_A });
  decider(politiqueContact, m5, { tic: 0, taches: TACHES });
  assert.deepEqual(decider(politiqueContact, m5, { tic: 59, ...tenuF2, jetons: { libres: 1 } }), []);
});

// Décision 91 a (J2-38, Premier contact, graine 5 gagnée au tic 6 330, au-delà de 6 000 ; déjà à 472ff79, où la décision 86
// la comptait parmi ses 10 victoires) : le corps reste à la bouche de la brèche (77, 56), à 3 cellules du bout (80, 55) de
// la coupe quand la portée est de 2, le lien d'Azur bouchant l'axe du passage ; aucune étape ne l'approche plus, la coupe
// ne vient jamais et Azur ne s'éteint qu'à 6 330. Étape 4 bis : un bout de la coupe à PROCHE_BOUT (5 cellules) au plus
// sans être à portée, depuis DELAI_BOUT (600 tics), l'approche faite, un jeton libre : Appel d'étendue à la voisine libre
// de ce bout, hors du rectangle, la plus proche du corps ; une fois.
test('décision 91 a, Scripté de Premier contact, étape 4 bis : un bout de la coupe de la brèche à 5 cellules au plus sans être à portée depuis 600 tics, l\'approche faite : Appel d\'étendue à la voisine libre de ce bout, hors du rectangle ; une fois ; rien si le bout est loin ou à portée', () => {
  const breche = { x0: 33, y0: 29, x1: 37, y1: 31 }, lien = [[36, 30, 2], [37, 30, 2], [38, 30, 2], [39, 30, 2], [40, 30, 2]];
  const m = creerMemoireContact({ coeurAzur: COEUR_A, breche });
  decider(politiqueContact, m, { tic: 0, taches: TACHES });
  m.approche = true;
  const vue = tic => ({ tic, proprio: proprio(CORPS, [...AZUR, ...lien]), jetons: { libres: 1 } });
  // les bouts (35, 28) et (35, 32) à 19 (distance d'écran), au-delà de la portée (10) : pas de coupe ; avant 600 tics, rien
  assert.deepEqual(decider(politiqueContact, m, vue(59)), []);
  assert.deepEqual(decider(politiqueContact, m, vue(599)), [], 'avant 600 tics');
  const r = decider(politiqueContact, m, vue(659));
  assert.equal(r.length, 1, JSON.stringify(r));
  const [c] = r;
  assert.deepEqual({ type: c.type, typeAppel: c.typeAppel }, { type: 'appeler', typeAppel: 'etendue' });
  assert.ok(Math.max(Math.abs(c.x - 35), Math.abs(c.y - 28)) === 1, `voisine du bout (35, 28) : ${c.x}, ${c.y}`);
  assert.ok(!(c.x >= breche.x0 && c.x <= breche.x1 && c.y >= breche.y0 && c.y <= breche.y1), 'hors du rectangle');
  assert.deepEqual(decider(politiqueContact, m, vue(719)), [], 'une fois');
  // le corps à portée d'un bout : la coupe, pas l'Appel
  const m2 = creerMemoireContact({ coeurAzur: COEUR_A, breche });
  decider(politiqueContact, m2, { tic: 0, taches: TACHES }); m2.approche = true;
  const proche = { proprio: proprio([...CORPS, [33, 30], [34, 30], [35, 30]], [...AZUR, ...lien]), jetons: { libres: 1 } };
  assert.deepEqual(decider(politiqueContact, m2, { tic: 59, ...proche }).map(x => x.type), ['couper']);
  // les bouts loin (brèche à l'est, bouts à plus de 5 cellules) : rien, même après 600 tics
  const loin = { x0: 43, y0: 29, x1: 47, y1: 31 }, lienLoin = [[46, 30, 2], [47, 30, 2], [48, 30, 2]];
  const m3 = creerMemoireContact({ coeurAzur: COEUR_A, breche: loin });
  decider(politiqueContact, m3, { tic: 0, taches: TACHES }); m3.approche = true;
  for (const tic of [59, 659, 1259]) assert.deepEqual(decider(politiqueContact, m3, { tic, proprio: proprio(CORPS, [...AZUR, ...lienLoin]), jetons: { libres: 1 } }), [], `loin, tic ${tic}`);
  // l'approche pas faite : rien
  const m4 = creerMemoireContact({ coeurAzur: COEUR_A, breche });
  decider(politiqueContact, m4, { tic: 0, taches: TACHES });
  for (const tic of [59, 659]) assert.ok(!decider(politiqueContact, m4, vue(tic)).some(x => x.type === 'appeler' && Math.max(Math.abs(x.x - 35), Math.abs(x.y - 28)) <= 1), `sans approche, tic ${tic}`);
});

test('décision 91 a, J2-38 : le Scripté de Premier contact gagne la graine 5 avant 6 000 tics (6 330 avant l\'étape 4 bis)', () => {
  const r = jouerScripte('contact', { graine: 5 });
  assert.equal(r.issue.etat, 'gagne');
  assert.ok(r.ticGagne !== null && r.ticGagne < 6000, `graine 5 gagnée au tic ${r.ticGagne}`);
});

// Décision 72 du cahier du J3 (tâche T5) : la proposition P1 de lot-t4.md (§ 5) remplace la décision 67 (a) telle
// qu'écrite. (a1) l'Appel de la bouche (2 bis) part sans F2 tenu dès le tic 2 400, sans la branche « F2 pris » (a2) ;
// (b) l'étape 4 bis est répétable, la proximité d'un bout se compte en cumul ; (c) sans jeton libre, l'épingle de la
// bouche posée depuis plus de DELAI_F2 est relevée pour l'Appel du bout ; un bout est « proche » à 8 cellules (40
// cinquièmes) au lieu de 5 (PROCHE_BOUT, décision 91 a du J2). Les essais des décisions 79 (b) et 91 (a) ci-dessus restent
// tels quels : leurs assertions valent sous P1 (« une fois » de 91 a se lit à 60 tics de l'Appel, sous le cumul de 600).
test('décision 72 du J3, Scripté de Premier contact, étape 2 bis (a1) : dès le tic 2 400, l\'Appel de la bouche part sans F2 tenu, une fois ; pas avant ; pas quand F2 est seulement pris par Azur (sans a2) ; pas la brèche coupée', () => {
  const breche = { x0: 40, y0: 29, x1: 44, y1: 31 }, bouche = c => c.type === 'appeler' && c.x === 39 && c.y === 30;
  const m = creerMemoireContact({ coeurAzur: { x: 52, y: 30 }, breche });
  decider(politiqueContact, m, { tic: 0, taches: TACHES });
  assert.ok(!decider(politiqueContact, m, { tic: 2339, jetons: { libres: 1 } }).some(bouche), 'avant 2 400');
  assert.ok(!decider(politiqueContact, m, { tic: 2399, jetons: { libres: 1 } }).some(bouche), 'au tic 2 399');
  assert.ok(!decider(politiqueContact, m, { tic: 2459, jetons: { libres: 0 } }).some(bouche), 'sans jeton libre');
  assert.deepEqual(decider(politiqueContact, m, { tic: 2519, jetons: { libres: 1 } }), [appel(39, 30, 'etendue')]);
  assert.ok(!decider(politiqueContact, m, { tic: 2579, jetons: { libres: 1 } }).some(bouche), 'une fois');
  // F2 pris par Azur (une cellule d'Azur sur son centre, F2 non tenu), avant 2 400 : pas d'Appel de la bouche (a2 écarté)
  const m2 = creerMemoireContact({ coeurAzur: { x: 52, y: 30 }, breche });
  decider(politiqueContact, m2, { tic: 0, taches: TACHES });
  const pris = { proprio: proprio(CORPS, [[30, 53, 2], [31, 53, 2]]), gisements: [{ numero: 2, x: 30, y: 53, reste: 1404 }] };
  for (const tic of [59, 659, 1259, 2339]) assert.ok(!decider(politiqueContact, m2, { tic, ...pris, jetons: { libres: 2 } }).some(bouche), `F2 pris, tic ${tic}`);
  // la brèche coupée : pas d'Appel de la bouche, même après 2 400
  const m3 = creerMemoireContact({ coeurAzur: { x: 52, y: 30 }, breche });
  decider(politiqueContact, m3, { tic: 0, taches: TACHES }); m3.coupeBreche = true;
  assert.ok(!decider(politiqueContact, m3, { tic: 2459, jetons: { libres: 1 } }).some(bouche), 'coupée');
});

test('décision 72 du J3, Scripté de Premier contact, étape 4 bis (b) : répétable, la proximité d\'un bout comptée en cumul (DELAI_BOUT tics cumulés, remis à 0 à chaque Appel sur un bout), un bout proche à 8 cellules', () => {
  const breche = { x0: 33, y0: 29, x1: 37, y1: 31 }, lien = [[36, 30, 2], [37, 30, 2], [38, 30, 2], [39, 30, 2], [40, 30, 2]];
  const voisineDuBout = c => c.type === 'appeler' && c.typeAppel === 'etendue' && Math.max(Math.abs(c.x - 35), Math.abs(c.y - 28)) === 1
    && !(c.x >= breche.x0 && c.x <= breche.x1 && c.y >= breche.y0 && c.y <= breche.y1);
  // (distances d'écran des bouts (35, 28) et (35, 32) au corps : disque de centre x = 30, 19 ; 27, 34 ; 25, 44 ; 22, 59)
  const vue = (tic, cx = 30) => ({ tic, proprio: proprio(disque(cx, 30, 2), [...AZUR, ...lien]), jetons: { libres: 1 } });
  const neuve = () => { const m = creerMemoireContact({ coeurAzur: COEUR_A, breche }); decider(politiqueContact, m, { tic: 0, taches: TACHES }); m.approche = true; return m; };
  // répétable : un second Appel 600 tics après le premier
  const m = neuve();
  assert.deepEqual(decider(politiqueContact, m, vue(59)), []);
  const r1 = decider(politiqueContact, m, vue(659));
  assert.ok(r1.length === 1 && voisineDuBout(r1[0]), JSON.stringify(r1));
  assert.deepEqual(decider(politiqueContact, m, vue(719)), []);
  assert.deepEqual(decider(politiqueContact, m, vue(1199)), [], 'cumul de 540 depuis le premier Appel');
  const r2 = decider(politiqueContact, m, vue(1259));
  assert.ok(r2.length === 1 && voisineDuBout(r2[0]), `le second Appel : ${JSON.stringify(r2)}`);
  // en cumul : 300 tics proches, un pouls loin, puis 300 de plus : l'Appel au tic 779 (et non 600 tics après le retour)
  const m2 = neuve();
  decider(politiqueContact, m2, vue(59)); decider(politiqueContact, m2, vue(359));
  assert.deepEqual(decider(politiqueContact, m2, vue(419, 22)), [], 'loin (59 cinquièmes)');
  assert.deepEqual(decider(politiqueContact, m2, vue(479)), []);
  assert.deepEqual(decider(politiqueContact, m2, vue(719)), [], 'cumul de 540');
  const r3 = decider(politiqueContact, m2, vue(779));
  assert.ok(r3.length === 1 && voisineDuBout(r3[0]), `cumul de 600 : ${JSON.stringify(r3)}`);
  // un bout à 34 cinquièmes (entre 5 et 8 cellules) est proche ; à 44, non
  const m3 = neuve();
  decider(politiqueContact, m3, vue(59, 27));
  const r4 = decider(politiqueContact, m3, vue(659, 27));
  assert.equal(r4.length, 1, `à 34 cinquièmes : ${JSON.stringify(r4)}`);
  assert.deepEqual({ type: r4[0].type, typeAppel: r4[0].typeAppel }, { type: 'appeler', typeAppel: 'etendue' });
  assert.ok(Math.max(Math.abs(r4[0].x - 35), Math.abs(r4[0].y - 28)) === 1, `voisine du bout (35, 28) : ${r4[0].x}, ${r4[0].y}`);
  const m4 = neuve();
  for (const tic of [59, 659, 1259]) assert.deepEqual(decider(politiqueContact, m4, vue(tic, 25)), [], `à 44 cinquièmes, tic ${tic}`);
});

test('décision 72 du J3, Scripté de Premier contact, étape 4 bis (c) : sans jeton libre, l\'épingle de la bouche posée depuis plus de DELAI_F2 (600 tics) est relevée (remplacer) sur la cellule de l\'Appel du bout ; pas avant', () => {
  const breche = { x0: 33, y0: 29, x1: 37, y1: 31 }, lien = [[36, 30, 2], [37, 30, 2], [38, 30, 2], [39, 30, 2], [40, 30, 2]];
  const m = creerMemoireContact({ coeurAzur: COEUR_A, breche });
  decider(politiqueContact, m, { tic: 0, taches: TACHES });
  const scene = { proprio: proprio(CORPS, [...AZUR, ...lien]) };
  // l'Appel de la bouche (32, 30) au tic 2 459 (a1), le seul jeton libre
  assert.deepEqual(decider(politiqueContact, m, { tic: 2459, ...scene, jetons: { libres: 1 } }), [appel(32, 30, 'etendue')]);
  const ep = [{ numero: 7, x: 32, y: 30, type: 2 }];
  // 600 tics de proximité cumulés, aucun jeton libre, l'épingle de la bouche posée depuis 600 tics (pas plus) : rien
  assert.deepEqual(decider(politiqueContact, m, { tic: 3059, ...scene, epingles: ep, jetons: { libres: 0 } }), []);
  // posée depuis 660 tics : relevée sur la voisine du bout
  const r = decider(politiqueContact, m, { tic: 3119, ...scene, epingles: ep, jetons: { libres: 0 } });
  assert.equal(r.length, 1, JSON.stringify(r));
  assert.deepEqual({ type: r[0].type, epingle: r[0].epingle }, { type: 'remplacer', epingle: 7 });
  assert.ok(Math.max(Math.abs(r[0].x - 35), Math.abs(r[0].y - 28)) === 1 && !(r[0].x >= 33 && r[0].x <= 37 && r[0].y >= 29 && r[0].y <= 31), `voisine du bout (35, 28), hors du rectangle : ${r[0].x}, ${r[0].y}`);
  // une épingle qui n'est pas celle de la bouche n'est jamais relevée
  const m2 = creerMemoireContact({ coeurAzur: COEUR_A, breche });
  decider(politiqueContact, m2, { tic: 0, taches: TACHES });
  decider(politiqueContact, m2, { tic: 2459, ...scene, jetons: { libres: 1 } });
  for (const tic of [3119, 3719]) assert.deepEqual(decider(politiqueContact, m2, { tic, ...scene, epingles: [{ numero: 8, x: 20, y: 30, type: 2 }], jetons: { libres: 0 } }), [], `tic ${tic}`);
});

// Sprint S1, lot S1-1a (docs/v2/s1/SPEC.md § 2.4 et S1-12) : sous l'usure, une épingle peut partir sans être atteinte. Les
// Appels que le Scripté ne posait qu'une fois (2 bis, la bouche ; 5, le cœur d'Azur) se rejouent quand leur épingle, vue,
// a disparu sans que sa cellule soit au joueur. Sans cette étape, les graines 3 et 5 se perdent au temps sous les données de
// S1 (13 victoires sur 15). Mutations : le rejeu ôté ; l'épingle atteinte rejouée aussi.
test('S1-12, Scripté de Premier contact, étape 5 bis : l\'Appel de la bouche et celui du cœur d\'Azur, leur épingle vue puis usée (partie, la cellule pas au joueur), se rejouent ; pas s\'ils sont atteints, pas tant que l\'épingle est là, pas si elle n\'a jamais été vue', () => {
  const breche = { x0: 33, y0: 29, x1: 37, y1: 31 }, bouche = appel(32, 30, 'etendue'), LOIN_DU_CORPS = disque(20, 40, 2);
  const neuve = () => { const m = creerMemoireContact({ coeurAzur: COEUR_A, breche }); decider(politiqueContact, m, { tic: 0, taches: TACHES }); return m; };
  const scene = { proprio: proprio(LOIN_DU_CORPS, AZUR), jetons: { libres: 1 } }, ep = [{ numero: 7, x: 32, y: 30, type: 2 }];
  // la bouche : posée au tic 2 459, vue, puis usée : rejouée une fois
  const m = neuve();
  assert.deepEqual(decider(politiqueContact, m, { tic: 2459, ...scene }), [bouche]);
  assert.deepEqual(decider(politiqueContact, m, { tic: 2519, ...scene, epingles: ep }), [], 'l\'épingle est là : rien');
  assert.deepEqual(decider(politiqueContact, m, { tic: 2819, ...scene }), [bouche], 'usée : rejouée');
  assert.deepEqual(decider(politiqueContact, m, { tic: 2879, ...scene }), [], 'la neuve pas encore vue : rien');
  // atteinte : la cellule est au joueur, puis perdue ensuite : jamais rejouée
  const m2 = neuve();
  decider(politiqueContact, m2, { tic: 2459, ...scene });
  decider(politiqueContact, m2, { tic: 2519, ...scene, epingles: ep });
  const prise = { proprio: proprio([...LOIN_DU_CORPS, [32, 30]], AZUR), jetons: { libres: 1 } };
  assert.ok(!decider(politiqueContact, m2, { tic: 2819, ...prise }).some(c => c.x === 32 && c.y === 30), 'atteinte : pas rejouée');
  assert.ok(!decider(politiqueContact, m2, { tic: 2879, ...scene }).some(c => c.x === 32 && c.y === 30), 'jugée une fois');
  // la brèche coupée : la bouche ne se rejoue plus
  const m3 = neuve();
  decider(politiqueContact, m3, { tic: 2459, ...scene });
  decider(politiqueContact, m3, { tic: 2519, ...scene, epingles: ep });
  m3.coupeBreche = true; m3.entree = true;
  assert.deepEqual(decider(politiqueContact, m3, { tic: 2819, ...scene }), [], 'brèche coupée');
  // le cœur d'Azur : le pont tombé, l'Appel d'entrée usé se rejoue de même
  const m4 = neuve(); m4.approche = true; m4.coupeBreche = true;
  const e = decider(politiqueContact, m4, { tic: 2459, ...scene });
  assert.equal(e.length, 1); assert.equal(e[0].type, 'appeler'); assert.ok(m4.entree);
  const epE = [{ numero: 9, x: e[0].x, y: e[0].y, type: 2 }];
  assert.deepEqual(decider(politiqueContact, m4, { tic: 2519, ...scene, epingles: epE }), []);
  assert.deepEqual(decider(politiqueContact, m4, { tic: 2819, ...scene }), e, 'usée : rejouée');
});

test('S1-12, J2-38 : sous les données de S1 (usure 300), le Scripté de Premier contact gagne la graine 3 (perdue au temps sans l\'étape 5 bis)', () => {
  const r = jouerScripte('contact', { graine: 3 });
  assert.equal(r.issue.etat, 'gagne', `cause ${r.issue.cause}, tic ${r.issue.tic}`);
});

test('décision 154 (m), Scripté de Premier contact, étape 8 : quand le corps ne pousse plus seul et qu\'il attend sans Appel depuis 3 pouls, un Appel — le gisement révélé non tenu le plus riche, sinon le bord du cœur d\'Azur ; rien avant, ni sous la règle d\'avant', () => {
  const jouer = (seul, gisements) => {
    const m = creerMemoireContact({ coeurAzur: COEUR_A }); m.approche = true;   // (l'Appel de la bouche est fait)
    const s1 = { budget: [0, 0, 0, 0, 0, 0, 0, seul] };
    decider(politiqueContact, m, { tic: 0, taches: TACHES, s1 });
    const l = [];
    for (let tic = 59; tic <= 299; tic += 60) l.push([tic, decider(politiqueContact, m, { tic, gisements, jetons: { libres: 3 }, s1 })]);
    return l.filter(x => x[1].length > 0);
  };
  const F2T = { numero: 2, x: 30, y: 53, reste: 1404, tenu: 1 }, F1 = { numero: 1, x: 20, y: 31, reste: 700, resteInitial: 715 };
  assert.deepEqual(jouer(3, [F2T, F1]), [[239, [appel(20, 31, 'gisement')]]]);   // (essayé d'abord à 300 tics, 359 : campagne 4 perdue au dernier tic)
  const bord = jouer(3, [F2T]);
  assert.equal(bord[0][0], 239); assert.equal(bord[0][1][0].typeAppel, 'etendue');
  assert.equal(Math.max(Math.abs(bord[0][1][0].x - COEUR_A.x), Math.abs(bord[0][1][0].y - COEUR_A.y)), 1, 'contre le cœur d\'Azur');
  assert.deepEqual(jouer(0, [F2T, F1]), [], 'la règle d\'avant : le corps explore seul');
});

test('décision 86 (c), Scripté de Premier contact, étape 2 : un Appel de F2 n\'est pas refait moins de 600 tics après le précédent (dans ce délai, le gisement révélé le plus riche hors F2) ; un jeton libre est servi même sans atteinte', () => {
  const m = creerMemoireContact({ coeurAzur: COEUR_A });
  decider(politiqueContact, m, { tic: 0, taches: TACHES });
  const gis = [{ numero: 2, x: 30, y: 53, reste: 1404 }, { numero: 1, x: 20, y: 31, reste: 700, resteInitial: 715 }];
  // les deux épingles du tic 0 atteintes : F2
  assert.deepEqual(decider(politiqueContact, m, { tic: 59, gisements: gis, jetons: { libres: 2 } }), [appel(30, 53, 'gisement')]);
  // aucune atteinte, un jeton libre, F2 appelé il y a 60 tics : le plus riche hors F2
  const ep = [{ numero: 3, x: 30, y: 53, type: 1 }];
  assert.deepEqual(decider(politiqueContact, m, { tic: 119, gisements: gis, epingles: ep, jetons: { libres: 1 } }), [appel(20, 31, 'gisement')]);
  // 600 tics après : F2 de nouveau
  const ep2 = [...ep, { numero: 4, x: 20, y: 31, type: 1 }];
  assert.deepEqual(decider(politiqueContact, m, { tic: 659, gisements: gis, epingles: ep2, jetons: { libres: 1 } }), [appel(30, 53, 'gisement')]);
  // F2 tenu : rien
  assert.deepEqual(decider(politiqueContact, m, { tic: 719, gisements: [{ ...gis[0], tenu: 1 }, gis[1]], epingles: ep2, jetons: { libres: 1 } }), []);
});

test('décision 86 (c), Scripté de Premier contact, étape 2 ter : F2 pris par Azur — rappeler les épingles à 2 cellules au plus de son centre (au plus une fois par 600 tics) ; mordre les cellules d\'Azur de la zone au contact du corps (une même cellule au plus une fois par 300 tics)', () => {
  const m = creerMemoireContact({ coeurAzur: COEUR_A });
  decider(politiqueContact, m, { tic: 0, taches: TACHES });
  const gis = [{ numero: 2, x: 30, y: 53, reste: 1404 }];
  const corps = [...CORPS, [28, 53], [29, 53]], azurF2 = [[30, 53, 2], [31, 53, 2], [32, 55, 2]];
  const ep = [{ numero: 3, x: 30, y: 53, type: 1 }, { numero: 4, x: 31, y: 54, type: 1 }, { numero: 5, x: 20, y: 31, type: 1 }];
  const d = (tic, libres, e = ep) => decider(politiqueContact, m, { tic, proprio: proprio(corps, azurF2), gisements: gis, epingles: e, jetons: { libres } });
  // sans jeton libre : les rappels seuls (pas l'épingle 5, loin de F2)
  assert.deepEqual(d(59, 0), [{ type: 'rappeler', epingle: 3 }, { type: 'rappeler', epingle: 4 }]);
  // les épingles levées ne comptent pas comme atteintes ; au pouls suivant, deux jetons libres : l'Appel de F2 (étape 2),
  // puis la Morsure de la cellule au contact ((30, 53) touche (29, 53) ; (31, 53) et (32, 55) ne touchent pas le corps) ;
  // pas de nouveau rappel
  const ep5 = [ep[2]];
  assert.deepEqual(d(119, 2, ep5), [appel(30, 53, 'gisement'), { type: 'mordre', cible: 2, x: 30, y: 53 }]);
  // la même cellule pas avant 300 tics
  assert.ok(!d(179, 1, ep5).some(c => c.type === 'mordre'), 'pas deux fois en 300 tics');
  assert.ok(d(419, 1, ep5).some(c => c.type === 'mordre' && c.x === 30 && c.y === 53), 'de nouveau après 300 tics');
  // F2 libre d'Azur : rien de l'étape 2 ter
  const m2 = creerMemoireContact({ coeurAzur: COEUR_A });
  decider(politiqueContact, m2, { tic: 0, taches: TACHES });
  assert.ok(!decider(politiqueContact, m2, { tic: 59, proprio: proprio(corps, []), gisements: gis, epingles: ep, jetons: { libres: 0 } }).some(c => c.type === 'rappeler' || c.type === 'mordre'));
});

test('Scripté de Premier contact, étapes 5 à 7 : pont tombé et cicatrice finie, Appel à la cellule libre voisine du cœur d\'Azur ; Morsure d\'une voisine du cœur au contact ; traiter à la merci, avec l\'acte de l\'option', () => {
  for (const sort of ['devorer', 'epargner']) {
    const m = creerMemoireContact({ sort, coeurAzur: COEUR_A });
    decider(politiqueContact, m, { tic: 0, taches: TACHES });
    const autres = [...AZUR, [40, 30, 2]];
    decider(politiqueContact, m, { tic: 59, proprio: proprio([...CORPS, [33, 30], [34, 30], [35, 30], [36, 30], [37, 30], [38, 30], [39, 30]], autres), jetons: { libres: 1 }, j2: { structuresAutres: [[2, 7, 3, 40, 30, 12, 0, 1000]] } });
    // le pont n'est plus là, mais une cicatrice dure encore : rien ; finie : l'Appel
    const corps = [...CORPS, [33, 30], [34, 30], [35, 30], [36, 30], [37, 30], [38, 30], [39, 30], [40, 30], [41, 30]];
    // les 4 lignes de merci vides, puis la cicatrice (x, y, rayon, fin)
    const cic = fin => [[VIDE], [VIDE], [VIDE], [VIDE], [40, 30, 3, fin]];
    // Azur tient ici le carré 5 × 5 autour de son cœur : les anneaux r = 1 et r = 2 sont à lui ; sur r = 3, la cellule
    // libre la plus proche du corps est (42, 30)
    const carre = []; for (let y = 28; y <= 32; y++) for (let x = 43; x <= 47; x++) carre.push([x, y, 2]);
    assert.deepEqual(decider(politiqueContact, m, { tic: 119, proprio: proprio(corps, carre), jetons: { libres: 1 }, j2: { mercisCicatrices: cic(300) } }), []);
    assert.deepEqual(decider(politiqueContact, m, { tic: 179, proprio: proprio(corps, carre), jetons: { libres: 1 }, j2: { mercisCicatrices: cic(150) } }), [appel(42, 30, 'etendue')]);
    // une cellule d'Azur voisine du cœur, au contact du corps : mordre (une fois)
    const corps2 = [...corps, [42, 30], [43, 31]];
    assert.deepEqual(decider(politiqueContact, m, { tic: 239, proprio: proprio(corps2, AZUR), jetons: { libres: 1 } }), [{ type: 'mordre', cible: 2, x: 44, y: 30 }]);
    // la merci : traiter, une fois
    const merci = [[2, 0, 400, 1]];
    assert.deepEqual(decider(politiqueContact, m, { tic: 299, proprio: proprio(corps2, AZUR), jetons: { libres: 0 }, j2: { mercisCicatrices: merci } }), [{ type: 'traiter', cible: 2, acte: sort }]);
    assert.deepEqual(decider(politiqueContact, m, { tic: 359, proprio: proprio(corps2, AZUR), jetons: { libres: 0 }, j2: { mercisCicatrices: merci } }), []);
  }
  assert.throws(() => creerMemoireContact({ sort: 'garder' }), RangeError);
});

// ---------------------------------------------------------------- La lampe (§ 4.5)

const TACHES_L = [{ numero: 1, cx: 20, cy: 30, classe: 'moyenne' }, { numero: 3, cx: 30, cy: 52, classe: 'riche' }, { numero: 4, cx: 8, cy: 50, classe: 'petite' }, { numero: 5, cx: 44, cy: 18, classe: 'petite' }];
test('Scripté de La lampe, étape 1 : au tic 0, F1 puis F5 ; Curiosité réglée à son option ; option avance à 0 : F1, garde 0,8 et la tache riche, sans F5, Curiosité laissée à 1', () => {
  assert.deepEqual(decider(politiqueLampe, creerMemoireLampe(), { tic: 0, taches: TACHES_L }), [appel(20, 30, 'etendue'), appel(44, 18, 'etendue')]);
  assert.deepEqual(decider(politiqueLampe, creerMemoireLampe({ curiosite: 0 }), { tic: 0, taches: TACHES_L }),
    [{ type: 'regler', parametre: 'curiosite', valeur: 0 }, appel(20, 30, 'etendue'), appel(44, 18, 'etendue')]);
  const m = creerMemoireLampe({ avance: 0 });
  assert.deepEqual(decider(politiqueLampe, m, { tic: 0, taches: TACHES_L }), [appel(20, 30, 'etendue'), { type: 'regler', parametre: 'garde', valeur: 0.8 }, appel(30, 52, 'etendue')]);
  // l'étape 4, jouée au tic 0, ne se rejoue pas (ni à la fin de la lampe, ni au tic 4 200) ; décision 88 (b) : le corps
  // loin de la tache riche sans épingle qui la vise, la tenue la rappelle (avant : [] ; la garde n'est jamais réglée deux
  // fois)
  assert.deepEqual(decider(politiqueLampe, m, { tic: 4199, taches: TACHES_L, jetons: { libres: 1 } }), [appel(30, 52, 'etendue')]);
  assert.throws(() => creerMemoireLampe({ avance: 3000 }), RangeError);
  assert.throws(() => creerMemoireLampe({ curiosite: 3 }), RangeError);
});

test('Scripté de La lampe, étape 4 : à la fin de la lampe (ou au tic 4 200 sans lampe), garde 0,8 puis la tache riche ; avance à 5 400 : sur la trame du tic 5 399, et sans jeton libre l\'Appel remplace l\'épingle la plus ancienne', () => {
  const ep = [{ numero: 3, x: 20, y: 31, type: 1, t0: 600 }, { numero: 2, x: 44, y: 18, type: 2, t0: 0 }];
  const m = creerMemoireLampe({ avance: 5400 });
  decider(politiqueLampe, m, { tic: 0, taches: TACHES_L });
  assert.deepEqual(decider(politiqueLampe, m, { tic: 4199, epingles: ep, jetons: { libres: 0 } }), [], 'pas au tic 4 200');
  assert.deepEqual(decider(politiqueLampe, m, { tic: 5339, epingles: ep, jetons: { libres: 0 } }), []);
  assert.deepEqual(decider(politiqueLampe, m, { tic: 5399, epingles: ep, jetons: { libres: 0 } }),
    [{ type: 'regler', parametre: 'garde', valeur: 0.8 }, { type: 'remplacer', epingle: 2, x: 30, y: 52 }]);
  // par défaut : au tic 4 200 sans lampe, avec un jeton libre
  const d = creerMemoireLampe();
  decider(politiqueLampe, d, { tic: 0, taches: TACHES_L });
  assert.deepEqual(decider(politiqueLampe, d, { tic: 4139, epingles: [ep[0]], jetons: { libres: 1 } }), []);
  assert.deepEqual(decider(politiqueLampe, d, { tic: 4199, epingles: [ep[0]], jetons: { libres: 1 } }), [{ type: 'regler', parametre: 'garde', valeur: 0.8 }, appel(30, 52, 'etendue')]);
  // avec une lampe, l'option avance à 'lampe' (le défaut d'avant la décision 88) : à la fin de la lampe, pas au tic 4 200
  const l = creerMemoireLampe({ avance: 'lampe' });
  decider(politiqueLampe, l, { tic: 0, taches: TACHES_L });
  const lampe = [[2, 1799, 3599, 4199 + 600, 0b11, 30, 30, 0, -1, -1, -1, 0]];
  assert.deepEqual(decider(politiqueLampe, l, { tic: 4199, epingles: [ep[0]], jetons: { libres: 1 }, j2: { annonces: lampe } }), []);
  assert.deepEqual(decider(politiqueLampe, l, { tic: 4739, epingles: [ep[0]], jetons: { libres: 1 }, j2: { annonces: lampe } }), []);
  assert.deepEqual(decider(politiqueLampe, l, { tic: 4799, epingles: [ep[0]], jetons: { libres: 1 }, j2: { annonces: lampe } }), [{ type: 'regler', parametre: 'garde', valeur: 0.8 }, appel(30, 52, 'etendue')]);
});

test('Scripté de La lampe, étapes 2, 3, 5 et 6 : le gisement le plus riche hors des secteurs annoncés, F6 compris (départage : quantité, puis numéro) ; rappel des épingles des secteurs ; Poussée après l\'étape 4 ; la pioche', () => {
  const m = creerMemoireLampe();
  decider(politiqueLampe, m, { tic: 0, taches: TACHES_L });
  const ep = [{ numero: 1, x: 20, y: 30, type: 2 }, { numero: 2, x: 44, y: 18, type: 2 }];
  decider(politiqueLampe, m, { tic: 59, epingles: ep, jetons: { libres: 0 } });
  const f1 = { numero: 1, x: 20, y: 31, reste: 700, resteInitial: 715 }, f6 = { numero: 6, x: 8, y: 34, reste: 1404 }, f7 = { numero: 7, x: 52, y: 40, reste: 1404 };
  // F6 (riche) avant F1 (moyen)
  assert.deepEqual(decider(politiqueLampe, m, { tic: 119, epingles: [ep[1]], gisements: [f1, f6], jetons: { libres: 1 } }), [appel(8, 34, 'gisement')]);
  // deux riches de même quantité : le plus petit numéro ; de quantités différentes : la plus grande
  const m2 = creerMemoireLampe();
  decider(politiqueLampe, m2, { tic: 0, taches: TACHES_L });
  decider(politiqueLampe, m2, { tic: 59, epingles: ep, jetons: { libres: 0 } });
  assert.deepEqual(decider(politiqueLampe, m2, { tic: 119, epingles: [], gisements: [f1, f7, f6], jetons: { libres: 2 } }), [appel(8, 34, 'gisement'), appel(52, 40, 'gisement')]);
  const m3 = creerMemoireLampe();
  decider(politiqueLampe, m3, { tic: 0, taches: TACHES_L });
  decider(politiqueLampe, m3, { tic: 59, epingles: ep, jetons: { libres: 0 } });
  assert.deepEqual(decider(politiqueLampe, m3, { tic: 119, epingles: [ep[1]], gisements: [f1, { ...f6, reste: 1200, resteInitial: 1404 }, f7], jetons: { libres: 1 } }), [appel(52, 40, 'gisement')]);
  // une lampe annoncée sur les octants 3 et 4 autour de (30, 30) (l'ouest) : F6 et l'épingle 1 y sont ; F6 écarté, F7
  // choisi ; l'épingle 1 rappelée (option avance à 'lampe', le défaut d'avant la décision 88 : l'étape 4 n'est pas jouée
  // à l'annonce)
  const m4 = creerMemoireLampe({ avance: 'lampe' });
  decider(politiqueLampe, m4, { tic: 0, taches: TACHES_L });
  decider(politiqueLampe, m4, { tic: 59, epingles: ep, jetons: { libres: 0 } });
  const lampe = [[2, 1799, 3599, 4199, (1 << 3) | (1 << 4), 30, 30, 0, -1, -1, -1, 0]];
  assert.deepEqual(decider(politiqueLampe, m4, { tic: 1799, epingles: [ep[0]], gisements: [f6, f7], jetons: { libres: 1 }, j2: { annonces: lampe } }),
    [appel(52, 40, 'gisement'), { type: 'rappeler', epingle: 1 }]);
  assert.deepEqual(decider(politiqueLampe, m4, { tic: 1859, epingles: [{ numero: 3, x: 52, y: 40, type: 1 }], gisements: [f6, f7], jetons: { libres: 1 }, j2: { annonces: lampe } }), [], 'une annonce n\'est traitée qu\'une fois ; l\'épingle rappelée n\'est pas une atteinte');
  // étape 5 : repu avant l'étape 4 : rien ; après : pousser vers la tache riche
  const m5 = creerMemoireLampe();
  decider(politiqueLampe, m5, { tic: 0, taches: TACHES_L });
  const ep5 = [{ numero: 4, x: 31, y: 50, type: 2 }];
  assert.deepEqual(decider(politiqueLampe, m5, { tic: 59, epingles: ep5, jetons: { libres: 1 }, coeurs: [{ x: 30, y: 30, repu: 1 }] }), []);
  assert.deepEqual(decider(politiqueLampe, m5, { tic: 4199, epingles: ep5, jetons: { libres: 0 }, coeurs: [{ x: 30, y: 30, repu: 0 }] }), [{ type: 'regler', parametre: 'garde', valeur: 0.8 }, { type: 'remplacer', epingle: 4, x: 30, y: 52 }]);
  assert.deepEqual(decider(politiqueLampe, m5, { tic: 4259, epingles: [{ numero: 5, x: 30, y: 52, type: 2 }], jetons: { libres: 1 }, coeurs: [{ x: 30, y: 30, repu: 1 }] }), [{ type: 'pousser', epingle: 5 }]);
  // étape 6 : la pioche ouverte, à n'importe quel tic, une fois
  assert.deepEqual(decider(politiqueLampe, m5, { tic: 4321, j2: { pioche: [1, 4] } }), [{ type: 'pioche', carte: 0 }]);
  assert.deepEqual(decider(politiqueLampe, m5, { tic: 4321, j2: { pioche: [1, 4] } }), []);
});

test('décision 89 (b), Scripté de La lampe : la lampe qui brûle (annonce à cellule visée) — l\'étape 4 vise le point d\'attente (rayon + 2 avant le centre, sur l\'axe du départ) ; à l\'extinction, l\'épingle d\'attente rappelée et le point rayon + 2 au-delà appelé tant que le gisement n\'est pas tenu ; sans parade, la tache riche', () => {
  // la lampe : centre (30, 52), rayon 4 (cible), cellule visée 52·W + 30 ; le départ du corps : (30, 30) ; l'axe : (0, 1)
  const disque = [[2, 1799, 3599, 4319, 4, 30, 52, 0, 52 * W + 30, -1, -1, 0]];
  const f3 = { numero: 3, x: 30, y: 52, reste: 1404 }, f3tenu = { ...f3, tenu: 1 };
  const m = creerMemoireLampe();
  decider(politiqueLampe, m, { tic: 0, taches: TACHES_L });
  assert.deepEqual(decider(politiqueLampe, m, { tic: 1799, epingles: [], jetons: { libres: 1 }, j2: { annonces: disque } }),
    [{ type: 'regler', parametre: 'garde', valeur: 0.8 }, appel(30, 46, 'etendue')], 'étape 4 à l\'annonce : le point d\'attente');
  // avant l'extinction, l'étape 2 n'appelle pas un gisement du disque (F3), mais un autre (F5)
  const f5 = { numero: 5, x: 44, y: 18, reste: 300 };
  decider(politiqueLampe, m, { tic: 2399, epingles: [{ numero: 7, x: 30, y: 46, type: 1 }, { numero: 9, x: 44, y: 30, type: 1 }], jetons: { libres: 0 }, j2: { annonces: disque } });
  assert.deepEqual(decider(politiqueLampe, m, { tic: 2459, epingles: [{ numero: 7, x: 30, y: 46, type: 1 }], gisements: [f3, f5], jetons: { libres: 1 }, j2: { annonces: disque } }),
    [appel(44, 18, 'gisement')], 'l\'épingle 9 atteinte : le jeton va à F5, pas à F3 (dans le disque)');
  // à l'extinction (trame du tic 4 319) : l'épingle d'attente rappelée, le point au-delà (30, 58) appelé
  assert.deepEqual(decider(politiqueLampe, m, { tic: 4319, epingles: [{ numero: 7, x: 30, y: 46, type: 1 }], gisements: [f3], jetons: { libres: 0 }, j2: { annonces: disque } }),
    [{ type: 'rappeler', epingle: 7 }, appel(30, 58, 'etendue')]);
  // ensuite : rappelé tant que F3 n'est pas tenu et qu'aucune épingle n'est au point au-delà ; plus rien une fois tenu
  assert.deepEqual(decider(politiqueLampe, m, { tic: 4499, epingles: [], gisements: [f3], jetons: { libres: 1 }, j2: { annonces: disque } }), [appel(30, 58, 'etendue')]);
  assert.deepEqual(decider(politiqueLampe, m, { tic: 4559, epingles: [{ numero: 8, x: 30, y: 58, type: 1 }], gisements: [f3], jetons: { libres: 1 }, j2: { annonces: disque } }), []);
  assert.deepEqual(decider(politiqueLampe, m, { tic: 4619, epingles: [], gisements: [f3tenu], jetons: { libres: 1 }, j2: { annonces: disque } }), []);
  // sans parade : la tache riche, comme avant la décision 89
  const s = creerMemoireLampe({ parade: false });
  decider(politiqueLampe, s, { tic: 0, taches: TACHES_L });
  assert.deepEqual(decider(politiqueLampe, s, { tic: 1799, epingles: [], jetons: { libres: 1 }, j2: { annonces: disque } }),
    [{ type: 'regler', parametre: 'garde', valeur: 0.8 }, appel(30, 52, 'etendue')]);
  // la ruée (avance 0, sans parade) : la tache riche au tic 0
  const r = creerMemoireLampe({ avance: 0, parade: false });
  assert.deepEqual(decider(politiqueLampe, r, { tic: 0, taches: TACHES_L }), [appel(20, 30, 'etendue'), { type: 'regler', parametre: 'garde', valeur: 0.8 }, appel(30, 52, 'etendue')]);
});

test('décision 83 (a), Scripté de La lampe, étape 4 : à la fin de la première lampe vue, même quand une annonce plus récente porte une fin plus lointaine (une lampe par ronde : la fin la plus lointaine recule à chaque annonce et l\'étape 4 ne venait jamais)', () => {
  // (décision 88 b : c'est l'option avance à 'lampe', le défaut d'avant)
  const m = creerMemoireLampe({ avance: 'lampe' });
  decider(politiqueLampe, m, { tic: 0, taches: TACHES_L });
  const ep = [{ numero: 3, x: 20, y: 31, type: 1 }];
  const une = [[2, 1799, 3599, 4199, 0b11, 30, 30, 0, -1, -1, -1, 0]];
  const deux = [une[0], [2, 3599, 5399, 5999, 0b11000000, 30, 30, 0, -1, -1, -1, 0]];
  assert.deepEqual(decider(politiqueLampe, m, { tic: 1799, epingles: ep, jetons: { libres: 1 }, j2: { annonces: une } }), []);
  assert.deepEqual(decider(politiqueLampe, m, { tic: 3599, epingles: ep, jetons: { libres: 1 }, j2: { annonces: deux } }), []);
  assert.deepEqual(decider(politiqueLampe, m, { tic: 4199, epingles: ep, jetons: { libres: 1 }, j2: { annonces: deux } }),
    [{ type: 'regler', parametre: 'garde', valeur: 0.8 }, appel(30, 52, 'etendue')]);
  // une seule fois (décision 88 b : la tenue rappelle la tache riche, loin du corps et sans épingle ; avant : [])
  assert.deepEqual(decider(politiqueLampe, m, { tic: 5999, epingles: ep, jetons: { libres: 1 }, j2: { annonces: deux } }), [appel(30, 52, 'etendue')], 'une seule fois');
});

// Décision 88 (b) : par défaut (avance 'annonce'), l'étape 4 se joue à la première annonce de lampe vue (s'abriter sous la
// paillasse, au centre de la tache riche) ; sans lampe, au tic 4 200. Tenue : après l'étape 4, le corps à plus de 4 cellules
// du centre de la tache riche et aucune épingle qui le vise, un jeton libre la rappelle (Appel d'étendue). Option parade à
// false (le joueur sans parade de J2-15) : ni rappel des épingles des secteurs annoncés, ni secteurs écartés à l'étape 2.
test('décision 88 (b), Scripté de La lampe : l\'étape 4 à la première annonce de lampe ; la tenue de la tache riche ; l\'option parade', () => {
  const une = [[2, 1799, 3599, 4199, 0b11, 30, 30, 0, -1, -1, -1, 0]];
  const m = creerMemoireLampe();
  decider(politiqueLampe, m, { tic: 0, taches: TACHES_L });
  const ep = [{ numero: 3, x: 20, y: 31, type: 1 }];
  assert.deepEqual(decider(politiqueLampe, m, { tic: 1739, epingles: ep, jetons: { libres: 1 } }), [], 'rien avant l\'annonce');
  assert.deepEqual(decider(politiqueLampe, m, { tic: 1799, epingles: ep, jetons: { libres: 1 }, j2: { annonces: une } }),
    [{ type: 'regler', parametre: 'garde', valeur: 0.8 }, appel(30, 52, 'etendue')], 'l\'étape 4 à l\'annonce');
  // l'épingle de la tache riche posée : rien ; elle a disparu (atteinte ou rappelée), le corps toujours loin : rappelée
  assert.deepEqual(decider(politiqueLampe, m, { tic: 1859, epingles: [...ep, { numero: 4, x: 30, y: 52, type: 2 }], jetons: { libres: 1 }, j2: { annonces: une } }), []);
  assert.deepEqual(decider(politiqueLampe, m, { tic: 1919, epingles: ep, jetons: { libres: 1 }, j2: { annonces: une } }), [appel(30, 52, 'etendue')]);
  // le corps à moins de 4 cellules du centre : pas de rappel
  assert.deepEqual(decider(politiqueLampe, m, { tic: 1979, proprio: proprio(disque(30, 49, 2)), epingles: ep, jetons: { libres: 1 }, j2: { annonces: une } }), []);
  // sans jeton libre : rien
  assert.deepEqual(decider(politiqueLampe, m, { tic: 2039, epingles: ep, jetons: { libres: 0 }, j2: { annonces: une } }), []);
  // sans lampe : l'étape 4 au tic 4 200 (inchangé)
  const s = creerMemoireLampe();
  decider(politiqueLampe, s, { tic: 0, taches: TACHES_L });
  assert.deepEqual(decider(politiqueLampe, s, { tic: 4199, epingles: ep, jetons: { libres: 1 } }), [{ type: 'regler', parametre: 'garde', valeur: 0.8 }, appel(30, 52, 'etendue')]);
  // l'option parade à false : F6 dans un secteur annoncé n'est pas écarté, l'épingle du secteur n'est pas rappelée
  const ep0 = [{ numero: 1, x: 20, y: 30, type: 2 }, { numero: 2, x: 44, y: 18, type: 2 }];
  const f6 = { numero: 6, x: 8, y: 34, reste: 1404 }, f7 = { numero: 7, x: 52, y: 40, reste: 1404 };
  const ouest = [[2, 1799, 3599, 4199, (1 << 3) | (1 << 4), 30, 30, 0, -1, -1, -1, 0]];
  const sp = creerMemoireLampe({ parade: false, avance: 'lampe' });
  decider(politiqueLampe, sp, { tic: 0, taches: TACHES_L });
  decider(politiqueLampe, sp, { tic: 59, epingles: ep0, jetons: { libres: 0 } });
  assert.deepEqual(decider(politiqueLampe, sp, { tic: 1799, epingles: [ep0[0]], gisements: [f6, f7], jetons: { libres: 1 }, j2: { annonces: ouest } }), [appel(8, 34, 'gisement')]);
  assert.throws(() => creerMemoireLampe({ parade: 1 }), RangeError);
  assert.throws(() => creerMemoireLampe({ avance: 'fin' }), RangeError);
});

test('décision 83 (b), Scripté de La lampe, étape 2 : un gisement appelé, atteint mais toujours pas tenu n\'est pas rappelé avant 600 tics (le jeton revenait à chaque pouls sur le même gisement, sans rien gagner)', () => {
  const m = creerMemoireLampe();
  decider(politiqueLampe, m, { tic: 0, taches: TACHES_L });
  const ep = [{ numero: 1, x: 20, y: 30, type: 2 }, { numero: 2, x: 44, y: 18, type: 2 }];
  decider(politiqueLampe, m, { tic: 59, epingles: ep, jetons: { libres: 0 } });
  const f1 = { numero: 1, x: 20, y: 31, reste: 700, resteInitial: 715 };
  assert.deepEqual(decider(politiqueLampe, m, { tic: 119, epingles: [ep[1]], gisements: [f1], jetons: { libres: 1 } }), [appel(20, 31, 'gisement')]);
  // l'Appel atteint au pouls suivant (son épingle a disparu), F1 toujours pas tenu : pas de nouvel Appel
  decider(politiqueLampe, m, { tic: 179, epingles: [ep[1], { numero: 3, x: 20, y: 31, type: 1 }], gisements: [f1], jetons: { libres: 0 } });
  assert.deepEqual(decider(politiqueLampe, m, { tic: 239, epingles: [ep[1]], gisements: [f1], jetons: { libres: 1 } }), []);
  // 600 tics après l'Appel : de nouveau permis
  decider(politiqueLampe, m, { tic: 719, epingles: [ep[1], { numero: 4, x: 50, y: 50, type: 1 }], gisements: [f1], jetons: { libres: 0 } });
  assert.deepEqual(decider(politiqueLampe, m, { tic: 779, epingles: [ep[1]], gisements: [f1], jetons: { libres: 1 } }), [appel(20, 31, 'gisement')]);
});

test('aucun état neuf : la mémoire d\'un Scripté est un objet hors du monde, neuf à chaque création', () => {
  for (const creer of [creerMemoireDetour, creerMemoireContact, creerMemoireLampe]) {
    const a = creer(), b = creer();
    assert.notEqual(a, b); assert.notEqual(a.suivi, b.suivi);
    assert.equal(a.debut, false);
  }
});

// ---------------------------------------------------------------- graine 1 de chaque lieu : J2-52

// Les champs de la vue qu'un Scripté peut lire, et le champ d'observer() qui les montre (§ 5.8). Les dimensions (W, H,
// N) et le tic sont l'écran lui-même. Le propriétaire (champ 3) est la carte que l'écran dessine : observer() le lit pour
// les distances de ses flocons, taches et rivales.
const MONTRE = Object.freeze({
  tic: 'tic', W: 'tic', H: 'tic', N: 'tic', proprio: 'flocons', gisements: 'flocons', taches: 'taches', epingles: 'epingles', jetons: 'jetons',
  coeurs: 'coeur', delieN: 'delie', structures: 'structures', territoire: 'territoires', structuresAutres: 'rivales', intentionsAutres: 'rivales',
  mercisCicatrices: 'contact', annonces: 'observateur', pioche: 'pioche', budget: 'pousse',   // budget : S1-1f, décision 154 (a, c)
  ordres: 'epingles',   // S1-1e (table d'avant : sans `ordres`, qu'aucun Scripté ne lisait) : le trait de service d'une épingle, epingles[].service
  repasFlocons: 'coeurAzur', repas: 'coeurAzur',   // décision 218 (table d'avant : sans eux ; aucun Scripté n'y venait avant le tic 2 400 à la graine 1) : le filet, de ses flocons à son cœur
  vivres: 'coeurAzur', revele: 'carte',   // décision 162 (table d'avant : sans eux, qu'aucun Scripté ne lisait) : ce que mange le cœur d'Azur, et la pénombre, carte.revele
  objectif: 'objectif', voies: 'objectif',   // décision 258 (a) (table d'avant : sans eux) : la trame dit le cœur de toute rivale ; coeurPourAutomate lit au panneau Objectif, et à ses voies, si le lieu compte la faim de ce cœur
  seconds: 'coeursSeconds',   // T2b-10, I7 (table d'avant : sans lui) : les seconds cœurs des rivales, que la carte dessine et qui arrêtent la Lame
  porteeLame: 'carte',   // décision 172 (c) (table d'avant : sans lui, l'écran jugeait la coupe sur les cellules) : où la Lame porte, carte.porteeLame, la zone que l'écran éclaire
});
function releve(lus) {
  return (vue, tic) => new Proxy(vue, { get(c, k) { if (typeof k === 'string') { const s = lus.get(tic) ?? new Set(); s.add(k); lus.set(tic, s); } return c[k]; } });
}

for (const [lieu, options] of [['detour', {}], ['contact', {}], ['lampe', {}]]) {
  test(`J2-52, ${lieu}, graine 1 : chaque champ lu par le Scripté figure dans observer() du même tic ; décisions au tic 0 et aux fins de pouls ; au tic 0, les Appels aux centres des taches montrées`, () => {
    const lus = new Map(), vus = new Map(), env = releve(lus);
    const r = jouerScripte(lieu, { graine: 1, duree: 2400, options: { ...options, envelopper: (vue, tic) => { vus.set(tic, observer(vue, { j2: true })); return env(vue, tic); } } });
    assert.ok(lus.size >= 40, `${lus.size} décisions lues`);
    for (const [tic, champs] of lus) {
      assert.ok(tic === 0 || tic % 60 === 59, `tic ${tic}`);
      const o = vus.get(tic);
      for (const k of champs) {
        assert.ok(Object.hasOwn(MONTRE, k), `tic ${tic} : le champ « ${k} » n'est pas à l'écran`);
        assert.ok(o[MONTRE[k]] !== undefined, `tic ${tic} : observer() n'a pas « ${MONTRE[k]} » (champ ${k})`);
      }
    }
    for (const d of r.scripte.decisions) assert.ok(d.tic === 0 || d.tic % 60 === 59, `décision au tic ${d.tic}`);
    const zero = r.scripte.decisions[0], o = vus.get(0);
    assert.equal(zero.tic, 0);
    const appels = zero.commandes.filter(c => c.type === 'appeler');
    // (refondu à la décision 162 : à Premier contact, trois Appels, la riche puis les deux qu'Azur visera ; forme d'avant : deux partout,
    // « lieu === 'lampe' ? ['moyenne', 'petite'] : ['moyenne', 'riche'] » ; décision 253 a : le centre, 312 S, est une odeur moyenne, comme les autres ; avant, la riche d'abord)
    const attendues = { detour: ['moyenne', 'riche'], contact: ['moyenne', 'moyenne', 'moyenne'], lampe: ['moyenne', 'petite'] }[lieu];
    assert.ok(appels.length === attendues.length && appels.every(a => a.typeAppel === 'etendue' && o.taches.some(t => t.cx === a.x && t.cy === a.y)), JSON.stringify(zero));
    const classes = appels.map(a => o.taches.find(t => t.cx === a.x && t.cy === a.y).classe);
    assert.deepEqual(classes, attendues);
  });
}
