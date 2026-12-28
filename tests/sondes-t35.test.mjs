// Lot T3-5 (docs/v2/s1/lot-t3-5.md) : la fumée de ses sondes, et ses relevés relus : chaque nombre du rapport vient d'eux. Le jugement de 259 y est manqué, et l'essai le dit : il ne se corrige pas.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const racine = fileURLToPath(new URL('..', import.meta.url)), noeud = args => spawnSync(process.execPath, args, { cwd: racine, encoding: 'utf8' });
const releve = nom => readFileSync(new URL(`../docs/v2/s1/releves/${nom}.jsonl`, import.meta.url), 'utf8').trim().split('\n').map(l => JSON.parse(l));
const compte = (L, f) => L.filter(f).length, gagne = l => l.etat === 'gagne', somme = (a, n, m) => a.slice(n, m).reduce((x, y) => x + y, 0), mediane = l => [...l].sort((a, b) => a - b)[Math.floor((l.length - 1) / 2)], graines = (de, a) => Array.from({ length: a - de + 1 }, (_, k) => de + k);
const FORTES = ['puisTenir2', 'tardTenir2', 'forteTenir2'], issue = l => (gagne(l) ? l.tic : Infinity);

test('« Sorti dans » n\'était juste à 30 % près que 47 fois sur cent, sur 360 parties ; lever ses Tenir, son bras arrivé : 9 pas en trente secondes, puis 18', () => {
  const L = releve('t35-heure'), de = (m, g) => { const H = L.filter(l => l.mesure === m && l.graine >= g && gagne(l)).flatMap(l => l.heure.map(([t, s]) => [s, (l.tic - t) / 10])); return [compte(H, ([s, v]) => Math.abs(s - v) <= 0.3 * v), H.length]; };
  assert.equal(compte(L, l => l.mesure === 'forte'), 360); assert.deepEqual([de('forte', 0), de('nomme', 4641)], [[979, 2071], [495, 1000]]);
  const T = L.filter(l => l.mesure === 'nomme' && l.joueur === 'tenir2' && l.leves); assert.equal(T.length, 70); assert.deepEqual([0, 1].map(k => [mediane(T.map(l => l.leves.cinq[k])), mediane(T.map(l => l.leves.dix[k]))]), [[9, 19], [18, 40]]);
});

test('« Lève-le : au moins 2 pas de plus en 30 s. » : 85 fois sur 90 où il se règle, 144 sur 156 ailleurs, jamais moins vite ; sous [Garde Forte], qui partage, 25 fois plus vite et 83 fois moins vite sur 214', () => {
  const L = releve('t35-lever'), dit = l => l.avant.reduce((on, [a, pas, pointes]) => (a === 9 || a === 10) && pas > 25 && (on || pointes >= 300), false), gain = l => somme(l.avec, 0, 5) - somme(l.sans, 0, 5);
  const D = L.filter(l => l.forte === 0 && dit(l)), A = D.filter(l => l.graine <= 4640), B = D.filter(l => l.graine > 4640); assert.deepEqual([A, B].map(l => [compte(l, x => gain(x) >= 2), l.length, compte(l, x => gain(x) < 0)]), [[85, 90, 0], [144, 156, 0]]);
  const F = L.filter(l => l.forte === 1), g = l => somme(l.avec, 1, 4) - somme(l.sans, 1, 4); assert.deepEqual([F.length, compte(F, l => g(l) > 0), compte(F, l => g(l) < 0)], [214, 25, 83]);
});

test('« [Garde Forte] : 1 pas toutes les 2 s au moins, au lieu de 6. » : dit 267 fois sur les graines 4641 à 4680, juste 254, plus vite 267', () => {
  const L = releve('t35-conseil'), garde = l => [[8, 2], [5, 3], [3, 4]].find(([s]) => Math.min(...l.promis) >= s)?.[1] ?? 0; assert.deepEqual([L.length, Math.min(...L.map(l => l.graine)), Math.max(...L.map(l => l.graine))], [480, 4641, 4680]);
  const D = L.filter(l => l.promis.length === 3 && l.faits3 > 0 && garde(l) > 0 && garde(l) < Math.round(18 / l.faits3)), trois = a => somme(a, 1, 4);
  assert.deepEqual([D.length, compte(D, l => trois(l.avec) / 3 >= 6 / garde(l) - 0.01), compte(D, l => trois(l.avec) > trois(l.sans))], [267, 254, 267]);
});

test('le sucre d\'un bras rendu, 120 parties : ton Trésor en voit un vingtième en 18 s au dédale ; « Rompu ici… recoud » se disait de ce bras huit fois', () => {
  const L = releve('t35-rendre'), D = L.filter(l => l.lieu === 'dedale' && l.promis > 0 && l.tresor60 !== undefined); assert.equal(L.length, 120);
  assert.deepEqual([mediane(D.map(l => l.tresor18 / l.promis)), mediane(D.map(l => l.tresor60 / l.promis))].map(x => Math.round(100 * x)), [5, 15]);
  assert.deepEqual(['dedale', 'detour', 'carmin'].map(lieu => compte(L, l => l.lieu === lieu && l.croix.some(c => c[1] === 'rupture.boucle'))), [5, 1, 2]);
});

test('259 : sous [Garde Forte], six formes essayées ; le même seuil que le cœur ne perd nulle part ; à Carmin d\'essai, deux Tenir y coûtent 5 P, un seul n\'en coûte pas', () => {
  const L = releve('t35-variantes'), G = (r, j, lieu = 'dedale') => compte(L, l => l.lieu === lieu && l.regle === r && l.joueur === j && gagne(l));
  assert.deepEqual(['aujourdhui', 'A', 'B', 'C', 'D', '0,6'].map(r => [...FORTES.map(j => G(r, j)), G(r, 'forte', 'lampe')]), [[37, 37, 39, 34], [38, 39, 16, 34], [38, 39, 39, 34], [38, 39, 40, 37], [37, 39, 40, 34], [38, 39, 20, 36]]);
  const K = releve('t35-carmin'), p = (quoi, regle) => { const l = K.filter(x => x.quoi === quoi && x.regle === regle && x.garde === 'forte'); assert.equal(l.length, 100); return Math.round(10 * l.reduce((s, x) => s + x.p, 0) / 100) / 10; };
  assert.deepEqual([p('deux', 'aujourdhui'), p('deux', 'C'), p('un', 'aujourdhui'), p('un', 'C')], [33.3, 28.2, 29.7, 31.4]); assert.equal(compte(K, gagne), 0);
});

test('le jugement de 259, lu une fois, graines 4681 à 4720 : MANQUÉ, 40 puis 38 dans une façon de jouer sur trois', () => {
  const L = releve('t35-jugement-259'), G = (r, j) => L.filter(l => l.regle === r && l.joueur === j); for (const r of ['avant', 'apres']) for (const j of FORTES) assert.deepEqual(G(r, j).map(l => l.graine), graines(4681, 4720));
  assert.deepEqual(FORTES.map(j => ['avant', 'apres'].map(r => compte(G(r, j), gagne))), [[40, 38], [40, 40], [40, 40]]); assert.deepEqual(L.filter(l => !gagne(l)).map(l => [l.graine, l.regle, l.reste <= 2]), [[4682, 'apres', true], [4705, 'apres', true]]);
});

test('261 (a) : le dernier pas, les 360 parties d\'avant rejouées : 342 gagnées, puis 359, aucune plus tard ; 190 parties sur 190 identiques ailleurs', () => {
  const L = releve('t35-pas'), I = L.filter(l => l.mesure === 'identite'), P = L.filter(l => l.regle === 'pas'), A = new Map(L.filter(l => l.regle === 'aujourdhui').map(l => [`${l.joueur} ${l.graine}`, l]));
  assert.deepEqual([I.length, compte(I, l => l.pareil), I.reduce((s, l) => s + l.attend, 0)], [190, 190, 1496]); assert.deepEqual([P.length, A.size, compte([...A.values()], gagne), compte(P, gagne)], [360, 360, 342, 359]);
  for (const l of P) assert.ok(issue(l) <= issue(A.get(`${l.joueur} ${l.graine}`)), `${l.joueur} ${l.graine}`);
  assert.equal(compte([...A.values()], l => !gagne(l) && l.reste <= 2), 17); assert.deepEqual(P.filter(l => !gagne(l)).map(l => [l.joueur, l.graine, l.reste]), [['tard', 4622, 45]]);
});

test('le jugement de 261, lu une fois, graines 4761 à 4800, trois versions : TENU, 40 sur 40 partout ; le pas seul, jamais plus tard', () => {
  const L = releve('t35-jugement-261'), V = ['aujourdhui', 'pas', 'pasC'], G = (r, j) => L.filter(l => l.regle === r && l.joueur === j); assert.equal(L.length, 360); for (const r of V) for (const j of FORTES) { assert.deepEqual(G(r, j).map(l => l.graine), graines(4761, 4800)); assert.equal(compte(G(r, j), gagne), 40); }
  const face = (a, b) => FORTES.map(j => { const x = G(a, j), y = G(b, j); return [compte(x, (l, k) => y[k].tic < l.tic), compte(x, (l, k) => y[k].tic > l.tic)]; }); assert.deepEqual(face('aujourdhui', 'pas'), [[8, 0], [6, 0], [9, 0]]); assert.deepEqual(face('aujourdhui', 'pasC'), [[35, 0], [31, 2], [22, 16]]);
});

test('261 (b) : « appelle-le ici », sur 176 attentes : laissé là, il n\'a pas bougé d\'une minute 146 fois ; son corps appelé, il a fait plus de pas 160 fois, moins 5', () => {
  const L = releve('t35-attend'); assert.equal(L.length, 176);
  assert.deepEqual([compte(L, l => l.sans.pas60 === 0), compte(L, l => l.avec.pas60 > l.sans.pas60), compte(L, l => l.avec.reste60 < l.sans.reste60), compte(L, l => l.avec.pas60 < l.sans.pas60), mediane(L.map(l => l.sans.pas60)), mediane(L.map(l => l.avec.pas60))], [146, 160, 156, 5, 0, 7]);
});

test('fumée : tools/sondes/tenir-t35.mjs et dernier-pas-t35.mjs — usage refusé ; une partie courte, jouée', () => {
  for (const a of [[], ['4601-4601', '--joueurs', 'personne']]) assert.equal(noeud(['tools/sondes/tenir-t35.mjs', ...a]).status, 2);
  for (const a of [[], ['nulle-part', '4601-4601']]) assert.equal(noeud(['tools/sondes/dernier-pas-t35.mjs', ...a]).status, 2);
  const r = noeud(['tools/sondes/dernier-pas-t35.mjs', 'dedale', '4601-4601', '--sans', '--duree', '600']); assert.equal(r.status, 0, r.stderr); const l = JSON.parse(r.stdout); assert.deepEqual([l.lieu, l.graine, l.sans, l.ordres, l.empreintes.length], ['dedale', 4601, true, 0, 1]);
});

test('fumée : tools/sondes/mutations-t35.mjs — chaque mutation trouve son endroit une fois, et son texte muté se lit ; son relevé les a toutes, prises', () => {
  const r = noeud(['tools/sondes/mutations-t35.mjs', '.', '--verifier', '--json']); assert.equal(r.status, 0, r.stdout.slice(-400)); const L = r.stdout.trim().split('\n').map(l => JSON.parse(l)); assert.ok(L.every(l => l.motifs === 1));
  const M = releve('t35-mutations'); assert.deepEqual(M.map(m => m.id), L.map(m => m.id)); assert.ok(M.every(m => m.prise)); assert.equal(noeud(['tools/sondes/mutations-t35.mjs', '.']).status, 2);
});
