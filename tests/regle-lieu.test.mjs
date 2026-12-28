// PLASMODE v2 — la règle du lieu (cahier du jalon 1, § 4.6 et § 7.5, tâche 2) : flocons tenus, objectif, victoire et
// défaites à l'étape des objectifs, premier Tronc, état déclaré gardé par l'instantané.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { chargerLieu } from '../src/logique/lieux/charger.js';
import { avancer, instantane, restaurer, publier, etape } from '../src/logique/monde.js';
import { naitre, mourir } from '../src/logique/corps.js';
import { tuerCoeur } from '../src/logique/coeur.js';

const eveil = () => JSON.parse(readFileSync(new URL('../src/logique/lieux/eveil.json', import.meta.url), 'utf8'));

/**
 * Un lieu d'essai : la boîte d'Éveil, une goutte de 200 cellules (rayon d'environ 8) qui couvre F0 et trois flocons posés
 * à 5 cellules du départ ; `couvert` : la part de chaque flocon que la goutte couvre se règle par la taille de la goutte.
 */
function lieuEssai({ goutte = 200, fin = 4800, n = 3, exclus = [0], gisements = null } = {}) {
  const d = eveil();
  d.goutte = goutte; d.fin = fin; d.objectif = { type: 'flocons', n, exclus };
  d.gisements = gisements ?? [
    { numero: 0, x: 52, y: 52, rayon: 2, parCellule: 23, richesse10: 15, odorat: 6 },
    { numero: 1, x: 57, y: 52, rayon: 2, parCellule: 18, richesse10: 15, odorat: 6 },
    { numero: 2, x: 47, y: 52, rayon: 2, parCellule: 18, richesse10: 15, odorat: 6 },
    { numero: 3, x: 52, y: 57, rayon: 2, parCellule: 18, richesse10: 15, odorat: 6 },
  ];
  return d;
}

const evts = (monde, type) => monde.evenements.filter(e => e.type === type);

test('règle du lieu : trois flocons tenus hors F0 donnent la victoire au tic d\'évaluation (tic ≡ 0 mod 10), avec floconTenu, objectifAtteint puis lieuGagne', () => {
  const monde = chargerLieu(lieuEssai(), { graine: 1 });
  assert.equal(monde.etat.lieu.issue.etat, 'enCours');
  avancer(monde);   // tic 0 : une évaluation
  const L = monde.etat.lieu;
  assert.equal(L.issue.etat, 'gagne'); assert.equal(L.issue.tic, 0); assert.equal(L.issue.cause, 'objectif');
  assert.equal(L.etatObjectif.progres, 3);
  assert.deepEqual(evts(monde, 'floconTenu').map(e => e.gisement).sort(), [1, 2, 3, 4], 'F0 aussi est tenu (il ne compte pas dans le progrès)');
  const types = monde.evenements.filter(e => ['floconTenu', 'objectifAtteint', 'lieuGagne'].includes(e.type)).map(e => e.type);
  assert.deepEqual(types.slice(-2), ['objectifAtteint', 'lieuGagne']);
  // rien de plus après l'issue
  monde.evenements.length = 0;
  for (let t = 0; t < 30; t++) avancer(monde);
  assert.equal(evts(monde, 'lieuGagne').length + evts(monde, 'lieuPerdu').length + evts(monde, 'objectifAtteint').length, 0);
});

test('règle du lieu : l\'objectif n\'est relu qu\'aux tics ≡ 0 (mod 10) ; 7 cellules ne tiennent pas, la 8e oui', () => {
  // flocon 3 loin de la goutte : on y fait naître des cellules à la main, reliées au corps par un chemin de cellules
  const d = lieuEssai({ gisements: [
    { numero: 0, x: 52, y: 52, rayon: 2, parCellule: 23, richesse10: 15, odorat: 6 },
    { numero: 1, x: 57, y: 52, rayon: 2, parCellule: 18, richesse10: 15, odorat: 6 },
    { numero: 2, x: 47, y: 52, rayon: 2, parCellule: 18, richesse10: 15, odorat: 6 },
    { numero: 3, x: 52, y: 70, rayon: 2, parCellule: 18, richesse10: 15, odorat: 6 },
  ] });
  const monde = chargerLieu(d, { graine: 1 }), org = monde.organismes[1], W = monde.L;
  // un cordon de x = 52, de la goutte (y ≤ 60) jusqu'à y = 67, puis 7 cellules du flocon 3 (y de 68 à 70)
  const poser = (x, y) => { const i = y * W + x; if (!monde.proprio[i]) naitre(monde, org, i, 0.6); };
  for (let y = 52; y <= 69; y++) poser(52, y);
  poser(51, 69); poser(53, 69); poser(50, 70); poser(51, 70); poser(52, 70);
  let sur = 0; for (let i = 0; i < monde.N; i++) if (monde.gisement[i] === 4 && monde.proprio[i] === 1) sur++;
  assert.equal(sur, 7);
  avancer(monde);   // tic 0
  assert.equal(monde.etat.lieu.etatObjectif.progres, 2);
  assert.equal(monde.etat.lieu.issue.etat, 'enCours');
  for (let t = 1; t <= 3; t++) avancer(monde);
  poser(53, 70);    // la 8e, au tic 4
  for (let t = 4; t <= 9; t++) { avancer(monde); assert.equal(monde.etat.lieu.issue.etat, 'enCours', `tic ${t}`); }
  avancer(monde);   // tic 10
  assert.equal(monde.etat.lieu.issue.etat, 'gagne'); assert.equal(monde.etat.lieu.issue.tic, 10);
});

test('règle du lieu : avec exclus [0], tenir F0 seul laisse progres à 0 ; floconTenu porte le numéro du monde de F0 (1)', () => {
  const monde = chargerLieu(eveil(), { graine: 1 });
  avancer(monde);
  assert.equal(monde.etat.lieu.etatObjectif.progres, 0);
  assert.deepEqual(evts(monde, 'floconTenu').map(e => e.gisement), [1]);
  assert.equal(monde.etat.lieu.gisements.tenu[1], 1);
  assert.equal(monde.etat.lieu.gisements.tenu[2], 0);
});

// Refondu par la tâche T2 du J3 (décision 63 e : les quatre lieux de l'acte I, Éveil compris, portent succession: true ;
// le lieu d'essai est fait des données d'Éveil). Ancienne forme : le même essai sur lieuEssai() tel quel, sans la clé —
// progrès 0 et défaite plusDeCoeur. Avec la succession, le cœur provisoire devient cœur et tient les 3 flocons (mesuré
// au commit ffd8625 : progrès 3, gagné au tic 0). L'ancienne forme est gardée sur le lieu sans succession ; la
// succession est vue à côté.
test('règle du lieu : un flocon tenu par un corps sans cœur non provisoire ne compte pas (lieu sans succession) ; avec succession: true (Éveil), le cœur provisoire succède (coeurSuccede), tient les flocons et gagne', () => {
  const sans = lieuEssai(); sans.succession = false;
  const monde = chargerLieu(sans, { graine: 1 }), org = monde.organismes[1];
  org.etat.coeurs[0].provisoire = 1;   // le cœur devient provisoire : il ne tient aucun flocon, et c'est la défaite « plus de cœur »
  avancer(monde);
  assert.equal(monde.etat.lieu.etatObjectif.progres, 0);
  assert.equal(monde.etat.lieu.issue.etat, 'perdu'); assert.equal(monde.etat.lieu.issue.cause, 'plusDeCoeur');
  assert.equal(evts(monde, 'coeurSuccede').length, 0);
  const avec = chargerLieu(lieuEssai(), { graine: 1 });
  assert.equal(avec.succession, true);
  avec.organismes[1].etat.coeurs[0].provisoire = 1;
  avancer(avec);
  assert.equal(avec.organismes[1].etat.coeurs[0].provisoire, 0);
  assert.equal(evts(avec, 'coeurSuccede').length, 1);
  assert.equal(avec.etat.lieu.etatObjectif.progres, 3);
  assert.equal(avec.etat.lieu.issue.etat, 'gagne');   // les 3 flocons de l'objectif, tenus dès le tic 0
});

test('règle du lieu : défaite à la fin datée au tic fin − 1, après l\'évaluation ; la partie a joué les tics 0 à fin − 1', () => {
  const monde = chargerLieu(lieuEssai({ goutte: 40, fin: 30 }), { graine: 1 });
  for (let t = 0; t < 29; t++) { avancer(monde); assert.equal(monde.etat.lieu.issue.etat, 'enCours'); }
  avancer(monde);   // tic 29
  const L = monde.etat.lieu;
  assert.equal(L.issue.etat, 'perdu'); assert.equal(L.issue.tic, 29); assert.equal(L.issue.cause, 'finDatee');
  assert.deepEqual(evts(monde, 'lieuPerdu').map(e => [e.tic, e.cause]), [[29, 'finDatee']]);
});

test('règle du lieu : défaite sans cellule (lieuPerdu plusDeCellule), et sans cœur (plusDeCoeur) ; une mort et la fin datée au même tic donnent « plus de cellule »', () => {
  const a = chargerLieu(lieuEssai({ goutte: 40 }), { graine: 1 }), oa = a.organismes[1];
  avancer(a);
  etape(a, 'tuer', m => { if (m.tic === 3) while (oa.n > 0) mourir(m, oa, oa.liste[0]); });
  a.etapes.splice(a.etapes.findIndex(e => e.nom === 'objectifs'), 0, a.etapes.pop());
  for (let t = 1; t <= 3; t++) avancer(a);
  assert.equal(a.etat.lieu.issue.cause, 'plusDeCellule'); assert.equal(a.etat.lieu.issue.tic, 3);

  const b = chargerLieu(lieuEssai({ goutte: 40 }), { graine: 1 }), ob = b.organismes[1];
  avancer(b);
  tuerCoeur(b, ob, 0);
  avancer(b);
  assert.equal(b.etat.lieu.issue.cause, 'plusDeCoeur'); assert.equal(b.etat.lieu.issue.tic, 1);

  const c = chargerLieu(lieuEssai({ goutte: 40, fin: 10 }), { graine: 1 }), oc = c.organismes[1];
  etape(c, 'tuer', m => { if (m.tic === 9) while (oc.n > 0) mourir(m, oc, oc.liste[0]); });
  c.etapes.splice(c.etapes.findIndex(e => e.nom === 'objectifs'), 0, c.etapes.pop());
  for (let t = 0; t <= 9; t++) avancer(c);
  assert.equal(c.etat.lieu.issue.cause, 'plusDeCellule'); assert.equal(c.etat.lieu.issue.tic, 9);
  assert.equal(evts(c, 'lieuPerdu').length, 1);
});

test('règle du lieu : le premier événement structure de genre premier et de type tronc du joueur publie premierTronc, une fois', () => {
  const monde = chargerLieu(lieuEssai({ goutte: 40 }), { graine: 1 });
  etape(monde, 'faux', m => {
    if (m.tic === 5) publier(m, 'structure', { genre: 'premier', org: 1, id: 'D1', numero: 1, structure: 'delta', classe: 'delta' });
    if (m.tic === 7 || m.tic === 12) publier(m, 'structure', { genre: 'premier', org: 1, id: 'T2', numero: 2, structure: 'tronc', classe: 'tronc' });
  });
  monde.etapes.splice(monde.etapes.findIndex(e => e.nom === 'objectifs'), 0, monde.etapes.pop());
  for (let t = 0; t < 20; t++) avancer(monde);
  const p = evts(monde, 'premierTronc');
  assert.equal(p.length, 1); assert.equal(p[0].tic, 7); assert.equal(p[0].identite, 2);
});

test('règle du lieu : débit du dernier pouls et tenu de chaque gisement en champs déclarés ; l\'instantané pris après lieuGagne garde l\'issue et etatObjectif', () => {
  const monde = chargerLieu(lieuEssai(), { graine: 2 });
  for (let t = 0; t < 120; t++) avancer(monde);
  const G = monde.etat.lieu.gisements;
  assert.equal(G.debit.length, monde.etat.gisements.length);
  assert.ok(G.debit[1] > 0, `F0 est mangé : débit ${G.debit[1]}`);
  const s = JSON.parse(JSON.stringify(instantane(monde)));
  const autre = chargerLieu(lieuEssai(), { graine: 2 });
  restaurer(autre, s);
  assert.deepEqual(autre.etat.lieu, monde.etat.lieu);
  assert.equal(autre.etat.lieu.issue.etat, 'gagne');
  assert.equal(autre.etat.lieu.etatObjectif.progres, 3);
});
