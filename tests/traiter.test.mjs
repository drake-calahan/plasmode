// Cahier du jalon 2, § 3.10.6 et J2-10 (a à d) : la merci et Traiter (lot 0a, tâche 7).
// Merci : au pas de contact (tic ≡ 1), pour chaque cœur c d'une souche q et chaque attaquante o, si une voisine j de la
// cellule de c a N_j(o) = Σ_{i de o} f_ij − F_j > R_j, compte[c, o] += 1, sinon compte = 0 ; à 6 (un pouls), c est à
// merci de o pendant 180 tics (mercis : org q, coeur, fin, attaquant ; coeurAMerci) ; à fin sans traitement, merciLeve.
// traiter { org : o, cible : q, acte } : le cœur de q à merci de o (sinon 14) ; l'acte ouvert dans le lieu (sinon 1) ;
// Épargner deux fois la même souche dans le lieu : 15. Dévorer : chaque cellule de q en lysat de richesse 2 au sol, ses
// trésors au sol de la cellule de leur cœur, q meurt (devore, organismeMort), sans refuge. Épargner : Humeur
// max(H + 3 ; +3), Morsures de o sur q retirées (jetons verrouillés 60 tics), epargnee posé, epargne. Le Dévorer ou
// l'Épargner du joueur fait évaluer les marques à l'étape 15 de son tic (faits 5 et 17).
import test from 'node:test';
import assert from 'node:assert/strict';
import { creerMonde, avancer, soumettre, matiere, instantane, restaurer, empreinteMonde } from '../src/logique/monde.js';
import { installerRegles } from '../src/logique/regles.js';
import { creerCorps, naitre, nouveauCoeur } from '../src/logique/corps.js';
import { placerCoeur } from '../src/logique/coeur.js';
import { etapeContacts, REGLAGE_CONTACT, CONTACT } from '../src/logique/contact.js';
import { VERROUILLE } from '../src/logique/intention.js';
import { couperSegment } from '../src/logique/coupe.js';

const W = 30, H = 15;
/** Joueur (organisme 1) en x 3..9, Azur (organisme 2, souche 2) en x 10..16, y 5..9 ; cœurs en (4, 7) et (11, 7). */
function scene({ mAzur = 3, mFront = mAzur, structures = false } = {}) {
  const monde = creerMonde({ largeur: W, hauteur: H, graine: 2 });
  installerRegles(monde, { structures });
  monde.etat.acte = 1;
  const a = creerCorps(monde, { nom: 'joueur', joueur: true, surcharges: { gExploratrice: 0 } });
  const b = creerCorps(monde, { nom: 'azur', surcharges: { gExploratrice: 0 } });
  b.etatJ2.souche = 2;
  const ix = (x, y) => y * W + x;
  for (let y = 5; y <= 9; y++) for (let x = 3; x <= 16; x++) {
    const org = x <= 9 ? a : b, m = x <= 9 ? 1 : x === 10 ? mFront : mAzur, i = ix(x, y);
    naitre(monde, org, i, m);
    monde.phi[0][i] = 0.5; monde.provision[0][i] = 0.2 * m;
  }
  placerCoeur(monde, a, ix(4, 7)); placerCoeur(monde, b, ix(11, 7));
  for (let i = 0; i < monde.N; i++) { a.revele[i] = 1; b.revele[i] = 1; }
  return { monde, a, b, ix };
}
const exec = (monde, c) => monde.executeurs[c.type](monde, c);
const evs = (monde, type) => monde.evenements.filter(e => e.type === type);
const codes = monde => evs(monde, 'refus').map(e => e.code);
const sansEvenements = monde => { const t = instantane(monde); delete t.evenements; return JSON.stringify(t); };

/** Un pas de contact fabriqué au tic t (≡ 1) : livre `F` sur le front du joueur (x = 9), 0 ailleurs ; s = 0 chez Azur. */
// (décision 71 du cahier du jalon 2, montage refondu : au point adopté du contact, plus mordant, la livre 3 tue au
// premier pas la colonne d'Azur voisine du cœur, et la pression n'existe plus au deuxième ; ce pas fabriqué se joue donc à
// l'échelle du cahier, r0 1, kC 0,1, mordant 1, forme d'avant, pour laquelle il a été écrit, le réglage en jeu rendu
// ensuite. La règle de la merci (N_j > R_j, six pas de suite) ne dépend pas de l'échelle de la perte. Ancien : le pas à la
// valeur en jeu, alors celle du cahier. Assertions et seuils inchangés.)
function pas(s, t, F) {
  const { monde, a, b, ix } = s;
  monde.tic = t;
  a.livre.fill(0); b.livre.fill(0);
  for (let y = 5; y <= 9; y++) a.livre[ix(9, y)] = F;
  for (let a2 = 0; a2 < b.n; a2++) monde.travail.sK[0][b.liste[a2]] = 0;
  const garde = { ...REGLAGE_CONTACT };
  Object.assign(REGLAGE_CONTACT, { r0: CONTACT.r0, kC: CONTACT.kC, mordant: 1, paroiPerte: 0 });
  try { etapeContacts(monde); } finally { Object.assign(REGLAGE_CONTACT, garde); }
}
const ligneDe = (monde, q, o) => monde.etatJ2.mercis.find(l => l.org === q && l.attaquant === o);
/** Une merci active fabriquée : le cœur 0 de q à merci de o jusqu'à `fin`. */
function merciFabriquee(monde, q, o, fin) {
  const l = monde.etatJ2.mercis[0]; l.org = q; l.coeur = 0; l.attaquant = o; l.fin = fin; l.compte = 6;
  return l;
}

test('J2-10 a : six pas de contact de suite où la pression nette dépasse la tenue d\'une voisine du cœur : merci 180 tics, coeurAMerci', () => {
  const s = scene(), { monde, ix } = s, j = ix(10, 7);
  for (let p = 0; p < 6; p++) {
    const t = 1 + 10 * p;
    pas(s, t, 3);
    assert.ok(monde.contactPression[j] > monde.contactTenue[j], `pas ${p + 1} : N ${monde.contactPression[j]} > R ${monde.contactTenue[j]}`);
    const l = ligneDe(monde, 2, 1);
    if (p < 5) {
      assert.equal(evs(monde, 'coeurAMerci').length, 0, `pas ${p + 1} : pas encore à merci`);
      assert.ok(l && l.compte === p + 1 && l.fin < 0, `pas ${p + 1} : compte ${l && l.compte}`);
    } else {
      assert.deepEqual(evs(monde, 'coeurAMerci').map(e => [e.tic, e.coeur, e.org, e.attaquant]), [[t, 0, 2, 1]]);
      assert.deepEqual([l.org, l.coeur, l.attaquant, l.fin], [2, 0, 1, t + 180], 'à merci 180 tics');
    }
  }
  // le cœur du joueur n'est pas à merci d'Azur (Azur ne pousse pas)
  assert.equal(monde.etatJ2.mercis.filter(l => l.org === 1).length, 0);
  // le contact continue pendant la merci : un pas sans pression ne lève pas la merci
  pas(s, 61, 0);
  assert.equal(ligneDe(monde, 2, 1).fin, 51 + 180);
  // à fin, sans traitement : merciLeve, la ligne est libérée (compte remis à 0)
  const lieu = monde.etapes.find(e => e.nom === 'lieu');
  monde.tic = 51 + 179; lieu.fonction(monde);
  assert.equal(evs(monde, 'merciLeve').length, 0, 'pas avant la fin');
  monde.tic = 51 + 180; lieu.fonction(monde);
  assert.deepEqual(evs(monde, 'merciLeve').map(e => [e.tic, e.coeur, e.org, e.attaquant]), [[231, 0, 2, 1]]);
  assert.ok(monde.etatJ2.mercis.every(l => l.org === 0 && l.compte === 0 && l.fin === -1), 'lignes libres');
});

// (refondu, décision 210-1 du J3, lot T2b-7 : un pas sans pression retire un pas au compte. Forme d'avant : « un pas sans pression remet le compte à 0 ; la merci demande alors six
// nouveaux pas », à merci au tic 91, le sixième pas après la remise à 0.)
test('J2-10 a : un pas sans pression retire un pas au compte ; la merci demande de le regagner', () => {
  const s = scene(), { monde } = s;
  const suite = [3, 3, 3, 0, 3, 3, 3, 3, 3, 3];
  suite.forEach((F, p) => pas(s, 1 + 10 * p, F));
  assert.deepEqual(evs(monde, 'coeurAMerci').map(e => e.tic), [71], 'trois, deux, puis quatre de plus : à merci au huitième pas');
});

test('J2-10 a : le compte de la merci est un état déclaré (instantané, reprise, empreinte)', () => {
  const s1 = scene(), s2 = scene();
  for (let p = 0; p < 3; p++) pas(s1, 1 + 10 * p, 3);
  const photo = JSON.parse(JSON.stringify(instantane(s1.monde)));
  restaurer(s2.monde, photo);
  assert.equal(empreinteMonde(s2.monde), empreinteMonde(s1.monde));
  for (let p = 3; p < 6; p++) { pas(s1, 1 + 10 * p, 3); pas(s2, 1 + 10 * p, 3); }
  for (const s of [s1, s2]) assert.deepEqual(evs(s.monde, 'coeurAMerci').map(e => e.tic), [51], 'à merci au sixième pas, reprise comprise');
  // le compte change l'empreinte
  const s3 = scene(), e0 = empreinteMonde(s3.monde);
  pas(s3, 1, 3);
  const l = ligneDe(s3.monde, 2, 1); assert.equal(l.compte, 1);
  const e1 = empreinteMonde(s3.monde); l.compte = 2;
  assert.notEqual(empreinteMonde(s3.monde), e1); assert.notEqual(e1, e0);
});

test('J2-10 a : une merci dont le cœur meurt tombe (merciLeve à l\'étape du lieu) ; le rang suit le cœur quand un cœur de rang plus petit meurt', () => {
  const s = scene(), { monde, b, ix } = s;
  // un second cœur d'Azur (relais) ; une merci sur chacun
  const H1 = nouveauCoeur(monde.K, ix(15, 7), 0, 1); b.etat.coeurs.push(H1); monde.tissu[ix(15, 7)] = 1;
  const M = monde.etatJ2.mercis;
  Object.assign(M[0], { org: 2, coeur: 0, attaquant: 1, fin: 500, compte: 6 });
  Object.assign(M[1], { org: 2, coeur: 1, attaquant: 1, fin: 400, compte: 6 });
  monde.tic = 100;
  // la cellule du cœur 0 meurt (coupée) : le relais devient coeurs[0], sa merci le suit
  b.etat.coeurs[0].tresor[0] = 0;
  const lieu = monde.etapes.find(e => e.nom === 'lieu');
  couperSegment(monde, b, 11, 7, 11, 7, 0.5);
  assert.equal(b.etat.coeurs.length, 1); assert.equal(b.etat.coeurs[0], H1);
  assert.equal(M[1].coeur, 0, 'la merci du relais suit son rang');
  lieu.fonction(monde);
  assert.deepEqual(evs(monde, 'merciLeve').map(e => [e.coeur, e.org, e.attaquant]), [[-1, 2, 1]], 'la merci du cœur mort est levée');
  assert.equal(M[0].org, 0); assert.deepEqual([M[1].org, M[1].coeur, M[1].fin], [2, 0, 400]);
});

test('J2-10 b : refus « pas à merci » (14), « notion fermée » (1) pour un acte fermé, « déjà épargnée » (15) ; état intact', () => {
  // 14 : aucune merci
  {
    const { monde } = scene(); monde.tic = 40;
    for (const acte of ['devorer', 'epargner']) {
      const avant = sansEvenements(monde);
      exec(monde, { type: 'traiter', org: 1, cible: 2, acte });
      assert.equal(sansEvenements(monde), avant, `état intact (${acte})`);
    }
    assert.deepEqual(codes(monde), [14, 14]);
    // une merci tenue par une autre attaquante, ou finie, ne compte pas
    merciFabriquee(monde, 2, 3, 100);
    exec(monde, { type: 'traiter', org: 1, cible: 2, acte: 'devorer' });
    assert.deepEqual(codes(monde), [14, 14, 14]);
  }
  // 1 : l'acte est fermé dans le lieu
  {
    const { monde } = scene(); monde.tic = 40;
    merciFabriquee(monde, 2, 1, 100);
    monde.etatJ2.lieu.actes = ['devorer'];
    const avant = sansEvenements(monde);
    exec(monde, { type: 'traiter', org: 1, cible: 2, acte: 'epargner' });
    assert.deepEqual(codes(monde), [1]);
    assert.equal(sansEvenements(monde), avant, 'état intact');
  }
  // 15 : Épargner une seconde fois la même souche dans le lieu
  {
    const { monde, b } = scene(); monde.tic = 40;
    merciFabriquee(monde, 2, 1, 100);
    exec(monde, { type: 'traiter', org: 1, cible: 2, acte: 'epargner' });
    assert.deepEqual(codes(monde), []);
    assert.equal(b.etatJ2.epargnee, true);
    monde.tic = 300; merciFabriquee(monde, 2, 1, 400);
    const avant = sansEvenements(monde);
    exec(monde, { type: 'traiter', org: 1, cible: 2, acte: 'epargner' });
    assert.deepEqual(codes(monde), [15]);
    assert.equal(sansEvenements(monde), avant, 'état intact');
  }
});

test('J2-10 c : Dévorer — chaque cellule de la souche (tous corps) en lysat de richesse 2 au sol, trésors au sol, devore puis organismeMort ; matière à 1e-12', () => {
  const s = scene(), { monde, b, ix } = s;
  // un second corps d'Azur, détaché, avec un cœur relais
  for (let x = 22; x <= 24; x++) { naitre(monde, b, ix(x, 2), 1); monde.provision[0][ix(x, 2)] = 0.3; monde.chantier[0][ix(x, 2)] = 0.05; }
  const H1 = nouveauCoeur(monde.K, ix(23, 2), 0, 1); H1.tresor[0] = 4; b.etat.coeurs.push(H1); monde.tissu[ix(23, 2)] = 1;
  b.etat.coeurs[0].tresor[0] = 7;
  for (let t = 0; t < 30; t++) avancer(monde);
  merciFabriquee(monde, 2, 1, monde.tic + 100);
  const P = b.P, cellules = Array.from(b.liste.subarray(0, b.n));
  const attendu = new Map(cellules.map(i => [i, P.composition[0] * monde.m[i] + (P.capacite[0] * monde.m[i] + P.capaciteVeine[0] * monde.vol[i]) * monde.phi[0][i]
    + monde.provision[0][i] + monde.chantier[0][i] + monde.reserve[0][i]]));
  const c0 = b.etat.coeurs[0].cellule, c1 = H1.cellule, t0 = b.etat.coeurs[0].tresor[0], t1 = H1.tresor[0];
  attendu.set(c0, attendu.get(c0) + t0); attendu.set(c1, attendu.get(c1) + t1);
  const M0 = matiere(monde, 0), d0 = monde.etatJ2.observateur.devoresAPorter, tic = monde.tic;
  soumettre(monde, { type: 'traiter', org: 1, cible: 2, acte: 'devorer' });
  avancer(monde);
  assert.deepEqual(codes(monde), []);
  assert.equal(b.n, 0, 'plus aucune cellule');
  assert.equal(b.etat.coeurs.length, 0, 'ses cœurs sont tués');
  for (const i of cellules) {
    assert.equal(monde.proprio[i], 0);
    assert.ok(monde.richesse[0][i] >= 2, `lysat de richesse 2 en ${i}`);
    assert.ok(Math.abs(monde.reserve[0][i] - attendu.get(i)) <= 1e-9 * (1 + attendu.get(i)), `sol de ${i} : ${monde.reserve[0][i]} pour ${attendu.get(i)}`);
  }
  assert.ok(Math.abs(matiere(monde, 0) - M0) / M0 <= 1e-12, 'matière à 1e-12');
  assert.deepEqual(evs(monde, 'devore').map(e => [e.tic, e.org, e.par]), [[tic, 2, 1]]);
  assert.equal(evs(monde, 'coeurDeplace').length, 0, 'sans refuge');
  assert.equal(monde.etatJ2.observateur.devoresAPorter, d0 + 1, 'Vigilance +4 portée à la prochaine fin de ronde observée');
  assert.ok(monde.etatJ2.mercis.every(l => l.org === 0 && l.attaquant !== 2), 'les mercis de la souche dévorée tombent');
  while (monde.tic % 10 !== 0) avancer(monde);
  assert.deepEqual(evs(monde, 'organismeMort').map(e => e.org), [2]);
});

test('J2-10 d : Épargner — Humeur max(H + 3 ; +3), Morsures du joueur sur la souche retirées et leurs jetons verrouillés 60 tics, epargnee, epargne', () => {
  for (const [H0, H1] of [[-4, 3], [5, 8], [9, 10]]) {
    const { monde, a, b } = scene(); monde.tic = 40;
    b.humeur[0] = H0;
    exec(monde, { type: 'mordre', org: 1, cible: 2, x: 12, y: 6 });
    assert.equal(a.etat.intentions.length, 1);
    const n = a.etat.intentions[0].n;
    merciFabriquee(monde, 2, 1, 100);
    exec(monde, { type: 'traiter', org: 1, cible: 2, acte: 'epargner' });
    assert.deepEqual(codes(monde), []);
    assert.equal(b.humeur[0], H1, `Humeur ${H0} → ${H1}`);
    assert.deepEqual(evs(monde, 'humeur').map(e => [e.org, e.valeur, e.cause]), [[2, H1, 'epargner']]);
    assert.equal(a.etat.intentions.filter(t => t.n === n).length, 0, 'la Morsure est retirée');
    const v = a.etat.jetons.filter(j => j.etat === VERROUILLE);
    assert.deepEqual(v.map(j => j.fin), [40 + 60], 'son jeton est verrouillé 60 tics');
    assert.equal(b.etatJ2.epargnee, true);
    assert.deepEqual(evs(monde, 'epargne').map(e => [e.tic, e.org, e.par]), [[40, 2, 1]]);
    assert.equal(ligneDe(monde, 2, 1), undefined, 'la merci est traitée');
    assert.ok(b.n > 0, 'Azur vit');
  }
});

test('J2-10 d : Épargner au tic ≡ 52 avec plus de 20 cellules au chevauchement : H_A passe de +3 à +2 à la fin du pouls, epargnee reste vrai au tic ≡ 0 suivant', () => {
  const { monde, b } = scene();
  // le squelette d'Azur : toutes ses cellules (masque des veines fabriqué ; aucune passe des structures ne le récrit)
  monde.masqueVeine = new Uint8Array(monde.N);
  for (let a2 = 0; a2 < b.n; a2++) monde.masqueVeine[b.liste[a2]] = 1;
  while (monde.tic < 52) avancer(monde);
  merciFabriquee(monde, 2, 1, 1000);
  b.humeur[0] = 0;
  soumettre(monde, { type: 'traiter', org: 1, cible: 2, acte: 'epargner' });
  avancer(monde);   // le tic 52
  assert.deepEqual(codes(monde), []);
  assert.equal(b.etatJ2.epargnee, true, 'epargnee posé au tic de l\'Épargner');
  assert.equal(b.humeur[0], 3);
  while (monde.tic < 60) avancer(monde);   // jusqu'à la fin du pouls (tic 59) comprise
  assert.equal(b.humeur[0], 2, 'le chevauchement fait perdre un point à la fin du pouls');
  avancer(monde);   // le tic ≡ 0 suivant
  assert.equal(b.etatJ2.epargnee, true, 'epargnee encore vrai au tic ≡ 0 suivant');
});

test('traiter : le Dévorer ou l\'Épargner du joueur fait évaluer les marques à l\'étape 15 de son tic (faits 5 et 17), hors fin de pouls ; un refus, non', () => {
  for (const [acte, fait] of [['epargner', 17], ['devorer', 5]]) {
    const { monde } = scene({ structures: true });
    monde.etatJ2.lieu.marquesOffertes = [5, 17];
    while (monde.tic < 30) avancer(monde);
    // un refus d'abord (pas à merci) : aucune marque
    soumettre(monde, { type: 'traiter', org: 1, cible: 2, acte });
    avancer(monde);
    assert.deepEqual(codes(monde), [14]);
    assert.equal(evs(monde, 'marque').length, 0);
    merciFabriquee(monde, 2, 1, 1000);
    const tic = monde.tic;
    assert.notEqual(tic % 60, 59);
    soumettre(monde, { type: 'traiter', org: 1, cible: 2, acte });
    avancer(monde);
    assert.deepEqual(evs(monde, 'marque').map(e => [e.tic, e.fait, e.org]), [[tic, fait, 1]], `${acte} : marque au tic de l'acte`);
  }
});

test('traiter : un Dévorer décidé par une rivale passe par la même règle (le joueur en lysat, devore par la rivale)', () => {
  const { monde, a } = scene(); monde.tic = 40;
  merciFabriquee(monde, 1, 2, 100);
  const M0 = matiere(monde, 0), d0 = monde.etatJ2.observateur.devoresAPorter;
  exec(monde, { type: 'traiter', org: 2, cible: 1, acte: 'devorer' });
  assert.deepEqual(codes(monde), []);
  assert.equal(a.n, 0);
  assert.deepEqual(evs(monde, 'devore').map(e => [e.org, e.par]), [[1, 2]]);
  assert.ok(Math.abs(matiere(monde, 0) - M0) / M0 <= 1e-12);
  assert.equal(monde.etatJ2.observateur.devoresAPorter, d0, 'la Vigilance ne compte que les Dévorer du joueur');
});

// Contre-épreuve du lot 0a (défaut 5) : la merci se lit sur l'état figé de la phase 1 (forces, voisines, tenue du pas),
// avant les transferts et les morts du pas (§ 3.10.6 : « au pas de contact » ; en-tête de traiter.js). Le front d'Azur
// (x = 10, voisin du cœur (11, 7)) est maigre : ses cellules meurent au pas même où la pression les dépasse. Le compte
// avance quand même ; évalué après les morts, il ne verrait plus aucune voisine et resterait à 0.
test('J2-10 a : la merci se lit sur l\'état figé du pas — les voisines du cœur qui meurent à ce pas comptent (compte 1)', () => {
  const s = scene({ mFront: 0.09 }), { monde, ix } = s;
  pas(s, 1, 50);
  const vivantes = [5, 6, 7, 8, 9].filter(y => monde.proprio[ix(10, y)] === 2).length;
  assert.equal(vivantes, 0, 'le front d\'Azur meurt au pas');
  const l = ligneDe(monde, 2, 1);
  assert.ok(l && l.compte === 1, `compte ${l && l.compte} au premier pas`);
});

// (sprint S1, lot S1-1b, docs/v2/s1/SPEC.md § 2.9 et § 6.2 : le siège de la décision 86 a est désormais le cas « breche »,
// celui d'un lieu sans donnée `siege`, que cet essai garde mot pour mot ; le second cas, « sansBreche », où la brèche n'est
// plus une condition, est dans tests/siege-s1.test.mjs)
// Décision 86 (a) du cahier du jalon 2 : le siège. La brèche coupée (C = 1), le pas compte pour le joueur quand aucune
// cellule de la souche n'est sur un gisement nourri, même sans pression au contact ; sinon, rien ne change.
test('décision 86 (a) : le siège — brèche coupée et Azur sur aucun gisement nourri, chaque pas compte pour le joueur sans pression (merci au sixième) ; brèche non coupée, ou une cellule d\'Azur sur un gisement nourri : le pas sans pression remet à 0', async () => {
  const { poserGisement } = await import('../src/logique/sol.js');
  // assiégée : six pas sans pression, merci au sixième
  {
    const s = scene(), { monde } = s;
    monde.etatJ2.brecheC = 1;
    for (let p = 0; p < 6; p++) {
      pas(s, 1 + 10 * p, 0);
      assert.ok(!(monde.contactPression[s.ix(10, 7)] > monde.contactTenue[s.ix(10, 7)]), 'aucune pression au contact');
      if (p < 5) assert.equal(ligneDe(monde, 2, 1).compte, p + 1, `pas ${p + 1}`);
    }
    assert.deepEqual(evs(monde, 'coeurAMerci').map(e => [e.tic, e.org, e.attaquant]), [[51, 2, 1]]);
    // le siège ne vaut que pour le joueur : Azur n'a pas le joueur à merci
    assert.equal(monde.etatJ2.mercis.filter(l => l.org === 1).length, 0);
  }
  // la brèche non coupée : rien
  {
    const s = scene(), { monde } = s;
    for (let p = 0; p < 6; p++) pas(s, 1 + 10 * p, 0);
    assert.equal(ligneDe(monde, 2, 1), undefined); assert.equal(evs(monde, 'coeurAMerci').length, 0);
  }
  // une cellule d'Azur sur un gisement nourri : rien ; le gisement vidé, le siège reprend
  {
    const s = scene(), { monde, ix } = s;
    monde.etatJ2.brecheC = 1;
    poserGisement(monde, { k: 0, x: 15, y: 7, rayon: 0, quantite: 50 });
    for (let p = 0; p < 6; p++) pas(s, 1 + 10 * p, 0);
    assert.equal(ligneDe(monde, 2, 1), undefined, 'nourrie : pas de compte'); assert.equal(evs(monde, 'coeurAMerci').length, 0);
    monde.reserve[0][ix(15, 7)] = 0;
    pas(s, 61, 0);
    assert.equal(ligneDe(monde, 2, 1).compte, 1, 'le gisement vide ne nourrit plus');
  }
});

// Décision 175 (§ 0.57 du J3). Un bout délié de 30 cellules sur un flocon reçoit un cœur provisoire. Pressé six pas, ce cœur se mettait à merci et
// Dévorer emportait tout l'organisme, son vrai cœur nourri et loin de là (Premier contact, politique d'écran, graine 3, tics 3731 à 3792 : 174
// cellules perdues d'un coup). Il ne se met plus à merci tant qu'un vrai cœur vit, d'un côté comme de l'autre ; seul, il compte encore.
// Mutations qui doivent faire échouer l'essai : la garde ôtée ; la garde sans la condition du vrai cœur ; la garde pour le joueur seul ; pour la pression
// seule, pas pour le siège.
test('décision 175 : un cœur provisoire ne se met pas à merci tant que son organisme a un vrai cœur ; seul, il s\'y met ; pareil pour toi, pour Azur, et sous le siège', () => {
  const presser = (s, n = 6) => { for (let p = 0; p < n; p++) pas(s, 1 + 10 * p, 3); return evs(s.monde, 'coeurAMerci').map(e => [e.coeur, e.org]); };
  // Azur : son cœur (11, 7), au front, est provisoire ; un vrai cœur en (15, 7)
  { const s = scene(), { monde, b, ix } = s; b.etat.coeurs[0].provisoire = 1; b.etat.coeurs.push(nouveauCoeur(monde.K, ix(15, 7))); monde.tissu[ix(15, 7)] = 1;
    assert.deepEqual(presser(s), []); assert.equal(ligneDe(monde, 2, 1), undefined, 'aucune ligne de compte'); }
  { const s = scene(), { monde, b, ix } = s; b.etat.coeurs.push(nouveauCoeur(monde.K, ix(15, 7))); monde.tissu[ix(15, 7)] = 1;
    assert.deepEqual(presser(s), [[0, 2]], 'témoin : un relais n\'est pas provisoire'); }
  { const s = scene(); s.b.etat.coeurs[0].provisoire = 1; assert.deepEqual(presser(s), [[0, 2]], 'son seul cœur, même provisoire'); }
  // un vrai cœur lui revient au troisième pas : le compte commencé ne reste pas, sa ligne se libère
  { const s = scene(), { monde, b, ix } = s; b.etat.coeurs[0].provisoire = 1; for (let p = 0; p < 3; p++) pas(s, 1 + 10 * p, 3);
    assert.equal(ligneDe(monde, 2, 1).compte, 3); b.etat.coeurs.push(nouveauCoeur(monde.K, ix(15, 7))); monde.tissu[ix(15, 7)] = 1;
    pas(s, 31, 3); assert.equal(ligneDe(monde, 2, 1), undefined, 'la ligne est libre'); }
  // toi : Azur pousse sur la colonne 9 ; ton cœur de rang 1 en (8, 7), le vrai en (4, 7)
  const pousser = provisoire => {
    const s = scene(), { monde, a, b, ix } = s, H = nouveauCoeur(monde.K, ix(8, 7), 0, provisoire); a.etat.coeurs.push(H); monde.tissu[ix(8, 7)] = 1;
    const garde = { ...REGLAGE_CONTACT }; Object.assign(REGLAGE_CONTACT, { r0: CONTACT.r0, kC: CONTACT.kC, mordant: 1, paroiPerte: 0 });
    try { for (let p = 0; p < 6; p++) { monde.tic = 1 + 10 * p; a.livre.fill(0); b.livre.fill(0); for (let y = 5; y <= 9; y++) { b.livre[ix(10, y)] = 1; monde.travail.sK[0][ix(9, y)] = 0; } etapeContacts(monde); } } finally { Object.assign(REGLAGE_CONTACT, garde); }
    return evs(monde, 'coeurAMerci').map(e => [e.coeur, e.org]);
  };
  assert.deepEqual(pousser(0), [[1, 1]], 'témoin'); assert.deepEqual(pousser(1), []);
  // le siège : la brèche coupée, rien à manger pour aucun des deux ; seul le vrai cœur se met à merci
  { const s = scene(), { monde, b, ix } = s, H = nouveauCoeur(monde.K, ix(15, 7), 0, 1); b.etat.coeurs.push(H); monde.tissu[ix(15, 7)] = 1; monde.etatJ2.brecheC = 1;
    for (let p = 0; p < 6; p++) pas(s, 1 + 10 * p, 0);
    assert.deepEqual(evs(monde, 'coeurAMerci').map(e => [e.coeur, e.org]), [[0, 2]]); }
});

// Lot R7 du J3 (partie 2 § 3.5 ; Choix du lot, lot-r7.md : sous Pacte, la paire du joueur et de la rivale est sautée en
// entier, merci comprise). Écrit après le code, contre la mutation C2 de tools/sondes/mutations-r7.mjs (la merci de la
// paire sous Pacte évaluée), qui survivait. Le même montage que J2-10 a : six pas où le joueur presse le cœur d'Azur ;
// sous Pacte, aucune ligne de merci ni coeurAMerci ; le témoin sans Pacte est à merci au sixième pas (tic 51).
test('J3-29 (3) suite (lot R7) : sous Pacte, le cœur de la rivale pressé par le joueur six pas de suite n\'est pas mis à merci ; le témoin sans Pacte l\'est', () => {
  for (const pacte of [true, false]) {
    const s = scene(), { monde, b } = s;
    if (pacte) b.etatJ2.pacte.fin = 100000;
    for (let p = 0; p < 6; p++) pas(s, 1 + 10 * p, 3);
    if (pacte) {
      assert.equal(evs(monde, 'coeurAMerci').length, 0, 'sous Pacte : aucune merci');
      assert.equal(ligneDe(monde, 2, 1), undefined, 'sous Pacte : aucun compte');
    } else assert.deepEqual(evs(monde, 'coeurAMerci').map(e => [e.tic, e.org, e.attaquant]), [[51, 2, 1]], 'témoin');
  }
});
