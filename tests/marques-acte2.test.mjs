// PLASMODE v2 — J3-59 (a) Marques de l'acte II (cahier du jalon 3, partie 3 § 2.6 et § 3 ; lot E3b, décision 140 c).
//
// Chaque fait 18 à 23 se donne sur sa scène, une fois par lieu, au plus 3 par catégorie, aucun en ronde 1, rien hors de
// marquesOffertes ; le profil exclut Organes ; pour chaque fait, CATEGORIE_FAIT[f] + 1 égale le code CATEGORIES_MARQUE de
// sa catégorie (trame-format.js). Les faits :
//   18 Organes : un organe actif à chaque fin de pouls d'une ronde entière (1 800 tics) ;
//   19 Organes : 3 vocations différentes actives au moins une fois dans le lieu ;
//   20 Apprentissage : hab ≥ 0,8 sur ≥ 20 cellules à une fin de pouls ;
//   21 Prédation : raid repoussé, lu sur raidFini { rivale, sauve, pertes } : sauve = 1 et pertes < 5 ;
//   22 Alliance : 60 S de valeur nette donnée par Troc ou Tribut dans le lieu ;
//   23 Alliance : une fusion.
// Montage : un lieu fabriqué de l'acte II (40 × 40, rang 4, pioche) ; les faits 18 à 21 y sont évalués par
// evaluerMarques au tic posé (monde.tic), l'état fabriqué (sites d'organe par fabriquerSite, hab posé, raidFini noté par
// noterRaidFini, que carmin.js appelle avec l'événement) ; les faits 22 et 23 sur la scène du Troc (tests/aides/troc.mjs :
// sceneLichen, la rivale 2 au contact), par les vraies commandes traiter { tribut | troc | fusionner }.
// Lectures du lot (Choix portés au directeur, lot-e3b.md) : les rondes sont celles des faits 10 et 12 (de 1 800 en 1 800
// tics, la ronde k va du tic 1 800·(k−1) + 59 au tic 1 800·k − 1) ; la « valeur nette donnée » est celle de l'Humeur du
// Troc et du Tribut (troc.js : vr1·x − vr2·y au Troc, v·x au Tribut, valeurs de la rivale lues avant l'échange) ; les
// faits 21 à 23 se notent au tic de leur événement (comme les faits 5 et 17).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { creerPartie, mondeDe } from '../src/jeu/partie.js';
import { evaluerMarques, CATEGORIE_FAIT, noterRaidFini } from '../src/logique/evolution/marques.js';
import { fabriquerSite, ETATS_SITE, SO_LARGEUR, S_ETAT } from '../src/logique/organes/sites-organe.js';
import { CATEGORIES_MARQUE } from '../src/logique/trame-format.js';
import { CATEGORIES, CATEGORIES_FIN, naitre } from '../src/logique/corps.js';
import { avancer } from '../src/logique/monde.js';
import { DONNEES_RIVALES } from '../src/logique/rivales/donnees.js';
import { sceneTroc, poserTresor, poserSatisfaction, valeurAttendue, executer, refusDe, NOTIONS_TROC } from './aides/troc.mjs';

const lieuII = offertes => ({
  nom: 'essai', rang: 4, refLieu: 2000, acte: 2, largeur: 40, hauteur: 40,
  murs: { boiteRonde: { cx: 20, cy: 20, rayon: 18 } }, depart: { x: 20, y: 20 }, goutte: 40,
  gisements: [
    { numero: 0, x: 20, y: 20, rayon: 2, parCellule: 23, richesse10: 15, odorat: 6 },
    { numero: 1, x: 25, y: 20, rayon: 2, parCellule: 40, richesse10: 15, odorat: 6 },
  ],
  notions: ['appel'], fin: 9000, objectif: { type: 'flocons', n: 2, exclus: [0] },
  observateur: null, vigilanceDepart: 0, curiositeDepart: 1, zonesCachees: [], marquesOffertes: offertes, pioche: true,
});
// un monde du lieu fabriqué, 20 tics joués (le corps posé) ; les marques publiées depuis
function monde(offertes = [18, 19, 20, 21, 22, 23]) {
  const P = creerPartie(lieuII(offertes), { graine: 1 }), m = mondeDe(P);
  for (let t = 0; t < 20; t++) avancer(m);
  m.evenements.length = 0;
  return m;
}
const marques = m => m.evenements.filter(e => e.type === 'marque').map(e => [e.tic, e.fait, e.categorie]);
// évalue au tic t (une fin de pouls si t ≡ 59 mod 60)
function evaluerA(m, t) { m.tic = t; evaluerMarques(m); }
// les fins de pouls de la ronde k (k ≥ 1)
const finsDePouls = k => { const l = []; for (let t = 1800 * (k - 1) + 59; t < 1800 * k; t += 60) l.push(t); return l; };
// un site d'organe actif de vocation v sur les premières cellules du joueur
function siteActif(m, vocation, depuis = 0) {
  const o = m.organismes[1];
  return fabriquerSite(m, o, { type: 0, cellules: Array.from(o.liste.slice(depuis, depuis + 3)), vocation, etat: ETATS_SITE.actif });
}

test('J3-59 (a) : faits 18 à 23 — FAITS 24, CATEGORIE_FAIT[f] + 1 égale le code CATEGORIES_MARQUE de sa catégorie', () => {
  assert.equal(CATEGORIE_FAIT.length, 24, 'FAITS passe à 24');
  const attendu = { 18: 'organes', 19: 'organes', 20: 'apprentissage', 21: 'predation', 22: 'alliance', 23: 'alliance' };
  for (const [f, nom] of Object.entries(attendu)) assert.equal(CATEGORIE_FAIT[f] + 1, CATEGORIES_MARQUE[nom], `fait ${f} : ${nom}`);
  assert.equal(CATEGORIES, 7); assert.equal(CATEGORIES_FIN, 6);
});

test('J3-59 (a), fait 18 : un organe actif à chaque fin de pouls d\'une ronde entière — la marque à la dernière ; un pouls sans organe actif, rien ; en ronde 1, rien ; le profil exclut Organes', () => {
  const m = monde(), o = m.organismes[1];
  const profil0 = Array.from(o.profil);
  siteActif(m, 'citerne');
  for (const t of finsDePouls(1)) evaluerA(m, t);
  assert.deepEqual(marques(m), [], 'aucune marque en ronde 1');
  for (const t of finsDePouls(2)) evaluerA(m, t);
  assert.deepEqual(marques(m), [[3599, 18, 6]], 'la marque à la dernière fin de pouls de la ronde 2');
  assert.equal(o.marques[6], 1); assert.equal(o.marques[CATEGORIES + 6], 1, 'campagne');
  // le profil : les offertes (18 à 23, hors Organes) comptées une fois ; rien pour Organes, qui n'y a pas de place
  const offertesHorsOrganes = [20, 21, 22, 23].map(f => CATEGORIE_FAIT[f]);
  const profilAttendu = profil0.slice(); for (const c of offertesHorsOrganes) profilAttendu[c]++;
  assert.deepEqual(Array.from(o.profil), profilAttendu, 'le profil exclut Organes');
  assert.equal(o.profil.length, 2 * CATEGORIES_FIN);
  // une fois par lieu : une ronde de plus, rien
  m.evenements.length = 0;
  for (const t of finsDePouls(3)) evaluerA(m, t);
  assert.deepEqual(marques(m), []);
  // un autre monde : un pouls sans organe actif dans la ronde 2, rien
  const n = monde(), sn = siteActif(n, 'citerne'), Sn = n.organismes[1].sitesOrgane;
  for (const t of finsDePouls(2)) {
    Sn[sn * SO_LARGEUR + S_ETAT] = t === 2459 ? ETATS_SITE.etiole : ETATS_SITE.actif;
    evaluerA(n, t);
  }
  assert.deepEqual(marques(n), []);
});

// (lot E3b, mutation F18 de tools/sondes/mutations-e3b.mjs : la ronde des organes jamais remise à neuf survivait à l'essai
// du fait 18, qui ne joue pas une ronde entière après une ronde manquée)
test('J3-59 (a), fait 18 : la ronde se remet à neuf — un pouls sans organe actif en ronde 2, rien ; la ronde 3 entière, la marque à sa dernière fin de pouls', () => {
  const m = monde(), s = siteActif(m, 'citerne'), S = m.organismes[1].sitesOrgane;
  for (const t of finsDePouls(2)) {
    S[s * SO_LARGEUR + S_ETAT] = t === 2459 ? ETATS_SITE.etiole : ETATS_SITE.actif;
    evaluerA(m, t);
  }
  assert.deepEqual(marques(m), [], 'ronde 2 manquée');
  for (const t of finsDePouls(3)) evaluerA(m, t);
  assert.deepEqual(marques(m), [[5399, 18, 6]], 'ronde 3 entière : la marque à sa dernière fin de pouls');
});

test('J3-59 (a), fait 19 : 3 vocations différentes actives au moins une fois dans le lieu — à la troisième ; deux, rien ; hors de marquesOffertes, rien', () => {
  const m = monde();
  siteActif(m, 'citerne', 0);
  evaluerA(m, 1859);
  siteActif(m, 'sphincter', 3);
  evaluerA(m, 1919);
  // (deux vocations, une citerne de plus : toujours deux)
  siteActif(m, 'citerne', 6);
  evaluerA(m, 1979);
  assert.deepEqual(marques(m).filter(x => x[1] === 19), []);
  siteActif(m, 'relais', 9);
  evaluerA(m, 2039);
  assert.deepEqual(marques(m).filter(x => x[1] === 19), [[2039, 19, 6]]);
  // hors de marquesOffertes : rien
  const n = monde([18, 20]);
  siteActif(n, 'citerne', 0); siteActif(n, 'sphincter', 3); siteActif(n, 'relais', 6);
  evaluerA(n, 1859);
  assert.deepEqual(marques(n).filter(x => x[1] === 19), []);
});

test('J3-59 (a), fait 20 : hab ≥ 0,8 sur ≥ 20 cellules à une fin de pouls — 20 cellules, la marque ; 19, rien ; 0,79, rien ; en ronde 1, rien', () => {
  const cas = (n, h, t = 1859) => {
    const m = monde(), o = m.organismes[1];
    assert.ok(o.n >= 20, `le corps a ${o.n} cellules`);
    for (let a = 0; a < n; a++) m.hab[o.liste[a]] = h;
    evaluerA(m, t);
    return marques(m).filter(x => x[1] === 20);
  };
  assert.deepEqual(cas(20, 0.8), [[1859, 20, 5]]);
  assert.deepEqual(cas(19, 1), []);
  assert.deepEqual(cas(25, 0.79), []);
  assert.deepEqual(cas(25, 1, 1799), [], 'ronde 1');
});

test('J3-59 (a), fait 21 : raid repoussé (raidFini sauve = 1, pertes < 5) — la marque au tic de l\'événement ; pertes 5, rien ; tombé, rien ; carmin.js note raidFini', () => {
  const cas = (sauve, pertes) => { const m = monde(); m.tic = 2100; noterRaidFini(m, 3, sauve, pertes); evaluerMarques(m); return marques(m).filter(x => x[1] === 21); };
  assert.deepEqual(cas(true, 4), [[2100, 21, 1]]);
  assert.deepEqual(cas(true, 5), []);
  assert.deepEqual(cas(false, 0), []);
  // carmin.js : l'événement raidFini et la note du fait 21 vont ensemble (la scène du raid est celle des essais du lot R9)
  const src = readFileSync(new URL('../src/logique/rivales/carmin.js', import.meta.url), 'utf8');
  assert.match(src, /publier\(monde, 'raidFini', \{[^}]*\}\);\s*noterRaidFini\(monde, r, sauve, R\.pertes\);/);
});

const NOTIONS_E3B = Object.freeze([...NOTIONS_TROC, 'tribut', 'pacte', 'fusionner']);
const tribut = (k1, x) => ({ type: 'traiter', org: 1, cible: 2, acte: 'tribut', k1, x });
// la scène du Troc (la rivale 2 au contact) comme un lieu de l'acte II qui offre `offertes`, au tic t
function sceneLieu(offertes, t = 1860) {
  const s = sceneTroc({ notions: NOTIONS_E3B });
  s.monde.etatJ2.lieu.marquesOffertes = offertes;
  for (let k = 0; k < 10; k++) avancer(s.monde);
  s.monde.tic = t; s.monde.evenements.length = 0;
  return s;
}

test('J3-59 (a), fait 22 : 60 S de valeur nette donnée par Tribut ou Troc — v·x cumulé (40, puis 80) : la marque au second Tribut ; au plus 3 par catégorie', () => {
  const s = sceneLieu([22, 23]), { monde: m, joueur, lichen } = s;
  // v(P) = 2 chez la rivale (P à 0, satisfaction 0,3) : un Tribut de 20 P vaut 40 S
  const donner = x => {
    poserTresor(lichen, 0, [110, 0]); poserTresor(joueur, 0, [0, 45]); poserSatisfaction(m, lichen, 1, 0.3);
    const v = valeurAttendue(m, lichen, 1);
    assert.equal(v, 2);
    assert.equal(refusDe(executer(m, tribut(1, x))), null);
    evaluerMarques(m);
    return v * x;
  };
  donner(20);
  assert.deepEqual(marques(m), [], '40 S donnés : rien');
  donner(20);
  assert.deepEqual(marques(m), [[1860, 22, 2]], '80 S : la marque');
  // au plus 3 par catégorie : Alliance déjà à 3, rien
  const t = sceneLieu([22]);
  t.joueur.marques[2] = 3;
  for (let k = 0; k < 2; k++) {
    poserTresor(t.lichen, 0, [110, 0]); poserTresor(t.joueur, 0, [0, 45]); poserSatisfaction(t.monde, t.lichen, 1, 0.3);
    assert.equal(refusDe(executer(t.monde, tribut(1, 20))), null);
  }
  evaluerMarques(t.monde);
  assert.deepEqual(marques(t.monde), []);
  // en ronde 1 : rien
  const r1 = sceneLieu([22], 900);
  for (let k = 0; k < 2; k++) {
    poserTresor(r1.lichen, 0, [110, 0]); poserTresor(r1.joueur, 0, [0, 45]); poserSatisfaction(r1.monde, r1.lichen, 1, 0.3);
    assert.equal(refusDe(executer(r1.monde, tribut(1, 20))), null);
  }
  evaluerMarques(r1.monde);
  assert.deepEqual(marques(r1.monde), []);
});

test('J3-59 (a), fait 23 : une fusion — la marque au tic de la fusion, une fois ; sans fusion, rien', () => {
  const s = sceneLieu([22, 23]), { monde: m, joueur, lichen } = s, L = m.L;
  for (const [x, y] of [[47, 14], [47, 16]]) naitre(m, joueur, y * L + x, 0.6);
  evaluerMarques(m);
  assert.deepEqual(marques(m), []);
  lichen.humeur[0] = 5; lichen.etatJ2.contactAmi = DONNEES_RIVALES.fusion.contactAmi;
  assert.equal(refusDe(executer(m, { type: 'traiter', org: 1, cible: 2, acte: 'fusionner' })), null);
  assert.ok(m.evenements.some(e => e.type === 'fusion'));
  evaluerMarques(m);
  assert.deepEqual(marques(m), [[1860, 23, 2]]);
  m.evenements.length = 0; m.tic = 1919; evaluerMarques(m);
  assert.deepEqual(marques(m), [], 'une fois par lieu');
});

test('J3-59 (a) : les marques de l\'acte II comptent pour la pioche (Organes compris, partie 3 § 2.6)', () => {
  const m = monde();
  m.etatJ2.pioches.marquesDepuisPioche = 0;
  siteActif(m, 'citerne', 0); siteActif(m, 'sphincter', 3); siteActif(m, 'relais', 6);
  evaluerA(m, 1859);
  assert.deepEqual(marques(m).map(x => x[1]), [19]);
  assert.equal(m.etatJ2.pioches.marquesDepuisPioche, 1);
});
