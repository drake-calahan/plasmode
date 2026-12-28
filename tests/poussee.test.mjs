// Cahier du jalon 2, § 3.10.4 et J2-05 : la Poussée. `pousser { org, epingle }` : épingle de org (sinon 7), jeton libre
// immobilisé 60 tics, cause Poussée (sinon 2), une seule à la fois (sinon 6, verrou), trésor S ≥ 1 (sinon 17, Choix) ;
// q0 = min(40 ; trésor S) passe du trésor à poussee.reste ; à chaque tic jusqu'à fin, q = reste/(fin − tic) va au stock de
// la cellule du cœur ; jusqu'à fin, hK = 0 pour ce cœur, gd × 3 pour les pointes dont la cible la plus proche est
// l'épingle ; poussee.reste compte dans l'invariant. (Le télégraphe d'une Poussée d'Azur est au lot R, § 3.10.8.)
// (Refondu à la décision 182 (a) du J3, § 0.64, lot T2b-1a) La Poussée fait son chemin, une cellule tous les quatre tics, chacune payée du trésor au moment où elle naît
// (poussee-chemin.test.mjs) ; min(40 ; trésor S) versé au cœur ne reste qu'au raid de Carmin (`quantiteRaid`). Chaque essai qui tenait ce versement le tient au raid,
// et tient au chemin ce que la décision garde : le jeton, la ligne, hK, gd, le cœur choisi, la matière. Sa forme d'avant est dite au-dessus de lui.
import test from 'node:test';
import assert from 'node:assert/strict';
import { creerMonde, instantane, avancer, matiere } from '../src/logique/monde.js';
import { installerRegles } from '../src/logique/regles.js';
import { creerCorps, naitre, nouveauCoeur, mourirAuSol } from '../src/logique/corps.js';
import { pousser, avancerPoussees, POUSSEE } from '../src/logique/poussee.js';
import { placerCoeur, composerCorps } from '../src/logique/coeur.js';
import { IMMOBILISE, LIBRE, appelerEpingle, TYPE_GISEMENT } from '../src/logique/intention.js';
import { sceneDisqueNourri } from '../src/logique/scenes.js';
import { poserGisement } from '../src/logique/sol.js';
import { deciderRivale } from '../src/logique/rivales/rivale.js';
import { GENRES_INTENTION as G } from '../src/logique/trame-format.js';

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
/** La Poussée d'un raid (rivales/carmin.js) : min(40 ; trésor S) d'un coup, la règle d'avant 182. */
const raid = (monde, c) => pousser(monde, { type: 'pousser', ...c }, POUSSEE.quantite), PRIX = 0.75;
const refus = monde => monde.evenements.filter(e => e.type === 'refus').map(e => e.code);
const sansEv = monde => { const t = instantane(monde); delete t.evenements; return JSON.stringify(t); };

// (forme d'avant : « min(40 ; trésor S) passe du trésor à poussee.reste », de 50 S puis de 25 S, par la commande)
test('J2-05 : jeton immobilisé 60 tics (cause Poussée), puis libre ; rien ne quitte le trésor à l\'ordre ; au raid, min(40 ; trésor S) passe à poussee.reste ; poussee publiée', () => {
  for (const [tresor, reste, ordre] of [[50, 0, exec], [25, 0, exec], [50, 40, raid], [25, 25, raid]]) {
    const s = scene(tresor);
    // les deux jetons sont pris par les Appels : un Appel atteint libère le sien
    s.a.etat.jetons[1].etat = LIBRE;
    ordre(s.monde, { type: 'pousser', org: 1, epingle: s.n });
    assert.deepEqual(refus(s.monde), []);
    const j = s.a.etat.jetons.findIndex(x => x.etat === IMMOBILISE);
    assert.ok(j >= 0);
    assert.deepEqual([s.a.etat.jetons[j].fin, s.a.etatJ2.jetons[j].cause, s.a.etatJ2.jetons[j].fin], [60, 1, 60]);
    const p = s.monde.etatJ2.poussees.find(x => x.org === 1);
    assert.ok(p, 'une ligne de poussee');
    assert.deepEqual([p.coeur, p.epingle, p.reste, p.fin, p.n], [0, s.n, reste, 60, reste === 0 ? 8 : 0], 'huit cellules de la tête (12, 15) à l\'épingle (20, 15)');
    assert.equal(s.a.etat.coeurs[0].tresor[0], tresor - reste);
    assert.ok(s.monde.evenements.some(e => e.type === 'poussee' && e.org === 1 && e.epingle === s.n && e.quantite === (reste === 0 ? 8 * PRIX : reste)));
    const fin = s.monde.etapes.find(x => x.nom === 'jetons').fonction;
    s.monde.tic = 59; fin(s.monde); assert.equal(s.a.etat.jetons[j].etat, IMMOBILISE);
    s.monde.tic = 60; fin(s.monde); assert.equal(s.a.etat.jetons[j].etat, LIBRE);
  }
});

// (forme d'avant : la même par la commande, dont poussee.reste était le versement)
test('J2-05 : au raid, chaque tic, q = reste/(fin − tic) va au stock de la cellule du cœur ; hK = 0 pour ce cœur jusqu\'à fin, au raid comme au chemin ; matière à 1e-12 avec poussee.reste', () => {
  for (const ordre of [raid, exec]) {
    const s = scene(50); s.a.etat.jetons[1].etat = LIBRE;
    ordre(s.monde, { type: 'pousser', org: 1, epingle: s.n });
    const p = s.monde.etatJ2.poussees.find(x => x.org === 1), M0 = matiere(s.monde, 0), c = s.ix(10, 15);
    assert.equal(p.reste, ordre === raid ? 40 : 0);
    for (let t = 0; t < 60; t++) {
      const attendu = p.reste - p.reste / (p.fin - s.monde.tic);
      avancer(s.monde);
      assert.ok(Math.abs(p.reste - attendu) <= 1e-12, `tic ${t} : reste ${p.reste} attendu ${attendu}`);
      assert.equal(s.monde.travail.hK[s.monde.pos[c]], 0, `tic ${t} : hK = 0 pour ce cœur`);
      assert.ok(Math.abs(matiere(s.monde, 0) - M0) <= 1e-12 * Math.max(1, M0), `tic ${t} : matière`);
    }
    assert.ok(Math.abs(p.reste) <= 1e-12, 'tout est versé à fin');
  }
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
// (Refondu à la décision 182 (a) : le reste est celui d'un raid ; au chemin, il n'y en a pas, et la ligne s'éteint avec son cœur, sans une cellule de plus.
// Forme d'avant : la même par la commande)
test('J2-05 : le cœur meurt pendant la Poussée — le reste d\'un raid tombe au sol de sa cellule avec le trésor ; matière à 1e-12 à chaque tic', () => {
  const s = scene(50); s.a.etat.jetons[1].etat = LIBRE;
  raid(s.monde, { org: 1, epingle: s.n });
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

test('182 (a) : le cœur meurt pendant une Poussée qui fait son chemin — plus une cellule ne s\'y paie ; matière à 1e-12 à chaque tic', () => {
  const s = scene(50); s.a.etat.jetons[1].etat = LIBRE;
  exec(s.monde, { type: 'pousser', org: 1, epingle: s.n });
  const p = s.monde.etatJ2.poussees.find(x => x.org === 1), M0 = matiere(s.monde, 0), c = s.ix(10, 15);
  for (let t = 0; t < 10; t++) avancer(s.monde);
  assert.ok(p.faites >= 2 && p.paye > 0, `${p.faites} cellules au tic 10`);
  mourirAuSol(s.monde, s.a, c, 1); assert.equal(s.a.etat.coeurs.length, 0, 'le cœur est tué');
  assert.equal(p.coeur, -1); const paye = p.paye;
  for (let t = 0; t < 60; t++) { avancer(s.monde); if (s.monde.tic <= p.fin) assert.equal(p.paye, paye); assert.ok(Math.abs(matiere(s.monde, 0) - M0) <= 1e-12 * Math.max(1, M0), `tic ${s.monde.tic} : matière`); }
});

// (Refondu à la décision 182 (a) : la ligne du raid garde son reste, celle du chemin ses cellules ; forme d'avant : la même par la commande, « qui reçoit le reste »)
test('J2-05 : un cœur de rang plus petit meurt pendant la Poussée — la ligne suit le rang de son cœur, qui reçoit le reste d\'un raid ou paie la suite du chemin ; matière à 1e-12', () => {
 for (const ordre of [raid, exec]) {
  const s = scene(0); s.a.etat.jetons[1].etat = LIBRE;
  // un second cœur, plus près de l'épingle (20, 15) : c'est lui qui pousse
  const r = s.ix(12, 15), H1 = nouveauCoeur(s.monde.K, r, s.a.etat.coeurs[0].prochain, 0);
  H1.tresor[0] = 50; s.a.etat.coeurs.push(H1); s.monde.tissu[r] = 1;
  ordre(s.monde, { type: 'pousser', org: 1, epingle: s.n });
  assert.deepEqual(refus(s.monde), []);
  const p = s.monde.etatJ2.poussees.find(x => x.org === 1), M0 = matiere(s.monde, 0);
  assert.equal(p.coeur, 1, 'le cœur de rang 1 pousse');
  for (let t = 0; t < 10; t++) avancer(s.monde);
  mourirAuSol(s.monde, s.a, s.ix(10, 15), 1);
  assert.equal(s.a.etat.coeurs.length, 1);
  assert.equal(s.a.etat.coeurs[0].cellule, r, 'le relais devient coeurs[0]');
  assert.equal(p.coeur, 0, 'la ligne suit le rang de son cœur');
  const reste = p.reste, faites = p.faites, paye = p.paye;
  assert.ok(ordre === raid ? reste > 30 : faites >= 2);
  for (let t = 0; t < 5; t++) avancer(s.monde);
  if (ordre === raid) assert.ok(p.reste < reste, `le versement continue (${p.reste} < ${reste})`);
  else assert.ok(p.faites > faites && p.paye > paye, `le chemin continue (${p.faites} > ${faites})`);
  assert.ok(Math.abs(matiere(s.monde, 0) - M0) <= 1e-12 * Math.max(1, M0), 'matière');
 }
});

// Correction après la contre-épreuve du lot corps (défaut 6) : les deux assertions de J2-05 restées sans essai.

// « Le puits se rallume sur un cœur repu » (J2-05 ; § 4.3, 4:40 : « pousser 40 S vers F3 et rallumer le puits »). Le cœur
// de la scène disqueNourri devient repu (trésor à son plafond de 15 S, Lobe gras plein) : son puits est éteint (hK = 0) bien
// que φ dépasse φC. Une Poussée prend le trésor (min(40 ; 15)) : repu tombe, hK reste 0 jusqu'à fin (Poussée), puis le puits
// tire de nouveau et le trésor se remplit. Sans Poussée, le même cœur reste repu, puits éteint, sur la même fenêtre.
// (Refondu à la décision 182 (a) et (b) : le disque est entouré de murs, la commande s'y refuse, « mur devant » ; c'est un raid qui y vide encore le trésor d'un coup.
// Forme d'avant : la même par la commande)
test('J2-05 : le puits se rallume sur un cœur repu — éteint tant qu\'il est repu ; la Poussée vide le trésor, hK = 0 jusqu\'à fin, puis le puits tire et le trésor remonte ; sans Poussée, il reste éteint', () => {
  const branche = pousse => {
    const { monde, org } = sceneDisqueNourri({ graine: 1 }), H = org.etat.coeurs[0], c = H.cellule, phiC = org.P.phiCoeur[0];
    while (H.repu[0] !== 1) { avancer(monde); assert.ok(monde.tic < 2000, 'le cœur devient repu'); }
    for (let t = 0; t < 30; t++) avancer(monde);
    assert.equal(H.repu[0], 1); assert.equal(H.tresor[0], 15, 'trésor au plafond de l\'acte I');
    const n = appelerEpingle(monde, org, 1, 13, TYPE_GISEMENT);
    if (pousse) {
      exec(monde, { type: 'pousser', org: 1, epingle: n });
      assert.deepEqual([refus(monde), H.tresor[0]], [[40], 15], 'un mur l\'arrête, rien n\'est payé'); monde.evenements.length = 0;
      raid(monde, { org: 1, epingle: n });
      assert.deepEqual(refus(monde), []);
      assert.equal(H.tresor[0], 0, 'min(40 ; 15) quitte le trésor');
    }
    const t0 = monde.tic, suite = [];
    for (let t = 0; t < 120; t++) { avancer(monde); suite.push({ dt: monde.tic - t0, repu: H.repu[0], hK: monde.travail.hK[monde.pos[c]], phi: monde.phi[0][c], tresor: H.tresor[0] }); }
    return { suite, phiC };
  };
  const sans = branche(false);
  for (const e of sans.suite) assert.ok(e.repu === 1 && e.hK === 0, `sans Poussée, +${e.dt} : repu ${e.repu}, hK ${e.hK}`);
  assert.ok(sans.suite.every(e => e.phi > sans.phiC), 'φ du cœur au-dessus de φC : le puits est éteint par repu seul');
  const avec = branche(true);
  for (const e of avec.suite) {
    assert.equal(e.repu, 0, `avec Poussée, +${e.dt} : repu tombé`);
    // (dt compte les tics après le avancer : le transport de +dt est celui du tic t0 + dt − 1, sous Poussée jusqu'à +60)
    if (e.dt <= 60) assert.equal(e.hK, 0, `+${e.dt} : hK = 0 jusqu'à fin`);
  }
  const apres = avec.suite.filter(e => e.dt > 60 && e.phi > avec.phiC);
  assert.ok(apres.length > 0 && apres.every(e => e.hK > 0), 'après fin, le puits tire dès que φ dépasse φC');
  const fin = avec.suite.find(e => e.dt === 60), dernier = avec.suite[avec.suite.length - 1];
  assert.ok(dernier.tresor > fin.tresor + 1, `le trésor se remplit de nouveau : ${fin.tresor} puis ${dernier.tresor}`);
});

// « Une Poussée d'Azur montre son épingle 60 tics avant » (J2-05 ; § 3.10.8 ; la décision et le télégraphe sont gardés par
// rivale.test, J2-12 f) : au tic de la décision, le télégraphe est publié et rien n'est poussé (trésor, ligne et jeton
// intacts) ; à tEffet = décision + 60, la Poussée part sur l'épingle montrée.
test('J2-05 : une Poussée d\'Azur montre son épingle 60 tics avant — télégraphe à la décision, rien de poussé avant tEffet, la Poussée part à tEffet sur cette épingle', () => {
  const monde = creerMonde({ largeur: 60, hauteur: 40, graine: 1, notions: ['poussee'] });
  installerRegles(monde, { structures: false });
  creerCorps(monde, { nom: 'joueur', joueur: true });
  const azur = creerCorps(monde, { nom: 'azur' }); azur.etatJ2.souche = 2; azur.etatJ2.rivale = true;
  for (let y = 10; y <= 14; y++) for (let x = 5; x <= 9; x++) naitre(monde, azur, y * monde.L + x, 1);
  azur.etat.coeurs.push(nouveauCoeur(monde.K)); azur.etat.coeurs[0].cellule = 12 * monde.L + 7; azur.etat.coeurs[0].tresor[0] = 10;
  poserGisement(monde, { x: 29, y: 12, rayon: 2, quantite: 10 });
  const n = appelerEpingle(monde, azur, 29, 12, TYPE_GISEMENT);
  const ligne = () => monde.etatJ2.poussees.find(x => x.org === azur.id && monde.tic < x.fin);
  monde.tic = 4; const s = new Int32Array(8);
  assert.equal(deciderRivale(monde, azur.id, s), G.poussee, 'Azur décide une Poussée');
  assert.equal(s[3], n); assert.equal(s[4], 64, 'tEffet = décision + 60');
  const tg = monde.evenements.find(e => e.type === 'telegraphe' && e.genre === G.poussee);
  assert.ok(tg && tg.tic === 4 && tg.tEffet === 64, 'télégraphe au tic de la décision');
  const t = azur.etatJ2.telegraphes.find(x => x.genre === G.poussee);
  assert.deepEqual([t.x, t.y, t.cible], [29, 12, n], 'l\'épingle montrée est celle de la Poussée');
  assert.equal(azur.etat.coeurs[0].tresor[0], 10, 'rien de pris au trésor avant tEffet');
  assert.equal(ligne(), undefined, 'aucune ligne de Poussée avant tEffet');
  assert.ok(!monde.evenements.some(e => e.type === 'poussee'), 'aucune Poussée publiée avant tEffet');
  monde.evenements.length = 0; monde.tic = 64;
  deciderRivale(monde, azur.id, s);
  const p = monde.evenements.find(e => e.type === 'poussee' && e.org === azur.id);
  assert.ok(p, `la Poussée part à tEffet : ${JSON.stringify(monde.evenements.map(e => e.type))}`);
  assert.equal(p.epingle, n, 'sur l\'épingle montrée');
  // (refondu à la décision 182 (a) et (d) : Azur fait son chemin aussi, treize cellules pour ses 10 S ; formes d'avant : « p.quantite, 10, 'min(40 ; trésor S)' » et 0 S au trésor)
  assert.deepEqual([p.cellules, p.quantite], [13, 13 * PRIX]);
  assert.equal(azur.etat.coeurs[0].tresor[0], 10, 'chaque cellule se paie quand elle naît');
  assert.ok(ligne() && ligne().epingle === n && ligne().fin === 64 + 60, 'la ligne de Poussée court de tEffet à tEffet + 60');
});

// Décision 69 du cahier (défaut 18 de la contre-épreuve du lot corps) : le départage par rang du cœur de la Poussée. « Le
// cœur non provisoire de org dont le corps est le plus proche de l'épingle (départage par rang) » (§ 3.10.4) : deux corps
// du même organisme, chacun avec son cœur, à la même distance (5·max + 2·min) de l'épingle (20, 15) — l'ouest finit à
// x = 12, l'est commence à x = 28 : 40 de part et d'autre —, alors que leurs cœurs n'y sont pas (10, 15) à 50 et (34, 15)
// à 70. Dans les deux ordres de coeurs[], c'est le cœur de rang 0 qui pousse : le cœur dont le corps est à égalité, même si
// lui-même est plus loin. Vu en échec sous la mutation M2b (`d <= dMin` dans coeurPlusProche : le dernier rang l'emporte).
test('J2-05 : deux corps à égale distance de l\'épingle — la Poussée prend le cœur de plus petit rang, dans les deux ordres de coeurs[], même s\'il est lui-même plus loin (départage par rang, § 3.10.4)', () => {
  for (const ordre of [['ouest', 'est'], ['est', 'ouest']]) {
    const W = 40, H = 30, monde = creerMonde({ largeur: W, hauteur: H, graine: 1 });
    installerRegles(monde, { structures: false });
    monde.etat.acte = 1;
    const a = creerCorps(monde, { nom: 'joueur', joueur: true });
    const ix = (x, y) => y * W + x;
    for (let y = 13; y <= 17; y++) { for (let x = 8; x <= 12; x++) naitre(monde, a, ix(x, y), 1); for (let x = 28; x <= 36; x++) naitre(monde, a, ix(x, y), 1); }
    const cellule = { ouest: ix(10, 15), est: ix(34, 15) };
    for (const nom of ordre) { const C = nouveauCoeur(monde.K, cellule[nom], 0, 0); C.tresor[0] = 50; a.etat.coeurs.push(C); monde.tissu[cellule[nom]] = 1; }
    composerCorps(monde);
    assert.ok(monde.corps[cellule.ouest] > 0 && monde.corps[cellule.est] > 0 && monde.corps[cellule.ouest] !== monde.corps[cellule.est], 'deux corps');
    assert.equal(a.etat.coeurs.length, 2, 'deux cœurs, aucun provisoire ajouté');
    assert.ok(a.etat.coeurs.every(C => C.provisoire === 0), 'non provisoires');
    monde.executeurs.appeler(monde, { type: 'appeler', org: 1, x: 20, y: 15, typeAppel: 'etendue' });
    const n = a.etat.intentions[0].n;
    a.etat.jetons[1].etat = LIBRE;
    exec(monde, { type: 'pousser', org: 1, epingle: n });
    assert.deepEqual(refus(monde), []);
    const p = monde.etatJ2.poussees.find(x => x.org === 1);
    assert.ok(p, 'une ligne de poussee');
    assert.equal(p.coeur, 0, `ordre ${ordre.join(', ')} : le cœur de rang 0 pousse`);
    // (refondu à la décision 182 (a) : sa première cellule, 0,75 S ; forme d'avant : « 10, … : le trésor du rang 0 donne 40 S »)
    avancerPoussees(monde);
    assert.equal(a.etat.coeurs[0].tresor[0], 50 - PRIX, `ordre ${ordre.join(', ')} : le trésor du rang 0 paie la première cellule`);
    assert.equal(a.etat.coeurs[1].tresor[0], 50, `ordre ${ordre.join(', ')} : le rang 1 garde son trésor`);
  }
});
