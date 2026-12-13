// Lot R1 du J3 (cahier du J3, partie 2 § 5.1 et § 9 ; partie 1 § 2.5 et § 9) : `vigilance(monde, n)` de observateur.js,
// le contrat que la partie 2 fournit à la partie 1. Elle ajoute n à un accumulateur (monde.etatJ2.vigilanceAPorter) que
// la fin de ronde du laborantin lit, comme devoresAPorter, puis remet à 0 :
//   points ← floor(points/2) + part + extraction + 4 × dévorés + vigilance de la ronde.
// - Une colonie vidée (lysat stérile, retenue.js) passe +2 par vigilance (partie 1 § 2.5 : « la Vigilance gagne +2 »).
// - Les +4 d'un Dévorer du joueur entrent à la même fin de ronde, avec ceux de vigilance (Choix du lot R1, au rapport :
//   devoresAPorter reste le compte porté de la campagne, J2-37, et l'empreinte des journaux du J2 ne change pas).
// - L'accumulateur est un état déclaré : à 0 au chargement (l'empreinte du J2 est inchangée), porté par l'instantané.
// Mutations qui doivent faire échouer : l'accumulateur non lu à la fin de ronde ; non remis à 0 ; le +2 du lysat ôté ;
// l'accumulateur hors de l'instantané.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mondeDessin, coeur, vivant } from './aides-structures.mjs';
import { configurerObservateur, effetsDates, accumuler, finDeRonde, vigilance } from '../src/logique/observateur.js';
import { sceneColonie } from '../src/logique/scenes.js';
import { avancer, empreinteMonde, instantane, restaurer } from '../src/logique/monde.js';

const LAMPE = Object.freeze({ type: 'laborantin', plafond: 1, seuilNiveau: 6, lampe: { fu10: 40, duree: 600, octants: 2 } });

// un bloc de n cellules du joueur (lignes de 20), cœur au centre (comme dessinBloc de tests/observateur.test.mjs)
function dessinBloc(n) {
  const d = mondeDessin({ L: 80, H: 60 });
  for (let a = 0; a < n; a++) vivant(d, 20 + (a % 20), 10 + ((a / 20) | 0));
  coeur(d, 30, 10 + ((n / 40) | 0));
  return d;
}
const finRonde = (m, tic) => { m.tic = tic; effetsDates(m); accumuler(m); finDeRonde(m); };

test('vigilance : n ajouté à l\'accumulateur, lu à la fin de ronde avec les +4 d\'un Dévorer, puis remis à 0 (partie 2 § 5.1)', () => {
  // 400 cellules sur refLieu 2 000 : 20 %, 1 point ; départ 8 : 4 + 1 = 5 sans rien d'autre (J2-14 e)
  const a = dessinBloc(400), m = a.monde;
  configurerObservateur(m, LAMPE, { vigilanceDepart: 8, refLieu: 2000 });
  assert.equal(m.etatJ2.vigilanceAPorter, 0, 'à 0 au chargement');
  vigilance(m, 2); vigilance(m, 3);
  assert.equal(m.etatJ2.vigilanceAPorter, 5);
  m.etatJ2.observateur.devoresAPorter = 1;
  finRonde(m, 1799);
  assert.equal(m.etatJ2.observateur.points, 4 + 1 + 4 + 5, 'points = 4 + part 1 + dévoré 4 + vigilance 5');
  assert.equal(m.etatJ2.vigilanceAPorter, 0, 'remis à 0');
  assert.equal(m.etatJ2.observateur.devoresAPorter, 0);
  // ronde suivante sans rien : la moitié, plus la part
  finRonde(m, 3599);
  assert.equal(m.etatJ2.observateur.points, 7 + 1);
  // le même monde sans vigilance : 4 + 1 + 4 = 9 (témoin)
  const b = dessinBloc(400), n = b.monde;
  configurerObservateur(n, LAMPE, { vigilanceDepart: 8, refLieu: 2000 });
  n.etatJ2.observateur.devoresAPorter = 1;
  finRonde(n, 1799);
  assert.equal(n.etatJ2.observateur.points, 9);
});

test('vigilance : une colonie vidée (lysat stérile) passe +2 par vigilance, une fois (partie 1 § 2.5)', () => {
  const { monde, colonie } = sceneColonie({ K: 2, graine: 1, organisme: false, N0: 5e-7 });
  assert.equal(monde.etatJ2.vigilanceAPorter, 0);
  avancer(monde);
  assert.equal(monde.etatJ2.sterile[colonie], 1, 'lysat au premier tic');
  assert.equal(monde.etatJ2.vigilanceAPorter, 2, '+2 au lysat');
  for (let t = 0; t < 120; t++) avancer(monde);
  assert.equal(monde.etatJ2.vigilanceAPorter, 2, 'une seule fois : le lysat stérile ne repousse plus');
  // une colonie pleine ne donne rien
  const p = sceneColonie({ K: 2, graine: 1, organisme: false });
  for (let t = 0; t < 120; t++) avancer(p.monde);
  assert.equal(p.monde.etatJ2.vigilanceAPorter, 0);
});

test('vigilance : l\'accumulateur est un état déclaré — porté par l\'instantané ; à 0, l\'empreinte ne change pas', () => {
  const a = dessinBloc(40).monde, b = dessinBloc(40).monde;
  const e0 = empreinteMonde(a);
  vigilance(a, 2);
  assert.notEqual(empreinteMonde(a), e0, 'l\'accumulateur entre dans l\'empreinte');
  restaurer(b, instantane(a));
  assert.equal(b.etatJ2.vigilanceAPorter, 2, 'porté par l\'instantané');
  assert.equal(empreinteMonde(b), empreinteMonde(a));
  a.etatJ2.vigilanceAPorter = 0;
  assert.equal(empreinteMonde(a), e0, 'à 0, l\'empreinte du monde sans vigilance');
});
