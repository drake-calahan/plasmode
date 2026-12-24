// J3-53 Sites, vocations et organes (cahier du jalon 3, partie 3 § 2.8 ; lot E4) : les neuf points du critère, livrés en
// deux temps. Ce fichier porte les points 1 à 7 (sites, maturité, Nourrir d'abord, cartes, vœu, construction, étiolement,
// Citerne, Sphincter), avec, pour les organes livrés, la matière exacte par nutriment, le déterminisme et un instantané
// pris pendant l'effet. Les points 8 (Cœur relais) et 9 (Bouche, Jardin, Enclos) restent au lot E4b (docs/v2/j3/lot-e4.md,
// § 3) ; le lot E4b livre la Bouche (tests/organes-e4b.test.mjs), dont la notion devient connue des règles.
// Les sites se fabriquent (fabriquerSite) pour les points 2 à 7, sauf le point 1, qui part d'une Fourche dessinée et suivie
// par la passe des structures. majSitesOrgane est la fin de pouls d'un site : l'essai l'appelle directement, une fois par
// pouls, avec les scores qu'il pose (poserScore) ; la passe des structures, qui les écrit en jeu, n'est alors pas jouée.

import test from 'node:test';
import assert from 'node:assert/strict';
import { avancer, matiere, instantane, restaurer, empreinteMonde, arete } from '../src/logique/monde.js';
import { debit } from '../src/logique/structures/extraction.js';
import { sceneDisqueNourri, sceneContact } from '../src/logique/scenes.js';
import { poserTypeTissu, perteCellule } from '../src/logique/tissu.js';
import { etapeContacts } from '../src/logique/contact.js';
import { transporter } from '../src/logique/transport.js';
import { creerEcrivain, ecrireTrame } from '../src/logique/trame.js';
import * as F from '../src/logique/trame-format.js';
import { RAISONS, COMMANDES, notionOuverte } from '../src/logique/commandes.js';
import { PRIS, VERROUILLE } from '../src/logique/intention.js';
import * as ET from '../src/logique/structures/etat.js';
import {
  majSitesOrgane, fabriquerSite, lireSite, poserScore, cartesDe, SITES_MAX, VOCATIONS, ETATS_SITE, SCORES, AGE_SITE,
} from '../src/logique/organes/sites-organe.js';
import { tauxPerteCiterne, PERTE_CITERNE, FACTEUR_FERME, FACTEUR_OUVERT } from '../src/logique/organes/organes.js';
import { mondeDessin, grain, veine, passer } from './aides-structures.mjs';

const FOURCHE = F.TYPES_STRUCTURE.fourche, PONT = F.TYPES_STRUCTURE.pont, DELTA = F.TYPES_STRUCTURE.delta;
const ORGANE = 1;

// la commande c exécutée tout de suite par son exécuteur (commandes.js) ; rend les refus publiés [commande, raison, code]
function executer(monde, c) {
  const n = monde.evenements.length;
  monde.executeurs[c.type](monde, c);
  return monde.evenements.slice(n).filter(e => e.type === 'refus').map(e => [e.commande, e.raison, e.code]);
}
const publies = (monde, n, type) => monde.evenements.slice(n).filter(e => e.type === type);
// les rangs des sites occupés de `org` de type `type`
const sitesDeType = (org, type) => Array.from({ length: SITES_MAX }, (_, s) => s).filter(s => lireSite(org, s).occupe && lireSite(org, s).type === type);

// le disque nourri de l'acte II, deux nutriments (S et P), la Citerne au point d'appel tauxPerte comme dans un lieu à sites
function disque({ cellules = 200 } = {}) {
  return sceneDisqueNourri({ graine: 3, cellules, acte: 2, nutriments: 2, regles: { appels: { tauxPerte: tauxPerteCiterne } } });
}
// les n premières cellules du corps, hors des cœurs
function cellulesDe(monde, org, n) {
  const coeurs = new Set(org.etat.coeurs.map(h => h.cellule)), r = [];
  for (let a = 0; a < org.n && r.length < n; a++) if (!coeurs.has(org.liste[a])) r.push(org.liste[a]);
  return r;
}
// n fins de pouls d'un site de score `score` (sur le score de sa vocation éligible, ici ρ_src : Citerne)
function pouls(monde, org, s, n, nom = 'src', score = null) {
  for (let k = 0; k < n; k++) { if (score !== null) poserScore(org, s, nom, score); majSitesOrgane(monde, org); monde.tic += 60; }
}
// un site mûr fabriqué (maturité 10, cartes calculées par une fin de pouls)
function siteMur(monde, org, type, cellules, nom = 'src', score = 0.6) {
  const s = fabriquerSite(monde, org, { type, cellules, maturite: 9 });
  pouls(monde, org, s, 1, nom, score);
  assert.equal(lireSite(org, s).etat, ETATS_SITE.mur, 'site mûr');
  return s;
}
// un organe actif : site mûr, vœu, tissu organe posé sur toute l'empreinte, une fin de pouls
function organeActif(monde, org, type, carte, cellules, nom) {
  const s = siteMur(monde, org, type, cellules, nom);
  assert.deepEqual(executer(monde, { type: 'vouer', org: 1, site: s, carte }), []);
  for (const i of cellules) poserTypeTissu(monde, i, ORGANE);
  pouls(monde, org, s, 1, nom, 0.6);
  assert.equal(lireSite(org, s).etat, ETATS_SITE.actif, `${carte} actif`);
  return s;
}

// ---- point 1 : naissance d'un site sur une Fourche suivie depuis 300 tics, pas à 299 ----

function fourcheDessinee() {
  const d = mondeDessin(), c = [25, 30];
  for (let k = 0; k < 3; k++) {
    const a = 2 * Math.PI * k / 3 + 0.2, g = [Math.round(c[0] + 16 * Math.cos(a)), Math.round(c[1] + 16 * Math.sin(a))];
    grain(d, g[0], g[1]); veine(d, [c, g], 20, 1);
  }
  d.monde.etat.acte = 2;
  passer(d);
  const Pi = d.org.structPistes, n = d.org.structEtat[ET.E_NPISTES];
  let b = -1;
  for (let p = 0; p < n; p++) {
    const q = p * ET.NF;
    if (Pi[q + ET.P_TYPE] === FOURCHE && Pi[q + ET.P_CONFIRME] !== 0 && Pi[q + ET.P_LATENT] === 0 && Pi[q + ET.P_ETEINTE] === 0) b = q;
  }
  assert.ok(b >= 0, 'la Fourche dessinée est visible');
  return { ...d, b };
}

test('J3-53 (1) : un site naît sur une Fourche suivie depuis 300 tics, pas à 299 ; sans vocation ouverte, il ne naît pas', () => {
  assert.equal(AGE_SITE, 300);
  const d = fourcheDessinee(), { monde, org, b } = d, t0 = org.structPistes[b + ET.P_T0];
  // (les veines dessinées font aussi des Troncs, de la Citerne : leurs sites naissent à leur âge ; l'essai suit la Fourche)
  monde.tic = t0 + 299;
  let n = monde.evenements.length;
  majSitesOrgane(monde, org);
  assert.deepEqual(sitesDeType(org, FOURCHE), [], 'à 299 tics, aucun site sur la Fourche');
  assert.equal(publies(monde, n, 'siteNe').filter(e => e.typeStructure === FOURCHE).length, 0);
  monde.tic = t0 + 300; n = monde.evenements.length;
  majSitesOrgane(monde, org);
  const [r] = sitesDeType(org, FOURCHE), s = lireSite(org, r);
  assert.equal(sitesDeType(org, FOURCHE).length, 1, 'à 300 tics, un site sur la Fourche');
  assert.equal(s.piste, org.structPistes[b + ET.P_NUM], 'la piste du site est le numéro de la Fourche');
  assert.ok(s.cellules.length > 0 && s.cellules.every(i => monde.proprio[i] === 1), 'son empreinte est celle de la Fourche, au corps');
  assert.deepEqual(publies(monde, n, 'siteNe').filter(e => e.typeStructure === FOURCHE).map(e => [e.org, e.site, e.typeStructure]), [[1, r, FOURCHE]]);
  // une seconde fin de pouls ne refait pas le site
  monde.tic += 60; majSitesOrgane(monde, org);
  assert.deepEqual(sitesDeType(org, FOURCHE), [r], 'un seul site par piste');
  // Fourche : Cœur relais et Citerne ; aucune des deux ouverte (le lieu n'ouvre que le Sphincter) : pas de site
  const e = fourcheDessinee();
  e.monde.notions = ['sphincter'];
  e.monde.tic = e.org.structPistes[e.b + ET.P_T0] + 300;
  majSitesOrgane(e.monde, e.org);
  assert.deepEqual(sitesDeType(e.org, FOURCHE), [], 'Fourche sans vocation ouverte : aucun site');
  assert.deepEqual(sitesDeType(e.org, F.TYPES_STRUCTURE.tronc), [], 'ni sur un Tronc');
});

// (refondu au lot E4b, décision 98 a : ρ_src suit la définition de la conception et n'est plus la part de débit ; ρ_moy
// garde sa forme. Forme d'avant : « assert.ok(s.scores.src > 0 && s.scores.src <= 1, …) ; assert.ok(Math.abs(s.scores.moy
// − Math.min(1, s.scores.src / 0.25)) <= 1e-12, …) » ; ρ_src valait la part, si bien que ρ_moy se lisait sur lui. La part
// se calcule ici comme dans structures/scores.js : le plus fort débit d'une arête d'une cellule de l'empreinte, rapporté au
// débit puisé de la passe. La Fourche dessinée ne touche aucun gisement (ses grains sont à 16 cellules) : aucun flux n'y
// entre d'une cellule de gisement, et ρ_src, part du flux entrant qui vient des gisements, vaut 0 ; sa définition est
// essayée seule dans tests/organes-e4b.test.mjs.)
test('J3-53 (1, scores) : la passe des structures écrit ρ_src et ρ_moy du site de la Fourche, sans changer le corps ; ρ_moy = min(1 ; (3 − 1)/2)·min(1 ; part/0,25)', () => {
  const d = fourcheDessinee(), { monde, org, b } = d;
  monde.tic = org.structPistes[b + ET.P_T0] + 300;
  majSitesOrgane(monde, org);
  const m0 = monde.m.slice(), D0 = monde.D.slice();
  passer(d, 1);
  const s = lireSite(org, sitesDeType(org, FOURCHE)[0]);
  const touche = s.cellules.some(i => monde.gisement[i] !== 0 || Array.from({ length: 8 }, (_, dd) => i + monde.voisin[dd]).some(j => monde.gisement[j] !== 0));
  assert.equal(touche, false, 'la Fourche dessinée ne touche aucun gisement');
  assert.equal(s.scores.src, 0, 'ρ_src : aucun flux n\'y entre d\'un gisement');
  let best = 0;
  for (const i of s.cellules) for (let dd = 0; dd < 8; dd++) if (monde.proprio[i + monde.voisin[dd]] === 1) best = Math.max(best, debit(monde, arete(monde, i, dd)));
  const part = Math.min(1, best / d.X.flux[0]);
  assert.ok(part > 0, `part de débit ${part}`);
  assert.ok(Math.abs(s.scores.moy - Math.min(1, part / 0.25)) <= 1e-12, `ρ_moy ${s.scores.moy}, part ${part}`);
  assert.equal(s.scores.pont, 0, 'ρ_pont nul hors d\'un Pont, d\'une Charnière ou d\'un Isthme');
  assert.deepEqual(monde.m, m0, 'la passe n\'écrit pas la biomasse');
  assert.deepEqual(monde.D, D0, 'ni les veines');
});

// ---- point 2 : maturité ----

test('J3-53 (2) : +1 par pouls à score ≥ 0,5, −1 sinon, plancher 0, mûr à 10 (siteMur une fois) ; sous Nourrir d\'abord, elle ne baisse pas et les cellules visent mC 0,8', () => {
  const { monde, org } = disque(), cellules = cellulesDe(monde, org, 10);
  const s = fabriquerSite(monde, org, { type: FOURCHE, cellules });
  pouls(monde, org, s, 3, 'src', 0.6); assert.equal(lireSite(org, s).maturite, 3);
  pouls(monde, org, s, 2, 'src', 0.4999); assert.equal(lireSite(org, s).maturite, 1);
  pouls(monde, org, s, 3, 'src', 0.2); assert.equal(lireSite(org, s).maturite, 0, 'plancher 0');
  let n = monde.evenements.length;
  pouls(monde, org, s, 9, 'src', 0.5); assert.equal(lireSite(org, s).maturite, 9);
  assert.equal(lireSite(org, s).etat, ETATS_SITE.germe);
  assert.equal(publies(monde, n, 'siteMur').length, 0);
  pouls(monde, org, s, 1, 'src', 0.5);
  assert.equal(lireSite(org, s).maturite, 10); assert.equal(lireSite(org, s).etat, ETATS_SITE.mur);
  pouls(monde, org, s, 2, 'src', 0.9);
  assert.equal(lireSite(org, s).maturite, 10, 'au plus 10');
  assert.deepEqual(publies(monde, n, 'siteMur').map(e => [e.org, e.site]), [[1, s]], 'siteMur une fois');
  // Nourrir d'abord : un Appel de soin sur une cellule du site, 1 jeton
  pouls(monde, org, s, 5, 'src', 0.1); assert.equal(lireSite(org, s).maturite, 5);
  assert.equal(lireSite(org, s).etat, ETATS_SITE.germe, 'sous 10, le site n\'est plus mûr');
  const [x, y] = [cellules[3] % monde.L, (cellules[3] / monde.L) | 0], jetons = org.etat.jetons.filter(j => j.etat === PRIS).length;
  assert.deepEqual(executer(monde, { type: 'appeler', org: 1, x, y, typeAppel: 'soin' }), []);
  assert.equal(org.etat.jetons.filter(j => j.etat === PRIS).length, jetons + 1, 'le soin prend un jeton');
  assert.equal(lireSite(org, s).soin, true);
  pouls(monde, org, s, 4, 'src', 0.1);
  assert.equal(lireSite(org, s).maturite, 5, 'sous Nourrir d\'abord, la maturité ne baisse pas');
  pouls(monde, org, s, 1, 'src', 0.7);
  assert.equal(lireSite(org, s).maturite, 6, 'elle monte encore');
  // les cellules visent mC 0,8 ; le soin n'atteint jamais son épingle (le corps occupe la cible)
  for (let t = 0; t < 30; t++) avancer(monde);
  for (const i of cellules) if (monde.proprio[i] === 1) assert.ok(monde.cible[i] >= 0.8, `cellule ${i} : mC visée ${monde.cible[i]}`);
  const ep = org.etat.intentions.find(t => t.type === F.TYPES_EPINGLE.soin);
  assert.ok(ep !== undefined && ep.x === x && ep.y === y, 'l\'épingle de soin tient (jamais atteinte)');
  // rappeler la lève : le jeton est verrouillé, le site n'est plus soigné, la maturité baisse de nouveau
  assert.deepEqual(executer(monde, { type: 'rappeler', org: 1, epingle: ep.n }), []);
  assert.ok(org.etat.jetons.some(j => j.etat === VERROUILLE));
  assert.equal(lireSite(org, s).soin, false);
  pouls(monde, org, s, 1, 'src', 0.1);
  assert.equal(lireSite(org, s).maturite, 5);
});

test('J3-53 (2, refus du soin) : notion soin fermée à l\'acte I ; cible hors du corps : invalide', () => {
  const a = sceneDisqueNourri({ graine: 3, acte: 1, nutriments: 2 });
  const c = cellulesDe(a.monde, a.org, 1)[0];
  assert.deepEqual(executer(a.monde, { type: 'appeler', org: 1, x: c % a.monde.L, y: (c / a.monde.L) | 0, typeAppel: 'soin' }), [['appeler', 'notion fermée', 1]]);
  const { monde } = disque();
  let hors = -1; for (let i = 0; i < monde.N; i++) if (monde.proprio[i] === 0 && !monde.mur[i]) { hors = i; break; }
  assert.ok(hors < 0 || executer(monde, { type: 'appeler', org: 1, x: hors % monde.L, y: (hors / monde.L) | 0, typeAppel: 'soin' })[0][1] === 'invalide');
  const mur = monde.mur.indexOf(1);
  assert.deepEqual(executer(monde, { type: 'appeler', org: 1, x: mur % monde.L, y: (mur / monde.L) | 0, typeAppel: 'soin' }), [['appeler', 'mur', 5]]);
});

// ---- point 3 : cartes ----

test('J3-53 (3) : les 2 meilleurs scores éligibles ouverts, 3 si un score dépasse 0,9 ; une vocation fermée n\'apparaît pas', () => {
  const sc = new Float64Array(11), cartes = new Int32Array(3), valeurs = new Float64Array(3);
  sc[SCORES.src] = 0.6; sc[SCORES.jar] = 0.7;
  const V = VOCATIONS;
  // Delta : Bouche (ρ_src), Jardin (ρ_jar), Citerne (ρ_src) ; à égalité, le plus petit code d'abord (Citerne 1, Bouche 4)
  assert.equal(cartesDe([V.bouche, V.jardin, V.citerne], sc, cartes, valeurs), 2);
  assert.deepEqual([...cartes.subarray(0, 2)], [V.jardin, V.citerne]);
  assert.deepEqual([...valeurs.subarray(0, 2)], [0.7, 0.6]);
  sc[SCORES.jar] = 0.9;
  assert.equal(cartesDe([V.bouche, V.jardin, V.citerne], sc, cartes, valeurs), 2, '0,9 ne dépasse pas 0,9');
  sc[SCORES.jar] = 0.91;
  assert.equal(cartesDe([V.bouche, V.jardin, V.citerne], sc, cartes, valeurs), 3);
  assert.deepEqual([...cartes], [V.jardin, V.citerne, V.bouche]);
  assert.equal(cartesDe([V.citerne], sc, cartes, valeurs), 1, 'une seule vocation éligible ouverte : une carte');
  // dans le monde : un Delta mûr offre la Citerne et la Bouche (Jardin n'est pas une notion connue des règles)
  // (refondu au lot E4b, qui livre la Bouche ; forme d'avant : « notionOuverte(monde, 'bouche') false ; … cartes
  // ['citerne'] », la Bouche n'étant pas connue au lot E4)
  const { monde, org } = disque();
  assert.equal(notionOuverte(monde, 'bouche'), true); assert.equal(notionOuverte(monde, 'jardin'), false);
  const s = siteMur(monde, org, DELTA, cellulesDe(monde, org, 8), 'src', 0.95);
  assert.deepEqual(lireSite(org, s).cartes, ['citerne', 'bouche']);
  assert.equal(lireSite(org, s).troisieme, false);
  // la Citerne fermée par le lieu : le site n'offre plus rien
  monde.notions = ['soin', 'sphincter'];
  pouls(monde, org, s, 1, 'src', 0.95);
  assert.deepEqual(lireSite(org, s).cartes, []);
});

// ---- point 4 : vouer ----

test('J3-53 (4) : vouer sur un site pas mûr : « site pas mûr » (31) ; sur un site verrouillé : « verrou » (6) ; codes de trame', () => {
  assert.equal(RAISONS['site pas mûr'], 31); assert.equal(F.RAISONS.sitePasMur, 31);
  assert.equal(COMMANDES.vouer, 16); assert.equal(COMMANDES.fermer, 17); assert.equal(COMMANDES.ouvrir, 18);
  const { monde, org } = disque(), cellules = cellulesDe(monde, org, 10);
  const s = fabriquerSite(monde, org, { type: FOURCHE, cellules, maturite: 4 });
  const avant = empreinteMonde(monde);
  assert.deepEqual(executer(monde, { type: 'vouer', org: 1, site: s, carte: 'citerne' }), [['vouer', 'site pas mûr', 31]]);
  assert.equal(empreinteMonde(monde), avant, 'refus : rien ne change');
  pouls(monde, org, s, 6, 'src', 0.8);
  assert.equal(lireSite(org, s).etat, ETATS_SITE.mur);
  // une carte qui n'est pas au site, un site inconnu : invalide
  assert.deepEqual(executer(monde, { type: 'vouer', org: 1, site: s, carte: 'sphincter' }), [['vouer', 'invalide', 5]]);
  assert.deepEqual(executer(monde, { type: 'vouer', org: 1, site: SITES_MAX, carte: 'citerne' }), [['vouer', 'invalide', 5]]);
  assert.deepEqual(executer(monde, { type: 'vouer', org: 1, site: s + 1, carte: 'citerne' }), [['vouer', 'invalide', 5]]);
  const n = monde.evenements.length;
  assert.deepEqual(executer(monde, { type: 'vouer', org: 1, site: s, carte: 'citerne' }), []);
  assert.deepEqual(publies(monde, n, 'voeu').map(e => [e.org, e.site, e.vocation]), [[1, s, VOCATIONS.citerne]]);
  const L = lireSite(org, s);
  assert.equal(L.vocation, 'citerne'); assert.equal(L.etat, ETATS_SITE.construction);
  assert.equal(L.finVerrou, monde.tic + 300, 'verrouillé 5 pouls');
  for (const i of cellules) assert.equal(monde.typeCible[i], ORGANE, `cellule ${i} : typeCible organe`);
  assert.deepEqual(executer(monde, { type: 'vouer', org: 1, site: s, carte: 'citerne' }), [['vouer', 'verrou', 6]]);
  // notion : vouer est ouvert dès qu'une vocation l'est ; fermé sinon (acte I)
  const a = sceneDisqueNourri({ graine: 3, acte: 1, nutriments: 2 });
  assert.deepEqual(executer(a.monde, { type: 'vouer', org: 1, site: 0, carte: 'citerne' }), [['vouer', 'notion fermée', 1]]);
  monde.notions = ['soin'];
  assert.deepEqual(executer(monde, { type: 'vouer', org: 1, site: s, carte: 'citerne' }), [['vouer', 'notion fermée', 1]]);
});

// ---- point 5 : construction, actif, étiolé ----

test('J3-53 (5) : actif à 80 % construit, pas à 79 % ; étiolé après 5 pouls sous 0,3, et il n\'agit plus au tic suivant', () => {
  const { monde, org } = disque(), cellules = cellulesDe(monde, org, 100);
  assert.equal(cellules.length, 100);
  const s = siteMur(monde, org, FOURCHE, cellules);
  assert.deepEqual(executer(monde, { type: 'vouer', org: 1, site: s, carte: 'citerne' }), []);
  for (const i of cellules.slice(0, 79)) poserTypeTissu(monde, i, ORGANE);
  let n = monde.evenements.length;
  pouls(monde, org, s, 1, 'src', 0.6);
  assert.equal(lireSite(org, s).construit, 790);
  assert.equal(lireSite(org, s).etat, ETATS_SITE.construction, '79 % : en construction');
  assert.equal(perteCellule(monde, 1, cellules[0]), org.P.perte[1], 'en construction, la Citerne n\'agit pas');
  poserTypeTissu(monde, cellules[79], ORGANE);
  pouls(monde, org, s, 1, 'src', 0.6);
  assert.equal(lireSite(org, s).construit, 800);
  assert.equal(lireSite(org, s).etat, ETATS_SITE.actif, '80 % : actif');
  assert.deepEqual(publies(monde, n, 'organeActif').map(e => [e.org, e.site]), [[1, s]]);
  assert.equal(perteCellule(monde, 1, cellules[0]), PERTE_CITERNE);
  // 4 pouls sous 0,3 : encore actif ; un pouls à 0,3 remet le compte à zéro ; puis 5 de suite : étiolé
  n = monde.evenements.length;
  pouls(monde, org, s, 4, 'src', 0.29);
  pouls(monde, org, s, 1, 'src', 0.3);
  pouls(monde, org, s, 4, 'src', 0.29);
  assert.equal(lireSite(org, s).etat, ETATS_SITE.actif);
  pouls(monde, org, s, 1, 'src', 0.29);
  assert.equal(lireSite(org, s).etat, ETATS_SITE.etiole);
  assert.deepEqual(publies(monde, n, 'organeEtiole').map(e => [e.org, e.site]), [[1, s]]);
  assert.equal(perteCellule(monde, 1, cellules[0]), org.P.perte[1], 'étiolé, il n\'agit plus');
  avancer(monde);
  assert.equal(perteCellule(monde, 1, cellules[0]), org.P.perte[1]);
});

// ---- point 6 : Citerne ----

test('J3-53 (6) : Citerne — perte de P 0,0085 dans ses cellules (0,0174 ailleurs, et le S inchangé)', () => {
  assert.equal(PERTE_CITERNE, 0.0085);
  const { monde, org } = disque(), cellules = cellulesDe(monde, org, 12);
  organeActif(monde, org, FOURCHE, 'citerne', cellules, 'src');
  const autre = cellulesDe(monde, org, 40).find(i => !cellules.includes(i));
  for (const i of cellules) { assert.equal(perteCellule(monde, 1, i), 0.0085); assert.equal(perteCellule(monde, 0, i), org.P.perte[0]); }
  assert.equal(org.P.perte[1], 0.0174);
  assert.equal(perteCellule(monde, 1, autre), 0.0174);
});

test('J3-53 (6) : Citerne mordue — une cellule qui perd Δm au contact perd en plus la moitié de son stock, partagée comme la Morsure ; matière exacte', () => {
  // deux scènes jumelles ; dans la seconde, les cellules de l'organisme 1 au contact de l'organisme 2 sont une Citerne active
  const a = sceneContact({ graine: 1 }), b = sceneContact({ graine: 1 });
  const fini = m => m.tic >= 300 && m.tic % 10 === 1;
  while (!fini(a.monde)) { avancer(a.monde); avancer(b.monde); }
  assert.equal(empreinteMonde(a.monde), empreinteMonde(b.monde));
  const { monde, orgs } = b, o1 = orgs[0], L = monde.L, front = [];
  for (let c = 0; c < o1.n && front.length < 120; c++) {
    const i = o1.liste[c];
    for (let d = 0; d < 8; d++) if (monde.proprio[i + monde.voisin[d]] === 2) { front.push(i); break; }
  }
  assert.ok(front.length > 0, 'un front entre les deux corps');
  // (refondu au lot E4b, décision 98 h : un organe n'agit que sur le tissu organe de son site ; le front est posé en tissu
  // organe dans les deux jumeaux. Forme d'avant : le site fabriqué sur le front laissé au tissu ordinaire.)
  for (const i of front) { poserTypeTissu(monde, i, ORGANE); poserTypeTissu(a.monde, i, ORGANE); }
  const s = fabriquerSite(monde, o1, { type: FOURCHE, cellules: front, maturite: 10, vocation: 'citerne', etat: ETATS_SITE.actif });
  assert.equal(lireSite(o1, s).etat, ETATS_SITE.actif);
  const M0 = [matiere(monde, 0)], ced0 = o1.etatJ2.contact.cede[0], cedA0 = a.orgs[0].etatJ2.contact.cede[0];
  // (refondu au lot E4c, décision 100 c : la capacité d'une cellule de Citerne active est × 4, φ ÷ 4, et le stock se lit
  // C·facteurC·φ ; facteurC vaut 1 hors Citerne, donc dans le jumeau a. Forme d'avant : les deux stocks sans facteurC,
  // « (o1.P.capacite[0] * monde.m[i] + o1.P.capaciteVeine[0] * monde.vol[i]) * monde.phi[0][i] ».)
  const stockA = i => (o1.P.capacite[0] * a.monde.m[i] + o1.P.capaciteVeine[0] * a.monde.vol[i]) * a.monde.facteurC[i] * a.monde.phi[0][i];
  const stockB = i => (o1.P.capacite[0] * monde.m[i] + o1.P.capaciteVeine[0] * monde.vol[i]) * monde.facteurC[i] * monde.phi[0][i];
  const mA = a.monde.m.slice();
  etapeContacts(a.monde); etapeContacts(monde);
  let mordues = 0, moitie = 0;
  for (const i of front) {
    if (!(a.monde.m[i] < mA[i])) { assert.ok(Math.abs(stockB(i) - stockA(i)) <= 1e-12 * (1 + stockA(i)), `cellule ${i} non mordue : stock inchangé`); continue; }
    mordues++;
    assert.ok(Math.abs(stockB(i) - 0.5 * stockA(i)) <= 1e-12 * (1 + stockA(i)), `cellule ${i} mordue : la moitié du stock (${stockB(i)} contre ${stockA(i)})`);
    moitie += 0.5 * stockA(i);
  }
  assert.ok(mordues > 0, 'des cellules de la Citerne sont mordues à ce pas');
  const cedeA = a.orgs[0].etatJ2.contact.cede[0] - cedA0, cedeB = o1.etatJ2.contact.cede[0] - ced0;
  assert.ok(Math.abs(cedeB - cedeA - moitie) <= 1e-9 * (1 + cedeB), `cédé : ${cedeB} = ${cedeA} + ${moitie}`);
  assert.ok(Math.abs(matiere(monde, 0) - M0[0]) <= 1e-12 * M0[0], 'matière exacte');
});

// ---- point 7 : Sphincter ----

// g de chaque arête du dernier système de transport, rapporté à D·(1/longueur) : le facteur du Sphincter, par paire de cellules
function facteursAretes(monde, org) {
  transporter(monde);
  const T = monde.travail, r = new Map();
  for (let n = 0; n < T.nE; n++) {
    const i = org.liste[T.ea[n]], j = org.liste[T.eb[n]];
    let e = -1; for (let k = 0; k < 4; k++) if (i + monde.voisin[2 * k] === j) e = 4 * i + k;
    r.set(`${i}-${j}`, T.eg[n] / (monde.D[e] * monde.inverseLongueur[e]));
  }
  return r;
}

test('J3-53 (7) : Sphincter fermé, g des arêtes du site = 0,025 fois leur g ouvert ; deux bascules à moins de 60 tics : « verrou »', () => {
  assert.equal(FACTEUR_FERME, 0.02); assert.equal(FACTEUR_OUVERT, 0.8);
  const { monde, org } = disque(), cellules = cellulesDe(monde, org, 12), dans = new Set(cellules);
  const s = organeActif(monde, org, PONT, 'sphincter', cellules, 'pont');
  assert.equal(lireSite(org, s).ferme, false);
  const ouvert = facteursAretes(monde, org);
  let n = monde.evenements.length;
  assert.deepEqual(executer(monde, { type: 'fermer', org: 1, site: s }), []);
  assert.deepEqual(publies(monde, n, 'sphincter').map(e => [e.org, e.site, e.ferme]), [[1, s, 1]]);
  assert.equal(lireSite(org, s).ferme, true);
  const ferme = facteursAretes(monde, org);
  let touchent = 0, autres = 0;
  for (const [cle, f] of ferme) {
    const [i, j] = cle.split('-').map(Number), touche = dans.has(i) || dans.has(j);
    if (touche) { touchent++; assert.ok(Math.abs(f / ouvert.get(cle) - 0.025) <= 1e-12, `${cle} : ${f} contre ${ouvert.get(cle)}`); assert.ok(Math.abs(f - 0.02) <= 1e-12); }
    else { autres++; assert.equal(f, ouvert.get(cle)); assert.ok(Math.abs(f - 1) <= 1e-12); }
  }
  assert.ok(touchent > 0 && autres > 0, `${touchent} arêtes du site, ${autres} autres`);
  // une seconde bascule 59 tics après : verrou ; à 60 tics : servie
  monde.tic += 59;
  assert.deepEqual(executer(monde, { type: 'ouvrir', org: 1, site: s }), [['ouvrir', 'verrou', 6]]);
  monde.tic += 1; n = monde.evenements.length;
  assert.deepEqual(executer(monde, { type: 'ouvrir', org: 1, site: s }), []);
  assert.deepEqual(publies(monde, n, 'sphincter').map(e => [e.site, e.ferme]), [[s, 0]]);
  assert.deepEqual(facteursAretes(monde, org), ouvert, 'rouvert, les g reviennent');
  // fermer un site qui n'est pas un Sphincter actif : invalide ; fermer un Sphincter ouvert déjà ouvert : rien à refuser
  const c = fabriquerSite(monde, org, { type: FOURCHE, cellules: cellulesDe(monde, org, 30).slice(20) });
  assert.deepEqual(executer(monde, { type: 'fermer', org: 1, site: c }), [['fermer', 'invalide', 5]]);
  const a = sceneDisqueNourri({ graine: 3, acte: 1, nutriments: 2 });
  assert.deepEqual(executer(a.monde, { type: 'fermer', org: 1, site: 0 }), [['fermer', 'notion fermée', 1]]);
});

// ---- matière, déterminisme, instantané pendant l'effet ----

test('J3-53 (organes livrés) : Citerne et Sphincter fermé — matière exacte par nutriment sur 600 tics ; un instantané pris pendant l\'effet se rejoue à l\'identique', () => {
  const faire = () => {
    const { monde, org } = disque(), toutes = cellulesDe(monde, org, 60);
    organeActif(monde, org, FOURCHE, 'citerne', toutes.slice(0, 20), 'src');
    const p = organeActif(monde, org, PONT, 'sphincter', toutes.slice(30, 44), 'pont');
    assert.deepEqual(executer(monde, { type: 'fermer', org: 1, site: p }), []);
    return { monde, org };
  };
  const { monde } = faire(), M0 = [matiere(monde, 0), matiere(monde, 1)];
  let photo = null;
  for (let t = 0; t < 600; t++) {
    avancer(monde);
    for (let k = 0; k < 2; k++) assert.ok(Math.abs(matiere(monde, k) - M0[k]) <= 1e-12 * M0[k], `tic ${monde.tic}, k ${k} : matière`);
    if (t === 237) photo = JSON.parse(JSON.stringify(instantane(monde)));
  }
  // déterminisme : la même partie rejouée donne la même empreinte
  const b = faire();
  for (let t = 0; t < 600; t++) avancer(b.monde);
  assert.equal(empreinteMonde(b.monde), empreinteMonde(monde));
  // l'instantané du tic 238, restauré dans un autre monde, rejoue la suite à l'identique (sites, facteurs, pertes)
  const c = disque();
  restaurer(c.monde, photo);
  const d = faire();
  for (let t = 0; t < 238; t++) avancer(d.monde);
  assert.equal(empreinteMonde(c.monde), empreinteMonde(d.monde), 'empreinte à la reprise');
  for (let t = 0; t < 120; t++) {
    avancer(c.monde); avancer(d.monde);
    if (t % 10 === 9) assert.equal(empreinteMonde(c.monde), empreinteMonde(d.monde), `tic ${c.monde.tic}`);
  }
  assert.deepEqual(lireSite(c.monde.organismes[1], 1), lireSite(d.monde.organismes[1], 1));
});

// ---- champ 41 de la trame ----

test('J3-53 (champ 41) : la ligne d\'un site (piste, type, x, y, maturité, vocation, état, construit ‰, cartes, scores × 1 000, fin du verrou, drapeaux) ; −1 en colonne piste des lignes vides', () => {
  const d = fourcheDessinee(), { monde, org, b } = d;
  monde.tic = org.structPistes[b + ET.P_T0] + 300;
  majSitesOrgane(monde, org);
  const f = sitesDeType(org, FOURCHE)[0], occupes = Array.from({ length: SITES_MAX }, (_, s) => s).filter(s => lireSite(org, s).occupe);
  poserScore(org, f, 'src', 0.95); majSitesOrgane(monde, org);
  const tampon = new ArrayBuffer(F.tailleTrame(monde.L, monde.H)), E = creerEcrivain(monde, [tampon]);
  monde.tic++; ecrireTrame(E, 0);
  const v = E.places[0].sitesOrgane, s = lireSite(org, f);
  assert.equal(v.length, 32 * 16);
  assert.deepEqual([...v.subarray(16 * f, 16 * f + 16)], [s.piste, FOURCHE, s.x, s.y, 1, 0, 0, 0, VOCATIONS.citerne, 0, 0, 950, 0, 0, -1, 0]);
  for (let r = 0; r < 32; r++) if (!occupes.includes(r)) assert.deepEqual([...v.subarray(16 * r, 16 * r + 16)], [-1, ...new Array(15).fill(0)], `ligne ${r}`);
  for (const r of occupes) assert.equal(v[16 * r], lireSite(org, r).piste, `ligne ${r} : sa piste`);
});

// Lot E3, décision 120 (f) : la logique refuse aussi une carte dont la notion est fermée (l'écran et l'automate demandent
// déjà la notion de la carte, lot I3b). Raison publiée : « notion fermée » (1), celle de toute notion fermée (Choix du lot
// E3, au directeur : la décision écrit « refus 29 », le code de « greffe exclue »).
test('E3, décision 120 (f) : vouer une carte présente au site dont la notion est fermée (vouer restant ouvert) : « notion fermée » (1), état intact', () => {
  const { monde, org } = disque(), cellules = cellulesDe(monde, org, 10);
  const s = siteMur(monde, org, FOURCHE, cellules);
  assert.ok(lireSite(org, s).cartes.includes('citerne'), 'la Citerne est une carte du site');
  monde.notions = ['sphincter'];   // vouer reste ouvert (une vocation l'est), la Citerne est fermée
  assert.equal(notionOuverte(monde, 'vouer'), true);
  const avant = empreinteMonde(monde);
  assert.deepEqual(executer(monde, { type: 'vouer', org: 1, site: s, carte: 'citerne' }), [['vouer', 'notion fermée', 1]]);
  assert.equal(lireSite(org, s).etat, ETATS_SITE.mur, 'le site reste mûr');
  monde.notions = null;
  assert.deepEqual(executer(monde, { type: 'vouer', org: 1, site: s, carte: 'citerne' }), [], 'la notion ouverte : accepté');
  assert.notEqual(empreinteMonde(monde), avant);
});
