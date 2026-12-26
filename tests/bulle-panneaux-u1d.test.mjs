// Lot U1d du J3, corrections après la contre-épreuve (contre-u1d.md, M1 ; décision 127 a) : la bulle de première rencontre
// ne coupe jamais un panneau fixe (Objectif, Menace, Économie, légende, carnet, boutons de coin) tant qu'une de ses places
// n'en coupe aucun, quitte à couvrir le carré du point qu'elle désigne ou le corps, qui ne sont pas dans l'ordre de
// priorité de 127 (a).
// La trame est celle du banc final du Détour en 1400 × 966 au tic 1 320 (captures detour-1400-14 à 17 : la bulle « Cœur
// repu » (308, 13, 365 × 127) sur le bord droit du panneau Objectif (12, 12, 300 × 178), 4 × 127 px) : le journal du
// Scripté de ce banc (tests/donnees/u1d-banc-detour-1400-t1320.json), rejoué à la graine 1 — la séance du banc lit l'index
// du lieu (sessionStorage plasmode.v2.seul, 1 pour Le détour) comme la graine du lieu joué seul (principal.js, l. 217 ;
// page.js, l. 156). La caméra est celle que le banc a relevée (deux points de la maille vus à l'écran) : les ondes de la
// peau la courbent de quelques pixels, que l'essai couvre en la décalant de ± 4 et ± 8 px.
// Mutation qui doit faire échouer ces essais : placeBulle compte un panneau fixe comme le corps ou le point (une somme
// d'aires de même poids), la forme d'avant la correction.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { creerLecteur } from '../src/interface/lecteur-trame.js';
import { creerPartie, avancerPartie, prendreTrame, rendreTrame } from '../src/jeu/partie.js';
import { creerCamera, redimensionner, poserBoite, versEcran } from '../src/interface/camera.js';
import { disposition, modeleHud } from '../src/interface/hud.js';
import { scene, etiquettesScene, zonesMenace } from '../src/interface/lentilles.js';
import { creerRencontres, BULLES } from '../src/interface/rencontres.js';
import { sansS1 } from '../tools/moteurs/lieux-s1.js';

const lire = f => JSON.parse(readFileSync(new URL(f, import.meta.url), 'utf8'));
const BANC = lire('./donnees/u1d-banc-detour-1400-t1320.json');
// (S1 § 0.4 : le journal rejoué a été enregistré avant les données S1 du lieu ; ancienne forme : lire('…/detour.json') tel quel)
const LIEU = sansS1(lire('../src/logique/lieux/detour.json'));
const NOTIONS = [...LIEU.notions, ...(LIEU.aides || [])];
// les places fixes que la bulle évite (placeBulle, PLACES_BULLE ; le relevé du banc, ROLES_PLACES)
// (refondu, décisions 206 d et 208 b 4 : elle prend la place de la ligne du carnet, qui se tait ; la légende n'est là que sous une lentille. Forme d'avant : 'legende' et 'carnet' aussi)
const PANNEAUX = ['objectif', 'menace', 'economie', 'lentille', 'temps', 'plus', 'moins', 'pouls', 'lame'];
// deux rectangles (coin haut gauche) qui se coupent de plus de 1 px dans chaque sens (la règle du relevé du banc)
const coupe = (a, b) => Math.min(a.x + a.l, b.x + b.l) - Math.max(a.x, b.x) > 1 && Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) > 1;

// la trame du banc au tic 1 320 et la bulle « Cœur repu » de la séance (les autres bulles déjà vues : celle-ci passe seule,
// déclenchée au premier cœur repu, comme au banc)
let TRAME = null;
function trameDuBanc() {
  if (TRAME) return TRAME;
  const P = creerPartie(LIEU, { graine: BANC.graine, journal: BANC.journal }), lecteur = creerLecteur();
  const R = creerRencontres({ lieu: 'detour', notions: NOTIONS, vues: ((1 << BULLES.length) - 1) & ~(1 << BULLES.indexOf('repu')) });
  let v = null;
  for (let t = 1; t <= BANC.tic; t++) {
    avancerPartie(P, 1);
    const T = prendreTrame(P);
    v = lecteur.lire(T.buffer.slice(0));
    rendreTrame(P, T.buffer);
    if (R.bulle() === null) R.trame(v, 0, {});
  }
  TRAME = { v, bulle: R.bulle() };
  return TRAME;
}
// la caméra du banc : celle du J2 sur la boîte du disque, son échelle et son centre posés pour que les deux points relevés
// tombent où le banc les a vus (au pixel près pour le premier ; la peau courbe l'autre de quelques pixels), puis décalée de
// (dx, dy) px
function cameraDuBanc(v, L, H, dx = 0, dy = 0) {
  const c = creerCamera({ largeur: v.W, hauteur: v.H, j2: true });
  redimensionner(c, L, H); poserBoite(c, { cx: v.W / 2, cy: v.H / 2, rayon: Math.min(v.W, v.H) / 2 - 2 });
  const [a, b] = BANC.coins, n = b.cellule[0] - a.cellule[0];
  c.echelle = ((b.ecran[0] - a.ecran[0]) / n + (b.ecran[1] - a.ecran[1]) / n) / 2;
  const q = versEcran(c, a.cellule[0], a.cellule[1]);
  c.cx += (q.x - a.ecran[0] - dx) / c.echelle; c.cy += (q.y - a.ecran[1] - dy) / c.echelle;
  return c;
}
// l'image comme principal.js sous u1 : la scène (les places du bandeau évitées), ses étiquettes et ses menaces, le modèle
function bulleDe(v, bulle, L, H, c) {
  const d = disposition(L, H, { j2: true, u1: true }), eviter = ['objectif', 'menace', 'economie'].map(k => d.places[k]).filter(Boolean);
  const s = scene(v, {}, c, { u1: true, echelle: d.e, eviter });
  const m = modeleHud({ vue: v, etat: {}, camera: c, disposition: d, bulle, etiquettes: etiquettesScene(s, []), menaces: zonesMenace(s, []), notions: NOTIONS }, {});
  return { d, b: m.bulle };
}

test('U1d, M1 : la trame du banc du Détour au tic 1 320 (1400 × 966) rend la bulle « Cœur repu », celle des captures detour-1400-14 à 17', () => {
  const { v, bulle } = trameDuBanc();
  assert.equal(v.tic + 1, BANC.tic, 'la trame du tic 1 320 (celle que le banc lit après son 1 320e pas)');
  assert.ok(bulle && bulle.id === 'repu', `la bulle Cœur repu (${bulle && bulle.id})`);
  const c = cameraDuBanc(v, BANC.largeur, BANC.hauteur), a = BANC.coins[0];
  const p = versEcran(c, a.cellule[0], a.cellule[1]);
  assert.ok(Math.abs(p.x - a.ecran[0]) < 0.01 && Math.abs(p.y - a.ecran[1]) < 0.01, 'la caméra posée sur le relevé du banc');
});

test('U1d, M1 : sur la trame du banc du Détour au tic 1 320 en 1400 × 966, la bulle « Cœur repu » ne coupe aucun panneau fixe, la caméra décalée de 0, ± 4 et ± 8 px (les ondes de la peau)', () => {
  const { v, bulle } = trameDuBanc();
  const fautes = [];
  for (const dx of [0, -4, 4, -8, 8]) for (const dy of [0, -4, 4, -8, 8]) {
    const { d, b } = bulleDe(v, bulle, BANC.largeur, BANC.hauteur, cameraDuBanc(v, BANC.largeur, BANC.hauteur, dx, dy));
    assert.ok(b && b.id === 'repu');
    for (const k of PANNEAUX) {
      const q = d.places[k];
      if (q && coupe(b, q)) fautes.push(`(${dx}, ${dy}) : la bulle (${Math.round(b.x)}, ${Math.round(b.y)}, ${Math.round(b.l)} × ${Math.round(b.h)}) coupe ${k} (${q.x}, ${q.y}, ${q.l} × ${q.h})`);
    }
    // (refondu, décisions 206 d et 208 b 4 ; forme d'avant : « un trait vers le cœur ») elle sait où est le cœur qu'elle désigne : les quatre coins l'entourent
    assert.ok(b.vise && Number.isFinite(b.vise.x), `(${dx}, ${dy}) : le cœur désigné`);
  }
  assert.deepEqual(fautes, []);
});

// (la règle au-delà de la capture) Sur la même trame, une bulle ancrée sur chaque troisième cellule du disque — Cœur repu,
// le scalpel et l'épingle, trois longueurs de texte —, en 823 × 707 et en 1400 × 966 (la caméra du banc posée sur la
// boîte) : aucune ne coupe un panneau fixe. Avant la correction, l'essai relève 468 bulles sur un panneau en 823 × 707 (il
// s'arrête au premier format en faute) ; avec le seul poids des panneaux, sans les écarts plus lointains, 222.
test('U1d, M1 : sur la trame du banc au tic 1 320, une bulle ancrée sur chaque troisième cellule du disque (trois textes, 823 × 707 et 1400 × 966) ne coupe aucun panneau fixe', async () => {
  const { v } = trameDuBanc();
  const { TEXTES_BULLES } = await import('../src/interface/rencontres.js');
  for (const [L, H] of [[823, 707], [1400, 966]]) {
    const d = disposition(L, H, { j2: true, u1: true }), c = creerCamera({ largeur: v.W, hauteur: v.H, j2: true });
    redimensionner(c, L, H); poserBoite(c, { cx: v.W / 2, cy: v.H / 2, rayon: Math.min(v.W, v.H) / 2 - 2 });
    const eviter = ['objectif', 'menace', 'economie'].map(k => d.places[k]).filter(Boolean);
    const s = scene(v, {}, c, { u1: true, echelle: d.e, eviter }), etiquettes = etiquettesScene(s, []), menaces = zonesMenace(s, []);
    let n = 0;
    const fautes = [];
    for (const id of ['repu', 'menace', 'epingle']) for (let y = 2; y < v.H; y += 3) for (let x = 2; x < v.W; x += 3) {
      if ((x - v.W / 2) ** 2 + (y - v.H / 2) ** 2 > (Math.min(v.W, v.H) / 2 - 4) ** 2) continue;
      const bulle = { id, titre: 'Première fois', texte: TEXTES_BULLES[id].texte(1790), ancre: { genre: 'monde', x, y } };
      const b = modeleHud({ vue: v, etat: {}, camera: c, disposition: d, bulle, etiquettes, menaces, notions: NOTIONS }, {}).bulle;
      n++;
      for (const k of PANNEAUX) if (d.places[k] && coupe(b, d.places[k])) fautes.push(`${id} en (${x}, ${y}) : ${k}`);
    }
    assert.ok(n > 2000, `${L} × ${H} : ${n} ancres`);
    assert.equal(fautes.length, 0, `${L} × ${H} : ${fautes.length} bulles sur un panneau, dont ${fautes.slice(0, 4).join(' ; ')}`);
  }
});
