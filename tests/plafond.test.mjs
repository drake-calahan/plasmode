// Une résolution inachevée ne doit pas faire diverger le transport : partie de référence pendant 600 s avec le
// gradient conjugué plafonné à 4 puis à 8 itérations, comparée à la partie non plafonnée.
import test from 'node:test';
import assert from 'node:assert/strict';
import { avancer, matiere } from '../src/logique/monde.js';
import { sceneReference, creerJoueurPrototype } from '../src/logique/scenes.js';

function jouer(surcharges, surveiller) {
  const { monde, org } = sceneReference({ surcharges }), j = creerJoueurPrototype(monde, org), depart = matiere(monde, 0);
  const cellules = [];
  for (let t = 0; t < 6000; t++) {
    j.tic(); avancer(monde);
    if (surveiller) {
      const phi = monde.phi[0];
      for (let a = 0; a < org.n; a++) {
        const v = phi[org.liste[a]];
        if (!(v >= 0)) assert.fail(`tic ${t} : phi = ${v} (ni NaN ni négatif attendu)`);
      }
      const ecart = Math.abs(matiere(monde, 0) - depart) / depart;
      if (!(ecart <= 1e-12)) assert.fail(`tic ${t} : écart relatif de matière ${ecart}`);
    }
    cellules.push(org.n);
  }
  return cellules;
}

test('plafond d\'itérations (4 puis 8) : ni NaN ni phi négatif, matière exacte à 1e-12, au plus deux fois les cellules de la partie non plafonnée', () => {
  const libre = jouer({}, true);
  for (const plafond of [4, 8]) {
    const n = jouer({ iterationsMax: plafond }, true);
    for (let t = 0; t < n.length; t++) {
      if (n[t] > 2 * libre[t]) assert.fail(`plafond ${plafond}, tic ${t} : ${n[t]} cellules contre ${libre[t]} sans plafond`);
    }
  }
});

// Décision 6 du cahier du jalon 3 (§ 0.8, adoptée ; proposition au § 0.3), voie (a) de la décision 58 (§ 0.9, 11/12 ;
// essai écrit sur essais/p0-plafond, 3df3ba0, repris sur j3 par la tâche T1) : un seul plafond du trésor à l'acte I, la ligne
// de l'acte I de la table PLAFONDS, qui vaut [15, 0, 0] (15 S, la valeur que P.plafondActeI portait depuis la chronique
// recalée, décisions 32 et 42 a du jalon 2) ; le paramètre plafondActeI est retiré. (Ce fichier tient aussi l'essai du
// plafond d'itérations du solveur, ci-dessus : le cahier y place la preuve par mutation de la décision 6.)
// Mutations qui doivent faire échouer cet essai : la valeur (PLAFONDS[1] = [60, 0, 0]) ; la lecture (plafondCoeur qui lit
// un autre plafond à l'acte I, une constante, ou encore org.P.plafondActeI).
import { PLAFONDS, plafondCoeur } from '../src/logique/coeur.js';
import { parametres } from '../src/logique/parametres.js';
import { sceneDisqueNourri } from '../src/logique/scenes.js';
import { chargerLieu } from '../src/logique/lieux/charger.js';
import { readFileSync } from 'node:fs';

test('décision 6 du J3 (décision 58, voie a) : le plafond du trésor à l\'acte I est PLAFONDS[1] = [15, 0, 0], lu par plafondCoeur ; le paramètre plafondActeI n\'existe plus', () => {
  assert.deepEqual(PLAFONDS[1], [15, 0, 0], 'la valeur de la table à l\'acte I');
  assert.equal('plafondActeI' in parametres(), false, 'plus de paramètre plafondActeI');
  assert.throws(() => parametres({ plafondActeI: 15 }), RangeError, 'plafondActeI est un paramètre inconnu');
  // la lecture : sur la scène du disque nourri à l'acte I et sur chaque lieu de l'acte I, le plafond de coeurs[0] est la table
  const mondes = [sceneDisqueNourri({ graine: 1, acte: 1 }).monde];
  for (const nom of ['eveil', 'detour', 'contact', 'lampe']) {
    mondes.push(chargerLieu(JSON.parse(readFileSync(new URL(`../src/logique/lieux/${nom}.json`, import.meta.url), 'utf8')), { graine: 1 }));
  }
  for (const monde of mondes) {
    assert.equal(monde.etat.acte, 1);
    for (let id = 1; id < monde.organismes.length; id++) {
      const org = monde.organismes[id];
      for (let k = 0; k < 3; k++) assert.equal(plafondCoeur(monde, org, k), PLAFONDS[1][k], `organisme ${id}, nutriment ${k}`);
      assert.equal(plafondCoeur(monde, org, 3), 0);
    }
  }
  // la lecture suit la table, et non une constante : la ligne changée le temps de l'essai, le plafond lu change avec elle
  const { monde, org } = sceneDisqueNourri({ graine: 1, acte: 1 }), garde = PLAFONDS[1][0];
  try {
    PLAFONDS[1][0] = 60;
    assert.equal(plafondCoeur(monde, org, 0), 60, 'plafondCoeur lit PLAFONDS[1]');
  } finally { PLAFONDS[1][0] = garde; }
  // hors d'un lieu (acte 0), toujours pas de plafond ; à l'acte II, la ligne de l'acte II
  assert.equal(plafondCoeur(sceneDisqueNourri({ graine: 1, acte: 0 }).monde, sceneDisqueNourri({ graine: 1, acte: 0 }).org, 0), Infinity);
  const a2 = sceneDisqueNourri({ graine: 1, acte: 2 });
  assert.equal(plafondCoeur(a2.monde, a2.org, 0), PLAFONDS[2][0]);
});

// Décision 58 du J3 (§ 0.9) : la clé plafondActeI disparaît de org.P ; la relecture d'une sauvegarde de version 1 (J1) ou 2
// (J2) ignore la clé que ces sauvegardes portent dans les paramètres de leurs organismes. Essai : une sauvegarde du J1
// (tests/donnees/sauvegarde-j1-eveil.plsm, tic 600) et une du J2 (tests/donnees/sauvegarde-j2-contact-v2.plsm, tic 1 000)
// se relisent, sans la clé, et rejouent 600 tics égaux à la partie rejouée de leur journal (j1-01-g1, j2-contact-g1).
// L'empreinte complète hache org.P clé par clé : l'égalité des empreintes dit que l'état relu et la partie rejouée ont les
// mêmes paramètres. « Version 1 ou 2 » se lit comme la version du conteneur PLSM (1 au J1, 2 au J2) : les états creux
// écrits à la fin du J2 sont de version 3 (VERSION_CREUX) et portent aussi la clé ; tous sont relus sans elle. Mutations
// qui doivent faire échouer cet essai : la clé gardée à la relecture ; la clé refusée (la relecture lève « paramètre
// inconnu »).
import { creerPartie, avancerPartie, restaurerPartie, empreintePartie, mondeDe, etatPartie, copierEtat, tailleEtat } from '../src/jeu/partie.js';
import { decoderPartie } from '../src/jeu/sauvegarde.js';
import { LIEUX_ACTE_I } from '../src/jeu/campagne.js';
import { sansS1 } from '../tools/moteurs/lieux-s1.js';

const lireJson = chemin => JSON.parse(readFileSync(new URL(chemin, import.meta.url), 'utf8'));
const LIEUX = Object.fromEntries(LIEUX_ACTE_I.map(n => [n, sansS1(lireJson(`../src/logique/lieux/${n}.json`))]));   // (S1 § 0.4 : journaux et sauvegardes d'avant les données S1)
const relire = fichier => {
  const brut = readFileSync(new URL(`./donnees/${fichier}`, import.meta.url));
  return decoderPartie(new Uint8Array(brut.buffer, brut.byteOffset, brut.byteLength), { lieux: LIEUX });
};
const sansCle = P => mondeDe(P).organismes.slice(1).every(o => !('plafondActeI' in o.P));
// l'empreinte de X calculée avec les accusFlux de Y (le J1 n'a pas accusFlux : l'état relu les prend à 0, jalon 2 § 3.7)
const accus = X => mondeDe(X).organismes.slice(1).map(o => ({ ...o.etatJ2.accusFlux }));
const empreinteAvec = (X, a) => {
  const os = mondeDe(X).organismes.slice(1), g = accus(X);
  os.forEach((o, i) => Object.assign(o.etatJ2.accusFlux, a[i]));
  try { return empreintePartie(X); } finally { os.forEach((o, i) => Object.assign(o.etatJ2.accusFlux, g[i])); }
};

test('décision 58 du J3 : une sauvegarde du J1 (version 1) et une du J2 (version 2) se relisent sans la clé plafondActeI et rejouent 600 tics égaux', () => {
  // J1 : Éveil, tic 600, journal j1-01-g1
  const r1 = relire('sauvegarde-j1-eveil.plsm');
  assert.equal(new DataView(r1.etat).getUint32(4, true), 1, 'versionEtat 1');
  const j1 = lireJson('./donnees/j1-01-g1.json').journal;
  const R1 = restaurerPartie(LIEUX.eveil, r1.etat, { queue: j1.filter(e => e.tic >= 600) });
  assert.ok(sansCle(R1), 'J1 : la clé plafondActeI est ignorée à la relecture');
  const Q1 = creerPartie(LIEUX.eveil, { graine: 1, journal: j1 });
  avancerPartie(Q1, 600, { auDela: true });
  assert.ok(sansCle(Q1), 'une partie neuve n\'a pas la clé');
  assert.equal(empreinteAvec(R1, accus(Q1)), empreintePartie(Q1), 'J1, tic 600 : l\'état relu est la partie rejouée (hors accusFlux)');
  avancerPartie(R1, 600, { auDela: true }); avancerPartie(Q1, 600, { auDela: true });
  assert.equal(etatPartie(R1).tic, etatPartie(Q1).tic);
  assert.equal(empreinteAvec(R1, accus(Q1)), empreintePartie(Q1), 'J1, 600 tics rejoués : égaux (hors accusFlux)');
  // J2 : Premier contact, tic 1 000, journal j2-contact-g1
  // Refondu par la décision 72 du J3 : la sauvegarde du J2 porte l'état du lieu de son temps, fin datée à 7 200 comprise
  // (monde.etat.lieu.fin, que l'empreinte hache) ; contact.json finit désormais à 6 000. La partie rejouée qui lui est
  // comparée se joue donc sous la fin de 7 200, écrite ici (contact7200) ; le journal j2-contact-g1 réenregistré garde les
  // mêmes commandes. Ancienne forme : LIEUX.contact tel quel pour R2, Q2 et R3.
  // (Commentaire précisé avec la décision 76 (h) du J3, mineur m1 de contre-t5.md : passé à restaurerPartie (R2, R3),
  // contact7200 ne fait rien, l'état restauré garde la fin de sa sauvegarde ; il ne vaut que pour Q2, la partie rejouée.)
  const contact7200 = { ...LIEUX.contact, fin: 7200 };
  const r2 = relire('sauvegarde-j2-contact-v2.plsm');
  assert.equal(new DataView(r2.etat).getUint32(4, true), 2, 'versionEtat 2');
  const d = lireJson('./donnees/j2-contact-g1.json');
  const R2 = restaurerPartie(contact7200, r2.etat, { queue: d.journal.filter(e => e.tic >= 1000) });
  assert.ok(sansCle(R2), 'J2 : la clé plafondActeI est ignorée à la relecture');
  const Q2 = creerPartie(contact7200, { graine: d.graine, journal: d.journal });
  avancerPartie(Q2, 1000, { auDela: true });
  assert.equal(empreintePartie(R2), empreintePartie(Q2), 'J2, tic 1 000 : l\'état relu est la partie rejouée');
  avancerPartie(R2, 600, { auDela: true }); avancerPartie(Q2, 600, { auDela: true });
  assert.equal(empreintePartie(R2), empreintePartie(Q2), 'J2, 600 tics rejoués : mêmes empreintes');
  // la sauvegarde d'aujourd'hui (version 3) ne porte plus la clé et se relit de même
  const tampon = new ArrayBuffer(tailleEtat(Q2)), n = copierEtat(Q2, tampon);
  const R3 = restaurerPartie(contact7200, tampon.slice(0, n), { queue: d.journal.filter(e => e.tic >= 1600) });
  assert.ok(sansCle(R3));
  assert.equal(empreintePartie(R3), empreintePartie(Q2), 'version 3 : relue égale');
});
