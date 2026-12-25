// Tâche S1-2f (décision 186 f du cahier du J3, § 0.68), quatre petites choses que S1-2c3 rendait au directeur (docs/v2/s1/lot-s1-2c3.md, § 7, points 11, 14, 16 et 19) :
// [D'abord] sur un Relier plein, le battement d'une case, les bulles de première rencontre au portrait, celle d'un Relier dont le passage s'ouvre.
// Mutations qui doivent faire échouer un essai : tools/sondes/mutations-s2f.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as F from '../src/logique/trame-format.js';
import { refusDabord, refusPoussee } from '../src/interface/offre.js';
import { modeleHud, disposition, creerHud, STYLE } from '../src/interface/hud.js';
import { creerEcranJ2 } from '../src/interface/ecran-j2.js';
import { casesBarre } from '../src/interface/ordres.js';
import { texteRefus } from '../src/interface/textes/ressenti.js';
import { creerRencontres, TEXTES_BULLES, BULLES } from '../src/interface/rencontres.js';
import { creerCamera, redimensionner, poserBoite } from '../src/interface/camera.js';
import { bancBras, relierPose, HAUT } from './aides/relier-s2c3.mjs';
import { banc, resume, TOUT } from './aides/ordres-s2c1.mjs';
import { creerDocument, role, visible } from './aides/dom.mjs';
import { relever, decrireManques } from './aides/lexique.mjs';

const { COMMANDES } = F, net = t => (t ?? '').replaceAll('\u00a0', ' ').replaceAll('\u2019', '\''), conforme = t => { const m = relever(net(t)); assert.deepEqual(m, [], decrireManques(t, m)); };
const PLEIN = 'Ce passage est déjà ouvert et plein, rien n\'y pousserait.';

// ---------------------------------------------------------------- [D'abord] sur un Relier plein

/** Un Relier posé (n° 5), et un Appel à côté (n° 8) : `o` de relierPose. */
function pose(o) {
  const b = bancBras({ monde: { coeurs: [{ x: 52, y: 52, tresor: [30, 0, 0], plafond: [60, 0, 0] }] } }), p = relierPose({ vue: b.vue, ...o });
  const appel = new Array(F.OR_LARGEUR).fill(-1); appel[0] = 2; appel[1] = 0; appel[2] = 1;
  b.trame({ ...p, epingles: [...p.epingles, { numero: 8, x: 30, y: 30, t0: 100, type: F.TYPES_EPINGLE.etendue }], s1: { ordres: [p.s1.ordres[0], appel, ...p.s1.ordres.slice(2)] } });
  return { b, p };
}
test('186 (f) : sur un Relier ouvert et plein, [D\'abord] est gris et dit pourquoi, comme la Poussée ; F, la case et deux touchers disent le même refus, et rien n\'est soumis', () => {
  const { b, p } = pose({ manquent: [], tenu: 1 }), r = refusDabord(b.vue, 5);
  assert.equal(r, refusPoussee(b.vue, 5)); assert.equal(net(texteRefus(COMMANDES.prioriser, r)), PLEIN);
  b.clic([p.epingles[0].x, p.epingles[0].y]);
  const f = modeleHud({ vue: b.vue, etat: b.etat(), camera: b.camera, disposition: disposition(823, 707, true, false), notions: TOUT }).feuille;
  assert.equal(f.decisions.find(d => d.nom === 'dabord')?.inactif, true); assert.ok(f.pourquoi.map(net).includes('D\'abord : ce passage est déjà ouvert et plein, rien n\'y pousserait.'), f.pourquoi.join(' | ')); f.pourquoi.forEach(conforme);
  assert.equal(b.ctl.bouton('dabord'), false); assert.equal(net(b.ligne()), PLEIN); b.touche('KeyF'); assert.equal(net(b.ligne()), PLEIN); assert.deepEqual(b.soumis, []);
  // la case armée : la bulle de visée ne dit pas « Un seul Appel », il y en a deux
  const c = pose({ manquent: [], tenu: 1 }); c.b.ordre('dabord'); c.b.survol(HAUT); const mot = net(c.b.etat().visee?.mot);
  assert.equal(c.b.etat().visee?.refus, true); assert.equal(mot, 'Passage ouvert et plein : rien n\'y pousse'); conforme(mot); assert.ok(mot.length <= 44, 'une ligne');
  c.b.clic(HAUT); assert.deepEqual([c.b.soumis, resume(c.b)], [[], 'dabord']); assert.equal(net(c.b.ligne()), PLEIN);
});

test('186 (f) : un passage qui se pousse, ou qui repousse ce qui est mort, prend encore [D\'abord] ; l\'Appel à côté aussi', () => {
  for (const o of [{ poussees: 6 }, { manquent: [7], tenu: 1 }]) { const { b } = pose(o); assert.equal(refusDabord(b.vue, 5), 0, JSON.stringify(o)); assert.equal(refusDabord(b.vue, 8), 0); b.ordre('dabord'); b.clic(HAUT); assert.deepEqual(b.soumis, [{ type: 'prioriser', epingle: 5 }]); }
});

// ---------------------------------------------------------------- la bulle d'un Relier

const epingle = (numero, type, x = 60, y = 40) => ({ numero, x, y, t0: 100, type });
const ordre = (type, tenu = 0) => { const l = new Array(F.OR_LARGEUR).fill(0); l[F.OR_ORDRE] = type; l[F.OR_NB_JALONS] = 8; l[F.OR_JALON] = tenu ? 8 : 2; l[F.OR_TENU] = tenu; return l; };
const vues = () => { const b = banc(); return (epingles, tenus, evenements = []) => { b.trame({ epingles, evenements, s1: { ordres: epingles.map((e, k) => ordre(e.type, tenus[k] ?? 0)) } }); return b.vue; }; };
const relie = numero => ({ type: 'relie', a1: numero, a2: 1, a3: 40 * 104 + 60 }), R = F.TYPES_EPINGLE.relier;
/** Une campagne où Azur est déjà connue : sa bulle ne passe pas devant. */
const campagne = () => creerRencontres({ lieu: 'contact', notions: [], vues: 1 << BULLES.indexOf('azur') });
test('186 (f) : la bulle « Première fois » d\'un Relier se ferme à l\'événement relie du sien ; un passage déjà ouvert ne la fait pas venir ; le prochain Relier l\'a', () => {
  const v = vues(), B = campagne();
  B.trame(v([epingle(5, R)], []), 0, {}); assert.equal(B.bulle()?.id, 'relier');
  B.trame(v([epingle(5, R)], [], [relie(9)]), 1, {}); assert.equal(B.bulle()?.id, 'relier', 'le passage d\'un autre');
  B.trame(v([epingle(5, R)], [1], [relie(5)]), 2, {}); assert.equal(B.bulle(), null, '« Ton corps pousse un passage ici » : il est ouvert'); B.trame(v([epingle(5, R)], [1]), 3, {}); assert.equal(B.bulle(), null);
  // deux événements au même tic, ou une trame perdue : le passage tenu suffit
  const C = campagne(); C.trame(v([epingle(5, R)], []), 0, {}); C.trame(v([epingle(5, R)], [1]), 1, {}); assert.equal(C.bulle(), null);
  // il s'ouvre pendant qu'une autre bulle parle : la sienne ne s'est pas montrée, elle n'est pas comptée vue ; un Relier neuf l'a
  const D = campagne(), A = F.TYPES_EPINGLE.etendue;
  D.trame(v([epingle(3, A, 30, 30), epingle(5, R)], []), 0, {}); assert.equal(D.bulle()?.id, 'epingle');
  D.trame(v([epingle(3, A, 30, 30), epingle(5, R)], [0, 1], [relie(5)]), 1, {}); D.fermer(); assert.equal(D.bulle(), null); assert.equal(D.vues() & (1 << BULLES.indexOf('relier')), 0, 'pas vue');
  D.trame(v([epingle(3, A, 30, 30), epingle(5, R), epingle(6, R, 70, 60)], [0, 1, 0]), 2, {}); assert.deepEqual([D.bulle()?.id, D.bulle()?.ancre.x], ['relier', 70]);
});

// ---------------------------------------------------------------- le portrait

test('186 (f) : au portrait, une bulle de première rencontre se montre, là où se tient une proposition ; la page ne propose pas par-dessus', () => {
  const barre = casesBarre(TOUT), coupe = (a, b) => a.x < b.x + b.l - 0.5 && b.x < a.x + a.l - 0.5 && a.y < b.y + b.h - 0.5 && b.y < a.y + a.h - 0.5;
  for (const [L, H] of [[390, 844], [369, 905]]) {
    const b = banc(), document = creerDocument(), controle = { bouton: () => true, etat: () => b.etat() }, hud = creerHud({ document, racine: document.body, controle }), ecran = creerEcranJ2({ document, hud: hud.racine, controle });
    hud.disposer(L, H, { u1: true, barre });
    const d = ecran.disposer(L, H, { u1: true, barre }), camera = creerCamera({ largeur: 104, hauteur: 104, j2: true }); redimensionner(camera, L, H, d.marges); poserBoite(camera, { cx: 52, cy: 52, rayon: 50 });
    assert.notEqual(d.u1, true, 'le portrait');
    for (const id of BULLES) {
      const t = TEXTES_BULLES[id], monde = id !== 'delie', texte = t.texte(id === 'objectif' ? 'detour' : 3), ancre = monde ? { genre: 'monde', x: 52, y: 60, place: null } : { genre: 'place', x: 0, y: 0, place: 'economie' };
      const m = modeleHud({ vue: b.vue, etat: b.etat(), camera, disposition: d, notions: TOUT, bulle: { id, titre: t.titre ?? 'Le détour', texte, partante: false, ancre } }); hud.image(m); ecran.image(m, b.vue, camera, b.etat(), {});
      assert.ok(m.bulle !== null && visible(role(document.body, 'bulle')), `${L}, ${id} : elle se montre`); assert.equal(role(document.body, 'bulle-texte').textContent.replaceAll('\u00a0', ' '), texte.replaceAll('\u00a0', ' '));
      assert.ok(m.bulle.x >= 0 && m.bulle.x + m.bulle.l <= L, `${L}, ${id} : dans l'écran`);
      for (const q of ['addition', 'tresor', 'alterne', 'objectif', 'menace', 'lentille', 'pouls', 'moins', 'plus', 'pause', 'vitesse', 'temps', 'barre', 'carnetPage']) if (d.places[q]) assert.ok(!coupe(m.bulle, d.places[q]), `${L}, ${id} : la bulle coupe ${q}`);
      assert.ok(m.bulle.y >= d.places.moins.y + d.places.moins.h && m.bulle.y + m.bulle.h <= d.places.barre.y, `${L}, ${id} : sous les boutons, au-dessus de la barre`);
    }
  }
  // (la suite n'ouvre pas principal.js : sa ligne s'y lit) une proposition attend derrière elle, comme en paysage
  assert.match(readFileSync(new URL('../src/jeu/principal.js', import.meta.url), 'utf8'), /contexte\.rencontre = rencontres !== null && rencontres\.montree\(\)/);
});

// ---------------------------------------------------------------- le battement

test('186 (f), WCAG 2.2.2 : le battement d\'une case dure cinq secondes, puis s\'arrête ; la case reste marquée tant que l\'écran propose', () => {
  const regle = /\.ordre\[data-propose="1"\] \{([^}]*)\}/.exec(STYLE)[1], a = /animation: ordre-propose (\d*\.?\d+)s ease-in-out (\S+) alternate/.exec(regle);
  assert.ok(a, regle); assert.equal(Number(a[1]) * Number(a[2]), 5, regle); assert.equal(Number(a[2]) % 2, 0, 'il finit où il a commencé : le contour fixe');
  assert.match(regle, /box-shadow: 0 0 0 2px/, 'le contour qui reste, son battement fini'); assert.match(/@keyframes ordre-propose \{([^\n]*)/.exec(STYLE)[1], /from \{ box-shadow: 0 0 0 2px/);
});
