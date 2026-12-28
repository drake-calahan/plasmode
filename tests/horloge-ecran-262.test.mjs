// Décision 262 (c) du cahier du J3 (lot T2b-23), l'écran : à 0:00, une merci ouverte retient la fin du lieu (la règle : tests/horloge-262.test.mjs), et l'écran le dit.
// La ligne du temps devient « Temps écoulé : ta réponse décide » ; tant que la fin est retenue, « perdu » ne s'écrit nulle part. Avant 0:00, une merci qui y sera encore ouverte change la ligne d'en dessous :
// « À 0:00, le lieu est perdu. » serait faux. Aucune ligne de plus. La feuille « Dévorer ou épargner ? » fermée se rouvre d'un toucher : le panneau de la merci, qui dit « Choisis », ne répondait pas.
// La carte de fin dit que la merci s'est refermée, et la durée d'une partie s'arrête avec son horloge.
// Mutations qui doivent faire échouer un essai : tools/sondes/mutations-t2b23.mjs, H.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as F from '../src/interface/lecteur-trame.js';
import { creerCamera, redimensionner, poserBoite, versEcran } from '../src/interface/camera.js';
import { creerControle } from '../src/interface/controle.js';
import { creerHud, disposition, modeleHud, STYLE } from '../src/interface/hud.js';
import { carteFinLieuModele, creerEcranJ2 } from '../src/interface/ecran-j2.js';
import { creerPression } from '../src/interface/pression.js';
import { creerSuiviAzur, suivreAzur } from '../src/interface/vue-ecran.js';
import { rangLieu } from '../src/interface/textes/campagne.js';
import { casesBarre } from '../src/interface/ordres.js';
import { trameEveil, goutte, segment } from './aides/eveil-trame.mjs';
import { codeAzur } from './aides/gestes-s1.mjs';
import { creerDocument, role, visible } from './aides/dom.mjs';
import { relever, decrireManques } from './aides/lexique.mjs';

const TAILLES = [[1400, 966], [823, 412], [390, 844]], FIN = 6000, NOTIONS = ['appel', 'poussee', 'coupe', 'morsure', 'traiter'], ACTES = ['devorer', 'epargner'];
const net = t => (t ?? '').replaceAll('\u00a0', ' '), conforme = t => { const m = relever(t); assert.deepEqual(m, [], decrireManques(t, m)); };
const RETENU = 'Temps écoulé : ta réponse décide', ENCORE = 'À 0:00, ta réponse décide.', PERDU = 'À 0:00, le lieu est perdu.';
/** Premier contact au tic `tic` ; `merci` : la fin d'une merci à toi sur son cœur (champ 28), ou null ; `sienne` : une merci d'Azur sur le tien. */
function lire({ tic = FIN - 1, merci = FIN + 100, sienne = null, evenements = [], fin = FIN, id = F.OBJECTIFS.rivale } = {}) {
  const bras = [...goutte(52, 52), ...segment(55, 52, 71, 52)], elle = segment(72, 52, 84, 52).map(([x, y]) => [x, y, 2]);
  const v = F.creerLecteur().lire(trameEveil({ corps: bras, etrangers: elle, epingles: [], jetons: { libres: 2 }, tic, evenements, objectif: { id, fin },
    j2: { ...codeAzur(bras.length, elle.length, { merci: merci !== null }), voies: [merci !== null ? 6 : 2, 6, 47, 0], mercisCicatrices: [merci !== null ? [2, 0, merci, 1] : [F.VIDE, 0, 0, 0], sienne !== null ? [1, 0, sienne, 2] : [F.VIDE, 0, 0, 0]] },
    s1: { vivres: [72, 52, 800, 0b10, 0, 0] } }));
  v.revele.fill(1); return v;
}
/** La page de ces trames, à une taille. */
function page(trames, [L, H] = TAILLES[0], etat = {}) {
  const s = creerSuiviAzur(), p = creerPression(); let v = null; for (const t of trames) { v = t.W !== undefined ? t : lire(t); suivreAzur(v, s); p.trame(v); }
  const R = { u1: true, notions: NOTIONS, barre: casesBarre(NOTIONS) }, d = disposition(L, H, { j2: true, ...R }), camera = creerCamera({ largeur: v.W, hauteur: v.H, j2: true }); redimensionner(camera, L, H, d.marges); poserBoite(camera, { cx: 52, cy: 52, rayon: 50 });
  const doc = creerDocument(), clics = [], controle = { bouton: (...a) => { clics.push(a); return true; }, etat: () => ({ jalons: [] }) }, hud = creerHud({ document: doc, racine: doc.body, controle }), j2 = creerEcranJ2({ document: doc, hud: hud.racine, controle }); hud.disposer(L, H, R); j2.disposer(L, H, R);
  const e = { jalons: [], ...etat }, m = modeleHud({ vue: v, etat: e, camera, disposition: d, notions: NOTIONS, actes: ACTES, suiviAzur: s, pression: p.etat }); hud.image(m); j2.image(m, v, camera, e);
  const tout = []; const lireTout = n => { if (n.hidden === true) return; if ((n.children ?? []).length === 0 && n.textContent) tout.push(net(n.textContent)); for (const c of n.children ?? []) lireTout(c); }; lireTout(hud.racine);
  const barre = () => role(hud.racine, 'objectif').children.filter(c => c.className === 'ligne' && c.hidden !== true).map(c => net(c.textContent));
  return { m, s, hud, clics, tout, barre, refaire: f => { f(m); j2.image(m, v, camera, e); }, dit: n => { const x = role(hud.racine, n); return x !== null && x !== undefined && visible(x) ? net(x.textContent) : null; } };
}
const LIGNES = ['objectif-but', 'objectif-condition', 'objectif-etape', 'objectif-temps', 'objectif-issue'];

test('262 c : à 0:00, une merci ouverte : la ligne du temps dit que ta réponse décide, aux trois tailles ; le mot « perdu » n\'est écrit nulle part', () => {
  for (const taille of TAILLES) for (const tic of [FIN - 9, FIN - 1, FIN, FIN + 60]) {
    const q = page([{ tic }], taille), portrait = taille[0] === 390;
    if (portrait) assert.deepEqual(q.barre(), [RETENU, '0:00'], `au téléphone, tic ${tic}`); else assert.equal(q.dit('objectif-temps'), RETENU, `${taille}, tic ${tic}`);
    for (const t of q.tout) assert.doesNotMatch(t, /perdu/i, t); conforme(RETENU);
  }
});

test('262 c : sans merci à 0:00, rien ne change ; la merci d\'Azur sur ton cœur ne retient rien, et l\'écran ne dit pas le contraire', () => {
  for (const o of [{ merci: null }, { merci: null, sienne: FIN + 100 }]) { const q = page([o]); assert.deepEqual([q.dit('objectif-temps'), q.dit('objectif-issue')], ['Temps restant 0:00', PERDU]); }
  assert.deepEqual((q => [q.dit('objectif-temps'), q.dit('objectif-issue')])(page([{ id: F.OBJECTIFS.tenir }])).slice(0, 1), ['Temps restant 0:00'], 'La lampe : la réponse n\'y gagne pas');
});

test('262 c : avant 0:00, la ligne d\'en dessous dit ce qui arrivera : ta réponse décide si ta merci y est encore, le lieu est perdu sinon ; jamais une ligne de plus', () => {
  const lignes = q => LIGNES.filter(n => q.dit(n) !== null).length, sans = page([{ tic: FIN - 100, merci: null }]);
  const a = page([{ tic: FIN - 100, merci: FIN + 20 }]); assert.deepEqual([a.dit('objectif-temps'), a.dit('objectif-issue')], ['Temps restant 0:10', ENCORE]); conforme(ENCORE); assert.ok(lignes(a) <= lignes(sans));
  assert.equal(page([{ tic: FIN - 100, merci: FIN }]).dit('objectif-issue'), ENCORE, 'elle finit juste après 0:00'); assert.equal(page([{ tic: FIN - 100, merci: FIN - 1 }]).dit('objectif-issue'), PERDU, 'elle se referme avant');
  const z = page([{}]); assert.equal(z.dit('objectif-issue'), null); assert.ok(lignes(z) < lignes(sans), 'à 0:00, une ligne de moins');
});

test('262 : la feuille « Dévorer ou épargner ? » fermée se rouvre d\'un toucher sur le panneau de la merci, à toute taille, l\'horloge retenue', () => {
  for (const taille of TAILLES) {
    const q = page([{}], taille), m = role(q.hud.racine, 'menace'); assert.ok(visible(m), `${taille}`); m.declencher('click'); assert.deepEqual(q.clics, [['merci']], `${taille}`);
  }
  assert.match(STYLE, /\.menace\[data-genre="merci"\] \{ pointer-events: auto; cursor: pointer/, 'au téléphone, la barre laissait passer le doigt');
  assert.match(STYLE, /\.menace\[data-genre="merci"\]:not\(\.u1\) \{ min-height: 44px; \}/, 'au portrait, haut comme un bouton (T2b-20, 254 b 1) ; forme d\'avant : 40 px');
  const autre = page([{ merci: null, sienne: FIN + 100 }]), n = role(autre.hud.racine, 'menace'); n.declencher('click'); assert.deepEqual(autre.clics.filter(c => c[0] === 'merci'), [], 'un autre panneau de menace ne l\'ouvre pas');
});

test('262 : la feuille ouverte, ou son aperçu, le panneau de la merci se tait : au téléphone couché il couvrait [Dévorer] et lui prenait le doigt ; elle fermée, il revient', () => {
  const TRAITER = { feuille: { genre: 'traiter', org: 2, puces: [] } }, menace = q => visible(role(q.hud.racine, 'menace'));
  for (const taille of TAILLES) {
    for (const [nom, etat] of Object.entries({ feuille: TRAITER, apercu: { fantome: { type: 'traiter', cible: 2, acte: 'devorer' } } })) { const q = page([{}], taille, etat); assert.equal(menace(q), false, `${taille}, ${nom}`); if (nom === 'feuille') assert.ok(q.tout.some(t => /à (ta )?merci · \d+:\d\d/i.test(t)), `${taille} : la feuille dit son compte`); }
    assert.equal(menace(page([{}], taille)), true, `${taille} : fermée`); assert.equal(menace(page([{}], taille, { feuille: { genre: 'rivale', org: 2, puces: [] } })), true, `${taille} : une autre feuille`);
    assert.equal(menace(page([{}], taille, { fantome: { type: 'couper', x0: 40, y0: 40, x1: 60, y1: 60 } })), true, `${taille} : l'aperçu d'un autre geste`);
  }
  // une autre menace reste, la même feuille ouverte
  const q = page([{}], TAILLES[0], TRAITER); q.refaire(m => { m.menace = { ...m.menace, genre: 'scalpel' }; }); assert.equal(menace(q), true);
});

/** Le contrôle seul, à l'image où son cœur tombe à ta merci, l'horloge à 0:00. */
function controleur(o = {}) {
  const camera = creerCamera({ largeur: 104, hauteur: 104, j2: true }), soumis = []; redimensionner(camera, 823, 707); poserBoite(camera, { cx: 60, cy: 55, rayon: 30 });
  const c = creerControle({ camera, notions: NOTIONS, actes: ACTES, soumettre: x => soumis.push(x), regler: () => {} }); let t = 1000;
  c.trame(lire({ evenements: [{ type: 'coeurAMerci', a1: 0, a2: 2, a3: 1 }], ...o }));
  const p = (phase, x, y) => { const e = versEcran(camera, x + 0.5, y + 0.5); c.gestes.pointeur({ phase, id: 1, x: e.x, y: e.y, t, genre: 'doigt', bouton: 0 }); t += 50; c.image(t, 0.05); };
  return { c, soumis, ouverte: () => c.etat().feuille?.genre ?? null, toucher: (x, y) => { p('bas', x, y); p('haut', x, y); }, touche: code => { c.gestes.touche({ phase: 'bas', code, t, repete: false }); c.gestes.touche({ phase: 'haut', code, t, repete: false }); } };
}
test('262 : au téléphone couché, la feuille en cartes serre ses rangées de 16 px : elle montait de 8 px sur le bas de l\'Objectif (vraie page, 823 × 412 : son haut à 178, le bas de l\'Objectif à 186) ; aux autres tailles, rien ne change', () => {
  for (const [T, serre] of [[[1400, 966], '0'], [[823, 707], '0'], [[823, 412], '1'], [[844, 390], '1'], [[390, 844], '0']]) {
    const p = page([{ tic: FIN + 20, merci: FIN + 100 }], T, { feuille: { genre: 'traiter', org: 2 } }), f = role(p.hud.racine, 'feuille'); assert.equal(f.getAttribute('data-serre'), serre, `${T}`);
  }
  // deux écarts de 8 à 3 px, le haut de 10 à 4 : 16 px
  assert.match(STYLE, /\.hud \.feuille-j2\[data-cartes="1"\]\[data-serre="1"\] \{ row-gap: 3px; padding-top: 4px; \}/); assert.match(STYLE, /\.hud \.feuille-j2\[data-cartes="1"\] \{ flex-wrap: wrap; row-gap: 8px;/); assert.match(STYLE, /\.hud \.feuille \{[^}]*padding: 10px 14px;/);
});
test('262 : de toute façon de fermer la feuille, on la retrouve : par le panneau de la merci, et par Azur ; puis la réponse part', () => {
  const fermer = { echap: q => q.touche('Escape'), croix: q => q.c.bouton('fermer'), dehors: q => q.toucher(52, 80), lame: q => q.c.bouton('lame'), ailleurs: q => q.toucher(60, 52) };
  for (const [nom, f] of Object.entries(fermer)) {
    const q = controleur(); assert.equal(q.ouverte(), 'traiter', 'elle s\'ouvre seule'); f(q); assert.notEqual(q.ouverte(), 'traiter', nom);
    assert.equal(q.c.bouton('merci'), true, nom); assert.equal(q.ouverte(), 'traiter', nom); assert.equal(q.c.etat().lame, false, nom);
    assert.ok(q.c.bouton('epargner')); assert.ok(q.c.bouton('confirmer')); assert.deepEqual(q.soumis, [{ type: 'traiter', cible: 2, acte: 'epargner' }], nom);
  }
  const q = controleur(); q.touche('Escape'); q.toucher(80, 52); assert.equal(q.ouverte(), 'rivale'); assert.ok(q.c.bouton('traiter')); assert.equal(q.ouverte(), 'traiter', 'par son corps, comme avant');
  // un aperçu en attente : il reste, sa question d'abord ; sans merci, ce bouton n'ouvre rien
  const a = controleur(); assert.ok(a.c.bouton('devorer')); assert.equal(a.c.bouton('merci'), false); assert.equal(a.c.etat().fantome.acte, 'devorer'); assert.ok(a.c.bouton('fermer')); assert.equal(a.c.bouton('merci'), true); assert.equal(a.ouverte(), 'traiter');
  const s = controleur(); s.touche('Escape'); s.c.trame(lire({ tic: FIN + 101, merci: null })); assert.equal(s.c.bouton('merci'), false); assert.equal(s.ouverte(), null);
});

function carte(trames, o = {}) {
  const s = creerSuiviAzur(); let v = null; for (const t of trames) { v = lire(t); for (const [k, [type, ...a]] of (t.evs ?? []).entries()) { const b = k * F.EV_LARGEUR; v.evenements[b] = F.EVENEMENTS[type]; a.forEach((x, j) => { v.evenements[b + 1 + j] = x; }); } suivreAzur(v, s); }
  const c = carteFinLieuModele({ rang: rangLieu('contact'), cause: 'finDatee', tic: v.tic, pic: 170, choix: s.choix, azur: s, ...o }); for (const t of c.lignes) conforme(t); return c;
}
test('262 b : la carte de fin dit que la merci s\'est refermée après 0:00 ; la durée s\'arrête avec l\'horloge', () => {
  const T = FIN + 100, leve = coeur => ['merciLeve', coeur, 2, 1], GESTE = 'Pour gagner : choisis Dévorer ou Épargner tant que le temps est arrêté.';
  const c = carte([{}, { tic: T, merci: null, evs: [leve(0)] }]); assert.equal(c.titre, 'Temps écoulé'); assert.equal(net(c.lignes[1]), net(carte([{ merci: null }]).lignes[1]), 'dix minutes, pas une seconde de plus');
  assert.deepEqual(c.lignes.slice(3).map(net), ['À 0:00, Azur était à ta merci, mais la merci s\'est refermée avant ta réponse.', GESTE]);
  assert.deepEqual(carte([{}, { tic: T, merci: null, evs: [leve(-1)] }]).lignes.slice(3).map(net), ['À 0:00, Azur était à ta merci, mais son cœur est mort avant ton choix.', GESTE]);
  // une merci passée bien avant 0:00 : les mots d'avant
  assert.equal(net(carte([{ tic: 3000, merci: 3180 }, { tic: 3180, merci: null, evs: [leve(0)] }, { merci: null }]).lignes[3]), 'Azur a été à ta merci, mais tu n\'as pas choisi à temps.');
  // gagné après 0:00 : la même durée
  assert.equal(net(carte([{}, { tic: FIN + 40 }], { cause: 'objectif', choix: 'epargnee' }).lignes[1]), net(carte([{ merci: null }]).lignes[1]));
});
