// J3-27 Troc : formule, y au fantôme, refus « y changé », test du § 18 (cahier du J3, partie 2 § 3.1 et § 3.2 ; § 17 et
// § 18 du modèle ; lot R6). Huit points au cahier :
//   1. trocRendu égale la formule du § 3.2 sur une grille de cas : v ∈ {0, 1, 2} pour k1 et k2, x ∈ {20, 40, 80}, trésor
//      de la rivale de 0 à 120 % du plafond par pas de 10 % ;
//   2. sur toute la grille, un Troc à y calculé est accepté, sauf pour y = 0 ou un débordement, refusés « Troc refusé » ;
//   3. le fantôme (partie.js, fantome.js) montre le même y que l'exécution au tic suivant, quand rien ne bouge ;
//   4. un trésor changé entre le fantôme et l'exécution fait refuser « y changé », état inchangé (empreinte) ;
//   5. sans cellule de contact, refus « pas de contact » ; à Humeur < 0, refus « Humeur insuffisante » ;
//   6. Humeur + floor(valeur nette/20), jamais plus de +3 par ronde et par rivale (reprise M1 : deux Trocs de 40 P dans la
//      même ronde, v(P) = 2 et v(S) = 0 chez la rivale : +3, et non +8 ; un troisième dans une nouvelle ronde : +3 de plus,
//      au premier tic de cette ronde) ;
//   7. matière exacte, ligne Échanges de somme nulle, rien ne passe par mt ;
//   8. (reprise M2) x au-delà du trésor de k1 du cœur qui traite : refus « trésor insuffisant » (32), état inchangé ; à x
//      égal au trésor, le Troc passe et laisse 0.
// Montage : tests/aides/troc.mjs (sceneLichen, lumière 0, notion troc ; la rivale est l'organisme 2). Les commandes
// passent par l'exécuteur `traiter` (commandes.js), hors du tic, sauf aux points 3 et 6 où elles passent par le tic.
import test from 'node:test';
import assert from 'node:assert/strict';
import { avancer, matiere, empreinteMonde, retirer } from '../src/logique/monde.js';
import { plafondCoeur } from '../src/logique/coeur.js';
import { trocRendu, valeurNutriment } from '../src/logique/troc.js';
import { RAISONS } from '../src/logique/commandes.js';
import * as F from '../src/logique/trame-format.js';
import * as PARTIE from '../src/jeu/partie.js';
import { lancerFantome, avancerFantome, ecrireFantome } from '../src/jeu/fantome.js';
import { creerLecteur } from '../src/interface/lecteur-trame.js';
import {
  sceneTroc, poserTresor, poserSatisfaction, valeurAttendue, yAttendu, executer, refusDe, troc, TAILLES, NOTIONS_TROC,
} from './aides/troc.mjs';

const PAIRES = [[0, 1], [1, 0]], SATIS = [0.3, 0.7];

// la grille du point 1 : pour chaque cas, la scène est remise (trésors, satisfactions, Humeur) puis `f` est appelée
function grille(f) {
  const s = sceneTroc(), { monde, joueur, lichen } = s;
  const pR = [plafondCoeur(monde, lichen, 0, 0), plafondCoeur(monde, lichen, 1, 0)];
  const vus = new Set();
  let n = 0;
  for (const [k1, k2] of PAIRES) for (const x of TAILLES) for (let a1 = 0; a1 <= 12; a1++) for (let a2 = 0; a2 <= 12; a2++)
    for (const s1 of SATIS) for (const s2 of SATIS) {
      const t = [0, 0]; t[k1] = a1 * pR[k1] / 10; t[k2] = a2 * pR[k2] / 10;
      poserTresor(lichen, 0, t);
      poserSatisfaction(monde, lichen, k1, s1); poserSatisfaction(monde, lichen, k2, s2);
      lichen.humeur[0] = 0; lichen.etatJ2.donsRonde = 0;
      vus.add(`${valeurAttendue(monde, lichen, k1)}${valeurAttendue(monde, lichen, k2)}`);
      f({ ...s, k1, k2, x, t, pR }); n++;
    }
  return { n, vus };
}

test('J3-27 (1) : trocRendu égale la formule du § 3.2 sur toute la grille (v de 0 à 2, x de 20 à 80, trésor de 0 à 120 %)', () => {
  const { n, vus } = grille(({ monde, lichen, k1, k2, x }) => {
    assert.equal(trocRendu(monde, 2, k1, x, k2), yAttendu(monde, lichen, k1, x, k2), `k1 ${k1} k2 ${k2} x ${x} trésor ${Array.from(lichen.etat.coeurs[0].tresor)}`);
    for (const k of [k1, k2]) assert.equal(valeurNutriment(monde, lichen, k), valeurAttendue(monde, lichen, k), `v_${k}`);
  });
  assert.equal(n, 2 * 3 * 13 * 13 * 4);
  // les neuf couples (v(k1), v(k2)) sont tous vus
  assert.deepEqual([...vus].sort(), ['00', '01', '02', '10', '11', '12', '20', '21', '22']);
});

test('J3-27 (2) : sur toute la grille, un Troc à y calculé passe, sauf y = 0 ou un débordement, refusés « Troc refusé »', () => {
  let passes = 0, refusY = 0, refusDebord = 0;
  grille(({ monde, joueur, lichen, k1, k2, x, t, pR }) => {
    // le joueur a juste x de k1, et rien de k2 : seul y peut faire déborder son trésor
    const tj = [0, 0]; tj[k1] = x; poserTresor(joueur, 0, tj);
    const y = trocRendu(monde, 2, k1, x, k2), pJ2 = plafondCoeur(monde, joueur, k2, 0);
    const deborde = t[k1] + x > pR[k1] || y > pJ2;
    const r = refusDe(executer(monde, troc(k1, x, k2, y)));
    if (y >= 1 && !deborde) {
      assert.equal(r, null, `k1 ${k1} k2 ${k2} x ${x} trésor ${t} y ${y} : accepté`);
      const R = lichen.etat.coeurs[0].tresor, J = joueur.etat.coeurs[0].tresor;
      assert.ok(Math.abs(R[k1] - (t[k1] + x)) < 1e-9 && Math.abs(R[k2] - (t[k2] - y)) < 1e-9, 'trésor de la rivale');
      assert.ok(Math.abs(J[k1]) < 1e-9 && Math.abs(J[k2] - y) < 1e-9, 'trésor du joueur');
      passes++;
    } else {
      assert.ok(r !== null, `k1 ${k1} k2 ${k2} x ${x} trésor ${t} y ${y} : refusé`);
      assert.equal(r.raison, 'Troc refusé'); assert.equal(r.code, 22);
      if (y < 1) refusY++; else refusDebord++;
    }
  });
  assert.ok(passes > 0 && refusY > 0 && refusDebord > 0, `acceptés ${passes}, y = 0 : ${refusY}, débordements : ${refusDebord}`);
});

// la scène lichen de partie.js, avec la notion troc ; trésors posés pour un y ≥ 1 sans débordement
function partieTroc() {
  const P = PARTIE.creerPartie({ scene: 'lichen', lumiere: 0, notions: [...NOTIONS_TROC] }, { graine: 1 });
  PARTIE.avancerPartie(P, 30);
  const m = PARTIE.mondeDe(P), [, joueur, lichen] = m.organismes;
  poserTresor(lichen, 0, [100, 0]); poserTresor(joueur, 0, [20, 30]);
  return { P, m, joueur, lichen };
}

test('J3-27 (3) : le fantôme montre au champ 45 le même y que l\'exécution au tic suivant, quand rien ne bouge', () => {
  const lecteur = creerLecteur();
  for (const [k1, x, k2] of [[1, 20, 0], [0, 20, 1]]) {
    const { P, m, lichen } = partieTroc();
    if (k1 === 0) { poserTresor(lichen, 0, [0, 55]); poserTresor(m.organismes[1], 0, [40, 0]); }
    const y = trocRendu(m, 2, k1, x, k2);
    assert.ok(y >= 1, `k1 ${k1} : un y d'au moins 1 (${y})`);
    const Fa = lancerFantome(P, { type: 'traiter', cible: 2, acte: 'troc', k1, x, k2 }, { mode: 'complet', tics: 1 });
    while (!avancerFantome(Fa, 1e9).fini);
    ecrireFantome(P, Fa);
    const tr = PARTIE.prendreTrame(P), a = Array.from(lecteur.lire(tr.buffer).apercuActe);
    PARTIE.rendreTrame(P, tr.buffer);
    assert.deepEqual(a, [F.COMMANDES.traiter, 2, k1, x, k2, y, 0, 0], `k1 ${k1} : champ 45`);
    // l'exécution, au tic suivant, avec le y du fantôme : passée (l'échange de la rivale porte x et −y)
    PARTIE.soumettreJoueur(P, { type: 'traiter', cible: 2, acte: 'troc', k1, x, k2, y: a[5] });
    PARTIE.avancerPartie(P, 1);
    const e = lichen.etatJ2.echange;
    assert.equal(e[k1], x, `k1 ${k1} : la rivale a reçu x`); assert.equal(e[k2], -y, `k1 ${k1} : la rivale a donné y`);
  }
});

test('J3-27 (4) : un trésor changé entre le calcul de y et l\'exécution fait refuser « y changé », état inchangé', () => {
  const { monde, joueur, lichen } = sceneTroc();
  poserTresor(lichen, 0, [100, 0]); poserTresor(joueur, 0, [20, 30]);
  const y = trocRendu(monde, 2, 1, 20, 0);
  assert.ok(y >= 1);
  lichen.etat.coeurs[0].tresor[0] = 60 + y - 1;   // la part au-dessus de 50 % baisse sous y
  assert.notEqual(trocRendu(monde, 2, 1, 20, 0), y);
  const avant = empreinteMonde(monde), r = refusDe(executer(monde, troc(1, 20, 0, y)));
  assert.ok(r !== null); assert.equal(r.raison, 'y changé'); assert.equal(r.code, 21);
  assert.equal(empreinteMonde(monde), avant, 'état inchangé');
});

test('J3-27 (5) : sans cellule de contact, « pas de contact » ; à Humeur < 0, « Humeur insuffisante » ; dans cet ordre, après « notion fermée »', () => {
  // (Refondu au lot R6 avant tout code vert : la première forme assertait « état inchangé » pour tous les cas, témoin
  // compris, « assert.equal(empreinteMonde(s.monde), avant, 'état inchangé'); » sans condition, alors que le témoin est un
  // Troc qui passe ; un refus laisse l'état inchangé, un Troc qui passe le change.)
  const cas = (prep) => {
    const s = sceneTroc(); poserTresor(s.lichen, 0, [100, 0]); poserTresor(s.joueur, 0, [20, 30]);
    const y = trocRendu(s.monde, 2, 1, 20, 0); prep(s);
    const avant = empreinteMonde(s.monde), r = refusDe(executer(s.monde, troc(1, 20, 0, y)));
    if (r !== null) assert.equal(empreinteMonde(s.monde), avant, 'refus : état inchangé');
    else assert.notEqual(empreinteMonde(s.monde), avant, 'Troc passé : l\'état change');
    return r;
  };
  const sansContact = ({ monde }) => { const i = 15 * monde.L + 46; assert.equal(monde.proprio[i], 1); retirer(monde, i); };
  assert.equal(cas(sansContact).raison, 'pas de contact');
  assert.equal(cas(({ lichen }) => { lichen.humeur[0] = -1; }).raison, 'Humeur insuffisante');
  assert.equal(cas(s => { sansContact(s); s.lichen.humeur[0] = -1; }).raison, 'pas de contact', 'pas de contact avant Humeur');
  assert.equal(cas(({ lichen }) => { lichen.humeur[0] = 0; }), null, 'témoin : avec contact, à Humeur 0, le Troc passe');
  assert.equal(RAISONS['pas de contact'], 23); assert.equal(RAISONS['Humeur insuffisante'], 24);
  // notion fermée : la scène sans la notion troc
  const f = sceneTroc({ notions: NOTIONS_TROC.filter(n => n !== 'troc') });
  poserTresor(f.lichen, 0, [100, 0]); poserTresor(f.joueur, 0, [20, 30]);
  assert.equal(refusDe(executer(f.monde, troc(1, 20, 0, 20))).raison, 'notion fermée');
});

test('J3-27 (6) : Humeur + floor(net/20), plafonnée à +3 par ronde et par rivale ; deux Trocs de 40 P : +3, pas +8 ; une ronde neuve : +3 de plus au premier tic', () => {
  const { monde, joueur, lichen } = sceneTroc();
  // v(P) = 2 et v(S) = 0 chez la rivale : S au-dessus de 80 % (96 S), P à 0 et satisfaction en P 0,3
  const preparer = () => { poserTresor(lichen, 0, [110, 0]); poserTresor(joueur, 0, [0, 45]); poserSatisfaction(monde, lichen, 1, 0.3); };
  for (let t = 0; t < 10; t++) avancer(monde);
  const H0 = lichen.humeur[0];
  assert.ok(H0 >= 0);
  const jouer = () => {
    preparer();
    assert.equal(valeurNutriment(monde, lichen, 1), 2); assert.equal(valeurNutriment(monde, lichen, 0), 0);
    const y = trocRendu(monde, 2, 1, 40, 0);
    assert.equal(y, 50, 'y = min(2·40/1 ; 110 − 60)');
    const h = lichen.humeur[0], r = refusDe(executer(monde, troc(1, 40, 0, y)));
    assert.equal(r, null);
    return lichen.humeur[0] - h;
  };
  // net = 2·40 − 0·50 = 80 : floor(80/20) = 4, plafonné à 3
  assert.equal(jouer(), 3, 'premier Troc : +3 (4 plafonné)');
  assert.equal(jouer(), 0, 'second Troc de la même ronde : +0');
  assert.equal(lichen.humeur[0], H0 + 3, '+3 et non +8');
  assert.equal(lichen.etatJ2.donsRonde, 3);
  // la fin de ronde : le tic 1 799, joué par toutes les étapes du tic (dont l'observateur, qui remet donsRonde à 0). Le
  // monde saute du tic 10 au tic 1 799 : en 1 790 tics, la barre du joueur recule et perd le contact (la scène n'a pas de P),
  // et le cas nommé demande un troisième Troc au premier tic de la ronde neuve
  monde.tic = 1799;
  avancer(monde);
  assert.equal(lichen.etatJ2.donsRonde, 0, 'donsRonde remis à 0 en fin de ronde');
  if (lichen.humeur[0] < 0) lichen.humeur[0] = 0;   // (l'Humeur de la fin de ronde peut avoir bougé : la condition ≥ 0)
  assert.equal(monde.tic, 1800, 'premier tic de la ronde neuve');
  assert.equal(jouer(), 3, 'troisième Troc, ronde neuve : +3');
});

test('J3-27 (7) : matière exacte, ligne Échanges de somme nulle, rien ne passe par mt', () => {
  const jouer = avecTroc => {
    const { monde, joueur, lichen } = sceneTroc();
    for (let t = 0; t < 20; t++) avancer(monde);
    poserTresor(lichen, 0, [100, 0]); poserTresor(joueur, 0, [20, 30]);
    const m0 = [matiere(monde, 0), matiere(monde, 1)];
    const mt = Float64Array.from(monde.m), ec = [Float64Array.from(monde.mtEcart[0]), Float64Array.from(monde.mtEcart[1])];
    const phi = [Float64Array.from(monde.phi[0]), Float64Array.from(monde.phi[1])];
    if (avecTroc) {
      const y = trocRendu(monde, 2, 1, 20, 0);
      assert.equal(refusDe(executer(monde, troc(1, 20, 0, y))), null);
      for (const k of [0, 1]) {
        assert.ok(Math.abs(matiere(monde, k) - m0[k]) <= 1e-12 * m0[k], `matière de ${k} exacte au Troc`);
        assert.equal(joueur.etatJ2.echange[k] + lichen.etatJ2.echange[k], 0, `Échanges de ${k} : somme nulle`);
      }
      assert.deepEqual([joueur.etatJ2.echange[0], joueur.etatJ2.echange[1]], [y, -20]);
      // rien ne passe par mt (biomasse, écarts de tissu) ni par le stock mobile
      assert.deepEqual(monde.m, mt); assert.deepEqual(monde.mtEcart[0], ec[0]); assert.deepEqual(monde.mtEcart[1], ec[1]);
      assert.deepEqual(monde.phi[0], phi[0]); assert.deepEqual(monde.phi[1], phi[1]);
    }
    // la fin du pouls : l'arrondi des bilans reste celui de la partie sans Troc (le Troc est compté aux Échanges)
    while (monde.tic % 60 !== 0) avancer(monde);
    return [joueur, lichen].map(o => Array.from(o.etat.bilan.arrondi));
  };
  const a = jouer(true), b = jouer(false);
  for (let o = 0; o < 2; o++) for (let k = 0; k < 2; k++) assert.ok(Math.abs(a[o][k] - b[o][k]) < 1, `organisme ${o + 1}, k ${k} : arrondi ${a[o][k]} contre ${b[o][k]}`);
});

test('J3-27 (8) : x au-delà du trésor de k1 du cœur qui traite : « trésor insuffisant » (32), état inchangé ; à x égal au trésor, le Troc passe et laisse 0', () => {
  for (const [tresorP, x] of [[10, 80], [19.99, 20]]) {
    const { monde, joueur, lichen } = sceneTroc();
    poserTresor(lichen, 0, [100, 0]); poserTresor(joueur, 0, [20, tresorP]);
    const y = trocRendu(monde, 2, 1, x, 0), avant = empreinteMonde(monde);
    const r = refusDe(executer(monde, troc(1, x, 0, y)));
    assert.ok(r !== null); assert.equal(r.raison, 'trésor insuffisant'); assert.equal(r.code, 32);
    assert.equal(empreinteMonde(monde), avant, `${x} P pour ${tresorP} P : état inchangé`);
  }
  const { monde, joueur, lichen } = sceneTroc();
  poserTresor(lichen, 0, [100, 0]); poserTresor(joueur, 0, [20, 20]);
  const y = trocRendu(monde, 2, 1, 20, 0);
  assert.equal(refusDe(executer(monde, troc(1, 20, 0, y))), null);
  assert.equal(joueur.etat.coeurs[0].tresor[1], 0, 'x égal au trésor : il reste 0');
});

// Ajouté après la contre-épreuve du lot R6 (docs/v2/j3/contre-r6.md, défaut m2) : J3-27 (5) n'éprouvait que la tête de
// l'ordre des refus (notion fermée, pas de contact, Humeur insuffisante) ; la mutation qui vérifie « Troc refusé » avant
// « y changé » survivait. L'ordre de la reprise M2 du § 3.2 (partie 2) est : notion fermée, pas de contact, Humeur
// insuffisante, trésor insuffisant, y changé, Troc refusé. Chaque paire voisine est jouée ici, les deux refus vrais à la
// fois : le premier de la paire est rendu, état inchangé.
test('J3-27 (5) suite : l\'ordre des refus du § 3.2 (reprise M2), chaque paire voisine — le premier refus de la paire est rendu, état inchangé', () => {
  const sansContact = ({ monde }) => { const i = 15 * monde.L + 46; assert.equal(monde.proprio[i], 1); retirer(monde, i); };
  // prep(s) rend la commande jouée ; les trésors de départ donnent y ≥ 1 sans débordement (le témoin passe)
  const cas = (prep, notions = NOTIONS_TROC) => {
    const s = sceneTroc({ notions }); poserTresor(s.lichen, 0, [100, 0]); poserTresor(s.joueur, 0, [20, 30]);
    const c = prep(s, trocRendu(s.monde, 2, 1, 20, 0));
    const avant = empreinteMonde(s.monde), r = refusDe(executer(s.monde, c));
    assert.ok(r !== null, 'un refus');
    assert.equal(empreinteMonde(s.monde), avant, `${r.raison} : état inchangé`);
    return [r.raison, r.code];
  };
  // témoin : la même scène, sans rien changer, fait le Troc
  { const s = sceneTroc(); poserTresor(s.lichen, 0, [100, 0]); poserTresor(s.joueur, 0, [20, 30]);
    assert.equal(refusDe(executer(s.monde, troc(1, 20, 0, trocRendu(s.monde, 2, 1, 20, 0)))), null, 'témoin'); }
  // 1. notion fermée et pas de contact
  assert.deepEqual(cas((s, y) => { sansContact(s); return troc(1, 20, 0, y); }, NOTIONS_TROC.filter(n => n !== 'troc')), ['notion fermée', 1]);
  // 2. pas de contact et Humeur insuffisante
  assert.deepEqual(cas((s, y) => { sansContact(s); s.lichen.humeur[0] = -1; return troc(1, 20, 0, y); }), ['pas de contact', 23]);
  // 3. Humeur insuffisante et trésor insuffisant (10 P au joueur pour x = 20)
  assert.deepEqual(cas((s, y) => { s.lichen.humeur[0] = -1; s.joueur.etat.coeurs[0].tresor[1] = 10; return troc(1, 20, 0, y); }), ['Humeur insuffisante', 24]);
  // 4. trésor insuffisant et y changé (y envoyé faux)
  assert.deepEqual(cas((s, y) => { s.joueur.etat.coeurs[0].tresor[1] = 10; return troc(1, 20, 0, y + 1); }), ['trésor insuffisant', 32]);
  // 5. y changé et Troc refusé : cas B de contre-r6.md, la rivale à [10 S, 0 P] (y rendu 0, donc « Troc refusé » s'il
  //    était envoyé), y envoyé 5
  assert.deepEqual(cas((s) => { poserTresor(s.lichen, 0, [10, 0]); assert.equal(trocRendu(s.monde, 2, 1, 20, 0), 0, 'y rendu 0'); return troc(1, 20, 0, 5); }), ['y changé', 21]);
  // (et à y envoyé 0, le même cas est « Troc refusé » : les deux refus sont bien vrais ensemble au point 5)
  assert.deepEqual(cas((s) => { poserTresor(s.lichen, 0, [10, 0]); return troc(1, 20, 0, 0); }), ['Troc refusé', 22]);
});

// Ajouté après la contre-épreuve du lot R6 (docs/v2/j3/contre-r6.md, défaut D1) : J3-27 (6) ne jouait que des Trocs où le
// nutriment que la rivale donne vaut 0 pour elle (v(k2) = 0) ; le terme v(k2)·y de la valeur nette n'y était pas éprouvé,
// et la mutation de signe (net = v(k1)·x + v(k2)·y) survivait. Ici v(k2) ≥ 1 et y ≥ 1 chez la rivale (§ 3.2 : Humeur
// + floor((v(k1)·x − v(k2)·y)/20)). Le joueur donne 20 P (k1 = 1) et reçoit y de S (k2 = 0) ; le plafond d'Humeur
// (+3) n'est atteint dans aucun cas.
test('J3-27 (6) suite : la valeur nette ôte v(k2)·y quand la rivale donne un nutriment qui vaut pour elle (v(k2) ≥ 1, y ≥ 1)', () => {
  // trésor [S, P] de la rivale, sa satisfaction en S puis en P ; v(P), v(S), y et gain d'Humeur attendus
  const CAS = [
    [[70, 30], 0.7, 0.3, 2, 1, 10, 1],   // cas A de contre-r6.md : floor((2·20 − 1·10)/20) = 1 (le signe inverse donne 2)
    [[70, 30], 0.3, 0.3, 2, 2, 10, 1],   // floor((2·20 − 2·10)/20) = 1 (le signe inverse donne 3)
    [[70, 30], 0.3, 0.7, 1, 2, 10, 0],   // floor((1·20 − 2·10)/20) = 0 (le signe inverse donne 2)
    [[90, 30], 0.7, 0.3, 2, 1, 30, 0],   // floor((2·20 − 1·30)/20) = 0 (le signe inverse donne 3)
  ];
  for (const [t, sS, sP, vP, vS, yv, gain] of CAS) {
    const { monde, joueur, lichen } = sceneTroc(), nom = `rivale ${t}, satisfaction S ${sS} P ${sP}`;
    poserTresor(lichen, 0, t); poserTresor(joueur, 0, [0, 40]);
    poserSatisfaction(monde, lichen, 0, sS); poserSatisfaction(monde, lichen, 1, sP);
    lichen.humeur[0] = 0; lichen.etatJ2.donsRonde = 0;
    assert.deepEqual([valeurAttendue(monde, lichen, 1), valeurAttendue(monde, lichen, 0)], [vP, vS], `${nom} : v(P), v(S)`);
    assert.ok(vS >= 1, 'v(k2) ≥ 1');
    const y = trocRendu(monde, 2, 1, 20, 0);
    assert.equal(y, yv, `${nom} : y`);
    assert.equal(Math.floor((vP * 20 - vS * y) / 20), gain, 'la formule du § 3.2');
    const evs = executer(monde, troc(1, 20, 0, y));
    assert.equal(refusDe(evs), null, `${nom} : le Troc passe`);
    const tr = evs.find(e => e.type === 'troc');
    assert.equal(tr.humeur, gain, `${nom} : gain publié`);
    assert.equal(lichen.humeur[0], gain, `${nom} : Humeur de la rivale`);
    assert.equal(lichen.etatJ2.donsRonde, gain, `${nom} : donsRonde`);
  }
});

// Ajouté au lot R7, en tête du lot, sur la proposition de la seconde contre-épreuve du lot R6 (docs/v2/j3/contre-r6-b.md,
// défaut n1 ; cas F) : « y changé » n'était éprouvé que pour un y qui baisse entre le fantôme et l'exécution ; la mutation
// X8 (« refuser seulement si y < c.y ») survivait. La règle est symétrique (§ 3.2 : « s'il diffère du y envoyé ») : ici,
// y de l'exécution 40 et y envoyé 39, refus « y changé » (21), état inchangé, aucun Troc.
test('J3-27 (4) suite (contre-r6-b n1, cas F) : un y envoyé sous le y de l\'exécution (y a monté) est refusé « y changé », état inchangé', () => {
  const { monde, joueur, lichen } = sceneTroc();
  poserTresor(lichen, 0, [100, 0]); poserTresor(joueur, 0, [20, 30]);
  const y = trocRendu(monde, 2, 1, 20, 0);
  assert.equal(y, 40, 'y de l\'exécution : 40 (la part de S au-dessus de 50 %)');
  const avant = empreinteMonde(monde), evs = executer(monde, troc(1, 20, 0, y - 1)), r = refusDe(evs);
  assert.ok(r !== null, 'y envoyé 39 : refusé'); assert.equal(r.raison, 'y changé'); assert.equal(r.code, 21);
  assert.equal(evs.some(e => e.type === 'troc'), false);
  assert.equal(empreinteMonde(monde), avant, 'état inchangé');
});
