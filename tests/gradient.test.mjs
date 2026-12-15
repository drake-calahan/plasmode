// Cahier du jalon 2, § 0.8, décision 36 (J2-80, gradient de compétence) et § 7.7, tâche 4 (lot L) : les deux automates
// neufs de J2-80, à côté de l'inerte et du Scripté. L'aléatoire (src/jeu/automates/aleatoire.js) : des Appels au hasard
// sur ce qui est visible, un geste par 10 s (100 tics), hasard à graine (hache d'alea.js) ; le naïf (src/jeu/automates/
// naif.js) : le plus proche gisement visible (révélé, ou caché sous une tache visible : son centre), flocons tenus
// compris, sans Poussée ni Rendre. Ni l'un ni l'autre ne lit une
// cellule cachée à son organisme (le monde enveloppé d'un relevé, tests/aides/releve.mjs).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { creerMonde, empreinteMonde } from '../src/logique/monde.js';
import { installerRegles } from '../src/logique/regles.js';
import { creerCorps, naitre } from '../src/logique/corps.js';
import { placerCoeur } from '../src/logique/coeur.js';
import { poserGisement } from '../src/logique/sol.js';
import { installerLieu } from '../src/logique/lieux/regle.js';
import { appelerEpingle, TYPE_GISEMENT } from '../src/logique/intention.js';
import { creerPartie, avancerPartie, mondeDe, journal } from '../src/jeu/partie.js';
import { creerAleatoire, ciblesVisibles, GESTE_ALEATOIRE } from '../src/jeu/automates/aleatoire.js';
import { creerNaif, cibleNaif } from '../src/jeu/automates/naif.js';
import { enveloppe } from './aides/releve.mjs';

const lieu = nom => JSON.parse(readFileSync(new URL(`../src/logique/lieux/${nom}.json`, import.meta.url), 'utf8'));

function jouer(P, auto, n, apres = null) {
  if (auto.avant) auto.avant(P);
  for (let t = 0; t < n; t++) { avancerPartie(P, 1, { auDela: true }); const c = auto.jouer(P); if (apres) apres(P, c); }
}
// les décisions (tic, commande) d'un automate sur n tics, relevées par derniereDecision
function decisions(P, auto, n) {
  const d = [];
  const noter = () => { const x = auto.derniereDecision; if (x !== null && (d.length === 0 || d[d.length - 1].tic !== x.tic)) d.push({ tic: x.tic, commande: x.commande, cibles: x.cibles }); };
  if (auto.avant) auto.avant(P);
  noter();
  for (let t = 0; t < n; t++) { avancerPartie(P, 1, { auDela: true }); auto.jouer(P); noter(); }
  return d;
}

// ------------------------------------------------------------------------------------------------------- aléatoire

test('aléatoire : un geste toutes les 10 s (tics 0, 100, 200…), un Appel (ou remplacer sans jeton libre) sur une cible visible au tic du geste ; Le détour, 1 000 tics', () => {
  assert.equal(GESTE_ALEATOIRE, 100);
  const P = creerPartie(lieu('detour'), { graine: 1 }), A = creerAleatoire(1, { graine: 5 });
  const D = decisions(P, A, 1000);
  assert.deepEqual(D.map(d => d.tic), [0, 100, 200, 300, 400, 500, 600, 700, 800, 900, 1000]);
  let n = 0;
  for (const d of D) {
    if (d.commande === null) { assert.equal(d.cibles.length, 0, `tic ${d.tic} : rien, alors que des cibles sont visibles`); continue; }
    n++;
    assert.ok(['appeler', 'remplacer'].includes(d.commande.type), d.commande.type);
    assert.equal(d.commande.org, 1);
    assert.ok(d.cibles.some(c => c.x === d.commande.x && c.y === d.commande.y), `tic ${d.tic} : (${d.commande.x}, ${d.commande.y}) hors des cibles visibles`);
  }
  assert.ok(n >= 5, `${n} gestes`);
  assert.deepEqual(journal(P), []);
});

test('aléatoire : hasard à graine — la même graine rejoue la même partie, une autre graine change les gestes', () => {
  const suite = g => { const P = creerPartie(lieu('detour'), { graine: 1 }); return { D: decisions(P, creerAleatoire(1, { graine: g }), 800), e: empreinteMonde(mondeDe(P)) }; };
  const a = suite(3), b = suite(3), c = suite(4);
  assert.deepEqual(a.D.map(d => d.commande), b.D.map(d => d.commande));
  assert.equal(a.e, b.e);
  assert.notDeepEqual(a.D.map(d => d.commande), c.D.map(d => d.commande));
  assert.throws(() => creerAleatoire(1, { graine: 0 }), RangeError);
});

test('aléatoire : les cibles visibles sont les centres des gisements révélés non vides et les centres des taches visibles ; aucune lecture de cellule cachée', () => {
  const { monde, a } = sceneG();
  const C = ciblesVisibles(monde, 1);
  // F1 (sous le corps), F2, F3 révélés non vides ; F4 vide ; F5 caché : sa tache
  assert.deepEqual(C.filter(c => c.typeAppel === 'gisement').map(c => [c.x, c.y]), [[5, 10], [9, 10], [20, 10]]);
  assert.equal(C.filter(c => c.typeAppel === 'etendue').length, 1);
  const r = enveloppe(monde, 1);
  assert.deepEqual(ciblesVisibles(r.monde, 1), C);
  const P = creerPartie(lieu('lampe'), { graine: 2 }), A = creerAleatoire(1, { graine: 9 });
  jouer(P, A, 700, Q => {
    const m = mondeDe(Q); if (m.tic % 100 !== 0) return;
    const e = enveloppe(m, 1); ciblesVisibles(e.monde, 1);
    assert.deepEqual(e.cachees.slice(0, 5), [], `tic ${m.tic}`);
  });
  void a;
});

// ------------------------------------------------------------------------------------------------------------ naïf

/**
 * Scène G : maille 40 × 20 ; le joueur en x 3..7, y 8..12, cœur en (5, 10) ; F1 (5, 10) sous le corps (centre occupé),
 * F2 (9, 10) de rayon 2, que le corps touche (tenu en partie, centre libre), F3 (20, 10), F4 (30, 4) vide, F5 (30, 12)
 * caché ; tout le reste révélé.
 */
function sceneG() {
  const W = 40, H = 20;
  const monde = creerMonde({ largeur: W, hauteur: H, graine: 3, notions: ['appel', 'cran', 'poussee', 'rendre'] });
  installerRegles(monde, { structures: false });
  monde.etat.acte = 1;
  const G = [[5, 10, 1, 100], [9, 10, 2, 100], [20, 10, 1, 100], [30, 4, 1, 0], [30, 12, 1, 300]];
  const nums = G.map(([x, y, rayon, quantite]) => poserGisement(monde, { k: 0, x, y, rayon, quantite, richesse: 1.5, odorat: 6 }));
  const a = creerCorps(monde, { nom: 'joueur', joueur: true, surcharges: { gExploratrice: 0 } });
  for (let y = 8; y <= 12; y++) for (let x = 3; x <= 7; x++) { const i = y * W + x; naitre(monde, a, i, 1); monde.phi[0][i] = 0.5; }
  placerCoeur(monde, a, 10 * W + 5);
  a.revele.fill(0);
  for (let y = 0; y < H; y++) for (let x = 0; x <= 25; x++) a.revele[y * W + x] = 1;
  for (const g of nums.slice(0, 4)) monde.etat.gisementsReveles[g] |= 1;
  installerLieu(monde, { nom: 'essai', fin: null, objectif: null });
  return { monde, a, nums };
}

test('naïf : le plus proche gisement visible (distance du § 0 depuis ses cellules ; un gisement caché compte par le centre de sa tache), flocons tenus compris — F2, que le corps touche ; épinglé, le suivant ; jamais un gisement dont le centre est déjà à lui, ni un vide', () => {
  const { monde, a } = sceneG();
  assert.deepEqual(cibleNaif(monde, 1), { type: 'appeler', org: 1, x: 9, y: 10, typeAppel: 'gisement' });
  appelerEpingle(monde, a, 9, 10, TYPE_GISEMENT);
  assert.deepEqual(cibleNaif(monde, 1), { type: 'appeler', org: 1, x: 20, y: 10, typeAppel: 'gisement' });
  appelerEpingle(monde, a, 20, 10, TYPE_GISEMENT);
  assert.equal(cibleNaif(monde, 1), null, 'sans jeton libre : rien');
  const r = enveloppe(sceneG().monde, 1);
  cibleNaif(r.monde, 1);
  assert.deepEqual(r.cachees, []);
});

test('naïf : à chaque fin de pouls (monde.tic ≡ 0 mod 60), des Appels seulement (d\'un gisement révélé, ou d\'étendue sur la tache d\'un gisement caché) — ni Poussée, ni Rendre, ni réglage ; Le détour et La lampe, 1 200 tics ; aucune lecture de cellule cachée', () => {
  for (const nom of ['detour', 'lampe']) {
    const P = creerPartie(lieu(nom), { graine: 1 }), N = creerNaif(1);
    const D = decisions(P, N, 1200);
    assert.deepEqual(D.map(d => d.tic), Array.from({ length: 20 }, (_, k) => 60 * (k + 1)), nom);
    const C = D.filter(d => d.commande !== null).map(d => d.commande);
    assert.ok(C.length >= 1, `${nom} : au moins un Appel`);
    for (const c of C) { assert.equal(c.type, 'appeler'); assert.ok(['gisement', 'etendue'].includes(c.typeAppel), c.typeAppel); }
    const Q = creerPartie(lieu(nom), { graine: 1 }), N2 = creerNaif(1);
    jouer(Q, N2, 600, R => {
      const m = mondeDe(R); if (m.tic % 300 !== 0) return;
      const e = enveloppe(m, 1); cibleNaif(e.monde, 1);
      assert.deepEqual(e.cachees.slice(0, 5), [], `${nom}, tic ${m.tic}`);
    });
  }
});
