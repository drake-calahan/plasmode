// Tâche T2b-20, décision 254 (b), points 2 et 5 : fermer ce qui est ouvert ne donne pas un ordre que le joueur n'a pas visé. Point 2 : le toucher qui ferme une fiche n'appelle que sur un flocon montré, où il
// reste à manger ; sur une tache floue ou un flocon vide, il ferme et le dit, et le toucher suivant appelle (défaut 1 du second joueur neuf du dédale : son doigt fermait une fiche, une tache était dessous, et un bras
// partait dehors). Point 5 : un devis se refuse par un bouton. Les gestes et les boutons du joueur, sur des trames fabriquées (tests/aides/ordres-s2c1.mjs). Rapport : docs/v2/s1/lot-t2b-20.md.
import test from 'node:test';
import assert from 'node:assert/strict';
import { creerDocument, role } from './aides/dom.mjs';
import { banc, resume, ETATS, appeler, EPINGLE, DEPART, FLOCON, TACHE, NU } from './aides/ordres-s2c1.mjs';
import { creerHud, modeleHud, zoneFantome } from '../src/interface/hud.js';
import { creerEcranJ2 } from '../src/interface/ecran-j2.js';
import { casesBarre } from '../src/interface/ordres.js';
import { ANNULER } from '../src/interface/textes/ordres.js';
import { gisementDe, tacheDe } from '../src/interface/vue-ecran.js';
import { MESSAGES_GESTE } from '../src/interface/textes/ressenti.js';
import { bancRivale, TOUTES } from './aides/rivale-acte2.mjs';

// un flocon montré, plein ; et un autre, vide, dont le cercle est encore dessiné
const VIDE = [40, 70], FLOCONS = [{ numero: 0, x: 52, y: 52, reste: 299, resteInitial: 299 }, { numero: 1, x: 68, y: 52, reste: 234, resteInitial: 234 }, { numero: 2, x: VIDE[0], y: VIDE[1], reste: 0, resteInitial: 200 }];
const OUVRIR = {
  'une feuille d\'épingle': b => b.clic(EPINGLE), 'une feuille de rivale': b => b.clic([78, 70]), 'une loupe': b => b.clic([65.5, 52.5]), 'le panneau Pouls': b => { b.ctl.bouton('pouls'); return b; },
  'une feuille qui attend sa cible, refermée': b => { b.clic(EPINGLE); b.attendre(600); b.clic(NU); b.attendre(600); return b.clic(EPINGLE); },
};
const nouveau = (genre, o = {}) => banc({ genre, monde: { gisements: FLOCONS }, ...o });

test('254 b 2 : le toucher qui ferme une fiche n\'appelle que sur un flocon montré ; sur une tache floue ou un flocon vide, il ferme et le dit ; le toucher suivant appelle', () => {
  const temoin = nouveau('doigt'); assert.ok(tacheDe(temoin.vue, TACHE[1] * temoin.vue.W + TACHE[0]) >= 0 && gisementDe(temoin.vue, VIDE[1] * temoin.vue.W + VIDE[0]) >= 0, 'une tache, un flocon vide');
  for (const genre of ['doigt', 'souris']) for (const [nom, ouvrir] of Object.entries(OUVRIR)) {
    for (const [quoi, c, type] of [['la tache', TACHE, 'etendue'], ['le flocon vide', VIDE, 'gisement']]) {
      const b = nouveau(genre), cas = `${genre}, ${nom}, ${quoi}`; ouvrir(b); assert.notEqual(resume(b), 'repos', cas); b.attendre(600);
      b.clic(c); assert.deepEqual(b.soumis, [], `${cas} : rien ne part`); assert.equal(resume(b), 'repos', cas); assert.equal(b.ligne(), MESSAGES_GESTE.feuilleFermee, cas);
      b.clic(c); assert.deepEqual(b.soumis, [appeler(c, type)], `${cas} : le toucher suivant appelle`);
    }
    if (nom === 'une loupe') continue;   // le flocon est sous elle
    const b = nouveau(genre); ouvrir(b); b.attendre(600); b.clic(FLOCON); assert.deepEqual(b.soumis, [appeler(FLOCON, 'gisement')], `${genre}, ${nom} : le flocon montré, 157 b`); assert.equal(resume(b), 'repos');
  }
});

test('254 b 2 : au clavier, l\'Entrée qui ferme la loupe sur une tache floue ne fait que la fermer, et le dit ; la suivante appelle', () => {
  const b = nouveau('doigt'); OUVRIR['une loupe'](b); assert.equal(resume(b), 'loupe'); b.touche('KeyC'); assert.ok(b.etat().croix, 'la croix'); assert.equal(resume(b), 'loupe', 'encore ouverte');
  for (let k = 0; k < 200 && (b.etat().croix.x !== TACHE[0] || b.etat().croix.y !== TACHE[1]); k++) { const c = b.etat().croix; b.touche(c.x < TACHE[0] ? 'ArrowRight' : c.x > TACHE[0] ? 'ArrowLeft' : c.y < TACHE[1] ? 'ArrowDown' : 'ArrowUp'); }
  assert.deepEqual([b.etat().croix.x, b.etat().croix.y], TACHE); if (resume(b) !== 'loupe') assert.fail(resume(b));
  b.touche('Enter'); assert.deepEqual([b.soumis, resume(b), b.ligne()], [[], 'repos', MESSAGES_GESTE.feuilleFermee]); b.touche('Enter'); assert.deepEqual(b.soumis, [appeler(TACHE, 'etendue')]);
});

test('254 b 2 : la question d\'un Appel de trop : une tache touchée la ferme, un flocon montré la reprend ; un glisser du corps vers une tache reste un ordre', () => {
  const q = ETATS.question(); q.clic(TACHE); assert.deepEqual([q.soumis, resume(q), q.ligne()], [[], 'repos', MESSAGES_GESTE.questionFermee]);
  const r = ETATS.question(); r.clic(FLOCON); assert.deepEqual([r.soumis, resume(r)], [[], 'question']); assert.equal(r.etat().question.typeAppel, 'gisement');
  const g = ETATS.feuille(); g.glisser(DEPART, TACHE); assert.deepEqual([g.soumis, resume(g)], [[appeler(TACHE, 'etendue')], 'repos'], '155 b : un geste d\'ordre reste un ordre');
});

// ---------------------------------------------------------------- point 5 : un devis se refuse
const TAILLES = [[1400, 966], [823, 707], [412, 915], [390, 844], [360, 740]];
/** Un devis de chaque genre, ouvert par les gestes du joueur ; puis la feuille dont il vient, qui revient. */
const DEVIS = {
  'une Poussée': [b => { b.clic(EPINGLE); b.ctl.bouton('poussee'); }, 'feuille epingle'], 'un bras rétracté': [b => { b.clic([57, 52]); b.ctl.bouton('retracter'); }, 'feuille structure'],
  'la Lame par la feuille': [b => { b.clic([57, 52]); b.ctl.bouton('trancher'); }, 'feuille structure'], 'le trait de la Lame': [b => { b.ctl.bouton('lame'); b.glisser([60, 48], [60, 56]); }, 'repos'],
  'une Morsure': [b => b.glisser(DEPART, [78, 70]), 'repos'], 'le cœur, à la barre': [b => { b.ordre('coeur'); b.clic([60, 52]); }, 'feuille coeur'],
};

test('254 b 5 : un devis se refuse par [Annuler] : rien ne part, la feuille dont il vient revient, et aucun mot ne s\'écrit ; sans devis, le bouton ne fait rien', () => {
  for (const [largeur, hauteur] of TAILLES) for (const genre of ['doigt', 'souris']) for (const [nom, [ouvrir, reste]] of Object.entries(DEVIS)) {
    const b = banc({ genre, largeur, hauteur }), cas = `${largeur}, ${genre}, ${nom}`; assert.equal(b.ctl.bouton('annulerDevis'), false, `${cas} : rien à refuser`);
    ouvrir(b); assert.ok(b.etat().fantome !== null, `${cas} : ${resume(b)}`); assert.equal(b.annules.length, 0);
    assert.equal(b.ctl.bouton('annulerDevis'), true, cas); assert.deepEqual(b.soumis, [], cas); assert.equal(b.etat().fantome, null, cas); assert.equal(b.annules.length, 1, `${cas} : la carte n'en montre plus rien`); assert.equal(resume(b), reste, cas); assert.equal(b.ligne(), null, cas);
  }
});

test('254 b 5 : [Annuler] se voit sur tout devis, à toute taille, juste avant [Confirmer], qui garde sa place au bord ; il se presse', () => {
  for (const [L, H] of TAILLES) {
    const document = creerDocument(), presses = [], controle = { bouton: n => { presses.push(n); return true; }, etat: () => ({}) }, hud = creerHud({ document, racine: document.body, controle }), ecran = creerEcranJ2({ document, hud: hud.racine, controle }), o = { u1: true, j2: true, barre: casesBarre(['appel', 'cran', 'coupe']) };
    hud.disposer(L, H, o); const d = ecran.disposer(L, H, o), b = banc({ largeur: L, hauteur: H }); b.clic(EPINGLE); b.ctl.bouton('poussee'); const m = modeleHud({ vue: b.vue, etat: b.etat(), camera: b.camera, disposition: d, notions: ['poussee', 'coupe'] }); assert.ok(m.fantome !== null);
    hud.image(m); ecran.image(m, b.vue, b.camera, b.etat(), {}); const f = role(document.body, 'fantome'), vus = f.children.filter(x => x.tagName === 'BUTTON' && !x.hidden), a = vus.find(x => x.textContent === ANNULER);
    assert.ok(a !== undefined, `${L} : ${vus.map(x => x.textContent)}`); assert.deepEqual(vus.slice(-2).map(x => x.textContent), [ANNULER, m.fantome.confirmer], `${L} : l'un à côté de l'autre, [Confirmer] au bord`);
    a.declencher('click'); assert.deepEqual(presses, ['annulerDevis'], `${L}`);
  }
});

test('254 b 5 : aucune phrase ne s\'écrit sur un devis : ni la ligne d\'état (« Aucun Appel : ton corps attend… »), ni un refus, ni celle du carnet, ni une bulle', () => {
  const BULLE = { id: 'pont', titre: 'Première fois', texte: 'Un bras a rejoint un autre : le sucre passe des deux côtés, et une coupe ne sépare plus rien.', ancre: { genre: 'monde', x: 60, y: 40 } }, croise = (a, b) => a.x < b.x + b.l && b.x < a.x + a.l && a.y < b.y + b.h && b.y < a.y + a.h;
  for (const [L, H] of TAILLES) for (const barre of [casesBarre(['appel', 'cran', 'coupe']), casesBarre(['appel', 'cran', 'poussee', 'rendre', 'coupe', 'morsure', 'priorite', 'tenir', 'route', 'relier', 'deplacerCoeur'])]) for (const haut of [0, 96, 180, 260]) {
    const document = creerDocument(), controle = { bouton: () => true, etat: () => ({}) }, hud = creerHud({ document, racine: document.body, controle }), ecran = creerEcranJ2({ document, hud: hud.racine, controle }), o = { u1: true, j2: true, barre };
    hud.disposer(L, H, o); const d = ecran.disposer(L, H, o), b = banc({ largeur: L, hauteur: H, monde: { epingles: [] } }); b.ctl.bouton('lame'); b.glisser([60, 48], [60, 56]); assert.ok(b.etat().fantome);
    if (d.portrait) { const F = d.places.feuille; F.h = Math.max(haut, 96); F.y = Math.min(F.y, d.places.barre.y - 6 - F.h); d.places.puces.y = Math.min(d.places.puces.y, F.y - 56); }   // comme la page la pose (feuille-doigt.js)
    d.bandeFantome = haut; const Z = zoneFantome(d, { x: 0, y: 0, l: 0, h: 0 }), ou = `${L} × ${H}, ${barre.length} cases, un devis de ${haut} px : `;
    const etat = { ...b.etat(), message: { cle: 'corps', tic: b.vue.tic } }, m = modeleHud({ vue: b.vue, etat, camera: b.camera, disposition: d, notions: ['appel', 'coupe'], bulle: BULLE, ligne: 'Azur a mordu ton bras de l\'ouest : tu y perds 12 cellules.' });
    hud.image(m); ecran.image(m, b.vue, b.camera, etat, {}); const e = role(document.body, 'refus'), r = { x: parseFloat(e.style.left), y: parseFloat(e.style.top), l: parseFloat(e.style.width), h: parseFloat(e.style.height) }; assert.ok(!e.hidden && e.textContent.length > 0, `${ou}le refus se dit`);
    assert.ok(!croise(r, Z), `${ou}la ligne d'état et le refus, ${JSON.stringify(r)} sur ${JSON.stringify(Z)}`);
    if (m.bulle !== null) assert.ok(!croise(m.bulle, Z), `${ou}la bulle ${JSON.stringify([m.bulle.x, m.bulle.y, m.bulle.l, m.bulle.h])} sur ${JSON.stringify(Z)}`);
    if (d.portrait) assert.ok((m.carnet ?? null) === null || !croise(d.places.carnet, Z), `${ou}la ligne du carnet`);
  }
});

test('254 b 5 : [Annuler] sur le devis d\'un Troc revient à son étape d\'avant, ce qu\'on a choisi gardé', () => {
  const b = bancRivale([...TOUTES, 'cran', 'coupe', 'retenue', 'deplacerCoeur', 'citerne', 'bouche', 'sphincter'], { intentions: [[2, 11, 9, 5, 0, 780]] });
  b.toucher(5, 1); b.bouton('troc'); b.bouton('donne', 0); b.bouton('montant', 0); b.bouton('demande', 1); assert.equal(b.feuille().etape, 4); assert.ok(b.ctl.etat().fantome);
  assert.ok(b.bouton('annulerDevis')); const f = b.feuille(); assert.deepEqual([b.ctl.etat().fantome, f?.genre, f?.etape, f?.k1, f?.montant], [null, 'troc', 3, 0, 20]); assert.deepEqual(b.soumis, []);
});
