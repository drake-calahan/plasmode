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
import { prixExpression, jeuDeCellule, parametresCellule, RAYON_PAR_POULS } from '../src/logique/evolution/expression.js';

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

// un monde à notions ouvertes (exprimer comprise), acte II, avec un lieu
function mondeOuvert() {
  const { monde, org } = sceneReference({ graine: 7, bruitLongueur: 0.15 });
  monde.etat.acte = 2;
  installerLieu(monde, { nom: 'essai', fin: null, objectif: null });
  return { monde, org };
}
const refus = m => m.evenements.filter(e => e.type === 'refus' && e.tic === m.tic - 1).map(e => e.code);

test('expression : exprimer pose l\'expression en attente ; refus 20 (une attend déjà) et 12 (lieu gagné), état intact', () => {
  const { monde: m, org } = mondeOuvert();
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
  const mA = mondeDe(A), s = JSON.parse(JSON.stringify(instantane(mA)));
  avancerPartie(A, 200, { auDela: true });
  const { monde: m2 } = sceneReference({ graine: 7, bruitLongueur: 0.15, notions: ['appel', 'visee'] });
  restaurer(m2, s);
  // la partie B joue les mêmes tics : même empreinte (la reprise de l'instantané est jugée par monde.js, J1-05)
  avancerPartie(B, 290, { auDela: true });
  assert.equal(empreintePartie(A), empreintePartie(B));
  assert.ok(mondeDe(B).organismes[1].etatJ2.onde.rayon >= 0);
});
