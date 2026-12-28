// Tâche T2 du J3 (cahier du J3, § 0.9 : décision 63, La lampe, variante S8S ; décision 64 c, R1). Chaque essai cite la
// mesure qui le justifie (docs/v2/j3/conception-acte1-lampe.md, branche essais/lampe-3 ; conception-acte1-criteres.md,
// branche essais/acte1-b) :
// - (b) la révélation d'un gisement sansTache par une exploratrice élue à 16 cellules au plus de son centre, pour tout
//   lieu et toute scène (patch EXPL=16 de essais/lampe-3 ; sondes P1 à P8 : (b) 16 à 18 sur 20 ; S8S, runs 48742522264
//   et 48743097383 : (b) 94 sur 100, Curiosité 0 jamais révélée, 100 défaites sur 100) ;
// - (a) et (c) les données de La lampe : F6 en (46, 64), objectif { tenir 3, apres 4 320, toucher 6 } (patchs F6P=46,64 et
//   OBJF6=2 ; S8S : J2-38 10 sur 10, 92 sur 100 avant 6 000) ; le fait « touché » dans l'état de l'objectif (le patch le
//   gardait dans monde.travail, que l'instantané perd : § 8 du document, « Limites ») ;
// - (e) la succession d'un cœur provisoire, aux seuls lieux qui portent succession: true (patch SUCC=1 ; S8 seule perd la
//   campagne 3 par plusDeCoeur à 5 743, S8S la gagne à 6 840) ;
// - (d) l'étape « garde-manger » du Scripté, avec parade seulement (patchs SF6=20 et SF6T=1 : sans elle, F6 n'est touché
//   que par hasard ; S8S : (b) 94 sur 100, ruée 82 sur 100 inchangée sans parade) ;
// - l'expert apprend « toucher F6 » (estimerTenir ; S8S : J2-32 expert La lampe 56 sur 100 contre 79, l'expert ignorait
//   F6, conception-acte1-criteres.md § 2.13) ;
// - décision 64 (c), R1 : estimerRelie pénalise un rendre qui éloigne le corps du gisement (patch RENDRE=1 de
//   essais/acte1-b, run 48745999287 : expert du Détour 29 → 37 sur 100, 8 graines gagnées, 0 perdue).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { creerMonde, avancer, instantane, restaurer, empreinteMonde } from '../src/logique/monde.js';
import { installerRegles } from '../src/logique/regles.js';
import { creerCorps, naitre, mourir, nouveauCoeur } from '../src/logique/corps.js';
import { placerCoeur, tuerCoeur } from '../src/logique/coeur.js';
import { poserGisement, gisementRevele } from '../src/logique/sol.js';
import { chargerLieu } from '../src/logique/lieux/charger.js';
import { installerLieu } from '../src/logique/lieux/regle.js';
import { goal, estimerAvancement } from '../src/logique/lieux/objectifs.js';
import * as SOL from '../src/logique/sol.js';
import { fabriquerTrame } from './aides/fabrique-trame.mjs';
import { creerLecteur } from '../src/interface/lecteur-trame.js';
import { distancesCorps } from '../src/interface/vue-ecran.js';
import { politiqueLampe, creerMemoireLampe } from '../src/interface/automates/politique-lampe.js';
import { mondeDessin, veine, grain, coeur, passer, poserArete, parType } from './aides-structures.mjs';
import * as V from '../tools/verif-lampe.mjs';

const lire = nom => JSON.parse(readFileSync(new URL(`../src/logique/lieux/${nom}.json`, import.meta.url), 'utf8'));
const evs = (monde, type) => monde.evenements.filter(e => e.type === type);

// ------------------------------------------------------------------------------------------- (b) révélation sans tache

/**
 * Une scène de 60 × 40 : un gisement sansTache S (numéro du monde 1) en (30, 20), rayon 2 ; un gisement ordinaire O
 * (numéro 2) en (36, 20), rayon 1 ; le joueur (Curiosité 1 par défaut : gExploratrice 0,3) a une cellule en (2, 2), loin
 * de tout ; une rivale (organisme 2) une cellule en (2, 37).
 */
function sceneSansTache({ gExploratrice } = {}) {
  const monde = creerMonde({ largeur: 60, hauteur: 40, graine: 5 });
  installerRegles(monde, { structures: false }); monde.etat.acte = 1;
  const s = poserGisement(monde, { k: 0, x: 30, y: 20, rayon: 2, quantite: 100, richesse: 2, odorat: 6 });
  const o = poserGisement(monde, { k: 0, x: 36, y: 20, rayon: 1, quantite: 100, richesse: 2, odorat: 6 });
  monde.etatJ2.sansTache[s] = 1;
  const a = creerCorps(monde, { nom: 'joueur', joueur: true, surcharges: gExploratrice === undefined ? {} : { gExploratrice } });
  const b = creerCorps(monde, { nom: 'azur' });
  const ix = (x, y) => y * 60 + x;
  naitre(monde, a, ix(2, 2), 1); naitre(monde, b, ix(2, 37), 1);
  return { monde, a, b, s, o, ix };
}
// une cellule du joueur née en (x, y), élue exploratrice de son bloc
function elue(sc, x, y, org = sc.a) { const i = sc.ix(x, y); naitre(sc.monde, org, i, 1); sc.monde.elu[i] = 1; return i; }

test('décision 63 (b) : un gisement sansTache se révèle au joueur quand une de ses exploratrices élues est à 16 cellules au plus de son centre (distance euclidienne) ; le fait gisementRevele est publié une fois', () => {
  assert.equal(SOL.RAYON_EXPLORATRICE, 16, 'la constante de la décision 63 (b)');
  for (const [x, y, revele] of [[46, 20, true], [47, 20, false], [43, 29, true], [46, 21, false], [30, 4, true], [30, 3, false], [14, 20, true]]) {
    const sc = sceneSansTache();
    elue(sc, x, y);
    sc.monde.evenements.length = 0;
    avancer(sc.monde);
    assert.equal(gisementRevele(sc.monde, sc.s, sc.a), revele, `élue en (${x}, ${y}) : ${(x - 30) ** 2 + (y - 20) ** 2} ≤ 256 ? ${revele}`);
    assert.deepEqual(evs(sc.monde, 'gisementRevele').filter(e => e.gisement === sc.s).map(e => e.org), revele ? [1] : []);
    if (revele) { sc.monde.evenements.length = 0; avancer(sc.monde); assert.equal(evs(sc.monde, 'gisementRevele').length, 0, 'une fois'); }
  }
});

test('décision 63 (b) : pas de révélation sans Curiosité (gExploratrice 0), ni par une cellule non élue, ni à la rivale ; les cellules nées ne révèlent plus un gisement sansTache, elles révèlent toujours un gisement ordinaire', () => {
  // Curiosité 0 : une élue à 10 cellules ne révèle rien (S8S, bras force0 : F6 jamais révélé, 100 défaites sur 100)
  const c0 = sceneSansTache({ gExploratrice: 0 });
  elue(c0, 40, 20); avancer(c0.monde);
  assert.equal(gisementRevele(c0.monde, c0.s, c0.a), false, 'Curiosité 0');
  // une cellule non élue, à 10 cellules
  const ne = sceneSansTache();
  naitre(ne.monde, ne.a, ne.ix(40, 20), 1); avancer(ne.monde);
  assert.equal(gisementRevele(ne.monde, ne.s, ne.a), false, 'non élue');
  // la rivale : son élue à 5 cellules ne lui révèle pas S (la règle dit « au joueur »)
  const rv = sceneSansTache();
  elue(rv, 25, 20, rv.b); avancer(rv.monde);
  assert.equal(gisementRevele(rv.monde, rv.s, rv.b), false, 'la rivale');
  // une cellule née sur S même : la révélation des naissances (RAYON_REVELATION) révèle O, pas S
  const nn = sceneSansTache();
  nn.monde.evenements.length = 0;
  naitre(nn.monde, nn.a, nn.ix(31, 20), 1);
  assert.equal(gisementRevele(nn.monde, nn.o, nn.a), true, 'O, gisement ordinaire à 5 cellules, révélé à la naissance');
  assert.equal(gisementRevele(nn.monde, nn.s, nn.a), false, 'S, sous la cellule née, non révélé');
  assert.equal(nn.monde.organismes[1].revele[nn.ix(30, 20)], 1, 'les cellules de S sont révélées (pénombre), le gisement non');
  // la même naissance, S sans le drapeau : révélé (la règle du J2, inchangée hors de sansTache)
  const st = sceneSansTache(); st.monde.etatJ2.sansTache[st.s] = 0;
  naitre(st.monde, st.a, st.ix(31, 20), 1);
  assert.equal(gisementRevele(st.monde, st.s, st.a), true);
});

// ------------------------------------------------------------------------------------- (a) et (c) données de La lampe

test('décision 63 (a) et (c) : F6 en (46, 64), le reste inchangé ; l\'objectif { tenir 3, apres 4 320, toucher 6 } ; les quatre lieux de l\'acte I portent succession: true', () => {
  const d = lire('lampe'), f6 = d.gisements.find(g => g.numero === 6);
  assert.deepEqual([f6.x, f6.y, f6.rayon, f6.parCellule, f6.richesse10, f6.odorat, f6.sansTache], [46, 64, 2, 108, 20, 6, true]);
  assert.deepEqual(d.objectif, { type: 'tenir', gisement: 3, apres: 4320, toucher: 6 });
  assert.deepEqual([d.observateur.type, d.observateur.lampe.forme, d.observateur.lampe.gisement, d.observateur.lampe.rayon, d.observateur.lampe.duree, d.fin, d.curiositeDepart],
    ['laborantin', 'gisement', 3, 4, 720, 7200, 1], 'observateur, lampe, fin et Curiosité de départ inchangés');
  for (const l of ['eveil', 'detour', 'contact', 'lampe']) {
    assert.equal(lire(l).succession, true, l);
    assert.equal(chargerLieu(lire(l), { graine: 1 }).succession, true, `${l} : le monde chargé porte la règle`);
  }
  // le chargeur refuse une succession qui n'est pas un booléen, un toucher qui n'est pas un gisement du lieu (ou est le
  // gisement tenu)
  const m = lire('detour'); m.succession = 1;
  assert.throws(() => chargerLieu(m, { graine: 1 }), /succession/);
  for (const t of [9, 3, 6.5, '6']) { const l = lire('lampe'); l.objectif.toucher = t; assert.throws(() => chargerLieu(l, { graine: 1 }), /toucher/, `toucher ${t}`); }
  // l'état neuf de l'objectif déclare le fait « touché » à 0 ; un objectif tenir sans toucher n'en a pas
  const M = chargerLieu(lire('lampe'), { graine: 1 });
  assert.equal(M.etat.lieu.etatObjectif.touche, 0);
  assert.equal(M.etat.lieu.objectif.toucher, 6);
  assert.equal(creerMonde({ largeur: 3, hauteur: 3 }).succession, false, 'hors d\'un lieu : pas de succession');
});

// La validité de la place (décision 63 a : « validité de la place vérifiée par la tâche »). Comme au J2 (décision 25 du
// J2, placeValide) : la place manque cinq distances ; elle est adoptée telle quelle par la décision 63, et la question
// revient au directeur (rapport lot-t2.md). Ce qui ne dépend pas de la décision 25 tient : dans la boîte, hors des murs,
// atteignable depuis le départ, sans recouvrir un autre gisement.
test('décision 63 (a) : la place (46, 64) au contrôle du J2 (placeValide) manque segment, F1, F2, F3 et F4 ; F6 est dans la boîte, hors des murs, atteignable, seul sur ses cellules', () => {
  const p = V.placeValide([46, 64]);
  assert.equal(p.tient, false);
  assert.deepEqual(p.manques, ['segment', 'F1', 'F2', 'F3', 'F4']);
  assert.deepEqual([p.segment, p.F1, p.F2, p.F3, p.F4, p.F5, p.depart], [11, 26.4, 28.8, 20.4, 28.4, 57.6, 54.4]);
  assert.ok(p.centre <= 53, 'dans la boîte (décision 25 : centre ≤ 53)');
  const d = lire('lampe'), M = chargerLieu(d, { graine: 1 }), L = M.L, f6 = 7;
  const cellules = []; for (let i = 0; i < M.N; i++) if (M.gisement[i] === f6) cellules.push(i);
  assert.equal(cellules.length, 13, 'F6 entier : 13 cellules, aucune sous un mur ni sous un autre gisement');
  // atteignable : parcours des 8 voisines hors des murs (diagonale fermée par un mur de coin) depuis le départ (57, 14)
  const vu = new Uint8Array(M.N), file = [14 * L + 57]; vu[file[0]] = 1;
  for (let k = 0; k < file.length; k++) { const i = file[k]; for (let v = 0; v < 8; v++) { const j = i + M.voisin[v]; if (vu[j] || M.mur[j] || M.mur[i + M.pasX[v]] || M.mur[i + M.pasY[v]]) continue; vu[j] = 1; file.push(j); } }
  assert.ok(cellules.every(i => vu[i] === 1), 'F6 atteignable depuis le départ');
  // l'outil de vérification part de cette place (décision 63) et l'accepte comme base, sans placeValide
  assert.deepEqual(V.DONNEES_BASE.place, [46, 64]);
  assert.deepEqual(V.donneesEssai(d, V.DONNEES_BASE), d);
});

/**
 * Une lampe fabriquée avec garde-manger : maille 60 × 20 ; le flocon tenu (numéro 0 du lieu, monde 1) en (50, 10) ; le
 * garde-manger (numéro 1 du lieu, monde 2) en (20, 3), rayon 1 ; corps de x 3 à 8, y 8 à 12, cœur en (4, 10).
 */
function sceneToucher({ apres, toucher = 1 } = {}) {
  const W = 60, H = 20, monde = creerMonde({ largeur: W, hauteur: H, graine: 4 });
  installerRegles(monde, { structures: false }); monde.etat.acte = 1;
  const ix = (x, y) => y * W + x;
  poserGisement(monde, { k: 0, x: 50, y: 10, rayon: 2, quantite: 400, richesse: 2, odorat: 6 });
  poserGisement(monde, { k: 0, x: 20, y: 3, rayon: 1, quantite: 400, richesse: 2, odorat: 6 });
  const a = creerCorps(monde, { nom: 'joueur', joueur: true, surcharges: { gExploratrice: 0 } });
  for (let y = 8; y <= 12; y++) for (let x = 3; x <= 8; x++) { const i = ix(x, y); naitre(monde, a, i, 1); monde.phi[0][i] = 0.5; monde.provision[0][i] = 0.2; }
  placerCoeur(monde, a, ix(4, 10));
  const objectif = { type: 'tenir', gisement: 0, ...(apres === undefined ? {} : { apres }), ...(toucher === null ? {} : { toucher }) };
  installerLieu(monde, { nom: 'lampe', fin: 7200, objectif });
  return { monde, a, ix };
}
const jusquAEvaluation = monde => { do avancer(monde); while (monde.tic % 10 !== 1); };
function couvrirF3(t) {
  for (let x = 9; x <= 48; x++) if (!t.monde.proprio[t.ix(x, 10)]) naitre(t.monde, t.a, t.ix(x, 10), 1);
  for (let y = 8; y <= 12; y++) for (let x = 48; x <= 52; x++) { const i = t.ix(x, y); if (!t.monde.proprio[i]) naitre(t.monde, t.a, i, 1); }
}
// le cordon du corps au garde-manger : la rangée y = 9 de x = 9 à 19, puis x = 20 de y = 9 à 3
function cordonF6(t) {
  for (let x = 9; x <= 19; x++) if (!t.monde.proprio[t.ix(x, 9)]) naitre(t.monde, t.a, t.ix(x, 9), 1);
  for (let y = 3; y <= 9; y++) if (!t.monde.proprio[t.ix(20, y)]) naitre(t.monde, t.a, t.ix(20, y), 1);
}

test('décision 63 (c) : tenir avec toucher — le flocon tenu ne gagne pas tant que le garde-manger n\'a pas été touché par une cellule reliée à un cœur non provisoire ; touché, le fait reste, et la victoire vient à l\'évaluation où les deux tiennent', () => {
  const t = sceneToucher();
  const L = t.monde.etat.lieu;
  assert.deepEqual(Object.keys(L.etatObjectif).sort(), ['compte', 'd0', 'depuis', 'progres', 'touche'].sort());
  couvrirF3(t);
  jusquAEvaluation(t.monde);
  assert.equal(L.issue.etat, 'enCours', 'F3 tenu, garde-manger non touché');
  assert.equal(L.etatObjectif.touche, 0);
  assert.equal(L.etatObjectif.progres, 999, 'tenu sans toucher : 999 millièmes, comme tenu avant « apres »');
  assert.equal(goal(t.monde, 1).avancement, avancementSansToucher(t), 'l\'avancement reste celui de tenir');
  // une cellule seule sur le garde-manger, que rien ne relie au cœur : pas touché
  naitre(t.monde, t.a, t.ix(20, 3), 1);
  jusquAEvaluation(t.monde);
  assert.equal(L.etatObjectif.touche, 0, 'cellule non reliée');
  assert.equal(L.issue.etat, 'enCours');
  // le cordon le relie : touché à cette évaluation, et la victoire avec
  cordonF6(t);
  while (t.monde.tic % 10 !== 0) avancer(t.monde);
  const tic = t.monde.tic;
  avancer(t.monde);
  assert.equal(L.etatObjectif.touche, 1);
  assert.deepEqual([L.issue.etat, L.issue.tic, L.issue.cause], ['gagne', tic, 'objectif']);
  // touché d'abord, puis le garde-manger lâché : le fait reste ; F3 couvert ensuite gagne
  const u = sceneToucher();
  cordonF6(u); jusquAEvaluation(u.monde);
  assert.equal(u.monde.etat.lieu.etatObjectif.touche, 1);
  for (let y = 2; y <= 7; y++) { const i = u.ix(20, y); if (u.monde.proprio[i]) mourir(u.monde, u.a, i); }
  jusquAEvaluation(u.monde);
  assert.equal(u.monde.etat.lieu.etatObjectif.touche, 1, 'le fait reste après que le garde-manger est lâché');
  couvrirF3(u); jusquAEvaluation(u.monde);
  assert.equal(u.monde.etat.lieu.issue.etat, 'gagne');
  // avec apres : touché et tenu avant apres ne gagne pas ; à apres, oui
  const w = sceneToucher({ apres: 200 });
  cordonF6(w); couvrirF3(w); jusquAEvaluation(w.monde);
  assert.deepEqual([w.monde.etat.lieu.issue.etat, w.monde.etat.lieu.etatObjectif.touche, w.monde.etat.lieu.etatObjectif.progres], ['enCours', 1, 999]);
  w.monde.tic = 190;
  while (w.monde.tic <= 200) avancer(w.monde);
  assert.deepEqual([w.monde.etat.lieu.issue.etat, w.monde.etat.lieu.issue.tic], ['gagne', 200]);
  // sans toucher (objectif du J2) : rien ne change, l'état neuf n'a pas de touche
  const z = sceneToucher({ toucher: null });
  assert.ok(!('touche' in z.monde.etat.lieu.etatObjectif));
  couvrirF3(z); jusquAEvaluation(z.monde);
  assert.equal(z.monde.etat.lieu.issue.etat, 'gagne');
});
function avancementSansToucher(t) {
  const z = sceneToucher({ toucher: null }); couvrirF3(z);
  // (la même scène, sans toucher, avant toute évaluation : l'avancement de tenir sur le même corps)
  return goal(z.monde, 1).avancement;
}

test('décision 63 (c) : le fait « touché » est dans l\'état de l\'objectif — l\'instantané le garde, l\'empreinte le voit', () => {
  const t = sceneToucher();
  cordonF6(t); jusquAEvaluation(t.monde);
  assert.equal(t.monde.etat.lieu.etatObjectif.touche, 1);
  const s = instantane(t.monde), e = empreinteMonde(t.monde);
  const u = sceneToucher();
  restaurer(u.monde, s);
  assert.equal(u.monde.etat.lieu.etatObjectif.touche, 1, 'restauré');
  assert.equal(empreinteMonde(u.monde), e);
  t.monde.etat.lieu.etatObjectif.touche = 0;
  assert.notEqual(empreinteMonde(t.monde), e, 'l\'empreinte lit le fait');
});

// ------------------------------------------------------------------------------------------------ (e) la succession

function sceneSuccession(succession) {
  const W = 30, H = 20, monde = creerMonde({ largeur: W, hauteur: H, graine: 6, ...(succession === undefined ? {} : { succession }) });
  installerRegles(monde, { structures: false }); monde.etat.acte = 1;
  poserGisement(monde, { k: 0, x: 25, y: 10, rayon: 1, quantite: 400, richesse: 2, odorat: 6 });
  const a = creerCorps(monde, { nom: 'joueur', joueur: true, surcharges: { gExploratrice: 0 } });
  const ix = (x, y) => y * W + x;
  for (let y = 8; y <= 12; y++) for (let x = 3; x <= 12; x++) { const i = ix(x, y); naitre(monde, a, i, 1); monde.phi[0][i] = 0.5; monde.provision[0][i] = 0.2; }
  placerCoeur(monde, a, ix(4, 10));
  const cs = a.etat.coeurs;
  cs.push(nouveauCoeur(monde.K, ix(11, 10), cs[0].prochain, 1, cs[0].phase));
  installerLieu(monde, { nom: 'essai', fin: 7200, objectif: { type: 'tenir', gisement: 0 } });
  tuerCoeur(monde, a, 0);
  assert.deepEqual(cs.map(c => c.provisoire), [1], 'il ne reste que le cœur provisoire');
  monde.evenements.length = 0;
  return { monde, a };
}

test('décision 63 (e) : sans cœur non provisoire, le premier cœur provisoire devient cœur (provisoire 0) aux lieux qui portent succession: true, coeurSuccede publié, aucune défaite ; ailleurs, la défaite plusDeCoeur', () => {
  const s = sceneSuccession(true);
  avancer(s.monde);
  const L = s.monde.etat.lieu;
  assert.equal(L.issue.etat, 'enCours', 'pas de défaite');
  assert.deepEqual(s.a.etat.coeurs.map(c => c.provisoire), [0]);
  assert.deepEqual(evs(s.monde, 'coeurSuccede').map(e => [e.org, e.coeur, e.cellule]), [[1, 0, s.a.etat.coeurs[0].cellule]]);
  assert.equal(evs(s.monde, 'lieuPerdu').length, 0);
  // fermée hors des lieux qui la portent (essai : la même scène sans la donnée, puis avec succession: false)
  for (const v of [undefined, false]) {
    const f = sceneSuccession(v);
    avancer(f.monde);
    assert.deepEqual([f.monde.etat.lieu.issue.etat, f.monde.etat.lieu.issue.cause], ['perdu', 'plusDeCoeur'], `succession ${v}`);
    assert.equal(evs(f.monde, 'coeurSuccede').length, 0);
    assert.deepEqual(f.a.etat.coeurs.map(c => c.provisoire), [1]);
  }
  assert.throws(() => creerMonde({ largeur: 3, hauteur: 3, succession: 1 }), /succession/);
});

// --------------------------------------------------------------------------------------------- (d) le garde-manger

const W = 60, H = 60, N = W * H;
const disque = (cx, cy, r) => { const l = []; for (let y = cy - r; y <= cy + r; y++) for (let x = cx - r; x <= cx + r; x++) if ((x - cx) ** 2 + (y - cy) ** 2 <= r * r) l.push([x, y]); return l; };
function proprio(joueur) { const p = new Uint8Array(N); for (let x = 0; x < W; x++) { p[x] = 255; p[(H - 1) * W + x] = 255; } for (let y = 0; y < H; y++) { p[y * W] = 255; p[y * W + W - 1] = 255; } for (const [x, y] of joueur) p[y * W + x] = 1; return p; }
const lecteur = creerLecteur();
function decider(memoire, d) {
  const t = fabriquerTrame({ W, H, proprio: proprio(disque(30, 30, 2)), ...d });
  const vue = lecteur.lire(t), distances = distancesCorps(vue, new Int32Array(N)), sortie = [];
  politiqueLampe(vue, distances, sortie, memoire);
  return sortie.map(c => ({ ...c }));
}
const TACHES_L = [{ numero: 1, cx: 20, cy: 30, classe: 'moyenne' }, { numero: 3, cx: 30, cy: 52, classe: 'riche' }, { numero: 4, cx: 8, cy: 50, classe: 'petite' }, { numero: 5, cx: 44, cy: 18, classe: 'petite' }];
const appel = (x, y, typeAppel) => ({ type: 'appeler', x, y, typeAppel });
// la lampe qui brûle : centre (30, 52), rayon 4, cellule visée 52·W + 30 ; départ (30, 30) : point d'attente (30, 46)
const BRULE = [[2, 1799, 3599, 4319, 4, 30, 52, 0, 52 * W + 30, -1, -1, 0]];
function garde(options) {
  const m = creerMemoireLampe(options);
  decider(m, { tic: 0, taches: TACHES_L });
  decider(m, { tic: 1799, epingles: [], jetons: { libres: 1 }, j2: { annonces: BRULE } });
  return m;
}

test('décision 63 (d) : le garde-manger — de la première annonce à l\'extinction, le premier gisement révélé non tenu à 20 cellules au plus du point d\'attente, hors du disque de la lampe (r + 2), non épinglé, reçoit un Appel de gisement ; pas deux fois en 600 tics', () => {
  const m = garde();
  assert.deepEqual(m.attente, { x: 30, y: 46 });
  const f6 = { numero: 6, x: 16, y: 58, reste: 1404 }, loin = { numero: 2, x: 52, y: 30, reste: 900 }, dansDisque = { numero: 3, x: 30, y: 52, reste: 1404 };
  // (l'épingle 9 au point d'attente : la tenue de l'étape 1 bis ne joue pas)
  const att = { numero: 9, x: 30, y: 46, type: 1 };
  // F6 à 18,4 cellules du point d'attente, à 15,2 du centre : appelé ; F2 à 27,2 : non ; F3 dans le disque : non
  assert.deepEqual(decider(m, { tic: 1859, epingles: [att], gisements: [loin, dansDisque, f6], jetons: { libres: 1 }, j2: { annonces: BRULE } }), [appel(16, 58, 'gisement')]);
  // épinglé : rien
  assert.deepEqual(decider(m, { tic: 1919, epingles: [att, { numero: 8, x: 16, y: 58, type: 2 }], gisements: [f6], jetons: { libres: 1 }, j2: { annonces: BRULE } }), []);
  // non épinglé, moins de 600 tics après son Appel : rien ; 600 tics après : rappelé
  const m2 = garde();
  decider(m2, { tic: 1859, epingles: [att], gisements: [f6], jetons: { libres: 1 }, j2: { annonces: BRULE } });
  // (l'Appel de 1 859 posé ailleurs, épingle 10 : sa disparition serait une atteinte, et l'étape 2 jouerait)
  const posee = { numero: 10, x: 50, y: 10, type: 2 };
  assert.deepEqual(decider(m2, { tic: 2399, epingles: [att, posee], gisements: [f6], jetons: { libres: 1 }, j2: { annonces: BRULE } }), []);
  assert.deepEqual(decider(m2, { tic: 2459, epingles: [att, posee], gisements: [f6], jetons: { libres: 1 }, j2: { annonces: BRULE } }), [appel(16, 58, 'gisement')]);
  // avant l'annonce (pas de point d'attente) : rien
  const m0 = creerMemoireLampe(); decider(m0, { tic: 0, taches: TACHES_L });
  // (les deux Appels du tic 0 posés : épingles 9 et 10, aucune atteinte, l'étape 2 ne joue pas)
  assert.deepEqual(decider(m0, { tic: 1739, epingles: [att, { numero: 10, x: 50, y: 10, type: 2 }], gisements: [f6], jetons: { libres: 1 } }), []);
});

test('décision 63 (d) : sans jeton libre, le garde-manger rappelle l\'épingle la plus ancienne qui n\'est pas au point d\'attente (sinon il attend) ; il continue après l\'extinction tant qu\'aucun gisement qu\'il a appelé n\'est vu tenu, et s\'arrête au premier ; sans parade, rien', () => {
  const f6 = { numero: 6, x: 16, y: 58, reste: 1404 };
  const m = garde();
  const ep = [{ numero: 4, x: 30, y: 46, type: 1, t0: 100 }, { numero: 5, x: 50, y: 10, type: 1, t0: 300 }, { numero: 6, x: 8, y: 50, type: 1, t0: 200 }];
  assert.deepEqual(decider(m, { tic: 1859, epingles: ep, gisements: [f6], jetons: { libres: 0 }, j2: { annonces: BRULE } }),
    [{ type: 'rappeler', epingle: 6 }, appel(16, 58, 'gisement')], 'l\'épingle 6 (t0 200), pas la 4 (au point d\'attente)');
  const a = garde();
  assert.deepEqual(decider(a, { tic: 1859, epingles: [ep[0]], gisements: [f6], jetons: { libres: 0 }, j2: { annonces: BRULE } }), [], 'seule l\'épingle d\'attente : il attend');
  // après l'extinction (tic 4 319 passé) : toujours appelé tant que F6 n'est pas vu tenu (et 600 tics après le dernier)
  const e = garde();
  decider(e, { tic: 1859, epingles: [], gisements: [f6], jetons: { libres: 1 }, j2: { annonces: BRULE } });
  const apres = decider(e, { tic: 4499, epingles: [{ numero: 8, x: 30, y: 58, type: 1 }], gisements: [f6], jetons: { libres: 1 }, j2: { annonces: BRULE } });
  assert.deepEqual(apres, [appel(16, 58, 'gisement')], 'après l\'extinction');
  // F6 vu tenu : l'étape est close, plus aucun Appel du garde-manger, même pour un autre gisement voisin
  const f5 = { numero: 5, x: 40, y: 40, reste: 300 };
  decider(e, { tic: 5159, epingles: [], gisements: [{ ...f6, tenu: 1 }, f5], jetons: { libres: 0 }, j2: { annonces: BRULE } });
  assert.equal(e.gmFait, true);
  assert.deepEqual(decider(e, { tic: 5219, epingles: [{ numero: 8, x: 30, y: 58, type: 1 }, { numero: 9, x: 52, y: 52, type: 1 }], gisements: [f6, f5], jetons: { libres: 0 }, j2: { annonces: BRULE } }), []);
  // sans parade (sansParade, ruée) : aucun Appel du garde-manger
  const s = creerMemoireLampe({ parade: false });
  decider(s, { tic: 0, taches: TACHES_L });
  decider(s, { tic: 1799, epingles: [], jetons: { libres: 1 }, j2: { annonces: BRULE } });
  assert.deepEqual(decider(s, { tic: 1859, epingles: [{ numero: 7, x: 30, y: 52, type: 1 }], gisements: [f6], jetons: { libres: 1 }, j2: { annonces: BRULE } }), []);
});

// ------------------------------------------------------------------------------------- l'expert apprend « toucher F6 »

test('décision 63 : l\'expert apprend « toucher » (estimerTenir ; Choix de la tâche) — avant le toucher, la moitié de l\'estimation de tenir plus la moitié de l\'avance vers le garde-manger, s\'il est révélé à l\'organisme ; touché, l\'estimation de tenir', () => {
  const t = sceneToucher(), z = sceneToucher({ toucher: null });
  const H = 10, o = 1, est = (s, c) => estimerAvancement(null, s.monde, c, H);
  const commandes = [{ type: 'rien', org: o }, { type: 'appeler', org: o, x: 20, y: 3 }, { type: 'appeler', org: o, x: 30, y: 10 }, { type: 'appeler', org: o, x: 50, y: 10 }];
  // le garde-manger non révélé : la moitié de l'estimation de tenir, pour chaque commande
  for (const c of commandes) assert.ok(Math.abs(est(t, c) - 0.5 * est(z, c)) < 1e-12, `${JSON.stringify(c)} : ${est(t, c)} au lieu de ${0.5 * est(z, c)}`);
  // révélé au joueur : l'Appel vers lui gagne plus que la moitié de ce qu'il gagne pour tenir seul
  t.monde.etat.gisementsReveles[2] |= 1;
  const rien = commandes[0], vers = commandes[1];
  assert.ok(est(t, vers) - est(t, rien) > 0.5 * (est(z, vers) - est(z, rien)) + 1e-6, 'l\'Appel vers le garde-manger révélé vaut davantage');
  assert.ok(est(t, rien) > 0.5 * est(z, rien), 'le corps déjà en route vers le garde-manger compte');
  // touché : l'estimation de tenir sans toucher, pour chaque commande
  t.monde.etat.lieu.etatObjectif.touche = 1;
  for (const c of commandes) assert.equal(est(t, c), est(z, c), JSON.stringify(c));
});

// ------------------------------------------------------------------------------------------------- décision 64 (c), R1

// Le dessin de J2-20 (c) (tests/rendre.test.mjs) : un tronc entre deux gisements, cœur à l'ouest, et une branche morte de
// 8 cellules vers le sud depuis (35, 30), Veine en déclin VD1 ; un troisième gisement G posé au sud, sous la branche
// (35, 46), ou au nord (35, 14).
function dessinRelie(gy) {
  const d = mondeDessin(); grain(d, 15, 30); grain(d, 55, 30); coeur(d, 15, 30);
  veine(d, [[15, 30], [55, 30]], 40, 2);
  const br = veine(d, [[35, 30], [35, 38]], 40, 0.05);
  for (let k = 0; k + 1 < br.length; k++) d.monde.empreinte[poserArete(d, br[k], br[k + 1], 40, 0.05)] = 0;
  const r = passer(d, 3);
  d.V = parType(r, 'declin')[0];
  assert.ok(d.V, 'une Veine en déclin visible');
  const g = poserGisement(d.monde, { k: 0, x: 35, y: gy, rayon: 1, quantite: 50, richesse: 1.5, odorat: 0 });
  d.objectif = { type: 'relie', gisement: g - 1, prelevements: [3599, 5399], duree: 900, une: true, exclus: [] };
  return d;
}
// distance de référence (chanfrein 5-7, sans mur ni autre organisme) des cellules du joueur, hors de `sauf`, au centre
function chanfrein(monde, cible, sauf) {
  const { L, N } = monde, d = new Float64Array(N).fill(Infinity), fait = new Uint8Array(N); d[cible] = 0;
  for (;;) {
    let i = -1; for (let k = 0; k < N; k++) if (!fait[k] && d[k] < Infinity && (i < 0 || d[k] < d[i])) i = k;
    if (i < 0) break; fait[i] = 1;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const j = i + dy * L + dx, x = j % L, y = (j / L) | 0; if (x < 0 || y < 0 || y >= monde.H || Math.abs(x - i % L) > 1) continue;
      const c = d[i] + (dx !== 0 && dy !== 0 ? 7 : 5); if (c < d[j]) d[j] = c;
    }
  }
  const o = monde.organismes[1]; let m = Infinity;
  for (let a = 0; a < o.n; a++) { const i = o.liste[a]; if (!sauf.has(i) && d[i] < m) m = d[i]; }
  return m;
}

test('décision 64 (c), R1 : estimerRelie pénalise un rendre qui éloigne le corps du gisement — 0,25·(1 − d_avec/d_sans) ; rien quand la branche n\'en rapproche pas', () => {
  const H = 10, rendre = d => ({ type: 'rendre', org: 1, structure: d.V.id }), rien = { type: 'rien', org: 1 };
  const s = dessinRelie(46);
  const L = { objectif: s.objectif };
  const pen = estimerAvancement(L, s.monde, rien, H) - estimerAvancement(L, s.monde, rendre(s), H);
  const branche = new Set(s.V.cellules), ic = 46 * s.monde.L + 35;
  const dAvec = chanfrein(s.monde, ic, new Set()), dSans = chanfrein(s.monde, ic, branche);
  assert.ok(dSans > dAvec, `la branche rapproche le corps de G (${dAvec} < ${dSans})`);
  assert.ok(Math.abs(pen - 0.25 * (1 - dAvec / dSans)) < 1e-12, `pénalité ${pen} au lieu de ${0.25 * (1 - dAvec / dSans)}`);
  // G au nord : la branche n'en rapproche pas, aucune pénalité
  const n = dessinRelie(14), Ln = { objectif: n.objectif };
  assert.equal(estimerAvancement(Ln, n.monde, rendre(n), H), estimerAvancement(Ln, n.monde, rien, H));
});
