// Sprint S1, lot S1-1d, critère S1-05 (docs/v2/s1/SPEC.md § 3.5) : tout bouton visible dans la fenêtre, aucune place du HUD sur
// une autre, aux trois tailles 1 400 × 966, 823 × 707 et 369 × 905. La mesure est au navigateur (`node tools/verifier-ecran.mjs
// --fenetre`, tools/banc/fenetre-s1.mjs) ; ces essais tiennent, sans navigateur, les fautes qu'elle a trouvées au premier
// relevé : [Carnet] sur l'Économie (112 × 48 px à Carmin et au Dédale) et sur l'Objectif du portrait (112 × 30 px), la Menace du
// portrait descendue sur le disque, des textes coupés, l'étiquette de l'objectif sous la ligne du carnet.
// (208 b, 5, 26/12) une durée se dit en secondes, « en moins de 6 s », « dans 6 s » ; forme d'avant : « dans 1 pouls », « dans 0:05 »
import test from 'node:test';
import assert from 'node:assert/strict';
import { creerDocument, role, visible } from './aides/dom.mjs';
import { creerHud, disposition, marqueurMenace, modeleHud, placeBulle, STYLE } from '../src/interface/hud.js';
import { creerEcranJ2, placeRefus } from '../src/interface/ecran-j2.js';
import { creerCamera, redimensionner, poserBoite } from '../src/interface/camera.js';
import { scene } from '../src/interface/lentilles.js';
import { creerLecteur } from '../src/interface/lecteur-trame.js';
import * as F from '../src/interface/lecteur-trame.js';
import { creerControle } from '../src/interface/controle.js';
import { trameEveil, goutte } from './aides/eveil-trame.mjs';
import { ecranDuLieu } from '../src/jeu/page.js';
import { BULLES_ACTE_II } from '../src/interface/textes/acte2.js';
import { redite } from '../src/interface/rencontres.js';
import { ligneDuBas } from '../src/interface/ligne-bas.js';
import { EFFETS_CRANS, EFFETS_CURIOSITE, EFFETS_GARDE } from '../src/interface/textes/acte1.js';
import { blocages, placeExiste } from './aides/bulles-208.mjs';
import { readFileSync } from 'node:fs';

const TAILLES = [[1400, 966], [823, 707], [369, 905]], DEDALE = 8, PANNEAUX = ['objectif', 'menace', 'economie', 'lentille', 'temps', 'plus', 'moins', 'pouls', 'lame', 'carnetPage'];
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
      let couvraient = 0, n = 0, essais = 0;
      // (refondu, décisions 206 d et 208 b 4 : la bulle est à la ligne du bas ; ici le bas de l'écran, et un côté, sont pris, elle monte. Forme d'avant : 576 ancres, la bulle près de chacune)
      const x = 52, y = 40; for (const datees of blocages(d)) {
        const bulle = { id: 'azur', titre: 'Première rencontre', texte: TEXTE, ancre: { genre: 'monde', x, y } }, sortie = {};
        const m = e => modeleHud({ vue: v, etat: e, camera: c, disposition: d, bulle, notions: ['appel', 'morsure', 'poussee'], datees }, sortie);
        n++; if (coupent(m({}).bulle, zone)) couvraient++;
        const b = m(etat).bulle; if (!placeExiste(d, [zone, ...datees, ...PANNEAUX.map(k => d.places[k]).filter(Boolean)], 270 * d.e, 100 * d.e)) continue; essais++;
        assert.ok(!coupent(b, zone), `${l} × ${h}, ${nom}, ${JSON.stringify(datees)} : bulle ${Math.round(b.x)}, ${Math.round(b.y)}, ${Math.round(b.l)} × ${Math.round(b.h)}`);
      }
      assert.ok(couvraient > 0, `${l} × ${h}, ${nom} : ${couvraient} bulles sur ${n} le couvraient sans lui (témoin)`); assert.ok(essais > 20, `${essais}`);
    }
  }
});

test('S1 § 3.5 : la bulle et le carnet ne disent pas la même phrase au même moment : la ligne se tait tant que sa bulle est là', () => {
  for (const [bulle, ligne] of [['citerne', 'dedale.siteMur'], ['citerne', 'carmin.siteMur'], ['colonie', 'carmin.colonie.conseil'], ['raid', 'carmin.raid.conseil'], ['repu', 'detour.repu']]) {
    assert.equal(redite({ id: bulle }, { id: ligne }), true, `${bulle} et ${ligne}`);
  }
  assert.equal(redite({ id: 'citerne' }, { id: 'carmin.citerne' }), false); assert.equal(redite(null, { id: 'dedale.siteMur' }), false); assert.equal(redite({ id: 'citerne' }, null), false);
  // la page s'en sert (ligneDuBas de ligne-bas.js), à l'écran seulement : la ligne reste au carnet
  // (refondu, décisions 206 d et 208 b 4 : la ligne se tait sous toute bulle ; celle qui la répète n'attend pas. Forme d'avant : « redite(bulleVue, dite) ? null : dite » dans principal.js)
  const attentes = [], c = { ligne: () => ({ id: 'detour.repu' }), attendre: oui => { attentes.push(oui); } }; assert.equal(ligneDuBas(c, { id: 'repu' }, 1), null); assert.equal(ligneDuBas(c, { id: 'pont' }, 2), null); assert.deepEqual(attentes, [false, true]);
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

// ---------------------------------------------------------------- corrections après la contre-épreuve (contre-s1-1d.md, D1 et D2)
// Le banc n'ouvrait jamais le panneau Pouls : à 369 × 905 et à l'acte II, la rangée Garde finissait à y 925 et les textes des
// crans, plus hauts que 56 px, s'écrivaient les uns sur les autres ; au portrait, aucun mot ne disait le cran en cours ni son
// verrou. La mesure vraie est au navigateur (`verifier-ecran --fenetre` ouvre désormais ce panneau) ; ici, un texte s'estime à
// 6,65 px par signe (14 px) ou 8,5 px (16 px gras) ; mesurés dans Chromium : 165,4 px pour 25 signes, 123,6 px pour « Garde Moyenne », coupé aux espaces.
const REGLAGES = ['cran', 'curiosite', 'garde'];
const tableau = ({ cran = 1, curiosite = 1, garde = 0.6, verrou = -1 } = {}) => {
  const t = new Array(F.TB_LARGEUR).fill(0);
  t[F.TB_CRAN] = cran; t[F.TB_CURIOSITE] = curiosite; t[F.TB_PHI_COEUR] = garde; t[F.TB_VERROU] = verrou;
  for (let k = 0; k < 3; k++) { t[F.TB_APERCU_CRAN + k] = 3.1 + 14.8 * k; t[F.TB_APERCU_CURIOSITE + k] = 12.6; t[F.TB_APERCU_EXPLORATRICES + k] = 12 + k; t[F.TB_APERCU_GARDE + k] = 10.4; }
  return { tableauBord: [t] };
};
const lignesDe = (t, l, signe) => { let n = 1, x = 0; for (const mot of t.split(' ')) { const w = mot.length * signe; if (x > 0 && x + signe + w > l) { n++; x = w; } else x += (x > 0 ? signe : 0) + w; } return n; };
// la hauteur que demande un cran, ses enfants l'un sous l'autre (« en cours », posé dans le coin, à part ; .effet ne se coupe pas,
// white-space: nowrap de la feuille de style : une ligne ; premier jet : coupé comme les autres, deux lignes pour 1 px)
// (245 a) au portrait l'effet se coupe, style.whiteSpace « normal » : ses lignes se comptent ; forme d'avant : une ligne, il n'y était pas. Les bords d'un cran : 18 px, 10 au portrait
const bords = b => (b.style.padding === '3px 4px' ? 10 : 18);
const demande = (b, e) => b.children.filter(c => c.className !== 'etat').reduce((h, c) => h + ((c.className === 'effet' && c.style.whiteSpace !== 'normal') || c.style.whiteSpace === 'nowrap' ? 15 : c.className === 'nom' ? 18 * lignesDe(c.textContent, parseFloat(b.style.width) / e - bords(b), 8.5) : 15 * lignesDe(c.textContent, parseFloat(b.style.width) / e - bords(b), 6.65)), 6) * e;
// la page d'un lieu, son panneau Pouls ouvert, reprise au tableau de bord `debut` (un verrou déjà là : les trois rangées le disent) ; image(o) : une trame (tableau de bord `o`), puis l'image qui suit
function panneauOuvert(l, h, portraitU1, debut = {}, notions = REGLAGES) {
  const document = creerDocument(), camera = creerCamera({ largeur: 104, hauteur: 104, j2: true }), soumis = [];
  const controle = creerControle({ camera, notions, soumettre: c => soumis.push(c) });
  const hud = creerHud({ document, racine: document.body, controle }), ecran = creerEcranJ2({ document, hud: hud.racine, controle });
  hud.disposer(l, h, { u1: true, portraitU1 }); const d = ecran.disposer(l, h, { u1: true, portraitU1, rang: portraitU1 ? DEDALE : 1 });
  redimensionner(camera, l, h, d.marges); poserBoite(camera, { cx: 52, cy: 52, rayon: 48 });
  const p = { document, controle, soumis, d, tic: 299, vue: null,
    image(o, { menaces = [], ligne = null, evenements } = {}) {
      p.tic += o === undefined ? 0 : 1;
      if (o !== undefined) { p.vue = monde({ tic: p.tic, j2: tableau(o), ...(o.seul === undefined ? {} : { s1: { budget: [0, 0, 0, 0, 0, 0, 0, o.seul] } }), ...(evenements ? { evenements } : {}) }); controle.trame(p.vue); }
      p.m = modeleHud({ vue: p.vue, etat: controle.etat(), camera, disposition: d, notions, menaces, ligne, lieuEcran: ecranDuLieu(lieu('detour')) });
      hud.image(p.m); ecran.image(p.m, p.vue, camera, controle.etat(), {});
      return p;
    },
    crans: () => role(document.body, 'crans').children.filter(b => b.getAttribute('data-parametre')),
    texte: () => role(document.body, 'crans').textContent,
    panneau: () => boite(role(document.body, 'panneau-pouls')),
  };
  p.image(debut); assert.equal(controle.bouton('pouls'), true);
  return p.image();
}
const COINS = ['lentille', 'pouls', 'lame', 'temps', 'plus', 'moins', 'carnetPage', 'objectif', 'menace', 'economie'];

test('contre-s1-1d D1 : le panneau Pouls ouvert, ses neuf crans sont dans la fenêtre, d\'au moins 48 px, chacun tient son texte, sans se couvrir ni couvrir un bouton ou un panneau ; aux trois tailles, actes I et II, avec et sans verrou', () => {
  for (const [l, h] of TAILLES) for (const portraitU1 of [false, true]) for (const verrou of [-1, 540]) {
    const p = panneauOuvert(l, h, portraitU1, { verrou }), ou = `${l} × ${h}, acte ${portraitU1 ? 'II' : 'I'}, verrou ${verrou}`, C = p.crans(), P = p.panneau();
    assert.equal(C.length, 9, ou); assert.equal(p.texte().split('verrouillé').length - 1, verrou > 0 ? 3 : 0, `${ou} : le cas le plus long, trois verrous`);
    C.forEach((b, k) => {
      const c = boite(b), nom = `${ou} : ${b.getAttribute('data-parametre')} ${b.getAttribute('data-valeur')} ${JSON.stringify(c)}`;
      assert.ok(c.x >= 0 && c.y >= 0 && c.x + c.l <= l && c.y + c.h <= h, `${nom} hors de la fenêtre`);
      assert.ok(c.y >= P.y && c.y + c.h <= P.y + P.h && c.h >= 48, `${nom} hors du panneau ${JSON.stringify(P)}`);
      assert.ok(demande(b, p.d.e) <= c.h, `${nom} : « ${b.textContent} » demande ${demande(b, p.d.e).toFixed(0)} px`);
      for (const q of C.slice(k + 1)) assert.ok(!coupent(c, boite(q)), nom);
    });
    for (const k of COINS) if (p.d.places[k]) assert.ok(!coupent(P, p.d.places[k]), `${ou} : le panneau ${JSON.stringify(P)} sur ${k} ${JSON.stringify(p.d.places[k])}`);
  }
});

// (décision 245 a, un joueur neuf au doigt, à 390 × 844) le panneau donnait le prix de chaque réglage, jamais ce qu'il fait : `d.u1` y est toujours faux. Il a payé « Fort » pour rien, et pris [Garde Forte] trois minutes après
// l'avoir lue ailleurs. L'effet se dit à toutes les tailles, des trois réglages, celui du cran tenu aussi : au portrait la ligne au-dessus de la rangée dit déjà « en cours » et son verrou.
test('245 (a) 1 : aux tailles du téléphone, actes I et II, chaque cran dit ce qu\'il fait, des trois réglages, avec et sans verrou ; son prix tient sur une ligne, et la rangée dit « par pouls »', () => {
  const EFFETS = [...EFFETS_CRANS, ...EFFETS_CURIOSITE, ...EFFETS_GARDE];
  for (const [l, h] of [[390, 844], [369, 905], [360, 780]]) for (const portraitU1 of [false, true]) for (const verrou of [-1, 540]) {
    const p = panneauOuvert(l, h, portraitU1, { verrou, seul: 2 }), ou = `${l} × ${h}, acte ${portraitU1 ? 'II' : 'I'}, verrou ${verrou}`, C = p.crans(), P = p.panneau();
    assert.deepEqual(C.map(b => b.children.find(c => c.className === 'effet')?.textContent.replaceAll('\u00a0', ' ') ?? null), EFFETS, ou);
    for (const b of C) { const c = boite(b); assert.ok(demande(b, 1) <= c.h, `${ou} : « ${b.textContent} » demande ${demande(b, 1)} px, ${c.h}`); assert.ok(c.y + c.h <= P.y + P.h && c.y + c.h <= h, ou); const t = b.children.find(c => c.className === 'detail').textContent; assert.match(t, /S$/, ou); assert.ok(6.9 * t.length <= c.l - 2, `${ou} : « ${t} » dans ${c.l} px`); }
    const T = role(p.document.body, 'crans').children.filter(b => b.className === 'etatRangee'); assert.equal(T.length, 3); for (const t of T) assert.match(t.textContent, /en cours.*par.pouls$/, ou);
    // il ne prend pas plus haut qu'avant, à un pixel près : au-dessus de lui, l'Objectif
    if (portraitU1) assert.ok(P.h <= 269, `${ou} : ${P.h} px`);
  }
  // là où la Curiosité n'a pas d'effet à dire (BP_SEUL à zéro : Carmin), elle garde ses deux chiffres
  const p = panneauOuvert(390, 844, true, { seul: 0 }), C = p.crans().slice(3, 6); assert.deepEqual(C.map(b => b.children.some(c => c.className === 'effet')), [false, false, false]); for (const b of C) { assert.match(b.textContent, /cellules en quête/); assert.ok(demande(b, 1) <= boite(b).h, b.textContent); }
});

test('contre-s1-1d D1 : au portrait de l\'acte II, le refus et la ligne du carnet ne passent pas sous le panneau Pouls ; le panneau prend le bord du disque qui couvre le moins une menace', () => {
  const p = panneauOuvert(369, 905, true), d = p.d, ligne = { texte: 'Une ligne du carnet.', voix: 'instinct' };
  p.controle.bouton('cran', 'cran', 2); p.image({ cran: 2, verrou: 600 }); p.controle.bouton('cran', 'cran', 4);
  p.image({ cran: 2, verrou: 600 }, { ligne, evenements: [{ type: 'refus', a1: F.COMMANDES.regler, a2: F.RAISONS.verrou, a3: 0 }] });
  const refus = role(p.document.body, 'refus'), r = { ...boite(refus), h: 44 }, c = p.m.carnet.place, P = p.panneau();
  assert.ok(visible(refus) && /^Réglage verrouillé/.test(refus.textContent), refus.textContent);
  for (const [nom, q] of [['refus', r], ['carnet', c]]) {
    assert.ok(!coupent(q, P), `${nom} ${JSON.stringify(q)} sous le panneau ${JSON.stringify(P)}`);
    assert.ok(q.y >= 0 && q.y + q.h <= 905, `${nom} dans la fenêtre`);
    for (const k of COINS) if (d.places[k]) assert.ok(!coupent(q, d.places[k]), `${nom} sur ${k}`);
  }
  assert.ok(!coupent(r, c), 'l\'un sur l\'autre');
  // le panneau fermé, chacun reprend sa place
  p.controle.bouton('pouls'); p.image(undefined, { ligne }); assert.equal(boite(refus).y, placeRefus(d, 369).y); assert.deepEqual({ ...p.m.carnet.place }, { ...d.places.carnet });
  p.controle.bouton('pouls');
  const bas = { x: 184, y: d.disque.cy + d.disque.rayon - 40, l: 80, h: 60 }, haut = { x: 184, y: d.disque.cy - d.disque.rayon + 40, l: 80, h: 60 };
  for (const z of [bas, haut]) { p.image(undefined, { menaces: [z] }); assert.ok(!coupent(p.panneau(), { x: z.x - 40, y: z.y - 30, l: 80, h: 60 }), JSON.stringify([p.panneau(), z])); }
});

test('contre-s1-1d D1 : à La lampe (1400 × 966), le panneau Pouls monté se pose sous le bas vrai de l\'Objectif, de la Menace et de l\'Économie, ses crans dedans ; il ne la couvre plus (232 × 9 px au banc)', () => {
  for (const [l, h] of TAILLES.slice(0, 2)) {
    const p = panneauOuvert(l, h, false), e = p.d.e, hauteurs = { objectif: Math.round(190 * e), menace: Math.round(100 * e), economie: Math.round(200 * e) };
    for (const [k, v] of Object.entries(hauteurs)) Object.defineProperty(role(p.document.body, k), 'offsetHeight', { value: v, configurable: true });
    const zone = { x: l / 2, y: h - 60 * e, l: 120 * e, h: 120 * e };
    p.image({ verrou: 540 }, { menaces: [zone] });
    const P = p.panneau(), M = role(p.document.body, 'menace');
    assert.ok(P.y < h / 2, `${l} : le panneau est monté (${JSON.stringify(P)})`); assert.ok(visible(M), 'la Menace est là');
    assert.ok(P.y >= boite(M).y + hauteurs.menace, `${l} : ${JSON.stringify(P)} sur la Menace (${boite(M).y} + ${hauteurs.menace})`);
    assert.ok(P.y >= p.d.places.economie.y + hauteurs.economie, `${l} : sur l'Économie`);
    assert.ok(P.y + P.h <= zone.y - zone.h / 2, `${l} : sur la cible de la lampe`);
    for (const b of p.crans()) { const c = boite(b); assert.ok(c.y >= P.y && c.y + c.h <= P.y + P.h && c.h >= 48 * e, `${JSON.stringify(c)} hors de ${JSON.stringify(P)}`); }
  }
});

test('§ 3.5 (vu au banc étendu, Le détour, 1400 : 65 × 59 px) : la réponse d\'un geste ne passe pas sous l\'Économie élargie par ses lignes', () => {
  for (const [l, h] of TAILLES.slice(0, 2)) {
    const p = panneauOuvert(l, h, false), E = p.d.places.economie, eco = role(p.document.body, 'economie'), large = E.l + 70;
    Object.defineProperty(eco, 'offsetWidth', { value: large, configurable: true });
    p.controle.bouton('cran', 'cran', 2); p.image({ cran: 2, verrou: 600 }); p.controle.bouton('cran', 'cran', 4);
    p.image({ cran: 2, verrou: 600 }, { evenements: [{ type: 'refus', a1: F.COMMANDES.regler, a2: F.RAISONS.verrou, a3: 0 }] });
    const r = boite(role(p.document.body, 'refus'));
    assert.ok(r.x + r.l <= E.x + E.l - large, `${l} : ${JSON.stringify(r)} sous l'Économie, de x ${E.x + E.l - large}`);
    assert.ok(r.x >= p.d.places.objectif.x + p.d.places.objectif.l && r.l >= 200 * p.d.e, JSON.stringify(r));
  }
});

test('contre-s1-1d D2, § 3.3 point 10 : aux trois tailles, actes I et II, le panneau Pouls dit le cran « en cours », « au prochain pouls » à l\'image du clic, puis « verrouillé · 24 s »', () => {
  for (const [l, h] of TAILLES) for (const portraitU1 of [false, true]) {
    const p = panneauOuvert(l, h, portraitU1), ou = `${l} × ${h}, acte ${portraitU1 ? 'II' : 'I'}`;
    assert.equal(p.texte().split('en cours').length - 1, 3, `${ou} : un cran en cours par réglage : ${p.texte()}`);
    assert.doesNotMatch(p.texte(), /prochain pouls|verrouillé/);
    p.controle.bouton('cran', 'cran', 2); p.image();
    assert.match(p.texte(), /au prochain pouls/, ou); assert.doesNotMatch(p.texte(), /verrouillé/, ou);
    p.tic = 369; p.image({ cran: 2, verrou: 610 });
    assert.match(p.texte(), /verrouillé · 24 s/, ou); assert.doesNotMatch(p.texte(), /au prochain pouls/, ou);
    // au portrait, la ligne au-dessus de la rangée nomme le cran tenu
    if (l < h) assert.match(p.texte(), /Franc en cours · verrouillé · 24 s/, ou);
  }
});

test('contre-s1-1d D1 (vu aux captures, 823 × 707) : « en cours », dans le coin du cran tenu, ne touche pas son nom, pour les neuf crans', () => {
  for (const [l, h] of TAILLES.slice(0, 2)) for (const [k, garde] of [0.45, 0.6, 0.8].entries()) for (const verrou of [-1, 540]) {
    const p = panneauOuvert(l, h, true, { cran: [1, 2, 4][k], curiosite: k, garde, verrou }), e = p.d.e;
    const tenus = p.crans().filter(b => b.getAttribute('data-courant') === '1'); assert.equal(tenus.length, 3);
    for (const b of tenus) {
      const nom = b.children.find(c => c.className === 'nom').textContent;
      assert.ok(b.children.some(c => c.className === 'etat' && c.textContent === 'en cours'));
      // « en cours » : 52 px à 14 px ; 9,5 px par signe du nom (123,6 px mesurés pour « Garde Moyenne »)
      assert.ok(9.5 * nom.length + 4 + 52 <= parseFloat(b.style.width) / e - 18, `${l} × ${h} : « ${nom} » et « en cours » dans ${b.style.width}`);
    }
  }
});

// (corrections après la contre-épreuve de S1-1f, m6) le banc attendait en temps réel : une bulle, 10 s à l'écran, y était encore ou
// non selon la vitesse du rendu, et le relevé changeait avec elle
test('S1-05 : le banc de la fenêtre compte en tics — sa requête demande « temps=tics » ; le temps d\'affichage vaut alors les tics joués, 0,1 s chacun, quelle que soit la durée des images', async () => {
  const { requeteFenetre } = await import('../tools/verifier-ecran.mjs'), { creerTempsAffiche } = await import('../src/jeu/page.js');
  const q = new URLSearchParams(requeteFenetre('lampe', 3));
  assert.deepEqual([q.get('lieu'), q.get('graine'), q.get('vitesse'), q.get('temps'), q.has('banc')], ['lampe', '3', '0', 'tics', true]);
  // une page lente et une rapide : le même temps après les mêmes tics
  for (const images of [1, 400]) {
    const t = creerTempsAffiche(true);
    for (let tic = 0; tic <= 3000; tic++) { t.tic(tic); if (tic % 50 === 0) for (let k = 0; k < images; k++) t.image(0.25); }
    assert.ok(Math.abs(t.image(0.25) - 300) < 1e-6, String(t.image(0)));
    // un lieu neuf repart au tic 0 : le temps ne recule pas
    t.tic(0); t.tic(10); assert.ok(Math.abs(t.image(0) - 301) < 1e-6);
  }
  // sans la requête : les secondes des images, comme avant
  const s = creerTempsAffiche(); s.tic(0); s.tic(500); assert.equal(s.image(0.25), 0.25); assert.equal(s.image(0.5), 0.75);
  // la page branche ce temps, au banc seulement
  const page = readFileSync(new URL('../src/jeu/principal.js', import.meta.url), 'utf8');
  // (refondu à T3-3, décision 250 d et e : la page a besoin deux fois de cette réponse. Forme d'avant : « creerTempsAffiche(BANC && q.get('temps') === 'tics') »)
  assert.match(page, /const EN_TICS = BANC && q\.get\('temps'\) === 'tics',/); assert.match(page, /creerTempsAffiche\(EN_TICS\)/); assert.doesNotMatch(page, /temps \+= rdt/);
});

// (corrections après la contre-épreuve de S1-1f, m6 ; relevés du banc en tics, une bulle sur le panneau Pouls ouvert : Le détour, 1400 × 966,
// « Pont » sur la Menace, 153 × 31 px ; La lampe, 823 × 707, « Cœur repu » sur l'Économie, 166 × 8 px) la bulle se plaçait sur la place des
// panneaux ou sur leur hauteur estimée ; ils sont plus hauts, et la Menace descend sous l'Objectif
test('S1-05 : la bulle évite l\'Objectif, la Menace et l\'Économie à leur place et à leur hauteur vraies (offsetHeight), dès l\'image qui suit', () => {
  let temoins = 0, essais = 0;
  for (const [l, h] of TAILLES.slice(0, 2)) {
    const { document, hud, ecran, d } = page(l, h), e = d.e, P = d.places, c = creerCamera({ largeur: 104, hauteur: 104, j2: true });
    redimensionner(c, l, h, d.marges); poserBoite(c, { cx: 52, cy: 52, rayon: 50 });
    const hauts = { objectif: Math.round(P.objectif.h + 20 * e), menace: Math.round(P.menace.h + 40 * e), economie: Math.round(P.economie.h + 110 * e) };
    for (const n of ['objectif', 'menace', 'economie']) Object.defineProperty(role(document.body, n), 'offsetHeight', { value: hauts[n], configurable: true });
    const v = monde({ tic: 10 });
    // (refondu, décisions 206 d et 208 b 4 : la bulle est à la ligne du bas ; ici le bas de l'écran, et un côté, sont pris, elle monte jusqu'aux panneaux. Forme d'avant : 225 ancres, la bulle près de chacune)
    const x = 52, y = 52; for (const datees of blocages(d)) {
      // (T2b-16, décision 244) Formes d'avant : « Coupé, ce qui est derrière se délie. »
      const bulle = { id: 'pont', titre: 'Première fois', texte: 'Pont : un chemin seul entre deux parts de ton corps. Coupé, ce qui est derrière n\'est plus relié à ton cœur.', ancre: { genre: 'monde', x, y } }, sortie = {};
      const m = () => { const r = modeleHud({ vue: v, etat: {}, camera: c, disposition: d, bulle, datees, notions: ['appel', 'coupe'], lieuEcran: ecranDuLieu(lieu('detour')) }, sortie); hud.image(r); ecran.image(r, v, c, {}, {}); return r.bulle; };
      const vrais = () => ['objectif', 'menace', 'economie'].map(n => ({ n, x: P[n].x, y: parseFloat(role(document.body, n).style.top), l: P[n].l, h: hauts[n] }));
      d.vraies = null;
      const premiere = { ...m() }; if (vrais().some(q => coupent(premiere, q))) temoins++;
      const b = m();
      if (!placeExiste(d, [...vrais(), b.economie, ...datees, ...PANNEAUX.map(k => d.places[k]).filter(Boolean)], 270 * e, 130 * e)) continue; essais++;
      for (const q of vrais()) assert.ok(!coupent(b, q), `${l} × ${h}, ${JSON.stringify(datees)} : bulle ${Math.round(b.x)}, ${Math.round(b.y)} sur ${q.n}`);
    }
  }
  assert.ok(temoins > 0, 'des places prises sur la hauteur estimée coupent un panneau (témoin)'); assert.ok(essais > 40, `${essais}`);
});

// (corrections de S1-1f, m6 ; banc : La lampe, 823 × 707, « Cœur repu » sur l'Économie après un changement de taille, le jeu arrêté) la page ne
// redessine que si quelque chose change : la mesure qui change demande l'image qui suit, une seule
test('S1-05 : une taille de panneau qui change sous une bulle demande un redessin, même jeu arrêté ; la même taille n\'en demande plus', () => {
  const [l, h] = TAILLES[1], { document, hud, ecran, d } = page(l, h), c = creerCamera({ largeur: 104, hauteur: 104, j2: true }), v = monde({ tic: 10 }), sortie = {};
  redimensionner(c, l, h, d.marges); poserBoite(c, { cx: 52, cy: 52, rayon: 50 });
  const eco = role(document.body, 'economie'), taille = q => Object.defineProperty(eco, 'offsetHeight', { value: q, configurable: true });
  const image = bulle => { const r = modeleHud({ vue: v, etat: {}, camera: c, disposition: d, bulle, notions: ['appel'], lieuEcran: ecranDuLieu(lieu('lampe')) }, sortie); hud.image(r); ecran.image(r, v, c, {}, { muets }); return d.vraies?.change ?? false; }; let muets = null;
  const bulle = { id: 'repu', titre: 'Première fois', texte: 'Cœur repu.', ancre: { genre: 'monde', x: 50, y: 50 } };
  taille(200); assert.equal(image(null), false, 'sans bulle, rien n\'est mesuré');
  assert.equal(image(bulle), true); assert.equal(image(bulle), false);
  taille(260); assert.equal(image(bulle), true); assert.equal(image(bulle), false);
  taille(300); image(bulle); assert.equal(image(null), false, 'la bulle partie, plus de redessin demandé');
  // (décision 204 c, lot T2b-4) les signes de la carte évitent aussi les panneaux : montrés, la mesure se fait, bulle ou non
  muets = new Set(['usure']); taille(330); assert.equal(image(null), true, 'les signes sont là'); assert.equal(d.vraies.economie.h, 330); assert.equal(image(null), false); muets = null;
  assert.match(readFileSync(new URL('../src/jeu/principal.js', import.meta.url), 'utf8'), /pareil = !forcer && [^;]*d\.vraies\?\.change !== true;/);
});
