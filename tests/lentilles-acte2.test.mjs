// J3-87, lentille Besoins sans le Front commun (cahier du jalon 3, partie 5 § 10.A et § 2.2 ; lot I1) : la lentille
// Besoins teinte chaque cellule du joueur selon sa satisfaction en P (champ 36, CP_SAT) et y montre son stock de P
// (CP_STOCK) ; elle n'entre dans la rotation du bouton Lentille que si le lieu l'ouvre. Le Front commun (champ 39) est au
// lot I4, la lentille Traces au lot I2.
// Mesure : trames fabriquées (tests/aides/fabrique-trame.mjs, clé `j3`) et une partie réelle. Aucun lieu de l'acte II
// n'est livré (lot L1) : la partie réelle est la scène colonie de partie.js, graine 1, à la place de Carmin (écart dit au
// rapport du lot I1).
// Seuils (§ 10.A, J3-87) : la teinte de chaque cellule suit CP_SAT ; une lentille non ouverte n'est pas dans la rotation.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as F from '../src/logique/trame-format.js';
import * as PARTIE from '../src/jeu/partie.js';
import { creerLecteur } from '../src/interface/lecteur-trame.js';
import { creerCamera, redimensionner, poserBoite, versEcran } from '../src/interface/camera.js';
import { couchesActe2, LENTILLE_BESOINS, CRANS_BESOINS, TEINTES_BESOINS, cranBesoins } from '../src/interface/lentilles.js';
import { creerControle } from '../src/interface/controle.js';
import { creerEcranJ2 } from '../src/interface/ecran-j2.js';
import { creerHud } from '../src/interface/hud.js';
import { creerDocument } from './aides/dom.mjs';
import { fabriquerTrame } from './aides/fabrique-trame.mjs';
import { trameEveil } from './aides/eveil-trame.mjs';

const f32 = Math.fround;
const CARTE = [
  '##########',
  '#1111....#',
  '#1111..22#',
  '#11.....2#',
  '#........#',
  '##########',
];
const W = 10, H = 6;
// des satisfactions qui couvrent les crans, et deux hors de [0, 1] (bornées : la teinte du cran 0 ou du dernier), une
// par cellule du joueur dans l'ordre des cellules (forme d'origine, commit c67cdb8 : `SAT[i % SAT.length]`, qui ne
// donnait aux dix cellules du joueur que 0,04 à 0,5 et ne pouvait pas atteindre les crans extrêmes que l'essai vérifie)
const SAT = [0, 0.04, 0.05, 0.26, 0.5, 0.74, 0.95, 1, -0.3, 1.7];
const joueurs = () => {
  const l = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (CARTE[y][x] === '1') l.push(y * W + x);
  return l;
};
const RANGS = new Map(joueurs().map((i, r) => [i, r]));
const CP = (x, y, i) => [0.5, SAT[RANGS.get(i) % SAT.length], 3 * i + 0.25];
const vueFabriquee = () => creerLecteur().lire(fabriquerTrame({
  carte: CARTE, tic: 600, revele: true, coeurs: [{ x: 1, y: 1, tresor: [40, 12, 0], plafond: [120, 60, 0] }],
  j3: { cellulesP: CP },
}));
function camera(L = 823, Hc = 707, boite = { cx: 5, cy: 3, rayon: 5 }, l = W, h = H) {
  const c = creerCamera({ largeur: l, hauteur: h });
  redimensionner(c, L, Hc);
  poserBoite(c, boite);
  return c;
}
const borne = s => (s > 0 ? (s < 1 ? s : 1) : 0);

test('J3-87 (Besoins) : sur une trame fabriquée, la teinte de chaque cellule du joueur suit CP_SAT, et la cellule porte son stock de P', () => {
  const v = vueFabriquee(), cam = camera();
  assert.equal(TEINTES_BESOINS.length, CRANS_BESOINS + 1, 'une teinte par cran, de 0 à CRANS_BESOINS');
  assert.equal(new Set(TEINTES_BESOINS).size, TEINTES_BESOINS.length, 'des teintes toutes différentes');
  const s = couchesActe2(v, { lentille: LENTILLE_BESOINS }, cam, { besoins: true });
  assert.ok(s.besoins, 'la lentille Besoins, ouverte et choisie');
  const J = joueurs(), C = s.besoins.cellules;
  assert.deepEqual(C.map(c => c.i), J, 'une entrée par cellule du joueur à l\'écran, dans l\'ordre des cellules');
  for (const c of C) {
    const x = c.i % W, y = (c.i - x) / W, [, sat, stock] = CP(x, y, c.i).map(f32), centre = versEcran(cam, x + 0.5, y + 0.5);
    assert.equal(c.sat, sat, `cellule ${c.i} : CP_SAT relu`);
    assert.equal(c.cran, Math.round(borne(sat) * CRANS_BESOINS), `cellule ${c.i} : le cran de ${sat}`);
    assert.equal(c.cran, cranBesoins(sat));
    assert.equal(c.teinte, TEINTES_BESOINS[c.cran], `cellule ${c.i} : la teinte de son cran`);
    assert.equal(c.stock, stock, `cellule ${c.i} : CP_STOCK relu`);
    assert.ok(Math.abs(c.x - centre.x) < 1e-9 && Math.abs(c.y - centre.y) < 1e-9, `cellule ${c.i} : au centre de sa cellule`);
    assert.equal(c.l, cam.echelle, `cellule ${c.i} : une cellule de côté`);
  }
  // la teinte suit la satisfaction : plus de satisfaction, un cran au moins aussi haut
  const tri = [...C].sort((a, b) => a.sat - b.sat);
  for (let k = 1; k < tri.length; k++) assert.ok(tri[k].cran >= tri[k - 1].cran, `cran croissant avec CP_SAT (${tri[k - 1].sat} → ${tri[k].sat})`);
  assert.equal(cranBesoins(-0.3), 0); assert.equal(cranBesoins(1.7), CRANS_BESOINS); assert.equal(cranBesoins(NaN), 0);
  // les crans extrêmes sont atteints
  assert.ok(C.some(c => c.cran === 0) && C.some(c => c.cran === CRANS_BESOINS));
});

test('J3-87 (Besoins) : rien sans la lentille Besoins choisie ou sans le lieu qui l\'ouvre ; seules les cellules à l\'écran ; objets repris', () => {
  const v = vueFabriquee(), cam = camera();
  for (const lentille of [0, 1, 2]) assert.equal(couchesActe2(v, { lentille }, cam, { besoins: true }).besoins, null, `lentille ${lentille}`);
  assert.equal(couchesActe2(v, { lentille: LENTILLE_BESOINS }, cam, { besoins: false }).besoins, null, 'lieu sans Besoins');
  assert.equal(couchesActe2(v, { lentille: LENTILLE_BESOINS }, cam).besoins, null, 'Besoins fermée par défaut');
  // une vue serrée sur le coin droit : les cellules du joueur hors de l'écran ne sont pas listées
  const serre = camera(823, 707, { cx: 8, cy: 3, rayon: 1 });
  const s = couchesActe2(v, { lentille: LENTILLE_BESOINS }, serre, { besoins: true });
  for (const c of s.besoins.cellules) {
    assert.ok(c.x + c.l / 2 > 0 && c.x - c.l / 2 < serre.largeurEcran && c.y + c.l / 2 > 0 && c.y - c.l / 2 < serre.hauteurEcran, `cellule ${c.i} à l'écran`);
  }
  const vues = joueurs().filter(i => { const x = i % W, y = (i - x) / W, p = versEcran(serre, x + 0.5, y + 0.5), l = serre.echelle; return p.x + l / 2 > 0 && p.x - l / 2 < serre.largeurEcran && p.y + l / 2 > 0 && p.y - l / 2 < serre.hauteurEcran; });
  assert.deepEqual(s.besoins.cellules.map(c => c.i), vues, 'exactement les cellules du joueur à l\'écran');
  assert.ok(vues.length < joueurs().length, 'la vue serrée en laisse dehors');
  // une sortie reprise : les mêmes objets d'un appel à l'autre
  const sortie = {}, a = couchesActe2(v, { lentille: LENTILLE_BESOINS }, cam, { besoins: true, sortie }).besoins.cellules[0];
  const b = couchesActe2(v, { lentille: LENTILLE_BESOINS }, cam, { besoins: true, sortie }).besoins.cellules[0];
  assert.equal(a, b, 'la cellule est le même objet au second appel');
});

test('J3-87 (Besoins) : une partie réelle (scène colonie, graine 1, à la place de Carmin) — la teinte de chaque cellule suit CP_SAT et la satisfaction de la logique', () => {
  const P = PARTIE.creerPartie({ scene: 'colonie', cran: 1 }, { graine: 1 }), monde = PARTIE.mondeDe(P), lecteur = creerLecteur();
  for (const tic of [60, 600]) {
    while (monde.tic < tic) PARTIE.avancerPartie(P, 1);
    const v = lecteur.lire(PARTIE.prendreTrame(P).buffer), sK = monde.travail.sK[1];
    const cam = camera(823, 707, { cx: monde.L / 2, cy: monde.H / 2, rayon: Math.max(monde.L, monde.H) / 2 }, monde.L, monde.H);
    const s = couchesActe2(v, { lentille: LENTILLE_BESOINS }, cam, { besoins: true });
    let n = 0;
    for (const c of s.besoins.cellules) {
      assert.equal(monde.proprio[c.i], 1, `tic ${tic}, cellule ${c.i} : une cellule du joueur`);
      assert.equal(c.sat, v.cellulesP[F.CP_LARGEUR * c.i + F.CP_SAT], `tic ${tic}, cellule ${c.i} : CP_SAT`);
      assert.equal(c.sat, f32(sK[c.i]), `tic ${tic}, cellule ${c.i} : la satisfaction en P de la logique`);
      assert.equal(c.teinte, TEINTES_BESOINS[Math.round(borne(c.sat) * CRANS_BESOINS)], `tic ${tic}, cellule ${c.i} : sa teinte`);
      n++;
    }
    let joueur = 0;
    for (let i = 0; i < monde.N; i++) if (monde.proprio[i] === 1) joueur++;
    assert.ok(n > 0 && n === joueur, `tic ${tic} : ${n} cellules teintes, ${joueur} cellules du joueur (toute la carte à l'écran)`);
  }
});

test('J3-87 : la lentille Besoins n\'est dans la rotation que si le lieu l\'ouvre (Flux, Solidité, Besoins, aucune)', () => {
  const cam = camera(823, 707, { cx: 60, cy: 55, rayon: 30 }, 104, 104);
  const tampon = trameEveil({ tic: 300 });
  const suite = (options, n) => {
    const ctl = creerControle({ camera: cam, ...options });
    ctl.trame(creerLecteur().lire(tampon));
    const l = [];
    for (let k = 0; k < n; k++) { ctl.bouton('lentille'); l.push(ctl.etat().lentille); }
    return l;
  };
  const notions = ['appel', 'coupe'];
  assert.deepEqual(suite({ notions, solidite: 2, besoins: true }, 5), [1, 2, LENTILLE_BESOINS, 0, 1], 'Flux → Solidité → Besoins → aucune');
  assert.deepEqual(suite({ notions, solidite: 0, besoins: true }, 4), [1, LENTILLE_BESOINS, 0, 1], 'sans Solidité : Flux → Besoins → aucune');
  assert.deepEqual(suite({ notions, solidite: 2, besoins: false }, 4), [1, 2, 0, 1], 'Besoins fermée : hors de la rotation');
  assert.deepEqual(suite({ notions, solidite: 2 }, 4), [1, 2, 0, 1], 'Besoins fermée par défaut');
  assert.deepEqual(suite({ besoins: true }, 3), [1, 0, 1], 'le contrôle du J1 (sans notions) garde Flux et aucune');
});

test('J3-87 (Besoins) : la toile du J2 pose une case de la teinte de chaque cellule, seulement sous la lentille Besoins ouverte', () => {
  const document = creerDocument(), controle = { bouton: () => true };
  const hud = creerHud({ document, racine: document.body, controle });
  const ecran = creerEcranJ2({ document, hud: hud.racine, controle });
  hud.disposer(823, 707); ecran.disposer(823, 707);
  const cherche = (e, role) => { for (const c of e.children ?? []) { if (c.getAttribute && c.getAttribute('data-role') === role) return c; const r = cherche(c, role); if (r) return r; } return null; };
  const toile = cherche(hud.racine, 'couches-j2'), v = vueFabriquee(), cam = camera();
  const m = { boutons: { pouls: false, lame: false, lameArmee: false }, menace: null, feuille: null, pouls: null, fantome: null, pioche: null };
  const cases = () => {
    const A = toile.getContext('2d').appels, l = [];
    let style = null;
    for (const a of A) {
      if (a[0] === '=fillStyle') style = a[1];
      else if (a[0] === 'fillRect' && TEINTES_BESOINS.includes(style)) l.push([style, ...a.slice(1)]);
    }
    A.length = 0;
    return l;
  };
  const attendu = couchesActe2(v, { lentille: LENTILLE_BESOINS }, cam, { besoins: true }).besoins.cellules
    .map(c => [c.teinte, c.x - c.l / 2, c.y - c.l / 2, c.l, c.l]);
  ecran.image(m, v, cam, { lentille: LENTILLE_BESOINS }, { besoins: true });
  assert.deepEqual(cases(), attendu, 'une case par cellule, à sa place, de sa teinte');
  ecran.image(m, v, cam, { lentille: 1 }, { besoins: true });
  assert.deepEqual(cases(), [], 'lentille Flux : aucune case');
  ecran.image(m, v, cam, { lentille: LENTILLE_BESOINS }, { besoins: false });
  assert.deepEqual(cases(), [], 'lieu sans Besoins : aucune case');
});
