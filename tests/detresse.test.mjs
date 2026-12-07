// Cœur en détresse (arbitrage 1 du directeur sur la correction 3 du lot A, 07/12, 16 h 10 ; révisé par l'arbitrage 2 sur
// la correction 4, 07/12, 17 h 35). La détresse est un état du cœur, avec une hystérésis : il y entre quand le corps de sa
// cellule compte moins de 15 cellules (COEUR_DETRESSE), et en sort à 20 (COEUR_SORTIE) ; elle ne s'arme qu'après que ce
// corps a compté 20 cellules au moins une fois. Un cœur en détresse n'est jamais repu (le plancher d'empreinte de la
// cellule d'un cœur repu ne s'applique pas) et son puits vers le trésor est coupé ; il n'a pas de dégel (celui de la
// correction 4, retiré, vidait le trésor en oscillant). Cellule qui meurt : la partie est perdue comme avant.
// Scène de la contre-épreuve : la boîte de J1-08 (partie de référence sans joueur, automate inerte, 12 000 tics). Sans
// aucune détresse (bad09e5), les graines 2 à 5 finissaient avec 1, 2, 1 et 1 cellules : le cœur seul, repu, 15 S de
// trésor gelé, la cellule tenue à m = 0,60 par le plancher, la partie ni perdue ni gagnée (2 940, 2 971, 3 149, 2 988 tics
// de suite sous 15 cellules). La clause « 60 s » est retirée (arbitrage 1 sur la correction 5, 07/12, 18 h 45) : son
// intention, aucune partie sans fin, est jugée par l'invariant « perdue ou un corps du cœur d'au moins 15 cellules ».
import test from 'node:test';
import assert from 'node:assert/strict';
import { jouer } from '../tools/arene.mjs';
import { creerPartie, avancerPartie, mondeDe, etatPartie } from '../src/jeu/partie.js';
import { matiere, creerMonde, avancer } from '../src/logique/monde.js';
import { installerRegles } from '../src/logique/regles.js';
import { creerCorps, naitre, mourir } from '../src/logique/corps.js';
import { placerCoeur, COEUR_DETRESSE, COEUR_SORTIE } from '../src/logique/coeur.js';
import { poserGisement } from '../src/logique/sol.js';

// la taille du corps de la cellule c (son étiquette du dernier calcul des corps, composerCorps), 0 : pas encore calculée
function corpsDe(m, org, c) {
  const lab = m.corps[c];
  let t = 0;
  for (let a = 0; a < org.n; a++) t += m.corps[org.liste[a]] === lab ? 1 : 0;
  return { lab, taille: t };
}

// ---------------------------------------------------------------- les seuils, sur une scène dessinée

// Un corps de `cellules` cellules (colonnes x = 4 à 11, lignes 5 à 7, prises dans cet ordre) sur un gisement qui le
// nourrit, sans croissance (gPointe et gExploratrice à 0 : aucune naissance d'elle-même) ; le cœur en (4, 6). vers(n) tue
// les dernières cellules (depuis x = 11) ou fait renaître les premières cases libres jusqu'à n cellules, puis joue 10 tics
// (un calcul des corps compris : une cellule neuve n'est comptée qu'à son premier calcul) et rend l'état du cœur.
function sceneSeuils(cellules) {
  const monde = creerMonde({ largeur: 30, hauteur: 14, graine: 3 });
  installerRegles(monde);
  const L = monde.L, org = creerCorps(monde, { surcharges: { gExploratrice: 0, gPointe: 0 } });
  poserGisement(monde, { k: 0, x: 8, y: 6, rayon: 6, quantite: 4000, richesse: 1.5, odorat: 0 });
  const cases = []; for (let x = 4; x <= 11; x++) for (let y = 5; y <= 7; y++) cases.push(y * L + x);
  const poser = i => { naitre(monde, org, i, 1); monde.phi[0][i] = 1; monde.provision[0][i] = org.P.capaciteReserve[0]; };
  for (let a = 0; a < cellules; a++) poser(cases[a]);
  placerCoeur(monde, org, 6 * L + 4);
  const H = org.etat.coeurs[0], T = monde.travail;
  const etat = () => ({ n: org.n, taille: T.tailleH[0], detresse: H.detresse, arme: H.arme, puits: T.hKH[1] > 0 ? 1 : 0 });
  const jouer10 = () => { for (let a = 0; a < 10; a++) avancer(monde); };
  const vers = n => {
    for (let a = cases.length - 1; a >= 0 && org.n > n; a--) if (monde.proprio[cases[a]] === org.id) mourir(monde, org, cases[a]);
    for (let a = 0; a < cases.length && org.n < n; a++) if (monde.proprio[cases[a]] === 0) poser(cases[a]);
    jouer10(); return etat();
  };
  for (let a = 0; a < 11; a++) avancer(monde);   // le premier calcul des corps (tic 9), lu par le transport du tic 10
  return { etat, vers, H, monde, org, poser };
}

test(`cœur en détresse : seuils ${COEUR_DETRESSE} et ${COEUR_SORTIE} et hystérésis, sur un corps armé (24 cellules)`, () => {
  assert.equal(COEUR_DETRESSE, 15); assert.equal(COEUR_SORTIE, 20);
  const { etat, vers } = sceneSeuils(24);
  assert.deepEqual(etat(), { n: 24, taille: 24, detresse: 0, arme: 1, puits: 1 }, '24 cellules : armé, pas en détresse');
  assert.deepEqual(vers(15), { n: 15, taille: 15, detresse: 0, arme: 1, puits: 1 }, '15 cellules : pas en détresse');
  assert.deepEqual(vers(14), { n: 14, taille: 14, detresse: 1, arme: 1, puits: 0 }, '14 cellules : en détresse, puits coupé');
  assert.deepEqual(vers(19), { n: 19, taille: 19, detresse: 1, arme: 1, puits: 0 }, '19 cellules : encore en détresse (hystérésis)');
  assert.deepEqual(vers(20), { n: 20, taille: 20, detresse: 0, arme: 1, puits: 1 }, '20 cellules : sorti de la détresse');
  assert.deepEqual(vers(15), { n: 15, taille: 15, detresse: 0, arme: 1, puits: 1 }, '15 cellules après la sortie : pas en détresse');
  assert.deepEqual(vers(14), { n: 14, taille: 14, detresse: 1, arme: 1, puits: 0 }, '14 cellules : de nouveau en détresse');
});

test(`cœur en détresse : ne s'arme qu'à ${COEUR_SORTIE} cellules (un corps de 13 cellules qui n'en a jamais compté 20 n'est pas en détresse)`, () => {
  const { etat, vers } = sceneSeuils(13);
  assert.deepEqual(etat(), { n: 13, taille: 13, detresse: 0, arme: 0, puits: 1 }, '13 cellules au départ : pas armé');
  assert.deepEqual(vers(8), { n: 8, taille: 8, detresse: 0, arme: 0, puits: 1 }, '8 cellules : pas armé, pas en détresse');
  assert.deepEqual(vers(19), { n: 19, taille: 19, detresse: 0, arme: 0, puits: 1 }, '19 cellules : pas encore armé');
  assert.deepEqual(vers(20), { n: 20, taille: 20, detresse: 0, arme: 1, puits: 1 }, '20 cellules : armé');
  assert.deepEqual(vers(14), { n: 14, taille: 14, detresse: 1, arme: 1, puits: 0 }, '14 cellules : en détresse');
});

// ---------------------------------------------------------------- corps 0 : état gardé jusqu'au calcul suivant

// Arbitrage 6 du directeur sur la correction 5 (07/12, 18 h 45 ; mutant D7 de la contre-épreuve, « connu = labH >= 0 »).
// Une cellule née depuis le dernier calcul des corps a le corps 0 ; un cœur posé dessus (refuge, migration, ou ici
// placerCoeur) garde son état (detresse, arme) jusqu'au calcul suivant, quelle que soit la taille comptée sous l'étiquette 0.
// Scène dessinée : sur la scène des seuils (24 cellules, armé ; réduit à 14 pour le second essai, en détresse), juste après un calcul des corps, `nees` cellules naissent (colonne x = 3, puis
// lignes 4 et 8), le cœur est posé sur la première, et chaque tic jusqu'au calcul suivant est lu.
function surCorpsZero(reduire, nees) {
  const S = sceneSeuils(24), { monde, org, H, poser } = S, L = monde.L, T = monde.travail;
  if (reduire > 0) S.vers(reduire);
  while (monde.tic % 10 !== 0) avancer(monde);   // le calcul des corps vient de passer (étape du tic 10·k + 9)
  const avant = { detresse: H.detresse, arme: H.arme };
  const neuves = [6 * L + 3, 5 * L + 3, 7 * L + 3];
  for (let x = 3; x <= 13; x++) neuves.push(4 * L + x, 8 * L + x);
  for (let a = 0; a < nees; a++) poser(neuves[a]);
  placerCoeur(monde, org, neuves[0]);
  const lus = [];
  for (let a = 0; a < 11; a++) {   // le transport du tic 10·k + 9 lit encore l'ancien calcul ; celui du tic suivant, le nouveau
    avancer(monde);
    lus.push({ tic: monde.tic - 1, lab: T.labH[0], taille: T.tailleH[0], detresse: H.detresse, arme: H.arme, det: T.detresseH[0] });
  }
  return { avant, lus };
}

test("cœur en détresse : un cœur posé sur une cellule née depuis le calcul des corps (corps 0) garde son état jusqu'au calcul suivant (armé, 24 cellules, une cellule neuve)", () => {
  const { avant, lus } = surCorpsZero(0, 1);
  assert.deepEqual(avant, { detresse: 0, arme: 1 });
  const zero = lus.filter(l => l.lab === 0), apres = lus.filter(l => l.lab > 0);
  assert.equal(zero.length, 10, `tics lus sous le corps 0 : ${zero.length} (${JSON.stringify(lus)})`);
  for (const l of zero) assert.deepEqual([l.detresse, l.arme, l.det], [0, 1, 0], `tic ${l.tic} : corps 0, une cellule comptée sous l'étiquette 0 (${l.taille}) ; l'état est gardé`);
  assert.equal(apres.length, 1); assert.deepEqual([apres[0].taille, apres[0].detresse, apres[0].arme], [25, 0, 1], 'au calcul suivant : 25 cellules, pas en détresse');
});

test("cœur en détresse : un cœur en détresse posé sur une cellule née depuis le calcul des corps (corps 0) y reste jusqu'au calcul suivant (14 cellules, 20 cellules neuves)", () => {
  const { avant, lus } = surCorpsZero(14, 20);
  assert.deepEqual(avant, { detresse: 1, arme: 1 });
  const zero = lus.filter(l => l.lab === 0), apres = lus.filter(l => l.lab > 0);
  assert.equal(zero.length, 10, `tics lus sous le corps 0 : ${zero.length}`);
  for (const l of zero) assert.deepEqual([l.detresse, l.det], [1, 1], `tic ${l.tic} : corps 0, ${l.taille} cellules comptées sous l'étiquette 0 ; l'état est gardé`);
  assert.equal(apres.length, 1); assert.deepEqual([apres[0].taille, apres[0].detresse], [34, 0], 'au calcul suivant : 34 cellules, sorti de la détresse');
});

// ---------------------------------------------------------------- la scène de référence : pas de détresse au départ

for (const [graine, joueur] of [[1, true], [2, false]]) {
  test(`cœur en détresse : scène de référence, graine ${graine} ${joueur ? 'avec' : 'sans'} joueur : la graine de 13 cellules n'est pas en détresse au départ (600 tics)`, () => {
    const P = creerPartie({ scene: 'reference', joueur }, { graine, journal: [] }), m = mondeDe(P), org = m.organismes[1];
    let enDetresse = 0, premier = -1;
    for (let t = 0; t < 600; t++) {
      avancerPartie(P, 1, { auDela: true });
      const d = m.travail.detresseH[0] | (org.etat.coeurs[0] ? org.etat.coeurs[0].detresse : 0);
      enDetresse += d; if (d === 1 && premier < 0) premier = m.tic - 1;
    }
    assert.equal(enDetresse, 0, `en détresse ${enDetresse} tics, dès le tic ${premier}`);
  });
}

// ---------------------------------------------------------------- la boîte de J1-08

// une boîte jouée une fois par graine, lue par les essais
const parties = new Map();
function boite(graine) {
  if (parties.has(graine)) return parties.get(graine);
  let serie = 0, pire = 0, repuDet = 0, prisDet = 0, rendDet = 0, avant = null, ecart = 0, m0 = null, prec = null, serieN = 0, pireN = 0;
  const { P } = jouer({
    source: { scene: 'reference' }, graine, automate: 'inerte', duree: 12000,
    suivre: (P) => {
      const m = mondeDe(P), org = m.organismes[1], H = org.etat.coeurs[0];
      if (m0 === null) m0 = matiere(m, 0);
      if (m.tic % 100 === 0) { const d = Math.abs(matiere(m, 0) - m0) / m0; if (d > ecart) ecart = d; }
      const vus = new Set(); let nees = 0;
      for (let a = 0; a < org.n; a++) { const i = org.liste[a]; vus.add(i); if (prec !== null && !prec.has(i)) nees++; }
      prec = vus;
      if (H === undefined || org.n === 0 || m.proprio[H.cellule] !== org.id) { serie = 0; serieN = 0; avant = null; return; }
      // (deux tics de suite en détresse : monde.travail.detresseH, posée par le transport du tic)
      const det = m.travail.detresseH[0];
      if (avant !== null && avant.det === 1 && det === 1) {
        repuDet += H.repu[0];
        prisDet += H.tresor[0] > avant.tresor + 1e-12 ? 1 : 0;   // puits coupé
        rendDet += H.tresor[0] < avant.tresor - 1e-12 ? 1 : 0;   // pas de dégel
      }
      const { lab, taille } = corpsDe(m, org, H.cellule), sous = lab !== 0 && taille < 15;
      // la série : des tics de suite avec un corps du cœur sous 15 cellules ; elle ne s'arrête qu'à 15 cellules ou plus
      // (repousser) ou à la fin. (Publiée aussi, sans seuil : la série qu'une naissance dans l'organisme arrête.)
      serie = sous ? serie + 1 : 0; if (serie > pire) pire = serie;
      serieN = sous && nees === 0 ? serieN + 1 : 0; if (serieN > pireN) pireN = serieN;
      avant = { det, tresor: H.tresor[0] };
    },
  });
  const m = mondeDe(P), org = m.organismes[1], H = org.etat.coeurs[0], e = etatPartie(P);
  const taille = H !== undefined && org.n > 0 ? corpsDe(m, org, H.cellule).taille : 0;
  const r = { pire, pireN, repuDet, prisDet, rendDet, ecart, e, taille };
  parties.set(graine, r);
  return r;
}

for (const graine of [2, 3, 4, 5]) {
  test(`cœur en détresse : boîte de J1-08, graine ${graine} : à 12 000 tics, perdue ou un corps du cœur d'au moins 15 cellules ; en détresse, jamais repu, puits coupé et pas de dégel ; matière exacte`, () => {
    const { repuDet, prisDet, rendDet, ecart, e, taille } = boite(graine);
    assert.equal(repuDet, 0, `graine ${graine} : cœur repu ${repuDet} tics en détresse`);
    assert.equal(prisDet, 0, `graine ${graine} : le trésor monte ${prisDet} tics en détresse (puits coupé)`);
    assert.equal(rendDet, 0, `graine ${graine} : le trésor baisse ${rendDet} tics en détresse (pas de dégel)`);
    assert.ok(e.etat === 'perdu' || taille >= 15, `graine ${graine} : à la fin (${e.etat}, tic ${e.tic}), un corps du cœur de ${taille} cellules`);
    assert.ok(ecart < 1e-9, `matière exacte (écart relatif ${ecart})`);
  });
  // La clause « jamais plus de 60 s sous 15 cellules sans repousser ni finir » (arbitrage 2 sur la correction 4) est
  // retirée par l'arbitrage 1 du directeur sur la correction 5 (07/12, 18 h 45) : c'était un critère du directeur, pas du
  // cahier. Son intention (aucune partie sans fin) est jugée ici : chaque boîte finit perdue ou garde un corps du cœur d'au
  // moins 15 cellules. Les séries sous 15 cellules sont publiées dans le message, sans seuil (constat gardé pour le J2 :
  // un corps de 14 cellules au trésor plein meurt avec du sol à 2 cases, le trésor ne paie jamais la croissance).
  test(`cœur en détresse : boîte de J1-08, graine ${graine} : aucune partie sans fin, la boîte finit perdue ou garde un corps du cœur d'au moins 15 cellules`, () => {
    const { pire, pireN, e, taille } = boite(graine);
    assert.ok(e.etat === 'perdu' || taille >= 15, `graine ${graine} : à la fin (${e.etat}, tic ${e.tic}), un corps du cœur de ${taille} cellules (séries sous 15 cellules, publiées sans seuil : ${pire} tics ; arrêtée par une naissance : ${pireN})`);
  });
}
