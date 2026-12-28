// Décision 218 du J3 (cahier, § 0.100), lot T2b-10, côté trame : tant que son cœur est en vue, la trame porte ce qui le nourrit. Champ 57 : `repas`, par cellule, le pas vers le
// cœur le long du plus court chemin de chaque flocon qui le nourrit (4 bits : ce qui est ; 4 bits : ce qui resterait après la coupe de l'aperçu) ; `repasFlocons`, ces flocons ;
// `repasPhrase`, ce que l'aperçu de la Lame annonce. Écrit par la règle : l'écran ne devine rien. Hors de ces chemins, rien de caché ne change la trame (217-2).
// Mutations qui doivent faire échouer un essai : tools/sondes/mutations-t2b10.mjs.
import './aides/contact-avant-253.mjs';   // (décision 253 a) ses parties se rejouent sur le lieu où elles ont été vues ; à importer en premier
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as F from '../src/logique/trame-format.js';
import { creerMonde } from '../src/logique/monde.js';
import { installerRegles } from '../src/logique/regles.js';
import { creerCorps, naitre } from '../src/logique/corps.js';
import { placerCoeur, composerCorps } from '../src/logique/coeur.js';
import { poserGisement } from '../src/logique/sol.js';
import { installerLieu } from '../src/logique/lieux/regle.js';
import { creerEcrivain, ecrireTrame } from '../src/logique/trame.js';
import { creerLecteur } from '../src/interface/lecteur-trame.js';
import { vivresDuCoeur } from '../src/logique/traiter.js';
import { creerPartie, avancerPartie, mondeDe, prendreTrame, rendreTrame, empreintePartie, republierTrame } from '../src/jeu/partie.js';
import { lancerFantome, ecrireFantome, annulerFantome } from '../src/jeu/fantome.js';
import { fabriquerTrame } from './aides/fabrique-trame.mjs';
import { finir } from './aides/duel.mjs';
import { segment } from './aides/eveil-trame.mjs';
import { lireLieu } from '../tools/automates/scriptes.mjs';
import { creerHud } from '../src/interface/hud.js';
import { creerEcranJ2 } from '../src/interface/ecran-j2.js';
import { COULEURS_FILET } from '../src/interface/filet-coeur.js';
import { creerDocument, role } from './aides/dom.mjs';
import { cameraDe } from './aides/signes-206.mjs';

const OBJECTIF = { type: 'rivale', souche: 2, siege: 'sansBreche', breche: { x0: 28, y0: 1, x1: 28, y1: 2 } }, AZUR = 2;
const RIEN = [[-1, -1, -1], [-1, -1, -1], [-1, -1, -1], [-1, -1, -1], [-1, -1, -1], [-1, -1, -1], [-1, -1, -1], [-1, -1, -1]];

/** Azur : `corps`, ses cellules [x, y], la première porte son cœur ; `flocons` : [x, y, rayon, S par cellule] ; le joueur loin d'elle ; `vues` : ce que le joueur a révélé (les
 * cellules d'Azur dont il voit la case) ; `murs`. */
function scene({ corps, flocons, vues = corps, murs = [], conduite = 1 }) {
  const monde = creerMonde({ largeur: 120, hauteur: 60, graine: 1, notions: ['appel', 'coupe', 'morsure'] });
  installerRegles(monde, { structures: false });
  monde.etat.acte = 1;
  const joueur = creerCorps(monde, { nom: 'joueur', joueur: true }), azur = creerCorps(monde, { nom: 'azur' }), L = monde.L, ix = (x, y) => y * L + x;
  azur.etatJ2.souche = 2; azur.etatJ2.rivale = true;
  for (const [x, y] of murs) monde.mur[ix(x, y)] = 1;
  for (const [x, y, rayon, quantite] of flocons) poserGisement(monde, { k: 0, x, y, rayon, quantite, richesse: 1.5 });
  for (const [x, y] of corps) naitre(monde, azur, ix(x, y), 1);
  for (let y = 48; y <= 52; y++) for (let x = 4; x <= 8; x++) naitre(monde, joueur, ix(x, y), 1);
  placerCoeur(monde, azur, ix(...corps[0])); placerCoeur(monde, joueur, ix(6, 50));
  installerLieu(monde, { nom: 'contact', fin: 7200, objectif: OBJECTIF });
  if (conduite !== null) monde.etatJ2.lieu.conduite = conduite;
  monde.tic = 9; composerCorps(monde);
  joueur.revele.fill(0); for (const [x, y] of vues) joueur.revele[ix(x, y)] = 1;
  return { monde, joueur, azur, L, ix };
}
const vue = s => { const tampon = new ArrayBuffer(F.tailleTrame(s.monde.L, s.monde.H)), E = creerEcrivain(s.monde, [tampon]); ecrireTrame(E, 0); return creerLecteur().lire(tampon); };
const flocons = v => Array.from({ length: F.RF_LIGNES }, (_, r) => Array.from(v.repasFlocons.subarray(F.RF_LARGEUR * r, F.RF_LARGEUR * (r + 1))));
/** Le chemin depuis la cellule i, pas à pas, jusqu'au cœur ; `decale` : 0, ce qui est ; RP_RESTE, ce qui resterait. */
function suivre(v, i, decale = 0) {
  const l = [i]; for (let k = 0; k < v.N; k++) { const p = (v.repas[i] >> decale) & F.RP_MASQUE; if (p === F.RP_COEUR) return l; assert.ok(p >= 1 && p <= 8, `case ${i} : ${p}`); i += F.PAS_X[p - 1] + v.W * F.PAS_Y[p - 1]; l.push(i); }
  throw new Error('chemin sans fin');
}
const cases = (v, decale = 0) => { const l = []; for (let i = 0; i < v.N; i++) if (((v.repas[i] >> decale) & F.RP_MASQUE) !== 0) l.push([i % v.W, (i / v.W) | 0]); return l; };
const triees = l => l.map(String).sort();

// le cœur en (30, 20) ; un bras vers la droite jusqu'au flocon 1, (44, 20) ; un autre vers le bas jusqu'au flocon 2, (30, 34) ; une branche morte vers le haut
const DROITE = segment(31, 20, 44, 20), BAS = segment(30, 21, 30, 34), MORTE = segment(30, 19, 30, 8), CORPS = [[30, 20], ...DROITE, ...BAS, ...MORTE], DEUX = [[44, 20, 1, 10], [30, 34, 1, 10]];

test('218, trame : le champ 57 suit le champ 60 ; N + 100 octets de plus ; colonnes nommées ; fabrique puis lecteur ; docs/v2/trame.md le dit', () => {
  for (const [W, H] of [[2, 2], [104, 104], [120, 90]]) {
    // refondu à la décision 266 (c) (lot T2b-22 : le champ 63 suit le champ 61 ; la trame fait 80·N + 20 324 octets) ; forme d'avant : « c = d.champs.at(-2) », et 80·N + 20 208 octets
    const d = F.disposition(W, H), N = W * H, c = d.champs.at(-3);
    assert.deepEqual([c.numero, c.nom, c.titre, c.decalage, c.longueur], [57, 'repas', 'Ce qui nourrit son cœur', 79 * N + 20012, N + 100]);
    assert.deepEqual(c.parties.map(p => [p.nom, p.type, p.lignes, p.largeur]), [['repas', 'Uint8', N, 1], ['repasFlocons', 'Int32', 8, 3], ['repasPhrase', 'Int32', 1, 1]]);
    assert.equal(F.tailleTrame(W, H), 80 * N + 20324); assert.equal(d.taille, 80 * N + 20324);
  }
  assert.deepEqual([F.RP_COEUR, F.RP_MASQUE, F.RP_RESTE, F.RF_NUMERO, F.RF_CELLULE, F.RF_APRES, F.RF_LARGEUR, F.RF_LIGNES], [9, 15, 4, 0, 1, 2, 3, 8]);
  assert.deepEqual({ ...F.PHRASES_LAME }, { rien: 0, plus: 1, encore: 2, pasVu: 3, dejaPlus: 4 });
  const v = creerLecteur().lire(fabriquerTrame({ W: 10, H: 6, tic: 5, s1: { repas: { 7: 9, 8: 2 }, repasFlocons: [[3, 8, -1]], repasPhrase: 2 } }));
  assert.deepEqual([v.repas[7], v.repas[8], v.repas[9], v.repasPhrase[0]], [9, 2, 0, 2]); assert.deepEqual(flocons(v), [[3, 8, -1], ...RIEN.slice(1)]);
  assert.deepEqual(flocons(creerLecteur().lire(fabriquerTrame({ W: 10, H: 6, tic: 5 }))), RIEN, 'sans description : rien ne le nourrit');
  const doc = readFileSync(new URL('../docs/v2/trame.md', import.meta.url), 'utf8'); for (const mot of ['`repas`', '`repasFlocons`', '`repasPhrase`', '80·N + 20 324 octets']) assert.ok(doc.includes(mot), `trame.md dit ${mot}`);
});

test('218 (a) : son cœur vu, chaque flocon qui le nourrit et le plus court chemin de l\'un à l\'autre, même sous la pénombre ; ni largeur, ni branche morte, ni pointe', () => {
  // le bras de droite fait trois cellules de large, et rien n'en est vu : seul le cœur l'est
  const large = [...CORPS, ...segment(32, 19, 40, 19), ...segment(32, 21, 40, 21)], s = scene({ corps: large, flocons: DEUX, vues: [[30, 20]] }), v = vue(s), { ix } = s;
  assert.deepEqual(flocons(v), [[1, ix(43, 20), -1], [2, ix(30, 33), -1], ...RIEN.slice(2)], 'la première cellule de chacun, depuis le cœur');
  assert.deepEqual(suivre(v, ix(43, 20)), segment(43, 20, 30, 20).map(([x, y]) => ix(x, y))); assert.equal(suivre(v, ix(30, 33)).length, 14);
  assert.deepEqual(triees(cases(v)), triees([...segment(30, 20, 43, 20), ...segment(30, 21, 30, 33)]), 'rien d\'autre');
  assert.deepEqual([cases(v, F.RP_RESTE), v.repasPhrase[0]], [[], F.PHRASES_LAME.rien], 'l\'aperçu : rien hors de lui');
  // un flocon vide ne nourrit pas ; c'est le compte même de la règle (vivresDuCoeur)
  for (let i = 0; i < s.monde.N; i++) if (s.monde.gisement[i] === 1) s.monde.reserve[0][i] = 0;
  const w = vue(s), sortie = new Int32Array(2); vivresDuCoeur(s.monde, s.azur, ix(30, 20), sortie); assert.equal(sortie[1], 2); assert.deepEqual(flocons(w), [[2, ix(30, 33), -1], ...RIEN.slice(1)]); assert.equal(cases(w).length, 14);
  // affamé : rien
  s.monde.reserve[0].fill(0); const z = vue(s); assert.deepEqual([flocons(z), cases(z)], [RIEN, []]);
});

test('218 (a), 217-2 : son cœur hors de ta vue, rien n\'en paraît, quoi qu\'il mange et quoi que tu voies d\'autre d\'elle', () => {
  for (const f of [DEUX, [], [[30, 20, 2, 50]]]) {
    const v = vue(scene({ corps: CORPS, flocons: f, vues: CORPS.slice(1) }));
    assert.deepEqual([flocons(v), cases(v), v.repasPhrase[0]], [RIEN, [], 0]);
  }
  // hors de l'objectif rivale sous la donnée `conduite: 1`, de même
  assert.deepEqual(cases(vue(scene({ corps: CORPS, flocons: DEUX, conduite: null }))), []);
});

test('217-2 : deux mondes qui ne diffèrent que par des cellules cachées hors des chemins nourriciers donnent le même champ 57', () => {
  const ici = [[30, 20]], a = vue(scene({ corps: CORPS, flocons: DEUX, vues: ici }));
  for (const plus of [segment(29, 20, 12, 20), segment(31, 19, 40, 10), segment(31, 21, 43, 21), segment(29, 21, 29, 33), segment(45, 20, 60, 20), [...segment(31, 19, 42, 19), ...segment(31, 21, 42, 21)]]) {
    const b = vue(scene({ corps: [...CORPS, ...plus], flocons: DEUX, vues: ici }));
    assert.deepEqual(Buffer.from(b.repas), Buffer.from(a.repas), String(plus[0])); assert.deepEqual(flocons(b), flocons(a));
  }
});

test('217-2, à l\'image : les deux mêmes mondes, la même image de la carte, la Lame armée, sur l\'Objectif et la première fois ; son cœur caché, la même qu\'il mange ou non', () => {
  const document = creerDocument(), controle = { bouton: () => true, etat: () => ({}) }, d = { j2: true, u1: true }, hud = creerHud({ document, racine: document.body, controle }), ecran = creerEcranJ2({ document, hud: hud.racine, controle });
  hud.disposer(1400, 966, d); ecran.disposer(1400, 966, d);
  const image = (v, etat, premiere = false) => {
    const J2 = role(hud.racine, 'couches-j2').getContext('2d'), camera = cameraDe(v); camera.cx = 36; camera.cy = 24; J2.appels.length = 0;
    ecran.image({ boutons: { pouls: false, lame: false, lameArmee: false }, menace: null, feuille: null, pouls: null, fantome: null, pioche: null }, v, camera, { lentille: 0, lame: false, fantome: null, ...etat }, { premiere });
    return JSON.stringify(J2.appels);
  };
  const toutes = v => [image(v, { lame: true }), image(v, { surObjectif: true }), image(v, {}, true), image(v, {})];
  const a = toutes(vue(scene({ corps: CORPS, flocons: DEUX, vues: [[30, 20]] }))); assert.ok(a[0].includes(COULEURS_FILET.pale), 'le filet est bien là'); assert.equal(a[3].includes(COULEURS_FILET.pale), false);
  for (const plus of [segment(29, 20, 12, 20), segment(31, 19, 40, 10), segment(31, 21, 43, 21), [...segment(31, 19, 42, 19), ...segment(31, 21, 42, 21)]]) assert.deepEqual(toutes(vue(scene({ corps: [...CORPS, ...plus], flocons: DEUX, vues: [[30, 20]] }))), a, String(plus[0]));
  const cache = f => toutes(vue(scene({ corps: CORPS, flocons: f, vues: [[30, 24]] }))), sans = cache([]); assert.deepEqual(cache(DEUX), sans, 'son cœur caché'); assert.equal(sans.some(i => i.includes(COULEURS_FILET.pale) || i.includes(COULEURS_FILET.trait)), false);
});

test('218 : le chemin est celui du corps, un pas à la fois : une diagonale fermée par un mur ou par un autre ne passe pas', () => {
  // un coude en diagonale de (33, 20) à (34, 21) ; le mur en (34, 20) le ferme : le chemin passe par (33, 21), un pas de plus (un mur en (32, 21) lui ôte un raccourci)
  const corps = [[30, 20], ...segment(31, 20, 33, 20), [33, 21], ...segment(34, 21, 44, 21)], f = [[44, 21, 1, 10]];
  const libre = scene({ corps, flocons: f, murs: [[32, 21]] }), mur = scene({ corps, flocons: f, murs: [[32, 21], [34, 20]] });
  const n = s => suivre(vue(s), s.ix(43, 21)).length; assert.equal(n(libre), 14); assert.equal(n(mur), 15);
  assert.ok(suivre(vue(mur), mur.ix(43, 21)).includes(mur.ix(33, 21)));
  // un cœur posé sur son flocon : une seule case, la sienne
  const v = vue(scene({ corps: CORPS, flocons: [[30, 20, 1, 10]] })); assert.deepEqual([cases(v), flocons(v)[0]], [[[30, 20]], [1, 20 * 120 + 30, -1]]);
});

// ---------------------------------------------------------------- l'aperçu de la Lame

/** Premier contact joué `t` tics sans ordre ; `vides` : les flocons vidés ensuite ; le joueur voit `voit(i, coeur, m)` ; une cellule du joueur près de chaque trait essayé le fait accepter (la règle des deux cellules). */
function contact(t, voit, vides = []) {
  const P = creerPartie(lireLieu('contact'), { graine: 1 }), m = mondeDe(P); avancerPartie(P, t, { auDela: true });
  const o = m.organismes[AZUR], coeur = o.etat.coeurs[0].cellule, r = m.organismes[1].revele; r.fill(0); for (let i = 0; i < m.N; i++) r[i] = voit(i, coeur, m) ? 1 : 0;
  for (let i = 0; i < m.N; i++) if (vides.includes(m.gisement[i])) m.reserve[0][i] = 0;
  republierTrame(P);
  return { P, m, coeur, lecteur: creerLecteur() };
}
const lue = (s, lit) => { const t = prendreTrame(s.P), v = lit(s.lecteur.lire(t.buffer)); rendreTrame(s.P, t.buffer); return v; };
/** L'aperçu d'une coupe en travers de la cellule (x, y), `droit` : le trait est horizontal ; `lit` lit la trame de l'aperçu ; une cellule du joueur est posée à côté, au plus près. `trait` : un autre trait, qui passe par là. */
function apercu(s, x, y, droit, lit, trait = null) {
  const { m, P } = s, L = m.L, O = m.organismes[1];
  let pose = -1; for (let r = 1; r <= 2 && pose < 0; r++) for (let v = -r; v <= r && pose < 0; v++) for (let u = -r; u <= r && pose < 0; u++) { const j = (y + v) * L + x + u; if (m.proprio[j] === 0 && m.mur[j] === 0) pose = j; }
  assert.ok(pose >= 0, 'une case libre près du trait'); const vues = O.revele.slice(); naitre(m, O, pose, 1); O.revele.set(vues);   // (une naissance révèle autour d'elle : ce qui était caché le reste)
  const c = trait ?? { type: 'couper', x0: droit ? x - 2 : x, y0: droit ? y : y - 2, x1: droit ? x + 2 : x, y1: droit ? y : y + 2, cible: AZUR };
  // (décision 224 a : la Lame s'arrête à la portée ; tout ce trait-là est chez le joueur, il coupe en entier. Forme d'avant : la cellule posée suffisait)
  for (let n = 40, k = 0; k <= n; k++) m.territoire[Math.round(c.y0 + (c.y1 - c.y0) * k / n) * L + Math.round(c.x0 + (c.x1 - c.x0) * k / n)] = 1;
  const avant = empreintePartie(P), A = lancerFantome(P, c, { mode: 'complet' });
  ecrireFantome(P, A); const r = { refus: A.refus, tot: lue(s, lit) };
  finir(A); ecrireFantome(P, A); r.fini = lue(s, lit); annulerFantome(A); ecrireFantome(P, A); r.ferme = lue(s, lit);
  assert.equal(empreintePartie(P), avant, 'l\'aperçu ne change pas la partie');
  return r;
}
const relevee = v => ({ phrase: v.repasPhrase[0], ici: cases(v), reste: cases(v, F.RP_RESTE), flocons: flocons(v), proprio: v.proprio.slice(), chemins: flocons(v).filter(l => l[F.RF_APRES] >= 0).map(l => suivre(v, l[F.RF_APRES], F.RP_RESTE)) });

/** Le plus long des chemins montrés, de son flocon au cœur : un bras, au tic 1 300 vers le flocon du centre, sur une quarantaine de cases. */
const brasDe = v => flocons(v).filter(l => l[F.RF_NUMERO] >= 0).map(l => suivre(v, l[F.RF_CELLULE])).sort((a, b) => b.length - a.length)[0];
/** L'aperçu d'une coupe en travers de ce bras, à `k` cases de son flocon ; null sans case libre où poser la cellule du joueur, ou si la règle refuse. */
function coupeDuBras(s, chemin, k) {
  const L = s.m.L, i = chemin[k], j = chemin[k + 1], droit = Math.abs(j - i) >= L - 1; let r;
  try { r = apercu(s, i % L, (i / L) | 0, droit, relevee); } catch (e) { if (/case libre/.test(e.message)) return null; throw e; }
  return r.refus !== 0 ? null : { ...r, x: i % L, y: (i / L) | 0 };
}

test('218 (c) : la Lame sur le seul chemin : « ne mangera plus », dès le premier instant et à la fin de l\'aperçu ; un autre flocon le nourrit : « mangera encore », et par où ; l\'aperçu fermé, rien', () => {
  const { plus, encore, rien } = F.PHRASES_LAME;
  // au tic 1 300, deux flocons le nourrissent, le sien (4) et celui du centre (3) ; le sien vidé, il n'a plus que ce bras
  for (const [vides, attendu] of [[[4], plus], [[], encore]]) {
    let compte = 0;
    for (const k of [6, 14, 22, 30]) {
      const s = contact(1300, () => true, vides), L = s.m.L, r = coupeDuBras(s, lue(s, brasDe), k); if (r === null) continue; compte++;
      const a = r.tot; assert.equal(a.phrase, attendu, `flocons vidés ${vides}, case ${k}`); assert.deepEqual([r.fini.phrase, r.fini.reste], [a.phrase, a.reste], 'la même jusqu\'à la fin de l\'aperçu');
      assert.deepEqual([r.ferme.phrase, r.ferme.reste, r.ferme.flocons.some(l => l[F.RF_APRES] >= 0)], [rien, [], false]);
      if (attendu === plus) { assert.deepEqual([a.reste, a.chemins], [[], []]); continue; }
      assert.deepEqual(a.flocons.filter(l => l[F.RF_APRES] >= 0).map(l => l[F.RF_NUMERO]), [4], 'par son flocon, plus par celui du centre'); assert.equal(a.chemins.length, 1);
      for (const c of a.chemins[0]) assert.ok(s.m.proprio[c] === AZUR && Math.max(Math.abs(c % L - r.x), Math.abs(((c / L) | 0) - r.y)) > 0, 'dans son corps, hors de la coupe');
    }
    assert.ok(compte >= 3, `${compte} coupes`);
  }
});

test('218 (c), 217-2 : son cœur hors de ta vue, « Tu ne vois pas son cœur », qu\'il mange ou non ; et rien du dessin', () => {
  const s = contact(900, (i, c) => i !== c), chez = s.m.organismes[AZUR], L = s.m.L;
  // une cellule d'elle au bord de son corps, loin de son cœur
  let i = -1; for (let a = 0; a < chez.n && i < 0; a++) { const j = chez.liste[a]; if (j !== s.coeur && Math.abs(j % L - s.coeur % L) > 4 && s.m.proprio[j - L] === 0 && s.m.mur[j - L] === 0) i = j; }
  assert.ok(i >= 0); const r = apercu(s, i % L, (i / L) | 0, false, relevee); assert.equal(r.refus, 0);
  assert.deepEqual([r.tot.phrase, r.tot.ici, r.tot.reste, r.tot.flocons], [F.PHRASES_LAME.pasVu, [], [], RIEN]);
  s.m.reserve[0].fill(0); const f = apercu(s, i % L, (i / L) | 0, false, relevee); assert.deepEqual([f.refus, f.tot.phrase], [0, F.PHRASES_LAME.pasVu], 'affamée ou non, la même phrase');
  // vu, et déjà sans rien à manger : la coupe n'y est pour rien, la phrase le dit
  s.m.organismes[1].revele[s.coeur] = 1; const g = apercu(s, i % L, (i / L) | 0, false, relevee); assert.deepEqual([g.refus, g.tot.phrase, g.tot.reste], [0, F.PHRASES_LAME.dejaPlus, []]);
});

test('217-2 : l\'annonce ne se sert que des cellules vues et des chemins montrés : un détour caché autour de la coupe n\'y change rien ; vu, elle en tient compte', () => {
  let compte = 0;
  // les cases du bras où le pont tient : une rangée droite de quatorze pas
  const s0 = contact(1300, () => true, [4]), L0 = s0.m.L, bras = lue(s0, brasDe), droites = []; for (let k = 8; k < bras.length - 8; k++) if (((bras[k - 7] / L0) | 0) === ((bras[k + 7] / L0) | 0) && [bras[k - 7], bras[k + 7]].every(c => s0.m.gisement[c] === 0 && s0.m.gisement[c - L0] === 0)) droites.push(k);   // hors des flocons : une cellule cachée posée dessus y mangerait, et le chemin partirait d'elle
  for (const k of droites.filter((_, r) => r % 3 === 0).slice(0, 3)) {
    // le même bras, la même coupe ; un pont d'Azur, cinq cases au-dessus, passe par-delà la coupe : caché, puis vu
    const cas = pont => {
      const s = contact(1300, (c, coeur) => c === coeur, [4]), L = s.m.L, chemin = lue(s, brasDe), az = s.m.organismes[AZUR], r = s.m.organismes[1].revele, a = chemin[k - 7], b = chemin[k + 7];
      if (pont !== null) {
        const haut = 5 * L, cases = []; for (let c = 1; c <= 5; c++) cases.push(a - c * L, b - c * L); for (let c = Math.min(a, b) - haut; c <= Math.max(a, b) - haut; c++) cases.push(c);
        if (((a / L) | 0) !== ((b / L) | 0) || cases.some(c => s.m.mur[c] !== 0 || (s.m.proprio[c] !== 0 && s.m.proprio[c] !== AZUR))) return null;
        for (const c of cases) { if (s.m.proprio[c] === 0) naitre(s.m, az, c, 1); r[c] = pont === 'vu' ? 1 : 0; }
      }
      return coupeDuBras(s, chemin, k);
    };
    const sans = cas(null), cache = cas('cache'), vu = cas('vu'); if (sans === null || cache === null || vu === null) continue; compte++;
    assert.equal(sans.tot.phrase, F.PHRASES_LAME.plus); for (const c of ['phrase', 'ici', 'reste', 'flocons']) assert.deepEqual(cache.tot[c], sans.tot[c], `case ${k}, ${c}`);
    assert.equal(vu.tot.phrase, F.PHRASES_LAME.encore, 'le pont vu, il mangera encore'); assert.ok(vu.tot.reste.length > 14);
  }
  assert.ok(compte >= 2, `${compte} coupes`);
});

test('218 (c), 260 (a, 5) : un trait qui va jusqu\'à son cœur s\'arrête devant lui, et coupe : il n\'est pas refusé, et l\'aperçu dit ce qu\'il fait', () => {
  // (260 a, 5) forme d'avant : la raison « cœur », alors que la coupe avait lieu ; « Coupe arrêtée au cœur » se lisait donc sur une coupe réussie
  const s = contact(1300, () => true, [4]), L = s.m.L, chemin = lue(s, brasDe), c = chemin.at(-6), x = c % L, y = (c / L) | 0;
  const r = apercu(s, x, y, false, relevee, { type: 'couper', x0: x, y0: y, x1: s.coeur % L, y1: (s.coeur / L) | 0, cible: AZUR });
  assert.equal(r.refus, 0); assert.equal(r.tot.phrase, F.PHRASES_LAME.plus);
  // posé sur le cœur même, il ne coupe rien : la raison reste, l'aperçu la dit, et il ne promet rien de ses repas
  const h = s.coeur % L, v = (s.coeur / L) | 0, n = apercu(s, h, v, false, t => ({ phrase: t.repasPhrase[0], acte: Array.from(t.apercuActe) }), { type: 'couper', x0: h, y0: v, x1: h, y1: v, cible: AZUR });
  assert.equal(n.refus, F.RAISONS.coeur); assert.equal(n.tot.phrase, F.PHRASES_LAME.rien); assert.equal(n.tot.acte[7], F.RAISONS.coeur, 'forme d\'avant : rien');
});

test('218 : une autre commande que la Lame, ou un trait refusé, ne dit rien de son cœur', () => {
  const s = contact(900, () => true);
  for (const c of [{ type: 'appeler', x: 40, y: 57 }, { type: 'couper', x0: 2, y0: 2, x1: 4, y1: 2, cible: AZUR }]) { const A = lancerFantome(s.P, c, { mode: 'complet' }); ecrireFantome(s.P, A); assert.deepEqual(lue(s, v => [v.repasPhrase[0], cases(v, F.RP_RESTE)]), [0, []], c.type); annulerFantome(A); }
});
