// L'horloge du J1 (cahier du J1, § 6.5 et § 7.6, B6) : × 0,5 tenu par Maj, au plus 2 tics par image (ticsMax = 2, que la
// page donne), la règle du crédit (au plus 4 ms par image en moyenne sur une seconde), la vitesse effective et son
// affichage au-delà de 5 % d'écart. Les essais du socle (tests/horloge.test.mjs) restent tels quels : sans coût de tic,
// l'horloge se conduit comme avant.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  creerHorloge, regler, avancerHorloge, ralentir, vitesseChoisie, vitesseEffective, vitesseAffichee, ecartAffiche,
  BUDGET_IMAGE, CREDIT_MAX,
} from '../src/jeu/horloge.js';

// Des tics toujours dus : à la vitesse 4, une image de 0,1 s en doit 4, plus que les 2 qu'une image peut jouer.
function images(h, n, coutTic, duree = 0.1) {
  const tics = [];
  for (let i = 0; i < n; i++) tics.push(avancerHorloge(h, duree, coutTic));
  return tics;
}
const somme = t => t.reduce((s, v) => s + v, 0);
const horlogeJ1 = (vitesse = 4) => regler(creerHorloge({ ticsMax: 2 }), vitesse);

test('horloge J1 : le budget est de 4 ms par image, le crédit plafonné à 8 ms', () => {
  assert.equal(BUDGET_IMAGE, 4);
  assert.equal(CREDIT_MAX, 8);
});

test('horloge J1 : crédit, un tic de coût nul → 2 tics par image (le plafond ticsMax)', () => {
  const h = horlogeJ1();
  assert.deepEqual(images(h, 50, 0), Array(50).fill(2));
  // un coût absent ou illisible compte pour 0
  for (const cout of [undefined, NaN, -3, Infinity, '3', null]) {
    const g = horlogeJ1();
    assert.deepEqual(images(g, 20, cout), Array(20).fill(2), String(cout));
  }
});

test('horloge J1 : crédit, 3 ms par tic → 4 tics toutes les 3 images, 4 ms par image en moyenne', () => {
  const h = horlogeJ1(), tics = images(h, 300, 3);
  assert.deepEqual(tics.slice(0, 9), [2, 1, 1, 2, 1, 1, 2, 1, 1]);
  for (let i = 0; i < 300; i += 3) assert.equal(tics[i] + tics[i + 1] + tics[i + 2], 4, `images ${i} à ${i + 2}`);
  assert.equal(somme(tics) * 3 / 300, 4, 'ms par image en moyenne');
});

test('horloge J1 : crédit, 20 ms par tic → 1 tic toutes les 5 images', () => {
  const h = horlogeJ1(), tics = images(h, 300, 20);
  tics.forEach((n, i) => assert.equal(n, i % 5 === 0 ? 1 : 0, `image ${i}`));
});

test('horloge J1 : crédit, un tic de plus de 8 ms se joue encore, une image sur plusieurs ; la moyenne tend vers 4 ms', () => {
  for (const cout of [9, 13, 50, 400]) {
    const h = horlogeJ1(), n = 20000, tics = images(h, n, cout);
    const moyenne = somme(tics) * cout / n;
    assert.ok(somme(tics) > 0, `${cout} ms : aucun tic joué`);
    // le crédit reste dans [CREDIT_MAX − 4 − coût, CREDIT_MAX] : l'écart à 4 ms par image est borné par (8 + coût) / n
    assert.ok(Math.abs(moyenne - BUDGET_IMAGE) <= (CREDIT_MAX + cout) / n, `${cout} ms : ${moyenne} ms par image en moyenne`);
  }
  // sous 2 ms, deux tics tiennent dans 4 ms : chaque image joue ses 2 tics
  assert.deepEqual(images(horlogeJ1(), 40, 1.9), Array(40).fill(2));
});

test('horloge J1 : le crédit ne joue que des tics dus ; à vitesse ordinaire, le compte suit toujours le temps', () => {
  for (const [vitesse, cout] of [[1, 3], [2, 3], [4, 5], [1, 20]]) {
    const h = horlogeJ1(vitesse);
    let tics = 0;
    for (let image = 1; image <= 60 * 60; image++) {
      tics += avancerHorloge(h, 1 / 60, cout);
      assert.ok(h.alpha >= 0 && h.alpha < 1);
    }
    // 60 s : 600·vitesse tics dus ; le crédit en permet 4/coût par image, 60 images par seconde
    const permis = Math.min(600 * vitesse, 60 * 60 * BUDGET_IMAGE / cout);
    assert.ok(Math.abs(tics - permis) <= 2 + 600 * vitesse * 0.01, `vitesse ${vitesse}, ${cout} ms : ${tics} tics, ${permis} attendus`);
  }
});

test('horloge J1 : une dette de crédit n\'entraîne aucun rattrapage au-delà de ticsMax tics en retard', () => {
  const h = horlogeJ1(1);
  // 2 s d'images de 1/60 s à 40 ms le tic : le crédit ne permet qu'un tic toutes les 10 images
  for (let i = 0; i < 120; i++) avancerHorloge(h, 1 / 60, 40);
  // le coût redevient nul : la partie ne rattrape pas les tics manqués, elle reprend au rythme du temps
  let tics = 0;
  for (let i = 0; i < 60; i++) tics += avancerHorloge(h, 1 / 60, 0);
  assert.ok(tics <= 10 + h.ticsMax, `${tics} tics dans la seconde qui suit`);
  assert.ok(tics >= 9, `${tics} tics dans la seconde qui suit`);
});

test('horloge J1 : la vitesse effective vaut les tics joués sur la dernière seconde réelle, divisés par 10', () => {
  const h = horlogeJ1(4);
  assert.equal(vitesseEffective(h), null, 'avant une seconde entière : inconnue');
  for (let i = 0; i < 59; i++) avancerHorloge(h, 1 / 60, 0);
  assert.equal(vitesseEffective(h), null, '59 images de 1/60 s : moins d\'une seconde');
  for (let i = 0; i < 61; i++) avancerHorloge(h, 1 / 60, 0);
  assert.ok(Math.abs(vitesseEffective(h) - 4) < 0.08, `× 4 sans coût : ${vitesseEffective(h)}`);
  // 20 ms par tic : un tic toutes les 5 images, 12 par seconde
  const g = horlogeJ1(4);
  for (let i = 0; i < 300; i++) avancerHorloge(g, 1 / 60, 20);
  assert.ok(Math.abs(vitesseEffective(g) - 1.2) < 0.06, `× 4 à 20 ms le tic : ${vitesseEffective(g)}`);
  // à 30 images par seconde et 3 ms, tout passe (1,33 tic dû par image, le crédit en permet 1,33)
  const k = horlogeJ1(4);
  for (let i = 0; i < 120; i++) avancerHorloge(k, 1 / 30, 3);
  assert.ok(Math.abs(vitesseEffective(k) - 4) < 0.15, `× 4 à 30 images/s et 3 ms : ${vitesseEffective(k)}`);
  // les durées illisibles ne comptent pas
  const avant = vitesseEffective(h);
  for (const d of [NaN, -1, undefined, 'x']) avancerHorloge(h, d, 0);
  assert.equal(vitesseEffective(h), avant);
});

test('horloge J1 : un changement de vitesse repart d\'une mesure neuve', () => {
  const h = horlogeJ1(4);
  for (let i = 0; i < 120; i++) avancerHorloge(h, 1 / 60, 0);
  assert.ok(vitesseEffective(h) > 3.9);
  regler(h, 1);
  assert.equal(vitesseEffective(h), null, 'juste après regler');
  for (let i = 0; i < 70; i++) avancerHorloge(h, 1 / 60, 0);
  assert.ok(Math.abs(vitesseEffective(h) - 1) < 0.05, `${vitesseEffective(h)}`);
  ralentir(h, true);
  assert.equal(vitesseEffective(h), null, 'juste après Maj');
  regler(h, 1);
  assert.equal(vitesseEffective(h), null, 'un réglage qui ne change rien ne coûte rien, mais Maj vient de changer la vitesse');
});

test('horloge J1 : la vitesse effective s\'affiche quand elle s\'écarte de plus de 5 % de la vitesse choisie', () => {
  const h = horlogeJ1(4);
  assert.deepEqual(vitesseAffichee(h), { choisie: 4, effective: null }, 'sans mesure');
  for (let i = 0; i < 120; i++) avancerHorloge(h, 1 / 60, 0);
  assert.deepEqual(vitesseAffichee(h), { choisie: 4, effective: null }, 'à 4 : rien de plus');
  for (let i = 0; i < 120; i++) avancerHorloge(h, 1 / 60, 20);
  const a = vitesseAffichee(h);
  assert.equal(a.choisie, 4);
  assert.ok(Math.abs(a.effective - 1.2) < 0.06, JSON.stringify(a));
  // la borne : 5 % d'écart ne s'affiche pas, au-delà oui (vitesse effective lue telle quelle)
  const g = horlogeJ1(4);
  // 38 tics par seconde : 3,8, soit 5 % ; un tic de moins : 3,7
  for (const [cout, attendu] of [[0, false], [20, true]]) {
    for (let i = 0; i < 120; i++) avancerHorloge(g, 1 / 60, cout);
    assert.equal(vitesseAffichee(g).effective !== null, attendu, `coût ${cout}`);
  }
  // en pause, rien
  regler(g, 0);
  for (let i = 0; i < 120; i++) avancerHorloge(g, 1 / 60, 20);
  assert.deepEqual(vitesseAffichee(g), { choisie: 0, effective: null });
});

test('horloge J1 : le seuil de 5 % se lit sur la vitesse choisie, au tic près', () => {
  // dt de 0,125 s et des images de 1/8 s : le compte est exact en binaire. À × 2, 16 tics par seconde dus, tous joués.
  const h = regler(creerHorloge({ dt: 0.125, ticsMax: 2 }), 2);
  for (let i = 0; i < 16; i++) avancerHorloge(h, 1 / 8, 0);
  assert.equal(vitesseEffective(h), 2);
  assert.equal(vitesseAffichee(h).effective, null);
  // la borne elle-même : un écart de 5 % ne s'affiche pas, un écart d'un tic de plus s'affiche (à × 4 et dt = 0,1 s,
  // 38 tics dans la seconde font 3,8, soit 5 % ; 37 font 3,7)
  assert.equal(ecartAffiche(4, 38 * 0.1), false);
  assert.equal(ecartAffiche(4, 37 * 0.1), true);
  assert.equal(ecartAffiche(4, 42 * 0.1), false);
  assert.equal(ecartAffiche(4, 43 * 0.1), true);
  assert.equal(ecartAffiche(1, 0.95), false);
  assert.equal(ecartAffiche(1, 0.9), true);
  assert.equal(ecartAffiche(0.5, 0.45), true);
  // sans mesure, ou en pause, rien à afficher
  assert.equal(ecartAffiche(4, null), false);
  assert.equal(ecartAffiche(0, 1), false);
});

test('horloge J1 : Maj tenue donne × 0,5, la relâcher rend la vitesse d\'avant', () => {
  const h = horlogeJ1(2);
  assert.equal(vitesseChoisie(h), 2);
  assert.equal(ralentir(h, true), h);
  assert.equal(vitesseChoisie(h), 0.5);
  assert.equal(h.vitesse, 2, 'la vitesse choisie au bouton est gardée');
  let tics = 0;
  for (let i = 0; i < 600; i++) tics += avancerHorloge(h, 1 / 60, 0);
  assert.ok(Math.abs(tics - 50) <= 1, `10 s à × 0,5 : ${tics} tics`);
  ralentir(h, false);
  assert.equal(vitesseChoisie(h), 2);
  tics = 0;
  for (let i = 0; i < 600; i++) tics += avancerHorloge(h, 1 / 60, 0);
  assert.ok(Math.abs(tics - 200) <= 1, `10 s à × 2 : ${tics} tics`);
  // une vitesse réglée pendant Maj est celle que rend le relâchement
  ralentir(h, true); regler(h, 4);
  assert.equal(vitesseChoisie(h), 0.5);
  ralentir(h, false);
  assert.equal(vitesseChoisie(h), 4);
  // la pause l'emporte : Maj ne relance pas une partie en pause
  regler(h, 0); ralentir(h, true);
  assert.equal(vitesseChoisie(h), 0);
  assert.equal(avancerHorloge(h, 1, 0), 0);
  ralentir(h, false);
  assert.equal(vitesseChoisie(h), 0);
  // ralentir n'accepte qu'un booléen
  for (const v of [1, 'oui', null, undefined]) assert.throws(() => ralentir(h, v), TypeError, String(v));
});

test('horloge J1 : le passage à × 0,5 ne perd ni ne rejoue aucun tic', () => {
  const h = creerHorloge({ dt: 0.125, ticsMax: 2 });
  let tics = 0, temps = 0;
  for (let image = 0; image < 4000; image++) {
    if (image % 37 === 0) ralentir(h, image % 74 === 0);
    const duree = (image % 7) / 128;
    temps += duree * vitesseChoisie(h) / h.dt;
    tics += avancerHorloge(h, duree, 0);
    assert.equal(tics + h.alpha, temps, `image ${image}`);
  }
  assert.ok(tics > 500, `${tics} tics`);   // 93,75 s, à × 0,5 et × 1 tour à tour : 562 tics
});

test('horloge J1 : la forme publique reste celle du socle', () => {
  const h = creerHorloge({ ticsMax: 2 });
  assert.deepEqual(Object.keys(h), ['dt', 'ticsMax', 'vitesse', 'alpha']);
  assert.deepEqual({ ...h }, { dt: 0.1, ticsMax: 2, vitesse: 1, alpha: 0 });
});

test('horloge J1 : à × 1 sans charge, l\'écart ne s\'affiche jamais (le compte d\'un tic de plus dans la fenêtre n\'est pas un écart réel)', () => {
  // banc (ctr-doigt, ctr-souris) : à × 1, le bouton affichait par moments « × 1 → × 1,1 ». À 10 tics par seconde, la
  // fenêtre d'une seconde compte 10 ou 11 tics selon que sa borne tombe juste avant ou juste après un tic : 10 % d'écart
  // apparent pour un écart réel nul. § 6.5 : l'écart ne s'affiche qu'au-delà de 5 % réels.
  for (const images of [[1 / 60], [1 / 59.94], [0.016, 0.017, 0.0167], [1 / 144], [1 / 30, 1 / 60, 1 / 45]]) {
    const h = horlogeJ1(1);
    let affiches = 0, pire = 0;
    for (let i = 0; i < 1200; i++) {
      avancerHorloge(h, images[i % images.length], 0.3);
      const e = vitesseEffective(h);
      if (e !== null) pire = Math.max(pire, Math.abs(e - 1));
      if (vitesseAffichee(h).effective !== null) affiches++;
    }
    assert.equal(affiches, 0, `images ${images.map(x => x.toFixed(4)).join(', ')} : écart affiché ${affiches} fois (pire ${pire.toFixed(3)})`);
    assert.ok(pire <= 0.05, `écart mesuré ${pire}`);
  }
});
