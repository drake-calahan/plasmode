// Lot A2 du J3 (cahier du J3, § 7.1, rang 18 bis ; décision 56 ; ligne M5 de l'annexe ; partie 4 § 2.6 « Expert ») : les
// candidats de l'expert `traiter {troc}`, `accepter`, `traiter {tribut}`, `traiter {pacte}` et `traiter {fusionner}`,
// avec leurs prix et leur ΔA. Preuve du lot (§ 7.1, « A1 et A2 (reprise) ») : sur une scène à deux organismes en contact,
// l'expert propose chacun des cinq actes quand ses conditions sont réunies, et aucun quand elles ne le sont pas (Humeur
// < +5 pour Pacte et Fusionner, trésor insuffisant pour Troc et Tribut) : A2 (6).
//
// Valeurs (V = 1 000·ΔA + ΔR − ΔE − prix, partie 4 § 2.6). Le cahier n'écrit aucune forme de ΔR ni de ΔA pour ces actes :
// ce sont des Choix du lot A2, portés au directeur (docs/v2/j3/lot-a2.md § 4), écrits ici à part du code :
//   - une unité de k vaut v_J(k) S pour le joueur (sa valeur du § 3.2, 0, 1 ou 2, lue sur le cœur qui traite) ; un point
//     d'Humeur gagné chez la rivale vaut 3 S (le prix d'un point perdu, CONSTANTES_EXPERT.prixHumeur) ; un échange est fait
//     d'un coup : son ΔR n'est pas pris à H/10 ;
//   - Troc (k1, x, k2) : ΔR = v_J(k2)·y − v_J(k1)·x + 3·h, h le gain d'Humeur de la rivale (floor(net/20), net =
//     v_R(k1)·x − v_R(k2)·y, borné par 3 − donsRonde comme troc.js) ; un candidat par (rivale, k1, k2), le x de {20, 40,
//     80} de plus grand ΔR (le plus petit à égalité), parmi les x que la règle accepterait (contact, Humeur ≥ 0, trésor du
//     cœur qui traite ≥ x, y ≥ 1, aucun trésor qui déborde) ;
//   - ΔA sous `stock` et `sain` (objectifs-acte2.js) : le stock du nutriment de l'objectif change de ce que l'échange
//     donne ou reçoit ; ΔA = f(S + δ) − f(S), f la formule d'avancement du type ; 0 sous les autres types.
// Montage : tests/aides/troc.mjs (sceneLichen, lumière 0, K = 2, la rivale est l'organisme 2, au contact de la barre du
// joueur par la seule paire (46, 15) – (47, 15)), les seules notions des actes ouvertes (A2 (6)) ou celles de la scène et
// des actes ; et, pour ΔA, Premier contact passé à l'acte II (tests/aides/contact-rivale.mjs) sous un objectif `stock`
// ou `sain` de quantité 1 000 (la borne min(1 ; S/q) ne joue pas : ΔA = 0,5·δ/q sous stock, fac·δ/q sous sain).
// Mutations qui doivent faire échouer l'essai (tools/sondes/mutations-a2.mjs) : le candidat Troc ôté ; le Troc qui ne
// recalcule pas y ; le gain d'Humeur ignoré ; le x pris au plus grand ; l'Humeur ≥ 0 du Troc ignorée.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chargerLieu } from '../src/logique/lieux/charger.js';
import { naitre } from '../src/logique/corps.js';
import { plafondCoeur } from '../src/logique/coeur.js';
import { retirer } from '../src/logique/monde.js';
import { estimerAvancement } from '../src/logique/lieux/objectifs.js';
import { candidatsExpert, evaluerExpert, deciderExpert, CONSTANTES_EXPERT } from '../src/jeu/automates/expert.js';
import { COMMANDES } from '../src/logique/commandes.js';
import { DONNEES_RIVALES } from '../src/logique/rivales/donnees.js';
import { sceneTroc, poserTresor, poserSatisfaction, valeurAttendue, yAttendu, executer, refusDe, NOTIONS_TROC } from './aides/troc.mjs';
import { lieuRivale } from './aides/contact-rivale.mjs';

const ACTES = Object.freeze(['troc', 'tribut', 'pacte', 'fusionner']);
const TOUTES = Object.freeze([...NOTIONS_TROC, 'tribut', 'pacte', 'fusionner']);
const TAILLES = [20, 40, 80], PRIX_HUMEUR = 3, LIEN = [[47, 14], [47, 16]];
const proche = (a, b, tol = 1e-12) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(b));
const de = (liste, code) => liste.filter(c => c.code === code);
const actes = (liste, acte) => liste.filter(c => c.code === COMMANDES.traiter && c.commande.acte === acte);
const scene = (notions = TOUTES) => sceneTroc({ notions });

// le gain d'Humeur de la rivale R pour un échange de valeur nette `net` (vue de R), comme troc.js : floor(net/20), borné
// par ce qui reste du plafond de la ronde (0 au moins quand il est atteint)
function gainHumeur(R, net) {
  let d = Math.floor(net / 20);
  const reste = 3 - R.etatJ2.donsRonde;
  if (d > reste) d = reste > 0 ? reste : 0;
  return d;
}

// les Trocs attendus (Choix du lot, voir l'en-tête), cœurs 0 des deux organismes, contact supposé : un par (k1, k2)
function trocsAttendus(monde, J, R) {
  const r = [], T = J.etat.coeurs[0].tresor, TR = R.etat.coeurs[0].tresor;
  if (R.humeur[0] < 0) return r;
  for (let k1 = 0; k1 < monde.K; k1++) for (let k2 = 0; k2 < monde.K; k2++) {
    if (k1 === k2) continue;
    let b = null;
    for (const x of TAILLES) {
      if (T[k1] < x) continue;
      const y = yAttendu(monde, R, k1, x, k2);
      if (y < 1 || TR[k1] + x > plafondCoeur(monde, R, k1, 0) || T[k2] + y > plafondCoeur(monde, J, k2, 0)) continue;
      const net = valeurAttendue(monde, R, k1) * x - valeurAttendue(monde, R, k2) * y;
      const g = valeurAttendue(monde, J, k2) * y - valeurAttendue(monde, J, k1) * x + PRIX_HUMEUR * gainHumeur(R, net);
      if (b === null || g > b.g) b = { k1, x, k2, y, g };
    }
    if (b !== null) r.push(b);
  }
  return r;
}

// Troc préparé : le joueur a S 10 en manque (satisfaction 0,3 : v 2) et P 50 en excès (≥ 0,8 × 60 : v 0) ; la rivale a S
// 100 en excès (≥ 0,8 × 120 : v 0) et P 0 en manque (v 2). Le joueur donne P contre S : x = 20, y 40, Humeur +2 ; x =
// 40, y 40 (la part libre de S de la rivale, 100 − 60), Humeur +4 bornée à +3 ; x = 80 dépasse son P.
function preparerTroc(s) {
  const { monde, joueur, lichen } = s;
  poserTresor(joueur, 0, [10, 50]); poserTresor(lichen, 0, [100, 0]);
  poserSatisfaction(monde, joueur, 0, 0.3); poserSatisfaction(monde, joueur, 1, 0.3);
  poserSatisfaction(monde, lichen, 0, 0.3); poserSatisfaction(monde, lichen, 1, 0.3);
  lichen.humeur[0] = 0; lichen.etatJ2.donsRonde = 0;
  return s;
}
const TROC = Object.freeze({ type: 'traiter', org: 1, cible: 2, acte: 'troc', k1: 1, x: 40, k2: 0, y: 40 });

test('A2 (1) : Troc — un candidat par (rivale, k1, k2), le x de plus grand ΔR = v_J(k2)·y − v_J(k1)·x + 3·h (h : l\'Humeur gagnée, sous le plafond de la ronde), d\'un coup ; seulement si la règle l\'accepterait', () => {
  const s = preparerTroc(scene()), { monde, joueur, lichen } = s;
  assert.deepEqual([0, 1].map(k => valeurAttendue(monde, joueur, k)), [2, 0], 'v du joueur');
  assert.deepEqual([0, 1].map(k => valeurAttendue(monde, lichen, k)), [0, 2], 'v de la rivale');
  const attendus = trocsAttendus(monde, joueur, lichen);
  assert.deepEqual(attendus, [{ k1: 1, x: 40, k2: 0, y: 40, g: 2 * 40 - 0 * 40 + 3 * 3 }]);
  let l = actes(evaluerExpert(monde, 1), 'troc');
  assert.deepEqual(l.map(c => [c.code, c.cible, c.commande]), [[COMMANDES.traiter, 2, TROC]]);
  assert.equal(l[0].dR, 89); assert.equal(l[0].dE, 0); assert.equal(l[0].prix, 0); assert.equal(l[0].dA, 0); assert.equal(l[0].V, 89);
  // le novice (H = 1) : l'échange se fait d'un coup, même valeur
  l = actes(evaluerExpert(monde, 1, { horizon: 1 }), 'troc');
  assert.equal(l[0].V, 89);
  // l'expert le joue, et la règle l'accepte
  assert.deepEqual(deciderExpert(monde, 1), TROC);
  // le plafond de la ronde atteint (donsRonde 3) : h = 0, ΔR = 80 pour x = 20 comme pour x = 40 : le plus petit x
  lichen.etatJ2.donsRonde = 3;
  l = actes(evaluerExpert(monde, 1), 'troc');
  assert.deepEqual(l.map(c => [c.commande.x, c.commande.y, c.V]), [[20, 40, 80]]);
  assert.deepEqual(trocsAttendus(monde, joueur, lichen).map(t => [t.x, t.y, t.g]), [[20, 40, 80]]);
  lichen.etatJ2.donsRonde = 0;
  const evs = executer(monde, deciderExpert(monde, 1));
  assert.equal(refusDe(evs), null, 'la règle accepte le Troc choisi');
  assert.ok(evs.some(e => e.type === 'troc'), 'troc publié');
  // aucune proposition quand la règle refuserait : Humeur < 0 ; sans contact ; trésor insuffisant ; y = 0 ; débordement
  const cas = [
    ['Humeur −1', t => { t.lichen.humeur[0] = -1; }],
    ['sans contact', t => { const i = 15 * t.monde.L + 46; assert.equal(t.monde.proprio[i], 1); retirer(t.monde, i); }],
    ['trésor insuffisant (S 10, P 15)', t => { poserTresor(t.joueur, 0, [10, 15]); }],
    ['y = 0 (S de la rivale à la moitié de son plafond)', t => { poserTresor(t.lichen, 0, [60, 0]); }],
    ['débordement (S du joueur à 100 : 100 + 40 > 120)', t => { poserTresor(t.joueur, 0, [100, 50]); }],
  ];
  for (const [nom, f] of cas) {
    const t = preparerTroc(scene()); f(t);
    assert.equal(actes(candidatsExpert(t.monde, 1), 'troc').length, 0, nom);
    if (nom !== 'sans contact') assert.equal(trocsAttendus(t.monde, t.joueur, t.lichen).length, 0, `${nom} (attendu)`);
  }
});

// ------------------------------------------------------------------------------------------- la preuve du lot (§ 7.1)

// Tribut préparé : le Troc rendu impossible (S de la rivale 60 : y = 0), le joueur garde P 50 en excès (v 0), la rivale
// manque de P (v 2) : Tribut de P, x = 20 : Humeur +2 ; x = 40 : +4 borné à +3 ; ΔR = 3·h − 0·x
function preparerTribut(s) { preparerTroc(s); poserTresor(s.lichen, 0, [60, 0]); return s; }
// accepter préparé : la rivale (S 60, satisfaction 0,7 : v 1 ; P 0 : v 2) propose 40 S contre 20 P (y recalculé sur les
// valeurs du joueur : min(floor(2·40/1) ; floor(50 − 30)) = 20), ouverte 180 tics, depuis la cellule de contact
function preparerAccepter(s) {
  preparerTribut(s);
  const { monde, lichen } = s;
  poserSatisfaction(monde, lichen, 0, 0.7);
  Object.assign(lichen.etatJ2.trocPropose, { k1: 0, x: 40, k2: 1, y: 20, fin: monde.tic + 180, ronde: 0, cellule: 15 * monde.L + 46 });
  return s;
}
// Pacte préparé : Humeur +5, les trésors sous 20 (ni Troc ni Tribut), la cellule (46, 15) du joueur au contact perd
// (contactN 5)
function preparerPacte(s) {
  const { monde, joueur, lichen } = s;
  poserTresor(joueur, 0, [10, 10]); lichen.humeur[0] = 5;
  monde.contactN[15 * monde.L + 46] = 5;
  return s;
}
// Fusion préparée : les deux cellules du lien nées au joueur (trois cellules touchent la rivale), Humeur +5, contactAmi 5
function preparerFusion(s) {
  const { monde, joueur, lichen } = s, L = monde.L;
  for (const [x, y] of LIEN) assert.ok(naitre(monde, joueur, y * L + x, 0.6), `(${x}, ${y}) naît au joueur`);
  poserTresor(joueur, 0, [10, 10]); lichen.humeur[0] = 5; lichen.etatJ2.contactAmi = DONNEES_RIVALES.fusion.contactAmi;
  return s;
}

const ACCEPTER = Object.freeze({ type: 'accepter', org: 1, rivale: 2 });

test('A2 (2) : accepter — la proposition ouverte de la rivale, si la règle l\'accepterait (y recalculé sur les valeurs du joueur, trésors), ΔR = v_J(k1)·x − v_J(k2)·y + 3·h, d\'un coup', () => {
  const s = preparerAccepter(scene()), { monde, joueur, lichen } = s, P = lichen.etatJ2.trocPropose;
  assert.deepEqual([0, 1].map(k => valeurAttendue(monde, lichen, k)), [1, 2], 'v de la rivale (S 60 à 0,7 : 1 ; P 0 : 2)');
  assert.equal(yAttendu(monde, joueur, P.k1, P.x, P.k2), P.y, 'y recalculé sur le joueur');
  // vu du joueur : il reçoit 40 S (v 2) et donne 20 P (v 0) ; la rivale : net = 2·20 − 1·40 = 0, h = 0
  let l = de(evaluerExpert(monde, 1), COMMANDES.accepter);
  assert.deepEqual(l.map(c => [c.cible, c.acte, c.commande]), [[2, 0, ACCEPTER]]);
  assert.equal(l[0].dR, 80); assert.equal(l[0].prix, 0); assert.equal(l[0].dE, 0); assert.equal(l[0].dA, 0); assert.equal(l[0].V, 80);
  assert.equal(de(evaluerExpert(monde, 1, { horizon: 1 }), COMMANDES.accepter)[0].V, 80, 'novice : d\'un coup');
  assert.deepEqual(deciderExpert(monde, 1), ACCEPTER);
  // la rivale en manque de S (satisfaction 0,3 : v 2) : net = 2·20 − 2·40 = −40, h = −2 : ΔR = 80 − 6
  poserSatisfaction(monde, lichen, 0, 0.3);
  assert.equal(gainHumeur(lichen, 2 * 20 - 2 * 40), -2);
  assert.equal(de(evaluerExpert(monde, 1), COMMANDES.accepter)[0].V, 74);
  // accepter ne demande pas le contact (accepterTroc lit la cellule de la proposition) : sans contact, il reste
  const t = preparerAccepter(scene()), i = 15 * t.monde.L + 46;
  retirer(t.monde, i);
  assert.equal(de(candidatsExpert(t.monde, 1), COMMANDES.accepter).length, 1, 'sans contact');
  assert.equal(refusDe(executer(t.monde, deciderExpert(t.monde, 1))), null, 'sans contact : la règle accepte');
  // aucun quand la règle refuserait
  const cas = [
    ['aucune proposition', u => { u.lichen.etatJ2.trocPropose.fin = -1; }],
    ['proposition échue', u => { u.lichen.etatJ2.trocPropose.fin = u.monde.tic; }],
    ['y changé (21)', u => { u.lichen.etatJ2.trocPropose.y = 21; }],
    ['trésor de la rivale insuffisant (S 30)', u => { poserTresor(u.lichen, 0, [30, 0]); }],
    ['débordement du joueur (S 100 : 100 + 40 > 120)', u => { poserTresor(u.joueur, 0, [100, 50]); }],
    ['débordement de la rivale (P 50 : 50 + 20 > 60)', u => { poserTresor(u.lichen, 0, [60, 50]); }],
  ];
  for (const [nom, f] of cas) {
    const u = preparerAccepter(scene()); f(u);
    assert.equal(de(candidatsExpert(u.monde, 1), COMMANDES.accepter).length, 0, nom);
    assert.notEqual(refusDe(executer(u.monde, ACCEPTER)), null, `${nom} : la règle refuse`);
  }
});

const TRIBUT = Object.freeze({ type: 'traiter', org: 1, cible: 2, acte: 'tribut', k1: 1, x: 40 });

test('A2 (3) : Tribut — un candidat par (rivale, k1), le x de plus grand ΔR = 3·h − v_J(k1)·x (le plus petit à égalité), sans condition d\'Humeur, seulement si la règle l\'accepterait', () => {
  const s = preparerTribut(scene()), { monde, joueur, lichen } = s;
  // P (v_J 0) : x = 20, h = min(⌊2·20/20⌋ ; 3) = 2, ΔR 6 ; x = 40 : h = 3, ΔR 9 ; x = 80 > 50. S : 10 < 20
  let l = actes(evaluerExpert(monde, 1), 'tribut');
  assert.deepEqual(l.map(c => [c.cible, c.acte, c.commande]), [[2, 12, TRIBUT]]);
  assert.equal(l[0].dR, 9); assert.equal(l[0].prix, 0); assert.equal(l[0].dE, 0); assert.equal(l[0].dA, 0); assert.equal(l[0].V, 9);
  assert.deepEqual(deciderExpert(monde, 1), TRIBUT);
  // donner de la S (v_J 2) coûte : S 30, x = 20 : ΔR = 3·2 − 2·20 = −34 (le candidat est là, pas joué)
  poserTresor(joueur, 0, [30, 50]);
  l = actes(evaluerExpert(monde, 1), 'tribut');
  assert.deepEqual(l.map(c => [c.commande.k1, c.commande.x, c.V]), [[0, 20, -34], [1, 40, 9]]);
  poserTresor(joueur, 0, [10, 50]);
  // le plafond de la ronde : donsRonde 2 : x = 20 et 40 donnent h = 1 (ΔR 3) : le plus petit x ; donsRonde 3 : ΔR 0
  lichen.etatJ2.donsRonde = 2;
  assert.deepEqual(actes(evaluerExpert(monde, 1), 'tribut').map(c => [c.commande.x, c.V]), [[20, 3]]);
  lichen.etatJ2.donsRonde = 3;
  assert.deepEqual(actes(evaluerExpert(monde, 1), 'tribut').map(c => [c.commande.x, c.V]), [[20, 0]]);
  assert.equal(deciderExpert(monde, 1), null, 'ΔR 0 : rien l\'emporte');
  lichen.etatJ2.donsRonde = 0;
  // P de la rivale à 30 : 30 + 40 > 60, seul x = 20 tient (h = 2)
  poserTresor(lichen, 0, [60, 30]);
  assert.deepEqual(actes(evaluerExpert(monde, 1), 'tribut').map(c => [c.commande.x, c.V]), [[20, 6]]);
  // sans condition d'Humeur : la rivale à −1, le Tribut reste et la règle l'accepte
  const u = preparerTribut(scene()); u.lichen.humeur[0] = -1;
  assert.deepEqual(deciderExpert(u.monde, 1), TRIBUT);
  assert.equal(refusDe(executer(u.monde, TRIBUT)), null, 'Humeur −1 : accepté');
  const cas = [
    ['sans contact', t => { retirer(t.monde, 15 * t.monde.L + 46); }],
    ['trésor insuffisant (S 10, P 15)', t => { poserTresor(t.joueur, 0, [10, 15]); }],
    ['débordement de la rivale (P 50)', t => { poserTresor(t.lichen, 0, [60, 50]); }],
  ];
  for (const [nom, f] of cas) {
    const t = preparerTribut(scene()); f(t);
    assert.equal(actes(candidatsExpert(t.monde, 1), 'tribut').length, 0, nom);
    assert.notEqual(refusDe(executer(t.monde, { ...TRIBUT, x: 20 })), null, `${nom} : la règle refuse`);
  }
});

const PACTE_C = Object.freeze({ type: 'traiter', org: 1, cible: 2, acte: 'pacte' });

test('A2 (4) : Pacte — la rivale au contact, Humeur ≥ 5, pas déjà sous Pacte ; ΔR = l\'attrition évitée sur 10 pouls (Σ min(m ; 10·m/contactN) des cellules du joueur que la rivale touche), prise à H/10', () => {
  const s = preparerPacte(scene()), { monde, lichen } = s, j = 15 * monde.L + 46, m = monde.m[j];
  assert.ok(m > 0, 'la cellule de contact a de la matière');
  let l = actes(evaluerExpert(monde, 1), 'pacte');
  assert.deepEqual(l.map(c => [c.cible, c.acte, c.commande]), [[2, 14, PACTE_C]]);
  // contactN 5 : 10·m/5 = 2·m > m : la cellule entière
  assert.ok(proche(l[0].dR, m)); assert.equal(l[0].prix, 0); assert.equal(l[0].dE, 0); assert.equal(l[0].dA, 0); assert.ok(proche(l[0].V, m));
  assert.ok(proche(actes(evaluerExpert(monde, 1, { horizon: 1 }), 'pacte')[0].V, m / 10), 'novice : à H/10');
  assert.deepEqual(deciderExpert(monde, 1), PACTE_C);
  // contactN 20 : la moitié ; 255 (la cellule ne perd pas) : 0, le candidat reste et rien l'emporte
  monde.contactN[j] = 20;
  assert.ok(proche(actes(evaluerExpert(monde, 1), 'pacte')[0].V, m / 2));
  monde.contactN[j] = 255;
  assert.equal(actes(evaluerExpert(monde, 1), 'pacte')[0].V, 0);
  assert.equal(deciderExpert(monde, 1), null);
  monde.contactN[j] = 5;
  // la règle l'accepte
  assert.equal(refusDe(executer(monde, PACTE_C)), null);
  // sous Pacte : plus de candidat
  assert.equal(actes(candidatsExpert(monde, 1), 'pacte').length, 0, 'déjà sous Pacte');
  assert.ok(lichen.etatJ2.pacte.fin > monde.tic);
  const cas = [
    ['Humeur +4', t => { t.lichen.humeur[0] = 4; }],
    ['sans contact', t => { retirer(t.monde, 15 * t.monde.L + 46); }],
  ];
  for (const [nom, f] of cas) {
    const t = preparerPacte(scene()); f(t);
    assert.equal(actes(candidatsExpert(t.monde, 1), 'pacte').length, 0, nom);
    assert.notEqual(refusDe(executer(t.monde, PACTE_C)), null, `${nom} : la règle refuse`);
  }
});

const FUSION_C = Object.freeze({ type: 'traiter', org: 1, cible: 2, acte: 'fusionner' });

test('A2 (5) : Fusionner — les conditions de la Fusion réunies (fusion.js), au contact ; ΔR = Σ v_J(k)·(trésors de la rivale en k) + Σ m de ses cellules révélées au joueur, d\'un coup', () => {
  const s = preparerFusion(scene()), { monde, joueur, lichen } = s;
  poserTresor(lichen, 0, [30, 20]);
  let tr = 0;
  for (let k = 0; k < monde.K; k++) for (const H of lichen.etat.coeurs) tr += valeurAttendue(monde, joueur, k) * H.tresor[k];
  let bio = 0;
  for (let i = 0; i < monde.L * monde.H; i++) if (monde.proprio[i] === 2 && joueur.revele[i] === 1) bio += monde.m[i];
  // (v_J 2 et 2 : S 10 et P 10 sous 0,8 × plafond, satisfaction du transport sous 0,5) : 2·30 + 2·20
  assert.ok(bio > 0 && tr === 100, `biomasse vue ${bio}, trésors ${tr}`);
  let l = actes(evaluerExpert(monde, 1), 'fusionner');
  assert.deepEqual(l.map(c => [c.cible, c.acte, c.commande]), [[2, 15, FUSION_C]]);
  assert.ok(proche(l[0].dR, tr + bio)); assert.equal(l[0].prix, 0); assert.equal(l[0].dE, 0); assert.equal(l[0].dA, 0);
  assert.ok(proche(actes(evaluerExpert(monde, 1, { horizon: 1 }), 'fusionner')[0].V, tr + bio), 'novice : d\'un coup');
  assert.deepEqual(deciderExpert(monde, 1), FUSION_C);
  assert.equal(refusDe(executer(monde, FUSION_C)), null, 'la règle l\'accepte');
  const cas = [
    ['fusion déjà faite', t => { t.monde.etatJ2.fusionFaite = 1; }],
    ['contactAmi 4', t => { t.lichen.etatJ2.contactAmi = DONNEES_RIVALES.fusion.contactAmi - 1; }],
    ['Morsure récente', t => { t.lichen.etatJ2.derniereMorsure = t.monde.tic; }],
    ['sans contact', t => { const L = t.monde.L; for (const i of [15 * L + 46, 14 * L + 47, 16 * L + 47]) retirer(t.monde, i); }],
  ];
  for (const [nom, f] of cas) {
    const t = preparerFusion(scene()); f(t);
    assert.equal(actes(candidatsExpert(t.monde, 1), 'fusionner').length, 0, nom);
    assert.notEqual(refusDe(executer(t.monde, FUSION_C)), null, `${nom} : la règle refuse`);
  }
});

// ΔA (Choix du lot) : sous stock et sain, l'échange change le stock du nutriment k de l'objectif de δ ; l'avancement
// estimé change de f(S + δ) − f(S) : 0,5·δ/q sous stock, fac·δ/q sous sain (fac = min(1 ; (tic + 60·H)/a)), la borne
// min(1 ; S/q) ne jouant pas (q = 1 000) ; 0 sous les autres objectifs, et pour le Pacte
function mondeActeII(objectif) {
  const d = lieuRivale({ notion: 'troc' });
  d.notions.push('tribut', 'pacte', 'fusionner');
  if (objectif !== null) d.objectif = objectif;
  const monde = chargerLieu(d, { graine: 1 });
  poserTresor(monde.organismes[1], 0, [100, 100]); poserTresor(monde.organismes[2], 0, [50, 70]);
  return monde;
}

test('A2 (8) : ΔA des échanges — sous stock et sain, f(S + δ) − f(S) (δ : ce que le joueur donne ou reçoit en k de l\'objectif) ; 0 pour le Pacte et sous les autres objectifs ; le candidat Troc de l\'expert le porte', () => {
  const OBJ = {
    stock: { type: 'stock', k: 1, quantite: 1000, colonies: 60, a: 7200 },
    sain: { type: 'sain', iota1000: 500, k: 1, quantite: 1000, a: 7200 },
  };
  for (const [nom, ob] of [...Object.entries(OBJ), ['sortie', null]]) {
    const monde = mondeActeII(ob), R = monde.organismes[2], H = 10;
    assert.equal(monde.etat.lieu.objectif.type, nom);
    const fac = nom === 'stock' ? 0.5 : nom === 'sain' ? Math.min(1, (monde.tic + 60 * H) / 7200) : 0;
    const base = estimerAvancement(null, monde, { type: 'rien', org: 1 }, H);
    const dA = c => estimerAvancement(null, monde, c, H) - base;
    let trR = 0; for (const Hc of R.etat.coeurs) trR += Hc.tresor[1];
    Object.assign(R.etatJ2.trocPropose, { k1: 1, x: 40, k2: 0, y: 20, fin: monde.tic + 180, ronde: 0, cellule: monde.organismes[1].liste[0] });
    const attendus = [
      [{ type: 'traiter', org: 1, cible: 2, acte: 'troc', k1: 1, x: 40, k2: 0, y: 20 }, -40],
      [{ type: 'traiter', org: 1, cible: 2, acte: 'troc', k1: 0, x: 40, k2: 1, y: 20 }, 20],
      [{ type: 'traiter', org: 1, cible: 2, acte: 'tribut', k1: 1, x: 20 }, -20],
      [{ type: 'traiter', org: 1, cible: 2, acte: 'tribut', k1: 0, x: 40 }, 0],
      [{ type: 'accepter', org: 1, rivale: 2 }, 40],
      [{ type: 'traiter', org: 1, cible: 2, acte: 'fusionner' }, trR],
      [{ type: 'traiter', org: 1, cible: 2, acte: 'pacte' }, 0],
    ];
    for (const [c, delta] of attendus) assert.ok(proche(dA(c), fac * delta / 1000, 1e-9), `${nom} ${JSON.stringify(c)} : ΔA ${dA(c)}, attendu ${fac * delta / 1000}`);
    // la proposition échue : accepter ne change rien
    R.etatJ2.trocPropose.fin = monde.tic;
    assert.equal(dA({ type: 'accepter', org: 1, rivale: 2 }), 0, `${nom} : proposition échue`);
  }
  // le candidat Troc de l'expert porte ΔA : une cellule du joueur née au contact d'Azur, le Troc de la scène A2 (1)
  const monde = mondeActeII(OBJ.stock), J = monde.organismes[1], R = monde.organismes[2], L = monde.L;
  let contact = -1;
  for (let y = 54; y <= 60 && contact < 0; y++) for (let x = 85; x <= 92 && contact < 0; x++) {
    const i = y * L + x;
    if (monde.proprio[i] === 0 && monde.mur[i] === 0 && monde.proprio[i + 1] === 2 && naitre(monde, J, i, 0.6)) contact = i;
  }
  assert.ok(contact >= 0, 'une cellule du joueur au contact d\'Azur');
  poserTresor(J, 0, [10, 50]); poserTresor(R, 0, [100, 0]);
  for (const org of [J, R]) for (let k = 0; k < 2; k++) poserSatisfaction(monde, org, k, 0.3);
  R.humeur[0] = 0; R.etatJ2.donsRonde = 0; R.etatJ2.trocPropose.fin = -1;
  const l = actes(evaluerExpert(monde, 1), 'troc');
  assert.ok(l.length >= 1, 'au moins un Troc');
  for (const c of l) {
    const d = (c.commande.k2 === 1 ? c.commande.y : 0) - (c.commande.k1 === 1 ? c.commande.x : 0);
    assert.ok(proche(c.dA, 0.5 * d / 1000, 1e-9), `${JSON.stringify(c.commande)} : ΔA ${c.dA}`);
    assert.ok(proche(c.V, 1000 * c.dA + c.dR), 'V = 1 000·ΔA + ΔR');
  }
});

test('A2 (6) : preuve du lot (§ 7.1) — sur la scène du contact, l\'expert propose chacun des cinq actes quand ses conditions sont réunies, et aucun quand elles ne le sont pas (Humeur +4 pour Pacte et Fusionner, trésor insuffisant pour Troc et Tribut)', () => {
  const seul = () => scene(ACTES);
  // chacun, conditions réunies : la décision de l'expert
  assert.deepEqual(deciderExpert(preparerTroc(seul()).monde, 1), TROC, 'Troc');
  assert.deepEqual(deciderExpert(preparerTribut(seul()).monde, 1), { type: 'traiter', org: 1, cible: 2, acte: 'tribut', k1: 1, x: 40 }, 'Tribut');
  assert.deepEqual(deciderExpert(preparerAccepter(seul()).monde, 1), { type: 'accepter', org: 1, rivale: 2 }, 'accepter');
  assert.deepEqual(deciderExpert(preparerPacte(seul()).monde, 1), { type: 'traiter', org: 1, cible: 2, acte: 'pacte' }, 'Pacte');
  assert.deepEqual(deciderExpert(preparerFusion(seul()).monde, 1), { type: 'traiter', org: 1, cible: 2, acte: 'fusionner' }, 'Fusionner');
  // chacun joué : la règle l'accepte
  for (const prep of [preparerTroc, preparerTribut, preparerAccepter, preparerPacte, preparerFusion]) {
    const { monde } = prep(seul()), c = deciderExpert(monde, 1), evs = executer(monde, c);
    assert.equal(refusDe(evs), null, `${JSON.stringify(c)} : refusé (${JSON.stringify(refusDe(evs))})`);
  }
  // aucun, conditions manquantes : trésor insuffisant (Troc, Tribut), Humeur +4 (Pacte, Fusionner)
  const sans = [
    ['trésor insuffisant', s => { preparerTroc(s); poserTresor(s.joueur, 0, [10, 10]); }],
    ['Humeur +4 (Pacte)', s => { preparerPacte(s); s.lichen.humeur[0] = 4; }],
    ['Humeur +4 (Fusionner)', s => { preparerFusion(s); s.lichen.humeur[0] = 4; }],
  ];
  for (const [nom, f] of sans) {
    const s = seul(); f(s);
    const l = candidatsExpert(s.monde, 1);
    assert.deepEqual(l.map(c => c.code), [0], `${nom} : aucun candidat (${JSON.stringify(l.map(c => c.commande))})`);
    assert.equal(deciderExpert(s.monde, 1), null, nom);
  }
});

test('A2 (7) : aucun des cinq actes à l\'acte I, notion fermée, ni pour une rivale ; à l\'acte II, rangés par (code, rivale, acte) : Dévorer, Épargner, Troc, Tribut, Pacte, Fusionner', () => {
  // tout réuni : Troc, Tribut (P de la rivale à 0, ses 40 tiennent), Pacte, Fusionner
  const s = preparerFusion(preparerTroc(scene()));
  poserTresor(s.joueur, 0, [10, 50]);
  const l = candidatsExpert(s.monde, 1);
  for (let a = 1; a < l.length; a++) assert.ok(l[a].code >= l[a - 1].code, 'codes croissants');
  assert.deepEqual(de(l, COMMANDES.traiter).map(c => c.commande.acte), ['troc', 'tribut', 'pacte', 'fusionner']);
  assert.ok(l.length <= CONSTANTES_EXPERT.candidatsMax);
  // pour la rivale (o = 2) : aucun, ce sont des gestes du joueur
  assert.equal(de(candidatsExpert(s.monde, 2), COMMANDES.traiter).length + de(candidatsExpert(s.monde, 2), COMMANDES.accepter).length, 0, 'o = 2');
  // à l'acte I : aucun
  s.monde.etat.acte = 1;
  assert.equal(de(candidatsExpert(s.monde, 1), COMMANDES.traiter).length, 0, 'acte I');
  // chaque notion fermée ôte son acte (accepter suit la notion troc)
  for (const n of ACTES) {
    const t = preparerAccepter(preparerFusion(scene(TOUTES.filter(x => x !== n))));
    // la S de la rivale remise à 100 (preparerTribut la met à 60 : y = 0, pas de Troc) ; accepter n'en dépend pas
    poserTresor(t.joueur, 0, [10, 50]); poserTresor(t.lichen, 0, [100, 0]); t.lichen.humeur[0] = 5;
    const k = candidatsExpert(t.monde, 1);
    assert.equal(actes(k, n).length, 0, `${n} fermée`);
    for (const m of ACTES) if (m !== n) assert.ok(actes(k, m).length > 0, `${n} fermée : ${m} reste`);
    assert.equal(de(k, COMMANDES.accepter).length, n === 'troc' ? 0 : 1, `${n} fermée : accepter`);
  }
});

// Lot R9b (décision 135 f ; m1 de contre-a2.md) : la garde « un cœur principal de chaque côté » de candidatsActesII ne
// vaut que pour le Troc et le Tribut, qui lisent ces cœurs ; le Pacte (qui n'en lit aucun) et Fusionner (qui lit les
// valeurs v_J sur le cœur du joueur seulement) sont proposés quand la rivale n'a que des cœurs provisoires, si la règle
// les accepte. Forme d'avant : `if (hj < 0 || hr < 0) continue;` pour les quatre actes (aucun Pacte proposé, la règle
// l'acceptant pourtant : la reproduction de contre-a2.md).
test('A2 (9) : la rivale sans cœur principal (tous provisoires) — Pacte et Fusionner proposés si la règle les accepte, ni Troc ni Tribut', () => {
  const s = preparerPacte(scene()), { monde, lichen } = s;
  for (const H of lichen.etat.coeurs) H.provisoire = 1;
  let l = candidatsExpert(monde, 1);
  assert.deepEqual(actes(l, 'pacte').map(c => c.commande), [PACTE_C], 'Pacte proposé');
  assert.equal(actes(l, 'troc').length + actes(l, 'tribut').length, 0, 'ni Troc ni Tribut');
  assert.equal(refusDe(executer(monde, PACTE_C)), null, 'la règle accepte le Pacte');
  const t = preparerFusion(scene());
  poserTresor(t.lichen, 0, [30, 20]);
  for (const H of t.lichen.etat.coeurs) H.provisoire = 1;
  l = candidatsExpert(t.monde, 1);
  const accepte = refusDe(executer(preparerFusionProvisoire(), FUSION_C)) === null;
  assert.equal(actes(l, 'fusionner').length, accepte ? 1 : 0, `Fusionner proposé si et seulement si la règle l'accepte (${accepte})`);
  assert.ok(accepte, 'la règle accepte la Fusion d\'une rivale aux cœurs provisoires');
});

// la même scène de Fusion, cœurs de la rivale provisoires, pour juger la règle à part (executer la change)
function preparerFusionProvisoire() {
  const t = preparerFusion(scene());
  poserTresor(t.lichen, 0, [30, 20]);
  for (const H of t.lichen.etat.coeurs) H.provisoire = 1;
  return t.monde;
}

// Lot R9c (décision 139 g ; m2 de contre-a2.md) : la tranche du code 11 est rangée par (rivale, acte). Sur une scène à
// deux rivales (sceneTroc, plus une seconde rivale Azur de 48 cellules en disque autour de (25, 22), au contact du bas de
// la barre du joueur), chacune propose un Troc, un Tribut et un Pacte (trésors posés, Humeur +5) : la tranche est
// [2 : Troc, Tribut, Pacte ; 3 : Troc, Tribut, Pacte] (actes 5, 12, 14). Avant ce lot, la mutation T1 de contre-a2.md
// (la tranche non triée) survivait ; depuis R9b (m1 : Pacte et Fusionner poussés avant le Troc), A2 (7) la prend, et
// cet essai prend aussi le tri sur l'acte seul (les deux rivales mêlées) et le tri sans la rivale.
test('A2 (10) : deux rivales au contact, chacune un Troc, un Tribut et un Pacte : la tranche du code 11 rangée par (rivale, acte)', async () => {
  const { creerCorps } = await import('../src/logique/corps.js');
  const { marquerRivale } = await import('../src/logique/rivales/carmin.js');
  const { placerCoeur } = await import('../src/logique/coeur.js');
  const { nouveauJeton } = await import('../src/logique/intention.js');
  const s = scene(), { monde, joueur, lichen } = s, L = monde.L;
  const r2 = creerCorps(monde, { nom: 'seconde' }); marquerRivale(r2, 2);
  for (let y = 19; y <= 26; y++) for (let x = 21; x <= 29; x++) {
    if ((x - 25) ** 2 + (y - 22) ** 2 > 16) continue;
    const i = y * L + x;
    if (naitre(monde, r2, i, 0.6)) for (let k = 0; k < monde.K; k++) { monde.phi[k][i] = 0.5; monde.provision[k][i] = 0.5 * r2.P.capaciteReserve[k] * 0.6; }
  }
  placerCoeur(monde, r2, 22 * L + 25);
  { const J = r2.etat.jetons; while (J.length < 3) J.push(nouveauJeton()); }
  poserTresor(joueur, 0, [10, 50]);
  for (const R of [lichen, r2]) { poserTresor(R, 0, [100, 0]); R.humeur[0] = 5; R.etatJ2.donsRonde = 0; }
  for (const o of [joueur, lichen, r2]) for (const k of [0, 1]) poserSatisfaction(monde, o, k, 0.3);
  assert.deepEqual([lichen.id, r2.id, r2.n], [2, 3, 48]);
  const t = de(candidatsExpert(monde, 1), COMMANDES.traiter).map(c => [c.cible, c.commande.acte, c.acte]);
  assert.deepEqual(t, [[2, 'troc', 5], [2, 'tribut', 12], [2, 'pacte', 14], [3, 'troc', 5], [3, 'tribut', 12], [3, 'pacte', 14]], JSON.stringify(t));
});
