// Lot U1e du J3, décision 138 (d) (et 127 a) : sur la trame de detour-1400-28-feuille-gisement, la carte de lecture couvre
// les panneaux Objectif et Menace (le relevé corrigé du banc : objectif/carte 108 × 103, menace/carte 108 × 36) ; sur
// detour-28 (823 × 707), la loupe de lecture couvre l'Objectif et la Menace (61 × 129, 61 × 23). La carte et la loupe
// évitaient les menaces de la toile, pas les panneaux fixes. Et la hauteur de la carte comptait ses lignes à 27 signes et
// 18 px quelle que soit l'échelle e : en 1400 × 966 (e = 1,37), la dernière ligne (« touche. ») sortait de la carte.
// La trame est celle du banc (tests/donnees/u1e-banc-detour-{1400,823}-t3160.json : le journal du Scripté relevé par le
// banc, rejoué à la graine 1 ; la caméra posée sur deux points relevés, décalée de 0, ± 4, ± 8 px pour les ondes de la
// peau ; le doigt là où le banc l'a posé, sur le flocon 1).
// Mutations qui doivent faire échouer ces essais : la carte ne compte pas les panneaux (la forme d'avant) ; la loupe
// toujours au-dessus du doigt (la forme d'avant) ; la hauteur de la carte sans l'échelle e.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { creerLecteur } from '../src/interface/lecteur-trame.js';
import { creerPartie, avancerPartie, prendreTrame, rendreTrame } from '../src/jeu/partie.js';
import { creerCamera, redimensionner, poserBoite, versEcran } from '../src/interface/camera.js';
import { disposition, modeleHud } from '../src/interface/hud.js';
import { scene, etiquettesScene, zonesMenace } from '../src/interface/lentilles.js';
import { sansS1 } from '../tools/moteurs/lieux-s1.js';

const lire = f => JSON.parse(readFileSync(new URL(f, import.meta.url), 'utf8'));
const BANCS = { 1400: lire('./donnees/u1e-banc-detour-1400-t3160.json'), 823: lire('./donnees/u1e-banc-detour-823-t3160.json') };
// (S1 § 0.4 : le journal rejoué a été enregistré avant les données S1 du lieu ; ancienne forme : lire('…/detour.json') tel quel)
const LIEU = sansS1(lire('../src/logique/lieux/detour.json'));
const NOTIONS = [...LIEU.notions, ...(LIEU.aides || [])];
// les places fixes (placeBulle, PLACES_BULLE ; le relevé du banc, ROLES_PLACES)
const PANNEAUX = ['objectif', 'menace', 'economie', 'legende', 'carnet', 'lentille', 'temps', 'plus', 'moins', 'pouls', 'lame'];
const coupe = (a, b) => Math.min(a.x + a.l, b.x + b.l) - Math.max(a.x, b.x) > 1 && Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) > 1;
const boiteLoupe = o => ({ x: o.cx - o.rayon, y: o.cy - o.rayon, l: 2 * o.rayon, h: 2 * o.rayon });

let VUE = null;
function trameDuBanc() {
  if (VUE) return VUE;
  const B = BANCS[1400], P = creerPartie(LIEU, { graine: B.graine, journal: B.journal });
  avancerPartie(P, B.tic + 1);
  const T = prendreTrame(P);
  VUE = creerLecteur().lire(T.buffer.slice(0));
  rendreTrame(P, T.buffer);
  return VUE;
}
function cameraDuBanc(v, B, dx = 0, dy = 0) {
  const c = creerCamera({ largeur: v.W, hauteur: v.H, j2: true });
  redimensionner(c, B.largeur, B.hauteur); poserBoite(c, { cx: v.W / 2, cy: v.H / 2, rayon: Math.min(v.W, v.H) / 2 - 2 });
  const [a, b] = B.coins, n = b.cellule[0] - a.cellule[0];
  c.echelle = ((b.ecran[0] - a.ecran[0]) / n + (b.ecran[1] - a.ecran[1]) / n) / 2;
  const q = versEcran(c, a.cellule[0], a.cellule[1]);
  c.cx += (q.x - a.ecran[0] - dx) / c.echelle; c.cy += (q.y - a.ecran[1] - dy) / c.echelle;
  return c;
}
// le modèle comme principal.js sous u1 : la scène, ses étiquettes et ses menaces, puis la carte du doigt posé en (x, y)
function carteDu(v, L, H, c, x, y, garder = false) {
  const d = disposition(L, H, { j2: true, u1: true }), eviter = ['objectif', 'menace', 'economie'].map(k => d.places[k]).filter(Boolean);
  const s = scene(v, {}, c, { u1: true, echelle: d.e, eviter });
  const entree = { vue: v, etat: { lecture: { x, y, doigt: true } }, camera: c, disposition: d, etiquettes: etiquettesScene(s, []), menaces: zonesMenace(s, []), notions: NOTIONS };
  const sortie = {};
  let m = modeleHud(entree, sortie);
  if (garder) m = modeleHud(entree, sortie);   // la carte gardée (carteDans), à la seconde image
  return { d, carte: m.lecture, menaces: entree.menaces };
}

test('U1e (d) : la trame du banc du Détour au tic 3 160 se rejoue ; le doigt du banc lit le flocon 1 (« Flocon moyen, tenu »)', () => {
  const v = trameDuBanc();
  assert.equal(v.tic, 3160);
  for (const k of [1400, 823]) {
    const B = BANCS[k], c = cameraDuBanc(v, B), p = versEcran(c, B.coins[0].cellule[0], B.coins[0].cellule[1]);
    assert.ok(Math.abs(p.x - B.coins[0].ecran[0]) < 0.01 && Math.abs(p.y - B.coins[0].ecran[1]) < 0.01, 'la caméra posée sur le relevé du banc');
    const { carte } = carteDu(v, B.largeur, B.hauteur, c, B.cible.ecran.x, B.cible.ecran.y);
    assert.ok(carte && carte.loupe, `${k} : une carte et sa loupe`);
    assert.match(carte.lignes[0], /^Flocon moyen, tenu/);
  }
});

test('U1e (d) : sur la trame du banc (1400 × 966 et 823 × 707), ni la carte de lecture ni sa loupe ne coupent un panneau fixe, la caméra décalée de 0, ± 4 et ± 8 px', () => {
  const v = trameDuBanc(), fautes = [];
  for (const k of [1400, 823]) {
    const B = BANCS[k];
    for (const dx of [0, -4, 4, -8, 8]) for (const dy of [0, -4, 4, -8, 8]) for (const garder of [false, true]) {
      const c = cameraDuBanc(v, B, dx, dy), { d, carte } = carteDu(v, B.largeur, B.hauteur, c, B.cible.ecran.x, B.cible.ecran.y, garder);
      const lo = boiteLoupe(carte.loupe);
      for (const p of PANNEAUX) {
        const q = d.places[p];
        if (!q) continue;
        if (coupe(carte, q)) fautes.push(`${k} (${dx}, ${dy})${garder ? ' gardée' : ''} : la carte (${Math.round(carte.x)}, ${Math.round(carte.y)}) coupe ${p}`);
        if (coupe(lo, q)) fautes.push(`${k} (${dx}, ${dy})${garder ? ' gardée' : ''} : la loupe (${Math.round(lo.x)}, ${Math.round(lo.y)}) coupe ${p}`);
      }
      // la carte ne couvre ni sa loupe ni le doigt
      assert.ok(!coupe(carte, lo), `${k} (${dx}, ${dy}) : la carte sur sa loupe`);
      const doigt = { x: B.cible.ecran.x - 6, y: B.cible.ecran.y - 6, l: 12, h: 12 };
      assert.ok(!coupe(carte, doigt) && !coupe(lo, doigt), `${k} (${dx}, ${dy}) : le doigt couvert`);
    }
  }
  assert.deepEqual(fautes, []);
});

test('U1e (d) : la hauteur de la carte compte ses lignes à l\'échelle e (en 1400 × 966, la dernière ligne sortait de la carte)', () => {
  const v = trameDuBanc(), B = BANCS[1400], c = cameraDuBanc(v, B);
  const { d, carte } = carteDu(v, B.largeur, B.hauteur, c, B.cible.ecran.x, B.cible.ecran.y);
  assert.ok(d.e > 1.3, `e = ${d.e}`);
  // le texte : 14 px × e (16 × e pour la ligne en mots), une largeur de signe de 8 px × e, 216 px utiles (240 − 2 × 12)
  const signes = Math.floor(27 / d.e);
  let n = 0;
  for (let k = 1; k < carte.lignes.length; k++) n += Math.max(1, Math.ceil(carte.lignes[k].length / signes));
  const mots = Math.max(1, Math.ceil(carte.lignes[0].length / signes));
  const minimum = 2 * 12 + d.e * (18 * n + 22 * mots);
  assert.ok(carte.h >= minimum - 1, `la carte fait ${carte.h} px ; ses lignes en demandent ${Math.round(minimum)}`);
  // et pas de carte démesurée à e = 1 : la règle d'avant (27 signes, 18 px) en 823 × 707
  const B8 = BANCS[823], c8 = cameraDuBanc(v, B8), { carte: k8 } = carteDu(v, B8.largeur, B8.hauteur, c8, B8.cible.ecran.x, B8.cible.ecran.y);
  let n8 = 0;
  for (let k = 1; k < k8.lignes.length; k++) n8 += Math.max(1, Math.ceil(k8.lignes[k].length / 27));
  assert.equal(k8.h, 2 * 12 + 18 * n8 + 22 * Math.max(1, Math.ceil(k8.lignes[0].length / 27)));
});

// (la règle au-delà de la capture) Sur la même trame, le doigt posé sur chaque cinquième cellule du disque hors des
// panneaux, en 823 × 707 et en 1400 × 966 (la caméra du banc posée sur la boîte) : ni la carte ni la loupe ne coupent un
// panneau fixe.
test('U1e (d) : le doigt posé sur chaque cinquième cellule du disque (823 × 707 et 1400 × 966) : ni la carte ni la loupe ne coupent un panneau fixe', () => {
  const v = trameDuBanc();
  for (const [L, H] of [[823, 707], [1400, 966]]) {
    const c = creerCamera({ largeur: v.W, hauteur: v.H, j2: true });
    redimensionner(c, L, H); poserBoite(c, { cx: v.W / 2, cy: v.H / 2, rayon: Math.min(v.W, v.H) / 2 - 2 });
    const d = disposition(L, H, { j2: true, u1: true });
    let n = 0;
    const fautes = [];
    for (let y = 2; y < v.H; y += 5) for (let x = 2; x < v.W; x += 5) {
      if ((x - v.W / 2) ** 2 + (y - v.H / 2) ** 2 > (Math.min(v.W, v.H) / 2 - 4) ** 2) continue;
      const p = versEcran(c, x + 0.5, y + 0.5);
      if (p.x < 0 || p.y < 0 || p.x > L || p.y > H) continue;
      const doigt = { x: p.x - 1, y: p.y - 1, l: 2, h: 2 };
      if (PANNEAUX.some(k => d.places[k] && coupe(doigt, d.places[k]))) continue;   // un doigt sur un panneau touche le panneau
      const { carte } = carteDu(v, L, H, c, p.x, p.y);
      if (!carte) continue;
      n++;
      const lo = boiteLoupe(carte.loupe);
      for (const k of PANNEAUX) {
        if (d.places[k] && coupe(carte, d.places[k])) fautes.push(`carte en (${x}, ${y}) : ${k}`);
        if (d.places[k] && coupe(lo, d.places[k])) fautes.push(`loupe en (${x}, ${y}) : ${k}`);
      }
    }
    assert.ok(n > 200, `${L} × ${H} : ${n} doigts`);
    assert.equal(fautes.length, 0, `${L} × ${H} : ${fautes.length} fautes sur ${n} doigts, dont ${fautes.slice(0, 6).join(' ; ')}`);
  }
});

// (corrections d'U1e, m3 de contre-u1e) Le chemin sans sortie : modeleHud sans objet de sortie appelle carteDe, que le HUD
// prend aussi quand le doigt n'est pas sur une cellule de la maille ou que la caméra a changé de largeur (carteDans y
// renvoie). Les essais ci-dessus ne passaient que par carteDans ; la mutation M22 (dans carteDe, la loupe toujours au-dessus
// du doigt, la forme d'avant) survivait. Sur la trame du banc (823 × 707 et 1400 × 966, la caméra décalée de 0, ± 4 et
// ± 8 px) puis le doigt sur chaque cinquième cellule du disque : ni la carte ni la loupe ne coupent un panneau fixe, et la
// carte ne couvre ni sa loupe ni le doigt.
function carteSansSortie(v, L, H, c, x, y) {
  const d = disposition(L, H, { j2: true, u1: true }), eviter = ['objectif', 'menace', 'economie'].map(k => d.places[k]).filter(Boolean);
  const s = scene(v, {}, c, { u1: true, echelle: d.e, eviter });
  const m = modeleHud({ vue: v, etat: { lecture: { x, y, doigt: true } }, camera: c, disposition: d, etiquettes: etiquettesScene(s, []), menaces: zonesMenace(s, []), notions: NOTIONS });
  return { d, carte: m.lecture };
}
test('U1e (m3 de contre-u1e) : par modeleHud sans sortie (carteDe), sur la trame du banc et sur chaque cinquième cellule : ni la carte ni la loupe ne coupent un panneau fixe', () => {
  const v = trameDuBanc(), fautes = [];
  const verifier = (ici, d, carte, px, py) => {
    const lo = boiteLoupe(carte.loupe);
    for (const p of PANNEAUX) {
      const q = d.places[p];
      if (!q) continue;
      if (coupe(carte, q)) fautes.push(`${ici} : la carte (${Math.round(carte.x)}, ${Math.round(carte.y)}) coupe ${p}`);
      if (coupe(lo, q)) fautes.push(`${ici} : la loupe (${Math.round(lo.x)}, ${Math.round(lo.y)}) coupe ${p}`);
    }
    if (coupe(carte, lo)) fautes.push(`${ici} : la carte sur sa loupe`);
    if (coupe(carte, { x: px - 6, y: py - 6, l: 12, h: 12 })) fautes.push(`${ici} : la carte sur le doigt`);
  };
  for (const k of [1400, 823]) {
    const B = BANCS[k];
    for (const dx of [0, -4, 4, -8, 8]) for (const dy of [0, -4, 4, -8, 8]) {
      const c = cameraDuBanc(v, B, dx, dy), { d, carte } = carteSansSortie(v, B.largeur, B.hauteur, c, B.cible.ecran.x, B.cible.ecran.y);
      assert.ok(carte && carte.loupe, `${k} (${dx}, ${dy}) : une carte et sa loupe`);
      verifier(`${k} (${dx}, ${dy})`, d, carte, B.cible.ecran.x, B.cible.ecran.y);
    }
  }
  for (const [L, H] of [[823, 707], [1400, 966]]) {
    const c = creerCamera({ largeur: v.W, hauteur: v.H, j2: true });
    redimensionner(c, L, H); poserBoite(c, { cx: v.W / 2, cy: v.H / 2, rayon: Math.min(v.W, v.H) / 2 - 2 });
    const d = disposition(L, H, { j2: true, u1: true });
    let n = 0;
    for (let y = 2; y < v.H; y += 5) for (let x = 2; x < v.W; x += 5) {
      if ((x - v.W / 2) ** 2 + (y - v.H / 2) ** 2 > (Math.min(v.W, v.H) / 2 - 4) ** 2) continue;
      const p = versEcran(c, x + 0.5, y + 0.5);
      if (p.x < 0 || p.y < 0 || p.x > L || p.y > H) continue;
      if (PANNEAUX.some(k => d.places[k] && coupe({ x: p.x - 1, y: p.y - 1, l: 2, h: 2 }, d.places[k]))) continue;
      const { carte } = carteSansSortie(v, L, H, c, p.x, p.y);
      if (!carte) continue;
      n++;
      verifier(`${L} × ${H}, cellule (${x}, ${y})`, d, carte, p.x, p.y);
    }
    assert.ok(n > 200, `${L} × ${H} : ${n} doigts`);
  }
  assert.equal(fautes.length, 0, `${fautes.length} fautes, dont ${fautes.slice(0, 6).join(' ; ')}`);
});
