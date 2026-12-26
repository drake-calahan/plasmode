// L'expression du génome (cahier du jalon 2, § 3.10.14 ; J2-28 (c), (d), (e) ; lot E, tâche 2) : le prix pris au trésor et
// brûlé (ligne Pertes), au premier pouls où le trésor atteint le prix de l'acte ; l'onde de 4 cellules par pouls depuis
// la cellule du cœur ; deux jeux au plus ; refus 12 (lieu gagné) et 20 (expression en attente) ; matière exacte et
// déterminisme ; sur la scène suiteActeII (acte II : 80 S).
import test from 'node:test';
import assert from 'node:assert/strict';
import { creerPartie, avancerPartie, mondeDe, evenements, empreintePartie } from '../src/jeu/partie.js';
import { avancer, soumettre, matiere, instantane, restaurer, empreinteMonde } from '../src/logique/monde.js';
import { sceneReference } from '../src/logique/scenes.js';
import { installerLieu } from '../src/logique/lieux/regle.js';
import { creerDistances, LOIN } from '../src/logique/distances.js';
import { PC, PC_TAILLE } from '../src/logique/evolution/alleles.js';
import { prixExpression, jeuDeCellule, parametresCellule, RAYON_PAR_POULS, installerEvolution } from '../src/logique/evolution/expression.js';
import { ORGANISMES_MAX } from '../src/logique/monde.js';
import { acquerir } from '../src/logique/evolution/acquis.js';

// joue la partie jusqu'à l'événement expression (au plus `max` tics) ; rend { tic, tresorAvant, matiereAvant } du tic
function jusquA(P, max = 6000) {
  const m = mondeDe(P), o = m.organismes[1];
  evenements(P);
  for (let t = 0; t < max; t++) {
    const tresor = o.etat.coeurs[0].tresor[0], mat = matiere(m, 0);
    avancerPartie(P, 1, { auDela: true });
    const e = evenements(P).find(x => x.type === 'expression');
    if (e) return { e, tresorAvant: tresor, matiereAvant: mat };
  }
  return null;
}

// les distances (en unités de chanfrein) depuis la cellule c, murs et cellules étrangères à o bloquants
function distancesDepuis(m, o, c) {
  const D = creerDistances(m.L, m.H), bloque = new Uint8Array(m.N);
  for (let i = 0; i < m.N; i++) bloque[i] = m.mur[i] | (m.proprio[i] !== 0 && m.proprio[i] !== o ? 1 : 0);
  D.calculer(bloque, Int32Array.of(c), 1, LOIN, m.bruitLongueur > 0 ? m.facteurLongueur : null);
  return D.dist;
}

test('expression : prix de l\'acte (40 S à l\'acte I, 80 S à l\'acte II, 30 M ensuite) ; 4 cellules par pouls', () => {
  assert.deepEqual(prixExpression(1), { k: 0, quantite: 40 });
  assert.deepEqual(prixExpression(2), { k: 0, quantite: 80 });
  assert.deepEqual(prixExpression(3), { k: 2, quantite: 30 });
  assert.equal(RAYON_PAR_POULS, 4);
});

test('expression (suiteActeII) : payée au premier pouls où le trésor atteint 80 S, brûlée en Pertes, matière exacte', () => {
  const P = creerPartie({ scene: 'suiteActeII', joueur: true, expression: { locus: 0, allele: 3 } }, { graine: 7 });
  const m = mondeDe(P), o = m.organismes[1];
  // avant : aucune fin de pouls n'avait un trésor de 80 S (tic ≡ 59, après le tic)
  let avant = true;
  const r = (() => {
    evenements(P);
    for (let t = 0; t < 6000; t++) {
      const tresor = o.etat.coeurs[0].tresor[0], mat = matiere(m, 0), finPouls = m.tic % 60 === 59;
      avancerPartie(P, 1, { auDela: true });
      const e = evenements(P).find(x => x.type === 'expression');
      if (e) return { e, tresorAvant: tresor, matiereAvant: mat };
      if (finPouls && o.etat.coeurs[0].tresor[0] >= 80) avant = false;
    }
    return null;
  })();
  assert.ok(r, 'l\'expression a lieu');
  assert.ok(avant, 'aucune fin de pouls antérieure n\'avait 80 S au trésor');
  const { e } = r;
  assert.equal(e.tic % 60, 59, 'en fin de pouls');
  assert.deepEqual([e.org, e.locus, e.allele], [1, 0, 3]);
  assert.equal(o.etatJ2.expressionEnAttente, null);
  assert.equal(o.genome[0], 3, 'le génome change à l\'expression');
  const t = o.etat.coeurs[0].tresor[0];
  assert.ok(t >= 0 && t < 120 - 80 + 1e-9, `trésor ${t} après le prix`);
  assert.ok(Math.abs(matiere(m, 0) - r.matiereAvant) <= 1e-12 * Math.abs(r.matiereAvant), 'matière exacte au tic du prix');
  // la ligne Pertes du pouls suivant porte les 80 S brûlés
  const pertes0 = o.etat.cumul.pertes[0];
  avancerPartie(P, 60, { auDela: true });
  assert.ok(o.etat.bilan.termes[2] <= -80, `Pertes du pouls : ${o.etat.bilan.termes[2]}`);
  assert.ok(pertes0 >= 80);
});

test('expression (suiteActeII) : l\'onde avance de 4 cellules par pouls depuis le cœur ; deux jeux au plus ; puis un seul', () => {
  const P = creerPartie({ scene: 'suiteActeII', joueur: true, expression: { locus: 0, allele: 3 } }, { graine: 7 });
  const m = mondeDe(P), o = m.organismes[1];
  const r = jusquA(P);
  assert.ok(r);
  const depart = o.etatJ2.onde.depart;
  assert.equal(depart, o.etat.coeurs[0].cellule, 'l\'onde part de la cellule du cœur');
  assert.equal(o.etatJ2.parametresExprimes.length, 2, 'deux jeux pendant l\'onde');
  assert.equal(o.etatJ2.parametresExprimes[0][PC.mu], 1.25); assert.equal(o.etatJ2.parametresExprimes[1][PC.mu], 2);
  // une expression nouvelle attend que l'onde ait couvert le corps
  o.etatJ2.expressionEnAttente = { locus: 1, allele: 2 };
  const jeu = new Float64Array(PC_TAILLE);
  let k = 0, vus = 0, fini = false;
  for (let p = 1; p <= 40 && !fini; p++) {
    avancerPartie(P, 60, { auDela: true });
    k++;
    if (o.etatJ2.onde.depart < 0) { fini = true; break; }
    assert.equal(o.etatJ2.onde.rayon, RAYON_PAR_POULS * k, `rayon au pouls ${k}`);
    assert.equal(o.etatJ2.parametresExprimes.length, 2, 'jamais plus de deux jeux');
    assert.notEqual(o.etatJ2.expressionEnAttente, null, 'la nouvelle expression attend');
    const dist = distancesDepuis(m, 1, depart);
    for (let a = 0; a < o.n; a++) {
      const i = o.liste[a], neuf = dist[i] <= 5 * RAYON_PAR_POULS * k;
      assert.equal(jeuDeCellule(m, 1, i), neuf ? 1 : 0, `cellule ${i}, distance ${dist[i] / 5}, pouls ${k}`);
      parametresCellule(m, 1, i, jeu);
      assert.equal(jeu[PC.mu], neuf ? 2 : 1.25);
      vus += neuf ? 1 : 0;
    }
  }
  assert.ok(vus > 0 && fini, 'l\'onde a couvert le corps');
  assert.equal(o.etatJ2.parametresExprimes.length <= 2, true);
  assert.equal(o.P.mu, 2, 'le corps couvert : les paramètres de l\'organisme portent le jeu neuf');
  assert.equal(o.P.Qh, 3.95);
});

// Décision 62 du directeur (§ 0.10) : « l'expression en attente part au pouls qui suit la fin de l'onde ». À la fin de
// pouls où l'onde couvre le corps, le corps garde un seul jeu et l'expression attend, même avec le prix au trésor ; elle
// part à la fin de pouls suivante (60 tics plus tard).
test('expression (suiteActeII) : l\'expression en attente part à la fin de pouls qui suit la fin de l\'onde, pas à la même (décision 62)', () => {
  const P = creerPartie({ scene: 'suiteActeII', joueur: true, expression: { locus: 0, allele: 3 } }, { graine: 7 });
  const m = mondeDe(P), o = m.organismes[1];
  assert.ok(jusquA(P), 'la première expression a lieu');
  o.etatJ2.expressionEnAttente = { locus: 1, allele: 2 };
  const prix = prixExpression(m.etat.acte).quantite;
  let tFin = -1;
  for (let p = 1; p <= 40; p++) {
    o.etat.coeurs[0].tresor[0] = prix;   // le prix est là à chaque fin de pouls : seul l'ordre des pouls retient l'expression
    evenements(P);
    avancerPartie(P, 60, { auDela: true });
    const ev = evenements(P).filter(e => e.type === 'expression');
    if (o.etatJ2.onde.depart < 0) {
      tFin = m.tic - 1;
      assert.equal(tFin % 60, 59, 'l\'onde finit en fin de pouls');
      assert.equal(ev.length, 0, 'aucune expression à la fin de pouls où l\'onde finit');
      assert.deepEqual(o.etatJ2.expressionEnAttente, { locus: 1, allele: 2 }, 'elle attend encore');
      assert.equal(o.etatJ2.parametresExprimes.length, 1, 'le corps couvert garde un seul jeu pendant ce pouls');
      assert.equal(o.genome[1], 0, 'le génome n\'a pas changé');
      break;
    }
    assert.equal(ev.length, 0, `pouls ${p} : l'onde court, l'expression attend`);
  }
  assert.ok(tFin >= 0, 'l\'onde a fini');
  o.etat.coeurs[0].tresor[0] = prix;
  avancerPartie(P, 60, { auDela: true });
  const e = evenements(P).find(x => x.type === 'expression');
  assert.ok(e, 'l\'expression part au pouls suivant');
  assert.equal(e.tic, tFin + 60, 'à la fin de pouls qui suit la fin de l\'onde');
  assert.deepEqual([e.org, e.locus, e.allele], [1, 1, 2]);
  assert.equal(o.etatJ2.expressionEnAttente, null);
  assert.ok(o.etatJ2.onde.depart >= 0, 'une onde neuve part');
});

// un monde à notions ouvertes (exprimer comprise), acte II, avec un lieu
function mondeOuvert() {
  const { monde, org } = sceneReference({ graine: 7, bruitLongueur: 0.15 });
  monde.etat.acte = 2;
  installerLieu(monde, { nom: 'essai', fin: null, objectif: null });
  return { monde, org };
}
const refus = m => m.evenements.filter(e => e.type === 'refus' && e.tic === m.tic - 1).map(e => e.code);

// Refondu au lot E2 du J3 (partie 3 § 2.3, J3-41 : exprimer n'accepte qu'un allèle acquis, sinon « allèle non acquis ») :
// les deux allèles de l'essai sont acquis avant les commandes (acquerir). Forme d'avant : la même scène sans les deux
// appels à acquerir (au J2, tout allèle s'exprimait).
test('expression : exprimer pose l\'expression en attente ; refus 20 (une attend déjà) et 12 (lieu gagné), état intact', () => {
  const { monde: m, org } = mondeOuvert();
  acquerir(org, { locus: 0, allele: 2 }); acquerir(org, { locus: 1, allele: 1 });
  soumettre(m, { type: 'exprimer', org: 1, locus: 0, allele: 2 }); avancer(m);
  assert.deepEqual(refus(m), []);
  assert.deepEqual(org.etatJ2.expressionEnAttente, { locus: 0, allele: 2 });
  const e0 = empreinteMonde(m);
  soumettre(m, { type: 'exprimer', org: 1, locus: 1, allele: 1 });
  const s = JSON.stringify(org.etatJ2.expressionEnAttente);
  avancer(m);
  assert.deepEqual(refus(m), [20]); assert.equal(JSON.stringify(org.etatJ2.expressionEnAttente), s);
  // valeur invalide : un locus ou un allèle hors des bornes
  org.etatJ2.expressionEnAttente = null;
  soumettre(m, { type: 'exprimer', org: 1, locus: 9, allele: 1 }); avancer(m);
  assert.deepEqual(refus(m), [5]); assert.equal(org.etatJ2.expressionEnAttente, null);
  // lieu gagné
  m.etat.lieu.issue.etat = 'gagne';
  soumettre(m, { type: 'exprimer', org: 1, locus: 1, allele: 1 }); avancer(m);
  assert.deepEqual(refus(m), [12]); assert.equal(org.etatJ2.expressionEnAttente, null);
  void e0;
});

test('expression : déterminisme ; l\'instantané pris pendant l\'onde reprend au bit près', () => {
  const jouer = () => { const P = creerPartie({ scene: 'suiteActeII', joueur: true, expression: { locus: 2, allele: 2 } }, { graine: 7 }); jusquA(P); return P; };
  const A = jouer(), B = jouer();
  assert.equal(empreintePartie(A), empreintePartie(B));
  avancerPartie(A, 90, { auDela: true });
  const mA = mondeDe(A);
  assert.ok(mA.organismes[1].etatJ2.onde.depart >= 0, 'pendant l\'onde');
  const s = JSON.parse(JSON.stringify(instantane(mA)));
  const m2 = mondeDe(creerPartie({ scene: 'suiteActeII', expression: { locus: 2, allele: 2 } }, { graine: 7 }));
  restaurer(m2, s);
  assert.equal(empreinteMonde(m2), empreinteMonde(mA));
  for (let t = 0; t < 300; t++) { avancer(mA); avancer(m2); }
  assert.equal(empreinteMonde(m2), empreinteMonde(mA), 'même empreinte 300 tics après la reprise');
});

// Aucune allocation dans le tic hors des événements (§ 8 ; contre-épreuve du lot E, défaut 9) : le prix est une valeur
// gelée, rendue sans copie à chaque fin de pouls où une expression attend ; la liste des jeux et les jeux eux-mêmes sont
// gardés d'une expression à la suivante (l'onde finie ne crée pas de liste, l'ancien jeu d'une expression neuve est le
// jeu en place, et le jeu libéré par une onde sert au jeu neuf suivant).
test('expression : ni prix copié ni liste neuve dans le tic (le prix gelé, les jeux repris)', () => {
  for (const acte of [1, 2, 3]) {
    assert.equal(prixExpression(acte), prixExpression(acte), `acte ${acte} : le même objet`);
    assert.ok(Object.isFrozen(prixExpression(acte)), `acte ${acte} : gelé`);
  }
  const P = creerPartie({ scene: 'suiteActeII', joueur: true, expression: { locus: 2, allele: 2 } }, { graine: 7 });
  const m = mondeDe(P), o = m.organismes[1], J = o.etatJ2;
  assert.ok(jusquA(P), 'première expression');
  const liste = J.parametresExprimes, neuf1 = liste[1], ancien1 = liste[0];
  assert.equal(liste.length, 2);
  while (J.onde.depart >= 0) avancerPartie(P, 60, { auDela: true });
  assert.equal(J.parametresExprimes, liste, 'l\'onde finie garde la liste');
  assert.equal(J.parametresExprimes.length, 1);
  assert.equal(J.parametresExprimes[0], neuf1, 'le jeu neuf reste le même tableau');
  // une seconde expression : l'ancien jeu est le jeu en place, le jeu neuf reprend le tableau libéré par la première onde
  J.expressionEnAttente = { locus: 2, allele: 1 };
  o.etat.coeurs[0].tresor[0] = 200;
  assert.ok(jusquA(P, 120), 'seconde expression');
  assert.equal(J.parametresExprimes, liste, 'même liste');
  assert.equal(J.parametresExprimes[0], neuf1, 'l\'ancien jeu est le jeu en place');
  assert.equal(J.parametresExprimes[1], ancien1, 'le jeu neuf reprend le tableau libéré');
  assert.equal(J.parametresExprimes[1][PC.largeur0], 0.2, 'Filamenteuse (largeur0 0,2) dans le tableau repris');
});

// Second passage du J2 (08/12), contre-épreuve du lot E, mineur 8 : les tableaux de travail de l'onde et des marques, et une
// réserve de jeux (deux par organisme), sont alloués à l'installation (installerEvolution), non au premier usage dans un
// tic ; la première expression prend ses deux jeux dans la réserve.
test('expression : installerEvolution alloue la réserve de jeux et les tableaux de travail ; la première expression y prend ses jeux', () => {
  const P = creerPartie({ scene: 'suiteActeII', joueur: true, expression: { locus: 2, allele: 2 } }, { graine: 7 });
  const m = mondeDe(P), J = m.organismes[1].etatJ2, T = m.travail;
  installerEvolution(m);
  assert.equal(T.evoLibres.length, 2 * ORGANISMES_MAX, 'deux jeux par organisme');
  for (const j of T.evoLibres) assert.equal(j.length, PC_TAILLE);
  for (const nom of ['evoDist', 'evoBloque', 'evoSource', 'evoCle', 'evoJeu', 'mqVrais', 'mqBloque', 'mqSource', 'distances']) assert.ok(T[nom] !== undefined, `travail : ${nom}`);
  const reserve = new Set(T.evoLibres), evoDist = T.evoDist, mqVrais = T.mqVrais;
  installerEvolution(m);
  assert.equal(T.evoLibres.length, 2 * ORGANISMES_MAX, 'idempotente : la réserve n\'est pas doublée');
  assert.equal(T.evoDist, evoDist); assert.equal(T.mqVrais, mqVrais);
  assert.ok(jusquA(P), 'première expression');
  assert.equal(J.parametresExprimes.length, 2);
  for (const j of J.parametresExprimes) assert.ok(reserve.has(j), 'un jeu de la réserve, pas un tableau neuf');
  assert.equal(T.evoDist, evoDist, 'pas de tableau de travail neuf'); assert.equal(T.mqVrais, mqVrais);
});
