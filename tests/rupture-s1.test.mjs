// Lot S1-1c (docs/v2/s1/SPEC.md, § 2.16) : l'événement `rupture`. Au tic où la mort d'une cellule de l'organisme 1 sépare
// une partie du corps de son cœur, la logique publie { org, cellule, cause } ; causes : 1 atrophie, 2 coupe du joueur,
// 3 coupe étrangère, 4 prélèvement du scalpel, 5 Morsure, 6 mort d'un cœur ; 0 : une mort que la spécification ne nomme
// pas (lampe, Phage, branche rendue). `delie` ne change pas : même événement, au tic ≡ 9 suivant.
import test from 'node:test';
import assert from 'node:assert/strict';
import { creerMonde, avancer, retirer, soumettre, instantane, restaurer, empreinteMonde } from '../src/logique/monde.js';
import { installerRegles } from '../src/logique/regles.js';
import { creerCorps, naitre, nouveauCoeur } from '../src/logique/corps.js';
import { placerCoeur } from '../src/logique/coeur.js';
import { configurerObservateur } from '../src/logique/observateur.js';
import { poserMorsure } from '../src/logique/intention.js';
import { creerEcrivain, ecrireTrame, validerEvenements } from '../src/logique/trame.js';
import * as F from '../src/logique/trame-format.js';
import { creerLecteur } from '../src/interface/lecteur-trame.js';

const L = 40, H = 24, ix = (x, y) => y * L + x;
const FIGE = { gExploratrice: 0 };   // aucune pointe ne pousse : les corps gardent leur forme

function bloc(monde, org, x0, x1, y0, y1) {
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const i = ix(x, y); if (monde.proprio[i]) continue;
    naitre(monde, org, i, 1); monde.phi[0][i] = 1; monde.provision[0][i] = org.P.capaciteReserve[0] * 0.5;
  }
}

/**
 * Deux blocs (x 5 à 9 et x 17 à 21, y 8 à 12) reliés par un pont d'une cellule (y 10, x 10 à 16) ; cœur en (7, 10).
 * `boucle` : un second pont en y 8. `rivale` : l'organisme 2, un bloc sous le pont (y 14 à 18), loin de lui.
 */
function scene({ boucle = false, rivale = false, inverse = false, acte = 1 } = {}) {
  const monde = creerMonde({ largeur: L, hauteur: H, graine: 3 });
  installerRegles(monde, { structures: false }); monde.etat.acte = acte;
  const corps = () => {
    const org = creerCorps(monde, { nom: 'pont', joueur: monde.organismes.length === 1, surcharges: FIGE });
    bloc(monde, org, 5, 9, 8, 12); bloc(monde, org, 17, 21, 8, 12); bloc(monde, org, 10, 16, 10, 10);
    if (boucle) bloc(monde, org, 10, 16, 8, 8);
    placerCoeur(monde, org, ix(7, 10));
    return org;
  };
  const autre = () => {
    const org = creerCorps(monde, { nom: 'bas', joueur: monde.organismes.length === 1, surcharges: FIGE });
    org.etatJ2.souche = 3; bloc(monde, org, 8, 18, 14, 18); placerCoeur(monde, org, ix(13, 16)); return org;
  };
  let org, bas = null;
  if (inverse) { bas = autre(); org = corps(); } else { org = corps(); if (rivale) bas = autre(); }
  return { monde, org, bas };
}
/** Empreinte au tic 61 et événements `delie` de la scène du pont affamé au tic 3, relevés au code 1bff535, d'avant `rupture`. */
const RELEVE = [3979105619, [{ tic: 9, type: 'delie', org: 1, corps: 2, cellules: 28 }]];
const ruptures = monde => monde.evenements.filter(e => e.type === 'rupture');
const delies = monde => monde.evenements.filter(e => e.type === 'delie');
const jusquA = (monde, tic) => { while (monde.tic <= tic) avancer(monde); };
/** La cellule i n'a plus de quoi vivre : elle meurt de maigreur au prochain relevé des morts. */
const affamer = (monde, i) => { monde.m[i] = 1e-6; monde.phi[0][i] = 0; monde.provision[0][i] = 0; monde.chantier[0][i] = 0; };

test('rupture : un pont rompu par atrophie donne sa cellule et la cause 1, au tic de la mort ; delie suit au tic ≡ 9', () => {
  const { monde } = scene();
  jusquA(monde, 2); affamer(monde, ix(13, 10)); jusquA(monde, 12);
  assert.equal(monde.proprio[ix(13, 10)], 0, 'la cellule du pont est morte');
  assert.deepEqual(ruptures(monde), [{ tic: 3, type: 'rupture', org: 1, cellule: ix(13, 10), cause: 1 }]);
  const d = delies(monde);
  assert.equal(d.length, 1); assert.equal(d[0].tic, 9); assert.equal(d[0].cellules, 25 + 3);
});

test('rupture : delie et l\'état du monde sont ceux d\'avant l\'événement (relevé du code 1bff535)', () => {
  const { monde } = scene();
  jusquA(monde, 2); affamer(monde, ix(13, 10)); jusquA(monde, 60);
  assert.deepEqual([empreinteMonde(monde), delies(monde)], RELEVE);
});

test('rupture : rien quand rien ne se sépare — un bout mort, une cellule d\'un bloc, un pont doublé d\'une boucle', () => {
  const { monde } = scene({ boucle: true });
  jusquA(monde, 2);
  for (const i of [ix(21, 12), ix(19, 10), ix(13, 10)]) affamer(monde, i);
  jusquA(monde, 12);
  assert.equal(monde.proprio[ix(13, 10)] + monde.proprio[ix(19, 10)] + monde.proprio[ix(21, 12)], 0, 'les trois sont mortes');
  assert.deepEqual(ruptures(monde), []); assert.deepEqual(delies(monde), []);
  // la seconde branche de la boucle rompue à son tour : la séparation est à elle
  affamer(monde, ix(12, 8)); jusquA(monde, 22);
  assert.deepEqual(ruptures(monde).map(e => [e.cellule, e.cause]), [[ix(12, 8), 1]]);
});

test('rupture : deux cellules voisines du pont mortes au même tic font une rupture, une seule', () => {
  const { monde } = scene();
  jusquA(monde, 2); affamer(monde, ix(13, 10)); affamer(monde, ix(14, 10)); jusquA(monde, 12);
  const r = ruptures(monde);
  assert.equal(r.length, 1); assert.equal(r[0].cause, 1); assert.equal(delies(monde).length, 1);
  assert.equal(r[0].cellule, ix(14, 10), 'la cellule morte par où le corps du cœur touchait le morceau');
});

test('rupture : un corps déjà délié qui se rompt encore ne publie rien ; deux morceaux séparés au même tic, deux ruptures', () => {
  const { monde, org } = scene();
  bloc(monde, org, 7, 7, 13, 18);   // une branche vers le bas, une cellule de large
  jusquA(monde, 2); affamer(monde, ix(11, 10)); affamer(monde, ix(7, 15)); jusquA(monde, 12);
  assert.deepEqual(ruptures(monde).map(e => e.cellule).sort((a, b) => a - b), [ix(11, 10), ix(7, 15)].sort((a, b) => a - b));
  affamer(monde, ix(14, 10)); jusquA(monde, 22);
  assert.equal(monde.proprio[ix(14, 10)], 0);
  assert.equal(ruptures(monde).length, 2, 'le morceau délié rompu en deux : aucun cœur n\'y perd rien');
});

test('rupture : la coupe du joueur donne la cause 2, au tic de la coupe', () => {
  const { monde } = scene();
  jusquA(monde, 2); soumettre(monde, { type: 'couper', org: 1, x0: 13, y0: 7, x1: 13, y1: 13 }); jusquA(monde, 12);
  const r = ruptures(monde);
  assert.equal(r.length, 1); assert.equal(r[0].tic, 3); assert.equal(r[0].cause, 2);
  assert.equal(monde.proprio[r[0].cellule], 0); assert.equal((r[0].cellule / L) | 0, 10, 'une cellule du pont');
  assert.equal(monde.proprio[r[0].cellule + 1], 1, 'au bord du morceau délié');
});

test('rupture : la coupe étrangère d\'une rivale donne la cause 3, avec ou sans autre mort au même tic', () => {
  const { monde } = scene({ rivale: true });
  jusquA(monde, 2);
  soumettre(monde, { type: 'couper', org: 2, cible: 1, x0: 13, y0: 13, x1: 13, y1: 9 }); affamer(monde, ix(21, 12));
  jusquA(monde, 12);
  assert.ok(monde.evenements.some(e => e.type === 'coupe' && e.org === 1 && e.attaquant === 2), 'la coupe a eu lieu');
  assert.deepEqual(ruptures(monde).map(e => [e.org, e.cause]), [[1, 3]]);
});

test('rupture : le prélèvement du scalpel donne la cause 4', () => {
  const { monde } = scene();
  configurerObservateur(monde, { type: 'scalpel', annonces: [1799], prelevements: [3599], cellules: 3, cicatrice: { rayon: 3, duree: 360 } }, {});
  jusquA(monde, 2); monde.tic = 3595;
  Object.assign(monde.etatJ2.observateur.annonces[0], { genre: 1, tAnnonce: 1799, tEffet: 3599, fin: 3599, n: 3, c0: ix(13, 10), c1: ix(12, 10), c2: ix(14, 10), etat: 0 });
  jusquA(monde, 3609);
  const r = ruptures(monde);
  assert.deepEqual(r.map(e => [e.tic, e.cellule, e.cause]), [[3599, ix(14, 10), 4]]);
});

test('rupture : une cellule du pont tuée par une Morsure donne la cause 5', () => {
  const { monde, bas } = scene({ rivale: true });
  bloc(monde, bas, 12, 14, 11, 13);   // la rivale touche le pont par dessous
  jusquA(monde, 2);
  assert.ok(poserMorsure(monde, bas, 13, 10, 1) > 0);
  // la force d'un pas de contact est ce que l'organisme a livré à sa paroi : posée ici, assez forte pour tuer (13, 10)
  while (monde.tic < 11) avancer(monde);
  bas.livre[ix(13, 11)] = 50; avancer(monde); jusquA(monde, 22);
  assert.ok(bas.etatJ2.contact.recu[0] > 0, 'la rivale a mordu');
  const r = ruptures(monde);
  assert.ok(r.length > 0, 'le pont a cédé'); assert.equal(r[0].cause, 5); assert.equal(r[0].tic, 11, 'au pas de contact');
  assert.equal((r[0].cellule / L) | 0, 10);
});

test('rupture : la mort d\'un cœur qui laisse un corps, ou un relais, donne sa cellule et la cause 6', () => {
  // le seul cœur meurt : le corps entier est séparé de son cœur
  const a = scene(); jusquA(a.monde, 2); retirer(a.monde, ix(7, 10)); jusquA(a.monde, 4);
  assert.deepEqual(ruptures(a.monde).map(e => [e.cellule, e.cause]), [[ix(7, 10), 6]]);
  // un autre cœur, dans le même corps, prend le relais : rien ne se sépare, coeurs[0] change
  const b = scene(); b.org.etat.coeurs.push(nouveauCoeur(1, ix(19, 10), 60, 1)); jusquA(b.monde, 2);
  retirer(b.monde, ix(7, 10)); jusquA(b.monde, 4);
  assert.equal(b.org.etat.coeurs[0].cellule, ix(19, 10));
  assert.deepEqual(ruptures(b.monde).map(e => [e.cellule, e.cause]), [[ix(7, 10), 6]]);
  // le second cœur meurt, le premier garde tout le corps : aucune rupture
  const c = scene(); c.org.etat.coeurs.push(nouveauCoeur(1, ix(19, 10), 60, 1)); jusquA(c.monde, 2);
  retirer(c.monde, ix(19, 10)); jusquA(c.monde, 4);
  assert.deepEqual(ruptures(c.monde), []);
});

test('rupture : rien pour une rivale ; l\'organisme 2 au même pont, rompu, publie son delie seul', () => {
  const { monde, org } = scene({ inverse: true });
  assert.equal(org.id, 2);
  jusquA(monde, 2); affamer(monde, ix(13, 10)); jusquA(monde, 12);
  assert.equal(delies(monde).filter(e => e.org === 2).length, 1); assert.deepEqual(ruptures(monde), []);
});

test('rupture : une cause que la spécification ne nomme pas vaut 0, jamais « atrophie » — branche rendue, cellule ôtée hors des règles', () => {
  const a = scene(); jusquA(a.monde, 2); retirer(a.monde, ix(13, 10)); jusquA(a.monde, 12);
  assert.deepEqual(ruptures(a.monde).map(e => [e.cellule, e.cause]), [[ix(13, 10), 0]]);
  const b = scene(); jusquA(b.monde, 2); b.monde.rendue[ix(13, 10)] = 1; affamer(b.monde, ix(13, 10)); jusquA(b.monde, 12);
  assert.deepEqual(ruptures(b.monde).map(e => [e.cellule, e.cause]), [[ix(13, 10), 0]]);
});

test('rupture : une reprise entre deux tics publie la même suite ; un instantané restauré n\'hérite d\'aucune mort en attente', () => {
  const a = scene().monde; jusquA(a, 2); affamer(a, ix(13, 10));
  const photo = instantane(a), b = scene().monde; retirer(b, ix(12, 10)); restaurer(b, photo);
  a.evenements.length = 0; b.evenements.length = 0; jusquA(a, 30); jusquA(b, 30);
  assert.equal(ruptures(a).length, 1); assert.deepEqual(b.evenements, a.evenements); assert.equal(empreinteMonde(b), empreinteMonde(a));
});

test('rupture : un pont large de cinq, rompu d\'un coup, fait une rupture, pas une par cellule du bord du morceau', () => {
  const { monde, org } = scene();
  // cinq de large : une cellule morte touche trois cellules du morceau au plus, plusieurs mortes en touchent donc le bord
  // (forme d'avant : trois de large, « bloc(monde, org, 10, 16, 9, 11); » ; la première morte touchait tout le bord)
  bloc(monde, org, 10, 16, 8, 12); const Y = [8, 9, 10, 11, 12];
  jusquA(monde, 2); for (const y of Y) affamer(monde, ix(13, y)); jusquA(monde, 12);
  assert.equal(Y.reduce((n, y) => n + monde.proprio[ix(13, y)], 0), 0, 'les cinq sont mortes');
  assert.equal(delies(monde).length, 1); assert.equal(ruptures(monde).length, 1);
});

test('rupture : une cellule rivale morte entre deux morceaux déjà déliés ne rompt rien', () => {
  const { monde, bas } = scene({ rivale: true });
  jusquA(monde, 2); affamer(monde, ix(13, 10)); jusquA(monde, 12);
  assert.equal(ruptures(monde).length, 1);
  naitre(monde, bas, ix(13, 10), 1); assert.equal(monde.proprio[ix(13, 10)], 2);
  retirer(monde, ix(13, 10)); jusquA(monde, 22);
  assert.equal(monde.proprio[ix(13, 10)], 0); assert.equal(ruptures(monde).length, 1, 'la rivale n\'a rien coupé en mourant');
});

test('rupture : une mort en attente s\'oublie à la restauration, même si l\'instantané a la même cellule vide', () => {
  const a = scene().monde; jusquA(a, 2); affamer(a, ix(13, 10)); jusquA(a, 12);
  const photo = instantane(a), b = scene().monde;
  retirer(b, ix(13, 10)); restaurer(b, photo); b.evenements.length = 0; jusquA(b, 22);
  assert.equal(b.proprio[ix(13, 10)], 0); assert.deepEqual(ruptures(b), [], 'séparé depuis le tic 3 : rien de neuf');
});

test('rupture dans la trame : code 61, a1 organisme, a2 cellule, a3 cause ; les causes ont leur table', () => {
  assert.equal(F.EVENEMENTS.rupture, 61);
  // (décision 163 g : une cause de plus, l'usure au contact, 7 ; forme d'avant : la table s'arrêtait à coeur: 6)
  assert.deepEqual({ ...F.CAUSES_RUPTURE }, { atrophie: 1, coupe: 2, coupeEtrangere: 3, prelevement: 4, morsure: 5, coeur: 6, usure: 7 });
  const { monde } = scene(), tampon = new ArrayBuffer(F.tailleTrame(L, H)), E = creerEcrivain(monde, [tampon]);
  jusquA(monde, 2); affamer(monde, ix(13, 10)); jusquA(monde, 3);
  validerEvenements(E, ecrireTrame(E, 0));
  const V = creerLecteur().lire(tampon).evenements, lignes = [];
  for (let l = 0; l < F.EV_LIGNES; l++) if (V[F.EV_LARGEUR * l] === 61) lignes.push(Array.from(V.subarray(F.EV_LARGEUR * l, F.EV_LARGEUR * l + 4)));
  assert.deepEqual(lignes, [[61, 1, ix(13, 10), 1]]);
});

