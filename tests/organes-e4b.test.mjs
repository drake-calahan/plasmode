// J3-53 Sites, vocations et organes (cahier du jalon 3, partie 3 § 2.8 ; § 31 du modèle), suite du lot E4b (décision 98
// du cahier, § 0.17) : les corrections des mineurs de contre-e4.md et la lecture de ρ_src de la conception.
// - 98 (a) : ρ_src suit la définition de la conception (révision 3, l. 396 : « Part du flux entrant du site qui vient des
//   gisements ») ; ρ_pont et ρ_moy gardent leur forme (part du plus fort débit d'une arête du site dans le débit puisé).
// - 98 (g), m1 : le plancher mC 0,8 ne vaut que sous Nourrir d'abord (lettre de J3-53 (2)), essayé sur des cellules qui
//   visent moins de 0,8 sans soin ; un organe actif sans soin n'a pas de plancher.
// - 98 (h), m3 : un organe n'agit que sur les cellules de tissu organe de son site (§ 31 du modèle).
// - 98 (i), m2 : le facteur du Sphincter vaut aussi dans les veines, g × min(fG_i, fG_j) (§ 9 du modèle).
// - 98 (j), m4 : la perte de P de la Citerne suit la notion ouverte, pas seulement le point d'appel posé par chargerLieu.
// Plus bas : la Citerne fu × 1,2 et le point 9 de J3-53 pour la Bouche (absorption × 1,5, fu × 1,3, paroi × 0,7).

import test from 'node:test';
import assert from 'node:assert/strict';
import { avancer, instantane, restaurer, matiere, empreinteMonde } from '../src/logique/monde.js';
import { sceneDisqueNourri, sceneReference, sceneContact } from '../src/logique/scenes.js';
import { etapeContacts } from '../src/logique/contact.js';
import { notionOuverte } from '../src/logique/commandes.js';
import { poserTypeTissu, perteCellule } from '../src/logique/tissu.js';
import { transporter } from '../src/logique/transport.js';
import { adapterVeines } from '../src/logique/veines.js';
import * as F from '../src/logique/trame-format.js';
import { majSitesOrgane, fabriquerSite, lireSite, poserScore, ETATS_SITE } from '../src/logique/organes/sites-organe.js';
import { PERTE_CITERNE } from '../src/logique/organes/organes.js';
import { rhoSource } from '../src/logique/structures/scores.js';
import { mondeDessin, grain, tissu, poserArete, passer } from './aides-structures.mjs';

const FOURCHE = F.TYPES_STRUCTURE.fourche, PONT = F.TYPES_STRUCTURE.pont, TRONC = F.TYPES_STRUCTURE.tronc;
const ORGANE = 1;

function executer(monde, c) {
  const n = monde.evenements.length;
  monde.executeurs[c.type](monde, c);
  return monde.evenements.slice(n).filter(e => e.type === 'refus').map(e => [e.commande, e.raison, e.code]);
}
// le disque nourri de l'acte II, deux nutriments ; `appel` : la Citerne passée au point d'appel tauxPerte, comme le
// faisait chargerLieu (lot E4) ; sans lui, le monde a toutes ses notions ouvertes (monde.notions null)
function disque() { return sceneDisqueNourri({ graine: 3, cellules: 200, acte: 2, nutriments: 2 }); }
function cellulesDe(monde, org, n) {
  const coeurs = new Set(org.etat.coeurs.map(h => h.cellule)), r = [];
  for (let a = 0; a < org.n && r.length < n; a++) if (!coeurs.has(org.liste[a])) r.push(org.liste[a]);
  return r;
}
function pouls(monde, org, s, n, nom, score) { for (let k = 0; k < n; k++) { poserScore(org, s, nom, score); majSitesOrgane(monde, org); monde.tic += 60; } }
// un organe actif sur `cellules` ; le tissu organe posé sur `organes` (toutes les cellules par défaut)
function organeActif(monde, org, type, carte, cellules, nom, organes = cellules) {
  const s = fabriquerSite(monde, org, { type, cellules, maturite: 9 });
  pouls(monde, org, s, 1, nom, 0.6);
  assert.equal(lireSite(org, s).etat, ETATS_SITE.mur);
  assert.deepEqual(executer(monde, { type: 'vouer', org: 1, site: s, carte }), []);
  for (const i of organes) poserTypeTissu(monde, i, ORGANE);
  // (le site est actif à 80 % construit : l'essai pose le tissu organe sur assez de cellules, puis le reste revient à
  // l'ordinaire si `organes` n'en couvre qu'une part)
  if (organes.length < 0.8 * cellules.length) { for (const i of cellules) poserTypeTissu(monde, i, ORGANE); pouls(monde, org, s, 1, nom, 0.6); for (const i of cellules) if (!organes.includes(i)) poserTypeTissu(monde, i, 0); }
  pouls(monde, org, s, 1, nom, 0.6);
  assert.equal(lireSite(org, s).etat, ETATS_SITE.actif, `${carte} actif`);
  return s;
}

// ---- 98 (g), m1 : le plancher mC 0,8 sous Nourrir d'abord seulement ----

test('J3-53 (2, plancher ; décision 98 g, m1) : sous Nourrir d\'abord, des cellules qui visent moins de 0,8 sans soin visent 0,8 ; un organe actif sans soin n\'a pas de plancher', () => {
  // la scène de référence à l'acte II (graine 7), au tic 1 200 : huit cellules qui visent moins de 0,5 (sonde 3 de
  // contre-e4.md) ; un instantané, rejoué en trois jumeaux
  const { monde: m0, org: o0 } = sceneReference({ graine: 7 });
  m0.etat.acte = 2;
  while (m0.tic < 1200) avancer(m0);
  const coeurs = new Set(o0.etat.coeurs.map(h => h.cellule)), cel = [];
  for (let a = 0; a < o0.n && cel.length < 8; a++) { const i = o0.liste[a]; if (!coeurs.has(i) && m0.cible[i] < 0.5) cel.push(i); }
  assert.equal(cel.length, 8, 'huit cellules qui visent moins de 0,5');
  const photo = JSON.stringify(instantane(m0));
  const jumeau = (faire) => {
    const { monde, org } = sceneReference({ graine: 7 });
    restaurer(monde, JSON.parse(photo));
    faire(monde, org);
    for (let t = 0; t < 30; t++) avancer(monde);
    return { monde, org, cibles: cel.map(i => (monde.proprio[i] === 1 ? monde.cible[i] : -1)) };
  };
  // témoin : le tissu organe posé, sans site
  const T = jumeau((monde) => { for (const i of cel) poserTypeTissu(monde, i, ORGANE); });
  assert.ok(T.cibles.some(c => c >= 0 && c < 0.8), `sans soin, des cellules visent moins de 0,8 (${T.cibles.map(c => c.toFixed(3))})`);
  // Nourrir d'abord : un Appel de soin sur une cellule du site
  const S = jumeau((monde, org) => {
    fabriquerSite(monde, org, { type: FOURCHE, cellules: cel });
    assert.deepEqual(executer(monde, { type: 'appeler', org: 1, x: cel[0] % monde.L, y: (cel[0] / monde.L) | 0, typeAppel: 'soin' }), []);
  });
  for (const [k, c] of S.cibles.entries()) if (c >= 0) assert.ok(c >= 0.8, `sous Nourrir d'abord, cellule ${cel[k]} : mC visée ${c}`);
  assert.ok(S.cibles.filter(c => c >= 0).length >= 4, 'des cellules du site vivent encore');
  // un organe actif (Citerne, tissu organe posé), sans soin : aucun plancher ; les cellules qui visent moins de 0,8 dans
  // le témoin le visent encore (refondu au lot E4b, quand la Citerne a reçu fu × 1,2, qui change un peu les cibles ;
  // forme d'avant : « assert.deepEqual(A.cibles, T.cibles) », les cibles du témoin au bit près)
  const A = jumeau((monde, org) => {
    for (const i of cel) poserTypeTissu(monde, i, ORGANE);
    fabriquerSite(monde, org, { type: TRONC, cellules: cel, maturite: 10, vocation: 'citerne', etat: ETATS_SITE.actif });
  });
  let sous = 0;
  for (const [k, c] of T.cibles.entries()) if (c >= 0 && c < 0.75 && A.cibles[k] >= 0) { sous++; assert.ok(A.cibles[k] < 0.8, `organe actif sans soin, cellule ${cel[k]} : mC visée ${A.cibles[k]} (témoin ${c})`); }
  assert.ok(sous >= 4, `${sous} cellules sous 0,75 dans le témoin`);
});

// ---- 98 (h), m3 : un organe n'agit que sur le tissu organe de son site ----

test('J3-53 (6, 7 ; décision 98 h, m3) : la Citerne et le Sphincter n\'agissent que sur les cellules de tissu organe de leur site', () => {
  const { monde, org } = disque(), toutes = cellulesDe(monde, org, 60);
  // une Citerne de 10 cellules dont 8 de tissu organe ; deux restent ordinaires (type 0)
  const ci = toutes.slice(0, 10), ciOrg = ci.slice(0, 8), ciOrd = ci.slice(8);
  organeActif(monde, org, FOURCHE, 'citerne', ci, 'src', ciOrg);
  for (const i of ciOrg) assert.equal(perteCellule(monde, 1, i), PERTE_CITERNE, `cellule ${i} de tissu organe`);
  for (const i of ciOrd) { assert.equal(monde.typeTissu[i], 0); assert.equal(perteCellule(monde, 1, i), org.P.perte[1], `cellule ${i} ordinaire : la perte de l'organisme`); }
  // un Sphincter fermé de 10 cellules dont 8 de tissu organe : le facteur des cellules ordinaires reste 1
  const sp = toutes.slice(30, 40), spOrg = sp.slice(0, 8), spOrd = sp.slice(8);
  const s = organeActif(monde, org, PONT, 'sphincter', sp, 'pont', spOrg);
  assert.deepEqual(executer(monde, { type: 'fermer', org: 1, site: s }), []);
  const fG = monde.travail.organes.facteurG;
  for (const i of spOrg) assert.equal(fG[i], 0.02);
  for (const i of spOrd) assert.equal(fG[i], 1, `cellule ${i} ordinaire du Sphincter : facteur 1`);
});

// ---- 98 (i), m2 : le facteur du Sphincter dans les veines ----

test('J3-53 (7, veines ; décision 98 i, m2) : Sphincter fermé, le débit des veines des arêtes du site vaut 0,025 fois celui du Sphincter ouvert, aux mêmes concentrations', () => {
  const faire = ferme => {
    const { monde, org } = disque(), cel = cellulesDe(monde, org, 12);
    const s = organeActif(monde, org, PONT, 'sphincter', cel, 'pont');
    if (ferme) assert.deepEqual(executer(monde, { type: 'fermer', org: 1, site: s }), []);
    return { monde, org, dans: new Set(cel) };
  };
  const A = faire(true), B = faire(false);
  // un transport sur chacun (les tableaux de travail), puis les concentrations de fin de A données à B : les veines des
  // deux lisent les mêmes φ, les mêmes D ; seul le facteur des Sphincters diffère
  transporter(A.monde); transporter(B.monde);
  for (let k = 0; k < A.monde.K; k++) B.monde.travail.phiFin[k].set(A.monde.travail.phiFin[k]);
  B.monde.D.set(A.monde.D);
  adapterVeines(A.monde); adapterVeines(B.monde);
  let site = 0, autres = 0;
  for (let a = 0; a < A.org.n; a++) {
    const i = A.org.liste[a];
    for (let k = 0; k < 4; k++) {
      const j = i + A.monde.voisin[2 * k], e = 4 * i + k;
      if (A.monde.proprio[j] !== 1 || !(B.monde.Q[e] > 1e-9)) continue;
      if (A.dans.has(i) || A.dans.has(j)) { site++; assert.ok(Math.abs(A.monde.Q[e] / B.monde.Q[e] - 0.025) <= 1e-9, `arête ${i}-${j} : ${A.monde.Q[e]} contre ${B.monde.Q[e]}`); }
      else { autres++; assert.ok(Math.abs(A.monde.Q[e] / B.monde.Q[e] - 1) <= 1e-12, `arête ${i}-${j} hors du site`); }
    }
  }
  assert.ok(site > 0 && autres > 0, `${site} arêtes du site, ${autres} autres`);
});

// ---- 98 (j), m4 : la Citerne suit la notion ouverte ----

test('J3-53 (6, notion ; décision 98 j, m4) : dans un monde aux notions toutes ouvertes, sans point d\'appel posé, la Citerne active perd 0,0085 de P et le périssable baisse', () => {
  const faire = actif => {
    const { monde, org } = disque(), cel = cellulesDe(monde, org, 40);
    assert.equal(monde.notions, null, 'toutes les notions ouvertes');
    for (const i of cel) poserTypeTissu(monde, i, ORGANE);
    fabriquerSite(monde, org, { type: FOURCHE, cellules: cel, maturite: 10, vocation: 'citerne', etat: actif ? ETATS_SITE.actif : ETATS_SITE.construction });
    return { monde, org, cel };
  };
  const A = faire(true), B = faire(false);
  for (const i of A.cel) assert.equal(perteCellule(A.monde, 1, i), PERTE_CITERNE, `cellule ${i} de la Citerne active`);
  for (const i of B.cel) assert.equal(perteCellule(B.monde, 1, i), 0.0174, `cellule ${i} en construction`);
  const p0 = [A.org.etat.cumul.perissable[1], B.org.etat.cumul.perissable[1]];
  for (let t = 0; t < 60; t++) { avancer(A.monde); avancer(B.monde); }
  const pA = A.org.etat.cumul.perissable[1] - p0[0], pB = B.org.etat.cumul.perissable[1] - p0[1];
  assert.ok(pA < pB, `périssable de P sur 60 tics : ${pA} avec la Citerne contre ${pB} sans`);
});

// ---- 98 (a) : ρ_src, part du flux entrant du site qui vient des gisements ----

test('J3-53 (scores ; décision 98 a) : ρ_src = flux entrant des cellules de gisement / flux entrant total, sur les cellules du site hors gisement ; les sorties ne comptent pas', () => {
  // une rangée de cellules y = 30, x = 8 à 30, et un gisement de rayon 2 en (10, 30) : les cellules x ≤ 12 de la rangée
  // sont sur le gisement
  const d = mondeDessin(), { monde, org } = d;
  tissu(d, 8, 30, 30, 30);
  grain(d, 10, 30, 2);
  const c = x => 30 * monde.L + x;
  assert.ok(monde.gisement[c(12)] !== 0 && monde.gisement[c(13)] === 0);
  // le site : x = 11 à 18 (11 et 12 sur le gisement, receveuses 13 à 18)
  const cel = []; for (let x = 11; x <= 18; x++) cel.push(c(x));
  const s = fabriquerSite(monde, org, { type: TRONC, cellules: cel });
  // entrant : 3 du gisement (12 → 13), 1 de l'ordinaire (19 → 18) ; interne au site : 13 → 14 (ne compte pas)
  poserArete(d, c(12), c(13), 40, 0); poserArete(d, c(19), c(18), 40, 0); poserArete(d, c(13), c(14), 40, 0);
  const flux = (a, b, q) => { const L = monde.L, dx = b % L - a % L; const e = dx === 1 ? 4 * a : 4 * b; monde.Qm[0][e] = dx === 1 ? q : -q; };
  flux(c(12), c(13), 3); flux(c(19), c(18), 1); flux(c(13), c(14), 5);
  assert.ok(Math.abs(rhoSource(monde, org, s) - 0.75) <= 1e-12, `ρ_src ${rhoSource(monde, org, s)}`);
  // le flux de 19 vers 18 renversé (une sortie) : il ne compte plus, tout l'entrant vient du gisement
  flux(c(19), c(18), -1);
  assert.equal(rhoSource(monde, org, s), 1);
  // aucun entrant : 0
  flux(c(12), c(13), -3);
  assert.equal(rhoSource(monde, org, s), 0);
  // la passe des structures écrit ρ_src dans les scores du site
  flux(c(12), c(13), 3); flux(c(19), c(18), 1);
  passer(d, 1);
  assert.ok(Math.abs(lireSite(org, s).scores.src - 0.75) <= 1e-12, `score écrit ${lireSite(org, s).scores.src}`);
});

// ---- Citerne fu × 1,2 ; point 9 de J3-53 : la Bouche (absorption × 1,5 ; fu × 1,3 ; paroi × 0,7) ----

// deux jumeaux du disque : A porte l'organe actif `carte` sur `n` cellules de tissu organe, B le même site en construction
// (aucun effet) ; le tissu organe est posé dans les deux
// (la réserve de ces cellules est vidée dans les deux, pour qu'elles absorbent : un disque nourri à φ = ψ n'absorbe pas ;
// ajout au lot E4b après le premier essai de la Bouche, forme d'avant : la réserve laissée pleine)
function jumeauxOrgane(carte, type, n = 20) {
  const faire = actif => {
    const { monde, org } = disque(), cel = cellulesDe(monde, org, n);
    for (const i of cel) { poserTypeTissu(monde, i, ORGANE); for (let k = 0; k < monde.K; k++) monde.provision[k][i] = 0; }
    fabriquerSite(monde, org, { type, cellules: cel, maturite: 10, vocation: carte, etat: actif ? ETATS_SITE.actif : ETATS_SITE.construction });
    return { monde, org, cel };
  };
  return [faire(true), faire(false)];
}
// le rapport, cellule par cellule de l'organe, d'un tableau par cellule de l'organisme (ordre de org.liste) entre A et B
function rapports(A, B, tab) {
  const r = [];
  for (let a = 0; a < A.org.n; a++) { const i = A.org.liste[a]; if (A.cel.includes(i) && tab(B)[a] > 0) r.push(tab(A)[a] / tab(B)[a]); }
  return r;
}

test('J3-53 (Citerne, fu ; § 2.8) : l\'entretien d\'une cellule de Citerne active (u0·m·fu, tissu organe compris) vaut 1,2 fois celui du site en construction', () => {
  const [A, B] = jumeauxOrgane('citerne', FOURCHE);
  transporter(A.monde); transporter(B.monde);
  // (le dernier nutriment du transport est P : son entretien est celui du tissu organe, 0,010 par unité de biomasse)
  const r = rapports(A, B, X => X.monde.travail.d0);
  assert.equal(r.length, 20);
  for (const x of r) assert.ok(Math.abs(x - 1.2) <= 1e-12, `rapport ${x}`);
});

test('J3-53 (9, Bouche ; § 2.8) : absorption × 1,5 ; entretien fu × 1,3 ; paroi × 0,7 sur ses cellules de tissu organe', () => {
  const [A, B] = jumeauxOrgane('bouche', F.TYPES_STRUCTURE.delta);
  transporter(A.monde); transporter(B.monde);
  const e = rapports(A, B, X => X.monde.travail.d0);
  assert.equal(e.length, 20);
  for (const x of e) assert.ok(Math.abs(x - 1.3) <= 1e-12, `entretien : rapport ${x}`);
  const ab = rapports(A, B, X => { const t = new Float64Array(X.org.n); for (let a = 0; a < X.org.n; a++) t[a] = X.monde.travail.absorbe[X.org.liste[a]]; return t; });
  assert.equal(ab.length, 20, 'chaque cellule de la Bouche absorbe');
  for (const x of ab) assert.ok(Math.abs(x - 1.5) <= 1e-12, `absorption : rapport ${x}`);
  // hors de la Bouche, rien ne change
  for (let a = 0; a < A.org.n; a++) { const i = A.org.liste[a]; if (!A.cel.includes(i)) assert.equal(A.monde.travail.absorbe[i], B.monde.travail.absorbe[i]); }
});

test('J3-53 (9, Bouche, paroi ; § 2.8) : au contact, la tenue R d\'une cellule de Bouche active vaut 0,7 fois celle du témoin', () => {
  const a = sceneContact({ graine: 1 }), b = sceneContact({ graine: 1 });
  while (!(a.monde.tic >= 300 && a.monde.tic % 10 === 1)) { avancer(a.monde); avancer(b.monde); }
  const { monde, orgs } = b, o1 = orgs[0], front = [];
  for (let c = 0; c < o1.n && front.length < 60; c++) {
    const i = o1.liste[c];
    for (let d = 0; d < 8; d++) if (monde.proprio[i + monde.voisin[d]] === 2) { front.push(i); break; }
  }
  assert.ok(front.length > 0);
  for (const i of front) { poserTypeTissu(monde, i, ORGANE); poserTypeTissu(a.monde, i, ORGANE); }
  fabriquerSite(monde, o1, { type: F.TYPES_STRUCTURE.delta, cellules: front, maturite: 10, vocation: 'bouche', etat: ETATS_SITE.actif });
  etapeContacts(a.monde); etapeContacts(monde);
  let vus = 0;
  for (const i of front) {
    const ra = a.monde.travail.contactTenue[i], rb = monde.travail.contactTenue[i];
    if (!(ra > 0)) continue;
    vus++; assert.ok(Math.abs(rb / ra - 0.7) <= 1e-12, `cellule ${i} : tenue ${rb} contre ${ra}`);
  }
  assert.ok(vus > 0, 'des cellules de la Bouche sont au contact');
});

test('J3-53 (9, Bouche, cartes) : la notion bouche est connue à l\'acte II ; un Delta mûr offre la Bouche (ρ_src sur un Delta) ; fermée à l\'acte I', () => {
  const { monde, org } = disque();
  assert.equal(notionOuverte(monde, 'bouche'), true);
  const s = fabriquerSite(monde, org, { type: F.TYPES_STRUCTURE.delta, cellules: cellulesDe(monde, org, 8), maturite: 9 });
  pouls(monde, org, s, 1, 'src', 0.7);
  assert.deepEqual(lireSite(org, s).cartes, ['citerne', 'bouche'], 'à égalité de ρ_src, la Citerne (code 1) puis la Bouche (4)');
  assert.deepEqual(executer(monde, { type: 'vouer', org: 1, site: s, carte: 'bouche' }), []);
  assert.equal(lireSite(org, s).vocation, 'bouche');
  const a = sceneDisqueNourri({ graine: 3, acte: 1, nutriments: 2 });
  assert.equal(notionOuverte(a.monde, 'bouche'), false, 'acte I : fermée');
});

test('J3-53 (organes, Bouche et Citerne) : matière exacte par nutriment sur 600 tics ; déterminisme ; un instantané pris pendant l\'effet se rejoue à l\'identique', () => {
  const faire = () => {
    const { monde, org } = disque(), toutes = cellulesDe(monde, org, 60);
    organeActif(monde, org, F.TYPES_STRUCTURE.delta, 'bouche', toutes.slice(0, 20), 'src');
    organeActif(monde, org, FOURCHE, 'citerne', toutes.slice(30, 50), 'src');
    return { monde, org };
  };
  const { monde } = faire(), M0 = [matiere(monde, 0), matiere(monde, 1)];
  let photo = null;
  for (let t = 0; t < 600; t++) {
    avancer(monde);
    for (let k = 0; k < 2; k++) assert.ok(Math.abs(matiere(monde, k) - M0[k]) <= 1e-12 * M0[k], `tic ${monde.tic}, k ${k} : matière`);
    if (t === 237) photo = JSON.stringify(instantane(monde));
  }
  const b = faire();
  for (let t = 0; t < 600; t++) avancer(b.monde);
  assert.equal(empreinteMonde(b.monde), empreinteMonde(monde), 'déterminisme');
  const c = disque();
  restaurer(c.monde, JSON.parse(photo));
  const d = faire();
  for (let t = 0; t < 238; t++) avancer(d.monde);
  assert.equal(empreinteMonde(c.monde), empreinteMonde(d.monde), 'empreinte à la reprise');
  for (let t = 0; t < 120; t++) { avancer(c.monde); avancer(d.monde); }
  assert.equal(empreinteMonde(c.monde), empreinteMonde(d.monde), 'même suite');
});
