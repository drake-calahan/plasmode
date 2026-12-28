// Décision 260 (a, 2) du cahier du J3, la passe des deux joueurs neufs sur T2b-2 (docs/v2/s1/lot-t2b-2.md, § 9), défaut 5 : à 390 px, « Elle n'y poussera rien : une plaie l'arrête… » restait neuf secondes sur
// « Azur te coupe dans 2 s » et sur ses ciseaux, et le doigt posé dessus se perdait. La règle : une menace datée qui arrive chasse tout refus ; un refus né pendant la menace s'écrit à côté d'elle ; et
// le bandeau d'un refus ne prend jamais le doigt : il va à ce qui est dessous.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as F from '../src/interface/lecteur-trame.js';
import { STYLE, creerHud, modeleHud, disposition, placeRefus, surDisque } from '../src/interface/hud.js';
import { casesBarre } from '../src/interface/ordres.js';
import { creerEcranJ2 } from '../src/interface/ecran-j2.js';
import { placesDatees } from '../src/interface/lentilles.js';
import { creerCamera, redimensionner, poserBoite, versEcran } from '../src/interface/camera.js';
import { creerDocument, role } from './aides/dom.mjs';
import { trameEveil, goutte, segment } from './aides/eveil-trame.mjs';
import { codeAzur } from './aides/gestes-s1.mjs';
import { doigt } from './aides/viser-163.mjs';

const AZUR = 2, G = F.GENRES_INTENTION, MOI = [...goutte(52, 52), ...segment(55, 52, 64, 52)], BRAS = segment(66, 52, 84, 52), P = [66, 52], NU = [40, 80], net = t => t.replaceAll('\u00a0', ' ');
const COUPE = (en = P, fin = 360, org = AZUR) => [org, G.coupeEtrangere, en[0], en[1], -F.JOUEUR, fin];
function lire({ tic = 300, intentions = [], libres = 2, ...o } = {}) {
  const v = F.creerLecteur().lire(trameEveil({ corps: MOI, etrangers: BRAS.map(([x, y]) => [x, y, AZUR]), gisements: [], taches: [], epingles: [], jetons: { libres }, tic, delie: { n: 0, x: 0 }, j2: { ...codeAzur(MOI.length, BRAS.length), intentionsAutres: intentions }, ...o }));
  v.revele.fill(1); return v;
}
const cam = d => { const c = creerCamera({ largeur: 104, hauteur: 104, j2: true }); redimensionner(c, d.largeur, d.hauteur, d.marges); poserBoite(c, { cx: 52, cy: 52, rayon: 50 }); return c; };
const VUE = { camera: { cx: 62, cy: 52, echelle: 13.5, palier: 3 } };
/** Un refus et un mot de geste raté, dits au tic 300, puis les trames `suite` ; ce que la ligne dit après chacune. */
const LOIN = [0, 0];
function lignes(v0, suite) {
  const d = doigt(v0, VUE), r = d.toucher(LOIN), dit = () => net(r.hud().refus?.texte ?? ''), l = [dit()];
  for (const v of suite) { r.ctl.trame(v); l.push(dit()); }
  return l;
}

test('260 (a, 2) : une menace datée qui arrive chasse le refus et le mot d\'un geste raté ; ce qui n\'est pas daté, ou une menace déjà là, les laisse', () => {
  const [avant, apres] = lignes(lire(), [lire({ tic: 301, intentions: [COUPE()] })]); assert.notEqual(avant, ''); assert.equal(apres, '', 'la coupe annoncée prend sa place');
  assert.deepEqual(lignes(lire(), [lire({ tic: 301, intentions: [[AZUR, G.appelGisement, 70, 60, 0, -1]] }), lire({ tic: 302 })]), [avant, avant, avant], 'une annonce sans date');
  const la = tic => lire({ tic, intentions: [COUPE()] }); assert.deepEqual(lignes(la(300), [la(301), la(310)]), [avant, avant, avant], 'un refus né pendant la menace répond au geste : il reste');
  assert.deepEqual(lignes(la(300), [la(301), lire({ tic: 302, intentions: [COUPE(), COUPE([70, 52], 380)] })]), [avant, avant, ''], 'une seconde menace');
  assert.deepEqual(lignes(la(300), [lire({ tic: 301, intentions: [COUPE([67, 52])] }), lire({ tic: 302, intentions: [COUPE([67, 52], 361)] })]), [avant, avant, avant], 'la même, sur la cellule d\'à côté');
  assert.deepEqual(lignes(lire(), [lire({ tic: 301, intentions: [[AZUR, G.trocPropose, 70, 60, 0, 500]] })]), [avant, avant], 'un Troc proposé n\'est pas une menace');
});

test('260 (a, 2) : le bandeau d\'un refus ne prend jamais le doigt, écrit ou muet', () => {
  for (const l of STYLE.split('\n').filter(x => x.includes('.refus') && /pointer-events: auto/.test(x))) assert.fail(l);
  const document = creerDocument(), controle = { bouton: () => true, etat: () => ({}) }, hud = creerHud({ document, racine: document.body, controle }), ecran = creerEcranJ2({ document, hud: hud.racine, controle }), o = { j2: true, u1: true };
  hud.disposer(390, 844, o); const d = ecran.disposer(390, 844, { ...o, rang: 1 }), e = role(document.body, 'refus'), camera = cam(d);
  for (const causeDite of [false, true, false]) {
    const etat = { jalons: [], message: { cle: 'corps' }, causeDite }; const m = modeleHud({ vue: lire(), etat, camera, disposition: d, notions: ['appel'] }); hud.image(m); ecran.image(m, lire(), camera, etat, {});
    assert.equal(e.hidden, false); assert.match(e.style.cssText, /pointer-events:none/); for (const x of [e, e.children[0]]) assert.notEqual(x.style.pointerEvents, 'auto'); assert.doesNotMatch(e.children[0].style.cssText, /pointer-events/);
  }
});

/** Les boîtes des menaces datées, le losange des ciseaux compris, et la ligne des refus à cette taille. */
test('260 (a, 2) : un refus né pendant une menace ne la couvre jamais, ni ses ciseaux, à 1400, 823 et 390 px, où qu\'elle soit', () => {
  let n = 0;
  for (const [L, H, portrait] of [[1400, 966, false], [823, 707, false], [390, 844, true], [360, 640, true]]) for (const u1 of [false, true]) for (const y of [8, 14, 20, 26, 32, 40, 52, 70, 90]) for (const etat of [{}, { feuille: { genre: 'coeur', rang: 0, x: 52, y: 52, puces: [] } }]) {
    const d = disposition(L, H, { j2: true, u1, portraitU1: portrait && u1 }), camera = cam(d);
    const vue = lire({ intentions: [COUPE([52, y])] }), datees = placesDatees(vue, camera, d.e, []); assert.equal(datees.length, 1);
    const m = modeleHud({ vue, etat: { jalons: [], refus: { commande: F.COMMANDES.pousser, raison: F.RAISONS.plaieFraiche, detail: 480, tic: 300 }, ...etat, message: null }, camera, disposition: d, notions: ['appel'], datees });
    assert.ok(m.refus.texte.length > 60, m.refus.texte); const r = placeRefus(d, L, 0, false, m.hautRefus, m.basPris, m.refusEcarte ?? null), q = datees[0], c = versEcran(camera, 52.5, y + 0.5);
    if (c.y < r.h || c.y > H - 2 * r.h) continue;
    n++; const coupe = r.x < q.x + q.l && r.x + r.l > q.x && r.y < Math.max(q.y + q.h, c.y + 16) && r.y + r.h > q.y; assert.equal(coupe, false, `${L} × ${H}, u1 ${u1}, y ${y}, ${Object.keys(etat)} : refus ${r.y} à ${r.y + r.h}, menace ${q.y} à ${c.y + 16}`);
  }
  assert.ok(n > 60, `${n} places`);
});

// (ajouté, lot T2b-20, vu à la table des fiches du dédale, à 390 : la menace sur la place du refus l'envoyait sur les crans du panneau Pouls, monté sur le disque)
test('254 (b, 1) : le panneau Pouls ouvert au téléphone, un refus ne s\'écrit jamais dessus, où que soit la menace', () => {
  let n = 0;
  for (const [L, H] of [[390, 844], [360, 740], [412, 915]]) for (const portraitU1 of [false, true]) for (const ligne of [null, { texte: 'Peu de sucre arrive à ton cœur.', jusqua: 9999 }]) for (const y of [8, 20, 32, 40, 52, 60, 70, 80, 90, 98]) {
    const d = disposition(L, H, { j2: true, u1: true, portraitU1, barre: casesBarre(['appel', 'cran', 'coupe', 'morsure', 'curiosite']) }), camera = cam(d), vue = lire({ intentions: [COUPE([52, y])] }), datees = placesDatees(vue, camera, d.e, []);
    const m = modeleHud({ vue, etat: { jalons: [], refus: { commande: F.COMMANDES.pousser, raison: F.RAISONS.plaieFraiche, detail: 480, tic: 300 }, feuille: { genre: 'pouls', puces: [] }, message: null }, camera, disposition: d, notions: ['appel', 'cran', 'curiosite'], datees, ligne });
    if (!surDisque(d, m.pouls)) continue;
    const P = m.pouls.place, r = placeRefus(d, L, 0, true, m.hautRefus, m.basPris, m.refusEcarte ?? null);
    n++; assert.ok(r.y >= P.y + P.h || r.y + r.h <= P.y, `${L} × ${H}, y ${y} : refus ${r.y} à ${r.y + r.h}, panneau ${P.y} à ${P.y + P.h}`);
  }
  assert.ok(n >= 30, `${n} panneaux sur le disque`);
});

// (ajouté, réunion de T2b-20 et T3-5, vu à la table des fiches du dédale, à 412 × 915 : une menace sur la place du refus l'envoyait sur [Épingle], la rangée des puces d'une fiche haute)
test('254 (b, 1) : une fiche ouverte au téléphone, un refus ne s\'écrit ni sur ses puces ni sur elle, où que soit la menace', () => {
  let n = 0, ecartes = 0;
  for (const [L, H] of [[390, 844], [360, 740], [412, 915]]) for (const portraitU1 of [false, true]) for (const montee of [0, 40, 80, 130]) for (let y = 4; y < 100; y += 3) {
    const d = disposition(L, H, { j2: true, u1: true, portraitU1, barre: casesBarre(['appel', 'cran', 'coupe', 'morsure', 'curiosite']) }), camera = cam(d), vue = lire({ intentions: [COUPE([52, y])] }), datees = placesDatees(vue, camera, d.e, []), Q = d.places.feuille;
    Q.y -= montee; Q.h += montee; d.places.puces.y = Math.min(d.places.puces.y, Q.y - 56);
    const m = modeleHud({ vue, etat: { jalons: [], refus: { commande: F.COMMANDES.pousser, raison: F.RAISONS.plaieFraiche, detail: 480, tic: 300 }, feuille: { genre: 'coeur', rang: 0, x: 52, y: 52, puces: [{ genre: 'coeur' }, { genre: 'branche' }] }, message: null }, camera, disposition: d, notions: ['appel', 'cran', 'curiosite'], datees, ligne: null });
    const r = placeRefus(d, L, 0, false, m.hautRefus, m.basPris, m.refusEcarte ?? null); if (m.refusEcarte !== null) ecartes++;
    n++; assert.equal(m.basPris, 2); assert.ok(r.y + r.h <= Math.min(d.places.puces.y, d.places.feuille.y), `${L} × ${H}, montée ${montee}, menace ${y} : refus ${r.y} à ${r.y + r.h}, puces ${d.places.puces.y}`);
  }
  assert.ok(n > 500 && ecartes > 30, `${n} places, ${ecartes} écartées`);
});

// (ajouté, lot T2b-20, vu à la table des fiches de l'Éveil : le lieu n'a pas de notions, donc pas de panneau Pouls ; l'écran entier cassait au refus)
test('254 (b, 1) : dans un lieu sans notions, un refus au téléphone se place comme ailleurs', () => {
  for (const [L, H] of [[390, 844], [360, 740], [412, 915], [823, 412]]) for (const notions of [undefined, null, []]) {
    const d = disposition(L, H, { j2: true, u1: true, barre: casesBarre([]) }), camera = cam(d), vue = lire({ intentions: [COUPE([52, 60])] }), datees = placesDatees(vue, camera, d.e, []);
    const m = modeleHud({ vue, etat: { jalons: [], refus: { commande: F.COMMANDES.pousser, raison: F.RAISONS.plaieFraiche, detail: 480, tic: 300 }, message: null }, camera, disposition: d, notions, datees, ligne: null });
    const r = placeRefus(d, L, 0, false, m.hautRefus, m.basPris, m.refusEcarte ?? null);
    assert.ok(r.y >= 0 && r.y + r.h <= H, `${L} × ${H} : refus ${r.y} à ${r.y + r.h}`);
  }
});

test('260 (a, 2) : un refus déjà écrit change de place quand une menace vient sur la sienne ; elle partie, il la reprend', () => {
  // (un refus né pendant une première menace reste quand la menace bouge : c'est la même, sur une cellule voisine)
  const document = creerDocument(), controle = { bouton: () => true, etat: () => ({}) }, hud = creerHud({ document, racine: document.body, controle }), ecran = creerEcranJ2({ document, hud: hud.racine, controle }), o = { j2: true, u1: true };
  hud.disposer(1400, 966, o); const d = ecran.disposer(1400, 966, { ...o, rang: 1 }), e = role(document.body, 'refus'), camera = cam(d), etat = { jalons: [], message: { cle: 'corps' } }, hauts = [], ecartes = [];
  const image = y => { const vue = lire(y === null ? {} : { intentions: [COUPE([52, y])] }), m = modeleHud({ vue, etat, camera, disposition: d, notions: ['appel'], datees: placesDatees(vue, camera, d.e, []) }); hud.image(m); ecran.image(m, vue, camera, etat, {}); ecartes.push(m.refusEcarte); hauts.push(e.style.top); };
  image(null); const la = [8, 14, 20, 26, 32, 40, 52, 70, 90].find(y => { const vue = lire({ intentions: [COUPE([52, y])] }); return modeleHud({ vue, etat, camera, disposition: d, notions: ['appel'], datees: placesDatees(vue, camera, d.e, []) }).refusEcarte !== null; }); assert.ok(la !== undefined, 'une menace qui le couvrirait');
  image(la); image(null); assert.deepEqual([ecartes[0], ecartes[2]], [null, null]); assert.notEqual(hauts[1], hauts[0]); assert.equal(hauts[1], `${ecartes[1]}px`); assert.equal(hauts[2], hauts[0]);
});
