import test from 'node:test';
import assert from 'node:assert/strict';
import { creerHorloge, regler, avancerHorloge } from '../src/jeu/horloge.js';
import { creerAlea } from '../src/logique/alea.js';

// Fait passer des images une à une et rend le nombre de tics joués. À chaque image : un nombre entier de tics, de 0 à
// ticsMax, et alpha dans [0, 1[. `duree` est une durée en secondes ou une fonction du numéro de l'image.
function passer(horloge, images, duree) {
  let tics = 0;
  for (let i = 0; i < images; i++) {
    const n = avancerHorloge(horloge, typeof duree === 'function' ? duree(i) : duree);
    assert.ok(Number.isInteger(n) && n >= 0 && n <= horloge.ticsMax, `nombre de tics : ${n}`);
    assert.ok(horloge.alpha >= 0 && horloge.alpha < 1, `alpha : ${horloge.alpha}`);
    tics += n;
  }
  return tics;
}

test('horloge : valeurs de départ, réglages de création refusés', () => {
  const h = creerHorloge({});
  assert.deepEqual(h, { dt: 0.1, ticsMax: 5, vitesse: 1, alpha: 0 });
  assert.deepEqual(creerHorloge(), h);
  assert.deepEqual(creerHorloge({ dt: 0.05, ticsMax: 3 }), { dt: 0.05, ticsMax: 3, vitesse: 1, alpha: 0 });
  for (const o of [{ dt: 0 }, { dt: -0.1 }, { dt: NaN }, { dt: Infinity }, { dt: '0.1' }, { dt: null }, { ticsMax: 0 }, { ticsMax: -1 }, { ticsMax: 2.5 }, { ticsMax: NaN }, { ticsMax: Infinity }, { ticsMax: '5' }, { ticsMax: 1e300 }])
    assert.throws(() => creerHorloge(o), RangeError, JSON.stringify(o));
});

test('horloge : à 30, 60 et 144 images par seconde, le compte de tics suit vitesse × temps / dt à un tic près', () => {
  for (const cadence of [30, 60, 144]) for (const vitesse of [1, 2, 4]) {
    const h = creerHorloge({}); regler(h, vitesse);
    let tics = 0;
    for (let image = 1; image <= 60 * cadence; image++) {
      tics += passer(h, 1, 1 / cadence);
      const attendu = vitesse * (image / cadence) / 0.1;
      assert.ok(Math.abs(tics - attendu) <= 1 + 1e-9, `${cadence} images/s, vitesse ${vitesse}, image ${image} : ${tics} tics pour ${attendu}`);
    }
    assert.ok(Math.abs(tics - 600 * vitesse) <= 1, `${cadence} images/s, vitesse ${vitesse} : ${tics} tics en une minute`);
  }
});

test('horloge : à cadence irrégulière, le compte suit toujours le temps à un tic près', () => {
  const alea = creerAlea(2026);
  for (const vitesse of [1, 2, 4]) {
    const h = creerHorloge({}); regler(h, vitesse);
    let tics = 0, temps = 0;
    for (let image = 0; image < 20000; image++) {
      // de 1 à 60 ms, avec de temps en temps deux images au même instant
      const duree = alea.suivant() < 0.05 ? 0 : 0.001 + 0.059 * alea.suivant();
      temps += duree; tics += passer(h, 1, duree);
      const attendu = vitesse * temps / 0.1;
      assert.ok(Math.abs(tics - attendu) <= 1 + 1e-9, `image ${image} : ${tics} tics pour ${attendu}`);
      assert.ok(Math.abs(tics + h.alpha - attendu) < 1e-6, 'les tics joués plus alpha font le temps de jeu écoulé');
    }
    assert.ok(tics > 5000 * vitesse);
  }
});

test('horloge : le même temps découpé autrement donne le même compte à un tic près, pour un autre dt', () => {
  const comptes = [];
  for (const cadence of [24, 30, 60, 90, 144, 240]) {
    const h = creerHorloge({ dt: 0.05 });
    comptes.push(passer(h, 10 * cadence, 1 / cadence));          // 10 s : 200 tics
  }
  for (const n of comptes) assert.ok(Math.abs(n - 200) <= 1, `comptes : ${comptes}`);
});

test('horloge : alpha dit où l\'on est entre deux tics', () => {
  const h = creerHorloge({ dt: 0.125 });                         // des durées qui tombent juste en binaire
  assert.equal(avancerHorloge(h, 0.03125), 0); assert.equal(h.alpha, 0.25);
  assert.equal(avancerHorloge(h, 0.0625), 0); assert.equal(h.alpha, 0.75);
  assert.equal(avancerHorloge(h, 0.0625), 1); assert.equal(h.alpha, 0.25);   // un tic passé, un quart du suivant
  regler(h, 2);                                                  // à la vitesse 2, le même temps réel compte double
  assert.equal(avancerHorloge(h, 0.03125), 0); assert.equal(h.alpha, 0.75);
  regler(h, 4);
  assert.equal(avancerHorloge(h, 0.125), 4); assert.equal(h.alpha, 0.75);
});

test('horloge : en pause, le temps de jeu ne passe pas et le rendu ne bouge pas', () => {
  const h = creerHorloge({});
  assert.equal(passer(h, 37, 1 / 60), 6);                        // 0,617 s : 6 tics et un sixième
  const alpha = h.alpha; assert.ok(Math.abs(alpha - 1 / 6) < 1e-9);
  assert.equal(regler(h, 0), h); assert.equal(h.vitesse, 0);
  assert.equal(passer(h, 600, 1 / 60), 0);
  for (const duree of [5, 1e9, Infinity]) assert.equal(avancerHorloge(h, duree), 0);
  assert.equal(h.alpha, alpha, 'alpha est resté figé');
  // à la reprise, la partie repart d'où elle en était : le tic suivant tombe quand les cinq sixièmes restants sont passés
  regler(h, 1);
  assert.equal(avancerHorloge(h, (1 - alpha) * 0.1 - 1e-6), 0);
  assert.equal(avancerHorloge(h, 2e-6), 1);
  assert.ok(h.alpha < 1e-4);
});

test('horloge : les vitesses sont 0, 1, 2 et 4', () => {
  const h = creerHorloge({});
  for (const vitesse of [0, 1, 2, 4]) { regler(h, vitesse); assert.equal(h.vitesse, vitesse); }
  regler(h, 2); avancerHorloge(h, 0.03);
  const avant = { ...h };
  for (const vitesse of [3, 8, 0.5, -1, NaN, Infinity, undefined, null, '2', true]) assert.throws(() => regler(h, vitesse), RangeError, String(vitesse));
  assert.deepEqual(h, avant, 'un réglage refusé ne change rien');
  regler(h, -0); assert.ok(Object.is(h.vitesse, 0), '−0 est la pause, rangée comme 0');
  // une seconde à chaque vitesse
  for (const [vitesse, tics] of [[1, 10], [2, 20], [4, 40], [0, 0]]) {
    const g = creerHorloge({}); regler(g, vitesse);
    assert.ok(Math.abs(passer(g, 60, 1 / 60) - tics) <= 1);
  }
});

test('horloge : changer de vitesse en route ne perd ni ne rejoue aucun tic', () => {
  const alea = creerAlea(11), h = creerHorloge({}), vitesses = [0, 1, 2, 4];
  let tics = 0, temps = 0, changements = 0;                      // temps : le temps de jeu écoulé, compté en tics
  for (let image = 0; image < 20000; image++) {
    if (alea.suivant() < 0.05) { regler(h, vitesses[alea.entier(4)]); changements++; }
    const duree = 0.05 * alea.suivant();
    temps += duree * h.vitesse / h.dt;
    tics += passer(h, 1, duree);
    assert.ok(Math.abs(tics + h.alpha - temps) < 1e-6, `image ${image} : ${tics} tics + ${h.alpha} pour ${temps}`);
  }
  assert.ok(tics > 5000 && changements > 500);
});

test('horloge : le compte est exact quand les durées tombent juste en binaire, changements de vitesse compris', () => {
  const alea = creerAlea(5), h = creerHorloge({ dt: 0.125 });
  let tics = 0, temps = 0;
  for (let image = 0; image < 5000; image++) {
    if (image % 97 === 0) regler(h, [1, 2, 4, 0, 1][alea.entier(5)]);
    const duree = alea.entier(64) / 1024;                        // de 0 à 61,5 ms, par pas de 1/1024 s
    temps += duree * h.vitesse * 8;
    tics += passer(h, 1, duree);
    assert.equal(tics + h.alpha, temps);
  }
  assert.ok(tics > 1000);
});

test('horloge : une image très longue ne provoque pas de rattrapage, l\'excédent est abandonné', () => {
  const h = creerHorloge({}); passer(h, 30, 1 / 60);
  assert.equal(avancerHorloge(h, 5), 5);                         // 5 s : 50 tics de retard, 5 joués
  assert.equal(h.alpha, 0);
  assert.ok(Math.abs(passer(h, 60, 1 / 60) - 10) <= 1, 'la seconde suivante vaut 10 tics, pas 55');
  // à la vitesse 4, une image de 0,2 s vaut 8 tics : 5 joués, et rien n'est rattrapé ensuite
  regler(h, 4);
  assert.equal(avancerHorloge(h, 0.2), 5); assert.equal(h.alpha, 0);
  assert.equal(avancerHorloge(h, 0.01), 0);
  // jusqu'à ticsMax tics d'un coup, rien n'est abandonné : 0,55 s font 5 tics et la moitié du suivant
  const g = creerHorloge({});
  assert.equal(avancerHorloge(g, 0.55), 5); assert.ok(Math.abs(g.alpha - 0.5) < 1e-9);
  // un tic de plus et l'image est trop longue : 0,65 s font 5 tics, le reste est perdu
  const k = creerHorloge({});
  assert.equal(avancerHorloge(k, 0.65), 5); assert.equal(k.alpha, 0);
  // le plafond se règle à la création
  const m = creerHorloge({ ticsMax: 2 });
  assert.equal(avancerHorloge(m, 5), 2); assert.equal(m.alpha, 0);
  assert.equal(avancerHorloge(creerHorloge({ ticsMax: 100 }), 5), 50);
});

test('horloge : sous la cadence plancher vitesse / (ticsMax · dt), le plafond l\'emporte sur le compte (limite déclarée)', () => {
  // « au plus ticsMax tics par image » et « vitesse × temps / dt tics à un tic près, quelle que soit la cadence » ne
  // tiennent ensemble qu'au-dessus de vitesse / (ticsMax · dt) images par seconde. Au plancher, le compte tient ; en
  // deçà, chaque image joue le plafond, le plus qu'une horloge puisse jouer sans le dépasser, et le reste est abandonné.
  for (const vitesse of [1, 2, 4]) {
    const plancher = vitesse / (5 * 0.1);                        // 2, 4 et 8 images par seconde
    const h = creerHorloge({}); regler(h, vitesse);
    assert.ok(Math.abs(passer(h, 10 * plancher, 1 / plancher) - 100 * vitesse) <= 1, `vitesse ${vitesse}, au plancher de ${plancher} images par seconde`);
    for (const cadence of [plancher * 0.95, plancher * 7 / 8, plancher / 2]) {
      const g = creerHorloge({}); regler(g, vitesse);
      for (let image = 0; image < 40; image++) assert.equal(avancerHorloge(g, 1 / cadence), 5, `vitesse ${vitesse}, ${cadence} images par seconde, image ${image}`);
    }
  }
  // l'exemple relevé : à la vitesse 4 et 7 images par seconde, 350 tics en 10 s au lieu de 400 (70 images, 5 tics chacune)
  const h = creerHorloge({}); regler(h, 4);
  assert.equal(passer(h, 70, 1 / 7), 350);
});

test('horloge : durées nulles, négatives, illisibles ou énormes', () => {
  const h = creerHorloge({}); avancerHorloge(h, 0.03);
  const alpha = h.alpha; assert.ok(Math.abs(alpha - 0.3) < 1e-9);
  for (const duree of [0, -0, -1, -1e9, -Infinity, NaN, undefined, null, 'x', {}]) {
    assert.equal(avancerHorloge(h, duree), 0, `durée ${String(duree)}`);
    assert.equal(h.alpha, alpha, 'le temps ne recule pas et ne se perd pas');
  }
  for (const duree of [Infinity, Number.MAX_VALUE, 1e9, 3600]) {
    assert.equal(avancerHorloge(h, duree), 5, `durée ${duree}`);
    assert.equal(h.alpha, 0);
  }
  assert.equal(avancerHorloge(h, 5e-324), 0); assert.ok(h.alpha >= 0 && h.alpha < 1e-300);
  // l'horloge n'en garde aucune séquelle
  assert.ok(Math.abs(passer(h, 600, 1 / 60) - 100) <= 1);
});

test('horloge : essai aléatoire (durées folles, vitesses changées en route) : rien de perdu ni de rejoué, alpha reste dans [0, 1[', () => {
  const alea = creerAlea(99), folles = [0, -0, -1, NaN, Infinity, -Infinity, 1e9, Number.MAX_VALUE, 5e-324, undefined, null, '0.1', {}];
  for (const reglages of [{}, { dt: 0.05, ticsMax: 3 }, { dt: 1 / 3, ticsMax: 1 }]) {
    const h = creerHorloge(reglages);
    let abandons = 0;
    for (let image = 0; image < 20000; image++) {
      if (alea.suivant() < 0.03) regler(h, [0, 1, 2, 4][alea.entier(4)]);
      const duree = alea.suivant() < 0.05 ? folles[alea.entier(folles.length)] : 0.2 * alea.suivant();
      const avance = typeof duree === 'number' && duree > 0 && h.vitesse > 0 ? h.vitesse * duree / h.dt : 0, attendu = h.alpha + avance;
      const tics = avancerHorloge(h, duree);
      assert.ok(Number.isInteger(tics) && tics >= 0 && tics <= h.ticsMax, `image ${image} : ${tics} tics`);
      assert.ok(h.alpha >= 0 && h.alpha < 1, `image ${image} : alpha ${h.alpha}`);
      if (attendu < h.ticsMax + 1) assert.ok(Math.abs(tics + h.alpha - attendu) < 1e-9, `image ${image} : ${tics} + ${h.alpha} pour ${attendu}`);
      else { assert.deepEqual([tics, h.alpha], [h.ticsMax, 0], 'image trop longue : ticsMax tics, l\'excédent abandonné'); abandons++; }
    }
    assert.ok(abandons > 50, `${abandons} images trop longues`);
  }
});
