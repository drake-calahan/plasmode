// Décisions 206 (d, f) et 208 (b 4) du J3 (cahier, § 0.88 et § 0.90), lot T2b-4 : une bulle de première rencontre, ou une proposition, se lit en bas, à la place de la ligne du
// carnet, et ne se pose plus sur la carte : elle y cachait le compte d'une coupe d'Azur (L05 du premier passage de lecture). Plus de trait : quatre coins crème entourent ce
// qu'elle désigne. La ligne du carnet qu'elle remplace attend son tour, et a toutes ses secondes ensuite.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { creerEmergences, creerHud, disposition, modeleHud, placeBulle, LARGEUR_BULLE, STYLE } from '../src/interface/hud.js';
import { casesBarre } from '../src/interface/ordres.js';
import { creerCarnetActe1, avecAnnonces, DUREE_LIGNE } from '../src/interface/carnet.js';
import { avecAttente, ligneDuBas } from '../src/interface/ligne-bas.js';
import { COULEURS_SIGNES } from '../src/interface/signes.js';
import { RAYON_TETE, SOMMET_EPINGLE } from '../src/interface/selection.js';
import { poserBoite, creerCamera, redimensionner, versEcran } from '../src/interface/camera.js';
import { TYPES_EPINGLE } from '../src/interface/lecteur-trame.js';
import { creerDocument, role, visible } from './aides/dom.mjs';
import { lireLieu } from './aides/s1.mjs';
import { CORPS, lire, pageDe } from './aides/signes-206.mjs';

const TAILLES = [[1400, 966], [823, 707], [390, 844]], LIEU = lireLieu('contact'), NOTIONS = [...LIEU.notions, ...(LIEU.aides ?? [])], src = f => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8');
const TEXTE = 'Ton Appel : ton corps pousse vers cette épingle.', monde = (x, y, plus = {}) => ({ id: `b${x}-${y}`, titre: 'Première fois', texte: TEXTE, partante: false, ancre: { genre: 'monde', x, y, place: null }, ...plus });
/** La page à cette taille, avec la barre d'ordres du lieu, comme la vraie ; `b(bulle, o)` : la bulle du modèle. */
function page([l, h]) {
  const d = disposition(l, h, { j2: true, u1: l > h, portraitU1: l <= h, barre: casesBarre(NOTIONS) }), camera = creerCamera({ largeur: 104, hauteur: 104, j2: true }), sortie = {}; redimensionner(camera, l, h, d.marges); poserBoite(camera, { cx: 52.5, cy: 52.5, rayon: 50 });
  return { d, camera, l, h, b: (bulle, { epingles = [], etat = {}, neuf = false } = {}) => modeleHud({ vue: lire([], { epingles }), etat, camera, disposition: d, notions: NOTIONS, bulle }, neuf ? {} : sortie).bulle };
}
const coupe = (a, b) => Math.min(a.x + a.l, b.x + b.l) - Math.max(a.x, b.x) > 1 && Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) > 1;
const PANNEAUX = ['objectif', 'menace', 'economie', 'lentille', 'temps', 'plus', 'moins', 'pouls', 'lame', 'barre', 'carnetPage', 'addition', 'tresor', 'alterne'];
const surEpingle = (p, x, y) => { const q = versEcran(p.camera, x + 0.5, y + 0.5); return { x: q.x - RAYON_TETE, y: q.y - SOMMET_EPINGLE, l: 2 * RAYON_TETE, h: SOMMET_EPINGLE + 2 }; };

// ---------------------------------------------------------------- sa place

test('208 b, 4 : la bulle prend la place de la ligne du carnet, son bas sur le bas de la ligne, où que soit ce qu\'elle désigne', () => {
  for (const T of TAILLES) {
    const p = page(T), C = p.d.places.carnet; let vues = 0;
    for (let y = 8; y <= 60; y += 6) for (let x = 12; x <= 92; x += 8) {
      const b = p.b(monde(x, y), { neuf: true }); vues++; assert.deepEqual([b.x, b.l, Math.round(b.y + b.h)], [C.x, C.l, Math.round(C.y + C.h)], `${T}, (${x}, ${y})`);
    }
    assert.ok(vues > 90); const b = p.b({ ...monde(0, 0), id: 'delie', ancre: { genre: 'place', place: 'economie', x: 0, y: 0 } }, { neuf: true }); assert.deepEqual([b.x, Math.round(b.y + b.h)], [C.x, Math.round(C.y + C.h)], `${T} : celle du Délié aussi`);
    for (const nom of PANNEAUX) if (p.d.places[nom]) assert.ok(!coupe(b, p.d.places[nom]), `${T} : ${nom}`);
  }
});
test('208 b, 4 : elle monte de ce qu\'il faut, et pas plus, au-dessus d\'une feuille, d\'une question, d\'une épingle, de ce qu\'elle désigne', () => {
  for (const T of TAILLES) {
    const p = page(T), P = p.d.places, C = P.carnet, feuille = { genre: 'coeur', rang: 0, x: 52, y: 52, puces: [] };
    const f = p.b(monde(40, 30), { etat: { feuille }, neuf: true }); assert.ok(!coupe(f, P.feuille), `${T} : la feuille`); for (const nom of PANNEAUX) if (P[nom]) assert.ok(!coupe(f, P[nom]), `${T}, feuille ouverte : ${nom}`);
    if (P.legende) { const g = p.b(monde(40, 30), { etat: { feuille, lentille: 1 }, neuf: true }); assert.ok(!coupe(g, P.legende) && !coupe(g, P.feuille), `${T} : la légende d'une lentille ouverte`); }
    if (T[0] < T[1]) continue;   // au portrait la ligne est sous le disque : aucune épingle dessous
    let montees = 0;
    for (let y = 70; y <= 98; y += 2) for (let x = 30; x <= 74; x += 4) {
      if (Math.hypot(x - 52, y - 52) > 48) continue;
      const seule = p.b(monde(x, y), { neuf: true }), q = versEcran(p.camera, x + 0.5, y + 0.5); assert.ok(!coupe(seule, { x: q.x - 8, y: q.y - 8, l: 16, h: 16 }), `${T}, (${x}, ${y}) : le point`);
      const b = p.b(monde(20, 30), { epingles: [{ numero: 3, x, y, t0: 100 }], neuf: true }), E = surEpingle(p, x, y); assert.ok(!coupe(b, E), `${T}, (${x}, ${y}) : l'épingle`); assert.equal(b.x, C.x);
      if (coupe({ ...C, y: C.y + C.h - b.h, h: b.h }, E)) { montees++; assert.ok(b.y < C.y + C.h - b.h && b.y + b.h > E.y - 24 * p.d.e - 4, `${T}, (${x}, ${y}) : ${b.y} pour une épingle à ${E.y}`); } else assert.equal(Math.round(b.y + b.h), Math.round(C.y + C.h));
    }
    assert.ok(montees > 3, `${T} : ${montees}`);
  }
});
test('208 b, 4 : aucune place à sa largeur au-dessus de la ligne : plus étroite, elle se glisse à côté, dans l\'écran, sans rien couvrir', () => {
  for (const T of TAILLES.slice(0, 2)) {
    const p = page(T), epingles = [10, 21, 32, 43, 54, 65].map((y, k) => ({ numero: 10 + k, x: 52, y, t0: 100 })), b = p.b(monde(20, 40), { epingles, etat: { feuille: { genre: 'coeur', rang: 0, x: 52, y: 52, puces: [] } }, neuf: true }), ou = `${T}`;
    assert.equal(Math.round(b.l), Math.round(LARGEUR_BULLE * p.d.e), ou); assert.ok(b.x >= 0 && b.y >= 0 && b.x + b.l <= p.l && b.y + b.h <= p.h, `${ou} : ${b.x}, ${b.y}`);
    for (const e of epingles) assert.ok(!coupe(b, surEpingle(p, e.x, e.y)), `${ou} : l'épingle en ${e.y}`); for (const nom of PANNEAUX) if (p.d.places[nom]) assert.ok(!coupe(b, p.d.places[nom]), `${ou} : ${nom}`); assert.ok(!coupe(b, p.d.places.feuille), `${ou} : la feuille`);
  }
});
test('208 b, 4 : la même bulle garde sa place d\'une image à l\'autre tant qu\'elle y tient ; une autre reprend la place du bas', () => {
  const p = page(TAILLES[0]), C = p.d.places.carnet, bas = Math.round(C.y + C.h), E = [{ numero: 3, x: 52, y: 95, t0: 100 }], B = monde(20, 30);
  const y0 = { ...p.b(B) }; assert.equal(Math.round(y0.y + y0.h), bas); const haut = { ...p.b(B, { epingles: E }) }; assert.ok(haut.y < y0.y); const apres = { ...p.b(B) }; assert.equal(apres.y, haut.y, 'elle ne redescend pas sous les yeux'); const autre = p.b(monde(70, 30)); assert.equal(Math.round(autre.y + autre.h), bas);
});
test('208 b, 4 : plus de trait, ni dans le modèle, ni dans la page ; la croix et la carte pleine tiennent', () => {
  const document = creerDocument(), hud = creerHud({ document, racine: document.body, controle: { bouton() { return true; } }, fermerBulle() {} }), d = hud.disposer(1400, 966, { j2: true, u1: true }), p = page(TAILLES[0]);
  const m = modeleHud({ vue: lire([]), etat: {}, camera: p.camera, disposition: d, bulle: monde(40, 40) }, {}); hud.image(m); assert.equal(m.bulle.trait, undefined); assert.ok(visible(role(document.body, 'bulle'))); assert.equal(role(document.body, 'bulle-trait'), null); assert.ok(!STYLE.includes('bulle-trait'));
});

// ---------------------------------------------------------------- la ligne du carnet attend

/** Un carnet à une ligne : `texte`, de `debut` à `fin` de son temps à lui ; il note ce qu'on lui dit et quand. */
const carnet = (debut = 2, fin = 10, plus = {}) => { const recu = []; let t = 0; const ligne = { id: 'l', texte: 'Une ligne.', debut, fin, ...plus }; return { recu, commencer(q) { recu.push(['commencer', q]); }, trame(v, q) { recu.push(['trame', q]); }, evenement(e, q) { recu.push([e, q]); return true; }, avancer(q) { t = q; }, ligne: () => (t >= debut && t < fin ? ligne : null), page: () => 'la page' }; };
const BULLE = { id: 'epingle' };

test('206 d : la ligne que la bulle remplace revient après elle, avec le temps qui lui restait', () => {
  const c = avecAttente(carnet()), voir = (t, bulle) => { c.avancer(t); return ligneDuBas(c, bulle, t)?.texte ?? null; };
  assert.deepEqual([voir(1, null), voir(5, null), voir(5, BULLE), voir(9, BULLE), voir(14.9, BULLE)], [null, 'Une ligne.', null, null, null]);
  assert.deepEqual([voir(15, null), voir(19.9, null), voir(20.1, null)], ['Une ligne.', 'Une ligne.', null], 'cinq secondes lues, cinq encore'); assert.equal(c.page(), 'la page');
});
test('206 d : une ligne qui naît sous la bulle attend la fin de la bulle, et vit entière ; deux bulles de suite n\'en font qu\'une attente', () => {
  const c = avecAttente(carnet(6, 12)), voir = (t, bulle) => { c.avancer(t); return ligneDuBas(c, bulle, t)?.texte ?? null; };
  voir(4, BULLE); voir(10, { id: 'azur' }); assert.equal(voir(20, null), null, 'elle naît deux secondes après'); assert.equal(voir(22, null), 'Une ligne.'); assert.equal(voir(27.9, null), 'Une ligne.'); assert.equal(voir(28.1, null), null);
});
test('206 d : ce que le carnet reçoit sous une bulle lui arrive au temps où il s\'est arrêté', () => {
  const s = carnet(), c = avecAttente(s); c.commencer(0); c.avancer(3); ligneDuBas(c, BULLE, 3); c.trame({}, 8); assert.equal(c.evenement('coupe', 9), true); ligneDuBas(c, null, 10); c.trame({}, 12); assert.deepEqual(s.recu, [['commencer', 0], ['trame', 3], ['coupe', 3], ['trame', 5]]);
});
test('206 d, 199 a : une annonce du ressenti attend aussi ; celle qui ne tient plus s\'en va sans se montrer', () => {
  const c = avecAttente(avecAnnonces(creerCarnetActe1({ lieu: 'detour' }))), voir = (t, bulle) => { c.avancer(t); return ligneDuBas(c, bulle, t)?.texte ?? null; }; let vrai = true;
  voir(0, BULLE); c.annoncer({ cle: 'a', texte: 'A' }, 1); c.annoncer({ cle: 'b', texte: 'B', tient: () => vrai }, 2); assert.equal(voir(9, BULLE), null); assert.equal(voir(10, null), 'A'); assert.equal(voir(10 + DUREE_LIGNE - 0.2, null), 'A'); vrai = false; assert.notEqual(voir(10 + DUREE_LIGNE + 0.2, null), 'B');
});
test('S1 § 3.5, 206 d : une ligne qui dit la même chose que la bulle ne revient pas après elle', () => {
  const c = avecAttente(carnet(2, 10, { id: 'detour.repu' })), voir = (t, bulle) => { c.avancer(t); return ligneDuBas(c, bulle, t)?.texte ?? null; };
  assert.equal(voir(3, { id: 'repu' }), null); assert.equal(voir(9, { id: 'repu' }), null); voir(11, { id: 'repu' }); assert.equal(voir(12, null), null);
  assert.equal(ligneDuBas(null, BULLE, 0), null, 'sans carnet'); });
test('206 d : la page et la sonde d\'écran demandent la ligne du bas à la même règle', () => {
  for (const f of [src('jeu/principal.js'), readFileSync(new URL('../tools/sondes/carte-204.mjs', import.meta.url), 'utf8')]) { assert.match(f, /avecAttente\(avecAnnonces\(/); assert.match(f, /ligneDuBas\(carnet, /); assert.doesNotMatch(f, /redite\(/); }
});
test('J1-15, 206 d : le nom du premier Tronc se montre tant que sa ligne est à l\'écran, même venue plus tard que son heure', () => {
  const suivi = creerEmergences(), v = lire([], { structures: [{ numero: 11, t: 'tronc', cellules: CORPS.slice(-8, -1).map(([x, y]) => [x, y]) }] }), ligne = { texte: 'Tout passe par lui.', debut: 2, fin: 8, puce: { identite: 11, cellule: 0 } };
  assert.deepEqual(suivi.actives(v, 50, ligne).map(a => a.nom), ['Tronc']); assert.deepEqual(suivi.actives(v, 50, null), []);
});

// ---------------------------------------------------------------- ce qu'elle désigne

const CREME = '#f1ead6', cadres = q => q.N.traits.filter(t => t.couleur === CREME && t.n === 4);
const boite = t => { const L = t.chemins.flat(); return { x0: Math.min(...L.map(p => p[0])), y0: Math.min(...L.map(p => p[1])), x1: Math.max(...L.map(p => p[0])), y1: Math.max(...L.map(p => p[1])) }; };

test('206 b (5), 208 b, 4 : quatre coins crème entourent ce que la bulle désigne, bordés de noir ; une bulle qui s\'efface, ou qui ne désigne rien sur la carte, n\'en a pas', () => {
  assert.equal(COULEURS_SIGNES.creme, CREME);
  for (const [l, h] of TAILLES) {
    const q = pageDe(lire([]), { l, h, bulle: monde(40, 30) }), T = cadres(q); assert.equal(T.length, 1, `${l}`);
    const B = boite(T[0]), c = versEcran(q.camera, 40.5, 30.5); assert.ok(Math.abs((B.x0 + B.x1) / 2 - c.x) < 1 && Math.abs((B.y0 + B.y1) / 2 - c.y) < 1); assert.ok(B.x1 - B.x0 >= 24 && B.x1 - B.x0 <= 60 * q.d.e, `${B.x1 - B.x0}`);
    for (const L of T[0].chemins) { assert.equal(L.length, 3, 'un coin : deux branches'); const [x, y] = L[1]; assert.ok((x === B.x0 || x === B.x1) && (y === B.y0 || y === B.y1)); for (const k of [0, 2]) assert.ok(Math.hypot(L[k][0] - x, L[k][1] - y) <= (B.x1 - B.x0) * 0.4, 'les côtés restent ouverts'); }
    assert.ok(q.N.traits.some(t => t.couleur === COULEURS_SIGNES.noir && t.n === 4 && t.epais > T[0].epais), 'un bord noir');
    assert.equal(cadres(pageDe(lire([]), { l, h, bulle: monde(40, 30, { partante: true }) })).length, 0); assert.equal(cadres(pageDe(lire([]), { l, h })).length, 0);
    assert.equal(cadres(pageDe(lire([]), { l, h, bulle: { ...monde(0, 0), ancre: { genre: 'place', place: 'economie', x: 0, y: 0 } } })).length, 0);
  }
});
test('208 b, 4 : autour d\'une épingle, de sa pointe à sa tête ; autour d\'un cœur ou d\'un flocon, de tout ce qu\'on en voit', () => {
  const v = lire([], { epingles: [{ numero: 3, x: 40, y: 30, t0: 100, type: TYPES_EPINGLE.etendue }] }), q = pageDe(v, { bulle: monde(40, 30) }), B = boite(cadres(q)[0]), p = versEcran(q.camera, 40.5, 30.5);
  assert.ok(B.y0 < p.y - SOMMET_EPINGLE && B.y1 > p.y && B.x0 < p.x - RAYON_TETE && B.x1 > p.x + RAYON_TETE); assert.ok(B.y1 - p.y < 12 && p.y - SOMMET_EPINGLE - B.y0 < 12, 'au plus près');
  const c = pageDe(lire([]), { bulle: monde(52, 52) }), K = boite(cadres(c)[0]), coeur = c.s.coeurs[0]; assert.ok(K.x0 < coeur.x - coeur.r && K.x1 > coeur.x + coeur.r && K.y0 < coeur.y - coeur.r && K.y1 > coeur.y + coeur.r);
});
