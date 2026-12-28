// Lot T3-3, 1 (décision 242 b) : ce que rendre un bras change ensuite, en nombre. L'aperçu de [Rétracter] dit sa première ligne au bout d'un pouls, comme avant ; il continue 24 s derrière elle, avec l'ordre puis
// sans lui, et sa seconde ligne dit alors « Ensuite : 7 S de moins par pouls, ce bras mangeait. » (docs/v2/s1/lot-t3-3.md). Perdre son seul bras nourricier sans le savoir est un vrai piège.
// Mutations qui doivent faire échouer un essai : tools/sondes/mutations-t33.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { avancerPartie, instantanePartie, mondeDe, prendreTrame, rendreTrame, restaurerPartie, soumettreJoueur } from '../src/jeu/partie.js';
import { annulerFantome, avancerFantome, ecrireFantome, FANTOME, lancerFantome } from '../src/jeu/fantome.js';
import { lireStructures } from '../src/logique/structures/api.js';
import { brancheRendre } from '../src/logique/rendre.js';
import { RENDRE_MANGE, RENDRE_SU } from '../src/logique/trame-format.js';
import { AA_CODE, AA_COUT, AA_K1, AA_X, AA_Y, COMMANDES, creerLecteur } from '../src/interface/lecteur-trame.js';
import { texteFantome } from '../src/interface/hud.js';
import { apresRendu, BRAS_NOURRIT } from '../src/interface/textes/ordres.js';
import { decrireManques, relever } from './aides/lexique.mjs';
import { jouerScripte, lireLieu } from '../tools/automates/scriptes.mjs';

const net = t => (t ?? '').replaceAll('\u00a0', ' '), conforme = t => { const m = relever(net(t)); assert.deepEqual(m, [], decrireManques(t, m)); };
// une vraie partie du dédale, et les bras que l'écran peut y toucher : un par forme, avec ce qu'il mange
function photo(graine, voulu, apres = 0) {
  let r = null; jouerScripte('dedale', { graine, duree: 3600, suivre: Q => {
    const m = mondeDe(Q); if (r !== null || m.tic % 300 !== 0 || m.tic === 0 || m.tic < apres) return; const org = m.organismes[1], S = [], n = lireStructures(m, org, S), bras = [];
    for (let s = 0; s < n; s++) { const c = S[s].cellules[Math.floor(S[s].nCellules / 2)], q = { type: 'rendre', structure: S[s].id, x: c % m.L, y: Math.floor(c / m.L) }, l = []; l.length = Math.max(0, brancheRendre(m, 1, q, l)); if (l.length > 10) bras.push({ q, mange: l.some(i => m.travail.absorbe[i] > 0) }); }
    if (voulu(bras)) r = { photo: structuredClone(instantanePartie(Q)), bras };
  } }); assert.ok(r, `aucun instant voulu dans la partie ${graine}`); return r;
}
const neuve = ph => { const p = restaurerPartie(lireLieu('dedale'), structuredClone(ph)); avancerPartie(p, 1); return p; };   // (un tic : l'aperçu lit ce que le bras a mangé au dernier)
const lire = (p, F, c) => { ecrireFantome(p, F); const t = prendreTrame(p), v = creerLecteur().lire(t.buffer), r = { A: [...v.apercuActe], l: net(texteFantome(v, c)).split('\n'), addition: [...v.additionFantome], bits: [...v.fantome] }; rendreTrame(p, t.buffer); return r; };
const finir = F => { let n = 0; while (F.suite) { avancerFantome(F, 1000); n++; assert.ok(n < 100, 'la suite finit'); } };
// ce que le jeu rend vraiment : le gain d'un pouls, les quatre termes, une fois le bras fondu
const termes = p => { const o = mondeDe(p).organismes[1], u = o.etat.cumul, x = o.etatJ2.contact; return u.extrait[0] - u.entretien[0] - u.pompe[0] - u.pertes[0] - u.faim[0] - u.perissable[0] - u.tropPlein[0] - u.gaspille[0] - u.detritus[0] + x.recu[0] - x.cede[0] - u.depense[0]; };
const pouls = (ph, c, apres = 180) => { const p = neuve(ph); if (c !== null) soumettreJoueur(p, c); avancerPartie(p, apres); const a = termes(p); avancerPartie(p, 60); return termes(p) - a; };
/** Le premier pouls, 180 tics au moins, où plus rien de ce bras ne fond dans le vrai jeu. */
const fonte = (ph, c) => { const p = neuve(ph), m = mondeDe(p); soumettreJoueur(p, c); avancerPartie(p, 180); let t = 180; for (; m.rendue.some((v, i) => v !== 0 && m.proprio[i] === 1) && t < 360; t += 60) avancerPartie(p, 60); return t; };

// (décision 257 b, lot T2b-20 : la première ligne dit aussi de quel côté de ton cœur, et où va le S. Forme d'avant : « Rétracter : 26 cellules te rendent 11 S en 18 s »)
test('T3-3, 1 : la première ligne vient au bout du pouls, comme avant, avec « ton Revenu baissera » ; puis le nombre, qui est celui que le jeu rend ; ni les cellules montrées ni l\'addition ne bougent', () => {
  // le second instant : un bras plus épais, qui fond en quatre pouls et non trois ; compté au tic 180, sa chair brûlait encore, et le nombre était faux
  let dits = 0; for (const [apres, fondu] of [[0, 180], [1500, 240]]) { const { photo: ph, bras } = photo(3741, l => l.some(b => b.mange), apres); assert.ok(bras.some(b => b.mange && fonte(ph, b.q) === fondu), `un bras qui fond en ${fondu} tics`);
  for (const { q } of bras.filter(b => b.mange)) {
    const p = neuve(ph), F = lancerFantome(p, q); while (!F.fini) avancerFantome(F, 1000); assert.equal(F.joues, FANTOME.tics); assert.equal(F.suite, true);
    const a = lire(p, F, q); assert.equal(a.A[AA_CODE], COMMANDES.rendre); assert.equal(a.A[AA_Y], RENDRE_MANGE); assert.equal(a.A[AA_COUT], 0); assert.match(a.l[0], /^(Rétracter|Tout ton corps, sauf le cœur) : \d+ cellules.*, \d+ S reviennent dans ton corps en 18 s$/); /* (refondu, 257 b et 254 c 4 ; forme d'avant : « 44 cellules te rendent 32 S en 18 s ») */ assert.equal(a.l[1], net(BRAS_NOURRIT));
    finir(F); const b = lire(p, F, q); assert.equal(b.A[AA_Y], RENDRE_MANGE | RENDRE_SU); assert.deepEqual([b.A[AA_X], b.A[AA_K1]], [a.A[AA_X], a.A[AA_K1]]); assert.equal(b.l[0], a.l[0]); assert.deepEqual(b.addition, a.addition); assert.deepEqual(b.bits, a.bits);
    const t = fonte(ph, q), vrai = pouls(ph, q, t) - pouls(ph, null, t), n = -b.A[AA_COUT] / 1000; assert.ok(Math.abs(-n - vrai) < 0.01, `${-n} dit, ${vrai} rendu`);
    if (Math.round(n) >= 1) { dits++; assert.equal(b.l[1], `Ensuite : ${Math.round(n)} S de moins par pouls, ce bras mangeait.`); } else assert.equal(b.l.length, 1, b.l.join(' | '));
    assert.equal(mondeDe(p).tic, mondeDe(neuve(ph)).tic);
  } }
  assert.ok(dits > 0, 'un bras au moins coûte quelque chose');
});
test('T3-3, 1 : la ligne, bord par bord : ce qui se dit avant de savoir, un bras qui coûte, un bras qui ne rapporte rien, un bras qui ne mange pas mais qui coûte', () => {
  const vue = (y, cout) => ({ tic: 0, N: 0, proprio: [], fantome: [], additionFantome: new Float32Array(8), pause: [0, 2, 1000, COMMANDES.rendre], apercuActe: Int32Array.of(COMMANDES.rendre, -1, 18000, 22, 0, y, cout, 0) });
  const dit = (y, cout) => net(texteFantome(vue(y, cout), { type: 'rendre', structure: 'x' })).split('\n').slice(1);
  assert.deepEqual(dit(0, 0), []); assert.deepEqual(dit(RENDRE_MANGE, 0), [net(BRAS_NOURRIT)]);
  const M = RENDRE_MANGE | RENDRE_SU; assert.deepEqual(dit(M, -7200), ['Ensuite : 7 S de moins par pouls, ce bras mangeait.']); assert.deepEqual(dit(M, -500), ['Ensuite : 1 S de moins par pouls, ce bras mangeait.']);
  assert.deepEqual(dit(M, -499), []); assert.deepEqual(dit(M, 0), []); assert.deepEqual(dit(M, 5000), []);
  assert.deepEqual(dit(RENDRE_SU, -3400), ['Ensuite : 3 S de moins par pouls.']); assert.deepEqual(dit(RENDRE_SU, 0), []); assert.deepEqual(dit(RENDRE_SU, 4000), []);
  conforme(apresRendu(7, true)); conforme(apresRendu(3, false));
});
test('T3-3, 1 : l\'aperçu annulé, refusé ou remplacé n\'a pas de suite ; budget par budget, la suite tient dans l\'image et rend le même nombre', () => {
  const { photo: ph, bras } = photo(3741, l => l.some(b => b.mange)), q = bras.find(b => b.mange).q, p = neuve(ph);
  let F = lancerFantome(p, q); while (!F.fini) avancerFantome(F, 1000); finir(F); const cout = lire(p, F, q).A[AA_COUT];
  F = lancerFantome(p, q); while (!F.fini) avancerFantome(F, 0); let images = 0; while (F.suite) { avancerFantome(F, 0); images++; } assert.equal(images, fonte(ph, q) + fonte(ph, q) + 60, 'un tic par image, au plus petit budget'); assert.equal(lire(p, F, q).A[AA_COUT], cout);
  F = lancerFantome(p, q); while (!F.fini) avancerFantome(F, 1000); for (let k = 0; k < 200; k++) avancerFantome(F, 0); annulerFantome(F); assert.equal(F.suite, false);
  F = lancerFantome(p, { type: 'rendre', structure: 'rien99' }); while (!F.fini) avancerFantome(F, 1000); assert.equal(F.suite, false); assert.equal(lire(p, F, q).A[AA_COUT], 0);
  F = lancerFantome(p, q); while (!F.fini) avancerFantome(F, 1000); assert.deepEqual([lire(p, F, q).A[AA_Y], lire(p, F, q).A[AA_COUT]], [RENDRE_MANGE, 0], 'un aperçu neuf ne garde pas le nombre d\'avant');
});
