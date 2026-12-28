// [Confirmer] et la bande de l'aperçu restent dans la fenêtre, à toute hauteur de 600 à 1 100 px, aux largeurs 390, 823 et 1400 (décision
// 197 e du cahier du J3). Vu sur la base (aa27cf0a) à 823 × 966 : la fenêtre plus haute que large prend la mise en page du portrait, son
// disque la largeur entière (80 à 903 px) ; la bande tombait de 959 à 1 055 px, hors de la fenêtre, et la barre d'ordres couvrait [Pause] et le zoom.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { creerDocument, role } from './aides/dom.mjs';
import { STYLE, creerHud, disposition, modeleHud, zoneFantome } from '../src/interface/hud.js';
import { creerEcranJ2, carnetMontre } from '../src/interface/ecran-j2.js';
import { creerCamera, redimensionner, poserBoite } from '../src/interface/camera.js';
import { casesBarre } from '../src/interface/ordres.js';
import { reglesPage } from '../src/jeu/page.js';
import { LIEUX_CAMPAGNE } from '../src/jeu/campagne.js';
import { vueDe } from './aides/viser-163.mjs';
import { CORPS } from './aides/ordres-s2c1.mjs';
import { descriptionEveil } from './aides/eveil-trame.mjs';

const LARGEURS = [390, 823, 1400], BAS = 600, HAUT = 1100;
const notionsDe = nom => { const l = JSON.parse(readFileSync(new URL(`../src/logique/lieux/${nom}.json`, import.meta.url), 'utf8')); return [...l.notions, ...(l.aides ?? [])]; };
/** Les lieux qui ont une barre d'ordres, avec les réglages que principal.js donne à la disposition. */
const LIEUX = ['detour', 'contact', 'lampe', 'dedale', 'carmin'].map(nom => {
  const rang = LIEUX_CAMPAGNE.indexOf(nom), r = reglesPage({ rang });
  assert.ok(rang > 0, nom); return { nom, rang, o: { u1: r.u1, portraitU1: r.portraitU1, barre: casesBarre(notionsDe(nom)), carnetPage: carnetMontre(rang) } };
});
const BOUTONS = ['lentille', 'pouls', 'moins', 'plus', 'pause', 'vitesse'];
const coupent = (a, b) => Math.min(a.x + a.l, b.x + b.l) > Math.max(a.x, b.x) && Math.min(a.y + a.h, b.y + b.h) > Math.max(a.y, b.y);

test('197 (e) : à toute hauteur de 600 à 1 100 px, la bande de l\'aperçu et ses boutons tiennent dans la fenêtre, au-dessus de la barre d\'ordres', () => {
  for (const L of LARGEURS) for (const { nom, o } of LIEUX) for (let H = BAS; H <= HAUT; H++) {
    const d = disposition(L, H, { j2: true, ...o });
    for (const texte of [0, 80, 162]) {   // une ligne ; trois lignes ; les huit d'une Morsure à 390 px
      d.bandeFantome = texte; const z = zoneFantome(d, {}), cas = `${L} × ${H}, ${nom}, ${texte} px de texte : la bande de ${z.y} à ${z.y + z.h} px`;
      assert.ok(z.h >= Math.max(48, texte), cas); assert.ok(z.x >= 0 && z.y >= 0 && z.x + z.l <= L && z.y + z.h <= H, cas);
      assert.ok(z.y + z.h <= d.places.barre.y, `${cas}, la barre commence à ${d.places.barre.y}`);
    }
  }
});

test('197 (e) : la barre d\'ordres ne couvre plus [Lentille], [Pouls], le zoom ni le temps ; la bande d\'une ligne ne les couvre pas non plus, sauf au téléphone très bas', () => {
  for (const L of LARGEURS) for (const { nom, o } of LIEUX) for (let H = BAS; H <= HAUT; H++) {
    const d = disposition(L, H, { j2: true, ...o }), P = d.places, z = zoneFantome(d, {}), cas = `${L} × ${H}, ${nom}`;
    for (const b of BOUTONS) {
      assert.ok(P[b].y >= 0 && P[b].y + P[b].h <= H, `${cas} : ${b} dans la fenêtre`); assert.ok(!coupent(P[b], P.barre), `${cas} : la barre sur ${b}`);
      if (L > 390 || H >= (d.panneaux ? 844 : 660)) assert.ok(!coupent(P[b], z), `${cas} : la bande sur ${b}`);
    }
  }
});

test('197 (e) : le disque ne cède que ce qu\'il faut ; un écran où tout tenait garde le sien, et la feuille du portrait garde de quoi se lire', () => {
  const disque = (L, H, nom) => { const l = LIEUX.find(q => q.nom === nom), d = disposition(L, H, { j2: true, ...l.o }); return { d, D: 2 * d.disque.rayon }; };
  for (const [L, H] of [[390, 844], [369, 905], [390, 1100]]) assert.equal(disque(L, H, 'contact').D, L, `${L} × ${H} : le disque a toute la largeur, comme avant`);
  // (refondu, lot T3-1, décision 230 f : au Dédale, [D'abord] et [Tenir] font passer la barre à deux rangées au téléphone, comme à Premier contact ; son disque y cède de 369 à 311 px, jamais sous 300.
  // Forme d'avant : « for (const nom of ['dedale', 'carmin']) », 369 aux deux)
  assert.equal(disque(369, 905, 'carmin').D, 369, 'carmin à 369 × 905'); assert.equal(disque(369, 905, 'dedale').D, 311, 'dedale à 369 × 905');
  for (let H = 824; H <= HAUT; H++) for (const { nom } of LIEUX) {
    const { d, D } = disque(823, H, nom), cas = `823 × ${H}, ${nom} : disque de ${D} px`;
    assert.ok(D >= 300 && D <= 823, cas); assert.ok(d.places.feuille.h >= 96, `${cas}, feuille de ${d.places.feuille.h} px`);
    assert.equal(d.disque.cx, 823 / 2, cas); assert.equal(d.marges.haut + D + d.marges.bas, H, `${cas} : la caméra vise le disque`);
  }
  // sans barre (l'Éveil), la feuille est sous les deux rangées de boutons : elle garde de quoi se lire aussi
  for (let H = 824; H <= HAUT; H++) { const d = disposition(823, H, { j2: true, u1: true }); assert.ok(d.places.temps.y + d.places.temps.h <= H && d.places.feuille.h >= 96, `823 × ${H}, sans barre : feuille de ${d.places.feuille.h} px`); }
});

// (refondu, décision 254 b 1, lot T2b-20 : au portrait, l'aperçu prend la place de la feuille dont il vient, à la hauteur que la page mesure ; tests/fiches-t2b20.test.mjs tient ses boutons. Forme d'avant : « la feuille
// ouverte passe dessous sans sortir de sa place », la bande de 162 px mesurée par ecran-j2.js)
test('197 (e) : la page pose la bande où la disposition la dit, à 823 × 966 ; la feuille ouverte se cache dessous', () => {
  for (const [L, H] of [[823, 966], [390, 600]]) {
    const document = creerDocument(), controle = { bouton: () => true, etat: () => ({}) }, hud = creerHud({ document, racine: document.body, controle }), ecran = creerEcranJ2({ document, hud: hud.racine, controle });
    const { rang, o } = LIEUX.find(q => q.nom === 'contact'), v = vueDe(descriptionEveil({ corps: CORPS, etrangers: [], epingles: [], jetons: { libres: 1 }, coeurs: [{ x: 52, y: 52 }], gisements: [], taches: [], tic: 300 }));
    hud.disposer(L, H, o); const d = ecran.disposer(L, H, { ...o, rang }), c = creerCamera({ largeur: 104, hauteur: 104, j2: true }); redimensionner(c, L, H, d.marges); poserBoite(c, { cx: 52, cy: 52, rayon: 50 });
    const m = modeleHud({ vue: v, etat: { feuille: { genre: 'corps', x: 52, y: 52 } }, camera: c, disposition: d, notions: ['morsure'] });
    hud.image(m); ecran.image({ ...m, fantome: { nom: 'Mordre', texte: 'de huit lignes', confirmer: 'Confirmer', inactif: false } }, v, c, { arme: null, lame: false, jalons: [], jalonRefuse: null, clavier: false, croix: null, visee: null }, {});
    const place = e => ({ y: parseFloat(e.style.top), h: parseFloat(e.style.height) }), b = place(role(document.body, 'fantome')), z = zoneFantome(d, {});
    assert.deepEqual([b.y, b.h], [z.y, z.h], `${L} × ${H}`); assert.ok(b.y >= 0 && b.y + b.h <= d.places.barre.y, `${L} × ${H} : la bande de ${b.y} à ${b.y + b.h} px, la barre à ${d.places.barre.y}`);
    assert.equal(hud.racine.getAttribute('data-devis'), '1', `${L} × ${H} : la feuille cachée`);
  }
});

// Vu en recevant T2b-1a, à 823 × 966 : trois colonnes au portrait à toute largeur, donc [Tenir] et [Poussée] sur une seconde rangée, sous le bas de la feuille (150 px).
test('197 (e), la réunion de T2b : au portrait large, les cinq boutons de la feuille d\'une épingle ([Poussée] compris) se lisent sans défiler ; au téléphone de 390 px, trois colonnes comme avant', () => {
  const regle = /\.hud \.feuille-j2\[data-forme="portrait"\]\[data-grille="2"\] section\.decision > div \{ grid-template-columns: repeat\((auto-fill|\d+), ([^;]+)\); \}/.exec(STYLE); assert.ok(regle, 'la règle des colonnes au portrait');
  // les bords de la feuille (14 px), l'écart (6 px), un bouton (96 × 48 px au moins : style .action) ; au-dessus d'eux : le bord, « Vu » et sa ligne, « Décision » (83 px, lus sur la page)
  const colonnes = L => (regle[1] === 'auto-fill' ? Math.floor((L - 28 + 6) / (Number(/^minmax\((\d+)px, max-content\)$/.exec(regle[2])?.[1]) + 6)) : Number(regle[1]));
  for (const { nom, o } of LIEUX) for (let L = 540; L <= 1000; L += 20) for (let H = L + 1; H <= HAUT; H += 7) {
    const d = disposition(L, H, { j2: true, ...o }); if (d.places.feuille.h < 150) continue; const rangs = Math.ceil(5 / colonnes(L)), bas = 83 + 48 * rangs + 6 * (rangs - 1);
    assert.ok(bas <= d.places.feuille.h, `${nom}, ${L} × ${H} : ${rangs} rangées, ${bas} px dans une feuille de ${d.places.feuille.h}`);
  }
  assert.deepEqual([369, 390, 430].map(colonnes), [3, 3, 4], 'au téléphone, trois colonnes comme avant ; quatre dès 430 px');
});
