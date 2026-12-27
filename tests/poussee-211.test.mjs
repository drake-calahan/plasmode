// Décision 211 (d) du cahier du J3 (§ 0.93, lot T2b-1d) : la Poussée contourne Azur, comme l'Appel. Son chemin reste celui d'avant quand il est accepté ; quand une rivale seule le bouche,
// celle du joueur se cherche par le passage ouvert, là où son Appel va droit. Et le trait de l'épingle suit le chemin que la Poussée fait (l'écart nº 10 du huitième joueur neuf).
// Mutations qui doivent faire échouer un essai : tools/sondes/mutations-t2b1d.mjs (D1 et suivantes). Le cas nommé du rapport (graine 3, tic 1470) : tests/sondes-t2b1c.test.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as F from '../src/interface/lecteur-trame.js';
import { creerPartie, avancerPartie, mondeDe, prendreTrame, rendreTrame, soumettreJoueur } from '../src/jeu/partie.js';
import { lancerFantome, ecrireFantome, annulerFantome } from '../src/jeu/fantome.js';
import { creerMonde, avancer } from '../src/logique/monde.js';
import { installerRegles } from '../src/logique/regles.js';
import { creerCorps, naitre } from '../src/logique/corps.js';
import { placerCoeur, composerCorps } from '../src/logique/coeur.js';
import { appelerEpingle, TYPE_ETENDUE } from '../src/logique/intention.js';
import { pousseeUtile } from '../src/logique/poussee.js';
import { creerRessenti, placerRessenti } from '../src/interface/ressenti.js';
import { ordresDans } from '../src/interface/trace-ordres.js';
import { creerCamera, redimensionner, poserBoite, versEcran } from '../src/interface/camera.js';
import { trameEveil, segment, goutte } from './aides/eveil-trame.mjs';
import { ondesDe } from './aides/viser-163.mjs';
import { lireLieu } from '../tools/automates/scriptes.mjs';

const W = 60, H = 40, ix = (x, y) => y * W + x, xy = i => [i % W, Math.floor(i / W)];
const bloc = (x0, x1, y0, y1) => { const l = []; for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) l.push([x, y]); return l; };
// un corps de 5 × 5 autour de (10, 20), sans rien dans ses veines : seule la Poussée fait naître. L'épingle, en (x, y) ; une rivale sur les cases `rival`. `droit` : la donnée du lieu
function scene({ x = 30, y = 20, rival = [], murs = [], droit = 1, tresor = 50, souche = 1 } = {}) {
  const monde = creerMonde({ largeur: W, hauteur: H, graine: 1 });
  installerRegles(monde, { structures: false });
  monde.etat.acte = 1; monde.etatJ2.lieu.appelDroit = droit;
  for (const [u, v] of murs) monde.mur[ix(u, v)] = 1;
  const a = creerCorps(monde, { nom: 'joueur', joueur: true });
  a.etatJ2.souche = souche;
  for (const [u, v] of bloc(8, 12, 18, 22)) naitre(monde, a, ix(u, v), 1);
  placerCoeur(monde, a, ix(10, 20)); a.etat.coeurs[0].tresor[0] = tresor;
  let b = null;
  if (rival.length > 0) { b = creerCorps(monde, { nom: 'azur' }); for (const [u, v] of rival) naitre(monde, b, ix(u, v), 1); placerCoeur(monde, b, ix(...rival[0])); }
  composerCorps(monde);
  const n = appelerEpingle(monde, a, x, y, TYPE_ETENDUE);
  return { monde, a, b, n, e: a.etat.intentions[0] };
}
const pousser = s => { s.monde.executeurs.pousser(s.monde, { type: 'pousser', org: 1, epingle: s.n }); return s; };
const refus = s => { const r = s.monde.evenements.find(e => e.type === 'refus'); return r === undefined ? null : [r.raison, r.detail ?? 0]; };
const ligne = s => s.monde.etatJ2.poussees.find(p => p.org === 1 && p.but >= 0), chemin = s => { const p = ligne(s); return p === undefined ? null : Array.from(p.chemin.slice(0, p.n)); };
/** Une cellule qui touche une rivale. */
const auContact = (m, i) => m.voisin.some(v => m.proprio[i + v] > 1);
/** Le plus court passage ouvert, ni mur ni rivale, de chaque cellule à l'épingle, en cinquièmes de case ; un coin fermé ferme la diagonale. */
function ouvert(s) {
  const { monde: m, e } = s, d = new Int32Array(m.N).fill(1e9), file = [ix(e.x, e.y)], ferme = i => m.mur[i] !== 0 || m.proprio[i] > 1;
  d[file[0]] = 0;
  for (let k = 0; k < file.length; k++) for (let v = 0; v < 8; v++) {
    const i = file[k], j = i + m.voisin[v], c = d[i] + (v < 4 ? 5 : 7);
    if (ferme(j) || (v >= 4 && (ferme(i + m.pasX[v]) || ferme(i + m.pasY[v]))) || d[j] <= c) continue;
    d[j] = c; file.push(j);
  }
  return d;
}
const corps = s => Array.from(s.a.liste.subarray(0, s.a.n)), presDe = (s, D) => Math.min(...corps(s).map(i => D[i]));

// Azur en travers, de x = 19 à 21 : elle ne laisse passer qu'en bas, sous y = 34 ; quinze cellules n'en font pas le tour
const FLANC = bloc(19, 21, 1, 34);

test('211 (d) : Azur en travers, le chemin d\'avant bute sur son flanc et ne gagne rien ; la Poussée en fait le tour, sans la toucher, et chaque cellule rapproche par le passage ouvert', () => {
  const s = pousser(scene({ rival: FLANC })), D = ouvert(s), d0 = presDe(s, D);
  assert.equal(refus(s), null); const c = chemin(s);
  assert.equal(c.length, 15); assert.ok(c.every(i => !auContact(s.monde, i)), 'aucune cellule à son contact');
  assert.ok(c.every((i, k) => D[i] < (k === 0 ? d0 : D[c[k - 1]])), `${c.map(i => D[i])}, le corps à ${d0}`);
  assert.ok(xy(c.at(-1))[1] >= 34, `elle descend vers le passage : ${xy(c.at(-1))}`);
  // une ligne à lire : du coin du corps le plus près du passage, trois tournants, jamais en arrière
  const pas = c.map((i, k) => i - (k === 0 ? ix(12, 22) : c[k - 1])); assert.deepEqual(xy(c[0]), [13, 23]); assert.ok(pas.every(v => [1, W, W + 1].includes(v)), `${pas}`);
  assert.ok(pas.filter((v, k) => k > 0 && v !== pas[k - 1]).length <= 3, `${pas}`);
  // et elle se pousse : quinze cellules, leur prix, pas un S de plus
  const T0 = s.a.etat.coeurs[0].tresor[0], n0 = s.a.n; for (let t = 0; t < 60; t++) avancer(s.monde);
  assert.equal(s.a.n - n0, 15); assert.ok(Math.abs(T0 - s.a.etat.coeurs[0].tresor[0] - 15 * 0.75) < 1e-9); assert.ok(c.every(i => s.monde.proprio[i] === 1));
});

test('211 (d) : pour le joueur, là où l\'Appel va droit ; ailleurs, et pour une rivale, le refus d\'avant', () => {
  assert.deepEqual(refus(pousser(scene({ rival: FLANC, droit: 0 }))), ['rivale devant', 2]);
  // une rivale n'annonce toujours pas une Poussée que le corps du joueur bouche (182 d, 197 b) : la même scène, les rôles échangés
  const s = scene({ rival: FLANC }), b = s.b; b.etat.coeurs[0].tresor[0] = 50; b.etatJ2.souche = 2;
  for (const [u, v] of bloc(12, 12, 1, 38)) if (s.monde.proprio[ix(u, v)] === 0 && v !== 38) naitre(s.monde, s.a, ix(u, v), 1);
  composerCorps(s.monde); appelerEpingle(s.monde, b, 4, 20, TYPE_ETENDUE);
  assert.equal(pousseeUtile(s.monde, b, b.etat.intentions[0]), false);
});

test('211 (d) : un chemin accepté reste celui d\'avant, à la cellule près', () => {
  const cas = [{ x: 40 }, { x: 40, rival: bloc(30, 32, 1, 27) }, { rival: [...bloc(19, 21, 1, 16), ...bloc(19, 21, 24, 38)] }, { rival: bloc(23, 25, 1, 28) }, { murs: bloc(19, 21, 1, 34) }, { x: 24, y: 30, rival: bloc(20, 22, 10, 24) }, { rival: bloc(19, 21, 1, 27) }, { x: 26, y: 22, murs: bloc(16, 16, 20, 23) }];
  for (const [k, o] of cas.entries()) {
    const la = chemin(pousser(scene(o))), avant = chemin(pousser(scene({ ...o, droit: 0 })));
    assert.ok(avant !== null && avant.length >= 3, `cas ${k} : ${avant}`); assert.deepEqual(la, avant, `cas ${k}`);
  }
  // (écrit cellule par cellule : le tour du mur, comme à 182 c)
  assert.deepEqual(chemin(pousser(scene(cas.at(-1)))).map(xy), [[13, 23], [14, 24], [15, 25], [16, 25], [17, 24], [18, 23], [19, 22], [20, 22], [21, 22], [22, 22], [23, 22], [24, 22], [25, 22], [26, 22]]);
});

test('211 (d) : ce qu\'aucun tour n\'ouvre se refuse comme avant, sans payer, et la nomme ; trois cellules gagnées par le passage ouvert, pas deux ; une plaie se dit toujours d\'abord', () => {
  const enclos = [...bloc(24, 26, 12, 28), ...bloc(34, 36, 12, 28), ...bloc(27, 33, 12, 13), ...bloc(27, 33, 27, 28)];
  const plaie = (s, cases) => { for (const [x, y] of cases) s.monde.cicatrice[ix(x, y)] = 90; return s; }, anneau = bloc(6, 14, 16, 24).filter(([x, y]) => x < 8 || x > 12 || y < 18 || y > 22);
  // une barre d'elle sous le corps, percée d'une case en x = 10 : le passage ouvert y descend, la Poussée s'arrête à deux cases de la barre
  const barre = y => [...FLANC, ...bloc(1, 18, y, y + 1).filter(([x]) => x !== 10)];
  for (const [nom, s, r] of [
    ['enfermée', scene({ rival: enclos }), ['rivale devant', 2]],
    ['deux cellules gagnées, pas trois', scene({ rival: barre(26) }), ['rivale devant', 2]],
    ['la plaie seule', plaie(scene({ x: 40 }), bloc(15, 15, 1, 38)), ['plaie fraîche', 90]],
    ['une plaie tout autour du corps', plaie(scene({ rival: FLANC }), anneau), ['rivale devant', 2]],
  ]) {
    const n0 = s.a.n, T0 = s.a.etat.coeurs[0].tresor[0]; pousser(s);
    assert.deepEqual([refus(s), chemin(s), s.a.n, s.a.etat.coeurs[0].tresor[0]], [r, null, n0, T0], nom);
  }
  assert.equal(chemin(pousser(scene({ rival: barre(27) })))?.length, 3, 'la barre une case plus bas : trois cellules, elle part');
});

test('211 (d) : Azur bouge pendant la Poussée ; le chemin se refait et continue le tour, il ne revient pas buter sur elle', () => {
  const s = pousser(scene({ rival: FLANC })), m = s.monde;
  for (let t = 0; t < 20; t++) avancer(m);
  const p = ligne(s); assert.equal(s.a.n, 30, 'cinq cellules poussées');
  // une cellule d'elle, sur le chemin, trois cellules devant : il s'en écarte
  const devant = p.chemin[p.faites + 2]; naitre(m, s.b, devant, 1); composerCorps(m);
  const D = ouvert(s), d0 = presDe(s, D);
  for (let t = 0; t < 40; t++) avancer(m);
  const c = chemin(s), suite = c.slice(5, p.faites); assert.ok(p.faites >= 12, `${p.faites} cellules`);
  assert.ok(suite.every(i => !auContact(m, i)), 'la suite passe au large'); assert.ok(presDe(s, D) <= d0 - 15, `elle avance encore par le passage ouvert : ${d0}, puis ${presDe(s, D)}`);
});

test('211 (d) : une rivale se met en travers d\'un chemin accepté ; il se refait comme avant, tant qu\'il gagne', () => {
  const jouer = (droit, o) => { const s = pousser(scene({ ...o, rival: [[50, 5]], droit })), m = s.monde; for (let t = 0; t < 20; t++) avancer(m); const p = ligne(s); naitre(m, s.b, p.chemin[p.faites + 3], 1); composerCorps(m); for (let t = 0; t < 40; t++) avancer(m); return chemin(s); };
  for (const o of [{ x: 40 }, { x: 24, y: 34 }, { x: 34, y: 28 }]) assert.deepEqual(jouer(1, o), jouer(0, o), JSON.stringify(o));
});

test('211 (d) : la rivale ferme tout pendant la Poussée ; la suite est celle d\'avant, elle ne s\'arrête pas plus tôt', () => {
  const jouer = droit => {
    const s = pousser(scene({ x: 40, rival: bloc(30, 32, 1, 27), droit })), m = s.monde;
    for (let t = 0; t < 20; t++) avancer(m);
    naitre(m, s.b, ligne(s).chemin[7], 1); for (const [u, v] of bloc(30, 32, 28, 38)) naitre(m, s.b, ix(u, v), 1); composerCorps(m);
    for (let t = 0; t < 40; t++) avancer(m);
    return [ligne(s).faites, chemin(s)];
  };
  const [n, c] = jouer(1); assert.ok(n > 5, `${n} cellules`); assert.deepEqual([n, c], jouer(0));
});

test('211 (d) : le cas nommé (Premier contact, graine 3, tic 1470) : l\'aperçu, la Poussée et le trait de l\'épingle disent le même chemin, et le bras le fait', () => {
  const c = JSON.parse(readFileSync(new URL('../docs/v2/s1/releves/t2b1c-poussee-cas.json', import.meta.url), 'utf8')), P = creerPartie(lireLieu(c.lieu), { graine: c.graine, journal: c.journal });
  avancerPartie(P, c.tic, { auDela: true });
  const m = mondeDe(P), n = m.organismes[1].etat.intentions.find(e => e.x === c.epingle[0] && e.y === c.epingle[1]).n, lecteur = F.creerLecteur(), r = creerRessenti();
  const lue = (l, f) => { const t = prendreTrame(P), v = lecteur.lire(t.buffer); r.trame(v); const b = l * F.PP_LARGEUR, q = v.cheminsPoussee, s = r.modele.services.find(x => x.numero === n), o = f({ raison: q[b + F.PP_RAISON], faites: q[b + F.PP_FAITES], cellules: Array.from(q.subarray(b + F.PP_PREMIER, b + F.PP_PREMIER + q[b + F.PP_N])), trait: [s.x0, s.y0, ...(s.detour ?? []), s.x1, s.y1] }); rendreTrame(P, t.buffer); return o; };
  const A = lancerFantome(P, { type: 'pousser', epingle: n }, { mode: 'complet' }); ecrireFantome(P, A);
  const vu = lue(F.PP_APERCU, o => o), au = i => [i % m.L, Math.floor(i / m.L)];
  assert.deepEqual([A.refus, vu.raison, vu.cellules.length, au(vu.cellules[0]), au(vu.cellules.at(-1))], [0, 0, 15, [50, 54], [64, 53]]);
  assert.deepEqual(vu.trait, [...vu.cellules.flatMap(au), 76, 55], 'le chemin, puis la suite, droite à deux cases près'); annulerFantome(A); ecrireFantome(P, A);
  soumettreJoueur(P, { type: 'pousser', epingle: n }); avancerPartie(P, 1, { auDela: true });
  assert.deepEqual(lue(0, o => o.cellules), vu.cellules); avancerPartie(P, 40, { auDela: true });
  const la = lue(0, o => o); assert.ok(la.faites >= 9, `${la.faites} nées`); assert.deepEqual(la.cellules, vu.cellules); assert.deepEqual(la.trait, [...la.cellules.slice(la.faites - 1).flatMap(au), 76, 55]);
  avancerPartie(P, 30, { auDela: true }); assert.ok(vu.cellules.every(i => m.proprio[i] === 1), 'quinze cellules à lui, tout le long');
});

// ---------------------------------------------------------------- l'écran : le trait de l'épingle est le chemin de la Poussée

const ordreServi = () => { const l = Array(F.OR_LARGEUR).fill(0); for (let c = F.OR_X1; c < F.OR_SEUIL; c++) l[c] = -1; l[F.OR_ORDRE] = 2; l[F.OR_SERVIE] = 3; l[F.OR_RESTE] = 300; return l; };
const CORPS = [...goutte(52, 52), ...segment(55, 52, 66, 52)], L = 104;
/** Le chemin d'une Poussée : il monte de la tête du bras, passe au-dessus d'Azur et redescend. */
const TOUR = [[67, 51], [68, 50], [69, 49], [69, 48], [70, 47], [71, 46], [72, 45], [73, 45], [74, 46]];
const PASSAGE = [66, 52, 69, 46, 79, 46, 80, 52];
/** La trame où l'épingle 3, en (80, 52), a son passage ; `ligne` (0 : la Poussée en cours, 1 : l'aperçu) porte TOUR, dont `faites` cellules nées. */
function trame({ ligne = -1, faites = 0, epingle = 3, cellules = TOUR, passage = PASSAGE } = {}) {
  const nees = ligne === 0 ? cellules.slice(0, faites) : [], tete = nees.length > 0 ? nees.at(-1) : [66, 52];
  const v = F.creerLecteur().lire(trameEveil({ corps: [...CORPS, ...nees], tic: 300, epingles: [{ numero: 3, x: 80, y: 52, t0: 100, type: F.TYPES_EPINGLE.etendue }], s1: { ordres: [ordreServi()], passages: passage === null ? [] : [[...tete, ...passage]] } }));
  if (ligne >= 0) {
    const P = v.cheminsPoussee, b = ligne * F.PP_LARGEUR;
    P[b + F.PP_EPINGLE] = epingle; P[b + F.PP_N] = cellules.length; P[b + F.PP_FAITES] = faites; P[b + F.PP_PRIX] = 750; P[b + F.PP_FIN] = 360;
    cellules.forEach(([x, y], k) => { P[b + F.PP_PREMIER + k] = y * L + x; });
  }
  return v;
}
const trait = o => { const r = creerRessenti(); r.trame(trame(o)); const t = r.modele.services[0], p = [t.x0, t.y0, ...(t.detour ?? []), t.x1, t.y1], l = []; for (let k = 0; k < p.length; k += 2) l.push([p[k], p[k + 1]]); return l; };
/** Les cases des points `p` à la ligne brisée `l`, au plus loin. */
const ecart = (p, l) => Math.max(...p.map(([x, y]) => Math.min(...l.slice(1).map(([bx, by], k) => { const [ax, ay] = l[k], dx = bx - ax, dy = by - ay, n = dx * dx + dy * dy, q = n === 0 ? 0 : Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / n)); return Math.hypot(ax + q * dx - x, ay + q * dy - y); }))));

test('211 (d), l\'écart nº 10 du huitième joueur neuf : à l\'aperçu d\'une Poussée, le trait de son épingle passe par les cellules qu\'elle fera, puis va à l\'épingle ; sans elle, il suit le passage', () => {
  assert.deepEqual(trait(), [[66, 52], [69, 46], [79, 46], [80, 52]], 'le passage');
  const l = trait({ ligne: 1 });
  assert.deepEqual(l[0], TOUR[0]); assert.ok(ecart(TOUR, l) < 1e-9, `${JSON.stringify(l)}`); 
  assert.deepEqual(l.slice(-3), [TOUR.at(-1), [79, 46], [80, 52]], 'puis la suite du passage'); assert.ok(l.slice(0, -2).every(p => TOUR.some(q => q[0] === p[0] && q[1] === p[1])), 'et par rien d\'autre');
});

test('211 (d) : pendant la Poussée, le trait part de la dernière cellule née et suit celles qui restent ; finie, il suit de nouveau le passage', () => {
  for (const faites of [1, 4, 8]) { const l = trait({ ligne: 0, faites }); assert.deepEqual(l[0], TOUR[faites - 1], `${faites} nées`); assert.ok(ecart(TOUR.slice(faites - 1), l) < 1e-9, `${faites} nées : ${JSON.stringify(l)}`); assert.deepEqual(l.slice(-2), [[79, 46], [80, 52]]); }
  assert.deepEqual(trait({ ligne: 0, faites: 0 })[0], TOUR[0]);
  assert.deepEqual(trait({ ligne: 0, faites: TOUR.length }), [[74, 46], [79, 46], [80, 52]], 'toutes nées : le bras, et la suite du passage');
});

test('211 (d) : la Poussée d\'une autre épingle, ou un aperçu refusé, ne change pas le trait ; celle qui arrive à l\'épingle finit sur elle, une fois ; sans passage, il suit le chemin aussi', () => {
  assert.deepEqual(trait({ ligne: 1, epingle: 4 }), trait()); assert.deepEqual(trait({ ligne: 1, cellules: [] }), trait());
  const arrive = [...segment(67, 51, 79, 51), [80, 52]], l = trait({ ligne: 1, cellules: arrive });
  assert.deepEqual(l, arrive);
  const sans = trait({ ligne: 1, passage: null }); assert.ok(ecart(TOUR, sans) < 1e-9); assert.deepEqual(sans.slice(-2), [[74, 46], [80, 52]]);
});

test('211 (d), vu sur la vraie page (graine 3, 2:27) : l\'écran courbe la maille ; le trait passe quand même par chaque rond de la Poussée, à l\'aperçu et pendant', () => {
  const c = creerCamera({ largeur: L, hauteur: L }); redimensionner(c, 1400, 966); poserBoite(c, { cx: 66, cy: 50, rayon: 20 });
  for (const graine of [0, 3, 41]) for (const o of [{ ligne: 1 }, { ligne: 0, faites: 4 }]) {
    c.ondes = graine === 0 ? undefined : ondesDe(graine, L, L);
    const v = trame(o), r = creerRessenti(); r.trame(v);
    const t = placerRessenti(r.modele, c, (x, y) => versEcran(c, x + 0.5, y + 0.5), { mesurer: q => 7 * q.length }).traits[0], p = [t.x0, t.y0, ...t.detour, t.x1, t.y1], l = [];
    for (let k = 0; k < p.length; k += 2) l.push([p[k], p[k + 1]]);
    const P = ordresDans({}, v, { jalons: [], attendus: [] }, c, q => 7 * q.length).poussees[0], ronds = Array.from(P.xs.slice(P.faites, P.n), (x, k) => [x, P.ys[P.faites + k]]);
    assert.equal(ronds.length, TOUR.length - (o.faites ?? 0)); assert.ok(ecart(ronds, l) <= 1, `ondes ${graine}, ligne ${o.ligne} : ${ecart(ronds, l).toFixed(1)} px`);
  }
});
