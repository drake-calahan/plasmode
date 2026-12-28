// Lot T3-4 (docs/v2/s1/lot-t3-4.md) : la fumée de sa sonde.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { creerPartie } from '../src/jeu/partie.js';
import { jouerCarmin } from '../tools/verif-carmin.mjs';
import * as T34 from '../tools/sondes/carmin-t34.mjs';

const racine = fileURLToPath(new URL('..', import.meta.url)), C = T34.COLONNES;

test('fumée : tools/sondes/carmin-t34.mjs (248 c) — le livre du P ferme à chaque pouls, et ses parts tiennent dans leur tout', () => {
  const r = T34.jouer('scripte', 'base', 3801, { duree: 3000, pouls: true }), q = n => r.pouls.map(l => l[C.indexOf(n)]);
  assert.equal(r.pouls.length, 50); assert.ok(q('ecart').every(x => Math.abs(x) < 0.001), `écart ${Math.max(...q('ecart').map(Math.abs))}`);
  assert.ok(r.haut > 20 && r.livre.c1 > 20 && r.livre.pourri > 20, JSON.stringify(r.livre));
  for (const l of r.pouls) { const v = n => l[C.indexOf(n)]; assert.ok(v('pTresor') + v('pCiterne') + v('pAnti') <= v('pourri') + 0.003); assert.ok(v('citerne') + v('tresor') <= v('stock') + 0.003); }
  // (corps : tous les dix pouls, ses cellules et les flocons de sucre sous lui)
  assert.equal(r.corps.length, 5); assert.ok(r.corps.every(([c, f]) => c > 20 && f >= 0 && f <= 4) && r.corps[0][1] === 1, JSON.stringify(r.corps));
  // (une colonie à Récolter : 4 P par pouls au plus, dès que son cran est posé)
  assert.ok(q('c1').slice(25).every(x => x <= 4.001));
});
test('fumée : le plus haut et le plateau se lisent sur les dix pouls qui y mènent', () => {
  const l = (stock, c1) => ({ ...Object.fromEntries(C.map(c => [c, 0])), stock, c1 }), r = T34.lireLivre([...Array.from({ length: 12 }, (_, k) => l(k, k)), l(3, 100)]);
  assert.deepEqual([r.haut, r.hautA, r.stock, r.plateau.c1, r.livre.c1], [11, 12, 3, 6.5, 166]);
});
test('fumée : la sonde ne change pas le lieu, et refuse un nom inconnu', () => {
  const lire = () => readFileSync(new URL('../src/logique/lieux/carmin.json', import.meta.url), 'utf8'), avant = lire();
  for (const r of Object.keys(T34.REGLES)) assert.doesNotThrow(() => creerPartie(T34.lieuDe(r), { graine: 3801 }), r);
  const t = T34.lieuDe('toutes'); assert.deepEqual([t.service, t.usure, t.usureMorsure, t.appelDroit, t.coeurFixe, t.coeurCourt, t.curiositeDepart, t.tresorMinJoueur, t.ordres.length, t.notions.includes('deplacerCoeur')], ['relatif', 300, 300, 1, 1, 1, 0, 5, 5, true]);
  const c = T34.lieuDe('calme'); assert.deepEqual([c.service, c.appelDroit, c.coeurFixe, c.coeurCourt, c.curiositeDepart, c.notions.includes('deplacerCoeur')], [undefined, undefined, 1, 1, 0, true], 'rien ne part sans ordre, et rien d\'autre');
  assert.deepEqual([T34.lieuDe('sansCarmin').rivales.length, T34.lieuDe('riche').gisements.slice(0, 5).map(g => g.richesse10), T34.lieuDe('calmeTenir').aides.includes('tenir')], [0, [22, 22, 22, 20, 15], true]);
  assert.deepEqual(['base', 'depart', 'calmeDepart'].map(r => T34.lieuDe(r).gisements[0].parCellule), [23, 55, 55]); assert.equal(T34.lieuDe('calmeDepart').curiositeDepart, 0);
  assert.equal(lire(), avant);
  assert.equal(spawnSync(process.execPath, ['tools/sondes/carmin-t34.mjs', '3801-3801', '--regles', 'rien'], { cwd: racine }).status, 2);
});
test('fumée : son Scripté est celui du dépôt, au bit près', () => {
  const a = T34.jouer('scripte', 'base', 3801, { duree: 1500 }), b = jouerCarmin({ graine: 3801, variante: 'complet', duree: 1500 });
  assert.equal(a.empreinte, b.empreinteFin);
});
test('fumée : tools/sondes/rustines-t34.mjs — éteinte, le jeu ne change pas ; [Piller] et la Citerne scellée changent la fin', () => {
  const lire = (...a) => { const r = spawnSync(process.execPath, [...a, 'tools/sondes/carmin-t34.mjs', '1-1', '--regles', 'base', '--joueurs', 'scripte', '--duree', '3000', '--jeux', a.length ? 'complet,sceller0' : 'complet'], { cwd: racine, encoding: 'utf8' }); assert.equal(r.status, 0, r.stderr); return r.stdout.trim().split('\n').map(l => JSON.parse(l)); };
  const [seule] = lire(), [eteinte, scellee] = lire('--import', './tools/sondes/rustines-t34.mjs');
  assert.equal(seule.empreinte, eteinte.empreinte); assert.notEqual(scellee.empreinte, eteinte.empreinte); assert.ok(scellee.livre.pCiterne < 1e-6 && eteinte.livre.pCiterne > 0.1, JSON.stringify([scellee.livre, eteinte.livre]));
});
test('fumée : la Moisson pille ses colonies aux derniers pouls, et la garde les laisse au-dessus de 60 P', () => {
  const l = ['complet', 'p5', 'g5'].map(jeu => T34.jouer('scripte', 'base', 3832, { jeu }));
  assert.ok(l[1].stock > l[0].stock + 5, JSON.stringify(l.map(x => [x.stock, x.n]))); assert.ok(Math.min(...l[2].n) >= 60, JSON.stringify(l[2].n));
});
test('fumée : une variante se lit dans son nom, et un nom inconnu se refuse', () => {
  assert.deepEqual(T34.jeuDe('x13728b1-g4-c2-po'), { plan: { ordre: [1, 3, 7, 2, 8], bras: 1 }, moisson: 4, garde: 68, secondeCiterne: true, pousse: true });
  assert.equal(T34.jeuDe('g5'), T34.JEUX.g5); for (const n of ['rien', 'x9b1', 'x12b1-zz']) assert.equal(T34.jeuDe(n), null, n);
});
test('fumée : la phrase de l\'examen — à l\'équilibre elle dit le stock d\'aujourd\'hui, et [Piller] y monte le stock et descend la colonie', () => {
  const v = { stock: 77, n: [80, 80], d: [13, 13], pouls: 30 }, r = T34.prevoirExamen({ ...v, crans: [1, 1] }); assert.ok(Math.abs(r.stock - 77) < 1.5 && Math.abs(r.n[0] - 80) < 1, JSON.stringify(r));
  const a = [1, 2, 3, 5].map(pouls => T34.prevoirExamen({ ...v, pouls, crans: [2, 2] })); for (let k = 1; k < a.length; k++) assert.ok(a[k].stock > a[k - 1].stock && a[k].n[0] < a[k - 1].n[0], JSON.stringify(a));
  assert.deepEqual(T34.prevoirExamen({ ...v, pouls: 0, crans: [2, 2] }), { stock: 77, n: [80, 80] });
  // la garde : pillée jusqu'à 62 P, puis cueillie
  const g = T34.prevoirExamen({ ...v, pouls: 6, crans: [2, 2], garde: 62 }), sans = T34.prevoirExamen({ ...v, pouls: 6, crans: [2, 2] }); assert.ok(Math.min(...g.n) >= 60 && Math.min(...sans.n) < 60 && g.stock < sans.stock, JSON.stringify([g, sans]));
  // une colonie qu'il ne tient pas ne donne rien, et repousse
  const s = T34.prevoirExamen({ stock: 40, n: [80, 50], d: [13, 0], pouls: 10, crans: [1, 2] }); assert.ok(s.n[1] > 60 && s.stock < 42, JSON.stringify(s));
});
test('fumée : la phrase dite trois pouls avant l\'examen est vraie à 8 P près, stock et colonies (essai rouge : 6 P, écrit avant la mesure) ; le joueur qui la suit pille à la fin et garde ses colonies', () => {
  const r = T34.jouer('scripte', 'base', 3832, { jeu: 'p3' }), a = r.avant.find(q => q[0] === 3), v = T34.prevoirExamen({ stock: a[1], n: [a[2], a[3]], d: [a[4], a[5]], pouls: 3, crans: [2, 2] });
  assert.ok(Math.abs(v.stock - r.stock) < 8 && v.n.every((x, k) => Math.abs(x - r.n[k]) < 8), JSON.stringify([v, r.stock, r.n]));
  const q = T34.jouer('scripte', 'base', 3832, { jeu: 'phrase' }); assert.ok(q.stock > 95 && Math.min(...q.n) >= 60, JSON.stringify([q.stock, q.n])); assert.ok(q.dit[0] <= 6 && Math.abs(q.dit[1] - q.stock) < 10, JSON.stringify(q.dit));
  assert.deepEqual(T34.jeuDe('x13728b1-phrase-r24').plan.ordre, [1, 3, 7, 2, 8]); assert.equal(T34.jeuDe('x13728b1-phrase-r24').repos, 24);
});
test('fumée : les paiements — à sa date chacun prend son P au stock, ou la partie est perdue là ; le livre ferme encore', () => {
  assert.deepEqual(T34.PAIEMENTS.map(([t, q]) => [t / 1800, q]), [[2, 40], [3, 80], [4, 120]]);
  const r = T34.jouer('scripte', 'base', 3832, { jeu: 'phrase-paie', duree: 3700, pouls: true }), q = r.pouls.map(l => l[C.indexOf('stock')]), a = r.paies[0];
  assert.equal(a[0], 3600); assert.ok(a[2] === (a[1] >= 40 ? 1 : 0), JSON.stringify(a)); assert.ok(a[1] - q[59] > 0.9 * Math.min(40, a[1]), JSON.stringify([a, q.slice(56, 62)]));
  assert.ok(r.pouls.every(l => Math.abs(l[C.indexOf('ecart')]) < 0.01), JSON.stringify(r.pouls.map(l => l[C.indexOf('ecart')]).slice(55, 62)));
  const w = T34.jouer('attend', 'base', 3832, { jeu: 'paie', duree: 3700 }); assert.equal(w.paies[0][2], 0); assert.equal(w.etat, 'perdu'); assert.equal(w.cause, 'paiement 1');
});
test('fumée : « à ce rythme » — tous les dix pouls, le stock à l\'examen si rien ne change ; deux Appels et on attend n\'y lit jamais 100 P', () => {
  const r = T34.jouer('scripte', 'base', 3801, { jeu: 'x78b2', duree: 4300 }); assert.deepEqual(r.rythme.map(q => q[0]), [10, 20, 30, 40, 50, 60, 70]);
  assert.ok(r.rythme.every(([, stock, dit]) => stock < 50 && dit < 85) && r.rythme[2][2] > 15, JSON.stringify(r.rythme));
});
test('fumée : [Tenir], là où le lieu l\'ouvre, garde la seconde colonie ; où il ne l\'ouvre pas, le joueur ne le pose pas', () => {
  const jeu = 'x27813b2-t8', o = { duree: 3600 }, sans = T34.jouer('scripte', 'tenir', 3802, { ...o, jeu: 'x27813b2' }), avec = T34.jouer('scripte', 'tenir', 3802, { ...o, jeu }), ferme = T34.jouer('scripte', 'base', 3802, { ...o, jeu });
  assert.ok(avec.deux[0] > sans.deux[0] + 5, JSON.stringify([avec.deux, sans.deux])); assert.equal(ferme.deux[0], sans.deux[0]); assert.deepEqual(T34.jeuDe(jeu).tient, [8]);
});
test('fumée : qui prend chaque flocon, et quand — le centre va à Carmin sur la graine 3805, au joueur sur la 3802 ; ses flocons à elle se vident', () => {
  const [a, b] = [3805, 3802].map(g => T34.jouer('scripte', 'base', g, { duree: 3300 }).prises); assert.equal(a.length, 9);
  assert.ok(a[3][1] > 0 && a[3][1] < 40 && a[3][0] === 0, JSON.stringify(a)); assert.ok(b[3][0] > 0 && b[3][1] === 0, JSON.stringify(b));
  assert.ok(a[0][0] === 1 && a[0][2] > 20 && a[0][2] < 30, 'son flocon de départ est vide au pouls 24 ou presque : ' + JSON.stringify(a[0]));
});
test('fumée : `relais`, il garde deux flocons de sucre qui ne sont pas près de se vider : quand Carmin a le centre, il va au sud, et de là à sa seconde colonie ; `s80`, il vise 80 P et presse [Piller] plus tard', () => {
  assert.equal(T34.jeuDe('phrase-relais').relais, true); assert.equal(T34.jeuDe('phrase-relais-s80').seuil, 80); assert.equal(T34.jeuDe('phrase-relais-s80').phrase, true);
  // (graine 3808 ; l'essai rouge prenait la 3805, où ses deux bras vers le sud meurent de faim avant d'arriver)
  const [sans, avec] = ['complet', 'relais'].map(jeu => T34.jouer('scripte', 'base', 3808, { duree: 3300, jeu })); assert.ok(sans.prises[3][1] > 0 && sans.prises[2][0] === 0, JSON.stringify([sans.prises, sans.deux]));
  assert.ok(avec.prises[2][0] > 0 && avec.prises[2][0] < 45 && avec.deux[0] > sans.deux[0] + 5, JSON.stringify([avec.prises, avec.deux]));
  const [a, b] = ['phrase', 'phrase-s80'].map(jeu => T34.jouer('scripte', 'base', 3832, { jeu })); assert.ok(b.dit[1] >= 82 && b.dit[1] < 102 && b.dit[0] !== a.dit[0], JSON.stringify([a.dit, b.dit]));
});
test('fumée : `q20.30.40`, les trois paiements ont ces montants-là', () => {
  assert.deepEqual(T34.jeuDe('phrase-paie-q40.60.80').paiements, [[3600, 40], [5400, 60], [7200, 80]]); assert.equal(T34.jeuDe('phrase-paie').paiements, undefined); assert.equal(T34.jeuDe('q40.60'), null);
  const w = T34.jouer('attend', 'base', 3832, { jeu: 'paie-q0.500.500', duree: 5500 }); assert.deepEqual(w.paies.map(q => q[2]), [1, 0]); assert.equal(w.cause, 'paiement 2');
});
test('fumée : au calme, sa bouche reste petite sur une colonie ; [Tenir] posé trente pouls avant l\'examen (`t78-d30`) la fait grossir, et [Piller] y prend plus', () => {
  assert.equal(T34.jeuDe('phrase-t78-d30').des, 30); assert.deepEqual(T34.jeuDe('phrase-t78-d30').tient, [7, 8]);
  const bouche = r => { const a = r.avant.find(q => q[0] === 6); return a[4] + a[5]; }, [sans, avec] = ['phrase', 'phrase-t78-d30'].map(jeu => T34.jouer('ecran', 'calmeTenir', 3812, { jeu }));
  assert.ok(bouche(avec) > 25 && bouche(sans) < 15 && avec.stock > sans.stock + 20,   // (graine 3812 : 4 et 32 cases, 55 et 99 P ; réuni avec T2b-2, dont le doigt change les touchers simulés, la 3809 n'y monte plus qu'à 13 cases ; l'essai rouge prenait la 3805, morte avant)
    JSON.stringify([bouche(sans), bouche(avec), sans.stock, avec.stock]));
});
// (la place de la proposition A, § 6 du rapport)
const jouerPlace = (graine, jeu, places, ...plus) => {
  const r = spawnSync(process.execPath, ['--import', './tools/sondes/rustines-t34.mjs', 'tools/sondes/carmin-t34.mjs', `${graine}-${graine}`, '--regles', 'course', '--jeux', jeu, ...plus], { cwd: racine, encoding: 'utf8', env: { ...process.env, PLACES: JSON.stringify({ ...T34.PLACE, ...places }) } });
  assert.equal(r.status, 0, r.stderr); return JSON.parse(r.stdout.trim());
};
test('fumée : `course`, la place de la proposition A se donne en nombres, et le lieu ne change pas', () => {
  const d = T34.lieuDe('course'), [r] = d.rivales; assert.deepEqual([d.gisements.slice(0, 7).map(g => g.parCellule), d.objectif.quantite, d.objectif.colonies, d.objectif.a, d.fin, d.jetonsJoueur, r.jetons, r.goutte, r.curiositeDepart, d.curiositeDepart, d.coeurFixe, d.ordres.includes('relier'), d.aides.includes('tenir')],
    [[85, 85, 85, 108, 76, 55, 55], 90, 60, 5400, 5410, 4, 3, 40, 1, 0, 1, true, true]);
  const avant = process.env.PLACES; process.env.PLACES = '{"goutte":20,"5":{"x":72}}'; try { const e = T34.lieuDe('course'); assert.deepEqual([e.rivales[0].goutte, e.gisements[5].x, e.gisements[0].parCellule, e.objectif.a], [20, 72, 23, 7200]); } finally { if (avant === undefined) delete process.env.PLACES; else process.env.PLACES = avant; }
  assert.equal(T34.lieuDe('base').rivales[0].goutte, 40); assert.doesNotThrow(() => creerPartie(T34.lieuDe('course'), { graine: 3801 }));
});
test('fumée : « rien ne part sans ordre » endort Carmin ; sa Curiosité à elle, lue dans la rivale, la garde éveillée (graine 3802)', () => {
  const taille = eveil => jouerPlace(3802, 'complet', { eveil }, '--joueurs', 'scripte', '--duree', '1500', '--pouls').pouls.at(-1)[C.indexOf('carmin')], [dort, veille] = [0, 1].map(taille);
  assert.ok(dort <= 25 && veille >= 80, JSON.stringify([dort, veille]));
});
test('fumée : `sud`, le flocon du sud avant le centre et la seconde colonie', () => {
  for (const f of ['sud', 'pare', 'coud', 'fuit', 'juste']) assert.equal(T34.jeuDe(`phrase-${f}`)[f], true, f); assert.equal(T34.jeuDe('phrase-l70').plancher, 70);
  const [sans, avec] = ['relais', 'sud-relais'].map(jeu => T34.jouer('scripte', 'course', 3802, { duree: 2600, jeu }).prises); const quand = p => p[2][0] || 99;
  assert.ok(quand(avec) <= 36 && quand(sans) > quand(avec) + 3, JSON.stringify([sans, avec])); assert.ok(avec[7][0] < quand(avec) && avec[1][0] < quand(avec), 'C1 et le nord d\'abord');
});
test('fumée : son raid se pare, son corps se recoud, son cœur s\'écarte (graines 3810, 3835 et 3806) : sans le geste, le stock compté tombe de moitié', () => {
  const jeu = 'sud-phrase-relais-t78-d30-l70-pare-coud-fuit-juste-s90', a = [[3810, '4200'], [3835, '4400'], [3806, '4400']].map(([g, d]) => jouerPlace(g, jeu, {}, '--joueurs', 'ecran', '--duree', d));
  // (le raid : une coupe annoncée, tombée, aucune passée ; sans la Lame il coupe deux fois, et si sa coupe ne s'annonce pas aussi : 36 et 35 P)
  assert.deepEqual([a[0].raids.map(r => r[1]), a[0].lames.slice(0, 3), a[0].pares.map(q => q[1])], [[1], [1, 1, 0], [0]]); assert.ok(a[0].stock > 65, `${a[0].stock}`);
  // (et cette coupe est la sienne : annoncée 180 tics après le raid, elle partirait à 240 ; une mutation du 27/12 laissait passer une coupe ordinaire à sa place)
  const t = a[0].pares[0][0] - (a[0].raids[0][0] - 420); assert.ok(t >= 180 && t < 240, `${t}`);
  // (rompu au tic 2 519, trois cases de trou ; sans [Relier], 37 P au pouls 73)
  // (réuni avec T2b-27, décision 272 : un doigt à côté d'un flocon tenu vise la case touchée, et le bras de la graine 3804 ne se rompt plus, 73 P. Formes d'avant : graine 3804, rompu au pouls 70 ; sans [Relier], 54 P)
  assert.ok(a[1].couds.some(q => q[2] === 0) && a[1].stock > 65, JSON.stringify([a[1].couds, a[1].stock]));
  // (elle presse son cœur au pouls 71 ; s'il reste là, 40 P au pouls 73)
  assert.ok(a[2].stock > 65, `${a[2].stock}`);
});
test('fumée : `fuit`, un cœur qu\'elle presse s\'écarte le long de son corps, à huit cases d\'elle, et l\'ordre ne se répète pas', () => {
  const W = 30, H = 20, proprio = new Uint8Array(W * H).fill(255), vue = { W, H, proprio }; for (let x = 3; x < 25; x++) proprio[10 * W + x] = 1; proprio[10 * W + 2] = 2;
  const m = { vers: -1 }, s = []; assert.equal(T34.fuir(vue, s, m, 10 * W + 5), true); assert.deepEqual(s, [{ type: 'deplacerCoeur', coeur: 0, x: 10, y: 10 }]); assert.equal(T34.fuir(vue, s, m, 10 * W + 5), true); assert.equal(s.length, 1);
  assert.equal(T34.fuir(vue, s, { vers: -1 }, 10 * W + 6), false, 'à quatre cases, il reste');
});
test('fumée : `juste`, il revient à [Cueillir] dès que la phrase dit que c\'est assez : le but est tenu et ses colonies sont plus hautes', () => {
  const [sans, avec] = ['phrase-s80', 'phrase-juste-s80'].map(jeu => T34.jouer('scripte', 'base', 3832, { jeu })); assert.ok(avec.stock >= 80 && Math.min(...avec.n) > Math.min(...sans.n) + 2, JSON.stringify([sans.stock, sans.n, avec.stock, avec.n]));
});
test('fumée : `juste`, avec les paiements : il reste à [Récolter] tant que la phrase dit que ça suffit, sans laisser repousser ses colonies (graine 3809 ; l\'essai rouge prenait la 3802, où les deux se valent)', () => {
  const [sans, avec] = ['sud-relais-paie-phrase-q30.50.80', 'sud-relais-paie-phrase-juste-q30.50.80'].map(jeu => T34.jouer('scripte', 'course', 3809, { jeu, duree: 2720 }).paies[0][1]); assert.ok(avec > 50 && avec > sans + 8, JSON.stringify([sans, avec]));
  // (et il ne presse [Piller] qu'aux six derniers pouls : plus tôt, ce qu'il prend pourrit avant la date)
  const d = T34.jouer('scripte', 'course', 3802, { jeu: 'sud-relais-paie-phrase-juste-q40.60.80', duree: 5390 }).dits; assert.ok(d.length > 0 && d.every(q => q[0] < 6.1), JSON.stringify(d));
});
test('fumée : les trois paiements se datent sur l\'examen du lieu : à 9:00, 4:30, 6:45 et 9:00', () => {
  assert.deepEqual(T34.jouer('attend', 'course', 3832, { jeu: 'paie-q0.0.500', duree: 4100 }).paies.map(q => q[0]), [2700, 4050]);
});
const releve = n => readFileSync(new URL(`../docs/v2/s1/releves/${n}.jsonl`, import.meta.url), 'utf8').trim().split('\n').map(l => JSON.parse(l));
test('le tableau du haut de docs/v2/s1/lot-t3-4.md se relit dans les relevés : A et B, leurs retraits, et attendre, sur les graines 3801 à 3840', () => {
  const P = new Map(releve('t34-places').map(l => [`${l.place} ${l.joueur}`, l])), L = new Map(releve('t34-livrer').map(l => [`${l.place} ${l.joueur}`, l]));
  const a = (p, j = 'ecran') => { const l = P.get(`${p} ${j}`); assert.equal(l.graines, '3801-3840'); return l.gagnees[90]; }, b = (p, j = 'ecran') => { const l = L.get(`${p} ${j}`); assert.equal(l.graines, '3801-3840'); return l.etat.filter(e => e.startsWith('gagne')).length; };
  const plein = P.get('g-plein ecran'), A = [a('g-plein'), plein.etat.filter(e => e.startsWith('gagne')).length, a('c-attend', 'attend'), a('c-deuxAppels'), a('c-sansCourse'), a('c-sansTenir'), a('c-sansPiller'), a('c-sansParade'), a('c-sansRecoudre')];
  const B = [b('j-plein'), b('j-attend', 'attend'), b('j-deuxAppels'), b('j-sansCourse'), b('j-sansTenir'), b('j-sansPiller'), b('j-sansParade'), b('j-sansRecoudre')];
  assert.deepEqual([A, B], [[31, 30, 0, 0, 16, 15, 0, 29, 26], [33, 0, 0, 16, 18, 0, 28, 33]]);
  const T = readFileSync(new URL('../docs/v2/s1/lot-t3-4.md', import.meta.url), 'utf8'), ligne = d => T.split('\n').find(l => l.startsWith(`| ${d}`)).split('|').slice(2, 4).map(c => (c.match(/\d+(?!:|\d)/g) ?? []).map(Number));
  assert.deepEqual(ligne('qui fait tout'), [[A[0], A[1]], [B[0]]]); assert.deepEqual(ligne('sans le sud'), [A.slice(4, 7), B.slice(3, 6)]); assert.deepEqual(ligne('sans la Lame'), [A.slice(7), B.slice(6)]);
  // (la barre du directeur : 14 parties sur 20, et attendre aucune)
  assert.ok(A[1] >= 28 && B[0] >= 28);
});
test('fumée : tools/sondes/mutations-t34.mjs — la place (L), les gestes (G), le raid (R), les paiements (P) ; chaque motif une fois, chaque texte muté se lit ; le dépôt lui-même est refusé ; le relevé les donne toutes prises', () => {
  const noeud = a => spawnSync(process.execPath, a, { cwd: racine, encoding: 'utf8', timeout: 120000 }), r = noeud(['tools/sondes/mutations-t34.mjs', racine, '--verifier', '--json']); assert.equal(r.status, 0, r.stdout + r.stderr);
  const l = r.stdout.trim().split('\n').map(x => JSON.parse(x)), suite = (p, n) => Array.from({ length: n }, (_, k) => `${p}${k + 1}`);
  assert.deepEqual(l.map(m => m.id), [...suite('L', 4), ...suite('G', 6), ...suite('R', 3), ...suite('P', 3)]); assert.equal(noeud(['tools/sondes/mutations-t34.mjs', racine]).status, 2);
  const R = releve('t34-mutations'); assert.deepEqual(R.map(m => m.id), l.map(m => m.id)); assert.ok(R.every(m => m.prise === true && m.invalide === false), JSON.stringify(R.filter(m => !m.prise)));
});
