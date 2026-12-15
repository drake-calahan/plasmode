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
