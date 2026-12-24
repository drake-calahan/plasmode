// Lot U1e du J3, corrections après contre-épreuve (contre-u1e.md, M1 ; décision 138 c : « la carte de lecture du gisement
// posée sur le bon flocon »). Sur la trame du banc du Détour au tic 3 160 (tests/donnees/u1e-banc-detour-823-t3160.json,
// capture detour-34-feuille-gisement), en 823 × 707, le doigt sur le flocon 1 en (289, 199) : la loupe allait à sa droite
// en (393, 199), sur la zone du scalpel (le « ✂ » de sa plaque), et la carte à droite de la loupe, en (481, 223) de
// 240 × 122 ; elle contenait le centre du flocon 2 (555, 236) et se tenait à 200 px du flocon 1 lu, les flocons 0 et 3
// étant à 123 et 129 px d'elle. La carte et la loupe n'évitaient que les panneaux fixes et les menaces de la toile, pas les
// flocons. En 1400 × 966 la carte était à 111 px du flocon 1, le plus proche d'elle.
// Ce qui est attendu, sur la trame du banc en 823 × 707 et en 1400 × 966 (la caméra décalée de 0, ± 4 et ± 8 px pour les
// ondes de la peau, le doigt décalé avec elle ; la carte gardée, carteDans, et la carte sans sortie, carteDe) : aucun autre centre de flocon dans la
// carte ; le flocon lu est le plus proche d'elle ; ni la carte ni la loupe sur une zone de menace (plaque et cercle) ; et,
// comme avant, ni l'une ni l'autre sur un panneau fixe.
// Mutations qui doivent faire échouer ces essais : la carte ne compte pas les flocons (la forme d'avant) ; la loupe ne
// compte pas les menaces (la forme d'avant).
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
const PANNEAUX = ['objectif', 'menace', 'economie', 'legende', 'carnet', 'lentille', 'temps', 'plus', 'moins', 'pouls', 'lame'];
const coupe = (a, b) => Math.min(a.x + a.l, b.x + b.l) - Math.max(a.x, b.x) > 1 && Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) > 1;
const dans = (r, p) => p.x >= r.x && p.x <= r.x + r.l && p.y >= r.y && p.y <= r.y + r.h;
// la distance d'un point au rectangle (0 dedans)
const distance = (r, p) => Math.hypot(Math.max(r.x - p.x, 0, p.x - r.x - r.l), Math.max(r.y - p.y, 0, p.y - r.y - r.h));
// le disque de la loupe coupe-t-il le rectangle r ?
const loupeCoupe = (o, r) => distance(r, { x: o.cx, y: o.cy }) < o.rayon - 1;
// une zone de menace (zonesMenace : centrée) en coin haut gauche
const zone = z => ({ x: z.x - z.l / 2, y: z.y - z.h / 2, l: z.l, h: z.h });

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
// le modèle comme principal.js sous u1 : la scène, ses étiquettes, ses menaces et ses flocons (s.flocons), puis la carte du
// doigt posé en (x, y) ; `chemin` : 'gardee' (modeleHud avec sortie, carteDans, à la seconde image) ou 'sans' (modeleHud
// sans sortie, carteDe)
function carteDu(v, L, H, c, x, y, chemin) {
  const d = disposition(L, H, { j2: true, u1: true }), eviter = ['objectif', 'menace', 'economie'].map(k => d.places[k]).filter(Boolean);
  const s = scene(v, {}, c, { u1: true, echelle: d.e, eviter });
  const entree = { vue: v, etat: { lecture: { x, y, doigt: true } }, camera: c, disposition: d, etiquettes: etiquettesScene(s, []), menaces: zonesMenace(s, []), flocons: s.flocons, notions: NOTIONS };
  let m;
  if (chemin === 'sans') m = modeleHud(entree);
  else { const sortie = {}; modeleHud(entree, sortie); m = modeleHud(entree, sortie); }
  return { d, carte: m.lecture, menaces: entree.menaces, flocons: s.flocons };
}

test('U1e (M1 de contre-u1e) : sur la trame du banc (823 × 707 et 1400 × 966), la carte de lecture du flocon 1 ne contient aucun autre flocon et le flocon lu est le plus proche d\'elle ; ni la carte ni la loupe sur une menace ou un panneau', () => {
  const v = trameDuBanc(), fautes = [];
  for (const k of [823, 1400]) {
    const B = BANCS[k];
    for (const dx of [0, -4, 4, -8, 8]) for (const dy of [0, -4, 4, -8, 8]) for (const chemin of ['gardee', 'sans']) {
      // (la toile décalée de (dx, dy), le doigt avec elle, sur le même flocon)
      const fx = B.cible.ecran.x + dx, fy = B.cible.ecran.y + dy;
      const c = cameraDuBanc(v, B, dx, dy), { d, carte, menaces, flocons } = carteDu(v, B.largeur, B.hauteur, c, fx, fy, chemin);
      const ici = `${k} (${dx}, ${dy}) ${chemin}`;
      assert.ok(carte && carte.loupe, `${ici} : une carte et sa loupe`);
      assert.match(carte.lignes[0], /^Flocon moyen, tenu/);
      const lu = flocons.find(f => f.numero === B.cible.flocon);
      assert.ok(lu, `${ici} : le flocon ${B.cible.flocon} est dans la scène`);
      assert.ok(flocons.length >= 4, `${ici} : ${flocons.length} flocons`);
      const dLu = distance(carte, lu);
      for (const f of flocons) {
        if (f === lu) continue;
        if (dans(carte, f)) fautes.push(`${ici} : le centre du flocon ${f.numero} (${Math.round(f.x)}, ${Math.round(f.y)}) dans la carte (${Math.round(carte.x)}, ${Math.round(carte.y)})`);
        const dk = distance(carte, f);
        if (!(dLu < dk)) fautes.push(`${ici} : le flocon ${f.numero} à ${Math.round(dk)} px de la carte, le flocon lu à ${Math.round(dLu)} px`);
      }
      for (const z of menaces) {
        if (coupe(carte, zone(z))) fautes.push(`${ici} : la carte (${Math.round(carte.x)}, ${Math.round(carte.y)}) sur la menace (${Math.round(z.x)}, ${Math.round(z.y)})`);
        if (loupeCoupe(carte.loupe, zone(z))) fautes.push(`${ici} : la loupe (${Math.round(carte.loupe.cx)}, ${Math.round(carte.loupe.cy)}) sur la menace (${Math.round(z.x)}, ${Math.round(z.y)})`);
      }
      const lo = { x: carte.loupe.cx - carte.loupe.rayon, y: carte.loupe.cy - carte.loupe.rayon, l: 2 * carte.loupe.rayon, h: 2 * carte.loupe.rayon };
      for (const p of PANNEAUX) {
        const q = d.places[p];
        if (!q) continue;
        if (coupe(carte, q)) fautes.push(`${ici} : la carte coupe ${p}`);
        if (coupe(lo, q)) fautes.push(`${ici} : la loupe coupe ${p}`);
      }
      assert.ok(!coupe(carte, lo), `${ici} : la carte sur sa loupe`);
      const doigt = { x: fx - 6, y: fy - 6, l: 12, h: 12 };
      // (la loupe est un disque : posée en biais, son carré englobant passe sur le doigt sans que le disque le couvre.
      // Forme d'avant, au commit de l'essai : `!coupe(carte, doigt) && !coupe(lo, doigt)`, le carré de la loupe.)
      assert.ok(!coupe(carte, doigt), `${ici} : le doigt sous la carte`);
      assert.ok(!loupeCoupe(carte.loupe, doigt), `${ici} : le doigt sous la loupe`);
    }
  }
  assert.deepEqual(fautes.slice(0, 12), [], `${fautes.length} fautes, dont ${fautes.filter(f => f.startsWith("1400")).length} en 1400 × 966`);
});

// (la règle au-delà de la capture) Les flocons comptés ne défont pas l'évitement des panneaux : le doigt posé sur chaque
// cinquième cellule du disque hors des panneaux, en 823 × 707 et en 1400 × 966, les flocons de la scène passés au HUD :
// ni la carte ni la loupe ne coupent un panneau fixe, et la carte ne cache jamais sa loupe ni le doigt.
test('U1e (M1 de contre-u1e) : les flocons comptés, le doigt sur chaque cinquième cellule du disque : ni la carte ni la loupe ne coupent un panneau fixe', () => {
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
      if (PANNEAUX.some(k => d.places[k] && coupe(doigt, d.places[k]))) continue;
      const { carte } = carteDu(v, L, H, c, p.x, p.y, 'gardee');
      if (!carte) continue;
      n++;
      const lo = { x: carte.loupe.cx - carte.loupe.rayon, y: carte.loupe.cy - carte.loupe.rayon, l: 2 * carte.loupe.rayon, h: 2 * carte.loupe.rayon };
      for (const k of PANNEAUX) {
        if (d.places[k] && coupe(carte, d.places[k])) fautes.push(`carte en (${x}, ${y}) : ${k}`);
        if (d.places[k] && coupe(lo, d.places[k])) fautes.push(`loupe en (${x}, ${y}) : ${k}`);
      }
      if (coupe(carte, lo)) fautes.push(`carte en (${x}, ${y}) : sur sa loupe`);
      if (coupe(carte, { x: p.x - 6, y: p.y - 6, l: 12, h: 12 })) fautes.push(`carte en (${x}, ${y}) : sur le doigt`);
    }
    assert.ok(n > 200, `${L} × ${H} : ${n} doigts`);
    assert.equal(fautes.length, 0, `${L} × ${H} : ${fautes.length} fautes sur ${n} doigts, dont ${fautes.slice(0, 6).join(' ; ')}`);
  }
});
