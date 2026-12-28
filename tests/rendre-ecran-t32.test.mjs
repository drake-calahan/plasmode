// Lot T3-2 (décision 242 b), l'écran : « toucher un bras derrière le cœur propose de rendre l'arrière seul ». Quand ton cœur a avancé, le Tronc passe des deux côtés de lui : [Rétracter] manquait (ton cœur est
// dans la forme), ou prenait l'avant avec l'arrière. L'écran envoie la cellule touchée avec la forme (rendre.js, coteTouche) ; l'aperçu dit quand un seul côté se rend.
// Mutations qui doivent faire échouer un essai : tools/sondes/mutations-t32.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { avancerPartie, creerPartie, evenements, instantanePartie, mondeDe, prendreTrame, rendreTrame, restaurerPartie, soumettreJoueur } from '../src/jeu/partie.js';
import { avancerFantome, ecrireFantome, lancerFantome } from '../src/jeu/fantome.js';
import { lireStructures } from '../src/logique/structures/api.js';
import { brancheRendre } from '../src/logique/rendre.js';
import { coteDuCoeur, pasDuCoeur, RAYON_COEUR } from '../src/logique/branche.js';
import { AA_CODE, AA_K1, AA_K2, AA_X, AA_Y, COMMANDES, creerLecteur } from '../src/interface/lecteur-trame.js';
import * as B from '../src/interface/branche.js';
import { disposition, modeleHud, texteFantome } from '../src/interface/hud.js';
import { BRAS_NOURRIT, effetRetracter, SUR_TON_COEUR, UN_COTE } from '../src/interface/textes/ordres.js';
import { banc as bancNu, COEUR, resume, TOUT } from './aides/ordres-s2c1.mjs';
import { goutte, segment } from './aides/eveil-trame.mjs';
import { decrireManques, relever } from './aides/lexique.mjs';
import { jouerScripte, lireLieu } from '../tools/automates/scriptes.mjs';

const net = t => (t ?? '').replaceAll('\u00a0', ' '), conforme = t => { const m = relever(net(t)); assert.deepEqual(m, [], decrireManques(t, m)); }, TAILLES = [[1400, 966, 'souris'], [823, 707, 'souris'], [390, 844, 'doigt']];
// ton cœur en (52, 52), un flocon à chaque bout de ton corps : aucun des deux bras n'est mort ; le Tronc passe sous lui
const CORPS = [...segment(28, 52, 49, 52), ...goutte(52, 52), ...segment(55, 52, 76, 52)], TRONC = { numero: 7, t: 'tronc', cellules: segment(30, 52, 74, 52) }, FLOCONS = [28, 76].map((x, numero) => ({ numero, x, y: 52, reste: 200, resteInitial: 200 }));
function banc(o = {}, structures = [TRONC], corps = CORPS) {
  const { largeur = 823, hauteur = 707, genre = 'souris' } = o, b = bancNu({ notions: TOUT, monde: { corps, etrangers: [], structures, epingles: [], gisements: FLOCONS }, largeur, hauteur, genre });
  b.feuille = () => modeleHud({ vue: b.vue, etat: b.etat(), camera: b.camera, disposition: disposition(largeur, hauteur, { j2: true, u1: true }), notions: TOUT }).feuille; b.noms = () => b.feuille().decisions.map(d => d.nom); return b;
}

test('T3-2, 2 : ton cœur est sur ce Tronc ; touché loin de lui, [Rétracter] est là, part avec la cellule touchée, et la feuille dit quel côté ; aux trois tailles', () => {
  for (const [largeur, hauteur, genre] of TAILLES) for (const [x, y] of [[38, 52], [68, 52]]) {
    const b = banc({ largeur, hauteur, genre }); b.clic([x, y]); assert.equal(resume(b), 'feuille structure', `${largeur}`); assert.ok(b.noms().includes('retracter'), `${largeur}, ${x} : ${b.noms()}`);
    assert.ok(b.feuille().pourquoi.includes(UN_COTE), JSON.stringify(b.feuille().pourquoi)); conforme(UN_COTE);
    assert.ok(b.ctl.bouton('retracter')); const [c] = b.lances; assert.deepEqual([c.type, c.x, c.y], ['rendre', x, y]); assert.ok(c.structure !== undefined); assert.ok(b.ctl.bouton('confirmer')); assert.deepEqual(b.soumis, [c]);
  }
});
test('T3-2, 2 : touché contre lui, [Rétracter] n\'est pas là, et la feuille dit où toucher ; à une forme qui n\'a rien plus loin, elle ne le dit pas ; ton cœur parti, [Rétracter] vient', () => {
  // la loupe d'abord (ton cœur et la forme sont sous le doigt) ; puis, touchée sur lui, la puce de la forme
  const ouvrir = cellules => { const b = banc({}, [{ ...TRONC, cellules }]); b.clic([53, 52]); if (resume(b) === 'loupe') b.clic([53, 52]); for (let k = 0; k < 4 && b.etat().feuille?.genre !== 'structure'; k++) b.ctl.bouton('puce'); assert.equal(resume(b), 'feuille structure'); return b; };
  for (const [cellules, dit] of [[segment(30, 52, 74, 52), true], [segment(51, 52, 53, 52), false]]) { const b = ouvrir(cellules); assert.equal(b.noms().includes('retracter'), false); assert.equal(b.feuille().pourquoi.includes(SUR_TON_COEUR), dit); assert.equal(b.ctl.bouton('retracter'), false); assert.deepEqual(b.lances, []); }
  conforme(SUR_TON_COEUR); const b = ouvrir(segment(30, 52, 74, 52)); b.trame({ corps: CORPS, etrangers: [], structures: [TRONC], epingles: [], gisements: FLOCONS, coeurs: [{ ...COEUR, x: 60, y: 52 }] }); assert.ok(b.noms().includes('retracter')); assert.ok(b.ctl.bouton('retracter')); assert.deepEqual([b.lances[0].x, b.lances[0].y], [53, 52]);
});
test('T3-2, 2 : une forme loin du cœur part avec sa cellule touchée, sans un mot de plus ; l\'écran voit le côté comme la règle, sur de vraies parties', () => {
  const b = banc({}, [{ ...TRONC, cellules: segment(58, 52, 74, 52) }]); b.clic([68, 52]); assert.ok(b.noms().includes('retracter')); assert.ok(![UN_COTE, SUR_TON_COEUR].some(t => b.feuille().pourquoi.includes(t))); b.ctl.bouton('retracter'); assert.deepEqual([b.lances[0].x, b.lances[0].y], [68, 52]);
  assert.equal(B.RAYON_COEUR, RAYON_COEUR); let loin = 0, pres = 0;
  for (const [lieu, graine] of [['dedale', 3704], ['contact', 3703], ['detour', 3703]]) jouerScripte(lieu, { graine, duree: 2700, suivre: P => {
    const m = mondeDe(P); if (m.tic % 900 !== 0 || m.tic === 0) return; const t = prendreTrame(P), v = creerLecteur().lire(t.buffer), org = m.organismes[1], pas = Int32Array.from(pasDuCoeur(m, org)); rendreTrame(P, t.buffer);
    for (let q = 0; q < org.n; q += 7) { const i = org.liste[q], x = i % m.L, d = B.loinDuCoeur(v, x, (i - x) / m.L); assert.equal(d, pas[i] > RAYON_COEUR, `${lieu} ${m.tic} : ${i}`); assert.equal(d, coteDuCoeur(m, org, i) !== null); if (d) loin++; else pres++; }
  } });
  assert.ok(loin > 50 && pres >= 1, `${loin}, ${pres}`);
});
// (refondu, décisions 254 b 3 et 257 b, lot T2b-20 : tout aperçu nomme le côté. Forme d'avant : « Rétracter : 26 cellules te rendent 11 S en 18 s, de ce côté de ton cœur », et rien quand la forme n'en avait qu'un)
test('T3-2, 2 : l\'aperçu d\'une forme touchée d\'un côté dit les cellules et le sucre de ce côté, et lequel ; d\'une forme d\'un seul côté, le sien ; le jeu fait ce qu\'il a dit', () => {
  // la même photo : `cible`, une forme qui passe des deux côtés de ton cœur ou le porte ; `simple`, une forme d'un seul côté
  let P = null, cible = null, simple = null; jouerScripte('dedale', { graine: 3704, duree: 3600, suivre: Q => {
    const m = mondeDe(Q); if (P !== null || m.tic % 300 !== 0 || m.tic === 0) return; const org = m.organismes[1], S = [], n = lireStructures(m, org, S); cible = simple = null;
    for (let s = 0; s < n; s++) for (const c of S[s].cellules.subarray(0, S[s].nCellules)) { const q = { structure: S[s].id, x: c % m.L, y: Math.floor(c / m.L) }, k = brancheRendre(m, 1, q, []), sans = brancheRendre(m, 1, S[s].id, []); if (k > 10) { if (k !== sans) cible ??= { ...q, n: k, sans }; else simple ??= { ...q, n: k, sans }; } }
    if (cible !== null && simple !== null) P = restaurerPartie(lireLieu('dedale'), structuredClone(instantanePartie(Q)));
  } }); assert.ok(P, 'un Tronc des deux côtés du cœur, et un d\'un seul');
  const dire = c => { const F = lancerFantome(P, { type: 'rendre', ...c }); avancerFantome(F, 10000); ecrireFantome(P, F); const t = prendreTrame(P); const v = creerLecteur().lire(t.buffer), A = [...v.apercuActe], q = [...v.fantome].filter(b => (b & 2) !== 0).length, l = net(texteFantome(v, { type: 'rendre', ...c })); rendreTrame(P, t.buffer); return { A, q, l }; };
  const { n, sans, ...c } = cible, a = dire(c); assert.deepEqual([a.A[AA_CODE], a.A[AA_X], a.A[AA_K2], a.q], [COMMANDES.rendre, n, 1, n]); assert.match(a.l, new RegExp(`^(Rétracter|Tout ton corps, sauf le cœur) : ${n} cellules( (à |au-|des ).* de ton cœur)?, ${Math.round(a.A[AA_K1] / 1000)} S reviennent dans ton corps en 18 s(\n|$)`)); assert.doesNotMatch(a.l, /Pertes/); for (const c of ['', 'tout', 'gauche', 'droite', 'haut', 'bas', 'deux']) conforme(effetRetracter(n, 12, c));
  const e = dire({ structure: simple.structure, x: simple.x, y: simple.y }); assert.deepEqual([e.A[AA_X], e.A[AA_K2], e.q], [simple.n, 0, simple.n]); assert.doesNotMatch(e.l, /Pertes/); assert.match(e.l, /^Rétracter : .* de ton cœur, .* S reviennent dans ton corps en 18 s(\n|$)/);
  evenements(P); soumettreJoueur(P, { type: 'rendre', ...c }); avancerPartie(P, 1); assert.deepEqual(evenements(P).filter(e => e.type === 'retracte' && e.org === 1).map(e => e.cellules), [n]);
});
// Mesuré sur les 200 parties de la borne (docs/v2/s1/releves/t32-termes.jsonl) : de 125 bras qui mangent, 123 font baisser le Revenu un pouls après la fin de la fonte ; « ton gain baissera » n'est vrai que 115 fois
test('T3-2 : l\'aperçu d\'un bras qui mange prévient que ton Revenu baissera, et il baisse ; d\'un bras qui ne mange rien, il n\'en dit rien', () => {
  let P = null, mangeur = null, autre = null; jouerScripte('dedale', { graine: 3709, duree: 3600, suivre: Q => {
    const m = mondeDe(Q); if (P !== null || m.tic % 300 !== 0 || m.tic === 0) return; const org = m.organismes[1], S = [], n = lireStructures(m, org, S), mange = m.travail.absorbe; mangeur = autre = null;
    for (let s = 0; s < n; s++) for (const c of S[s].cellules.subarray(0, S[s].nCellules)) { const q = { structure: S[s].id, x: c % m.L, y: Math.floor(c / m.L) }, l = []; l.length = Math.max(0, brancheRendre(m, 1, q, l)); if (l.length <= 10) continue; if (l.some(i => mange[i] > 0)) mangeur ??= q; else autre ??= q; }
    if (mangeur !== null && autre !== null) P = structuredClone(instantanePartie(Q));
  } }); assert.ok(P, 'un bras qui mange, et un qui ne mange rien');
  const neuve = () => restaurerPartie(lireLieu('dedale'), structuredClone(P)), revenu = p => mondeDe(p).organismes[1].etat.cumul.extrait[0];
  // l'aperçu lit ce que le bras a mangé au dernier tic : un tic joué après la reprise
  const dire = c => { const p = neuve(); avancerPartie(p, 1); const F = lancerFantome(p, { type: 'rendre', ...c }); avancerFantome(F, 10000); ecrireFantome(p, F); const t = prendreTrame(p), v = creerLecteur().lire(t.buffer), r = [v.apercuActe[AA_Y], net(texteFantome(v, { type: 'rendre', ...c })).split('\n')]; rendreTrame(p, t.buffer); return r; };
  const a = dire(mangeur), b = dire(autre); assert.equal(net(BRAS_NOURRIT), 'Ce bras te nourrit : ton Revenu baissera.'); conforme(BRAS_NOURRIT);
  assert.equal(a[0], 1); assert.match(a[1][0], /^Rétracter : /); assert.equal(a[1][1], net(BRAS_NOURRIT)); assert.equal(b[0], 0); assert.ok(!b[1].includes(net(BRAS_NOURRIT)), b[1].join(' | '));
  const jouer = c => { const p = neuve(); avancerPartie(p, 1); if (c !== null) soumettreJoueur(p, { type: 'rendre', ...c }); avancerPartie(p, 180); const r = revenu(p); avancerPartie(p, 60); return revenu(p) - r; }; assert.ok(jouer(mangeur) < jouer(null) - 0.5, `${jouer(mangeur)}, ${jouer(null)}`);
});
