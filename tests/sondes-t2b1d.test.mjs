// Lot T2b-1d (docs/v2/s1/lot-t2b-1d.md) : la fumée de ses sondes, et ses relevés relus.
import './aides/contact-avant-253.mjs';   // (décision 253 a) ses parties se rejouent sur le lieu où elles ont été vues ; à importer en premier
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { LIEUX, couterImage, resumer, survoler } from '../tools/sondes/survol-211.mjs';
import { juger, resumer as resumerPlaie } from '../tools/sondes/plaie-211.mjs';
import { GRAND, bouclesDe, compter, parts } from '../tools/sondes/boucles-211.mjs';
import { copies, resumer as resumerPoussee } from '../tools/sondes/poussee-211.mjs';

const racine = fileURLToPath(new URL('..', import.meta.url)), noeud = a => spawnSync(process.execPath, a, { cwd: racine, encoding: 'utf8' });
const releve = f => readFileSync(new URL(`../docs/v2/s1/releves/${f}.jsonl`, import.meta.url), 'utf8').trim().split('\n').map(l => JSON.parse(l));

test('fumée : tools/sondes/survol-211.mjs (critère 211-1) — dans les quatre lieux, graine 1, deux instants : le trait paraît si et seulement si le clic pose un Appel, le même ; l\'image pendant que la souris court, et la carte qui ne se refait pas pour elle ; usage refusé', () => {
  const L = LIEUX.flatMap(l => survoler(l, 1, { instants: [63, 304], par: 6 })), R = resumer(L);
  assert.deepEqual(Object.keys(R), [...LIEUX, 'tout', 'faits', 'faux']); assert.deepEqual([R.tout.points, R.tout.justes, R.faux], [48, 48, {}], JSON.stringify(L.filter(p => p.faux !== null))); assert.ok(R.tout.traits >= 10 && R.tout.traits < 48 && R.tout.attend === 24, JSON.stringify(R.tout));
  const i = couterImage({ images: 120, tours: 1, tic: 100 }); assert.ok(i.traits > 0.2 && i.avec > 0 && i.sans > 0, JSON.stringify(i)); assert.deepEqual(i.refaites[0], i.refaites[1], 'le trait ne refait pas la carte'); assert.ok(i.refaites[0] < 0.4, JSON.stringify(i));
  assert.equal(noeud(['tools/sondes/survol-211.mjs', 'rien']).status, 2); assert.equal(noeud(['tools/sondes/survol-211.mjs', 'points', '1-1', '--lieux', 'rien']).status, 2);
});

test('le relevé du rapport : 2 000 points, quatre lieux, cinq graines, tous justes ; un trait plein a toujours posé son Appel, « Trop loin » jamais', () => {
  const P = releve('t2b1d-points'), R = resumer(P); assert.deepEqual([R.tout.points, R.tout.justes, R.faux], [2000, 2000, {}]); assert.deepEqual([R.tout.traits, R.tout.poses, R.tout.limite, R.tout.loin], [1087, 1081, [15, 6], [0, 40]]);
  assert.equal(new Set(P.map(p => `${p.lieu} ${p.graine}`)).size, 20); assert.ok(P.every(p => !p.parait || p.limite || p.pose === 'oui')); assert.ok(P.every(p => p.mot !== 'Trop loin' || p.pose !== 'oui'));
});

test('fumée : tools/sondes/plaie-211.mjs (critère 211-5) — il coupe un bras d\'Azur et appelle au-delà : la plaie se dit, avec son temps, et tout mot affiché est vrai au livre du monde ; usage refusé', () => {
  const [[nom, R]] = juger('breche', 624, undefined, 1500), r = resumerPlaie(R); assert.equal(nom, 'écran');
  assert.ok(r.parCause.tics.plaie?.[0] > 50, JSON.stringify(r)); assert.deepEqual(r.mots[0], r.mots[1]); assert.deepEqual(r.tics[0], r.tics[1]); assert.equal(r.temps[1], 0); assert.deepEqual(Object.keys(r.plaie), ['plaie']);
  assert.equal(noeud(['tools/sondes/plaie-211.mjs']).status, 2);
});

test('fumée : tools/sondes/boucles-211.mjs (critère 211-6) — un trou du corps est une part du dehors, un coin tenu par une rivale le ferme ; au Détour, graine 29, la boucle perdue a sa croix ; usage refusé', () => {
  const carte = L => { const P = Uint8Array.from(L.join(''), c => ({ '.': 0, o: 1, a: 2 })[c]), { nom, taille } = parts(P, L[0].length, L.length); return [...taille].sort((a, b) => a - b).concat(new Set(nom).size - 1); };
  assert.deepEqual(carte(['......', '.oooo.', '.o..o.', '.oooo.', '......']), [2, 18, 2]); assert.deepEqual(carte(['......', '.oooo.', '.o....', '.oooo.', '......']), [21, 1]);
  assert.deepEqual(carte(['.....', '.oo..', '.o.o.', '..o..', '.....']).at(-1), 2, 'fermé par ses coins');
  // (refait en partie, lot T2b-17, décision 240 c : la loupe s'ouvre moins, l'automate touche moins et sa main tire d'autres nombres. Forme d'avant : la graine 3)
  const b = bouclesDe('detour', 29, { fin: 2700 }), c = compter(b); assert.ok(c.croix > 0 && b.L.some(o => o.trou >= GRAND), JSON.stringify(c)); assert.deepEqual([c.vraies, c.dites, c.fausses], [c.croix, c.perdues, 0]);
  assert.equal(noeud(['tools/sondes/boucles-211.mjs', 'detour']).status, 2);
});

test('les relevés du rapport : 211-5, la cause affichée est la vraie neuf fois sur dix, chez ceux qui agissent et chez ceux qui attendent, et le temps de la plaie juste ; 211-6, pas une fausse alerte pour dix vraies, et toute boucle de dix cellules de creux a sa croix', () => {
  const A = ['attendre', 'attendre3', 'detour-regarde'], J = releve('t2b1d-plaie').filter(d => d.jeu === 'juge' && d.module === 'écran'), T = releve('t2b1d-plaie').filter(d => d.jeu === 'tri').map(d => d.graine);
  assert.ok(J.every(d => !T.includes(d.graine)), 'graines jamais lues');
  for (const attend of [false, true]) {
    const L = J.filter(d => A.includes(d.plan) === attend), s = (c, k) => L.reduce((n, d) => n + d[c][k], 0); assert.ok(L.length >= 20 && s('mots', 0) > 50);
    assert.equal(s('mots', 1), s('mots', 0)); assert.ok(s('tics', 1) >= 0.9 * s('tics', 0), `${s('tics', 1)} sur ${s('tics', 0)}`); assert.equal(s('temps', 1), 0);
  }
  const B = releve('t2b1d-boucles').filter(d => d.jeu === 'juge'), t = releve('t2b1d-boucles').filter(d => d.jeu === 'tri').map(d => d.graine); assert.ok(B.every(d => !t.includes(d.graine)));
  for (const attend of [false, true]) {
    const L = B.filter(d => A.includes(d.partie) === attend), s = c => L.reduce((n, d) => n + d[c], 0); assert.ok(L.length >= 30);
    // (lot T2b-11) ceux qui attendent pour de vrai ne perdent aucune boucle : rien à dire, et rien de dit. Forme d'avant : au moins trente vraies croix des deux côtés, mais `detour-regarde` répétait un
    // Appel manqué ; ces parties-là sont `detour-repete`, avec ceux qui agissent (décision 213 a)
    if (attend) assert.deepEqual([s('perdues'), s('croix')], [0, 0]); else assert.ok(s('vraies') >= 30); assert.ok((s('fausses') + s('pores')) * 10 <= s('vraies'), `${s('fausses')} et ${s('pores')} pour ${s('vraies')}`);
    for (const d of L) for (const o of d.boucles) if (o.trou >= 10) assert.ok(d.croixDe.some(e => Math.abs(e.t - o.t) <= 1 && Math.max(Math.abs(e.x - o.x), Math.abs(e.y - o.y)) <= 5), `${d.partie} ${d.graine} ${o.t}`);
  }
  const R = releve('t2b1d-recoudre'), sain = R.filter(o => !o.plaie); assert.ok(sain.length >= 10); assert.ok(sain.filter(o => o.avec !== null).length >= 0.9 * sain.length); assert.equal(sain.filter(o => o.sans !== null && (o.avec === null || o.sans <= o.avec)).length, 0);
});

test('fumée : tools/sondes/mutations-t2b1d.mjs porte le trait au survol (S), la carte de lecture (C), les mots de la carte (M), ses toiles (T), [Remplacer] (R), la plaie (P), la boucle (B), le doigt (D) et la Poussée qui contourne (K) ; chaque motif une fois, chaque texte muté se lit ; le dépôt lui-même est refusé ; le relevé les donne toutes prises', () => {
  const r = noeud(['tools/sondes/mutations-t2b1d.mjs', racine, '--verifier', '--json']); assert.equal(r.status, 0, r.stdout + r.stderr);
  const l = r.stdout.trim().split('\n').map(x => JSON.parse(x)), suite = (s, n) => Array.from({ length: n }, (_, k) => `${s}${k + 1}`);
  assert.deepEqual(l.map(m => m.id), [...suite('S', 23), ...suite('C', 6), ...suite('M', 6), ...suite('T', 26), ...suite('R', 21), ...suite('P', 5), ...suite('B', 23), ...suite('D', 8), ...suite('K', 22)]);
  assert.equal(noeud(['tools/sondes/mutations-t2b1d.mjs', racine]).status, 2, 'le dépôt lui-même est refusé');
  const R = releve('t2b1d-mutations'); assert.deepEqual(R.map(m => m.id), l.map(m => m.id)); assert.ok(R.every(m => m.prise === true && m.invalide === false), JSON.stringify(R.filter(m => !m.prise)));
});

test('fumée : tools/sondes/poussee-211.mjs (211 d) — `trancher`, graine 2607, tic 1200 : la Poussée d\'avant se refusait devant Azur, celle d\'aujourd\'hui part et approche, et le point sans intérêt n\'approche pas ; usage refusé', async () => {
  const r = await copies('trancher', 2607, { fin: 1210 }), [o] = r.occasions; assert.deepEqual([r.occasions.length, o.tic, o.n, o.regle.part], [1, 1200, 15, true]);
  assert.ok(o.regle.pas[0] < o.rien.pas[0] - 5, JSON.stringify(o)); assert.ok(o.vers.pas[0] > o.rien.pas[0] - 1); assert.equal(resumerPoussee([r]).occasions, 1);
  assert.equal(noeud(['tools/sondes/poussee-211.mjs', 'rien', 'vivres', '1-1']).status, 2);
});

test('les relevés du rapport : 211 (d), jugée une fois sur 2601 à 2800 — les bornes de 191 (d) tiennent, aucun plan ne perd plus que le hasard, et la règle ne gagne pas plus que la même Poussée un tic plus tard ; l\'avance s\'efface en 48 s ; le tic', () => {
  const R = releve('t2b1d-poussee'), de = (jeu, plan) => R.filter(r => r.jeu === jeu && (plan === undefined || r.plan === plan)), gagnees = (L, k) => L.filter(r => r[k][0]).length;
  for (const [plan, borne, sens] of [['vivres', 120, 1], ['ordres', gagnees(de('bornes', 'vivres'), 'neuve'), 1], ['trancher', 100, 1], ['assaut', 100, 1], ['attendre3', 50, -1], ['attendre', 20, -1]]) {
    const L = de('bornes', plan); assert.deepEqual([L.length, Math.min(...L.map(r => r.graine)), Math.max(...L.map(r => r.graine))], [200, 2601, 2800]); assert.ok(sens * (gagnees(L, 'neuve') - borne) >= 0, `${plan} ${gagnees(L, 'neuve')}`);
  }
  const E = de('ecran'); assert.ok(gagnees(E.filter(r => r.graine <= 20), 'neuve') >= 19 && gagnees(E, 'neuve') >= 68 && E.length === 80); assert.ok(de('J2-38').length === 10 && de('J2-38').every(r => r.neuve[0] && r.neuve[2] === r.avant[2]));
  const tout = de('poussent'), change = (L, k) => [L.filter(r => r[k] && !r.avant).length, L.filter(r => !r[k] && r.avant).length];
  for (const L of [de('poussent', 'vivres+'), de('poussent', 'trancher+'), de('poussent', 'assaut'), tout]) { const [plus, moins] = change(L, 'neuve'); assert.ok(L.length % 200 === 0 && moins - plus <= Math.sqrt(plus + moins), `${plus} et ${moins}`); }
  const tours = tout.filter(r => r.tours > 0); assert.deepEqual([tours.length, change(tours, 'neuve'), change(tours, 'tic'), change(tours, 'ailleurs')], [156, [26, 22], [27, 21], [19, 14]]);
  const C = resumerPoussee(releve('t2b1d-poussee-copies')); assert.equal(C.occasions, 101); assert.ok(C.regle.pas[0] > 9 && C.regle.pas[3] < 1, JSON.stringify(C.regle.pas)); assert.deepEqual(C.ailleurs.pas, [0, 0, 0, 0]);
  const T = releve('t2b1d-tic'), P = T.filter(r => r.jeu === 'parties' && r.regle === 'apres'); assert.ok(P.length === 8 && P.every(r => r.debut.pire < 25 && r.cours.pire < 25));
});
