// Les commandes du J2 (cahier du jalon 2, § 3.4) : codes 8 à 13, raisons 11 à 20 nommées, NOTIONS_J2 ; chaque commande
// neuve est refusée avec son code quand sa notion est fermée, et l'état reste celui d'un jumeau qui n'a rien reçu.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { creerMonde, avancer, soumettre, empreinteMonde } from '../src/logique/monde.js';
import { installerRegles } from '../src/logique/regles.js';
import { creerCorps } from '../src/logique/corps.js';
import { poserGisement } from '../src/logique/sol.js';
import { semer } from '../src/logique/scenes.js';
import { REGLAGES } from '../src/logique/parametres.js';
import { RAISONS, COMMANDES, NOTIONS_J2, notionOuverte } from '../src/logique/commandes.js';
import * as F from '../src/logique/trame-format.js';
import { creerPartie, avancerPartie, soumettreJoueur, prendreTrame, rendreTrame, mondeDe } from '../src/jeu/partie.js';

const L = 40, H = 30;
function petitMonde(notions) {
  const monde = creerMonde({ largeur: L, hauteur: H, graine: 5, notions });
  installerRegles(monde);
  poserGisement(monde, { k: 0, x: 15, y: 8, rayon: 2, quantite: 40 });
  const a = creerCorps(monde, { nom: 'un', joueur: true }), b = creerCorps(monde, { nom: 'deux' });
  semer(monde, a, 10, 15, 2); semer(monde, b, 22, 15, 2);
  return { monde, a, b };
}
function jouer(monde, commande) {
  const n = monde.evenements.length;
  soumettre(monde, commande); avancer(monde);
  return monde.evenements.slice(n);
}

test('commandes-j2 : codes de commande 8 à 13 et raisons 11 à 20, nommés (§ 3.4)', () => {
  // refondu au lot C2 du J3 (cahier du jalon 3, § 3.2 : `retenue` a le code 14) ; forme d'avant : la même table sans
  // `retenue: 14`, close sur pioche: 13 ; refondu au lot E4 du J3 (partie 3 § 5 : vouer 16, fermer 17, ouvrir 18) ; forme
  // d'avant : la même table close sur retenue: 14 ; refondu au lot R6 du J3 (§ 3.2 : accepter 15) ; forme d'avant : la
  // même table sans accepter: 15 ; refondu au lot S1-1a du sprint S1 (docs/v2/s1/SPEC.md § 2.2 : prioriser 19) ; forme d'avant :
  // la même table close sur ouvrir: 18 ; refondu à la décision 266 du J3 (lot T2b-22 : hater 20) ; forme d'avant : la même table close sur prioriser: 19
  assert.deepEqual(COMMANDES, { appeler: 1, remplacer: 2, rappeler: 3, couper: 4, regler: 5, deplacerCoeur: 6, rendre: 8, pousser: 9,
    mordre: 10, traiter: 11, exprimer: 12, pioche: 13, retenue: 14, accepter: 15, vouer: 16, fermer: 17, ouvrir: 18, prioriser: 19, hater: 20 });
  const raisons = [['hors territoire', 11], ['lieu gagné', 12], ['exclu', 13], ['pas à merci', 14], ['déjà épargnée', 15],
    ['structure inconnue', 16], ['trésor vide', 17], ['cible invalide', 18], ['pas de pioche', 19], ['expression en attente', 20]];
  for (const [nom, code] of raisons) assert.equal(RAISONS[nom], code, nom);
  // la trame nomme les mêmes codes
  for (const [nom, code] of Object.entries(COMMANDES)) assert.equal(F.COMMANDES[nom], code, nom);
  for (const [, code] of raisons) assert.equal(typeof F.NOMS_RAISONS[code], 'string', `raison ${code} nommée dans la trame`);
  assert.deepEqual(NOTIONS_J2, ['appel', 'cran', 'poussee', 'rendre', 'coupe', 'morsure', 'traiter', 'curiosite', 'garde', 'exprimer']);
  assert.deepEqual(REGLAGES.garde, [0.45, 0.6, 0.8]);
});

test('commandes-j2 : chaque commande neuve, sa notion fermée, est refusée « notion fermée » avec son code ; état intact', () => {
  const cas = [
    [{ type: 'rendre', org: 1, structure: 1 }, 8],
    [{ type: 'pousser', org: 1, epingle: 1 }, 9],
    [{ type: 'couper', org: 1, x0: 20, y0: 13, x1: 20, y1: 17, cible: 2 }, 4],
    [{ type: 'mordre', org: 1, cible: 2, x: 22, y: 15 }, 10],
    [{ type: 'traiter', org: 1, cible: 2, acte: 'devorer' }, 11],
    [{ type: 'traiter', org: 1, cible: 2, acte: 'epargner' }, 11],
    [{ type: 'exprimer', org: 1, locus: 0, allele: 1 }, 12],
    [{ type: 'regler', org: 1, parametre: 'garde', valeur: 0.45 }, 5],
  ];
  for (const [c, code] of cas) {
    const x = petitMonde(['appel']), y = petitMonde(['appel']);
    const e = jouer(x.monde, c); avancer(y.monde);
    const r = e.filter(v => v.type === 'refus');
    assert.deepEqual(r.map(v => [v.commande, v.raison, v.code]), [[c.type, 'notion fermée', 1]], JSON.stringify(c));
    assert.equal(COMMANDES[c.type], code);
    assert.equal(empreinteMonde(x.monde), empreinteMonde(y.monde), `${JSON.stringify(c)} : l'état est celui du jumeau`);
  }
});

test('commandes-j2 : pioche refusée « pas de pioche » (19) tant que la pioche est fermée', () => {
  for (const c of [{ type: 'pioche', org: 1, carte: 0 }, { type: 'pioche', org: 1, passer: true }]) {
    const x = petitMonde(null), y = petitMonde(null);
    const e = jouer(x.monde, c); avancer(y.monde);
    assert.deepEqual(e.filter(v => v.type === 'refus').map(v => [v.commande, v.raison, v.code]), [['pioche', 'pas de pioche', 19]]);
    assert.equal(empreinteMonde(x.monde), empreinteMonde(y.monde));
  }
});

test('commandes-j2 : garde, notion ouverte, prend une valeur de REGLAGES.garde et la pose sur φC ; une autre valeur est refusée', () => {
  const { monde, a } = petitMonde(['appel', 'garde']);
  assert.ok(notionOuverte(monde, 'garde'));
  let e = jouer(monde, { type: 'regler', org: 1, parametre: 'garde', valeur: 0.7 });
  assert.deepEqual(e.filter(v => v.type === 'refus').map(v => [v.raison, v.code]), [['valeur invalide', 5]]);
  e = jouer(monde, { type: 'regler', org: 1, parametre: 'garde', valeur: 0.45 });
  assert.deepEqual(e.filter(v => v.type === 'refus'), []);
  assert.equal(a.P.phiCoeur[0], 0.45, 'φC du sucre');
  assert.equal(a.etat.garde, 0.45);
});

test('commandes-j2 : la trame porte le code de la commande refusée (a1) et sa raison (a2)', () => {
  const lieu = JSON.parse(readFileSync(new URL('../src/logique/lieux/eveil.json', import.meta.url), 'utf8'));
  const P = creerPartie(lieu, { graine: 1 });
  soumettreJoueur(P, { type: 'mordre', cible: 2, x: 5, y: 5 });
  avancerPartie(P, 1);
  const t = prendreTrame(P), d = F.disposition(mondeDe(P).L, mondeDe(P).H);
  const ev = new Int32Array(t.buffer, d.parties.evenements.decalage, d.parties.evenements.nombre);
  let trouve = false;
  for (let r = 0; r < 32 && ev[4 * r] !== 0; r++) if (ev[4 * r] === F.EVENEMENTS.refus) { assert.deepEqual([ev[4 * r + 1], ev[4 * r + 2]], [10, 1]); trouve = true; }
  rendreTrame(P, t.buffer);
  assert.ok(trouve, 'le refus est dans la trame');
});
