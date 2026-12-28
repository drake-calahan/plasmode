// Cahier du jalon 2, § 3.10.9 et § 7.7, tâche 2 (lot L) : les objectifs et goal(). goal(monde, o) → { id, avancement,
// progres, cible } de chaque type, sur états fabriqués ; les fenêtres du Détour (défaite cause 4 au premier manque,
// victoire à 5 510) ; tenir à La lampe ; l'ouvrage sur la place de référence ; Premier contact selon les décisions 19 et
// 20 (§ 0.6) : la formule de l'objectif 3 terme par terme, les drapeaux E et C de la brèche sur un état où
// 1 − c_A/c_A0 < 0,1, H_A ≤ 0 et m = 0 (§ 0.7, décision 26 f), E et C remis à 0 à l'entrée du lieu et par [Rejouer],
// jamais dans le lieu, le terme d'Humeur à 1 dès qu'Azur est épargnée, victoire par extinction, victoire par la merci même
// quand l'Humeur retombe sous +3, et le cas de J2-10 (d) : Épargner au tic ≡ 52, chevauchement, victoire à l'évaluation
// du tic ≡ 0 suivant. Puis estimerAvancement de chaque type, l'état neuf déclaré, et l'étape des objectifs sans
// allocation hors événements.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { creerMonde, avancer, soumettre, instantane, restaurer, empreinteMonde, matiere } from '../src/logique/monde.js';
import { installerRegles } from '../src/logique/regles.js';
import { creerCorps, naitre, mourir, nouveauCoeur } from '../src/logique/corps.js';
import { placerCoeur } from '../src/logique/coeur.js';
import { poserGisement } from '../src/logique/sol.js';
import { chargerLieu } from '../src/logique/lieux/charger.js';
import { installerLieu } from '../src/logique/lieux/regle.js';
import { goal, estimerAvancement } from '../src/logique/lieux/objectifs.js';
import { creerPartie, mondeDe } from '../src/jeu/partie.js';
import { LIBRE } from '../src/logique/intention.js';
import { E_INIT, E_TB, M, MESURES } from '../src/logique/structures/etat.js';

const racine = fileURLToPath(new URL('..', import.meta.url));
const lire = nom => JSON.parse(readFileSync(new URL(`../src/logique/lieux/${nom}.json`, import.meta.url), 'utf8'));
const evs = (monde, type) => monde.evenements.filter(e => e.type === type);
const proche = (a, b, msg) => assert.ok(Math.abs(a - b) <= 1e-12, `${msg} : ${a} au lieu de ${b}`);
const BRECHE = { x0: 78, y0: 56, x1: 82, y1: 58 };
const RIVALE = { type: 'rivale', souche: 2, breche: BRECHE };

/**
 * Scène A (celle de tests/traiter.test.mjs) : joueur (organisme 1) en x 3..9, Azur (organisme 2, souche 2, rivale) en
 * x 10..16, y 5..9 ; cœurs en (4, 7) et (11, 7) ; puis la règle du lieu avec l'objectif `objectif`.
 */
function sceneA({ objectif = RIVALE, fin = 7200 } = {}) {
  const W = 30, H = 15;
  const monde = creerMonde({ largeur: W, hauteur: H, graine: 2 });
  installerRegles(monde, { structures: false });
  monde.etat.acte = 1;
  const a = creerCorps(monde, { nom: 'joueur', joueur: true, surcharges: { gExploratrice: 0 } });
  const b = creerCorps(monde, { nom: 'azur', surcharges: { gExploratrice: 0 } });
  b.etatJ2.souche = 2; b.etatJ2.rivale = false;   // (rivale false : aucune décision d'Azur dans ces états fabriqués)
  const ix = (x, y) => y * W + x;
  for (let y = 5; y <= 9; y++) for (let x = 3; x <= 16; x++) {
    const org = x <= 9 ? a : b, i = ix(x, y);
    naitre(monde, org, i, 1);
    monde.phi[0][i] = 0.5; monde.provision[0][i] = 0.2;
  }
  placerCoeur(monde, a, ix(4, 7)); placerCoeur(monde, b, ix(11, 7));
  for (let i = 0; i < monde.N; i++) { a.revele[i] = 1; b.revele[i] = 1; }
  installerLieu(monde, { nom: 'contact', fin, objectif });
  return { monde, a, b, ix };
}
const ligneMerci = (monde, compte, fin = -1) => { const l = monde.etatJ2.mercis[0]; l.org = 2; l.coeur = 0; l.attaquant = 1; l.fin = fin; l.compte = compte; return l; };
const sansCellules = (monde, org, garder = -1) => { for (let a = org.n - 1; a >= 0; a--) { const i = org.liste[a]; if (i !== garder) mourir(monde, org, i); } };

// ---------------------------------------------------------------------------------------------------------------- goal()

test('goal() : flocons (objectif 1, Éveil) — id 1, avancement = flocons tenus/n, progrès et cible du J1', () => {
  const d = lire('eveil');
  d.goutte = 200; d.objectif = { type: 'flocons', n: 4, exclus: [0] };
  d.gisements = [
    { numero: 0, x: 52, y: 52, rayon: 2, parCellule: 23, richesse10: 15, odorat: 6 },
    { numero: 1, x: 57, y: 52, rayon: 2, parCellule: 18, richesse10: 15, odorat: 6 },
    { numero: 2, x: 47, y: 52, rayon: 2, parCellule: 18, richesse10: 15, odorat: 6 },
    { numero: 3, x: 52, y: 57, rayon: 2, parCellule: 18, richesse10: 15, odorat: 6 },
    { numero: 4, x: 20, y: 20, rayon: 2, parCellule: 18, richesse10: 15, odorat: 6 },
  ];
  const monde = chargerLieu(d, { graine: 1 });
  assert.deepEqual({ ...goal(monde, 1) }, { id: 1, avancement: 0, progres: 0, cible: 4 }, 'avant la première évaluation');
  avancer(monde);   // tic 0 : trois flocons tenus sur quatre
  assert.equal(monde.etat.lieu.issue.etat, 'enCours');
  assert.deepEqual({ ...goal(monde, 1) }, { id: 1, avancement: 0.75, progres: 3, cible: 4 });
  // l'état déclaré d'Éveil ne gagne aucune clé (l'empreinte du J1 reste la sienne)
  assert.deepEqual(Object.keys(monde.etat.lieu.etatObjectif), ['progres', 'depuis', 'compte']);
});

test('goal() : rivale (objectif 3, décision 19) — avancement = max(1 − c_A/c_A0 ; 0,1·E + 0,1·C + 0,6·min(1 ; m/6) ; h), terme par terme ; progrès floor(1 000·avancement), cible 1 000', () => {
  const { monde, b, ix } = sceneA();
  assert.equal(monde.etat.lieu.etatObjectif.pic, 35, 'c_A0 : 35 cellules d\'Azur au chargement');
  assert.deepEqual({ ...goal(monde, 1) }, { id: 3, avancement: 0, progres: 0, cible: 1000 }, 'avancement 0 au tic 0');
  // terme 1 : 5 cellules d'Azur de moins (colonne x = 16)
  for (let y = 5; y <= 9; y++) mourir(monde, b, ix(16, y));
  proche(goal(monde, 1).avancement, 1 - 30 / 35, 'terme 1, 30 cellules sur 35');
  assert.equal(goal(monde, 1).progres, 142);
  // terme 2 : E, puis C, puis le compte de merci (m = 3 : 0,6 × 3/6)
  monde.etatJ2.brecheE = 1;
  proche(goal(monde, 1).avancement, 1 - 30 / 35, 'E seul (0,1) reste sous le terme 1');
  monde.etatJ2.brecheC = 1;
  proche(goal(monde, 1).avancement, 0.2, 'E et C');
  assert.equal(goal(monde, 1).progres, 200);
  ligneMerci(monde, 3);
  proche(goal(monde, 1).avancement, 0.5, 'E, C et m = 3');
  ligneMerci(monde, 9);
  proche(goal(monde, 1).avancement, 0.8, 'm borné à 6');
  ligneMerci(monde, 3);
  // terme 3 : l'Humeur, max(0 ; H)/3
  b.humeur[0] = 2;
  proche(goal(monde, 1).avancement, 2 / 3, 'H = +2');
  assert.equal(goal(monde, 1).progres, 666);
  b.humeur[0] = -4;
  proche(goal(monde, 1).avancement, 0.5, 'une Humeur négative ne fait pas baisser l\'avancement sous les autres termes');
  b.humeur[0] = 0;
  proche(goal(monde, 1).avancement, 0.5, 'H = 0 : idem');
  // le terme d'Humeur vaut 1 dès qu'Azur est épargnée, même à H = 0
  b.etatJ2.epargnee = true;
  assert.deepEqual({ ...goal(monde, 1) }, { id: 3, avancement: 1, progres: 1000, cible: 1000 });
});

test('goal() : rivale — c_A0 est le pic des cellules d\'Azur dans le lieu, relevé à chaque tic par l\'étape des objectifs', () => {
  const { monde, b, ix } = sceneA();
  for (let y = 5; y <= 9; y++) naitre(monde, b, ix(17, y), 1);
  assert.equal(b.n, 40);
  avancer(monde);
  assert.equal(monde.etat.lieu.etatObjectif.pic, Math.max(35, b.n), 'pic relevé à l\'étape');
  const pic = monde.etat.lieu.etatObjectif.pic;
  for (let y = 5; y <= 9; y++) mourir(monde, b, ix(16, y));
  avancer(monde);
  assert.equal(monde.etat.lieu.etatObjectif.pic, pic, 'le pic ne redescend pas');
  for (const l of monde.etatJ2.mercis) l.compte = 0;   // (le contact des deux barres a pu compter des pas de merci)
  proche(goal(monde, 1).avancement, Math.max(0, 1 - b.n / pic), '1 − c_A/c_A0 sur le pic');
});

test('goal() : rivale, drapeaux de la brèche (décision 26 f) — la première entaille de la brèche fait monter l\'avancement de 0,1 ; le second coup sur l\'arête entaillée aussi ; état où 1 − c_A/c_A0 < 0,1, H_A ≤ 0 et m = 0', () => {
  // le montage de J2-08 h (tests/coupe-etrangere.test.mjs), barre d'Azur allongée (x 30 à 95) pour que les cellules
  // ôtées par la coupe laissent 1 − c_A/c_A0 sous 0,1
  const W = 100, H = 70, monde = creerMonde({ largeur: W, hauteur: H, graine: 1 });
  installerRegles(monde, { structures: false }); monde.etat.acte = 1;
  const a = creerCorps(monde, { nom: 'joueur', joueur: true }), b = creerCorps(monde, { nom: 'azur' });
  b.etatJ2.souche = 2;
  const ix = (x, y) => y * W + x;
  for (const [x, y] of [[60, 40], [80, 54], [70, 54], [61, 40], [62, 40], [63, 40]]) naitre(monde, a, ix(x, y), 1);
  placerCoeur(monde, a, ix(60, 40));
  for (let x = 30; x <= 95; x++) naitre(monde, b, ix(x, 57), 1);
  placerCoeur(monde, b, ix(95, 57));
  monde.etatJ2.lieu.breche = { ...BRECHE };
  monde.D[4 * ix(80, 57)] = 2000;   // une arête épaisse d'Azur dans le rectangle
  installerLieu(monde, { nom: 'contact', fin: 7200, objectif: RIVALE });
  const couper = c => monde.executeurs.couper(monde, { type: 'couper', org: 1, cible: 2, ...c });
  const libre = () => { for (const x of a.etat.jetons) x.etat = LIBRE; };
  const g0 = goal(monde, 1);
  assert.equal(g0.avancement, 0);
  couper({ x0: 80.5, y0: 55, x1: 80.5, y1: 59 });
  assert.deepEqual([monde.etatJ2.brecheE, monde.etatJ2.brecheC], [1, 0], 'entaille dans le rectangle : E');
  const g1 = goal(monde, 1);
  proche(g1.avancement - g0.avancement, 0.1, 'la première entaille de la brèche : +0,1');
  assert.equal(g1.progres - g0.progres, 100);
  libre(); couper({ x0: 80.5, y0: 55, x1: 80.5, y1: 59 });
  assert.deepEqual([monde.etatJ2.brecheE, monde.etatJ2.brecheC], [1, 1], 'second coup : C');
  assert.ok(b.n < 66, 'le second coup ôte des cellules');
  assert.ok(1 - b.n / 66 < 0.1, `1 − c_A/c_A0 = ${1 - b.n / 66} reste sous 0,1`);
  assert.ok(b.humeur[0] <= 0, 'H_A ≤ 0');
  const g2 = goal(monde, 1);
  proche(g2.avancement - g1.avancement, 0.1, 'le second coup sur l\'arête entaillée de la brèche : +0,1');
  assert.equal(g2.progres - g1.progres, 100);
});

// Décision 176 (§ 0.58 du J3). Le Scripté, graine 5 : Azur à la merci du joueur au tic 3 781, son cœur meurt de faim au tic 3 811, avant le choix. Ses 111
// cellules restent, déliées de tout cœur, et la partie se perd au temps, 2 200 tics plus tard, 289 cellules contre 42. Le joueur, lui, perd dès que
// son dernier cœur meurt. Mutations : tools/sondes/mutations-171.mjs, F1 à F4.
test('décision 176 : une rivale sans cœur vivant est vaincue, comme le joueur sans cœur perd ; un relais ou le cœur provisoire qui lui reste la garde en jeu', () => {
  const jouer = (n = 12) => { for (let t = 0; t < n; t++) { avancer(monde); monde.evenements.length = 0; } return monde.etat.lieu.issue; };
  let { monde, b, ix } = sceneA();
  assert.equal(jouer().etat, 'enCours', 'témoin : son cœur bat');
  mourir(monde, b, b.etat.coeurs[0].cellule);
  assert.ok(b.n > 20 && !b.etat.coeurs.some(c => c.cellule >= 0), 'elle garde ses cellules, plus aucun cœur');
  assert.deepEqual([jouer().etat, monde.etat.lieu.issue.cause], ['gagne', 'objectif']);
  for (const provisoire of [0, 1]) {
    ({ monde, b, ix } = sceneA());
    b.etat.coeurs.push(nouveauCoeur(monde.K, ix(15, 7), 0, provisoire)); monde.tissu[ix(15, 7)] = 1;
    mourir(monde, b, ix(11, 7));
    assert.equal(b.etat.coeurs.filter(c => c.cellule >= 0).length, 1, `provisoire ${provisoire} : il lui en reste un`);
    assert.equal(jouer().etat, 'enCours');
  }
});

test('goal() : rivale — E et C remis à 0 à l\'entrée du lieu et par [Rejouer], jamais dans le lieu', () => {
  const d = lire('contact');
  const m1 = chargerLieu(d, { graine: 1 });
  assert.deepEqual([m1.etatJ2.brecheE, m1.etatJ2.brecheC], [0, 0], 'au chargement');
  assert.equal(goal(m1, 1).avancement, 0, 'avancement 0 au tic 0');
  m1.etatJ2.brecheE = 1; m1.etatJ2.brecheC = 1;
  for (let t = 0; t < 40; t++) { avancer(m1); m1.evenements.length = 0; }
  assert.deepEqual([m1.etatJ2.brecheE, m1.etatJ2.brecheC], [1, 1], 'jamais remis à 0 dans le lieu');
  // l'entrée du lieu (installerLieu) les remet à 0, même sur un monde qui les portait
  const { monde: m2 } = sceneA({ objectif: null });
  m2.etatJ2.brecheE = 1; m2.etatJ2.brecheC = 1;
  installerLieu(m2, { nom: 'contact', fin: 7200, objectif: RIVALE });
  assert.deepEqual([m2.etatJ2.brecheE, m2.etatJ2.brecheC], [0, 0], 'installerLieu');
  // [Rejouer] : une partie neuve du même lieu
  const P = creerPartie(d, { graine: 1 });
  assert.deepEqual([mondeDe(P).etatJ2.brecheE, mondeDe(P).etatJ2.brecheC], [0, 0], '[Rejouer]');
});

test('goal() : relie (objectif 2), tenir (objectif 4), ouvrage (objectif 5) et duel (6, scène duelMiroir) sur états fabriqués', () => {
  // relie : 0,25 si F3 est tenu avant la première fenêtre passée, 0,5 + 0,25 si tenu après
  const r = sceneRelie();
  assert.deepEqual({ ...goal(r.monde, 1) }, { id: 2, avancement: 0.25, progres: 250, cible: 1000 }, 'F3 tenu avant la première fenêtre');
  r.monde.tic = 3720;
  assert.deepEqual({ ...goal(r.monde, 1) }, { id: 2, avancement: 0.75, progres: 750, cible: 1000 }, 'première fenêtre passée, F3 tenu');
  lacher(r);
  assert.deepEqual({ ...goal(r.monde, 1) }, { id: 2, avancement: 0.5, progres: 500, cible: 1000 }, 'première fenêtre passée, F3 lâché');
  r.monde.tic = 100;
  assert.equal(goal(r.monde, 1).avancement, 0, 'avant, F3 lâché');
  // tenir : 1 − d/d0
  const t = sceneTenir();
  assert.equal(t.monde.etat.lieu.etatObjectif.d0, 42 * 5, 'd0 : 42 cellules (chanfrein 5-7)');
  assert.deepEqual({ ...goal(t.monde, 1) }, { id: 4, avancement: 0, progres: 0, cible: 1000 });
  for (let x = 9; x <= 29; x++) naitre(t.monde, t.a, t.ix(x, 10), 1);
  proche(goal(t.monde, 1).avancement, 0.5, 'à 21 cellules sur 42');
  assert.equal(goal(t.monde, 1).progres, 500);
  // ouvrage : 0,5 × pôles reliés/pôles + 0,25·[Fragilité ≤ 0,5] + 0,25·[Longueur ≤ L*]
  const o = sceneOuvrage();
  const S = o.S, cas = [
    [9, 0.4, 3.2, 1], [6, 0.4, 3.2, 0.5 * 6 / 9 + 0.5], [9, 0.6, 3.2, 0.75], [9, 0.5, 3.5, 1], [9, 0.4, 3.6, 0.75],
    [0, -1, -1, 0], [3, -1, 3.0, 0.5 / 3 + 0.25], [9, 0.50000001, 3.50000001, 0.5],
  ];
  for (const [rel, fr, lg, att] of cas) {
    S[E_TB + M.gisementsRelies] = rel; S[E_TB + M.fragilite] = fr; S[E_TB + M.longueur] = lg;
    const g = goal(o.monde, 1);
    proche(g.avancement, att, `ouvrage (${rel}, ${fr}, ${lg})`);
    assert.equal(g.id, 5); assert.equal(g.cible, 1000); assert.equal(g.progres, Math.floor(1000 * att + 1e-9));
  }
  S[E_INIT] = 0;
  assert.equal(goal(o.monde, 1).avancement, 0, 'avant la première passe des structures');
  // duel : Σ m de o / (Σ m de o + Σ m de l'adversaire)
  const { monde, a, b, ix } = sceneA({ objectif: null });
  const somme = org => { let s = 0; for (let k = 0; k < org.n; k++) s += monde.m[org.liste[k]]; return s; };
  for (let y = 5; y <= 9; y++) monde.m[ix(3, y)] = 3;
  const g = goal(monde, 1, { type: 'duel' });
  proche(g.avancement, somme(a) / (somme(a) + somme(b)), 'duel, organisme 1');
  proche(goal(monde, 2, { type: 'duel' }).avancement, somme(b) / (somme(a) + somme(b)), 'duel, organisme 2');
  assert.equal(g.id, 6);
  sansCellules(monde, b);
  assert.equal(goal(monde, 1, { type: 'duel' }).avancement, 1, 'l\'adversaire n\'a plus de cellule');
});

// ------------------------------------------------------------------------------------------------- relie : le Détour

/**
 * Un Détour fabriqué : maille 40 × 20, un gisement (numéro 0 du lieu, 1 du monde) en (12, 10), rayon 2, sous un corps du
 * joueur de x 3 à 14, y 7 à 13, cœur en (4, 10) ; objectif relie, fenêtres [3 600, 3 719] et [5 400, 5 519], fin 5 520.
 */
function sceneRelie() {
  const W = 40, H = 20, monde = creerMonde({ largeur: W, hauteur: H, graine: 3 });
  installerRegles(monde, { structures: false }); monde.etat.acte = 1;
  poserGisement(monde, { k: 0, x: 12, y: 10, rayon: 2, quantite: 400, richesse: 1.5, odorat: 6 });
  const a = creerCorps(monde, { nom: 'joueur', joueur: true, surcharges: { gExploratrice: 0 } });
  const ix = (x, y) => y * W + x;
  for (let y = 7; y <= 13; y++) for (let x = 3; x <= 14; x++) { const i = ix(x, y); naitre(monde, a, i, 1); monde.phi[0][i] = 0.5; monde.provision[0][i] = 0.2; }
  placerCoeur(monde, a, ix(4, 10));
  installerLieu(monde, { nom: 'detour', fin: 5520, objectif: { type: 'relie', gisement: 0, prelevements: [3599, 5399], duree: 120 } });
  return { monde, a, ix };
}
// lâche F3 : toutes les cellules du joueur en x ≥ 9 meurent
function lacher(r) { for (let k = r.a.n - 1; k >= 0; k--) { const i = r.a.liste[k]; if (i % r.monde.L >= 9) mourir(r.monde, r.a, i); } }
const jusqua = (monde, t) => { while (monde.tic < t) { avancer(monde); } };

test('relie (Le détour) : F3 tenu à chaque évaluation des deux fenêtres — victoire à l\'évaluation du tic 5 510, pas avant ; l\'avancement suit les fenêtres', () => {
  const r = sceneRelie(), { monde } = r;
  monde.tic = 3590;
  jusqua(monde, 3600);
  assert.equal(monde.etat.lieu.etatObjectif.progres, 250, 'avant la première fenêtre, F3 tenu : 0,25');
  jusqua(monde, 3711);
  assert.equal(monde.etat.lieu.issue.etat, 'enCours');
  assert.equal(monde.etat.lieu.etatObjectif.progres, 750, 'la dernière évaluation de la première fenêtre (3 710) passée : 0,5 + 0,25');
  monde.tic = 5390;
  jusqua(monde, 5510);
  assert.equal(monde.etat.lieu.issue.etat, 'enCours', 'à 5 500, pas encore');
  assert.equal(evs(monde, 'lieuGagne').length, 0);
  avancer(monde);   // le tic 5 510
  const L = monde.etat.lieu;
  assert.deepEqual([L.issue.etat, L.issue.tic, L.issue.cause], ['gagne', 5510, 'objectif']);
  assert.deepEqual(evs(monde, 'lieuGagne').map(e => e.tic), [5510]);
  assert.deepEqual({ ...goal(monde, 1) }, { id: 2, avancement: 1, progres: 1000, cible: 1000 }, '1 à la victoire');
});

test('relie (Le détour) : défaite cause 4 (objectif manqué) au premier manque dans une fenêtre, au tic de l\'évaluation ; aucun manque hors des fenêtres', () => {
  // F3 lâché avant la première fenêtre : rien à 3 590, défaite à l'évaluation de 3 600
  const r = sceneRelie(), { monde } = r;
  monde.tic = 3590; lacher(r);
  avancer(monde);
  assert.equal(monde.etat.lieu.issue.etat, 'enCours', 'hors fenêtre : pas de défaite');
  jusqua(monde, 3601);
  const L = monde.etat.lieu;
  assert.deepEqual([L.issue.etat, L.issue.tic, L.issue.cause], ['perdu', 3600, 'objectifManque']);
  assert.deepEqual(evs(monde, 'lieuPerdu').map(e => [e.tic, e.cause]), [[3600, 'objectifManque']]);
  monde.evenements.length = 0;
  jusqua(monde, 3700);
  assert.equal(evs(monde, 'lieuPerdu').length + evs(monde, 'lieuGagne').length, 0, 'rien après l\'issue');
  // au milieu de la fenêtre : défaite à l'évaluation qui suit le manque (3 650)
  const s = sceneRelie();
  s.monde.tic = 3600; jusqua(s.monde, 3650);
  assert.equal(s.monde.etat.lieu.issue.etat, 'enCours');
  lacher(s); avancer(s.monde);
  assert.deepEqual([s.monde.etat.lieu.issue.tic, s.monde.etat.lieu.issue.cause], [3650, 'objectifManque']);
  // entre les deux fenêtres : F3 lâché, aucune défaite
  const u = sceneRelie();
  u.monde.tic = 3720; lacher(u);
  jusqua(u.monde, 3800);
  assert.equal(u.monde.etat.lieu.issue.etat, 'enCours');
  assert.equal(u.monde.etat.lieu.etatObjectif.progres, 500);
});

// ------------------------------------------------------------------------------------------------- tenir : La lampe

/** Une lampe fabriquée : maille 60 × 20, le flocon d'en face (numéro 0 du lieu) en (50, 10), corps de x 3 à 8, y 8 à 12. */
function sceneTenir({ murs = [], apres } = {}) {
  const W = 60, H = 20, monde = creerMonde({ largeur: W, hauteur: H, graine: 4 });
  installerRegles(monde, { structures: false }); monde.etat.acte = 1;
  const ix = (x, y) => y * W + x;
  for (const [x, y] of murs) monde.mur[ix(x, y)] = 1;
  poserGisement(monde, { k: 0, x: 50, y: 10, rayon: 2, quantite: 400, richesse: 2, odorat: 6 });
  const a = creerCorps(monde, { nom: 'joueur', joueur: true, surcharges: { gExploratrice: 0 } });
  for (let y = 8; y <= 12; y++) for (let x = 3; x <= 8; x++) { const i = ix(x, y); naitre(monde, a, i, 1); monde.phi[0][i] = 0.5; monde.provision[0][i] = 0.2; }
  placerCoeur(monde, a, ix(4, 10));
  installerLieu(monde, { nom: 'lampe', fin: 7200, objectif: { type: 'tenir', gisement: 0, ...(apres === undefined ? {} : { apres }) } });
  return { monde, a, ix };
}

// distance de référence (chanfrein 5-7, murs bloquants, pas diagonal fermé par un coin de mur), écrite ici à part
function chanfrein(monde, sources, cible) {
  const { L, N, mur } = monde, d = new Float64Array(N).fill(Infinity), fait = new Uint8Array(N);
  for (const s of sources) d[s] = 0;
  for (;;) {
    let i = -1; for (let k = 0; k < N; k++) if (!fait[k] && d[k] < Infinity && (i < 0 || d[k] < d[i])) i = k;
    if (i < 0 || i === cible) return d[cible];
    fait[i] = 1;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const j = i + dy * L + dx; if (mur[j]) continue;
      if (dx !== 0 && dy !== 0 && (mur[i + dx] || mur[i + dy * L])) continue;
      const c = d[i] + (dx !== 0 && dy !== 0 ? 7 : 5); if (c < d[j]) d[j] = c;
    }
  }
}

test('tenir (La lampe) : avancement 1 − d/d0, d la distance (chanfrein, murs qui contournent) du joueur au centre du flocon ; victoire si le flocon est tenu à une évaluation', () => {
  // avec un mur percé en haut : la distance contourne
  const murs = []; for (let y = 3; y <= 18; y++) murs.push([20, y]);
  const t = sceneTenir({ murs });
  const sources = []; for (let k = 0; k < t.a.n; k++) sources.push(t.a.liste[k]);
  const ref = chanfrein(t.monde, sources, t.ix(50, 10));
  assert.ok(ref > 42 * 5, 'le mur allonge le chemin');
  assert.equal(t.monde.etat.lieu.etatObjectif.d0, ref, 'd0 : la distance du chanfrein qui contourne le mur');
  // victoire (sans mur) : un cordon jusqu'au flocon, puis le flocon couvert
  const u = sceneTenir();
  for (let x = 9; x <= 48; x++) naitre(u.monde, u.a, u.ix(x, 10), 1);
  avancer(u.monde);
  assert.equal(u.monde.etat.lieu.issue.etat, 'enCours', 'deux cellules sur le flocon ne le tiennent pas');
  for (let y = 8; y <= 12; y++) for (let x = 48; x <= 52; x++) { const i = u.ix(x, y); if (!u.monde.proprio[i]) naitre(u.monde, u.a, i, 1); }
  while (u.monde.tic % 10 !== 0) avancer(u.monde);
  const tic = u.monde.tic;
  avancer(u.monde);
  const L = u.monde.etat.lieu;
  assert.deepEqual([L.issue.etat, L.issue.tic, L.issue.cause], ['gagne', tic, 'objectif']);
  assert.equal(goal(u.monde, 1).avancement, 1);
});

// Décision 88 (c) : à La lampe, l'objectif tenir porte `apres` (4 200, la fin de la première lampe) : le flocon tenu avant
// ne gagne pas ; la victoire tombe à la première évaluation tenue à partir de ce tic.
test('décision 88 (c) : tenir avec apres — le flocon tenu avant le tic apres ne gagne pas ; la victoire tombe à la première évaluation tenue à partir de apres', () => {
  const u = sceneTenir({ apres: 60 });
  assert.equal(u.monde.etat.lieu.objectif.apres, 60, 'apres déclaré');
  for (let x = 9; x <= 48; x++) naitre(u.monde, u.a, u.ix(x, 10), 1);
  for (let y = 8; y <= 12; y++) for (let x = 48; x <= 52; x++) { const i = u.ix(x, y); if (!u.monde.proprio[i]) naitre(u.monde, u.a, i, 1); }
  while (u.monde.tic < 50) { avancer(u.monde); assert.equal(u.monde.etat.lieu.issue.etat, 'enCours', `tenu au tic ${u.monde.tic}, avant apres`); }
  while (u.monde.etat.lieu.issue.etat === 'enCours' && u.monde.tic < 80) avancer(u.monde);
  const L = u.monde.etat.lieu;
  assert.deepEqual([L.issue.etat, L.issue.tic, L.issue.cause], ['gagne', 60, 'objectif']);
  assert.ok(goal(u.monde, 1).avancement === 1);
  // sans apres : la règle d'avant (la victoire à la première évaluation tenue)
  const v = sceneTenir();
  assert.equal(v.monde.etat.lieu.objectif.apres, undefined);
});

// ------------------------------------------------------------------------------------- ouvrage : place de référence

/** Un monde fabriqué pour l'ouvrage : scène A sans Azur, état des structures fabriqué (première passe faite). */
function sceneOuvrage() {
  const W = 30, H = 15, monde = creerMonde({ largeur: W, hauteur: H, graine: 5 });
  installerRegles(monde, { structures: false }); monde.etat.acte = 1;
  poserGisement(monde, { k: 0, x: 6, y: 7, rayon: 2, quantite: 2000, richesse: 2, odorat: 6 });   // (de quoi vivre 3 600 tics)
  const a = creerCorps(monde, { nom: 'joueur', joueur: true, surcharges: { gExploratrice: 0 } });
  const ix = (x, y) => y * W + x;
  for (let y = 5; y <= 9; y++) for (let x = 3; x <= 9; x++) { const i = ix(x, y); naitre(monde, a, i, 1); monde.phi[0][i] = 0.5; monde.provision[0][i] = 0.2; }
  placerCoeur(monde, a, ix(4, 7));
  const S = new Float64Array(E_TB + MESURES.length + 8);
  S[E_INIT] = 1; S[E_TB + M.gisementsRelies] = 9; S[E_TB + M.fragilite] = 0.4; S[E_TB + M.longueur] = 3.2;
  a.structEtat = S;
  installerLieu(monde, { nom: 'reference', fin: null, objectif: { type: 'ouvrage', n: 9 } });
  return { monde, a, S };
}

test('ouvrage (place de référence) : victoire quand les trois tiennent à chaque évaluation d\'une ronde entière (1 800 tics) ; une ronde manquée repousse à la suivante', () => {
  const o = sceneOuvrage();
  jusqua(o.monde, 1790);
  assert.equal(o.monde.etat.lieu.issue.etat, 'enCours', 'avant la dernière évaluation de la ronde');
  avancer(o.monde);
  assert.deepEqual([o.monde.etat.lieu.issue.etat, o.monde.etat.lieu.issue.tic], ['gagne', 1790]);
  // une évaluation manquée au tic 900 : la ronde 1 ne compte pas, la ronde 2 gagne
  const p = sceneOuvrage();
  jusqua(p.monde, 900);
  p.S[E_TB + M.fragilite] = 0.7; avancer(p.monde); p.S[E_TB + M.fragilite] = 0.4;
  jusqua(p.monde, 1800);
  assert.equal(p.monde.etat.lieu.issue.etat, 'enCours', 'la ronde 1 a manqué une évaluation');
  jusqua(p.monde, 3591);
  assert.deepEqual([p.monde.etat.lieu.issue.etat, p.monde.etat.lieu.issue.tic], ['gagne', 3590]);
});

// ------------------------------------------------------------------------------- rivale : Premier contact, victoires

test('rivale (Premier contact) : victoire par extinction d\'Azur à l\'évaluation suivante ; Dévorer y mène', () => {
  const { monde, b } = sceneA();
  while (monde.tic < 13) avancer(monde);
  sansCellules(monde, b);
  assert.equal(b.n, 0);
  while (monde.tic < 20) avancer(monde);
  assert.equal(monde.etat.lieu.issue.etat, 'enCours', 'pas d\'évaluation avant le tic 20');
  avancer(monde);
  assert.deepEqual([monde.etat.lieu.issue.etat, monde.etat.lieu.issue.tic], ['gagne', 20]);
  assert.deepEqual(evs(monde, 'lieuGagne').map(e => e.tic), [20]);
  // Dévorer (le joueur tient le cœur d'Azur à merci)
  const s = sceneA();
  while (s.monde.tic < 33) avancer(s.monde);
  ligneMerci(s.monde, 6, 500);
  soumettre(s.monde, { type: 'traiter', org: 1, cible: 2, acte: 'devorer' });
  jusqua(s.monde, 41);
  assert.equal(s.b.n, 0);
  assert.deepEqual([s.monde.etat.lieu.issue.etat, s.monde.etat.lieu.issue.tic], ['gagne', 40]);
});

test('rivale (Premier contact) : victoire par la merci — epargnee posé, victoire à l\'évaluation suivante, même quand l\'Humeur retombe sous +3', () => {
  const { monde, b } = sceneA();
  while (monde.tic < 21) avancer(monde);
  b.etatJ2.epargnee = true; b.humeur[0] = 1;
  jusqua(monde, 30);
  assert.equal(monde.etat.lieu.issue.etat, 'enCours');
  avancer(monde);
  assert.deepEqual([monde.etat.lieu.issue.etat, monde.etat.lieu.issue.tic, monde.etat.lieu.issue.cause], ['gagne', 30, 'objectif']);
  assert.ok(b.n > 0, 'Azur vit');
  // sans epargnee ni extinction, aucune victoire à la fin datée : défaite (refondu, décision 262 : ses cœurs au front, elle est à ta merci à 0:00, et la fin attend que la merci se referme ; forme d'avant : perdu au tic 119)
  const s = sceneA({ fin: 120 });
  s.b.humeur[0] = 5;
  jusqua(s.monde, 120); assert.equal(s.monde.etat.lieu.issue.etat, 'enCours');
  jusqua(s.monde, 120 + 180);
  assert.deepEqual([s.monde.etat.lieu.issue.etat, s.monde.etat.lieu.issue.cause], ['perdu', 'finDatee']);
});

test('J2-10 d : Épargner exécuté au tic ≡ 52 (mod 60), plus de 20 cellules du joueur à 6 cellules au plus du squelette d\'Azur : victoire à l\'évaluation du tic ≡ 0 suivant (le chevauchement fait passer H_A de +3 à +2 à la fin du pouls)', () => {
  const { monde, a, b } = sceneA();
  // le squelette d'Azur : toutes ses cellules (masque des veines fabriqué, comme dans tests/traiter.test.mjs)
  monde.masqueVeine = new Uint8Array(monde.N);
  for (let k = 0; k < b.n; k++) monde.masqueVeine[b.liste[k]] = 1;
  let pres = 0;
  for (let k = 0; k < a.n; k++) {
    const i = a.liste[k], x = i % monde.L, y = (i / monde.L) | 0;
    let dmin = Infinity; for (let q = 0; q < b.n; q++) { const j = b.liste[q]; dmin = Math.min(dmin, Math.max(Math.abs(j % monde.L - x), Math.abs(((j / monde.L) | 0) - y))); }
    if (dmin <= 6) pres++;
  }
  assert.ok(pres > 20, `${pres} cellules du joueur à 6 cellules au plus d'Azur`);
  const M0 = matiere(monde, 0);
  while (monde.tic < 52) avancer(monde);
  ligneMerci(monde, 6, 1000);
  b.humeur[0] = 0;
  soumettre(monde, { type: 'traiter', org: 1, cible: 2, acte: 'epargner' });
  avancer(monde);   // le tic 52
  assert.equal(b.etatJ2.epargnee, true);
  assert.equal(b.humeur[0], 3);
  assert.equal(monde.etat.lieu.issue.etat, 'enCours', 'pas d\'évaluation au tic 52');
  while (monde.tic < 60) avancer(monde);   // jusqu'à la fin du pouls (tic 59) comprise
  assert.equal(b.humeur[0], 2, 'le chevauchement : H_A passe de +3 à +2 à la fin du pouls');
  assert.equal(monde.etat.lieu.issue.etat, 'enCours');
  avancer(monde);   // le tic ≡ 0 suivant
  const L = monde.etat.lieu;
  assert.deepEqual([L.issue.etat, L.issue.tic, L.issue.cause], ['gagne', 60, 'objectif'], 'victoire à l\'évaluation du tic 60');
  assert.deepEqual(evs(monde, 'lieuGagne').map(e => e.tic), [60]);
  assert.equal(b.humeur[0], 2, 'la victoire lit epargnee, non l\'Humeur');
  assert.ok(Math.abs(matiere(monde, 0) - M0) <= 1e-12 * Math.abs(M0), 'matière à 1e-12');
});

// ------------------------------------------------------------------------------------------- estimerAvancement

test('estimerAvancement : flocons, ouvrage et duel — un Appel de gisement à portée en H pouls (v = 3 cellules par pouls) ; Dévorer au duel', () => {
  // flocons : n = 2, un flocon tenu (sous le corps), un autre à 12 cellules du corps
  const W = 40, H = 20, monde = creerMonde({ largeur: W, hauteur: H, graine: 6 });
  installerRegles(monde, { structures: false }); monde.etat.acte = 1;
  poserGisement(monde, { k: 0, x: 6, y: 10, rayon: 2, quantite: 200, richesse: 1.5, odorat: 6 });
  poserGisement(monde, { k: 0, x: 23, y: 10, rayon: 2, quantite: 200, richesse: 1.5, odorat: 6 });
  const a = creerCorps(monde, { nom: 'joueur', joueur: true, surcharges: { gExploratrice: 0 } });
  const ix = (x, y) => y * W + x;
  for (let y = 7; y <= 13; y++) for (let x = 3; x <= 9; x++) naitre(monde, a, ix(x, y), 1);
  placerCoeur(monde, a, ix(4, 10));
  installerLieu(monde, { nom: 'eveil', fin: 4800, objectif: { type: 'flocons', n: 2, exclus: [] } });
  avancer(monde);
  assert.equal(goal(monde, 1).avancement, 0.5);
  const L = monde.etat.lieu, appel = { type: 'appeler', org: 1, x: 23, y: 10, typeAppel: 'gisement' };
  assert.equal(estimerAvancement(L, monde, null, 10), 0.5, 'ne rien faire');
  assert.equal(estimerAvancement(L, monde, appel, 10), 1, 'à 14 cellules du corps : atteint en 10 pouls (14/3 ≤ 10)');
  assert.equal(estimerAvancement(L, monde, appel, 1), 0.5, 'pas en 1 pouls (14/3 > 1)');
  // ouvrage : un pôle de plus s'il est atteint dans l'horizon
  const o = sceneOuvrage();
  o.S[E_TB + M.gisementsRelies] = 6;
  proche(estimerAvancement(o.monde.etat.lieu, o.monde, null, 10), goal(o.monde, 1).avancement, 'ouvrage, rien');
  // duel
  const s = sceneA({ objectif: null });
  ligneMerci(s.monde, 6, 500);
  const duel = { objectif: { type: 'duel' } };
  proche(estimerAvancement(duel, s.monde, null, 10), goal(s.monde, 1, { type: 'duel' }).avancement, 'duel, rien');
  assert.equal(estimerAvancement(duel, s.monde, { type: 'traiter', org: 1, cible: 2, acte: 'devorer' }, 1), 1, 'Dévorer l\'adversaire à merci');
});

test('estimerAvancement : rivale — l\'entaille de la brèche lève E, le coup suivant sur l\'arête entaillée lève C (chute d\'un pont entaillé au coup suivant) ; Épargner ou Dévorer à merci : 1 ; une Morsure sur une voisine du cœur compte la merci', () => {
  const W = 100, H = 70, monde = creerMonde({ largeur: W, hauteur: H, graine: 1 });
  installerRegles(monde, { structures: false }); monde.etat.acte = 1;
  const a = creerCorps(monde, { nom: 'joueur', joueur: true }), b = creerCorps(monde, { nom: 'azur' });
  b.etatJ2.souche = 2;
  const ix = (x, y) => y * W + x;
  for (const [x, y] of [[60, 40], [80, 54], [70, 54], [61, 40], [62, 40], [63, 40]]) naitre(monde, a, ix(x, y), 1);
  placerCoeur(monde, a, ix(60, 40));
  for (let x = 30; x <= 95; x++) naitre(monde, b, ix(x, 57), 1);
  placerCoeur(monde, b, ix(95, 57));
  monde.etatJ2.lieu.breche = { ...BRECHE };
  monde.D[4 * ix(80, 57)] = 2000;
  installerLieu(monde, { nom: 'contact', fin: 7200, objectif: RIVALE });
  const L = monde.etat.lieu, coup = { type: 'couper', org: 1, cible: 2, x0: 80.5, y0: 55, x1: 80.5, y1: 59 };
  const avant = JSON.stringify(instantane(monde));
  proche(estimerAvancement(L, monde, null, 10), 0, 'rien');
  proche(estimerAvancement(L, monde, coup, 1), 0.1, 'le coup entaille l\'arête épaisse de la brèche : E');
  assert.equal(JSON.stringify(instantane(monde)), avant, 'l\'estimation ne change pas le monde');
  monde.executeurs.couper(monde, { ...coup });
  for (const x of a.etat.jetons) x.etat = LIBRE;
  proche(estimerAvancement(L, monde, null, 10), 0.1, 'E levé, rien de plus');
  // Refondé (décision 86 b, le siège) : avant, 0,2 (E et C seuls) ; désormais la brèche coupée et Azur sur aucun gisement
  // nourri vu du joueur (cette scène n'a aucun gisement), m compte 6 : 0,1 + 0,1 + 0,6. Le cas nourri : l'essai de la
  // décision 86 (b) ci-dessous.
  proche(estimerAvancement(L, monde, coup, 1), 0.8, 'le coup suivant coupe l\'arête entaillée : C, et Azur assiégée : m = 6');
  // une coupe hors de la brèche ne lève rien
  proche(estimerAvancement(L, monde, { ...coup, x0: 60.5, x1: 60.5 }, 1), 0.1, 'hors de la brèche');
  // traiter à merci
  ligneMerci(monde, 6, 500);
  assert.equal(estimerAvancement(L, monde, { type: 'traiter', org: 1, cible: 2, acte: 'epargner' }, 1), 1, 'Épargner');
  assert.equal(estimerAvancement(L, monde, { type: 'traiter', org: 1, cible: 2, acte: 'devorer' }, 1), 1, 'Dévorer');
  // Morsure : sur la voisine du cœur d'Azur (94, 57), le compte de merci monte de 6 par pouls (borné à 6) ; ailleurs, non
  ligneMerci(monde, 0);
  const base = estimerAvancement(L, monde, null, 1);
  proche(estimerAvancement(L, monde, { type: 'mordre', org: 1, cible: 2, x: 94, y: 57 }, 1), Math.max(base, 0.1 + 0.6), 'Morsure d\'une voisine du cœur');
  proche(estimerAvancement(L, monde, { type: 'mordre', org: 1, cible: 2, x: 40, y: 57 }, 1), base, 'Morsure loin du cœur');
});

test('décision 86 (b) : estimerAvancement, rivale — la brèche coupée (posée ou prévue), m compte 6 si aucune cellule d\'Azur révélée au joueur n\'est sur un gisement nourri ; une cellule cachée compte pour non nourrie', () => {
  const W = 100, H = 70, monde = creerMonde({ largeur: W, hauteur: H, graine: 1 });
  installerRegles(monde, { structures: false }); monde.etat.acte = 1;
  const a = creerCorps(monde, { nom: 'joueur', joueur: true }), b = creerCorps(monde, { nom: 'azur' });
  b.etatJ2.souche = 2;
  const ix = (x, y) => y * W + x;
  for (const [x, y] of [[60, 40], [61, 40], [62, 40]]) naitre(monde, a, ix(x, y), 1);
  placerCoeur(monde, a, ix(60, 40));
  poserGisement(monde, { k: 0, x: 40, y: 57, rayon: 0, quantite: 100 });
  for (let x = 30; x <= 95; x++) naitre(monde, b, ix(x, 57), 1);
  placerCoeur(monde, b, ix(95, 57));
  monde.etatJ2.lieu.breche = { ...BRECHE };
  installerLieu(monde, { nom: 'contact', fin: 7200, objectif: RIVALE });
  const L = monde.etat.lieu;
  proche(estimerAvancement(L, monde, null, 1), 0, 'C à 0 : rien');
  monde.etatJ2.brecheC = 1;
  // la cellule (40, 57), sur le gisement nourri, cachée au joueur : comptée non nourrie
  proche(estimerAvancement(L, monde, null, 1), 0.7, 'C et m = 6');
  // révélée : Azur se nourrit, m reste 0
  a.revele[ix(40, 57)] = 1;
  proche(estimerAvancement(L, monde, null, 1), 0.1, 'C seul : Azur nourrie');
  // le gisement vidé : assiégée
  monde.reserve[0][ix(40, 57)] = 0;
  proche(estimerAvancement(L, monde, null, 1), 0.7, 'gisement vide : m = 6');
});

test('estimerAvancement : relie — le prélèvement annoncé du scalpel sur la zone qui porte le seul lien de F3 fait manquer la fenêtre (0) ; sans annonce, l\'avancement suit les fenêtres', () => {
  // un corps en haltère : le cœur à gauche, F3 à droite, reliés par un cordon d'une cellule (y = 10, x de 8 à 10)
  const W = 40, H = 20, monde = creerMonde({ largeur: W, hauteur: H, graine: 3 });
  installerRegles(monde, { structures: false }); monde.etat.acte = 1;
  poserGisement(monde, { k: 0, x: 14, y: 10, rayon: 2, quantite: 400, richesse: 1.5, odorat: 6 });
  const a = creerCorps(monde, { nom: 'joueur', joueur: true, surcharges: { gExploratrice: 0 } });
  const ix = (x, y) => y * W + x;
  for (let y = 7; y <= 13; y++) for (let x = 3; x <= 7; x++) naitre(monde, a, ix(x, y), 1);
  for (let x = 8; x <= 10; x++) naitre(monde, a, ix(x, 10), 1);
  for (let y = 7; y <= 13; y++) for (let x = 11; x <= 17; x++) naitre(monde, a, ix(x, y), 1);
  placerCoeur(monde, a, ix(4, 10));
  installerLieu(monde, { nom: 'detour', fin: 5520, objectif: { type: 'relie', gisement: 0, prelevements: [3599, 5399], duree: 120 } });
  monde.tic = 3530;
  const L = monde.etat.lieu;
  assert.equal(estimerAvancement(L, monde, null, 1), 0.25, 'à H = 1, avant la fenêtre');
  assert.equal(estimerAvancement(L, monde, null, 10), 0.75, 'à H = 10, la première fenêtre passée, F3 tenu');
  // l'annonce du scalpel : la zone sur le cordon, prélèvement à 3 599
  const an = monde.etatJ2.observateur.annonces[0];
  Object.assign(an, { genre: 1, tAnnonce: 1799, tEffet: 3599, fin: 3599, cible: 1, cx: 9, cy: 10, n: 3, c0: ix(8, 10), c1: ix(9, 10), c2: ix(10, 10), etat: 0 });
  assert.equal(estimerAvancement(L, monde, null, 10), 0, 'le cordon prélevé : F3 n\'est plus relié dans la fenêtre, défaite');
  assert.equal(estimerAvancement(L, monde, null, 1), 0.25, 'le prélèvement est hors de l\'horizon d\'un pouls');
  // la même zone hors du seul lien (dans le gros du corps) ne change rien
  Object.assign(an, { c0: ix(5, 8), c1: ix(5, 9), c2: ix(5, 11) });
  assert.equal(estimerAvancement(L, monde, null, 10), 0.75);
});

/** Le Détour de la décision 87 (b) : fenêtres de 900 tics, au moins une évaluation tenue par fenêtre ; fin 6 300. */
function sceneUne() {
  const r = sceneRelie();
  installerLieu(r.monde, { nom: 'detour', fin: 6300, objectif: { type: 'relie', gisement: 0, prelevements: [3599, 5399], duree: 900, une: true } });
  return r;
}

test('relie, décision 87 (b) : une — une fenêtre est tenue par une seule évaluation tenue ; défaite à sa dernière évaluation si aucune ; victoire à la dernière de la dernière (6 290)', () => {
  // tenu à 3 600 seulement : la première fenêtre est tenue, rien ne tombe à 4 490 ; la seconde, jamais tenue, perd à 6 290
  const r = sceneUne(), { monde } = r, L = monde.etat.lieu;
  assert.equal(L.etatObjectif.vu, -1, 'aucune fenêtre tenue au départ');
  assert.deepEqual(L.objectif, { type: 'relie', exclus: [], gisement: 0, prelevements: [3599, 5399], duree: 900, une: true }, 'déclaré avec une');
  monde.tic = 3590; jusqua(monde, 3601);
  assert.equal(L.etatObjectif.vu, 0);
  lacher(r);
  monde.tic = 4480; jusqua(monde, 4501);
  assert.equal(L.issue.etat, 'enCours', 'la première fenêtre a eu son évaluation tenue');
  monde.tic = 6280; jusqua(monde, 6290);
  assert.equal(L.issue.etat, 'enCours', 'pas avant la dernière évaluation de la seconde fenêtre');
  avancer(monde);
  assert.deepEqual([L.issue.etat, L.issue.tic, L.issue.cause], ['perdu', 6290, 'objectifManque']);
  // jamais tenu dans la première fenêtre : défaite à 4 490, pas à 3 600
  const r2 = sceneUne(), m2 = r2.monde;
  m2.tic = 3590; lacher(r2); jusqua(m2, 3601);
  assert.equal(m2.etat.lieu.issue.etat, 'enCours', 'un manque seul ne perd pas');
  m2.tic = 4480; jusqua(m2, 4491);
  assert.deepEqual([m2.etat.lieu.issue.etat, m2.etat.lieu.issue.tic], ['perdu', 4490]);
  // tenu partout : victoire à 6 290
  const r3 = sceneUne(), m3 = r3.monde;
  m3.tic = 3590; jusqua(m3, 3601); m3.tic = 5390; jusqua(m3, 5401);
  assert.equal(m3.etat.lieu.etatObjectif.vu, 1);
  m3.tic = 6280; jusqua(m3, 6291);
  assert.deepEqual([m3.etat.lieu.issue.etat, m3.etat.lieu.issue.tic, m3.etat.lieu.issue.cause], ['gagne', 6290, 'objectif']);
  // sans une : la règle d'avant (premier manque dans une fenêtre)
  const r4 = sceneRelie();
  assert.equal(r4.monde.etat.lieu.objectif.une, undefined);
});

test('estimerAvancement : relie, décision 87 — une fenêtre déjà tenue n\'est plus perdue (une) ; un cœur dans la zone annoncée n\'est pas ôté', () => {
  const r = sceneUne(), { monde } = r, L = monde.etat.lieu;
  lacher(r); monde.tic = 3700;
  assert.equal(estimerAvancement(L, monde, null, 20), 0, 'F3 lâché, aucune évaluation tenue : la fenêtre se perd dans l\'horizon');
  L.etatObjectif.vu = 0;
  assert.equal(estimerAvancement(L, monde, null, 20), 0.5, 'la fenêtre tenue plus tôt : passée, F3 non tenu');
  // le cœur dans la zone (règle stricte, scène du cordon) : il n'est pas ôté, F3 reste relié
  const W = 40, m = creerMonde({ largeur: W, hauteur: 20, graine: 3 });
  installerRegles(m, { structures: false }); m.etat.acte = 1;
  poserGisement(m, { k: 0, x: 14, y: 10, rayon: 2, quantite: 400, richesse: 1.5, odorat: 6 });
  const a = creerCorps(m, { nom: 'joueur', joueur: true, surcharges: { gExploratrice: 0 } });
  const ix = (x, y) => y * W + x;
  for (let y = 7; y <= 13; y++) for (let x = 3; x <= 7; x++) naitre(m, a, ix(x, y), 1);
  for (let x = 8; x <= 10; x++) naitre(m, a, ix(x, 10), 1);
  for (let y = 7; y <= 13; y++) for (let x = 11; x <= 17; x++) naitre(m, a, ix(x, y), 1);
  placerCoeur(m, a, ix(4, 10));
  installerLieu(m, { nom: 'detour', fin: 5520, objectif: { type: 'relie', gisement: 0, prelevements: [3599, 5399], duree: 120 } });
  m.tic = 3530;
  const an = m.etatJ2.observateur.annonces[0];
  Object.assign(an, { genre: 1, tAnnonce: 1799, tEffet: 3599, fin: 3599, cible: 1, cx: 4, cy: 9, n: 3, c0: ix(4, 10), c1: ix(4, 9), c2: ix(4, 11), etat: 0 });
  assert.equal(estimerAvancement(m.etat.lieu, m, null, 10), 0.75, 'le cœur reste : F3 relié dans la fenêtre');
});

test('estimerAvancement : tenir — un Appel vers le flocon rapproche le front de v·H cellules (2v sous une Poussée), jamais au-delà de la cible ; la lampe annoncée dans l\'horizon ralentit l\'avance de moitié après son effet', () => {
  const t = sceneTenir(), L = t.monde.etat.lieu;
  const appel = { type: 'appeler', org: 1, x: 30, y: 10, typeAppel: 'etendue' };
  assert.equal(estimerAvancement(L, t.monde, null, 5), 0, 'rien');
  proche(estimerAvancement(L, t.monde, appel, 5), 15 / 42, 'Appel à (30, 10) : 15 cellules en 5 pouls');
  proche(estimerAvancement(L, t.monde, appel, 20), 22 / 42, 'borné à la cible de l\'Appel (à 20 cellules du flocon)');
  const n = soumettreEpingle(t, 30, 10);
  proche(estimerAvancement(L, t.monde, { type: 'pousser', org: 1, epingle: n }, 5), 22 / 42, 'Poussée : 2v, borné à la cible');
  proche(estimerAvancement(L, t.monde, { type: 'pousser', org: 1, epingle: n }, 2), 12 / 42, 'Poussée : 2v sur 2 pouls');
  // la lampe annoncée : effet au tic 120 (2 pouls), l'avance des 3 pouls suivants est réduite de moitié
  const an = t.monde.etatJ2.observateur.annonces[0];
  Object.assign(an, { genre: 2, tAnnonce: 0, tEffet: 120, fin: 720, cible: 3, cx: 4, cy: 10, n: 0, c0: -1, c1: -1, c2: -1, etat: 0 });
  proche(estimerAvancement(L, t.monde, appel, 5), (6 + 4.5) / 42, 'lampe : 2 pouls à v, 3 à v/2');
});
function soumettreEpingle(t, x, y) {
  t.monde.executeurs.appeler(t.monde, { type: 'appeler', org: 1, x, y, typeAppel: 'etendue' });
  const it = t.a.etat.intentions; return it[it.length - 1].n;
}

// ------------------------------------------------------------------------------------- état déclaré, allocation

test('objectifs : l\'état neuf (pic de c_A, d0, série de l\'ouvrage) est déclaré — instantané et restaurer le portent, l\'empreinte le compte ; déterminisme d\'une partie de Premier contact', () => {
  const { monde, b, ix } = sceneA();
  for (let y = 5; y <= 9; y++) naitre(monde, b, ix(17, y), 1);
  avancer(monde);
  const s = instantane(monde), pic = monde.etat.lieu.etatObjectif.pic;
  assert.equal(s.etat.lieu.etatObjectif.pic, pic);
  const e0 = empreinteMonde(monde);
  monde.etat.lieu.etatObjectif.pic = pic + 1;
  assert.notEqual(empreinteMonde(monde), e0, 'l\'empreinte compte le pic');
  restaurer(monde, s);
  assert.equal(monde.etat.lieu.etatObjectif.pic, pic);
  assert.equal(empreinteMonde(monde), e0);
  const t = sceneTenir();
  assert.equal(instantane(t.monde).etat.lieu.etatObjectif.d0, t.monde.etat.lieu.etatObjectif.d0);
  const o = sceneOuvrage();
  jusqua(o.monde, 101);
  assert.equal(instantane(o.monde).etat.lieu.etatObjectif.serie, 11, 'onze évaluations tenues dans la ronde');
  // Premier contact, deux parties et une reprise par instantané
  const d = lire('contact'), p = chargerLieu(d, { graine: 3 }), q = chargerLieu(d, { graine: 3 });
  for (let k = 0; k < 60; k++) { avancer(p); avancer(q); p.evenements.length = 0; q.evenements.length = 0; }
  const r = chargerLieu(d, { graine: 3 }); restaurer(r, instantane(p));
  for (let k = 0; k < 60; k++) { avancer(p); avancer(q); avancer(r); p.evenements.length = 0; q.evenements.length = 0; r.evenements.length = 0; }
  assert.equal(empreinteMonde(p), empreinteMonde(q));
  assert.equal(empreinteMonde(p), empreinteMonde(r));
  assert.deepEqual({ ...goal(p, 1) }, { ...goal(r, 1) });
});

// la sonde d'allocation de tests/alloc-rares.test.mjs (relevé du tas sans allocation, %DisableOptimizationFinalization),
// sur l'étape « objectifs » d'un lieu du J2 : les appels sans événement, après la chauffe, n'allouent rien
const SONDE = nom => `
  const { readFileSync } = await import('node:fs');
  const { creerPartie, avancerPartie, prendreTrame, rendreTrame, mondeDe } = await import('./src/jeu/partie.js');
  const d = JSON.parse(readFileSync('./src/logique/lieux/${nom}.json', 'utf8'));
  const P = creerPartie(d, { graine: 1 }), m = mondeDe(P), A = { auDela: true };
  const { createRequire } = await import('node:module');
  const { internalBinding } = createRequire(process.cwd() + '/')('internal/test/binding');
  const B8 = internalBinding('v8'), majTas = B8.updateHeapStatisticsBuffer, IU = 4 * B8.kUsedHeapSizeIndex;
  const W = new Uint16Array(B8.heapStatisticsBuffer.buffer, B8.heapStatisticsBuffer.byteOffset, 4 * B8.heapStatisticsBuffer.length);
  const tas = () => { majTas(); const h = W[IU + 3], e = (h >> 4) - 1023, t = (h & 0xf) | 0x10; if (h === 0) return 0;
    return e <= 20 ? (t << (e - 4)) | (W[IU + 2] >> (20 - e)) : (t << (e - 4)) | (W[IU + 2] << (e - 20)) | (W[IU + 1] >> (36 - e)); };
  const T = new Int32Array(3);
  let actif = false, appels = 0, nonNuls = 0, octets = 0, avecEv = 0, evaluations = 0;
  const mesurer = (g, x) => { %DisableOptimizationFinalization(); for (let i = 0; i < 3; i++) { if (i === 2) g(x); T[i] = tas(); } %FinalizeOptimization(); return T[1] < T[0] || T[2] < T[1] ? NaN : (T[2] - T[1]) - (T[1] - T[0]); };
  for (const e of m.etapes) if (e.nom === 'objectifs') {
    const f = e.fonction;
    e.fonction = mm => {
      const n0 = mm.evenements.length, x = mesurer(f, mm);
      if (!actif) return;
      if (mm.evenements.length !== n0) { avecEv++; return; }
      if (x === x) { appels++; if (mm.tic % 10 === 0) evaluations++; if (x > 0) { nonNuls++; octets += x; } }
    };
  }
  const pas = () => { avancerPartie(P, 1, A); const b = prendreTrame(P); if (b !== null) rendreTrame(P, b.buffer); };
  for (let t = 0; t < 400; t++) pas();
  actif = true;
  for (let t = 0; t < 800; t++) pas();
  console.log(JSON.stringify({ appels, nonNuls, octets, avecEv, evaluations, issue: m.etat.lieu.issue.etat }));
`;
for (const nom of ['contact', 'lampe', 'detour']) {
  test(`objectifs : l'étape des objectifs n'alloue rien hors événements (${nom}, tics 400 à 1 200)`, () => {
    const r = spawnSync(process.execPath, ['--allow-natives-syntax', '--expose-internals', '--no-warnings', '--input-type=module', '-e', SONDE(nom)], { cwd: racine, encoding: 'utf8', timeout: 170000 });
    assert.equal(r.status, 0, r.stderr);
    const { appels, nonNuls, octets, evaluations, issue } = JSON.parse(r.stdout.trim().split('\n').pop());
    assert.equal(issue, 'enCours');
    assert.ok(appels >= 700 && evaluations >= 70, `${appels} tics sans événement, dont ${evaluations} évaluations`);
    assert.equal(nonNuls, 0, `${nonNuls} tics sur ${appels} allouent (${octets} octets en tout)`);
  });
}
