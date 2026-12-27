// Tâche T2b-12, décision 226 b : une feuille prend la hauteur de son contenu, et ne couvre pas le trait qu'elle annonce. La carte glisse pour que le trait et son épingle restent visibles, puis revient
// quand la feuille se ferme, sauf si le joueur l'a bougée. Relevé avant (docs/v2/s1/lot-t2b-12.md) : 130 px vides sous la feuille de la Poussée à 1400 × 966 ; à deux fois la taille, un trait sur cinq
// couvert de plus d'un dixième à 823 × 707. Deux garde-fous : moins d'un quart de seconde à l'aller comme au retour, et un toucher posé pendant le mouvement vise ce que le joueur voyait en posant le doigt.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { creerDocument, role } from './aides/dom.mjs';
import { creerHud, modeleHud, disposition } from '../src/interface/hud.js';
import { creerEcranJ2 } from '../src/interface/ecran-j2.js';
import { creerControle } from '../src/interface/controle.js';
import { creerCamera, redimensionner, poserBoite, versEcran, deplacer, allerAuPalier, animer } from '../src/interface/camera.js';
import { casesBarre } from '../src/interface/ordres.js';
import { TETE_EPINGLE } from '../src/interface/selection.js';
import { descriptionEveil } from './aides/eveil-trame.mjs';
import { vueDe } from './aides/viser-163.mjs';
import { CORPS, AZUR } from './aides/ordres-s2c1.mjs';
import { mesurer, TAILLES } from '../tools/sondes/feuille-t2b12.mjs';

const V = await import('../src/interface/vue-feuille.js').catch(() => ({})), pas = nom => (typeof V[nom] === 'function' ? V[nom] : () => assert.fail(`${nom} : pas encore`));
const BARRE = casesBarre(['appel', 'cran', 'poussee', 'rendre', 'coupe', 'morsure', 'traiter', 'curiosite', 'priorite', 'tenir', 'route', 'relier']);
const place = e => ({ x: parseFloat(e.style.left), y: parseFloat(e.style.top), l: parseFloat(e.style.width), h: e.offsetHeight ?? 0 });

// ---------------------------------------------------------------- la hauteur
/** La page (HUD et écran du J2) à cette taille, avec sa barre ; `image(etat, haut, fantome)` : une image, la feuille ayant `haut` px de contenu. */
function page([L, H]) {
  const document = creerDocument(), controle = { bouton: () => true, etat: () => ({}) }, hud = creerHud({ document, racine: document.body, controle }), ecran = creerEcranJ2({ document, hud: hud.racine, controle });
  hud.disposer(L, H, { u1: true, j2: true, barre: BARRE }); const d = ecran.disposer(L, H, { u1: true, j2: true, barre: BARRE }), un = n => role(document.body, n);
  const c = creerCamera({ largeur: 104, hauteur: 104, j2: true }); redimensionner(c, L, H, d.marges); poserBoite(c, { cx: 52, cy: 52, rayon: 50 });
  const vue = vueDe(descriptionEveil({ corps: CORPS, etrangers: AZUR, epingles: [{ numero: 3, x: 60, y: 40, t0: 100 }], jetons: { libres: 1 }, coeurs: [{ x: 52, y: 52 }], gisements: [], taches: [], tic: 300 }));
  const hauteur = pas('creerHauteurFeuille')({ racine: hud.racine, document }); let t = 1000;
  return { d, un, document, hauteur, image(ouvert, haut, fantome = null, ms = 16) {
    const etat = { jalons: [], ...ouvert }; t += ms; hauteur.avant(d, etat); const e = un('feuille'); Object.defineProperty(e, 'offsetHeight', { get: () => Math.min(haut, parseFloat(e.style.maxHeight) || Infinity), configurable: true });   // comme un navigateur : la hauteur du contenu, bornée
    // (lot T2b-20) au portrait, la page lit le bas de son contenu, enfant par enfant (feuille-doigt.js) : le dernier finit à `haut`, ses 10 px de bord compris
    if (d.portrait) for (const role of ['feuille', 'fantome']) { const q = un(role); q.children.forEach((x, k) => { x.offsetTop = 0; Object.defineProperty(x, 'offsetHeight', { value: k === q.children.length - 1 ? haut - 10 : 0, configurable: true }); }); }
    const m = modeleHud({ vue, etat, camera: c, disposition: d, notions: ['morsure', 'poussee'] }); hud.image(m); if (fantome !== null) m.fantome = { nom: 'Poussée', texte: fantome, confirmer: 'Confirmer', inactif: false }; ecran.image(m, vue, c, etat, {});
    return hauteur.image(d, m, etat, t);
  } };
}
const EPINGLE = { feuille: { genre: 'epingle', numero: 3, rang: 0, x: 60, y: 40, puces: [] } }, POUSSER = { ...EPINGLE, fantome: { type: 'pousser', epingle: 3 } };

// (refondu, décision 254 b 1, lot T2b-20 : au portrait, une feuille qui ne tient pas sous la rangée Lentille, Pouls, zoom la couvre, et l'aperçu d'un acte prend la place de la feuille. Forme d'avant : « au portrait »,
// jamais plus haute que sa place sous la rangée ; la bande de l'aperçu, puis la feuille dessous)
test('226 b : une feuille prend la hauteur de son contenu, pas plus ; au paysage son bas ne bouge pas, la bande de l\'aperçu et les puces la suivent ; au portrait son haut ne bouge pas', () => {
  for (const taille of TAILLES) {
    const p = page(taille), ou = taille.join(' × '), avant = { ...p.d.places.feuille }, puces = { ...p.d.places.puces }, bas = avant.y + avant.h;
    for (const haut of [90, 121]) {
      p.image(EPINGLE, haut); const F = p.d.places.feuille, e = place(p.un('feuille'));
      assert.equal(F.h, haut, `${ou} : ${haut} px de contenu, une feuille de ${F.h}`); assert.equal(e.y, F.y, `${ou} : la feuille est là où l'écran la croit`);
      if (p.d.portrait) { assert.equal(F.y, avant.y, ou); assert.equal(p.d.places.puces.y, puces.y, ou); }
      else { assert.equal(F.y + F.h, bas, `${ou} : son bas`); assert.equal(F.y - p.d.places.puces.y, avant.y - puces.y, `${ou} : les puces, au-dessus`); assert.equal(parseFloat(p.un('puces').style.top), p.d.places.puces.y, `${ou} : leur rangée`); }
    }
    p.image(POUSSER, 100, 'Pousser · 12 cellules'); const F = p.d.places.feuille, b = p.un('fantome'), hb = parseFloat(b.style.top) + parseFloat(b.style.height);
    if (p.d.portrait) assert.ok(parseFloat(b.style.top) === avant.y && F.y === avant.y && hb === F.y + F.h, `${ou} : l'aperçu a pris la place de la feuille`); else assert.ok(hb <= F.y && F.y - hb <= F.y - p.d.places.puces.y - p.d.places.puces.h, `${ou} : la bande de l'aperçu touche la feuille`);
    p.image(EPINGLE, 2000); if (p.d.portrait) assert.deepEqual([p.d.places.feuille.y, p.d.places.feuille.h], [p.d.places.lentille.y, avant.h + p.d.places.pause.h], `${ou} : la rangée des boutons couverte, elle défile`); else { assert.equal(p.d.places.feuille.h, avant.h, `${ou} : jamais plus haute qu'avant, elle défile`); assert.equal(parseFloat(p.un('feuille').style.maxHeight), avant.h, `${ou} : à l'écran aussi`); }
  }
});

test('226 b : fermée, ou le panneau Pouls ouvert, la place entière revient avant que l\'écran la lise ; une hauteur neuve demande l\'image qui suit, une hauteur gardée non', () => {
  for (const taille of TAILLES) {
    const p = page(taille), ou = taille.join(' × '), avant = { ...p.d.places.feuille }, puces = { ...p.d.places.puces };
    assert.equal(p.image(EPINGLE, 90), true, ou); assert.equal(p.image(EPINGLE, 90), false, ou);
    for (const etat of [{ feuille: null }, { feuille: { genre: 'pouls', puces: [] } }]) { p.hauteur.avant(p.d, etat); assert.deepEqual({ ...p.d.places.feuille }, avant, ou); assert.deepEqual({ ...p.d.places.puces }, puces, ou); p.image(EPINGLE, 90); }
  }
});

test('226 b : [Pousser] pressé, la feuille se resserre et la bande de l\'aperçu descend : un second clic au même endroit, dans la demi-seconde, n\'atteint ni [Confirmer] ni la carte ; une ligne de moins ne garde rien', () => {
  for (const taille of TAILLES.slice(0, 2)) {
    const p = page(taille), ou = taille.join(' × '); p.image(EPINGLE, 180); const F = { ...p.d.places.feuille }; p.image(EPINGLE, 160); const garde = () => p.un('feuille-garde');
    assert.ok(garde() === null || garde().hidden, `${ou} : une ligne de moins`);
    p.image(EPINGLE, 106); p.image(POUSSER, 100, 'Pousser · 12 cellules'); assert.ok(garde() === null || garde().hidden, `${ou} : une autre feuille, presque de même hauteur`);
    p.image(EPINGLE, 180); p.image(POUSSER, 100, 'Pousser · 12 cellules'); const g = garde(); assert.ok(g !== null && !g.hidden, `${ou} : la place quittée prend le toucher`);
    assert.deepEqual([parseFloat(g.style.top), parseFloat(g.style.left), parseFloat(g.style.width), parseFloat(g.style.height)], [F.y, F.x, F.l, F.h], ou);
    p.image(POUSSER, 100, 'Pousser · 12 cellules', 400); assert.ok(!garde().hidden, ou); p.image(POUSSER, 100, 'Pousser · 12 cellules', 150); assert.ok(garde().hidden, `${ou} : après une demi-seconde, [Confirmer] répond`);
  }
});

test('226 b : au paysage, les boutons d\'une feuille tiennent à son bas, qui ne bouge pas : une ligne de plus ou de moins ne les déplace pas', () => {
  assert.match(readFileSync(new URL('../src/interface/hud.js', import.meta.url), 'utf8'), /\.hud \.feuille-j2\[data-forme="paysage"\] section\.decision \{ align-self: flex-end; \}/);
});

test('226 b : sous une feuille ouverte, les panneaux se mesurent, qu\'une bulle soit montrée ou non : le trait s\'écarte de leur taille vraie', () => {
  for (const taille of TAILLES.slice(0, 2)) {
    const p = page(taille); Object.defineProperty(p.un('economie'), 'offsetHeight', { get: () => 61, configurable: true }); Object.defineProperty(p.un('economie'), 'offsetWidth', { get: () => p.d.places.economie.l, configurable: true });
    p.image(EPINGLE, 90); assert.equal(p.d.vraies?.economie.h, 61, taille.join(' × '));
  }
});

// ---------------------------------------------------------------- le plus court glissement
const ZONE = { x0: 0, y0: 0, x1: 1000, y1: 640 }, FEUILLE = { x: 60, y: 440, l: 820, h: 200 };
const droite = (x0, y0, x1, y1) => [[[x0, y0], [x1, y1]]];
const couverts = (T, r, q = { dx: 0, dy: 0 }) => T.reduce((n, l) => n + l.slice(1).reduce((s, b, k) => { const a = l[k], d = Math.hypot(b[0] - a[0], b[1] - a[1]); let c = 0; for (let i = 0; i <= d; i++) { const x = a[0] + (b[0] - a[0]) * i / d + q.dx, y = a[1] + (b[1] - a[1]) * i / d + q.dy; if (r.some(o => x >= o.x && x < o.x + o.l && y >= o.y && y < o.y + o.h) || x < 0 || y < 0 || x > 1000 || y > 640) c++; } return s + c; }, 0), 0);
const glisse = (T, cles, rects, zone = ZONE) => pas('glissePour')(pas('semer')(T, cles), rects, zone);

test('226 b : un trait que rien ne couvre laisse la carte où elle est, même s\'il frôle la feuille', () => {
  assert.deepEqual(glisse(droite(300, 100, 500, 430), [[500, 430]], [FEUILLE]), { dx: 0, dy: 0 });
});

test('226 b : la carte glisse au plus court vers la place libre : ni sous la feuille, ni sous un panneau, tout le trait et son épingle visibles', () => {
  const a = glisse(droite(400, 200, 500, 500), [[500, 500], [500, 480]], [FEUILLE]); assert.ok(a.dx === 0 && a.dy <= -60 && a.dy >= -80, `vers le haut, juste assez : ${JSON.stringify(a)}`);
  // un panneau occupe le haut : monter couvrirait la tête du trait, la carte va de côté
  const P = { x: 0, y: 0, l: 520, h: 300 }, T = droite(400, 320, 500, 500), b = glisse(T, [[500, 500]], [FEUILLE, P]); assert.equal(couverts(T, [FEUILLE, P], b), 0, JSON.stringify(b)); assert.ok(b.dx > 0, 'à droite du panneau');
  // au bord de la feuille : un petit pas de côté vaut mieux que toute sa hauteur
  const U = droite(870, 200, 870, 600), c = glisse(U, [[870, 600]], [FEUILLE]); assert.equal(couverts(U, [FEUILLE], c), 0); assert.ok(Math.abs(c.dy) < 1 && c.dx >= 10 && c.dx <= 30, JSON.stringify(c));
});

test('226 b : un trait plus grand que la place libre montre d\'abord l\'épingle et la fin du trait', () => {
  const T = droite(500, -300, 500, 620), q = glisse(T, [[500, 620], [500, 600]], [{ ...FEUILLE, x: 0, l: 1000 }]);
  assert.ok(620 + q.dy < 440 && 620 + q.dy > 380, `l'épingle au-dessus de la feuille, le plus de trait possible derrière elle : ${JSON.stringify(q)}`);
});

test('226 b : l\'épingle passe avant la fin du trait, même au début d\'un trait qui ne tient pas ; et la carte ne sort pas du terrain pour cela', () => {
  const q = glisse(droite(500, 700, 500, -100), [[500, 700]], []); assert.ok(700 + q.dy <= 640, `l'épingle est à ${700 + q.dy}`);
  // le plus court est à droite, où la carte s'arrête : elle monte
  const U = droite(870, 200, 870, 600), b = pas('glissePour')(pas('semer')(U, [[870, 600]]), [FEUILLE], ZONE, { x0: -500, x1: 0, y0: -500, y1: 500 }); assert.equal(couverts(U, [FEUILLE], b), 0, JSON.stringify(b)); assert.ok(b.dx <= 0 && b.dy <= -160, JSON.stringify(b));
});

test('226 b : à longueur égale, un trait plus grand que la place libre perd son début plutôt que sa fin', () => {
  const q = glisse(droite(500, 100, 500, 800), [], []); assert.ok(800 + q.dy <= 640 && 800 + q.dy > 610, `sa fin est à ${800 + q.dy}`);
});

test('226 b : la carte ne traverse pas l\'écran pour montrer quelques pixels de plus d\'un trait qui ne tient pas', () => {
  const q = glisse(droite(500, 0, 500, 650), [[500, 650]], [{ ...FEUILLE, y: 610, h: 30 }]); assert.ok(Math.abs(q.dx) < 5 && q.dy <= -50 && q.dy > -80, `sa fin, au-dessus de la feuille ; à côté d'elle, à 390 px de là, trente pixels de plus : ${JSON.stringify(q)}`);
});

// ---------------------------------------------------------------- ce qui couvre, ce que l'écran annonce
const EPINGLE3 = [{ numero: 3, x: 60, y: 40, t0: 100 }, { numero: 5, x: 30, y: 70, t0: 100 }];
const trameNue = () => vueDe(descriptionEveil({ corps: CORPS, etrangers: AZUR, epingles: EPINGLE3, jetons: { libres: 1 }, coeurs: [{ x: 52, y: 52 }], gisements: [], taches: [], tic: 300 }));

test('226 b : ce qui couvre la carte sous une feuille ouverte : elle, la bande de l\'aperçu, ses puces, les panneaux à leur taille vraie, les boutons ; au portrait, la feuille, la bande et les puces', () => {
  for (const [L, H] of TAILLES) {
    const d = disposition(L, H, { j2: true, u1: true, barre: BARRE }), P = d.places, ou = `${L} × ${H}`, C = m => pas('couvrants')(d, { question: null, feuille: {}, fantome: null, puces: [], menace: null, ...m }), a = (l, r) => l.some(q => q.x === r.x && q.y === r.y && q.l === r.l && q.h === r.h);
    assert.ok(a(C({}), P.feuille), ou); assert.ok(a(C({ question: {} }), P.question ?? P.feuille), `${ou} : la question`); assert.equal(C({ feuille: null }).length, C({}).length - 1, `${ou} : fermée, elle ne couvre rien`);
    assert.equal(C({ fantome: {} }).length, C({}).length + 1, `${ou} : la bande de l'aperçu`); const p = C({ puces: [{ texte: 'Fil' }, { texte: 'Corps' }] }).find(q => q.y === P.puces.y && q.h === P.puces.h);
    assert.ok(p !== undefined && p.l > 80 && p.l < P.puces.l && Math.abs(p.x + p.l / 2 - P.puces.x - P.puces.l / 2) < 1, `${ou} : les puces, au milieu de leur rangée, à leur largeur : ${JSON.stringify(p)}`);
    if (d.portrait) { assert.equal(C({}).length, 1, ou); continue; }
    assert.ok(a(C({}), P.objectif), `${ou} : l'Objectif`); assert.equal(a(C({}), P.menace), false, `${ou} : sans menace, pas de panneau`); assert.ok(a(C({ menace: {} }), P.menace), `${ou} : la Menace`); assert.ok(a(C({}), P.lentille) && a(C({}), P.temps), `${ou} : les boutons`);
    d.vraies = { objectif: { ...P.objectif, h: 40 }, menace: { ...P.menace, h: 0 }, economie: { ...P.economie, h: 77 } }; const v = C({ menace: {} });
    assert.ok(a(v, d.vraies.objectif) && !a(v, P.objectif), `${ou} : l'Objectif, à sa taille vraie`); assert.ok(a(v, P.menace), `${ou} : pas encore mesuré, à celle de la disposition`); if (d.panneaux) assert.ok(a(v, d.vraies.economie), `${ou} : l'Économie`);
  }
});

test('226 b : ce que l\'écran annonce : le chemin et l\'épingle de sa feuille, pas ceux d\'une autre ; le tour de sa Poussée, la Lame, le trajet du cœur, l\'ordre qui attend une réponse, l\'épingle en pointillés, le corps de la feuille Traiter', () => {
  const camera = creerCamera({ largeur: 104, hauteur: 104, j2: true }); redimensionner(camera, 1400, 966, { bas: 60 }); poserBoite(camera, { cx: 52, cy: 52, rayon: 50 }); const vue = trameNue();
  const ch = (genre, rang, y) => ({ genre, rang, n: 3, xs: [100, 200, 300], ys: [y, y + 50, y] }), scene = { ordres: { chemins: [ch('passage', 0, 101), ch('pousse', 1, 202), ch('esquisse', -1, 303), ch('attendue', -1, 404)], poussees: [ch('apercu', 0, 505), ch('payee', 0, 606)] } };
  const services = [{ numero: 3, x0: 52, y0: 52, x1: 60, y1: 40 }, { numero: 5, x0: 52, y0: 52, x1: 30, y1: 70 }], px = (x, y) => { const p = versEcran(camera, x + 0.5, y + 0.5); return [p.x, p.y]; };
  const lire = (etat, s = scene) => pas('traitAnnonce')({ etat: { jalons: [], feuille: null, ...etat }, vue, scene: s, services, camera }), clesDe = T => Array.from({ length: T.nc }, (_, k) => [T.cx[k], T.cy[k]]), pres = (l, [x, y]) => l.some(q => Math.hypot(q[0] - x, q[1] - y) < 1);
  const ys = T => { const v = new Set(); for (let k = 0; k < T.n; k++) for (const y of [101, 202, 303, 404, 505, 606]) if (T.y[k] === y) v.add(y); return [...v].sort((a, b) => a - b); };
  assert.equal(lire({}), null);
  const e = lire(EPINGLE).trait, [ex, ey] = px(60, 40); assert.deepEqual(ys(e), [101], 'son chemin, pas celui de l\'autre épingle, ni une esquisse');
  for (const q of [[ex, ey], [ex - 7, ey - 20], [ex + 7, ey - 20], [100, 101], [300, 101]]) assert.ok(pres(clesDe(e), q), `sa pointe, sa tête, les deux bouts de sa Route : ${q}`);
  const f = lire({ feuille: { genre: 'epingle', numero: 5 } }, { ordres: { chemins: [], poussees: [] } }).trait; assert.ok(f.n > 5 && pres([[f.x[0], f.y[0]]], px(52, 52)) && pres([[f.x[f.n - 1], f.y[f.n - 1]]], px(30, 70)), 'sans chemin, son trait de service');
  assert.deepEqual(ys(lire(POUSSER).trait), [101, 505], 'et le tour que sa Poussée propose, pas celui d\'une Poussée payée');
  const l = lire({ fantome: { type: 'couper', x0: 40, y0: 40, x1: 60, y1: 60 } }).trait; assert.ok(l.n > 5 && pres(clesDe(l), px(40, 40)) && pres(clesDe(l), px(60, 60)), 'la Lame, ses deux bouts');
  const c = lire({ fantome: { type: 'deplacerCoeur', coeur: 0, x: 70, y: 52 } }).trait; assert.ok(c.n > 5 && pres([[c.x[0], c.y[0]]], px(52, 52)) && pres(clesDe(c), px(70, 52)), 'le cœur, et où il ira');
  const q = lire({ question: { x: 20, y: 20 } }).trait; assert.deepEqual(ys(q), [303]); assert.ok(pres(clesDe(q), [300, 303]) && pres(clesDe(q), px(20, 20)), 'l\'ordre qui attend la réponse, sa fin, et là où il a été donné');
  const w = lire({ feuille: { genre: 'attendue', x: 80, y: 30 } }).trait; assert.deepEqual(ys(w), [404]); assert.ok(pres(clesDe(w), px(80, 30)), 'l\'épingle en pointillés');
  const siennes = []; for (let i = 0; i < vue.N; i++) if (vue.proprio[i] === 2) siennes.push(i); for (const i of siennes.slice(0, -1)) vue.revele[i] = 1; const bas = siennes.at(-2), t = lire({ feuille: { genre: 'traiter', org: 2 } }).trait;
  assert.ok(pres(clesDe(t), px(bas % vue.W, Math.floor(bas / vue.W))), 'le bas de ce que le joueur voit du corps, sous la feuille Traiter');
  assert.ok(pres(clesDe(lire({ feuille: { genre: 'cellule', x: 33, y: 44 } }).trait), px(33, 44)), 'la cellule qu\'une autre feuille lit');
});

// ---------------------------------------------------------------- l'aller, le retour
/** Une carte et sa feuille : `voir(ouvert)` joue une image ; le trait va de `de` à `a`, en cellules. */
function scene({ cadence = 16, reduit = false, de = [50, 60], a = [55, 95], cle = 'A' } = {}) {
  const camera = creerCamera({ largeur: 104, hauteur: 104, j2: true }); redimensionner(camera, 1000, 700, { bas: 60 }); poserBoite(camera, { cx: 52, cy: 52, rayon: 50 });
  const M = pas('creerVueFeuille')({ camera, reduit: () => reduit }), s = { camera, M, t: 1000, cle, de, a, au: () => { const p = versEcran(camera, s.a[0], s.a[1]); return [p.x, p.y]; },
    image(ouvert = true, ms = cadence) { s.t += ms; animer(camera, ms / 1000); M.image(s.t); const p = versEcran(camera, s.de[0], s.de[1]); M.voir(ouvert ? { cle: s.cle, trait: pas('semer')([[[p.x, p.y], s.au()]], [s.au()]), rects: [FEUILLE], zone: ZONE } : null); return s; },
    pose: () => [camera.cx, camera.cy, camera.echelle], jouer(n, ouvert = true) { for (let k = 0; k < n; k++) s.image(ouvert); return s; } };
  return s;
}

test('226 b, garde-fou : l\'aller et le retour durent chacun moins d\'un quart de seconde, à toute cadence, et la carte revient exactement où elle était', () => {
  for (const cadence of [8, 16, 33, 66, 100, 150, 240]) {
    const s = scene({ cadence }), depart = s.pose(); let t0 = s.image().t, fin = null; for (let k = 0; k < 60; k++) { const q = s.pose().join(); s.image(); if (s.pose().join() !== q) fin = s.t; }
    assert.ok(fin !== null, `${cadence} ms : la carte a glissé`); assert.ok(fin - t0 < 250, `${cadence} ms par image : l'aller dure ${fin - t0} ms`); assert.ok(s.au()[1] < FEUILLE.y, `${cadence} ms : l'épingle est au-dessus de la feuille`);
    t0 = s.image(false).t; fin = null; for (let k = 0; k < 60; k++) { const q = s.pose().join(); s.image(false); if (s.pose().join() !== q) fin = s.t; }
    assert.ok(fin !== null && fin - t0 < 250, `${cadence} ms par image : le retour dure ${fin - t0} ms`); assert.deepEqual(s.pose(), depart, `${cadence} ms : la carte est revenue`);
  }
});

test('226 b : la carte ralentit en arrivant : aucun saut à la fin, à l\'aller comme au retour', () => {
  const s = scene(); for (const ouvert of [true, false]) { const pas0 = []; let q = s.pose(); for (let k = 0; k < 40; k++) { const p = s.image(ouvert).pose(); if (p[1] !== q[1]) pas0.push(Math.abs(p[1] - q[1])); q = p; } assert.ok(pas0.length > 6 && pas0.every((v, k) => k === 0 || v <= pas0[k - 1] + 1e-9), `${ouvert ? 'aller' : 'retour'} : ${pas0.map(v => v.toFixed(2))}`); }
});

test('226 b, garde-fou : sous « moins de mouvement », la carte se place d\'un coup, sans glisser, et revient de même', () => {
  const s = scene({ reduit: true }), depart = s.pose(), poses = new Set(); for (let k = 0; k < 30; k++) poses.add(s.image().pose().join()); assert.equal(poses.size, 2, 'une place, puis l\'autre'); assert.ok(s.au()[1] < FEUILLE.y);
  for (let k = 0; k < 30; k++) poses.add(s.image(false).pose().join()); assert.equal(poses.size, 2); assert.deepEqual(s.pose(), depart);
});

test('226 b : la carte ne revient pas si le joueur l\'a bougée ou agrandie pendant que la feuille était ouverte, et ne glisse plus sous elle ; la feuille suivante glisse de nouveau', () => {
  for (const [nom, bouger] of [['un glisser', c => deplacer(c, 40, 120)], ['un palier', c => allerAuPalier(c, 1, 500, 300)]]) {
    const s = scene().jouer(30); bouger(s.camera); s.jouer(80); const la = s.pose(); s.jouer(40); assert.deepEqual(s.pose(), la, `${nom} : la feuille ouverte, la carte reste où il l'a mise`);
    s.jouer(40, false); assert.deepEqual(s.pose(), la, `${nom} : fermée, elle y reste`);
    s.camera.cx = 52; s.camera.cy = 52; s.jouer(3, false); s.cle = 'B'; const q = s.pose(); s.jouer(30); assert.notDeepEqual(s.pose(), q, `${nom} : la feuille suivante glisse`); s.jouer(30, false); assert.deepEqual(s.pose(), q, `${nom} : et revient`);
  }
});

test('226 b : un trait qui s\'allonge à peine sous sa feuille (le corps pousse, le cœur marche) ne fait pas trembler la carte ; s\'il s\'allonge vraiment, elle le suit', () => {
  const s = scene({ de: [50, 0], a: [55, 110] }).jouer(30), la = s.pose(); for (let k = 0; k < 10; k++) { s.a = [55, 110 + 0.1 * (k + 1)]; s.image(); } s.jouer(20); assert.deepEqual(s.pose(), la);
  const t = scene().jouer(30), q = t.pose(); t.a = [55, 101]; t.jouer(30); assert.notDeepEqual(t.pose(), q); assert.ok(t.au()[1] < FEUILLE.y);
});

test('226 b : d\'une feuille à l\'autre, la carte ne fait pas l\'aller et retour : elle reste où le trait se voit, et revient à la fin où elle était avant la première', () => {
  const s = scene(), depart = s.pose(); s.jouer(30); const la = s.pose(); s.cle = 'B'; s.de = [50, 50]; s.a = [52, 80]; s.jouer(30); assert.deepEqual(s.pose(), la, 'le trait de la seconde se voit déjà'); s.jouer(30, false); assert.deepEqual(s.pose(), depart);
});

test('226 b : la feuille s\'ouvre pendant que la carte va ailleurs (un palier demandé) : le glissement attend qu\'elle soit arrivée, et le retour va là', () => {
  const s = scene(); allerAuPalier(s.camera, 1, 500, 560); s.jouer(120); const milieu = s.pose(); assert.ok(s.au()[1] < FEUILLE.y); s.jouer(40, false); assert.equal(s.camera.cible, null); const fin = s.pose(); assert.notDeepEqual(fin, milieu);
  const t = scene(); allerAuPalier(t.camera, 1, 500, 560); t.jouer(120, false); assert.deepEqual(fin.map(v => +v.toFixed(6)), t.pose().map(v => +v.toFixed(6)));
});

test('226 b, garde-fou, « ça part ailleurs » : un toucher posé pendant le mouvement vise ce que le joueur voyait en posant le doigt ; la carte attend le doigt, puis finit', () => {
  for (const [L, H, genre] of [[1400, 966, 'souris'], [823, 707, 'souris'], [823, 707, 'doigt']]) {
    const ou = `${L} × ${H}, ${genre}`, d = disposition(L, H, { j2: true, u1: true, barre: BARRE }), camera = creerCamera({ largeur: 104, hauteur: 104, j2: true }); redimensionner(camera, L, H, d.marges); poserBoite(camera, { cx: 52, cy: 52, rayon: 50 });
    const E = [{ numero: 3, x: 60, y: 96, t0: 100 }, { numero: 9, x: 44, y: 30, t0: 200 }], vue = vueDe(descriptionEveil({ corps: CORPS, etrangers: [], epingles: E, jetons: { libres: 1 }, coeurs: [{ x: 52, y: 52 }], gisements: [], taches: [], tic: 300 }));
    const c = creerControle({ camera, notions: ['appel', 'poussee'], priorite: true, hauteurFeuille: () => NaN }), M = pas('creerVueFeuille')({ camera, reduit: () => false }); M.suivre(c.gestes); c.trame(vue);
    let t = 1000; const image = () => { t += 16; c.image(t, 0.016); M.image(t); const f = c.etat().feuille; const px = n => { const e = E.find(q => q.numero === n), q = versEcran(camera, e.x + 0.5, e.y + 0.5); return [q.x, q.y]; };
      M.voir(f === null ? null : { cle: `epingle ${f.numero}`, trait: pas('semer')([], [px(f.numero)]), rects: [d.places.feuille], zone: { x0: 0, y0: 0, x1: L, y1: H - d.marges.bas } }); };
    const doigt = (phase, q) => { c.gestes.pointeur({ phase, id: 1, x: q.x, y: q.y, t, genre, bouton: 0 }); }, tete = e => { const q = versEcran(camera, e.x + 0.5, e.y + 0.5); return { x: q.x, y: q.y - TETE_EPINGLE }; };
    image(); { const q = tete(E[0]); doigt('bas', q); image(); doigt('haut', q); } image(); assert.equal(c.etat().feuille?.numero, 3, `${ou} : la feuille de la première épingle`);
    for (let k = 0; k < 3; k++) image(); const vu = tete(E[1]), cy = camera.cy; doigt('bas', vu); for (let k = 0; k < 6; k++) image(); assert.equal(camera.cy, cy, `${ou} : le doigt posé, la carte s'arrête`);
    doigt('haut', vu); image(); assert.equal(c.etat().feuille?.numero, 9, `${ou} : le toucher ouvre l'épingle que le joueur voyait sous son doigt`);
  }
  // un toucher sans effet (sur la feuille d'à côté, un survol) : le mouvement finit
  const s = scene().jouer(4), q = s.pose(), G = { pointeur() {}, annuler() {} }; s.M.suivre(G); G.pointeur({ phase: 'bas', id: 4 }); s.jouer(20); assert.deepEqual(s.pose(), q); G.pointeur({ phase: 'haut', id: 4 }); s.jouer(14); assert.ok(s.au()[1] < FEUILLE.y, 'le doigt levé, la carte finit son chemin');
  // la fenêtre perd la main pendant l'appui : aucun doigt ne reste noté
  const r = scene().jouer(4); r.M.suivre(G); G.pointeur({ phase: 'bas', id: 4 }); G.annuler(); r.jouer(20); assert.ok(r.au()[1] < FEUILLE.y);
});

// ---------------------------------------------------------------- sur de vraies parties
test('226 b : les six ordres d\'une vraie partie, à trois tailles et à deux grossissements : leur trait et leur épingle hors de la feuille, de l\'aperçu et des panneaux, sauf un trait plus grand que la place libre', () => {
  const vus = new Set(); for (const [graine, palier] of [[2, 1], [3, 2]]) for (const r of mesurer(graine, palier, { glisse: true })) {
    if (r.rate !== undefined) continue; assert.equal(r.glisse226, true, 'la sonde joue la règle neuve'); if (r.grand) continue; vus.add(r.quoi.split(' ')[0]);
    assert.ok(r.couvert + r.panneau + r.hors <= 0.1, `${r.taille}, × ${palier}, ${r.quoi} : ${r.couvert} sous la feuille, ${r.panneau} sous un panneau, ${r.hors} hors de l'écran`); assert.equal(r.epingle, false, `${r.taille}, × ${palier}, ${r.quoi} : l'épingle`);
  }
  assert.deepEqual([...vus].sort(), ['appel', 'coeur', 'lame', 'poussee', 'relier', 'route']);
});

// (vu aux images de la vraie page, Premier contact, partie 15, 1400 × 966) la bulle « Première rencontre » se posait sur le tour que la Poussée proposait
test('226 b : une bulle ne se pose pas non plus sur le trait qu\'une feuille ouverte annonce', () => {
  let temoins = 0;
  for (const [L, H] of TAILLES) {
    const d = disposition(L, H, { j2: true, u1: true, barre: BARRE }), camera = creerCamera({ largeur: 104, hauteur: 104, j2: true }); redimensionner(camera, L, H, d.marges); poserBoite(camera, { cx: 52, cy: 52, rayon: 50 });
    const vue = vueDe(descriptionEveil({ corps: CORPS, etrangers: AZUR, epingles: [{ numero: 3, x: 40, y: 40, t0: 100 }], jetons: { libres: 1 }, coeurs: [{ x: 52, y: 52 }], gisements: [], taches: [], tic: 300 }));
    const services = [{ numero: 3, x0: 66, y0: 52, x1: 40, y1: 40, detour: [60, 34], etat: 'plein' }], etat = { jalons: [], ...EPINGLE }, T = pas('traitAnnonce')({ etat, vue, scene: null, services, camera }).trait;
    const points = Array.from({ length: T.n }, (_, k) => [T.x[k], T.y[k]]), sur = b => points.filter(([x, y]) => x > b.x && x < b.x + b.l && y > b.y && y < b.y + b.h).length;
    for (let y = 24; y < 70; y += 6) for (let x = 30; x < 76; x += 6) {
      const bulle = { id: 'azur', titre: 'Première rencontre', texte: 'Azur, la rivale. Ses fils ne se rejoignent jamais.', ancre: { genre: 'monde', x, y } }, poser = datees => modeleHud({ vue, etat, camera, disposition: d, bulle, notions: ['appel'], datees }, {}).bulle;
      if (sur(poser([])) > 0) temoins++; const evite = []; pas('creerBulleCede')().avant({ trait: T }, bulle, evite); const b = poser(evite); assert.equal(sur(b), 0, `${L} × ${H}, ancre (${x}, ${y}) : la bulle sur ${sur(b)} points du trait`);
    }
  }
  assert.ok(temoins > 20, `des bulles posées sur le trait sans cela (témoin) : ${temoins}`);
});

// (vu à la vraie page, un téléphone couché de 823 × 411, à la taille du lieu) entre ses deux panneaux, une bulle n'a qu'une place, et c'est là que la carte amène le trait
test('226 b : faute de place hors du trait annoncé, la bulle attend que la feuille se ferme, et son temps avec elle ; elle revient alors', () => {
  const temoins = [];
  for (const [L, H] of [...TAILLES, [823, 411]]) {
    const d = disposition(L, H, { j2: true, u1: true, barre: BARRE }), camera = creerCamera({ largeur: 104, hauteur: 104, j2: true }); redimensionner(camera, L, H, d.marges); poserBoite(camera, { cx: 52, cy: 52, rayon: 50 });
    const vue = vueDe(descriptionEveil({ corps: CORPS, etrangers: AZUR, epingles: [{ numero: 3, x: 40, y: 40, t0: 100 }], jetons: { libres: 1 }, coeurs: [{ x: 52, y: 52 }], gisements: [], taches: [], tic: 300 }));
    // (T2b-16, décision 244) Formes d'avant : « Coupé, ce qui est derrière se délie. »
    const services = [{ numero: 3, x0: 48, y0: 44, x1: 40, y1: 40, detour: [36, 56], etat: 'plein' }], ouverte = { jalons: [], ...EPINGLE }, ou = `${L} × ${H}`, bulle = { id: 'pont', titre: 'Première fois', texte: 'Pont : un chemin seul entre deux parts de ton corps. Coupé, ce qui est derrière n\'est plus relié à ton cœur.', ancre: { genre: 'monde', x: 20, y: 52 } };
    const C = pas('creerBulleCede')(), trait = () => pas('traitAnnonce')({ etat: ouverte, vue, scene: null, services, camera });
    if (!d.portrait) { const { cx, cy } = trait().trait; camera.cx += (cx[0] - L / 2) / camera.echelle; camera.cy += (cy[0] - 85) / camera.echelle; }   // là où la carte glisse : au milieu, juste au-dessus de la feuille
    const T = trait().trait;
    const sur = b => { let n = 0; for (let k = 0; k < T.n; k++) if (T.x[k] > b.x && T.x[k] < b.x + b.l && T.y[k] > b.y && T.y[k] < b.y + b.h) n++; return n; };
    const image = (etat, A) => { const datees = [], m = modeleHud({ vue, etat, camera, disposition: d, bulle: C.avant(A, bulle, datees), notions: ['appel'], datees }, {}); C.apres(A, m); return m.bulle; };
    const seule = modeleHud({ vue, etat: ouverte, camera, disposition: d, bulle, notions: ['appel'], datees: pas('eviterTrait')(T, []) }, {}).bulle; temoins.push(sur(seule) > 0);
    for (let k = 0; k < 3; k++) { const b = image(ouverte, trait()); assert.equal(b === null, sur(seule) > 0, `${ou}, image ${k}`); assert.equal(C.cede(), b === null, ou); if (b !== null) assert.equal(sur(b), 0, ou); }
    assert.notEqual(image({ jalons: [], feuille: null }, null), null, `${ou} : la feuille fermée, elle revient`); assert.equal(C.cede(), false, ou);
  }
  assert.deepEqual(temoins, [false, false, false, true], 'à 823 × 411 seulement, aucune place (témoin)');
  const p = readFileSync(new URL('../src/jeu/principal.js', import.meta.url), 'utf8'); assert.match(p, /bulleCede\.avant\(/); assert.match(p, /bulleCede\.apres\(/); assert.match(p, /rencontres\.avancer\(temps, [^;]*bulleCede\.cede\(\)\)/);
});

test('226 b : la page joue ce glissement : le contrôle ne bouge plus la carte de lui-même, un doigt posé et « moins de mouvement » lui arrivent', () => {
  const p = readFileSync(new URL('../src/jeu/principal.js', import.meta.url), 'utf8');
  for (const m of [/creerVueFeuille\(\{[^\n]*prefers-reduced-motion: reduce/, /creerHauteurFeuille\(/, /hauteurFeuille: \(\) => NaN/, /let pareil = !forcer && !feuilleNeuve &&/, /vueFeuille\.image\(now\)/, /vueFeuille\.suivre\(controle\.gestes\)/, /vueFeuille\.voir\(annonce\(/]) assert.match(p, m);
});
