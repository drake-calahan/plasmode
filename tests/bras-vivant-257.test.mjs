// Lot T2b-20, point 3 (décision 257 du cahier du J3) : tout bras se rétracte, quelle que soit sa forme. Sur 2 322 touchers d'un bras relié au cœur, 235 n'ouvraient rien, dont 159 sur un
// bras vivant trop fin ou trop jeune pour avoir une forme (tools/sondes/bras-254.mjs) ; le même bras se rétractait épais, jamais aminci.
// - `rendre { org, x, y }` prend un bras vivant : de l'endroit touché, tout ce qui est plus loin du cœur, d'un seul tenant ; ce qui reste tient au cœur comme avant, rien ne se coupe ;
// - au bout d'un bras, où l'endroit touché ne tient pas cinq cellules, il recule jusqu'à les tenir ; un petit trou du bras ne l'arrête pas ;
// - gardés, avec 18 (« cible invalide ») et rien de changé : la boucle, le moignon de moins de cinq cellules, ce qui est contre le cœur ; le bras mort, lui, part entier, comme avant ;
// - l'écran voit la même branche que la règle, cellule par cellule, et dit lequel des trois refus.
// Mutations qui doivent faire échouer un essai : tools/sondes/mutations-t2b20.mjs (R).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { composerCorps } from '../src/logique/coeur.js';
import { nouveauCoeur } from '../src/logique/corps.js';
import { soumettre } from '../src/logique/monde.js';
import { poserGisement } from '../src/logique/sol.js';
import { creerPartie, avancerPartie, evenements, mondeDe, prendreTrame, rendreTrame, soumettreJoueur, instantanePartie, restaurerPartie, empreintePartie } from '../src/jeu/partie.js';
import { lancerFantome, avancerFantome, ecrireFantome } from '../src/jeu/fantome.js';
import { creerLecteur, AA_CODE, AA_K1, AA_X, COMMANDES } from '../src/interface/lecteur-trame.js';
import * as ecran from '../src/interface/branche.js';
import { lireLieu, petiteScene, poser, coeurEn } from './aides/s1.mjs';
import { segment } from './aides/eveil-trame.mjs';

const etape = (m, nom) => m.etapes.find(e => e.nom === nom).fonction(m);
function commander(m, c) { const e0 = m.evenements.length; soumettre(m, { org: 1, ...c }); etape(m, 'commandes'); return m.evenements.slice(e0); }
const rendues = m => { const r = []; for (let i = 0; i < m.N; i++) if (m.rendue[i]) r.push(i); return r; };
// un tronc du cœur (20, 28) à (60, 28), un bras vers le sud depuis (40, 28), sa motte de neuf cellules au bout ; un flocon à chacun de leurs deux bouts : tous deux servent
const TRONC = [[20, 28], ...segment(21, 28, 60, 28)], BRAS = [...segment(40, 29, 40, 46), ...segment(39, 47, 41, 47), ...segment(39, 48, 41, 48), ...segment(39, 49, 41, 49)];
function scene({ corps = [...TRONC, ...BRAS], flocons = [[60, 28], [40, 48]], coeurs = [], murs = [] } = {}) {
  const s = petiteScene({ L: 90, H: 70, murs }), m = s.monde, org = s.org, nums = flocons.map(([x, y]) => poserGisement(m, { k: 0, x, y, rayon: 1, quantite: 40, richesse: 1, odorat: 6 }));
  poser(m, org, corps); coeurEn(m, org, ...corps[0]); for (const [x, y] of coeurs) { const i = y * m.L + x; org.etat.coeurs.push(nouveauCoeur(m.K, i, 0, 1)); m.tissu[i] = 1; } composerCorps(m, org);
  for (let i = 0; i < m.N; i++) org.revele[i] = 1;
  for (const g of nums) m.etat.gisementsReveles[g] |= 1;
  m.notions = null; s.i = ([x, y]) => y * m.L + x; s.de = i => [i % m.L, Math.floor(i / m.L)]; return s;
}
const rend = (s, x, y) => { const e = commander(s.monde, { type: 'rendre', x, y }); assert.deepEqual(e.map(q => q.type), ['retracte'], `(${x}, ${y})`); const r = rendues(s.monde).map(s.de); assert.equal(e[0].cellules, r.length); return r; };
const pareil = (r, attendu, ou) => assert.deepEqual(r.map(String).sort(), attendu.map(String).sort(), ou);

test('257 (a) : un bras qui mène à un flocon où il reste à manger se rétracte de l\'endroit touché jusqu\'au bout, son côté du cœur reste ; les rangs vont du bout à l\'endroit touché', () => {
  for (const [x, y] of [[40, 31], [40, 38], [40, 44]]) {
    const s = scene(), m = s.monde; pareil(rend(s, x, y), BRAS.filter(c => c[1] >= y), `(${x}, ${y})`);
    for (const i of rendues(m)) assert.deepEqual([m.cible[i], m.front[i]], [0, 0]);
    assert.equal(m.rendue[s.i([x, y])], 1, 'l\'endroit touché part le dernier'); assert.ok(m.rendue[s.i([40, 49])] > m.rendue[s.i([40, 45])]);
    assert.deepEqual(commander(m, { type: 'rendre', x, y }).map(q => [q.type, q.code]), [['refus', 18]], 'déjà rentré');
  }
  // le tronc, touché avant le bras, les emporte tous deux ; après lui, il ne prend que son bout
  pareil(rend(scene(), 30, 28), [...segment(30, 28, 60, 28), ...BRAS], 'avant le bras'); pareil(rend(scene(), 50, 28), segment(50, 28, 60, 28), 'après le bras');
});

test('257 (a) : le bras d\'une épingle, d\'un Relier ou d\'une Poussée aussi ; un bras large se coupe sur toute sa largeur, sa branche de côté part avec lui', () => {
  const e = scene({ flocons: [[60, 28]] }); commander(e.monde, { type: 'appeler', x: 40, y: 58, typeAppel: 'etendue' }); assert.equal(e.org.etat.intentions.length, 1); pareil(rend(e, 40, 38), BRAS.filter(c => c[1] >= 38), 'épingle');
  const large = [38, 39, 40, 41, 42].flatMap(x => segment(x, 29, x, 47)), cote = segment(43, 40, 52, 40), g = scene({ corps: [...TRONC, ...large, ...cote], flocons: [[60, 28], [40, 46]] }), r = rend(g, 42, 36);
  assert.ok(cote.every(c => r.some(q => String(q) === String(c))), 'la branche de côté'); assert.ok(r.every(c => c[1] >= 34 && c[1] !== 28) && [38, 39, 40, 41, 42].every(x => r.some(c => c[0] === x && c[1] <= 38)), 'toute la largeur');
});

test('257 (a) : au bout d\'un bras, l\'endroit touché recule jusqu\'à tenir cinq cellules ; un petit trou du bras ne l\'arrête pas', () => {
  const fin = scene({ corps: [...TRONC, ...segment(40, 29, 40, 48)] }); pareil(rend(fin, 40, 47), segment(40, 44, 40, 48), 'le bout'); pareil(rend(scene({ corps: [...TRONC, ...segment(40, 29, 40, 48)] }), 40, 48), segment(40, 44, 40, 48), 'la dernière cellule');
  // un trou de trois cellules de large dans le bras : ses deux bords partent, au même pas du cœur
  const troue = [...segment(40, 29, 40, 34), ...segment(38, 35, 42, 35), ...segment(38, 36, 38, 38), ...segment(42, 36, 42, 38), ...segment(38, 39, 42, 39), ...segment(40, 40, 40, 48)], t = scene({ corps: [...TRONC, ...troue] }), r = rend(t, 38, 37);
  assert.ok(r.every(c => c[1] >= 36 && c[1] <= 48) && [[42, 37], [40, 39], [40, 48]].every(c => r.some(q => String(q) === String(c))), `${r.length}`);
});

test('257 (c) : la boucle, le moignon, ce qui est contre le cœur, le bras entre deux cœurs, le sol, une part détachée : 18, et rien ne change', () => {
  const non = [
    ['boucle', { corps: [...TRONC, ...segment(40, 29, 40, 48), ...segment(41, 48, 50, 48), ...segment(50, 29, 50, 47)], flocons: [[60, 28], [45, 48]] }, [40, 38]],
    ['moignon', { corps: [...TRONC, ...segment(40, 29, 40, 31)], flocons: [[60, 28], [40, 31]] }, [40, 31]], ['contre le cœur', {}, [22, 28]], ['le cœur', {}, [20, 28]],
    ['le bout d\'une boucle, où ses deux côtés se touchent presque', { corps: [...TRONC, ...segment(40, 29, 40, 48), ...segment(41, 48, 50, 48), ...segment(50, 29, 50, 47)], flocons: [[60, 28], [45, 48]] }, [48, 48]],
    ['entre deux cœurs', { coeurs: [[60, 28]] }, [41, 28]], ['entre deux cœurs, au milieu, sans bras', { corps: TRONC, coeurs: [[60, 28]], flocons: [[60, 28], [40, 28]] }, [42, 28]], ['sol', {}, [45, 40]], ['hors', {}, [-3, 400]], ['détaché', { corps: [...TRONC, ...segment(40, 32, 40, 46)] }, [40, 38]],
  ];
  for (const [ou, o, [x, y]] of non) {
    const q = scene(o), m = q.monde, corps = () => JSON.stringify([m.proprio, m.rendue, m.cible, m.front, m.m, m.provision[0]].map(t => [...t])), avant = corps();
    assert.deepEqual(commander(m, { type: 'rendre', x, y }).map(e => [e.type, e.code]), [['refus', 18]], ou); assert.equal(rendues(m).length, 0); assert.ok(corps() === avant, ou);
  }
  // la cellule d'après le cœur, à trois pas : tout le corps, sauf le cœur et ce qui le touche
  pareil(rend(scene(), 23, 28), [...segment(23, 28, 60, 28), ...BRAS], 'à trois pas');
});

test('257 (a) : le bras mort part entier jusqu\'à sa fourche, comme avant ; sur un bras qui sert, son bout mort part seul', () => {
  const mort = scene({ flocons: [[60, 28]] }), r = rend(mort, 40, 44); assert.ok(r.length >= BRAS.length - 2 && r.every(c => c[1] > 28), `${r.length}`);
  const petit = segment(41, 40, 52, 40), s = scene({ corps: [...TRONC, ...BRAS, ...petit] }), p = rend(s, 46, 40); assert.ok(p.length >= petit.length - 2 && p.every(c => c[1] === 40), `${p}`);
});

// ------------------------------------------------------------------------------------------------ de vraies parties
const D31 = JSON.parse(readFileSync(new URL('./donnees/detour-31.json', import.meta.url), 'utf8')), { appelDroit: _DROIT, ...LIEU31 } = lireLieu('detour');
/** La partie du sixième joueur au tic `tic`, ses ordres d'avant rejoués (comme tests/branche-t2b1b.test.mjs). */
function partie31(tic) {
  const P = creerPartie(LIEU31, { graine: 31, journal: D31.journal.filter(o => o.tic <= tic).map(o => ({ tic: o.tic, commande: { ...o.commande, org: 1 } })) });
  while (mondeDe(P).tic < tic) { avancerPartie(P, 1); evenements(P); }
  return P;
}
const vueDe = P => { const t = prendreTrame(P), v = structuredClone({ ...creerLecteur().lire(t.buffer) }); rendreTrame(P, t.buffer); return v; };
/** Un bras vivant de cette partie : la cellule touchée (x, y), et ses cellules lues à l'écran. */
function vivant(P, v) {
  const M = mondeDe(P), org = M.organismes[1]; let mieux = null;
  for (let a = 0; a < org.n; a += 2) {
    const i = org.liste[a], x = i % M.L, y = Math.floor(i / M.L); if (ecran.brancheMorte(v, x, y) !== null) continue;
    const b = ecran.brancheVive(v, x, y).cellules; if (b !== null && b.length > 20 && b.length < 80 && (mieux === null || b.length < mieux.cellules.length)) mieux = { x, y, cellules: b };
  }
  assert.ok(mieux !== null, 'un bras vivant'); return mieux;
}

test('257 (a, c) : l\'écran voit la même branche que la règle, cellule par cellule, et la raison de chaque refus ; ce qui reste tient toujours au cœur', () => {
  const vus = { vif: 0, mort: 0, coeur: 0, moignon: 0, boucle: 0 };
  for (const tic of [600, 1200, 2400, 4140]) {
    const P = partie31(tic), M = mondeDe(P), org = M.organismes[1], v = vueDe(P), coeurs = org.etat.coeurs.map(c => c.cellule);
    for (let a = 0; a < org.n; a += 3) {
      const i = org.liste[a], x = i % M.L, y = Math.floor(i / M.L), ou = `${tic}, (${x}, ${y})`, mort = ecran.brancheMorte(v, x, y), vif = ecran.brancheVive(v, x, y), avant = rendues(M);
      const e = commander(M, { type: 'rendre', x, y }).map(q => q.type)[0], r = rendues(M), attendu = mort ?? vif.cellules;
      if (e === 'refus') { if (avant.length === 0) { assert.equal(attendu, null, ou); assert.ok(['coeur', 'moignon', 'boucle'].includes(vif.refus), `${ou} : ${vif.refus}`); vus[vif.refus]++; } } else {
        assert.deepEqual([...attendu].sort((p, q) => p - q), r, ou); assert.ok(coeurs.every(c => !r.includes(c)), `${ou} : le cœur`); vus[mort !== null ? 'mort' : 'vif']++;
        // ôter la branche ne délie rien : tout le reste relié tient encore au cœur
        const parti = new Set(r), vu = new Set(coeurs), file = [...coeurs]; for (let q = 0; q < file.length; q++) for (let d = 0; d < 8; d++) { const j = file[q] + M.voisin[d]; if (M.proprio[j] === 1 && !parti.has(j) && !vu.has(j)) { vu.add(j); file.push(j); } }
        if (mort === null) for (let b = 0; b < org.n; b++) { const j = org.liste[b]; if (!parti.has(j) && M.tDelie[j] < 0) assert.ok(vu.has(j), `${ou} : (${j % M.L}, ${Math.floor(j / M.L)}) déliée`); }
      }
      for (const j of r) M.rendue[j] = 0;
    }
  }
  assert.ok(vus.vif > 100 && vus.mort > 5 && vus.coeur > 0, JSON.stringify(vus));
});

test('257 (b, d) : l\'aperçu compte ce qui rentre et ce que cela rend, l\'ordre le rend ; rien ne se rompt, rien ne se délie, rien ne tombe au sol ; sauvé en route, pareil', () => {
  const P = partie31(2400), v0 = vueDe(P), { x, y, cellules } = vivant(P, v0), F = lancerFantome(P, { type: 'rendre', x, y }, { mode: 'complet' });
  while (!F.fini) avancerFantome(F, 60); ecrireFantome(P, F); const v = vueDe(P), A = v.apercuActe; assert.deepEqual([A[AA_CODE], A[AA_X]], [COMMANDES.rendre, cellules.length]);
  assert.equal(cellules.filter(i => (v.fantome[i] & 2) !== 0).length, cellules.length, 'le tracé');
  const M = mondeDe(P), org = M.organismes[1], cu = org.etat.cumul, c0 = org.P.composition[0], de = i => c0 * M.m[i], m0 = cellules.reduce((s, i) => s + de(i), 0), sol0 = cu.detritus[0], delie0 = cu.pertesDelie[0], vus = []; let Q = null, m1 = null;
  soumettreJoueur(P, { type: 'rendre', x, y });
  for (let k = 1; k <= 300; k++) {
    for (const X of Q === null ? [P] : [P, Q]) avancerPartie(X, 1); for (const e of evenements(P)) if (e.org === 1 && (e.type === 'rupture' || e.type === 'delie')) vus.push(`${e.tic} ${e.type}`);
    if (k === 180) m1 = cellules.reduce((s, i) => s + (M.proprio[i] === 1 && M.rendue[i] ? de(i) : 0), 0); if (k === 100) Q = restaurerPartie(LIEU31, structuredClone(instantanePartie(P)));
  }
  assert.deepEqual(vus, [], 'ni rupture ni part déliée'); assert.equal(cellules.filter(i => M.rendue[i] !== 0).length, 0, 'tout le bras est parti'); assert.equal(empreintePartie(Q), empreintePartie(P), 'sauvé en route');
  assert.ok(Math.abs(cu.detritus[0] - sol0) < 1e-9 && Math.abs(cu.pertesDelie[0] - delie0) < 1e-9, `au sol ${cu.detritus[0] - sol0}, en part déliée ${cu.pertesDelie[0] - delie0}`);
  const rendu = 0.8 * (m0 - m1); assert.ok(Math.abs(A[AA_K1] / 1000 - rendu) <= 0.15 * rendu, `${A[AA_K1] / 1000} annoncé, ${rendu} rendu`);
});
