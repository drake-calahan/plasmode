// Décision 203 (d) du J3 (cahier § 0.85 ; « Azur se lit »), 203-1 et 203-3, côté trame : le champ 58. `seconds` (Int32, 8 lignes de 8) : une ligne par part d'un corps coupée
// de son cœur à qui la règle promet un second cœur (coeur.js : trente cellules au moins à la coupure, quinze ensuite), avec le tic où il naîtra, et une par second cœur d'une
// rivale déjà né ; `presse` (Int32 × 6) : sur quelle cellule contre son cœur tes cellules forcent, et ce qui manque. Rien n'y est dit de ce que le joueur ne voit pas.
// Mutations qui doivent faire échouer un essai : tools/sondes/mutations-t2b5.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as F from '../src/logique/trame-format.js';
import { creerMonde } from '../src/logique/monde.js';
import { installerRegles } from '../src/logique/regles.js';
import { creerCorps, naitre, nouveauCoeur } from '../src/logique/corps.js';
import { placerCoeur, composerCorps, coeursProvisoires } from '../src/logique/coeur.js';
import { poserGisement } from '../src/logique/sol.js';
import { installerLieu } from '../src/logique/lieux/regle.js';
import { creerEcrivain, ecrireTrame } from '../src/logique/trame.js';
import { creerLecteur } from '../src/interface/lecteur-trame.js';
import { fabriquerTrame } from './aides/fabrique-trame.mjs';

const { EV_TYPE, EV_A1, EV_A2, EV_A3, EV_LARGEUR, SC_ORG, SC_ETAT, SC_X, SC_Y, SC_TIC, SC_CELLULES, SC_ENTIERE, SC_COUPEE, SC_LARGEUR, SC_LIGNES, ETATS_SECOND } = F;
/** Azur, son cœur en (30, 20) ; sa part, `l` × 6 cellules à partir de (50, 17), sans cœur ; un flocon sous elle ; le joueur, cœur en (6, 20), et sa part à lui, 36 cellules en (6, 40). */
function scene({ l = 6, flocon = 8, coupe = null, mienne = false } = {}) {
  const monde = creerMonde({ largeur: 120, hauteur: 60, graine: 1, notions: ['appel', 'coupe', 'morsure'] });
  installerRegles(monde, { structures: false }); monde.etat.acte = 1;
  const joueur = creerCorps(monde, { nom: 'joueur', joueur: true }), azur = creerCorps(monde, { nom: 'azur' }), L = monde.L, ix = (x, y) => y * L + x;
  azur.etatJ2.souche = 2; azur.etatJ2.rivale = true;
  if (flocon > 0) poserGisement(monde, { k: 0, x: 52, y: 20, rayon: 1, quantite: flocon, richesse: 1.5 });
  const bloc = (org, x0, y0, w, h) => { for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) naitre(monde, org, ix(x, y), 1); };
  bloc(azur, 28, 18, 5, 5); bloc(azur, 50, 17, l, 6); bloc(joueur, 4, 18, 5, 5); if (mienne) bloc(joueur, 6, 40, 6, 6);
  placerCoeur(monde, azur, ix(30, 20)); placerCoeur(monde, joueur, ix(6, 20));
  installerLieu(monde, { nom: 'contact', fin: 7200, objectif: { type: 'rivale', souche: 2, siege: 'sansBreche', breche: { x0: 28, y0: 1, x1: 28, y1: 2 } } }); monde.etatJ2.lieu.conduite = 1;
  if (coupe !== null) azur.etat.ticCoupe = coupe;
  monde.tic = 9; composerCorps(monde);
  return { monde, joueur, azur, L, ix, voir: (x0, y0, x1, y1) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) joueur.revele[ix(x, y)] = 1; } };
}
const vue = s => { const tampon = new ArrayBuffer(F.tailleTrame(s.monde.L, s.monde.H)), E = creerEcrivain(s.monde, [tampon]); ecrireTrame(E, 0); return creerLecteur().lire(tampon); };
const lignes = s => { const T = vue(s).seconds, l = []; for (let r = 0; r < SC_LIGNES; r++) if (T[r * SC_LARGEUR + SC_ORG] !== 0) l.push(Array.from(T.subarray(r * SC_LARGEUR, (r + 1) * SC_LARGEUR))); return l; };

test('203, trame : le champ 58 suit le champ 56, `seconds` Int32 8 × 8 puis `presse` Int32 × 6 ; il finit à 79·N + 18 980 octets, où commence le champ 59 ; fabrique puis lecteur ; docs/v2/trame.md le dit', () => {
  for (const [W, H] of [[2, 2], [104, 104], [120, 90]]) {
    const d = F.disposition(W, H), N = W * H, c = d.champs.find(k => k.numero === 58);
    assert.deepEqual([c.numero, c.nom, c.titre, c.decalage, c.longueur], [58, 'seconds', 'Seconds cœurs et cœur pressé', 79 * N + 18700, 280]);
    assert.deepEqual(c.parties.map(p => [p.nom, p.type, p.lignes, p.largeur]), [['seconds', 'Int32', 8, 8], ['presse', 'Int32', 1, 6]]);
    // refondu à la quatrième réunion (T2b-1c, `passages`, champ 59) ; forme d'avant : « assert.equal(d.taille, 79 * N + 18980); »
    // à la réunion de T3-1 (décision 230 a : le champ 60, trajets) et de T2b-10 (décisions 218 et 224 d), les champs 57 et 61 suivent le champ 60 : 61 champs, 80·N + 20 208 octets
    // à la décision 266 (c) (lot T2b-22), le champ 63 suit le champ 61 : 62 champs, 80·N + 20 324 octets
    assert.equal(d.champs.find(k => k.numero === 59).decalage, 79 * N + 18980); assert.equal(d.taille, 80 * N + 20324); assert.equal(F.tailleTrame(W, H), d.taille);
  }
  assert.deepEqual([SC_ORG, SC_ETAT, SC_X, SC_Y, SC_TIC, SC_CELLULES, SC_ENTIERE, SC_COUPEE, SC_LARGEUR, SC_LIGNES], [0, 1, 2, 3, 4, 5, 6, 7, 8, 8]);
  assert.deepEqual([F.PR_X, F.PR_Y, F.PR_CELLULES, F.PR_FORCE, F.PR_TENUE, F.PR_PRESSE, F.PR_LARGEUR], [0, 1, 2, 3, 4, 5, 6]);
  assert.deepEqual({ ...ETATS_SECOND }, { attend: 1, sansFlocon: 2, plein: 3, ne: 4, compte: 5 });
  const v = creerLecteur().lire(fabriquerTrame({ W: 10, H: 6, tic: 5, s1: { seconds: [[2, 1, 7, 3, 189, 36, 1, 1]], presse: [7, 3, 2, 12, 9, 1] } }));
  assert.ok(v.seconds instanceof Int32Array && v.presse instanceof Int32Array);
  assert.deepEqual([Array.from(v.seconds.subarray(0, 9)), Array.from(v.presse)], [[2, 1, 7, 3, 189, 36, 1, 1, 0], [7, 3, 2, 12, 9, 1]]);
  const nue = creerLecteur().lire(fabriquerTrame({ W: 10, H: 6, tic: 5 })); assert.deepEqual([Array.from(nue.seconds).every(x => x === 0), Array.from(nue.presse)], [true, [-1, -1, -1, -1, -1, -1]]);
  const doc = readFileSync(new URL('../docs/v2/trame.md', import.meta.url), 'utf8');
  // à la réunion de T3-1 (décision 230 a : le champ 60, trajets) et de T2b-10 (décisions 218 et 224 d), les champs 57 et 61 suivent le champ 60 : 61 champs, 80·N + 20 208 octets
  // à la décision 266 (c) (lot T2b-22), le champ 63 suit le champ 61 : 62 champs, 80·N + 20 324 octets
  for (const mot of ['| 58 | Seconds cœurs et cœur pressé | `seconds`', '`presse`', '18 700 + 79N', '80·N + 20 324 octets']) assert.ok(doc.includes(mot), `trame.md dit ${mot}`);
});

test('203-1, trame : la part d\'Azur coupée de son cœur dit où et quand un second cœur y naîtra ; la règle le fait naître à ce tic, à cette place', () => {
  const s = scene(), { monde, azur } = s; s.voir(0, 0, 119, 59);
  assert.equal(monde.tic, 9); const [l, ...autres] = lignes(s); assert.deepEqual(autres, []);
  assert.deepEqual([l[SC_ORG], l[SC_ETAT], l[SC_TIC], l[SC_CELLULES], l[SC_ENTIERE], l[SC_COUPEE]], [azur.id, ETATS_SECOND.attend, 189, 36, 1, 0]);
  for (let t = 19; t <= 179; t += 10) { monde.tic = t; composerCorps(monde); coeursProvisoires(monde); assert.equal(azur.etat.coeurs.length, 1, `tic ${t}`); assert.deepEqual(lignes(s), [l], 'la même promesse, seconde après seconde'); }
  monde.tic = 189; composerCorps(monde); coeursProvisoires(monde);
  assert.deepEqual(azur.etat.coeurs.map(c => c.cellule), [s.ix(30, 20), s.ix(l[SC_X], l[SC_Y])]);
  // né, il se montre : sa place, tant qu'il est vu
  composerCorps(monde); assert.deepEqual(lignes(s).map(q => q.slice(0, 4)), [[azur.id, ETATS_SECOND.ne, l[SC_X], l[SC_Y]]]);
  s.joueur.revele[s.ix(l[SC_X], l[SC_Y])] = 0; assert.deepEqual(lignes(s), [], 'caché : rien');
});

test('203-1, trame : quand son vrai cœur est mort, un second cœur d\'Azur n\'en est plus un : il compte pour la merci, et c\'est lui que montre le champ 51', () => {
  // (au banc, assaut 11 : le vrai cœur meurt au tic 4 451, la merci se compte sur l'autre, et l'écran disait encore « il ne nourrit que cette part »)
  const s = scene(), { monde, azur, L } = s; s.voir(0, 0, 119, 59); monde.tic = 189; composerCorps(monde); coeursProvisoires(monde); composerCorps(monde);
  assert.deepEqual(lignes(s).map(l => l[SC_ETAT]), [ETATS_SECOND.ne]); const c = azur.etat.coeurs.find(q => q.provisoire === 1).cellule;
  azur.etat.coeurs.find(q => q.provisoire !== 1).cellule = -1;
  const place = i => [i % L, (i - i % L) / L], ici = () => lignes(s).map(l => l.slice(0, 4)), montre = () => Array.from(vue(s).vivres.subarray(0, 2));
  assert.deepEqual(ici(), [[azur.id, ETATS_SECOND.compte, ...place(c)]]); assert.deepEqual(montre(), place(c));
  // (au banc, assaut+lame 30, tic 3 679 : deux cœurs nés de deux parts, le vrai mort ; presser l'un ou l'autre la met à merci, le champ 51 n'en montre qu'un, et l'autre ne se voyait nulle part)
  const d = s.ix(30, 20); azur.etat.coeurs.push(Object.assign(nouveauCoeur(1, d, 60, 0), { provisoire: 1 }));
  assert.deepEqual(ici(), [[azur.id, ETATS_SECOND.compte, ...place(c)], [azur.id, ETATS_SECOND.compte, ...place(d)]]);
  s.joueur.revele[d] = 0; assert.deepEqual(ici(), [[azur.id, ETATS_SECOND.compte, ...place(c)]], 'caché : rien');
});

test('203-1, trame : une cellule détachée plus tard rejoint la part : le compte part toujours de la première, comme la règle', () => {
  const s = scene(), { monde, azur } = s; s.voir(0, 0, 119, 59); const place = lignes(s)[0];
  monde.tic = 59; naitre(monde, azur, s.ix(56, 20), 1); composerCorps(monde); assert.deepEqual([monde.tDelie[s.ix(50, 20)], monde.tDelie[s.ix(56, 20)]], [9, 59]);
  const [l] = lignes(s); assert.deepEqual([l[SC_TIC], l[SC_CELLULES]], [189, 37]);
  monde.tic = 179; composerCorps(monde); coeursProvisoires(monde); assert.equal(azur.etat.coeurs.length, 1); monde.tic = 189; composerCorps(monde); coeursProvisoires(monde); assert.equal(azur.etat.coeurs.length, 2);
  assert.equal(place[SC_TIC], 189);
});

test('203-1, trame : une coupe arrêtée par un cœur dit lequel : le premier que le trait rencontre', () => {
  const s = scene(), { monde, joueur, ix } = s; joueur.etat.coeurs.push(nouveauCoeur(1, ix(8, 20), 60, 0));
  const arret = (x0, x1) => { monde.evenements.length = 0; monde.executeurs.couper(monde, { type: 'couper', org: joueur.id, x0, y0: 20, x1, y1: 20 }); const E = vue(s).evenements; for (let b = 0; b < E.length; b += EV_LARGEUR) if (E[b + EV_TYPE] === F.EVENEMENTS.refus) return [E[b + EV_A1], E[b + EV_A2], E[b + EV_A3]]; return null; };
  // (refondu, décision 260 a, 5 : une coupe qui a pris une cellule n'est pas refusée ; tracée de nouveau au même endroit, elle n'a plus rien à prendre avant lui. Forme d'avant : refusée dès la première)
  assert.deepEqual(arret(12, 2), [F.COMMANDES.couper, F.RAISONS.coeur, ix(8, 20)]); assert.equal(arret(1, 12), null); assert.deepEqual(arret(1, 12), [F.COMMANDES.couper, F.RAISONS.coeur, ix(6, 20)]);
});

test('203-1, trame : rien n\'est dit de ce que le joueur ne voit pas ; une part vue en partie se montre à sa cellule vue la plus proche, et ne dit pas son nombre pour entier', () => {
  const s = scene(); assert.deepEqual(lignes(s), [], 'aucune cellule vue');
  s.voir(28, 18, 32, 22); assert.deepEqual(lignes(s), [], 'son corps vu, pas sa part');
  s.voir(54, 21, 55, 22); const [l] = lignes(s);
  assert.deepEqual([l[SC_CELLULES], l[SC_ENTIERE]], [4, 0]); assert.ok(l[SC_X] >= 54 && l[SC_X] <= 55 && l[SC_Y] >= 21 && l[SC_Y] <= 22, `montrée en (${l[SC_X]}, ${l[SC_Y]})`);
  s.voir(50, 17, 55, 22); assert.deepEqual([lignes(s)[0][SC_CELLULES], lignes(s)[0][SC_ENTIERE]], [36, 1]);
});

test('203-1, trame : pas de promesse sous trente cellules ; sans flocon, le dit ; quatre cœurs déjà, le dit ; une part tranchée se distingue d\'une part usée', () => {
  const etats = o => { const s = scene(o); s.voir(0, 0, 119, 59); return lignes(s).map(l => [l[SC_ORG], l[SC_ETAT], l[SC_COUPEE]]); };
  assert.deepEqual(etats({ l: 4 }), [], 'vingt-quatre cellules');
  assert.deepEqual(etats({ flocon: 0 }), [[2, ETATS_SECOND.sansFlocon, 0]]);
  assert.deepEqual([etats({ coupe: 4 }), etats({ coupe: -100 })], [[[2, ETATS_SECOND.attend, 1]], [[2, ETATS_SECOND.attend, 0]]]);
  const s = scene(); s.voir(0, 0, 119, 59); for (let k = 0; k < 3; k++) s.azur.etat.coeurs.push(nouveauCoeur(1, s.ix(29 + k, 21), 60, 0));
  assert.deepEqual(lignes(s).map(l => l[SC_ETAT]), [ETATS_SECOND.plein]);
  // le flocon s'épuise en route : la promesse tombe, et revient avec lui
  const e = scene(); e.voir(0, 0, 119, 59); e.monde.etat.gisements[1].epuise = true; assert.deepEqual(lignes(e).map(l => l[SC_ETAT]), [ETATS_SECOND.sansFlocon]);
});

test('203-1, trame : la part du joueur aussi, sans masque ; la sienne d\'abord ; son second cœur né est au champ 11, pas ici', () => {
  const s = scene({ mienne: true }); s.voir(0, 0, 119, 59); poserGisement(s.monde, { k: 0, x: 8, y: 42, rayon: 1, quantite: 8, richesse: 1.5 });
  assert.deepEqual(lignes(s).map(l => [l[SC_ORG], l[SC_ETAT], l[SC_TIC], l[SC_CELLULES]]), [[1, 1, 189, 36], [2, 1, 189, 36]]);
  s.joueur.revele.fill(0); assert.deepEqual(lignes(s).map(l => l[SC_ORG]), [1]);
  s.monde.tic = 189; composerCorps(s.monde); coeursProvisoires(s.monde); composerCorps(s.monde); assert.equal(s.joueur.etat.coeurs.length, 2); assert.deepEqual(lignes(s), []);
});

test('203-3, trame : `presse` dit la cellule contre son cœur qui cède le plus, tes cellules qui la touchent, ta force et sa tenue ; −1 partout tant que rien ne la touche, ou que son cœur est caché', () => {
  const s = scene(), { monde, joueur, ix } = s, T = monde.travail, presse = () => Array.from(vue(s).presse), RIEN = [-1, -1, -1, -1, -1, -1];
  s.voir(0, 0, 119, 59); assert.deepEqual(presse(), RIEN, 'rien ne la touche');
  // le corps d'Azur s'arrête à une cellule du cœur, à l'ouest : (29, 19), (29, 20) et (29, 21) touchent son cœur ; tes cellules, en (28, 20) et (28, 21)
  for (const [x, y] of [[28, 18], [28, 19], [28, 20], [28, 21], [28, 22]]) { const org = s.azur; monde.proprio[ix(x, y)] = 0; org.liste.set(Array.from(org.liste.subarray(0, org.n)).filter(i => i !== ix(x, y))); org.n--; }
  naitre(monde, joueur, ix(28, 20), 1); naitre(monde, joueur, ix(28, 21), 1);
  assert.deepEqual(presse(), RIEN, 'pas encore un pas de contact');
  const poser = (x, y, force, tenue) => { T.contactPression[ix(x, y)] = force; T.contactTenue[ix(x, y)] = tenue; };
  poser(29, 20, 0.03, 0.09); poser(29, 21, 0.05, 0.2); poser(29, 19, -0.01, 0.3);
  assert.deepEqual(presse(), [29, 20, 2, 3, 9, 0], 'celle à qui il manque le moins');
  poser(29, 21, 0.21, 0.2); assert.deepEqual(presse(), [29, 21, 2, 21, 20, 1], 'elle cède : le pas compte');
  poser(29, 21, 0, 0.3); poser(29, 20, 0, 0.3); poser(29, 19, -0.02, 0.1); assert.deepEqual(presse(), [29, 19, 1, 0, 10, 0], 'jamais de force sous zéro');
  joueur.revele[ix(30, 20)] = 0; assert.deepEqual(presse(), RIEN, 'son cœur caché');
});
