// Décision 211 du J3 (cahier, § 0.93), sous le doigt.
// - Le mot du ruban (« Explorer jusqu'ici », « Trop loin ») s'écrivait à 28 px au-dessus du doigt, sans regarder ce que l'écran écrit par-dessus la carte. Au portrait, avant le premier Appel, un
//   glisser vers le haut de la table le mettait sous la ligne « Aucun Appel : ton corps attend… » : on ne lisait plus où l'ordre irait (lot-t2b-1d.md, § 6, vu en 390 × 844).
// - 211-7 : « La croix d'une bulle qui vient de s'éteindre ne pose pas d'Appel pendant 400 ms. »
// Mutations qui doivent faire échouer un essai : tools/sondes/mutations-t2b1d.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { creerLentilles, HAUTEUR_ETIQUETTE } from '../src/interface/lentilles.js';
import { creerHud, modeleHud, DUREE_GARDE } from '../src/interface/hud.js';
import { creerDocument, role, visible } from './aides/dom.mjs';
import { banc, DEPART } from './aides/ordres-s2c1.mjs';

const net = t => t.replaceAll('\u00a0', ' ');
/** Le doigt part de ton corps et s'arrête au point d'écran `vers` : la page peinte, avec les places à éviter ; rend le mot du ruban, `{ texte, x, y, l, h }`, son centre et sa taille. */
function glisser(vers, eviter = [], { largeur = 823, hauteur = 707, depart = DEPART } = {}) {
  const b = banc({ genre: 'doigt', largeur, hauteur }), a = b.ecran(depart), e = { x: vers[0], y: vers[1] }, ecrits = [];
  b.p('bas', a); for (const q of [0.4, 0.8, 1]) { b.attendre(20); b.p('bouge', { x: a.x + (e.x - a.x) * q, y: a.y + (e.y - a.y) * q }); } b.attendre(20);
  const ctx = new Proxy({}, { get: (_, n) => (n === 'measureText' ? t => ({ width: 7 * t.length }) : (...p) => { if (n === 'fillText') ecrits.push(p); return { addColorStop() {} }; }), set: () => true });
  creerLentilles({ toile: { getContext: () => ctx, width: 0, height: 0 }, densite: () => 1 }).dessiner(b.vue, b.etat(), b.camera, { largeur, hauteur, u1: true, eviter: [], eviterRessenti: eviter });
  const mot = net(b.etat().visee.mot), p = ecrits.find(t => net(t[0]) === mot); assert.ok(p !== undefined, `« ${mot} » écrit : ${ecrits.map(t => t[0]).join(' | ')}`);
  return { texte: mot, x: p[1], y: p[2], l: 7 * mot.length + 8, h: HAUTEUR_ETIQUETTE };
}
const coupe = (o, q) => o.x + o.l / 2 > q.x && o.x - o.l / 2 < q.x + q.l && o.y + o.h / 2 > q.y && o.y - o.h / 2 < q.y + q.h;
const DOIGT = 22;   // le bout du doigt : un disque de 44 px, la place d'un toucher
const cache = (o, [x, y]) => Math.hypot(Math.max(Math.abs(o.x - x) - o.l / 2, 0), Math.max(Math.abs(o.y - y) - o.h / 2, 0)) < DOIGT;

test('211, au doigt : le mot du ruban reste à 28 px au-dessus du doigt quand rien n\'y est écrit', () => {
  const D = [500, 300], o = glisser(D); assert.deepEqual([o.x, o.y], [500, 272]);
  assert.deepEqual(glisser(D, [{ x: 0, y: 0, l: 823, h: 200 }]), o, 'une ligne plus haut ne le bouge pas');
});

test('211, au doigt : sous la ligne « Aucun Appel : … », le mot du ruban se met à côté du doigt, du côté où il va, hors de la ligne et hors du doigt', () => {
  const LIGNE = { x: 40, y: 255, l: 740, h: 44 };
  for (const [x, sens] of [[560, 1], [250, -1]]) {   // DEPART est entre les deux
    const D = [x, 318], o = glisser(D, [LIGNE]); assert.ok(coupe({ ...o, x, y: 318 - 28 }, LIGNE), 'à sa place d\'avant, la ligne le couvrait');
    assert.ok(!coupe(o, LIGNE), JSON.stringify(o)); assert.ok(!cache(o, D), JSON.stringify(o)); assert.equal(Math.sign(o.x - x), sens, `${x}`);
  }
});

test('211, au doigt : près du bord, il passe de l\'autre côté du doigt ; sans place à côté, dessous ; jamais hors de l\'écran ; nulle part de libre, il reste au-dessus', () => {
  const LIGNE = { x: 0, y: 255, l: 823, h: 44 }, D = [700, 318], o = glisser(D, [LIGNE]);
  assert.ok(o.x < 700 && !coupe(o, LIGNE) && !cache(o, D), JSON.stringify(o));
  const bandes = [LIGNE, { x: 0, y: 299, l: 520, h: 40 }, { x: 600, y: 299, l: 223, h: 40 }], C = [560, 318], u = glisser(C, bandes);
  assert.ok(u.x === C[0] && u.y > 318 && !cache(u, C) && bandes.every(q => !coupe(u, q)), JSON.stringify(u));   // (à l'aplomb du doigt : la décision 227 ajoute des places de côté, après celle-là)
  const q0 = glisser(C, [{ x: 0, y: 0, l: 823, h: 707 }]); assert.deepEqual([q0.x, q0.y], [560, 290]);
  for (const x of [130, 690]) { const q = glisser([x, 318], [LIGNE]); assert.ok(q.x - q.l / 2 >= 0 && q.x + q.l / 2 <= 823, JSON.stringify(q)); }
});

test('211-7 : une bulle s\'éteint, à son heure, fermée ou remplacée : pendant 400 ms au moins, un toucher à la place de sa croix ne va pas à la carte', t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const PARTIES = { 'à son heure': p => { p.montrer({ partante: true }); p.montrer(null); }, 'fermée': p => p.montrer(null), 'remplacée': p => p.montrer({ id: 'azur', ancre: { genre: 'monde', x: 30, y: 80, place: null } }) };
  for (const [quand, partir] of Object.entries(PARTIES)) for (const [L, H] of [[1400, 966], [823, 707]]) {
    const document = creerDocument(), b = banc({ largeur: L, hauteur: H }), hud = creerHud({ document, racine: document.body, controle: { bouton: () => true }, fermerBulle() {} }), d = hud.disposer(L, H, { j2: true, u1: true });
    const p = { montrer(plus) { const m = modeleHud({ vue: b.vue, etat: {}, camera: b.camera, disposition: d, bulle: plus === null ? null : { id: 'pont', titre: 'Première fois', texte: 'Pont : un chemin seul entre deux parts de ton corps.', partante: false, ancre: { genre: 'monde', x: 60, y: 40, place: null }, ...plus } }, {}); hud.image(m); return m.bulle; } };
    const B = p.montrer({}), croix = [Math.round(B.x) + Math.round(B.l) - 22 * d.e, Math.round(B.y) + 22 * d.e]; partir(p); t.mock.timers.tick(400);
    // la garde prend le doigt là où était la croix : un élément au-dessus de la carte, sans écouteur
    const g = role(document.body, 'bulle-garde'), x = parseFloat(g.style.left), y = parseFloat(g.style.top); assert.ok(visible(g), `${quand}, ${L}`);
    assert.ok(croix[0] >= x && croix[0] <= x + 44 * d.e && croix[1] >= y && croix[1] <= y + 44 * d.e, `${quand} : la croix en (${croix}), la garde en (${x}, ${y})`); t.mock.timers.tick(DUREE_GARDE);
  }
});
