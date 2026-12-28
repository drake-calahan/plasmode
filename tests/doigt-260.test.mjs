// Tâche T2b-20, décision 260 (e) du cahier du J3 (§ 0.142) : trois plaintes d'un joueur neuf qui a gagné Premier contact au doigt, à 390 × 844.
// (1) Près d'Azur, le doigt est pris par son fil ou par une épingle voisine alors qu'il vise le sol. Relevé d'avant (tools/sondes/sol-260.mjs, neuf parties, 390 × 844) : le sol à 24 px au plus d'une épingle à lui,
//     l'Appel voulu est perdu 62 fois sur 100. Deux choses se disputent le doigt, le sol libre sous lui et ce qui est à côté : la loupe s'ouvre, et dit comment choisir. Sur la chose même, sa feuille, du premier coup.
// (2) Toucher le vide d'une fiche a valu [Remplacer]. Relevé (tools/banc/marge-260.mjs) : le navigateur donne le doigt au bouton jusqu'à 8 px de lui, 14 pour un gros doigt. À plus de 4 px d'un bouton, rien n'agit.
// (3) L'aide ne disait pas comment déplacer la vue au doigt.
// Mutations qui doivent faire échouer ces essais : tools/sondes/mutations-t2b20.mjs, série Z.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { banc as bancNu, resume, TOUT } from './aides/ordres-s2c1.mjs';
import { segment, goutte } from './aides/eveil-trame.mjs';
import { creerDocument } from './aides/dom.mjs';
import { relever, decrireManques } from './aides/lexique.mjs';
import { TETE_EPINGLE } from '../src/interface/selection.js';
import { versEcran } from '../src/interface/camera.js';
import { TYPES_STRUCTURE, coderEtat, coderStructure } from '../src/interface/lecteur-trame.js';
import { AIDE_GESTES } from '../src/interface/textes/acte1.js';
import { NOUVELLES } from '../src/interface/textes/ressenti.js';
import { aideGestes } from '../src/interface/textes/acte2.js';

const D = await import('../src/interface/feuille-doigt.js'), pas = nom => (typeof D[nom] === 'function' ? D[nom] : () => assert.fail(`${nom} : pas encore`));
const net = t => (t ?? '').replaceAll('\u00a0', ' '), conforme = t => { const m = relever(net(t)); assert.deepEqual(m, [], decrireManques(t, m)); };
const PETITS = [[390, 844], [360, 740]], CORPS = [...goutte(30, 30)], FIL = segment(80, 40, 80, 70).map(([x, y]) => [x, y, 2]), monde = (plus = {}) => ({ corps: CORPS, etrangers: [], structures: [], epingles: [], gisements: [], coeurs: [{ x: 30, y: 30 }], ...plus });
const banc = (L, H, plus = {}, o = {}) => bancNu({ largeur: L, hauteur: H, genre: 'doigt', notions: TOUT, appelDroit: true, monde: monde(plus), ...o });
/** Un toucher à (dx, dy) px du centre de la case c. */
const autour = (b, c, dx, dy) => { const q = versEcran(b.camera, c[0] + 0.5, c[1] + 0.5); return b.clicEn({ x: q.x + dx, y: q.y + dy }); };
/** Dans la loupe ouverte, un toucher sur l'image du point de la carte à (dx, dy) px du centre de la case c. */
const dansLaLoupe = (b, c, dx, dy) => { const l = b.etat().loupe, q = versEcran(b.camera, c[0] + 0.5, c[1] + 0.5); return b.clicEn({ x: l.cx + (q.x + dx - l.x) * l.facteur, y: l.cy + (q.y + dy - l.y) * l.facteur }); };

test('260 (e) : le sol à côté d\'une épingle à lui : la loupe, qui dit comment choisir ; dedans, le sol appelle, l\'épingle ouvre sa feuille ; sur l\'épingle même, à 8 px d\'erreur, sa feuille du premier coup', () => {
  for (const [L, H] of PETITS) {
    const neuf = () => banc(L, H, { epingles: [{ numero: 3, x: 60, y: 60, t0: 100 }] });
    for (const [dx, dy] of [[0, -TETE_EPINGLE], [8, -TETE_EPINGLE], [-8, -TETE_EPINGLE], [0, -TETE_EPINGLE - 8]]) { const b = neuf(); autour(b, [60, 60], dx, dy); assert.equal(resume(b), 'feuille epingle', `${L}, à (${dx}, ${dy})`); }
    let loupes = 0;
    for (const [dx, dy] of [[16, -TETE_EPINGLE], [-16, -TETE_EPINGLE], [0, 14], [17, 0]]) {
      const b = neuf(); autour(b, [60, 60], dx, dy); assert.deepEqual(b.soumis, [], `${L}, à (${dx}, ${dy})`); assert.ok(b.etat().loupe, `${L}, à (${dx}, ${dy}) : ${resume(b)}`); loupes++; const l = net(b.ligne()); assert.match(l, /loupe.*sol.*appeler.*épingle/i); conforme(l);
      dansLaLoupe(b, [60, 60], dx, dy); assert.equal(b.soumis.length, 1, `${L}, à (${dx}, ${dy}) : ${resume(b)}`); const c = b.soumis[0]; assert.equal(c.type, 'appeler'); const e = b.camera.echelle; assert.ok(Math.hypot(c.x + 0.5 - 60.5 - dx / e, c.y + 0.5 - 60.5 - dy / e) <= 1.5, `là où il touche : ${JSON.stringify(c)}`);
      const g = neuf(); autour(g, [60, 60], dx, dy); dansLaLoupe(g, [60, 60], 0, -TETE_EPINGLE / 3); assert.equal(resume(g), 'feuille epingle', `${L}, l'épingle dans la loupe`); assert.deepEqual(g.soumis, []);
    }
    assert.equal(loupes, 4);
    assert.ok(NOUVELLES.includes('loupe'), 'la couleur d\'un état, pas celle d\'un refus');
  }
});

test('260 (e) : le sol à côté du fil d\'Azur : la loupe, le sol dedans appelle, le fil ouvre sa feuille ; sur le fil, ou à deux cases, sa feuille du premier coup ; loin, l\'Appel du premier coup', () => {
  for (const [L, H] of PETITS) {
    const neuf = (o = {}) => banc(L, H, { etrangers: FIL }, o), e = neuf().camera.echelle;
    for (const dx of [0, 1.4 * e]) { const b = neuf(); autour(b, [80, 55], dx, 0); assert.equal(resume(b), 'feuille rivale', `${L}, à ${dx.toFixed(0)} px`); assert.equal(b.etat().loupe, null); }
    for (const dx of [-11, 11]) {
      const b = neuf(); autour(b, [80, 55], dx, 0); assert.ok(b.etat().loupe, `${L}, à ${dx} px : ${resume(b)}`); assert.deepEqual(b.soumis, []); const l = net(b.ligne()); assert.match(l, /loupe.*sol.*appeler.*Azur/i); conforme(l);
      dansLaLoupe(b, [80, 55], dx, 0); assert.deepEqual(b.soumis.map(c => c.type), ['appeler'], `${L}, à ${dx} px : ${resume(b)}`); assert.ok(Math.abs(b.soumis[0].x + 0.5 - 80.5 - dx / e) <= 1.5);
      const g = neuf(); autour(g, [80, 55], dx, 0); dansLaLoupe(g, [80, 55], 0, 0); assert.equal(resume(g), 'feuille rivale', `${L}, le fil dans la loupe`);
    }
    const loin = neuf(); autour(loin, [80, 55], 26, 0); assert.deepEqual(loin.soumis.map(c => c.type), ['appeler'], `${L} : à 26 px, le sol`); assert.equal(loin.etat().loupe, null);
  }
});

test('260 (e) : dans la loupe qui demande « le sol ou Azur », son fil ouvre sa feuille même au ras d\'une de ses structures, comme le premier toucher le faisait ; la structure y reste en puce', () => {
  const pont = [2, 7, coderStructure(TYPES_STRUCTURE.pont, 0), 80, 55, coderEtat(false, 6), 0, 1000, 0, 5];
  for (const [L, H] of PETITS) for (const cote of [-11, 11]) for (const [dx, dy] of [[0, 0], [8, 0], [-8, 0], [0, 8], [0, -8]]) {
    const b = banc(L, H, { etrangers: FIL, j2: { structuresAutres: [pont] } }), ou = `${L}, à ${cote} px, puis (${dx}, ${dy})`; autour(b, [80, 55], cote, 0); const l = b.etat().loupe; assert.equal(l?.candidats[0].genre, 'rivale', `${ou} : ${resume(b)}`);
    // l'erreur du doigt est en pixels de l'écran, dans la loupe aussi
    const q = versEcran(b.camera, 80.5, 55.5); b.clicEn({ x: l.cx + (q.x - l.x) * l.facteur + dx, y: l.cy + (q.y - l.y) * l.facteur + dy }); const f = b.etat().feuille;
    assert.equal(resume(b), 'feuille rivale', ou); assert.ok(f.puces.some(p => p.genre === 'structureAutre'), ou); assert.deepEqual(b.soumis, []);
  }
});

test('260 (e) : une fiche ouverte, le doigt sur le sol à côté d\'une autre épingle : la fiche se ferme et la loupe s\'ouvre, comme au repos ; sur cette épingle, sa feuille ; à côté de la sienne, elle se ferme seulement', () => {
  for (const [L, H] of PETITS) {
    const ouverte = () => { const b = banc(L, H, { epingles: [{ numero: 3, x: 60, y: 60, t0: 100 }, { numero: 5, x: 36, y: 60, t0: 100 }] }); autour(b, [36, 60], 0, -TETE_EPINGLE); assert.equal(b.etat().feuille?.numero, 5, `${L} : ${resume(b)}`); b.attendre(600); return b; };
    for (const [dx, dy] of [[16, -TETE_EPINGLE], [-16, -TETE_EPINGLE], [17, 0]]) {
      const b = ouverte(); autour(b, [60, 60], dx, dy); const ou = `${L}, à (${dx}, ${dy}) : ${resume(b)}`; assert.deepEqual(b.soumis, [], ou); assert.equal(b.etat().feuille, null, ou); assert.ok(b.etat().loupe, ou); assert.match(net(b.ligne()), /loupe.*sol.*appeler.*épingle/i, ou);
      dansLaLoupe(b, [60, 60], dx, dy); assert.deepEqual(b.soumis.map(c => c.type), ['appeler'], ou);
      const g = ouverte(); autour(g, [36, 60], dx, dy); assert.deepEqual([g.soumis, resume(g)], [[], 'repos'], `${L}, à côté de la sienne`);
    }
    const c = ouverte(); autour(c, [60, 60], 0, -TETE_EPINGLE); assert.equal(c.etat().feuille?.numero, 3); assert.equal(c.etat().loupe, null);
  }
});

test('260 (e) : rien n\'est disputé, rien ne change : un mur sous le doigt ; le flocon où l\'épingle est déjà posée ; à la souris ; une carte assez grande pour viser', () => {
  const [L, H] = PETITS[0], e = banc(L, H).camera.echelle;
  // une épingle posée sur son flocon : à côté d'elle, c'est ce flocon, qu'elle appelle déjà
  const f = banc(L, H, { epingles: [{ numero: 3, x: 60, y: 60, t0: 100 }], gisements: [{ numero: 0, x: 60, y: 60, reste: 200, resteInitial: 200, rayon: 5 }] }); autour(f, [60, 60], 12, 2); assert.equal(f.etat().loupe, null); assert.deepEqual(f.soumis, []); assert.equal(resume(f), 'feuille epingle');
  for (const dx of [2.4 * e, 11]) { const s = banc(L, H, { etrangers: FIL }, { genre: 'souris' }); autour(s, [80, 55], dx, 0); assert.equal(s.etat().loupe, null, `souris, ${dx.toFixed(0)} px`); }
  const g = banc(1400, 966, { etrangers: FIL, epingles: [{ numero: 3, x: 60, y: 60, t0: 100 }] }); assert.ok(g.camera.echelle >= 8); for (const [c, dx] of [[[80, 55], 14], [[60, 60], 20]]) { autour(g, c, dx, 0); assert.equal(g.etat().loupe, null); g.touche('Escape'); }
});

// ---------------------------------------------------------------- (2) le vide d'une fiche
test('260 (e) : un clic que le navigateur a donné à un bouton de la fiche, le doigt posé à plus de 4 px de lui, n\'agit pas ; sur lui, ou à le frôler, il agit ; le clavier et la souris aussi ; les autres boutons de l\'écran, comme avant', () => {
  const document = creerDocument(), racine = document.createElement('div'), boites = Object.fromEntries(['feuille', 'question', 'fantome', 'bulle'].map(role => { const d = document.createElement('div'); d.setAttribute('data-role', role); racine.appendChild(d); return [role, d]; }));
  const R = { left: 100, top: 600, right: 200, bottom: 648, width: 100, height: 48 }, b = role => { const x = document.createElement('button'); x.getBoundingClientRect = () => R; boites[role].appendChild(x); return x; }, un = Object.fromEntries(Object.keys(boites).map(r => [r, b(r)]));
  const ecoutes = {}; racine.addEventListener = (type, f, capture) => { ecoutes[type] = f; assert.equal(capture, true, `${type}, avant le bouton`); }; pas('zoneNeutre')(racine);
  const jouer = (cible, x, y, genre = 'touch', detail = 1) => { let arrete = false; if (genre !== null) ecoutes.pointerdown({ pointerType: genre, clientX: x, clientY: y, target: racine }); ecoutes.click({ target: cible, detail, stopImmediatePropagation() { arrete = true; }, stopPropagation() { arrete = true; }, preventDefault() {} }); return !arrete; };
  for (const role of ['feuille', 'question', 'fantome']) {
    for (const [x, y] of [[150, 590], [150, 595], [150, 654], [94, 620], [207, 620]]) assert.equal(jouer(un[role], x, y), false, `${role}, le doigt en (${x}, ${y})`);
    for (const [x, y] of [[150, 624], [101, 601], [150, 597], [203, 620]]) assert.equal(jouer(un[role], x, y), true, `${role}, le doigt en (${x}, ${y})`);
    assert.equal(jouer(un[role], 150, 590, 'mouse'), true, 'la souris'); ecoutes.pointerdown({ pointerType: 'touch', clientX: 10, clientY: 10, target: racine }); assert.equal(jouer(un[role], 0, 0, null, 0), true, 'le clavier');
  }
  assert.equal(jouer(un.bulle, 150, 590), true, 'la croix d\'une bulle, petite, garde l\'aide du navigateur');
  assert.match(readFileSync(new URL('../src/jeu/principal.js', import.meta.url), 'utf8'), /zoneNeutre\(hud\.racine\)/);
});

// ---------------------------------------------------------------- (3) l'aide
test('260 (e) : l\'aide des gestes dit comment déplacer la vue au doigt, à la souris et au clavier, et comment grossir, en une ligne à elle, dans tous les lieux', () => {
  const t = net(AIDE_GESTES.vue); assert.match(t, /doigt.*glisse depuis le sol vide/i); assert.match(t, /bouton du milieu/); assert.match(t, /flèches/); assert.match(t, /deux doigts/); conforme(t); assert.doesNotMatch(AIDE_GESTES.lire, /bouton du milieu/);
  // après les ordres de la barre, avant tout le reste
  assert.deepEqual(aideGestes(['appel']).slice(0, 2).map(([cle]) => cle), ['appel', 'vue']); assert.equal(aideGestes(TOUT).map(([cle]) => cle)[5], 'vue');
});
