// Cahier du jalon 2, § 3.10.4 et J2-05 : la Poussée. `pousser { org, epingle }` : épingle de org (sinon 7), jeton libre
// immobilisé 60 tics, cause Poussée (sinon 2), une seule à la fois (sinon 6, verrou), trésor S ≥ 1 (sinon 17, Choix) ;
// q0 = min(40 ; trésor S) passe du trésor à poussee.reste ; à chaque tic jusqu'à fin, q = reste/(fin − tic) va au stock de
// la cellule du cœur ; jusqu'à fin, hK = 0 pour ce cœur, gd × 3 pour les pointes dont la cible la plus proche est
// l'épingle ; poussee.reste compte dans l'invariant. (Le télégraphe d'une Poussée d'Azur est au lot R, § 3.10.8.)
import test from 'node:test';
import assert from 'node:assert/strict';
import { creerMonde, instantane, avancer, matiere } from '../src/logique/monde.js';
import { installerRegles } from '../src/logique/regles.js';
import { creerCorps, naitre, nouveauCoeur, mourirAuSol } from '../src/logique/corps.js';
import { placerCoeur } from '../src/logique/coeur.js';
import { IMMOBILISE, LIBRE } from '../src/logique/intention.js';

function scene(tresor = 50) {
  const W = 40, H = 30, monde = creerMonde({ largeur: W, hauteur: H, graine: 1 });
  installerRegles(monde, { structures: false });
  monde.etat.acte = 1;
  const a = creerCorps(monde, { nom: 'joueur', joueur: true });
  const ix = (x, y) => y * W + x;
  for (let y = 13; y <= 17; y++) for (let x = 8; x <= 12; x++) naitre(monde, a, ix(x, y), 1);
  placerCoeur(monde, a, ix(10, 15));
  a.etat.coeurs[0].tresor[0] = tresor;
  monde.executeurs.appeler(monde, { type: 'appeler', org: 1, x: 20, y: 15, typeAppel: 'etendue' });
  monde.executeurs.appeler(monde, { type: 'appeler', org: 1, x: 2, y: 15, typeAppel: 'etendue' });
  return { monde, a, ix, n: a.etat.intentions[0].n, n2: a.etat.intentions[1].n };
}
const exec = (monde, c) => monde.executeurs[c.type](monde, c);
const refus = monde => monde.evenements.filter(e => e.type === 'refus').map(e => e.code);
const sansEv = monde => { const t = instantane(monde); delete t.evenements; return JSON.stringify(t); };

test('J2-05 : jeton immobilisé 60 tics (cause Poussée), puis libre ; min(40 ; trésor S) passe du trésor à poussee.reste ; poussee publiée', () => {
  for (const [tresor, q0] of [[50, 40], [25, 25]]) {
    const s = scene(tresor);
    // les deux jetons sont pris par les Appels : un Appel atteint libère le sien
    s.a.etat.jetons[1].etat = LIBRE;
    exec(s.monde, { type: 'pousser', org: 1, epingle: s.n });
    assert.deepEqual(refus(s.monde), []);
    const j = s.a.etat.jetons.findIndex(x => x.etat === IMMOBILISE);
    assert.ok(j >= 0);
    assert.deepEqual([s.a.etat.jetons[j].fin, s.a.etatJ2.jetons[j].cause, s.a.etatJ2.jetons[j].fin], [60, 1, 60]);
    const p = s.monde.etatJ2.poussees.find(x => x.org === 1);
    assert.ok(p, 'une ligne de poussee');
    assert.deepEqual([p.coeur, p.epingle, p.reste, p.fin], [0, s.n, q0, 60]);
    assert.equal(s.a.etat.coeurs[0].tresor[0], tresor - q0);
    assert.ok(s.monde.evenements.some(e => e.type === 'poussee' && e.org === 1 && e.epingle === s.n));
    const fin = s.monde.etapes.find(x => x.nom === 'jetons').fonction;
    s.monde.tic = 59; fin(s.monde); assert.equal(s.a.etat.jetons[j].etat, IMMOBILISE);
    s.monde.tic = 60; fin(s.monde); assert.equal(s.a.etat.jetons[j].etat, LIBRE);
  }
});

test('J2-05 : chaque tic, q = reste/(fin − tic) va au stock de la cellule du cœur ; hK = 0 pour ce cœur jusqu\'à fin ; matière à 1e-12 avec poussee.reste', () => {
  const s = scene(50); s.a.etat.jetons[1].etat = LIBRE;
  exec(s.monde, { type: 'pousser', org: 1, epingle: s.n });
  const p = s.monde.etatJ2.poussees.find(x => x.org === 1), M0 = matiere(s.monde, 0), c = s.ix(10, 15);
  for (let t = 0; t < 60; t++) {
    const attendu = p.reste - p.reste / (p.fin - s.monde.tic);
    avancer(s.monde);
    assert.ok(Math.abs(p.reste - attendu) <= 1e-12, `tic ${t} : reste ${p.reste} attendu ${attendu}`);
    assert.equal(s.monde.travail.hK[s.monde.pos[c]], 0, `tic ${t} : hK = 0 pour ce cœur`);
    assert.ok(Math.abs(matiere(s.monde, 0) - M0) <= 1e-12 * Math.max(1, M0), `tic ${t} : matière`);
  }
  assert.ok(Math.abs(p.reste) <= 1e-12, 'tout est versé à fin');
});

test('J2-05 : gd × 3 pour les pointes dont la cible la plus proche est l\'épingle de la Poussée, jusqu\'à fin', () => {
  const s = scene(50); s.a.etat.jetons[1].etat = LIBRE;
  const pp = s.monde.appels.pointsPointe;
  assert.equal(pp(s.monde, 1, s.ix(12, 15), -1), 1, 'avant');
  exec(s.monde, { type: 'pousser', org: 1, epingle: s.n });
  assert.equal(pp(s.monde, 1, s.ix(12, 15), -1), 3, 'plus proche de l\'épingle poussée (20, 15)');
  assert.equal(pp(s.monde, 1, s.ix(8, 15), -1), 1, 'plus proche de l\'autre épingle (2, 15)');
  s.monde.tic = 60;
  assert.equal(pp(s.monde, 1, s.ix(12, 15), -1), 1, 'à fin');
});

test('J2-05 : refus — épingle inconnue (7), aucun jeton (2), trésor vide (17), seconde Poussée pendant la première (6) ; état intact', () => {
  const cas = [
    [s => ({ epingle: 999 }), 7],
    [s => ({ epingle: s.n }), 2],
    [s => { s.a.etat.jetons[1].etat = LIBRE; s.a.etat.coeurs[0].tresor[0] = 0.5; return { epingle: s.n }; }, 17],
    [s => { s.a.etat.jetons[1].etat = LIBRE; s.a.etat.jetons[0].etat = LIBRE; exec(s.monde, { type: 'pousser', org: 1, epingle: s.n }); s.monde.evenements.length = 0; return { epingle: s.n2 }; }, 6],
  ];
  for (const [prep, code] of cas) {
    const s = scene(50), c = prep(s), avant = sansEv(s.monde);
    exec(s.monde, { type: 'pousser', org: 1, ...c });
    assert.deepEqual(refus(s.monde), [code]);
    assert.equal(sansEv(s.monde), avant, `refus ${code} : état intact`);
  }
});

// Contre-épreuve du lot 0a (défaut 7, défaut 4 de la passe précédente) : le cœur d'une Poussée en cours meurt. poussee.reste
// compte dans les trésors de l'invariant (§ 3.10.4) ; le trésor d'un cœur tué tombe au sol de sa cellule (§ 3.10.7, D1).
// **Choix** de ce lot (au directeur) : le reste suit le trésor, au sol de la cellule du cœur tué, et la ligne s'éteint ;
// quand un cœur de rang plus petit meurt, la ligne suit le rang de son cœur (comme les lignes de merci).
test('J2-05 : le cœur meurt pendant la Poussée — le reste tombe au sol de sa cellule avec le trésor ; matière à 1e-12 à chaque tic', () => {
  const s = scene(50); s.a.etat.jetons[1].etat = LIBRE;
  exec(s.monde, { type: 'pousser', org: 1, epingle: s.n });
  const p = s.monde.etatJ2.poussees.find(x => x.org === 1), M0 = matiere(s.monde, 0), c = s.ix(10, 15);
  for (let t = 0; t < 10; t++) avancer(s.monde);
  const reste = p.reste, tresor = s.a.etat.coeurs[0].tresor[0], sol0 = s.monde.reserve[0][c];
  assert.ok(reste > 30, `reste ${reste} au tic 10`);
  mourirAuSol(s.monde, s.a, c, 1);
  assert.equal(s.a.etat.coeurs.length, 0, 'le cœur est tué');
  assert.ok(Math.abs(p.reste) <= 1e-12, `le reste quitte la ligne (${p.reste})`);
  assert.ok(s.monde.reserve[0][c] - sol0 >= reste + tresor - 1e-9, `le reste et le trésor au sol de la cellule du cœur : ${s.monde.reserve[0][c] - sol0} pour ${reste + tresor}`);
  assert.ok(Math.abs(matiere(s.monde, 0) - M0) <= 1e-12 * Math.max(1, M0), 'matière juste après la mort');
  for (let t = 0; t < 60; t++) {
    avancer(s.monde);
    assert.ok(Math.abs(matiere(s.monde, 0) - M0) <= 1e-12 * Math.max(1, M0), `tic ${s.monde.tic} : matière ${matiere(s.monde, 0) - M0}`);
  }
});

test('J2-05 : un cœur de rang plus petit meurt pendant la Poussée — la ligne suit le rang de son cœur, qui reçoit le reste ; matière à 1e-12', () => {
  const s = scene(0); s.a.etat.jetons[1].etat = LIBRE;
  // un second cœur, plus près de l'épingle (20, 15) : c'est lui qui pousse
  const r = s.ix(12, 15), H1 = nouveauCoeur(s.monde.K, r, s.a.etat.coeurs[0].prochain, 0);
  H1.tresor[0] = 50; s.a.etat.coeurs.push(H1); s.monde.tissu[r] = 1;
  exec(s.monde, { type: 'pousser', org: 1, epingle: s.n });
  assert.deepEqual(refus(s.monde), []);
  const p = s.monde.etatJ2.poussees.find(x => x.org === 1), M0 = matiere(s.monde, 0);
  assert.equal(p.coeur, 1, 'le cœur de rang 1 pousse');
  for (let t = 0; t < 10; t++) avancer(s.monde);
  mourirAuSol(s.monde, s.a, s.ix(10, 15), 1);
  assert.equal(s.a.etat.coeurs.length, 1);
  assert.equal(s.a.etat.coeurs[0].cellule, r, 'le relais devient coeurs[0]');
  assert.equal(p.coeur, 0, 'la ligne suit le rang de son cœur');
  const reste = p.reste;
  assert.ok(reste > 30);
  for (let t = 0; t < 5; t++) avancer(s.monde);
  assert.ok(p.reste < reste, `le versement continue (${p.reste} < ${reste})`);
  assert.ok(Math.abs(matiere(s.monde, 0) - M0) <= 1e-12 * Math.max(1, M0), 'matière');
});
