// Lot T2b-6 (décision 209, docs/v2/s1/lot-t2b-6.md) : les fumées de ses sondes.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { conseilsDe, vrai, resumer } from '../tools/sondes/conseils-209.mjs';
import { joueurDePlan, mesurerPlan } from '../tools/sondes/plans-contact.mjs';
import { creerMarche, suivreEcran, partieSuivie, REACTION } from '../tools/sondes/suivre-ecran.mjs';
import { rendreTenir, rendreRelier, resumer as resumerRendre } from '../tools/sondes/rendre-209.mjs';
import { partieEcranJ2 } from '../tools/arene-ecran.mjs';
import { conseilCoeur, LOIN_DU_FLOCON } from '../src/interface/propositions.js';
import { vueDe } from './aides/viser-163.mjs';

const COMPTES = { T: 6, D: 3, C: 5, R: 12 };
test('fumée : tools/sondes/mutations-t2b6.mjs porte [Tenir], [D\'abord] et [Cœur] muets (T, D, C), l\'Appel qui se dit et se rend (R) ; chaque motif une fois, chaque texte muté se lit ; le relevé les donne toutes prises', () => {
  const racine = fileURLToPath(new URL('..', import.meta.url)), noeud = args => spawnSync(process.execPath, args, { cwd: racine, encoding: 'utf8' });
  const r = noeud(['tools/sondes/mutations-t2b6.mjs', racine, '--verifier', '--json']); assert.equal(r.status, 0, r.stdout + r.stderr);
  const l = r.stdout.trim().split('\n').map(x => JSON.parse(x)), ids = l.map(m => m.id), par = {}; for (const id of ids) par[id[0]] = (par[id[0]] ?? 0) + 1;
  assert.deepEqual(par, COMPTES); assert.equal(new Set(ids).size, ids.length); assert.ok(l.every(m => m.motifs === 1 && m.compile === true), JSON.stringify(l.filter(m => m.motifs !== 1 || !m.compile)));
  assert.equal(noeud(['tools/sondes/mutations-t2b6.mjs', racine]).status, 2, 'le dépôt lui-même est refusé');
  const releve = readFileSync(new URL('../docs/v2/s1/releves/t2b6-mutations.jsonl', import.meta.url), 'utf8').trim().split('\n').map(x => JSON.parse(x));
  assert.deepEqual(releve.filter(m => m.prise !== true).map(m => m.id), [], 'aucune ne survit'); assert.deepEqual(new Set(releve.map(m => m.id)), new Set(ids));
});

test('fumée : tools/sondes/conseils-209.mjs (209-1) relève chaque proposition montrée à qui ne la suit pas, et ce que la minute d\'après en fait', () => {
  assert.deepEqual(conseilsDe('contact', 1, { duree: 1500 }).avis, [], 'à Premier contact, l\'écran ne propose rien avant une coupe qui affame Azur (décisions 209 et 221 b)');
  const { avis, fin } = conseilsDe('detour', 1, { duree: 2500 }); assert.ok(avis.length >= 1 && avis[0].id === 'relier', JSON.stringify(avis.map(a => a.id)));
  const a = avis[0]; assert.ok(fin - a.tic >= 600 && a.mien.length >= 60 && a.epingles.length > 0); assert.equal(vrai(a, fin), null, 'le scalpel n\'est pas encore passé');
  // ce que « vrai » veut dire, sur des avis fabriqués : une minute, seconde par seconde
  const suite = (n, f) => Array.from({ length: n }, (_, k) => f(k)), dabord = (d, sert, o = {}) => ({ id: 'dabord', tic: 1000, x: 9, y: 9, epingles: [{ x: 9, y: 9, d: 12 }], d, sert, ...o });
  assert.equal(vrai(dabord(suite(60, () => 12), suite(60, () => 0)), 2000), true, 'le bras ne bouge pas');
  assert.equal(vrai(dabord(suite(60, k => 12 - k / 5), suite(60, () => 3)), 2000), false, 'il y va seul');
  const partie = suite(60, k => (k < 9 ? 0 : -1)); assert.deepEqual([vrai(dabord(suite(60, () => 12), partie), 2000), vrai(dabord(suite(60, () => 12), partie, { fige: true }), 2000)], [null, true], 'levée à neuf secondes : on ne sait pas ; usée, si');
  assert.equal(vrai({ id: 'coeur', tic: 1000, faim: suite(60, k => (k < 31 ? 5 : 0)) }, 2000), true); assert.equal(vrai({ id: 'coeur', tic: 1000, faim: suite(60, k => (k < 29 ? 5 : 0)) }, 2000), false); assert.equal(vrai({ id: 'coeur', tic: 1000, faim: [] }, 1500), null);
  assert.equal(vrai({ id: 'relier', tic: 1000, mien: [1, 1, 0] }, 1100), true); assert.equal(vrai({ id: 'tenir', tic: 1000, mien: suite(120, () => 1), a: suite(121, () => 25) }, 2300), false);
  const r = resumer([{ lieu: 'contact', id: 'coeur', vrai: true }, { lieu: 'contact', id: 'coeur', vrai: false }, { lieu: 'contact', id: 'coeur', vrai: null }, { partie: true }]);
  assert.deepEqual([r.parties, r['contact coeur']], [1, { avis: 3, vrais: 1, faux: 1, inconnus: 1, part: 50 }]);
});

test('fumée (209-2) : qui suit l\'écran sait ôter une proposition (`sauf`) : au Détour, à la même graine, il joue comme qui ne suit rien, et la proposition a paru', () => {
  const a = partieSuivie('detour', 1, { duree: 2300, sauf: ['relier'] }), b = partieSuivie('detour', 1, { duree: 2300, suit: false }), c = partieSuivie('detour', 1, { duree: 2300 });
  assert.ok(a.propositions.length >= 1 && a.propositions.every(p => p.suivi === null)); assert.deepEqual(a.propositions.map(p => [p.id, p.tic]), b.propositions.map(p => [p.id, p.tic])); assert.ok(c.propositions[0].suivi !== null); assert.equal(a.revenu, b.revenu);
});

test('fumée (209-2) : sans Appel libre, le joueur lève l\'épingle qu\'un joueur lèverait : celle où son corps est arrivé sans flocon dessous, sinon celle dont le bras n\'avance pas', () => {
  const vue = (tic, corps, epingles) => { const l = Array.from({ length: 12 }, (_, y) => Array.from({ length: 30 }, (_, x) => (corps.some(([a, b]) => a === x && b === y) ? '1' : '.')).join('')); return vueDe({ carte: l, revele: true, tic, jetons: { libres: 0 }, coeurs: [{ x: 1, y: 1, tresor: [30, 0, 0] }], epingles }); };
  const E = [{ numero: 1, x: 25, y: 1, t0: 0, type: 1 }, { numero: 2, x: 1, y: 10, t0: 5, type: 1 }], ligne = n => Array.from({ length: n }, (_, k) => [k, 1]);
  const M = creerMarche(); for (let k = 0; k <= 11; k++) M.voir(vue(100 + 10 * k, ligne(5 + k), E)); assert.equal(M.quiLever(vue(220, ligne(16), E)), 2, 'le bras de 1 avance, celui de 2 non');
  const Q = creerMarche(); for (let k = 0; k <= 11; k++) Q.voir(vue(100 + 10 * k, ligne(24), E)); assert.equal(Q.quiLever(vue(220, ligne(24), E)), 1, 'arrivé, et rien à manger là');
  assert.doesNotThrow(() => suivreEcran('contact', { leve: 'vieille' }));
});

test('fumée : tools/sondes/rendre-209.mjs (209-3) pose un [Tenir], attend que l\'écran dise de le lever, le lève, et regarde le bras une minute', () => {
  const r = rendreTenir(1); assert.ok(r.pose >= 1200 && r.dit - r.pose >= 600 && r.dit - r.pose < 630 && r.leve === r.dit + 20, JSON.stringify(r)); assert.ok(r.suite.length > 6 && typeof r.tient === 'boolean');
  const q = rendreRelier(1, { duree: 2200 }); assert.deepEqual([q.relier, /^(N!|R!)*$/.test(q.suite)], [true, true]);
  assert.deepEqual(resumerRendre([r, { ...r, tient: false }, { relier: true, ouvert: 2000, suite: 'N!R!N' }, { relier: true, ouvert: 2000, suite: 'N!NR' }]), { resume: true, parties: 4, posees: 2, dites: 2, levees: 2, jugees: 2, tiennent: r.tient ? 1 : 0, ouverts: 2, inutilesApresLeScalpel: 1 });
});

// (Décision 209, suite) Le jugement de 209-2 ne disait rien de [Cœur] : la sonde envoyait le cœur sur la cellule voisine, posée sur le flocon vide de la naissance ; l'écran, lui, marque un
// flocon plein, tenu, à plus de LOIN_DU_FLOCON pas. [Cœur] se tait depuis ; `coeur: true` suit la marque de [Cœur] armé, pour qui veut mesurer ce que vaut d'y mener son cœur.
test('fumée (209-2) : avec `coeur`, `ordres` envoie son cœur là où [Cœur] armé le marque, pas sur le flocon vide où il est, une fois par minute au plus', () => {
  const S = suivreEcran('contact', { suit: true, coeur: true }); let ecran = null;
  partieEcranJ2('contact', 1302, { duree: 2100, decider: joueurDePlan('vivres'), suivre: S.suivre, voir: v => { if (S.propositions.length === 1 && S.propositions[0].suivi === null) { const q = conseilCoeur(v); if (q !== null) ecran = [q.x, q.y]; } S.voir(v); } });
  const p = S.propositions[0]; assert.deepEqual([p.id, p.fait, p.suivi - p.tic], ['coeur', 'fait', REACTION]); assert.deepEqual(p.vers, ecran);
  assert.ok(Math.max(Math.abs(p.vers[0] - p.x), Math.abs(p.vers[1] - p.y)) > LOIN_DU_FLOCON, `de ${p.x},${p.y} à ${p.vers}`);
  for (let k = 1; k < S.propositions.length; k++) assert.ok(S.propositions[k].tic - S.propositions[k - 1].suivi >= 600);
  assert.equal(mesurerPlan('ordres', 1302, { fin: 1500, coeur: true }).propositions[0]?.id, 'coeur'); assert.deepEqual(mesurerPlan('vivres', 1302, { fin: 1500, coeur: true }).propositions, [], 'qui ne suit rien ne la suit pas');
});
