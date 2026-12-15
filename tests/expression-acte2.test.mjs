// J3-41 Expression de l'acte II (cahier du jalon 3, partie 3 § 2.3 ; lot E2), six points, et l'essai de la décision 88 (e)
// (une onde d'expression, mode 2 de modeJeu, passe sur l'une des règles propres d'E1b).
// 1. exprimer d'un allèle non acquis : refus « allèle non acquis » (30), état intact (empreinte du jumeau).
// 2. Retour au sauvage, puis retour à l'allèle : deux expressions, 80 S chacune, brûlées (ligne Pertes).
// 3. Une carte choisie en fin de La lampe (portée dans expressionEnAttente) est débitée du trésor du lieu suivant au premier
//    pouls où il atteint 80 S, et l'onde part alors du cœur. Le lieu Carmin vient au lot L3 : l'essai joue la scène
//    suiteActeII (la place de référence à l'acte II) avec l'état porté de La lampe ; L3 le rejoue sur Carmin.
// 4. Après lieuGagne, exprimer est refusé (raison 12).
// 5. Une greffe dans une case pleine remplace l'ancienne, qui reste acquise.
// 6. Pendant l'attente, le plafond du cœur vaut le prix (décision 46 du J2).
// L'acquis (§ 2.3) : un champ de bits de 32 par organisme, bit 3·l + (a − 1) pour l'allèle a du locus l, bits 24 à 30 pour
// les greffes 1 à 7 ; le sauvage est toujours acquis.
import test from 'node:test';
import assert from 'node:assert/strict';
import { avancer, soumettre, matiere, empreinteMonde, instantane, restaurer } from '../src/logique/monde.js';
import { sceneReference } from '../src/logique/scenes.js';
import { installerLieu } from '../src/logique/lieux/regle.js';
import { acquerir, estAcquis, bitCarte } from '../src/logique/evolution/acquis.js';
import { etapeExpression, prixExpression } from '../src/logique/evolution/expression.js';
import { exprimerGenome, PC, PC_TAILLE } from '../src/logique/evolution/alleles.js';
import { plafondCoeur, placerCoeur } from '../src/logique/coeur.js';
import { nouveauCoeur, creerCorps, naitre } from '../src/logique/corps.js';
import { creerMonde } from '../src/logique/monde.js';
import { installerRegles } from '../src/logique/regles.js';
import { creerDistances, LOIN, PAS } from '../src/logique/distances.js';
import { modeJeu } from '../src/logique/appels.js';
import { placeJeu } from '../src/logique/evolution/regles-propres.js';
import { creerPartie, avancerPartie, mondeDe, evenements, porteePartie } from '../src/jeu/partie.js';

// un monde à notions ouvertes (exprimer comprise), acte II, avec un lieu (comme tests/expression.test.mjs)
function mondeOuvert(graine = 7) {
  const { monde, org } = sceneReference({ graine, bruitLongueur: 0.15 });
  monde.etat.acte = 2;
  installerLieu(monde, { nom: 'essai', fin: null, objectif: null });
  return { monde, org };
}
// la commande c exécutée tout de suite (l'exécuteur de commandes.js) ; rend les refus qu'elle publie
function executer(m, c) {
  const n = m.evenements.length;
  m.executeurs[c.type](m, c);
  return m.evenements.slice(n).filter(e => e.type === 'refus').map(e => [e.commande, e.raison, e.code]);
}
// la fin de pouls suivante (tic ≡ 59 mod 60), jouée par la seule étape de l'expression ; rend les événements publiés
function finDePoulsSeule(m) {
  m.tic += 59 - (m.tic % 60);
  const n = m.evenements.length;
  etapeExpression(m);
  const e = m.evenements.slice(n);
  m.tic += 1;
  return e;
}
// fins de pouls seules jusqu'à la fin de l'onde en cours (au plus 60)
function finirOnde(m, org) {
  for (let k = 0; k < 60 && org.etatJ2.onde.depart >= 0; k++) finDePoulsSeule(m);
  assert.equal(org.etatJ2.onde.depart, -1, 'l\'onde a couvert le corps');
}

test('J3-41, acquis (§ 2.3) : bit 3·l + (a − 1) pour l\'allèle a du locus l, bits 24 à 30 pour les greffes 1 à 7 ; le sauvage toujours acquis', () => {
  assert.equal(bitCarte({ locus: 0, allele: 1 }), 1);
  assert.equal(bitCarte({ locus: 0, allele: 3 }), 1 << 2);
  assert.equal(bitCarte({ locus: 4, allele: 3 }), 1 << 14);
  assert.equal(bitCarte({ locus: 7, allele: 3 }), 1 << 23);
  assert.equal(bitCarte({ greffe: 1 }), 1 << 24);
  assert.equal(bitCarte({ greffe: 7 }), 2 ** 30);
  assert.equal(bitCarte({ locus: 5, allele: 0 }), 0, 'le sauvage n\'a pas de bit');
  const { org } = mondeOuvert();
  assert.ok(org.acquis instanceof Uint32Array && org.acquis.length === 1, 'org.acquis : Uint32 × 1, déclaré');
  assert.ok(org.greffeOfferte instanceof Uint8Array && org.greffeOfferte.length === 1, 'org.greffeOfferte : Uint8 × 1, déclaré');
  assert.equal(org.acquis[0], 0);
  for (let l = 0; l < 8; l++) assert.ok(estAcquis(org, { locus: l, allele: 0 }), `sauvage du locus ${l}`);
  assert.ok(!estAcquis(org, { locus: 4, allele: 3 }));
  acquerir(org, { locus: 4, allele: 3 }); acquerir(org, { greffe: 3 }); acquerir(org, { locus: 7, allele: 3 });
  assert.ok(estAcquis(org, { locus: 4, allele: 3 }) && estAcquis(org, { greffe: 3 }) && estAcquis(org, { locus: 7, allele: 3 }));
  assert.ok(!estAcquis(org, { locus: 4, allele: 2 }) && !estAcquis(org, { greffe: 2 }));
  assert.equal(org.acquis[0], (1 << 14) + 2 ** 26 + (1 << 23));
});

test('J3-41 (1) : exprimer un allèle non acquis est refusé « allèle non acquis » (30), état intact ; une greffe non acquise de même (Choix) ; acquis, il attend', () => {
  for (const c of [{ type: 'exprimer', org: 1, locus: 3, allele: 1 }, { type: 'exprimer', org: 1, greffe: 2, case: 0 }]) {
    const A = mondeOuvert(), B = mondeOuvert();
    const n = A.monde.evenements.length;
    soumettre(A.monde, c); avancer(A.monde); avancer(B.monde);
    const r = A.monde.evenements.slice(n).filter(e => e.type === 'refus').map(e => [e.commande, e.raison, e.code]);
    assert.deepEqual(r, [['exprimer', 'allèle non acquis', 30]], JSON.stringify(c));
    assert.equal(A.org.etatJ2.expressionEnAttente, null);
    assert.equal(empreinteMonde(A.monde), empreinteMonde(B.monde), `${JSON.stringify(c)} : l'état est celui du jumeau`);
  }
  const { monde: m, org } = mondeOuvert();
  acquerir(org, { locus: 3, allele: 1 });
  assert.deepEqual(executer(m, { type: 'exprimer', org: 1, locus: 3, allele: 1 }), []);
  assert.deepEqual(org.etatJ2.expressionEnAttente, { locus: 3, allele: 1 });
  // le sauvage est toujours acquis
  org.etatJ2.expressionEnAttente = null;
  assert.deepEqual(executer(m, { type: 'exprimer', org: 1, locus: 5, allele: 0 }), []);
  assert.deepEqual(org.etatJ2.expressionEnAttente, { locus: 5, allele: 0 });
});

test('J3-41 (2) : retour au sauvage, puis retour à l\'allèle : deux expressions, 80 S chacune, brûlées (ligne Pertes)', () => {
  const { monde: m, org } = mondeOuvert();
  org.genome[0] = 1; exprimerGenome(org); acquerir(org, { locus: 0, allele: 1 });
  const H = org.etat.coeurs[0], cu = org.etat.cumul;
  const payer = () => {
    H.tresor[0] = 100;
    const av = [H.tresor[0], cu.pertes[0], m.brule[0], matiere(m, 0)];
    const e = finDePoulsSeule(m).filter(x => x.type === 'expression');
    assert.equal(e.length, 1, 'une expression à cette fin de pouls');
    assert.ok(Math.abs(H.tresor[0] - (av[0] - 80)) <= 1e-12, `trésor ${H.tresor[0]}`);
    assert.ok(Math.abs(cu.pertes[0] - av[1] - 80) <= 1e-12 && Math.abs(m.brule[0] - av[2] - 80) <= 1e-12, 'Pertes et brûlé : 80 S');
    assert.ok(Math.abs(matiere(m, 0) - av[3]) <= 1e-12 * Math.abs(av[3]), 'matière exacte');
    return e[0];
  };
  assert.deepEqual(executer(m, { type: 'exprimer', org: 1, locus: 0, allele: 0 }), []);
  const e1 = payer();
  assert.deepEqual([e1.org, e1.locus, e1.allele], [1, 0, 0]); assert.equal(org.genome[0], 0);
  finirOnde(m, org);
  assert.deepEqual(executer(m, { type: 'exprimer', org: 1, locus: 0, allele: 1 }), [], 'l\'allèle quitté reste acquis');
  const e2 = payer();
  assert.deepEqual([e2.org, e2.locus, e2.allele], [1, 0, 1]); assert.equal(org.genome[0], 1);
  assert.equal(prixExpression(2).quantite, 80);
});

test('J3-41 (3) : la carte de La lampe, portée, se paie au premier pouls où le trésor atteint 80 S ; l\'onde part alors du cœur ; elle est acquise', () => {
  const porte = { genome: [0, 0, 0, 0, 0, 0, 0, 0], expressionEnAttente: { locus: 2, allele: 3 } };
  const P = creerPartie({ scene: 'suiteActeII', joueur: true }, { graine: 7, porte }), m = mondeDe(P), o = m.organismes[1];
  assert.deepEqual(o.etatJ2.expressionEnAttente, { locus: 2, allele: 3 });
  assert.ok(estAcquis(o, { locus: 2, allele: 3 }), 'la carte portée est acquise à l\'entrée de l\'acte II');
  evenements(P);
  let avant = true, r = null;
  for (let t = 0; t < 6000 && r === null; t++) {
    const H = o.etat.coeurs[0], tresor = H.tresor[0], finPouls = m.tic % 60 === 59;
    avancerPartie(P, 1, { auDela: true });
    const e = evenements(P).find(x => x.type === 'expression');
    if (e) r = { e, tresor, cellule: H.cellule };
    else if (finPouls && o.etat.coeurs[0].tresor[0] >= 80) avant = false;
  }
  assert.ok(r, 'l\'expression a lieu');
  assert.ok(avant, 'aucune fin de pouls antérieure n\'avait 80 S au trésor');
  assert.equal(r.e.tic % 60, 59);
  assert.deepEqual([r.e.org, r.e.locus, r.e.allele], [1, 2, 3]);
  assert.equal(o.etatJ2.onde.depart, o.etat.coeurs[0].cellule, 'l\'onde part de la cellule du cœur');
  assert.equal(o.etatJ2.onde.rayon, 0);
  assert.equal(o.genome[2], 3);
  // l'état porté de l'acte II garde l'acquis et les cases de greffe (Choix, au directeur pour le bloc de sauvegarde)
  const p = porteePartie(P);
  assert.equal(p.acquis, o.acquis[0]); assert.deepEqual(p.greffes, [0, 0]); assert.equal(p.greffeOfferte, 0);
  const Q = creerPartie({ scene: 'suiteActeII', joueur: true }, { graine: 7, porte: { ...p, acquis: bitCarte({ greffe: 2 }), greffes: [2, 0] } });
  const q = mondeDe(Q).organismes[1];
  assert.ok(estAcquis(q, { greffe: 2 }) && estAcquis(q, { locus: 2, allele: 3 }), 'acquis porté, génome porté acquis');
  assert.deepEqual([...q.greffes], [2, 0]);
});

test('J3-41 (4) : après lieuGagne, exprimer est refusé (12), même pour un allèle acquis', () => {
  const { monde: m, org } = mondeOuvert();
  acquerir(org, { locus: 1, allele: 2 }); acquerir(org, { greffe: 2 });
  m.etat.lieu.issue.etat = 'gagne';
  assert.deepEqual(executer(m, { type: 'exprimer', org: 1, locus: 1, allele: 2 }), [['exprimer', 'lieu gagné', 12]]);
  assert.deepEqual(executer(m, { type: 'exprimer', org: 1, greffe: 2, case: 0 }), [['exprimer', 'lieu gagné', 12]]);
  assert.equal(org.etatJ2.expressionEnAttente, null);
});

test('J3-41 (5) : une greffe dans une case pleine remplace l\'ancienne, qui reste acquise ; cases et numéros hors des bornes refusés', () => {
  const { monde: m, org } = mondeOuvert();
  org.greffes[0] = 2; exprimerGenome(org); acquerir(org, { greffe: 2 }); acquerir(org, { greffe: 3 });
  // valeurs invalides (5) : case hors de { 0, 1 }, numéro réservé (4 à 7) ou hors de 1 à 7 ; la même greffe dans l'autre
  // case (Choix : une greffe ne se porte pas deux fois)
  for (const c of [{ greffe: 3, case: 2 }, { greffe: 3, case: -1 }, { greffe: 4, case: 0 }, { greffe: 0, case: 0 }, { greffe: 8, case: 1 }, { greffe: 2, case: 1 }]) {
    assert.deepEqual(executer(m, { type: 'exprimer', org: 1, ...c }), [['exprimer', 'valeur invalide', 5]], JSON.stringify(c));
    assert.equal(org.etatJ2.expressionEnAttente, null);
  }
  assert.deepEqual(executer(m, { type: 'exprimer', org: 1, greffe: 3, case: 0 }), []);
  assert.deepEqual(org.etatJ2.expressionEnAttente, { locus: -1, allele: -1, greffe: 3, case: 0 });
  const H = org.etat.coeurs[0], p0 = org.etat.cumul.pertes[0];
  H.tresor[0] = 100;
  const e = finDePoulsSeule(m).filter(x => x.type === 'expression');
  assert.equal(e.length, 1);
  assert.deepEqual([e[0].org, e[0].greffe, e[0].case], [1, 3, 0], 'l\'événement expression porte la greffe');
  assert.ok(Math.abs(org.etat.cumul.pertes[0] - p0 - 80) <= 1e-12, '80 S, comme un allèle');
  assert.deepEqual([...org.greffes], [3, 0], 'la greffe neuve remplace l\'ancienne');
  assert.ok(estAcquis(org, { greffe: 2 }), 'l\'ancienne reste acquise');
  // l'onde porte la greffe neuve : le jeu neuf a Symbiose, plus le Trésor gonflé
  const L = org.etatJ2.parametresExprimes;
  assert.equal(L.length, 2);
  assert.equal(L[1][PC.greffeSymbiose], 1); assert.equal(L[1][PC.greffeTresor], 0);
  assert.equal(L[0][PC.greffeTresor], 1);
  finirOnde(m, org);
  // revenir à l'ancienne est une expression neuve, acceptée (acquise)
  assert.deepEqual(executer(m, { type: 'exprimer', org: 1, greffe: 2, case: 0 }), []);
});

test('J3-41 (6) : pendant l\'attente, le plafond du cœur vaut le prix (décision 46) ; une greffe offerte (prix 0) ne le monte pas', () => {
  const { monde: m, org } = mondeOuvert();
  m.etatJ2.lieu.plafond = [60, 30];
  assert.equal(plafondCoeur(m, org, 0, 0), 60, 'hors attente : le plafond du lieu');
  acquerir(org, { locus: 3, allele: 2 });
  assert.deepEqual(executer(m, { type: 'exprimer', org: 1, locus: 3, allele: 2 }), []);
  assert.equal(plafondCoeur(m, org, 0, 0), 80, 'pendant l\'attente : le prix');
  assert.equal(plafondCoeur(m, org, 1, 0), 30, 'l\'autre nutriment ne bouge pas');
  org.etatJ2.expressionEnAttente = null;
  assert.equal(plafondCoeur(m, org, 0, 0), 60);
  // une greffe offerte par la Fusion attend au prix 0 : le plafond reste celui du lieu
  acquerir(org, { greffe: 2 }); org.greffeOfferte[0] = 1 << 1;
  org.etatJ2.expressionEnAttente = { locus: -1, allele: -1, greffe: 2, case: 0 };
  assert.equal(plafondCoeur(m, org, 0, 0), 60);
});

// Décision 88 (e) : une onde d'expression (mode 2 de modeJeu) passe sur une règle propre d'E1b. Le Trésor gonflé
// (greffe 2) multiplie par 1,5 le plafond de chaque cœur, lu au jeu de la cellule du cœur (placeJeu) : pendant l'onde, le
// cœur de départ (d'où l'onde part) a le plafond × 1,5 dès le pouls du prix ; un second cœur, loin dans le corps, garde
// le plafond sauvage tant que l'onde ne l'a pas atteint, puis prend le × 1,5 au pouls où elle l'atteint.
test('décision 88 (e) : l\'onde d\'expression du Trésor gonflé passe cellule par cellule ; le second cœur prend le plafond × 1,5 quand l\'onde l\'atteint', () => {
  // une barre de 3 × 64 cellules, cœur de départ à un bout, acte II (le petit corps de l'essai de la Poussée, allongé)
  const W = 80, m = creerMonde({ largeur: W, hauteur: 13, graine: 1 });
  installerRegles(m, { structures: false });
  m.etat.acte = 2;
  const org = creerCorps(m, { nom: 'joueur', joueur: true });
  for (let y = 5; y <= 7; y++) for (let x = 6; x <= 69; x++) naitre(m, org, y * W + x, 1);
  placerCoeur(m, org, 6 * W + 7);
  const H0 = org.etat.coeurs[0];
  // le second cœur, loin du cœur de départ dans le corps
  const D = creerDistances(m.L, m.H), bloque = new Uint8Array(m.N);
  for (let i = 0; i < m.N; i++) bloque[i] = m.mur[i] | (m.proprio[i] !== 0 && m.proprio[i] !== 1 ? 1 : 0);
  D.calculer(bloque, Int32Array.of(H0.cellule), 1, LOIN, m.bruitLongueur > 0 ? m.facteurLongueur : null);
  // (aux trois quarts de la barre : l'onde l'atteint avant de couvrir le corps)
  const loin = 6 * W + 52, dl = D.dist[loin];
  assert.ok(dl !== LOIN && dl > 3 * PAS * 4, `le second cœur est à plus de trois pouls d'onde (${dl / PAS} cellules)`);
  org.etat.coeurs.push(nouveauCoeur(m.K, loin, H0.prochain, 0, H0.phase)); m.tissu[loin] = 1;
  assert.equal(plafondCoeur(m, org, 0, 1), 120, 'sauvage : le plafond de l\'acte II');
  acquerir(org, { greffe: 2 });
  assert.deepEqual(executer(m, { type: 'exprimer', org: 1, greffe: 2, case: 0 }), []);
  H0.tresor[0] = 100;
  assert.equal(finDePoulsSeule(m).filter(x => x.type === 'expression').length, 1);
  const jeu = new Float64Array(PC_TAILLE);
  let avantOnde = 0, apresOnde = 0;
  for (let k = 0; k < 60 && org.etatJ2.onde.depart >= 0; k++) {
    assert.equal(modeJeu(m, org, jeu), 2, 'pendant l\'onde : le jeu de la cellule');
    const r = org.etatJ2.onde.rayon, atteint = D.dist[loin] <= PAS * r;
    assert.equal(plafondCoeur(m, org, 0, 0), 180, `pouls ${k} : le cœur de départ a le jeu neuf`);
    assert.equal(placeJeu(m, org, loin, PC.plafondTresor), atteint ? 1.5 : 1, `pouls ${k}, rayon ${r}`);
    assert.equal(plafondCoeur(m, org, 0, 1), atteint ? 180 : 120, `pouls ${k}, rayon ${r} : le second cœur`);
    if (atteint) apresOnde++; else avantOnde++;
    finDePoulsSeule(m);
  }
  assert.ok(avantOnde >= 3 && apresOnde >= 1, `pouls avant l'onde ${avantOnde}, après ${apresOnde}`);
  assert.equal(org.etatJ2.onde.depart, -1);
  assert.equal(plafondCoeur(m, org, 0, 1), 180, 'l\'onde finie : un seul jeu');
});

// ---- décision 97 (i) du cahier du J3 : les mineurs m2 et m4 de contre-e2.md, essayés au lot E4b ----

test('J3-41 (3, débit ; décision 97 i, m4) : sur la scène du point 3, le pouls de paiement débite 80 S du trésor (jumeau sans attente, restauré du même instantané)', () => {
  const porte = { genome: [0, 0, 0, 0, 0, 0, 0, 0], expressionEnAttente: { locus: 2, allele: 3 } };
  const P = creerPartie({ scene: 'suiteActeII', joueur: true }, { graine: 7, porte }), m = mondeDe(P), o = m.organismes[1];
  evenements(P);
  let photo = null, r = null;
  for (let t = 0; t < 6000 && r === null; t++) {
    if (m.tic % 60 === 59) photo = JSON.stringify(instantane(m));
    avancerPartie(P, 1, { auDela: true });
    if (evenements(P).some(x => x.type === 'expression')) r = { tresor: o.etat.coeurs[0].tresor[0], tic: m.tic };
  }
  assert.ok(r !== null && photo !== null, 'l\'expression a lieu');
  // le même tic rejoué de l'instantané pris juste avant, avec l'attente (A) et sans elle (B)
  const jumeau = sans => {
    const q = mondeDe(creerPartie({ scene: 'suiteActeII', joueur: true }, { graine: 7, porte }));
    restaurer(q, JSON.parse(photo));
    if (sans) q.organismes[1].etatJ2.expressionEnAttente = null;
    const n = q.evenements.length; avancer(q);
    return { tresor: q.organismes[1].etat.coeurs[0].tresor[0], expressions: q.evenements.slice(n).filter(x => x.type === 'expression').length, tic: q.tic };
  };
  const A = jumeau(false), B = jumeau(true);
  assert.deepEqual([A.expressions, B.expressions, A.tic], [1, 0, r.tic]);
  assert.equal(A.tresor, r.tresor, 'le jumeau A rejoue le tic de la partie');
  assert.ok(Math.abs(B.tresor - A.tresor - 80) <= 1e-9, `débit du trésor au pouls de paiement : ${B.tresor - A.tresor} (attendu 80)`);
});

test('J3-41 (acquis porté ; décision 97 i, m2) : l\'état porté rend greffeOfferte et l\'acquis d\'une greffe portée dans une case absente de l\'acquis', () => {
  const porte = { genome: [0, 0, 0, 0, 0, 0, 0, 0], acquis: 0, greffes: [0, 2], greffeOfferte: 1 << 2 };
  const P = creerPartie({ scene: 'suiteActeII', joueur: true }, { graine: 7, porte }), o = mondeDe(P).organismes[1];
  assert.deepEqual([...o.greffes], [0, 2]);
  assert.ok(estAcquis(o, { greffe: 2 }), 'la greffe de la case 1 est acquise (acquisDuPorte)');
  assert.ok(!estAcquis(o, { greffe: 3 }), 'la greffe 3, ni portée ni acquise, ne l\'est pas');
  assert.equal(o.greffeOfferte[0], 1 << 2, 'le bit gratuit porté est posé (porterAcquis)');
  const p = porteePartie(P);
  assert.equal(p.greffeOfferte, 1 << 2); assert.deepEqual(p.greffes, [0, 2]);
  assert.equal(p.acquis & bitCarte({ greffe: 2 }), bitCarte({ greffe: 2 }));
});
