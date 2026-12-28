// Cahier du jalon 2, § 3.10.2 et J2-11 (b) : l'Humeur d'une rivale r envers le joueur, entier de −10 à +10. À chaque fin
// de pouls (tic ≡ 59 mod 60) : −2 par épingle de Morsure du joueur active sur r ; −1 si plus de 20 cellules du joueur sont
// à ≤ 6 cellules du squelette de r (chevauchement ; Choix : le squelette est le masque des veines de r, monde.masqueVeine,
// écrit par sa passe). −3 par coupe étrangère du joueur acceptée (coupe.js, tâche 4). À chaque fin de ronde (tic ≡ 1 799
// mod 1 800), un point vers 0, après les pertes du pouls. Chaque changement publie humeur { org, valeur, cause }.
import test from 'node:test';
import assert from 'node:assert/strict';
import { creerMonde } from '../src/logique/monde.js';
import { installerRegles } from '../src/logique/regles.js';
import { creerCorps, naitre } from '../src/logique/corps.js';
import { placerCoeur } from '../src/logique/coeur.js';
import { changerHumeur, humeurFinDePouls } from '../src/logique/humeur.js';
import { CAUSES_HUMEUR } from '../src/logique/trame-format.js';

const W = 50, H = 30;
const ix = (x, y) => y * W + x;
function monde2() {
  const monde = creerMonde({ largeur: W, hauteur: H, graine: 1 });
  installerRegles(monde);   // (avec les structures : monde.masqueVeine)
  monde.etat.acte = 1;
  const a = creerCorps(monde, { nom: 'joueur', joueur: true }), b = creerCorps(monde, { nom: 'azur' });
  naitre(monde, a, ix(5, 5), 1); placerCoeur(monde, a, ix(5, 5));
  naitre(monde, b, ix(40, 20), 1); placerCoeur(monde, b, ix(40, 20));
  return { monde, a, b };
}
const humeurs = monde => monde.evenements.filter(e => e.type === 'humeur').map(e => [e.org, e.valeur, e.cause]);

test('J2-11 b : changerHumeur borne à −10 et +10 et publie chaque changement avec sa cause', () => {
  const { monde, b } = monde2();
  changerHumeur(monde, 2, -3, 'coupe');
  assert.equal(b.humeur[0], -3);
  changerHumeur(monde, 2, -30, 'morsure');
  assert.equal(b.humeur[0], -10, 'borne basse');
  changerHumeur(monde, 2, -2, 'morsure');
  assert.equal(b.humeur[0], -10, 'déjà à la borne');
  changerHumeur(monde, 2, 40, 'epargner');
  assert.equal(b.humeur[0], 10, 'borne haute');
  assert.deepEqual(humeurs(monde), [[2, -3, 'coupe'], [2, -10, 'morsure'], [2, 10, 'epargner']], 'un événement par changement, aucun sans changement');
  assert.ok(Object.keys(CAUSES_HUMEUR).includes('coupe') && Object.keys(CAUSES_HUMEUR).includes('chevauchement'));
});

test('J2-11 b : à H ≤ −5, la rivale vise le cœur du joueur (cibleCoeur) ; au-dessus, non', () => {
  const { monde, b } = monde2();
  changerHumeur(monde, 2, -4, 'coupe');
  assert.equal(b.etatJ2.cibleCoeur, false);
  changerHumeur(monde, 2, -1, 'morsure');
  assert.equal(b.etatJ2.cibleCoeur, true, 'à −5');
  changerHumeur(monde, 2, 1, 'retour');
  assert.equal(b.etatJ2.cibleCoeur, false, 'à −4');
});

test('J2-11 b : fin de pouls — −2 par Morsure active du joueur sur la rivale ; −1 au chevauchement (plus de 20 cellules à ≤ 6 du squelette)', () => {
  const { monde, a, b } = monde2();
  // deux épingles de Morsure du joueur sur Azur (type 5, cible 2), une sur un autre organisme qui n'existe pas
  a.etat.intentions.push({ n: 1, x: 40, y: 20, type: 5, t0: 0, cible: 2 }, { n: 2, x: 40, y: 20, type: 5, t0: 0, cible: 2 });
  monde.tic = 59;
  humeurFinDePouls(monde);
  assert.equal(b.humeur[0], -4, 'deux Morsures : −4');
  assert.deepEqual(humeurs(monde).at(-1), [2, -4, 'morsure']);
  // chevauchement : le squelette d'Azur (masque des veines) sur la ligne y = 20, x de 30 à 40 ; 21 cellules du joueur à ≤ 6
  a.etat.intentions.length = 0; monde.evenements.length = 0;
  for (let x = 30; x <= 40; x++) { if (x < 40) naitre(monde, b, ix(x, 20), 1); monde.masqueVeine[ix(x, 20)] = 1; }
  const places = [];
  for (let x = 30; x <= 36 && places.length < 21; x++) for (let y = 14; y <= 16 && places.length < 21; y++) places.push(ix(x, y));
  for (const i of places.slice(0, 20)) naitre(monde, a, i, 1);
  monde.tic = 119;
  humeurFinDePouls(monde);
  assert.equal(b.humeur[0], -4, '20 cellules : pas de chevauchement');
  naitre(monde, a, places[20], 1);
  monde.tic = 179;
  humeurFinDePouls(monde);
  assert.equal(b.humeur[0], -5, '21 cellules : −1');
  assert.deepEqual(humeurs(monde).at(-1), [2, -5, 'chevauchement']);
  // (une cellule du joueur à 7 cellules ne compte pas : elle est ajoutée, le compte reste celui du dessus, au tic suivant)
});

test('J2-11 b : à chaque fin de ronde, un point vers 0, après les pertes du pouls', () => {
  const { monde, b } = monde2();
  changerHumeur(monde, 2, -3, 'coupe');
  monde.evenements.length = 0;
  monde.tic = 1799;
  humeurFinDePouls(monde);
  assert.equal(b.humeur[0], -2);
  assert.deepEqual(humeurs(monde), [[2, -2, 'retour']]);
  changerHumeur(monde, 2, 5, 'epargner');   // +3
  monde.tic = 3599; humeurFinDePouls(monde);
  assert.equal(b.humeur[0], 2, 'de +3 à +2');
  b.humeur[0] = 0; monde.evenements.length = 0;
  monde.tic = 5399; humeurFinDePouls(monde);
  assert.equal(b.humeur[0], 0, 'à 0 : rien');
  assert.deepEqual(humeurs(monde), []);
  monde.tic = 59; b.humeur[0] = -3; humeurFinDePouls(monde);
  assert.equal(b.humeur[0], -3, 'une fin de pouls hors fin de ronde : pas de retour');
});

// Contre-épreuve du lot 0a (défaut 7, défaut 5 de la passe précédente) : l'ordre « retour après les pertes du pouls » se
// voit près de 0. H = 0, une Morsure du joueur, fin de ronde : −2 (Morsure), puis un point vers 0 : −1. Dans l'ordre faux
// (retour d'abord, à 0 rien, puis −2), −2.
test('J2-11 b : fin de ronde avec une perte du même pouls, depuis H = 0 — la Morsure d\'abord (−2), puis le retour (+1) : −1', () => {
  const { monde, a, b } = monde2();
  a.etat.intentions.push({ n: 1, x: 40, y: 20, type: 5, t0: 0, cible: 2 });
  monde.evenements.length = 0;
  monde.tic = 1799;
  humeurFinDePouls(monde);
  assert.equal(b.humeur[0], -1, 'H = 0, Morsure −2, retour +1');
  assert.deepEqual(humeurs(monde), [[2, -2, 'morsure'], [2, -1, 'retour']]);
});
