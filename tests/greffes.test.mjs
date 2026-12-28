// J3-42 Exclusions vérifiées à l'expression, refus publié (cahier du jalon 3, partie 3 § 2.4 ; lot E2), six points.
// 1. Symbiose sous Phototrophe, Arborescence sous Maillée, Fidèle ou Tranchante : refus « greffe exclue » (29) à la
//    commande, état intact.
// 2. Phototrophe sous Symbiose : refus dans l'autre sens.
// 3. Carte choisie quand rien ne l'exclut, puis allèle exclu porté avant le paiement : au pouls de paiement, rien n'est
//    payé, expressionEnAttente est null, l'événement refus (raison « greffe exclue », commande exprimer) est publié une
//    fois, et la greffe reste acquise. (Écart, lot-e2.md : à l'acte II, aucune commande ne pose un allèle pendant qu'une
//    carte attend — exprimer est refusé « expression en attente » — ; l'essai écrit l'allèle au génome, comme le ferait une
//    expression passée. Le chemin que le jeu ouvre est l'autre : la pioche ne vérifie pas l'exclusion (Choix du § 2.4, le
//    tirage n'écarte pas une greffe exclue), la carte exclue choisie est refusée au paiement ; il est essayé aussi.)
// 4. Fusion : la greffe offerte s'exprime au prix 0 ; exclue, elle est refusée et publiée, et reste acquise avec son bit
//    gratuit.
// 5. Aucune greffe ne double un locus porté : pour chaque ligne de EXCLUSIONS, les deux ordres.
// 6. Matière exacte et déterminisme sur la scène du point 3.
import test from 'node:test';
import assert from 'node:assert/strict';
import { avancer, soumettre, matiere, empreinteMonde, instantane, restaurer } from '../src/logique/monde.js';
import { sceneReference } from '../src/logique/scenes.js';
import { installerLieu } from '../src/logique/lieux/regle.js';
import { acquerir, estAcquis } from '../src/logique/evolution/acquis.js';
import { etapeExpression, offrirGreffe } from '../src/logique/evolution/expression.js';
import { EXCLUSIONS, exclue } from '../src/logique/evolution/greffes.js';
import { L_PLASTICITE, L_METABOLISME } from '../src/logique/evolution/genome.js';

const SYMBIOSE = 3, ARBORESCENCE = 1, TRESOR = 2;

function mondeOuvert(graine = 7) {
  const { monde, org } = sceneReference({ graine, bruitLongueur: 0.15 });
  monde.etat.acte = 2;
  installerLieu(monde, { nom: 'essai', fin: null, objectif: null });
  return { monde, org };
}
const refusDe = (m, n) => m.evenements.slice(n).filter(e => e.type === 'refus').map(e => [e.commande, e.raison, e.code]);
function executer(m, c) { const n = m.evenements.length; m.executeurs[c.type](m, c); return refusDe(m, n); }
// la commande jouée au tic suivant sur A, rien sur son jumeau B ; rend les refus de A et vérifie l'état intact
function commandeIntacte(A, B, c) {
  const n = A.monde.evenements.length;
  soumettre(A.monde, c); avancer(A.monde); avancer(B.monde);
  assert.equal(empreinteMonde(A.monde), empreinteMonde(B.monde), `${JSON.stringify(c)} : l'état est celui du jumeau`);
  return refusDe(A.monde, n);
}
// la fin de pouls suivante, jouée par la seule étape de l'expression ; rend les événements publiés
function finDePoulsSeule(m) {
  m.tic += 59 - (m.tic % 60);
  const n = m.evenements.length;
  etapeExpression(m);
  m.tic += 1;
  return m.evenements.slice(n);
}
const EXCLUE = ['exprimer', 'greffe exclue', 29];

test('J3-42 (1) : Symbiose sous Phototrophe, Arborescence sous Maillée, Fidèle ou Tranchante : refus « greffe exclue » (29) à la commande, état intact', () => {
  const cas = [[L_METABOLISME, 3, SYMBIOSE], [L_PLASTICITE, 1, ARBORESCENCE], [L_PLASTICITE, 2, ARBORESCENCE], [L_PLASTICITE, 3, ARBORESCENCE]];
  for (const [l, a, g] of cas) {
    const [A, B] = [mondeOuvert(), mondeOuvert()];
    for (const s of [A, B]) { s.org.genome[l] = a; acquerir(s.org, { greffe: g }); }
    assert.deepEqual(commandeIntacte(A, B, { type: 'exprimer', org: 1, greffe: g, case: 0 }), [EXCLUE], `greffe ${g} sous (${l}, ${a})`);
    assert.equal(A.org.etatJ2.expressionEnAttente, null);
    assert.deepEqual([...A.org.greffes], [0, 0]);
  }
  // le Trésor gonflé n'est exclu avec rien ; la Symbiose sous un autre allèle de Métabolisme passe
  const { monde: m, org } = mondeOuvert();
  org.genome[L_METABOLISME] = 2; org.genome[L_PLASTICITE] = 3; acquerir(org, { greffe: TRESOR });
  assert.deepEqual(executer(m, { type: 'exprimer', org: 1, greffe: TRESOR, case: 1 }), []);
  org.etatJ2.expressionEnAttente = null; acquerir(org, { greffe: SYMBIOSE });
  assert.deepEqual(executer(m, { type: 'exprimer', org: 1, greffe: SYMBIOSE, case: 1 }), []);
});

test('J3-42 (2) : Phototrophe sous Symbiose, une Plasticité sous Arborescence : refus dans l\'autre sens, état intact', () => {
  const cas = [[SYMBIOSE, L_METABOLISME, 3], [ARBORESCENCE, L_PLASTICITE, 1], [ARBORESCENCE, L_PLASTICITE, 2], [ARBORESCENCE, L_PLASTICITE, 3]];
  for (const [g, l, a] of cas) {
    const [A, B] = [mondeOuvert(), mondeOuvert()];
    for (const s of [A, B]) { s.org.greffes[1] = g; acquerir(s.org, { locus: l, allele: a }); }
    assert.deepEqual(commandeIntacte(A, B, { type: 'exprimer', org: 1, locus: l, allele: a }), [EXCLUE], `(${l}, ${a}) sous la greffe ${g}`);
    assert.equal(A.org.etatJ2.expressionEnAttente, null);
  }
  // le retour au sauvage n'est jamais exclu
  const { monde: m, org } = mondeOuvert();
  org.greffes[0] = ARBORESCENCE;
  assert.deepEqual(executer(m, { type: 'exprimer', org: 1, locus: L_PLASTICITE, allele: 0 }), []);
});

// la scène du point 3 : une pioche ouverte à l'acte II dont la carte 0 est la Symbiose ; choisie, elle attend
function scenePioche(graine = 7) {
  const s = mondeOuvert(graine), Pi = s.monde.etatJ2.pioche;
  for (const C of Pi.cartes) { C.locus = -1; C.allele = -1; C.greffe = 0; }
  Pi.cartes[0].greffe = SYMBIOSE; Pi.etat = 1;
  return s;
}

test('J3-42 (3) : carte choisie quand rien ne l\'exclut, puis allèle exclu porté avant le paiement : rien n\'est payé, attente levée, refus publié une fois, greffe acquise', () => {
  const A = scenePioche(), B = scenePioche();
  for (const s of [A, B]) { soumettre(s.monde, { type: 'pioche', org: 1, carte: 0 }); avancer(s.monde); }
  assert.deepEqual(A.org.etatJ2.expressionEnAttente, { locus: -1, allele: -1, greffe: SYMBIOSE, case: 0 }, 'la greffe attend, case 0 (la première vide)');
  assert.ok(estAcquis(A.org, { greffe: SYMBIOSE }), 'choisie à la pioche : acquise');
  // l'allèle exclu est porté avant le paiement (voir l'en-tête) ; le trésor atteint le prix
  for (const s of [A, B]) { s.org.genome[L_METABOLISME] = 3; s.org.etat.coeurs[0].tresor[0] = 100; }
  // le jumeau B n'a plus rien en attente : au pouls de paiement, A doit finir dans le même état que lui
  while (A.monde.tic % 60 !== 59) { avancer(A.monde); avancer(B.monde); }
  B.org.etatJ2.expressionEnAttente = null;
  const n = A.monde.evenements.length;
  avancer(A.monde); avancer(B.monde);
  assert.equal(A.org.etatJ2.expressionEnAttente, null, 'l\'attente est levée');
  assert.equal(empreinteMonde(A.monde), empreinteMonde(B.monde), 'rien n\'est payé : l\'état est celui du jumeau sans attente');
  for (let t = 0; t < 180; t++) { avancer(A.monde); avancer(B.monde); }
  const ev = A.monde.evenements.slice(n);
  assert.deepEqual(ev.filter(e => e.type === 'refus').map(e => [e.commande, e.raison, e.code, e.org]), [[...EXCLUE, 1]], 'publié une fois');
  assert.equal(ev.filter(e => e.type === 'expression').length, 0);
  assert.ok(estAcquis(A.org, { greffe: SYMBIOSE }), 'la greffe reste acquise');
  assert.deepEqual([...A.org.greffes], [0, 0]);
  assert.equal(empreinteMonde(A.monde), empreinteMonde(B.monde));
});

test('J3-42 (3) : la pioche n\'écarte pas une greffe exclue (Choix du § 2.4) ; choisie, elle est refusée au paiement ; une seconde greffe va à la case libre', () => {
  const { monde: m, org } = scenePioche();
  org.genome[L_METABOLISME] = 3;
  assert.deepEqual(executer(m, { type: 'pioche', org: 1, carte: 0 }), [], 'la pioche accepte la carte exclue');
  assert.deepEqual(org.etatJ2.expressionEnAttente, { locus: -1, allele: -1, greffe: SYMBIOSE, case: 0 });
  org.etat.coeurs[0].tresor[0] = 100;
  const e = finDePoulsSeule(m);
  assert.deepEqual(e.filter(x => x.type === 'refus').map(x => [x.commande, x.raison, x.code]), [EXCLUE]);
  assert.equal(org.etat.coeurs[0].tresor[0], 100, 'rien n\'est payé');
  assert.equal(org.etatJ2.expressionEnAttente, null);
  // case 0 pleine : la greffe choisie va à la case 1
  const s = scenePioche(); s.org.greffes[0] = TRESOR; s.org.genome[L_METABOLISME] = 2;
  assert.deepEqual(executer(s.monde, { type: 'pioche', org: 1, carte: 0 }), []);
  assert.deepEqual(s.org.etatJ2.expressionEnAttente, { locus: -1, allele: -1, greffe: SYMBIOSE, case: 1 });
});

test('J3-42 (4) : Fusion, la greffe offerte s\'exprime au prix 0 ; exclue, elle est refusée et publiée, et reste acquise avec son bit gratuit', () => {
  const { monde: m, org } = mondeOuvert(), H = org.etat.coeurs[0], cu = org.etat.cumul;
  const n0 = m.evenements.length;
  offrirGreffe(m, 1, TRESOR);
  assert.deepEqual(refusDe(m, n0), []);
  assert.ok(estAcquis(org, { greffe: TRESOR }));
  assert.equal(org.greffeOfferte[0], 1 << (TRESOR - 1), 'le bit gratuit');
  assert.deepEqual(org.etatJ2.expressionEnAttente, { locus: -1, allele: -1, greffe: TRESOR, case: 0 }, 'tout de suite en attente');
  H.tresor[0] = 0.5;
  const av = [H.tresor[0], cu.pertes[0], m.brule[0]];
  const e = finDePoulsSeule(m).filter(x => x.type === 'expression');
  assert.equal(e.length, 1, 'payée au premier pouls, au prix 0');
  assert.deepEqual([e[0].greffe, e[0].case], [TRESOR, 0]);
  assert.deepEqual([H.tresor[0], cu.pertes[0], m.brule[0]], av, 'rien de brûlé');
  assert.deepEqual([...org.greffes], [TRESOR, 0]);
  assert.equal(org.greffeOfferte[0], 0, 'la première expression a pris la gratuité');
  // exclue : refusée et publiée, acquise, bit gratuit gardé ; rien n'attend
  const s = mondeOuvert(); s.org.genome[L_METABOLISME] = 3;
  const n1 = s.monde.evenements.length;
  offrirGreffe(s.monde, 1, SYMBIOSE);
  assert.deepEqual(refusDe(s.monde, n1), [EXCLUE]);
  assert.equal(s.org.etatJ2.expressionEnAttente, null);
  assert.ok(estAcquis(s.org, { greffe: SYMBIOSE }));
  assert.equal(s.org.greffeOfferte[0], 1 << (SYMBIOSE - 1));
  // l'allèle exclu quitté, la greffe offerte s'exprime plus tard, toujours au prix 0
  s.org.genome[L_METABOLISME] = 0;
  assert.deepEqual(executer(s.monde, { type: 'exprimer', org: 1, greffe: SYMBIOSE, case: 1 }), []);
  const H2 = s.org.etat.coeurs[0]; H2.tresor[0] = 0.5;
  assert.equal(finDePoulsSeule(s.monde).filter(x => x.type === 'expression').length, 1);
  assert.equal(H2.tresor[0], 0.5);
  assert.deepEqual([...s.org.greffes], [0, SYMBIOSE]); assert.equal(s.org.greffeOfferte[0], 0);
  // une expression attend déjà : la greffe offerte est acquise, gratuite, et n'attend pas
  const t = mondeOuvert(); acquerir(t.org, { locus: 1, allele: 1 });
  executer(t.monde, { type: 'exprimer', org: 1, locus: 1, allele: 1 });
  offrirGreffe(t.monde, 1, TRESOR);
  assert.deepEqual(t.org.etatJ2.expressionEnAttente, { locus: 1, allele: 1 });
  assert.ok(estAcquis(t.org, { greffe: TRESOR })); assert.equal(t.org.greffeOfferte[0], 1 << (TRESOR - 1));
});

test('J3-42 (5) : aucune greffe ne double un locus porté ; chaque ligne de EXCLUSIONS dans les deux ordres', () => {
  let paires = 0;
  for (const [n, ligne] of Object.entries(EXCLUSIONS)) {
    const g = Number(n);
    for (const [l, a] of ligne.alleles) {
      // allèle porté, puis la greffe
      const x = mondeOuvert(); x.org.genome[l] = a; acquerir(x.org, { greffe: g });
      assert.deepEqual(executer(x.monde, { type: 'exprimer', org: 1, greffe: g, case: 0 }), [EXCLUE], `greffe ${g} après (${l}, ${a})`);
      // greffe portée, puis l'allèle
      const y = mondeOuvert(); y.org.greffes[0] = g; acquerir(y.org, { locus: l, allele: a });
      assert.deepEqual(executer(y.monde, { type: 'exprimer', org: 1, locus: l, allele: a }), [EXCLUE], `(${l}, ${a}) après la greffe ${g}`);
      paires++;
    }
    // les greffes de sa ligne (Canalisation, 7, pour l'Arborescence : réservée au J5, lue par exclue dans les deux ordres)
    for (const h of ligne.greffes) {
      const G = (g1, g2) => ({ genome: new Uint8Array(8), greffes: Uint8Array.of(g1, g2) });
      assert.ok(exclue(G(h, 0), { greffe: g }), `greffe ${g} après la greffe ${h}`);
      assert.ok(exclue(G(0, g), { greffe: h }), `greffe ${h} après la greffe ${g}`);
      paires++;
    }
  }
  assert.equal(paires, 5, 'Arborescence : trois Plasticités et Canalisation ; Symbiose : Phototrophe');
});

test('J3-42 (6) : matière exacte à chaque tic et déterminisme sur la scène du point 3 (instantané pris pendant l\'attente)', () => {
  const jouer = (s, n, suivre) => { for (let t = 0; t < n; t++) { avancer(s.monde); if (suivre) suivre(); } };
  const prep = () => { const s = scenePioche(); s.org.etat.coeurs[0].tresor[0] = 100; return s; };
  const A = prep(), B = prep();
  const M0 = matiere(A.monde, 0);
  let pire = 0; const suivre = () => { const e = Math.abs(matiere(A.monde, 0) - M0) / M0; if (e > pire) pire = e; };
  for (const s of [A, B]) soumettre(s.monde, { type: 'pioche', org: 1, carte: 0 });
  jouer(A, 20, suivre); jouer(B, 20);
  assert.ok(A.org.etatJ2.expressionEnAttente !== null, 'pendant l\'attente');
  const texte = JSON.stringify(instantane(A.monde)), avant = empreinteMonde(A.monde);
  for (const s of [A, B]) s.org.genome[L_METABOLISME] = 3;
  const n = A.monde.evenements.length;
  jouer(A, 300, suivre); jouer(B, 300);
  assert.equal(refusDe(A.monde, n).length, 1);
  assert.ok(pire <= 1e-12, `écart relatif ${pire}`);
  assert.equal(empreinteMonde(A.monde), empreinteMonde(B.monde), 'deux mondes de même graine : même empreinte');
  const C = mondeOuvert();
  restaurer(C.monde, JSON.parse(texte));
  assert.equal(empreinteMonde(C.monde), avant, 'l\'instantané redonne l\'attente');
  const oC = C.monde.organismes[1];
  assert.deepEqual(oC.etatJ2.expressionEnAttente, { locus: -1, allele: -1, greffe: SYMBIOSE, case: 0 });
  assert.ok(estAcquis(oC, { greffe: SYMBIOSE }));
  oC.genome[L_METABOLISME] = 3;
  jouer(C, 300);
  assert.equal(empreinteMonde(C.monde), empreinteMonde(A.monde), 'même suite après l\'instantané');
});

// ---- décision 97 (i) du cahier du J3 : les mineurs m1 et m3 de contre-e2.md, essayés au lot E4b ----

test('J3-42 (3, pouls de paiement ; décision 97 i, m1) : une greffe exclue qui attend sous le prix (trésor 10) n\'est pas refusée ; le refus vient, une fois, au pouls où le trésor atteint 80', () => {
  const { monde: m, org } = scenePioche();
  org.genome[L_METABOLISME] = 3;
  assert.deepEqual(executer(m, { type: 'pioche', org: 1, carte: 0 }), []);
  const X = { locus: -1, allele: -1, greffe: SYMBIOSE, case: 0 };
  assert.deepEqual(org.etatJ2.expressionEnAttente, X);
  const H = org.etat.coeurs[0];
  // sous le prix : ni refus ni paiement, l'attente tient, à chaque fin de pouls
  for (let p = 0; p < 3; p++) {
    H.tresor[0] = 10;
    const e = finDePoulsSeule(m);
    assert.deepEqual(e.filter(x => x.type === 'refus'), [], `pouls ${p} sous le prix : aucun refus`);
    assert.deepEqual(org.etatJ2.expressionEnAttente, X, 'l\'attente tient sous le prix');
    assert.equal(H.tresor[0], 10, 'rien n\'est payé');
  }
  // le trésor atteint 80 : le pouls de paiement revérifie l'exclusion, refuse une fois et lève l'attente
  H.tresor[0] = 80;
  const e = finDePoulsSeule(m);
  assert.deepEqual(e.filter(x => x.type === 'refus').map(x => [x.commande, x.raison, x.code]), [EXCLUE]);
  assert.equal(org.etatJ2.expressionEnAttente, null);
  assert.equal(H.tresor[0], 80, 'rien n\'est payé au pouls de paiement non plus');
  assert.deepEqual(finDePoulsSeule(m).filter(x => x.type === 'refus'), [], 'publié une fois');
});

test('J3-42 (4, décision 97 c et i, m3) : offrirGreffe ne met pas en attente une greffe déjà portée dans une case ; elle devient acquise avec son bit gratuit', () => {
  const { monde: m, org } = mondeOuvert();
  org.greffes[1] = TRESOR;
  const n = m.evenements.length;
  offrirGreffe(m, 1, TRESOR);
  assert.deepEqual(refusDe(m, n), []);
  assert.equal(org.etatJ2.expressionEnAttente, null, 'déjà portée : rien n\'attend');
  assert.ok(estAcquis(org, { greffe: TRESOR }));
  assert.equal(org.greffeOfferte[0], 1 << (TRESOR - 1), 'le bit gratuit est posé');
  assert.deepEqual([...org.greffes], [0, TRESOR], 'les cases ne changent pas');
  // la même greffe non portée, offerte au même monde : elle attend (témoin)
  const t = mondeOuvert();
  offrirGreffe(t.monde, 1, TRESOR);
  assert.deepEqual(t.org.etatJ2.expressionEnAttente, { locus: -1, allele: -1, greffe: TRESOR, case: 0 });
});
