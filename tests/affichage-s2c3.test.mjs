// Sprint S1, lot S1-2, tâche S1-2c3 (décisions 172 b 3 et 173 a du cahier du J3) : ce que l'écran montre autour des ordres, vu par le cinquième
// joueur neuf (docs/v2/s1/neuf-s1-1-e.md) et aux captures de S1-2c2 (docs/v2/s1/lot-s1-2c2.md, § 8).
// - 172 (b) 3 : une bulle qui s'en va garde une seconde la place de sa croix, et d'elle seule (graine 21, tic 680 : le clic qui la visait posait un Appel) ;
// - 173 (a) 1 : l'étiquette d'Azur ne bouge pas tant que la vue ne bouge pas ; la vue bougée, elle reprend la place libre la plus proche ;
// - 173 (a) 2 : « meurent : … » (un pouls) se tait sous « Elle tient ici » (quinze secondes) ;
// - 173 (a) 3 : « Azur dévore ton cœur dans 5 s », plus « Sort d'Azur dans 5 s » ;
// - 173 (a) 4 : la première Morsure, le premier Tenir et le premier Relier ont leur bulle : ce que fait l'ordre, comment l'arrêter.
// Mutations : tools/sondes/mutations-s2c3.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as F from '../src/logique/trame-format.js';
import { creerDocument, role, visible } from './aides/dom.mjs';
import { creerHud, modeleHud, texteFantome, hauteurBulle, LARGEUR_BULLE, STYLE } from '../src/interface/hud.js';
import { creerLentilles } from '../src/interface/lentilles.js';
import { creerRessenti } from '../src/interface/ressenti.js';
import { creerRencontres, BULLES, TEXTES_BULLES } from '../src/interface/rencontres.js';
import { creerCamera, redimensionner, poserBoite, versEcran } from '../src/interface/camera.js';
import { descriptionEveil } from './aides/eveil-trame.mjs';
import { epingleDans } from '../src/interface/textes/acte1.js';
import { codeAzur } from './aides/gestes-s1.mjs';
import { relever, decrireManques } from './aides/lexique.mjs';
import { vueDe } from './aides/viser-163.mjs';
import { banc, CORPS, AZUR } from './aides/ordres-s2c1.mjs';

const net = t => (t ?? '').replaceAll('\u00a0', ' ').replaceAll('’', '\'');
const conforme = t => { const m = relever(net(t)); assert.deepEqual(m, [], decrireManques(t, m)); };
const px = t => Number(/^(-?[\d.]+)px$/.exec(t ?? '')?.[1] ?? NaN);

// ---------------------------------------------------------------- 172 (b) 3 : la place de la croix

/** La page à cette taille : `montrer(bulle ou null)` dessine une image ; `garde()` : la place gardée, ou null si rien n'y prend le doigt. */
function page([L, H] = [1400, 966]) {
  const document = creerDocument(), fermees = [], b = banc({ largeur: L, hauteur: H });
  const hud = creerHud({ document, racine: document.body, controle: { bouton: n => { fermees.push(n); return true; } }, fermerBulle: () => { fermees.push('bulle'); } }), d = hud.disposer(L, H, { j2: true, u1: true });
  return {
    d, fermees, document,
    montrer(bulle) { const m = modeleHud({ vue: b.vue, etat: {}, camera: b.camera, disposition: d, bulle }, {}); hud.image(m); return m.bulle; },
    garde() { const g = role(document.body, 'bulle-garde'); return g === null || !visible(g) ? null : { x: px(g.style.left), y: px(g.style.top), element: g }; },
  };
}
const bulle = (id, x, y, plus = {}) => ({ id, titre: 'Première fois', texte: 'Pont : un chemin seul entre deux parts de ton corps.', partante: false, ancre: { genre: 'monde', x, y, place: null }, ...plus });

test('172 (b) 3 : une bulle s\'en va, la place de sa croix reste prise une seconde, et un toucher n\'y fait rien ; ensuite elle est libre', t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  for (const taille of [[1400, 966], [823, 707]]) {
    const p = page(taille); assert.equal(p.montrer(null), null); assert.equal(p.garde(), null, 'aucune bulle : rien');
    const B = p.montrer(bulle('pont', 60, 40)); assert.ok(B !== null); assert.equal(p.garde(), null, 'elle est là : sa croix répond');
    p.montrer(null); const g = p.garde(), cote = 44 * p.d.e; assert.ok(g !== null, 'partie : sa place est gardée');
    assert.ok(Math.abs(g.x - (Math.round(B.x) + Math.round(B.l) - cote)) <= 1 && Math.abs(g.y - Math.round(B.y)) <= 1, `${taille} : (${g.x}, ${g.y}) pour une bulle en (${B.x}, ${B.y}), large de ${B.l}`);
    for (const f of g.element.ecouteurs.get('click') ?? []) f({}); assert.deepEqual(p.fermees, [], 'le toucher ne fait rien');
    t.mock.timers.tick(999); p.montrer(null); assert.ok(p.garde() !== null, 'à 999 ms'); t.mock.timers.tick(1); assert.equal(p.garde(), null, 'à la seconde');
  }
});

test('172 (b) 3 : la croix seule est gardée, à sa taille, et elle prend le doigt ; une autre bulle qui la remplace la garde aussi ; elle revient, la garde s\'en va', t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const bloc = STYLE.split('\n').find(l => l.startsWith('.hud .bulle-garde')); assert.ok(bloc, 'sa règle'); assert.match(bloc, /pointer-events: auto/); assert.match(bloc, /touch-action: none/);
  for (const c of ['width', 'height']) assert.match(bloc, new RegExp(`(?:[{;]\\s*)${c}: calc\\(44px \\* var\\(--e, 1\\)\\)`), `${c} : celle de la croix`);
  assert.doesNotMatch(bloc, /background|border(?!-box)/, 'rien ne s\'y voit');
  // (refondu, décisions 206 d et 208 b 4 : toutes les bulles sont à la ligne du bas, la première est ici montée au-dessus de ce qu'elle désigne ; forme d'avant : deux places près de deux points, à plus de 60 px)
  const p = page(), bas = p.montrer(bulle('azur', 30, 40)).y; let A = null; for (let y = 95; y > 60; y--) { A = { ...p.montrer(bulle('pont', 52, y)) }; if (A.y < bas - 20) break; }
  t.mock.timers.tick(1000); const B = p.montrer(bulle('azur', 30, 40)); assert.ok(A.y < B.y - 20, 'la première est plus haut'); assert.ok(p.garde() !== null, 'la suivante ailleurs : la croix de la première');
  assert.ok(Math.abs(p.garde().y - A.y) <= 1, 'à la place d\'avant, pas à celle de la nouvelle');
  t.mock.timers.tick(1000); assert.equal(p.garde(), null);
  // elle s'efface d'abord, encore là : sa croix répond ; elle suit sa chose : ce n'est pas un départ
  p.montrer(bulle('azur', 30, 80, { partante: true })); assert.equal(p.garde(), null); p.montrer(bulle('azur', 34, 80)); assert.equal(p.garde(), null);
  p.montrer(null); t.mock.timers.tick(500); p.montrer(bulle('pont', 60, 40)); p.montrer(null); t.mock.timers.tick(700); assert.ok(p.garde() !== null, 'la seconde croix a sa seconde entière'); t.mock.timers.tick(300); assert.equal(p.garde(), null);
});

// ---------------------------------------------------------------- 173 (a) 1 : l'étiquette d'Azur

const lire = (o = {}) => vueDe(descriptionEveil({ corps: CORPS, etrangers: AZUR, epingles: [], jetons: { libres: 1 }, tic: 300, j2: codeAzur(CORPS.length, AZUR.length), ...o }));
const ressentiDe = v => { const r = creerRessenti(); r.trame(v); return r; };
const nouvelle = () => creerLentilles({ toile: { getContext: () => null, width: 0, height: 0 }, densite: () => 1 }), azurDe = (t, v, c) => t.dessiner(v, { lentille: 0 }, c, { largeur: c.largeurEcran, hauteur: c.hauteurEcran, echelle: 1.35, u1: true, emergences: [], ressenti: ressentiDe(v).modele }).azur;
const toileDe = () => { const t = nouvelle(); return (v, c) => { const a = azurDe(t, v, c); return [a.etiquette.x - Math.round(a.x), a.etiquette.y - Math.round(a.y)]; }; };

test('173 (a) 1 : l\'étiquette d\'Azur, écartée d\'une épingle, reste là tant que la vue ne bouge pas ; la vue bougée, elle reprend sa place près de l\'anneau', () => {
  const vide = lire(), c = creerCamera({ largeur: vide.W, hauteur: vide.H, j2: true }); redimensionner(c, 1400, 966); poserBoite(c, { cx: 60, cy: 60, rayon: 50 });
  const dessiner = toileDe(), E0 = dessiner(vide, c), a = versEcran(c, 0, 0), ech = c.echelle;
  // l'épingle sous le milieu de l'étiquette
  // (T2b-16, décision 244 : son étiquette est « Azur », trois fois moins large que « Azur · Humeur − 10 » ; l'épingle se compte depuis la cellule qu'elle nomme. Forme d'avant : depuis la première cellule d'Azur, six cases à gauche)
  const { wx, wy } = azurDe(nouvelle(), vide, c), ax = wx + 0.5, ay = wy + 0.5, q = versEcran(c, ax, ay); assert.ok(a && q);
  const la = { epingles: [{ numero: 3, x: Math.floor(ax + E0[0] / ech), y: Math.floor(ay + E0[1] / ech), t0: 100 }] };
  const pris = dessiner(lire(la), c); assert.notDeepEqual(pris, E0, 'elle s\'écarte');
  for (let k = 0; k < 5; k++) assert.deepEqual(dessiner(vide, c), pris, 'l\'épingle levée, la vue immobile : elle ne saute pas');
  c.cx += 2; const apres = dessiner(vide, c); assert.notDeepEqual(apres, pris); assert.deepEqual(apres, toileDe()(vide, c), 'la vue a bougé : la place la plus proche, de nouveau libre');   // (au pixel près, un nombre impair de pixels se pose à 40 ou 41 ; forme d'avant : égale à E0)
  dessiner(lire(la), c); c.echelle *= 1.2; const plusGrand = dessiner(vide, c); c.echelle /= 1.2; c.cx -= 2;
  assert.deepEqual(plusGrand, toileDe()(vide, Object.assign(c, { echelle: c.echelle * 1.2 })), 'un palier de vue aussi');
});

// ---------------------------------------------------------------- 173 (a) 2 et 3 : des mots qui ne se contredisent pas

/** L'aperçu fini d'une Morsure au bout du bras : `prise` en S au bout de 15 s, trois cellules à toi et deux d'elle mourantes en un pouls. */
function apercu(prise) {
  const corps = [...CORPS, [71, 70]], v = vueDe(descriptionEveil({ corps, etrangers: AZUR, epingles: [], jetons: { libres: 1 }, coeurs: [{ x: 52, y: 52 }], gisements: [], taches: [], tic: 300,
    j2: { ...codeAzur(corps.length, AZUR.length), pause: [1, 2, 1000, F.COMMANDES.mordre], additionFantome: [23, -8, -1, -2, 12, 5, 0, 0] }, j3: { apercuActe: [F.COMMANDES.mordre, 2, Math.round(1000 * prise), 0, 0, 150, 0, 0] } }));
  for (const [x, y] of [[71, 70], [66, 53], [66, 52], [72, 70], [73, 70]]) v.fantome[y * v.W + x] |= 1;
  return v;
}
test('173 (a) 2 : sous « Elle tient ici », l\'aperçu ne compte plus les morts d\'un pouls ; la Morsure qui prend les dit toujours', () => {
  const c = { type: 'mordre', cible: 2, x: 72, y: 70 }, prend = net(texteFantome(apercu(2), c)), tient = net(texteFantome(apercu(0), c));
  assert.match(prend, /meurent/); assert.doesNotMatch(prend, /Elle tient ici/);
  assert.match(tient, /^Elle tient ici/); assert.doesNotMatch(tient, /meurent|meurt/, tient); assert.match(tient, /Revenu/, 'ses chiffres restent'); conforme(tient);
});

test('173 (a) 3 : l\'annonce du sort dit les mots de la plaque : « Azur dévore ton cœur dans 5 s »', () => {
  const G = F.GENRES_INTENTION; assert.equal(net(epingleDans(G.sort, F.SOUCHE_AZUR, 41)), 'Azur dévore ton cœur dans 5 s'); conforme(epingleDans(G.sort, F.SOUCHE_AZUR, 41));
  assert.equal(net(epingleDans(G.sort, 3, 300)), 'Carmin dévore ton cœur dans 30 s'); assert.equal(net(epingleDans(G.morsure, 2, 50)), 'Azur te mord dans 5 s', '(244) forme d\'avant : « Morsure d\'Azur dans 5 s »');
});

// ---------------------------------------------------------------- 173 (a) 4 : la bulle de chaque ordre

const T = F.TYPES_EPINGLE, EP = (numero, type, x = 60, y = 40) => ({ numero, x, y, t0: 100, type });
const suite = R => { const l = []; while (R.bulle() !== null) { l.push(R.bulle().id); R.fermer(); } return l; };

test('173 (a) 4 : la première épingle d\'une Morsure, d\'un Tenir, d\'un Relier a sa bulle à elle, pas « Ton Appel » : ce que fait l\'ordre, comment l\'arrêter, deux lignes au plus', () => {
  assert.deepEqual(BULLES.slice(0, 11), ['objectif', 'epingle', 'menace', 'repu', 'delie', 'pont', 'azur', 'colonie', 'citerne', 'carmin', 'raid'], 'les bits gardés dans une sauvegarde ne bougent pas');
  for (const [id, type, mots] of [['morsure', F.TYPE_MORSURE, /mord/], ['tenir', T.tenir, /tiens|tient|Tenir/], ['relier', T.relier, /passage/]]) {
    const R = creerRencontres({ lieu: 'contact', notions: [] }), v = vueDe(descriptionEveil({ corps: CORPS, coeurs: [], gisements: [], taches: [], tic: 300, epingles: [EP(3, type)] })); R.trame(v, 0, {});
    const b = R.bulle(); assert.equal(b?.id, id); assert.deepEqual([b.ancre.x, b.ancre.y], [60, 40]); const t = net(b.texte);
    assert.match(t, mots); assert.match(t, /arrêter/); assert.match(t, /épingle/); assert.doesNotMatch(t, /Ton Appel/); conforme(b.texte); assert.equal(b.titre, 'Première fois');
    assert.ok(t.split(/(?<=[.?!]) /).length <= 2, `${id} : ${t}`);
    // deux lignes dans la bulle, au plus : la règle de hauteur de la page (sa largeur s'élargit au besoin, au plus 270 px)
    assert.ok(hauteurBulle(b.texte, LARGEUR_BULLE, 1) <= hauteurBulle('x'.repeat(2 * 33), LARGEUR_BULLE, 1), `${id} : ${b.texte.length} signes`);
    assert.deepEqual(suite(R), [id], 'et la bulle « Ton Appel » ne la suit pas'); R.trame(v, 60, {}); assert.equal(R.bulle(), null, 'une seule fois');
  }
});

test('173 (a) 4 : chacune a son tour, même après « Ton Appel » ; et « Ton Appel » attend un Appel, ou une Route', () => {
  const vue = epingles => vueDe(descriptionEveil({ corps: CORPS, coeurs: [], gisements: [], taches: [], tic: 300, epingles }));
  const R = creerRencontres({ lieu: 'contact', notions: [] }); R.trame(vue([EP(3, T.etendue)]), 0, {}); assert.deepEqual(suite(R), ['epingle']);
  R.trame(vue([EP(3, T.etendue), EP(4, F.TYPE_MORSURE, 72, 70)]), 1, {}); assert.deepEqual([R.bulle()?.id, R.bulle()?.ancre.x], ['morsure', 72]); suite(R);
  R.trame(vue([EP(3, T.etendue), EP(4, F.TYPE_MORSURE, 72, 70), EP(5, T.tenir, 55, 52)]), 2, {}); assert.equal(R.bulle()?.id, 'tenir'); suite(R);
  const S = creerRencontres({ lieu: 'contact', notions: [], vues: R.vues() }); S.trame(vue([EP(5, T.tenir, 55, 52), EP(6, T.etendue)]), 0, {}); assert.equal(S.bulle(), null, 'relues d\'une sauvegarde, elles restent vues');
  const Q = creerRencontres({ lieu: 'contact', notions: [] }); Q.trame(vue([EP(3, T.tenir), EP(7, T.route, 30, 30)]), 0, {}); assert.deepEqual(suite(Q).sort(), ['epingle', 'tenir'], 'la Route garde la sienne');
  // la feuille de l'épingle ouverte, sa bulle s'en va
  const P = creerRencontres({ lieu: 'contact', notions: [] }); P.trame(vue([EP(3, T.tenir)]), 0, {}); P.trame(vue([EP(3, T.tenir)]), 1, { feuille: { genre: 'epingle' } }); assert.equal(P.bulle(), null);
  for (const id of ['morsure', 'tenir', 'relier']) assert.equal(typeof TEXTES_BULLES[id].texte(0), 'string');
});
