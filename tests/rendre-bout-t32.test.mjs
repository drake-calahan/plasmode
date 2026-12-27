// Lot T3-2 (décision 242 b du cahier du J3) : « un bras se rend par le bout ». [Rétracter] sur un bras désigné par sa structure le faisait fondre partout à la fois : sa racine, plus fine, mourait la première, et le
// reste, coupé du cœur, laissait son sucre au sol. Deux joueurs neufs sur trois l'ont payé (56 S promis, 61 perdus ; 63 promis, 95 perdus). La branche morte d'une cellule (T2b-1b) partait déjà par le bout : ses
// cellules portent leur rang, en pas depuis la fourche, et une cellule attend que celles de rang plus haut qui la touchent soient parties (croissance.js, retenir). La branche d'une structure porte les mêmes rangs.
// La mesure (200 parties, cinq lieux) : tools/sondes/rendre-t32.mjs et docs/v2/s1/releves/t32-rendre.jsonl. Mutations qui doivent faire échouer un essai : tools/sondes/mutations-t32.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { avancer, retirer } from '../src/logique/monde.js';
import { naitre } from '../src/logique/corps.js';
import { apercuRendre, brancheRendre, rendre } from '../src/logique/rendre.js';
import { pasDuCoeur, RAYON_COEUR } from '../src/logique/branche.js';
import { lireStructures } from '../src/logique/structures/api.js';
import * as PA from '../src/jeu/partie.js';
import { jouerScripte, lireLieu } from '../tools/automates/scriptes.mjs';
import { mondeDessin, veine, grain, coeur, passer, poserArete, parType } from './aides-structures.mjs';
import { jouer } from '../tools/sondes/rendre-t32.mjs';

// un tronc de 40 cellules entre deux flocons, le cœur à l'ouest, et un bras de 8 cellules vers le sud depuis (35, 30), que le jeu voit comme une Veine en déclin (le dessin de rendre.test.mjs)
function dessin(m = () => 1) {
  const d = mondeDessin(); grain(d, 15, 30); grain(d, 55, 30); coeur(d, 15, 30); veine(d, [[15, 30], [55, 30]], 40, 2);
  const br = veine(d, [[35, 30], [35, 38]], 40, 0.05); for (let k = 0; k + 1 < br.length; k++) d.monde.empreinte[poserArete(d, br[k], br[k + 1], 40, 0.05)] = 0;
  d.V = parType(passer(d, 3), 'declin')[0]; assert.ok(d.V, 'une Veine en déclin'); d.bras = [...d.V.cellules].sort((a, b) => a - b); d.monde.evenements.length = 0;
  for (const [k, i] of d.bras.entries()) d.monde.m[i] = m(k); return d;
}
/** Le bras rendu, tic par tic : l'ordre des morts (rangs dans `bras`), les ruptures et ce qui reste au sol sous lui. */
function fondre(d, tics) {
  const { monde: m, bras } = d, sol = () => bras.reduce((s, i) => s + m.reserve[0][i], 0), s0 = sol(), morts = []; let ruptures = 0;
  for (let t = 0; t < tics && morts.length < bras.length; t++) { avancer(m); ruptures += m.evenements.filter(e => e.type === 'rupture').length; m.evenements.length = 0; for (const [k, i] of bras.entries()) if (m.proprio[i] === 0 && !morts.includes(k)) morts.push(k); }
  return { morts, ruptures, sol: sol() - s0 };
}

// les cellules du corps qui atteignent un cœur sans passer par `sans`
function relies(m, org, sans) {
  const vu = new Set(), file = [], libre = i => m.mur[i] === 0 && (m.proprio[i] === 0 || m.proprio[i] === org.id); for (const h of org.etat.coeurs) if (h.cellule >= 0 && !sans.has(h.cellule)) { vu.add(h.cellule); file.push(h.cellule); }
  for (let q = 0; q < file.length; q++) for (let d = 0; d < 8; d++) { const i = file[q], j = i + m.voisin[d]; if (m.proprio[j] === org.id && !vu.has(j) && !sans.has(j) && libre(i + m.pasX[d]) && libre(i + m.pasY[d])) { vu.add(j); file.push(j); } } return vu;
}

test('T3-2, 1 : un bras rendu par sa structure porte des rangs, en pas depuis la fourche', () => {
  const d = dessin(), m = d.monde; rendre(m, { org: 1, structure: d.V.id });
  assert.deepEqual(d.bras.map(i => m.rendue[i]), d.bras.map((_, k) => k + 1));
});
test('T3-2, 1 : il meurt du bout vers la fourche, même quand sa racine est la plus fine : rien ne se coupe, rien ne tombe au sol', () => {
  for (const [ou, f] of [['racine fine', k => 0.3 + 0.2 * k], ['milieu fin', k => (k === 3 ? 0.2 : 1.5)], ['bout fin', k => 2 - 0.2 * k]]) {
    const d = dessin(f); rendre(d.monde, { org: 1, structure: d.V.id }); const r = fondre(d, 400), n = d.bras.length;
    assert.deepEqual(r.morts, [...Array(n).keys()].reverse(), ou); assert.equal(r.ruptures, 0, ou); assert.ok(Math.abs(r.sol) < 1e-9, `${ou} : ${r.sol} S au sol`);
  }
});
test('T3-2, 1 : sur de vraies parties, au Détour et à Premier contact, un bras rendu ne se coupe pas et ne laisse rien au sol', async () => {
  for (const [lieu, graine] of [['detour', 3701], ['contact', 3701]]) {
    const o = await jouer(lieu, graine, { duree: 240 }); assert.equal(o.genre, 'structure', `${lieu} ${graine}`);
    assert.deepEqual(o.ruptures, [], `${lieu} ${graine} : ${JSON.stringify(o)}`); assert.ok(o.sol <= 0.01 * o.S, `${lieu} ${graine} : ${o.sol} S au sol sur ${o.S}`);
  }
});

// (mesuré, Premier contact, graine 3729 : une cellule d'Azur prend un coin du bras, la diagonale se ferme, et une cellule n'a plus pour voisine que son égale ; mortes au même tic, 42 S tombaient au sol)
test('T3-2, 1 : deux cellules du même rang, dont l\'une ne touche plus que l\'autre : elle part d\'abord, et rien ne tombe au sol', () => {
  const d = dessin(), m = d.monde, fin = d.bras.at(-1), egale = fin + 1, coin = egale - m.L; assert.ok(naitre(m, d.org, egale, 1)); avancer(m); m.evenements.length = 0; d.bras.push(egale); for (const i of d.bras) m.m[i] = 1;
  rendre(m, { org: 1, structure: d.V.id }); assert.deepEqual([m.rendue[fin], m.rendue[egale]], [8, 8]); m.mur[coin] = 1;
  const r = fondre(d, 400); assert.deepEqual(r.morts.slice(0, 3), [8, 7, 6]); assert.ok(Math.abs(r.sol) < 1e-9, `${r.sol} S au sol`); assert.equal(r.ruptures, 0);
});
// (mesuré, Premier contact, graine 3723, et le dédale, graine 3724 : une part coupée du cœur se rend, l'aperçu promettait 10 S, et rien ne revenait)
test('T3-2, 1 : une part coupée de ton cœur ne lui rend rien, et l\'aperçu ne lui promet rien', () => {
  const d = dessin(), m = d.monde, avant = new Float64Array(4), apres = new Float64Array(4); assert.ok(apercuRendre(m, 1, d.V.id, avant)); assert.ok(avant[2] > 0.5 * avant[1]);
  for (const i of d.bras.slice(4)) m.tDelie[i] = m.tic; assert.ok(apercuRendre(m, 1, d.V.id, apres));
  const M = d.bras.slice(0, 4).reduce((t, i) => t + d.org.P.composition[0] * m.m[i] + m.mtEcart[0][i], 0); assert.equal(apres[0], avant[0]); assert.ok(Math.abs(apres[1] - M) < 1e-9, `${apres[1]} pour ${M}`); assert.ok(Math.abs(apres[2] / apres[1] - avant[2] / avant[1]) < 1e-9);
  for (const i of d.bras) m.tDelie[i] = m.tic; assert.ok(apercuRendre(m, 1, d.V.id, apres)); assert.deepEqual([...apres], [avant[0], 0, 0, 0]);
  // coupée pour de bon (sa première cellule ôtée), elle fond quand même : ses cellules n'ont plus de rang, aucune n'attend l'autre
  const e = dessin(); retirer(e.monde, e.bras.shift()); rendre(e.monde, { org: 1, structure: e.V.id }); assert.deepEqual(e.bras.map(i => e.monde.rendue[i]), e.bras.map(() => 1)); assert.equal(fondre(e, 400).morts.length, e.bras.length);
});

// ---------------------------------------------------------------- 2. l'arrière seul
// un tronc de 40 cellules entre deux flocons, le cœur en son milieu : le jeu y voit un Tronc qui passe des deux côtés du cœur, un Pont de chaque côté, et une charnière sous le cœur
function autour() {
  const d = mondeDessin(); grain(d, 15, 30); grain(d, 55, 30); coeur(d, 35, 30); veine(d, [[15, 30], [55, 30]], 40, 2);
  const S = passer(d, 12); d.T = parType(S, 'tronc')[0]; d.CH = parType(S, 'charniere')[0]; assert.ok(d.T && d.CH); d.monde.evenements.length = 0; return d;
}
const colonnes = (d, garder) => { const m = d.monde, x = []; for (let k = 0; k < d.org.n; k++) { const i = d.org.liste[k]; if (garder(i)) x.push(i % m.L); } return x.sort((a, b) => a - b); }, rendues = d => colonnes(d, i => d.monde.rendue[i] !== 0), y = 30;
test('T3-2, 2 : un Tronc passe des deux côtés du cœur ; touché derrière, seul l\'arrière se rend, avec ce qu\'il relie ; touché devant, seul l\'avant', () => {
  for (const [x, dedans] of [[20, c => c < 35 - RAYON_COEUR], [50, c => c > 35 + RAYON_COEUR]]) {
    const d = autour(), ap = new Float64Array(4), sortie = [], cible = { structure: d.T.id, x, y }, attendues = colonnes(d, i => dedans(i % d.monde.L));
    assert.ok(apercuRendre(d.monde, 1, cible, ap)); assert.equal(brancheRendre(d.monde, 1, cible, sortie), attendues.length); assert.equal(ap[0], attendues.length); assert.deepEqual(sortie.map(i => i % d.monde.L).sort((a, b) => a - b), attendues);
    rendre(d.monde, { type: 'rendre', org: 1, ...cible }); assert.deepEqual(rendues(d), attendues); assert.deepEqual(d.monde.evenements.map(e => [e.type, e.cellules]), [['retracte', attendues.length]]);
    // le bout part le premier : le rang croît en s'éloignant du cœur
    for (const c of [22, 48]) if (dedans(c)) assert.ok(d.monde.rendue[y * d.monde.L + c + Math.sign(c - 35)] > d.monde.rendue[y * d.monde.L + c]);
  }
});
test('T3-2, 2 : sans la cellule touchée (une rivale, l\'expert, un automate), ou si elle n\'est pas de la structure, le Tronc entier se rend, comme avant', () => {
  const tout = (() => { const d = autour(); rendre(d.monde, { type: 'rendre', org: 1, structure: d.T.id }); return rendues(d); })(); assert.ok(tout.some(c => c < 30) && tout.some(c => c > 40));
  for (const xy of [{ x: 20, y: 28 }, { x: -1, y: 30 }, { x: 20.5, y: 30 }, { x: 15, y: 30 }]) { const d = autour(); rendre(d.monde, { type: 'rendre', org: 1, structure: d.T.id, ...xy }); assert.deepEqual(rendues(d), tout, JSON.stringify(xy)); }
});
test('T3-2, 2 : sur le cœur, ou à deux pas de lui, une structure qui le porte se refuse encore (3)', () => {
  const d = autour(); for (const x of [undefined, 35]) { d.monde.evenements.length = 0; rendre(d.monde, { type: 'rendre', org: 1, structure: d.CH.id, ...(x === undefined ? {} : { x, y }) }); assert.deepEqual(d.monde.evenements.map(e => [e.type, e.raison]), [['refus', 'cœur']]); } assert.deepEqual(rendues(d), []);
  assert.equal(brancheRendre(d.monde, 1, { structure: d.CH.id, x: 35, y }, []), -1);
});
test('T3-2, 2 : sur de vraies parties, où qu\'on touche une structure, ce qui reste garde son chemin au cœur, et un bras d\'un seul côté se rend comme avant', () => {
  let scinde = 0, avecCoeur = 0, entier = 0, commande = 0;
  for (const [lieu, graine] of [['dedale', 3704], ['contact', 3703], ['carmin', 3702], ['detour', 3703]]) jouerScripte(lieu, { graine, duree: 3600, suivre: P => {
    const m = PA.mondeDe(P); if (m.tic % 900 !== 0 || m.tic === 0) return; const org = m.organismes[1], S = [], n = lireStructures(m, org, S), pas = Int32Array.from(pasDuCoeur(m, org)), W = m.L;
    for (let s = 0; s < n; s++) { const E = [...S[s].cellules.subarray(0, S[s].nCellules)], sans = [], refus = brancheRendre(m, 1, S[s].id, sans) < 0;
      for (const c of [E[0], E[E.length >> 1], E[E.length - 1]]) { const B = [], k = brancheRendre(m, 1, { structure: S[s].id, x: c % W, y: (c - c % W) / W }, B); if (k < 0) { assert.ok(refus && pas[c] <= RAYON_COEUR, `${lieu}, ${S[s].id}`); continue; }
        const b = new Set(B.slice(0, k)); if (!refus && k === sans.length) { assert.deepEqual([...b], sans); entier++; continue; }
        // une structure qui porte le cœur, touchée loin de lui : la commande passe, et prend ce que la recherche a dit
        if (refus && commande++ === 0) { const Q = PA.restaurerPartie(lireLieu(lieu), structuredClone(PA.instantanePartie(P))); PA.evenements(Q); PA.soumettreJoueur(Q, { type: 'rendre', structure: S[s].id, x: c % W, y: (c - c % W) / W }); PA.avancerPartie(Q, 1); assert.deepEqual(PA.evenements(Q).filter(e => e.org === 1 && (e.type === 'retracte' || e.type === 'refus')).map(e => [e.type, e.cellules]), [['retracte', k]], `${lieu} ${m.tic} ${S[s].id}`); }
        if (refus) avecCoeur++; scinde++; assert.ok(b.has(c)); if (!refus) assert.ok(k < sans.length);
        // elle ne se partage que si elle a vraiment un autre côté : sa racine contre le cœur n'en est pas un
        if (!refus) assert.ok(E.some(i => !b.has(i) && pas[i] > RAYON_COEUR), `${lieu} ${m.tic} ${S[s].id} : ${k} cellules sur ${sans.length}, sans autre côté`);
        // tout ce qui reste garde un chemin au cœur
        const R = relies(m, org, b); for (let q = 0; q < org.n; q++) { const i = org.liste[q]; if (!b.has(i) && pas[i] >= 0) assert.ok(R.has(i), `${lieu} ${m.tic} ${S[s].id} : ${i}`); }
      } }
  } });
  assert.ok(scinde >= 5 && commande >= 1 && avecCoeur >= 1 && entier >= 20, JSON.stringify([scinde, avecCoeur, entier]));
});
