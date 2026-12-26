// Cahier du jalon 1, § 3.4 et § 7.4, tâche 4 : les jetons. Deux jetons à l'acte I ; un Appel prend un jeton libre (refus
// « aucun jeton » sinon) ; un Appel atteint rend son jeton au même tic ; rappeler et remplacer verrouillent le jeton 60
// tics (fin = tic + 60) ; remplacer garde la cible, posée à la fin du verrou ; un journal rejoué donne la même empreinte ;
// chaque refus laisse l'état intact.
import test from 'node:test';
import assert from 'node:assert/strict';
import { creerMonde, avancer, soumettre, empreinteMonde, instantane, restaurer } from '../src/logique/monde.js';
import { installerRegles } from '../src/logique/regles.js';
import { creerCorps } from '../src/logique/corps.js';
import { poserGisement } from '../src/logique/sol.js';
import { semer } from '../src/logique/scenes.js';

const L = 40, H = 30;
const LIBRE = 0, PRIS = 1, VERROUILLE = 3;
/** Monde de 40 × 30, un mur vertical en x = 30 (y 5 à 24), un gisement révélé en (15, 8), un caché en (36, 26), deux organismes. */
function petitMonde() {
  const monde = creerMonde({ largeur: L, hauteur: H, graine: 5 });
  installerRegles(monde, { structures: false });
  for (let y = 5; y < 25; y++) monde.mur[y * L + 30] = 1;
  poserGisement(monde, { k: 0, x: 15, y: 8, rayon: 2, quantite: 40 });
  poserGisement(monde, { k: 0, x: 36, y: 26, rayon: 1, quantite: 40 });
  const a = creerCorps(monde, { nom: 'un', joueur: true }), b = creerCorps(monde, { nom: 'deux' });
  semer(monde, a, 10, 15, 2); semer(monde, b, 22, 15, 1);
  return { monde, a, b };
}
/** Applique une commande au tic suivant et rend les événements publiés pendant ce tic. */
function jouer(monde, commande) {
  const n = monde.evenements.length;
  if (commande) soumettre(monde, commande);
  avancer(monde);
  return monde.evenements.slice(n);
}
const etats = org => org.etat.jetons.map(j => j.etat);
const epingles = org => org.etat.intentions.map(({ n, x, y, type, t0 }) => ({ n, x, y, type, t0 }));
/** L'état que les commandes peuvent changer : épingles, jetons, compteur, attrait. */
const etatCommandes = org => JSON.stringify({ i: org.etat.intentions, j: org.etat.jetons, n: org.etat.numeroIntention, a: Array.from(org.attrait) });

test('jetons : deux à l\'acte I ; un Appel prend un jeton libre (type gisement ou étendue), refus « aucun jeton » sans rien changer', () => {
  const { monde, a, b } = petitMonde();
  assert.equal(a.etat.jetons.length, 2); assert.deepEqual(etats(a), [LIBRE, LIBRE]);
  assert.deepEqual(a.etat.jetons[0], { etat: LIBRE, fin: -1, x: -1, y: -1, type: 0 });
  const t0 = monde.tic;
  assert.deepEqual(jouer(monde, { type: 'appeler', org: 1, x: 15, y: 8, typeAppel: 'gisement' }), []);
  assert.deepEqual(jouer(monde, { type: 'appeler', org: 1, x: 5, y: 25, typeAppel: 'etendue' }), []);
  assert.deepEqual(epingles(a), [{ n: 1, x: 15, y: 8, type: 1, t0 }, { n: 2, x: 5, y: 25, type: 2, t0: t0 + 1 }]);
  assert.deepEqual(etats(a), [PRIS, PRIS]);
  assert.ok(a.attrait[8 * L + 15] === a.P.porteeIntention && a.attrait[25 * L + 5] === a.P.porteeIntention);
  // sans jeton libre : refus, rien ne change
  const avant = etatCommandes(a);
  const e = jouer(monde, { type: 'appeler', org: 1, x: 20, y: 27, typeAppel: 'etendue' });
  assert.deepEqual(e.map(v => [v.type, v.commande, v.org, v.raison]), [['refus', 'appeler', 1, 'aucun jeton']]);
  assert.equal(etatCommandes(a), avant);
  // l'autre organisme a ses propres jetons
  assert.deepEqual(etats(b), [LIBRE, LIBRE]);
  // sans typeAppel, la logique tire le type de la cible (gisement révélé : 1, ailleurs : 2), comme pour remplacer
  const m2 = petitMonde();
  jouer(m2.monde, { type: 'appeler', org: 1, x: 16, y: 8 }); jouer(m2.monde, { type: 'appeler', org: 1, x: 5, y: 25 });
  assert.deepEqual(epingles(m2.a).map(t => t.type), [1, 2]);
});

test('appeler : typeAppel « gisement » exige une cellule d\'un gisement révélé, un autre typeAppel est invalide ; refus sans rien changer', () => {
  const { monde, a } = petitMonde();
  const avant = etatCommandes(a);
  for (const [c, raison] of [
    [{ x: 5, y: 25, typeAppel: 'gisement' }, 'invalide'],          // pas un gisement
    [{ x: 36, y: 26, typeAppel: 'gisement' }, 'invalide'],         // un gisement que l'organisme n'a pas révélé
    [{ x: 5, y: 25, typeAppel: 'nuage' }, 'invalide'], [{ x: 5, y: 25, typeAppel: 2 }, 'invalide'],
  ]) {
    const e = jouer(monde, { type: 'appeler', org: 1, ...c });
    assert.deepEqual(e.map(v => [v.type, v.commande, v.raison]), [['refus', 'appeler', raison]], JSON.stringify(c));
    assert.equal(etatCommandes(a), avant, JSON.stringify(c));
  }
  // étendue sur un gisement caché : permis (une tache ou le sol)
  assert.deepEqual(jouer(monde, { type: 'appeler', org: 1, x: 36, y: 26, typeAppel: 'etendue' }).filter(v => v.type === 'refus'), [], 'étendue');
});

test('un Appel atteint rend son jeton au même tic (à l\'appel, et à la vérification de chaque seconde)', () => {
  const { monde, a } = petitMonde();
  // une cible déjà sous le corps : atteinte au tic même, le jeton reste libre
  const tic = monde.tic, e = jouer(monde, { type: 'appeler', org: 1, x: 10, y: 15, typeAppel: 'etendue' });
  assert.deepEqual(e.map(({ tic, type, org, epingle, x, y }) => ({ tic, type, org, epingle, x, y })), [{ tic, type: 'intentionAtteinte', org: 1, epingle: 1, x: 10, y: 15 }]);
  assert.deepEqual(epingles(a), []); assert.deepEqual(etats(a), [LIBRE, LIBRE]);
  // une cible atteinte par croissance : à la seconde (tic ≡ 9) où une cellule l'occupe, l'épingle part et son jeton est libre
  jouer(monde, { type: 'appeler', org: 1, x: 15, y: 9, typeAppel: 'gisement' });
  assert.deepEqual(etats(a), [PRIS, LIBRE]);
  let atteinte = null;
  for (let t = 0; t < 3000 && !atteinte; t++) atteinte = jouer(monde).find(v => v.type === 'intentionAtteinte');
  assert.ok(atteinte, 'le corps a atteint la cible');
  assert.equal(atteinte.tic % 10, 9); assert.equal(atteinte.epingle, 2);
  assert.equal(monde.proprio[9 * L + 15], 1);
  assert.deepEqual(epingles(a), []); assert.deepEqual(etats(a), [LIBRE, LIBRE], 'le jeton est libre au tic de l\'atteinte');
});

test('rappeler : le jeton libéré reste verrouillé 60 tics ; rappeler tout verrouille les jetons pris et annule les cibles en attente', () => {
  const { monde, a } = petitMonde();
  jouer(monde, { type: 'appeler', org: 1, x: 15, y: 8, typeAppel: 'gisement' });
  jouer(monde, { type: 'appeler', org: 1, x: 5, y: 25, typeAppel: 'etendue' });
  const t = monde.tic;
  assert.deepEqual(jouer(monde, { type: 'rappeler', org: 1, epingle: 1 }), []);
  assert.deepEqual(epingles(a).map(e => e.n), [2]);
  assert.deepEqual(a.etat.jetons.map(j => [j.etat, j.fin]), [[VERROUILLE, t + 60], [PRIS, -1]]);
  assert.ok(a.attrait[8 * L + 15] < a.P.porteeIntention, 'l\'épingle levée n\'attire plus');
  // pendant 60 tics, aucun jeton n'est libre : l'Appel est refusé (état intact) ; au tic t + 60, il est accepté
  for (let s = 1; s < 60; s++) {
    const avant = etatCommandes(a), e = jouer(monde, s % 15 === 0 ? { type: 'appeler', org: 1, x: 20, y: 27, typeAppel: 'etendue' } : null);
    if (s % 15 === 0) { assert.deepEqual(e.map(v => v.raison), ['aucun jeton'], `tic ${monde.tic - 1}`); assert.equal(etatCommandes(a), avant); }
  }
  assert.equal(monde.tic, t + 60);
  assert.deepEqual(jouer(monde, { type: 'appeler', org: 1, x: 20, y: 27, typeAppel: 'etendue' }), [], 'au tic fin, le jeton est libre');
  assert.deepEqual(epingles(a).map(e => [e.n, e.t0]), [[2, t - 1], [3, t + 60]]);
  // rappeler tout : chaque jeton pris est verrouillé jusqu'à tic + 60
  const t2 = monde.tic;
  jouer(monde, { type: 'rappeler', org: 1, tout: true });
  assert.deepEqual(epingles(a), []);
  assert.deepEqual(a.etat.jetons.map(j => [j.etat, j.fin]), [[VERROUILLE, t2 + 60], [VERROUILLE, t2 + 60]]);
  assert.ok(a.attrait.every(v => v === 0));
  // refus : épingle inconnue (état intact)
  const avant = etatCommandes(a);
  for (const c of [{ epingle: 9 }, { epingle: 1.5 }, {}, { tout: 'oui' }]) {
    const e = jouer(monde, { type: 'rappeler', org: 1, ...c });
    assert.deepEqual(e.map(v => [v.type, v.commande, v.raison]), [['refus', 'rappeler', 'intention inconnue']], JSON.stringify(c));
  }
  assert.equal(etatCommandes(a), avant);
  while (monde.tic < t2 + 60) jouer(monde);
  assert.deepEqual(etats(a), [VERROUILLE, VERROUILLE], 'jusqu\'au tic fin');
  jouer(monde);
  assert.deepEqual(etats(a), [LIBRE, LIBRE], 'un verrou fini sans cible en attente rend le jeton libre au tic fin');
});

test('remplacer : l\'épingle part, son jeton est verrouillé avec la cible, posée à la fin du verrou (t0 = fin) ; refusé, rien ne change', () => {
  const { monde, a } = petitMonde();
  a.P.porteeIntention = 20;   // (une portée courte : la maille de 40 × 30 n'a aucune cellule à plus de 60 du corps)
  jouer(monde, { type: 'appeler', org: 1, x: 5, y: 25, typeAppel: 'etendue' });
  const avant = etatCommandes(a);
  for (const [c, raison] of [
    [{ epingle: 7, x: 15, y: 8 }, 'intention inconnue'], [{ epingle: 1, x: 2.5, y: 8 }, 'coordonnées invalides'],
    [{ epingle: 1, x: 30, y: 10 }, 'mur'], [{ epingle: 1, x: 38, y: 2 }, 'hors de portée'], [{ epingle: 1, x: 15 }, 'coordonnées invalides'],
  ]) {
    const e = jouer(monde, { type: 'remplacer', org: 1, ...c });
    assert.deepEqual(e.map(v => [v.type, v.commande, v.raison]), [['refus', 'remplacer', raison]], JSON.stringify(c));
    assert.equal(etatCommandes(a), avant, JSON.stringify(c));
  }
  const t = monde.tic;
  assert.deepEqual(jouer(monde, { type: 'remplacer', org: 1, epingle: 1, x: 16, y: 8 }), []);
  assert.deepEqual(epingles(a), []);
  // la cible garde son type, tiré de la cible : un gisement révélé
  assert.deepEqual(a.etat.jetons[0], { etat: VERROUILLE, fin: t + 60, x: 16, y: 8, type: 1 });
  assert.ok(a.attrait.every(v => v === 0), 'pendant le verrou, la cible n\'attire pas');
  while (monde.tic < t + 60) jouer(monde);
  assert.deepEqual(epingles(a), []);
  jouer(monde);
  assert.deepEqual(epingles(a), [{ n: 2, x: 16, y: 8, type: 1, t0: t + 60 }]);
  assert.deepEqual(a.etat.jetons[0], { etat: PRIS, fin: -1, x: -1, y: -1, type: 0 });
  assert.equal(a.attrait[8 * L + 16], a.P.porteeIntention);
  // une cible déjà occupée à la pose : atteinte aussitôt, le jeton libre
  const t2 = monde.tic;
  jouer(monde, { type: 'remplacer', org: 1, epingle: 2, x: 11, y: 15 });
  while (monde.tic < t2 + 60) jouer(monde);
  const e = jouer(monde);
  assert.deepEqual(e.filter(v => v.type === 'intentionAtteinte').map(v => [v.tic, v.epingle, v.x, v.y]), [[t2 + 60, 3, 11, 15]]);
  assert.deepEqual(epingles(a), []); assert.deepEqual(etats(a), [LIBRE, LIBRE]);
  // rappeler tout pendant un remplacement : la cible en attente est annulée, le jeton reste verrouillé jusqu'à sa fin
  jouer(monde, { type: 'appeler', org: 1, x: 5, y: 25, typeAppel: 'etendue' });
  const t3 = monde.tic;
  jouer(monde, { type: 'remplacer', org: 1, epingle: 4, x: 6, y: 25 });
  jouer(monde, { type: 'rappeler', org: 1, tout: true });
  assert.deepEqual(a.etat.jetons[0], { etat: VERROUILLE, fin: t3 + 60, x: -1, y: -1, type: 0 });
  while (monde.tic <= t3 + 60) jouer(monde);
  assert.deepEqual(epingles(a), []); assert.deepEqual(etats(a), [LIBRE, LIBRE]);
});

test('jetons : un journal rejoué donne la même empreinte ; un instantané pris pendant un verrou reprend à l\'identique', () => {
  const script = (monde, t) => {
    const c = {
      3: { type: 'appeler', org: 1, x: 5, y: 25, typeAppel: 'etendue' }, 5: { type: 'appeler', org: 1, x: 15, y: 8, typeAppel: 'gisement' },
      8: { type: 'appeler', org: 1, x: 20, y: 27 }, 40: { type: 'remplacer', org: 1, epingle: 1, x: 6, y: 26 },
      70: { type: 'rappeler', org: 1, epingle: 2 }, 90: { type: 'appeler', org: 2, x: 25, y: 20, typeAppel: 'etendue' },
      131: { type: 'appeler', org: 1, x: 12, y: 15 }, 150: { type: 'rappeler', org: 1, tout: true }, 215: { type: 'appeler', org: 1, x: 8, y: 5 },
    }[t];
    if (c) soumettre(monde, c);
  };
  const m = petitMonde().monde;
  for (let t = 0; t < 300; t++) { script(m, t); avancer(m); }
  assert.ok(m.evenements.some(e => e.type === 'refus' && e.raison === 'aucun jeton'));
  assert.ok(m.evenements.some(e => e.type === 'intentionAtteinte'));
  // rejeu depuis le journal
  const r = petitMonde().monde, j = m.journal;
  let c = 0;
  for (let t = 0; t < 300; t++) { while (c < j.length && j[c].tic === t) { const { tic, ...commande } = j[c++]; soumettre(r, commande); } avancer(r); }
  assert.equal(empreinteMonde(r), empreinteMonde(m));
  assert.deepEqual(r.evenements, m.evenements);
  // instantané au tic 60 (un jeton verrouillé avec une cible en attente), repris dans un monde neuf
  const m2 = petitMonde().monde;
  for (let t = 0; t < 60; t++) { script(m2, t); avancer(m2); }
  assert.deepEqual(m2.organismes[1].etat.jetons.map(j => j.etat), [VERROUILLE, PRIS]);
  const s = JSON.parse(JSON.stringify(instantane(m2)));
  const m3 = petitMonde().monde; restaurer(m3, s);
  for (let t = 60; t < 300; t++) { script(m2, t); avancer(m2); script(m3, t); avancer(m3); }
  assert.equal(empreinteMonde(m3), empreinteMonde(m2));
  assert.equal(empreinteMonde(m2), empreinteMonde(m));
});
