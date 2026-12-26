// Décision 172 (c), point 6 : la flèche du cœur suit son chemin. Le cinquième joueur neuf (docs/v2/s1/neuf-s1-1-e.md, § 6, défaut 6), graine 21,
// du tic 1 080 au tic 1 380 : son cœur recule de quatre cellules à gauche pendant que sa flèche pointe à droite. La règle suit le plus court
// chemin dans le corps ; la flèche était un trait droit. La trame porte désormais ce chemin (champ 52), écrit par la règle (coeur.js,
// cheminDuCoeur), et l'écran le trace. Mutations qui doivent faire échouer un essai : tools/sondes/mutations-s2e.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as F from '../src/interface/lecteur-trame.js';
import { mondeDe, prendreTrame, rendreTrame } from '../src/jeu/partie.js';
import { creerCamera, poserBoite, redimensionner, versEcran } from '../src/interface/camera.js';
import { creerLentilles, scene } from '../src/interface/lentilles.js';
import { creerRessenti } from '../src/interface/ressenti.js';
import { etiquetteDepart } from '../src/interface/textes/eveil.js';
import { creerDocument } from './aides/dom.mjs';
import { trameEveil, goutte, segment } from './aides/eveil-trame.mjs';
import { cellulesDuChemin, cheminLu } from './aides/chemin-coeur.mjs';
import { rejouerNeuf } from './aides/rejeu-neuf.mjs';

const net = t => t.replaceAll('\u00a0', ' '), PAS_DE_FAIM = 60;
const cameraDe = (v, L = 1400, H = 966) => { const c = creerCamera({ largeur: v.W, hauteur: v.H }); redimensionner(c, L, H); poserBoite(c, { cx: v.W / 2, cy: v.H / 2, rayon: v.W / 2 - 2 }); return c; };
const points = f => Array.from({ length: f.pas + 1 }, (_, k) => [f.px[k], f.py[k]]);

/** Sa partie, une trame par tic de `de` à `a` : voir(v, P). */
function suivre(graine, de, a, voir) {
  const lecteur = F.creerLecteur();
  rejouerNeuf(graine, { joueur: 'e', fin: a + 1, suivre(m, P) {
    if (m.tic <= de) return;
    const t = prendreTrame(P); voir(lecteur.lire(t.buffer), P); rendreTrame(P, t.buffer);
  } });
}
// la cible de la marche (coeur.js, cibleMigration), par un second calcul : la cellule de son corps la plus proche du barycentre de ce qu'il absorbe
function cibleDe(m) {
  const o = m.organismes[1], bx = o.etat.baryX / o.etat.baryPoids, by = o.etat.baryY / o.etat.baryPoids, corps = m.corps[o.etat.coeurs[0].cellule];
  const l = []; for (let i = 0; i < m.N; i++) if (m.proprio[i] === 1 && m.corps[i] === corps) l.push([(i % m.L - bx) ** 2 + (Math.floor(i / m.L) - by) ** 2, i]);
  l.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  return [l[0][1] % m.L, Math.floor(l[0][1] / m.L)];
}
const longueur = l => l.reduce((s, c, k) => (k === 0 ? 0 : s + (c[0] !== l[k - 1][0] && c[1] !== l[k - 1][1] ? 7 : 5)), 0);

// (décision 191 du J3) le cœur du joueur en marche garde sa cible jusqu'à ce qu'il y arrive, tant qu'elle est dans son corps ; forme d'avant : celle de cibleDe, à chaque pas
const cibleTenue = m => { const H = m.organismes[1].etat.coeurs[0], t = H.cible; return t >= 0 && t !== H.cellule && m.corps[t] === m.corps[H.cellule] ? [t % m.L, (t / m.L) | 0] : cibleDe(m); };
test('172 (c) 6 : ses deux parties — le chemin de la trame est celui que le cœur prend : chaque pas de faim va à sa première cellule, dans le corps, jusqu\'à la cible', () => {
  const bilan = [];
  for (const [graine, de, a] of [[21, 1070, 1400], [22, 600, 1000], [22, 2700, 3000]]) {
    let avant = null, pas = 0, contre = 0, chemins = 0;
    suivre(graine, de, a, (v, P) => {
      const x = v.coeurs[F.CO_X], y = v.coeurs[F.CO_Y], l = cheminLu(v.chemins, 0, x, y), [cx, cy] = cibleTenue(mondeDe(P));
      if (l.length > 0) {
        chemins++;
        assert.deepEqual(l.at(-1), [cx, cy], `graine ${graine}, tic ${v.tic} : il finit à la cible, celle que la règle vise à cet instant`);
        for (const [i, j] of l) assert.equal(v.proprio[j * v.W + i], F.JOUEUR, `graine ${graine}, tic ${v.tic} : ${i}, ${j} dans le corps`);
        // aussi court qu'un second calcul, écrit sans la règle (les arêtes ont toutes la même longueur à Premier contact)
        assert.equal(longueur(l), longueur(cellulesDuChemin(v, [x, y], [cx, cy])), `graine ${graine}, tic ${v.tic} : le plus court`);
      }
      if (avant !== null && (avant.x !== x || avant.y !== y) && v.tic % PAS_DE_FAIM === PAS_DE_FAIM - 1 && avant.l.length > 0) {
        assert.deepEqual([x, y], avant.l[1], `graine ${graine}, tic ${v.tic} : le pas annoncé`); pas++;
        contre += (x - avant.x) * (avant.cx - avant.x) + (y - avant.y) * (avant.cy - avant.y) < 0 ? 1 : 0;   // il s'éloigne de sa cible à vol d'oiseau
      }
      avant = { x, y, l, cx, cy };
    });
    bilan.push([graine, de, pas, contre, chemins > 0]);
  }
  assert.ok(bilan[0][2] >= 4 && bilan[0][3] >= 3, `graine 21 : il recule d'abord ${JSON.stringify(bilan)}`);
  assert.ok(bilan.every(b => b[2] >= 1 && b[4]), JSON.stringify(bilan));
});

// (refondu à la décision 181 (a), cahier du J3, § 0.63, puis à 183 (d), § 0.65, qui remplace « Plus rien à manger ici », faux un pouls sur trois : « a faim » ne se dit que le Trésor vide et le corps sans gain ; forme d'avant : « Ton cœur a faim : il part vers ce qui te nourrit », Trésor 5 S)
test('172 (c) 6 : la flèche part du côté où le cœur va marcher, passe par chaque cellule du chemin et dit pourquoi, graine 21, de 1:48 à 2:18', () => {
  let vues = 0, camera = null;
  suivre(21, 1080, 1378, v => {
    camera ??= cameraDe(v);
    const f = scene(v, { lentille: 0 }, camera).fleche, l = cheminLu(v.chemins, 0, v.coeurs[F.CO_X], v.coeurs[F.CO_Y]);
    if (l.length === 0) { assert.ok(f === null || !f.trait, `tic ${v.tic} : sans chemin, aucun trait`); return; }
    if (f === null) return;
    vues++; assert.equal(f.trait, true); assert.equal(net(f.texte), 'Peu de sucre arrive ici : ton cœur part vers ce qui te nourrit');
    const p = points(f);
    for (let k = 0; k < l.length - 1; k++) { const c = versEcran(camera, l[k][0] + 0.5, l[k][1] + 0.5); assert.ok(Math.hypot(p[k][0] - c.x, p[k][1] - c.y) <= 0.75, `tic ${v.tic}, pas ${k} : ${p[k]} et ${c.x}, ${c.y}`); }
    // l'étiquette ne se pose pas sur le trait
    for (const [x, y] of p) assert.ok(x < f.x - f.l / 2 || x > f.x + f.l / 2 || y < f.y - f.h / 2 || y > f.y + f.h / 2, `tic ${v.tic} : l'étiquette sur le trait`);
  });
  assert.ok(vues > 100, `${vues} trames avec la flèche`);
});

const CORPS = [...goutte(52, 52), ...segment(55, 52, 66, 52), ...segment(66, 52, 66, 40)];
const lire = o => F.creerLecteur().lire(trameEveil({ corps: CORPS, tic: 300, bilan: { S: { surplus: 20 } }, coeurs: [{ x: 52, y: 52, tresor: [10, 0, 0], plafond: [60, 0, 0], faim: 5, ...o }] }));

test('172 (c) 6 : le dessin — un trait brisé le long du chemin, une pointe au bout, sur la toile', () => {
  const document = creerDocument(), toile = document.createElement('canvas'), v = lire({ cible: [66, 40] }), camera = cameraDe(v, 823, 707);
  creerLentilles({ toile, densite: () => 1 }).dessiner(v, { feuille: null, lentille: 0, ruban: null }, camera, { largeur: 823, hauteur: 707 });
  const A = toile.getContext('2d').appels, l = cellulesDuChemin(v, [52, 52], [66, 40]); assert.ok(l.length > 15);
  const passe = (x, y) => A.some(a => (a[0] === 'lineTo' || a[0] === 'moveTo') && Math.hypot(a[1] - x, a[2] - y) <= 1);
  for (const [x, y] of l) { const c = versEcran(camera, x + 0.5, y + 0.5); assert.ok(passe(c.x, c.y), `le trait passe par ${x}, ${y}`); }
});

test('172 (c) 6 : sans chemin, aucune flèche, même avec une cible : un cœur que la règle retient ne va nulle part', () => {
  const v = lire({ cible: [66, 40] }); v.chemins.fill(0);
  const f = scene(v, { lentille: 0 }, cameraDe(v)).fleche; assert.ok(f === null || (f.trait === false && !/part/.test(f.texte)), JSON.stringify(f && f.texte));
});

test('172 (c) 6 : un cœur qui n\'a pas faim, ou que la règle retient, n\'a aucun chemin dans la trame, dès le premier tic', () => {
  let repus = 0, premier = null;
  suivre(21, 0, 60, v => { premier ??= v.tic; if (v.coeurs[F.CO_FAIM] < 3) { repus++; assert.equal(v.chemins[F.CM_PAS], 0, `tic ${v.tic}, faim ${v.coeurs[F.CO_FAIM]}`); } });
  assert.ok(premier <= 1 && repus >= 40, `premier tic lu ${premier}, ${repus} trames sans faim`);
});

test('172 (c) 6 : au téléphone, la flèche dit le mot court, et son étiquette tient dans l\'écran', () => {
  const v = lire({ cible: [66, 40] }), dite = (L, H) => { const c = cameraDe(v, L, H); return [scene(v, { lentille: 0 }, c).fleche, c]; };
  // (refondu à la décision 181 (a), cahier du J3, § 0.63, puis à 183 (d), § 0.65, qui remplace « Plus rien à manger ici », faux un pouls sur trois : « a faim » ne se dit que le Trésor vide et le corps sans gain ; forme d'avant : « Ton cœur a faim : il part manger » et le long, Trésor 10 S)
  const [f, c] = dite(390, 844); assert.equal(net(f.texte), 'Ton cœur part manger');
  assert.ok(f.x - f.l / 2 >= 0 && f.x + f.l / 2 <= c.largeurEcran, `${f.x - f.l / 2} à ${f.x + f.l / 2} px sur ${c.largeurEcran}`);
  assert.equal(net(dite(1400, 966)[0].texte), 'Peu de sucre arrive ici : ton cœur part vers ce qui te nourrit');
});

// (refondu à la décision 181 (a), cahier du J3, § 0.63, puis à 183 (d), § 0.65, qui remplace « Plus rien à manger ici », faux un pouls sur trois : « a faim » ne se dit que le Trésor vide et le corps sans gain ; forme d'avant : « Ton cœur a faim : il part dans 1 pouls », Trésor 0 S et gain 8 S)
test('172 (c) 6 : avant son premier pas, le cœur dit pourquoi il part et quand', () => {
  const dits = new Set(), r = creerRessenti();
  suivre(21, 480, 720, v => { r.trame(v); for (const c of r.modele.coeurs) dits.add(net(c.texte)); });
  assert.deepEqual([...dits], ['Peu de sucre arrive ici : ton cœur part dans 1 pouls']);
  assert.equal(net(etiquetteDepart(2)), 'Ton cœur a faim : il part dans 2 pouls');
});
