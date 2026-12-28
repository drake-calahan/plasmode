// Tâche T2b-25 (docs/v2/s1/lot-t2b-20.md, § 16) : les fumées de ses sondes, et ses bornes relues dans ses relevés.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { mesurer, resumer } from '../tools/sondes/sol-260.mjs';

const racine = fileURLToPath(new URL('..', import.meta.url)), noeud = args => spawnSync(process.execPath, args, { cwd: racine, encoding: 'utf8' });
const releve = nom => readFileSync(new URL(`../docs/v2/s1/releves/${nom}.jsonl`, import.meta.url), 'utf8').trim().split('\n').map(x => JSON.parse(x)), COMPTES = { S: 12, B: 16, C: 15, G: 7 }, REGLES = ['avant b340e27b', 'apres'];
// les comptes d'une règle, sur les lignes que `f` garde : n, coups, et l'Appel des fiches (le mot après « : »)
const total = (regle, f) => { const c = { n: 0, coups: [0, 0, 0, 0], porte: {} }; for (const l of releve('t2b25-sol')) if (l.regle === regle && f(l)) { c.n += l.n; l.coups.forEach((n, i) => { c.coups[i] += n; }); for (const [k, n] of Object.entries(l.porte)) { const m = k.split(' : ')[1]; c.porte[m] = (c.porte[m] ?? 0) + n; } } return c; };

test('fumée : tools/sondes/mutations-t2b25.mjs porte le sol (S), le bouton (B), le contrôle (C) et la goutte (G) ; chaque motif une fois, chaque texte muté se lit ; le relevé les donne toutes prises', () => {
  const r = noeud(['tools/sondes/mutations-t2b25.mjs', racine, '--verifier', '--json']); assert.equal(r.status, 0, r.stdout + r.stderr);
  const l = r.stdout.trim().split('\n').map(x => JSON.parse(x)), ids = l.map(m => m.id), par = {}; for (const id of ids) par[id[0]] = (par[id[0]] ?? 0) + 1;
  assert.deepEqual(par, COMPTES); assert.equal(new Set(ids).size, ids.length); assert.ok(l.every(m => m.motifs === 1 && m.compile === true), JSON.stringify(l.filter(m => m.motifs !== 1 || !m.compile)));
  assert.equal(noeud(['tools/sondes/mutations-t2b25.mjs', racine]).status, 2, 'le dépôt lui-même est refusé');
  const R = releve('t2b25-mutations'); assert.deepEqual(R.filter(m => m.prise !== true).map(m => m.id), [], 'aucune ne survit'); assert.deepEqual(new Set(R.map(m => m.id)), new Set(ids));
});
test('fumée : sol-260.mjs lit l\'Appel de la fiche ouverte et le presse ; --lieux touche le sol à côté de ton cœur et d\'un site', () => {
  const s = resumer([mesurer('assaut', 4461, { fin: 1800, pas: 200, ecarts: [0], corps: true })]); let ici = 0;
  for (const [k, q] of Object.entries(s)) { assert.equal(q.coups.reduce((x, y) => x + y, 0), q.n, k); for (const [m, n] of Object.entries(q.porte)) { assert.match(m, / : (ici|flocon|gris)$/, `${k} : ${m}`); if (m.endsWith('ici')) ici += n; } } assert.ok(ici > 0);
  const l = resumer([mesurer(null, 4464, { lieu: 'carmin', fin: 1200, pas: 200, ecarts: [0], lieux: true })]); for (const g of ['coeur', 'site']) assert.ok(Object.keys(l).some(k => k.startsWith(`${g} `)), JSON.stringify(Object.keys(l)));
});
test('la borne : à 390, un doigt exact sur le sol à 4 à 12 px d\'une forme, 935 cases : avant, 902 Appels perdus, aucune fiche n\'avait de bouton ; maintenant, chaque fiche l\'a, et rien ne part de plus au premier toucher', () => {
  const [avant, apres] = REGLES.map(r => total(r, l => l.a_cote === 'corps' && l.pres === 'forme' && (l.a === 4 || l.a === 8) && l.largeur === 390 && l.ecart === 0));
  assert.deepEqual([avant.n, avant.coups[0], avant.porte.ici ?? 0], [935, 902, 0]); assert.equal(apres.n, 935); assert.equal(apres.porte.non ?? 0, 0); assert.equal(apres.porte.loin ?? 0, 0);
  assert.equal(apres.coups[1], avant.coups[1], 'en un toucher, ni plus ni moins'); assert.equal(apres.coups[0], (apres.porte.gris ?? 0) + (apres.porte.flocon ?? 0), 'ce qui ne part pas là : aucun Appel libre, ou un flocon à l\'aimant, que le bouton nomme'); assert.ok(apres.coups[2] >= 750, `${apres.coups[2]}`);
});
test('partout, aux trois tailles : un doigt exact sur le sol n\'ouvre plus de fiche sans son Appel, ni n\'envoie un Appel de plus au premier toucher ; à côté de ton cœur, d\'un site, d\'un organe et d\'une colonie aussi', () => {
  for (const a of ['corps', 'lieux']) for (const largeur of [390, 360, 412]) {
    const [avant, apres] = REGLES.map(r => total(r, l => l.a_cote === a && l.largeur === largeur && l.ecart === 0)), m = `${a}, ${largeur}`; assert.equal(apres.n, avant.n, m); assert.ok(apres.n > 1000, m);
    assert.deepEqual([apres.porte.non ?? 0, apres.porte.loin ?? 0], [0, 0], m); assert.ok(avant.porte.non > 500, m); assert.equal(apres.coups[1], avant.coups[1], m); assert.ok(apres.coups[2] > avant.coups[2] + 500, m);
  }
  // à côté d'une colonie, l'Appel part du doigt : avant, trois fois sur quatre à plus de trois cases
  const c = total('apres', l => l.pres === 'colonie' && l.a < 14 && l.ecart === 0); assert.ok(c.porte.ici > 0);
  // à 4 px près, un Appel parti au premier toucher : autant qu'avant
  for (const a of ['corps', 'lieux']) { const [v, w] = REGLES.map(r => total(r, l => l.a_cote === a && l.ecart === 4)); assert.equal(w.coups[1], v.coups[1], `${a}, 4 px`); }
});
test('la table des fiches, sur la vraie page, aux trois téléphones : chaque bouton se voit à l\'ouverture, celui de l\'Appel compris, et rien ne couvre l\'endroit marqué', () => {
  const F = releve('t2b25-fiches'); assert.equal(F.length, 6); for (const f of F) { assert.ok(f.boutons >= 100, JSON.stringify(f)); assert.equal(f.vus, f.boutons, JSON.stringify(f)); assert.equal(f.pause, f.fiches, JSON.stringify(f)); assert.ok(f.marques >= 50); assert.equal(f.pointes, f.marques, JSON.stringify(f)); assert.ok(f.tetes >= 0.9 * f.marques, JSON.stringify(f)); }   // la tête de la goutte passe parfois sous le panneau du haut, quand le doigt a touché juste au-dessous
});
