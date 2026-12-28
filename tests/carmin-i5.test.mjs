// I5-carmin (cahier du jalon 3, partie 5 § 4 et § 10.C, J3-97 à J3-99 pour Carmin ; décisions 44, 96 e, 119 f et
// 144 c ; lot I5-carmin, rang 22 du § 7.1) : les textes de Carmin, son carnet, et sa mission à la grammaire d'U1.
//   (1) la page du jour 7 (§ 4.1) : ses deux textes, choisis par la porte lampeEvitee (pageJour7, pageDuLieu(4, porte)) ;
//       voix du laborantin ; la page de la carte de titre lit la porte de la campagne (portePageDe) ;
//   (2) les lignes de Carmin (LIGNES_ACTE_II) : un identifiant et un ancrage par ligne, apartés à la voix du carnet,
//       conseils au lexique ; le carnet nourri de trames fabriquées sort chaque ligne à son événement, une fois ;
//   (3) la carte de fin de Carmin (108 i) : une ligne par cause du lieu (objectif, stockInsuffisant, colonieSousSeuil) ;
//   (4) l'aide des gestes : la Retenue quand la notion est ouverte, et seulement alors ;
//   (5) 144 (c) la ligne d'objectif chiffrée : le panneau Objectif du type stock dit le but (75 P ; 100 avant la décision 263, 90 avant la 267), la condition (les deux
//       colonies au-dessus de 60 P), ce qu'il reste (P qui manquent, colonies à tenir) et le temps restant ; l'issue est
//       vide (depuis 49d959f, m3 de contre-i5-carmin) ; la barre ne montre que le stock rapporté à ce but (145 h) ;
//   (6) 144 (c), puis le lot T3-6 : le panneau Menace dit ce qui vient de Carmin, à toute heure : « Carmin veut te couper », et quoi garder pour y répondre (forme d'avant : « Carmin : raids dans 6:00 », puis le raid possible ;
//       aucun n'est venu chez le premier joueur neuf, ni dans neuf parties sur dix de la mesure) ; le raid annoncé garde son titre, et sa ligne dit la parade ;
//   (7) 144 (c) les bulles de première rencontre : la colonie (Retenue), la Citerne (site mûr qui l'offre), Carmin, le
//       raid ; chacune une fois, gardée dans le masque des vues ;
//   (8) 144 (c) la fraîcheur du P lisible : la légende de la lentille Besoins dit que le P pourrit, et de combien ;
//   (9) la page : Carmin joué seul au banc (&banc&lieu=carmin), pas hors banc ni dans la campagne (144 d : Carmin n'est
//       pas livré) ; la grammaire d'U1 à Carmin ; le Scripté de Carmin à la page (automate=scripte) ;
//  (10) fumée de la sonde tools/sondes/carnet-carmin-i5.mjs (décisions 78 f et 86 j).
// Mutations qui doivent faire échouer ces essais : les deux textes du jour 7 échangés ; la page lue sans la porte ; la
// colonie ancrée sur un gisement de S (3 au lieu de 7) ; la ligne du raid sur raidFini ; colonieSousSeuil sans sa ligne ;
// la Retenue dans l'aide sans la notion ; le panneau qui compte une colonie à 50 P au-dessus de 60 ; la menace datée à
// desRonde·1 800 au lieu de (desRonde − 1)·1 800 ; la bulle de la colonie qui revient après sa fermeture.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { CAMPAGNE, pageDuLieu } from '../src/interface/textes/campagne.js';
import {
  PAGES_ACTE_II, pageJour7, LIGNES_ACTE_II, ligneIssue, aideGestes, AIDE_GESTES_ACTE_II,
} from '../src/interface/textes/acte2.js';
import { texteLigne } from '../src/interface/textes/acte1.js';
import { LEGENDES_LENTILLE } from '../src/interface/textes/eveil.js';
import { ANCRAGES_ACTE_II, creerCarnetActe2, DUREE_LIGNE } from '../src/interface/carnet.js';
import { carteFinLieuModele } from '../src/interface/ecran-j2.js';
import { creerRencontres, BULLES } from '../src/interface/rencontres.js';
import { disposition, modeleHud, marqueurMenace } from '../src/interface/hud.js';
import { creerCamera, redimensionner, poserBoite } from '../src/interface/camera.js';
import { creerLecteur, ETATS_SITE, EVENEMENTS, GENRES_INTENTION } from '../src/interface/lecteur-trame.js';
import { LIEUX_CAMPAGNE } from '../src/jeu/campagne.js';
import { creerPartie, avancerPartie, prendreTrame, rendreTrame } from '../src/jeu/partie.js';
import {
  ecranDuLieu, lireAdresse, creerSeance, LIEUX_ECRAN_ACTE_II, LIEUX_BANC_ACTE_II, portePageDe, grammaireU1, creerConseil,
} from '../src/jeu/page.js';
import { fabriquerTrame } from './aides/fabrique-trame.mjs';
import { relever, decrireManques } from './aides/lexique.mjs';

const RACINE = new URL('..', import.meta.url).pathname;
const lire = f => JSON.parse(readFileSync(new URL(f, import.meta.url), 'utf8'));
const CARMIN = lire('../src/logique/lieux/carmin.json');
const LIEUX = Object.fromEntries(['eveil', 'detour', 'contact', 'lampe', 'carmin', 'dedale'].map(n => [n, lire(`../src/logique/lieux/${n}.json`)]));
const NOTIONS = [...CARMIN.notions, ...(CARMIN.aides ?? [])];
const R = LIEUX_CAMPAGNE.indexOf('carmin');
const conforme = (t, o = {}) => { const r = relever(t, o); assert.deepEqual(r, [], decrireManques(t, r)); };
const lignesCarmin = () => LIGNES_ACTE_II.filter(l => l.lieu === 'carmin');
const EVITEE = 'Elle quitte le côté où je pose la lampe, avant que je l\'allume.';
const RESTEE = 'Elle est restée sous la lampe et a repoussé ailleurs.';

test('I5-carmin (1) : la page du jour 7 — deux textes choisis par lampeEvitee (§ 4.1), voix du laborantin ; la carte de titre lit la porte', () => {
  assert.equal(R, 4);
  assert.equal(CAMPAGNE[R].page, PAGES_ACTE_II[7]);
  assert.deepEqual(pageJour7({ lampeEvitee: 1 }), { titre: 'Jour 7', texte: EVITEE });
  assert.deepEqual(pageJour7({ lampeEvitee: 0 }), { titre: 'Jour 7', texte: RESTEE });
  assert.deepEqual(pageJour7(), { titre: 'Jour 7', texte: RESTEE }, 'sans porte (un lieu joué seul) : la lampe n\'a pas été évitée');
  assert.deepEqual(pageDuLieu(R, { lampeEvitee: 1 }), { titre: 'Jour 7', texte: EVITEE });
  assert.deepEqual(pageDuLieu(R, { lampeEvitee: 0 }), { titre: 'Jour 7', texte: RESTEE });
  assert.deepEqual(pageDuLieu(R), { titre: 'Jour 7', texte: RESTEE });
  for (const t of [EVITEE, RESTEE]) conforme(`Jour 7\n${t}`, { carnet: true });
  // la porte de la page lue de la porte de la campagne (page.js) : Azur pour le jour 5, lampeEvitee pour le jour 7
  assert.equal(portePageDe({ lampeEvitee: 1, azur: { sort: 'devoree' } }).lampeEvitee, 1);
  assert.equal(portePageDe({ lampeEvitee: 0 }).lampeEvitee, 0);
  assert.equal(portePageDe(null).lampeEvitee, 0);
  assert.equal(portePageDe({ azur: { sort: 'devoree' } }).azurVivante, false, 'la porte du jour 5 ne change pas');
  // la page du Dédale ne bouge pas (une seule page)
  assert.equal(pageDuLieu(LIEUX_CAMPAGNE.indexOf('dedale'), { lampeEvitee: 1 }), PAGES_ACTE_II[13]);
});

test('I5-carmin (2) : les lignes de Carmin — un identifiant et un ancrage par ligne, apartés au carnet, conseils au lexique ; chaque ligne à son événement, une fois', () => {
  const L = lignesCarmin(), ids = L.map(l => l.id);
  assert.ok(L.length >= 8, `${L.length} lignes`);
  assert.equal(new Set(ids).size, ids.length);
  for (const l of L) {
    assert.ok(['aparte', 'conseil'].includes(l.voix), l.id);
    assert.ok(ANCRAGES_ACTE_II[l.id], `l'ancrage de ${l.id}`);
    const t = texteLigne(l, {});
    assert.ok(t.length > 0 && !/\{|undefined|NaN/.test(t), l.id);
    conforme(t, { carnet: l.voix === 'aparte' });
  }
  for (const id of ['carmin.debut', 'carmin.colonie.aparte', 'carmin.colonie.conseil', 'carmin.siteMur', 'carmin.citerne',
    'carmin.raid.aparte', 'carmin.raid.conseil', 'carmin.lysat', 'carmin.gagne', 'carmin.perdu']) assert.ok(ids.includes(id), id);
  // (décision 267, lot T3-6 : 75 P dès 1:00, et [Piller] à 1:00 ; avant, « 90 P à 0:00 » (264 e), et « 100 P … à la fin de la ronde 4 sur 4 »)
  // le début dit la mission (75 P, les deux colonies, 60, l'heure) ; la colonie dit la Retenue et ses boutons ; le raid, la parade
  const texte = id => texteLigne(L.find(l => l.id === id), {});
  assert.match(texte('carmin.debut'), /75 P/); assert.match(texte('carmin.debut'), /1:00/); assert.match(texte('carmin.debut'), /\[Piller\]/);
  assert.match(texte('carmin.debut'), /60/);
  assert.match(texte('carmin.colonie.conseil'), /\[Récolter\]/);
  assert.match(texte('carmin.colonie.conseil'), /\[Piller\]/);
  assert.match(texte('carmin.siteMur'), /Citerne/);
  assert.match(texte('carmin.siteMur'), /\[Confirmer\]/);
  assert.match(texte('carmin.raid.conseil'), /pont/);
  // (refondu, lot T2b-1a, décision 182 b : une Poussée vers un pont que tu tiens se refuse, bras déjà là ; forme d'avant : /Poussée|Morsure/)
  assert.match(texte('carmin.raid.conseil'), /second chemin/);

  const lecteur = creerLecteur();
  const nourri = (evs, notions = NOTIONS) => {
    const c = creerCarnetActe2({ lieu: 'carmin' });
    c.trame(lecteur.lire(fabriquerTrame({ W: 8, H: 8, tic: 10, evenements: evs })), 1, { notions });
    for (let t = 2; t < 200; t++) c.avancer(t);
    return c;
  };
  const carnet = (evs, notions) => nourri(evs, notions).historique.map(h => h.id).filter(id => id !== 'carmin.debut');
  assert.deepEqual(nourri([]).historique.map(h => h.id), ['carmin.debut']);
  const atteint = (n, org = 1) => ({ type: EVENEMENTS.gisementAtteint, a1: n, a2: org, a3: 0 });
  assert.deepEqual(carnet([atteint(7)]), ['carmin.colonie.aparte', 'carmin.colonie.conseil'], 'C1 (gisement 7)');
  assert.deepEqual(carnet([atteint(8)]), ['carmin.colonie.aparte', 'carmin.colonie.conseil'], 'C2 (gisement 8)');
  assert.deepEqual(carnet([atteint(3)]), [], 'G3 est un gisement de S');
  assert.deepEqual(carnet([atteint(7, 2)]), [], 'C1 atteinte par Carmin');
  assert.deepEqual(carnet([atteint(7), atteint(8)]), ['carmin.colonie.aparte', 'carmin.colonie.conseil'], 'une fois');
  // le site mûr qui offre la Citerne (a2 : c1 + 8·c2 + 64·c3, citerne 1), du joueur, la notion ouverte
  const mur = (cartes, org = 1) => ({ type: EVENEMENTS.siteMur, a1: 0, a2: cartes, a3: org });
  assert.deepEqual(carnet([mur(1)]), ['carmin.siteMur']);
  assert.deepEqual(carnet([mur(2 + 8 * 1)]), ['carmin.siteMur'], 'la Citerne en seconde carte');
  assert.deepEqual(carnet([mur(2)]), [], 'sans la carte Citerne');
  assert.deepEqual(carnet([mur(1, 2)]), [], 'un site qui n\'est pas du joueur');
  assert.deepEqual(carnet([mur(1)], CARMIN.notions.filter(n => n !== 'citerne')), [], 'la notion citerne fermée');
  // l'organe Citerne actif (organeActif : a2 la vocation, a3 l'organisme)
  assert.deepEqual(carnet([{ type: EVENEMENTS.organeActif, a1: 0, a2: 1, a3: 1 }]), ['carmin.citerne']);
  assert.deepEqual(carnet([{ type: EVENEMENTS.organeActif, a1: 0, a2: 2, a3: 1 }]), [], 'un Sphincter');
  // le raid annoncé (raidAnnonce : a1 la rivale, a2 la cellule du pont, a3 tEffet), pas son verdict
  assert.deepEqual(carnet([{ type: EVENEMENTS.raidAnnonce, a1: 2, a2: 300, a3: 400 }]), ['carmin.raid.aparte', 'carmin.raid.conseil']);
  assert.deepEqual(carnet([{ type: EVENEMENTS.raidFini, a1: 2, a2: 1, a3: 0 }]), [], 'raidFini n\'ouvre rien');
  // la colonie vidée (lysat : a1 le gisement, a2 le nutriment)
  assert.deepEqual(carnet([{ type: EVENEMENTS.lysat, a1: 7, a2: 1, a3: 0 }]), ['carmin.lysat']);
  assert.deepEqual(carnet([{ type: EVENEMENTS.lieuGagne }]), ['carmin.gagne']);
  assert.deepEqual(carnet([{ type: EVENEMENTS.lieuPerdu }]), ['carmin.perdu']);
  // deux lignes ensemble passent l'une après l'autre
  const h = nourri([atteint(7), { type: EVENEMENTS.raidAnnonce, a1: 2, a2: 300, a3: 400 }]).historique;
  for (let k = 1; k < h.length; k++) assert.ok(h[k].debut >= h[k - 1].debut + DUREE_LIGNE);
  // le carnet du Dédale ne sort aucune ligne de Carmin
  const d = creerCarnetActe2({ lieu: 'dedale' });
  d.trame(lecteur.lire(fabriquerTrame({ W: 8, H: 8, tic: 10, evenements: [atteint(7)] })), 1, { notions: NOTIONS });
  for (let t = 2; t < 100; t++) d.avancer(t);
  assert.ok(d.historique.every(x => x.id.startsWith('dedale.')));
});

test('I5-carmin (3) : la carte de fin de Carmin — une ligne par cause du lieu (108 i)', () => {
  // (décision 264 e ; avant, /100 P/ deux fois)
  assert.match(ligneIssue('carmin', 'objectif'), /75 P/);   // (décision 267 b ; avant, 90)
  assert.match(ligneIssue('carmin', 'stockInsuffisant'), /75 P/);
  assert.match(ligneIssue('carmin', 'colonieSousSeuil'), /60 P/);
  for (const c of ['objectif', 'stockInsuffisant', 'colonieSousSeuil']) conforme(ligneIssue('carmin', c));
  for (const [cause, attendue] of [['stockInsuffisant', ligneIssue('carmin', 'stockInsuffisant')], ['colonieSousSeuil', ligneIssue('carmin', 'colonieSousSeuil')]]) {
    const c = carteFinLieuModele({ rang: R, cause, tic: 7200, pic: 0 });
    assert.ok(c.lignes.includes(attendue), JSON.stringify(c));
    // (vu au banc, carmin-1400-g2-13-fin : la carte titrait « Fin datée », le repli d'ISSUES) un titre par cause du lieu
    assert.notEqual(c.titre, 'Fin datée', `${cause} : un titre à lui`);
    conforme(c.titre);
  }
  assert.equal(ligneIssue('carmin', 'coeurDepartMort'), null, 'pas de cœur de départ à Carmin');
});

test('I5-carmin (4) : l\'aide des gestes — la Retenue quand la notion est ouverte, et seulement alors', () => {
  assert.match(AIDE_GESTES_ACTE_II.retenue, /\[Cueillir\]/);
  assert.match(AIDE_GESTES_ACTE_II.retenue, /\[Récolter\]/);
  assert.match(AIDE_GESTES_ACTE_II.retenue, /\[Piller\]/);
  conforme(AIDE_GESTES_ACTE_II.retenue);
  const cles = n => aideGestes(n, { pioche: true }).map(([c]) => c);
  assert.ok(cles(NOTIONS).includes('retenue'));
  assert.ok(cles(NOTIONS).includes('citerne'));
  assert.ok(!cles(NOTIONS.filter(n => n !== 'retenue')).includes('retenue'));
});

// une trame fabriquée de Carmin : 10 cellules du joueur, chacune 2 P en stock (CP_STOCK), un cœur de 12 P ; deux colonies
// vues (lignes 1 et 2 du champ 38, alignées sur le champ 7), N 80 et 50 ; l'objectif de type stock (7) au champ 44
const CARTE = ['############', '#1111......#', '#1111......#', '#11........#', '#..........#', '#..........#', '#..........#', '############'];
function vueStock({ colonies = [80, 50], stock = 2, tresorP = 12, tic = 600, progres = 457 } = {}) {
  const gis = [{ numero: 0, x: 8, y: 2, reste: 100, rayon: 2 }, { numero: 7, x: 8, y: 5, reste: 0, rayon: 2, tenu: true }, { numero: 8, x: 4, y: 5, reste: 0, rayon: 2, tenu: true }];   // (T3-6, décision 279 d : tenues, puisqu'un rond ne se remplit plus que là ; forme d'avant : sans `tenu`)
  return creerLecteur().lire(fabriquerTrame({
    carte: CARTE, tic, revele: true, gisements: gis, coeurs: [{ x: 1, y: 1, tresor: [10, tresorP, 0], plafond: [120, 60, 0] }],
    j3: {
      cellulesP: () => [0, 0, stock], retenue: [null, ...colonies.map(n => [1, 4, n, 80, -1, 4])],
      objectifActe: [7, progres, 0, 75, 0, 0, 0, 5400],   // (décision 267 ; avant, 90, et 100 et 7 200 avant la 263)
    },
    // (refondu au lot S1-1d, S1-06 : le panneau lit la grandeur de l'objectif au champ 49 ; forme d'avant : sans `s1`, l'écran
    // refaisait la somme des cellules et du cœur)
    s1: { budget: [0, 0, 0, 10 * stock + tresorP] },
  }));
}
function modele(v, { largeur = 823, hauteur = 707, lieuEcran = ecranDuLieu(CARMIN), etat = {}, bulle = null } = {}) {
  const d = disposition(largeur, hauteur, { j2: true, u1: true }), c = creerCamera({ largeur: v.W, hauteur: v.H, j2: true });
  redimensionner(c, largeur, hauteur); poserBoite(c, { cx: v.W / 2, cy: v.H / 2, rayon: Math.min(v.W, v.H) / 2 - 2 });
  return modeleHud({ vue: v, etat, camera: c, disposition: d, notions: NOTIONS, lieuEcran, bulle }, undefined);
}

test('I5-carmin (5) : 144 (c) — la ligne d\'objectif chiffrée de Carmin : 75 P, les deux colonies au-dessus de 60 P, ce qu\'il reste, le temps', () => {
  const e = ecranDuLieu(CARMIN);
  assert.deepEqual({ ...e.objectif }, { type: 'stock', lettre: 'P', quantite: 75, colonies: 60, ouvre: 4800, nombre: 2 });   // (décision 267, lot T3-6 : 75 P dès 1:00 ; il en manque 43 au lieu de 58, 427 ‰ au lieu de 356. Avant, décisions 256 et 263 : 90 P à 9:00 ; et avant elles, 100 P à 12:00, et ce qui s'en déduit plus bas : il manque 58 P au lieu de 68, 356 ‰ au lieu de 320, 8:00 et 9:00 au lieu de 11:00 et 12:00)
  assert.equal(ecranDuLieu(LIEUX.dedale).objectif, null, 'le Dédale n\'a pas d\'objectif de stock');
  const p = modele(vueStock()).bandeau.panneau;
  assert.ok(p, 'un panneau Objectif');
  assert.match(p.but, /75 P/);
  assert.match(p.condition, /2 colonies/);
  assert.match(p.condition, /60\u00a0P/);   // (T3-6, vu à 390 × 844 : « P » passait seul à la ligne ; forme d'avant : une espace simple)
  // 10 cellules × 2 P + 12 P au cœur = 32 P : il en manque 43 ; une colonie à 80, l'autre à 50 : une à tenir
  assert.match(p.etape, /43 P/);
  // (vu au banc d'I5-carmin, carmin-1400-g26-02-debut : en 1400 × 966, le but sur deux lignes et l'étape sur deux lignes à
  // côté des pastilles faisaient passer le panneau sous la Menace) ; les colonies à tenir sont les pastilles vides, l'étape
  // tient à côté d'elles (16 signes au plus) et chaque autre ligne en une ligne de 1400 × 966 (29 signes, décision 138 c,
  // lot U1e). Forme d'avant : « assert.match(p.etape, /1 colonie/); » et, plus bas, « t.length <= 34 » pour les quatre.
  assert.ok(p.etape.length <= 16, `${p.etape} : ${p.etape.length} signes (à côté des pastilles)`);
  assert.ok(p.but.length <= 16, `${p.but} : ${p.but.length} signes (le but en gros, une ligne en 1400 × 966)`);
  // (vu au banc, carmin-1400-g26-11-tic-4300 : « 2 colonies au-dessus de 60 P », 28 signes, passait à la ligne en 1400 ×
  // 966 et cachait l'issue sous la Menace) la condition en 25 signes au plus
  assert.ok(p.condition.length <= 25, `${p.condition} : ${p.condition.length} signes (la condition, une ligne en 1400 × 966)`);
  assert.deepEqual({ ...p.pastilles }, { faites: 1, total: 2 });
  // (décision 145 h, lot I5-carmin-b) la barre ne montre que le stock rapporté à 75 P : 32 P, 427 ‰ ; les colonies restent
  // en pastilles. Forme d'avant : « assert.equal(p.progres, 457); » (OA_PROGRES, 0,5·S/100 + 0,5·N/60).
  assert.equal(p.progres, 427);
  assert.equal(p.temps, 'Temps restant 8:00');
  // (vu au banc d'I5-carmin, relevé carmin-1400-g2-releve.json : le panneau à cinq lignes, but, condition, étape, temps et
  // issue, débordait de 11 px sur la Menace, 300 × 11 à chaque capture) quatre lignes au plus, comme les panneaux de
  // l'acte I (OBJECTIF_U1 : 136 px à l'échelle) : le temps restant dit déjà quand le stock est jugé. Forme d'avant :
  // « assert.match(p.issue, /ronde 4/); » et la boucle sur [p.but, p.condition, p.etape, p.issue].
  const lignes = [p.but, p.condition, p.etape, p.temps, p.issue ?? ''].filter(t => t !== '');
  assert.ok(lignes.length <= 4, `${lignes.length} lignes : ${lignes.join(' / ')}`);
  assert.equal(p.issue, '');
  for (const t of [p.but, p.condition, p.etape]) { conforme(t); assert.ok(t.length <= 29, `${t} : ${t.length} signes (une ligne en 1400 × 966)`); }
  // la colonie à 50 passe à 61 : les deux sont tenues ; le stock à 100 : rien ne manque
  const q = modele(vueStock({ colonies: [80, 61], stock: 8.8 })).bandeau.panneau;
  assert.deepEqual({ ...q.pastilles }, { faites: 2, total: 2 });
  assert.doesNotMatch(q.etape, /manque/i); assert.ok(q.etape.length <= 16, q.etape);
  // une colonie à 60 tout juste n'est pas au-dessus (évaluation : N > 60)
  assert.deepEqual({ ...modele(vueStock({ colonies: [60, 90] })).bandeau.panneau.pastilles }, { faites: 1, total: 2 });
  // une seule colonie vue (la seconde cachée) : elle compte parmi celles à tenir
  assert.deepEqual({ ...modele(vueStock({ colonies: [90] })).bandeau.panneau.pastilles }, { faites: 1, total: 2 });
  // sans les données du lieu, le panneau reste fermé à l'acte II (le Dédale, les essais d'avant)
  assert.equal(modele(vueStock(), { lieuEcran: null }).bandeau.panneau, null);
  // l'objectif abrégé ne change pas
  assert.match(modele(vueStock()).bandeau.objectif[0], /Amasser un stock/);
  // sur une vraie partie de Carmin, au tic 0 : le panneau est là, le temps restant 9:00
  const P = creerPartie(CARMIN, { graine: 1 });
  avancerPartie(P, 1);
  const T = prendreTrame(P), v = creerLecteur().lire(T.buffer.slice(0));
  rendreTrame(P, T.buffer);
  const r = modele(v).bandeau.panneau;
  assert.ok(r && /75 P/.test(r.but), JSON.stringify(r));
  assert.equal(r.temps, 'Temps restant 9:00');
});

// (refondu au lot T3-6, mesuré sur 100 parties : un raid vient dans moins d'une sur dix, une coupe annoncée dans neuf sur dix ; forme d'avant : « … le panneau Menace du raid daté : dès 0:00, puis possible, puis annoncé », une seule
// menace au lieu, m0 de genre 'raid', titre « Carmin : raids dans 6:00 », reste 3600, puis « 1:00 » au tic 3000 et « Carmin peut lancer un raid » au tic 4000)
test('I5-carmin (6) : 144 (c) — le panneau Menace de Carmin : la coupe qui vient et quoi garder, à toute heure ; le raid annoncé', () => {
  const e = ecranDuLieu(CARMIN);
  assert.deepEqual(e.menaces.map(m => ({ ...m })), [{ genre: 'raid', annonce: 3600, effet: 3600, souche: 3 }, { genre: 'coupe', souche: 3 }], 'raids.desRonde 3 : dès la fin de la ronde 2 ; coupeAnnoncee 1');
  for (const n of ['eveil', 'contact', 'lampe', 'dedale']) assert.deepEqual([...ecranDuLieu(LIEUX[n]).menaces], [], n);
  assert.equal(ecranDuLieu(LIEUX.detour).menaces.every(m => m.genre === 'scalpel'), true);
  const vue = tic => creerLecteur().lire(fabriquerTrame({ carte: CARTE, tic }));
  const m0 = marqueurMenace(vue(0), e.menaces);
  assert.ok(m0, 'un panneau Menace au tic 0');
  assert.equal(m0.genre, 'coupe');
  assert.equal(m0.prevue, true);
  assert.equal(m0.titre, 'Carmin veut te couper');
  assert.match(m0.ligne, /Appel libre/);
  assert.match(m0.ligne, /second chemin/);
  assert.equal(m0.reste, 0);
  assert.equal(marqueurMenace(vue(3000), e.menaces).titre, 'Carmin veut te couper');
  const m1 = marqueurMenace(vue(4000), e.menaces);
  assert.equal(m1.titre, 'Carmin veut te couper');
  assert.match(m1.ligne, /second chemin/);
  for (const m of [m0, m1]) for (const t of [m.titre, m.ligne]) conforme(t);
  // annoncé (l'épingle de genre 10 de la rivale, champ 24) : le titre d'I4 et la parade
  const RAID = creerLecteur().lire(fabriquerTrame({ carte: CARTE, tic: 4000, j2: { intentionsAutres: [[2, GENRES_INTENTION.raid, 5, 5, 0, 4180]] } }));
  const m2 = marqueurMenace(RAID, e.menaces);
  assert.equal(m2.genre, 'raid');
  assert.ok(!m2.prevue);
  assert.match(m2.titre, /^Raid · 0:18$/);
  assert.match(m2.ligne, /second chemin/);   // (refondu, lot T2b-1a ; forme d'avant : /Poussée/)
  conforme(m2.ligne);
  // par le modèle du HUD : le panneau Menace de Carmin dès 0:00
  assert.equal(modele(vue(0)).menace.titre, 'Carmin veut te couper');
});

test('I5-carmin (7) : 144 (c) — les bulles de première rencontre de Carmin : la colonie, la Citerne, Carmin, le raid ; chacune une fois', () => {
  for (const b of ['colonie', 'citerne', 'carmin', 'raid']) assert.ok(BULLES.includes(b), b);
  assert.deepEqual(BULLES.slice(0, 7), ['objectif', 'epingle', 'menace', 'repu', 'delie', 'pont', 'azur'], 'les bits d\'avant ne bougent pas (le masque gardé)');
  const r = creerRencontres({ vues: 0, lieu: 'carmin', notions: NOTIONS });
  // une colonie vue (ligne du champ 38 avec N) : la bulle de la colonie, posée sur son gisement
  r.trame(vueStock({ colonies: [80] }), 1, {});
  const b = r.bulle();
  assert.ok(b && b.id === 'colonie', JSON.stringify(b));
  assert.match(b.texte, /Retenue/);
  assert.match(b.texte, /\[Récolter\]/);
  assert.deepEqual([b.ancre.x, b.ancre.y], [8, 5], 'sur la colonie (gisement 7)');
  conforme(`${b.titre}\n${b.texte}`);
  r.fermer();
  r.trame(vueStock({ colonies: [80, 50] }), 2, {});
  assert.ok(r.bulle() === null || r.bulle().id !== 'colonie', 'une fois');
  // Carmin vue (une cellule de la souche 3, champ 23) : sa bulle
  const r2 = creerRencontres({ vues: 0, lieu: 'carmin', notions: NOTIONS });
  const carte2 = ['############', '#1111......#', '#1111....22#', '#11......22#', '#..........#', '#..........#', '#..........#', '############'];
  r2.trame(creerLecteur().lire(fabriquerTrame({ carte: carte2, tic: 10, j2: { souches: [[2, 3, 1]] } })), 1, {});
  assert.equal(r2.bulle()?.id, 'carmin');
  assert.match(r2.bulle().texte, /coupe tes ponts/);   // (refondu, lot T3-6 : la bulle dit ce qui vient ; forme d'avant : /raid/)
  // (vu au banc, carmin-1400-g26-07-bulle-carmin : Carmin, organisme 2, est peinte de la couleur de la souche 2 de
  // l'écran, le bleu d'Azur ; « la rivale rouge » trompait) la bulle ne nomme pas de couleur
  assert.doesNotMatch(r2.bulle().texte, /rouge|bleu|vert/i);
  conforme(`${r2.bulle().titre}\n${r2.bulle().texte}`);
  // le raid annoncé (raidAnnonce : a2 la cellule du pont, a3 tEffet) : la bulle du raid, sur le pont
  const r3 = creerRencontres({ vues: 0, lieu: 'carmin', notions: NOTIONS });
  r3.trame(creerLecteur().lire(fabriquerTrame({ carte: CARTE, tic: 4000, evenements: [{ type: EVENEMENTS.raidAnnonce, a1: 2, a2: 3 * 12 + 2, a3: 4180 }] })), 1, {});
  assert.equal(r3.bulle()?.id, 'raid');
  assert.deepEqual([r3.bulle().ancre.x, r3.bulle().ancre.y], [2, 3]);
  assert.match(r3.bulle().texte, /0:18/);
  conforme(`${r3.bulle().titre}\n${r3.bulle().texte}`);
  // le site mûr qui offre la Citerne, du joueur, la notion ouverte : la bulle de la Citerne ; sans la notion, rien
  // (refondu, lot T2b-14 : la bulle se tait quand le site n'attend plus sa carte ; il est donc dans la trame, mûr, comme dans une vraie partie. Forme d'avant : la trame sans `j3`, l'événement seul)
  const murVue = () => creerLecteur().lire(fabriquerTrame({ carte: CARTE, tic: 2400, evenements: [{ type: EVENEMENTS.siteMur, a1: 0, a2: 1, a3: 1 }], j3: { sitesOrgane: [[0, 0, 2, 3, 10, 0, ETATS_SITE.mur]] } }));
  const r4 = creerRencontres({ vues: 0, lieu: 'carmin', notions: NOTIONS });
  r4.trame(murVue(), 1, {});
  assert.equal(r4.bulle()?.id, 'citerne');
  assert.match(r4.bulle().texte, /\[Confirmer\]/);
  conforme(`${r4.bulle().titre}\n${r4.bulle().texte}`);
  const r5 = creerRencontres({ vues: 0, lieu: 'carmin', notions: CARMIN.notions.filter(n => n !== 'citerne') });
  r5.trame(murVue(), 1, {});
  assert.notEqual(r5.bulle()?.id, 'citerne');
  // le masque des vues garde les bulles neuves : une campagne qui les a vues ne les revoit pas
  const vues = r.vues();
  assert.ok((vues & (1 << BULLES.indexOf('colonie'))) !== 0);
  assert.ok(vues < 1e9, 'le masque tient en 9 chiffres (enregistrement.js)');
  const r6 = creerRencontres({ vues, lieu: 'carmin', notions: NOTIONS });
  r6.trame(vueStock({ colonies: [80] }), 1, {});
  assert.notEqual(r6.bulle()?.id, 'colonie');
  // par le modèle du HUD (u1) : la bulle est placée
  const m = modele(vueStock({ colonies: [80] }), { bulle: b });
  assert.ok(m.bulle && m.bulle.texte === b.texte);
});

test('I5-carmin (8) : 144 (c) — la légende de la lentille Besoins dit que le P pourrit, et de combien', () => {
  const L = LEGENDES_LENTILLE[3];
  assert.ok(L, 'la légende de la lentille 3 (Besoins)');
  assert.equal(L.titre, 'Lentille Besoins');
  const tout = [L.ligne, ...L.rangs.flat()].join(' ');
  assert.match(tout, /pourrit/);
  assert.match(tout, /9,9 %/);
  assert.match(tout, /Citerne/);
  for (const t of [L.titre, L.ligne, L.repli, ...L.rangs.flat()]) conforme(t);
  // allumée sous u1 : la légende passe au modèle
  const m = modele(vueStock(), { etat: { lentille: 3 } });
  assert.ok(m.legende && m.legende.titre === 'Lentille Besoins');
});

test('I5-carmin (9) : la page — Carmin joué seul au banc, ni hors banc ni dans la campagne (144 d) ; grammaire d\'U1 ; Scripté à la page', () => {
  assert.deepEqual([...LIEUX_ECRAN_ACTE_II], ['dedale'], '144 (d) : Carmin n\'est pas livré, la campagne ne passe pas de La lampe à Carmin');
  assert.deepEqual([...LIEUX_BANC_ACTE_II], ['carmin']);
  assert.equal(lireAdresse('banc&lieu=carmin').lieu, 'carmin');
  assert.throws(() => lireAdresse('lieu=carmin'), RangeError, 'hors banc, Carmin n\'est pas jouable');
  const s = creerSeance({ lieux: LIEUX, lieu: 'carmin', graine: 2, titre: true });
  assert.equal(s.rang(), R);
  assert.deepEqual(s.carteTitre().page, { titre: 'Jour 7', texte: RESTEE }, 'joué seul : sans porte');
  assert.equal(s.carteTitre().titre, 'Acte II · Jour 7 · Carmin');
  assert.equal(grammaireU1('carmin'), true);
  // (refondu au lot S1-1d, SPEC S1 § 3.5 : la grammaire d'U1 dans tous les lieux, Le dédale compris. Forme d'avant :
  // « assert.equal(grammaireU1('dedale'), false, 'le Dédale garde son écran (au directeur)'); »)
  assert.equal(grammaireU1('dedale'), true, 'le Dédale à la grammaire d\'U1 (S1 § 3.5)');
  for (const n of ['eveil', 'detour', 'contact', 'lampe']) assert.equal(grammaireU1(n), true, n);
  const c = creerConseil('carmin');
  assert.equal(c.nom, 'carmin');
});

test('I5-carmin (10) : fumée de tools/sondes/carnet-carmin-i5.mjs — une graine abrégée, une ligne JSON par partie, puis le résumé', () => {
  const sortie = execFileSync(process.execPath, [join(RACINE, 'tools/sondes/carnet-carmin-i5.mjs'), '--graines', '1-1', '--variantes', 'complet', '--duree', '700'], { encoding: 'utf8' });
  const lignes = sortie.trim().split('\n').map(l => JSON.parse(l));
  assert.equal(lignes.length, 2);
  assert.equal(lignes[0].graine, 1);
  assert.ok(lignes[0].sorties.includes('carmin.debut'));
  assert.deepEqual([...lignes[0].sorties].sort(), Object.keys(lignes[0].ancrages).sort());
  assert.equal(lignes[0].conforme, true);
  assert.equal(lignes[1].resume.parties, 1);
});

test('I5-carmin (11) : fumée de tools/sondes/carmin-page-i5.mjs — le Scripté de la page, une graine abrégée ; le journal écrit se rejoue', () => {
  const dossier = mkdtempSync(join(tmpdir(), 'carmin-page-'));
  try {
    const fichier = join(dossier, 'journal.json');
    const sortie = execFileSync(process.execPath, [join(RACINE, 'tools/sondes/carmin-page-i5.mjs'), '--graines', '2-2', '--fin', '200', '--journal', fichier], { encoding: 'utf8' });
    const lignes = sortie.trim().split('\n').map(l => JSON.parse(l));
    assert.equal(lignes.length, 2);
    assert.equal(lignes[0].graine, 2);
    assert.equal(lignes[0].tic, 200);
    assert.equal(lignes[0].erreur, null);
    assert.equal(lignes[1].resume.parties, 1);
    // (décision 145 h, lot I5-carmin-b) la page fait décider le Scripté sur la trame du tic 0, comme l'arène : la première
    // commande au tic 1 ; --decision0 n'a plus d'effet (gardée pour les commandes d'avant). Forme d'avant :
    // « assert.equal(lignes[1].resume.decision0, false); », « j.every(e => e.tic >= 60 …) » (aucune commande avant la fin du
    // premier pouls), et --decision0 donnait la première au tic 1.
    assert.equal(lignes[1].resume.decision0, true);
    const j = JSON.parse(readFileSync(fichier, 'utf8'));
    assert.ok(j.length > 0 && j[0].tic === 1 && j.every(e => typeof e.commande.type === 'string'), JSON.stringify(j.slice(0, 3)));
    execFileSync(process.execPath, [join(RACINE, 'tools/sondes/carmin-page-i5.mjs'), '--graines', '2-2', '--fin', '200', '--decision0', '--journal', fichier], { encoding: 'utf8' });
    assert.deepEqual(JSON.parse(readFileSync(fichier, 'utf8')), j, '--decision0 : le même journal');
  } finally { rmSync(dossier, { recursive: true, force: true }); }
});
