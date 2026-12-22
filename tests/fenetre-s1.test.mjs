// Sprint S1, lot S1-1d, critère S1-05 (docs/v2/s1/SPEC.md § 3.5) : tout bouton visible dans la fenêtre, aucune place du HUD sur
// une autre, aux trois tailles 1 400 × 966, 823 × 707 et 369 × 905. La mesure est au navigateur (`node tools/verifier-ecran.mjs
// --fenetre`, tools/banc/fenetre-s1.mjs) ; ces essais tiennent, sans navigateur, les fautes qu'elle a trouvées au premier
// relevé : [Carnet] sur l'Économie (112 × 48 px à Carmin et au Dédale) et sur l'Objectif du portrait (112 × 30 px), la Menace du
// portrait descendue sur le disque, des textes coupés, l'étiquette de l'objectif sous la ligne du carnet.
import test from 'node:test';
import assert from 'node:assert/strict';
import { creerDocument, role, visible } from './aides/dom.mjs';
import { creerHud, disposition, marqueurMenace, modeleHud, placeBulle, STYLE } from '../src/interface/hud.js';
import { creerEcranJ2, placeRefus } from '../src/interface/ecran-j2.js';
import { creerCamera, redimensionner, poserBoite } from '../src/interface/camera.js';
import { scene } from '../src/interface/lentilles.js';
import { creerLecteur } from '../src/interface/lecteur-trame.js';
import { trameEveil, goutte } from './aides/eveil-trame.mjs';
import { ecranDuLieu } from '../src/jeu/page.js';
import { BULLES_ACTE_II } from '../src/interface/textes/acte2.js';
import { redite } from '../src/interface/rencontres.js';
import { readFileSync } from 'node:fs';

const TAILLES = [[1400, 966], [823, 707], [369, 905]], DEDALE = 8;
const lieu = n => JSON.parse(readFileSync(new URL(`../src/logique/lieux/${n}.json`, import.meta.url), 'utf8'));
const boite = e => ({ x: parseFloat(e.style.left), y: parseFloat(e.style.top), l: parseFloat(e.style.width), h: parseFloat(e.style.height) });
const coupent = (a, b) => Math.min(a.x + a.l, b.x + b.l) - Math.max(a.x, b.x) > 1 && Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) > 1;
function page(l, h) {
  const document = creerDocument(), controle = { bouton: () => true }, hud = creerHud({ document, racine: document.body, controle }), ecran = creerEcranJ2({ document, hud: hud.racine, controle });
  hud.disposer(l, h, { u1: true, portraitU1: true });
  return { document, hud, ecran, d: ecran.disposer(l, h, { u1: true, portraitU1: true }) };
}
const monde = (o = {}) => creerLecteur().lire(trameEveil({ corps: goutte(52, 40), tic: 300, ...o }));

test('S1-05 : [Carnet] est dans la fenêtre et ne couvre ni un panneau (à sa hauteur vraie), ni un bouton de coin, ni la ligne du carnet, ni la feuille, aux trois tailles', () => {
  for (const [l, h] of TAILLES) {
    const p = page(l, h); p.ecran.carnet({ rang: DEDALE, page: null });
    const b = role(p.document.body, 'carnet-page'), c = boite(b), P = p.d.places;
    assert.ok(visible(b));
    assert.ok(c.x >= 0 && c.y >= 0 && c.x + c.l <= l && c.y + c.h <= h, `${l} : ${JSON.stringify(c)}`);
    // (premier jet : « ≥ 76 » de large, « page neuve » sur une ligne ; la seule place libre du paysage est un bouton de coin de
    // 56 px, où « page neuve » passe sur deux lignes ; le relevé du navigateur juge les textes coupés)
    assert.ok(c.l >= 48 && c.h >= 48, `une cible de 48 px (${c.l} × ${c.h})`);
    // l'Économie et l'Objectif grandissent avec leurs lignes : 90 px × e de plus que leur place (relevé du banc)
    const e = p.d.e, grand = r => ({ ...r, h: r.h + 90 * e });
    for (const [nom, r] of [['economie', P.economie && grand(P.economie)], ['objectif', grand(P.objectif)], ['menace', P.menace], ['carnet', P.carnet], ['feuille', P.feuille], ['legende', P.legende],
      ...['lentille', 'pouls', 'lame', 'temps', 'plus', 'moins'].map(n => [n, P[n]])]) if (r) assert.ok(!coupent(c, r), `${l} × ${h} : [Carnet] sur ${nom}`);
  }
});

test('S1-05 : au portrait, la Menace reste à côté de l\'Objectif quand il grandit (avant, elle descendait sous lui, sur le corps)', () => {
  const p = page(369, 905), objectif = role(p.document.body, 'objectif');
  Object.defineProperty(objectif, 'offsetHeight', { value: 210, configurable: true });
  const v = monde(), c = creerCamera({ largeur: v.W, hauteur: v.H, j2: true });
  const image = q => { const m = modeleHud({ vue: v, etat: {}, camera: c, disposition: q.d, notions: ['appel', 'coupe'], lieuEcran: ecranDuLieu(lieu('carmin')) }); assert.ok(m.menace, 'le raid daté'); q.hud.image(m); q.ecran.image(m, v, c, {}, {}); };
  redimensionner(c, 369, 905); poserBoite(c, { cx: 52, cy: 52, rayon: 50 }); image(p);
  assert.equal(boite(role(p.document.body, 'menace')).y, p.d.places.menace.y);
  // au paysage, elle suit le bas vrai de l'Objectif, comme avant (lot V1)
  const q = page(823, 707); Object.defineProperty(role(q.document.body, 'objectif'), 'offsetHeight', { value: 210, configurable: true });
  redimensionner(c, 823, 707); image(q);
  assert.ok(boite(role(q.document.body, 'menace')).y >= q.d.places.objectif.y + 210);
});

test('S1-05 : au portrait de l\'acte I, le marqueur de Menace a sa forme courte (deux lignes de 90 px) ; l\'addition à deux nutriments tient sur deux lignes', () => {
  const prevu = marqueurMenace(monde({ tic: 10 }), ecranDuLieu(lieu('detour')).menaces);
  assert.equal(prevu.court, 'Scalpel dès 6:00'); assert.equal(prevu.titre, 'Scalpel possible à 6:00');
  for (const mots of [prevu.court.split(' ')]) assert.ok(mots.every(m => m.length <= 11));
  assert.match(STYLE, /\.hud \.addition \{[^}]*white-space: pre-line/);
  const document = creerDocument(), controle = { bouton: () => true }, hud = creerHud({ document, racine: document.body, controle }), ecran = creerEcranJ2({ document, hud: hud.racine, controle });
  hud.disposer(369, 905, { u1: true }); const d = ecran.disposer(369, 905, { u1: true });
  const v = monde({ tic: 10 }), c = creerCamera({ largeur: v.W, hauteur: v.H, j2: true }); redimensionner(c, 369, 905);
  const m = modeleHud({ vue: v, etat: {}, camera: c, disposition: d, notions: ['appel'], lieuEcran: ecranDuLieu(lieu('detour')) });
  hud.image(m); ecran.image(m, v, c, {}, {});
  assert.equal(role(document.body, 'menace').textContent, 'Scalpel dès 6:00');
});

test('§ 3.5 : l\'étiquette de l\'objectif cède la place à la ligne du carnet montrée (au portrait de La lampe, elles se couvraient)', () => {
  const v = monde({ gisements: [{ numero: 0, x: 52, y: 60, rayon: 2, reste: 100, initial: 100, revele: true }], objectif: { gisement: 0 } }), c = creerCamera({ largeur: v.W, hauteur: v.H, j2: true });
  redimensionner(c, 369, 905); poserBoite(c, { cx: 52, cy: 52, rayon: 50 });
  const E0 = { ...scene(v, {}, c, { u1: true }).objectif.etiquette }, carnet = { x: 10, y: E0.y - 4, l: 349, h: 60 };
  const E = scene(v, {}, c, { u1: true, carnet }).objectif.etiquette;
  assert.equal(E.cachee, false);
  assert.ok(!coupent({ x: E.x - E.l / 2, y: E.y - E.h / 2, l: E.l, h: E.h }, carnet), JSON.stringify(E));
});

test('§ 3.5 : l\'étiquette de l\'objectif cède aussi au portrait de l\'acte I, qui n\'est pas à la grammaire U1 (capture de La lampe, début, 369 × 905 : la ligne écrite sur « Objectif · … »)', () => {
  const v = monde({ gisements: [{ numero: 0, x: 52, y: 60, rayon: 2, reste: 100, initial: 100, revele: true }], objectif: { gisement: 0 } }), c = creerCamera({ largeur: v.W, hauteur: v.H, j2: true });
  redimensionner(c, 369, 905); poserBoite(c, { cx: 52, cy: 52, rayon: 50 });
  const E0 = { ...scene(v, {}, c, { u1: false }).objectif.etiquette }, carnet = { x: 10, y: E0.y - 4, l: 349, h: 60 };
  const E = scene(v, {}, c, { u1: false, carnet }).objectif.etiquette;
  assert.ok(!coupent({ x: E.x - E.l / 2, y: E.y - E.h / 2, l: E.l, h: E.h }, carnet), JSON.stringify(E));
});

test('S1-05 : la bulle de première rencontre ne se pose pas sur [Carnet] au Dédale (relevé du banc : milieu, 1400 × 966, 7 × 34 px)', () => {
  for (const [l, h] of [[1400, 966], [823, 707]]) {
    const document = creerDocument(), controle = { bouton: () => true }, hud = creerHud({ document, racine: document.body, controle }), ecran = creerEcranJ2({ document, hud: hud.racine, controle });
    const d = ecran.disposer(l, h, { u1: true, portraitU1: true, rang: DEDALE }), c = creerCamera({ largeur: 114, hauteur: 114, j2: true });
    ecran.carnet({ rang: DEDALE, page: null });
    const bouton = boite(role(document.body, 'carnet-page'));
    redimensionner(c, l, h, d.marges); poserBoite(c, { cx: 57, cy: 57, rayon: 50 });
    let n = 0;
    for (let y = 40; y < 112; y += 2) for (let x = 2; x < 60; x += 2) {
      const b = placeBulle(d, c, { id: 'citerne', titre: 'Première fois', texte: BULLES_ACTE_II.citerne.texte(), ancre: { genre: 'monde', x, y } }); n++;
      assert.ok(!coupent(b, bouton), `${l} : site en (${x}, ${y}), bulle ${Math.round(b.x)}, ${Math.round(b.y)}`);
    }
    assert.ok(n > 1000);
    // un lieu sans page de carnet n'a pas la place : ses bulles se posent comme avant
    assert.equal(ecran.disposer(l, h, { u1: true, portraitU1: true, rang: 1 }).places.carnetPage, undefined);
  }
});

// (captures du banc des gestes, 1400 × 966 : Premier contact, « Azur, la rivale. » sur « meurent : 9 à toi » de l'aperçu de la Morsure ;
// Le détour, « Réglage verrouillé » écrit sur la bulle de l'Appel) La bulle évite l'aperçu et la réponse d'un geste tant qu'ils
// sont là, posée avant eux ou non.
test('S1 § 3.3 point 5, § 3.5 : la bulle de première rencontre ne couvre ni l\'aperçu d\'un acte, ni la réponse d\'un geste, aux deux tailles du paysage', () => {
  const v = monde();
  const TEXTE = 'Azur, la rivale. Ses fils ne se rejoignent jamais.';
  // (premier jet : les trois tailles ; en portrait, il n'y a pas de bulle du tout, d.u1 y est faux)
  for (const [l, h] of TAILLES.slice(0, 2)) {
    const { document, d } = page(l, h), c = creerCamera({ largeur: 104, hauteur: 104, j2: true });
    redimensionner(c, l, h, d.marges); poserBoite(c, { cx: 52, cy: 52, rayon: 48 });
    const refus = placeRefus(d, l), apercu = boite(role(document.body, 'fantome'));
    for (const [nom, zone, etat] of [['aperçu', apercu, { fantome: { type: 'mordre', cible: 2 } }], ['réponse', refus, { message: { cle: 'depart' } }]]) {
      let couvraient = 0, n = 0;
      for (let y = 6; y < 100; y += 4) for (let x = 6; x < 100; x += 4) {
        const bulle = { id: 'azur', titre: 'Première rencontre', texte: TEXTE, ancre: { genre: 'monde', x, y } }, sortie = {};
        const m = e => modeleHud({ vue: v, etat: e, camera: c, disposition: d, bulle, notions: ['appel', 'morsure', 'poussee'] }, sortie);
        n++; if (coupent(m({}).bulle, zone)) couvraient++;
        const b = m(etat).bulle;
        assert.ok(!coupent(b, zone), `${l} × ${h}, ${nom}, ancre (${x}, ${y}) : bulle ${Math.round(b.x)}, ${Math.round(b.y)}, ${Math.round(b.l)} × ${Math.round(b.h)}`);
      }
      assert.ok(couvraient > 0, `${l} × ${h}, ${nom} : ${couvraient} ancres sur ${n} le couvraient sans lui (témoin)`);
    }
  }
});

test('S1 § 3.5 : la bulle et le carnet ne disent pas la même phrase au même moment : la ligne se tait tant que sa bulle est là', () => {
  for (const [bulle, ligne] of [['citerne', 'dedale.siteMur'], ['citerne', 'carmin.siteMur'], ['colonie', 'carmin.colonie.conseil'], ['raid', 'carmin.raid.conseil'], ['repu', 'detour.repu']]) {
    assert.equal(redite({ id: bulle }, { id: ligne }), true, `${bulle} et ${ligne}`);
  }
  assert.equal(redite({ id: 'citerne' }, { id: 'carmin.citerne' }), false); assert.equal(redite(null, { id: 'dedale.siteMur' }), false); assert.equal(redite({ id: 'citerne' }, null), false);
  // la page s'en sert (principal.js), à l'écran seulement : la ligne reste au carnet
  assert.match(readFileSync(new URL('../src/jeu/principal.js', import.meta.url), 'utf8'), /redite\(bulleVue, dite\) \? null : dite/);
});

test('S1 § 3.2, § 3.5 : ce que dit un geste raté se lit : une plaque sombre, à l\'échelle de l\'écran, hors des panneaux et de la ligne du carnet, aux trois tailles, panneaux du portrait compris', () => {
  for (const [l, h] of TAILLES) for (const portraitU1 of [true, false]) {
    const document = creerDocument(), controle = { bouton: () => true }, hud = creerHud({ document, racine: document.body, controle }), ecran = creerEcranJ2({ document, hud: hud.racine, controle });
    hud.disposer(l, h, { u1: true, portraitU1 }); const d = ecran.disposer(l, h, { u1: true, portraitU1 });
    const e = role(document.body, 'refus'), b = { x: parseFloat(e.style.left), y: parseFloat(e.style.top), l: parseFloat(e.style.width), h: 44 * d.e };
    assert.ok(b.x >= 0 && b.x + b.l <= l && b.l >= 300, `${l} × ${h} : ${JSON.stringify(b)}`);
    // (premier jet : « tresor » compté aussi en paysage, où sa place n'est pas rendue — le panneau Économie le dit)
    for (const k of ['objectif', 'menace', 'economie', 'carnet', ...(d.portrait ? ['tresor'] : [])]) if (d.places[k]) assert.ok(!coupent(b, d.places[k]), `${l} × ${h}, ${portraitU1} : sur ${k} ${JSON.stringify([b, d.places[k]])}`);
    assert.match(e.children[0]?.style?.cssText ?? '', /background: rgba\(10, 9, 7, 0\.8\)/, 'la plaque'); assert.equal(parseFloat(e.style.fontSize), Math.round(16 * d.e), 'à l\'échelle');
  }
});

test('§ 3.5 : au portrait, une étiquette d\'objectif qui effleure la ligne du carnet monte d\'autant (8 px au plus) au lieu de passer sous l\'anneau de la menace (capture du Détour, milieu, 369 × 905)', () => {
  const v = monde({ gisements: [{ numero: 0, x: 52, y: 60, rayon: 2, reste: 100, initial: 100, revele: true }], objectif: { gisement: 0 } }), c = creerCamera({ largeur: v.W, hauteur: v.H, j2: true });
  redimensionner(c, 369, 905); poserBoite(c, { cx: 52, cy: 52, rayon: 50 });
  for (const u1 of [true, false]) {
    const E0 = { ...scene(v, {}, c, { u1 }).objectif.etiquette }, carnet = { x: 10, y: E0.y + E0.h / 2 - 5, l: 349, h: 60 };
    assert.equal(scene(v, {}, c, { u1, carnet }).objectif.etiquette.y, E0.y - 5, `u1 ${u1}`);
  }
});

test('S1 § 3.2, § 3.5 : à l\'Éveil aussi, dont les places sont celles du J1, ce que dit un geste raté est entre les panneaux (capture : dans le coin haut gauche, sur le bord de l\'Objectif)', () => {
  for (const [l, h] of TAILLES) {
    const document = creerDocument(), controle = { bouton: () => true }, hud = creerHud({ document, racine: document.body, controle }), ecran = creerEcranJ2({ document, hud: hud.racine, controle });
    const d = hud.disposer(l, h, { u1: true, portraitU1: false }); ecran.placerRefus(d, l);
    const e = role(document.body, 'refus'), b = { ...boite(e), h: 44 * d.e };
    assert.ok(b.x >= 0 && b.x + b.l <= l && b.l >= 300, JSON.stringify(b));
    for (const k of ['objectif', 'economie']) if (d.places[k]) assert.ok(!coupent(b, d.places[k]), `${l} : ${k}`);
  }
});
