// Les marques (cahier du jalon 2, § 3.10.15 ; J2-29 ; lot E, tâche 5), chaque fait sur un état ou une suite d'événements
// fabriqués, evaluerMarques appelée aux tics voulus : une fois par lieu ; au plus 3 par catégorie et par lieu ; aucune en
// ronde 1 (tic < 1 800) sauf les faits 5 et 17 ; aucune à Éveil (rien d'offert) ; seulement les faits offerts par le lieu
// (marquesOffertes) ; formes du corps tenues 1 800 tics (à chaque fin de pouls de 1 800 tics de suite), une forme rompue
// à la dernière fin de pouls ne donne rien ; P_c et s_c (P_c = 0 quand rien n'est offert) ; champ 33 et événement marque.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  creerPartie, avancerPartie, mondeDe, evenements, etatPartie, empreintePartie, republierTrame, prendreTrame, rendreTrame, soumettreJoueur,
} from '../src/jeu/partie.js';
import { disposition } from '../src/logique/trame-format.js';
import { E_INIT, E_TB, M, E_NPISTES, NF, P_TYPE, P_CONFIRME, P_LATENT, P_ETEINTE } from '../src/logique/structures/etat.js';
import { T_FOURCHE } from '../src/logique/structures/types.js';
import { evaluerMarques, profilFin, CATEGORIE_FAIT, TENUE_FORME } from '../src/logique/evolution/marques.js';

const lieu = () => ({
  nom: 'essai', refLieu: 2000, acte: 1, largeur: 40, hauteur: 40,
  murs: { boiteRonde: { cx: 20, cy: 20, rayon: 18 } }, depart: { x: 20, y: 20 }, goutte: 40,
  gisements: [
    { numero: 0, x: 20, y: 20, rayon: 2, parCellule: 23, richesse10: 15, odorat: 6 },
    { numero: 1, x: 25, y: 20, rayon: 2, parCellule: 40, richesse10: 15, odorat: 6 },
  ],
  notions: ['appel'], fin: 9000, objectif: { type: 'flocons', n: 1, exclus: [0] },
  observateur: null, vigilanceDepart: 0, curiositeDepart: 1, zonesCachees: [],
});

// le monde du lieu fabriqué après quelques tics, faits offerts `offertes`, tableau de bord neutre (rien de défini)
function monde(offertes, source = lieu()) {
  const P = creerPartie(source, { graine: 1 });
  avancerPartie(P, 20); evenements(P);
  const m = mondeDe(P);
  m.etatJ2.lieu.marquesOffertes = offertes;
  const S = m.organismes[1].structEtat;
  S[E_INIT] = 1; for (let k = 0; k < Object.keys(M).length; k++) S[E_TB + k] = -1;
  S[E_NPISTES] = 0;
  return { P, m, org: m.organismes[1], S };
}
// les événements marque du monde, publiés depuis l'indice `depuis`
const marquesVues = (m, depuis = 0) => m.evenements.slice(depuis).filter(e => e.type === 'marque');
// evaluerMarques au tic t
function aTic(m, t) { m.tic = t; evaluerMarques(m); }

test('marques : catégories des faits de l\'acte I, tenue des formes', () => {
  const attendu = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 1, 6: 1, 7: 2, 17: 2, 8: 3, 9: 3, 10: 4, 11: 4, 12: 4, 13: 5, 14: 0, 15: 1, 16: 4 };
  for (const [f, c] of Object.entries(attendu)) assert.equal(CATEGORIE_FAIT[f], c, `fait ${f}`);
  assert.equal(TENUE_FORME, 1800);
});

test('marques : faits 2, 3, 4 ; une fois par lieu ; au plus 3 par catégorie (le fait 1, quatrième de Réseau, ne compte pas)', () => {
  const { m, org, S } = monde([1, 2, 3, 4]);
  const Mq = org.marques, n0 = m.evenements.length;
  S[E_TB + M.dependanceCoeur] = 0.5; S[E_TB + M.longueur] = 3; S[E_TB + M.gisementsRelies] = 5;
  aTic(m, 1859);
  const vus = marquesVues(m, n0);
  assert.deepEqual(vus.map(e => e.fait).sort(), [2, 3, 4]);
  for (const e of vus) { assert.equal(e.categorie, 0); assert.equal(e.org, 1); assert.equal(e.tic, 1859); }
  assert.equal(Mq[0], 3, 'lieu : 3 marques de Réseau'); assert.equal(Mq[7], 3, 'campagne : 3 marques de Réseau');
  assert.equal(org.profil[6], 3, 'profil : 3 obtenues en Réseau');
  // la Fourche tenue 10 pouls : son fait vaut, mais la catégorie est pleine
  S[E_NPISTES] = 1; const Pi = org.structPistes; Pi[P_TYPE] = T_FOURCHE; Pi[P_CONFIRME] = 1; Pi[P_LATENT] = 0; Pi[P_ETEINTE] = 0;
  for (let k = 1; k <= 12; k++) aTic(m, 1859 + 60 * k);
  assert.equal(marquesVues(m, n0).length, 3, 'rien de plus : une fois par lieu, 3 par catégorie');
  assert.equal(Mq[0], 3);
  void NF;
});

test('marques : fait 1, la Fourche tenue 10 pouls (10 fins de pouls de suite), pas 9', () => {
  const { m, org, S } = monde([1]);
  const Pi = org.structPistes, n0 = m.evenements.length;
  S[E_NPISTES] = 1; Pi[P_TYPE] = T_FOURCHE; Pi[P_CONFIRME] = 1; Pi[P_LATENT] = 0; Pi[P_ETEINTE] = 0;
  for (let k = 0; k < 9; k++) aTic(m, 1859 + 60 * k);
  assert.equal(marquesVues(m, n0).length, 0, '9 fins de pouls');
  aTic(m, 1859 + 60 * 9);
  assert.deepEqual(marquesVues(m, n0).map(e => e.fait), [1]);
});

test('marques : aucune en ronde 1 (tic < 1 800) pour un fait autre que 5 et 17 ; aucune sans offre (Éveil) ; aucune non offerte', () => {
  const a = monde([3, 4]);
  a.S[E_TB + M.dependanceCoeur] = 0.5;
  aTic(a.m, 59); aTic(a.m, 1799);
  assert.equal(marquesVues(a.m).length, 0, 'ronde 1');
  aTic(a.m, 1859);
  assert.deepEqual(marquesVues(a.m).map(e => e.fait).sort(), [3, 4], 'la condition tient encore en ronde 2 : la marque vient');
  const b = monde([]); b.S[E_TB + M.dependanceCoeur] = 0.5;
  const e0 = empreintePartie(b.P);
  aTic(b.m, 1859); aTic(b.m, 1919);
  assert.equal(marquesVues(b.m).length, 0, 'rien d\'offert (Éveil) : rien');
  b.m.tic = 20; assert.equal(empreintePartie(b.P), e0, 'rien d\'offert : evaluerMarques ne touche pas l\'état');
  const c = monde([4]); c.S[E_TB + M.dependanceCoeur] = 0.5;
  aTic(c.m, 1859);
  assert.deepEqual(marquesVues(c.m).map(e => e.fait), [4], 'le fait 3 vaut aussi, mais n\'est pas offert');
});

test('marques : formes tenues 1 800 tics (Filet, fait 14) ; rompue à la dernière fin de pouls, rien', () => {
  const { m, org, S } = monde([14]);
  S[E_TB + M.maillage] = 0.2; S[E_TB + M.gisementsRelies] = 8;
  const t0 = 1859, fins = TENUE_FORME / 60;   // 30 fins de pouls : t0 … t0 + 1 740
  for (let k = 0; k < fins - 1; k++) aTic(m, t0 + 60 * k);
  assert.equal(marquesVues(m).length, 0, `${fins - 1} fins de pouls`);
  // rompue à la 30e
  S[E_TB + M.maillage] = 0.1; aTic(m, t0 + 60 * (fins - 1));
  assert.equal(marquesVues(m).length, 0, 'rompue au tic t0 + 1 740 (le 1 800e tic de la fenêtre)');
  assert.equal(org.etatJ2.formes[0], -1);
  // reprise : une fenêtre entière depuis la reprise
  S[E_TB + M.maillage] = 0.2;
  const t1 = t0 + 60 * fins;
  for (let k = 0; k < fins - 1; k++) aTic(m, t1 + 60 * k);
  assert.equal(marquesVues(m).length, 0);
  aTic(m, t1 + 60 * (fins - 1));
  assert.deepEqual(marquesVues(m).map(e => [e.fait, e.categorie]), [[14, 0]]);
});

test('marques : faits 10 et 12 sur une ronde entière (Calme, 3 gisements reliés ; Pertes sous 10 % du revenu, cœur repu)', () => {
  for (const casser of [false, true]) {
    const { m, org, S } = monde([10, 12]);
    const B = org.etat.bilan, H = org.etat.coeurs[0];
    S[E_TB + M.gisementsRelies] = 3;
    for (let t = 1859; t <= 3599; t += 60) {
      org.etat.cran = casser && t === 2519 ? 2 : 1;
      B.termes[0] = 10; B.termes[2] = -0.5; H.repu[0] = 1;
      aTic(m, t);
    }
    const f = marquesVues(m).map(e => e.fait).sort((a, b) => a - b);
    assert.deepEqual(f, casser ? [12] : [10, 12], casser ? 'un pouls au Franc : pas de ronde au Calme' : 'les deux');
    for (const e of marquesVues(m)) { assert.equal(e.categorie, 4); assert.equal(e.tic, 3599); }
  }
  // Pertes à 20 % du revenu : pas de fait 12
  const { m, org, S } = monde([12]); S[E_TB + M.gisementsRelies] = 3;
  for (let t = 1859; t <= 3599; t += 60) { org.etat.bilan.termes[0] = 10; org.etat.bilan.termes[2] = -2; org.etat.coeurs[0].repu[0] = 1; aTic(m, t); }
  assert.equal(marquesVues(m).length, 0);
});

test('marques : fait 8 (90 % des gisements révélés), fait 11 (lieu gagné sans Trancher, noté au tic de la victoire)', () => {
  const a = monde([8]);
  const R = a.m.etat.gisementsReveles;
  for (let g = 1; g < R.length; g++) R[g] = 0;
  aTic(a.m, 1859); assert.equal(marquesVues(a.m).length, 0);
  for (let g = 1; g < R.length; g++) R[g] |= 1;
  aTic(a.m, 1919); assert.deepEqual(marquesVues(a.m).map(e => [e.fait, e.categorie]), [[8, 3]]);
  for (const coupes of [0, 1]) {
    const b = monde([11]), L = b.m.etat.lieu;
    b.org.etatJ2.evolution.coupes = coupes;
    L.issue.etat = 'gagne'; L.issue.tic = 2000; L.issue.cause = 'objectif';
    aTic(b.m, 2000);
    assert.deepEqual(marquesVues(b.m).map(e => e.fait), coupes === 0 ? [11] : [], `coupes ${coupes}`);
  }
  // la vraie victoire du lieu fabriqué tombe en ronde 1 : rien
  const c = monde([11]);
  for (let t = 0; t < 3000 && etatPartie(c.P).etat === 'enCours'; t++) avancerPartie(c.P, 1);
  assert.equal(etatPartie(c.P).etat, 'gagne');
  assert.ok(c.m.etat.lieu.issue.tic < 1800);
  assert.equal(c.org.marques[4], 0);
});

test('marques : faits 17 (Azur épargnée) et 5 (cœur dévoré) au tic de l\'acte, même en ronde 1 ; ni sort d\'une rivale, ni lieu qui ne les offre pas', () => {
  const contact = () => {
    const P = creerPartie({ scene: 'contact' }, { graine: 1 }); avancerPartie(P, 5); evenements(P);
    const m = mondeDe(P); return { P, m, org: m.organismes[1], azur: m.organismes[2] };
  };
  for (const t of [300, 2000]) {
    const { m, org, azur } = contact();
    assert.equal(azur.etatJ2.souche, 2);
    m.etatJ2.lieu.marquesOffertes = [1, 2, 3, 4, 5, 6, 8, 9, 10, 11, 12, 13, 17];
    m.tic = t; m.evenements.push({ tic: t, type: 'epargne', org: azur.id, par: 1 });
    evaluerMarques(m);
    let vus = marquesVues(m);
    assert.deepEqual(vus.map(e => [e.fait, e.categorie, e.tic]), [[17, 2, t]], `Épargner au tic ${t}`);
    assert.equal(org.marques[2], 1); assert.equal(org.profil[6 + 2], 1, 'compte au profil (Alliance)');
    assert.equal(org.profil[2], 1, 'Alliance offerte une fois');
    // le même tic rappelé (fin de pouls, puis l'appel de 0a) : pas deux fois
    evaluerMarques(m); assert.equal(marquesVues(m).length, 1);
    // un Dévorer : le fait 5, pas le 17
    m.tic = t + 1; m.evenements.push({ tic: t + 1, type: 'devore', org: azur.id, par: 1 });
    evaluerMarques(m);
    vus = marquesVues(m);
    assert.deepEqual(vus.map(e => e.fait), [17, 5]);
    assert.equal(vus[1].categorie, 1); assert.equal(org.profil[6 + 1], 1, 'compte au profil (Prédation)');
  }
  // ne la produisent pas : le sort d'une rivale sur le joueur, un acte d'un tic passé, un lieu qui ne l'offre pas
  const a = contact();
  a.m.etatJ2.lieu.marquesOffertes = [5, 17];
  a.m.tic = 400;
  a.m.evenements.push({ tic: 400, type: 'epargne', org: 1, par: a.azur.id }, { tic: 400, type: 'devore', org: 1, par: a.azur.id });
  a.m.evenements.push({ tic: 399, type: 'epargne', org: a.azur.id, par: 1 });
  evaluerMarques(a.m);
  assert.equal(marquesVues(a.m).length, 0);
  const b = contact();
  b.m.etatJ2.lieu.marquesOffertes = [1, 2, 3, 4, 8, 9, 10, 11, 12, 13];   // La lampe (fabriquée avec une rivale)
  b.m.tic = 2000; b.m.evenements.push({ tic: 2000, type: 'epargne', org: b.azur.id, par: 1 }, { tic: 2000, type: 'devore', org: b.azur.id, par: 1 });
  evaluerMarques(b.m);
  assert.equal(marquesVues(b.m).length, 0);
});

test('marques : P_c = obtenues/offertes sur la campagne (0 sans offre), s_c = P_c/Σ P ; champ 33 en fin de lieu et à la pioche', () => {
  const s = new Float64Array(6);
  profilFin([2, 1, 1, 0, 3, 0, 1, 1, 0, 0, 3, 0], s);
  const P = [0.5, 1, 0, 0, 1, 0], somme = 2.5;
  P.forEach((p, c) => assert.ok(Math.abs(s[c] - p / somme) < 1e-12, `s_${c}`));
  profilFin([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], s);
  assert.ok(s.every(v => v === 0), 'Σ P = 0 : s_c = 0');
  // le champ 33 porte les marques et s_c
  const { P: partie, m, org } = monde([3]);
  const pr = [2, 1, 1, 0, 3, 0, 1, 1, 0, 0, 3, 0]; for (let c = 0; c < 12; c++) org.profil[c] = pr[c];
  org.marques[0] = 1; org.marques[7] = 2;
  republierTrame(partie);
  const t = prendreTrame(partie), d = disposition(m.L, m.H);
  const pf = new Float32Array(t.buffer, d.parties.profilFin.decalage, d.parties.profilFin.nombre);
  const ma = new Int32Array(t.buffer, d.parties.marques.decalage, d.parties.marques.nombre);
  P.forEach((p, c) => assert.ok(Math.abs(pf[c] - p / somme) < 1e-6, `champ 33, s_${c} = ${pf[c]}`));
  assert.equal(ma[0], 1); assert.equal(ma[7], 2);
  rendreTrame(partie, t.buffer);
});

// Reprise d'un instantané au milieu des suivis des marques (contre-épreuve du lot E, défaut 5) : la Fourche (fait 1), la
// forme Filet (fait 14), la ronde au Calme (fait 10) et le chemin rouvert (fait 13) sont en cours au tic de l'instantané ;
// le monde repris donne les mêmes marques aux mêmes tics et la même empreinte, au bit près. Un suivi tenu hors de l'état
// déclaré (dans monde.travail, par exemple) est perdu à la reprise et fait échouer l'essai.
test('marques : l\'instantané pris pendant les suivis (Fourche, Filet, ronde, chemin rouvert) reprend au bit près', async () => {
  const { instantane, restaurer, empreinteMonde } = await import('../src/logique/monde.js');
  const { T_EMPREINTE } = await import('../src/logique/structures/types.js');
  const { P_N } = await import('../src/logique/structures/etat.js');
  const offertes = [1, 10, 13, 14];
  const A = monde(offertes);
  // l'état fabriqué de la k-ième fin de pouls depuis le tic 1 859 : Fourche et Empreinte de 8 cellules visibles,
  // Maillage 0,2 ; 9 gisements reliés, 8 aux fins de pouls 3 à 5 (baisse, puis retour à la 6e : chemin rouvert ; le Filet
  // tient) ; Calme, sauf à la 2e (Franc : pas de fait 10 sur la première ronde, il vient à la fin de la seconde)
  const fabriquer = (m, k) => {
    const org = m.organismes[1], S = org.structEtat, Pi = org.structPistes;
    S[E_NPISTES] = 2;
    Pi[P_TYPE] = T_FOURCHE; Pi[P_CONFIRME] = 1; Pi[P_LATENT] = 0; Pi[P_ETEINTE] = 0;
    Pi[NF + P_TYPE] = T_EMPREINTE; Pi[NF + P_CONFIRME] = 1; Pi[NF + P_LATENT] = 0; Pi[NF + P_ETEINTE] = 0; Pi[NF + P_N] = 8;
    S[E_TB + M.maillage] = 0.2; S[E_TB + M.gisementsRelies] = k >= 3 && k <= 5 ? 8 : 9;
    org.etat.cran = k === 2 ? 2 : 1;
  };
  const pas = (m, k) => { fabriquer(m, k); aTic(m, 1859 + 60 * k); };
  const COUPE = 5, FIN = 59;
  for (let k = 0; k <= COUPE; k++) pas(A.m, k);
  const E = A.org.etatJ2.evolution;
  assert.ok(E.fourche >= 0 && E.perte >= 0 && A.org.etatJ2.formes[0] >= 0, 'au tic de l\'instantané : Fourche, chemin rouvert et Filet suivis');
  assert.equal(E.ronde.calme, 0, 'ronde suivie : un pouls au Franc');
  assert.equal(marquesVues(A.m).length, 0, 'aucune marque avant l\'instantané');
  const s = JSON.parse(JSON.stringify(instantane(A.m)));
  const n0 = A.m.evenements.length;
  const B = monde(offertes);
  restaurer(B.m, s);
  assert.equal(empreinteMonde(B.m), empreinteMonde(A.m), 'empreinte à la reprise');
  for (let k = COUPE + 1; k <= FIN; k++) { pas(A.m, k); pas(B.m, k); }
  const vusA = marquesVues(A.m, n0).map(e => [e.fait, e.tic]), vusB = marquesVues(B.m).map(e => [e.fait, e.tic]);
  assert.deepEqual(vusA.map(v => v[0]).sort((a, b) => a - b), [1, 10, 13, 14], 'les quatre suivis aboutissent');
  assert.deepEqual(vusA.find(v => v[0] === 10), [10, 5399], 'fait 10 à la fin de la seconde ronde, pas de la première');
  assert.deepEqual(vusB, vusA, 'mêmes marques aux mêmes tics après la reprise');
  assert.equal(empreinteMonde(B.m), empreinteMonde(A.m), `même empreinte au tic ${1859 + 60 * FIN}`);
});

// Les faits qui n'avaient pas leur scène (contre-épreuve du lot E, défaut 4) : 6 (Morsure), 13 (chemin rouvert), 15 (Harpon)
// et 16 (Bulbe), chacun sur un état fabriqué, sous la lecture de marques.js (les lectures des faits 13 et 15, et la source
// du compte du fait 6, sont au directeur : docs/v2/j2/lot-e.md) ; le fait 9 n'a pas de source dans l'état (au directeur).
test('marques : fait 6, 100 S pris par Morsure dans le lieu (Prédation) ; 99,9 S ne suffisent pas', () => {
  const { m, org } = monde([6]);
  org.etatJ2.evolution.morsure = 99.9; aTic(m, 1859);
  assert.equal(marquesVues(m).length, 0, '99,9 S');
  org.etatJ2.evolution.morsure = 100; aTic(m, 1919);
  assert.deepEqual(marquesVues(m).map(e => [e.fait, e.categorie, e.tic]), [[6, 1, 1919]]);
  org.etatJ2.evolution.morsure = 300; aTic(m, 1979);
  assert.equal(marquesVues(m).length, 1, 'une fois par lieu');
});

test('marques : fait 13, chemin rouvert en moins de 20 s le long d\'une Empreinte d\'au moins 8 cellules (Apprentissage)', async () => {
  const { T_EMPREINTE } = await import('../src/logique/structures/types.js');
  const { P_N } = await import('../src/logique/structures/etat.js');
  // relies : les gisements reliés de chaque fin de pouls depuis 1 859 ; n : les cellules de l'Empreinte visible
  const jouer = (relies, n) => {
    const { m, org, S } = monde([13]);
    const Pi = org.structPistes;
    S[E_NPISTES] = 1; Pi[P_TYPE] = T_EMPREINTE; Pi[P_CONFIRME] = 1; Pi[P_LATENT] = 0; Pi[P_ETEINTE] = 0; Pi[P_N] = n;
    relies.forEach((r, k) => { S[E_TB + M.gisementsRelies] = r; aTic(m, 1859 + 60 * k); });
    return marquesVues(m).map(e => [e.fait, e.categorie, e.tic]);
  };
  assert.deepEqual(jouer([3, 2, 2, 3], 8), [[13, 5, 1859 + 180]], 'perdu au tic 1 919, rouvert 180 tics après');
  assert.deepEqual(jouer([3, 2, 2, 2, 2, 3], 8), [], 'rouvert 240 tics après la perte : trop tard');
  assert.deepEqual(jouer([3, 2, 3], 7), [], 'Empreinte de 7 cellules');
  assert.deepEqual(jouer([3, 3, 3, 3], 8), [], 'rien de perdu');
});

test('marques : fait 15, Harpon tenu 1 800 tics (Prédation) ; rompu à la dernière fin de pouls, rien', async () => {
  const { T_TRONC, TYPES } = await import('../src/logique/structures/types.js');
  const { P_CLASSE, P_DEB, P_N, P_A } = await import('../src/logique/structures/etat.js');
  const PART = TYPES[T_TRONC].attributs.indexOf('part');
  // un Tronc visible de classe artère, de 3 cellules du corps dont la dernière touche une rivale, portant `part` du flux
  const jouer = (parts) => {
    const { m, org, S } = monde([15]);
    const Pi = org.structPistes, Ce = org.structCellules;
    S[E_NPISTES] = 1; Pi[P_TYPE] = T_TRONC; Pi[P_CONFIRME] = 1; Pi[P_LATENT] = 0; Pi[P_ETEINTE] = 0; Pi[P_CLASSE] = 1;
    Pi[P_DEB] = 0; Pi[P_N] = 3; for (let a = 0; a < 3; a++) Ce[a] = org.liste[a];
    m.contactN.fill(0); m.contactN[org.liste[2]] = 1;
    parts.forEach((p, k) => { Pi[P_A + PART] = p; aTic(m, 1859 + 60 * k); });
    return { vus: marquesVues(m).map(e => [e.fait, e.categorie, e.tic]), m, org };
  };
  const fins = TENUE_FORME / 60;
  assert.deepEqual(jouer(new Array(fins).fill(0.4)).vus, [[15, 1, 1859 + 60 * (fins - 1)]], 'tenu 30 fins de pouls');
  assert.deepEqual(jouer([...new Array(fins - 1).fill(0.5), 0.39]).vus, [], 'rompu à la 30e (39 % du flux)');
  assert.deepEqual(jouer(new Array(fins - 1).fill(0.5)).vus, [], '29 fins de pouls');
  // sans contact au bout : rien
  const { m, org, S } = monde([15]);
  const Pi = org.structPistes, Ce = org.structCellules;
  S[E_NPISTES] = 1; Pi[P_TYPE] = T_TRONC; Pi[P_CONFIRME] = 1; Pi[P_LATENT] = 0; Pi[P_ETEINTE] = 0; Pi[P_CLASSE] = 1;
  Pi[P_DEB] = 0; Pi[P_N] = 3; for (let a = 0; a < 3; a++) Ce[a] = org.liste[a]; Pi[P_A + PART] = 0.9; m.contactN.fill(0);
  for (let k = 0; k < fins; k++) aTic(m, 1859 + 60 * k);
  assert.equal(marquesVues(m).length, 0, 'aucune cellule au contact');
});

test('marques : fait 16, Bulbe tenu 1 800 tics (Sobriété : 70 % des cellules à 12 cellules du cœur, 3 gisements reliés)', () => {
  const fins = TENUE_FORME / 60;
  const jouer = (relies) => {
    const { m, org, S } = monde([16]);
    relies.forEach((r, k) => { S[E_TB + M.gisementsRelies] = r; aTic(m, 1859 + 60 * k); });
    return { vus: marquesVues(m).map(e => [e.fait, e.categorie, e.tic]), org };
  };
  const a = jouer(new Array(fins).fill(3));
  assert.ok(a.org.n > 0, 'un corps');
  assert.deepEqual(a.vus, [[16, 4, 1859 + 60 * (fins - 1)]], 'le corps du départ, ramassé autour du cœur, tenu 30 fins de pouls');
  assert.deepEqual(jouer([...new Array(fins - 1).fill(3), 2]).vus, [], 'rompu à la 30e (2 gisements reliés)');
  // un corps fabriqué en ligne droite de 21 cellules, de (10, 20) à (30, 20) : le cœur au milieu, toutes sont à 12 cellules
  // au plus (10 pas, 11,5 au plus avec le bruit des longueurs de 0,15), c'est un Bulbe ; le cœur au bout, au plus 13 sur
  // 21 (62 %) le sont, ce n'en est pas un
  const ligne = (xCoeur) => {
    const { m, org, S } = monde([16]);
    for (let a = 0; a < org.n; a++) m.proprio[org.liste[a]] = 0;
    let n = 0; for (let x = 10; x <= 30; x++) { const i = 20 * m.L + x; m.proprio[i] = org.id; org.liste[n++] = i; }
    org.n = n; org.etat.coeurs[0].cellule = 20 * m.L + xCoeur;
    S[E_TB + M.gisementsRelies] = 3;
    for (let k = 0; k < fins; k++) aTic(m, 1859 + 60 * k);
    return marquesVues(m).map(e => e.fait);
  };
  assert.deepEqual(ligne(20), [16], 'cœur au milieu de la ligne');
  assert.deepEqual(ligne(10), [], 'cœur au bout de la ligne');
});

// Les faits 5 et 17 jusqu'à la trame (contre-épreuve du lot E, défaut 4 e). Dans une partie, la marque d'un Dévorer ou
// d'un Épargner exécuté hors d'une fin de pouls vient de l'appel d'evaluerMarques que 0a pose à l'étape 15 du tic de l'acte
// (sa tâche 7 ; traiter.js est neutre dans la base) : l'essai le fait à la main, au tic de l'acte, à la fin du tic, puis
// lit la trame que la partie écrit : l'événement marque (code 26 : catégorie, fait, organisme) et les marques du champ 33.
test('marques : faits 17 et 5 hors d\'une fin de pouls, jusqu\'à la trame du tic de l\'acte (événement 26, champ 33)', async () => {
  const F = await import('../src/logique/trame-format.js');
  for (const [type, fait, categorie] of [['epargne', 17, 2], ['devore', 5, 1]]) {
    for (const n of [300, 1830]) {
      const P = creerPartie({ scene: 'contact' }, { graine: 1 });
      avancerPartie(P, n); evenements(P);
      const m = mondeDe(P), azur = m.organismes[2];
      m.etatJ2.lieu.marquesOffertes = [5, 17];
      const t = m.tic;
      assert.notEqual(t % 60, 59, 'hors d\'une fin de pouls');
      m.evenements.push({ tic: t, type, org: azur.id, par: 1 });
      evaluerMarques(m);
      const vus = evenements(P).filter(e => e.type === 'marque');
      assert.deepEqual(vus.map(e => [e.fait, e.categorie, e.tic]), [[fait, categorie, t]], `${type} au tic ${t}`);
      republierTrame(P);
      const f = prendreTrame(P), d = disposition(m.L, m.H);
      const ev = new Int32Array(f.buffer, d.parties.evenements.decalage, d.parties.evenements.nombre);
      const ma = new Int32Array(f.buffer, d.parties.marques.decalage, d.parties.marques.nombre);
      let trouve = 0;
      for (let r = 0; r < 32 && ev[4 * r] !== 0; r++) if (ev[4 * r] === F.EVENEMENTS.marque) { assert.deepEqual([ev[4 * r + 1], ev[4 * r + 2], ev[4 * r + 3]], [categorie, fait, 1]); trouve++; }
      assert.equal(trouve, 1, 'l\'événement marque est dans la trame');
      assert.equal(ma[categorie], 1, 'champ 33 : la marque du lieu');
      assert.equal(ma[7 + categorie], 1, 'champ 33 : la marque de la campagne');
      rendreTrame(P, f.buffer);
    }
  }
});

test('marques : un Épargner ou un Dévorer refusé (raisons 1, 14, 15) ne donne pas sa marque', () => {
  // raison 1 (notion fermée), par la vraie commande : le lieu fabriqué n'ouvre que l'Appel
  const { P, m, org } = monde([5, 17]);
  soumettreJoueur(P, { type: 'traiter', cible: 2, acte: 'epargner' });
  soumettreJoueur(P, { type: 'traiter', cible: 2, acte: 'devorer' });
  avancerPartie(P, 1);
  const refus = m.evenements.filter(e => e.type === 'refus' && e.commande === 'traiter');
  assert.deepEqual(refus.map(e => e.code), [1, 1], 'deux refus « notion fermée »');
  evaluerMarques(m);
  // raisons 14 (pas à merci) et 15 (déjà épargnée), fabriquées au tic suivant
  m.tic++;
  m.evenements.push({ tic: m.tic, type: 'refus', commande: 'traiter', org: 1, raison: 'pas à merci', code: 14, epingle: 0 });
  m.evenements.push({ tic: m.tic, type: 'refus', commande: 'traiter', org: 1, raison: 'déjà épargnée', code: 15, epingle: 0 });
  evaluerMarques(m);
  assert.equal(marquesVues(m).length, 0);
  assert.equal(org.marques[1] + org.marques[2], 0);
});

// ---------------------------------------------------------------- second passage du J2 (08/12) : manques de la
// contre-épreuve du lot E (docs/v2/j2/contre-e.md, défauts 4 et 5)

// Fait 9 (Exploration) : « une exploratrice seule atteint un gisement ». La source est le compte
// org.etatJ2.evolution.exploration (le nom déclaré par corps.js, seul nom, sans alias : décision 42 b ; correction après
// contre-épreuve du lot corps, défaut 7) : les cellules nées d'une exploratrice (mère élue de son bloc) sur une cellule d'un
// gisement non vide, dans le lieu, que la croissance du lot 0a tient (décision 45) ; le fait vaut dès qu'il atteint 1.
test('marques : fait 9, une exploratrice seule atteint un gisement (le compte des cellules nées d\'exploratrice sur un gisement) ; 0 ne suffit pas', () => {
  const { m, org } = monde([9]);
  const E = org.etatJ2.evolution;
  E.exploration = 0; aTic(m, 1859);
  assert.equal(marquesVues(m).length, 0, 'aucune cellule née d\'exploratrice sur un gisement');
  E.exploration = 1; aTic(m, 1919);
  assert.deepEqual(marquesVues(m).map(e => [e.fait, e.categorie, e.tic]), [[9, 3, 1919]]);
  E.exploration = 4; aTic(m, 1979);
  assert.equal(marquesVues(m).length, 1, 'une fois par lieu');
  // en ronde 1, rien ; sans offre, rien
  const a = monde([9]); a.org.etatJ2.evolution.exploration = 1; aTic(a.m, 1799);
  assert.equal(marquesVues(a.m).length, 0, 'ronde 1');
  const b = monde([2]); b.org.etatJ2.evolution.exploration = 1; aTic(b.m, 1859);
  assert.equal(marquesVues(b.m).length, 0, 'non offert');
});

// Contre-épreuve du lot E, défaut 5 (mutation B3bis) : les faits offerts du lieu entrent au profil (offertes) une seule fois
// par lieu, quel que soit le nombre d'évaluations ; P_c et s_c (champ 33) se lisent ensuite sur ce profil.
test('marques : les faits offerts du lieu comptent une fois au profil, sur dix fins de pouls et un Épargner ; P_c et s_c au champ 33', () => {
  const { P, m, org, S } = monde([3, 9, 13, 17]);
  for (let k = 0; k < 10; k++) { S[E_TB + M.dependanceCoeur] = k === 6 ? 0.6 : 0.9; aTic(m, 1859 + 60 * k); }
  m.tic = 2500; m.evenements.push({ tic: 2500, type: 'epargne', org: 2, par: 1 }); evaluerMarques(m);
  // offertes : Réseau (3), Exploration (9 ; le fait 8 vaudrait ici, les gisements du lieu fabriqué étant tous révélés), Apprentissage (13), Alliance (17), une fois chacune
  assert.deepEqual([...org.profil.slice(0, 6)], [1, 0, 1, 1, 0, 1], 'offertes du lieu, comptées une fois');
  // obtenues : le fait 3 (Dépendance 0,6 < 0,70) à la 7e fin de pouls
  assert.deepEqual([...org.profil.slice(6, 12)], [1, 0, 0, 0, 0, 0], 'obtenues');
  assert.equal(org.etatJ2.evolution.offertes, 1);
  republierTrame(P);
  const t = prendreTrame(P), d = disposition(m.L, m.H);
  const pf = new Float32Array(t.buffer, d.parties.profilFin.decalage, d.parties.profilFin.nombre);
  assert.deepEqual([...pf].map(v => Math.round(v * 1e6) / 1e6), [1, 0, 0, 0, 0, 0], 'champ 33 : s_Réseau = 1 (P = 1/1), les autres 0');
  rendreTrame(P, t.buffer);
});
