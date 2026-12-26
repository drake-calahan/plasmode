// Sprint S1, lot S1-1c, paire C (docs/v2/s1/SPEC.md § 2.15 ; décisions 151 g et i, 153 d ; S1-02) : les refus nommés.
// - la Poussée du joueur (organisme 1) est refusée « trésor vide » (17) sous `tresorMinJoueur`, la donnée du lieu (5 S à
//   l'acte I ; absente : 1 S, la règle d'avant) ; une rivale et le raid de Carmin gardent 1 S, avec ou sans la donnée ;
// - même place dans la suite des refus : après « intention inconnue », « aucun jeton », « verrou » et « invalide » ;
// - la Morsure sans jeton libre (2), le cran sous verrou (6), le sort sans merci (14) et la Poussée à vide (17) arrivent au
//   champ 17 à la trame de leur tic : aucun refus du joueur n'est muet (153 d ; l'écran est au lot S1-1d).
// Mutations qui doivent faire échouer un essai : tresorMinJoueur lu pour les rivales, ou pour le raid ; le seuil strict (> au
// lieu de ≥) ; la donnée ignorée ; le refus déplacé avant « aucun jeton » ; un refus de rivale montré au joueur.
import test from 'node:test';
import assert from 'node:assert/strict';
import { creerMonde, instantane, empreinteMonde, soumettre } from '../src/logique/monde.js';
import { installerRegles } from '../src/logique/regles.js';
import { creerCorps, naitre } from '../src/logique/corps.js';
import { placerCoeur } from '../src/logique/coeur.js';
import { LIBRE, appelerEpingle, TYPE_GISEMENT } from '../src/logique/intention.js';
import { pousser } from '../src/logique/poussee.js';
import { RAISONS, refuser } from '../src/logique/commandes.js';
import { poserGisement } from '../src/logique/sol.js';
import { candidatsExpert } from '../src/jeu/automates/expert.js';
import { chargerLieu, verifierLieu } from '../src/logique/lieux/charger.js';
import * as F from '../src/logique/trame-format.js';
import { creerEcrivain, ecrireTrame, validerEvenements } from '../src/logique/trame.js';
import { creerLecteur } from '../src/interface/lecteur-trame.js';
import { sansS1 } from '../tools/moteurs/lieux-s1.js';
import { lireLieu } from './aides/s1.mjs';
import { jouerRaid } from './aides/raid.mjs';

/** Deux corps de 5 × 5 (joueur en x 8..12, rivale en x 26..30), un cœur et deux Appels chacun, un jeton rendu libre. */
function scene({ tresor = 50, tresorMinJoueur } = {}) {
  const W = 40, H = 30, monde = creerMonde({ largeur: W, hauteur: H, graine: 1 });
  installerRegles(monde, { structures: false });
  monde.etat.acte = 1;
  const ix = (x, y) => y * W + x, a = creerCorps(monde, { nom: 'joueur', joueur: true }), b = creerCorps(monde, { nom: 'azur' });
  b.etatJ2.souche = 2;
  for (const [org, x0] of [[a, 8], [b, 26]]) {
    for (let y = 13; y <= 17; y++) for (let x = x0; x < x0 + 5; x++) naitre(monde, org, ix(x, y), 1);
    placerCoeur(monde, org, ix(x0 + 2, 15)); org.etat.coeurs[0].tresor[0] = tresor;
  }
  for (let i = 0; i < monde.N; i++) { a.revele[i] = 1; b.revele[i] = 1; }
  for (const [org, x] of [[1, 18], [1, 2], [2, 20], [2, 36]]) monde.executeurs.appeler(monde, { type: 'appeler', org, x, y: 15, typeAppel: 'etendue' });
  a.etat.jetons[1].etat = LIBRE; b.etat.jetons[1].etat = LIBRE;
  if (tresorMinJoueur !== undefined) monde.etatJ2.lieu.tresorMinJoueur = tresorMinJoueur;
  monde.evenements.length = 0;
  return { monde, a, b, ix, n: a.etat.intentions[0].n, n2: a.etat.intentions[1].n, m: b.etat.intentions[0].n };
}
const exec = (monde, c) => monde.executeurs[c.type](monde, c);
const refus = monde => monde.evenements.filter(e => e.type === 'refus').map(e => [e.org, e.code]);
const etat = monde => { const t = JSON.parse(JSON.stringify(instantane(monde))); delete t.evenements; delete t.etatJ2.lieu.tresorMinJoueur; return JSON.stringify(t); };

// (Refondu à la décision 182 (a) et (b) du J3 : il faut aussi de quoi payer trois cellules, 2,25 S, et l'ordre ne prend rien au trésor. Formes d'avant : sans donnée, elle partait dès
// 1 S, et tout le trésor passait à `reste`)
test('S1 § 2.15 : la Poussée du joueur sous tresorMinJoueur est refusée « trésor vide » (17), état intact ; à 5 S elle part ; sans donnée, dès trois cellules payées (2,25 S)', () => {
  for (const tresor of [0, 0.5, 1, 1.5, 3, 4.999]) {
    const s = scene({ tresor, tresorMinJoueur: 5 }), avant = etat(s.monde);
    exec(s.monde, { type: 'pousser', org: 1, epingle: s.n });
    assert.deepEqual(refus(s.monde), [[1, 17]], `${tresor} S sous 5`);
    assert.equal(etat(s.monde), avant, `${tresor} S : état intact`);
  }
  for (const [tresor, tresorMinJoueur] of [[5, 5], [12, 5], [2.25, undefined], [3, undefined], [4.999, undefined]]) {
    const s = scene({ tresor, tresorMinJoueur });
    exec(s.monde, { type: 'pousser', org: 1, epingle: s.n });
    assert.deepEqual(refus(s.monde), [], `${tresor} S, donnée ${tresorMinJoueur}`);
    const p = s.monde.etatJ2.poussees.find(q => q.org === 1); assert.deepEqual([p?.n, p?.reste, s.a.etat.coeurs[0].tresor[0]], [Math.min(6, Math.floor(tresor / 0.75)), 0, tresor], 'les cellules que ce trésor paie, six jusqu\'à l\'épingle');
  }
  for (const tresor of [0.999, 1, 2.249]) {
    const s = scene({ tresor }), avant = etat(s.monde);
    exec(s.monde, { type: 'pousser', org: 1, epingle: s.n }); assert.deepEqual(refus(s.monde), [[1, 17]], `sans donnée, ${tresor} S`); assert.equal(etat(s.monde), avant);
  }
});

test('S1 § 2.15 : la place du refus — intention inconnue (7), aucun jeton (2), verrou (6) et cœur absent (5) passent avant le trésor vide (17)', () => {
  const cas = [
    [() => ({ epingle: 999 }), 7],
    [s => { s.a.etat.jetons[1].etat = 1; return { epingle: s.n }; }, 2],
    [s => { s.a.etat.coeurs[0].tresor[0] = 50; s.a.etat.jetons[0].etat = LIBRE; exec(s.monde, { type: 'pousser', org: 1, epingle: s.n }); s.a.etat.coeurs[0].tresor[0] = 2; s.monde.evenements.length = 0; return { epingle: s.n2 }; }, 6],
    [s => { s.a.etat.coeurs[0].provisoire = 1; return { epingle: s.n }; }, 5],
    [s => ({ epingle: s.n }), 17],
  ];
  for (const [prep, code] of cas) {
    const s = scene({ tresor: 2, tresorMinJoueur: 5 }), c = prep(s);
    exec(s.monde, { type: 'pousser', org: 1, ...c });
    assert.deepEqual(refus(s.monde), [[1, code]]);
  }
});

test('S1 § 2.15 : une rivale garde 1 S — à 3 S, sa Poussée et celle d\'un raid partent avec la donnée comme sans elle, même état (mutation : tresorMinJoueur lu pour les rivales)', () => {
  for (const raid of [0, 120]) {
    const joue = tresorMinJoueur => {
      const s = scene({ tresor: 3, tresorMinJoueur });
      if (raid > 0) pousser(s.monde, { type: 'pousser', org: 2, epingle: s.m }, raid); else exec(s.monde, { type: 'pousser', org: 2, epingle: s.m });
      assert.deepEqual(refus(s.monde), [], `raid ${raid}, donnée ${tresorMinJoueur}`);
      // (refondu à la décision 182 (a) et (d) : quatre cellules pour elle, 3 S d'un coup pour le raid ; forme d'avant : « reste, 3 » aux deux)
      const p = s.monde.etatJ2.poussees.find(q => q.org === 2); assert.deepEqual([p?.reste, p?.n], raid > 0 ? [3, 0] : [0, 4]);
      return etat(s.monde);
    };
    assert.equal(joue(5), joue(undefined));
  }
  const s = scene({ tresor: 0.5, tresorMinJoueur: 5 });
  exec(s.monde, { type: 'pousser', org: 2, epingle: s.m }); assert.deepEqual(refus(s.monde), [[2, 17]], 'sous 1 S, la rivale est refusée comme avant');
});

test('S1 § 2.15 : un raid de Carmin joué dont le cœur payeur a 3 S pousse, avec et sans la donnée, même empreinte à la fin', () => {
  const joue = tresorMinJoueur => {
    const p = { quantite: null };
    // (le trésor S de Carmin est ramené à 3 S juste avant l'étape des rivales du tic t_A + 180, le reste passe au sol de sa cellule)
    const monter = s => {
      const { monde, carmin } = s;
      if (tresorMinJoueur !== undefined) monde.etatJ2.lieu.tresorMinJoueur = tresorMinJoueur;
      monde.etapes.splice(monde.etapes.findIndex(e => e.nom === 'rivales'), 0, { nom: 'viderTresor', periode: 10, phase: 2, fonction: m => {
        const R = carmin.etatJ2.raid; if (R.phase !== 1 || m.tic - R.tA < 180) return;
        for (const H of carmin.etat.coeurs) { const d = H.tresor[0] - 3; if (d <= 0) continue; H.tresor[0] = 3; m.reserve[0][H.cellule] += d; }
      } });
    };
    const R = jouerRaid({ sonde: false, monter });
    const po = R.evs.filter(x => x.e.type === 'poussee' && x.e.org === 2);
    p.quantite = po.map(x => [x.tic - R.tA, x.e.quantite]);
    delete R.s.monde.etatJ2.lieu.tresorMinJoueur;
    return { ...p, fini: R.fini, empreinte: empreinteMonde(R.s.monde) };
  };
  const sans = joue(undefined), avec = joue(5);
  assert.deepEqual(sans.quantite, [[180, 3]], 'le raid pousse ses 3 S');
  assert.ok(sans.fini > 0);
  assert.deepEqual(avec, sans);
});

test('S1 § 2.15 : l\'expert ne propose pas une Poussée que la règle refuse — à 3 S, candidate sans la donnée, absente sous 5 S ; à 5 S, candidate', () => {
  const candidate = (tresor, tresorMinJoueur) => {
    const s = scene({ tresor, tresorMinJoueur }), g = poserGisement(s.monde, { k: 0, x: 20, y: 5, rayon: 1, quantite: 100, richesse: 1.5, odorat: 6 });
    s.monde.etat.gisementsReveles[g] |= 1; s.a.etat.jetons[0].etat = LIBRE;
    const n = appelerEpingle(s.monde, s.a, 20, 5, TYPE_GISEMENT); assert.ok(n > 0);
    return candidatsExpert(s.monde, 1).some(c => c.commande !== null && c.commande.type === 'pousser' && c.commande.epingle === n);
  };
  assert.deepEqual([candidate(3, undefined), candidate(3, 5), candidate(5, 5), candidate(0.5, undefined)], [true, false, true, false]);
});

test('S1 § 0.4 et § 2.15 : le chargeur lit tresorMinJoueur (un entier de 1 à 40), le pose seulement si le lieu le donne, refuse le reste en le nommant ; 5 S aux quatre lieux de l\'acte I ; sansS1 l\'ôte', () => {
  for (const nom of ['eveil', 'detour', 'contact', 'lampe']) {
    const d = lireLieu(nom);
    assert.equal(d.tresorMinJoueur, 5, `${nom} : la donnée (décision 151 i)`);
    assert.equal(chargerLieu(d, { graine: 1 }).etatJ2.lieu.tresorMinJoueur, 5, nom);
    const s = sansS1(d); assert.equal('tresorMinJoueur' in s, false, nom);
    assert.equal('tresorMinJoueur' in chargerLieu(s, { graine: 1 }).etatJ2.lieu, false, 'posé seulement si le lieu le donne');
  }
  const d = lireLieu('detour');
  for (const v of [1, 5, 40]) assert.equal(verifierLieu({ ...d, tresorMinJoueur: v }), true, String(v));
  for (const v of [0, -1, 2.5, 41, '5', null]) assert.throws(() => verifierLieu({ ...d, tresorMinJoueur: v }), /tresorMinJoueur/, String(v));
});

/** Les refus du champ 17 de la trame écrite après les commandes : [a1 la commande, a2 la raison, a3]. */
function refusDeTrame(monde, jouer) {
  const tampon = new ArrayBuffer(F.tailleTrame(monde.L, monde.H)), E = creerEcrivain(monde, [tampon]), lecteur = creerLecteur(), sortie = [];
  jouer();
  validerEvenements(E, ecrireTrame(E, 0));
  const ev = lecteur.lire(tampon).evenements;
  for (let r = 0; r < F.EV_LIGNES; r++) if (ev[F.EV_LARGEUR * r] === F.EVENEMENTS.refus) sortie.push(Array.from(ev.subarray(F.EV_LARGEUR * r + 1, F.EV_LARGEUR * r + 4)));
  return sortie;
}

test('S1-02 et 153 d : Morsure sans jeton (2), cran sous verrou (6), sort sans merci (14) et Poussée à vide (17) arrivent au champ 17 à la trame de leur tic ; ceux d\'une rivale n\'y passent pas', () => {
  const s = scene({ tresor: 2, tresorMinJoueur: 5 }), { monde, a, b, ix } = s, C = F.COMMANDES, R = F.RAISONS;
  for (const org of [a, b]) for (const j of org.etat.jetons) j.etat = 1;
  // la commande passe par la file (soumettre), comme celle d'un joueur, et l'étape des commandes la joue
  const commandes = monde.etapes.find(e => e.nom === 'commandes').fonction;
  const vu = refusDeTrame(monde, () => {
    soumettre(monde, { type: 'mordre', org: 1, cible: 2, x: 26, y: 15 });
    soumettre(monde, { type: 'regler', org: 1, parametre: 'cran', valeur: 2 });
    soumettre(monde, { type: 'regler', org: 1, parametre: 'cran', valeur: 4 });
    soumettre(monde, { type: 'traiter', org: 1, cible: 2, acte: 'devorer' });
    soumettre(monde, { type: 'mordre', org: 2, cible: 1, x: 12, y: 15 });
    commandes(monde);
    a.etat.jetons[1].etat = LIBRE; soumettre(monde, { type: 'pousser', org: 1, epingle: s.n }); commandes(monde);
  });
  assert.equal(monde.proprio[ix(26, 15)], 2);
  assert.deepEqual(vu, [[C.mordre, R.aucunJeton, 0], [C.regler, R.verrou, 0], [C.traiter, R.pasAMerci, 0], [C.pousser, R.tresorVide, s.n]]);
});

test('153 d : aucune raison muette — chaque raison de la logique a un code à la trame, et un refus du joueur l\'y porte tel quel, la commande nommée', () => {
  const noms = Object.keys(RAISONS), codes = new Set(Object.values(F.RAISONS));
  assert.ok(noms.length >= 30);
  for (const nom of noms) {
    const s = scene();
    const vu = refusDeTrame(s.monde, () => refuser(s.monde, { type: 'mordre' }, 1, nom));
    assert.equal(vu.length, 1, nom); assert.deepEqual(vu[0].slice(0, 2), [F.COMMANDES.mordre, RAISONS[nom]], nom);
    assert.ok(codes.has(RAISONS[nom]) && RAISONS[nom] > 0, `${nom} : code ${RAISONS[nom]} nommé au format`);
  }
});
