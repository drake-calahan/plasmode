// Cahier du jalon 2, § 2.2 et § 7.7, tâche 4 (lot L) : l'expert et l'inerte. L'expert (src/jeu/automates/expert.js), à
// chaque fin de pouls, soumet la commande ouverte de plus grande valeur V = 1 000 × ΔA + ΔR − ΔE − prix sur l'horizon H ;
// ses candidats (au plus 64, rangés par code de commande puis par indice de cible, la liste tronquée au-delà) ; la valeur
// sur des états fabriqués ; le départage par (V, code, indice de cible, acte : Dévorer avant Épargner ; décision 24 b) ;
// les options horizon (le novice), cranBloque (le joueur à charges fixes), objectif (le duel) et sort (Symbiote,
// Prédateur) ; aucune lecture de cellule non révélée à l'organisme joué (le monde enveloppé d'un relevé, tests/aides/
// releve.mjs) ; l'essai miroir de J2-03 (duelMiroir, b = 0) ; l'état neuf (aucun) et le déterminisme. L'inerte : aucune
// commande, et il perd chaque lieu.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { creerMonde, empreinteMonde, instantane } from '../src/logique/monde.js';
import { installerRegles } from '../src/logique/regles.js';
import { creerCorps, naitre } from '../src/logique/corps.js';
import { placerCoeur } from '../src/logique/coeur.js';
import { poserGisement } from '../src/logique/sol.js';
import { installerLieu } from '../src/logique/lieux/regle.js';
import { estimerAvancement } from '../src/logique/lieux/objectifs.js';
import { appelerEpingle, TYPE_GISEMENT, TYPE_ETENDUE, LIBRE } from '../src/logique/intention.js';
import { appliquerReglage } from '../src/logique/parametres.js';
import { creerPartie, avancerPartie, mondeDe, etatPartie, journal, evenements } from '../src/jeu/partie.js';
import { creerExpert, candidatsExpert, evaluerExpert, deciderExpert, CONSTANTES_EXPERT } from '../src/jeu/automates/expert.js';
import { creerInerte } from '../src/jeu/automates/inerte.js';
import { enveloppe } from './aides/releve.mjs';
import { jouerScripte } from '../tools/automates/scriptes.mjs';
import { apercuRendre } from '../src/logique/rendre.js';
import { E_TB, M } from '../src/logique/structures/etat.js';
import { DONNEES_RIVALES } from '../src/logique/rivales/donnees.js';
import { sansS1 } from '../tools/moteurs/lieux-s1.js';

const lieu = nom => JSON.parse(readFileSync(new URL(`../src/logique/lieux/${nom}.json`, import.meta.url), 'utf8'));
const TOUTES = ['appel', 'cran', 'poussee', 'rendre', 'coupe', 'morsure', 'traiter', 'curiosite'];
const CODES = { rien: 0, appeler: 1, remplacer: 2, rappeler: 3, couper: 4, regler: 5, rendre: 8, pousser: 9, mordre: 10, traiter: 11 };
const proche = (a, b, msg, tol = 1e-9) => assert.ok(Math.abs(a - b) <= tol, `${msg} : ${a} au lieu de ${b}`);

/**
 * Scène E (fabriquée) : maille 60 × 20 ; le joueur (organisme 1) en x 3..7, y 8..12, cœur en (5, 10) ; gisements posés
 * avant les corps (`gisements` : { x, y, rayon, quantite, richesse }) ; tout révélé au joueur (revele à 1, et les
 * gisements de `reveles`, numéros du monde, à son bit) ; un second organisme de souche 3 (non rival) en `autre` (x0..x1,
 * y0..y1) s'il est donné ; lieu sans fin, d'objectif `objectif`.
 */
function sceneE({ notions = TOUTES, objectif = null, gisements = [], reveles = null, autre = null, largeur = 60, hauteur = 20 } = {}) {
  const monde = creerMonde({ largeur, hauteur, graine: 3, notions });
  installerRegles(monde, { structures: false });
  monde.etat.acte = 1;
  const nums = gisements.map(g => poserGisement(monde, { k: 0, x: g.x, y: g.y, rayon: g.rayon ?? 1, quantite: g.quantite ?? 100, richesse: g.richesse ?? 1.5, odorat: 6 }));
  const a = creerCorps(monde, { nom: 'joueur', joueur: true, surcharges: { gExploratrice: 0 } });
  const ix = (x, y) => y * largeur + x;
  for (let y = 8; y <= 12; y++) for (let x = 3; x <= 7; x++) { const i = ix(x, y); naitre(monde, a, i, 1); monde.phi[0][i] = 0.5; monde.provision[0][i] = 0.2; }
  placerCoeur(monde, a, ix(5, 10));
  let b = null;
  if (autre) {
    b = creerCorps(monde, { nom: 'autre', surcharges: { gExploratrice: 0 } });
    b.etatJ2.souche = 3; b.etatJ2.rivale = false;
    for (let y = autre.y0; y <= autre.y1; y++) for (let x = autre.x0; x <= autre.x1; x++) { const i = ix(x, y); naitre(monde, b, i, 1); monde.phi[0][i] = 0.5; monde.provision[0][i] = 0.2; }
    placerCoeur(monde, b, ix(autre.cx, autre.cy));
  }
  a.revele.fill(1);
  for (const g of reveles ?? nums) monde.etat.gisementsReveles[g] |= 1;
  installerLieu(monde, { nom: 'essai', fin: null, objectif });
  return { monde, a, b, ix, nums };
}
const ligneMerci = (monde, compte = 6) => { const l = monde.etatJ2.mercis[0]; l.org = 2; l.coeur = 0; l.attaquant = 1; l.fin = monde.tic + 100; l.compte = compte; return l; };
const avant = (c, d) => c.code - d.code || c.cible - d.cible || (c.acte ?? 0) - (d.acte ?? 0);

// -------------------------------------------------------------------------------------------------------- candidats

test('expert, candidats : rien d\'abord, puis rangés par code de commande et indice de cible ; appeler (gisement révélé non vide, ni tenu ni épinglé ; centre des taches), rappeler, pousser, regler, mordre (au plus 8), traiter (Dévorer et Épargner à merci)', () => {
  const { monde, a, ix, nums } = sceneE({
    gisements: [
      { x: 5, y: 10 },                    // F1 sous le corps : tenu
      { x: 20, y: 10 },                   // F2 révélé, libre
      { x: 30, y: 4 },                    // F3 révélé, libre
      { x: 30, y: 16 },                   // F4 révélé, épinglé
      { x: 40, y: 4, quantite: 0 },       // F5 révélé, vide
      { x: 50, y: 10, quantite: 300 },    // F6 caché (sa tache se montre)
    ],
    reveles: [1, 2, 3, 4, 5],
    autre: { x0: 8, x1: 12, y0: 8, y1: 12, cx: 11, cy: 10 },
  });
  const n4 = appelerEpingle(monde, a, 30, 16, TYPE_GISEMENT);
  a.etat.coeurs[0].tresor[0] = 10;
  ligneMerci(monde);
  const L = candidatsExpert(monde, 1);
  assert.ok(L.length <= CONSTANTES_EXPERT.candidatsMax);
  assert.equal(L[0].code, CODES.rien); assert.equal(L[0].commande, null);
  for (let k = 1; k < L.length; k++) assert.ok(avant(L[k - 1], L[k]) < 0, `ordre : ${JSON.stringify(L[k - 1].commande)} puis ${JSON.stringify(L[k].commande)}`);
  const de = type => L.filter(c => c.commande && c.commande.type === type).map(c => c.commande);
  // appeler : F2 et F3 en leur centre (typeAppel gisement), la tache de F6 (etendue) ; ni F1 (tenu), ni F4 (épinglé), ni F5 (vide)
  const ap = de('appeler');
  assert.deepEqual(ap.filter(c => c.typeAppel === 'gisement').map(c => [c.x, c.y]), [[30, 4], [20, 10]], 'par indice de cible');
  const et = ap.filter(c => c.typeAppel === 'etendue');
  assert.equal(et.length, 1, 'une tache : celle de F6');
  assert.ok(Math.hypot(et[0].x - 50, et[0].y - 10) <= 6 + 1e-9, 'la tache de F6 est centrée à ≤ 6 de son gisement');
  for (const c of ap) assert.equal(c.org, 1);
  assert.equal(de('remplacer').length, 0, 'un jeton libre : aucun remplacer');
  assert.deepEqual(de('rappeler').map(c => c.epingle), [n4]);
  assert.deepEqual(de('pousser').map(c => c.epingle), [n4], 'pousser : l\'épingle de gisement, jeton libre, trésor ≥ 1');
  // regler : chaque autre valeur des réglages ouverts (cran 1 → 2 et 4 ; curiosité hors de sa valeur)
  const rg = de('regler');
  assert.deepEqual(rg.filter(c => c.parametre === 'cran').map(c => c.valeur), [2, 4]);
  assert.ok(rg.filter(c => c.parametre === 'curiosite').every(c => c.valeur !== a.etat.curiosite));
  assert.equal(rg.filter(c => c.parametre === 'garde').length, 0, 'garde : notion fermée');
  // mordre : les cellules de l'autre au contact (x = 8), au plus 8
  const mo = de('mordre');
  assert.ok(mo.length >= 1 && mo.length <= 8);
  for (const c of mo) { assert.equal(c.cible, 2); assert.equal(c.x, 8); }
  // traiter : Dévorer puis Épargner sur le cœur à merci
  assert.deepEqual(de('traiter').map(c => [c.cible, c.acte]), [[2, 'devorer'], [2, 'epargner']]);
  void ix; void nums;
});

test('expert, candidats : sans jeton libre, les mêmes cibles en remplacer de l\'épingle la plus ancienne ; un réglage sous verrou n\'est pas candidat', () => {
  const { monde, a } = sceneE({ gisements: [{ x: 20, y: 10 }, { x: 30, y: 4 }, { x: 30, y: 16 }, { x: 40, y: 10 }] });
  const n1 = appelerEpingle(monde, a, 30, 4, TYPE_GISEMENT), n2 = appelerEpingle(monde, a, 30, 16, TYPE_GISEMENT);
  assert.ok(n1 > 0 && n2 > n1);
  assert.ok(a.etat.jetons.every(j => j.etat !== LIBRE));
  a.etat.verrous.cran = monde.tic + 300;
  const L = candidatsExpert(monde, 1);
  const de = type => L.filter(c => c.commande && c.commande.type === type).map(c => c.commande);
  assert.equal(de('appeler').length, 0);
  assert.deepEqual(de('remplacer').map(c => [c.epingle, c.x, c.y]), [[n1, 20, 10], [n1, 40, 10]]);
  assert.equal(de('pousser').length, 0, 'sans jeton libre, pas de Poussée');
  assert.equal(de('regler').filter(c => c.parametre === 'cran').length, 0, 'cran sous verrou');
});

test('expert, candidats : au plus 64, la liste tronquée au-delà, dans l\'ordre (80 gisements révélés)', () => {
  const G = [];
  for (let k = 0; k < 80; k++) G.push({ x: 15 + 2 * (k % 40), y: k < 40 ? 4 : 16, rayon: 0 });
  const { monde } = sceneE({ gisements: G, largeur: 100, hauteur: 20, notions: ['appel'] });
  const L = candidatsExpert(monde, 1);
  assert.equal(L.length, 64);
  assert.equal(L[0].code, CODES.rien);
  for (let k = 1; k < L.length; k++) assert.ok(avant(L[k - 1], L[k]) < 0);
  assert.ok(L.slice(1).every(c => c.code === CODES.appeler));
  // les 63 premiers par indice de cible : la rangée y = 4 (40) puis 23 de la rangée y = 16
  assert.deepEqual(L.slice(1).map(c => c.commande.y), [...Array(40).fill(4), ...Array(23).fill(16)]);
});

// ------------------------------------------------------------------------------------------------------- valeur V

test('expert, valeur : V = 1 000 × ΔA + ΔR − ΔE − prix ; Appel d\'un gisement à 13 cellules (b = 0) : ΔR = q_ref·r·(10 − t), ΔE = 3·e·d, prix = 5·min(10 ; t)', () => {
  const { monde } = sceneE({ gisements: [{ x: 20, y: 10, quantite: 100 }], notions: ['appel'] });
  const L = evaluerExpert(monde, 1);
  assert.equal(L.length, 2);
  const c = L[1], d = 13, t = d / 3;
  assert.deepEqual(c.commande, { type: 'appeler', org: 1, x: 20, y: 10, typeAppel: 'gisement' });
  proche(c.dA, 0, 'ΔA (aucun objectif)');
  proche(c.dR, 6 * 1.5 * (10 - t), 'ΔR');
  proche(c.dE, 3 * 0.6 * d, 'ΔE');
  proche(c.prix, 5 * Math.min(10, t), 'prix');
  proche(c.V, 1000 * c.dA + c.dR - c.dE - c.prix, 'V');
  proche(L[0].V, 0, 'rien : 0');
  assert.deepEqual(deciderExpert(monde, 1), c.commande, 'V > 0 : l\'Appel');
});

test('expert, valeur : ΔA = estimerAvancement(c, H) − estimerAvancement(rien, H) (flocons : le gisement atteint en H pouls compte) ; horizon 1 (le novice) : ΔA à 1 pouls, le reste au dixième', () => {
  const { monde } = sceneE({ gisements: [{ x: 20, y: 10, quantite: 100 }, { x: 5, y: 10 }], notions: ['appel'], objectif: { type: 'flocons', n: 2 } });
  const expert = evaluerExpert(monde, 1), novice = evaluerExpert(monde, 1, { horizon: 1 });
  const c = expert.find(x => x.code === CODES.appeler), cn = novice.find(x => x.code === CODES.appeler);
  const dA = estimerAvancement(null, monde, c.commande, 10) - estimerAvancement(null, monde, null, 10);
  assert.ok(dA > 0, `le flocon est à portée en 10 pouls (ΔA = ${dA})`);
  proche(c.dA, dA, 'ΔA expert');
  proche(cn.dA, estimerAvancement(null, monde, c.commande, 1) - estimerAvancement(null, monde, null, 1), 'ΔA novice');
  proche(cn.dA, 0, 'à 13 cellules, hors d\'atteinte en 1 pouls');
  proche(cn.V, 1000 * cn.dA + (c.dR - c.dE - c.prix) / 10, 'V du novice');
  proche(c.V, 1000 * c.dA + c.dR - c.dE - c.prix, 'V de l\'expert');
});

// ------------------------------------------------------------------------------------------------ décision 75 (§ 0.15)

test('décision 75 (a) : couper la brèche — avec un objectif rivale qui porte une brèche, un segment en travers du rectangle (son côté court, par son centre, prolongé d\'une cellule) est candidat dès qu\'une cellule de la souche y est révélée, quelle que soit la classe du lien (sans aucune structure)', () => {
  const breche = { x0: 7, y0: 9, x1: 11, y1: 11 };
  const { monde, b } = sceneE({ autre: { x0: 8, x1: 16, y0: 7, y1: 13, cx: 15, cy: 10 }, objectif: { type: 'rivale', souche: 3, breche }, notions: ['coupe'] });
  const L = evaluerExpert(monde, 1);
  const k = L.find(c => c.code === CODES.couper);
  assert.ok(k, `aucune coupe candidate (${L.map(c => c.code).join(',')})`);
  assert.deepEqual(k.commande, { type: 'couper', org: 1, x0: 9, y0: 8, x1: 9, y1: 12, cible: b.id });
  assert.ok(k.dA > 0, `la coupe de la brèche avance l\'objectif (ΔA = ${k.dA})`);
  // aucune cellule de la souche révélée dans le rectangle : pas de coupe de brèche
  const s2 = sceneE({ autre: { x0: 8, x1: 16, y0: 7, y1: 13, cx: 15, cy: 10 }, objectif: { type: 'rivale', souche: 3, breche }, notions: ['coupe'] });
  for (let y = 9; y <= 11; y++) for (let x = 8; x <= 11; x++) s2.a.revele[y * 60 + x] = 0;
  assert.equal(evaluerExpert(s2.monde, 1).filter(c => c.code === CODES.couper).length, 0);
  // les deux bouts loin du joueur : pas candidate
  const s3 = sceneE({ autre: { x0: 8, x1: 30, y0: 7, y1: 13, cx: 28, cy: 10 }, objectif: { type: 'rivale', souche: 3, breche: { x0: 18, y0: 9, x1: 22, y1: 11 } }, notions: ['coupe'] });
  assert.equal(evaluerExpert(s3.monde, 1).filter(c => c.code === CODES.couper).length, 0);
});

test('décision 75 (b) : la Morsure compte son pas vers la merci — une Morsure dont l\'estimateur prévoit des cellules prises a ΔA > 0, même loin du cœur de la rivale', () => {
  const { monde } = sceneE({ autre: { x0: 8, x1: 30, y0: 7, y1: 13, cx: 28, cy: 10 }, objectif: { type: 'rivale', souche: 3, breche: null }, notions: ['morsure'] });
  const L = evaluerExpert(monde, 1);
  const ms = L.filter(c => c.code === CODES.mordre);
  assert.ok(ms.length > 0, 'des Morsures candidates');
  const m = ms.find(c => c.dR > 0);
  assert.ok(m, `une Morsure qui prend de la matière (ΔR : ${ms.map(c => c.dR).join(', ')})`);
  assert.ok(m.dA > 0, `ΔA = ${m.dA} pour une Morsure qui prend ${m.dR} S`);
});

test('décision 75 (c) : le novice joue sur son horizon — les prix d\'une fois (coupe, Morsure, Poussée, Rendre, verrou) ne se divisent pas ; seuls les gains, l\'entretien et les prix par pouls se prennent à H/10', () => {
  const { monde } = sceneE({ autre: { x0: 8, x1: 30, y0: 7, y1: 13, cx: 28, cy: 10 }, objectif: { type: 'rivale', souche: 3, breche: null }, notions: ['morsure'] });
  const ex = evaluerExpert(monde, 1).find(c => c.code === CODES.mordre), no = evaluerExpert(monde, 1, { horizon: 1 }).find(c => c.code === CODES.mordre);
  proche(ex.prix, 50 + 3 * 2 * 10, 'prix de la Morsure, expert');
  proche(no.prix, 50 + 3 * 2 * 1, 'prix de la Morsure, novice : 50 d\'une fois, l\'Humeur d\'un pouls');
  proche(no.dR, ex.dR / 10, 'gain du novice au dixième');
});

// ------------------------------------------------------------------------------------------------ décision 79 (§ 0.16)

test('décision 79 (c) : appeler la brèche — avec un objectif rivale qui porte une brèche, C à 0 et les bouts hors de portée, un Appel d\'étendue sur la bouche (hors du rectangle, côté opposé au cœur de la souche, rangée du milieu) est candidat ; ΔA est celui de la coupe qu\'il prépare, ΔR nul ; absent si C vaut 1, si une épingle y est, ou si les bouts sont déjà à portée', () => {
  const breche = { x0: 28, y0: 9, x1: 32, y1: 11 };
  const scene = () => sceneE({ autre: { x0: 30, x1: 40, y0: 7, y1: 13, cx: 38, cy: 10 }, objectif: { type: 'rivale', souche: 3, breche }, notions: ['appel', 'coupe'] });
  const { monde, ix } = scene();
  const L = evaluerExpert(monde, 1);
  const k = L.find(c => c.code === CODES.appeler && c.commande.x === 27 && c.commande.y === 10);
  assert.ok(k, `aucun Appel sur la bouche (${JSON.stringify(L.filter(c => c.code === CODES.appeler).map(c => c.commande))})`);
  assert.deepEqual(k.commande, { type: 'appeler', org: 1, x: 27, y: 10, typeAppel: 'etendue' });
  assert.equal(k.cible, ix(27, 10));
  // Refondé (décision 86 b) : avant, ΔA 0,1 (le drapeau C seul) ; désormais l'autre organisme, sur aucun gisement nourri,
  // est assiégé une fois C posé : ΔA 0,1 + 0,6. Le cas nourri garde 0,1 (plus bas).
  proche(k.dA, 0.7, 'ΔA de la coupe préparée (le drapeau C, 0,1, et le siège, 0,6)');
  assert.equal(k.dR, 0);
  assert.ok(k.dE > 0 && k.prix > 0, `entretien ${k.dE} et prix ${k.prix} d'un Appel`);
  proche(k.V, 1000 * k.dA + k.dR - k.dE - k.prix, 'V');
  // l'autre organisme sur un gisement nourri (révélé) : ΔA du drapeau C seul, 0,1
  {
    const sn = sceneE({ autre: { x0: 30, x1: 40, y0: 7, y1: 13, cx: 38, cy: 10 }, objectif: { type: 'rivale', souche: 3, breche }, notions: ['appel', 'coupe'], gisements: [{ x: 36, y: 10 }] });
    const kn = evaluerExpert(sn.monde, 1).find(c => c.code === CODES.appeler && c.commande.x === 27 && c.commande.y === 10);
    proche(kn.dA, 0.1, 'nourri : le drapeau C seul');
  }
  // C déjà à 1 : pas d'approche
  const s2 = scene(); s2.monde.etatJ2.brecheC = 1;
  assert.ok(!evaluerExpert(s2.monde, 1).some(c => c.code === CODES.appeler && c.commande.x === 27), 'C à 1');
  // une épingle déjà sur la bouche : pas d'approche
  const s3 = scene(); assert.ok(appelerEpingle(s3.monde, s3.a, 27, 10, TYPE_ETENDUE) >= 0);
  assert.ok(s3.a.etat.intentions.some(I => I.x === 27 && I.y === 10), 'l\'épingle est posée');
  assert.ok(!evaluerExpert(s3.monde, 1).some(c => c.code === CODES.appeler && c.commande.x === 27 && c.commande.y === 10), 'épingle sur la bouche');
  // les bouts déjà à portée (la coupe de la brèche est candidate) : pas d'approche
  const s4 = sceneE({ autre: { x0: 8, x1: 16, y0: 7, y1: 13, cx: 15, cy: 10 }, objectif: { type: 'rivale', souche: 3, breche: { x0: 7, y0: 9, x1: 11, y1: 11 } }, notions: ['appel', 'coupe'] });
  const L4 = evaluerExpert(s4.monde, 1);
  assert.ok(L4.some(c => c.code === CODES.couper), 'la coupe est candidate');
  assert.ok(!L4.some(c => c.code === CODES.appeler && c.commande.typeAppel === 'etendue' && c.commande.y === 10 && c.commande.x === 6), 'pas d\'approche quand la coupe est à portée');
});

// ------------------------------------------------------------------------------------------------ décision 86 (§ 0.21)

test('décision 86 (d) : appeler la brèche — la bouche tenue par l\'autre organisme, les cellules libres à 2 au plus d\'un bout du segment de la coupe, hors du rectangle, sont des points d\'approche (même ΔA) ; aucune n\'est dans le rectangle ni sur une cellule prise', () => {
  const breche = { x0: 28, y0: 9, x1: 32, y1: 11 };
  const { monde } = sceneE({ autre: { x0: 27, x1: 40, y0: 7, y1: 13, cx: 38, cy: 10 }, objectif: { type: 'rivale', souche: 3, breche }, notions: ['appel', 'coupe'] });
  const L = evaluerExpert(monde, 1), ap = L.filter(c => c.code === CODES.appeler && c.breche !== undefined);
  const pts = ap.map(c => [c.commande.x, c.commande.y]);
  assert.ok(!pts.some(([x, y]) => x === 27 && y === 10), 'la bouche est prise');
  // le segment de la coupe va de (30, 8) à (30, 12) : (30, 6) et (30, 14), libres, sont à 2 cellules de ses bouts
  for (const p of [[30, 6], [30, 14]]) assert.ok(pts.some(([x, y]) => x === p[0] && y === p[1]), `(${p}) candidat (${JSON.stringify(pts)})`);
  for (const [x, y] of pts) {
    assert.ok(!(x >= 28 && x <= 32 && y >= 9 && y <= 11), `(${x}, ${y}) hors du rectangle`);
    assert.equal(monde.proprio[y * 60 + x], 0, `(${x}, ${y}) libre`);
    assert.ok(Math.min((x - 30) ** 2 + (y - 8) ** 2, (x - 30) ** 2 + (y - 12) ** 2) <= 4, `(${x}, ${y}) à 2 au plus d'un bout`);
  }
  for (const c of ap) proche(c.dA, 0.7, 'ΔA de la coupe préparée');
});

test('décision 86 (d) : une coupe candidate sans jeton libre se joue en deux temps — l\'expert rappelle l\'épingle la plus ancienne (hors Morsure) ; sans épingle à rappeler, la coupe n\'est pas candidate', () => {
  const s4 = () => sceneE({ autre: { x0: 8, x1: 16, y0: 7, y1: 13, cx: 15, cy: 10 }, objectif: { type: 'rivale', souche: 3, breche: { x0: 7, y0: 9, x1: 11, y1: 11 } }, notions: ['appel', 'coupe'] });
  // avec un jeton libre : la coupe de la brèche
  {
    const { monde } = s4();
    const c = deciderExpert(monde, 1);
    assert.equal(c && c.type, 'couper', `la coupe d'abord (${JSON.stringify(c)})`);
  }
  // tous les jetons épinglés : rappeler la plus ancienne
  {
    const { monde, a } = s4();
    const ns = [];
    for (let k = 0; k < 20 && a.etat.jetons.some(j => j.etat === LIBRE); k++) { const n = appelerEpingle(monde, a, 3 + k, 2, TYPE_ETENDUE); if (n >= 0) ns.push(n); }
    assert.ok(ns.length > 0 && !a.etat.jetons.some(j => j.etat === LIBRE), 'plus de jeton libre');
    const L = evaluerExpert(monde, 1), k = L.find(c => c.code === CODES.couper);
    assert.ok(k, 'la coupe reste candidate');
    const plusAncienne = Math.min(...a.etat.intentions.map(I => I.n));
    assert.equal(k.sansJeton, plusAncienne);
    assert.deepEqual(deciderExpert(monde, 1), { type: 'rappeler', org: 1, epingle: plusAncienne });
  }
});

// ------------------------------------------------------------------------------------------------------- départage

test('expert, départage par (V, code, indice de cible, acte) : deux traiter de même V sur le même cœur, Dévorer d\'abord (décision 24 b) ; à V égal, rien (code 0) avant un réglage', () => {
  const { monde } = sceneE({ autre: { x0: 8, x1: 12, y0: 8, y1: 12, cx: 11, cy: 10 }, objectif: { type: 'rivale', souche: 3, breche: null }, notions: ['traiter', 'curiosite'] });
  ligneMerci(monde);
  const L = evaluerExpert(monde, 1);
  const dev = L.find(c => c.commande && c.commande.acte === 'devorer'), epa = L.find(c => c.commande && c.commande.acte === 'epargner');
  assert.ok(dev && epa);
  assert.equal(dev.V, epa.V, 'même V');
  assert.ok(dev.V > 0);
  assert.deepEqual(deciderExpert(monde, 1), dev.commande);
  // à V égal (0) : rien avant un réglage de la Curiosité
  monde.etatJ2.mercis[0].fin = -1;
  const L2 = evaluerExpert(monde, 1);
  assert.ok(L2.some(c => c.code === CODES.regler && c.V === 0));
  assert.equal(deciderExpert(monde, 1), null);
});

test('expert, départage : deux Appels de même V, le plus petit indice de cible d\'abord', () => {
  // deux gisements symétriques par rapport à la ligne y = 10 du corps : même distance, même valeur
  const { monde } = sceneE({ gisements: [{ x: 16, y: 16 }, { x: 16, y: 4 }], notions: ['appel'] });
  const L = evaluerExpert(monde, 1).filter(c => c.code === CODES.appeler);
  assert.equal(L.length, 2);
  assert.equal(L[0].V, L[1].V);
  assert.ok(L[0].V > 0, `V = ${L[0].V}`);
  assert.deepEqual(deciderExpert(monde, 1), { type: 'appeler', org: 1, x: 16, y: 4, typeAppel: 'gisement' });
});

// -------------------------------------------------------------------------------------------------------- options

test('expert, option cranBloque : aucun réglage du cran ; cadran hors de sa valeur, la première décision l\'y ramène', () => {
  const { monde, a } = sceneE({ gisements: [{ x: 20, y: 10 }], notions: ['appel', 'cran'] });
  assert.equal(a.etat.cran, 1);
  assert.equal(candidatsExpert(monde, 1, { cranBloque: 1 }).filter(c => c.code === CODES.regler).length, 0);
  assert.ok(candidatsExpert(monde, 1).filter(c => c.code === CODES.regler).length === 2);
  appliquerReglage(a.P, 'cran', 4, a.etat.entretien1); a.etat.cran = 4;
  assert.deepEqual(deciderExpert(monde, 1, { cranBloque: 1 }), { type: 'regler', org: 1, parametre: 'cran', valeur: 1 });
});

test('expert, option objectif : { type : \'duel\' } (la scène duelMiroir, sans objectif de lieu) — Dévorer à merci vaut 1 000 × (1 − avancement du duel) ; sans objectif, ΔA = 0', () => {
  const { monde } = sceneE({ autre: { x0: 8, x1: 12, y0: 8, y1: 12, cx: 11, cy: 10 }, notions: ['traiter'] });
  ligneMerci(monde);
  const sans = evaluerExpert(monde, 1).find(c => c.commande && c.commande.acte === 'devorer');
  proche(sans.dA, 0, 'sans objectif');
  const duel = { type: 'duel' };
  const avec = evaluerExpert(monde, 1, { objectif: duel }).find(c => c.commande && c.commande.acte === 'devorer');
  proche(avec.dA, 1 - estimerAvancement({ objectif: duel }, monde, null, 10), 'ΔA du duel');
  assert.ok(avec.dA > 0);
  assert.deepEqual(deciderExpert(monde, 1, { objectif: duel }), avec.commande);
});

test('expert, option sort : \'epargner\' (Symbiote) ne garde qu\'Épargner, \'devorer\' (Prédateur) que Dévorer', () => {
  const { monde } = sceneE({ autre: { x0: 8, x1: 12, y0: 8, y1: 12, cx: 11, cy: 10 }, objectif: { type: 'rivale', souche: 3, breche: null }, notions: ['traiter'] });
  ligneMerci(monde);
  const actes = o => candidatsExpert(monde, 1, o).filter(c => c.code === CODES.traiter).map(c => c.commande.acte);
  assert.deepEqual(actes({ sort: 'epargner' }), ['epargner']);
  assert.deepEqual(actes({ sort: 'devorer' }), ['devorer']);
  assert.deepEqual(actes({}), ['devorer', 'epargner']);
  assert.deepEqual(deciderExpert(monde, 1, { sort: 'epargner' }), { type: 'traiter', org: 1, cible: 2, acte: 'epargner' });
  assert.throws(() => candidatsExpert(monde, 1, { sort: 'garder' }), RangeError);
});

// --------------------------------------------------------------------------------------------------------- relevé

test('relevé (aide de l\'essai) : une lecture d\'une cellule cachée est relevée ; une cellule révélée, un mur, le sol d\'un gisement révélé ne le sont pas', () => {
  const { monde, a } = sceneE({ gisements: [{ x: 20, y: 10 }, { x: 40, y: 10 }], reveles: [1] });
  a.revele.fill(0);
  for (let y = 0; y < 20; y++) for (let x = 0; x <= 25; x++) a.revele[y * 60 + x] = 1;
  const r = enveloppe(monde, 1);
  void r.monde.proprio[10 * 60 + 5]; void r.monde.m[10 * 60 + 20]; void r.monde.proprio[59]; void r.monde.gisement[10 * 60 + 20];
  assert.deepEqual(r.cachees, []);
  void r.monde.proprio[10 * 60 + 40]; void r.monde.phi[0][10 * 60 + 41]; void r.monde.gisement[10 * 60 + 40]; void r.monde.D[4 * (10 * 60 + 30) + 1];
  assert.deepEqual(r.cachees.map(c => c.champ), ['proprio', 'phi[0]', 'gisement', 'D']);
});

test('expert, aucune lecture de cellule non révélée (monde enveloppé d\'un relevé) : état fabriqué au contact d\'une souche à moitié cachée, à merci, épingles, trésor ; mêmes candidats et même décision qu\'à découvert', () => {
  const { monde, a } = sceneE({
    gisements: [{ x: 20, y: 10 }, { x: 30, y: 4 }, { x: 50, y: 15, quantite: 300 }, { x: 14, y: 10 }],
    reveles: [1, 2, 4],
    autre: { x0: 8, x1: 16, y0: 7, y1: 13, cx: 15, cy: 10 },
    objectif: { type: 'rivale', souche: 3, breche: { x0: 9, y0: 9, x1: 11, y1: 11 } },
  });
  // le joueur ne voit que x ≤ 11 : l'autre est à moitié caché (son cœur aussi), F2 (x 20) et la tache de F3 aussi
  a.revele.fill(0);
  for (let y = 0; y < 20; y++) for (let x = 0; x <= 11; x++) a.revele[y * 60 + x] = 1;
  appelerEpingle(monde, a, 30, 4, TYPE_GISEMENT);
  a.etat.coeurs[0].tresor[0] = 10;
  ligneMerci(monde);
  const r = enveloppe(monde, 1);
  const vu = evaluerExpert(r.monde, 1);
  assert.deepEqual(r.cachees.slice(0, 5), [], `${r.cachees.length} lectures cachées`);
  const clair = evaluerExpert(monde, 1);
  assert.deepEqual(vu.map(c => [c.commande, c.V]), clair.map(c => [c.commande, c.V]));
  assert.ok(vu.some(c => c.code === CODES.mordre) && vu.some(c => c.code === CODES.traiter) && vu.some(c => c.code === CODES.pousser));
  for (const c of vu) if (c.code === CODES.mordre) assert.ok(c.commande.x <= 11, 'mordre : une cellule révélée');
});

function jouerExpert(P, ex, n, apres = null) {
  for (let t = 0; t < n; t++) { avancerPartie(P, 1, { auDela: true }); const c = ex.jouer(P); if (apres) apres(P, c); }
}

test('expert, aucune lecture de cellule non révélée sur les lieux (Le détour, Premier contact, La lampe) : l\'expert joue, et à chaque fin de pouls jusqu\'au tic 1 200 le monde enveloppé ne relève rien ; mêmes valeurs qu\'à découvert', () => {
  for (const nom of ['detour', 'contact', 'lampe']) {
    const P = creerPartie(lieu(nom), { graine: 1 }), ex = creerExpert(1);
    let controles = 0;
    jouerExpert(P, ex, 1200, Q => {
      const m = mondeDe(Q);
      if (m.tic % 300 !== 0) return;
      const r = enveloppe(m, 1);
      const vu = evaluerExpert(r.monde, 1), clair = evaluerExpert(m, 1);
      assert.ok(clair.length >= 1 && clair[0].code === CODES.rien, `${nom}, tic ${m.tic} : des candidats, rien d'abord`);
      assert.deepEqual(r.cachees.slice(0, 5), [], `${nom}, tic ${m.tic} : ${r.cachees.length} lectures cachées`);
      assert.deepEqual(vu.map(c => [c.commande, c.V]), clair.map(c => [c.commande, c.V]), `${nom}, tic ${m.tic}`);
      controles++;
    });
    assert.equal(controles, 4, nom);
  }
});

// ------------------------------------------------------------------------------------------------------- jouer

test('expert, jouer : une décision à la fin de chaque pouls (monde.tic ≡ 0 mod 60, après le tic ≡ 59), et aucune ailleurs ; sa commande soumise par soumettreAutomate pour le tic suivant, hors du journal du joueur ; Premier contact, 1 200 tics', () => {
  const P = creerPartie(lieu('contact'), { graine: 1 }), ex = creerExpert(1);
  assert.equal(ex.derniereDecision, null);
  const decisions = [], commandes = [];
  let refus = 0;
  evenements(P);
  jouerExpert(P, ex, 1200, (Q, c) => {
    refus += evenements(Q).filter(e => e.type === 'refus' && e.org === 1).length;
    const d = ex.derniereDecision;
    if (d !== null && (decisions.length === 0 || decisions[decisions.length - 1] !== d.tic)) decisions.push(d.tic);
    if (c !== null) { commandes.push(mondeDe(Q).tic); assert.deepEqual(c, d.commande); assert.equal(d.tic, mondeDe(Q).tic); }
  });
  assert.deepEqual(decisions, Array.from({ length: 20 }, (_, k) => 60 * (k + 1)));
  for (const t of commandes) assert.equal(t % 60, 0, `commande au tic ${t}`);
  assert.deepEqual(journal(P), [], 'soumettreAutomate : rien au journal du joueur');
  assert.ok(refus <= commandes.length, `${refus} refus pour ${commandes.length} commandes`);
});

// ----------------------------------------------------------------------------------------- état neuf, déterminisme

test('expert, état neuf : aucun (la décision ne change ni l\'empreinte ni l\'instantané du monde) ; déterminisme : deux parties de Premier contact jouées par l\'expert ont la même empreinte au tic 1 200', () => {
  const P = creerPartie(lieu('contact'), { graine: 2 }), ex = creerExpert(1);
  jouerExpert(P, ex, 600);
  const m = mondeDe(P), e0 = empreinteMonde(m), i0 = JSON.stringify(instantane(m));
  const d1 = deciderExpert(m, 1), d2 = deciderExpert(m, 1);
  assert.ok(evaluerExpert(m, 1, { horizon: 1 }).length >= 1); assert.ok(candidatsExpert(m, 1, { sort: 'epargner' }).length >= 1);
  assert.deepEqual(d1, d2);
  assert.equal(empreinteMonde(m), e0);
  assert.equal(JSON.stringify(instantane(m)), i0);
  const Q = creerPartie(lieu('contact'), { graine: 2 }), R = creerPartie(lieu('contact'), { graine: 2 });
  jouerExpert(Q, creerExpert(1), 1200); jouerExpert(R, creerExpert(1), 1200);
  assert.equal(empreinteMonde(mondeDe(Q)), empreinteMonde(mondeDe(R)));
});

// ---------------------------------------------------------------------------------------------- miroir de J2-03

// l'image d'une commande par x ↔ 119 − x ; l'Appel d'un gisement vise le centre du gisement image (le bloc central a son
// centre en (58, 58), son image est le même gisement)
function image(monde, c) {
  if (c === null) return null;
  const m = { ...c, org: c.org === 1 ? 2 : 1 };
  if ('cible' in c) m.cible = c.cible === 1 ? 2 : c.cible === 2 ? 1 : c.cible;
  if ('x' in c) m.x = 119 - c.x;
  if ('x0' in c) { m.x0 = 119 - c.x0; m.x1 = 119 - c.x1; }
  if (c.typeAppel === 'gisement') { const g = monde.gisement[c.y * 120 + (119 - c.x)], G = monde.etat.gisements[g]; m.x = G.x; m.y = G.y; }
  return m;
}

test('J2-03, essai miroir : depuis un état miroir de duelMiroir (b = 0), les deux experts (objectif duel, Dévorer seul) choisissent des commandes images l\'une de l\'autre par x ↔ 119 − x', () => {
  for (const graine of [1, 2]) {
    const P = creerPartie({ scene: 'duelMiroir' }, { graine, bruitLongueur: 0 }), m = mondeDe(P);
    const [a, b] = [m.organismes[1], m.organismes[2]];
    // tout révélé aux deux (un masque symétrique), tous les gisements aussi
    a.revele.fill(1); b.revele.fill(1);
    for (let g = 1; g < m.etat.gisements.length; g++) m.etat.gisementsReveles[g] |= 3;
    const opt = { objectif: { type: 'duel' }, sort: 'devorer' };
    const decisions = [];
    const comparer = etat => {
      const c1 = deciderExpert(m, 1, opt), c2 = deciderExpert(m, 2, opt);
      assert.deepEqual(c2, image(m, c1), `graine ${graine}, état ${etat}`);
      const v1 = evaluerExpert(m, 1, opt).map(c => c.V), v2 = evaluerExpert(m, 2, opt).map(c => c.V);
      assert.equal(v1.length, v2.length, `graine ${graine}, état ${etat} : autant de candidats`);
      decisions.push(c1);
    };
    comparer(1);
    // état 2 : chacun a posé une épingle, image l'une de l'autre ; état 3 : les deux jetons pris (remplacer)
    appelerEpingle(m, a, 40, 40, TYPE_GISEMENT); appelerEpingle(m, b, 79, 40, TYPE_GISEMENT);
    comparer(2);
    appelerEpingle(m, a, 40, 79, TYPE_GISEMENT); appelerEpingle(m, b, 79, 79, TYPE_GISEMENT);
    comparer(3);
    assert.ok(decisions.some(c => c !== null), `graine ${graine} : au moins une commande sur les trois états`);
  }
});

// Décision 91 (b), J2-03 : l'avancement de base (ne rien faire) se lit pour l'organisme joué, non pour l'organisme 1.
// Dans duelMiroir, l'objectif « duel » ne dépend d'aucune commande hors de traiter : chaque autre candidat a donc ΔA = 0,
// pour l'organisme 1 comme pour l'organisme 2, même quand leurs biomasses diffèrent.
test('décision 91 (b), J2-03 : ΔA se mesure contre la base de l\'organisme joué — dans duelMiroir, une fois les deux corps inégaux, chaque candidat hors traiter a ΔA = 0, pour l\'organisme 1 comme pour l\'organisme 2', () => {
  for (const disposition of ['base', 'permutee']) {
    const P = creerPartie({ scene: 'duelMiroir', disposition }, { graine: 1 }), m = mondeDe(P);
    avancerPartie(P, 600);
    // tout révélé aux deux (comme l'essai miroir) : chacun voit la biomasse de l'autre
    m.organismes[1].revele.fill(1); m.organismes[2].revele.fill(1);
    const opt = { objectif: { type: 'duel' } };
    const av = o => estimerAvancement({ objectif: opt.objectif }, m, { type: 'rien', org: o }, 10);
    assert.ok(Math.abs(av(1) - av(2)) > 1e-6, `${disposition} : les deux avancements diffèrent au tic 600 (${av(1)}, ${av(2)})`);
    for (const o of [1, 2]) {
      const l = evaluerExpert(m, o, opt).filter(c => c.commande !== null && c.commande.type !== 'traiter' && c.V > -Infinity);
      assert.ok(l.length > 0, `${disposition}, organisme ${o} : des candidats jouables`);
      for (const c of l) proche(c.dA, 0, `${disposition}, organisme ${o}, ${c.commande.type} (cible ${c.cible}) : ΔA`, 1e-12);
    }
  }
});

// ------------------------------------------------------------------------------------------------------------ inerte

test('inerte : aucune commande (jouer rend null, journal vide, aucun refus) ; il perd chaque lieu (Le détour, Premier contact, La lampe)', () => {
  for (const nom of ['detour', 'contact', 'lampe']) {
    const P = creerPartie(lieu(nom), { graine: 1 }), ex = creerInerte();
    let t = 0;
    let refus = 0;
    evenements(P);
    while (etatPartie(P).etat === 'enCours' && t < 8000) {
      avancerPartie(P, 1); assert.equal(ex.jouer(P), null); t++;
      refus += evenements(P).filter(e => e.type === 'refus').length;
    }
    assert.equal(etatPartie(P).etat, 'perdu', `${nom} : ${etatPartie(P).etat} au tic ${t}`);
    assert.deepEqual(journal(P), []);
    assert.equal(refus, 0);
  }
});

// ------------------------------------------------------------------------------------------- décision 91 (b) : rendre, cran

/**
 * Les candidats rendre de l'expert (notions réduites à rendre), évalués aux tics donnés d'une partie du Scripté du lieu :
 * par tic, { liste, decision, apercu (par structure : l'aperçu de Rétracter, [cellules de la branche aval, Σ c0·m, …]), c0 }.
 */
function rendreAuxTics(lieu, graine, tics) {
  const vus = new Map();
  // (refondu au lot S1-1a du sprint S1, § 0.4 : les structures et les tics de ces cas ont été relevés avant les données S1 du
  // Détour, la partie se joue donc sans elles ; ancienne forme : le lieu livré)
  jouerScripte(lieu, {
    source: sansS1(JSON.parse(readFileSync(new URL(`../src/logique/lieux/${lieu}.json`, import.meta.url), 'utf8'))),
    graine, duree: Math.max(...tics) + 1,
    suivre(P) {
      const m = mondeDe(P); if (!tics.includes(m.tic) || vus.has(m.tic)) return;
      const sauve = m.notions; m.notions = Object.freeze(['rendre']);
      const liste = evaluerExpert(m, 1, {}), decision = deciderExpert(m, 1, {});
      m.notions = sauve;
      const apercu = {};
      for (const c of liste) if (c.commande) { const s = new Float64Array(4); apercuRendre(m, 1, c.commande.structure, s); apercu[c.commande.structure] = [...s]; }
      vus.set(m.tic, { liste, decision, apercu, c0: m.organismes[1].P.composition[0] });
    },
  });
  return vus;
}
const candidatRendre = (vu, id) => vu.liste.find(c => c.commande && c.commande.structure === id);

// Refondu par la tâche T2 du J3 (décision 64 c, R1 : estimerRelie retire 0,25·(1 − d_avec/d_sans) à un rendre dont la
// branche aval porte les cellules les plus proches du gisement de l'objectif ; patch RENDRE=1 d'essais/acte1-b). Ancienne
// forme : « l'expert rend une Veine en déclin et une Boucle inutiles (… graine 2 au tic 1 800 : VD1 ; graine 4 au tic
// 2 040 : B1) — …, ΔA = 0, V > 0 ; la commande choisie est un rendre », avec, pour B1, ΔA = 0, V > 0 et la décision B1.
// Mesuré au commit ffd8625 (code de R1) : graine 2, VD1 inchangée (ΔA 0, V 4,38, décision rendre P3) ; graine 4, B1 porte
// les cellules les plus proches du gisement : ΔA −0,159 (la pénalité, bornée par 0,25), ΔR et prix inchangés, V −137,9,
// décision rendre CH2. La part « Boucle » de l'ancienne forme est donc retournée par la décision 64 (c), le reste tient.
test('décision 91 (b) et 64 (c) : l\'expert rend une Veine en déclin inutile (Le détour, Scripté graine 2 au tic 1 800 : VD1 ; ΔA = 0, V > 0) mais plus la Boucle B1 de la graine 4 au tic 2 040, dont la branche aval porte les cellules les plus proches du gisement (R1 : −0,25 ≤ ΔA < 0, V < 0) — sur la branche aval, ΔR = e × ses cellules (aucun revenu), prix = la matière brûlée (0,2 × Σ m) ; la commande choisie est un rendre, jamais B1', () => {
  const e = DONNEES_RIVALES.estimateurs.e;
  for (const [graine, tic, id, r1] of [[2, 1800, 'VD1', false], [4, 2040, 'B1', true]]) {
    const vu = rendreAuxTics('detour', graine, [tic]).get(tic);
    assert.ok(vu, `graine ${graine} : tic ${tic} non atteint`);
    const c = candidatRendre(vu, id), ap = vu.apercu[id];
    assert.ok(c, `graine ${graine} : ${id} n'est pas candidat`);
    assert.equal(c.est.n, ap[0], `graine ${graine}, ${id} : les cellules estimées sont celles de la branche aval`);
    proche(c.prix, 0.2 * ap[1] / vu.c0, `graine ${graine}, ${id} : prix (matière brûlée)`, 1e-6);
    proche(c.dR, e * ap[0], `graine ${graine}, ${id} : ΔR (économie de la branche, sans revenu)`, 1e-6);
    if (r1) {
      assert.ok(c.dA < 0 && c.dA >= -0.25, `graine ${graine}, ${id} : ΔA = ${c.dA} (pénalité R1)`);
      assert.ok(c.V < 0, `graine ${graine}, ${id} : V = ${c.V}`);
    } else {
      assert.equal(c.dA, 0, `graine ${graine}, ${id} : ΔA`);
      assert.ok(c.V > 0, `graine ${graine}, ${id} : V = ${c.V}`);
    }
    assert.ok(vu.decision && vu.decision.type === 'rendre', `graine ${graine} : décision ${JSON.stringify(vu.decision)}`);
    assert.notEqual(vu.decision.structure, 'B1', `graine ${graine} : B1 rendue`);
  }
});

test('décision 91 (b) : l\'expert ne rend pas une branche qui porte le front d\'un Appel (Le détour, graine 4 au tic 1 680 : B1, ΔR < 0, le gain de l\'Appel perdu) ni une branche qui porte le gisement de l\'objectif (graine 3 au tic 2 880 : VD1, branche de 121 cellules, ΔR = 0, ΔA < 0) ; V < 0', () => {
  // (refondu, décision 182 a, lot T2b-1a : la Poussée de l'automate change la partie ; à la graine 1, tic 3 720, VD1 n'est plus candidat. Forme d'avant : cette
  // graine et ce tic, une branche de 190 cellules)
  const a = rendreAuxTics('detour', 4, [1680]).get(1680), c = candidatRendre(a, 'B1');
  assert.ok(c, 'graine 4 : B1 n\'est pas candidat');
  assert.equal(c.est.n, a.apercu.B1[0], 'graine 4 : branche aval');
  assert.ok(c.dR < 0, `graine 4, B1 : ΔR = ${c.dR}`);
  assert.ok(c.V < 0, `graine 4, B1 : V = ${c.V}`);
  const b = rendreAuxTics('detour', 3, [2880]).get(2880), d = candidatRendre(b, 'VD1');
  assert.ok(d, 'graine 3 : VD1 n\'est pas candidat');
  assert.equal(d.est.n, b.apercu.VD1[0], 'graine 3 : branche aval');
  assert.ok(d.est.n >= 100, `graine 3 : branche de ${d.est.n} cellules`);
  assert.equal(d.dR, 0, 'graine 3, VD1 : ΔR (le revenu de la branche passe son entretien)');
  assert.ok(d.dA < 0, `graine 3, VD1 : ΔA = ${d.dA}`);
  assert.ok(d.V < 0, `graine 3, VD1 : V = ${d.V}`);
  assert.equal(b.decision, null);
});

test('décision 91 (b) : le cran à l\'Ouvrage (scène de référence, objectif ouvrage, graine 1, tic 600 ; Fragilité posée à 0,55, Longueur à 1) — la Fragilité suit la part des Ponts du cran (partPonts), la Longueur sa longueur des veines : ΔA = 0,25 pour le cran qui passe Fragilité ≤ 0,5, 0 pour l\'autre ; l\'expert le règle ; à 0,7, aucun cran ne gagne, rien n\'est réglé', () => {
  const { partPonts: Pp, longueurCran: Lc } = DONNEES_RIVALES.estimateurs, rang = c => (c === 1 ? 0 : c === 2 ? 1 : 2);
  for (const [fr, attendu] of [[0.55, true], [0.7, false]]) {
    const P = creerPartie({ scene: 'reference', objectif: 'ouvrage' }, { graine: 1 }), m = mondeDe(P);
    m.notions = Object.freeze(['cran']);
    avancerPartie(P, 600);
    const org = m.organismes[1], S = org.structEtat, r0 = rang(org.etat.cran);
    S[E_TB + M.fragilite] = fr; S[E_TB + M.longueur] = 1;
    const l = evaluerExpert(m, 1, {}), crans = l.filter(c => c.commande && c.commande.parametre === 'cran');
    assert.ok(crans.length >= 2, `${crans.length} réglages du cran candidats`);
    let gagne = null;
    for (const c of crans) {
      const f = fr * Pp[rang(c.commande.valeur)] / Pp[r0], lg = Lc[rang(c.commande.valeur)] / Lc[r0];
      const dA = (f <= 0.5 ? 0.25 : 0) - (fr <= 0.5 ? 0.25 : 0) + (lg <= 3.5 ? 0 : -0.25);
      proche(c.dA, dA, `Fragilité ${fr}, cran ${c.commande.valeur} : ΔA`);
      if (dA > 0 && c.V > 0) gagne = c.commande;
    }
    const d = deciderExpert(m, 1, {});
    if (attendu) { assert.ok(gagne !== null, `Fragilité ${fr} : aucun cran ne gagne`); assert.deepEqual(d, gagne); }
    else assert.equal(d, null, `Fragilité ${fr} : décision ${JSON.stringify(d)}`);
  }
});
