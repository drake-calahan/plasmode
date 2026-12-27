// I5-dédale (cahier du jalon 3, partie 5 § 4 et § 10.C, J3-97 et J3-98 pour Le dédale ; décisions 44, 108 i et 115 c ;
// lot I5-dédale, rang 16 du § 7.1) : les textes du Dédale et leur carnet.
//   (1) CAMPAGNE gagne les six lieux de l'acte II (§ 4.2), dans l'ordre de LIEUX_ACTE_II, rangs 4 à 9, acte 2, jours 7,
//       9, 10, 12, 13 et 15 (§ 4.1), titre « Acte II · Jour n · Nom », la question de chaque lieu (partie 4 § 3) ; seul
//       Le dédale a sa page (les autres viennent à leur I5) ;
//   (2) la page du jour 13 : voix du laborantin (aucun terme interdit au carnet, aucun hors du lexique), elle dit le
//       chemin qui ne mène nulle part (115 c) ; son événement d'ancrage est un cul-de-sac atteint (b1 ou b2) ;
//   (3) aucun autre fichier de src/ n'écrit « Le dédale » (la source unique, J3-97) ;
//   (4) les lignes du Dédale (LIGNES_ACTE_II) : un identifiant par ligne, un ancrage par ligne (ANCRAGES_ACTE_II) ;
//       apartés à la voix du carnet ; conseils au lexique ; les lignes du cul-de-sac le disent (« ne mène nulle part ») et
//       s'ancrent sur les gisements 1 et 2 de dedale.json, b1 et b2 (115 c) ;
//   (5) les parties du Scripté (graines 1 et 2, complet ; graine 1, autoCoupe) jouées avec le carnet de l'acte II nourri
//       d'une trame par tic : chaque ligne dont l'événement vient sort une fois, jamais avant lui, et aucune autre (J3-98) ;
//   (6) la carte de fin du lieu (108 i) : « Ton cœur de départ est mort. » quand la défaite vient de sa mort, par
//       plusDeCoeur comme par coeurDepartMort ; la carte de la partie autoCoupe (graine 1) le dit ;
//   (7) l'aide des gestes : Déplacer le cœur s'y ajoute quand la notion est ouverte, et seulement alors ;
//   (8) fumée de la sonde tools/sondes/carnet-dedale-i5.mjs (décisions 78 f et 86 j).
// (Reprise après la contre-épreuve, contre-i5-dedale.md, D1 et D2) (4) et (5) gagnent : le conseil du premier site mûr
// (§ 4.4 : `siteMur` porte un aparté ou un conseil), ancré sur le premier siteMur du joueur ; la page du jour 13 lue par
// `page()` du carnet, sur une trame fabriquée (b2 l'ouvre, G3 non) et sur les parties du Scripté (graine 2 complet : b2 au
// tic 4 639, 5 159 avant la décision 164 g ; graine 1 complet : jamais ; graine 1 autoCoupe : b1 au tic 4 039).
// Mutations qui doivent faire échouer ces essais : l'ancrage du cul-de-sac sur un autre gisement (3 au lieu de 2) ; une
// ligne qui sort deux fois (déclenchée non retenue) ; la cause coeurDepartMort sans sa ligne ; Déplacer le cœur dans l'aide
// sans la notion ; la page du jour 13 sans « nulle part » ; la page du jour 13 jamais retenue (`pageOuverte` reste null,
// C3 de la contre-épreuve) ; le conseil du site mûr ancré sur un siteMur qui n'est pas du joueur.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { execFileSync } from 'node:child_process';
import { CAMPAGNE, pageDuLieu, titreLieu, rangLieu } from '../src/interface/textes/campagne.js';
import {
  PAGES_ACTE_II, LIGNES_ACTE_II, ISSUES_ACTE_II, ligneIssue, AIDE_GESTES_ACTE_II, aideGestes,
} from '../src/interface/textes/acte2.js';
import { AIDE_GESTES, texteLigne } from '../src/interface/textes/acte1.js';
import { ANCRAGES_ACTE_II, ANCRAGES_PAGES_ACTE_II, CULS_DE_SAC_DEDALE, creerCarnetActe2, DUREE_LIGNE } from '../src/interface/carnet.js';
import { carteFinLieuModele } from '../src/interface/ecran-j2.js';
import { LIEUX_ACTE_II, LIEUX_CAMPAGNE } from '../src/jeu/campagne.js';
import { creerLecteur, EVENEMENTS, CAUSES_DEPLACEMENT } from '../src/interface/lecteur-trame.js';
import { fabriquerTrame } from './aides/fabrique-trame.mjs';
import { relever } from './aides/lexique.mjs';
import { jouerAvecCarnet, attendues } from '../tools/sondes/carnet-dedale-i5.mjs';
import { sansS1 } from '../tools/moteurs/lieux-s1.js';

const RACINE = new URL('..', import.meta.url).pathname;
const dedale = JSON.parse(readFileSync(new URL('../src/logique/lieux/dedale.json', import.meta.url), 'utf8'));
const conforme = (t, o = {}) => assert.deepEqual(relever(t, o), [], t);
const R = LIEUX_CAMPAGNE.indexOf('dedale');

test('I5-dédale (1) : CAMPAGNE gagne les six lieux de l\'acte II — rangs 4 à 9, acte 2, jours 7 à 15, titres « Acte II · Jour n · Nom », questions de la partie 4 § 3', () => {
  const II = CAMPAGNE.slice(4);
  assert.deepEqual(CAMPAGNE.map(c => c.lieu), [...LIEUX_CAMPAGNE]);
  assert.deepEqual(II.map(c => c.lieu), [...LIEUX_ACTE_II]);
  assert.ok(II.every(c => c.acte === 2));
  assert.deepEqual(II.map(c => c.jour), [7, 9, 10, 12, 13, 15]);
  assert.deepEqual(II.map(c => c.nom), ['Carmin', 'Mer de sel', 'La fièvre', 'Trois cœurs', 'Le dédale', 'L\'étau']);
  assert.deepEqual(II.map(c => c.titre), II.map(c => `Acte II · Jour ${c.jour} · ${c.nom}`));
  assert.deepEqual(II.map(c => c.question), ['Que gardes-tu, sachant que ça pourrit ?', 'Que paies-tu pour passer ?',
    'Que sacrifies-tu pour sauver le reste ?', 'Jusqu\'où un seul cœur te tient-il ?', 'Que vaut un chemin qui ne mène nulle part ?', 'Où te replies-tu ?']);
  assert.ok(Object.isFrozen(CAMPAGNE) && CAMPAGNE.every(Object.isFrozen));
  assert.equal(R, 8);
  assert.equal(rangLieu('dedale'), R);
  assert.equal(titreLieu(R), 'Acte II · Jour 13 · Le dédale');
  assert.equal(CAMPAGNE[R].page, PAGES_ACTE_II[13]);
  // les autres lieux de l'acte II n'ont pas encore de page (leur I5) : la page est vide, sans erreur.
  // (Refondu au lot I5-carmin : Carmin, rang 4, a sa page du jour 7, tests/carmin-i5.test.mjs (1). Forme d'avant :
  //     for (const r of [4, 5, 6, 7, 9]) assert.deepEqual(pageDuLieu(r), { titre: '', texte: '' });)
  for (const r of [5, 6, 7, 9]) assert.deepEqual(pageDuLieu(r), { titre: '', texte: '' });
});

test('I5-dédale (2) : la page du jour 13 — voix du laborantin, le chemin qui ne mène nulle part (115 c), son ancrage : un cul-de-sac atteint', () => {
  const p = pageDuLieu(R);
  assert.equal(p.titre, 'Jour 13');
  assert.equal(p, pageDuLieu(R, { sort: 'devoree' }), 'aucune porte : une seule page');
  assert.deepEqual(p, { titre: PAGES_ACTE_II[13].titre, texte: PAGES_ACTE_II[13].texte });
  conforme(`${p.titre}\n${p.texte}`, { carnet: true });
  assert.match(p.texte, /ne mènent nulle part/);
  assert.match(p.texte, /cœur/);
  assert.equal(ANCRAGES_PAGES_ACTE_II[13].evenement, EVENEMENTS.gisementAtteint);
  assert.equal(ANCRAGES_PAGES_ACTE_II[13].si(2, 1, 0), true, 'b2 atteint par le joueur');
  assert.equal(ANCRAGES_PAGES_ACTE_II[13].si(1, 1, 0), true, 'b1 atteint par le joueur');
  assert.equal(ANCRAGES_PAGES_ACTE_II[13].si(3, 1, 0), false, 'G3 n\'est pas un cul-de-sac');
});

test('I5-dédale (3) : aucun autre fichier de src/ n\'écrit « Le dédale » (hors commentaires ; campagne.js et le lexique exceptés)', () => {
  const fichiers = [];
  const parcourir = d => { for (const f of readdirSync(d)) { const p = join(d, f); if (statSync(p).isDirectory()) parcourir(p); else if (/\.(m?js|json)$/.test(f)) fichiers.push(p); } };
  for (const d of ['interface', 'jeu', 'logique', 'peau']) parcourir(join(RACINE, 'src', d));
  const exceptes = ['src/interface/textes/campagne.js', 'src/interface/textes/lexique.js'];
  const sansCommentaires = s => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/.*$/gm, '$1');
  const trouves = [];
  for (const f of fichiers) {
    const r = relative(RACINE, f);
    if (exceptes.includes(r)) continue;
    if (/(?<![\p{L}])Le\s+dédale(?![\p{L}])/u.test(sansCommentaires(readFileSync(f, 'utf8')))) trouves.push(r);
  }
  assert.deepEqual(trouves, []);
});

test('I5-dédale (4) : les lignes du Dédale — un identifiant et un ancrage par ligne, apartés au carnet, conseils au lexique, le cul-de-sac sur b1 et b2', () => {
  // (Refondu au lot I5-carmin : LIGNES_ACTE_II gagne les lignes de Carmin, que tests/carmin-i5.test.mjs (2) vérifie ; cet
  // essai lit celles du Dédale, `DEDALE` ci-dessous. Forme d'avant : `for (const l of LIGNES_ACTE_II) { assert.equal(l.lieu,
  // 'dedale', l.id); …`, et les listes d'apartés et de conseils filtrées sur LIGNES_ACTE_II entier.)
  const DEDALE = LIGNES_ACTE_II.filter(l => l.lieu === 'dedale');
  const ids = LIGNES_ACTE_II.map(l => l.id);
  assert.equal(new Set(ids).size, ids.length);
  assert.deepEqual([...new Set(LIGNES_ACTE_II.map(l => l.lieu))].sort(), ['carmin', 'dedale']);
  for (const l of DEDALE) {
    assert.equal(l.lieu, 'dedale', l.id);
    assert.ok(['aparte', 'conseil'].includes(l.voix), l.id);
    assert.ok(ANCRAGES_ACTE_II[l.id], `l'ancrage de ${l.id}`);
    const t = texteLigne(l, {});
    assert.ok(typeof t === 'string' && t.length > 0 && !/\{|undefined|NaN/.test(t), l.id);
    conforme(t, { carnet: l.voix === 'aparte' });
  }
  for (const id of Object.keys(ANCRAGES_ACTE_II)) assert.ok(ids.includes(id), `ancrage sans ligne : ${id}`);
  assert.deepEqual(DEDALE.filter(l => l.voix === 'aparte').map(l => l.id),
    ['dedale.marche', 'dedale.culDeSac.aparte', 'dedale.rendu.aparte', 'dedale.gagne', 'dedale.perdu']);
  // (forme d'avant la reprise D1 : ['dedale.debut', 'dedale.faim', 'dedale.culDeSac.conseil', 'dedale.rendu.conseil'], sans
  // le conseil du site mûr)
  assert.deepEqual(DEDALE.filter(l => l.voix === 'conseil').map(l => l.id),
    ['dedale.debut', 'dedale.faim', 'dedale.culDeSac.conseil', 'dedale.rendu.conseil', 'dedale.siteMur']);
  // (reprise D1) le conseil du site mûr dit le geste de vouer (la feuille du site, une carte, [Confirmer])
  const mur = texteLigne(LIGNES_ACTE_II.find(l => l.id === 'dedale.siteMur') ?? { id: 'dedale.siteMur', voix: 'conseil', texte: '', structures: [], grandeurs: [] }, {});
  assert.match(mur, /mûr/);
  assert.match(mur, /\[Confirmer\]/);
  // 115 (c) : b2 (et b1) se lisent comme des culs-de-sac
  for (const id of ['dedale.culDeSac.aparte', 'dedale.culDeSac.conseil']) assert.match(texteLigne(LIGNES_ACTE_II.find(l => l.id === id), {}), /ne mène nulle part/, id);
  const culs = dedale.gisements.filter(g => CULS_DE_SAC_DEDALE.includes(g.numero));
  assert.deepEqual(culs.map(g => [g.numero, g.x, g.y]), [[1, 84, 58], [2, 31, 66]], 'b1 et b2 de dedale.json (§ 0.22)');
  const lecteur = creerLecteur();
  // (reprise D2) le carnet nourri d'une trame fabriquée, rendu tel quel (sa page, `page()`)
  // (lot L2-5, décision 119 b) les notions ouvertes passées au carnet (`notions`, [] par défaut) ; forme d'avant : toujours
  // `{ notions: [] }`, et `const carnet = evs => nourri(evs)…`
  const nourri = (evs, notions = []) => {
    const c = creerCarnetActe2({ lieu: 'dedale' });
    // (forme d'avant, au commit des essais : lecteur.lire(fabriquerTrame({ tic: 10, evenements: evs }).buffer), sans maille,
    // que la fabrique refuse, et `.buffer` d'une trame que la fabrique rend déjà en ArrayBuffer)
    c.trame(lecteur.lire(fabriquerTrame({ W: 8, H: 8, tic: 10, evenements: evs })), 1, { notions });
    for (let t = 2; t < 200; t++) c.avancer(t);
    return c;
  };
  const carnet = (evs, notions = []) => nourri(evs, notions).historique.map(h => h.id).filter(id => id !== 'dedale.debut');
  const atteint = n => ({ type: EVENEMENTS.gisementAtteint, a1: n, a2: 1, a3: 0 });
  assert.deepEqual(carnet([atteint(2)]), ['dedale.culDeSac.aparte', 'dedale.culDeSac.conseil']);
  assert.deepEqual(carnet([atteint(1)]), ['dedale.culDeSac.aparte', 'dedale.culDeSac.conseil']);
  assert.deepEqual(carnet([atteint(3)]), [], 'G3, sur le chemin, n\'est pas un cul-de-sac');
  assert.deepEqual(carnet([atteint(2), atteint(1)]), ['dedale.culDeSac.aparte', 'dedale.culDeSac.conseil'], 'une fois');
  // (refondu, lot T2b-1a, décision 191 a : le cœur n'y marche plus seul, la ligne vient à sa troisième faim de suite. Forme d'avant : la ligne à son premier pas
  // de faim, « assert.deepEqual(carnet([{ type: EVENEMENTS.coeurDeplace, a1: 0, a2: 500, a3: CAUSES_DEPLACEMENT.faim }]), ['dedale.faim']); »)
  assert.deepEqual(carnet([{ type: EVENEMENTS.coeurAffame, a1: 0, a2: -1, a3: 1 }]), ['dedale.faim']);
  assert.deepEqual(carnet([{ type: EVENEMENTS.coeurAffame, a1: 0, a2: 500, a3: 2 }]), [], 'le cœur d\'une rivale');
  assert.deepEqual(carnet([{ type: EVENEMENTS.coeurDeplace, a1: 0, a2: 500, a3: CAUSES_DEPLACEMENT.faim }]), []);
  assert.deepEqual(carnet([{ type: EVENEMENTS.coeurDeplace, a1: 0, a2: 500, a3: CAUSES_DEPLACEMENT.commande }]), ['dedale.marche']);
  assert.deepEqual(carnet([{ type: EVENEMENTS.coeurDeplace, a1: 0, a2: 500, a3: CAUSES_DEPLACEMENT.morceau }]), []);
  // (reprise D1) le premier site mûr du joueur (siteMur : a1 le site, a2 les cartes, a3 l'organisme), une fois.
  // (Refondu au lot L2-5, décision 119 b, R1 b d'I5-dédale) le conseil ne sort que si la notion d'au moins une carte offerte
  // est ouverte : a2 = c1 + 8·c2 + 64·c3 (codes VOCATIONS_SITE : citerne 1, sphincter 2, relais 3, bouche 4, jardin 5,
  // enclos 6 ; la notion d'une carte est son nom, comme pour [Vouer]). Forme d'avant, le carnet nourri sans notion :
  //     const murDe = (site, org) => ({ type: EVENEMENTS.siteMur, a1: site, a2: 1, a3: org });
  //     assert.deepEqual(carnet([murDe(0, 1)]), ['dedale.siteMur']);
  //     assert.deepEqual(carnet([murDe(0, 1), murDe(1, 1)]), ['dedale.siteMur'], 'une fois');
  //     assert.deepEqual(carnet([murDe(0, 2)]), [], 'un site mûr qui n\'est pas du joueur');
  const murDe = (site, org, cartes = 1) => ({ type: EVENEMENTS.siteMur, a1: site, a2: cartes, a3: org });
  const OUVERTES = dedale.notions;
  assert.deepEqual(carnet([murDe(0, 1)], OUVERTES), ['dedale.siteMur']);
  assert.deepEqual(carnet([murDe(0, 1), murDe(1, 1)], OUVERTES), ['dedale.siteMur'], 'une fois');
  assert.deepEqual(carnet([murDe(0, 2)], OUVERTES), [], 'un site mûr qui n\'est pas du joueur');
  assert.deepEqual(carnet([murDe(0, 1)], []), [], 'Citerne offerte, sa notion fermée : pas de conseil');
  assert.deepEqual(carnet([murDe(0, 1, 4 + 8 * 5 + 64 * 6)], OUVERTES), [], 'Bouche, Jardin et Enclos offertes : aucune notion ouverte au Dédale');
  assert.deepEqual(carnet([murDe(0, 1, 4 + 8 * 3)], ['relais']), ['dedale.siteMur'], 'la seconde carte (Relais) ouverte');
  assert.deepEqual(carnet([murDe(0, 1, 5 + 64 * 2)], ['sphincter']), ['dedale.siteMur'], 'la troisième carte (Sphincter) ouverte');
  assert.deepEqual(carnet([murDe(0, 1, 2)], ['citerne', 'relais']), [], 'Sphincter seule offerte, sa notion fermée');
  assert.deepEqual(carnet([murDe(0, 1, 4), murDe(1, 1, 1)], ['citerne']), ['dedale.siteMur'], 'un premier site sans carte ouverte, puis un second avec');
  // (reprise D2) la page du jour 13 : ouverte par un cul-de-sac atteint (b2 ou b1), au temps de sa trame ; ni par G3, ni sans
  // événement ; une fois ouverte, elle le reste (le premier cul-de-sac la date)
  assert.deepEqual(nourri([atteint(2)]).page(), { jour: 13, temps: 1 });
  assert.deepEqual(nourri([atteint(1)]).page(), { jour: 13, temps: 1 });
  assert.equal(nourri([atteint(3)]).page(), null, 'G3 n\'ouvre pas la page');
  assert.equal(nourri([]).page(), null);
  assert.equal(nourri([{ type: EVENEMENTS.gisementAtteint, a1: 2, a2: 2, a3: 0 }]).page(), null, 'b2 atteint par un autre organisme');
  const c2 = creerCarnetActe2({ lieu: 'dedale' });
  c2.trame(lecteur.lire(fabriquerTrame({ W: 8, H: 8, tic: 10, evenements: [atteint(3)] })), 1, { notions: [] });
  assert.equal(c2.page(), null);
  c2.trame(lecteur.lire(fabriquerTrame({ W: 8, H: 8, tic: 20, evenements: [atteint(2)] })), 2, { notions: [] });
  c2.trame(lecteur.lire(fabriquerTrame({ W: 8, H: 8, tic: 30, evenements: [atteint(1)] })), 3, { notions: [] });
  assert.deepEqual(c2.page(), { jour: 13, temps: 2 });
  const p = c2.page(); p.jour = 0;
  assert.deepEqual(c2.page(), { jour: 13, temps: 2 }, 'page() rend une copie');
});

// (5) les parties du Scripté : chaque ligne dont l'événement vient sort une fois, jamais avant lui, et aucune autre
function verifierPartie(graine, options, attendu, source = null) {
  const r = jouerAvecCarnet(graine, { options, source });
  const sorties = r.historique.map(h => h.id);
  assert.equal(new Set(sorties).size, sorties.length, `graine ${graine} : une ligne sort une fois`);
  assert.deepEqual([...sorties].sort(), Object.keys(r.ancrages).sort(), `graine ${graine} : les lignes sorties sont celles dont l'événement est venu`);
  for (const h of r.historique) {
    const t = r.ancrages[h.id] / 10;
    assert.ok(h.debut >= t, `${h.id} : sortie à ${h.debut} s, son événement à ${t} s`);
    assert.ok(h.debut <= t + DUREE_LIGNE * sorties.length, `${h.id} : sortie à ${h.debut} s, trop tard après ${t} s`);
  }
  for (let k = 1; k < r.historique.length; k++) assert.ok(r.historique[k].debut >= r.historique[k - 1].debut + DUREE_LIGNE, 'deux lignes passent l\'une après l\'autre');
  if (attendu !== null) assert.deepEqual([...sorties].sort(), [...attendu].sort(), `graine ${graine}`);
  return r;
}

test('I5-dédale (5) : J3-98 — Scripté complet, graines 1 et 2, et autoCoupe, graine 1 : chaque ligne une fois, à son événement', () => {
  // (formes d'avant la reprise D1, sans 'dedale.siteMur' : graine 1 ['dedale.debut', 'dedale.faim', 'dedale.marche',
  // 'dedale.gagne'] ; graine 2 ['dedale.debut', 'dedale.faim', 'dedale.marche', 'dedale.culDeSac.aparte',
  // 'dedale.culDeSac.conseil', 'dedale.rendu.aparte', 'dedale.rendu.conseil', 'dedale.gagne'] ; autoCoupe ['dedale.debut',
  // 'dedale.faim', 'dedale.culDeSac.aparte', 'dedale.culDeSac.conseil', 'dedale.perdu'])
  // (refondu au lot S1-1f, décision 154 l, « relevé » : les listes et les tics relevés à la contre-épreuve d'I5 sont ceux du lieu sans les données
  // du sprint S1 ; ils se rejouent au bit près sur sansS1(dedale). Forme d'avant : les mêmes appels, sur le lieu livré. Les parties du
  // lieu livré s'y ajoutent, sur la règle : chaque ligne une fois, à son événement, le cul-de-sac et sa page ensemble)
  const avant = sansS1(dedale);
  for (const [graine, options] of [[1, {}], [2, {}], [1, { autoCoupe: true }]]) {
    const r = verifierPartie(graine, options, null);
    assert.equal(r.issue.etat, options.autoCoupe ? 'perdu' : 'gagne', `graine ${graine}`);
    assert.ok(r.sorties.includes('dedale.debut') && r.sorties.includes(options.autoCoupe ? 'dedale.perdu' : 'dedale.marche'));
    assert.equal(r.page13, r.ancrages['dedale.culDeSac.aparte'] ?? null, `graine ${graine} : la page du jour 13 et la ligne du cul-de-sac`);
  }
  // (refondu à la décision 197 a : un relevé de partie, non un seuil. L'ordre donné au cœur affamé est gratuit jusqu'au bout ; le sucre qu'il ne
  // paie plus en route nourrit le corps, les deux parties complètes changent et gagnent encore. Formes d'avant : graine 1, sans les deux lignes du
  // cul-de-sac ; graine 2, avec 'dedale.rendu.aparte' et 'dedale.rendu.conseil')
  const g1 = verifierPartie(1, {}, ['dedale.debut', 'dedale.faim', 'dedale.marche', 'dedale.siteMur', 'dedale.culDeSac.aparte', 'dedale.culDeSac.conseil', 'dedale.gagne'], avant);
  assert.equal(g1.issue.etat, 'gagne');
  const g2 = verifierPartie(2, {}, ['dedale.debut', 'dedale.faim', 'dedale.marche', 'dedale.siteMur', 'dedale.culDeSac.aparte', 'dedale.culDeSac.conseil', 'dedale.gagne'], avant);
  assert.equal(g2.issue.etat, 'gagne');
  const coupe = verifierPartie(1, { autoCoupe: true }, ['dedale.debut', 'dedale.faim', 'dedale.siteMur', 'dedale.culDeSac.aparte', 'dedale.culDeSac.conseil', 'dedale.perdu'], avant);
  assert.equal(coupe.issue.etat, 'perdu');
  // (reprise D1) le premier siteMur du joueur, aux tics relevés par la contre-épreuve (graine 1 complet 2 459, graine 2
  // complet 3 779) et à 2 579 en autoCoupe
  // (197 a : la graine 2 aussi, avant 3 779)
  assert.deepEqual([g1, g2, coupe].map(r => r.ancrages['dedale.siteMur']), [2459, 3899, 2579]);
  // (reprise D2) la page du jour 13, ouverte par le carnet (page()) au tic du premier cul-de-sac : graine 2 complet, b2 au
  // tic 4 639 (463,9 s) ; graine 1 complet, jamais ; graine 1 autoCoupe, b1 au tic 4 039
  // (refondu à la tâche S1-2a3, décision 164 g : un relevé de partie, non un seuil. Le cœur affamé suit maintenant l'ordre sans payer, un pas par
  // pouls ; la partie de la graine 2 change et son corps atteint b2 plus tôt. Le tic se lit sur l'événement brut, ligne suivante. Forme d'avant :
  // « [null, 5159, 4039] ». Refondu à la décision 197 a, pour la même raison ; forme d'avant : « [null, 4639, 4039] »)
  assert.deepEqual([g1, g2, coupe].map(r => r.page13), [4009, 5239, 4039]);
  assert.equal(g2.page13, g2.ancrages['dedale.culDeSac.aparte']);
  // (6) la carte de fin de cette partie dit la mort du cœur de départ (108 i)
  assert.equal(coupe.issue.cause, 'plusDeCoeur');
  // (refondu au lot S1-1d, SPEC S1 § 3.4 : la ligne dit pourquoi le lieu est perdu quand un autre cœur bat. Forme d'avant :
  // « c.lignes.includes('Ton cœur de départ est mort.') »)
  const c = carteFinLieuModele({ rang: R, cause: coupe.issue.cause, tic: coupe.issue.tic, pic: coupe.issue.pic });
  assert.ok(c.lignes.includes(MORT_DU_DEPART), JSON.stringify(c));
});

// (lot S1-1d, SPEC S1 § 3.4 ; avant, « Ton cœur de départ est mort. »)
const MORT_DU_DEPART = 'Ton premier cœur est mort. Un autre bat encore, mais seul le premier comptait.';
test('I5-dédale (6) : la carte de fin du Dédale — « ton cœur de départ est mort » par plusDeCoeur comme par coeurDepartMort (108 i) ; titre de chaque cause', () => {
  for (const cause of ['plusDeCoeur', 'coeurDepartMort']) {
    assert.equal(ligneIssue('dedale', cause), MORT_DU_DEPART, cause);
    const c = carteFinLieuModele({ rang: R, cause, tic: 4716, pic: 251 });
    // (forme d'avant, au commit des essais : 'Durée 7:52', faute de calcul ; duree(4 717) arrondit à la seconde inférieure,
    // 471,7 s : 7:51, comme 'Durée 9:00' pour le tic 5 399 de l'acte I plus bas)
    // (refondu au lot V1 du J3, décision 148 c : la carte d'une défaite dit aussi ce qui aurait gagné, « Pour gagner : … »,
    // textes/fins.js) ; forme d'avant :
    //   assert.deepEqual(c.lignes, ['Acte II · Jour 13 · Le dédale', 'Durée 7:51', 'Pic de cellules : 251', 'Ton cœur de départ est mort.']);
    // (refondu à T3-3, décision 250 b, 4 : le lieu, la durée et le pic tiennent sur une ligne grise ; forme d'avant : « 'Acte II · Jour 13 · Le dédale', 'Durée 7:51', 'Pic de cellules : 251' »)
    assert.deepEqual(c.lignes, ['Le dédale', '7:51', '251 cellules au plus', MORT_DU_DEPART, 'Pour gagner : mène ton cœur de départ hors du dernier cercle de murs.']);
  }
  assert.equal(carteFinLieuModele({ rang: R, cause: 'plusDeCoeur', tic: 1, pic: 1 }).titre, 'Plus de cœur');
  assert.equal(carteFinLieuModele({ rang: R, cause: 'coeurDepartMort', tic: 1, pic: 1 }).titre, ISSUES_ACTE_II.coeurDepartMort);
  assert.equal(ISSUES_ACTE_II.coeurDepartMort, 'Cœur de départ mort');
  assert.equal(ligneIssue('dedale', 'objectif'), 'Ton cœur de départ est sorti.');
  assert.equal(ligneIssue('dedale', 'finDatee'), 'Ton cœur de départ n\'est pas sorti à temps.');
  assert.equal(ligneIssue('dedale', 'objectifManque'), 'Ton cœur de départ n\'est pas sorti à temps.');
  assert.equal(carteFinLieuModele({ rang: R, cause: 'objectif', tic: 5770, pic: 285 }).titre, 'Objectif tenu');
  assert.equal(carteFinLieuModele({ rang: R, cause: 'objectifManque', tic: 6300, pic: 285 }).titre, 'Objectif manqué');
  // (refondu au lot V1 du J3, décision 148 c : la carte de fin de chaque lieu de la campagne dit la cause en clair et ce qui
  // aurait gagné, textes/fins.js ; ligneIssue reste celle de l'acte II) ; forme d'avant :
  //   // un lieu de l'acte I garde sa carte : aucune ligne de plus
  //   assert.deepEqual(carteFinLieuModele({ rang: 1, cause: 'finDatee', tic: 5399, pic: 120 }).lignes, ['Acte I · Jour 2 · Le détour', 'Durée 9:00', 'Pic de cellules : 120']);
  // (refondu à T3-3, décision 250 b, 4 ; forme d'avant : « ['Acte I · Jour 2 · Le détour', 'Durée 9:00', 'Pic de cellules : 120', »)
  assert.deepEqual(carteFinLieuModele({ rang: 1, cause: 'finDatee', tic: 5399, pic: 120 }).lignes, ['Le détour', '9:00', '120 cellules au plus',
    'Le flocon riche n\'était plus relié à la fin.', 'Pour gagner : garde le flocon riche relié ; s\'il est coupé, relie-le en 1:30.']);
  assert.equal(ligneIssue('detour', 'finDatee'), null);
  for (const cause of ['objectif', 'plusDeCoeur', 'coeurDepartMort', 'finDatee', 'objectifManque']) {
    conforme(ligneIssue('dedale', cause));
    conforme(carteFinLieuModele({ rang: R, cause, tic: 10, pic: 1 }).titre);
  }
});

test('I5-dédale (7) : l\'aide des gestes — Déplacer le cœur quand la notion est ouverte, et seulement alors', () => {
  // (refondu au lot U1d, U1-14 : l'aide filtre aussi l'acte I par les notions du lieu, audit § 3.4 M3 ; formes d'avant :
  //     assert.deepEqual(aideGestes([]), Object.entries(AIDE_GESTES), 'sans notion de l\'acte II : l\'aide de l\'acte I, inchangée');
  //     assert.deepEqual(aideGestes(['appel', 'cran', 'poussee']), Object.entries(AIDE_GESTES));
  //     const a = aideGestes(ouvertes);)
  const de = (...cles) => cles.map(c => [c, AIDE_GESTES[c]]);
  // (refondu à la tâche T2b-20, décision 260 e : déplacer la vue a sa ligne, toujours ouverte ; formes d'avant : les trois listes sans 'vue')
  assert.deepEqual(aideGestes([]), de('vue', 'feuille', 'lire'), 'sans notion : la vue, la feuille et la lecture, toujours ouvertes');
  assert.deepEqual(aideGestes(['appel', 'cran', 'poussee']), de('appel', 'vue', 'appelFlocon', 'feuille', 'pouls', 'lire', 'croix'));   // (S1-2c1, 161 e : la croix du clavier ; forme d'avant : sans elle)
  const ouvertes = [...dedale.notions, ...dedale.aides];
  const a = aideGestes(ouvertes, { pioche: dedale.pioche });
  // (refondu au lot L2-5, décision 119 g : les aides de vouer, par la notion citerne, et de [Nourrir d'abord], par la
  // notion soin, proposées au directeur, s'ajoutent après Déplacer le cœur ; forme d'avant :
  //     assert.deepEqual(a, [...Object.entries(AIDE_GESTES), ['deplacerCoeur', AIDE_GESTES_ACTE_II.deplacerCoeur]]);)
  // (refondu au lot I5-carmin : la Retenue, ouverte au Dédale, a son aide, qui s'ajoute après le soin ; forme d'avant :
  //     assert.deepEqual(a, [...Object.entries(AIDE_GESTES), ['deplacerCoeur', AIDE_GESTES_ACTE_II.deplacerCoeur],
  //       ['citerne', AIDE_GESTES_ACTE_II.citerne], ['soin', AIDE_GESTES_ACTE_II.soin]]);)
  // (refondu à la tâche S1-2c3 : Relier, ouvert au Dédale, a sa ligne après Déplacer le cœur ; forme d'avant : sans elle)
  // (refondu à la tâche S1-2i, décision 190 g : les ordres de la barre d'abord, Relier compris ; forme d'avant : « assert.deepEqual(a,
  //     [...Object.entries(AIDE_GESTES), ['deplacerCoeur', …], ['relier', …], ['citerne', … », la suite inchangée)
  assert.deepEqual(a, [...de('barre', 'appel', 'route'), ['relier', AIDE_GESTES_ACTE_II.relier], ...de('lame', 'vue', 'appelFlocon', 'feuille', 'morsure', 'pouls', 'pioche', 'lire', 'croix'),
    ['deplacerCoeur', AIDE_GESTES_ACTE_II.deplacerCoeur], ['citerne', AIDE_GESTES_ACTE_II.citerne], ['soin', AIDE_GESTES_ACTE_II.soin], ['retenue', AIDE_GESTES_ACTE_II.retenue]]);
  assert.match(AIDE_GESTES_ACTE_II.deplacerCoeur, /\[Déplacer le cœur\]/);
  assert.match(AIDE_GESTES_ACTE_II.deplacerCoeur, /\[Confirmer\]/);
  conforme(AIDE_GESTES_ACTE_II.deplacerCoeur);
  // (lot L2-5, décision 119 g) vouer : la feuille d'un site mûr, une carte, [Confirmer] (les trois touchers du contrôle,
  // lot I3) ; le soin : [Nourrir d'abord] sur la feuille d'un site (BOUTONS_SITE.nourrir), un jeton ; chacune seulement
  // avec sa notion
  assert.match(AIDE_GESTES_ACTE_II.citerne ?? '', /mûr/);
  assert.match(AIDE_GESTES_ACTE_II.citerne ?? '', /\[Confirmer\]/);
  assert.match(AIDE_GESTES_ACTE_II.soin ?? '', /\[Nourrir d'abord\]/);
  // (refondu à la tâche S1-2c2, décision 164 h : l'écran dit « Appel », plus « jeton » ; forme d'avant : « /jeton/ »)
  assert.match(AIDE_GESTES_ACTE_II.soin ?? '', /Appel/);
  for (const cle of ['citerne', 'soin']) conforme(AIDE_GESTES_ACTE_II[cle] ?? '');
  assert.deepEqual(aideGestes(['appel', 'citerne']).map(([c]) => c).slice(-1), ['citerne']);
  assert.deepEqual(aideGestes(['appel', 'soin']).map(([c]) => c).slice(-1), ['soin']);
  assert.ok(!aideGestes(['appel', 'deplacerCoeur']).some(([c]) => c === 'citerne' || c === 'soin'), 'sans leur notion, ni vouer ni le soin');
});

// Décision 119 (c) (lot L2-5 ; Choix C1 d'I5-dédale) : la page du jour 13 — au premier cul-de-sac atteint par le joueur,
// le bouton du carnet se marque « page neuve », sans pause ni carte qui couvre le jeu ; la page reste lisible après la fin ;
// aucune marque dans une partie sans cul-de-sac. Le modèle (boutonCarnetModele d'ecran-j2.js) : montré dans un lieu de
// l'acte II qui a sa page ; marqué tant que la page ouverte par le carnet (`page()`) n'est pas lue. Sur la page factice
// (tests/aides/dom.mjs) : `ecran.carnet({ rang, page })` à chaque image (principal.js, comme ligne du carnet) ; le bouton
// [Carnet] ouvre la page ([Fermer] la referme) ; la carte de fin porte [Carnet] quand la page s'est ouverte.
// Mutations qui doivent faire échouer l'essai : la marque posée sans page ; la marque qui ouvre une carte ; [Carnet] absent
// de la carte de fin.
test('I5-dédale (9), décision 119 c : au premier cul-de-sac, le bouton du carnet se marque « page neuve », sans pause ni carte ; la page se lit après la fin ; aucune marque sans cul-de-sac', async () => {
  const E = await import('../src/interface/ecran-j2.js');
  const { CARNET_ACTE_II } = await import('../src/interface/textes/acte2.js');
  const { creerDocument, chercher, role, visible } = await import('./aides/dom.mjs');
  const { creerHud } = await import('../src/interface/hud.js');
  assert.equal(typeof E.boutonCarnetModele, 'function');
  assert.equal(CARNET_ACTE_II.pageNeuve, 'page neuve');
  conforme(CARNET_ACTE_II.bouton); conforme(CARNET_ACTE_II.pageNeuve);
  const PAGE = { jour: 13, temps: 515.9 };
  assert.deepEqual(E.boutonCarnetModele({ rang: R, page: null }), { montre: true, marque: null }, 'avant le cul-de-sac : pas de marque');
  assert.deepEqual(E.boutonCarnetModele({ rang: R, page: PAGE }), { montre: true, marque: 'page neuve' });
  assert.deepEqual(E.boutonCarnetModele({ rang: R, page: PAGE, lue: true }), { montre: true, marque: null }, 'lue : la marque s\'efface');
  assert.deepEqual(E.boutonCarnetModele({ rang: 1, page: PAGE }), { montre: false, marque: null }, 'un lieu de l\'acte I : pas de bouton');
  // la partie du Scripté sans cul-de-sac (graine 1 complet : page13 null, essai (5)) : aucune marque
  assert.equal(E.boutonCarnetModele({ rang: R, page: null }).marque, null);
  // sur la page factice
  const nommes = (racine, n) => chercher(racine, e => e.getAttribute && e.getAttribute('data-nom') === n);
  const document = creerDocument(), appels = [], controle = { bouton: n => { appels.push(n); return true; } };
  const hud = creerHud({ document, racine: document.body, controle }), ecran = E.creerEcranJ2({ document, hud: hud.racine, controle });
  hud.disposer(823, 707); ecran.disposer(823, 707);
  ecran.carnet({ rang: R, page: null });
  const b = role(document.body, 'carnet-page');
  assert.ok(b && visible(b), 'le bouton du carnet, au Dédale');
  assert.equal(b.getAttribute('data-marque'), null, 'pas de marque avant le cul-de-sac');
  ecran.carnet({ rang: R, page: PAGE });
  assert.equal(b.getAttribute('data-marque'), 'page neuve');
  assert.match(b.textContent, /page neuve/);
  assert.equal(ecran.carteMontree(), null, 'la marque n\'ouvre aucune carte');
  assert.deepEqual(appels, [], 'ni pause ni autre bouton du contrôle');
  b.declencher('click');
  assert.equal(ecran.carteMontree(), 'page');
  const carte = role(document.body, 'page-carnet'), p = pageDuLieu(R);
  assert.ok(visible(carte));
  // (refondu à la tâche S1-2c2, décision 164 h : l'écran écrit une espace insécable avant « : », « ? » et « ! » ; forme d'avant : `carte.textContent` tel quel)
  assert.ok(carte.textContent.replaceAll('\u00a0', ' ').includes(p.titre) && carte.textContent.replaceAll('\u00a0', ' ').includes(p.texte), 'la page du jour 13');
  nommes(carte, 'fermer')[0].declencher('click');
  assert.equal(ecran.carteMontree(), null);
  ecran.carnet({ rang: R, page: PAGE });
  assert.equal(b.getAttribute('data-marque'), null, 'lue : plus de marque');
  // après la fin : la carte de fin porte [Carnet], qui ouvre la page, et [Fermer] rend la carte de fin
  ecran.fin({ rang: R, cause: 'objectif', tic: 5760, pic: 285, boutons: ['rejouer'] });
  const fin = role(document.body, 'fin-j2'), [c] = nommes(fin, 'carnet');
  assert.ok(c, '[Carnet] sur la carte de fin');
  // (ajout du lot L2-5, vu au conteneur, docs/v2/j3/captures/l2-5/ : le bouton du carnet paraissait par-dessus la carte de
  // titre et l'aide) une carte pleine montrée cache le bouton ; il revient quand elle se ferme
  ecran.carnet({ rang: R, page: PAGE });
  assert.ok(!visible(b), 'le bouton du carnet caché sous la carte de fin');
  c.declencher('click');
  assert.equal(ecran.carteMontree(), 'page');
  nommes(role(document.body, 'page-carnet'), 'fermer')[0].declencher('click');
  assert.equal(ecran.carteMontree(), 'fin');
  ecran.aide(undefined, ['deplacerCoeur']);
  ecran.carnet({ rang: R, page: PAGE });
  assert.ok(!visible(b), 'caché sous l\'aide');
  nommes(role(document.body, 'aide-gestes'), 'fermer')[0].declencher('click');
  ecran.carnet({ rang: R, page: PAGE });
  assert.ok(visible(b), 'rendu quand la carte se ferme');
  // une partie sans cul-de-sac : pas de marque, et [Carnet] à la fin comme avec (refondu à T3-3, décision 250, la question sur [Carnet] : gagné sans cul-de-sac, le dédale ne donnait pas
  // sa page à relire, alors que sa carte de titre l'a montrée ; forme d'avant : « ni marque ni [Carnet] à la fin », longueur 0)
  const d2 = creerDocument(), h2 = creerHud({ document: d2, racine: d2.body, controle }), e2 = E.creerEcranJ2({ document: d2, hud: h2.racine, controle });
  h2.disposer(823, 707); e2.disposer(823, 707);
  e2.carnet({ rang: R, page: null });
  assert.equal(role(d2.body, 'carnet-page').getAttribute('data-marque'), null);
  e2.fin({ rang: R, cause: 'objectif', tic: 5760, pic: 285, boutons: ['rejouer'] });
  assert.equal(nommes(role(d2.body, 'fin-j2'), 'carnet').length, 1);
  // un lieu de l'acte I : pas de bouton
  e2.carnet({ rang: 1, page: null });
  assert.ok(!visible(role(d2.body, 'carnet-page')));
  // principal.js nourrit l'écran de la page du carnet à chaque image.
  // (Refondu après la contre-épreuve du lot L2-5, m3 de contre-l2-5.md : l'appel allouait un objet par image, plus la copie
  // de page(). Il passe désormais une entrée reprise d'une image à l'autre et la vue de la page sans copie, pageVue() ;
  // I5-dédale (11). Forme d'avant :
  //     assert.match(principal, /ecranJ2\.carnet\(\{ rang: rangJ2, page: carnet\.page\(\) \}\)/);)
  const principal = readFileSync(new URL('../src/jeu/principal.js', import.meta.url), 'utf8');
  assert.match(principal, /entreeCarnet\.rang = rangJ2; entreeCarnet\.page = carnet\.pageVue\(\);\s*ecranJ2\.carnet\(entreeCarnet\);/);
});

test('I5-dédale (8) : fumée de tools/sondes/carnet-dedale-i5.mjs — une graine abrégée, une ligne JSON par partie, puis le résumé', () => {
  const sortie = execFileSync(process.execPath, [join(RACINE, 'tools/sondes/carnet-dedale-i5.mjs'), '--graines', '1-1', '--variantes', 'complet', '--duree', '1300'], { encoding: 'utf8' });
  const lignes = sortie.trim().split('\n').map(l => JSON.parse(l));
  assert.equal(lignes.length, 2);
  assert.equal(lignes[0].graine, 1);
  assert.equal(lignes[0].variante, 'complet');
  assert.deepEqual(Object.keys(lignes[0].ancrages).sort(), ['dedale.debut', 'dedale.faim']);
  assert.deepEqual(lignes[0].sorties, ['dedale.debut', 'dedale.faim']);
  assert.equal(lignes[0].page13, null, 'aucun cul-de-sac avant le tic 1 300');
  assert.ok(lignes[1].resume);
  assert.deepEqual(lignes[1].resume.parties, 1);
  assert.equal(typeof attendues, 'function');
});

// Lot L2-5, après contre-épreuve (m1 de contre-l2-5.md : la mutation X4 survivait). La lecture de la page s'efface quand la
// page redevient null (une autre partie, [Rejouer] sans rechargement) ou que le rang change (un autre lieu) : la page neuve de
// la partie suivante se marque de nouveau. Mutation qui doit faire échouer l'essai : la remise à zéro de la lecture ôtée de
// carnetImage (X4 : « if (page === null || rang !== etatCarnet.rang) etatCarnet.lue = false; »).
test('I5-dédale (10), décision 119 c (m1 de contre-l2-5.md) : page lue, puis page null (une autre partie), puis page — la marque « page neuve » revient ; de même au changement de lieu', async () => {
  const E = await import('../src/interface/ecran-j2.js');
  const { creerDocument, chercher, role } = await import('./aides/dom.mjs');
  const { creerHud } = await import('../src/interface/hud.js');
  const nommes = (racine, n) => chercher(racine, e => e.getAttribute && e.getAttribute('data-nom') === n);
  const PAGE = { jour: 13, temps: 515.9 };
  const document = creerDocument(), controle = { bouton: () => true };
  const hud = creerHud({ document, racine: document.body, controle }), ecran = E.creerEcranJ2({ document, hud: hud.racine, controle });
  hud.disposer(823, 707); ecran.disposer(823, 707);
  const b = role(document.body, 'carnet-page');
  const lire = () => { b.declencher('click'); assert.equal(ecran.carteMontree(), 'page'); nommes(role(document.body, 'page-carnet'), 'fermer')[0].declencher('click'); };
  ecran.carnet({ rang: R, page: PAGE });
  assert.equal(b.getAttribute('data-marque'), 'page neuve');
  lire();
  ecran.carnet({ rang: R, page: PAGE });
  assert.equal(b.getAttribute('data-marque'), null, 'lue');
  // une autre partie : la page redevient null, puis s'ouvre au cul-de-sac
  ecran.carnet({ rang: R, page: null });
  assert.equal(b.getAttribute('data-marque'), null, 'pas de page : pas de marque');
  ecran.carnet({ rang: R, page: { jour: 13, temps: 600.2 } });
  assert.equal(b.getAttribute('data-marque'), 'page neuve', 'la page de la partie suivante se marque de nouveau');
  // lue, puis un autre rang (un autre lieu de l'acte II qui aurait sa page), puis le Dédale avec sa page : marquée
  lire();
  ecran.carnet({ rang: R, page: PAGE });
  assert.equal(b.getAttribute('data-marque'), null, 'lue');
  ecran.carnet({ rang: R + 1, page: PAGE });
  ecran.carnet({ rang: R, page: PAGE });
  assert.equal(b.getAttribute('data-marque'), 'page neuve', 'le rang a changé : la lecture s\'efface');
});

// (Décision 245 b, lot T3-3) « Carnet, page neuve » s'écrivait au premier cul-de-sac sur la page que la carte de titre du lieu venait de donner à lire, mot pour mot ; deux joueurs neufs l'ont rouverte pour
// rien. Une page que la carte de titre a montrée est lue ; de même quand la page du site s'ouvre sur la partie même ([Rejouer], [Continuer] : la carte de titre a passé avant). Les essais (9), (10) et (11) la
// disent « neuve » sans carte de titre : au banc sans cartes, c'est vrai, et leur forme ne change pas.
// Mutations qui doivent faire échouer l'essai : tools/sondes/mutations-t33.mjs, série N.
test('245 (b) : « page neuve » ne s\'écrit pas sur la page que la carte de titre du lieu a donnée à lire ; ni après [Rejouer] ou une reprise, qui la passent', async () => {
  const E = await import('../src/interface/ecran-j2.js'), { creerDocument, role } = await import('./aides/dom.mjs'), { creerHud } = await import('../src/interface/hud.js');
  const PAGE = { jour: 13, temps: 515.9 }, neuf = () => { const document = creerDocument(), controle = { bouton: () => true }, hud = creerHud({ document, racine: document.body, controle }), ecran = E.creerEcranJ2({ document, hud: hud.racine, controle }); hud.disposer(823, 707); ecran.disposer(823, 707); return { ecran, marque: () => role(document.body, 'carnet-page').getAttribute('data-marque') }; };
  const T = { rang: R, lieu: 'dedale', titre: titreLieu(R), question: CAMPAGNE[R].question, page: pageDuLieu(R), boutons: ['commencer'], notions: [], pioche: false };
  { const { ecran, marque } = neuf(); ecran.titre(T); ecran.cacher(); for (const page of [null, PAGE, null, PAGE]) { ecran.carnet({ rang: R, page }); assert.equal(marque(), null, 'la carte de titre l\'a montrée, et la partie suivante aussi'); }
    ecran.carnet({ rang: 4, page: PAGE }); assert.equal(marque(), CAMPAGNE[4].page ? 'page neuve' : null, 'la page d\'un autre lieu, elle, est neuve'); }
  { const { ecran, marque } = neuf(); ecran.pageDonnee(R); ecran.carnet({ rang: R, page: PAGE }); assert.equal(marque(), null, 'sans carte de titre, la page le lui dit'); }
  { const { ecran, marque } = neuf(); ecran.carnet({ rang: R, page: PAGE }); assert.equal(marque(), 'page neuve', 'jamais montrée'); }
  const principal = readFileSync(new URL('../src/jeu/principal.js', import.meta.url), 'utf8'); assert.match(principal, /else if \(CARTES\) \{ ecranJ2\.pageDonnee\(rangJ2\); commencer\(\); \}/);
});

// Lot L2-5, après contre-épreuve (m3 de contre-l2-5.md) : principal.js appelait ecranJ2.carnet({ rang, page: carnet.page() })
// à chaque image, soit un objet par image, plus la copie de page() une fois la page ouverte, alors que carnetImage se dit sans
// allocation (J1-21). Le carnet rend désormais pageVue() : la page ouverte elle-même, figée, le même objet à chaque appel
// (aucune copie), ou null ; page() rend toujours une copie (essai (4)). principal.js passe une entrée qu'il reprend d'une
// image à l'autre (essai (9)). Mutations qui doivent faire échouer l'essai : pageVue() qui rend une copie ; la page non figée.
test('I5-dédale (11), m3 de contre-l2-5.md : pageVue() rend la page ouverte sans copie — le même objet, figé, égal à page() ; null avant ; l\'écran du carnet la lit comme page()', async () => {
  const lecteur = creerLecteur();
  const atteint = n => ({ type: EVENEMENTS.gisementAtteint, a1: n, a2: 1, a3: 0 });
  const c = creerCarnetActe2({ lieu: 'dedale' });
  assert.equal(typeof c.pageVue, 'function', 'pageVue au carnet');
  assert.equal(c.pageVue(), null, 'avant le cul-de-sac');
  c.trame(lecteur.lire(fabriquerTrame({ W: 8, H: 8, tic: 20, evenements: [atteint(2)] })), 2, { notions: [] });
  const v = c.pageVue();
  assert.deepEqual(v, { jour: 13, temps: 2 });
  assert.deepEqual(v, c.page(), 'la même page que page()');
  assert.equal(c.pageVue(), v, 'le même objet à chaque image : aucune copie');
  assert.ok(Object.isFrozen(v), 'figée : l\'écran ne peut pas la changer');
  assert.notEqual(c.page(), v, 'page() rend toujours une copie');
  // l'écran du carnet lit pageVue() comme page() : la marque, puis la lecture
  const E = await import('../src/interface/ecran-j2.js');
  const { creerDocument, role } = await import('./aides/dom.mjs');
  const { creerHud } = await import('../src/interface/hud.js');
  const document = creerDocument(), controle = { bouton: () => true };
  const hud = creerHud({ document, racine: document.body, controle }), ecran = E.creerEcranJ2({ document, hud: hud.racine, controle });
  hud.disposer(823, 707); ecran.disposer(823, 707);
  const entree = { rang: R, page: c.pageVue() };
  ecran.carnet(entree);
  assert.equal(role(document.body, 'carnet-page').getAttribute('data-marque'), 'page neuve');
});
