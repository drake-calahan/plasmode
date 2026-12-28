// I6 (cahier du jalon 2, J2-58 ; lot I) : les puces ancrées du J2. À la première apparition de Pont, Boucle, Anneau,
// Charnière, Isthme, Fourche et Veine en déclin (et des noms du J1), la structure est nommée par une puce posée
// à moins d'une cellule de son empreinte, à chaque image, pendant au moins 3 s d'affichage — en paysage et en portrait,
// la caméra qui change de palier et se déplace. Ici sur une chronique fabriquée image par image (le passage sur les trames
// des parties du Scripté est celui d'I8).
import test from 'node:test';
import assert from 'node:assert/strict';
import { creerEmergences, pucesEcran, disposition, DUREE_PUCE } from '../src/interface/hud.js';
import { creerCamera, redimensionner, poserBoite, versMonde, allerAuPalier, animer, deplacer } from '../src/interface/camera.js';
import { creerLecteur, EN_TIC, EN_POULS } from '../src/interface/lecteur-trame.js';
import { trameEveil, goutte, segment } from './aides/eveil-trame.mjs';

const IMAGES = 60, FIN = 1000;
const CHRONIQUE = [
  { numero: 11, t: 'tronc', sursis: t => t >= 700, de: 50, cellules: segment(44, 40, 52, 40) },
  { numero: 4, t: 'pont', de: 100, cellules: segment(56, 52, 60, 52) },
  { numero: 5, t: 'boucle', c: t => (t >= 400 ? 1 : 0), de: 200, cellules: [...segment(46, 60, 50, 60), ...segment(46, 64, 50, 64), [46, 61], [46, 62], [46, 63], [50, 61], [50, 62], [50, 63]] },
  { numero: 6, t: 'charniere', de: 300, cellules: [[64, 52], [64, 53]] },
  { numero: 7, t: 'isthme', de: 500, cellules: segment(36, 52, 39, 52) },
  { numero: 8, t: 'fourche', de: 600, cellules: [[60, 66], [61, 66], [62, 66], [61, 65], [61, 67]] },
  { numero: 9, t: 'empreinte', de: 800, cellules: segment(68, 44, 72, 44) },
];
const PREMIERES = [['Tronc', 11, 50], ['Pont', 4, 100], ['Boucle', 5, 200], ['Charnière', 6, 300], ['Anneau', 5, 400], ['Isthme', 7, 500],
  ['Fourche', 8, 600], ['Veine en déclin', 11, 700]];
// (refondu à la tâche S1-2i, décision 190 h : l'Empreinte n'a plus de puce, rien ne s'ouvre quand on la touche ; elle reste dans la chronique, et la planche
// ne la nomme pas ; forme d'avant : « ['Empreinte', 9, 800] » à la fin de cette liste)
const vivantes = t => CHRONIQUE.filter(s => t >= s.de);
const val = (f, t, d) => (typeof f === 'function' ? f(t) : f ?? d);

function fabrique() {
  const cache = new Map();
  return t => {
    const structures = vivantes(t).map(s => ({ numero: s.numero, t: s.t, c: val(s.c, t, 0), sursis: val(s.sursis, t, false), cellules: s.cellules }));
    const cle = JSON.stringify(structures);
    let tampon = cache.get(cle);
    if (!tampon) { tampon = trameEveil({ tic: t, corps: [...goutte(52, 52), ...structures.flatMap(s => s.cellules)], structures }); cache.set(cle, tampon); }
    const entete = new Uint32Array(tampon, 0, 5);
    entete[EN_TIC] = t; entete[EN_POULS] = Math.floor(t / 60);
    return tampon;
  };
}
function distanceEmpreinte(p, cellules) {
  let d = Infinity;
  for (const [x, y] of cellules) d = Math.min(d, Math.hypot(Math.max(x - p.x, 0, p.x - (x + 1)), Math.max(y - p.y, 0, p.y - (y + 1))));
  return d;
}
function camera(L, H) {
  const c = creerCamera({ largeur: 104, hauteur: 104, j2: true });
  redimensionner(c, L, H, disposition(L, H, { j2: true }).marges); poserBoite(c, { cx: 52, cy: 52, rayon: 50 });
  return c;
}
function jouer(v, L, H) {
  const cam = camera(L, H), lecteur = creerLecteur(), trame = fabrique(), suivi = creerEmergences({ j2: true }), montrees = new Map();
  let jeu = 0, tic = -1, vue = null;
  for (let n = 0; tic < FIN; n++) {
    const temps = n / IMAGES;
    jeu += v * 10 / IMAGES;
    while (tic < Math.min(FIN, Math.floor(jeu))) { tic++; vue = lecteur.lire(trame(tic)); suivi.trame(vue, temps); }
    const k = n % (12 * IMAGES);
    if (k === 2 * IMAGES) allerAuPalier(cam, 1, L / 2, H / 3);
    if (k > 3 * IMAGES && k < 5 * IMAGES && k % 30 === 0) deplacer(cam, 25, -15);
    if (k === 8 * IMAGES) allerAuPalier(cam, 2, L / 3, H / 2);
    if (k === 10 * IMAGES) allerAuPalier(cam, 0);
    animer(cam, 1 / IMAGES);
    for (const p of pucesEcran(vue, suivi.actives(vue, temps, null), cam)) {
      const w = versMonde(cam, p.x, p.y), s = CHRONIQUE.find(x => x.numero === p.numero);
      if (!montrees.has(p.nom)) montrees.set(p.nom, []);
      montrees.get(p.nom).push({ numero: p.numero, tic, temps, distance: distanceEmpreinte(w, s.cellules) });
    }
  }
  return { montrees, suivi };
}

for (const [L, H, ecran] of [[823, 707, 'paysage'], [369, 905, 'portrait']]) {
  for (const v of [1, 4]) {
    test(`J2-58 : ${ecran}, × ${v} — chaque premier nom du J2 a sa puce, à moins d'une cellule de l'empreinte à chaque image, 3 s au moins`, () => {
      const { montrees, suivi } = jouer(v, L, H);
      for (const [nom, numero, tic] of PREMIERES) {
        const images = montrees.get(nom) ?? [];
        assert.ok(images.length > 0, `${nom} : une puce`);
        assert.ok(images.every(m => m.numero === numero), `${nom} : la puce de la structure ${numero}`);
        assert.equal(images[0].tic, tic, `${nom} : la puce paraît avec la structure`);
        for (const m of images) assert.ok(m.distance < 1, `${nom} : puce à ${m.distance.toFixed(2)} cellule (${m.temps.toFixed(2)} s)`);
        const duree = images.length / IMAGES;
        assert.ok(duree >= 3 - 1e-9 && duree <= DUREE_PUCE + 1e-9, `${nom} : ${duree.toFixed(2)} s d'affichage`);
      }
      assert.deepEqual(suivi.planche().map(e => [e.nom, e.numero, e.tic]), PREMIERES);
    });
  }
}

test('J2-58 : sans j2, le suivi du J1 ne nomme ni Pont, ni Boucle, ni Veine en déclin (les structures du J1 seules)', () => {
  const lecteur = creerLecteur(), trame = fabrique(), suivi = creerEmergences();
  for (let t = 0; t <= FIN; t += 10) suivi.trame(lecteur.lire(trame(t)), t / 10);
  assert.deepEqual(suivi.planche().map(e => e.nom), ['Tronc']);
});
