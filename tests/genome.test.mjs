// Le génome et le lot des 11 allèles de la première pioche (cahier du jalon 2, § 3.10.14 ; lot E, tâche 1) : 8 locus,
// sauvage par défaut, les valeurs des 11 allèles, le jeu de paramètres d'un génome (la disposition des paramètres par
// cellule, lue par le point d'appel parametresCellule), et le génome porté d'un lieu au suivant par porteePartie.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  LOCUS, NOMS_LOCUS, L_PLASTICITE, L_RYTHME, L_LARGEUR, L_PAROI, L_METABOLISME, SAUVAGE, hash32,
} from '../src/logique/evolution/genome.js';
import {
  LOT_PREMIERE_PIOCHE, PC, PC_TAILLE, jeuSauvage, jeuGenome, appliquerJeu, allele, dansLot, dansPremierePioche, periodeArythmie,
} from '../src/logique/evolution/alleles.js';
import { creerPartie, avancerPartie, porteePartie, mondeDe } from '../src/jeu/partie.js';

const proche = (a, b, eps = 1e-12) => Math.abs(a - b) <= eps;

test('génome : 8 locus nommés, de 0 (sauvage) à 3', () => {
  assert.equal(LOCUS, 8);
  assert.deepEqual(NOMS_LOCUS, ['plasticite', 'rythme', 'largeur', 'paroi', 'metabolisme', 'memoire', 'conduction', 'reproduction']);
  assert.deepEqual([L_PLASTICITE, L_RYTHME, L_LARGEUR, L_PAROI, L_METABOLISME], [0, 1, 2, 3, 4]);
  assert.equal(SAUVAGE, 0);
});

// (lot E1 du J3, partie 3 § 2.1) ALLELES est devenu le lot de l'acte II (21 allèles, J3-40) ; le lot de la première
// pioche, qui reste celui du J2 (partie 3 § 2.5), est LOT_PREMIERE_PIOCHE (les 11 allèles de l'acte I). Refondu une fois ;
// forme d'avant :
//   assert.equal(ALLELES.length, 11);
//   const noms = ALLELES.map(a => `${NOMS_LOCUS[a.locus]}.${a.allele}.${a.nom}`);
//   …
//   for (const a of ALLELES) assert.ok(dansLot(a.locus, a.allele));
//   assert.ok(!dansLot(L_PAROI, 1) && !dansLot(L_METABOLISME, 3) && !dansLot(L_PLASTICITE, 0) && !dansLot(5, 1));
//   assert.equal(allele(L_RYTHME, 2).nom, 'Bradycarde');
//   assert.equal(allele(L_PAROI, 1), null);
test('génome : le lot de la première pioche compte 11 allèles, Paroi et les locus sans aperçu en sont absents', () => {
  assert.equal(LOT_PREMIERE_PIOCHE.length, 11);
  const noms = LOT_PREMIERE_PIOCHE.map(a => `${NOMS_LOCUS[a.locus]}.${a.allele}.${a.nom}`);
  assert.deepEqual(noms, [
    'plasticite.1.Maillée', 'plasticite.2.Fidèle', 'plasticite.3.Tranchante',
    'rythme.1.Tachycarde', 'rythme.2.Bradycarde', 'rythme.3.Arythmie',
    'largeur.1.Filamenteuse', 'largeur.2.Nappe', 'largeur.3.Éclaireuse',
    'metabolisme.1.Fermentation', 'metabolisme.2.Charognard',
  ]);
  for (const a of LOT_PREMIERE_PIOCHE) assert.ok(dansPremierePioche(a.locus, a.allele) && dansLot(a.locus, a.allele));
  assert.ok(!dansPremierePioche(L_PAROI, 1) && !dansPremierePioche(L_METABOLISME, 3) && !dansPremierePioche(L_PLASTICITE, 0) && !dansPremierePioche(5, 1));
  assert.equal(allele(L_RYTHME, 2).nom, 'Bradycarde');
  assert.ok(!LOT_PREMIERE_PIOCHE.includes(allele(L_PAROI, 1)), 'Paroi hors de la première pioche');
});

test('génome : le jeu sauvage (μ 1,25, Qh 9 ; battement 6 s ; front 0,5 + 2φ ; entretien 0,010)', () => {
  const j = new Float64Array(PC_TAILLE);
  jeuSauvage(j);
  assert.equal(j[PC.mu], 1.25); assert.equal(j[PC.Qh], 9);
  assert.equal(j[PC.periode], 60); assert.equal(j[PC.coutPompe], 1);
  assert.equal(j[PC.largeur0], 0.5); assert.equal(j[PC.largeur1], 2);
  assert.equal(j[PC.inertie], 2); assert.equal(j[PC.rayons], 5); assert.equal(j[PC.bloc], 16); assert.equal(j[PC.coutExploration], 1);
  assert.equal(j[PC.entretien], 0.01); assert.equal(j[PC.extraction], 0.3); assert.equal(j[PC.entretienVeine], 1);
  assert.equal(j[PC.richesseDetritus], 1); assert.equal(j[PC.floconsFrais], 1); assert.equal(j[PC.arythmie], 0);
  const g = new Uint8Array(8), k = new Float64Array(PC_TAILLE);
  jeuGenome(g, k);
  assert.deepEqual([...k], [...j], 'le génome sauvage donne le jeu sauvage');
});

test('génome : les valeurs des 11 allèles (§ 3.10.14)', () => {
  const jeu = (locus, a) => { const g = new Uint8Array(8); g[locus] = a; const j = new Float64Array(PC_TAILLE); jeuGenome(g, j); return j; };
  // Plasticité
  let j = jeu(L_PLASTICITE, 1); assert.equal(j[PC.mu], 0.75); assert.equal(j[PC.Qh], 38.9);
  j = jeu(L_PLASTICITE, 2); assert.equal(j[PC.mu], 1); assert.equal(j[PC.Qh], 15.57);
  j = jeu(L_PLASTICITE, 3); assert.equal(j[PC.mu], 2); assert.equal(j[PC.Qh], 3.95);
  // Rythme : battement, diastole (seconde moitié), prix de la pompe ; Arythmie : entretien des veines + 15 %
  j = jeu(L_RYTHME, 1); assert.equal(j[PC.periode], 30); assert.equal(j[PC.periode] / 2, 15); assert.equal(j[PC.coutPompe], 2);
  j = jeu(L_RYTHME, 2); assert.equal(j[PC.periode], 120); assert.equal(j[PC.periode] / 2, 60); assert.equal(j[PC.coutPompe], 0.5);
  j = jeu(L_RYTHME, 3); assert.equal(j[PC.arythmie], 1); assert.ok(proche(j[PC.entretienVeine], 1.15)); assert.equal(j[PC.mu], 1.25);
  // Largeur
  j = jeu(L_LARGEUR, 1); assert.equal(j[PC.largeur0], 0.2); assert.equal(j[PC.largeur1], 1); assert.equal(j[PC.inertie], 3); assert.equal(j[PC.rayons], 3);
  j = jeu(L_LARGEUR, 2); assert.equal(j[PC.largeur0], 1); assert.equal(j[PC.largeur1], 3);
  j = jeu(L_LARGEUR, 3); assert.equal(j[PC.bloc], 10); assert.equal(j[PC.coutExploration], 2);
  // Métabolisme
  j = jeu(L_METABOLISME, 1); assert.equal(j[PC.entretien], 0.0085); assert.equal(j[PC.extraction], 0.24);
  j = jeu(L_METABOLISME, 2); assert.equal(j[PC.richesseDetritus], 1.5); assert.equal(j[PC.floconsFrais], 0.7);
  // deux locus à la fois : chacun écrit les siens
  const g = new Uint8Array(8); g[L_PLASTICITE] = 3; g[L_RYTHME] = 2; const k = new Float64Array(PC_TAILLE); jeuGenome(g, k);
  assert.equal(k[PC.mu], 2); assert.equal(k[PC.periode], 120); assert.equal(k[PC.largeur1], 2);
});

test('génome : Arythmie, T_c = 40 + hash32(o, c, rang_c, graine) mod 41 tics, entre 40 et 80, déterministe', () => {
  const vus = new Set();
  for (let r = 0; r < 400; r++) {
    const t = periodeArythmie(1, 0, r, 7);
    assert.ok(Number.isInteger(t) && t >= 40 && t <= 80, `T_c ${t}`);
    assert.equal(t, periodeArythmie(1, 0, r, 7));
    vus.add(t);
  }
  assert.ok(vus.size > 30, 'les périodes varient d\'un battement à l\'autre');
  assert.equal(periodeArythmie(1, 0, 5, 7), 40 + (hash32(hash32(hash32(1, 0), 5), 7) % 41));
});

test('génome : appliquerJeu écrit le jeu dans les paramètres de l\'organisme (μ, Qh, battement, pompe, front, bloc, entretien)', () => {
  const P = creerPartie({ scene: 'reference' }, { graine: 7 }), org = mondeDe(P).organismes[1];
  const p0 = { ...org.P, entretien: [...org.P.entretien], entretienVeine: [...org.P.entretienVeine] };
  const g = new Uint8Array(8); g[L_PLASTICITE] = 1; g[L_RYTHME] = 1; g[L_LARGEUR] = 2; g[L_METABOLISME] = 1;
  const j = new Float64Array(PC_TAILLE); jeuGenome(g, j);
  appliquerJeu(org.P, j, org.etat.entretien1);
  assert.equal(org.P.mu, 0.75); assert.equal(org.P.Qh, 38.9);
  assert.equal(org.P.periodePouls, 30); assert.equal(org.P.refractaire, 15);
  assert.ok(proche(org.P.coutPompe, 2 * p0.coutPompe));
  assert.equal(org.P.largeur0, 1); assert.equal(org.P.largeur1, 3);
  assert.equal(org.P.entretien[0], 0.0085); assert.equal(org.etat.entretien1[0], 0.0085); assert.equal(org.P.absorption, 0.24);
  // retour au sauvage : les paramètres de départ
  jeuSauvage(j); appliquerJeu(org.P, j, org.etat.entretien1);
  for (const c of ['mu', 'Qh', 'periodePouls', 'refractaire', 'coutPompe', 'largeur0', 'largeur1', 'wInertie', 'bloc', 'absorption']) assert.equal(org.P[c], p0[c], c);
  assert.equal(org.P.entretien[0], p0.entretien[0]); assert.equal(org.P.entretienVeine[0], p0.entretienVeine[0]);
});

test('génome : sauvage à la création, porté par porteePartie au lieu suivant, et exprimé dès le tic 0', () => {
  const P = creerPartie({ scene: 'reference' }, { graine: 7 });
  const o1 = mondeDe(P).organismes[1];
  assert.deepEqual([...o1.genome], [0, 0, 0, 0, 0, 0, 0, 0], 'génome sauvage par défaut');
  assert.equal(o1.P.mu, 1.25);
  o1.genome[L_PLASTICITE] = 3; o1.genome[L_RYTHME] = 2;
  avancerPartie(P, 5, { auDela: true });
  const porte = porteePartie(P);
  assert.deepEqual(porte.genome, [3, 2, 0, 0, 0, 0, 0, 0]);
  const Q = creerPartie({ scene: 'reference' }, { graine: 8, porte });
  const q1 = mondeDe(Q).organismes[1];
  assert.deepEqual([...q1.genome], [3, 2, 0, 0, 0, 0, 0, 0], 'le génome porté');
  assert.equal(q1.P.mu, 2, 'Tranchante exprimée dès le tic 0'); assert.equal(q1.P.Qh, 3.95);
  assert.equal(q1.P.periodePouls, 120, 'Bradycarde exprimée dès le tic 0');
  // une partie sans état porté reste sauvage
  assert.equal(mondeDe(creerPartie({ scene: 'reference' }, { graine: 8 })).organismes[1].P.mu, 1.25);
});
