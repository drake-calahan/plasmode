// Lot T3-1 (docs/v2/s1/lot-t3-1.md) : la fumée de ses sondes, et ses relevés relus : les jugements 1, 2 et 4 de la décision 230 (précisés par 231), écrits avant toute mesure.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import * as PARTIE from '../src/jeu/partie.js';
import { comparerJournal } from '../tools/sondes/journaux-lieux.mjs';
import { centile, erreur, resumerDurees } from '../tools/sondes/duree-t31.mjs';
import { compterOrdres, jouer } from '../tools/sondes/route-t31.mjs';
import * as REGLES from '../tools/sondes/regles-t31.mjs';
import { pSigne } from '../tools/sondes/regles-t30.mjs';
import * as BRAS from '../tools/sondes/bras-t31.mjs';
import * as LOIN from '../tools/sondes/coeur-loin-t31.mjs';
import * as GARDE from '../tools/sondes/garde-t31.mjs';
import * as ALLURE from '../tools/sondes/allure-t31.mjs';
import { ALLURES } from '../src/interface/allure.js';
import { lireLieu } from './aides/s1.mjs';

const racine = fileURLToPath(new URL('..', import.meta.url)), noeud = args => spawnSync(process.execPath, args, { cwd: racine, encoding: 'utf8' });
const releve = nom => readFileSync(new URL(`../docs/v2/s1/releves/${nom}.jsonl`, import.meta.url), 'utf8').trim().split('\n').map(l => JSON.parse(l));
const gagne = l => l.etat === 'gagne';

test('fumée : tools/sondes/route-t31.mjs — cinquante secondes de « la route » : une Route, un seul envoi du cœur, et un ordre qui court ; usage refusé', () => {
  const l = jouer(3201, { duree: 500, regard: 60 });
  assert.deepEqual([l.graine, l.regard, l.routes, l.sortie, l.corps, l.manques], [3201, 60, 1, 1, 0, {}]); assert.deepEqual([l.ordres.donnes, l.ordres.cours, l.ordres.perdus], [1, 1, 0]);
  assert.equal(noeud(['tools/sondes/route-t31.mjs']).status, 2);
});
test('fumée : le compteur des ordres du cœur nomme chaque fin : arrivé, arrêté et dit, changé, tombé sans un mot', () => {
  const P = PARTIE.creerPartie(lireLieu('dedale'), { graine: 1 }), c = compterOrdres(P), D = () => PARTIE.mondeDe(P).organismes[1].etat.coeurs[0].deplacement, L = PARTIE.mondeDe(P).L, viser = (a, x, y) => Object.assign(D(), { actif: a, x, y }); PARTIE.avancerPartie(P, 1);
  const h = PARTIE.mondeDe(P).organismes[1].etat.coeurs[0].cellule, x = h % L, y = (h - x) / L;
  viser(1, 104, 72); c.voir([]); viser(1, 104, 71); c.voir([]); viser(0, 104, 71); c.voir([{ org: 1, coeur: 0, type: 'coeurArrete' }]); viser(1, 104, 72); c.voir([]); viser(0, 104, 72); c.voir([]); viser(1, x, y); c.voir([]); viser(0, x, y); c.voir([{ org: 1, coeur: 0, type: 'coeurDeplace', cause: 'commande' }]);
  const r = c.rendre(); assert.deepEqual([r.donnes, r.changes, r.arretes, r.perdus, r.arrives, r.cours, r.pas], [4, 1, 1, 1, 1, 0, 1]);
});
test('jugement 2 de 230, précisé par 231 : « la route », graines 3201 à 3280, un regard par minute, au moins 56 sur 80 et plus que l\'ancien jeu par paires (p < 0,05) ; un regard par pouls, pas moins ; un ordre de cœur par partie', () => {
  const R = releve('t31-route'), de = (jeu, regard) => R.filter(l => l.jeu === jeu && l.regard === regard), dit = {};
  for (const regard of [60, 6]) {
    const A = de('avant', regard), B = de('apres', regard); for (const l of [A, B]) assert.deepEqual(l.map(o => o.graine), Array.from({ length: 80 }, (_, k) => 3201 + k));
    const plus = B.filter((l, k) => gagne(l) && !gagne(A[k])).length, moins = B.filter((l, k) => !gagne(l) && gagne(A[k])).length; dit[regard] = [A.filter(gagne).length, B.filter(gagne).length, plus, moins];
    if (regard === 60) assert.ok(pSigne(plus, moins) < 0.05); assert.ok(moins <= plus);
    for (const l of B) assert.deepEqual([l.ordres.donnes, l.ordres.perdus], [1, 0], `graine ${l.graine}`);
  }
  assert.ok(dit[60][1] >= 56); assert.deepEqual(dit, { 60: [61, 79, 19, 1], 6: [72, 79, 8, 1] });
});
test('jugement 1 de 230 : le Scripté du Dédale et sa Route gagnent dix fois sur dix, graines 1 à 10 (J2-38) ; attendre, 0 sur 40', () => {
  const R = releve('t31-j238'), n = v => { const l = R.filter(o => o.variante === v); return [l.filter(gagne).length, l.length]; };
  assert.deepEqual([n('complet'), n('route'), n('inerte')], [[10, 10], [10, 10], [0, 40]]);
});
test('230 (d) : les durées annoncées au Dédale : à corps égal, 10 % d\'erreur au plus en médiane et 25 % au 95e centile ; fumée : le résumé et l\'erreur', () => {
  const s = resumerDurees(releve('t31-duree').filter(l => l.jeu === 'apres')); assert.ok(s.datees >= 60, JSON.stringify(s));
  assert.ok(s.corps.mediane <= 0.1 && s.corps.c95 <= 0.25, JSON.stringify(s)); assert.equal(s.joue.mediane, 0);
  assert.deepEqual([erreur(100, 80, 'arrivé'), erreur(100, 80, 'arrêté'), centile([], 0.5), centile([3, 1, 2], 0.5), centile([3, 1, 2], 0.95)], [0.25, null, null, 2, 3]);
  assert.equal(noeud(['tools/sondes/duree-t31.mjs']).status, 2);
});
test('jugement 4 de 230 : les autres lieux rejouent leurs journaux au bit près, sauf là où un ordre du cœur tombait ; et ce que l\'ordre gardé change à Premier contact et à La lampe, par paires', () => {
  const R = releve('t31-ident'); assert.equal(R.length, 180); for (const l of R) assert.ok(l.ecart === null || (l.tombe === 1 && l.lieu === 'contact'), JSON.stringify(l));
  assert.equal(R.filter(l => l.ecart !== null).length, 13);
  const P = releve('t31-paires'), c = (lieu, joueur) => { const l = P.filter(o => o.lieu === lieu && o.joueur === joueur); return [l.length, l.filter(o => !gagne(o.avant) && gagne(o.apres)).length, l.filter(o => gagne(o.avant) && !gagne(o.apres)).length]; };
  assert.deepEqual([c('contact', 'scripte'), c('contact', 'ecran'), c('lampe', 'scripte'), c('lampe', 'ecran')], [[120, 3, 5], [120, 0, 2], [120, 0, 0], [120, 0, 0]]); assert.ok(pSigne(3, 7) > 0.05);
});
test('fumée : tools/sondes/journaux-lieux.mjs — deux copies égales, aucun écart ; une copie qui laisse tomber l\'ordre du cœur, l\'écart le dit', () => {
  const M = { ...PARTIE, lireLieu }, h = PARTIE.mondeDe(PARTIE.creerPartie(lireLieu('contact'), { graine: 1 })).organismes[1].etat.coeurs[0].cellule, L = PARTIE.mondeDe(PARTIE.creerPartie(lireLieu('contact'), { graine: 1 })).L;
  const ordres = [{ tic: 5, commande: { type: 'deplacerCoeur', coeur: 0, x: h % L + 3, y: Math.floor(h / L) } }], P = PARTIE.creerPartie(lireLieu('contact'), { graine: 1 }); PARTIE.avancerPartie(P, 5); PARTIE.soumettreJoueur(P, ordres[0].commande); PARTIE.avancerPartie(P, 1);
  const journal = PARTIE.journal(P); assert.ok(journal.length > 0);
  const e = comparerJournal(M, M, 'contact', 1, journal, { fin: 120 }); assert.deepEqual([e.tics, e.ecart, e.tombe], [120, null, null]);
  const tombeur = { ...M, avancerPartie: (p, n) => { const r = PARTIE.avancerPartie(p, n), m = PARTIE.mondeDe(p); if (m.tic === 8) m.organismes[1].etat.coeurs[0].deplacement.actif = 0; return r; } };
  const t = comparerJournal(tombeur, M, 'contact', 1, journal, { fin: 120 }); assert.equal(t.ecart?.[0], 8, JSON.stringify(t)); assert.equal(t.tombe, 1);
});
test('fumée : tools/sondes/regles-t31.mjs — chaque règle se charge, le fichier du jeu ne change pas ; le résumé apparie les graines ; le lieu livré est « sansDroit »', () => {
  const lire = () => readFileSync(new URL('../src/logique/lieux/dedale.json', import.meta.url), 'utf8'), avant = lire();
  for (const r of Object.keys(REGLES.REGLES)) assert.doesNotThrow(() => PARTIE.creerPartie(REGLES.lieuDe(r), { graine: 1 }), r);
  const s = REGLES.lieuDe('sansDroit'), l = lireLieu('dedale'); for (const k of ['curiositeDepart', 'service', 'usure', 'appelDroit', 'ordres', 'notions', 'aides']) assert.deepEqual(s[k], l[k], k);
  assert.equal(lire(), avant); assert.equal(noeud(['tools/sondes/regles-t31.mjs', '1-1', '--regles', 'inconnue']).status, 2);
  const l1 = (regle, graine, etat) => ({ joueur: 'laroute', regle, graine, etat, tic: 100, avancement: 1, nees: 10, seules: 4, odeur: 2, pas: { commande: 3, faim: 1, refuge: 0, morceau: 0 }, faim: 5, faimPayable: 1, pouls: 10, ordres: { arrives: 1, perdus: 0 }, appels: 1, immobiles: 0 });
  const R = REGLES.resumer([l1('base', 1, 'gagne'), l1('base', 2, 'perdu'), l1('droit', 1, 'perdu'), l1('droit', 2, 'perdu')]).find(o => o.regle === 'droit'); assert.deepEqual([R.parties, R.gagnees, R.plus, R.moins], [2, 0, 0, 1]);
});
test('question ouverte de 239 (b), close par 243 : une Route ne rompt pas son bras (1 partie gagnée sur 117, graines 3421 à 3540) ; l\'Appel droit, si (46 sur 76), et 43 des 44 perdues ; tout s\'est dit à l\'écran ; fumée', () => {
  const R = releve('t31-bras'), de = r => BRAS.resumer(R.filter(l => l.regle === r)), s = de('sansDroit'), d = de('toutes'), n = o => [o.parties, o.avec, o.tues]; assert.equal(R.length, 240);
  assert.deepEqual([n(s.gagnees), n(s.perdues), n(d.gagnees), n(d.perdues)], [[117, 1, 0], [3, 0, 0], [76, 46, 0], [44, 43, 0]]); for (const o of [s, d]) for (const k of ['gagnees', 'perdues']) assert.equal(o[k].parts, o[k].partsDites);
  const l = BRAS.jouer(3421, { duree: 300 }); assert.deepEqual([l.graine, l.ruptures], [3421, []]); assert.equal(noeud(['tools/sondes/bras-t31.mjs']).status, 2);
});
test('jugement 4, Premier contact : 3 gagnées de plus et 7 de moins sur 240 paires, sans cause commune : aucun cœur pris par une rivale, avant comme après ; fumée', async () => {
  const R = releve('t31-loin'), de = joueur => LOIN.resumer(...['avant', 'apres'].map(jeu => R.filter(l => l.jeu === jeu && l.joueur === joueur))), s = ['scripte', 'ecran'].map(de);
  assert.deepEqual(s.map(o => [o.paires, o.plus, o.moins, o.avant.pris, o.apres.pris]), [[120, 3, 5, 0, 0], [120, 0, 2, 0, 0]]);
  const l = await LOIN.jouer(racine, 'ecran', 3541, { duree: 120 }); assert.deepEqual([l.joueur, l.graine, l.perdu], ['ecran', 3541, null]); assert.equal(noeud(['tools/sondes/coeur-loin-t31.mjs']).status, 2);
});
test('243 : la Garde est un échange tant que le bras pousse ; une fois le bras à la sortie, Forte va plus vite 39 fois sur 39 et ne coûte rien ; l\'heure au rythme des derniers pouls est fausse avant ; fumée', () => {
  const s = GARDE.resumer(releve('t31-garde')), g = s.gardes; assert.deepEqual(['moyenne', 'forte', 'faible', 'puis'].map(k => [g[k].parties, g[k].gagnees]), [[40, 39], [40, 40], [40, 40], [40, 40]]);
  assert.deepEqual([s.contre.puis.plusVite, s.contre.puis.communes, s.contre.puis.tic, s.contre.puis.cellules8[0], s.contre.puis.sucre8[0]], [39, 39, -150, 0, 0]);
  assert.ok(s.contre.forte.cellules8[0] < 0 && s.contre.forte.sucre8[0] < 0, 'Forte dès l\'ordre coûte au corps'); assert.ok(s.contre.forte.plusVite < 39 && s.contre.faible.plusVite === 0);
  assert.deepEqual([s.heure.moyenne[2].a30, s.heure.moyenne[4].a30, s.heure.moyenne[6].a30], [0, 0, 0]);
  const l = GARDE.jouer(3661, 'forte', { duree: 300 }); assert.deepEqual([l.garde, l.graine], ['forte', 3661]); assert.equal(noeud(['tools/sondes/garde-t31.mjs']).status, 2);
});
test('243 : ce que l\'Objectif dit de l\'allure est vrai 95 fois sur 100, sous les quatre Gardes ; sa cause aussi : sans la Route, le cœur va plus vite à 2, 4 et 6 minutes, 40 fois sur 40 ; l\'heure, à trente secondes près ; fumée', () => {
  const s = ALLURE.resumer(releve('t31-allure')); for (const g of ['moyenne', 'forte', 'faible', 'puis']) for (const k of ['vite', 'court', 'lent', 'vide', 'promis']) assert.ok(s[g][k][0] >= 0.95 * s[g][k][1], `${g}, ${k} : ${s[g][k]}`);
  for (const t of [1200, 2400, 3600]) { const c = s.cause[t]; assert.deepEqual([c.parties, c.plusVite, c.moinsVite], [40, 40, 0]); assert.ok(c.pasSans >= 1.9 * c.pasAvec); }
  assert.ok(s.moyenne.heure.a30 >= 0.95 * s.moyenne.heure.lues && s.puis.heure.a30 >= 0.95 * s.puis.heure.lues, JSON.stringify([s.moyenne.heure, s.puis.heure]));
  const l = ALLURE.jouer(3661, 'moyenne', { duree: 300 }); assert.deepEqual(l.dits, [[0, ALLURES.rien], [1, ALLURES.bras]]); assert.equal(noeud(['tools/sondes/allure-t31.mjs']).status, 2);
});
test('fumée : tools/sondes/mutations-t31.mjs porte l\'ordre dans les règles (O), l\'affamé qui court (C), l\'écran (E), ce que l\'aperçu dit (D), les repères (R), la ligne et la feuille (L), l\'Objectif plié (P), rien ne part seul (F), le cœur coupé (K), le compte (S), l\'allure (A), la sortie tenue (H), le téléphone (T) ; chaque motif une fois, chaque texte muté se lit ; le dépôt lui-même est refusé ; le relevé les donne toutes prises', () => {
  const r = noeud(['tools/sondes/mutations-t31.mjs', racine, '--verifier', '--json']); assert.equal(r.status, 0, r.stdout + r.stderr);
  const l = r.stdout.trim().split('\n').map(x => JSON.parse(x)), suite = (s, n) => Array.from({ length: n }, (_, k) => `${s}${k + 1}`);
  assert.deepEqual(l.map(m => m.id), [...suite('O', 13), ...suite('C', 10), ...suite('E', 18), ...suite('D', 3), 'D13', 'D14', ...suite('D', 12).slice(3), ...suite('R', 18), ...suite('L', 6), ...suite('P', 11), ...suite('F', 5), ...suite('K', 12), ...suite('S', 9), ...suite('A', 24), 'H6', ...suite('T', 11)]); /* (refondu, décision 254 c, 3, lot T3-5 : l'heure de sortie est retirée, et H1 à H5 avec elle ; forme d'avant : « H, 6 ») */ assert.equal(noeud(['tools/sondes/mutations-t31.mjs', racine]).status, 2);
  const R = releve('t31-mutations'); assert.deepEqual(R.map(m => m.id), l.map(m => m.id)); assert.ok(R.every(m => m.prise === true && m.invalide === false), JSON.stringify(R.filter(m => !m.prise)));
});
