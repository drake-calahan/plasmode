// Lot T2b-20, téléphone couché (vu à la passe T2b-2, lot-t2b-2.md, § 9) : à 823 × 412, une longue phrase du panneau de droite (« Flocon du haut à gauche donne moins : − 1 S ») l'élargissait de 246 à 325 px, et il couvrait
// le cœur d'Azur, 36 secondes sur 225 dans une partie. Là, il garde sa largeur, et la phrase passe à la ligne ; aux autres tailles, rien ne change : une rangée par phrase (décision 194).
// Mutations qui doivent faire échouer un essai : tools/sondes/mutations-t2b20.mjs (E).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { creerDocument, role } from './aides/dom.mjs';
import { creerHud, disposition, placeBulle } from '../src/interface/hud.js';
import { creerCamera, redimensionner, poserBoite } from '../src/interface/camera.js';
import { casesBarre } from '../src/interface/ordres.js';

const COUCHES = [[823, 412], [844, 390], [740, 360], [915, 412]], AUTRES = [[823, 707], [1400, 966], [390, 844], [360, 740], [412, 915], [1280, 720]], O = { u1: true, j2: true, barre: casesBarre(['appel', 'cran', 'coupe']) };
const VIDE = { surplus: '− 1 S par pouls', addition: '', appels: '', tresor: null, stockP: null, pourri: null, plein: null, corps: null, cause: null, nutriments: false, puces: { repu: false, delie: null } };
const LONGUE = { ...VIDE, cause: 'Flocon du haut à gauche donne moins : − 1 S' }, COUPES = { ...VIDE, puces: { repu: false, delie: '2 bras coupés · − 1 S par pouls, reste 12 s' } };

test('téléphone couché : le panneau de droite garde sa largeur, et ses longues phrases passent à la ligne ; aux autres tailles, il s\'élargit comme avant, sans une ligne de plus', () => {
  const css = readFileSync(new URL('../src/interface/hud.js', import.meta.url), 'utf8'); assert.match(css, /\.hud \.economie\.u1\[data-serre="1"\] :is\(\.cause, \.puceEtat\) \{ white-space: normal;/);
  assert.match(css, /\.hud \.economie\.u1 \{[^}]*white-space: nowrap/, 'ailleurs, une rangée par phrase');
  assert.match(css, /\.hud \.economie\.u1\[data-serre="1"\] \{ line-height: 1\.2; \}/, 'ses rangées se serrent : avec toutes ses phrases, il ne descend pas sur les boutons du zoom'); assert.match(css, /\[data-serre="1"\] :is\(\.plein, \.corps\) \{ max-width: none; \}/);
  for (const [L, H] of [...COUCHES, ...AUTRES]) {
    const document = creerDocument(), hud = creerHud({ document, racine: document.body, controle: { bouton: () => true, etat: () => ({}) } }); hud.disposer(L, H, O); const e = role(document.body, 'economie'), couche = H < 480; if (H > L) { assert.notEqual(e.getAttribute('data-serre'), '1', 'debout, il n\'y a pas ce panneau'); continue; }
    assert.equal(e.getAttribute('data-serre'), couche ? '1' : '0', `${L} × ${H}`); assert.equal(e.style.maxWidth ?? '', couche ? e.style.minWidth : '', `${L} × ${H}`); if (couche) assert.equal(e.style.minWidth, '246px');
  }
});

test('téléphone couché : la place que la bulle évite est celle du panneau : large de 246 px, plus haute d\'une rangée quand sa phrase passe à la ligne', () => {
  const place = (L, H, economie) => { const d = disposition(L, H, O), c = creerCamera({ largeur: 104, hauteur: 104, j2: true }), o = { id: '', vise: null, p: { x: 0, y: 0 } }; redimensionner(c, L, H); poserBoite(c, { cx: 52, cy: 52, rayon: 50 }); placeBulle(d, c, { id: 'a', titre: 'T', texte: 'Un texte.', ancre: { genre: 'monde', x: 40, y: 40 } }, o, null, economie); return { d, ...o.economie }; };
  const plus = { ...VIDE, plein: 'Trésor plein : touche une épingle, puis [Poussée]', corps: 'Aucun Appel : mordre n\'attire pas ton corps.', stockP: 'P 10' }, h = q => ({ ...plus, ...q });
  for (const [L, H] of COUCHES) for (const q of [LONGUE, COUPES]) {
    const a = place(L, H, q), E = a.d.places.economie; assert.deepEqual([a.l, a.x], [246, E.x + E.l - 246], `${L} × ${H}`);
    const court = { ...q, cause: q.cause && 'Azur t\'a coupé', puces: { repu: false, delie: q.puces.delie && '2 bras coupés' } }, [un, deux] = [court, q].map(x => place(L, H, h({ cause: x.cause, puces: x.puces })).h); assert.equal(deux - un, 17, `${L} × ${H} : une rangée de plus`);
  }
  const tout = { ...VIDE, plein: 'Trésor plein : déplace ton cœur, 2 S par pas', corps: 'Aucun Appel : mordre n\'attire pas ton corps. Touche un endroit pour l\'y envoyer.', cause: 'Flocon de gauche vide : vises-en un autre', puces: { repu: false, delie: '2 bras coupés · −4 S par pouls' } };
  { const a = place(823, 412, tout); assert.ok(a.y + a.h <= a.d.places.moins.y, `toutes ses phrases à la fois : il finit à ${a.y + a.h}, le zoom commence à ${a.d.places.moins.y}`); }
  const large = place(823, 707, LONGUE); assert.ok(large.l > 300, `${large.l}`); assert.equal(place(823, 707, h({ cause: LONGUE.cause })).h, place(823, 707, h({ cause: 'Azur t\'a coupé' })).h, 'à 823 × 707, une rangée');
});
