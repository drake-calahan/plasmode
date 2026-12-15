// Cahier du jalon 2, § 7.2, tâche 8 (lot 0a) : les compteurs de J2-23 et J2-24, org.etatJ2.accusFlux (état déclaré,
// § 3.11). depense : la matière que les commandes ôtent du trésor (pousser ; exprimer quand il s'exécute) ; prelevement :
// les crédits du puits du cœur au trésor S (crediterTresor), sans le Lobe gras ; tempsRepu : les tics où coeurs[0] est
// repu en S. Les trois se comptent jusqu'à l'issue du lieu, jamais au-delà (J2-23, J2-24).
import test from 'node:test';
import assert from 'node:assert/strict';
import { creerMonde } from '../src/logique/monde.js';
import { installerRegles } from '../src/logique/regles.js';
import { creerCorps, naitre } from '../src/logique/corps.js';
import { placerCoeur } from '../src/logique/coeur.js';
import { LIBRE } from '../src/logique/intention.js';
import { creerPartie, avancerPartie, mondeDe } from '../src/jeu/partie.js';

function scene(tresor) {
  const W = 40, H = 30, monde = creerMonde({ largeur: W, hauteur: H, graine: 1 });
  installerRegles(monde, { structures: false });
  monde.etat.acte = 1;
  const a = creerCorps(monde, { nom: 'joueur', joueur: true });
  const ix = (x, y) => y * W + x;
  for (let y = 13; y <= 17; y++) for (let x = 8; x <= 12; x++) naitre(monde, a, ix(x, y), 1);
  placerCoeur(monde, a, ix(10, 15));
  a.etat.coeurs[0].tresor[0] = tresor;
  monde.executeurs.appeler(monde, { type: 'appeler', org: 1, x: 20, y: 15, typeAppel: 'etendue' });
  return { monde, a, n: a.etat.intentions[0].n };
}

test('accusFlux.prelevement : les crédits du puits au trésor S, sans le Lobe gras ; sans dépense, la hausse du trésor (disqueNourri, 100 tics)', () => {
  const P = creerPartie({ scene: 'disqueNourri' }, { graine: 1 }), org = mondeDe(P).organismes[1], H = org.etat.coeurs[0], A = org.etatJ2.accusFlux;
  assert.deepEqual([A.depense, A.prelevement, A.tempsRepu], [0, 0, 0]);
  const t0 = H.tresor[0];
  avancerPartie(P, 100, { auDela: true });
  assert.ok(H.tresor[0] - t0 > 1, `le puits a crédité le trésor (${t0} puis ${H.tresor[0]})`);
  assert.ok(Math.abs(A.prelevement - (H.tresor[0] - t0)) <= 1e-9, `prelevement ${A.prelevement}, hausse du trésor ${H.tresor[0] - t0}`);
  assert.equal(A.depense, 0);
});

test('accusFlux.tempsRepu : les tics où coeurs[0] est repu en S (disqueNourri, 600 tics)', () => {
  const P = creerPartie({ scene: 'disqueNourri' }, { graine: 1 }), org = mondeDe(P).organismes[1], A = org.etatJ2.accusFlux;
  let vus = 0;
  for (let t = 0; t < 600; t++) { avancerPartie(P, 1, { auDela: true }); vus += org.etat.coeurs[0].repu[0]; }
  assert.ok(vus > 100, `le cœur a été repu (${vus} tics)`);
  assert.equal(A.tempsRepu, vus);
});

test('accusFlux.depense : la matière que pousser ôte du trésor', () => {
  const s = scene(50), A = s.a.etatJ2.accusFlux;
  s.a.etat.jetons[1].etat = LIBRE;
  s.monde.executeurs.pousser(s.monde, { type: 'pousser', org: 1, epingle: s.n });
  assert.equal(s.monde.etatJ2.poussees.find(x => x.org === 1).reste, 40);
  assert.equal(A.depense, 40);
});

test('accusFlux : rien ne se compte après l\'issue du lieu (scène duelMiroir)', () => {
  const P = creerPartie({ scene: 'duelMiroir' }, { graine: 1 }), monde = mondeDe(P), L = monde.etat.lieu;
  avancerPartie(P, 300, { auDela: true });
  const A = monde.organismes[1].etatJ2.accusFlux;
  assert.ok(A.prelevement > 0, `prélèvement avant l'issue (${A.prelevement})`);
  L.issue.etat = 'perdu'; L.issue.tic = monde.tic; L.issue.cause = 'essai';
  const avant = { ...A };
  avancerPartie(P, 300, { auDela: true });
  assert.deepEqual({ ...A }, avant);
});
