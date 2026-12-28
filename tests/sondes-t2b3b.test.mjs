// Tâche T2b-3b (décision 194 d, e, f, docs/v2/s1/lot-t2b-3b.md) : les fumées de ses sondes. Celle de verite-194.mjs est tests/verite-194.test.mjs, la mesure de coups-194.mjs
// est rejouée par tests/coups-194.test.mjs.
import './aides/attente-avant-278.mjs';   // (décision 278 a, lot T2b-28) ses parties se rejouent sous l'usure où elles ont été vues ; à importer en premier
import './aides/contact-avant-253.mjs';   // (décision 253 a) ses parties se rejouent sur le lieu où elles ont été vues ; à importer en premier
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { crediter, compter } from '../tools/sondes/coups-194.mjs';
import { relever } from '../tools/sondes/cartes-194.mjs';
import { mesurerGestes } from '../tools/sondes/gestes-194.mjs';
import { mesurerDabord } from '../tools/sondes/dabord-194.mjs';

const COMPTES = { A: 17, B: 7, C: 9, D: 24, E: 10, F: 12, G: 6, H: 4, I: 7, J: 6, K: 8, L: 13 };
test('fumée : tools/sondes/coups-194.mjs (critère 167-1) — des coupes au hasard de plus dans la mêlée : huit sans effet, aucune créditée par la règle ; sans la coupe que la carte nomme, Azur n\'est pas à ta merci', () => {
  // (refaites à la réunion de T2b, décisions 182 d, 191 a et 195 e, qui changent les parties, ces trois fumées ; forme d'avant, graine 251 : [11, 9, 0, 0, []], et { tic: 2460, coup: 2340, pris: 268, avec: 2401, sans: null }.
  // Refaites à la troisième réunion, décision 199 b, qui les change aussi ; forme d'avant, graine 252 : [8, 7, 0, 0, []], et { tic: 3240, coup: 3120, pris: 354, avec: 3181, sans: null }.
  // Refaites au lot T2b-7, décision 210, même graine ; forme d'avant : [7, 5, 0, 0, []], et { tic: 2160, coup: 2040, pris: 278, avec: 2101, sans: null }.
  // Refaites au lot T2b-10, décision 224 a : ta Lame ne coupe qu'à la portée de tes jetons ; forme d'avant, graine 253 : [8, 6, 0, 0, []], et { tic: 2700, coup: 2580, pris: 274, avec: 2641, sans: null })
  // Refaites au lot T2b-27, décision 272 : le doigt du plan n'est plus attiré par un flocon que son corps tient, ses parties changent. La carte de la graine 305 nomme maintenant sa coupe la plus forte (« fort »), et Azur est à ta merci au même tic sans elle ;
  // il faut ici une partie que sa dernière coupe décide. Forme d'avant, graine 305 : [7, 7, 0, 0, []], et { tic: 2880, coup: 2760, pris: 250, avec: 2821, sans: null }
  const r = crediter('trancher', 313); assert.deepEqual([r.coupes, r.sansEffet, r.crediteesJeu, r.utilesTues, r.ecarts], [10, 8, 0, 0, []]);
  assert.deepEqual(compter('trancher', 313), { plan: 'trancher', graine: 313, etat: 'gagne', tic: 5160, nommee: 'dernier', coup: 5040, pris: 273, avec: 5101, sans: null });
});
test('fumée : tools/sondes/cartes-194.mjs — la carte d\'une partie, et ce que le monde en dit : son cœur, ce qu\'il mange, ses faims', () => {
  // (forme d'avant : graine 251, tic 2 399, [[2341, 6]], 24 repas, « Tes 2 coupes ont tué 13 cellules d'Azur. » ; puis graine 252, tic 3 179, [[3121, 6]], 56 repas, « Tes 3 coupes ont tué 23 cellules d'Azur. » ;
  // puis, avant le lot T2b-7, décision 210, graine 253, tic 2 099, [[2041, 6]], 40 repas, « Tes 2 coupes ont tué 9 cellules d'Azur. » ; puis, avant le lot T2b-10, décision 224 a, graine 253, tic 2 639, [[2581, 6]], 40 repas, « Tes 3 coupes ont tué 5 cellules d'Azur. »)
  // (refaite au lot T2b-27, décision 272 ; forme d'avant : graine 305, tic 2 819, [[2761, 6]], 44 repas, « Tes 4 coupes ont tué 18 cellules d'Azur. »)
  const r = relever('trancher', 313, { fin: 5100 }); assert.deepEqual([r.etat, r.tic, r.faims, r.repas, r.fin.coeurs, r.fin.mange], ['enCours', 5099, [[4981, 3], [5041, 6]], 56, 1, 0]); assert.match(r.carte[1], /^Tes 2 coupes ont tué 4 cellules d'Azur\./);   // (T3-3, retouche de la décision 250 : tes coupes, un fait, viennent sous le geste ; forme d'avant : au-dessus, r.carte[0])
});
test('fumée : tools/sondes/gestes-194.mjs (194 e) — une partie perdue au temps, le trait que la carte conseille tombe dans le monde du dernier tic : à ta merci 6 s plus tard', () => {
  // (formes d'avant : graine 233, [[5], [961], true, 5, null] ; graine 255, [[5], [771], true, 5, null])
  const r = mesurerGestes('attendre3', 273); assert.deepEqual([r.mange, r.depuis, r.lame.merci, r.appel.flocon, r.suite], [[4], [1011], true, 4, null]); assert.ok(r.lame.tics >= 60 && r.lame.tics <= 72, `${r.lame.tics} tics`);
  assert.equal(mesurerGestes('trancher', 253), null, 'une partie gagnée : rien à conseiller');
});
test('fumée : tools/sondes/dabord-194.mjs (194 f) — [D\'abord] sur l\'une des trois épingles : les deux autres ne servent presque plus de pointes au second pouls, sans lui elles en servent', () => {
  // (refaite à la troisième réunion, décision 199 b : un Appel va droit, et au tic 600 un bras déjà arrivé prend trop peu pour ralentir les autres, ce que la bulle ne dit plus alors : offre.js, brasRalentis.
  // Forme d'avant : graine 1, les six essais des tics 300 et 600, les mêmes seuils)
  const L = mesurerDabord('vivres', 19, { fin: 700 }); assert.deepEqual(L.map(l => [l.tic, l.cible]), [[300, 1], [300, 2], [300, 3], [600, 1], [600, 2], [600, 3]]);
  const un = L.find(l => l.tic === 600 && l.cible === 3).autres[0], elle = L.find(l => l.tic === 600 && l.cible === 1).autres.find(a => a.n === 3); assert.ok(elle.avant < 20 && un.avant >= 20 && un.avec >= 0.9 * un.sans, JSON.stringify([un, elle]));
  for (const a of L.filter(l => l.tic === 300).flatMap(l => l.autres)) { assert.ok(a.sans >= 50, JSON.stringify(a)); assert.ok(a.avec <= 5, JSON.stringify(a)); }
});
test('fumée : tools/sondes/mutations-t2b3b.mjs porte la mesure (A), la carte (B, C), le temps écoulé (D, E), les gestes (F), les six gardes (G), [Confirmer] (H), la Menace (I), « en sauve 3 » (J) [D\'abord] (K) et la carte de 195 (L) ; chaque motif une fois, chaque texte muté se lit ; le relevé les donne toutes prises', () => {
  const racine = fileURLToPath(new URL('..', import.meta.url)), noeud = args => spawnSync(process.execPath, args, { cwd: racine, encoding: 'utf8' });
  const r = noeud(['tools/sondes/mutations-t2b3b.mjs', racine, '--verifier', '--json']); assert.equal(r.status, 0, r.stdout + r.stderr);
  const l = r.stdout.trim().split('\n').map(x => JSON.parse(x)), ids = l.map(m => m.id), par = {}; for (const id of ids) par[id[0]] = (par[id[0]] ?? 0) + 1;
  assert.deepEqual(par, COMPTES); assert.equal(new Set(ids).size, ids.length); assert.ok(l.every(m => m.motifs === 1 && m.compile === true), JSON.stringify(l.filter(m => m.motifs !== 1 || !m.compile)));
  assert.equal(noeud(['tools/sondes/mutations-t2b3b.mjs', racine]).status, 2, 'le dépôt lui-même est refusé');
  const releve = readFileSync(new URL('../docs/v2/s1/releves/t2b3b-mutations.jsonl', import.meta.url), 'utf8').trim().split('\n').map(x => JSON.parse(x));
  assert.deepEqual(releve.filter(m => m.prise !== true).map(m => m.id), [], 'aucune ne survit'); assert.deepEqual(new Set(releve.map(m => m.id)), new Set(ids));
});
