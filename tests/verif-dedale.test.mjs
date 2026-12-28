// Le relevé et le verdict du Dédale, tools/verif-dedale.mjs (cahier du jalon 3, partie 4 § 3.5, § 5, § 8.1 ; J3-68,
// J3-70, J3-73, J3-74, J3-84 ; lot L2, tâche 1 « relevé et données »). Points éprouvés :
//   (1) les données d'un essai : la base est dedale.json ; le levier 1 (la brèche de l'anneau C glisse vers l'est de 2
//       rangées) et le levier 2 (G3 en richesse 2,5) ne changent que leurs clés, celles que le tableau « Leviers » du
//       registre des recalages (docs/v2/j3/recalages.md, J3-84) donne au Dédale ; les leviers 3 et 4 y sont des règles
//       (« directeur ») ; le levier 1 s'arrête dans la borne de J3-60 (5) (L0 de 150 à 158 pas) ;
//   (2) une partie jouée rend sa ligne : l0 151, avance du corps, pas et commandes deplacerCoeur, trésor et prélèvement à
//       chaque fin de pouls, traversée (J3-74), cœur de départ, matière exacte ; deux parties de la même graine ont la même
//       empreinte ;
//   (3) les variantes du Scripté (complet, sansDeplacer, autoCoupe) sont jouées par le Scripté du Dédale de la tâche 2
//       (creerScripteLieu('dedale', options), politique-dedale.js) ; une fabrique de Scripté passée par un essai est jouée
//       (refondu au lot L2, tâche 2 : avant, ces variantes étaient refusées en nommant la tâche) ;
//   (4) le verdict sur des lignes fabriquées : J3-68 (victoire avant 7 200 sur les graines 1 à 10), J3-74 (moyenne de r
//       ≥ 0,4 sur 1 à 20), J3-73 (a, b : le cœur de départ ne sort jamais ; c : lignes de l'arène, bras privé, aucune
//       victoire), J3-70 (gradient sur 11 à 30) ; un critère sans ses lignes n'est pas jugé ; sans J3-68, refus ;
//   (5) le levier suivant : 1, puis 2 (si r < 0,4 alors que G3 est tenu), puis 3 (directeur) ; J3-73 qui manque va au
//       levier 4 (directeur, décision 38) ; au plus 8 essais ;
//   (6) la ligne de commande : --verdict (code 0 ou 1), --longueurs, une option inconnue (code 2), la variante complet
//       jouée (code 0 ; refondu au lot L2, tâche 2 : avant, le Scripté absent rendait le code 2) ;
//   (4) ter (lot L2D, décision 112 e) : le seuil d'adoption sur les graines 1 à 10 (seuilL2d) — 10 victoires du Scripté
//       complet, tic de sortie médian de 0,75 à 0,96 de la fin, r moyen ≥ 0,4, aucune sortie sous sansDeplacer, autoCoupe
//       ni pour le novice privé de deplacerCoeur, un cul-de-sac (b1 ou b2) tenu dans 5 parties au moins ;
//   (8) (lot L2D) la ligne porte les culs-de-sac (b1, b2 : premier tic tenu aux fins de pouls, tenu à la fin) et la fin du
//       lieu ; `brut` joue un lieu tel quel, sans les données d'essai ;
//   (8) bis (lot L2, tâche 3) le suivi des culs-de-sac : atteint (gisementAtteint), rendu (le corps l'a quitté), et le
//       « tenu à la fin » remis à faux (m-a de contre-l2d.md) ;
//   (4) quater (lot L2, tâche 3) la publication de la vérification : culs-de-sac atteints, rendus ou tenus, tics de
//       sortie et commandes rendre du Scripté complet, par plage de graines (publicationDedale, --verdict) ;
//   (7) (m1 de contre-l2-1.md) la fenêtre de r de J3-74 et le prélèvement par pouls de J3-68, sur une partie qui sort :
//       traversee.preleve égale la différence des cumuls du cœur lus après le tic du premier pas commandé et au tic de la
//       sortie ; la somme des prélèvements par pouls égale le cumul du cœur de la partie à la dernière fin de pouls.
// Mutations qui doivent faire échouer ces essais : la borne 7 200 lue « au plus » (≤) ; r moyen pris sur les graines 1 à
// 10 ; une sortie du cœur de départ non comptée sous sansDeplacer ; l'ordre des leviers 1 et 2 inversé ; la brèche
// déplacée d'une rangée au lieu de deux ; le levier 4 rendu comme un essai de données ; le cumul du début de fenêtre lu
// avant le tic du premier pas ; le prélèvement d'un pouls lu sur le cumul total au lieu de sa différence ; (L2D) la
// fenêtre du tic médian lue de 0,75 à 1 ; un cul-de-sac lu sur le gisement d'à côté (g au lieu de g + 1) ; les variantes
// du Scripté sans garde ni dehors ; le levier 1 arrêté à y 68.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  DONNEES_BASE, BRECHES_LEVIER_1, RICHESSE_LEVIER_2, donneesEssai, donneesDuLieu, longueurDepart, lieuDedale, jouerDedale,
  verdictDedale, prochainEssai, RefusVerif, VARIANTES, ESSAIS_MAX, scripteDedale,
} from '../tools/verif-dedale.mjs';
import * as VD from '../tools/verif-dedale.mjs';
import { chargerLieu } from '../src/logique/lieux/charger.js';
import { longueursSortie } from '../src/logique/lieux/objectifs-acte2.js';
import { clesChangees, lireRegistre } from '../tools/verifier-recalages.mjs';
import { soumettreJoueur, mondeDe } from '../src/jeu/partie.js';
import { coeurDeDepart } from '../src/logique/coeur.js';

// (lot L2R) le levier 5 : les quantités essayées et les places des relais (lus par l'espace de noms, pour qu'un essai
// échoue seul tant que l'outil ne les exporte pas)
const { RELAIS_LEVIER_5, PLACES_RELAIS } = VD;
// (lot L2D) le seuil d'adoption de la décision 112 (e) et la borne rouverte de J3-60 (5)
const { seuilL2d, L0_MIN, L0_MAX } = VD;
const OUTIL = fileURLToPath(new URL('../tools/verif-dedale.mjs', import.meta.url));
const REGISTRE = fileURLToPath(new URL('../docs/v2/j3/recalages.md', import.meta.url));

// Refondu au lot L2R (décisions 108 b et 109 D1 : le levier 5, gisements relais, au tableau « Leviers » ; les données d'un
// essai portent `relais`). Forme d'avant : le nom « … les leviers 1 et 2 ne changent que les clés … ; 3 et 4 y sont des
// règles du directeur », et
//     assert.deepEqual(DONNEES_BASE, { brecheC: 70, richesseG3: 20 });
//     assert.deepEqual(leviers.map(l => l.levier), ['1', '2', '3 (directeur)', '4 (directeur)']);
// Refondu au lot L2D (décision 112 b : les relais de 598 S sont au lieu ; le levier 5 change leur quantité). Forme d'avant :
//     assert.deepEqual(DONNEES_BASE, { brecheC: 70, richesseG3: 20, relais: 0 });
//     for (const q of RELAIS_LEVIER_5) assert.deepEqual(clesChangees(base, donneesEssai(base, { relais: q })).sort(), de('5').cles.sort(), …);
test('verif-dedale (1) : la base est dedale.json ; les leviers 1, 2 et 5 ne changent que les clés que le registre des recalages (tableau « Leviers ») donne au Dédale ; 3 et 4 y sont des règles du directeur', () => {
  const base = lieuDedale();
  assert.deepEqual(donneesDuLieu(base), DONNEES_BASE);
  assert.deepEqual(DONNEES_BASE, { brecheC: 70, richesseG3: 20, relais: 598 });
  assert.deepEqual(clesChangees(base, donneesEssai(base, DONNEES_BASE)), [], 'l\'essai de base est le lieu');
  const l1 = donneesEssai(base, { brecheC: 68 });
  assert.deepEqual(l1.murs.anneaux[2].breches[0], { x0: 96, y0: 68, x1: 106, y1: 72 }, 'deux rangées vers l\'est (vers y 62)');
  const l2 = donneesEssai(base, { richesseG3: RICHESSE_LEVIER_2 });
  assert.equal(l2.gisements[3].richesse10, 25);
  const leviers = lireRegistre(readFileSync(REGISTRE, 'utf8')).leviers.filter(l => l.lieu === 'dedale');
  const de = n => leviers.find(l => l.levier.replace(/\s*\(directeur\)/, '') === n);
  // refondu au lot S1-1f (décision 154 a du J3 : pousseChoisie, une règle de lieu du directeur, déclarée au registre hors des
  // leviers du § 3.1) ; forme d'avant : « assert.deepEqual(leviers.map(l => l.levier), ['1', '2', '3 (directeur)', '4 (directeur)', '5']); »
  // refondu à la tâche S1-2a1 (décision 158 b du J3 : la notion route et la donnée ordres, une règle de lieu du directeur) ; forme
  // d'avant : « assert.deepEqual(leviers.map(l => l.levier), ['1', '2', '3 (directeur)', '4 (directeur)', '5', '154 a (directeur)']); »
  // (lot T2b-1a, décision 191 a : `coeurFixe`, une règle de lieu du directeur ; forme d'avant : la même liste sans elle)
  // (lot T3-1, décisions 230 c et f : `coeurCourt`, puis la Curiosité à 0, le service, l'usure, [D'abord] et [Tenir], des règles de lieu du directeur ; forme d'avant : la même liste sans elles)
  assert.deepEqual(leviers.map(l => l.levier), ['1', '2', '3 (directeur)', '4 (directeur)', '5', '154 a (directeur)', '158 b (directeur)', '191 a (directeur)', '230 c (directeur)', '230 f (directeur)', '279 b (directeur)']);
  assert.deepEqual([de('279 b').cles, base.tresorMinJoueur], [['tresorMinJoueur'], 5]);   // (lot T3-6, décision 279 b : le seuil de Premier contact, une règle de lieu du directeur ; forme d'avant : la liste sans elle)
  assert.deepEqual([de('158 b').cles, base.notions.indexOf('route'), base.ordres], [['notions[15]', 'ordres', 'aides[6]'], 15, ['prendre', 'explorer', 'tenir', 'route', 'relier']]);   // (T3-1, 230 f : [Tenir] s'ouvre ; forme d'avant : sans lui) (refondu à la tâche S1-2a2, décision 158 b : Le dédale ouvre Relier, une aide ; forme d'avant : « [['notions[15]', 'ordres'], 15, ['prendre', 'explorer', 'route']] »)
  assert.deepEqual([de('154 a').cles, base.pousseChoisie], [['pousseChoisie'], 1]);
  assert.deepEqual([de('191 a').cles, base.coeurFixe], [['coeurFixe'], 1]);
  assert.deepEqual([de('230 c').cles, base.coeurCourt], [['coeurCourt'], 1]);
  assert.deepEqual([de('230 f').cles, base.curiositeDepart, base.service, base.usure, base.notions[16], base.aides[7]], [['curiositeDepart', 'service', 'usure', 'usureMorsure', 'notions[16]', 'aides[7]', 'ordres'], 0, 'relatif', 300, 'priorite', 'tenir']);
  assert.deepEqual(clesChangees(base, l1).sort(), de('1').cles.sort(), 'levier 1 : ses clés au registre');
  assert.deepEqual(clesChangees(base, l2).sort(), de('2').cles.sort(), 'levier 2 : ses clés au registre');
  for (const q of RELAIS_LEVIER_5.filter(x => x !== DONNEES_BASE.relais)) assert.deepEqual(clesChangees(base, donneesEssai(base, { relais: q })).sort(), de('5').cles.sort(), `levier 5 (${q} S) : ses clés au registre`);
  assert.match(de('5').decision, /décision 112/);
  assert.match(de('1').pas, /148 à 154/, 'levier 1 : la borne rouverte de J3-60 (5)');
  assert.match(de('5').decision, /décision 108/);
  assert.deepEqual([de('3').cles, de('4').cles], [[], []], 'leviers 3 et 4 : des règles, aucune clé de données');
  assert.match(de('4').decision, /décision 38/);
});

// Refondu au lot L2D (décision 112 a : la borne de J3-60 (5) devient « L0 adopté ± 3 », 148 à 154 pas ; le levier 1
// garde ses pas de 2 rangées dans la borne : y 68, L0 150, puis y 66, L0 148). Forme d'avant : le nom « … (L0 151 à la
// base, 150 à y 68) … », et
//     assert.deepEqual([...BRECHES_LEVIER_1], [68]);
//     for (const v of [69, 66, 64, 72]) assert.throws(() => donneesEssai(base, { brecheC: v }), /brèche de l'anneau C/, `brèche ${v}`);
test('verif-dedale (1) : le levier 1 reste dans la borne de J3-60 (5), L0 adopté ± 3 (148 à 154 ; L0 151 à la base, 150 à y 68, 148 à y 66) ; toute autre valeur est refusée', () => {
  const base = lieuDedale();
  assert.equal(longueurDepart(base), 151);
  assert.deepEqual([L0_MIN, L0_MAX], [148, 154]);
  assert.deepEqual([...BRECHES_LEVIER_1], [68, 66]);
  assert.equal(longueurDepart(donneesEssai(base, { brecheC: 68 })), 150);
  assert.equal(longueurDepart(donneesEssai(base, { brecheC: 66 })), 148);
  for (const v of [69, 64, 72]) assert.throws(() => donneesEssai(base, { brecheC: v }), /brèche de l'anneau C/, `brèche ${v}`);
  for (const v of [15, 21, 30]) assert.throws(() => donneesEssai(base, { richesseG3: v }), /richesse10 de G3/, `richesse ${v}`);
});

// Lot L2R (décision 108 b) : le levier 5, des gisements relais sur le seul chemin de sortie, un par couloir (A, B, C), aux
// pas 40, 75 et 140, en (55, 77), (37, 46) et (92, 61), gisements 7, 8 et 9 ; 299, puis 598, puis 897 S par relais (comme
// b1 : rayon 2, richesse 1,5, odorat 6 ; parCellule 23, 46, 69 sur 13 cellules) ; jamais dans un cul-de-sac ; le chemin
// (151 pas) ne change pas.
// Refondu au lot L2D (décision 112 b : les relais sont au lieu, 598 S, aux pas 41, 76 et 109 ; G3 au pas 128). Forme
// d'avant : le nom « … (pas 40, 75, 140) … », et
//     assert.deepEqual(PLACES_RELAIS.map(r => [...r]), [[7, 55, 77], [8, 37, 46], [9, 92, 61]]);
//     assert.deepEqual(PLACES_RELAIS.map(([, x, y]) => 151 - L[y * m.L + x]), [40, 75, 140], 'aux pas 40, 75, 140 du chemin');
//     assert.deepEqual(donneesEssai(base, { relais: 0 }).gisements.length, 7, 'sans relais, les 7 gisements du § 3.5');
test('verif-dedale (1) bis : le levier 5 — trois relais sur le chemin (pas 41, 76, 109), disques libres de mur, 598 S au lieu, 299 ou 897 S à l\'essai ; le chemin reste de 151 pas ; toute autre quantité est refusée', () => {
  const base = lieuDedale();
  assert.deepEqual([...RELAIS_LEVIER_5], [299, 598, 897]);
  assert.deepEqual(PLACES_RELAIS.map(r => [...r]), [[7, 54, 77], [8, 36, 45], [9, 71, 32]]);
  assert.deepEqual(base.gisements.slice(7), PLACES_RELAIS.map(([numero, x, y]) => ({ numero, x, y, rayon: 2, parCellule: 46, richesse10: 15, odorat: 6 })), 'au lieu : 598 S');
  for (const q of RELAIS_LEVIER_5) {
    const d = donneesEssai(base, { relais: q });
    assert.deepEqual(d.gisements.slice(7), PLACES_RELAIS.map(([numero, x, y]) => ({ numero, x, y, rayon: 2, parCellule: q / 13, richesse10: 15, odorat: 6 })), `${q} S`);
    assert.deepEqual(donneesDuLieu(d), { ...DONNEES_BASE, relais: q });
    const m = chargerLieu(structuredClone(d), { graine: 1 }), L = longueursSortie(m, d.objectif.zone);
    assert.equal(L[62 * m.L + 62], 151, 'le chemin ne change pas');
    assert.deepEqual(PLACES_RELAIS.map(([, x, y]) => 151 - L[y * m.L + x]), [41, 74, 109], 'aux pas 41, 76 (2 pas de détour) et 109 du chemin');
    for (const [, x, y] of PLACES_RELAIS) for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
      if (dx * dx + dy * dy <= 4) assert.notEqual(m.mur[(y + dy) * m.L + x + dx], 1, `relais (${x}, ${y}) : (${x + dx}, ${y + dy}) libre`);
    }
  }
  assert.equal(base.gisements.length, 10, 'les 7 gisements du § 3.5 et les trois relais');
  for (const v of [0, 100, 300, 1196]) assert.throws(() => donneesEssai(base, { relais: v }), /relais/, `relais ${v}`);
});

test('verif-dedale (2) : une partie rend sa ligne (l0, avance, deplacer, trésor et prélèvement par pouls, traversée, cœur de départ, matière) ; même graine, même empreinte', () => {
  const a = jouerDedale({ graine: 1, variante: 'inerte', duree: 600 }), b = jouerDedale({ graine: 1, variante: 'inerte', duree: 600 });
  assert.equal(a.empreinteFin, b.empreinteFin);
  assert.deepEqual([a.lieu, a.variante, a.graine, a.l0, a.tics], ['dedale', 'inerte', 1, 151, 600]);
  assert.deepEqual(a.donnees, DONNEES_BASE);
  assert.equal(a.issue.etat, 'enCours');
  assert.equal(a.ticGagne, null);
  assert.equal(a.ticSortie, null);
  assert.equal(a.tresor.length, 10, 'une valeur par fin de pouls (tics 60 à 600)');
  assert.equal(a.prelevement.length, 10);
  assert.ok(a.prelevement.every(x => x >= 0) && a.prelevement.some(x => x > 0), 'le cœur prélève');
  assert.ok(a.avance.max >= 0 && a.avance.max < 100 && a.avance.tic100 === null);
  assert.deepEqual(a.deplacer, { premiereCommande: null, premierPas: null, pas: 0, commandes: 0 });
  assert.equal(a.traversee, null, 'sans pas commandé, aucune traversée');
  assert.equal(a.coeurDepart.sortie, null);
  assert.equal(a.coeurDepart.rayon2Max, 0, 'le cœur de départ n\'a pas bougé du centre');
  assert.ok(a.matiere.ecartMax < 1e-9, `matière ${a.matiere.ecartMax}`);
  assert.equal(a.score, Math.min(a.avancement, 0.999));
});

test('verif-dedale (2) : sous l\'expert (graine 1), la première commande deplacerCoeur, le premier pas commandé, les pas et la traversée (S prélevé, durée, r) sont relevés', () => {
  const l = jouerDedale({ graine: 1, variante: 'expert', duree: 900 });
  assert.ok(l.deplacer.premiereCommande !== null && l.deplacer.premierPas !== null, JSON.stringify(l.deplacer));
  assert.ok(l.deplacer.premierPas > l.deplacer.premiereCommande, 'le pas suit la commande');
  assert.ok(l.deplacer.pas >= 1 && l.deplacer.commandes >= 1);
  assert.equal(l.commandes.deplacerCoeur, l.deplacer.commandes);
  const t = l.traversee;
  assert.equal(t.debut, l.deplacer.premierPas);
  assert.equal(t.fin, l.tics - 1, 'sans sortie, la fenêtre va au dernier tic joué');
  assert.equal(t.secondes, (t.fin - t.debut) / 10);
  assert.ok(Math.abs(t.r - t.preleve / t.secondes) < 1e-12);
  assert.ok(t.preleve > 0 && t.coeursMax >= 1 && t.exact === (t.coeursMax <= 1));
});

// Refondu au lot L2, tâche 2 (le Scripté du Dédale est écrit). Forme d'avant :
//   test('verif-dedale (3) : les variantes du Scripté attendent la tâche 2 (refus qui la nomme) ; une fabrique passée par
//   un essai est jouée', () => {
//     for (const v of ['complet', 'sansDeplacer', 'autoCoupe']) {
//       assert.equal(VARIANTES[v].automate, 'scripte');
//       assert.throws(() => jouerDedale({ graine: 1, variante: v, duree: 10 }), e => e instanceof RefusVerif && /tâche 2 du lot L2/.test(e.message), v);
//     }
//     … (la suite inchangée)
// Refondu au lot L2D (décision 112 d : le Scripté garde ses morceaux en options, le plus simple qui tient est pris par
// défaut ; garde et dehors tiennent le seuil (e)). Forme d'avant :
//     assert.deepEqual(VARIANTES.sansDeplacer.options, { sansDeplacer: true });
//     assert.deepEqual(VARIANTES.autoCoupe.options, { autoCoupe: true });
//     assert.deepEqual(recues, [{ sansDeplacer: true }]);
// Refondu au lot L2, tâche 4 (décision 115 a : la politique prend garde et dehors par défaut, l'outil ne les porte plus).
// Formes d'avant (lot L2D) :
//     assert.deepEqual(VARIANTES.complet.options, { garde: true, dehors: true });
//     assert.deepEqual(VARIANTES.sansDeplacer.options, { sansDeplacer: true, garde: true, dehors: true });
//     assert.deepEqual(VARIANTES.autoCoupe.options, { autoCoupe: true, garde: true, dehors: true });
//     assert.deepEqual(recues, [{ sansDeplacer: true, garde: true, dehors: true }]);
// Le Scripté de chaque variante joue toujours garde et dehors (assertion sur la mémoire, inchangée).
test('verif-dedale (3) : les variantes du Scripté sont jouées par le Scripté du Dédale (tâche 2), garde et dehors par défaut de la politique (décision 115 a), l\'outil ne portant que l\'option de la variante ; une fabrique passée par un essai est jouée', () => {
  for (const v of ['complet', 'sansDeplacer', 'autoCoupe']) {
    assert.equal(VARIANTES[v].automate, 'scripte');
    const S = scripteDedale(VARIANTES[v].options);
    assert.equal(S.nom, 'dedale', v);
    assert.deepEqual([S.memoire.parade, S.memoire.sansDeplacer, S.memoire.autoCoupe], [true, v === 'sansDeplacer', v === 'autoCoupe'], v);
    assert.deepEqual([S.memoire.garde, S.memoire.dehors, S.memoire.remplir, S.memoire.sansGrandir, S.memoire.traine], [true, true, false, false, false], v);
    const l = jouerDedale({ graine: 1, variante: v, duree: 10 });
    assert.deepEqual([l.variante, l.graine, l.tics, l.l0], [v, 1, 10, 151], v);
    assert.ok(l.commandes.appeler >= 1, `${v} : les Appels du tic 0 (${JSON.stringify(l.commandes)})`);
  }
  assert.deepEqual(VARIANTES.complet.options, {});
  assert.deepEqual(VARIANTES.sansDeplacer.options, { sansDeplacer: true });
  assert.deepEqual(VARIANTES.autoCoupe.options, { autoCoupe: true });
  // un « Scripté » d'essai : au tic 300, deplacerCoeur vers une cellule de son corps ; il reçoit les options de la variante
  const recues = [];
  const politique = options => {
    recues.push(options);
    return { avant() {}, apres(P) {
      const m = mondeDe(P);
      if (m.tic !== 300) return;
      const org = m.organismes[1], H = coeurDeDepart(org);
      let cible = -1;
      for (let a = 0; a < org.n; a++) { const i = org.liste[a]; if (i !== H.cellule && Math.abs(i % m.L - 62) + Math.abs(((i / m.L) | 0) - 62) === 2) { cible = i; break; } }
      soumettreJoueur(P, { type: 'deplacerCoeur', coeur: 0, x: cible % m.L, y: (cible / m.L) | 0 });
    } };
  };
  const l = jouerDedale({ graine: 1, variante: 'sansDeplacer', duree: 400, politique });
  assert.deepEqual(recues, [{ sansDeplacer: true }]);
  assert.equal(l.deplacer.premiereCommande, 300);
  assert.ok(l.deplacer.pas >= 1, `pas ${l.deplacer.pas}`);
  assert.ok(l.coeurDepart.rayon2Max > 0, 'le cœur de départ a bougé');
});

// --------------------------------------------------------------------------------------------- verdict (lignes fabriquées)

const ligne = (variante, graine, o = {}) => ({
  lieu: 'dedale', variante, graine, donnees: { ...DONNEES_BASE }, ticGagne: null, avancement: 0.5,
  traversee: null, coeurDepart: { rayon2Max: 0, sortie: null, mort: null }, g3: { ticTenu: null }, avance: { max: 0, tic100: null },
  deplacer: { premiereCommande: null, premierPas: null, pas: 0, commandes: 0 }, ...o,
});
const serie = (variante, [a, b], f = () => ({})) => Array.from({ length: b - a + 1 }, (_, k) => ligne(variante, a + k, f(a + k)));
const gagnee = (tic, r = 0.5) => ({ ticGagne: tic, traversee: { debut: 1800, fin: tic, preleve: r * (tic - 1800) / 10, secondes: (tic - 1800) / 10, r, coeursMax: 1, exact: true }, coeurDepart: { rayon2Max: 1800, sortie: tic, mort: null }, g3: { ticTenu: 3000 } });
const arene = (graine, gagne) => ({ critere: '73c', lieu: 'dedale', automate: 'novice', fermer: 'deplacerCoeur', bras: 'prive', graine, gagne, ticGagne: gagne ? 5000 : null });

test('verif-dedale (4) : J3-68 — victoire avant le tic 7 200 sur chacune des graines 1 à 10 ; sans ces lignes, refus ; une graine deux fois, refus', () => {
  const C = serie('complet', [1, 10], () => gagnee(6300));
  const v = verdictDedale(C);
  assert.deepEqual([v.passe, v.tient.j368, v.juges], [true, true, ['J3-68']]);
  assert.deepEqual(v.absents, ['J3-74', 'J3-73 a', 'J3-73 b', 'J3-73 c', 'J3-70']);
  assert.equal(v.detail.j368.medianeTv, 6300);
  const tard = serie('complet', [1, 10], g => gagnee(g === 4 ? 7200 : 6300));
  assert.deepEqual(verdictDedale(tard).manques, ['J3-68'], 'au tic 7 200, ce n\'est plus « avant le tic 7 200 »');
  const perdue = serie('complet', [1, 10], g => (g === 7 ? {} : gagnee(6000)));
  assert.equal(verdictDedale(perdue).tient.j368, false);
  assert.throws(() => verdictDedale(C.slice(1)), /graines 1 à 10 du Scripté complet/);
  assert.throws(() => verdictDedale([...C, ligne('complet', 3)]), /la graine 3 deux fois/);
  assert.equal(verdictDedale(serie('complet', [1, 10], g => gagnee(g === 2 ? 6700 : 6000))).detail.j368.apres1100, 1, 'une sortie après 11:00');
});

test('verif-dedale (4) : J3-74 — la moyenne de r sur les graines 1 à 20 du Scripté complet ≥ 0,4 S/s ; une partie sans pas compte 0', () => {
  const r20 = r => serie('complet', [1, 20], g => gagnee(6000, r(g)));
  assert.equal(verdictDedale(r20(() => 0.4)).tient.j374, true);
  assert.equal(verdictDedale(r20(() => 0.399)).tient.j374, false);
  // la moyenne, et non le minimum : 0,3 et 0,5 en alternance tiennent
  assert.equal(verdictDedale(r20(g => (g % 2 ? 0.3 : 0.5))).tient.j374, true);
  // les graines 11 à 20 comptent : fortes sur 1 à 10, faibles ensuite, la moyenne manque
  const v = verdictDedale(r20(g => (g <= 10 ? 0.6 : 0.1)));
  assert.equal(v.tient.j374, false);
  assert.ok(Math.abs(v.detail.j374.moyenne - 0.35) < 1e-12);
  const sansPas = [...serie('complet', [1, 10], () => gagnee(6000, 0.45)), ...serie('complet', [11, 20], g => (g === 11 ? {} : gagnee(6000, 0.45)))];
  const w = verdictDedale(sansPas);
  assert.equal(w.detail.j374.sansPas, 1);
  assert.ok(Math.abs(w.detail.j374.moyenne - 0.45 * 19 / 20) < 1e-12);
});

test('verif-dedale (4) : J3-73 — sansDeplacer et autoCoupe : le cœur de départ ne sort jamais du disque (graines 1 à 20) ; bras (c) : les lignes de l\'arène, bras privé, aucune victoire', () => {
  const C = serie('complet', [1, 10], () => gagnee(6000));
  const reste = serie('sansDeplacer', [1, 20]), coupe = serie('autoCoupe', [1, 20]);
  const prive = Array.from({ length: 20 }, (_, k) => arene(k + 1, false)), muni = Array.from({ length: 20 }, (_, k) => ({ ...arene(k + 1, true), bras: 'muni' }));
  const v = verdictDedale([...C, ...reste, ...coupe, ...prive, ...muni]);
  assert.deepEqual([v.tient.j373a, v.tient.j373b, v.tient.j373c], [true, true, true]);
  // une sortie du cœur de départ sous sansDeplacer, même sans victoire relevée
  const sort = serie('sansDeplacer', [1, 20], g => (g === 9 ? { coeurDepart: { rayon2Max: 1800, sortie: 6100, mort: null } } : {}));
  const w = verdictDedale([...C, ...sort]);
  assert.equal(w.tient.j373a, false);
  assert.deepEqual(w.detail.j373a.sorties, [9]);
  const c = verdictDedale([...C, ...prive.map(l => (l.graine === 14 ? { ...l, gagne: true } : l))]);
  assert.deepEqual([c.tient.j373c, c.detail.j373c.sorties], [false, [14]]);
  // une graine manque : le bras n'est pas jugé
  assert.ok(verdictDedale([...C, ...reste.slice(0, 19)]).absents.includes('J3-73 a'));
});

test('verif-dedale (4) : J3-70 — sur 11 à 30, le Scripté gagne ≥ 18, inerte ≤ aléatoire ≤ naïf ≤ Scripté à une graine près, l\'inerte ne gagne aucune graine, l\'aléatoire perd ≥ 14', () => {
  const C = serie('complet', [1, 10], () => gagnee(6000));
  const v = (k, gc, gn, ga, gi) => verdictDedale([...C,
    ...serie('complet', [11, 30], g => (g - 11 < gc ? gagnee(6000) : {})), ...serie('naif', [11, 30], g => (g - 11 < gn ? gagnee(6500) : {})),
    ...serie('aleatoire', [11, 30], g => (g - 11 < ga ? gagnee(6500) : {})), ...serie('inerte', [11, 30], g => (g - 11 < gi ? gagnee(6500) : {}))])[k];
  assert.equal(v('tient', 18, 5, 2, 0).j370, true);
  assert.equal(v('tient', 17, 5, 2, 0).j370, false, 'le Scripté sous 18');
  assert.equal(v('tient', 18, 5, 2, 1).j370, false, 'l\'inerte gagne une graine');
  assert.equal(v('tient', 18, 5, 7, 0).j370, false, 'l\'aléatoire perd 13 graines');
  assert.equal(v('tient', 18, 3, 4, 0).j370, true, 'aléatoire au-dessus du naïf d\'une graine : à une graine près');
  assert.equal(v('tient', 18, 3, 5, 0).j370, false, 'aléatoire au-dessus du naïf de deux graines');
  assert.equal(v('tient', 18, 20, 2, 0).j370, false, 'naïf au-dessus du Scripté de deux graines');
  assert.equal(v('detail', 18, 5, 2, 0).j370.naifPerd, 15);
});

// Refondu au lot L2R (décision 108 h : prochainEssai suit l'ordre levier 1, levier 2, levier 5, levier 3). Forme d'avant :
// le nom « … 1 (brèche C), puis 2 (G3) si r < 0,4 alors que G3 est tenu, puis 3 (directeur) … », et
//     const p3 = prochainEssai([essai(DONNEES_BASE, sansG3), essai(p1.donnees, sansG3)]);
//     assert.deepEqual([p3.action, p3.levier], ['directeur', '3 (directeur)']);
//     assert.match(p3.raison, /prix d'un pas du cœur/);
//     const p4 = prochainEssai([essai(DONNEES_BASE, lent), essai(p1.donnees, lent), essai(p2.donnees, lent)]);
//     assert.deepEqual([p4.action, p4.levier], ['directeur', '3 (directeur)']);
// et les données attendues de p1 et p2 sans `relais` ({ brecheC: 68, richesseG3: 20 }, { brecheC: 68, richesseG3: 25 }).
// Lot L2D (décision 112 e) : le seuil d'adoption d'une variante du Dédale, sur les graines 1 à 10 — le Scripté complet gagne
// les 10 ; son tic de sortie médian est de 0,75 à 0,96 de la fin (5 400 à 6 912 pour 7 200) ; r moyen ≥ 0,4 S/s ; aucune
// sortie sous sansDeplacer, sous autoCoupe, ni pour le novice privé de deplacerCoeur (arène, bras privé) ; un cul-de-sac
// (b1 ou b2) tenu dans 5 parties au moins du Scripté complet. Une condition sans ses lignes n'est pas jugée (tient null).
const cds = tic => ({ culsDeSac: { b1: tic, b2: null, b1Fin: false, b2Fin: false } });
test('verif-dedale (4) ter : le seuil d\'adoption de la décision 112 (e) — 10 victoires, tic médian de 0,75 à 0,96 de la fin, r moyen ≥ 0,4, aucune sortie sous sansDeplacer, autoCoupe et pour le novice privé, un cul-de-sac tenu dans 5 parties sur 10', () => {
  const C = (f = () => ({})) => serie('complet', [1, 10], g => ({ ...gagnee(6000, 0.5), ...(g <= 5 ? cds(1200) : {}), ...f(g) }));
  const sd = serie('sansDeplacer', [1, 10]), ac = serie('autoCoupe', [1, 10]), nv = Array.from({ length: 10 }, (_, k) => arene(k + 1, false));
  const S = (c = C(), o = {}) => seuilL2d([...c, ...(o.sd ?? sd), ...(o.ac ?? ac), ...(o.nv ?? nv)]);
  const v = S();
  assert.equal(v.tient, true, JSON.stringify(v));
  assert.deepEqual(v.absents, []);
  assert.deepEqual([v.conditions.victoires.valeur, v.conditions.culsDeSac.valeur], [10, 5]);
  assert.ok(Math.abs(v.conditions.fenetre.valeur - 6000 / 7200) < 1e-12);
  assert.ok(Math.abs(v.conditions.r.valeur - 0.5) < 1e-12);
  // la fenêtre du tic médian, bornes comprises
  assert.equal(S(C(() => gagnee(6912, 0.5))).tient, true, '0,96 de la fin');
  assert.equal(S(C(() => gagnee(6920, 0.5))).conditions.fenetre.tient, false, 'au-delà de 0,96');
  assert.equal(S(C(() => gagnee(5400, 0.5))).tient, true, '0,75 de la fin');
  assert.equal(S(C(() => gagnee(5390, 0.5))).tient, false, 'avant 0,75');
  // r moyen
  assert.equal(S(C(() => gagnee(6000, 0.399))).conditions.r.tient, false);
  // une partie perdue
  const perdue = S(C(g => (g === 8 ? { ticGagne: null, traversee: null } : {})));
  assert.deepEqual([perdue.tient, perdue.conditions.victoires.valeur], [false, 9]);
  // les culs-de-sac : 4 parties ne suffisent pas ; b2 compte comme b1
  assert.equal(S(C(g => (g === 5 ? { culsDeSac: { b1: null, b2: null, b1Fin: false, b2Fin: false } } : {}))).conditions.culsDeSac.tient, false);
  assert.equal(S(C(g => (g === 5 ? { culsDeSac: { b1: null, b2: 3000, b1Fin: false, b2Fin: true } } : {}))).tient, true);
  // les sorties sans deplacerCoeur
  const sort = S(C(), { sd: serie('sansDeplacer', [1, 10], g => (g === 4 ? { coeurDepart: { rayon2Max: 1800, sortie: 6100, mort: null } } : {})) });
  assert.deepEqual([sort.tient, sort.conditions.sansDeplacer.valeur], [false, [4]]);
  assert.equal(S(C(), { ac: serie('autoCoupe', [1, 10], g => (g === 6 ? gagnee(7000) : {})) }).conditions.autoCoupe.tient, false);
  assert.deepEqual(S(C(), { nv: nv.map(l => (l.graine === 3 ? { ...l, gagne: true } : l)) }).conditions.novice.valeur, [3]);
  // une variante sans ses lignes : non jugée
  const sans = S(C(), { ac: [] });
  assert.deepEqual([sans.tient, sans.absents, sans.conditions.autoCoupe.tient], [null, ['autoCoupe'], null]);
  // la fin lue dans la ligne (décision 112 c : la fin du lieu peut changer)
  assert.equal(S(C(() => ({ ...gagnee(8000, 0.5), fin: 9000 }))).conditions.fenetre.tient, true, '8 000 / 9 000');
});

// Refondu au lot L2D (décision 112 : les relais de 598 S au lieu, la borne de J3-60 (5) à 148 à 154 ; le levier 1 a deux pas,
// y 68 puis y 66 ; le levier 5 n'a plus que 897 S au-dessus de la base). Forme d'avant (lot L2R) :
//     assert.deepEqual([p1.action, p1.levier, p1.donnees], ['essai', '1', { brecheC: 68, richesseG3: 20, relais: 0 }]);
//     const p2 = prochainEssai([essai(DONNEES_BASE, lent), essai(p1.donnees, lent)]);
//     assert.deepEqual([p2.action, p2.levier, p2.donnees], ['essai', '2', { brecheC: 68, richesseG3: 25, relais: 0 }]);
//     const p3 = prochainEssai([essai(DONNEES_BASE, sansG3), essai(p1.donnees, sansG3)]);
//     assert.deepEqual([p3.action, p3.levier, p3.donnees], ['essai', '5', { brecheC: 68, richesseG3: 20, relais: 299 }]);
//     (puis 598, puis 897, puis le levier 3) ; après le levier 2 :
//     assert.deepEqual([p4.action, p4.levier, p4.donnees], ['essai', '5', { brecheC: 68, richesseG3: 25, relais: 299 }]);
test('verif-dedale (5) : le levier suivant — 1 (brèche C, y 68 puis 66), puis 2 (G3) si r < 0,4 alors que G3 est tenu, puis 5 (relais à 897 S), puis 3 (directeur) ; J3-73 qui manque : levier 4 (directeur, décision 38) ; tenu ; au plus 8 essais', () => {
  const essai = (donnees, lignes) => ({ donnees, verdict: verdictDedale(lignes) });
  const tenu = serie('complet', [1, 10], () => gagnee(6000, 0.5));
  assert.equal(prochainEssai([essai(DONNEES_BASE, tenu)]).action, 'tenu');
  const lent = serie('complet', [1, 10], g => (g === 3 ? {} : gagnee(6000, 0.3)));
  const p1 = prochainEssai([essai(DONNEES_BASE, lent)]);
  assert.deepEqual([p1.action, p1.levier, p1.donnees], ['essai', '1', { brecheC: 68, richesseG3: 20, relais: 598 }]);
  // une sortie médiane après 11:00, toutes gagnées : le levier 1 aussi (§ 3.5 ; décision 115 e : « sort après 11:00 » se
  // lit sur la médiane). Refondu au lot L2, tâche 4 ; forme d'avant (une seule sortie tardive suffisait) :
  //     const tard = serie('complet', [1, 10], g => gagnee(g === 5 ? 6800 : 6000, 0.5));
  //     assert.equal(prochainEssai([essai(DONNEES_BASE, tard)]).levier, '1');
  const tard = serie('complet', [1, 10], g => gagnee(g <= 4 ? 6000 : 6700, 0.5));
  assert.equal(prochainEssai([essai(DONNEES_BASE, tard)]).levier, '1', 'médiane 6 700 > 6 600');
  const uneTard = serie('complet', [1, 10], g => gagnee(g === 5 ? 6800 : 6000, 0.5));
  assert.equal(prochainEssai([essai(DONNEES_BASE, uneTard)]).action, 'tenu', 'une sortie après 11:00, médiane 6 000 : tenu');
  const bord = serie('complet', [1, 10], g => gagnee(g <= 5 ? 6000 : 7200 - 1, 0.5));
  assert.equal(prochainEssai([essai(DONNEES_BASE, bord)]).action, 'tenu', 'médiane (6 000 + 7 199) / 2 = 6 599,5 : tenu');
  const p1b = prochainEssai([essai(DONNEES_BASE, lent), essai(p1.donnees, lent)]);
  assert.deepEqual([p1b.action, p1b.levier, p1b.donnees], ['essai', '1', { brecheC: 66, richesseG3: 20, relais: 598 }], 'le second pas du levier 1, dans la borne rouverte');
  const p2 = prochainEssai([essai(DONNEES_BASE, lent), essai(p1.donnees, lent), essai(p1b.donnees, lent)]);
  assert.deepEqual([p2.action, p2.levier, p2.donnees], ['essai', '2', { brecheC: 66, richesseG3: 25, relais: 598 }]);
  // G3 jamais tenu : le levier 2 ne s'applique pas, le suivant est le 5 (897 S : la base en porte 598), puis le 3
  const sansG3 = lent.map(l => ({ ...l, g3: { ticTenu: null } }));
  const p3 = prochainEssai([essai(DONNEES_BASE, sansG3), essai(p1.donnees, sansG3), essai(p1b.donnees, sansG3)]);
  assert.deepEqual([p3.action, p3.levier, p3.donnees], ['essai', '5', { brecheC: 66, richesseG3: 20, relais: 897 }]);
  assert.match(p3.raison, /pas 41, 76, 109/);
  const p3d = prochainEssai([essai(DONNEES_BASE, sansG3), essai(p1.donnees, sansG3), essai(p1b.donnees, sansG3), essai(p3.donnees, sansG3)]);
  assert.deepEqual([p3d.action, p3d.levier], ['directeur', '3 (directeur)']);
  assert.match(p3d.raison, /prix d'un pas du cœur/);
  // après le levier 2, le levier 5 (avant le 3)
  const p4 = prochainEssai([essai(DONNEES_BASE, lent), essai(p1.donnees, lent), essai(p1b.donnees, lent), essai(p2.donnees, lent)]);
  assert.deepEqual([p4.action, p4.levier, p4.donnees], ['essai', '5', { brecheC: 66, richesseG3: 25, relais: 897 }]);
  // J3-73 qui manque, quel que soit J3-68 : levier 4
  const sort = [...tenu, ...serie('sansDeplacer', [1, 20], g => (g === 2 ? { coeurDepart: { rayon2Max: 1800, sortie: 5000, mort: null } } : {}))];
  const p5 = prochainEssai([essai(DONNEES_BASE, sort)]);
  assert.deepEqual([p5.action, p5.levier], ['directeur', '4 (directeur)']);
  assert.match(p5.raison, /décision 38/);
  const huit = Array.from({ length: ESSAIS_MAX }, () => essai(DONNEES_BASE, lent));
  assert.equal(prochainEssai(huit).action, 'directeur');
});

// Lot L2, tâche 4 (décision 115 e) : prochainEssai ne propose plus de levier quand le seuil 112 (e) tient (l'essai porte
// `seuil`, le résultat de seuilL2d sur ses lignes ; --prochain le lit, « a.jsonl+b.jsonl » joignant le relevé du Scripté et
// les lignes de l'arène du novice privé). Seuil tenu et critères tenus : « tenu », même si la médiane sort après 11:00 ;
// seuil tenu et un critère qui manque : au directeur, sans levier (Choix du lot, lot-l2-4.md). Seuil non tenu ou non jugé :
// les leviers comme avant. Le relevé de la tâche 3 (verif-dedale-l2-3.jsonl et arene-dedale-73c-l2-3.jsonl) : tenu, sans
// levier. Mutations qui doivent le faire échouer : le seuil ignoré ; un levier proposé sous seuil tenu ; la médiane lue
// « une sortie après 11:00 » (max) ; « + » non joint.
test('verif-dedale (5) bis : décision 115 (e) — aucun levier quand le seuil 112 (e) tient ; « sort après 11:00 » lu sur la médiane ; --prochain lit le seuil de chaque essai', () => {
  const essai = (donnees, lignes, seuil) => ({ donnees, verdict: verdictDedale(lignes), ...(seuil === undefined ? {} : { seuil }) });
  const tardMed = serie('complet', [1, 10], g => gagnee(g <= 4 ? 6000 : 6700, 0.5));
  assert.equal(prochainEssai([essai(DONNEES_BASE, tardMed)]).levier, '1', 'sans seuil : le levier 1');
  assert.equal(prochainEssai([essai(DONNEES_BASE, tardMed, { tient: null })]).levier, '1', 'seuil non jugé : le levier 1');
  assert.equal(prochainEssai([essai(DONNEES_BASE, tardMed, { tient: false })]).levier, '1', 'seuil non tenu : le levier 1');
  const t = prochainEssai([essai(DONNEES_BASE, tardMed, { tient: true })]);
  assert.deepEqual([t.action, t.levier], ['tenu', undefined], JSON.stringify(t));
  assert.match(t.raison, /seuil 112 \(e\) tenu.*décision 115 e/);
  const lent = serie('complet', [1, 10], g => (g === 3 ? {} : gagnee(6000, 0.3)));
  const d = prochainEssai([essai(DONNEES_BASE, lent, { tient: true })]);
  assert.deepEqual([d.action, d.levier, d.donnees], ['directeur', undefined, undefined], JSON.stringify(d));
  assert.match(d.raison, /manque : J3-68/);
  // la ligne de commande, sur le relevé de la tâche 3
  const OUTIL = fileURLToPath(new URL('../tools/verif-dedale.mjs', import.meta.url));
  const R = f => fileURLToPath(new URL(`../docs/v2/j3/${f}`, import.meta.url));
  const joint = spawnSync(process.execPath, [OUTIL, '--prochain', `${R('verif-dedale-l2-3.jsonl')}+${R('arene-dedale-73c-l2-3.jsonl')}`], { encoding: 'utf8' });
  assert.equal(joint.status, 0, joint.stderr);
  const pj = JSON.parse(joint.stdout);
  assert.equal(pj.action, 'tenu', joint.stdout);
  assert.match(pj.raison, /seuil 112 \(e\) tenu.*J3-73 c/);
  const seul = spawnSync(process.execPath, [OUTIL, '--prochain', R('verif-dedale-l2-3.jsonl')], { encoding: 'utf8' });
  assert.equal(JSON.parse(seul.stdout).action, 'tenu', `médiane 6 190 : ${seul.stdout}`);
});

// Refondu au lot L2, tâche 2 (le Scripté du Dédale est écrit). Forme d'avant : le nom « … option inconnue et Scripté absent
// (code 2) », et à la fin :
//     const scripte = spawnSync(process.execPath, [OUTIL, '--variante', 'complet', '--graines', '1-1'], { encoding: 'utf8' });
//     assert.equal(scripte.status, 2);
//     assert.match(scripte.stderr, /tâche 2 du lot L2/);
test('verif-dedale (6) : la ligne de commande — --verdict (code 0, puis 1 sur un relevé qui manque), --longueurs, option inconnue (code 2), la variante complet jouée (code 0)', () => {
  const d = mkdtempSync(join(tmpdir(), 'verif-dedale-'));
  try {
    const f = join(d, 'a.jsonl'), g = join(d, 'b.jsonl');
    writeFileSync(f, serie('complet', [1, 10], () => gagnee(6000)).map(l => JSON.stringify(l)).join('\n') + '\n');
    writeFileSync(g, JSON.stringify({ entete: { outil: 'arene' } }) + '\n' + Array.from({ length: 20 }, (_, k) => JSON.stringify(arene(k + 1, k === 4))).join('\n') + '\n' + JSON.stringify({ resume: {} }) + '\n');
    const ok = spawnSync(process.execPath, [OUTIL, '--verdict', f], { encoding: 'utf8' });
    assert.equal(ok.status, 0, ok.stdout + ok.stderr);
    assert.equal(JSON.parse(ok.stdout).tient.j368, true);
    assert.deepEqual(JSON.parse(ok.stdout).seuil112.absents, ['sansDeplacer', 'autoCoupe', 'novice'], '(lot L2D) le seuil de la décision 112 (e), publié');
    const deux = spawnSync(process.execPath, [OUTIL, '--verdict', f, g], { encoding: 'utf8' });
    assert.equal(deux.status, 1, 'le bras (c) de J3-73 manque (graine 5)');
    assert.deepEqual(JSON.parse(deux.stdout).manques, ['J3-73 c']);
    const lg = spawnSync(process.execPath, [OUTIL, '--longueurs'], { encoding: 'utf8' });
    assert.equal(lg.status, 0);
    // (lot L2D : le second pas du levier 1. Forme d'avant : [{ brecheC: 70, l0: 151 }, { brecheC: 68, l0: 150 }])
    assert.deepEqual(lg.stdout.trim().split('\n').map(x => JSON.parse(x)), [{ brecheC: 70, l0: 151 }, { brecheC: 68, l0: 150 }, { brecheC: 66, l0: 148 }]);
    const inconnue = spawnSync(process.execPath, [OUTIL, '--variante', 'inerte', '--inconnue'], { encoding: 'utf8' });
    assert.equal(inconnue.status, 2);
    assert.match(inconnue.stderr, /option inconnue --inconnue/);
    const scripte = spawnSync(process.execPath, [OUTIL, '--variante', 'complet', '--graines', '1-1', '--duree', '20'], { encoding: 'utf8' });
    assert.equal(scripte.status, 0, scripte.stderr);
    const ls = scripte.stdout.trim().split('\n').map(x => JSON.parse(x));
    assert.deepEqual(ls.map(x => [x.variante, x.graine, x.tics]), [['complet', 1, 20]]);
    assert.match(scripte.stderr, /complet graine 1 :/);
  } finally { rmSync(d, { recursive: true, force: true }); }
});

// m1 de contre-l2-1.md (avant la mesure de J3-74) : une partie qui sort — le départ déplacé en (102, 71), à 1 pas de la
// sortie (données d'essai en mémoire) ; une fabrique de Scripté d'essai commande, tous les 30 tics, deplacerCoeur vers la
// cellule de son corps la plus loin du centre du disque, et lit le cumul du cœur (org.etat.cumul.coeur) à chaque tic,
// après l'outil (le même état : apres est appelé après le relevé du tic). L'outil lit le début de la fenêtre au tic où
// il voit l'événement du premier pas (monde.tic = e.tic + 1) et sa fin au tic de la sortie (monde.tic).
test('verif-dedale (7) : la fenêtre de r (J3-74) — traversee.preleve est la différence des cumuls du cœur après le premier pas et à la sortie ; la somme des prélèvements par pouls est le cumul du cœur à la dernière fin de pouls', () => {
  const lieu = lieuDedale(); lieu.depart = { x: 102, y: 71 };
  const C = new Map();
  let premier = null, sortie = null;
  const politique = () => ({
    avant(P) { const m = mondeDe(P); C.set(m.tic, m.organismes[1].etat.cumul.coeur[0]); },
    apres(P, ev) {
      const m = mondeDe(P), org = m.organismes[1], H = coeurDeDepart(org);
      C.set(m.tic, org.etat.cumul.coeur[0]);
      for (const e of ev) if (e.type === 'coeurDeplace' && e.org === 1 && e.cause === 'commande' && premier === null) premier = e.tic;
      if (H !== null && m.tic % 10 === 0 && sortie === null && (H.cellule % m.L - 62) ** 2 + (((H.cellule / m.L) | 0) - 62) ** 2 > 42 * 42) sortie = m.tic;
      if (m.tic % 30 !== 0 || H === null) return;
      let loin = -1, d2 = -1;
      for (let a = 0; a < org.n; a++) { const i = org.liste[a], d = (i % m.L - 62) ** 2 + (((i / m.L) | 0) - 62) ** 2; if (d > d2) { d2 = d; loin = i; } }
      if (loin !== H.cellule) soumettreJoueur(P, { type: 'deplacerCoeur', coeur: 0, x: loin % m.L, y: (loin / m.L) | 0 });
    },
  });
  const l = jouerDedale({ graine: 1, variante: 'complet', lieu, duree: 600, politique });
  assert.equal(l.l0, 1);
  assert.equal(l.issue.etat, 'gagne', JSON.stringify(l.issue));
  const t = l.traversee;
  assert.ok(premier !== null && sortie !== null, `premier pas ${premier}, sortie ${sortie}`);
  assert.deepEqual([t.debut, t.fin, l.ticSortie], [premier, sortie, sortie]);
  assert.ok(C.has(t.debut + 1) && C.has(t.fin));
  assert.equal(t.preleve, C.get(t.fin) - C.get(t.debut + 1), 'le cumul après le tic du premier pas, puis à la sortie');
  assert.ok(t.preleve > 0 && t.preleve !== C.get(t.fin) - C.get(t.debut), 'la fenêtre ne commence pas avant le tic du pas');
  const finPouls = Math.floor((l.tics - 1) / 60) * 60;
  assert.equal(l.prelevement.length, finPouls / 60);
  const somme = l.prelevement.reduce((a, b) => a + b, 0);
  assert.ok(Math.abs(somme - (C.get(finPouls) - C.get(0))) < 1e-9, `Σ prélèvement ${somme} ; cumul ${C.get(finPouls) - C.get(0)}`);
  for (let k = 0; k < l.prelevement.length; k++) assert.ok(Math.abs(l.prelevement[k] - (C.get(60 * (k + 1)) - C.get(60 * k))) < 1e-12, `pouls ${k + 1}`);
});

// Lot L2R (décision 108 f, D5 de lot-l2-2.md) : la durée de la fenêtre de r compte les mêmes tics que le cumul. Le cumul
// court du tic où l'outil voit le premier pas (monde.tic = debut + 1) au tic de la sortie (fin) : fin − debut − 1 tics ;
// la durée d'avant, (fin − debut) / 10, en comptait un de plus. Même partie que (7).
test('verif-dedale (7) bis : la durée de la fenêtre de r (J3-74) compte les tics du cumul — (fin − debut − 1) / 10 à la sortie ; r = preleve / secondes (D5 de lot-l2-2.md)', () => {
  const lieu = lieuDedale(); lieu.depart = { x: 102, y: 71 };
  const politique = () => ({
    avant() {},
    apres(P) {
      const m = mondeDe(P), org = m.organismes[1], H = coeurDeDepart(org);
      if (m.tic % 30 !== 0 || H === null) return;
      let loin = -1, d2 = -1;
      for (let a = 0; a < org.n; a++) { const i = org.liste[a], d = (i % m.L - 62) ** 2 + (((i / m.L) | 0) - 62) ** 2; if (d > d2) { d2 = d; loin = i; } }
      if (loin !== H.cellule) soumettreJoueur(P, { type: 'deplacerCoeur', coeur: 0, x: loin % m.L, y: (loin / m.L) | 0 });
    },
  });
  const l = jouerDedale({ graine: 1, variante: 'complet', lieu, duree: 600, politique });
  assert.equal(l.issue.etat, 'gagne');
  const t = l.traversee;
  assert.equal(t.fin, l.ticSortie);
  assert.equal(t.secondes, (t.fin - t.debut - 1) / 10, `fenêtre ${t.debut} → ${t.fin} : ${t.secondes} s`);
  assert.ok(Math.abs(t.r - t.preleve / t.secondes) < 1e-12);
});

// Lot L2D (décision 112 e ; m2 de contre-l2r.md, l'essai de valeur des culs-de-sac) : la ligne porte b1 et b2 tenus (premier
// tic aux fins de pouls, tenu à la fin) et la fin du lieu ; `brut` joue le lieu tel quel (sans donneesEssai). b2 posé sous la
// goutte, en (62, 67) : tenu dès la fin du premier pouls ; b1, au loin, jamais. Lire le gisement d'à côté (g au lieu de
// g + 1, mutation B1c) rendrait b1 tenu (G0) et b2 jamais (b1).
test('verif-dedale (8) : la ligne porte les culs-de-sac (b1, b2 : premier tic tenu, tenu à la fin) et la fin ; un lieu brut est joué tel quel', () => {
  const lieu = lieuDedale(), b2 = lieu.gisements.find(g => g.numero === 2);
  b2.x = 62; b2.y = 67;
  const l = jouerDedale({ graine: 1, variante: 'inerte', lieu, duree: 130, brut: true });
  assert.deepEqual(l.culsDeSac, { b1: null, b2: 60, b1Fin: false, b2Fin: true });
  assert.equal(l.fin, 7200);
  // brut : les données d'essai ne s'appliquent pas (la brèche C d'un lieu brut reste où elle est)
  const autre = lieuDedale(); autre.murs.anneaux[2].breches[0] = { x0: 96, y0: 64, x1: 106, y1: 68 };
  assert.equal(jouerDedale({ graine: 1, variante: 'inerte', lieu: autre, duree: 10 }).l0, 151, 'sans brut, les données d\'essai remettent la brèche à y 70');
  const b = jouerDedale({ graine: 1, variante: 'inerte', lieu: autre, duree: 10, brut: true });
  assert.equal(b.l0, 146, 'brut : la brèche à y 64, L0 146');
  const base = jouerDedale({ graine: 1, variante: 'inerte', duree: 130 });
  assert.deepEqual(base.culsDeSac, { b1: null, b2: null, b1Fin: false, b2Fin: false });
});

// Lot L2, tâche 3 (vérification ; décision 111, 112 e : « un cul-de-sac atteint, puis rendu ou tenu » ; m-a de
// contre-l2d.md : b2Fin remis à faux quand b2 n'est plus tenu). La ligne porte le suivi des culs-de-sac :
// suiviCulsDeSac { b1Atteint, b2Atteint } (tic de l'événement gisementAtteint du joueur sur b1 ou b2, numéros du lieu 1
// et 2) et { b1Rendu, b2Rendu } (première fin de pouls, après l'atteinte, où aucune cellule du joueur n'est plus sur le
// gisement : le corps l'a quitté). b2 placé en (62, 67), sous la goutte : atteint au premier relevé du sol (tic 9), tenu
// au tic 60 ; une coupe de (50, 64) à (74, 64) au tic 70 sépare b2 du cœur, et le morceau coupé meurt (mesuré : aucune
// cellule du joueur sur b2 dès le tic 80) : rendu au tic 120, plus tenu à la fin. Sans la coupe : ni rendu, tenu à la fin.
test('verif-dedale (8) bis : la ligne suit les culs-de-sac — atteint (événement gisementAtteint), rendu (le corps l\'a quitté, première fin de pouls), tenu à la fin remis à faux', () => {
  const lieu = lieuDedale(), b2 = lieu.gisements.find(g => g.numero === 2);
  b2.x = 62; b2.y = 67;
  const joue = coupe => {
    const vus = [];
    const politique = () => ({
      apres(P, ev) {
        for (const e of ev) if (e.type === 'gisementAtteint' && e.org === 1) vus.push([e.numero, e.tic]);
        if (coupe && mondeDe(P).tic === 70) soumettreJoueur(P, { type: 'couper', x0: 50, y0: 64, x1: 74, y1: 64 });
      },
    });
    return { l: jouerDedale({ graine: 1, variante: 'complet', lieu, duree: 190, brut: true, politique }), vus };
  };
  const a = joue(true);
  assert.deepEqual(a.vus.filter(([n]) => n === 2), [[2, 9]], 'b2 atteint au tic 9 (l\'événement, numéro du lieu)');
  assert.deepEqual(a.l.culsDeSac, { b1: null, b2: 60, b1Fin: false, b2Fin: false }, 'tenu au tic 60, plus tenu à la fin');
  assert.deepEqual(a.l.suiviCulsDeSac, { b1Atteint: null, b2Atteint: 9, b1Rendu: null, b2Rendu: 120 });
  const b = joue(false);
  assert.deepEqual(b.l.culsDeSac, { b1: null, b2: 60, b1Fin: false, b2Fin: true });
  assert.deepEqual(b.l.suiviCulsDeSac, { b1Atteint: null, b2Atteint: 9, b1Rendu: null, b2Rendu: null });
  // le lieu adopté, l'inerte : rien n'est atteint
  assert.deepEqual(jouerDedale({ graine: 1, variante: 'inerte', duree: 130 }).suiviCulsDeSac, { b1Atteint: null, b2Atteint: null, b1Rendu: null, b2Rendu: null });
});

// Lot L2, tâche 4 (décision 115 g ; m-a de contre-l2d.md : la mutation C3, « b1Fin/b2Fin jamais remis à faux », survivait) :
// b1Fin et b2Fin ont chacun leur essai. (8) bis tient b2 sous la goutte ; ici b1 est posé en (62, 67) (b2 reste à sa
// place, au loin) : tenu au tic 60, puis la coupe du tic 70 le sépare du cœur — b1Fin faux, b2Fin faux ; sans la coupe,
// b1Fin vrai. Une clé échangée (b1Fin écrit dans b2Fin) ou l'oubli de la remise à faux le font échouer. L'essai garde un
// comportement déjà là (il passe sur le code d'avant) : sa valeur se lit par mutation (mutations-l24, K1).
test('verif-dedale (8) ter : b1Fin — b1 tenu à la fin quand le corps le garde, remis à faux quand il le perd ; b2Fin reste faux', () => {
  const lieu = lieuDedale(), b1 = lieu.gisements.find(g => g.numero === 1);
  b1.x = 62; b1.y = 67;
  const joue = coupe => jouerDedale({ graine: 1, variante: 'complet', lieu, duree: 190, brut: true, politique: () => ({
    apres(P) { if (coupe && mondeDe(P).tic === 70) soumettreJoueur(P, { type: 'couper', x0: 50, y0: 64, x1: 74, y1: 64 }); },
  }) });
  const a = joue(true);
  assert.deepEqual(a.culsDeSac, { b1: 60, b2: null, b1Fin: false, b2Fin: false }, 'tenu au tic 60, plus tenu à la fin');
  assert.equal(a.suiviCulsDeSac.b1Atteint, 9);
  assert.equal(a.suiviCulsDeSac.b1Rendu, 120);
  const b = joue(false);
  assert.deepEqual(b.culsDeSac, { b1: 60, b2: null, b1Fin: true, b2Fin: false });
  assert.equal(b.suiviCulsDeSac.b1Rendu, null);
});

// Lot L2, tâche 3 : la publication de la vérification (publicationDedale, publiée par --verdict sous `publication`), sur
// les parties du Scripté complet, par plage de graines entière (livraison 1 à 10, nécessité 1 à 20, vérification 11 à
// 30 ; une plage dont une graine manque n'est pas publiée) : les culs-de-sac (b1 et b2 : parties où il est atteint, tenu,
// rendu, tenu à la fin ; `parties` : celles où un cul-de-sac est atteint, puis rendu ou tenu ; `suivies` : les parties
// dont la ligne porte le suivi, les relevés d'avant la tâche 3 ne l'ont pas), les tics de sortie (par graine, médiane,
// plus tôt, plus tard, victoires) et la somme des commandes rendre.
test('verif-dedale (4) quater : la publication — culs-de-sac atteints, rendus ou tenus, tics de sortie, rendre, par plage de graines', () => {
  const { publicationDedale } = VD;
  assert.equal(typeof publicationDedale, 'function', 'publicationDedale exportée');
  const suivi = (b2Atteint, b2Rendu) => ({ suiviCulsDeSac: { b1Atteint: null, b2Atteint, b1Rendu: null, b2Rendu } });
  const C = serie('complet', [1, 20], g => ({
    ...(g === 7 ? {} : gagnee(5000 + 100 * g)), commandes: { rendre: 2 },
    ...(g <= 4 ? { ...cds(3000), ...suivi(2000, null) } : g <= 6 ? suivi(2500, 4000) : g === 8 ? suivi(1500, null) : suivi(null, null)),
  }));
  // cds(3000) met b1 tenu (champ culsDeSac.b1) : 4 parties ; b2 atteint dans 7, rendu dans 2
  const p = publicationDedale(C);
  assert.deepEqual(Object.keys(p).sort(), ['livraison', 'necessite']);
  const n = p.necessite;
  assert.equal(n.n, 20);
  assert.deepEqual(n.culsDeSac.b1, { atteints: 0, tenus: 4, rendus: 0, tenusFin: 0 });
  assert.deepEqual(n.culsDeSac.b2, { atteints: 7, tenus: 0, rendus: 2, tenusFin: 0 });
  assert.equal(n.culsDeSac.parties, 2, 'atteint puis rendu (graines 5 et 6) ; b1 tenu sans atteinte relevée ne compte pas');
  assert.equal(n.culsDeSac.suivies, 20);
  assert.equal(n.sorties.victoires, 19);
  assert.deepEqual(n.sorties.tics.slice(0, 3), [[1, 5100], [2, 5200], [3, 5300]]);
  assert.deepEqual(n.sorties.tics[6], [7, null]);
  // (corrigé au commit du code : l'essai d'abord attendait 6 000 et 5 550, faute de calcul ; sans la graine 7, la médiane
  // des 19 tics est le 10e, 6 100, et celle des 9 tics de 1 à 10 le 5e, 5 500)
  assert.deepEqual([n.sorties.min, n.sorties.max, n.sorties.mediane], [5100, 7000, 6100]);
  assert.equal(n.rendre, 40);
  assert.equal(p.livraison.n, 10);
  assert.equal(p.livraison.sorties.mediane, 5500);
  // atteint puis tenu compte ; les lignes sans suivi ne sont pas suivies
  const T = serie('complet', [1, 10], g => ({ ...gagnee(6000), ...(g === 1 ? { culsDeSac: { b1: null, b2: 3000, b1Fin: false, b2Fin: true }, ...suivi(2000, null) } : {}) }));
  const q = publicationDedale(T).livraison.culsDeSac;
  assert.deepEqual([q.parties, q.suivies, q.b2.tenusFin], [1, 1, 1]);
  // --verdict publie
  const d = mkdtempSync(join(tmpdir(), 'verif-dedale-'));
  try {
    const f = join(d, 'a.jsonl');
    writeFileSync(f, C.map(l => JSON.stringify(l)).join('\n') + '\n');
    const r = spawnSync(process.execPath, [OUTIL, '--verdict', f], { encoding: 'utf8' });
    assert.equal(JSON.parse(r.stdout).publication.necessite.culsDeSac.parties, 2, r.stderr);
  } finally { rmSync(d, { recursive: true, force: true }); }
});

// (sprint S1, tâche S1-2a1 ; docs/v2/s1/SPEC.md S1-17) La variante « route » : l'option `route` du Scripté du Dédale.
test('verif-dedale (9) : S1-17 — sous l\'option route, le Scripté pose au tic 0 une seule Route de 4 jalons, du départ au point au-delà de la sortie, que l\'aperçu accepte ; aucun Appel de chemin tant qu\'elle court ; par défaut, aucune Route', async () => {
  const { jouerScripte } = await import('../tools/automates/scriptes.mjs');
  assert.deepEqual(VARIANTES.route, { automate: 'scripte', options: { route: true } });
  const r = jouerScripte('dedale', { graine: 1, duree: 900, options: { route: true } }), appels = r.scripte.decisions.flatMap(d => d.commandes.filter(c => c.type === 'appeler' || c.type === 'remplacer').map(c => ({ tic: d.tic, ...c })));
  assert.deepEqual([appels.length, appels[0].tic, appels[0].ordre, appels[0].jalons.length], [1, 0, 'route', 4], JSON.stringify(appels));
  const [x, y] = appels[0].jalons[3]; assert.ok((x - 62) ** 2 + (y - 62) ** 2 > 42 * 42, `le dernier jalon (${x}, ${y}) est hors du disque`);
  assert.equal(r.journal.filter(j => j.commande.ordre === 'route').length, 1);
  const defaut = jouerScripte('dedale', { graine: 1, duree: 300 }); assert.ok(defaut.scripte.decisions.every(d => d.commandes.every(c => c.ordre === undefined)));
});

test('verif-dedale (9) : S1-17 — la ligne porte la sortie du corps de l\'anneau extérieur (une cellule à plus de 43 du centre), les Appels soumis jusque-là et les refus ; --route juge : au plus 5 % plus tard (médianes), 4 Appels au plus', async () => {
  const a = jouerDedale({ graine: 1, variante: 'route', duree: 600 });
  assert.deepEqual(a.anneau, { sortie: null, appels: 1, refus: 0 });
  const { verdictRoute } = await import('../tools/verif-dedale.mjs');
  const ligne = (variante, graine, sortie, appels) => ({ lieu: 'dedale', variante, graine, ticGagne: 6000, anneau: { sortie, appels, refus: 0 } });
  const lot = (tic, appels) => [...Array(10)].flatMap((_, g) => [ligne('complet', g + 1, 1000 + g, 9), ligne('route', g + 1, tic === null ? null : tic + g, appels)]);   // (corrigé avec le code : null + g valait g)
  assert.deepEqual([lot(1050, 4), lot(1056, 4), lot(1000, 5), lot(null, 1)].map(l => verdictRoute(l).tient), [true, false, false, false]);
  assert.deepEqual(verdictRoute(lot(1050, 4)).medianes, { complet: 1004.5, route: 1054.5 });
  assert.throws(() => verdictRoute(lot(1000, 1).slice(1)), /graines 1 à 10/);
});

// (D1 de contre-s1-2a1.md) La graine 8 sous l'option route : l'Appel vers G3, soumis au tic 3 719, puis « déjà là » à chaque pouls dès 3 960
// (deux fois ici, onze fois jusqu'à la sortie de l'anneau) tant que le corps ne tenait que le centre du flocon.
test('verif-dedale (9) : S1-17 — graine 8, option route, 4 030 tics : le Scripté ne repose pas un Appel que la commande refuse « déjà là »', () => {
  const a = jouerDedale({ graine: 8, variante: 'route', duree: 4030 });
  assert.deepEqual(a.anneau, { sortie: null, appels: 2, refus: 0 });
});
