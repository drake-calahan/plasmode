// PLASMODE v2 — tools/verif-j3.mjs, le pilotage du J3 (cahier du J3, lot K1 ; partie 5 § 10.F) :
//   J3-110 (--batteries) : aucune tranche ne part sur un lieu non livré ; mutation nommée : un plan qui contient un lieu
//          sans relevé fait échouer la tâche `plan` ;
//   --verdict <lieu> : la livraison d'un lieu se vérifie par l'outil du lieu (`tools/verif-<lieu>.mjs --verdict` sur ses
//          relevés) ; essayé ici sur un lieu de l'acte I (Premier contact, relevés du J2), les lieux de l'acte II
//          n'existant pas encore ;
//   J3-111 (--taches) : chaque commit de code appartient à une tâche du registre, chaque tâche a sa contre-épreuve par un
//          autre agent avant le premier commit de la tâche suivante, les essais d'une tâche précèdent son code, aucune
//          fusion.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import {
  LIEUX_J3, lirePlan, verifierPlan, matrice, verdictLieu, lireTaches, verifierTaches, lireCommits,
} from '../tools/verif-j3.mjs';
import * as verif from '../tools/verif-j3.mjs';

const RACINE = fileURLToPath(new URL('..', import.meta.url));
const registreReel = () => JSON.parse(readFileSync(new URL('../docs/v2/j3/criteres.json', import.meta.url), 'utf8'));

// ------------------------------------------------------------------ J3-110 : le plan

const PLAN = { lot: 'k1', cases: [
  { critere: 'J1-11', lieu: 'eveil', outil: 'arene-ecran', graines: [1, 25] },
  { critere: 'J2-38', lieu: 'contact', variante: 'scripte', graines: [1, 2] },
] };

test('J3-110 : le plan se lit et se refuse s\'il est mal formé (tranche de plus de 25 graines, lieu inconnu, plus de 250 cases)', () => {
  assert.deepEqual(lirePlan(JSON.stringify(PLAN)).cases.length, 2);
  assert.throws(() => lirePlan(JSON.stringify({ lot: 'x', cases: [{ critere: 'J2-38', lieu: 'contact', graines: [1, 26] }] })), /25 graines/);
  assert.throws(() => lirePlan(JSON.stringify({ lot: 'x', cases: [{ critere: 'J2-38', lieu: 'nullepart', graines: [1, 2] }] })), /lieu inconnu/);
  assert.throws(() => lirePlan(JSON.stringify({ lot: 'x', cases: [{ critere: 'J9-1', lieu: 'contact', graines: [1, 2] }] })), /critère/);
  assert.throws(() => lirePlan(JSON.stringify({ lot: 'x', cases: [] })), /aucune case/);
  const trop = Array.from({ length: 251 }, (_, k) => ({ critere: 'J2-38', lieu: 'contact', graines: [k + 1, k + 1] }));
  assert.throws(() => lirePlan(JSON.stringify({ lot: 'x', cases: trop })), /250 cases/);
  assert.throws(() => lirePlan(JSON.stringify({ lot: 'x', cases: [PLAN.cases[1], PLAN.cases[1]] })), /deux fois/);
});

// les dépendances d'un lieu de l'acte II livré : relevé au registre, verdict de l'outil du lieu, J3-71, contre-épreuve
function carminLivre() {
  const reg = registreReel();
  const c64 = reg.criteres.find(c => c.id === 'J3-64'), c71 = reg.criteres.find(c => c.id === 'J3-71');
  Object.assign(c64, { etat: 'passe', releves: ['docs/v2/j3/verif-carmin-e01.jsonl'], commit: 'aaaaaaa' });
  c71.lieux.carmin = { etat: 'passe', releves: ['docs/v2/j3/verif-carmin-e01-variantes.jsonl'], commit: 'aaaaaaa' };
  const taches = lireTaches([
    '| Genre | Lot | Tâche | Agent | Premier commit | Dernier commit | Mutations | Verdict | Rapport |',
    '|---|---|---|---|---|---|---|---|---|',
    '| tâche | L3 | L3-2 : Scripté et parade jusqu\'à J3-64 | agent du lot L3 | 1111111 | aaaaaaa | — | rendue | docs/v2/j3/lot-l3.md |',
    '| contre-épreuve | L3 | L3-2 | agent des contre-épreuves | bbbbbbb | bbbbbbb | — | tenu | docs/v2/j3/contre-l3.md |',
  ].join('\n'));
  return { registre: reg, taches };
}
const depsCarmin = (sur = {}) => ({ ...carminLivre(), existe: () => true, ancetre: () => true, lieuChange: () => false, executer: () => ({ code: 0, sortie: '{"passe":true}' }), ...sur });

test('J3-110 : les lieux de l\'acte I sont livrés par le J2 (décision 93), tant que leurs données n\'ont pas changé depuis b63cc08', () => {
  const r = verifierPlan(lirePlan(JSON.stringify(PLAN)), { registre: registreReel(), taches: [], lieuChange: () => false });
  assert.equal(r.ok, true, JSON.stringify(r.refus));
  for (const l of ['eveil', 'detour', 'contact', 'lampe']) assert.equal(LIEUX_J3[l].acte, 1);
  // Refondu par la décision 62 (d) du J3 (tâche T2) : un lieu changé passe désormais par sa relivraison, et le registre
  // réel (docs/v2/j3/livraisons-acte1.json) relivre les quatre ; l'essai garde son sens, un lieu changé sans relivraison,
  // par un registre vide. Ancienne forme : les mêmes dépendances sans `livraisons` (le registre n'existait pas).
  const change = verifierPlan(lirePlan(JSON.stringify(PLAN)), { registre: registreReel(), taches: [], lieuChange: (l, depuis) => l === 'contact' && depuis === 'b63cc08', livraisons: {} });
  assert.equal(change.ok, false);
  assert.match(change.refus.map(x => x.raisons.join(' ; ')).join(' '), /données .* changé/);
});

// Décision 58 du J3 (tâche T1) : la clé plafondActeI sort des quatre lieux de l'acte I sans changer aucune partie (J2-38
// 40 sur 40 aux mêmes tics, empreinte sans la clé égale partout : tools/plafond-empreintes.mjs). Le retrait d'une clé que
// la décision 58 retire n'est pas un changement des données du lieu (la livraison du J2 tient) ; tout autre changement en
// est un. Mutations qui doivent faire échouer cet essai : toute clé retirée ignorée ; une valeur changée ignorée ; le
// texte comparé tel quel (le retrait de la clé compté comme un changement).
test('J3-110, décision 58 : le retrait de plafondActeI ne change pas les données d\'un lieu de l\'acte I ; tout autre changement en est un', () => {
  const { donneesLieuChangent, CLES_RETIREES } = verif;
  assert.deepEqual(Object.keys(CLES_RETIREES), ['plafondActeI']);
  const avant = '{ "nom": "contact", "rang": 2, "refLieu": 2000, "acte": 1, "plafondActeI": 15, "largeur": 114,\n  "goutte": 40 }';
  assert.equal(donneesLieuChangent(avant, '{ "nom": "contact", "rang": 2, "refLieu": 2000, "acte": 1, "largeur": 114,\n  "goutte": 40 }'), false, 'la clé retirée seule');
  assert.equal(donneesLieuChangent(avant, avant), false);
  assert.equal(donneesLieuChangent(avant, avant.replace('"goutte": 40', '"goutte": 41')), true, 'une valeur changée');
  assert.equal(donneesLieuChangent(avant, avant.replace('"refLieu": 2000, ', '')), true, 'une autre clé retirée');
  assert.equal(donneesLieuChangent(avant, avant.replace('"plafondActeI": 15', '"plafondActeI": 60')), true, 'la clé gardée avec une autre valeur');
  assert.equal(donneesLieuChangent(avant, avant.replace('"largeur": 114,', '"largeur": 114, "neuve": 1,')), true, 'une clé ajoutée');
  // sur les vrais lieux de l'acte I, à la tête : la décision 63 du J3 (tâche T2) change leurs données — succession: true
  // dans les quatre, F6 et l'objectif de La lampe — et leur livraison se rejoue (décision 62 d ; essai suivant). Refondu
  // par la décision 63. Ancienne forme : « rien n'a changé depuis b63cc08 hors de la clé retirée », lieuAChange(l,
  // 'b63cc08') faux pour les quatre.
  for (const l of ['eveil', 'detour', 'contact', 'lampe']) assert.equal(verif.lieuAChange(l, 'b63cc08'), true, l);
});

// Décision 62 (d) du J3 : les lieux de l'acte I sont livrés par la décision 93 du J2 tant que leurs données ne changent
// pas ; la tâche qui les change rejoue leur vérification de livraison (le troisième contrôle du J2 : J2-38, Scripté,
// graines 1 à 10, gagnées 10 sur 10, au tic 6 290 au Détour, avant 6 000 ailleurs). Le registre des relivraisons
// (docs/v2/j3/livraisons-acte1.json) porte, par lieu, la décision, le commit joué, les relevés et le compte de J2-38 ; un
// lieu de l'acte I dont les données ont changé depuis b63cc08 passe s'il y est, relevés présents, commit ancêtre de la
// tête, données inchangées depuis ce commit, 10 sur 10. Mutations : accepter un lieu changé sans relivraison ; accepter
// 9 sur 10 ; accepter un lieu changé après sa relivraison ; accepter un relevé absent.
test('J3-110, décision 62 (d) : un lieu de l\'acte I changé depuis b63cc08 passe par sa relivraison (J2-38 10 sur 10 au commit joué), sinon il est refusé', () => {
  const plan = lirePlan(JSON.stringify({ lot: 'k1', cases: [{ critere: 'J2-38', lieu: 'lampe', variante: 'scripte', graines: [1, 2] }] }));
  const livraisons = { lampe: { decision: 'décision 63 du J3', commit: 'ccccccc', releves: ['docs/v2/j3/batteries/t2/x.jsonl'], j238: { parties: 10, tenues: 10 } } };
  // (contre-épreuve de T2, contre-t2.md m3 : le compte du registre est recompté sur les lignes du relevé ; le relevé
  // fabriqué est lu par `lire`, dix parties gagnées avant 6 000. Forme ancienne : les mêmes dépendances sans `lire`, le
  // relevé n'étant jamais lu)
  const lire = () => Array.from({ length: 10 }, (_, k) => ({ critere: 'J2-38', lieu: 'lampe', variante: 'scripte', graine: k + 1, gagne: true, ticGagne: 4550 }));
  const base = { registre: registreReel(), taches: [], existe: () => true, ancetre: () => true, lieuChange: (l, depuis) => depuis === 'b63cc08', livraisons, lire };
  assert.equal(verifierPlan(plan, base).ok, true, JSON.stringify(verifierPlan(plan, base).refus));
  const refus = deps => { const r = verifierPlan(plan, { ...base, ...deps }); assert.equal(r.ok, false); return r.refus.map(x => x.raisons.join(' ; ')).join(' '); };
  assert.match(refus({ livraisons: {} }), /livraison du J2 rouverte/);
  assert.match(refus({ livraisons: { lampe: { ...livraisons.lampe, j238: { parties: 10, tenues: 9 } } } }), /10 sur 10/);
  assert.match(refus({ lieuChange: () => true }), /changé depuis la relivraison/);
  assert.match(refus({ existe: () => false }), /absent/);
  assert.match(refus({ ancetre: () => false }), /hors de la tête/);
});

// Contre-épreuve de T2 (contre-t2.md, m3) : J3-110 croyait le compte `j238` du registre sans relire le relevé. Il le
// recompte désormais sur les lignes des relevés de la relivraison : critère J2-38, le lieu, graines 1 à 10 une fois
// chacune, gagnées du tic 5 600 au tic 6 290 au Détour (décision 226 a), avant 6 000 à Premier contact et à La lampe (la règle de
// tools/arene-j2.mjs pour J2-38), gagnées à Éveil (seuil « gagnée » du registre) ; les autres lignes sont ignorées.
// Mutations : croire le registre (les relevés à 9 sur 10 passent) ; accepter une graine en double ou absente ; accepter
// 6 000 tout juste ; accepter au Détour un tic hors de 5 600 à 6 290
// (refondu au lot T2b-12, décision 226 a ; forme d'avant : « un autre tic que 6 290 », et 6 280 refusé).
test('J3-110, décision 62 (d) : le compte de J2-38 de la relivraison est recompté sur les lignes de ses relevés, non cru du registre', () => {
  const plan = lirePlan(JSON.stringify({ lot: 'k1', cases: ['eveil', 'detour', 'lampe'].map(lieu => ({ critere: 'J2-38', lieu, variante: 'scripte', graines: [1, 2] })) }));
  const ligne = (lieu, graine, tic) => ({ critere: 'J2-38', lieu, variante: 'scripte', graine, gagne: tic !== null, ticGagne: tic });
  const dix = (lieu, tic, change = {}) => Array.from({ length: 10 }, (_, k) => ligne(lieu, k + 1, k + 1 in change ? change[k + 1] : tic));
  const R = lieu => ({ decision: 'décision 63 du J3', commit: 'ccccccc', releves: [`r-${lieu}.jsonl`], j238: { parties: 10, tenues: 10 } });
  const bons = { 'r-eveil.jsonl': dix('eveil', 1450), 'r-detour.jsonl': dix('detour', 6290), 'r-lampe.jsonl': dix('lampe', 4550) };
  const deps = f => ({ registre: registreReel(), taches: [], existe: () => true, ancetre: () => true, lieuChange: (l, depuis) => depuis === 'b63cc08',
    livraisons: { eveil: R('eveil'), detour: R('detour'), lampe: R('lampe') }, lire: n => f[n] });
  const ok = verifierPlan(plan, deps(bons));
  assert.equal(ok.ok, true, JSON.stringify(ok.refus));
  // d'autres lignes dans le même relevé (un autre lieu, un autre critère, une graine hors de 1 à 10) sont ignorées
  const melange = { ...bons, 'r-lampe.jsonl': [...bons['r-lampe.jsonl'], ligne('contact', 3, null), { ...ligne('lampe', 4, null), critere: 'J2-41' }, ligne('lampe', 11, null)] };
  assert.equal(verifierPlan(plan, deps(melange)).ok, true);
  const refus = (f, lieu) => { const r = verifierPlan(plan, deps({ ...bons, ...f })); assert.equal(r.ok, false); const x = r.refus.find(y => y.lieu === lieu); assert.ok(x, JSON.stringify(r.refus)); return x.raisons.join(' ; '); };
  assert.match(refus({ 'r-lampe.jsonl': dix('lampe', 4550, { 7: 6000 }) }, 'lampe'), /J2-38 recompté sur les relevés : 9 sur 10/);
  assert.match(refus({ 'r-lampe.jsonl': dix('lampe', 4550, { 7: null }) }, 'lampe'), /9 sur 10/);
  for (const tic of [5590, 6300]) assert.match(refus({ 'r-detour.jsonl': dix('detour', 6290, { 3: tic }) }, 'detour'), /9 sur 10/);
  assert.equal(verifierPlan(plan, deps({ ...bons, 'r-detour.jsonl': dix('detour', 6290, { 3: 5600, 4: 6280 }) })).ok, true);
  assert.match(refus({ 'r-eveil.jsonl': dix('eveil', 1450, { 2: null }) }, 'eveil'), /9 sur 10/);
  assert.match(refus({ 'r-lampe.jsonl': dix('lampe', 4550).slice(0, 9) }, 'lampe'), /graines 1 à 10 une fois chacune/);
  assert.match(refus({ 'r-lampe.jsonl': [...dix('lampe', 4550), ligne('lampe', 5, 4550)] }, 'lampe'), /graines 1 à 10 une fois chacune/);
  // (ajouté par T3, mineur n1 de contre-t2-b.md : dix lignes, la graine 5 doublée et la 10 absente ; la mutation qui ôte
  // `vues.size === 10` de recompterJ238 survivait)
  assert.match(refus({ 'r-lampe.jsonl': [...dix('lampe', 4550).slice(0, 9), ligne('lampe', 5, 4550)] }, 'lampe'), /graines 1 à 10 une fois chacune/);
  assert.match(refus({ 'r-lampe.jsonl': [] }, 'lampe'), /graines 1 à 10 une fois chacune/);
});

test('J3-110, décision 62 (d) : sur le dépôt, les quatre lieux de l\'acte I sont relivrés (registre docs/v2/j3/livraisons-acte1.json, relevés présents) et un plan qui les joue passe', () => {
  const L = verif.lireLivraisons();
  assert.deepEqual(Object.keys(L).sort(), ['contact', 'detour', 'eveil', 'lampe']);
  for (const [l, x] of Object.entries(L)) { assert.deepEqual(x.j238, { parties: 10, tenues: 10 }, l); assert.match(x.decision, /décision 6[23]/, l); }
  const plan = lirePlan(JSON.stringify({ lot: 'k1', cases: ['eveil', 'detour', 'contact', 'lampe'].map(lieu => ({ critere: 'J2-38', lieu, variante: 'scripte', graines: [1, 2] })) }));
  const r = verifierPlan(plan, { registre: registreReel(), taches: [] });
  assert.equal(r.ok, true, JSON.stringify(r.refus));
});

test('J3-110, mutation nommée : un plan qui contient un lieu sans relevé est refusé (la tâche plan échoue, aucune tranche ne part)', () => {
  const plan = lirePlan(JSON.stringify({ lot: 'l8', cases: [{ critere: 'J3-77', lieu: 'carmin', automate: 'expert', graines: [1, 25] }] }));
  const r = verifierPlan(plan, { registre: registreReel(), taches: [], lieuChange: () => false, existe: () => false, ancetre: () => true, executer: () => ({ code: 0 }) });
  assert.equal(r.ok, false);
  assert.deepEqual(r.refus.map(x => x.lieu), ['carmin']);
  assert.match(r.refus[0].raisons.join(' ; '), /pas de relevé J3-64/);
  // la même chose par la ligne de commande, sur le registre du dépôt : code de sortie 1
  const c = spawnSync(process.execPath, ['tools/verif-j3.mjs', '--batteries', '-'], { cwd: RACINE, encoding: 'utf8', input: JSON.stringify({ lot: 'l8', cases: [{ critere: 'J3-77', lieu: 'carmin', automate: 'expert', graines: [1, 25] }] }) });
  assert.equal(c.status, 1, c.stdout + c.stderr);
  assert.match(c.stdout + c.stderr, /carmin/);
});

test('J3-110 : un lieu de l\'acte II passe avec son relevé, le verdict de son outil, J3-71 et la contre-épreuve de sa livraison ; chacun manquant le refuse', () => {
  const plan = lirePlan(JSON.stringify({ lot: 'l8', cases: [{ critere: 'J3-77', lieu: 'carmin', automate: 'expert', graines: [1, 25] }] }));
  const vus = [];
  const ok = verifierPlan(plan, depsCarmin({ executer: (lieu, releves) => { vus.push([lieu, releves]); return { code: 0 }; } }));
  assert.equal(ok.ok, true, JSON.stringify(ok.refus));
  assert.deepEqual(vus, [['carmin', ['docs/v2/j3/verif-carmin-e01.jsonl']]]);
  const raisons = deps => verifierPlan(plan, deps).refus.flatMap(x => x.raisons).join(' ; ');
  assert.match(raisons(depsCarmin({ executer: () => ({ code: 1 }) })), /verdict/);
  assert.match(raisons(depsCarmin({ ancetre: () => false })), /tête de j3/);
  assert.match(raisons(depsCarmin({ lieuChange: () => true })), /données .* changé/);
  // (renforcé après une mutation de l'auteur : sans la garde du relevé, le refus ne venait plus que du commit manquant)
  const sansReleve = depsCarmin(); sansReleve.registre.criteres.find(c => c.id === 'J3-64').releves = [];
  assert.match(raisons(sansReleve), /pas de relevé J3-64/);
  const nonPasse = depsCarmin(); nonPasse.registre.criteres.find(c => c.id === 'J3-64').etat = 'en cours';
  assert.match(raisons(nonPasse), /pas de relevé J3-64/);
  assert.match(raisons(depsCarmin({ existe: () => false })), /relevé J3-64 absent/);
  const d71 = depsCarmin(); d71.registre.criteres.find(c => c.id === 'J3-71').lieux.carmin.etat = 'a faire';
  assert.match(raisons(d71), /J3-71/);
  const sansContre = depsCarmin(); sansContre.taches = sansContre.taches.filter(t => t.genre === 'tâche');
  assert.match(raisons(sansContre), /contre-épreuve/);
  const memeAgent = depsCarmin(); memeAgent.taches[1].agent = memeAgent.taches[0].agent;
  assert.match(raisons(memeAgent), /contre-épreuve/);
  const nonTenu = depsCarmin(); nonTenu.taches[1].verdict = 'non tenu (défaut 1)';
  assert.match(raisons(nonTenu), /contre-épreuve/);
});

// Décision 66 du J3 : « si J3-71 ne les montre pas nécessaires, ces lots ne ferment pas » — un lieu dont J3-71 porte une
// notion (Poussée à Carmin, cran à Trois cœurs) n'est livré que si cette notion y est passée, même quand la ligne du lieu
// l'est. Mutations : notions ignorées ; une seule notion lue.
test('J3-110, décision 66 : un lieu de l\'acte II n\'est pas livré tant que la notion que J3-71 lui inscrit n\'y est pas passée', () => {
  const plan = lirePlan(JSON.stringify({ lot: 'l8', cases: [{ critere: 'J3-77', lieu: 'carmin', automate: 'expert', graines: [1, 25] }] }));
  const raisons = deps => verifierPlan(plan, deps).refus.flatMap(x => x.raisons).join(' ; ');
  const avec = etat => { const d = depsCarmin(); d.registre.criteres.find(c => c.id === 'J3-71').lieux.carmin.notions = { poussee: { decision: '66 du J3', lot: 'L3', seuil: 's', etat } }; return d; };
  assert.match(raisons(avec('a faire')), /J3-71.*poussee|poussee.*J3-71/);
  assert.match(raisons(avec('echoue')), /poussee/);
  assert.equal(verifierPlan(plan, avec('passe')).ok, true);
  const deux = avec('passe'); deux.registre.criteres.find(c => c.id === 'J3-71').lieux.carmin.notions.cran = { decision: 'x', lot: 'L3', seuil: 's', etat: 'a faire' };
  assert.match(raisons(deux), /cran/);
  // le registre réel : Carmin livré par ailleurs, sa Poussée « a faire » le refuse
  const reel = depsCarmin(); reel.registre.criteres.find(c => c.id === 'J3-71').lieux.carmin.notions = registreReel().criteres.find(c => c.id === 'J3-71').lieux.carmin.notions;
  assert.match(raisons(reel), /poussee/);
});

test('J3-110 : la matrice ne porte que les cases de la poussée en cours (extension à 240 par une seconde poussée)', () => {
  const p = lirePlan(JSON.stringify({ lot: 'x', poussee: 2, cases: [
    { critere: 'J2-38', lieu: 'contact', variante: 'scripte', graines: [1, 25], poussee: 1 },
    { critere: 'J2-38', lieu: 'contact', variante: 'scripte', graines: [101, 125], poussee: 2 },
  ] }));
  assert.deepEqual(matrice(p).map(c => c.id), ['J2-38-contact-scripte-101-125']);
  assert.deepEqual(matrice(lirePlan(JSON.stringify(PLAN))).map(c => c.id), ['J1-11-eveil-ecran-1-25', 'J2-38-contact-scripte-1-2']);
});

// ------------------------------------------------------------------ --verdict d'un lieu, essayé sur l'acte I

test('--verdict : la livraison d\'un lieu passe par son outil (Premier contact, relevés d86 du J2 : passe ; un relevé incomplet : refus)', () => {
  const ok = verdictLieu('contact', ['docs/v2/j2/verif-contact-d86-expert.jsonl', 'docs/v2/j2/verif-contact-d86-novice.jsonl']);
  assert.equal(ok.code, 0, ok.sortie);
  assert.match(ok.sortie, /"passe":true/);
  const ko = verdictLieu('contact', ['docs/v2/j2/verif-contact-d86-expert.jsonl']);
  assert.notEqual(ko.code, 0);
  assert.equal(LIEUX_J3.carmin.outil, 'tools/verif-carmin.mjs');
  assert.equal(LIEUX_J3.carmin.critere, 'J3-64');
  assert.deepEqual(Object.keys(LIEUX_J3).filter(l => LIEUX_J3[l].acte === 2).sort(), ['carmin', 'dedale', 'etau', 'fievre', 'merdesel', 'troiscoeurs']);
  const absent = verdictLieu('carmin', ['docs/v2/j3/verif-carmin-e01.jsonl']);
  assert.notEqual(absent.code, 0);
  assert.match(absent.sortie, /verif-carmin\.mjs/);
});

// ------------------------------------------------------------------ J3-111 : le registre des tâches et l'historique

const TABLE = (...lignes) => lireTaches(['| Genre | Lot | Tâche | Agent | Premier commit | Dernier commit | Mutations | Verdict | Rapport |', '|---|---|---|---|---|---|---|---|---|', ...lignes].join('\n'));
const C = (hash, fichiers, parents = 1) => ({ hash: hash.padEnd(40, '0'), sujet: `v2 : ${hash}`, fichiers, parents });

test('J3-111 : le registre des tâches se lit (genre, lot, codes de tâche, agent, commits, verdict)', () => {
  const t = lireTaches(readFileSync(new URL('../docs/v2/j3/taches.md', import.meta.url), 'utf8'));
  const p0 = t.find(x => x.genre === 'tâche' && x.lot === 'P0');
  assert.deepEqual(p0.codes, ['P0-1', 'P0-3', 'P0-4']);
  assert.equal(p0.premier, 'd312164');
  const contre = t.find(x => x.genre === 'contre-épreuve' && x.lot === 'P0');
  assert.deepEqual(contre.codes, ['P0-1', 'P0-3', 'P0-4']);
  const x = TABLE('| tâche | K1 | K1-1 : pilotage | agent du lot K1 | 1234567 | — | — | rendue | r.md |')[0];
  assert.deepEqual([x.codes, x.premier, x.dernier, x.verdict], [['K1-1'], '1234567', null, 'rendue']);
});

test('J3-111 : un historique conforme passe ; la dernière tâche peut attendre sa contre-épreuve, sauf au contrôle final', () => {
  const taches = TABLE(
    '| tâche | A | A-1 : un | agent A | a1a1a1a | a2a2a2a | — | rendue | r |',
    '| contre-épreuve | A | A-1 | agent X | cacacac | ca | — | tenu | c |',
    '| tâche | B | B-1 : deux | agent B | b1b1b1b | b2b2b2b | — | rendue | r |',
  );
  const commits = [C('a1a1a1a', ['tests/a.test.mjs']), C('a2a2a2a', ['tools/a.mjs']), C('d1d1d1d', ['docs/v2/j3/lot-a.md']), C('cacacac', ['docs/v2/j3/contre-a.md']), C('b1b1b1b', ['tests/b.test.mjs']), C('b2b2b2b', ['src/b.js', 'docs/x.md'])];
  const r = verifierTaches(taches, commits);
  assert.deepEqual(r.violations, []);
  assert.equal(r.ok, true);
  assert.deepEqual(r.attentes.map(a => a.tache), ['B-1']);
  assert.equal(verifierTaches(taches, commits, { final: true }).ok, false);
});

test('J3-111 : chaque manquement est relevé (commit hors tâche, code avant ses essais, contre-épreuve absente, tardive ou du même agent, fusion)', () => {
  const base = [
    '| tâche | A | A-1 : un | agent A | a1a1a1a | a2a2a2a | — | rendue | r |',
    '| contre-épreuve | A | A-1 | agent X | cacacac | ca | — | tenu | c |',
    '| tâche | B | B-1 : deux | agent B | b1b1b1b | b2b2b2b | — | rendue | r |',
  ];
  const commits = [C('a1a1a1a', ['tests/a.test.mjs']), C('a2a2a2a', ['tools/a.mjs']), C('cacacac', ['docs/c.md']), C('b1b1b1b', ['tests/b.test.mjs']), C('b2b2b2b', ['src/b.js'])];
  const v = (taches, cs) => verifierTaches(TABLE(...taches), cs).violations.map(x => x.regle);
  assert.deepEqual(v(base, [...commits.slice(0, 3), C('e1e1e1e', ['src/e.js']), ...commits.slice(3)]), ['commit hors tâche']);
  assert.deepEqual(v(base, [C('a1a1a1a', ['tools/a.mjs']), C('a2a2a2a', ['tests/a.test.mjs']), ...commits.slice(2)]), ['essais avant le code']);
  assert.deepEqual(v(base, [C('a1a1a1a', ['tools/a.mjs', 'tests/a.test.mjs']), C('a2a2a2a', ['tools/a.mjs']), ...commits.slice(2)]), ['essais avant le code']);
  // (renforcé après une mutation de l'auteur) un commit de documents seul ne vaut pas essai : documents, puis code sans essai
  assert.deepEqual(v(base, [C('a1a1a1a', ['docs/v2/j3/registre.md']), C('a2a2a2a', ['tools/a.mjs']), ...commits.slice(2)]), ['essais avant le code']);
  assert.deepEqual(v([base[0], base[2]], commits.filter(c => !c.hash.startsWith('cacacac'))), ['contre-épreuve']);
  assert.deepEqual(v([base[0], base[1].replace('agent X', 'agent A'), base[2]], commits), ['contre-épreuve']);
  assert.deepEqual(v([base[0], base[1].replace('| tenu |', '| non tenu (défaut) |'), base[2]], commits), ['contre-épreuve']);
  // contre-épreuve inscrite après le premier commit de la tâche suivante
  assert.deepEqual(v(base, [commits[0], commits[1], commits[3], commits[2], commits[4]]), ['contre-épreuve tardive']);
  assert.deepEqual(v(base, [...commits.slice(0, 4), C('b2b2b2b', ['src/b.js'], 2)]), ['fusion']);
  assert.ok(v(['| tâche | A | A-1 : un | agent A | a1a1a1a | fffffff | — | rendue | r |', base[1], base[2]], commits).includes('commit absent'));
});

test('J3-111 : une tâche sans commit sur j3 (essais sur une branche essais/**) attend sa contre-épreuve sans bloquer l\'ordre', () => {
  const taches = TABLE(
    '| tâche | P0 | P0-2 : passe | agent de la passe | — (`essais/lampe-3`) | — | — | en cours | — |',
    '| contre-épreuve | P0 | P0-2 | à désigner | — | — | — | à faire | — |',
    '| tâche | K1 | K1-1 : pilotage | agent du lot K1 | c1c1c1c | c2c2c2c | — | rendue | r |',
  );
  const r = verifierTaches(taches, [C('c1c1c1c', ['tests/k.test.mjs']), C('c2c2c2c', ['tools/k.mjs'])]);
  assert.deepEqual(r.violations, []);
  assert.deepEqual(r.attentes.map(a => a.tache).sort(), ['K1-1', 'P0-2']);
});

test('J3-111 : l\'historique se lit par git log (commits depuis la base, fichiers, parents)', () => {
  const cs = lireCommits({ base: 'b63cc08', tete: '8b74c57', depot: RACINE });
  assert.deepEqual(cs.map(c => c.hash.slice(0, 7)), ['d312164', '09a7fe2', 'd2b3df4', '39f4460', '8b74c57']);
  assert.ok(cs[1].fichiers.includes('tools/repro-r2.mjs'));
  assert.ok(cs.every(c => c.parents === 1));
});

// (réunion de T2b-20 et T3-5) Le journal lu depuis b63cc08 a passé un mébioctet, la borne de Node pour la sortie d'un programme : « git log » s'arrêtait là, et verif-j3 --taches ne lisait plus rien. Dépôt temporaire :
// un premier commit vide, puis un commit de 6 000 fichiers aux noms longs
test('J3-111 : l\'historique se lit en entier quand son journal passe un mébioctet', () => {
  const d = mkdtempSync(join(tmpdir(), 'journal-')), nom = k => `${'dossier-long/'.repeat(16)}${k}`, N = 6000;
  try {
    const g = (a, input) => { const r = spawnSync('git', a, { cwd: d, encoding: 'utf8', input }); assert.equal(r.status, 0, r.stderr); return r.stdout; }; g(['init', '-q', '-b', 'j3']);
    const de = 'committer essai <essai@exemple.invalid> 1700000000 +0000', un = Array.from({ length: N }, (_, k) => `M 100644 :1 ${nom(k)}`).join('\n');
    g(['fast-import', '--quiet'], `blob\nmark :1\ndata 1\nx\ncommit refs/heads/j3\nmark :2\n${de}\ndata 4\nzero\ncommit refs/heads/j3\nmark :3\n${de}\ndata 2\nun\nfrom :2\n${un}\n\n`);
    const cs = lireCommits({ base: 'j3~1', tete: 'j3', depot: d }); assert.deepEqual(cs.map(c => [c.sujet, c.parents, c.fichiers.length]), [['un', 1, N]]); assert.ok(cs[0].fichiers.join('\n').length > 1 << 20);
  } finally { rmSync(d, { recursive: true, force: true }); }
});

// Décision 69 (f) du J3 : la violation permanente 09a7fe2 de P0 (outil commis sans essai, avant la décision 62 a) est
// inscrite dans une table d'exceptions de verif-j3 (commit, raison, décision 69) ; elle seule. Une exception excuse ce
// commit sous cette règle : tout autre manquement (autre commit, autre règle, contre-épreuve) reste relevé. Mutations : la
// table lue sans la règle (09a7fe2 hors tâche passerait) ; par préfixe de commit trop court ; la table ignorée.
// (renommé par la décision 76 (d) du J3 : la table porte aussi 7ece9fa, décision 74 (a). Titre d'avant : « J3-111, décision
// 69 (f) du J3 : la table d'exceptions n'a que 09a7fe2 (essais avant le code) ; toute autre violation reste relevée ».)
test('J3-111, décision 69 (f) du J3 : la table d\'exceptions n\'a, pour la décision 69 (f), que 09a7fe2 (essais avant le code) ; toute autre violation reste relevée', () => {
  const X = verif.EXCEPTIONS_TACHES;
  assert.ok(Array.isArray(X) && Object.isFrozen(X) && X.every(Object.isFrozen));
  // (refondu par la décision 74 (a) du J3, qui inscrit 7ece9fa à la table : l'essai lit les entrées de la décision 69 (f).
  // Forme d'avant : « assert.deepEqual(X.map(e => [e.commit, e.regle, e.decision]), [['09a7fe2', 'essais avant le code',
  // '69 (f)']]) » et « Object.keys(X[0]) », « X[0].raison ».)
  const X69 = X.filter(e => e.decision === '69 (f)');
  assert.deepEqual(X69.map(e => [e.commit, e.regle, e.decision]), [['09a7fe2', 'essais avant le code', '69 (f)']]);
  assert.deepEqual(Object.keys(X69[0]).sort(), ['commit', 'decision', 'raison', 'regle']);
  assert.match(X69[0].raison, /sans essai/);
  const taches = TABLE(
    '| tâche | P0 | P0-1 : outils | agent P0 | 09a7fe2 | d2d2d2d | — | rendue | r |',
    '| contre-épreuve | P0 | P0-1 | agent X | cacacac | cacacac | — | tenu | c |',
    '| tâche | B | B-1 : deux | agent B | b1b1b1b | b2b2b2b | — | rendue | r |',
  );
  const p0 = [C('09a7fe2', ['tools/repro-r2.mjs', 'tools/plafond-empreintes.mjs']), C('d2d2d2d', ['docs/v2/j3/lot-p0.md'])];
  const ca = C('cacacac', ['docs/v2/j3/contre-p0.md']), b = [C('b1b1b1b', ['tests/b.test.mjs']), C('b2b2b2b', ['src/b.js'])];
  // la violation inscrite est excusée, et dite telle
  const r = verifierTaches(taches, [...p0, ca, ...b]);
  assert.deepEqual(r.violations, []);
  assert.equal(r.ok, true);
  assert.deepEqual(r.excusees.map(e => [e.regle, e.commit, e.decision]), [['essais avant le code', '09a7fe2', '69 (f)']]);
  // le contrôle lit la table : sans elle, la même violation est relevée
  const sans = verifierTaches(taches, [...p0, ca, ...b], { exceptions: [] });
  assert.deepEqual(sans.violations.map(v => [v.regle, v.commit]), [['essais avant le code', '09a7fe2']]);
  assert.equal(sans.ok, false);
  assert.deepEqual(sans.excusees, []);
  // le même manquement sous un autre commit reste relevé
  const autre = TABLE(...[
    '| tâche | P0 | P0-1 : outils | agent P0 | 09a7fe3 | d2d2d2d | — | rendue | r |',
    '| contre-épreuve | P0 | P0-1 | agent X | cacacac | cacacac | — | tenu | c |',
    '| tâche | B | B-1 : deux | agent B | b1b1b1b | b2b2b2b | — | rendue | r |',
  ]);
  const p0b = [C('09a7fe3', ['tools/repro-r2.mjs']), p0[1]];
  assert.deepEqual(verifierTaches(autre, [...p0b, ca, ...b]).violations.map(v => [v.regle, v.commit]), [['essais avant le code', '09a7fe3']]);
  // 09a7fe2 sous une autre règle (commit de code hors de toute tâche) reste relevé
  const hors = TABLE('| tâche | B | B-1 : deux | agent B | b1b1b1b | b2b2b2b | — | rendue | r |');
  assert.deepEqual(verifierTaches(hors, [p0[0], ...b]).violations.map(v => [v.regle, v.commit]), [['commit hors tâche', '09a7fe2']]);
  // une autre violation du même historique reste relevée quand 09a7fe2 est excusé (contre-épreuve tardive, fusion)
  const tard = verifierTaches(taches, [...p0, b[0], ca, b[1]]);
  assert.deepEqual(tard.violations.map(v => v.regle), ['contre-épreuve tardive']);
  assert.equal(tard.excusees.length, 1);
  assert.deepEqual(verifierTaches(taches, [...p0, ca, b[0], C('b2b2b2b', ['src/b.js'], 2)]).violations.map(v => v.regle), ['fusion']);
  // sur le dépôt : 09a7fe2 n'est plus une violation de verif-j3 --taches, il est dans les excusées
  const c = spawnSync(process.execPath, ['tools/verif-j3.mjs', '--taches'], { cwd: RACINE, encoding: 'utf8' });
  const sortie = JSON.parse(c.stdout);
  assert.ok(!sortie.violations.some(v => v.commit === '09a7fe2'), c.stdout);
  // (refondu par la décision 74 (a) du J3 : 7ece9fa est aussi excusée. Forme d'avant : « assert.deepEqual(sortie.excusees.map(e
  // => [e.regle, e.commit]), [['essais avant le code', '09a7fe2']]) ».)
  assert.deepEqual(sortie.excusees.filter(e => e.decision === '69 (f)').map(e => [e.regle, e.commit]), [['essais avant le code', '09a7fe2']]);
});

// Décision 74 (a) du J3 : la contre-épreuve tardive de T2 (7ece9fa, inscrite après 3b74829, le premier commit de C1) entre
// dans la table d'exceptions, pour raison « ordonnancement du directeur » (décision 70 f) ; la violation « contre-épreuve
// tardive » porte le commit de la contre-épreuve, que la table lit (même commit, même règle). Mutations : la violation
// tardive sans son commit (la table ne la lit plus) ; la table lue sans la règle ; l'entrée sous une autre règle ; la table
// qui excuse toute contre-épreuve tardive.
test('J3-111, décision 74 (a) du J3 : la contre-épreuve tardive de T2 (7ece9fa) est excusée par la table ; une violation tardive porte le commit de sa contre-épreuve ; toute autre reste relevée', () => {
  const X = verif.EXCEPTIONS_TACHES;
  // (refondu par la décision 123 (c) du J3, lot P1, qui inscrit f68eda0 à la table : la liste entière des commits, dans
  // l'ordre, garde toujours contre une entrée ajoutée en silence. Forme d'avant : « assert.equal(X.length, 2,
  // JSON.stringify(X)) ». Refondu encore par la décision 129 (a), qui inscrit la fusion de j3-murs 738d478 et la
  // contre-épreuve de R7 df0687b ; forme d'avant : « ['09a7fe2', '7ece9fa', 'f68eda0'] ». Refondu encore par la décision
  // 139 (f) (lot R9c), qui inscrit les refontes d'essais venues après leur code, 8e19753 (m4 de contre-r9.md) et 5faa212
  // (n5 de contre-r9b.md) ; forme d'avant : « ['09a7fe2', '7ece9fa', 'f68eda0', '738d478', 'df0687b'] ». Refondu encore par
  // la décision 129 (b) (D129-b), qui inscrit la fusion d'ui-u1 be2281b ; forme d'avant : « ['09a7fe2', '7ece9fa',
  // 'f68eda0', '738d478', 'df0687b', '8e19753', '5faa212'] ». Refondu encore par la décision 165 (d), qui inscrit la refonte
  // tardive de I7, 4ab3d8f ; forme d'avant : la même liste sans '4ab3d8f'. Et par la décision 168 (g), qui inscrit la fusion
  // 37d0de0 (S1-2a3) ; forme d'avant : la même liste sans '37d0de0'. Et par la décision 166 (h) (tâche S1-2c2), qui excuse les
  // fusions des réunions 163 et 164 (REUNIONS) et de la barre d'ordres (BARRE) comme en 129 (a), et rien d'autre ; forme d'avant :
  // la liste s'arrêtait à '37d0de0'. Et par la décision 170 (e), qui inscrit la refonte tardive 7dc0f8d ; forme d'avant : la même
  // liste sans '7dc0f8d'.)
  const REUNIONS = ['2680727', 'ee3eadd', 'e49aa8a', 'cf4d710', 'd3d6cd0'], BARRE = ['7483cf8', '481ef9f', '1155836', 'a23bc7c', 'cb871ad', 'ad54555', '25cda14', '73389c9', 'a9d0172', 'd4074a2', '4be4aef'];
  assert.deepEqual(X.map(x => x.commit), ['09a7fe2', '7ece9fa', 'f68eda0', '738d478', 'df0687b', '8e19753', '5faa212', '4ab3d8f', '7dc0f8d', 'be2281b', '37d0de0', ...REUNIONS, ...BARRE], JSON.stringify(X));
  for (const c of [...REUNIONS, ...BARRE]) { const x = X.find(e => e.commit === c); assert.deepEqual([x.regle, x.decision], ['fusion', '166 (h)'], c); assert.match(x.raison, REUNIONS.includes(c) ? /^réunion 163 et 164/ : /^barre d'ordres/, c); }
  const e = X.find(x => x.commit === '7ece9fa');
  assert.ok(e, 'la table porte 7ece9fa');
  assert.deepEqual([e.regle, e.decision], ['contre-épreuve tardive', '74 (a)']);
  assert.deepEqual(Object.keys(e).sort(), ['commit', 'decision', 'raison', 'regle']);
  assert.match(e.raison, /ordonnancement du directeur/);
  assert.match(e.raison, /70 \(f\)/);
  const taches = TABLE(
    '| tâche | A | A-1 : un | agent A | a1a1a1a | a2a2a2a | — | rendue | r |',
    '| contre-épreuve | A | A-1 | agent X | cacacac | ca | — | tenu | c |',
    '| tâche | B | B-1 : deux | agent B | b1b1b1b | b2b2b2b | — | rendue | r |',
  );
  // la contre-épreuve de A-1 après le premier commit de B-1 : tardive, et la violation porte son commit
  const commits = [C('a1a1a1a', ['tests/a.test.mjs']), C('a2a2a2a', ['tools/a.mjs']), C('b1b1b1b', ['tests/b.test.mjs']), C('cacacac', ['docs/c.md']), C('b2b2b2b', ['src/b.js'])];
  const r = verifierTaches(taches, commits, { exceptions: [] });
  assert.deepEqual(r.violations.map(v => [v.regle, v.commit]), [['contre-épreuve tardive', 'cacacac']]);
  // inscrite (même commit, même règle) : excusée, et dite telle
  const ex = { commit: 'cacacac', regle: 'contre-épreuve tardive', raison: 'essai', decision: 'essai' };
  const r2 = verifierTaches(taches, commits, { exceptions: [ex] });
  assert.deepEqual(r2.violations, []);
  assert.equal(r2.ok, true);
  assert.deepEqual(r2.excusees.map(v => [v.regle, v.commit, v.decision]), [['contre-épreuve tardive', 'cacacac', 'essai']]);
  // l'entrée sous une autre règle, ou pour un autre commit, n'excuse rien
  assert.deepEqual(verifierTaches(taches, commits, { exceptions: [{ ...ex, regle: 'essais avant le code' }] }).violations.map(v => v.regle), ['contre-épreuve tardive']);
  assert.deepEqual(verifierTaches(taches, commits, { exceptions: [{ ...ex, commit: 'cacacad' }] }).violations.map(v => v.regle), ['contre-épreuve tardive']);
  // la table du code n'excuse pas une autre contre-épreuve tardive
  assert.deepEqual(verifierTaches(taches, commits).violations.map(v => [v.regle, v.commit]), [['contre-épreuve tardive', 'cacacac']]);
  // sur le dépôt : la contre-épreuve tardive de T2 n'est plus une violation, elle est dans les excusées
  const c = spawnSync(process.execPath, ['tools/verif-j3.mjs', '--taches'], { cwd: RACINE, encoding: 'utf8' });
  const sortie = JSON.parse(c.stdout);
  assert.ok(!sortie.violations.some(v => v.regle === 'contre-épreuve tardive' && v.tache === 'T2'), c.stdout);
  assert.deepEqual(sortie.excusees.filter(x => x.commit === '7ece9fa').map(x => [x.regle, x.tache, x.decision]), [['contre-épreuve tardive', 'T2', '74 (a)']]);
});

// Décision 123 (c) du J3 (lot P1) : f68eda0 (lot L2-5, 118 b) commet la sonde tools/sondes/divergence-l25.mjs avant son
// essai de fumée, venu avec c93b5ba ; la règle violée est « essais avant le code ». La table l'inscrit (commit, règle,
// raison, décision 123 (c)) ; sur le dépôt, verif-j3 --taches ne la relève plus et la dit excusée, sous la tâche L2-5.
// Mutations : l'entrée ôtée ; l'entrée sous une autre règle.
test('J3-111, décision 123 (c) du J3 : f68eda0 (la sonde divergence-l25.mjs avant son essai, c93b5ba) est dans la table, sous « essais avant le code » ; verif-j3 --taches la dit excusée', () => {
  const X = verif.EXCEPTIONS_TACHES;
  const e = X.find(x => x.commit === 'f68eda0');
  assert.ok(e, 'la table porte f68eda0');
  assert.ok(Object.isFrozen(e));
  assert.deepEqual([e.regle, e.decision], ['essais avant le code', '123 (c)']);
  assert.deepEqual(Object.keys(e).sort(), ['commit', 'decision', 'raison', 'regle']);
  assert.match(e.raison, /divergence-l25\.mjs/);
  assert.match(e.raison, /c93b5ba/);
  const c = spawnSync(process.execPath, ['tools/verif-j3.mjs', '--taches'], { cwd: RACINE, encoding: 'utf8' });
  const sortie = JSON.parse(c.stdout);
  assert.ok(!sortie.violations.some(v => v.commit === 'f68eda0'), c.stdout);
  assert.deepEqual(sortie.excusees.filter(x => x.commit === 'f68eda0').map(x => [x.regle, x.tache, x.decision]), [['essais avant le code', 'L2-5', '123 (c)']]);
});

// Décision 165 (h) du J3 : « l'outil lit la dernière contre-épreuve d'une tâche ». « S1-2a2, corrections (décision 70 f) » se lisait
// comme deux codes, donc comme la contre-épreuve d'une autre tâche : la tâche S1-2a2 gardait son vieux verdict « renvoyé ».
// Mutations : la mention gardée parmi les codes ; la première contre-épreuve tenue lue au lieu de la dernière ; la ligne des corrections
// prise pour la tâche suivante.
test('J3-111, décision 165 (h) du J3 : « corrections (…) » n\'est pas un second code — la dernière contre-épreuve d\'une tâche, corrections comprises, dit son verdict', () => {
  const A = '| tâche | A | A-1 : un | agent A | a1a1a1a | a2a2a2a | — | rendue | r |', renvoi = '| contre-épreuve | A | A-1 | agent X | cacacac | idem | — | renvoyé (D1) | c |';
  const corrige = '| tâche | A | A-1, corrections après la contre-épreuve (c.md, D1 à D3 ; § 8) : D1 ôté, m1 dit | agent B | d1d1d1d | d2d2d2d | — | rendue | r |';
  const tenu = '| contre-épreuve | A | A-1, corrections (décision 70 f) | agent X | cbcbcbc | idem | — | tenu | c |', B = '| tâche | B | B-1 : deux | agent B | b1b1b1b | b2b2b2b | — | rendue | r |';
  const c = Object.fromEntries([['a1a1a1a', 'tests/a.test.mjs'], ['a2a2a2a', 'src/a.js'], ['cacacac', 'docs/c.md'], ['d1d1d1d', 'tests/a.test.mjs'], ['d2d2d2d', 'src/a.js'], ['cbcbcbc', 'docs/c-b.md'], ['b1b1b1b', 'tests/b.test.mjs'], ['b2b2b2b', 'src/b.js']].map(([h, f]) => [h, C(h, [f])]));
  const ordre = (...h) => h.map(x => c[x]), tous = ordre('a1a1a1a', 'a2a2a2a', 'cacacac', 'd1d1d1d', 'd2d2d2d', 'cbcbcbc', 'b1b1b1b', 'b2b2b2b');
  const lit = (lignes, cs = tous) => { const r = verifierTaches(TABLE(...lignes), cs); return [r.violations.map(v => [v.regle, v.tache]), r.attentes.map(a => a.tache)]; };
  // la mention n'est pas un code, à la tâche comme à la contre-épreuve ; plusieurs codes restent lus
  assert.deepEqual(TABLE(A, corrige, tenu, '| contre-épreuve | A | A-1, A-2, corrections (décision 70 f) | agent X | cbcbcbc | idem | — | tenu | c |').map(t => t.codes), [['A-1'], ['A-1'], ['A-1'], ['A-1', 'A-2']]);
  // renvoyée, corrigée, tenue : rien à relever, ni pour la tâche, ni pour ses corrections, ni pour la suivante
  assert.deepEqual(lit([A, renvoi, corrige, tenu, B]), [[], ['B-1']]);
  // la dernière fait foi : tenue d'abord, renvoyée ensuite
  assert.deepEqual(lit([A, renvoi.replace('renvoyé (D1)', 'tenu'), tenu.replace('| tenu |', '| renvoyé (D2) |'), B], ordre('a1a1a1a', 'a2a2a2a', 'cacacac', 'cbcbcbc', 'b1b1b1b', 'b2b2b2b'))[0], [['contre-épreuve', 'A-1']]);
  // corrigée, pas encore rejugée : en attente s'il n'y a pas de tâche suivante, relevée sinon, pour les deux lignes
  assert.deepEqual(lit([A, renvoi, corrige], tous.slice(0, 5)), [[], ['A-1', 'A-1, corrections']]);
  assert.deepEqual(lit([A, renvoi, corrige, B])[0], [['contre-épreuve', 'A-1'], ['contre-épreuve', 'A-1, corrections']]);
  // une contre-épreuve tenue avant les corrections ne vaut pas pour elles ; après le premier commit de la tâche suivante, elle reste tardive
  assert.deepEqual(lit([A, renvoi.replace('renvoyé (D1)', 'tenu'), corrige, B])[0], [['contre-épreuve prématurée', 'A-1, corrections']]);
  assert.deepEqual(lit([A, renvoi, corrige, tenu, B], ordre('a1a1a1a', 'a2a2a2a', 'cacacac', 'd1d1d1d', 'd2d2d2d', 'b1b1b1b', 'cbcbcbc', 'b2b2b2b'))[0], [['contre-épreuve tardive', 'A-1'], ['contre-épreuve tardive', 'A-1, corrections']]);
  // sur le dépôt : les tâches renvoyées, corrigées et tenues ne sont plus relevées
  const r = spawnSync(process.execPath, ['tools/verif-j3.mjs', '--taches'], { cwd: RACINE, encoding: 'utf8' }), sortie = JSON.parse(r.stdout);
  assert.deepEqual(sortie.violations.filter(v => /^contre-épreuve/.test(v.regle) && /^S1-(1d|1f|2a1|2a2)\b/.test(v.tache)).map(v => [v.regle, v.tache.slice(0, 40)]), []);
});

// Décision 168 (g) du J3 : la fusion 37d0de04 a été poussée avec trois marqueurs de conflit dans docs/v2/j3/taches.md, réparés au commit
// suivant, 0084620c. Mutations : l'entrée ôtée ; l'entrée sous une autre règle.
test('J3-111, décision 168 (g) du J3 : la fusion 37d0de0, poussée avec trois marqueurs de conflit au registre, est dans la table sous « fusion », avec le commit qui les ôte ; verif-j3 --taches la dit excusée', () => {
  const e = verif.EXCEPTIONS_TACHES.find(x => x.commit === '37d0de0'); assert.ok(e, 'la table porte 37d0de0');
  assert.ok(Object.isFrozen(e)); assert.deepEqual(Object.keys(e).sort(), ['commit', 'decision', 'raison', 'regle']); assert.deepEqual([e.regle, e.decision], ['fusion', '168 (g)']);
  assert.match(e.raison, /marqueurs de conflit/); assert.match(e.raison, /taches\.md/); assert.match(e.raison, /0084620/);
  const montre = h => spawnSync('git', ['show', `${h}:docs/v2/j3/taches.md`], { cwd: RACINE, encoding: 'utf8', maxBuffer: 1 << 26 }).stdout.split('\n').filter(l => /^(<{7}|={7}|>{7})/.test(l)).length;
  assert.deepEqual(['37d0de0', '0084620'].map(montre), [3, 0], 'les marqueurs, puis leur retrait');
  const r = spawnSync(process.execPath, ['tools/verif-j3.mjs', '--taches'], { cwd: RACINE, encoding: 'utf8' }), sortie = JSON.parse(r.stdout);
  assert.ok(!sortie.violations.some(v => v.commit === '37d0de0'), r.stdout); assert.deepEqual(sortie.excusees.filter(x => x.commit === '37d0de0').map(x => [x.regle, x.decision]), [['fusion', '168 (g)']]);
});

// ------------------------------------------------------------------ ajoutés après la contre-épreuve de K1-1
// (docs/v2/j3/contre-k1.md : D3, D4, D8)

test('J3-110 : toute case du plan nomme son lieu (partie 5 § 7.2 : « critère, lieu, automate, tranche de graines ») ; une case sans lieu n\'échappe pas à la vérification (D3)', () => {
  // avant : { critere: 'J3-64', automate: 'expert' } sans lieu rendait lieux [] et ok true (code 0)
  assert.throws(() => lirePlan(JSON.stringify({ lot: 'l8', cases: [{ critere: 'J3-64', automate: 'expert', graines: [1, 25] }] })), /sans lieu/);
  assert.throws(() => lirePlan(JSON.stringify({ lot: 'l8', cases: [{ critere: 'J3-73c', automate: 'expert', graines: [1, 25] }] })), /sans lieu/);
  assert.throws(() => lirePlan(JSON.stringify({ lot: 'x', cases: [{ critere: 'J2-38', variante: 'scripte', graines: [1, 2] }] })), /sans lieu/);
  const c = spawnSync(process.execPath, ['tools/verif-j3.mjs', '--batteries', '-'], { cwd: RACINE, encoding: 'utf8', input: JSON.stringify({ lot: 'l8', cases: [{ critere: 'J3-64', automate: 'expert', graines: [1, 25] }] }) });
  assert.equal(c.status, 1, c.stdout + c.stderr);
  assert.match(c.stderr, /sans lieu/);
  // le plan du run 48759282472 (chaque case avec son lieu) reste lu
  assert.equal(lirePlan(JSON.stringify(PLAN)).cases.length, 2);
});

test('J3-111 : la contre-épreuve suit le dernier commit de sa tâche ; inscrite avant ou entre ses commits, elle est refusée (D4)', () => {
  const taches = TABLE(
    '| tâche | A | A-1 : un | agent A | a1a1a1a | a2a2a2a | — | rendue | r |',
    '| contre-épreuve | A | A-1 | agent X | cacacac | cacacac | — | tenu | c |',
    '| tâche | B | B-1 : deux | agent B | b1b1b1b | b2b2b2b | — | rendue | r |',
  );
  const a1 = C('a1a1a1a', ['tests/a.test.mjs']), a2 = C('a2a2a2a', ['tools/a.mjs']), ca = C('cacacac', ['docs/v2/j3/contre-a.md']);
  const b = [C('b1b1b1b', ['tests/b.test.mjs']), C('b2b2b2b', ['src/b.js'])];
  const regles = cs => verifierTaches(taches, cs).violations.map(x => x.regle);
  assert.deepEqual(regles([a1, a2, ca, ...b]), []);
  assert.deepEqual(regles([ca, a1, a2, ...b]), ['contre-épreuve prématurée']);
  assert.deepEqual(regles([a1, ca, a2, ...b]), ['contre-épreuve prématurée']);
  // la dernière tâche, sans tâche suivante, n'y échappe pas
  const seule = TABLE('| tâche | A | A-1 : un | agent A | a1a1a1a | a2a2a2a | — | rendue | r |', '| contre-épreuve | A | A-1 | agent X | cacacac | cacacac | — | tenu | c |');
  assert.deepEqual(verifierTaches(seule, [ca, a1, a2]).violations.map(x => x.regle), ['contre-épreuve prématurée']);
  assert.equal(verifierTaches(seule, [a1, a2, ca], { final: true }).ok, true);
  // à la borne (défaut m1 de contre-k1-b.md) : une contre-épreuve qui cite le dernier commit de sa tâche s'éprouverait
  // elle-même ; refusée (la mutation `pc < t.p1` au lieu de `pc <= t.p1` survivait)
  const borne = TABLE('| tâche | A | A-1 : un | agent A | a1a1a1a | a2a2a2a | — | rendue | r |', '| contre-épreuve | A | A-1 | agent X | a2a2a2a | a2a2a2a | — | tenu | c |');
  assert.deepEqual(verifierTaches(borne, [a1, a2]).violations.map(x => x.regle), ['contre-épreuve prématurée']);
});

test('J3-110 : une branche de batteries n\'ajoute à j3 que batteries/plan.json (partie 5 § 7.2 : « et rien d\'autre de neuf ») (D8)', () => {
  const { verifierBranche } = verif;
  assert.equal(typeof verifierBranche, 'function', 'verifierBranche absent de tools/verif-j3.mjs');
  assert.deepEqual(verifierBranche(['batteries/plan.json']), { ok: true, fichiers: ['batteries/plan.json'], refus: [] });
  const r = verifierBranche(['batteries/plan.json', 'tools/arene.mjs', 'src/logique/lieux/carmin.json']);
  assert.equal(r.ok, false);
  assert.match(r.refus.join(' ; '), /tools\/arene\.mjs/);
  assert.match(r.refus.join(' ; '), /carmin\.json/);
  assert.equal(verifierBranche([]).ok, false, 'une branche sans plan neuf');
  assert.match(verifierBranche([]).refus.join(' '), /plan\.json/);
  // par la ligne de commande : HEAD contre lui-même n'a pas de plan neuf ; une base inconnue est un refus, pas un succès
  const moi = spawnSync(process.execPath, ['tools/verif-j3.mjs', '--branche', 'HEAD'], { cwd: RACINE, encoding: 'utf8' });
  assert.equal(moi.status, 1, moi.stdout + moi.stderr);
  assert.match(moi.stdout + moi.stderr, /plan\.json/);
  const nulle = spawnSync(process.execPath, ['tools/verif-j3.mjs', '--branche', 'origin/nulle-part-k1'], { cwd: RACINE, encoding: 'utf8' });
  assert.equal(nulle.status, 1, nulle.stdout + nulle.stderr);
});

// Défaut m2 de docs/v2/j3/contre-k1-b.md : la forme à trois points (`<base>...HEAD`) n'était tenue par aucun essai. Une
// branche de batteries partie d'une tête de j3 doit rester acceptée quand j3 avance pendant la batterie (le cas ordinaire
// du § 8.1) : seuls comptent les fichiers que la branche change depuis sa base commune avec j3. Dépôt git temporaire :
// j3 avance d'un commit après la création de la branche ; avec `<base>..HEAD` (deux points), le fichier de j3 serait
// compté et la branche refusée.
test('J3-110 : la branche de batteries se lit depuis sa base commune avec j3, même quand j3 a avancé (forme à trois points, m2)', () => {
  const { fichiersDepuis, verifierBranche } = verif;
  const d = mkdtempSync(join(tmpdir(), 'branche-'));
  const g = (...a) => { const r = spawnSync('git', a, { cwd: d, encoding: 'utf8' }); assert.equal(r.status, 0, r.stderr); return r.stdout; };
  try {
    g('init', '-q', '-b', 'j3'); g('config', 'user.email', 'essai@exemple.invalid'); g('config', 'user.name', 'essai'); g('config', 'commit.gpgsign', 'false');
    writeFileSync(join(d, 'a.txt'), '1\n'); g('add', '.'); g('commit', '-q', '-m', 'tête de j3');
    g('checkout', '-q', '-b', 'batteries/j3-essai'); mkdirSync(join(d, 'batteries')); writeFileSync(join(d, 'batteries', 'plan.json'), '{}\n'); g('add', '.'); g('commit', '-q', '-m', 'plan');
    g('checkout', '-q', 'j3'); writeFileSync(join(d, 'a.txt'), '2\n'); g('commit', '-q', '-am', 'j3 avance');
    g('checkout', '-q', 'batteries/j3-essai');
    const f = fichiersDepuis('j3', d);
    assert.deepEqual(f, ['batteries/plan.json']);
    assert.equal(verifierBranche(f).ok, true);
    // la branche qui change aussi un fichier de j3 reste refusée
    writeFileSync(join(d, 'a.txt'), '3\n'); g('commit', '-q', '-am', 'de trop');
    assert.equal(verifierBranche(fichiersDepuis('j3', d)).ok, false);
  } finally { rmSync(d, { recursive: true, force: true }); }
});

// Décision 129 (a) du J3 : la fusion de j3-murs (lot P1, mené en parallèle sur sa branche, décision 124) dans j3 est le
// commit 738d478 ; J3-111 refuse toute fusion, et la contre-épreuve de R7 (df0687b) se lit après le premier commit de P1
// dans l'ordre de l'historique fusionné. Les deux sont excusées par la table, chacune sous sa seule règle. Mutations :
// une entrée ôtée ; une entrée sous une autre règle ; la décision changée.
test('J3-111, décision 129 (a) du J3 : la fusion de j3-murs (738d478) et la contre-épreuve de R7 qu\'elle fait lire tardive (df0687b) sont excusées, chacune sous sa règle', () => {
  const X = verif.EXCEPTIONS_TACHES;
  const f = X.find(x => x.commit === '738d478'), t = X.find(x => x.commit === 'df0687b');
  assert.ok(f && t, JSON.stringify(X));
  assert.deepEqual([f.regle, f.decision], ['fusion', '129 (a)']);
  assert.deepEqual([t.regle, t.decision], ['contre-épreuve tardive', '129 (a)']);
  assert.match(f.raison, /j3-murs/); assert.match(t.raison, /P1/);
  const c = spawnSync(process.execPath, ['tools/verif-j3.mjs', '--taches'], { cwd: RACINE, encoding: 'utf8' });
  const sortie = JSON.parse(c.stdout);
  assert.ok(!sortie.violations.some(v => v.commit === '738d478' || v.commit === 'df0687b'), c.stdout);
  // (m1 de contre-d129.md, décision 143 c) les deux sont lues excusées sur le dépôt, sous 129 (a), chacune sous sa règle
  assert.deepEqual(sortie.excusees.filter(x => x.decision === '129 (a)').map(x => [x.regle, x.commit]).sort(), [['contre-épreuve tardive', 'df0687b'], ['fusion', '738d478']], c.stdout);
});

// Décisions 129 (b) et 143 du J3 (D129-b) : la fusion d'ui-u1 (lots U1a à U1e, menés sur leur branche hors du registre de
// j3) est be2281b. J3-111 lit l'historique sans les commits de be2281b^1..be2281b^2 (table FUSIONS_EXTERIEURES, 143 a), et
// la fusion est excusée sous « fusion » (129 b). Mutations : l'entrée ôtée d'une table ; la décision changée ; le filtre qui
// ôte aussi la fusion ou des commits de j3 ; le filtre qui n'ôte rien.
test('J3-111, décisions 129 (b) et 143 du J3 : la fusion d\'ui-u1 (be2281b) est excusée sous « fusion », et ses commits menés hors du registre de j3 ne sont pas lus', () => {
  const F = verif.FUSIONS_EXTERIEURES;
  assert.ok(Array.isArray(F) && Object.isFrozen(F), 'FUSIONS_EXTERIEURES est une table gelée');
  assert.deepEqual(F.map(x => [x.commit, x.branche, x.decision]), [['be2281b', 'ui-u1', '143 (a)']], JSON.stringify(F));
  assert.deepEqual(Object.keys(F[0]).sort(), ['branche', 'commit', 'decision', 'raison']);
  assert.ok(Object.isFrozen(F[0]));
  const e = verif.EXCEPTIONS_TACHES.find(x => x.commit === 'be2281b');
  assert.ok(e, 'la table d\'exceptions porte be2281b');
  assert.deepEqual([e.regle, e.decision], ['fusion', '129 (b)']);
  assert.match(e.raison, /ui-u1/);
  // le filtre ôte exactement les commits de la branche fusionnée : ni la fusion, ni un commit de j3
  const git = (...a) => spawnSync('git', a, { cwd: RACINE, encoding: 'utf8' }).stdout.split('\n').filter(Boolean);
  const branche = new Set(git('rev-list', 'be2281b^1..be2281b^2'));
  assert.ok(branche.size > 60, `${branche.size} commits sur ui-u1`);
  const tous = lireCommits({ depot: RACINE }), lus = verif.sansBranchesExterieures(tous, { depot: RACINE });
  assert.deepEqual(tous.filter(c => !branche.has(c.hash)).map(c => c.hash), lus.map(c => c.hash));
  assert.ok(lus.some(c => c.hash.startsWith('be2281b')), 'la fusion reste lue');
  assert.equal(verif.sansBranchesExterieures(tous, { fusions: [], depot: RACINE }).length, tous.length, 'sans table, rien n\'est ôté');
  // sans le filtre, les commits d'ui-u1 sont relevés « hors tâche » ; avec, aucun
  const taches = lireTaches(readFileSync(join(RACINE, 'docs/v2/j3/taches.md'), 'utf8'));
  assert.ok(verifierTaches(taches, tous).violations.some(v => v.regle === 'commit hors tâche' && branche.has(tous.find(c => c.hash.startsWith(v.commit)).hash)));
  const c = spawnSync(process.execPath, ['tools/verif-j3.mjs', '--taches'], { cwd: RACINE, encoding: 'utf8' });
  const sortie = JSON.parse(c.stdout);
  // (D129-c) seuls les commits d'ui-u1 sont gardés : la référence de fusion d'une PR (GitHub) ajoute sa fusion et des commits
  // de la branche cible, que J3-111 relève à bon droit. Forme d'avant : « assert.ok(!sortie.violations.some(v => v.commit ===
  // 'be2281b' || v.regle === 'commit hors tâche'), c.stdout); »
  const deBranche = h => [...branche].some(x => x.startsWith(h));
  assert.ok(!sortie.violations.some(v => v.commit === 'be2281b' || (v.commit && deBranche(v.commit))), c.stdout);
  assert.deepEqual(sortie.excusees.filter(x => x.decision === '129 (b)').map(x => [x.regle, x.commit]), [['fusion', 'be2281b']], c.stdout);
});

// Décision 139 (f) du J3 (lot R9c) : les exceptions demandées par m4 de contre-r9.md et n5 de contre-r9b.md sont accordées.
// 8e19753 (lot R9) refond tests/trame-format.test.mjs et tests/trame-j2.test.mjs après le code 7f04bdc qui les a rompus ;
// 5faa212 (lot R9b) refond la scène de tous les champs de tests/etat.test.mjs après le code a01f265. La règle est « essai
// refondu après le code » : verif-j3 --taches ne la relève pas (une refonte ne se distingue pas d'un essai neuf dans
// l'historique), l'entrée est donc la trace écrite de l'exception, lue ici. Chaque entrée nomme son commit de code ; les
// deux commits sont dans l'historique de j3, chacun après son code, et ne touchent que des essais. Mutations : une entrée
// ôtée ; la décision changée ; la règle d'une autre exception ; le commit de code non nommé.
test('J3-111, décision 139 (f) du J3 : les refontes d\'essais venues après leur code, 8e19753 (après 7f04bdc, m4 de contre-r9.md) et 5faa212 (après a01f265, n5 de contre-r9b.md), sont inscrites à la table sous « essai refondu après le code »', () => {
  const X = verif.EXCEPTIONS_TACHES;
  const attendu = [
    { commit: '8e19753', code: '7f04bdc', fichiers: ['tests/trame-format.test.mjs', 'tests/trame-j2.test.mjs'], source: /m4 de contre-r9\.md/ },
    { commit: '5faa212', code: 'a01f265', fichiers: ['tests/etat.test.mjs'], source: /n5 de contre-r9b\.md/ },
  ];
  const git = (...a) => spawnSync('git', a, { cwd: RACINE, encoding: 'utf8' });
  for (const a of attendu) {
    const e = X.find(x => x.commit === a.commit);
    assert.ok(e, `la table porte ${a.commit} : ${JSON.stringify(X)}`);
    assert.ok(Object.isFrozen(e));
    assert.deepEqual(Object.keys(e).sort(), ['commit', 'decision', 'raison', 'regle']);
    assert.deepEqual([e.regle, e.decision], ['essai refondu après le code', '139 (f)']);
    assert.ok(e.raison.includes(a.code), `${a.commit} : la raison nomme le code ${a.code} (${e.raison})`);
    assert.match(e.raison, a.source);
    for (const f of a.fichiers) assert.ok(e.raison.includes(f), `${a.commit} : la raison nomme ${f}`);
    // dans l'historique de j3, après son code, et rien que des essais
    assert.equal(git('merge-base', '--is-ancestor', a.code, a.commit).status, 0, `${a.code} précède ${a.commit}`);
    assert.equal(git('merge-base', '--is-ancestor', a.commit, 'HEAD').status, 0, `${a.commit} dans l'historique`);
    const touches = git('show', '--name-only', '--format=', a.commit).stdout.split('\n').filter(Boolean);
    assert.ok(touches.length && touches.every(f => f.startsWith('tests/')), `${a.commit} ne touche que des essais : ${touches}`);
    for (const f of a.fichiers) assert.ok(touches.includes(f), `${a.commit} touche ${f}`);
  }
  // une seule entrée pour chacun, et aucune autre sous la décision 139 (f)
  assert.deepEqual(X.filter(x => x.decision === '139 (f)').map(x => x.commit), ['8e19753', '5faa212']);
  // la table n'excuse ces commits que sous leur règle : une autre violation qui les nommerait reste relevée
  const taches = TABLE('| tâche | B | B-1 : deux | agent B | b1b1b1b | b2b2b2b | — | rendue | r |');
  const hors = verifierTaches(taches, [C('5faa212', ['src/x.js']), C('b1b1b1b', ['tests/b.test.mjs']), C('b2b2b2b', ['src/b.js'])]);
  assert.deepEqual(hors.violations.map(v => [v.regle, v.commit]), [['commit hors tâche', '5faa212']]);
  // sur le dépôt : ni l'un ni l'autre n'est une violation de verif-j3 --taches
  const c = spawnSync(process.execPath, ['tools/verif-j3.mjs', '--taches'], { cwd: RACINE, encoding: 'utf8' });
  const sortie = JSON.parse(c.stdout);
  assert.ok(!sortie.violations.some(v => v.commit === '8e19753' || v.commit === '5faa212'), c.stdout);
});

// Décision 165 (d) du J3 (cahier, § 0.47) : la refonte tardive de l'essai I7 des graines 3 et 7 (4ab3d8f0, n3 de contre-163a.md) s'inscrit à la
// table comme celles de 139 (f), sous la même règle. « Rien d'autre n'y entre. » Mutations : l'entrée ôtée ; une autre décision ; une autre règle.
test('J3-111, décision 165 (d) du J3 : la refonte tardive de l\'essai I7 (4ab3d8f, après ba0753b1, n3 de contre-163a.md) est inscrite à la table sous « essai refondu après le code », et rien d\'autre', () => {
  const X = verif.EXCEPTIONS_TACHES, git = (...a) => spawnSync('git', a, { cwd: RACINE, encoding: 'utf8' }), e = X.find(x => x.commit === '4ab3d8f');
  assert.ok(e, `la table porte 4ab3d8f : ${JSON.stringify(X)}`);
  assert.ok(Object.isFrozen(e)); assert.deepEqual(Object.keys(e).sort(), ['commit', 'decision', 'raison', 'regle']);
  assert.deepEqual([e.regle, e.decision], ['essai refondu après le code', '165 (d)']);
  for (const mot of ['ba0753b1', 'tests/automate-ecran-lieux-j2.test.mjs', 'n3 de contre-163a.md']) assert.ok(e.raison.includes(mot), `la raison nomme ${mot} (${e.raison})`);
  assert.equal(git('merge-base', '--is-ancestor', 'ba0753b1', '4ab3d8f0').status, 0, 'le code précède la refonte');
  assert.equal(git('merge-base', '--is-ancestor', '4ab3d8f0', 'HEAD').status, 0, 'la refonte est dans l\'historique');
  assert.deepEqual(git('show', '--name-only', '--format=', '4ab3d8f0').stdout.split('\n').filter(Boolean), ['tests/automate-ecran-lieux-j2.test.mjs'], 'elle ne touche que l\'essai');
  assert.deepEqual(X.filter(x => x.decision === '165 (d)').map(x => x.commit), ['4ab3d8f'], 'une seule entrée sous cette décision');
});

// Décision 170 (e) du J3 (cahier, § 0.52) : la refonte tardive de deux essais de la carte de fin (7dc0f8df, après a33b3ad2) s'inscrit de même.
test('J3-111, décision 170 (e) du J3 : la refonte tardive de 160 (j) et 159 (b) (7dc0f8d, après a33b3ad2) est inscrite à la table sous « essai refondu après le code », et rien d\'autre', () => {
  const X = verif.EXCEPTIONS_TACHES, git = (...a) => spawnSync('git', a, { cwd: RACINE, encoding: 'utf8' }), e = X.find(x => x.commit === '7dc0f8d');
  assert.ok(e, `la table porte 7dc0f8d : ${JSON.stringify(X)}`);
  assert.ok(Object.isFrozen(e)); assert.deepEqual(Object.keys(e).sort(), ['commit', 'decision', 'raison', 'regle']);
  assert.deepEqual([e.regle, e.decision], ['essai refondu après le code', '170 (e)']);
  for (const mot of ['a33b3ad2', 'tests/fin-contact-s1.test.mjs', 'contre-164-b.md']) assert.ok(e.raison.includes(mot), `la raison nomme ${mot} (${e.raison})`);
  assert.equal(git('merge-base', '--is-ancestor', 'a33b3ad2', '7dc0f8df').status, 0, 'le code précède la refonte');
  assert.equal(git('merge-base', '--is-ancestor', '7dc0f8df', 'HEAD').status, 0, 'la refonte est dans l\'historique');
  assert.deepEqual(git('show', '--name-only', '--format=', '7dc0f8df').stdout.split('\n').filter(Boolean), ['tests/fin-contact-s1.test.mjs'], 'elle ne touche que l\'essai');
  assert.deepEqual(X.filter(x => x.decision === '170 (e)').map(x => x.commit), ['7dc0f8d'], 'une seule entrée sous cette décision');
});
